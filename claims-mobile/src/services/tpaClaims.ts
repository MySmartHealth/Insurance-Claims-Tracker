import { api } from './api';
import { Paginated } from '../types/api';

// Canonical TPA claim submission (§6.4 B): intimate → pre/post → documents →
// status / query. Talks to the insurer/TPA (Aditya, ICICI, …) through Smart CRM.

export interface TpaClaim {
  id: number; // record_id
  tpa_claim_number: string;
  policy_number: string;
  member_id: string;
  patient_name: string;
  hospital_name: string;
  claim_type: string;
  date_of_admission: string;
  claim_amount: string | number;
  status: string;
  current_step: number | string;
  provider_code: string;
  created_at: string;
  [k: string]: unknown;
}

export const COVER_CODES = [
  { code: 'IPTT', name: 'In-patient Hospitalization' },
  { code: 'DCTT', name: 'Day Care Treatment' },
  { code: 'OPTT', name: 'Out-patient Treatment' },
  { code: 'MATT', name: 'Maternity' },
];

// Mandatory reimbursement documents (same keys as the web stepper)
export const TPA_DOCUMENTS = [
  { key: 'claim_form', label: 'Claim Form (duly filled & signed)' },
  { key: 'consultations', label: "Consultations / Doctor's Prescription" },
  { key: 'discharge_summary', label: 'Discharge Summary' },
  { key: 'investigation', label: 'Investigation / Diagnostic Reports' },
  { key: 'hospital_bills', label: 'Hospital Bills' },
  { key: 'pharmacy_bills', label: 'Pharmacy Bills' },
  { key: 'neft_cheque', label: 'NEFT / Cancelled Cheque / Bank Passbook' },
] as const;

export type TpaDocKey = (typeof TPA_DOCUMENTS)[number]['key'];

export interface IntimatePayload {
  provider_code: string;
  policy_number: string;
  member_id: string;
  family_id?: string;
  hospital_id: string;
  hospital_name: string;
  patient_name: string;
  date_of_admission: string;
  date_of_discharge?: string;
  time_of_admission?: string;
  time_of_discharge?: string;
  claim_type: 'reimbursement' | 'cashless';
  claim_amount: string;
  diagnosis: string;
  cover_code: string;
  cover_name?: string;
  doctor_name?: string;
  room_type?: string;
}

export const listTpaClaims = async (page = 1) => (await api.get<Paginated<TpaClaim>>('/api/v2/member/tpa-claims/', { params: { page } })).data;

export const getTpaClaim = async (recordId: number | string) => (await api.get<TpaClaim>(`/api/v2/member/tpa-claims/${recordId}/`)).data;

// Step 1: returns tpa_claim_number (CCN) + record_id
export const intimateTpaClaim = async (p: IntimatePayload) =>
  (await api.post<{ success: boolean; tpa_claim_number: string; record_id: number; data: any; error?: string }>('/api/v2/member/tpa-claims/intimate/', p, { timeout: 60000 })).data;

// Step 2: pre/post claim with bank details
export interface PrepostPayload extends Partial<IntimatePayload> {
  record_id: number;
  parent_claim_number: string;
  account_no: string;
  ifsc_code: string;
  bank_name: string;
  bank_branch: string;
  account_holder: string;
  ckyc_flag?: 'Y' | 'N';
  ckyc_number?: string;
}

export const submitPrepost = async (p: PrepostPayload) =>
  (await api.post<{ success: boolean; data: any }>('/api/v2/member/tpa-claims/prepost/', { ckyc_flag: 'N', ckyc_number: '', ...p }, { timeout: 60000 })).data;

// Step 3: documents as base64 (mirrors the web stepper payload)
export const uploadTpaDocuments = async (p: { provider_code: string; record_id: number; claim_number: string; documents: { doc_key: TpaDocKey; file_name: string; base64: string }[] }) =>
  (await api.post<{ success?: boolean; data?: any }>('/api/v2/member/tpa-claims/documents/', p, { timeout: 180000 })).data;

// Track
export const getTpaStatus = async (p: { provider_code: string; claim_number: string; policy_number: string }) =>
  (await api.get('/api/v2/member/tpa-claims/status/', { params: p, timeout: 60000 })).data;

export const replyTpaQuery = async (p: { claim_number: string; policy_number: string; member_id: string; claim_amount: string; claim_flag?: string; document_upload_flag?: string }) =>
  (await api.post('/api/v2/member/tpa-claims/query/', p, { timeout: 60000 })).data;

export const stepLabel = (step: number | string) => {
  const n = Number(step) || 0;
  return ['Intimated', 'Intimated', 'Pre/Post submitted', 'Documents uploaded', 'In process'][Math.min(n, 4)] || 'In process';
};
