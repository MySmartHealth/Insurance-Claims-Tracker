import { CoverageSection, Member, PolicyInfo, User } from '../types';
import { BRAND, POLICY_DEFAULTS } from '../config/brand';

// Standard GMC schedule of benefits. Values are typical corporate defaults
// and should be replaced from the policy document / TPA feed.
export const DEFAULT_COVERAGE: CoverageSection[] = [
  {
    id: 'room',
    title: 'Room Rent & ICU Capping',
    summary: 'Single Private A/C Room | ICU: Actuals',
    items: [
      { label: 'Normal room eligibility', value: 'Up to Single Private A/C Room (1% of SI/day)' },
      { label: 'ICU eligibility', value: 'Actuals (no capping)' },
      { label: 'Proportionate deduction', value: 'Applies if a higher room category is chosen' },
    ],
  },
  {
    id: 'maternity',
    title: 'Maternity Benefit',
    summary: 'Normal ₹50,000 | C-Section ₹75,000',
    items: [
      { label: 'Normal delivery', value: 'Up to ₹50,000' },
      { label: 'Caesarean delivery', value: 'Up to ₹75,000' },
      { label: 'Waiting period', value: 'Waived (Day 1 cover)' },
      { label: 'New-born baby cover', value: 'Covered from Day 1 within family SI' },
    ],
  },
  {
    id: 'ped',
    title: 'Pre-existing Diseases',
    summary: 'Covered from Day 1',
    items: [
      { label: 'PED waiting period', value: 'Waived' },
      { label: '30-day waiting period', value: 'Waived' },
      { label: 'First-year exclusions', value: 'Waived' },
    ],
  },
  {
    id: 'prepost',
    title: 'Pre & Post Hospitalisation',
    summary: '30 days pre | 60 days post',
    items: [
      { label: 'Pre-hospitalisation expenses', value: '30 days before admission' },
      { label: 'Post-hospitalisation expenses', value: '60 days after discharge' },
    ],
  },
  {
    id: 'daycare',
    title: 'Day Care & Modern Treatments',
    summary: 'All day care procedures covered',
    items: [
      { label: 'Day care procedures', value: 'Covered (no 24-hour stay needed)' },
      { label: 'Modern treatments', value: 'Covered up to SI (robotic, oral chemo, etc.)' },
    ],
  },
  {
    id: 'copay',
    title: 'Co-pay & Deductibles',
    summary: 'No co-pay for employee & family',
    items: [
      { label: 'Employee, spouse, children', value: 'Nil co-pay' },
      { label: 'Parents / in-laws', value: '10% co-pay on admissible amount' },
    ],
  },
  {
    id: 'ambulance',
    title: 'Ambulance & Other Benefits',
    summary: 'Ambulance ₹2,000 per hospitalisation',
    items: [
      { label: 'Road ambulance', value: 'Up to ₹2,000 per hospitalisation' },
      { label: 'Organ donor expenses', value: 'Covered within SI' },
      { label: 'Domiciliary hospitalisation', value: 'Covered within SI' },
    ],
  },
];

const pad = (n: number) => String(n).padStart(2, '0');

// Policy year runs 1 April – 31 March, like most Indian corporate renewals.
const currentPolicyYear = () => {
  const now = new Date();
  const startYear = now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1;
  return {
    validFrom: `${startYear}-04-01`,
    validTo: `${startYear + 1}-03-31`,
  };
};

const randomId = (len: number) =>
  Array.from({ length: len }, () => Math.floor(Math.random() * 10)).join('');

export const buildDefaultPolicy = (policyNumber: string): PolicyInfo => ({
  number: policyNumber,
  insurer: BRAND.insurer,
  tpa: BRAND.tpa,
  broker: BRAND.broker,
  sumInsured: POLICY_DEFAULTS.sumInsured,
  ...currentPolicyYear(),
  familyDefinition: POLICY_DEFAULTS.familyDefinition,
  day1Coverage: POLICY_DEFAULTS.day1Coverage,
  corporateBuffer: POLICY_DEFAULTS.corporateBuffer,
  coverage: DEFAULT_COVERAGE,
});

export const buildSelfMember = (name: string): Member => ({
  id: 'self',
  name,
  relation: 'Self',
  tpaHealthId: `MA-${randomId(8)}-01`,
});

export const buildEmployeeId = () => `EMP-${randomId(5)}`;

export const buildGmcPolicyNumber = () =>
  `${randomId(4)}/GMC/${randomId(8)}/00/000`;

// Fills in anything an older user document is missing, so every screen can
// rely on policy, members, corporate and employeeId being present.
export const withPolicyDefaults = (user: User): User => ({
  ...user,
  corporate: user.corporate || 'Your Company',
  employeeId: user.employeeId || buildEmployeeId(),
  policy: user.policy || buildDefaultPolicy(user.policyNumber),
  members: user.members?.length ? user.members : [buildSelfMember(user.name)],
});

export const formatINR = (amount: number) =>
  '₹' + Math.round(amount).toLocaleString('en-IN');

export const formatDateShort = (iso: string) => {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${pad(d.getDate())} ${months[d.getMonth()]} ${d.getFullYear()}`;
};
