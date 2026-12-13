/**
 * Tools the Gemini Live voice agent can call.
 * Every rupee the agent speaks comes from these deterministic engine calls,
 * never from the model's own arithmetic.
 */
import { Type, type FunctionDeclaration } from '@google/genai';
import type { UserSpendProfile } from '../../src/types/simplgainx.ts';
import { calculateRecommendation, evaluateAskBeforePay } from '../engine/calculator.ts';
import { getVerifiedCardCatalogue } from '../engine/rulesCatalogue.ts';

export const VOICE_TOOL_DECLARATIONS: FunctionDeclaration[] = [
  {
    name: 'checkMerchantSpend',
    description:
      'Finds the best credit card for ONE purchase at a store, app or website for a given amount in rupees. ' +
      'Use for questions like "which card for a 40,000 TV at Croma" or "Swiggy order 850". ' +
      'Convert spoken amounts to a plain number of rupees (e.g. "55 hazaar" = 55000, "do lakh" = 200000).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        merchantQuery: {
          type: Type.STRING,
          description: 'Store, app or purchase in English words, e.g. "Croma TV", "Swiggy dinner", "Indian Oil petrol", "BESCOM electricity bill", "Amazon laptop".',
        },
        amount: { type: Type.NUMBER, description: 'Purchase amount in rupees.' },
      },
      required: ['merchantQuery', 'amount'],
    },
  },
  {
    name: 'calculateBestCards',
    description:
      'Calculates the yearly gain and the best 1-3 cards from MONTHLY spends across categories. ' +
      'Use only after you know at least two monthly amounts. Missing categories are 0.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        onlineShopping: { type: Type.NUMBER, description: 'Monthly Amazon/Flipkart/online shopping in rupees.' },
        foodDelivery: { type: Type.NUMBER, description: 'Monthly Swiggy/Zomato in rupees.' },
        upiShops: { type: Type.NUMBER, description: 'Monthly UPI payments at shops in rupees.' },
        fuel: { type: Type.NUMBER, description: 'Monthly fuel in rupees.' },
        bills: { type: Type.NUMBER, description: 'Monthly bills and recharges in rupees.' },
        travel: { type: Type.NUMBER, description: 'Monthly flights and hotels in rupees.' },
        paysInFull: { type: Type.BOOLEAN, description: 'True if the user pays the full card bill every month.' },
      },
      required: ['onlineShopping', 'foodDelivery', 'upiShops'],
    },
  },
  {
    name: 'lookupCardClause',
    description: 'Looks up a card\'s reward rates, monthly caps, fees and the bank clause, e.g. "HDFC Millennia".',
    parameters: {
      type: Type.OBJECT,
      properties: { cardQuery: { type: Type.STRING, description: 'Card or bank name.' } },
      required: ['cardQuery'],
    },
  },
];

const rupees = (n: number) => Math.round(n);

/** Runs one tool call against the engine. Returns a compact payload for the model and a UI summary. */
export function runVoiceTool(
  name: string,
  args: Record<string, unknown>
): { payload: Record<string, unknown>; ui: Record<string, unknown> } {
  if (name === 'checkMerchantSpend') {
    const merchantQuery = String(args.merchantQuery ?? '').slice(0, 120);
    const amount = Number(args.amount ?? 0);
    if (!merchantQuery || !(amount > 0)) {
      return { payload: { error: 'Ask the user for the store and the amount in rupees.' }, ui: { kind: 'error' } };
    }
    const r = evaluateAskBeforePay(merchantQuery, amount);
    const payload = {
      store: r.merchantQuery,
      category: r.detectedCategoryLabel,
      amountRupees: r.amount,
      bestCard: `${r.winningCard.cardName} (${r.winningCard.bank})`,
      rewardRupees: rupees(r.winningCard.estimatedReward),
      effectiveRatePercent: r.winningCard.effectiveRatePercent,
      capWarning: r.winningCard.capWarning,
      reason: r.winningCard.reason,
      source: `${r.winningCard.citation.bank} terms, ${r.winningCard.citation.clauseRef}, dated ${r.winningCard.citation.termsDate}`,
      runnerUp: r.runnerUp
        ? `${r.runnerUp.cardName}: ₹${rupees(r.runnerUp.estimatedReward)} (₹${rupees(r.runnerUp.deltaRupees)} less)`
        : null,
      note: r.guardrailNote,
    };
    return {
      payload,
      ui: {
        kind: 'purchase',
        store: r.merchantQuery,
        category: r.detectedCategoryLabel,
        amount: r.amount,
        cardId: r.winningCard.cardId,
        cardName: r.winningCard.cardName,
        bank: r.winningCard.bank,
        reward: rupees(r.winningCard.estimatedReward),
        ratePercent: r.winningCard.effectiveRatePercent,
        capWarning: r.winningCard.capWarning,
        source: payload.source,
        runnerUp: payload.runnerUp,
      },
    };
  }

  if (name === 'calculateBestCards') {
    const spends = {
      online_shopping: Number(args.onlineShopping ?? 0),
      food_delivery: Number(args.foodDelivery ?? 0),
      upi_shops: Number(args.upiShops ?? 0),
      fuel: Number(args.fuel ?? 0),
      bills: Number(args.bills ?? 0),
      travel: Number(args.travel ?? 0),
    };
    const profile: UserSpendProfile = {
      monthlySalary: 80000,
      spends,
      cardStatus: 'none',
      paymentBehavior: args.paysInFull === false ? 'sometimes_carry' : 'full',
      flightFrequency: '0_1',
    } as UserSpendProfile;
    const calc = calculateRecommendation(profile);
    if (calc.debtGuardrailTriggered) {
      const msg = 'Carrying a card balance costs about 36 to 42 percent a year in interest. We only recommend cards to people who pay the bill in full.';
      return { payload: { debtGuardrail: msg }, ui: { kind: 'guardrail', message: msg } };
    }
    const cards = calc.recommendedStack.map((item) => ({
      card: `${item.card.name} (${item.card.bank})`,
      netYearlyGainRupees: rupees(item.netAnnualGain),
      useFor: item.categoryDetails.map((d) => d.categoryLabel).join(', '),
      source: item.categoryDetails[0]?.citation
        ? `${item.categoryDetails[0].citation.bank} terms, ${item.categoryDetails[0].citation.clauseRef}`
        : '',
    }));
    return {
      payload: {
        monthlySpendRupees: rupees(calc.totalMonthlySpend),
        yearlyGainRupees: rupees(calc.netAnnualGain),
        rewardsRupees: rupees(calc.grossAnnualGain),
        feesRupees: rupees(calc.totalAnnualFees),
        bestCards: cards,
        assumptions: calc.assumptions.slice(0, 3),
      },
      ui: { kind: 'yearly', yearlyGain: rupees(calc.netAnnualGain), monthlySpend: rupees(calc.totalMonthlySpend), cards },
    };
  }

  if (name === 'lookupCardClause') {
    const q = String(args.cardQuery ?? '').toLowerCase();
    const words = q.split(/\s+/).filter((w) => w.length > 1);
    const card = getVerifiedCardCatalogue()
      .map((c) => ({ c, score: words.filter((w) => `${c.name} ${c.bank}`.toLowerCase().includes(w)).length }))
      .sort((a, b) => b.score - a.score)[0];
    if (!card || card.score === 0) {
      return { payload: { error: 'Card not found in our verified list.' }, ui: { kind: 'error' } };
    }
    const c = card.c;
    const payload = {
      card: `${c.name} (${c.bank})`,
      annualFeeRupees: c.annualFee,
      feeWaiver: c.feeWaiverRule ?? (c.feeWaiverThreshold ? `spend ₹${c.feeWaiverThreshold} a year` : 'none'),
      rules: c.rules.slice(0, 5).map((r) => ({
        category: r.category,
        ratePercent: Math.round(r.rate * 10000) / 100,
        monthlyCapRupees: r.monthlyCapRupees,
        clause: r.clauseRef,
      })),
      verifiedDate: c.verifiedDate,
    };
    return { payload, ui: { kind: 'card', cardId: c.id, cardName: c.name, bank: c.bank, annualFee: c.annualFee } };
  }

  return { payload: { error: `Unknown tool ${name}` }, ui: { kind: 'error' } };
}
