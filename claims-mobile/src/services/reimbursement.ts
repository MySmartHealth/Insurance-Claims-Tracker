import * as FileSystem from 'expo-file-system/legacy';
import { api } from './api';

// Member reimbursement claims (`/api/v2/member/reimbursement-claims/`), as the
// web portal's "Claim reimbursement" page uses them. The member sends bills and
// documents; the broker files the claim with the insurer and posts status updates.
// Not in the v3.0 integration guide: shapes mirror the portal.

export interface ReimbursementPatient {
  id: number;
  name: string;
  relation: string;
  card_no?: string;
  is_self?: boolean;
}

export interface ReimbursementBenefit {
  code: string;
  label: string;
  limit?: string;
}

export interface ReimbursementPolicy {
  policy_number: string;
  name: string;
  insurer?: string;
  payer?: string;
  valid_from?: string;
  valid_to?: string;
  is_active: boolean;
  files_with?: string;
  claim_form_url?: string;
  patients: ReimbursementPatient[];
  /** Set for modular plans: the member's option and the benefits a claim can be filed under. */
  modular: { option?: string | null; benefits: ReimbursementBenefit[] } | null;
}

export interface ReimbursementDocType {
  key: string;
  label: string;
}

export interface ReimbursementLimits {
  max_files: number;
  max_file_mb: number;
  max_total_mb: number;
}

export interface ReimbursementOptions {
  policies: ReimbursementPolicy[];
  doc_types: ReimbursementDocType[];
  limits: ReimbursementLimits;
}

export interface ReimbursementDocument {
  id: number | string;
  label?: string;
  file_name?: string;
  doc_type?: string;
}

export interface ReimbursementClaim {
  id: number;
  reference: string;
  status: string;
  status_label?: string;
  status_note?: string;
  policy_number?: string;
  patient_name?: string;
  hospital_name?: string;
  diagnosis?: string;
  benefit?: string;
  date_of_admission?: string;
  date_of_discharge?: string | null;
  claim_amount?: string | number;
  insurer_claim_number?: string;
  created_at?: string;
  documents?: ReimbursementDocument[];
  [key: string]: unknown;
}

export interface ReimbursementFile {
  uri: string;
  name: string;
  mimeType: string;
  size: number;
  type: string; // doc_types key
}

export interface ReimbursementForm {
  policyNumber: string;
  patientId: number;
  hospitalName: string;
  admissionDate: string;
  dischargeDate: string;
  diagnosis: string;
  benefit?: string;
  amount: string;
}

export const DEFAULT_LIMITS: ReimbursementLimits = { max_files: 12, max_file_mb: 10, max_total_mb: 25 };

/** At least one of these must be attached (the portal's rule). */
export const BILL_TYPES = new Set(['hospital_bills', 'pharmacy_bills']);

/** Order in which a newly added file gets a suggested type: the first one not yet attached. */
const SUGGEST_ORDER = ['hospital_bills', 'discharge_summary', 'claim_form', 'investigation', 'pharmacy_bills', 'consultations', 'neft_cheque'];

export const suggestDocType = (taken: string[]) => SUGGEST_ORDER.find((k) => !taken.includes(k)) || 'other';

export const ALLOWED_FILE = /\.(pdf|jpe?g|png)$/i;

export const getReimbursementOptions = async () => {
  const { data } = await api.get<Partial<ReimbursementOptions>>('/api/v2/member/reimbursement-claims/options/');
  return {
    policies: data?.policies ?? [],
    doc_types: data?.doc_types ?? [],
    limits: { ...DEFAULT_LIMITS, ...(data?.limits ?? {}) },
  } as ReimbursementOptions;
};

export const listReimbursementClaims = async () => {
  const { data } = await api.get<{ results?: ReimbursementClaim[] } | ReimbursementClaim[]>('/api/v2/member/reimbursement-claims/');
  return { results: Array.isArray(data) ? data : data?.results ?? [] };
};

/**
 * Multipart submit. A 409 means the same claim was already sent: the server returns
 * the existing claim, which is treated as success with `duplicate: true`.
 */
export const submitReimbursementClaim = async (form: ReimbursementForm, files: ReimbursementFile[]) => {
  const body = new FormData();
  body.append('policy_number', form.policyNumber);
  body.append('patient_id', String(form.patientId));
  body.append('hospital_name', form.hospitalName.trim());
  body.append('date_of_admission', form.admissionDate);
  body.append('date_of_discharge', form.dischargeDate || '');
  body.append('diagnosis', form.diagnosis.trim());
  if (form.benefit) body.append('benefit', form.benefit);
  body.append('claim_amount', form.amount.replace(/[,₹\s]/g, ''));
  for (const f of files) {
    // React Native's FormData takes a file descriptor object for uploads.
    body.append('documents', { uri: f.uri, name: f.name, type: f.mimeType } as unknown as Blob);
    body.append('document_types', f.type);
  }
  try {
    const { data } = await api.post<{ claim?: ReimbursementClaim }>('/api/v2/member/reimbursement-claims/', body, {
      headers: { 'Content-Type': 'multipart/form-data' },
      transformRequest: (d) => d,
      timeout: 120000,
    });
    return { claim: data?.claim ?? null, duplicate: false };
  } catch (e: any) {
    if (e?.response?.status === 409 && e.response.data?.claim) return { claim: e.response.data.claim as ReimbursementClaim, duplicate: true };
    throw e;
  }
};

export const downloadReimbursementDocument = async (claimId: number, docId: number | string) => {
  const res = await api.get(`/api/v2/member/reimbursement-claims/${claimId}/documents/${encodeURIComponent(String(docId))}/`, {
    responseType: 'arraybuffer',
    timeout: 60000,
  });
  return { kind: 'bytes' as const, bytes: res.data as ArrayBuffer, contentType: String(res.headers['content-type'] ?? 'application/pdf') };
};

/** The portal's tone for a status: settled/approved good, rejected bad, query needs action. */
export const reimbursementStatusText = (c: ReimbursementClaim) => c.status_label || (c.status ? c.status.replace(/_/g, ' ').replace(/^\w/, (x) => x.toUpperCase()) : 'Submitted');

// The unsent claim form is kept in app-private cache (the camera or file picker can make
// Android kill the app on low-memory phones). One draft, tagged with the member it belongs to.
export const REIMBURSEMENT_DRAFT_PATH = `${FileSystem.cacheDirectory}reimbursement-draft.json`;
export const REIMBURSEMENT_DRAFT_MAX_AGE_MS = 3 * 24 * 60 * 60 * 1000;
export const reimbursementDraftOwner = (member?: { entityName?: string; empId?: string | number } | null) =>
  member ? `${member.entityName}|${member.empId}` : '';

/** The member's unsent claim, if there is one, for the "finish your claim" prompt. */
export const peekReimbursementDraft = async (owner: string): Promise<{ hospital: string; files: number; savedAt: number } | null> => {
  if (!owner) return null;
  try {
    const info = await FileSystem.getInfoAsync(REIMBURSEMENT_DRAFT_PATH);
    if (!info.exists) return null;
    const d = JSON.parse(await FileSystem.readAsStringAsync(REIMBURSEMENT_DRAFT_PATH));
    if (d.owner !== owner || Date.now() - d.savedAt >= REIMBURSEMENT_DRAFT_MAX_AGE_MS) return null;
    return { hospital: String(d.hospital || ''), files: Array.isArray(d.files) ? d.files.length : 0, savedAt: d.savedAt };
  } catch {
    return null;
  }
};
