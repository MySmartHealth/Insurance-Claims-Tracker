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

## UAT round 2

Status of each row in the second UAT sheet, in the build after this change.

| Row | Issue | Status | What changed / what is needed |
|---|---|---|---|
| 7, 49 | Online enrolment row hidden | Fixed | Always listed on Home under Use your benefits. While the window is closed it says "Enrolment window is closed. Contact your HR." Tapping it shows the last window's dates and a preview of the Modular options. Home shows the window dates too once the enrolment-status API returns them for a closed window. |
| 10 | UHID from the insurer | Data | The app shows the UHID the API returns. Please check it for a real employee. |
| 12 | Visit on the OPD card | Confirm | Not shown today. Tell us if the OPD card should name Visit as the OPD partner. |
| 16 | Name on Home vs e-card | Fixed | The family card on Home shows the full name, as on the e-card and profile. |
| 20 | Test claims on the test login | Data | INT-1, INT-2, Record 1 and RC-000001 are on live data. Please remove them in the portal. |
| 25 | Admission date outside the policy | Fixed | The date no longer defaults to today when the policy has ended. The policy period is shown under the date, a date outside it is flagged at once, and the claim can't continue. |
| 29 | Hospitals start with Godhra, Pune | Fixed | The list starts near the employee's profile pincode, a pincode in their profile address, or their profile state, in that order. Without any of these it says "Tap Near me to see the nearest first". The test login has none of them: see the profile pincode request. |
| 33 | Hospital phone number | Fixed / Data | The number is shown as text on each card, as well as the Call button, whenever the hospital list has one. Most entries have no number in the API. |
| 37 | "GHI" / "GHI-Modular" | Fixed | Cover Type now reads Group health insurance, Group health insurance (Modular), Family floater or Individual sum insured. |
| 46, 65 | Documents that aren't uploaded | Fixed / Data | Only documents uploaded for the policy are listed, so none says "not uploaded". Please upload the one-page note, claim form and escalation matrix on each policy, including 2026-27. |
| 48 | Wrong IPD T&C PDF | Data | Please upload Vivriti's IPD schedule on the IPD policy. |
| 58 | HR contact (Benson) | Data | The mobile escalation API has no HR contact. The app shows a "Your HR" group as soon as the API includes it. |
| 66 | "OPD" twice on the OPD card | Fixed | Shown once. The product name only appears when it adds something (for example "Group Activ Health"). The same applies on the Policy page and in the claim form. |
| 67 | Three spellings of the insurer | Fixed | One name everywhere: "Aditya Birla Health Insurance", without "Co." or "Limited". |
| 68 | Dates as YYYY-MM-DD | Fixed | The claim form takes and shows DD-MM-YYYY. |
| 69 | OPD in the claim form | Confirm | Still offered, because the portal's claim options include OPD. Tell us whether to remove OPD from the form or reword the OPD page. |
| 70 | "ICU charges are covered as follows: Covered." | Fixed | Now reads "ICU charges: covered." The same applies to similar sentences. |
| 71 | Edit contact details | Confirm | Employees can edit email, mobile and address, as on the web portal. Please confirm this is wanted. |
| 74 | OPD-Restore labelled "OPD" | Fixed | Shown as OPD-Restore (or OPD Top-up) on E-Cards, Policy tabs, the claim form and the escalation list. |
| 75 | One OPD card on Home | Fixed | OPD and its extra OPD policy show as one card with the combined cover and balance, e.g. "₹10,00,000, OPD 5 L + OPD-Restore 5 L". Inside the app they stay separate. |
| 76 | Show password | Fixed | Every password box has an eye button to show or hide the password. |
| 77 | Policy card opens the wrong tab | Fixed | Each card on Home, including the big IPD card, opens that policy's tab on the Policy page. |
| 78 | Raw status "submitted_to_broker" | Fixed | Shown in plain words, e.g. "Submitted to your broker", on the claim list and claim pages. |

Checked on the Android emulator with the VCL and VAM demo logins: rows 7, 16, 25, 46, 66, 67, 68, 70, 74, 75, 76, 77 and 78. Nothing was submitted.
