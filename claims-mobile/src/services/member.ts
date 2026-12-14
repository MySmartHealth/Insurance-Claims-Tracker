import { api } from './api';
import {
  ApiClaim,
  ApiHospital,
  ClaimIntimation,
  ClaimIntimationPayload,
  Dashboard,
  DownloadItem,
  EcardInfo,
  MemberProfile,
  Paginated,
  PolicyEscalation,
  Beneficiary,
} from '../types/api';

// ─── Login helpers ────────────────────────────────────────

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

export const getClaims = async (page = 1, search?: string) =>
  (await api.get<Paginated<ApiClaim>>('/api/v2/member/claims/', { params: { page, page_size: 50, ...(search ? { search } : {}) } })).data;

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

// E-card download (§6.6): the server may return a PDF, a URL or base64 JSON;
// 424 when the insurer/TPA is unavailable.
export type EcardFile = { kind: 'bytes'; bytes: ArrayBuffer; contentType: string } | { kind: 'url'; url: string } | { kind: 'base64'; base64: string; contentType: string };

const decode = (buf: ArrayBuffer) => {
  const u = new Uint8Array(buf);
  let out = '';
  for (let i = 0; i < Math.min(u.length, 200000); i++) out += String.fromCharCode(u[i]);
  return out;
};

export const downloadEcard = async (policyNo: string, memberId: string, certificateNo: string): Promise<EcardFile> => {
  try {
    const res = await api.get('/api/v2/member/ecard/download/', {
      params: { policy_no: policyNo, member_id: memberId, certificate_no: certificateNo },
      responseType: 'arraybuffer',
      timeout: 60000,
    });
    const type = String(res.headers['content-type'] ?? '');
    const bytes = res.data as ArrayBuffer;
    if (/json/i.test(type)) {
      const j = JSON.parse(decode(bytes));
      const url = j.ecardUrl || j.ecard_url || j.url || j.file_url;
      const b64 = j.ecard_bytes || j.base64 || j.file_base64 || j.content_base64;
      if (url) return { kind: 'url', url };
      if (b64) return { kind: 'base64', base64: String(b64).replace(/^data:[^,]+,/, ''), contentType: j.content_type || 'application/pdf' };
      throw new Error(j.error || j.detail || 'E-card not available for this member.');
    }
    return { kind: 'bytes', bytes, contentType: type || 'application/pdf' };
  } catch (error: any) {
    const data = error?.response?.data;
    if (data instanceof ArrayBuffer) {
      let msg = '';
      try {
        const j = JSON.parse(decode(data));
        msg = j.error || j.detail || '';
      } catch {}
      if (error.response.status === 424 || /HTTP error for/i.test(msg)) throw new Error("The insurer's e-card service is not responding right now. Please try again later.");
      throw new Error(msg || 'Unable to download e-card.');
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

export const getNonCashlessForms = async (): Promise<DownloadItem[]> => {
  const { data } = await api.get('/api/v2/member/non-cashless-forms/');
  return Array.isArray(data) ? data : data?.results ?? [];
};

export const getEnrollmentStatus = async () =>
  (await api.get<{ is_open: boolean; code?: string; start_date?: string; end_date?: string; url?: string }>('/api/v2/member/enrollment-status/')).data;

// ─── Policy terms & documents (§6.3) ───────────────────────

export interface PolicyTerms {
  policyNo: string;
  policyName: string;
  policyType: string;
  insurer: string;
  summary: string;
  highlights: string[];
  sections: { title: string; content: string }[];
}

export const getPolicyTerms = async (policyNo: string) =>
  (await api.get<PolicyTerms>(`/api/v2/member/policies/${encodeURIComponent(policyNo)}/terms/`)).data;

export const POLICY_DOCUMENTS = [
  { key: 'policy_copy', label: 'Policy copy' },
  { key: 'one_page_note', label: 'One-page benefit note' },
  { key: 'claim_form', label: 'Claim form' },
  { key: 'escalation_matrix', label: 'Escalation matrix' },
] as const;

export const downloadPolicyDocument = async (policyNo: string, docKey: string) => {
  const res = await api.get(`/api/v2/member/policies/${encodeURIComponent(policyNo)}/documents/${docKey}/`, { responseType: 'arraybuffer', timeout: 60000 });
  const type = String(res.headers['content-type'] ?? '');
  if (/json/i.test(type)) {
    const j = JSON.parse(decode(res.data as ArrayBuffer));
    if (j.url || j.file_url) return { kind: 'url' as const, url: j.url || j.file_url };
    throw new Error(j.error || j.detail || 'This document is not uploaded yet.');
  }
  return { kind: 'bytes' as const, bytes: res.data as ArrayBuffer, contentType: type || 'application/pdf' };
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

export const submitDependantRequest = async (req: DependantRequest) => {
  const res = await api.post('/api/v2/member/dependents/', req);
  return { pendingApproval: res.status === 202, ...(res.data || {}) } as { pendingApproval: boolean; request_id?: string; status?: string };
};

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

/** "Group Activ Health · Health Insurance", but just "OPD" when the product is already named after its kind. */
export const policyNameWithKind = (productName: string, policyType: string, sep = ' · ') => {
  const kind = policyKindLabel(productName, policyType);
  return productName.trim().toLowerCase() === kind.toLowerCase() ? productName : `${productName}${sep}${kind}`;
};

// Benefits portfolio: per policy, the member's own Modular option and its modules
// (sum insured, used, remaining). Amounts come as strings.
export interface PortfolioModule {
  id: string;
  code?: string;
  name: string;
  sumInsured?: string | number;
  used?: string | number;
  remaining?: string | number;
  notes?: string;
}
export interface PortfolioPolicy {
  policy: { policyNumber: string };
  isModular?: boolean;
  modularOption?: { id?: string; name?: string; sumInsured?: string | number; used?: string | number; remaining?: string | number } | null;
  modules?: PortfolioModule[];
}
export const getPortfolio = async () =>
  (await api.get<{ policies?: PortfolioPolicy[] }>('/api/v2/member/portfolio/')).data;

/** "modular-viii" → "VIII", the option number the broker's schedule uses. */
export const modularOptionNumeral = (id?: string) => {
  const m = /modular-([ivx]+)\b/i.exec(id || '');
  return m ? m[1].toUpperCase() : '';
};
