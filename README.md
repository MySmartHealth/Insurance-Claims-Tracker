## W2W Health

Corporate employee-benefits insurance app for Way2Wealth Insurance Brokers, built with React Native (Expo SDK 55) and TypeScript.

Employees sign in with the login shared by HR and get their group mediclaim, OPD and other corporate policies, digital e-cards for every covered member, claim intimation and tracking, the insurer's cashless hospital network, and their broker/TPA escalation contacts.

## Backend

The app talks directly to the InsureCorrect / Smart CRM member API (JWT) at `https://insurecorrect.smart-crm.in`:

| Screen | Endpoint |
|---|---|
| Sign in | `POST /api/v2/auth/login/` (`username` = mobile or Portal Login ID, `password`, optional `entity_name`), `POST /api/v2/auth/token/refresh/` |
| Home, Policy, E-Cards | `GET /api/v2/member/dashboard/` (member + policies with coverage and beneficiaries) |
| Claims Center | `GET /api/v2/member/claims/`, `GET/POST /api/v2/member/claim-intimation/` |
| Hospitals | `GET /api/v2/member/hospitals/?search=&city=&page=` |
| E-card PDF | `GET /api/v2/member/ecard/download/?policy_no=&certificate_no=` |
| Escalation | `GET /api/v2/member/escalation/` |
| Profile | `GET/PATCH /api/v2/member/profile/`, `GET/POST /api/v2/member/dependents/` (life-event request) |
| Claim documents | multipart `POST /api/v3/insurance/ops/prepost-claim/` with `documents` + `document_types` (confirm path with InsureCorrect) |
| Help | `POST /api/v3/ai-benefits/concierge/chat/` (Care Concierge) + in-app FAQ |
| Online enrolment | `POST /api/v2/member/enrollment/validate/` (enrolment code + employee ID + DOB) → window + plan/add-on config; `draft`, `submit`, `submission-status`, `payment/initiate` with `enrollment_session_token` |

Change the host in `claims-mobile/src/services/api.ts`. Broker, TPA and insurer display names, and the Wellness partner app links (`wellnessAppUrl`, `wellnessStoreUrl`), live in `claims-mobile/src/config/brand.ts`.

Claim status alerts: the app registers an Expo push token (shown under Profile → Help & notifications) and also raises local notifications when a claim status changes between refreshes. Server-side push needs an endpoint on the portal to store the token.

## Project layout

```
claims-mobile/
  App.tsx                  session restore + providers
  src/services/api.ts      axios client, token storage, refresh on 401
  src/services/member.ts   typed member API calls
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
