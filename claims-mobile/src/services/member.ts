import { api, session } from './api';
import {
  ApiClaim,
  ApiHospital,
  ClaimIntimation,
  ClaimIntimationPayload,
  Dashboard,
  DownloadItem,
  EcardInfo,
  LoginResponse,
  MemberProfile,
  Paginated,
  PolicyEscalation,
  Beneficiary,
} from '../types/api';

// ─── Auth ─────────────────────────────────────────────────

export const login = async (username: string, password: string, entityName?: string) => {
  const { data } = await api.post<LoginResponse>('/api/v2/auth/login/', {
    username: username.trim(),
    password,
    ...(entityName ? { entity_name: entityName } : {}),
  });
  await session.save(data.token, data.refresh_token);
  return data;
};

export const logout = async () => {
  try {
    await api.post('/api/v2/auth/logout/', {});
  } catch {
    // the token may already be invalid; clearing locally is what matters
  }
  await session.clear();
};

export const requestPasswordReset = async (usernameOrEmail: string) => {
  const value = usernameOrEmail.trim();
  const body = value.includes('@') ? { email: value } : { username: value };
  const { data } = await api.post('/api/v2/auth/password-reset/request/', body);
  return data;
};

export const listCorporates = async (): Promise<{ id: string; name: string }[]> => {
  const { data } = await api.get('/api/v2/member/corporates/');
  return Array.isArray(data) ? data : data?.results ?? [];
};

// ─── Member data ──────────────────────────────────────────

export const getDashboard = async () => (await api.get<Dashboard>('/api/v2/member/dashboard/')).data;

export const getProfile = async () => (await api.get<MemberProfile>('/api/v2/member/profile/')).data;

export const updateProfile = async (patch: Partial<Pick<MemberProfile, 'EmailId' | 'MobileNumber' | 'Address' | 'Pincode' | 'State' | 'Country'>>) =>
  (await api.patch<MemberProfile>('/api/v2/member/profile/', patch)).data;

export const getDependents = async (): Promise<Beneficiary[]> => {
  const { data } = await api.get('/api/v2/member/dependents/');
  return Array.isArray(data) ? data : data?.results ?? [];
};

export const getClaims = async (page = 1) =>
  (await api.get<Paginated<ApiClaim>>('/api/v2/member/claims/', { params: { page } })).data;

export const getClaimIntimations = async (page = 1) =>
  (await api.get<Paginated<ClaimIntimation>>('/api/v2/member/claim-intimation/', { params: { page } })).data;

export const submitClaimIntimation = async (payload: ClaimIntimationPayload) =>
  (await api.post<ClaimIntimation>('/api/v2/member/claim-intimation/', payload)).data;

export interface HospitalQuery {
  search?: string;
  city?: string;
  state?: string;
  page?: number;
}

export const searchHospitals = async (q: HospitalQuery) =>
  (await api.get<Paginated<ApiHospital>>('/api/v2/member/hospitals/', { params: q })).data;

export const getEcard = async (policyNo?: string) =>
  (await api.get<EcardInfo>('/api/v2/member/ecard/', { params: policyNo ? { policy_no: policyNo } : {} })).data;

// Returns PDF bytes (base64) for the given policy/certificate, or throws with the
// insurer's message when the upstream e-card service is unavailable (HTTP 424).
export const downloadEcard = async (policyNo: string, certificateNo: string) => {
  try {
    const res = await api.get('/api/v2/member/ecard/download/', {
      params: { policy_no: policyNo, certificate_no: certificateNo },
      responseType: 'arraybuffer',
    });
    const type = String(res.headers['content-type'] ?? '');
    return { bytes: res.data as ArrayBuffer, contentType: type };
  } catch (error: any) {
    // Error bodies arrive as bytes because of responseType; decode them so the
    // insurer's message (e.g. HTTP 424 upstream failure) reaches the user.
    const data = error?.response?.data;
    if (data instanceof ArrayBuffer) {
      const text = String.fromCharCode(...new Uint8Array(data).slice(0, 4000));
      try {
        const json = JSON.parse(text);
        const msg = json.error || json.detail || text;
        throw new Error(/HTTP error for/i.test(msg) ? "The insurer's e-card service is not responding right now. Please try again later." : msg);
      } catch (e: any) {
        if (e?.message && !/Unexpected token|JSON/.test(e.message)) throw e;
        throw new Error("The insurer's e-card service is not responding right now. Please try again later.");
      }
    }
    throw error;
  }
};

export const getEscalation = async (): Promise<PolicyEscalation[]> => {
  const { data } = await api.get('/api/v2/member/escalation/');
  return Array.isArray(data) ? data : data?.results ?? [];
};

export const getDownloads = async (): Promise<DownloadItem[]> => {
  const { data } = await api.get('/api/v2/member/downloads/');
  return Array.isArray(data) ? data : data?.results ?? [];
};

// ─── Claim documents (reimbursement packet) ────────────────

// Same multipart contract as the employee portal's "File a claim" form.
export const CLAIM_SUBMIT_PATH = '/api/v3/insurance/ops/prepost-claim/';

export type DocumentType =
  | 'hospital_bills'
  | 'discharge_summary'
  | 'claim_form'
  | 'investigation'
  | 'pharmacy_bills'
  | 'consultations'
  | 'neft_cheque'
  | 'other';

export const DOCUMENT_TYPES: { value: DocumentType; label: string; hint: string }[] = [
  { value: 'hospital_bills', label: 'Hospital bill & receipts', hint: 'Final bill with item-wise break-up and payment receipts' },
  { value: 'discharge_summary', label: 'Discharge summary', hint: 'If you were admitted' },
  { value: 'claim_form', label: 'Claim form', hint: 'Filled in and signed' },
  { value: 'investigation', label: 'Test reports', hint: 'Lab and investigation reports' },
  { value: 'pharmacy_bills', label: 'Pharmacy bills', hint: 'With the matching prescriptions' },
  { value: 'consultations', label: 'Prescriptions / consultation notes', hint: 'Doctor prescriptions' },
  { value: 'neft_cheque', label: 'Cancelled cheque / passbook', hint: 'So the insurer can pay you' },
  { value: 'other', label: 'Other', hint: 'E-card copy, photo ID, anything else' },
];

export const UPLOAD_LIMITS = { maxFiles: 12, maxFileMb: 10, maxTotalMb: 25 };

export interface ClaimPacket {
  policyNumber: string;
  patientId: string | number;
  hospitalName: string;
  admissionDate: string;
  dischargeDate?: string;
  diagnosis: string;
  amount: number;
  benefit?: string;
  files: { uri: string; name: string; mimeType: string; type: DocumentType }[];
}

export const submitClaimPacket = async (p: ClaimPacket) => {
  const form = new FormData();
  form.append('policy_number', p.policyNumber);
  form.append('patient_id', String(p.patientId));
  form.append('hospital_name', p.hospitalName.trim());
  form.append('date_of_admission', p.admissionDate);
  form.append('date_of_discharge', p.dischargeDate || '');
  form.append('diagnosis', p.diagnosis.trim());
  if (p.benefit) form.append('benefit', p.benefit);
  form.append('claim_amount', String(p.amount));
  for (const f of p.files) {
    form.append('documents', { uri: f.uri, name: f.name, type: f.mimeType } as any);
    form.append('document_types', f.type);
  }
  const { data } = await api.post(CLAIM_SUBMIT_PATH, form, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 120000 });
  return data;
};

// ─── Dependants (life-event request, approved by HR) ───────

export type LifeEvent = 'marriage' | 'newborn' | 'adoption' | 'other';

export interface DependantRequest {
  event_type: LifeEvent;
  event_date: string; // YYYY-MM-DD
  InsuredName: string;
  RELATIONTXT: string; // SPOUSE | SON | DAUGHTER | FATHER | MOTHER ...
  DOB: string;
  Gender: 'MALE' | 'FEMALE';
}

export const submitDependantRequest = async (req: DependantRequest) =>
  (await api.post('/api/v2/member/dependents/', req)).data;

// ─── Care concierge ────────────────────────────────────────

export const askConcierge = async (message: string, conversationId: string | null) => {
  const { data } = await api.post('/api/v3/ai-benefits/concierge/chat/', { message, conversation_id: conversationId }, { timeout: 60000 });
  const reply: string = data?.response || data?.answer || data?.message || 'Sorry — I could not generate a reply.';
  return { reply, conversation_id: data?.conversation_id as string | undefined };
};

// ─── Helpers for the UI ───────────────────────────────────

// "EMPLOYEE" -> "Self", "SPOUSE" -> "Spouse", "SON" -> "Son" ...
export const relationLabel = (rel: string | undefined) => {
  const r = (rel || '').toUpperCase();
  if (!r || r === 'EMPLOYEE' || r === 'SELF') return 'Self';
  return r.charAt(0) + r.slice(1).toLowerCase();
};

export const isHealthPolicy = (productName: string, policyType: string) =>
  /activ health|ghi|mediclaim|health/i.test(productName + ' ' + policyType) && !/opd|gpa/i.test(productName);

export const isOpdPolicy = (productName: string) => /opd/i.test(productName);

export const policyKindLabel = (productName: string, policyType: string) => {
  if (isOpdPolicy(productName)) return 'OPD';
  if (/gpa|accident/i.test(productName + policyType)) return 'Personal Accident';
  if (/modular/i.test(productName + policyType)) return 'Top-up / Modular';
  return 'Health Insurance';
};
