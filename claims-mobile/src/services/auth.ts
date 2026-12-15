import { api, session } from './api';
import { BRAND } from '../config/brand';
import { wipeLocalData } from './localData';

// Employee authentication per the Smart CRM mobile contract (§3–§5).

export interface AuthResult {
  token: string;
  refresh_token: string;
  user?: { id: number; username: string; email: string; name: string; role: string };
  must_change_password?: boolean;
  must_verify_contact?: boolean;
  registered_email?: string;
  registered_phone?: string;
}

export interface MobileConfig {
  broker: { slug: string; brand_name: string; logo_url: string; primary_color: string; secondary_color: string };
  features: { otp_login?: boolean; push_notifications?: boolean; ai_chat?: boolean; enrollment?: boolean; claim_intimation?: boolean; payment_gateway?: boolean };
}

export const getMobileConfig = async () => (await api.get<MobileConfig>('/api/v2/mobile/config/', { params: { slug: BRAND.brokerSlug } })).data;

// Password login. username = Portal Login ID, verified email or verified phone
// (EmpId is rejected with portal_key=employee). Returns onboarding flags.
export const loginWithPassword = async (username: string, password: string, entityName?: string) => {
  const { data } = await api.post<AuthResult>('/api/v2/auth/login/', {
    username: username.trim(),
    password,
    portal_key: 'employee',
    ...(entityName ? { entity_name: entityName } : {}),
  });
  await session.save(data.token, data.refresh_token);
  return data;
};

// Passwordless email OTP (§5.2)
export interface OtpChallenge {
  message: string;
  challenge_id: string;
  sent: boolean;
  masked_email?: string;
  validity_minutes?: number;
  resend_after_seconds?: number;
}

export const requestEmailOtp = async (username: string, entityName?: string) =>
  (await api.post<OtpChallenge>('/api/v2/auth/employee/otp/request/', { username: username.trim(), ...(entityName ? { entity_name: entityName } : {}) })).data;

export const verifyEmailOtp = async (challengeId: string, otp: string) => {
  const { data } = await api.post<AuthResult>('/api/v2/auth/employee/otp/verify/', { challenge_id: challengeId, otp: otp.trim() });
  await session.save(data.token, data.refresh_token);
  return data;
};

// Self-signup → Portal Login ID (§4.2b)
export interface SignupInput {
  name: string;
  emp_id: string;
  company: string;
  dob: string; // DDMMYYYY
  gender: 'Male' | 'Female';
  email: string;
  phone: string;
  password: string;
  confirm_password: string;
}

export const employeeSignup = async (input: SignupInput) =>
  (await api.post<{ message: string; portal_login_id: string; email: string; phone: string; company: string; email_sent: boolean }>('/api/v2/auth/employee/signup/', input)).data;

// Forgot password by OTP (§5.4)
export const requestPasswordReset = async (username: string, entityName?: string) =>
  (await api.post('/api/v2/auth/password-reset/request/', { username: username.trim(), ...(entityName ? { entity_name: entityName } : {}) })).data;

export const confirmPasswordReset = async (username: string, otp: string, newPassword: string, entityName?: string) =>
  (await api.post<{ message: string }>('/api/v2/auth/password-reset/confirm/', { username: username.trim(), otp: otp.trim(), new_password: newPassword, ...(entityName ? { entity_name: entityName } : {}) })).data;

// First-login onboarding (§5.3)
export const getOnboardingStatus = async () => (await api.get('/api/v2/auth/onboarding/status/')).data;

export const sendOnboardingEmailOtp = async (email: string, phone: string) =>
  (await api.post('/api/v2/auth/onboarding/send-email-otp/', { email: email.trim(), phone: phone.trim() })).data;

export const completeOnboarding = async (p: { new_password: string; confirm_password: string; email: string; phone: string; otp?: string }) =>
  (await api.post('/api/v2/auth/onboarding/complete/', { ...p, email: p.email.trim(), phone: p.phone.trim(), ...(p.otp ? { otp: p.otp.trim() } : {}) })).data;

// Push device registration (§4.5)
export const registerDevice = async (fcmToken: string, deviceType: 'android' | 'ios', deviceId?: string) =>
  (await api.post('/api/v2/mobile/device/register/', { fcm_token: fcmToken, device_type: deviceType, device_id: deviceId, broker_slug: BRAND.brokerSlug })).data;

export const unregisterDevice = async (fcmToken: string) => (await api.post('/api/v2/mobile/device/unregister/', { fcm_token: fcmToken })).data;

// Logout blacklists the refresh token (§5)
export const logoutSession = async () => {
  try {
    if (session.refresh) await api.post('/api/v2/auth/logout/', { refresh: session.refresh });
  } catch {
    // token may already be invalid; clearing locally is what matters
  }
  await session.clear();
  await wipeLocalData();
};

export const PORTAL_ID_RE = /^[A-HJ-NP-Z2-9]{6}$/i;
