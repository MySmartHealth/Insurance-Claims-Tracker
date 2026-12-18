import type { Dashboard, DashboardPolicy } from '../types/api';
import { BRAND } from '../config/brand';

// One place for how policies are named, ordered and filtered for employees.
//
// Client feedback (UAT, Dec 2026):
// - Employees must not see the group personal accident (GPA) policy anywhere:
//   GPA claims go through the broker. The web portal already hides it.
// - Plain names instead of insurer product names ("Group Activ Health" is
//   "IPD / Hospitalisation"), in this order: OPD, IPD, IPD top-up, Modular.

export type PolicyKind = 'opd' | 'ipd' | 'topup' | 'modular' | 'pa' | 'other';

type Named = { productName?: string; policyType?: string; policyTypeName?: string; policyCategory?: string };

const text = (p: Named) => [p.productName, p.policyType, p.policyTypeName, p.policyCategory].filter(Boolean).join(' ');

export const policyKindOf = (p: Named): PolicyKind => {
  const t = text(p);
  if (/\bgpa\b|personal accident|\baccident/i.test(t)) return 'pa';
  if (/\bopd\b|out.?patient/i.test(t)) return 'opd';
  if (/modular/i.test(t)) return 'modular';
  if (/top.?up|super.?top/i.test(t)) return 'topup';
  if (/\bghi\b|\bgmc\b|health|mediclaim|hospital/i.test(t)) return 'ipd';
  return 'other';
};

const KIND_NAME: Record<PolicyKind, string> = {
  opd: 'OPD',
  ipd: 'IPD / Hospitalisation',
  topup: 'IPD Top-up',
  modular: 'Modular',
  pa: 'Personal Accident',
  other: '',
};

const KIND_ORDER: Record<PolicyKind, number> = { opd: 0, ipd: 1, topup: 2, modular: 3, other: 4, pa: 5 };

// An extra OPD policy on top of the base OPD (client UAT rows 74-75): "OPD-Restore" in the
// demo, "OPD Top-up" this year. It keeps its own name so members can tell the two apart.
const opdExtraName = (p: Named) => {
  const t = text(p);
  if (/restore/i.test(t)) return 'OPD-Restore';
  if (/top.?up|super/i.test(t)) return 'OPD Top-up';
  return '';
};

/** True for an OPD policy that adds to the base OPD (OPD-Restore / OPD Top-up). */
export const isExtraOpd = (p: Named) => policyKindOf(p) === 'opd' && !!opdExtraName(p);

/** The plain name members see: "IPD / Hospitalisation", "OPD", "OPD Top-up", "Modular". */
export const policyDisplayName = (p: Named) =>
  (policyKindOf(p) === 'opd' && opdExtraName(p)) || KIND_NAME[policyKindOf(p)] || (p.productName || '').trim() || 'Policy';

/**
 * One spelling of the insurer's name everywhere (client UAT row 67): the feeds say
 * "Aditya Birla Health Insurance", "... Co." and "... Co. Limited".
 */
export const insurerName = (name?: string | null) => {
  const s = (name || '').replace(/\s+/g, ' ').trim();
  if (!s) return '';
  const base = s.replace(/(\s*[,.]?\s*(co\.?|company|ltd\.?|limited|pvt\.?|private))+\.?$/i, '').trim();
  return /[a-z]/.test(base) ? base : base.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
};

/** Plain words for the feed's cover type codes (client UAT row 37: not "GHI" / "GHI-Modular"). */
export const coverTypeText = (type?: string | null) => {
  const t = (type || '').trim();
  if (/non.?floater/i.test(t)) return 'Individual sum insured';
  if (/floater/i.test(t)) return 'Family floater';
  if (/modular/i.test(t)) return 'Group health insurance (Modular)';
  if (/\b(ghi|gmc)\b/i.test(t)) return 'Group health insurance';
  return t;
};

/** Policies employees should not see (personal accident goes through the broker). */
export const isHiddenPolicy = (p: Named) => BRAND.hidePersonalAccident && policyKindOf(p) === 'pa';

/** Same check for a bare category / product string, e.g. a dependant's PolicyCategory. */
export const isHiddenPolicyName = (name?: string) => isHiddenPolicy({ productName: name });

const header = (p: DashboardPolicy): Named => ({ ...p.policy, policyCategory: (p.policy as Named).policyCategory ?? p.employee?.policyCategory });

// Base OPD before its extra OPD policy; otherwise the client's order.
const orderOf = (p: Named) => KIND_ORDER[policyKindOf(p)] + (isExtraOpd(p) ? 0.5 : 0);

export const sortPolicies = <T,>(list: T[], named: (x: T) => Named) =>
  [...list].sort((a, b) => orderOf(named(a)) - orderOf(named(b)));

/** The dashboard as employees see it: hidden policies removed, the rest in the client's order. */
export const forEmployees = (d: Dashboard): Dashboard => ({
  ...d,
  policies: sortPolicies(
    (d.policies ?? []).filter((p) => !isHiddenPolicy(header(p))),
    header
  ),
});

export const kindOfDashboardPolicy = (p: DashboardPolicy) => policyKindOf(header(p));

/** The "show this card for cashless admission" note belongs on hospitalisation (IPD) cards only (client UAT). */
export const showsCashlessNote = (k: PolicyKind) => k === 'ipd';
