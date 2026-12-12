// Modular Construct policy: sum-insured options per benefit (from the broker's
// schedule). Shown on the Policy tab for GHI-Modular policies. "—" = not offered
// under that option.

export const MODULAR_OPTIONS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'];

export interface ModularBenefit {
  benefit: string;
  note?: string;
  values: string[]; // one per option, same order as MODULAR_OPTIONS
}

export const MODULAR_BENEFITS: ModularBenefit[] = [
  {
    benefit: 'Dental',
    note: 'All procedures, excluding cosmetics',
    values: ['₹50K', '₹1 L', '₹2 L', '₹1 L', '₹1.5 L', '₹2 L', 'Nil', '—', 'Nil'],
  },
  {
    benefit: 'Ophthalmology',
    note: 'All procedures, excluding cosmetics; spectacles limit per life',
    values: [
      '₹50K · spectacles ₹10K',
      '₹1 L · spectacles ₹20K',
      '₹2 L · spectacles ₹30K',
      '₹1 L · spectacles ₹20K',
      '₹1.5 L · spectacles ₹30K',
      '₹2 L · spectacles ₹30K',
      'Nil',
      '—',
      'Nil',
    ],
  },
  {
    benefit: 'Maternity',
    note: 'Exhausted maternity delivery expenses and infertility treatment charges',
    values: ['Nil', 'Nil', 'Nil', '₹1.5 L', '₹3 L', '₹5 L', '₹1.5 L', '₹5 L', 'Nil'],
  },
  {
    benefit: 'Hearing aid',
    values: ['Nil', 'Nil', 'Nil', 'Nil', 'Nil', 'Nil', 'Nil', '—', '₹2 L'],
  },
];

export const isModularPolicy = (productName: string, policyType: string) => /modular/i.test(`${productName} ${policyType}`);
