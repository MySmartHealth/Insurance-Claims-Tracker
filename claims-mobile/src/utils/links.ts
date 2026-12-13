import { Alert, Linking } from 'react-native';
import { API_HOST } from '../services/api';

/**
 * Opens an external link (maps, dialler, email, document URL) without failing
 * silently. Linking.openURL rejects when no app on the phone handles the link;
 * we try an optional web fallback, then tell the member what to do instead.
 */
export async function openLink(url: string, opts: { fallbackUrl?: string; what?: string; detail?: string } = {}) {
  for (const target of [url, opts.fallbackUrl]) {
    if (!target) continue;
    try {
      await Linking.openURL(target);
      return true;
    } catch {
      // not handled on this phone: try the next option
    }
  }
  Alert.alert(
    `Can't open ${opts.what ?? 'this link'}`,
    `No app on this phone can open it.${opts.detail ? `\n\n${opts.detail}` : ''}`
  );
  return false;
}

// Hospital records often hold several numbers ("044-2829 6262, 98400…"): dial the first.
export const openPhone = (phone: string) =>
  openLink(`tel:${phone.split(/[,;/]|\bor\b/i)[0].replace(/[^\d+]/g, '')}`, { what: 'the phone dialler', detail: `Call ${phone}` });

export const openEmail = (email: string) => openLink(`mailto:${email}`, { what: 'your email app', detail: `Write to ${email}` });

export const openMap = (query: string) =>
  openLink(`geo:0,0?q=${encodeURIComponent(query)}`, {
    fallbackUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`,
    what: 'maps',
    detail: query,
  });

/**
 * Opens a server-supplied document link. Relative paths ("/media/…") resolve
 * against the API host; anything that is not http(s) is refused, since these
 * URLs come from the server and are treated as untrusted.
 */
export const openDocument = (raw: string, host = API_HOST) => {
  const url = /^https?:\/\//i.test(raw) ? raw : raw.startsWith('/') ? `${host.replace(/\/+$/, '')}${raw}` : '';
  if (!url) {
    Alert.alert("Can't open this document", 'The link for this document is not valid. Please ask your HR or broker for a copy.');
    return Promise.resolve(false);
  }
  return openLink(url, { what: 'this document', detail: 'Install a browser or PDF viewer and try again.' });
};
