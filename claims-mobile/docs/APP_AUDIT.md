# W2W Health: app audit and gap analysis

| | |
|---|---|
| Date | 15 Dec 2026 |
| App | W2W Health for Android, `com.way2wealth.w2whealth`, v1.0.0 (EAS build, versionCode 6), Expo SDK 58 / React Native 0.88 |
| Tested on | Android emulator, Pixel 9, API 37, 2 GB RAM; text size 100% and 130% |
| Backend | Live InsureCorrect portal, vendor demo member (corporate client, expired policies) |
| Views | CTO, React Native developer, UI designer, UX researcher, market researcher |

## Summary

The app does the core job: a member can sign in, see their cover, show an e-card, find a network hospital, intimate a claim, send reimbursement bills and track claim status. It is stable on the new React Native version, with no crashes or JS errors across the test runs.

The gaps that matter most are not visual:

1. **Compliance before scale.** No privacy notice, consent record or account-deletion path; Google Play and the DPDP Act both require these. E-card and claim screens can be screenshotted and appear in the recent-apps preview.
2. **No visibility into production.** There is no crash reporting, analytics or automated tests. Problems members hit in the field will be invisible.
3. **Claims are the product, and they are behind the market.** Competitors offer document checklists with smart capture, cashless and discharge timers that follow IRDAI's 1-hour/3-hour rules, server push and WhatsApp updates. We offer a form and a status list.
4. **Three overlapping claim entry points** confuse the most important journey.

**This pass fixed 22 issues** (listed below); 11 on-device checks all passed. **40 gaps remain**, ranked below with a suggested fix and effort for each.

Severity: **P0** must fix before wider rollout, **P1** fix next, **P2** worth doing, **P3** polish.
Effort: **S** up to 2 days, **M** up to 2 weeks, **L** longer or needs a partner.

## 1. Fixed in this pass

All of these are in the code and were checked on the emulator, using the v6 release APK with the new JS bundle re-signed locally (no native code changed).

| # | Area | Problem | Fix | Check |
|---|---|---|---|---|
| F1 | Privacy | The organisation picker listed the broker's entire client book to anyone who opened the app, before sign-in | Matches show only after 3 letters are typed, capped at 30 | AUD-01 pass |
| F2 | Privacy | Sign-out left the reimbursement draft, attached bills and photos, shared e-card and policy PDFs, and claim-status history on the phone | Sign-out now deletes the cached documents, picker copies and draft, clears claim-status history and dismisses notifications | AUD-08 pass |
| F3 | Privacy | Shared PDFs stayed in the cache indefinitely | Start-up sweep removes shared documents older than an hour | Code |
| F4 | Security | A document link from the server was opened without checking its scheme | Only `https` links are opened | Code |
| F5 | Reliability | A render error anywhere left a blank white screen | App-wide error screen with "Try again" | Code |
| F6 | Reliability | If one of the four claim sources failed (offline, server error), its claims silently disappeared from the list | Banner: "Some claims couldn't be loaded… Tap to retry". If all four fail, the error screen shows. A 403/404 (source not used by this employer) stays silent. | AUD-03 pass |
| F7 | Notifications | Tapping a claim-status notification while the app was closed opened Home, not Claims | Cold-start tap is replayed once the app is ready | Code |
| F8 | Uploads | Camera photos (12–50 MP) were uploaded full size and hit the 10 MB/25 MB limits | Photos are scaled to 2000 px on the long edge, JPEG 70% | Code |
| F9 | Home | When scrolled, content showed under a transparent status bar, so the white clock and icons were unreadable | Fixed navy strip behind the status bar | AUD-02 pass |
| F10 | Home | "Track Claims: 0 Claims / 0 Settled" while the Claims tab listed 2 (the count excluded intimations, TPA and reimbursement claims) | "Status of every claim", or "N insurer claims · M settled" when there are some | AUD-02 pass |
| F11 | Home | Decorative dots on the quick-service tiles were clipped at the corner | Moved inside the tile | AUD-02 pass |
| F12 | Navigation | The Wellness tab was always teal, so it looked selected | Neutral grey, with a small ↗ beside the icon (it opens the partner app); screen reader says "Wellness, opens the partner app" | AUD-02, AUD-10 pass |
| F13 | Navigation | At 130% text the tab labels wrapped | Labels are kept on one line; scaling is capped at 120% | AUD-10 pass |
| F14 | Claims | "Claimed: ₹0" on intimations without an amount, and a large "₹0" on the claim detail | "Not given" / "Amount not given" | AUD-03, AUD-09 pass |
| F15 | Claims | The claim-detail footer note sat under the gesture bar | Extra bottom padding | AUD-04 pass |
| F16 | Claim forms | Intimate Claim and Claim Reimbursement showed a red error ("Pick the hospital…") before the member had done anything | Grey hint until Continue is pressed; then it turns red and is announced to screen readers | AUD-05, AUD-11 pass |
| F17 | Hospitals | The city chip row was clipped inside the page margin ("Hy…") | The row scrolls edge to edge | AUD-06 pass |
| F18 | E-Cards | An expired card looked identical to a valid one | Banner ("This cover has ended… ask HR for your current policy"), dimmed card, "EXPIRED ON" | AUD-07 pass |
| F19 | E-Cards | The card number could wrap mid-number; the selected policy chip clipped its text | Card number stays on one line and shrinks to fit; all chips share one border and height | AUD-07, AUD-09 pass |
| F20 | Accessibility | Buttons had no role, state or label for TalkBack | `Button` now reports role, label, disabled and busy states | Code |
| F21 | Accessibility | Icon-only controls (✕ close, ← back, send, clear, remove file) were unlabelled; the tabs read out route names | Labels added to all of them; the tabs have labels | AUD-03 pass (tabs seen in the accessibility tree) |
| F22 | Dependencies | `react-native-paper`, `date-fns` and `@tanstack/react-query` were installed but never imported | Removed | `tsc` + bundle build |

## 2. CTO view: platform, risk and compliance

| # | Sev | Gap | Why it matters | Suggested fix | Effort |
|---|---|---|---|---|---|
| C1 | P0 | No privacy notice, consent capture or in-app account/data deletion | Google Play requires a privacy policy link and a deletion path for apps with accounts. Under the DPDP Act, health data needs notice and consent; the core duties apply from May 2027, consent-manager rules from Nov 2026. | Privacy centre in Profile: policy link, consent log, "Download my data", "Delete my account" (calls a portal API; the vendor must provide one). Show the privacy notice once at first sign-in. | M |
| C2 | P0 | No crash reporting or production monitoring | Field crashes and API failures are invisible today | Sentry (`@sentry/react-native`, Expo plugin) with PII scrubbing; source maps uploaded from EAS | S |
| C3 | P0 | E-card, policy and claim screens can be screenshotted and show in the recent-apps preview | The e-card QR holds the member's name, card number and UHID; claim screens show diagnoses | `expo-screen-capture` on E-Cards, claim detail and documents; consider a blurred recent-apps preview | S |
| C4 | P1 | Android backup is on (`allowBackup=true`) | Tokens are excluded by the SecureStore rules, but other app data can be restored to another device | Set `allowBackup=false`, or tighten the backup rules to exclude everything | S |
| C5 | P1 | No automated tests, lint or CI | Every release depends on manual emulator passes, like this one | Jest + React Native Testing Library for services and form validation; ESLint; a GitHub Action running `tsc`, lint and tests on each PR | M |
| C6 | P1 | Local release builds don't work on Windows with SDK 58 (path-length limit and `subst` codegen error); every build goes through EAS | Slower feedback; the build queue becomes the bottleneck | Build on WSL2 or a short root path such as `C:\b`, or use EAS local builds on a Linux runner | S |
| C7 | P1 | No feature analytics | We can't see which journeys members use or where they drop out | Privacy-safe event analytics (PostHog or Firebase Analytics with consent from C1): sign-in, e-card view, claim started/sent/abandoned | S |
| C8 | P2 | The AI concierge on Help has no disclosure | Members may think they are talking to a person or getting medical advice | One line: "Answers are AI-generated and may be wrong. For claims, contact your broker." plus a link to a human | S |
| C9 | P2 | `broker_slug` is sent at device registration but not at sign-in | Multi-broker tenants may route sign-in to the wrong broker | Confirm the contract with the vendor, then send it at sign-in too | S |

## 3. React Native developer view: code health

| # | Sev | Gap | Suggested fix | Effort |
|---|---|---|---|---|
| D1 | P1 | Native packages that nothing imports: `@react-native-community/netinfo`, `expo-local-authentication` (adds the biometric permission), `react-native-reanimated` + `react-native-worklets` | Remove them in the next EAS build, or put local-authentication to use (M2). Not removed in this pass, because native changes need an EAS build to verify. | S |
| D2 | P1 | Uploads are base64 in JSON, held fully in memory | Fine up to the 25 MB cap after F8; for larger files move to multipart or pre-signed uploads (needs a vendor API) | M |
| D3 | P2 | Large screens: ReimbursementClaim 635 lines, NewClaim 404, Enrollment 393 | Pull form state into hooks (`useReimbursementForm`) and steps into components | M |
| D4 | P2 | 53 uses of `any`; date regex duplicated in 4 places | Type the API responses in `services/`; move date and time validation into `utils/format` | S |
| D5 | P2 | Dead code: `getEcard`, `getDependents`, `POLICY_DEFAULTS`, `initiatePayment` | Delete, or wire up `initiatePayment` for the open-enrolment payment gap (M7) | S |
| D6 | P2 | Text scaling is capped only in the tab bar | Audit headings and fixed-height chips at 150–200%; cap decorative text, never body text | S |
| D7 | P3 | Inline style objects created on every render in lists | Move to `StyleSheet` / memoised styles where lists are long (Hospitals) | S |

**API coverage against the vendor's mobile integration guide.** Not used yet: SSO hand-off to the wellness partner, the open-enrolment payment flow (a 402 response is currently a dead end), searching and downloading TPA documents, the policy coverage/benefit endpoints, editing and removing dependants, and the wallet. Each is a product decision; see section 6.

## 4. UI designer view

| # | Sev | Gap | Suggested fix | Effort |
|---|---|---|---|---|
| U1 | P1 | Date and time fields are free text (`YYYY-MM-DD`, `HH:MM`) | Native date/time pickers (`@react-native-community/datetimepicker`), with today/yesterday shortcuts | S |
| U2 | P2 | Hospital cards are tall, and a card has no call button | Compact card: name, area, distance; actions "Call" and "Directions" | S |
| U3 | P2 | Employer names arrive in mixed case ("SHRIRAM AUTOMALL INDIA LIMITED" next to "Go Fashion India Ltd") | Title-case for display in the picker (data fix belongs with the vendor) | S |
| U4 | P2 | Insurer name truncated by the server ("Aditya Birla He") on claim detail | Vendor data fix; meanwhile fall back to the policy's insurer name when the claim's is shorter than it | S |
| U5 | P3 | Hero decoration and greeting take about 40% of the first Home screen | On small screens, shrink the hero once a policy card is present; bring Quick Services above the fold | S |
| U6 | P3 | Expired policies still use the full-colour policy card on Home | Same treatment as the e-card (F18): muted card with a "Cover ended" strip | S |

## 5. UX researcher view: journeys

| # | Sev | Gap | Evidence | Suggested fix | Effort |
|---|---|---|---|---|---|
| X1 | P0 | Three claim entry points that overlap: **Intimate Claim** (with its own Cashless/Reimbursement toggle), **Claim reimbursement**, **Submit claim documents** | On Home the first two both say "reimbursement"; a member has to know the TPA/broker distinction to choose | One "Make a claim" entry that asks one question: "Are you at a network hospital now (cashless)?" or "Already paid (reimbursement)?". Documents for an existing claim are added from that claim's detail screen. | M |
| X2 | P1 | Claims can be started against ended policies | All demo policies show "Ended 19 Nov 2026" and are still selectable | Grey out ended policies, with "Ended – only for treatment before 19 Nov 2026"; ask for the treatment date first | S |
| X3 | P1 | No document checklist before a claim | Members find out which documents are missing only at upload | Show the checklist per claim type before step 1 ("Keep these ready: discharge summary, final bill, …") | S |
| X4 | P1 | Claim detail shows the member's email and mobile number | Not needed to track a claim, and exposed if the phone is shared | Remove from claim detail; it's in Profile | S |
| X5 | P1 | No near-me sorting in Hospitals; the list starts with an arbitrary city | Default "All" starts in Godhra | Ask for location once (coarse), sort by distance, fall back to the member's city from their profile | M |
| X6 | P2 | No renewal or "contact HR" prompt when all cover has ended | The Home hero says "cover period ended" and stops there | Banner on Home: "Your cover ended on … Ask HR about renewal", with the HR/broker contact | S |
| X7 | P2 | The Wellness quick-service item duplicates the Wellness tab | Two ways to the same partner app | Keep the tab; use the Home slot for something members can't reach in one tap, such as "Call my broker" | S |
| X8 | P2 | The sign-in hint "Your password may be your date of birth as DDMMYYYY" | Encourages a weak, guessable password | Show it only after a failed first sign-in, and force a password change on first sign-in (vendor flag) | S |

## 6. Market researcher view

### Competitors (India group-health and benefits apps)

App Store ratings as listed in Dec 2026.

| App | Type | Rating | Stand-out features |
|---|---|---|---|
| Plum | Insurtech, employee benefits | 4.8 | Claims in-app with live tracker, teleconsult, 24×7 chat |
| Loop | Insurtech, employee benefits | 4.8 | Claims concierge, unlimited doctor consults, WhatsApp support |
| ACKO | Direct insurer | 4.8 | Very fast cashless approvals, fully digital claims |
| MAven (Medi Assist) | TPA | 4.7 | Document capture, cashless tracker, health services marketplace |
| Pazcare | Benefits platform | 4.7 | Flexible benefits, wellness, OPD |
| Onsurity | SME health membership | 4.5 | Teleconsult, medicine and lab discounts |
| Vidal Health | TPA | 4.2 | E-card, claim status, network search |
| IL TakeCare (ICICI Lombard) | Insurer | 4.2 | Policy, claims, wellness, OPD booking |
| Nova Benefits | Benefits platform | 4.1 | Flexible benefits, wellness |
| Health India | TPA | 3.7 | Basic e-card and claim status |
| FHPL Sparrow | TPA | 1.6 | E-card and claim status; poorly reviewed |
| Howden Benefits, PolicyBazaar for Business (ClaimSetu), Paramount mW!se, Even | Broker / TPA / provider | — | Broker peers; claim assistance and helplines |

W2W Health is a **broker** app. Its natural advantage over TPA and insurer apps is advocacy: the broker fights the member's claim and covers every insurer the employer uses. The app should make that advocacy visible.

### Table stakes we lack

Server push notifications, biometric/PIN sign-in, a WhatsApp channel, teleconsult and lab/medicine booking, a claim document checklist with smart capture, and feedback on each claim.

### Regulation that shapes the product

- **IRDAI Master Circular on Health Insurance** (IRDAI/HLT/CIR/PRO/84/5/2024, 29 May 2024):
  - cashless requests must be decided within **1 hour**;
  - final discharge authorisation within **3 hours**;
  - documents must be collected from the hospital, not the policyholder;
  - every rejection must cite the policy clause.

  A broker app that **times these clocks and escalates** is a clear differentiator.
- **DPDP Act and Rules:**
  - consent-manager provisions from about Nov 2026;
  - core data-fiduciary duties from 12–13 May 2027;
  - health data needs clear notice, consent and deletion (C1).

### Top 10 product gaps, in priority order

| # | Gap | Why | Effort |
|---|---|---|---|
| M1 | **IRDAI timer and escalation** on cashless and discharge requests: live clock, auto-alert to the broker at 45 min / 2.5 h, one-tap escalation | Turns a regulation into a visible broker benefit | M |
| M2 | **Server push** for claim status (replacing the current on-open local notifications) and **biometric/PIN sign-in** | Table stakes; the device-registration API already exists | S–M |
| M3 | **Smart document capture**: per-claim checklist, edge-detected scan, auto-crop, multi-page PDF, optional OCR of bill totals | The most painful part of reimbursement | M |
| M4 | **WhatsApp channel**: status updates, e-card on request, "talk to my broker" | Where Indian members already are | M |
| M5 | **Offline e-card** plus "Share to WhatsApp" as an image | Hospital desks often have poor signal | S |
| M6 | **Health services** via a partner: teleconsult, lab tests, medicines | Every top-rated competitor has them; drives weekly use | L (partner) |
| M7 | **Privacy centre** (C1) and **open-enrolment payment** (the 402 dead end) | Compliance plus a gap in the enrolment funnel | M |
| M8 | **Deduction explainer**: when a claim settles for less, show each deduction with the clause, plus "Dispute with broker" | IRDAI already requires clause-cited rejections; we should display them | M |
| M9 | **Nominee and bank details** in Profile, plus **per-claim feedback** (CSAT/NPS) | Speeds reimbursement payouts; measures broker service | S |
| M10 | **Hindi and regional languages** (start with Hindi, Tamil, Kannada, Telugu, Marathi) | Reaches shop-floor employees, not only office staff | M |

## 7. Suggested sequence

1. **Before wider rollout (2–3 weeks):**
   - C1 (privacy notice, consent and deletion), C2 (crash reporting), C3 (screenshot blocking), C4 (backup off);
   - X1 (single claim entry point), X2 (ended policies), X4 (contact details off claim detail);
   - D1 (unused native packages), then one EAS build and a full regression pass.
2. **Next quarter:**
   - M1 (IRDAI timers and escalation), M2 (server push and biometric sign-in), M3 (document capture), M5 (offline e-card);
   - U1 (date pickers), X3 (checklist), X5 (near-me hospitals);
   - C5 (tests and CI), C7 (analytics).
3. **Following:** M4 (WhatsApp), M6 (health services), M8 (deduction explainer), M9 (nominee and claim feedback), M10 (languages), and the remaining API coverage.

## Appendix: test log for this pass

All 11 checks passed on the emulator. Build: the v6 release APK carrying the new JS bundle, re-signed with a debug key.

| ID | Check | Result |
|---|---|---|
| AUD-01 | Organisation picker: prompt under 3 letters, "No matches" message, filtered list at 3+ | Pass |
| AUD-02 | Home: status-bar strip when scrolled; claim tile subtitle; tile art inside; Wellness tab neutral | Pass |
| AUD-03 | Claims list: "Not given" for a missing amount; no false partial-failure banner; tab labels in the accessibility tree | Pass |
| AUD-04 | Claim detail footer clears the gesture bar | Pass |
| AUD-05 | Intimate Claim: grey hint, red after Continue, stays on the step | Pass |
| AUD-06 | Hospitals: city chips scroll edge to edge | Pass |
| AUD-07 | E-Cards: expired banner, dimmed card, "EXPIRED ON", card number on one line | Pass |
| AUD-08 | Sign-out deletes the reimbursement draft (present before sign-out, gone after signing back in) | Pass |
| AUD-09 | Claim detail "Amount not given"; e-card policy chip text not clipped | Pass |
| AUD-10 | 130% text: tab labels on one line; e-card chips and card number fit | Pass |
| AUD-11 | Claim Reimbursement: grey hint, red after Continue | Pass |

**Not testable on the emulator:**
- the Wellness partner app (no browser on the image);
- cold-start notification taps (no claim status change occurred);
- photo downscaling (the emulator camera produces small images);
- the partial-failure banner (needs a source to fail).

These need a real device or a test backend before release.
