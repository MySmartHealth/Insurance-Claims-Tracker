import { api } from './api';

// Online enrolment (annual window): validate opens the wizard config, draft
// keeps progress, submit records choices, payment covers optional premiums.
// Mirrors /api/v2/member/enrollment/* used by the employee portal.

export interface EnrollmentWindow {
  id: number;
  corporate: string;
  policy_no: string;
  start_date: string;
  end_date: string;
  status: string;
}

export interface PlanCategory {
  id: string;
  name: string;
  highlights: string[];
  category_no: number;
  sum_insured: string;
  compiled_rules?: Record<string, any>;
  terms_sections?: { title: string; fields: { key: string; label: string; value: string }[] }[];
}

export interface OptionBenefit {
  code: string;
  label: string;
  limit: number;
  note?: string;
}

export interface PolicyOption {
  id: string;
  name: string;
  policy_no: string;
  description: string;
  premium: string; // INR, all inclusive
  currency: string;
  optional: boolean;
  selected_by_default: boolean;
  benefits: OptionBenefit[];
  selectionGroup?: string; // only one option per group
  selectionGroupName?: string;
  participationThresholdPct?: number;
  max_parents?: number;
  plans?: PlanCategory[];
}

export interface RelationOption {
  value: string;
  bucket: string;
  label: string;
  group: string;
}

export interface FamilyEligibility {
  active: boolean;
  coverage_profile: string;
  employee_included: boolean;
  dependents_allowed: boolean;
  allowed_relation_buckets: string[];
  relation_options: RelationOption[];
  slots: Record<string, number | null>;
  max_entry_age: number | null;
  max_child_age: number | null;
  summary?: string[];
}

export interface EnrollmentUi {
  title: string;
  description: string;
  plans: PlanCategory[];
  allow_multi_policy: boolean;
  phased_enrollment: boolean;
  addons_only: boolean;
  addons_title: string;
  welcome_subtitle: string;
  broker_brand_name: string;
  premium_note: string;
  policy_options: PolicyOption[];
  payment_gateway: { enabled: boolean; provider: string; label: string; checkout_url: string; instructions: string };
  payment_modes: string[]; // e.g. ["payroll"]
  salary_deduction: { instalments: number; months: string[]; instalment_options: number[]; start_month: string };
  prorata_start: string;
  fields: { key: string; type?: string; label: string; required?: boolean; visible?: boolean; lockIfUploaded?: boolean }[];
  family_eligibility: FamilyEligibility;
}

export interface EnrollmentValidation {
  valid: boolean;
  code: string;
  corporate_name: string;
  valid_from: string;
  valid_to: string;
  window_open: boolean;
  window: EnrollmentWindow | null;
  window_status: 'open' | 'upcoming' | 'expired' | string;
  window_message: string;
  window_last: EnrollmentWindow | null;
  policy_id: number;
  policy_no: string;
  enrollment_ui: EnrollmentUi | null;
  benefits_sections?: any;
  plan_lock_in?: any;
  family_eligibility?: FamilyEligibility;
  enrollment_closed?: boolean;
  error?: string;
  // issued only while the window is open (§7)
  enrollment_session_token?: string;
  session_token?: string;
  already_submitted?: boolean;
}

export const ENROLLMENT_SESSION_HEADER = 'X-Enrollment-Session-Token'; // §7
let enrollmentSession: string | null = null;

const sessionHeaders = () => (enrollmentSession ? { [ENROLLMENT_SESSION_HEADER]: enrollmentSession } : {});

// password = employee's date of birth as DDMMYYYY (portal rule)
export const dobPassword = (isoDob: string) => {
  const [y, m, d] = (isoDob || '').split('-');
  return d && m && y ? `${d}${m}${y}` : '';
};

export const validateEnrollment = async (code: string, empId: string, isoDob: string) => {
  const { data } = await api.post<EnrollmentValidation>('/api/v2/member/enrollment/validate/', {
    code,
    emp_id: empId,
    password: dobPassword(isoDob),
  });
  enrollmentSession = data.enrollment_session_token || data.session_token || null;
  return data;
};

// Same shape the portal wizard sends
export interface DependantDraft {
  name: string;
  relation: string; // value from relation_options (e.g. "Spouse", "Son")
  dob: string; // YYYY-MM-DD
  gender: 'MALE' | 'FEMALE' | '';
}

export interface EnrollmentSubmission {
  code: string;
  emp_id: string;
  policy_no?: string;
  plan?: string; // plan/category id when the window offers a choice
  selected_policy_options: string[]; // PolicyOption ids
  dependents: DependantDraft[];
  optional_premium_total: number;
  payment_mode?: string; // e.g. "payroll"
  instalments?: number;
  [extra: string]: unknown; // employee fields from enrollment_ui.fields (email, mobile, ...)
}

// The session token issued by validate goes in every body (as the portal does)
// and as a header for deployments that read it there.
const withSession = <T extends object>(body: T) => ({ ...body, enrollment_session_token: enrollmentSession || undefined });

export const getEnrollmentDraft = async (code: string, empId: string) =>
  (await api.get('/api/v2/member/enrollment/draft/', { params: { code, emp_id: empId, enrollment_session_token: enrollmentSession || undefined }, headers: sessionHeaders() })).data;

export const saveEnrollmentDraft = async (code: string, empId: string, draft: Partial<EnrollmentSubmission>) =>
  (await api.post('/api/v2/member/enrollment/draft/', withSession({ code, emp_id: empId, ...draft }), { headers: sessionHeaders() })).data;

// 402 = optional premium still pending payment (§7, §9)
export const submitEnrollment = async (submission: EnrollmentSubmission) =>
  (await api.post('/api/v2/member/enrollment/submit/', withSession(submission), { headers: sessionHeaders() })).data;

export const getSubmissionStatus = async (code: string, empId: string) =>
  (await api.get('/api/v2/member/enrollment/submission-status/', { params: { code, emp_id: empId, enrollment_session_token: enrollmentSession || undefined }, headers: sessionHeaders() })).data;

export const initiatePayment = async (payload: { code: string; emp_id: string; selected_policy_options: string[]; dependents: DependantDraft[]; payment_mode?: string; return_url?: string }) =>
  (await api.post('/api/v2/member/enrollment/payment/initiate/', withSession(payload), { headers: sessionHeaders() })).data;

// Total of the chosen optional covers
export const totalPremium = (options: PolicyOption[], selected: string[]) =>
  options.filter((o) => selected.includes(o.id)).reduce((n, o) => n + (parseFloat(o.premium) || 0), 0);
