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

/** The plain name members see: "IPD / Hospitalisation", "OPD", "Modular". */
export const policyDisplayName = (p: Named) => KIND_NAME[policyKindOf(p)] || (p.productName || '').trim() || 'Policy';

/** Policies employees should not see (personal accident goes through the broker). */
export const isHiddenPolicy = (p: Named) => BRAND.hidePersonalAccident && policyKindOf(p) === 'pa';

/** Same check for a bare category / product string, e.g. a dependant's PolicyCategory. */
export const isHiddenPolicyName = (name?: string) => isHiddenPolicy({ productName: name });

const header = (p: DashboardPolicy): Named => ({ ...p.policy, policyCategory: (p.policy as Named).policyCategory ?? p.employee?.policyCategory });

export const sortPolicies = <T,>(list: T[], named: (x: T) => Named) =>
  [...list].sort((a, b) => KIND_ORDER[policyKindOf(named(a))] - KIND_ORDER[policyKindOf(named(b))]);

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
