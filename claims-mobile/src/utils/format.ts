const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const formatINR = (amount: number | string | null | undefined) => {
  const n = typeof amount === 'string' ? parseFloat(amount) : amount ?? 0;
  if (!isFinite(n as number)) return '₹0';
  return '₹' + Math.round(n as number).toLocaleString('en-IN');
};

export const formatDateShort = (iso: string | null | undefined) => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return `${String(d.getDate()).padStart(2, '0')} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
};

// Local calendar date (toISOString is UTC, which is "yesterday" in India until 05:30).
export const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** A policy whose end date has passed is no longer in force, whatever its server status says. */
export const isPolicyEnded = (effectiveTo?: string | null) => !!effectiveTo && /^\d{4}-\d{2}-\d{2}/.test(effectiveTo) && effectiveTo.slice(0, 10) < todayISO();

export const policyStatusLabel = (status: string | null | undefined, effectiveTo?: string | null) =>
  isPolicyEnded(effectiveTo) ? 'Expired' : status || 'Active';

export const initials = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0].toUpperCase())
    .join('');

// Title-case an upper-case name from the TPA feed ("TEST EMPLOYEE" -> "Test Employee")
export const titleCase = (s = '') =>
  s
    .toLowerCase()
    .split(' ')
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(' ');

export const toBase64 = (buffer: ArrayBuffer) => {
  const bytes = new Uint8Array(buffer);
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i], b = bytes[i + 1], c = bytes[i + 2];
    const triple = (a << 16) | ((b ?? 0) << 8) | (c ?? 0);
    out += chars[(triple >> 18) & 63] + chars[(triple >> 12) & 63];
    out += b === undefined ? '=' : chars[(triple >> 6) & 63];
    out += c === undefined ? '=' : chars[triple & 63];
  }
  return out;
};

// Intimations often carry no amount; the API sends 0. Don't show that as "₹0 claimed".
export const isZeroAmount = (formatted: string | null | undefined) => !formatted || /^₹\s?0(\.0+)?$/.test(formatted.trim());
