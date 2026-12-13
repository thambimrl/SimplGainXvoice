/**
 * PUBLIC DEMO CATALOGUE — three fictional cards so the app runs from this repository.
 *
 * The production SimplGainX card catalogue (130+ Indian cards, each rule verified against the bank's
 * own terms with clause, date and approver) and the tools that build it are proprietary and are not
 * part of this repository. Card names below are invented; they are not real products.
 */
import type { CreditCardRuleProfile, SpendCategory } from '../../src/types/simplgainx.ts';

export const CATEGORY_LABELS: Record<SpendCategory, string> = {
  online_shopping: 'Online shopping',
  food_delivery: 'Food delivery',
  upi_shops: 'UPI at shops',
  fuel: 'Fuel',
  bills: 'Bills & utilities',
  travel: 'Travel',
};

const rule = (category: SpendCategory | 'general', rate: number, cap: number | null, clause: string, summary: string) => ({
  category,
  rate,
  monthlyCapRupees: cap,
  clauseRef: clause,
  termsDate: 'Demo terms',
  summary,
});

export const VERIFIED_CARD_CATALOGUE: CreditCardRuleProfile[] = [
  {
    id: 'demo_shopper',
    name: 'Demo Shopper Card',
    bank: 'Demo Bank A',
    network: 'Visa',
    annualFee: 500,
    feeWaiverThreshold: 100000,
    feeWaiverRule: 'Waived at ₹1,00,000 a year (demo)',
    minMonthlySalary: 25000,
    loungeVisitsPerYear: 0,
    loungeValuePerVisit: 0,
    upiEnabled: false,
    primaryTagline: 'Fictional card for the public demo',
    verifiedBy: 'demo',
    verifiedDate: 'demo',
    rules: [
      rule('online_shopping', 0.05, 1000, 'Demo §1', '5% back online, up to ₹1,000 a month (demo).'),
      rule('food_delivery', 0.05, 1000, 'Demo §1', '5% back on food apps, shared ₹1,000 cap (demo).'),
      rule('general', 0.01, null, 'Demo §2', '1% on everything else (demo).'),
    ],
    exclusions: [],
    commissionDisclosure: 'Demo card: no commission.',
  } as CreditCardRuleProfile,
  {
    id: 'demo_rupay_upi',
    name: 'Demo RuPay UPI Card',
    bank: 'Demo Bank B',
    network: 'RuPay',
    annualFee: 0,
    feeWaiverThreshold: null,
    minMonthlySalary: 20000,
    loungeVisitsPerYear: 0,
    loungeValuePerVisit: 0,
    upiEnabled: true,
    primaryTagline: 'Fictional RuPay card that works on UPI',
    verifiedBy: 'demo',
    verifiedDate: 'demo',
    rules: [
      rule('upi_shops', 0.02, 500, 'Demo §3', '2% back on UPI at shops, up to ₹500 a month (demo).'),
      rule('bills', 0.02, 300, 'Demo §4', '2% back on bills, up to ₹300 a month (demo).'),
      rule('general', 0.005, null, 'Demo §5', '0.5% on everything else (demo).'),
    ],
    exclusions: [],
    commissionDisclosure: 'Demo card: no commission.',
  } as CreditCardRuleProfile,
  {
    id: 'demo_fuel_travel',
    name: 'Demo Fuel & Travel Card',
    bank: 'Demo Bank C',
    network: 'Mastercard',
    annualFee: 1000,
    feeWaiverThreshold: 150000,
    feeWaiverRule: 'Waived at ₹1,50,000 a year (demo)',
    minMonthlySalary: 40000,
    loungeVisitsPerYear: 4,
    loungeValuePerVisit: 500,
    upiEnabled: false,
    primaryTagline: 'Fictional card for fuel and travel',
    verifiedBy: 'demo',
    verifiedDate: 'demo',
    rules: [
      rule('fuel', 0.04, 400, 'Demo §6', '4% back on fuel incl. surcharge waiver, up to ₹400 a month (demo).'),
      rule('travel', 0.03, 1500, 'Demo §7', '3% back on flights and hotels, up to ₹1,500 a month (demo).'),
      rule('general', 0.01, null, 'Demo §8', '1% on everything else (demo).'),
    ],
    exclusions: [],
    commissionDisclosure: 'Demo card: no commission.',
  } as CreditCardRuleProfile,
];

export function getVerifiedCardCatalogue(): CreditCardRuleProfile[] {
  return VERIFIED_CARD_CATALOGUE;
}

export const SAMPLE_MITC_DOCUMENTS = [
  {
    id: 'demo_terms_sample',
    label: 'Demo card terms (fictional)',
    bank: 'Demo Bank A',
    cardName: 'Demo Shopper Card',
    text: `DEMO BANK A — DEMO SHOPPER CARD — KEY TERMS (FICTIONAL, FOR THE PUBLIC DEMO)
Clause 1 (Online cashback): 5% cashback on online shopping and food delivery apps, capped at Rs 1,000 per month.
Clause 2 (Other spends): 1% cashback on all other eligible spends.
Clause 3 (Exclusions): Fuel, rent and wallet loads do not earn cashback.
Clause 4 (Fee): Annual fee Rs 500, waived on Rs 1,00,000 annual spend.`,
  },
];
