# W2W Health: emulator test report

| | |
|---|---|
| Date | 13 Dec 2026 |
| Build | Local debug APK (`com.way2wealth.w2whealth`), JS served by Metro from `Main` @ `4324440` plus the fixes below |
| Device | Android emulator Pixel 9, API 37, x86_64, 2 GB RAM, Gboard |
| Backend | `https://insurecorrect.smart-crm.in` (live), vendor demo member of Vivriti Capital Limited |
| Method | Scripted UI drive over adb (tap, type, UI-hierarchy dump, screenshot) |

**Result:** 41 test cases. 31 passed first time. 10 failed, caused by **9 distinct bugs**; all 9 are fixed and every retest passes. Separately, 3 backend data or service issues are logged for the vendor.

## Safety limits during the run

These actions would have created real records at the insurer or HR, so testing stopped one step short of them:

- **Submit to TPA** (`tpa-claims/intimate`): the form was tested up to the Review step.
- **Dependant request:** the Submit button was confirmed enabled but not pressed.
- **Profile edit:** opened, then cancelled.
- **Password reset and signup:** used an unknown email and a non-existent employee only.

## Bugs fixed

| ID | Severity | Where | Problem | Fix |
|---|---|---|---|---|
| BUG-01 | High | Home, Policy, E-Cards | A policy that ended on 19 Nov 2026 still showed **Active**, and the hero said "4 active policies". The app displayed the server `status` without checking the end date. | `isPolicyEnded()` and `policyStatusLabel()` in `utils/format.ts`. An ended policy shows **Expired**. The e-card says "EXPIRED ON". The hero reads "4 policies · cover period ended". The claim picker marks "Ended 19 Nov 2026". |
| BUG-02 | Low | Home, E-Cards, Policy | OPD policy labelled "OPD · OPD" because the product name equals the policy kind. | `policyNameWithKind()` drops the duplicate. The Home tile shows the insurer name instead. |
| BUG-03 | Medium | Claim detail (legacy intimations) | Showed raw server keys ("Ins Co", "Emp Id"), "Policy Id 0", ISO dates and amounts without ₹ formatting. | Readable labels; every ISO date formatted; amounts shown in ₹; zero ids hidden. |
| BUG-04 | **High** | Intimate claim, TPA claim, Dependant request, Profile edit, Enrolment | On Android edge-to-edge the keyboard covered the lower fields and the Continue/Submit footer; the claim amount was typed blind. A first fix using `KeyboardAvoidingView` left a ~200 px gap under the footer after the keyboard closed. | New `components/KeyboardAware.tsx`. On Android it pads by the keyboard height from show/hide events; on iOS it uses `KeyboardAvoidingView`. Applied to all 5 form screens. |
| BUG-05 | Medium | Intimate claim, Details step | (a) Continue stayed disabled with no reason given. (b) Admission dates outside the policy period were accepted, so the claim would be rejected by the insurer. | (a) The first blocking problem appears above the footer: hospital, diagnosis, date format, policy period, discharge before admission, time format, amount. (b) The admission or treatment date must fall within the policy period. |
| BUG-06 | Low | Claim Review, Policy disclaimer | "…Insurance Co.." double full stop after insurer names that end in a period. | Trailing periods trimmed. |
| BUG-07 | Medium | Tab bar (Android) | Android has no live blur, so the translucent tab bar let the tiles behind it show through the tab labels. | Near-opaque tab bar on Android; iOS keeps the glass blur. |
| BUG-08 | **High** | Hospitals, Policy, Downloads, Escalation, Help | `Linking.openURL` errors were never caught. With no maps, browser or mail app, "Get directions", phone, email and document links **did nothing**; the log showed an uncaught "Could not open URL" rejection. | New `utils/links.ts`. `openMap` tries `geo:` and then Google Maps on the web. `openPhone` and `openEmail` show the number or address if nothing can open them. `openDocument` resolves relative server paths and refuses non-http(s) links. All 9 call sites updated. |
| BUG-09 | Medium | Dependant request | Submit stayed disabled with no reason given; future dates of birth and event dates were accepted. | Inline reason above the button; future dates rejected. |

Also fixed: `todayISO()` used the UTC date, so between 00:00 and 05:30 IST it returned yesterday's date. That date is the default admission and event date. It now uses the local date.

## Backend and vendor findings (no app change)

| ID | Finding |
|---|---|
| CLAIM-03 | The legacy intimation field `InsCo` is stored truncated ("Aditya Birla He"), probably a column-length limit. |
| POL-02 | Policy-terms highlights contain unfilled values: "Max Entry Age: Limit upto years.", "room rent … INR cap.", "Pre/post hospitalization days." |
| HELP-02 | `/api/v3/ai-benefits/concierge/chat/` answers every question with its own "having trouble processing" fallback for this tenant. The v3.0 contract doesn't specify this endpoint. |
| ECARD-02 | `ecard/download` returns 424 (the TPA e-card service is down). The app handles this correctly with an "E-card PDF unavailable" message and a share-details fallback. |

## Observations not changed (product decisions)

- **Closing the claim form discards entries:** tapping ✕ on Intimate Claim throws away a half-filled form without asking first.
- **"Create account" link is below the fold:** on a 6.3" phone you must scroll the sign-in screen to reach "Create account".
- **The demo member's policies all ended on 19 Nov 2026:** claims for current dates are now correctly blocked by BUG-05. Retesting a live claim needs a member whose policy is in force.

## Test cases

| ID | Area | Result | Notes |
|---|---|---|---|
| AUTH-01 | Login layout | PASS | Contract copy; Password / Email code modes; organisation picker; forgot-password and create-account links |
| AUTH-02 | Empty sign-in | PASS | "Required" alert |
| AUTH-03 | Employee ID as username | PASS | Rejected before calling the server, with guidance |
| AUTH-04 | Wrong password | PASS | "Sign in failed" with the server message |
| AUTH-05 | Email-code mode | PASS | Correct label and "Email me a code" |
| AUTH-06 | Phone number in email-code mode | PASS | Blocked (§5.2) |
| AUTH-07 | Sign in with Portal Login ID | PASS | Lands on Home; no onboarding gate |
| HOME-01 | Home dashboard | PASS | Hero, policy card, other policies, quick services, family, benefits |
| HOME-02 | Policy status | FAIL → PASS | BUG-01 |
| HOME-03 | Enrolment banner | PASS | Hidden while enrolment is closed |
| HOME-04 | OPD tile label | FAIL → PASS | BUG-02 |
| UI-01 | Tab bar legibility | FAIL → PASS | BUG-07 |
| ECARD-01 | E-card render | PASS | One tab per policy |
| ECARD-02 | E-card PDF download | PASS | 424 handled |
| ECARD-03 | Share card details | PASS | Android share sheet |
| ECARD-04 | OPD subtitle, expiry label | FAIL → PASS | BUG-01, BUG-02 |
| CLAIM-01 | Claims Center | PASS | Legacy intimations shown as "Broker notification"; empty TPA list causes no error |
| CLAIM-02 | Claim detail | FAIL → PASS | BUG-03 |
| CLAIM-04 | Form keyboard handling | FAIL → PASS | BUG-04 |
| CLAIM-05 | Details validation | FAIL → PASS | BUG-05 |
| CLAIM-06 | Review copy | FAIL → PASS | BUG-06 |
| CLAIM-07 | Review step | PASS | Summary correct; not submitted |
| DOCS-01 | Claim documents with no TPA claim | PASS | Guidance plus "Intimate a claim" button |
| HOSP-01 | Hospital list | PASS | 18,863 network hospitals |
| HOSP-02 | City filter, search, empty state | PASS | |
| HOSP-03 | Get directions | FAIL → PASS | BUG-08 |
| POL-01 | Policy screen | PASS | Status now expiry-aware |
| POL-03 | Policy documents | PASS | Policy copy opens as PDF; missing documents say "not uploaded yet" |
| POL-04 | Terms link, full terms | PASS | BUG-08 fallback works |
| DL-01 | Downloads & forms | PASS | Empty states |
| ESC-01 | Escalation contacts | PASS | Email fallback (BUG-08) |
| HELP-01 | FAQ, search, concierge | PASS | Concierge reply quality is a backend issue (HELP-02) |
| PROF-01 | Profile, edit | PASS | Fields stay above the keyboard; cancelled without saving |
| DEP-01 | Dependant request validation | FAIL → PASS | BUG-09; not submitted |
| ENR-01 | Enrolment, closed window | PASS | |
| PERSIST-01 | Relaunch keeps the session | PASS | Secure-store |
| OUT-01 | Sign out | PASS | Confirmation, then the login screen |
| OUT-02 | Relaunch after sign-out | PASS | Tokens cleared |
| FP-01 | Forgot password | PASS | Response doesn't reveal whether an account exists; code, length and mismatch checks |
| SIGNUP-01 | Create account | PASS | Validation; organisation picker; 404 for an employee not on the roster |

Screenshots (`t-2xx`/`t-3xx-*.png`) and the raw results log are kept outside the repository because they show member data.

## Addendum (13 Dec): reimbursement claims

The web portal gained a "Claim reimbursement" page: the member sends bills and documents, and the broker files the claim with the insurer. The endpoints (`/api/v2/member/reimbursement-claims/`: `options/`, list, multipart submit, `<id>/documents/<doc>/`) are not in the v3.0 integration guide; the app follows the portal's own code. The app now has a 4-step **Claim Reimbursement** form (Patient, Treatment, Documents, Review), reached from Claims and from Home → More. Reimbursement claims appear in Claims, and their detail shows the broker's note and the documents sent.

Tested on all three Vivriti demo accounts. **No claim was sent**: sending would reach Way2Wealth staff.

| ID | Area | Result | Notes |
|---|---|---|---|
| RC-01 | Entry points and policy list | PASS | VNL: Group Activ Health and OPD; VCL: OPD, Group Activ Health, Modular Construct "Option: Maternity". GPA is not offered (server decides). Ended policies are marked |
| RC-02 | Treatment validation | PASS | Missing hospital or illness; date outside the policy period; future date; discharge before admission; amount |
| RC-03 | Modular benefit | PASS | "What is the claim for?" lists the member's covered benefit with its limit, and is required |
| RC-04 | Documents | PASS | File picker attaches a PNG; type defaults to hospital bill; "Add at least one bill" appears when no file is a bill; size and count shown |
| RC-05 | Review | PASS | Summary matches the entries; "Send to broker" not pressed |
| RC-06 | App killed while picking a file | FAIL → PASS | **BUG-10**: on a low-memory phone Android killed the app while the file picker was open (seen on the 2 GB emulator, `lowmemorykiller`), and the half-filled claim was lost. The form now keeps an unsent draft in app-private cache, tied to the signed-in member, and restores it on return; a photo taken just before the kill is recovered with `ImagePicker.getPendingResultAsync`. Verified by killing the app on the Documents step |
| RC-07 | Leaving with entries | PASS | ✕, back gesture and back button ask "Discard this claim?"; Discard removes the draft and the attached copies; an empty form closes without asking |
| RC-08 | Empty file total | FAIL → PASS | **BUG-11**: "0 files · 1 KB" for an empty list; now "0 KB" |

Still to confirm with the vendor: the submit response and status values were taken from the portal's code (`claim.reference`, `status`, `status_label`, `status_note`, `documents[]`; 409 returns the existing claim). Every demo policy's `claim_form_url` is empty, so the form shows "ask your broker for the claim form".

## Environment notes

- To avoid low-memory kills on the 2 GB emulator, the Google apps were disabled with `pm disable-user`: Chrome, Maps, Gmail, Photos, YouTube, Messages, Google app, Digital Wellbeing and Docs. This is also how BUG-08 surfaced. Re-enable them with `adb shell pm enable <package>`.
- Push registration is skipped on emulators. FCM still needs `google-services.json` before device testing.
