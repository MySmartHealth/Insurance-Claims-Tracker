export type ClaimType = 'health' | 'opd';

// Cashless: hospital bills the TPA directly. Reimbursement: member pays and claims back.
export type ClaimMode = 'cashless' | 'reimbursement';

export type ClaimStatus =
  | 'draft'
  | 'submitted'
  | 'under_review'
  | 'info_required'
  | 'approved'
  | 'rejected'
  | 'paid';

export interface StatusStep {
  key: ClaimStatus;
  label: string;
  timestamp?: string;
}

export interface Document {
  id: string;
  uri: string;
  name: string;
  type: 'image' | 'pdf';
  size: number;
  uploadedAt?: string;
  cloudUrl?: string;
}

export interface Message {
  id: string;
  claimId: string;
  senderId: string;
  senderName: string;
  senderRole: 'customer' | 'adjuster';
  content: string;
  timestamp: string;
  read: boolean;
}

export interface Claim {
  id: string;
  userId: string;
  type: ClaimType;
  mode?: ClaimMode;
  memberId?: string;
  memberName?: string;
  memberRelation?: Relation;
  hospitalName?: string;
  title: string;
  description: string;
  incidentDate: string;
  estimatedAmount: number;
  status: ClaimStatus;
  statusHistory: StatusStep[];
  documents: Document[];
  messages: Message[];
  createdAt: string;
  updatedAt: string;
  policyNumber: string;
  adjusterName?: string;
  adjusterNote?: string;
  referenceNumber: string;
}

export type Relation = 'Self' | 'Spouse' | 'Child' | 'Father' | 'Mother';

// A person covered under the family floater
export interface Member {
  id: string;
  name: string;
  relation: Relation;
  age?: number;
  gender?: 'M' | 'F';
  tpaHealthId: string;
}

export interface CoverageItem {
  label: string;
  value: string;
}

export interface CoverageSection {
  id: string;
  title: string;
  summary: string;
  items: CoverageItem[];
}

// Group mediclaim policy details shown on Home, E-Cards and Policy
export interface PolicyInfo {
  number: string;
  insurer: string;
  tpa: string;
  broker: string;
  sumInsured: number;
  validFrom: string; // ISO date
  validTo: string; // ISO date
  familyDefinition: string;
  day1Coverage: string;
  corporateBuffer: string;
  coverage: CoverageSection[];
}

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  policyNumber: string;
  corporate?: string;
  employeeId?: string;
  policy?: PolicyInfo;
  members?: Member[];
  expoPushToken?: string;
}

export interface Notification {
  id: string;
  title: string;
  body: string;
  claimId?: string;
  read: boolean;
  createdAt: string;
}
