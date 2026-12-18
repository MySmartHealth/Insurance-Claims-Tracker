import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import { searchHospitals, getProfile, HospitalQuery } from './member';
import type { ApiHospital } from '../types/api';

// Hospital search that behaves like the web portal (client UAT rows 29-32): whatever is
// typed (state, city, area, pincode, or a hospital name with any of these) lists the
// matching hospitals first, then the ones around them, nearest first.
//
// The hospitals API has no coordinates, but its `pincode` parameter returns that
// pincode's hospitals first and then the nearby pincodes in order, and it combines with
// `search` for a name. So a place is resolved to a pincode (or a city / state) and the
// API does the "nearby" part.

export interface SearchPlan {
  params: HospitalQuery;
  /** Shown above the list, e.g. "near Kilpauk" */
  label?: string;
}

const PINCODE = /\b(\d{6})\b/;
const lower = (s?: string) => (s || '').toLowerCase();

const placeText = (h: ApiHospital) => lower([h.Address, h.City, h.District, h.State, h.Pincode].join(' '));

const mostCommon = (values: string[]) => {
  const counts = new Map<string, number>();
  for (const v of values) if (v) counts.set(v, (counts.get(v) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
};

/** Turns a typed place (area, city, state) into search params, or null if it isn't one. */
const resolvePlace = async (term: string): Promise<SearchPlan | null> => {
  const t = lower(term.trim());
  if (t.length < 3) return null;
  const { results } = await searchHospitals({ search: term.trim(), page_size: 100 });
  const placeHits = results.filter((h) => placeText(h).includes(t));
  const nameHits = results.filter((h) => lower(h.HospitalName).includes(t));
  // "Apollo" matches names; "Kilpauk" matches addresses. Only the second is a place.
  if (!placeHits.length || placeHits.length < nameHits.length) return null;
  const label = term.trim().replace(/\b\w/g, (c) => c.toUpperCase());
  const half = placeHits.length / 2;
  if (placeHits.filter((h) => lower(h.State) === t).length >= half) return { params: { state: placeHits[0].State }, label: `in ${label}` };
  if (placeHits.filter((h) => lower(h.City) === t || lower(h.District) === t).length >= half) return { params: { city: placeHits[0].City }, label: `in ${label}` };
  const pin = mostCommon(placeHits.map((h) => h.Pincode));
  return pin ? { params: { pincode: pin }, label: `near ${label}` } : null;
};

/**
 * Works out what to ask the API for. `home` is the member's pincode, used when only a
 * hospital name is typed so the nearest branches come first.
 */
export const planHospitalSearch = async (query: string, opts: { city?: string; state?: string; home?: string | null } = {}): Promise<SearchPlan> => {
  const q = query.trim().replace(/\s+/g, ' ');
  if (!q) {
    if (opts.city) return { params: { city: opts.city }, label: `in ${opts.city}` };
    if (opts.state) return { params: { state: opts.state }, label: `in ${opts.state}` };
    if (opts.home) return { params: { pincode: opts.home }, label: `near you (${opts.home})` };
    return { params: {} };
  }

  // A pincode, alone or with a name: "600010", "Apollo 600010"
  const pin = PINCODE.exec(q)?.[1];
  if (pin) {
    const name = q.replace(pin, '').trim();
    return { params: { pincode: pin, ...(name ? { search: name } : {}) }, label: `near ${pin}` };
  }

  // A quick-city (or home state) button narrows plain text to that place
  if (opts.city) return { params: { city: opts.city, search: q }, label: `in ${opts.city}` };
  if (opts.state) return { params: { state: opts.state, search: q }, label: `in ${opts.state}` };

  // The whole query is a place: "Kilpauk", "Chennai", "Tamil Nadu"
  const place = await resolvePlace(q).catch(() => null);
  if (place) return place;

  // A name and a place: "Apollo Kilpauk", "Kilpauk Apollo", "Fortis Bandra West"
  const words = q.split(' ');
  for (let k = 1; k < words.length; k++) {
    for (const [placePart, namePart] of [
      [words.slice(-k).join(' '), words.slice(0, -k).join(' ')],
      [words.slice(0, k).join(' '), words.slice(k).join(' ')],
    ]) {
      const p = await resolvePlace(placePart).catch(() => null);
      if (p) return { params: { ...p.params, search: namePart }, label: p.label };
    }
  }

  // Just a name: nearest to the member first when we know where they are
  if (opts.home) {
    const near = await searchHospitals({ search: q, pincode: opts.home, page_size: 1 }).catch(() => null);
    if (near?.count) return { params: { search: q, pincode: opts.home }, label: `near you (${opts.home})` };
  }
  return { params: { search: q } };
};

// ── The member's home pincode ───────────────────────────────

export const HOME_PINCODE_KEY = 'w2w.home_pincode';

let profilePin: string | null | undefined;
let profileState: string | null = null;

/**
 * Profile pincode (or one written in the profile address), else one saved from the
 * phone's location earlier.
 */
export const getHomePincode = async (): Promise<string | null> => {
  if (profilePin === undefined) {
    profilePin = await getProfile()
      .then((p) => {
        profileState = String(p.State || '').trim() || null;
        const own = String(p.Pincode || '').trim();
        if (/^\d{6}$/.test(own)) return own;
        return /\b([1-9]\d{5})\b/.exec(String(p.Address || ''))?.[1] ?? null;
      })
      .catch(() => null);
  }
  return profilePin || (await AsyncStorage.getItem(HOME_PINCODE_KEY).catch(() => null));
};

/** The member's state from their profile, once getHomePincode has run. */
export const getHomeState = () => profileState;

/** True when the member's pincode comes from their profile rather than the phone's location. */
export const isProfilePincode = (pin: string | null | undefined) => !!pin && pin === profilePin;

const withTimeout = <T,>(p: Promise<T>, ms: number) =>
  Promise.race([p, new Promise<null>((resolve) => setTimeout(() => resolve(null), ms))]);

/**
 * Turns the phone's approximate location into a pincode. A last known position is used only
 * if it is recent, so a member who has travelled is not shown hospitals from the old city.
 * With ask = false it shows no prompt at all (used for a quiet refresh): no permission request,
 * and no fresh fix, which can bring up Android's "Location Accuracy" dialog.
 */
export const pincodeFromLocation = async (ask = true): Promise<string | null> => {
  const perm = ask ? await Location.requestForegroundPermissionsAsync() : await Location.getForegroundPermissionsAsync();
  if (!perm.granted) return null;
  const recent = await Location.getLastKnownPositionAsync({ maxAge: 10 * 60 * 1000 });
  if (!ask && !recent) return null;
  const pos =
    recent ??
    (await withTimeout(Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low }), 15000).catch(() => null)) ??
    (await Location.getLastKnownPositionAsync());
  if (!pos) return null;
  const [addr] = await Location.reverseGeocodeAsync({ latitude: pos.coords.latitude, longitude: pos.coords.longitude });
  const pin = String(addr?.postalCode || '').trim();
  if (!/^\d{6}$/.test(pin)) return null;
  await AsyncStorage.setItem(HOME_PINCODE_KEY, pin).catch(() => {});
  return pin;
};

export const forgetHomePincode = () => {
  profilePin = undefined;
  return AsyncStorage.removeItem(HOME_PINCODE_KEY).catch(() => {});
};
