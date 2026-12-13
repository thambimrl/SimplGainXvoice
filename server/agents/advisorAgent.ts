import { ThinkingLevel, Type, type FunctionDeclaration, type GenerateContentResponse } from '@google/genai';
import type { SourceCitationInfo, UserSpendProfile } from '../../src/types/simplgainx.ts';
import { calculateRecommendation, evaluateAskBeforePay } from '../engine/calculator.ts';
import { getVerifiedCardCatalogue } from '../engine/rulesCatalogue.ts';
import { createGeminiClient } from './geminiClient.ts';

const calculateBestCardsTool: FunctionDeclaration = {
  name: 'calculateBestCards',
  description:
    'Deterministically calculates yearly reward loss, optimal 1-3 card stack, net gain after fees, and bank clause citations from monthly spend amounts across multiple categories (Amazon/online shopping, Swiggy/food, UPI, fuel, bills, travel). ALWAYS use this when the user mentions monthly spends or multiple categories.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      monthlySalary: {
        type: Type.NUMBER,
        description: 'Monthly take-home salary in INR (default 80000).',
      },
      onlineShopping: {
        type: Type.NUMBER,
        description: 'Monthly online shopping spend in INR (Amazon, Flipkart, Myntra).',
      },
      foodDelivery: {
        type: Type.NUMBER,
        description: 'Monthly food delivery spend in INR (Swiggy, Zomato).',
      },
      upiShops: {
        type: Type.NUMBER,
        description: 'Monthly merchant UPI Scan & Pay spend in INR.',
      },
      fuel: {
        type: Type.NUMBER,
        description: 'Monthly fuel spend in INR.',
      },
      bills: {
        type: Type.NUMBER,
        description: 'Monthly utility bill & recharge spend in INR.',
      },
      travel: {
        type: Type.NUMBER,
        description: 'Monthly flight/hotel spend in INR.',
      },
      paysInFull: {
        type: Type.BOOLEAN,
        description: 'True if the user pays full credit card bills on time; false if carrying balance.',
      },
    },
    required: ['onlineShopping', 'foodDelivery', 'upiShops'],
  },
};

const checkMerchantSpendTool: FunctionDeclaration = {
  name: 'checkMerchantSpend',
  description:
    'Deterministically finds the best single credit card for ONE specific store checkout purchase and amount (e.g., "Dell laptop on Amazon for 55000" or "Swiggy dinner 850"). Do NOT use this for multi-category monthly budgets.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      merchantQuery: {
        type: Type.STRING,
        description: 'Merchant or purchase description, e.g. "Dell laptop on Amazon" or "Swiggy dinner".',
      },
      amount: {
        type: Type.NUMBER,
        description: 'Transaction amount in INR.',
      },
    },
    required: ['merchantQuery', 'amount'],
  },
};

const lookupCardClauseTool: FunctionDeclaration = {
  name: 'lookupCardClause',
  description:
    'Looks up verified MITC rules, exclusions, caps, and fee waiver clauses for a specific Indian credit card.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      cardQuery: {
        type: Type.STRING,
        description: 'Name or bank of card, e.g. "HDFC Millennia", "SBI Cashback", "Tata Neu".',
      },
    },
    required: ['cardQuery'],
  },
};

const SYSTEM_INSTRUCTION = `You are the SimplGainX Money-Saving Advisor for Indian salaried earners ("Same spends, more gains.").
FORMAT: Reply in plain text only. Never use markdown: no # headings, no ** bold, no tables and no | characters. Use short lines and simple bullets that start with '- '.
STRICT RULES:
1. NEVER compute reward math or rupee totals in your head. ALWAYS call calculateBestCards, checkMerchantSpend, or lookupCardClause first.
   - If the user mentions monthly spends across multiple categories (e.g., "I spend 8k on Amazon and 12k on UPI"), ALWAYS call calculateBestCards.
   - Only call checkMerchantSpend for a single one-off checkout (e.g., "₹55,000 Dell laptop on Amazon").
2. ALWAYS respond in clear, plain English with bullet points showing:
   - Exact card name(s) to use and which spend each card handles
   - Monthly & annual ₹ reward earned, annual fee / waiver threshold, and caps
   - Exact Bank · Clause Reference · MITC Date
3. Only quote ₹ amounts, % rates, caps, and clauses directly returned by the tool outputs.
3a. Use EXACTLY the rupee amounts the user typed. Never replace a typed amount with a calculator snapshot value. Spend types the user did not mention are 0, unless they ask about "my current spends" or "my plan", in which case use the snapshot. If you assumed any value, say so in one short line (e.g. "I assumed ₹0 for fuel and bills").
4. If the user carries a revolving credit card balance (or asks while carrying debt), clearly state: "Carrying a card balance costs ~36–42% a year in interest. We only recommend cards if you pay the bill in full."
5. Never give investment advice (SEBI), never ask for card numbers/CVV/OTP, and keep answers concise, crisp, and easy to understand.`;

/**
 * Pulls explicit "₹8k on Amazon" / "12,000 on UPI" style amounts out of the user's message,
 * so the user's own numbers always win over calculator slider values (audit P1-5).
 */
const CATEGORY_KEYWORDS: Array<{ key: keyof UserSpendProfile['spends']; words: string[] }> = [
  { key: 'online_shopping', words: ['amazon', 'flipkart', 'myntra', 'online shopping', 'online', 'shopping'] },
  { key: 'food_delivery', words: ['swiggy', 'zomato', 'food delivery', 'food', 'dining'] },
  { key: 'upi_shops', words: ['upi', 'kirana', 'qr', 'shops'] },
  { key: 'fuel', words: ['fuel', 'petrol', 'diesel'] },
  { key: 'bills', words: ['bills', 'bill', 'electricity', 'utilities', 'recharge', 'broadband'] },
  { key: 'travel', words: ['travel', 'flights', 'flight', 'hotels', 'hotel'] },
];

function toRupees(num: string, unit?: string): number {
  const n = Number(num.replace(/,/g, ''));
  if (!Number.isFinite(n)) return 0;
  const u = (unit ?? '').toLowerCase();
  if (u === 'k' || u === 'thousand') return Math.round(n * 1000);
  if (u === 'l' || u === 'lakh' || u === 'lac') return Math.round(n * 100000);
  return Math.round(n);
}

export function parseStatedMonthlySpends(message: string): Partial<UserSpendProfile['spends']> {
  const text = message.toLowerCase();
  const out: Partial<UserSpendProfile['spends']> = {};
  const amount = String.raw`(?:₹|rs\.?|inr)?\s*([\d,]+(?:\.\d+)?)\s*(k|thousand|lakh|lac|l)?\b`;
  for (const { key, words } of CATEGORY_KEYWORDS) {
    if (out[key] !== undefined) continue;
    for (const w of words) {
      const before = new RegExp(String.raw`${amount}\s*(?:/\s*mo(?:nth)?|a month|per month|monthly)?\s*(?:on|for|in|at)\s+(?:my\s+)?${w}\b`);
      const after = new RegExp(String.raw`\b${w}\b\s*(?:spend|spends|bill|bills)?\s*(?:is|of|:|-|=)?\s*${amount}`);
      const m = text.match(before) ?? text.match(after);
      if (m) {
        const v = toRupees(m[1], m[2]);
        if (v > 0) {
          out[key] = v;
          break;
        }
      }
    }
  }
  return out;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function isTransientDemandError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes('503') ||
    msg.includes('429') ||
    msg.includes('UNAVAILABLE') ||
    msg.includes('high demand') ||
    msg.includes('overloaded') ||
    msg.includes('RESOURCE_EXHAUSTED')
  );
}

async function generateWithRetry(
  ai: ReturnType<typeof createGeminiClient>,
  params: {
    contents: Array<{ role: string; parts: Array<Record<string, unknown>> }>;
    tools: Array<{ functionDeclarations: FunctionDeclaration[] }>;
  }
): Promise<GenerateContentResponse> {
  const modelsToTry = ['gemini-3.1-flash-lite', 'gemini-3.1-flash-lite', 'gemini-4-hydrogen'];
  let lastError: unknown;

  for (let i = 0; i < modelsToTry.length; i++) {
    const model = modelsToTry[i];
    try {
      return await ai.models.generateContent({
        model,
        contents: params.contents,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          tools: params.tools,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });
    } catch (err) {
      lastError = err;
      if (!isTransientDemandError(err) || i === modelsToTry.length - 1) {
        break;
      }
      await sleep(450 * (i + 1));
    }
  }

  if (isTransientDemandError(lastError)) {
    throw new Error(
      'AI Advisor is experiencing temporary high demand. Please tap Retry in a few seconds, or use the Loss Calculator / Ask Before Pay tabs for instant verified calculations.'
    );
  }
  throw lastError instanceof Error
    ? lastError
    : new Error('Unable to reach AI Advisor right now. Please try again.');
}

function formatINRSimple(n: number): string {
  return `₹${Math.round(n).toLocaleString('en-IN')}`;
}

export async function runAdvisorAgent(
  message: string,
  userProfile?: Partial<UserSpendProfile>
): Promise<{
  reply: string;
  citations: SourceCitationInfo[];
  toolUsed: string | null;
}> {
  const ai = createGeminiClient();
  const citations: SourceCitationInfo[] = [];
  let toolUsed: string | null = null;
  let fallbackStructuredSummary = '';

  const tools = [
    {
      functionDeclarations: [
        calculateBestCardsTool,
        checkMerchantSpendTool,
        lookupCardClauseTool,
      ],
    },
  ];

  const statedSpends = parseStatedMonthlySpends(message);
  const contextSummary = userProfile
    ? `Context: salary ₹${userProfile.monthlySalary ?? 80000}/mo, payment habit: ${userProfile.paymentBehavior ?? 'full'}. Calculator snapshot (use ONLY if the user asks about their current spends/plan): ${JSON.stringify(userProfile.spends ?? {})}.`
    : '';

  const contents: Array<{ role: string; parts: Array<Record<string, unknown>> }> = [
    {
      role: 'user',
      parts: [
        {
          text: contextSummary ? `${contextSummary}\n\nUser question: ${message}` : message,
        },
      ],
    },
  ];

  const firstResponse = await generateWithRetry(ai, { contents, tools });

  const functionCalls = firstResponse.functionCalls;
  if (!functionCalls || functionCalls.length === 0) {
    return {
      reply:
        firstResponse.text?.trim() ||
        'Ask me about your monthly spends or a specific store purchase, and I will check our verified bank clauses for you.',
      citations,
      toolUsed,
    };
  }

  const firstCandidateContent = firstResponse.candidates?.[0]?.content;
  if (firstCandidateContent) {
    contents.push({
      role: firstCandidateContent.role ?? 'model',
      parts: (firstCandidateContent.parts ?? []) as Array<Record<string, unknown>>,
    });
  }

  const functionResponseParts: Array<Record<string, unknown>> = [];

  for (const call of functionCalls) {
    const args = (call.args ?? {}) as Record<string, unknown>;
    let resultPayload: unknown = {};

    if (call.name === 'calculateBestCards') {
      toolUsed = 'calculateBestCards';
      const modelSpends = {
        online_shopping: Number(args.onlineShopping ?? 0),
        food_delivery: Number(args.foodDelivery ?? 0),
        upi_shops: Number(args.upiShops ?? 0),
        fuel: Number(args.fuel ?? 0),
        bills: Number(args.bills ?? 0),
        travel: Number(args.travel ?? 0),
      };
      // The user's typed amounts always win over whatever the model passed.
      const spends = { ...modelSpends, ...statedSpends };
      const corrected = (Object.keys(statedSpends) as Array<keyof typeof statedSpends>).filter(
        (k) => modelSpends[k] !== statedSpends[k]
      );
      const profile: UserSpendProfile = {
        monthlySalary: Number(args.monthlySalary ?? userProfile?.monthlySalary ?? 80000),
        spends,
        cardStatus: userProfile?.cardStatus ?? 'none',
        paymentBehavior:
          args.paysInFull === false ? 'sometimes_carry' : userProfile?.paymentBehavior ?? 'full',
        flightFrequency: userProfile?.flightFrequency ?? '0_1',
      };
      const usedAmounts = Object.entries(spends)
        .filter(([, v]) => v > 0)
        .map(([k, v]) => `${k.replace(/_/g, ' ')} ${formatINRSimple(v)}/mo`)
        .join(', ');
      const calc = calculateRecommendation(profile);
      for (const cat of calc.categoryBreakdown) {
        citations.push(cat.citation);
      }

      if (calc.debtGuardrailTriggered) {
        fallbackStructuredSummary =
          'Credit Safety Alert: Carrying a card balance costs ~36–42% annual interest, which wipes out any 1%–5% card rewards. We refuse to recommend reward cards until monthly bills are paid in full.';
      } else {
        const cardLines = calc.recommendedStack.map((item, idx) => {
          const cats = item.categoryDetails
            .map(
              (d) =>
                `${d.categoryLabel} (${formatINRSimple(d.monthlySpend)}/mo -> +${formatINRSimple(d.monthlyReward)}/mo, ${d.citation.clauseRef})`
            )
            .join('; ');
          return `${idx + 1}. ${item.card.name} (${item.card.bank}): Net +${formatINRSimple(item.netAnnualGain)}/yr (${item.feeWaived ? 'Fee waived / ₹0' : `Fee ${formatINRSimple(item.effectiveAnnualFee)}/yr`}) — Best for ${cats}.`;
        });
        fallbackStructuredSummary = `Using: ${usedAmounts || 'no amounts given'}.\nBest cards for ${formatINRSimple(calc.totalMonthlySpend)}/mo:\n• You keep ${formatINRSimple(calc.netAnnualGain)} a year (${formatINRSimple(calc.grossAnnualGain)} rewards − ${formatINRSimple(calc.totalAnnualFees)} fees)\n${cardLines.join('\n')}`;
      }

      resultPayload = {
        amountsUsedPerMonth: spends,
        amountsTakenFromUserMessage: statedSpends,
        correctedFromUserMessage: corrected,
        debtGuardrailTriggered: calc.debtGuardrailTriggered,
        debtGuardrailMessage: calc.debtGuardrailMessage,
        totalMonthlySpend: calc.totalMonthlySpend,
        grossAnnualGain: calc.grossAnnualGain,
        totalAnnualFees: calc.totalAnnualFees,
        netAnnualGain: calc.netAnnualGain,
        recommendedCards: calc.recommendedStack.map((item) => ({
          cardName: item.card.name,
          bank: item.card.bank,
          netAnnualGain: item.netAnnualGain,
          effectiveAnnualFee: item.effectiveAnnualFee,
          feeWaived: item.feeWaived,
          vsNextBestAnnualDelta: item.vsNextBestAnnualDelta,
          categories: item.categoryDetails.map((d) => ({
            category: d.categoryLabel,
            monthlySpend: d.monthlySpend,
            monthlyReward: d.monthlyReward,
            annualReward: d.annualReward,
            clause: `${d.citation.bank} · ${d.citation.clauseRef} · ${d.citation.termsDate}`,
          })),
        })),
      };
    } else if (call.name === 'checkMerchantSpend') {
      toolUsed = 'checkMerchantSpend';
      const merchant = String(args.merchantQuery ?? 'Amazon');
      const amount = Number(args.amount ?? 1000);
      const res = evaluateAskBeforePay(merchant, amount);
      citations.push(res.winningCard.citation);
      fallbackStructuredSummary = `Best card for "${res.merchantQuery}" (${formatINRSimple(res.amount)}):\n• Use ${res.winningCard.cardName} (${res.winningCard.bank}) — Earn ${formatINRSimple(res.winningCard.estimatedReward)} (${res.winningCard.effectiveRatePercent}% return).\n• Rule: ${res.winningCard.reason} (${res.winningCard.citation.bank} · ${res.winningCard.citation.clauseRef} · ${res.winningCard.citation.termsDate})${
        res.runnerUp
          ? `\n• Beats runner-up ${res.runnerUp.cardName} by +${formatINRSimple(res.runnerUp.deltaRupees)}.`
          : ''
      }`;
      resultPayload = res;
    } else if (call.name === 'lookupCardClause') {
      toolUsed = 'lookupCardClause';
      const q = String(args.cardQuery ?? '').toLowerCase();
      const catalogue = getVerifiedCardCatalogue();
      const matched = catalogue.filter(
        (c) => c.name.toLowerCase().includes(q) || c.bank.toLowerCase().includes(q)
      );
      const targetCards = matched.length > 0 ? matched.slice(0, 4) : catalogue.slice(0, 3);
      for (const c of targetCards) {
        if (c.rules[0]) {
          citations.push({
            bank: c.bank,
            cardName: c.name,
            clauseRef: c.rules[0].clauseRef,
            termsDate: c.rules[0].termsDate,
            summary: c.rules[0].summary,
          });
        }
      }
      fallbackStructuredSummary = targetCards
        .map(
          (c) =>
            `• ${c.name} (${c.bank}): Fee ${c.annualFee === 0 ? '₹0 (Lifetime Free)' : formatINRSimple(c.annualFee)} — ${c.primaryTagline}`
        )
        .join('\n');
      resultPayload = targetCards.map((c) => ({
        name: c.name,
        bank: c.bank,
        annualFee: c.annualFee,
        feeWaiverThreshold: c.feeWaiverThreshold,
        rules: c.rules,
        exclusions: c.exclusions,
      }));
    }

    functionResponseParts.push({
      functionResponse: {
        id: call.id,
        name: call.name,
        response: { result: resultPayload },
      },
    });
  }

  contents.push({
    role: 'user',
    parts: functionResponseParts,
  });

  let finalText = '';
  try {
    const finalResponse = await generateWithRetry(ai, { contents, tools });
    finalText = (finalResponse.text ?? '').trim();
  } catch {
    // If summary step experiences a transient error AFTER deterministic tools already succeeded,
    // return the exact deterministic tool summary rather than failing the request.
    finalText = '';
  }

  // Deduplicate citations by cardName + clauseRef
  const seen = new Set<string>();
  const uniqueCitations = citations.filter((c) => {
    const key = `${c.cardName}::${c.clauseRef}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  return {
    reply:
      finalText.length >= 25
        ? finalText
        : fallbackStructuredSummary ||
          'Here is the verified breakdown from our rules engine based on current bank clauses.',
    citations: uniqueCitations,
    toolUsed,
  };
}
