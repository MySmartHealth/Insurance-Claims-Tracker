## W2W Health

Corporate employee-benefits insurance app for Way2Wealth Insurance Brokers, built with React Native (Expo SDK 55) and TypeScript.

Employees sign in with the login shared by HR and get their group mediclaim, OPD and other corporate policies, digital e-cards for every covered member, claim intimation and tracking, the insurer's cashless hospital network, and their broker/TPA escalation contacts.

## Backend

The app follows the **Smart CRM Mobile App API Integration** guide (`# Smart CRM Mobile App API Integration.txt`, v3.0) against the InsureCorrect tenant `https://insurecorrect.smart-crm.in` (broker slug `insurecorrect`).

| Area | Endpoints |
|---|---|
| Startup | `GET /api/v2/mobile/config/?slug=insurecorrect` (feature flags) |
| Sign in | `POST /api/v2/auth/login/` with `portal_key: "employee"` (+ `entity_name`); username = Portal Login ID, verified email or phone, never EmpId |
| Email-code login | `POST /api/v2/auth/employee/otp/request/` → `/verify/` |
| Sign up | `POST /api/v2/auth/employee/signup/` → Portal Login ID |
| Forgot password | `POST /api/v2/auth/password-reset/request/` → `/confirm/` |
| First-login onboarding | `/api/v2/auth/onboarding/status|send-email-otp|complete/` when `must_change_password` / `must_verify_contact` |
| Tokens | Bearer access (60 min); `POST /api/v2/mobile/auth/token/refresh/` rotates both tokens; stored in Keystore/Keychain (expo-secure-store) |
| Push | `POST /api/v2/mobile/device/register|unregister/` with the FCM/APNs token |
| Home, Policy, E-Cards | `GET /api/v2/member/dashboard/`, `/policies/<no>/terms/`, `/policies/<no>/documents/<doc_key>/`, `/ecard/download/` |
| Claims (canonical) | `/api/v2/member/tpa-claims/`: `intimate` → `prepost` (bank) → `documents` (base64) → `status` / `query` |
| Claim history | `GET /api/v2/member/claims/`; legacy broker notifications `/claim-intimation/` are shown read-only |
| Hospitals, escalation, downloads | `/hospitals/`, `/escalation/`, `/downloads/`, `/non-cashless-forms/` |
| Profile & family | `GET/PATCH /profile/`, `GET/POST /dependents/` (201 or 202 pending HR) |
| Online enrolment | `GET /member/enrollment-status/`; `/member/enrollment/validate|draft|submit|payment/*` with `X-Enrollment-Session-Token` |
| Help | `POST /api/v3/ai-benefits/concierge/chat/` (when `ai_chat` is enabled) + in-app FAQ |

Change the host in `claims-mobile/src/services/api.ts`. Broker, TPA and insurer display names, the broker slug and the Wellness partner app links live in `claims-mobile/src/config/brand.ts`.

Push needs Firebase Cloud Messaging for `com.way2wealth.w2whealth` (`google-services.json`); without it the app still raises local alerts when a claim status changes.

## Project layout

```
claims-mobile/
  App.tsx                  session restore + providers
  src/services/api.ts      axios client, token storage, refresh on 401
  src/services/auth.ts     login, OTP, signup, reset, onboarding, push devices
  src/services/member.ts   member data (dashboard, policies, e-card, hospitals, …)
  src/services/tpaClaims.ts TPA claim submission (intimate → prepost → documents → status)
  src/services/enrollment.ts online enrolment
  src/store/useAuthStore   session + cached dashboard
  src/screens/             dashboard, ecards, claims, hospitals, policy, support, profile, auth
  src/components/          Icon (SVG), Button, Input, ClaimCard
claims-backend/            legacy Node/Firebase API (not used by the app)
```

## Run locally

```bash
cd claims-mobile
npm install
npx expo start            # Metro bundler
npx expo run:android      # or build with android/gradlew assembleDebug and install the APK
```

The generated `android/` project is committed; re-run `npx expo prebuild --platform android` after changing native config in `app.json`. `android/gradle.properties` is tuned for machines with limited RAM.

## Builds

EAS profiles are in `claims-mobile/eas.json` (`development`, `preview` APK, `production` AAB):

```bash
eas build --platform android --profile preview
```

## Screens

| Home | Claims Center | E-Card |
|---|---|---|
| Policy card with sum insured and balance, quick services, family floater | Track claims and intimations, cashless or reimbursement intimation | Per-policy, per-member TPA health ID with QR and PDF download |
