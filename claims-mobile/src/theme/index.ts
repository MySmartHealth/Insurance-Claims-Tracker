import { ClaimStatus, ClaimType } from '../types';

export const getClaimTypeIcon = (type: ClaimType): string => {
  return getClaimTypeInitial(type);
};
// ─── Color Palette ────────────────────────────────────────


export const Colors = {
  // Brand
  primary: '#5547B8',        // Royal violet — main buttons, selected tabs
  primaryMid: '#3978C8',     // Sapphire blue
  accent: '#5547B8',         // Links, kickers, selection
  rose: '#D85C91',           // Pink accent — special actions, badges
  teal: '#1F6E68',           // Logo green — secondary accent
  tealLight: '#E6F2F0',
  gold: '#C2A159',           // Logo gold — premium highlights
  goldLight: '#FBF4E3',
  blush: '#F09DBD',          // Blush pink — highlight text on indigo
  sapphire: '#3978C8',
  lavender: '#EDE9FF',       // Tint backgrounds
  softRose: '#FFF0F5',       // Dashboard highlights
  navy: '#24205C',           // Royal indigo — headers, hero cards, e-card
  navyDark: '#1A1745',
  mint: '#F09DBD',           // Highlight text on indigo (blush pink)
  accentLight: '#EDE9FF',    // Lavender tint backgrounds
  primaryLighter: '#EDE9FF', // Lavender tint backgrounds

  // Status — muted, professional
  statusDraft: '#9CA3AF',
  statusSubmitted: '#3978C8',
  statusReview: '#D97706',
  statusInfoRequired: '#DC2626',
  statusApproved: '#059669',
  statusRejected: '#DC2626',
  statusPaid: '#059669',

  // Neutrals
  white: '#FFFFFF',
  background: '#F8F7FC',
  cardBg: '#FFFFFF',
  surface: '#F1EFF8',
  border: '#E3E0F0',
  borderLight: '#F1EFF8',
  divider: '#ECEAF4',

  // Text
  textPrimary: '#24205C',
  textSecondary: '#5F5C7A',
  textTertiary: '#9A97B3',
  textInverse: '#FFFFFF',
  textAccent: '#5547B8',

  // Claim type — desaturated, professional
  health: '#5547B8',   // hospitalisation (violet)
  opd: '#D85C91',      // outpatient (rose)

  // Functional
  success: '#059669',
  successLight: '#ECFDF5',
  warning: '#D97706',
  warningLight: '#FFFBEB',
  error: '#DC2626',
  errorLight: '#FEF2F2',
  info: '#3978C8',
  infoLight: '#EAF2FC',
};

// ─── Typography ───────────────────────────────────────────
export const Typography = {
  xs: 11,
  sm: 13,
  base: 15,
  md: 17,
  lg: 20,
  xl: 24,
  xxl: 28,
  xxxl: 34,
};

// ─── Spacing ──────────────────────────────────────────────
export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  xxxl: 48,
};

// ─── Border Radius ────────────────────────────────────────
export const Radius = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  full: 9999,
};

// ─── Shadows ──────────────────────────────────────────────
export const Shadow = {
  // Soft, layered shadows tinted with the brand indigo (iOS-style elevation)
  xs: { shadowColor: '#24205C', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 6, elevation: 1 },
  sm: { shadowColor: '#24205C', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.07, shadowRadius: 14, elevation: 3 },
  md: { shadowColor: '#24205C', shadowOffset: { width: 0, height: 12 }, shadowOpacity: 0.10, shadowRadius: 24, elevation: 6 },
  lg: { shadowColor: '#24205C', shadowOffset: { width: 0, height: 20 }, shadowOpacity: 0.16, shadowRadius: 36, elevation: 12 },
};

// Frosted-glass surfaces (pair with <GlassCard> for real blur)
export const Glass = {
  light: { backgroundColor: 'rgba(255,255,255,0.72)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.75)' },
  dark: { backgroundColor: 'rgba(255,255,255,0.10)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.20)' },
  tint: { backgroundColor: 'rgba(85,71,184,0.08)', borderWidth: 1, borderColor: 'rgba(85,71,184,0.12)' },
};

// ─── Helpers ──────────────────────────────────────────────

export const getStatusColor = (status: ClaimStatus): string => {
  const map: Record<ClaimStatus, string> = {
    draft: Colors.statusDraft,
    submitted: Colors.statusSubmitted,
    under_review: Colors.statusReview,
    info_required: Colors.statusInfoRequired,
    approved: Colors.statusApproved,
    rejected: Colors.statusRejected,
    paid: Colors.statusPaid,
  };
  return map[status];
};

export const getStatusLabel = (status: ClaimStatus): string => {
  const map: Record<ClaimStatus, string> = {
    draft: 'Draft',
    submitted: 'Submitted',
    under_review: 'Under Review',
    info_required: 'Info Required',
    approved: 'Approved',
    rejected: 'Rejected',
    paid: 'Payment Sent',
  };
  return map[status];
};

export const getStatusBg = (status: ClaimStatus): string => {
  const map: Record<ClaimStatus, string> = {
    draft: Colors.surface,
    submitted: Colors.infoLight,
    under_review: Colors.warningLight,
    info_required: Colors.errorLight,
    approved: Colors.successLight,
    rejected: Colors.errorLight,
    paid: Colors.successLight,
  };
  return map[status];
};

export const getClaimTypeColor = (type: ClaimType): string => {
  return Colors[type] || Colors.accent;
};

// Clean geometric type indicators
export const getClaimTypeLabel = (type: ClaimType): string => {
  const map: Record<ClaimType, string> = {
    health: 'Health',
    opd: 'OPD',
  };
  return map[type];
};

// Single letter abbreviation for avatar-style type indicators
export const getClaimTypeInitial = (type: ClaimType): string => {
  const map: Record<ClaimType, string> = {
    health: 'H',
    opd: 'O',
  };
  return map[type];
};