// Shapes returned by the InsureCorrect member API (field names as the server sends them).

export interface LoginResponse {
  token: string;
  refresh_token: string;
  user: { id: number; username: string; email: string; name: string; role: string };
  must_change_password?: boolean;
  must_verify_contact?: boolean;
}

export interface EnrollmentId {
  code: string;
  enrollment_id: string;
  enrollment_year: number;
  valid_from: string;
  valid_to: string;
}

export interface DashboardMember {
  name: string;
  empId: string;
  email: string;
  mobile: string;
  dob: string;
  gender: string;
  address: string;
  designation: string;
  entityName: string;
  profileImage: string | null;
  uhid: string;
  enrollmentId: EnrollmentId | null;
}

export interface PolicyHeader {
  policyNumber: string;
  policyType: string; // Floater | Non-Floater | GHI | GHI-Modular
  productName: string; // Group Activ Health | OPD | ABHI GPA | Modular Construct | OPD-Restore
  policyTypeName: string;
  policyCategory: string;
  corporate: string;
  corporateLogoUrl: string | null;
  corporateAccentColor: string | null;
  payer: string;
  effectiveFrom: string;
  effectiveTo: string;
  status: string;
  providerCode: string;
  enrollmentId: EnrollmentId | null;
}

export interface Beneficiary {
  id: number;
  InsuredName: string;
  EmpId: string;
  CardNo: string;
  DOB: string;
  Age: string;
  Gender: string;
  RELATIONTXT: string; // EMPLOYEE | SPOUSE | SON | DAUGHTER | FATHER | MOTHER ...
  Suminsured: string;
  BalanceSumInsured: string;
  PolicyNumber: string;
  PolicyCategory: string;
  PolicyTypeName: string;
  InsuranceCo: string;
  ValidFrom: string;
  ValidTo: string;
  Mobile: string;
  Email: string;
  UHID: string;
  FamilyMemberID: string;
}

export interface PolicyDocument {
  id?: number | string;
  name?: string;
  title?: string;
  url?: string;
  file?: string;
  [key: string]: unknown;
}

export interface DashboardPolicy {
  policy: PolicyHeader;
  coverage: { sumInsured: number; balanceSumInsured: number; utilised: number };
  employee: {
    insuredName: string;
    cardNo: string;
    familyMemberId: string;
    uhid: string;
    policyCategory: string;
    policyTypeName: string;
    insuranceCo: string;
    validFrom: string;
    validTo: string;
  };
  beneficiaries: Beneficiary[];
  claimsSummary: { total: number; paid: number; totalPaidAmount: number };
  enrollmentCount: number;
  dependentCount: number;
  documents: PolicyDocument[];
  hasEscalationContacts: boolean;
}

export interface Dashboard {
  member: DashboardMember;
  policies: DashboardPolicy[];
}

export interface MemberProfile {
  id: number;
  Name: string;
  EmpId: string;
  EmailId: string;
  MobileNumber: string;
  DOB: string;
  Gender: string;
  Address: string;
  EntityName: string;
  Designation: string;
  Pincode: string;
  State: string;
  Country: string;
  PolicyNumber: string;
  uhid: string;
  enrollmentId: EnrollmentId | null;
  dependents: Beneficiary[];
}

export interface Paginated<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface ApiHospital {
  id: string;
  HospitalName: string;
  Address: string;
  City: string;
  State: string;
  Pincode: string;
  PhoneNo: string;
  HospitalType: string;
  District: string;
}

export interface EscalationContact {
  level: number;
  levelName: string;
  name: string;
  phone: string;
  email: string;
}

export interface PolicyEscalation {
  policyNo: string;
  corporateName: string;
  policyType: string;
  productName: string;
  tpaContacts: EscalationContact[];
  brokerContacts: EscalationContact[];
  // Client HR point of contact. The web portal shows it; not yet in the mobile API.
  hrContacts?: EscalationContact[];
}

export interface EcardInfo {
  ecardUrl: string;
  member: {
    name: string;
    empId: string;
    cardNo: string;
    policyNumber: string;
    insuranceCo: string;
    validFrom: string;
    validTo: string;
  };
  beneficiaries: Beneficiary[];
  downloadApiUrl: string;
  ecardSource: string;
}

// Claim intimation as stored by the portal (POST /api/v2/member/claim-intimation/)
export interface ClaimIntimationPayload {
  DOA: string; // date of admission / treatment (YYYY-MM-DD)
  DOD?: string | null; // date of discharge
  HospitalName: string;
  HospitalId?: string;
  ClaimAmount?: number | null;
  Illness: string;
  Remarks?: string;
  ClaimSubType?: string; // Cashless | Reimbursement
  PolicyNumber?: string;
  CardNo?: string;
  InsuredName?: string;
}

export interface ClaimIntimation extends ClaimIntimationPayload {
  id?: number | string;
  created_at?: string;
  status?: string;
  [key: string]: unknown;
}

// Claims as returned by the insurer/TPA feed. Field names vary by provider, so
// everything is optional and the UI reads a few common aliases.
export interface ApiClaim {
  id?: number | string;
  ClaimNo?: string;
  claimNo?: string;
  claim_number?: string;
  ClaimType?: string;
  claimType?: string;
  Status?: string;
  status?: string;
  ClaimStatus?: string;
  InsuredName?: string;
  PatientName?: string;
  HospitalName?: string;
  hospitalName?: string;
  ClaimedAmount?: number | string;
  ClaimAmount?: number | string;
  ApprovedAmount?: number | string;
  PaidAmount?: number | string;
  DOA?: string;
  DateOfAdmission?: string;
  DOD?: string;
  PolicyNumber?: string;
  [key: string]: unknown;
}

export interface DownloadItem {
  id?: number | string;
  title?: string;
  name?: string;
  url?: string;
  file?: string;
  category?: string;
  [key: string]: unknown;
}
