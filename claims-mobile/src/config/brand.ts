// Names shown on the policy card, e-cards and footers. Change these in one place.
export const BRAND = {
  appName: 'W2W Health',
  // Smart CRM tenant: the API host selects the tenant DB; the slug is sent on login/config
  brokerSlug: 'insurecorrect',
  broker: 'Way2Wealth Insurance Brokers Pvt Ltd',
  tpa: 'Medi Assist Insurance TPA Pvt Ltd',
  insurer: 'ICICI Lombard General Insurance',
  supportEmail: 'claims@way2wealth.com',
  supportPhone: '1800-000-0000',
  // Group personal accident (GPA) claims go through the broker, so employees don't see
  // GPA policies anywhere in the app (matches the web portal).
  hidePersonalAccident: true,
  // Wellness tab hands off to the wellness partner app. Set the app's deep link
  // (opened when installed) and the store pages used as a fallback. Leave the App Store
  // link empty until the partner app is on iOS: iPhone members then see a message instead.
  wellnessAppUrl: 'https://wellness.way2wealth.com/app',
  wellnessStoreUrl: 'https://play.google.com/store/apps/details?id=com.way2wealth.wellness',
  wellnessAppStoreUrl: '',
};

// Defaults applied to a corporate group mediclaim policy until the HR / TPA
// enrolment feed supplies the real values.
export const POLICY_DEFAULTS = {
  sumInsured: 500000,
  familyDefinition: '1 + 3 (Self, Spouse, 2 Kids / Parents)',
  day1Coverage: 'PED & Maternity Waived Off',
  corporateBuffer: 'Available (Subject to HR Approval)',
};
