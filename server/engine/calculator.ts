/**
 * PUBLIC DEMO ENGINE.
 *
 * Same function names and result shapes as the production SimplGainX rules engine, so the web app and the
 * Gemini Live voice agent run from this repository. The maths here is deliberately simple and works on
 * three fictional cards (see rulesCatalogue.ts).
 *
 * The production engine — caps per billing cycle, exclusions, milestones, fee waivers with GST, lounge value,
 * eligibility, card-stack optimisation and the verified, clause-cited rules for 130+ Indian cards — is
 * proprietary and kept in a private repository.
 */
import type {
  AskBeforePayResult,
  CalculationResult,
  CategoryGainBreakdown,
  CreditCardRuleProfile,
  SpendCategory,
  UserSpendProfile,
} from '../../src/types/simplgainx.ts';
import { CATEGORY_LABELS, getVerifiedCardCatalogue } from './rulesCatalogue.ts';

export const AIR_TRAVEL_MIN_MONTHLY_SPEND = 5000;
const CATEGORIES: SpendCategory[] = ['online_shopping', 'food_delivery', 'upi_shops', 'fuel', 'bills', 'travel'];

export function isAirTraveller(profile: UserSpendProfile): boolean {
  return (profile.spends?.travel ?? 0) >= AIR_TRAVEL_MIN_MONTHLY_SPEND && profile.flightFrequency !== '0_1';
}

function ruleFor(card: CreditCardRuleProfile, category: SpendCategory) {
  const r = card.rules.find((x) => x.category === category) ?? card.rules.find((x) => x.category === 'general');
  if (category === 'upi_shops' && !card.upiEnabled) return null;
  return r ?? null;
}

function monthlyReward(card: CreditCardRuleProfile, category: SpendCategory, spend: number) {
  const r = ruleFor(card, category);
  if (!r || spend <= 0) return { reward: 0, capApplied: false, rule: r };
  const raw = spend * r.rate;
  const capApplied = r.monthlyCapRupees !== null && raw > r.monthlyCapRupees;
  return { reward: Math.round(capApplied ? (r.monthlyCapRupees as number) : raw), capApplied, rule: r };
}

const citationOf = (card: CreditCardRuleProfile, rule: { clauseRef: string; termsDate?: string; summary: string } | null) => ({
  bank: card.bank,
  cardName: card.name,
  clauseRef: rule?.clauseRef ?? '—',
  termsDate: rule?.termsDate ?? 'Demo terms',
  summary: rule?.summary ?? '',
});

/** Whole-word category detection (same approach as production). */
const CATEGORY_PATTERNS: Array<[SpendCategory, RegExp]> = [
  ['food_delivery', /\b(swiggy|zomato|instamart|food|dinner|lunch|restaurant)\b/],
  ['fuel', /\b(fuel|petrol|diesel|cng|bpcl|indian ?oil|iocl|hpcl|shell)\b/],
  ['bills', /\b(bills?|electricity|bescom|airtel|jio|broadband|recharge|prepaid|postpaid|gas)\b/],
  ['online_shopping', /\b(amazon|flipkart|myntra|ajio|nykaa|croma|online)\b/],
  ['travel', /\b(flights?|indigo|makemytrip|cleartrip|hotels?|irctc)\b/],
  ['upi_shops', /\b(upi|kirana|qr|scan|tea|chai|auto|shop|dukaan)\b/],
];

export function detectPurchaseCategory(merchantQuery: string): SpendCategory {
  const q = merchantQuery.toLowerCase();
  for (const [c, p] of CATEGORY_PATTERNS) if (p.test(q)) return c;
  return 'online_shopping';
}

export function evaluateAskBeforePay(merchantQuery: string, amount: number): AskBeforePayResult {
  const category = detectPurchaseCategory(merchantQuery);
  const ranked = getVerifiedCardCatalogue()
    .map((card) => ({ card, ...monthlyReward(card, category, amount) }))
    .sort((a, b) => b.reward - a.reward || a.card.annualFee - b.card.annualFee);
  const w = ranked[0];
  const s = ranked[1];
  return {
    merchantQuery,
    detectedCategory: category,
    detectedCategoryLabel: CATEGORY_LABELS[category],
    amount,
    winningCard: {
      cardId: w.card.id,
      cardName: w.card.name,
      bank: w.card.bank,
      network: w.card.network,
      estimatedReward: w.reward,
      effectiveRatePercent: amount > 0 ? Number(((w.reward / amount) * 100).toFixed(2)) : 0,
      capWarning: w.capApplied ? `Monthly cap applies (${w.rule?.clauseRef}).` : null,
      reason: w.rule?.summary ?? '',
      citation: citationOf(w.card, w.rule),
    },
    runnerUp: s ? { cardName: s.card.name, bank: s.card.bank, estimatedReward: s.reward, deltaRupees: w.reward - s.reward } : null,
    guardrailNote: 'Demo engine with fictional cards. Assumes the bill is paid in full.',
  } as AskBeforePayResult;
}

export function calculateRecommendation(profile: UserSpendProfile): CalculationResult {
  const spends = profile.spends;
  const total = CATEGORIES.reduce((a, c) => a + (spends?.[c] ?? 0), 0);
  const carry = profile.paymentBehavior && profile.paymentBehavior !== 'full';
  const cards = getVerifiedCardCatalogue();

  const breakdown: CategoryGainBreakdown[] = CATEGORIES.filter((c) => (spends?.[c] ?? 0) > 0).map((c) => {
    const best = cards
      .map((card) => ({ card, ...monthlyReward(card, c, spends[c]) }))
      .sort((a, b) => b.reward - a.reward)[0];
    return {
      category: c,
      categoryLabel: CATEGORY_LABELS[c],
      monthlySpend: spends[c],
      winningCardId: best.card.id,
      winningCardName: best.card.name,
      winningBank: best.card.bank,
      monthlyReward: best.reward,
      annualReward: best.reward * 12,
      effectiveRatePercent: spends[c] ? Number(((best.reward / spends[c]) * 100).toFixed(2)) : 0,
      capApplied: best.capApplied,
      citation: citationOf(best.card, best.rule),
    };
  });

  const stackIds = [...new Set(breakdown.map((b) => b.winningCardId))];
  const stack = stackIds.map((id) => {
    const card = cards.find((c) => c.id === id) as CreditCardRuleProfile;
    const details = breakdown.filter((b) => b.winningCardId === id);
    const gross = details.reduce((a, d) => a + d.annualReward, 0);
    const annualSpendOnCard = details.reduce((a, d) => a + d.monthlySpend * 12, 0);
    const feeWaived = card.feeWaiverThreshold !== null && annualSpendOnCard >= card.feeWaiverThreshold;
    const fee = feeWaived ? 0 : Math.round(card.annualFee * 1.18);
    return {
      card,
      assignedCategories: details.map((d) => d.category),
      annualGrossGain: gross,
      loungeGainUsed: 0,
      effectiveAnnualFee: fee,
      feeWaived,
      netAnnualGain: gross - fee,
      vsNextBestAnnualDelta: 0,
      nextBestCardName: '',
      categoryDetails: details,
    };
  });

  const gross = stack.reduce((a, s) => a + s.annualGrossGain, 0);
  const fees = stack.reduce((a, s) => a + s.effectiveAnnualFee, 0);
  const net = gross - fees;
  return {
    totalMonthlySpend: total,
    totalAnnualSpend: total * 12,
    currentAnnualRewards: 0,
    grossAnnualGain: gross,
    loungeValueCounted: 0,
    totalAnnualFees: fees,
    netAnnualGain: carry ? 0 : net,
    yearlyLoss: carry ? 0 : net,
    monthlyGainAfterFees: carry ? 0 : Math.round(net / 12),
    debtGuardrailTriggered: Boolean(carry),
    debtGuardrailMessage: carry ? 'Carrying a card balance costs about 36–42% a year. We only recommend cards if you pay in full.' : null,
    recommendedStack: carry ? [] : stack,
    categoryBreakdown: carry ? [] : breakdown,
    whyNotOthers: [],
    comparisonTable: [],
    totalCardsEvaluated: cards.length,
    assumptions: ['Public demo engine with three fictional cards.', 'Assumes the bill is paid in full.'],
    existingCardComparison: null,
    keepPlusOne: null,
    airTraveller: isAirTraveller(profile),
  } as CalculationResult;
}

export function evaluateSingleCard(cardId: string, profile: UserSpendProfile) {
  const card = getVerifiedCardCatalogue().find((c) => c.id === cardId);
  if (!card) throw new Error('Card not found in the demo catalogue.');
  const gross = CATEGORIES.reduce((a, c) => a + monthlyReward(card, c, profile.spends?.[c] ?? 0).reward * 12, 0);
  const annualSpend = CATEGORIES.reduce((a, c) => a + (profile.spends?.[c] ?? 0) * 12, 0);
  const feeWaived = card.feeWaiverThreshold !== null && annualSpend >= card.feeWaiverThreshold;
  const fee = feeWaived ? 0 : Math.round(card.annualFee * 1.18);
  return {
    cardId,
    grossAnnualGain: gross,
    annualFeeCharged: fee,
    feeWaived,
    netAnnualGain: gross - fee,
    loungeValue: 0,
    airTraveller: isAirTraveller(profile),
    eligibleBySalary: (profile.monthlySalary ?? 0) >= card.minMonthlySalary,
    alternatives: [],
  };
}
