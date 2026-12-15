# W2W Health: response to client UAT

Status of each UAT row in the app build that follows commit `18c1a82`.

- **Fixed**: changed in the app.
- **Data**: the app shows what the portal API returns. The fix belongs to the portal or vendor data, not the app.
- **Confirm**: the app now follows the decision noted; please confirm.

## Decisions applied

1. **Policy status (row 4).** The app shows the status from the portal, as the web portal does. Cover counts as active until HR loads the renewed policy. The app no longer marks a policy "Expired" from its end date, and the e-card no longer carries an "ended" banner.
2. **Claims (rows 19, 22, 23, 63).** These now work the same way as on the web portal.
   - **Cashless:** nothing to file in the app. The employee shows the e-card at a network hospital, and the hospital asks the insurer for approval.
   - **Reimbursement:** the employee sends bills from the app to Way2Wealth, and Way2Wealth files the claim with the insurer. "Intimate Claim" is now "Make a Claim" and opens this flow.
   - **Filing directly with the TPA** has been removed for employees. Claims already registered with the TPA can still be opened and given more documents.

## Row by row

| Row | Issue | Status | What changed / what is needed |
|---|---|---|---|
| 2, 13, 36, 54, 57 | Hide GPA (personal accident) | Fixed | Hidden on Home, e-cards, policy, claims, contacts and profile. |
| 3 | Plain names and order | Fixed | Policies are named OPD, IPD / Hospitalisation, IPD Top-up and Modular, in that order. The insurer's product name is shown underneath. |
| 4 | Expired vs Active | Fixed | See decision 1. |
| 6, 55 | Remove "Add spouse, child" and the dependant form | Fixed | Removed. A note says family can be added during Online enrolment, or through HR outside the enrolment window. |
| 7 | Online enrolment row | Fixed | Shown only while the enrolment window is open. |
| 8 | Wellness tab always highlighted | Fixed | Fixed in the previous build. |
| 10 | UHID source | Confirm | The app shows the UHID the portal sends for each member. Please check it against the TPA's records. |
| 12, 41 | OPD card / OPD via Visit | Confirm | The OPD summary says OPD is serviced by Visit. Please send the Visit app link and helpline so the app can show them. |
| 14 | "Show card for cashless admission" | Fixed | Shown on IPD cards only. |
| 16 | Name differs between Home and e-card | Fixed | Home shows the full name, the same as the e-card. |
| 18 | Claims slow; spinner covers cards | Fixed | Each claim source shows as soon as it arrives. The last list shows straight away on return. The spinner no longer covers the cards. The portal answers in under a second from our network, so a 10–60 s wait points to the device's connection. |
| 19, 22, 23, 63 | Cashless guidance; who receives claims | Fixed | See decision 2. The FAQ and the Claims screen explain both routes. |
| 24 | IPD showed Out-patient | Fixed | Out-patient was removed with the direct TPA claim form. |
| 25 | Admission date outside the policy period | Fixed | The treatment date must fall within the policy period, and the form says so before sending. |
| 26 | Error shown before typing | Fixed | Fixed in the previous build. |
| 29 | Hospitals should start with the employee's city | Fixed | The list starts near the employee's pincode, nearest first. "Near me" can use the phone's approximate location if the employee allows it. |
| 30, 32 | Search by area, pincode, or name + area | Fixed | For example "Kilpauk", "600010" and "Apollo Kilpauk" each list matching hospitals first, then nearby ones. |
| 33 | Repeated city/pincode; no Call button | Fixed / Data | The address no longer repeats the city or pincode. A Call button appears when the hospital has a phone number, but the portal's hospital list has no phone numbers today. |
| 34, 35 | Wellness link | Data | Kept as is. The wellness address in the configuration does not open, so please send the correct link. |
| 38, 40 | "Coverage & Limits" with no limits; per-type summary | Fixed / Data | Renamed "Policy Coverage", with a plain summary for each policy type. Placeholder text from the portal ("Limit upto years", "INR cap") is hidden. The real sub-limits (room rent and so on) need to be entered on the portal. |
| 44 | Modular "Nil" | Fixed | Shows 0. |
| 45 | Policy copy should open first | Fixed | Documents open in the phone's viewer, with a separate share button. |
| 46 | Downloads / documents missing | Data | Policy documents now appear under Downloads. The one-page note, claim form and escalation matrix will appear once they are uploaded on the portal. |
| 47 | T&C link opened Chrome with "Missing bearer token" | Fixed | The document is downloaded inside the app with the employee's sign-in and opened in the viewer. |
| 48 | IPD T&C shows the Modular policy number | Data | The PDF uploaded on the portal is the wrong file. Please re-upload it. |
| 51 | Enrolment message | Fixed | Text updated. |
| 56 | Broker contacts repeated on 4 cards; Uma's phone | Fixed / Data | Contacts shared by all policies are shown once. Uma's phone number is not in the portal's escalation data. Please add it there. |
| 58 | HR contact (Benson) | Data | The app is ready to show HR contacts, but the portal's escalation data has no HR field yet. |
| 59 | TPA contact not shown | Data | The portal returns no TPA contacts. Once they are added, the app shows them per policy. |
| 62 | FAQ on dependants | Fixed | Points to Online enrolment, or HR outside the window. |
| 65 | Downloads empty | Fixed / Data | See row 46. |

## Requests for the portal / vendor

1. Hospital phone numbers (row 33).
2. HR contact and Uma's phone in the escalation data (rows 56, 58).
3. TPA helpline in the escalation data (row 59).
4. Real plan limits and sub-limits in the policy terms. OPD terms currently show hospitalisation text (rows 38, 40).
5. Upload the one-page note, claim form and escalation matrix. Replace the IPD T&C PDF (rows 46, 48).
6. The correct wellness link (rows 34, 35), and Visit's app link and helpline (rows 12, 41).
7. The employee's pincode on the profile, so that hospitals near home are listed without asking for location (row 29).

## Tested on a device

The EAS preview build from commit `ef1981b` was tested on an Android emulator (Pixel 9):
- Home, E-Cards, Hospitals, Policy Coverage, Claims, New Claim, Contacts, Downloads and Profile behave as described above.
- Location: Android asks for approximate location only, and the hospital list then starts from the pincode of the phone's location.
- Documents: the app hands the PDF to the phone's viewer. The emulator has no PDF viewer, so the app correctly fell back to the share sheet.
- The e-card PDF download still fails because the insurer's e-card service returns an error. This happened in earlier builds too, and needs the portal or insurer to fix it.

Testing also found three small issues, fixed in commit `65e3b3a` (not in that build):
- "Near you" could use an old location. It now uses a position less than 10 minutes old, or asks for a fresh one.
- Refreshing "Near you" could bring up Android's Location Accuracy dialog. It is now silent.
- The profile now lists a member's policies in the standard order.
