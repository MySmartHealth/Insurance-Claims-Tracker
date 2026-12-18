const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const formatINR = (amount: number | string | null | undefined) => {
  const n = typeof amount === 'string' ? parseFloat(amount) : amount ?? 0;
  if (!isFinite(n as number)) return '₹0';
  return '₹' + Math.round(n as number).toLocaleString('en-IN');
};

/** Short amounts for tight spaces: 25K, 1 L, 2.5 L, 1.2 Cr (Indian units). */
export const formatINRShort = (amount: number | string | null | undefined) => {
  const n = Number(amount) || 0;
  const trim = (x: number) => String(Math.round(x * 10) / 10);
  if (n >= 1e7) return `${trim(n / 1e7)} Cr`;
  if (n >= 1e5) return `${trim(n / 1e5)} L`;
  if (n >= 1e3) return `${trim(n / 1e3)}K`;
  return String(Math.round(n));
};

export const formatDateShort = (iso: string | null | undefined) => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return `${String(d.getDate()).padStart(2, '0')} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
};

/** "2026-12-15" -> "15-12-2026": dates members type and read are DD-MM-YYYY (client UAT row 68). */
export const isoToDMY = (iso: string | null | undefined) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || '');
  return m ? `${m[3]}-${m[2]}-${m[1]}` : iso || '';
};

/** "15-12-2026" or "15/12/2026" -> "2026-12-15"; '' when it is not a real date. */
export const dmyToISO = (dmy: string | null | undefined) => {
  const m = /^\s*(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})\s*$/.exec(dmy || '');
  if (!m) return '';
  const [d, mo, y] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(y, mo - 1, d);
  if (date.getFullYear() !== y || date.getMonth() !== mo - 1 || date.getDate() !== d) return '';
  return `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
};

// Claim status codes the server sends as-is ("submitted_to_broker"), in plain words
// (client UAT row 78). Text that is already readable is left alone.
const STATUS_WORDS: Record<string, string> = {
  submitted_to_broker: 'Submitted to your broker',
  submitted: 'Submitted',
  received: 'Received by your broker',
  under_review: 'Under review',
  in_review: 'Under review',
  query_raised: 'More information needed',
  query: 'More information needed',
  documents_requested: 'More documents needed',
  pending_documents: 'More documents needed',
  filed_with_insurer: 'Filed with the insurer',
  submitted_to_insurer: 'Filed with the insurer',
  sent_to_insurer: 'Filed with the insurer',
  approved: 'Approved',
  settled: 'Settled',
  paid: 'Paid',
  rejected: 'Rejected',
  closed: 'Closed',
  withdrawn: 'Withdrawn',
  draft: 'Draft',
};

export const claimStatusText = (status: string | null | undefined) => {
  const s = (status || '').trim();
  const code = s.toLowerCase().replace(/[\s-]+/g, '_');
  if (STATUS_WORDS[code]) return STATUS_WORDS[code];
  if (/_/.test(s) || /^[a-z]+$/.test(s)) return s.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());
  return s;
};

// Local calendar date (toISOString is UTC, which is "yesterday" in India until 05:30).
export const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/**
 * The status shown for a policy is the server's, as on the web portal. Cover stays active
 * after the end date until HR loads the renewed policy, so the app never marks it expired
 * from the date alone (client UAT).
 */
export const policyStatusLabel = (status: string | null | undefined) => status || 'Active';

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
