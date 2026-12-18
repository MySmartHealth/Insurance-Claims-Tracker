import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TextInput, TouchableOpacity, ScrollView, ActivityIndicator, Alert } from 'react-native';
import { openMap, openPhone } from '../../utils/links';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Spacing, Typography, Radius, Shadow } from '../../theme';
import Icon from '../../components/Icon';
import ScreenHero from '../../components/ScreenHero';
import { EmptyHospitals } from '../../components/Illustrations';
import { searchHospitals, HospitalQuery } from '../../services/member';
import { planHospitalSearch, getHomePincode, getHomeState, pincodeFromLocation, isProfilePincode } from '../../services/hospitalSearch';
import { apiErrorMessage } from '../../services/api';
import { ApiHospital } from '../../types/api';
import { titleCase } from '../../utils/format';

const CITIES = ['Chennai', 'Bangalore', 'Mumbai', 'Hyderabad', 'Delhi', 'Pune', 'Kolkata'];
const NEAR = 'near';
const HOME_STATE = 'home-state';

// Addresses usually end with "City - Pincode" already: add them only when missing.
const fullAddress = (h: ApiHospital) => {
  const addr = titleCase(h.Address || '');
  const has = (s?: string) => !!s && addr.toLowerCase().includes(s.toLowerCase());
  return [addr, !has(h.City) ? h.City : '', !has(h.Pincode) ? h.Pincode : ''].filter(Boolean).join(', ');
};

export default function HospitalsScreen() {
  const [search, setSearch] = useState('');
  // '' = all of India, NEAR = around the member, else a quick-city button
  const [city, setCity] = useState<string>(NEAR);
  const [home, setHome] = useState<string | null | undefined>(undefined);
  const [homeState, setHomeState] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const [items, setItems] = useState<ApiHospital[]>([]);
  const [count, setCount] = useState(0);
  const [label, setLabel] = useState<string | undefined>();
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  // Starts true: the first search waits for the member's pincode, so never flash "No hospitals match".
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const reqId = useRef(0);
  const plan = useRef<HospitalQuery>({});

  // Start with hospitals around the member (client UAT row 29): profile pincode, one saved
  // from the phone's location earlier, else the member's state. Location is never asked
  // for here: only when the member taps "Near me".
  useEffect(() => {
    getHomePincode().then((pin) => {
      const st = pin ? null : getHomeState();
      setHomeState(st);
      setHome(pin);
      if (!pin) setCity((c) => (c === NEAR ? (st ? HOME_STATE : '') : c));
    });
  }, []);

  const load = useCallback(async (nextPage: number, append: boolean) => {
    if (home === undefined) return; // still finding the member's pincode
    const id = ++reqId.current;
    setLoading(true);
    setError(null);
    try {
      if (!append) {
        const p = await planHospitalSearch(search, {
          city: city && city !== NEAR && city !== HOME_STATE ? city : undefined,
          state: city === HOME_STATE && homeState ? homeState : undefined,
          home: city === NEAR ? home : search.trim() ? home : null,
        });
        if (id !== reqId.current) return;
        plan.current = p.params;
        setLabel(p.label);
      }
      const data = await searchHospitals({ ...plan.current, page: nextPage, page_size: 20 });
      if (id !== reqId.current) return;
      setItems((prev) => (append ? [...prev, ...data.results.filter((h) => !prev.some((x) => x.id === h.id))] : data.results));
      setCount(data.count);
      setHasMore(!!data.next);
      setPage(nextPage);
    } catch (e) {
      if (id === reqId.current) setError(apiErrorMessage(e, 'Unable to load network hospitals.'));
    } finally {
      if (id === reqId.current) setLoading(false);
    }
  }, [search, city, home, homeState]);

  // Debounced search / filter
  useEffect(() => {
    const t = setTimeout(() => load(1, false), 450);
    return () => clearTimeout(t);
  }, [load]);

  const useMyLocation = async () => {
    setLocating(true);
    try {
      const pin = await pincodeFromLocation();
      if (pin) {
        setHome(pin);
        setCity(NEAR);
      } else {
        Alert.alert('Location not available', 'Allow location for W2W Health, or type your area or pincode in the search box.');
      }
    } catch {
      Alert.alert('Location not available', 'Type your area or pincode in the search box instead.');
    } finally {
      setLocating(false);
    }
  };

  // "Near you" with a pincode taken from the phone's location: show it at once, then refresh
  // the location quietly in case the member has moved since.
  const nearYou = () => {
    setCity(NEAR);
    if (isProfilePincode(home)) return;
    pincodeFromLocation(false).then((pin) => pin && pin !== home && setHome(pin)).catch(() => {});
  };

  const chips = [NEAR, ...(homeState ? [HOME_STATE] : []), '', ...CITIES];

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
      <FlatList
        data={items}
        keyExtractor={(h, i) => `${h.id}-${i}`}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        onEndReachedThreshold={0.4}
        onEndReached={() => hasMore && !loading && load(page + 1, true)}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View>
            <ScreenHero title="Cashless Network Hospitals" subtitle="Search by hospital name, area, city or pincode" spot="hospital" tone="sapphire" compact style={{ marginHorizontal: 0, marginTop: 0 }} />
            <View style={styles.search}>
              <Icon name="search" size={20} color={Colors.textTertiary} />
              <TextInput style={styles.searchInput} placeholder="e.g. Apollo Kilpauk, 600010, Chennai" placeholderTextColor={Colors.textTertiary} value={search} onChangeText={setSearch} returnKeyType="search" />
              {!!search && (
                <TouchableOpacity onPress={() => setSearch('')} hitSlop={10} accessibilityRole="button" accessibilityLabel="Clear search"><Text style={styles.clear}>✕</Text></TouchableOpacity>
              )}
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips} style={styles.chipsWrap} keyboardShouldPersistTaps="handled">
              {chips.map((c) => {
                const active = c === city;
                const text = c === NEAR ? (home ? 'Near you' : 'Near me') : c === HOME_STATE ? homeState : c || 'All India';
                return (
                  <TouchableOpacity
                    key={c || 'all'}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() => (c === NEAR ? (home ? nearYou() : useMyLocation()) : setCity(c))}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                  >
                    {c === NEAR && (locating ? <ActivityIndicator size="small" color={active ? Colors.white : Colors.sapphire} /> : <Icon name="pin" size={14} color={active ? Colors.white : Colors.sapphire} />)}
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>{text}</Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
            <Text style={styles.count}>
              {loading && !items.length
                ? 'Searching…'
                : `${count.toLocaleString('en-IN')} hospital${count === 1 ? '' : 's'}${label ? ` ${label}${city === NEAR || /^near/.test(label) ? ', nearest first' : ''}` : ' across India'}${!home && !search.trim() && city !== NEAR ? '. Tap Near me to see the nearest first.' : ''}`}
            </Text>
            {error && <Text style={styles.error}>{error}</Text>}
          </View>
        }
        renderItem={({ item: h }) => (
          <View style={styles.card}>
            <View style={styles.cardTop}>
              <Text style={styles.kicker} numberOfLines={1}>{(h.City || '').toUpperCase()}{h.District && h.District !== h.City ? ` • ${h.District.toUpperCase()}` : ''}</Text>
              <View style={styles.pill}><Text style={styles.pillText}>Cashless</Text></View>
            </View>
            <Text style={styles.name}>{titleCase(h.HospitalName)}</Text>
            <View style={styles.addrRow}>
              <Icon name="pin" size={16} color={Colors.textTertiary} />
              <Text style={styles.addr}>{fullAddress(h)}</Text>
            </View>
            {/* The number as text too, as on the web portal (client UAT row 33), when the feed has one. */}
            {!!String(h.PhoneNo || '').trim() && (
              <View style={[styles.addrRow, { marginTop: 4 }]}>
                <Icon name="phone" size={16} color={Colors.textTertiary} />
                <Text style={styles.addr} selectable>{String(h.PhoneNo).trim()}</Text>
              </View>
            )}
            <View style={styles.actions}>
              {!!String(h.PhoneNo || '').trim() && (
                <TouchableOpacity style={styles.actionBtn} onPress={() => openPhone(String(h.PhoneNo))} accessibilityRole="button" accessibilityLabel={`Call ${titleCase(h.HospitalName)}`}>
                  <Icon name="phone" size={16} color={Colors.white} />
                  <Text style={styles.actionBtnText}>Call</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity style={styles.mapBtn} onPress={() => openMap(`${h.HospitalName}, ${fullAddress(h)}`)} accessibilityRole="button">
                <Text style={styles.mapBtnText}>Get directions</Text>
                <Icon name="chevron-right" size={16} color={Colors.accent} />
              </TouchableOpacity>
            </View>
          </View>
        )}
        ListFooterComponent={loading && items.length ? <ActivityIndicator color={Colors.primary} style={{ margin: Spacing.lg }} /> : undefined}
        ListEmptyComponent={!loading && !error ? <View style={styles.empty}><EmptyHospitals size={140} /><Text style={styles.emptyText}>No hospitals match. Try an area, city or pincode.</Text></View> : undefined}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  list: { paddingHorizontal: Spacing.lg, paddingTop: Spacing.lg, paddingBottom: 110 },
  search: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, backgroundColor: Colors.white, borderRadius: Radius.lg, borderWidth: 1.5, borderColor: Colors.border, paddingHorizontal: Spacing.base, height: 52 },
  searchInput: { flex: 1, fontSize: Typography.base, color: Colors.textPrimary },
  clear: { color: Colors.textTertiary, fontSize: Typography.base, paddingHorizontal: 4 },
  chipsWrap: { flexGrow: 0, marginHorizontal: -Spacing.lg },
  chips: { gap: Spacing.sm, paddingVertical: Spacing.base, paddingHorizontal: Spacing.lg },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: Spacing.base, paddingVertical: 9, borderRadius: Radius.full, backgroundColor: Colors.white, borderWidth: 1, borderColor: Colors.border },
  chipActive: { backgroundColor: Colors.sapphire, borderColor: Colors.sapphire },
  chipText: { fontSize: Typography.sm, fontWeight: '600', color: Colors.textSecondary },
  chipTextActive: { color: Colors.white },
  count: { fontSize: Typography.xs, color: Colors.textTertiary, marginBottom: Spacing.sm },
  error: { color: Colors.error, fontSize: Typography.sm, marginBottom: Spacing.sm },
  card: { backgroundColor: Colors.white, borderRadius: Radius.lg, padding: Spacing.base, marginBottom: Spacing.md, borderWidth: 1, borderColor: Colors.divider, ...Shadow.sm },
  cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4, gap: Spacing.sm },
  kicker: { fontSize: 10.5, fontWeight: '700', color: Colors.sapphire, letterSpacing: 0.8, flex: 1 },
  pill: { backgroundColor: Colors.successLight, borderWidth: 1, borderColor: '#A7F3D0', paddingHorizontal: Spacing.sm, paddingVertical: 3, borderRadius: Radius.full },
  pillText: { fontSize: Typography.xs, fontWeight: '700', color: Colors.success },
  name: { fontSize: Typography.md, fontWeight: '800', color: Colors.textPrimary, marginBottom: Spacing.xs },
  addrRow: { flexDirection: 'row', gap: Spacing.xs, alignItems: 'flex-start' },
  addr: { flex: 1, fontSize: Typography.sm, color: Colors.textSecondary, lineHeight: 19 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: Spacing.lg, marginTop: Spacing.md },
  actionBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: Colors.success, paddingHorizontal: Spacing.base, paddingVertical: 7, borderRadius: Radius.full },
  actionBtnText: { fontSize: Typography.sm, fontWeight: '700', color: Colors.white },
  mapBtn: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  mapBtnText: { fontSize: Typography.sm, fontWeight: '700', color: Colors.accent },
  empty: { padding: Spacing.xxl, alignItems: 'center' },
  emptyText: { color: Colors.textSecondary, textAlign: 'center' },
});
