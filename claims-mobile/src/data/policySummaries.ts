import type { PolicyKind } from '../utils/policies';

// Plain-language summary per policy type. The terms API only has real plan terms for
// hospitalisation policies; for OPD and others it falls back to hospitalisation text,
// which misleads (client UAT row 40). These replace it for the other types.
export const KIND_SUMMARY: Partial<Record<PolicyKind, string[]>> = {
  opd: [
    'Covers out-patient care: doctor consultations, prescribed medicines (pharmacy) and diagnostic tests, up to your OPD sum insured.',
    'OPD is serviced by Visit, the OPD partner: consultations and OPD bills go through Visit, not through a hospital claim.',
    'No hospital admission is needed. Hospital stays are covered under your IPD / Hospitalisation policy.',
  ],
  topup: [
    'Adds to your IPD / Hospitalisation cover: once that sum insured is used up, eligible hospital bills are paid from the top-up, up to its own sum insured, as per the policy terms.',
  ],
  modular: [
    'Your Modular option adds the benefits below to your hospitalisation cover.',
    'Benefits that are not part of your option show as 0.',
  ],
};

// Plan-term sentences the server fills with template placeholders when the plan
// isn't fully set up ("Max Entry Age: Limit upto years.", "Hospital room rent is
// covered as follows: INR cap."). Showing them reads as nonsense, so they are hidden;
// the data fix belongs on the portal.
const PLACEHOLDER = /limit upto years|:\s*INR cap\.?$|:\s*pre\/post hospitali[sz]ation days\.?$|:\s*ambulance limit\.?$/i;

export const isPlaceholderTerm = (s: string) => PLACEHOLDER.test(s.trim());

/**
 * Plain wording for the server's "X is/are covered as follows: Y" sentences
 * (client UAT row 70): "ICU charges are covered as follows: Covered." -> "ICU charges: covered."
 */
export const tidyTerm = (s: string) =>
  s.replace(/^(.+?)\s+(?:is|are)\s+covered as follows:\s*(.+?)\.?$/i, (_m, what: string, how: string) => `${what}: ${/^(covered|not covered)$/i.test(how.trim()) ? how.trim().toLowerCase() : how.trim()}.`);

/** Drops placeholder sentences from a paragraph of plan terms. */
export const cleanTermsText = (content: string) =>
  content
    .split(/\.\s+/)
    .map((s) => s.trim().replace(/\.$/, ''))
    .filter((s) => s && !isPlaceholderTerm(`${s}.`))
    .map((s) => tidyTerm(`${s}.`))
    .join(' ');
