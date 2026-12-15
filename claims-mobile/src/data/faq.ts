// Quick answers shown on the Help screen. Mirrors the employee portal's FAQ,
// adjusted to this app's navigation.
export interface FaqItem {
  q: string;
  a: string;
  tags: string[];
}

export const FAQ: FaqItem[] = [
  {
    q: 'How do I get my e-card to show at the hospital?',
    a: 'Open the E-Cards tab. Your digital health card shows your UHID / member ID, insurer and policy number. Show it with a photo ID at the hospital insurance desk, or share the PDF from the Download button.',
    tags: ['ecard', 'hospital', 'uhid'],
  },
  {
    q: 'I have more than one policy. Which e-card do I show?',
    a: 'Pick the policy from the chips at the top of the E-Cards screen. For hospitalisation show the Group Health (GHI) card; for OPD bills use the OPD policy. The card and member ID update to the selected policy.',
    tags: ['ecard', 'policy'],
  },
  {
    q: "What's the difference between cashless and reimbursement?",
    a: 'Cashless means the insurer settles the bill directly with a network hospital: show your e-card at the hospital insurance desk and the hospital asks the insurer for approval. You don\'t need to file anything in the app. Reimbursement means you pay the hospital yourself and claim the amount back by sending your bills and documents to Way2Wealth.',
    tags: ['claim', 'cashless', 'reimbursement'],
  },
  {
    q: 'How do I file a claim?',
    a: 'For cashless treatment at a network hospital, no claim is needed: show your e-card at the insurance desk. If you paid the hospital yourself, open Claims → New Claim (or Make a Claim on Home): choose the patient, enter the treatment details and attach your bills (PDF or photos). Way2Wealth checks them and files the claim with the insurer.',
    tags: ['claim'],
  },
  {
    q: "How do I track a claim I've already filed?",
    a: 'Open Claims → Track Claims. Each claim shows its latest status: intimated, documents verified, query raised, approved, settled or rejected. Tap a claim for details.',
    tags: ['claim', 'status'],
  },
  {
    q: 'Which documents do I need for a reimbursement claim?',
    a: "Final hospital bill with item-wise break-up and payment receipts, discharge summary, claim form filled and signed, prescriptions and investigation reports, pharmacy bills with matching prescriptions, a cancelled cheque or passbook page, and a copy of your e-card and photo ID. PDF, JPG or PNG up to 10 MB each.",
    tags: ['claim', 'documents', 'reimbursement'],
  },
  {
    q: 'How much cover do I have left?',
    a: 'Home shows the balance available on your main health policy. The Policy tab shows sum insured, utilised and balance for every policy, with the covered members.',
    tags: ['policy', 'balance'],
  },
  {
    q: 'What is a room-rent limit and a waiting period?',
    a: 'A room-rent limit caps the hospital room category your policy fully covers; choosing a costlier room can reduce what is payable. A waiting period is the time before certain conditions become claimable. Corporate policies often waive waiting periods. Your exact limits are in the policy terms.',
    tags: ['policy', 'limits'],
  },
  {
    q: "What's not covered?",
    a: 'Exclusions vary by policy. Common ones are cosmetic treatment, non-medical expenses and some conditions during a waiting period. The full list is in your policy terms and conditions under the Policy tab.',
    tags: ['policy', 'exclusions'],
  },
  {
    q: 'How do I find a cashless network hospital?',
    a: 'Open the Hospitals tab and search by name, area or city. Treatment at a network hospital is what lets you go cashless with pre-authorisation.',
    tags: ['hospital', 'cashless'],
  },
  {
    q: 'How do I add or change a dependant?',
    a: 'Family members are added during Online enrolment, while your employer\'s enrolment window is open (Home shows a banner when it is). Outside the window, contact your HR team.',
    tags: ['dependant', 'family', 'enrolment'],
  },
  {
    q: 'My email or mobile is wrong. How do I update it?',
    a: 'Open Profile → Contact details → Edit. Verified contact details help the insurer and support team reach you during a claim.',
    tags: ['profile', 'contact'],
  },
  {
    q: 'Who do I contact for urgent help?',
    a: 'Open Communication & Escalation from Home or the Policy tab. It lists your contacts at the broker, with email and phone.',
    tags: ['help', 'escalation', 'contact'],
  },
];
