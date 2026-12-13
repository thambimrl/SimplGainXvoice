import { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  Flag,
  Fuel,
  Lock,
  Percent,
  Plane,
  Scale,
  ShieldAlert,
  Store,
  Wallet,
  XCircle,
} from 'lucide-react';
import { motion } from 'motion/react';
import type { CalculationResult } from '../types/simplgainx';
import { extractStructuredCardPerks } from '../utils/cardPerks';
import { formatINR, trackEvent } from '../utils/format';
import { CATEGORY_LABELS } from '../utils/labels';
import { SourceCitation } from './SourceCitation';
import { ApplyGuide } from './ApplyGuide';
import { disclosureLine, reviewerLine } from '../config/company';
import { cardPath, Link, ROUTES } from '../router';

interface BestCardsResultProps {
  result: CalculationResult;
  ready: boolean;
  existingCardIds?: string[];
  onSaveToWalletWithDetails: (
    cardIds: string[],
    leadDetails?: { name: string; email: string; city: string }
  ) => void;
  onOpenAskPay: () => void;
  onOpenHowWeRank: () => void;
  onOpenReportError: (context: string) => void;
}

const ROLE_STYLES = [
  { accent: 'text-emerald-700', border: 'border-emerald-600/35' },
  { accent: 'text-sky-700', border: 'border-slate-200' },
  { accent: 'text-indigo-700', border: 'border-slate-200' },
];

export function BestCardsResult({
  result,
  ready,
  existingCardIds = [],
  onSaveToWalletWithDetails,
  onOpenAskPay,
  onOpenHowWeRank,
  onOpenReportError,
}: BestCardsResultProps) {
  const [expandedCardIds, setExpandedCardIds] = useState<Record<string, boolean>>({});
  const [showWhyNotOthers, setShowWhyNotOthers] = useState(false);
  const [mobileCompareIdx, setMobileCompareIdx] = useState(0);
  const [showTable, setShowTable] = useState(false);

  const [leadName, setLeadName] = useState('');
  const [leadEmail, setLeadEmail] = useState('');
  const [leadCity, setLeadCity] = useState('');
  const [leadConsent, setLeadConsent] = useState(false);
  const [leadError, setLeadError] = useState<string | null>(null);

  const toggleCard = (cardId: string) => {
    trackEvent('why_card_opened', { cardId });
    setExpandedCardIds((prev) => ({ ...prev, [cardId]: !prev[cardId] }));
  };

  if (result.debtGuardrailTriggered) {
    return (
      <section id="best-cards-result" className="py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="bg-red-50 border border-red-200 rounded-2xl p-6 sm:p-8">
            <div className="flex items-start gap-4">
              <ShieldAlert className="w-7 h-7 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <h2 className="font-display text-2xl font-bold text-slate-900">
                  We will not recommend a rewards card while you carry a balance
                </h2>
                <p className="mt-2 text-sm sm:text-base text-slate-700 leading-relaxed max-w-2xl">
                  {result.debtGuardrailMessage}
                </p>
                <div className="mt-4 pt-4 border-t border-red-200 text-sm text-slate-700">
                  Once you pay the full bill every month, switch your answer to &quot;Always pay in
                  full&quot; and we&apos;ll show your card plan.{' '}
                  <Link to={ROUTES.learn} className="font-semibold text-emerald-700 underline">
                    How to set up auto-pay
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (!ready) {
    return (
      <section id="best-cards-result" className="py-8" aria-busy="true">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-4">
          <span className="sr-only">Working out your best cards…</span>
          <div className="sgx-skeleton h-8 w-2/3" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="sgx-skeleton h-72" />
            <div className="sgx-skeleton h-72" />
            <div className="sgx-skeleton h-72" />
          </div>
        </div>
      </section>
    );
  }

  const comparisonRows = result.comparisonTable ?? [];
  const oneCardPath = result.oneCardPath ?? [];
  const activeMobileRow = comparisonRows[mobileCompareIdx] ?? comparisonRows[0];

  return (
    <section id="best-cards-result" className="py-8 space-y-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        {/* Cardholders: keep your card and add one (v2 report P1-7) */}
        {result.existingCardComparison && (
          <div className="mb-8 sgx-glass-emerald rounded-2xl p-5 sm:p-6">
            <p className="text-xs font-mono font-semibold text-emerald-800">Step 3 of 4 · Your best next step</p>
            {result.keepPlusOne ? (
              <>
                <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-slate-900 text-balance">
                  Keep {result.keepPlusOne.keepCardNames.join(' + ')}. Add {result.keepPlusOne.addCardName}.
                </h2>
                <p className="mt-2 text-base text-slate-700">
                  You&apos;d keep{' '}
                  <strong className="text-emerald-800 tabular-nums">{formatINR(result.keepPlusOne.netWithAdd)} a year</strong>{' '}
                  instead of {formatINR(result.existingCardComparison.netAnnualGain)} today:{' '}
                  <strong className="tabular-nums">+{formatINR(result.keepPlusOne.gainVsCurrent)} a year</strong>, with
                  one new card.
                </p>
                <div className="mt-4 flex flex-wrap gap-3">
                  <Link
                    to={cardPath(result.keepPlusOne.addCardId)}
                    className="min-h-[48px] px-6 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-base inline-flex items-center gap-2"
                  >
                    Check eligibility &amp; apply for {result.keepPlusOne.addCardBank}
                  </Link>
                  <span className="text-sm text-slate-600 self-center">
                    No credit check on SimplGainX · Apply for one card at a time
                  </span>
                </div>
              </>
            ) : (
              <h2 className="mt-1 font-display text-2xl font-bold text-slate-900">
                Your current cards already suit your spends well. Adding one wouldn&apos;t add much.
              </h2>
            )}
            <p className="mt-4 text-sm text-slate-600">
              Or switch entirely to the best cards for you (below): {formatINR(result.netAnnualGain)} a year,{' '}
              {formatINR(result.yearlyLoss)} more than your cards keep today.
            </p>
          </div>
        )}

        {/* Headline & Summary Strip */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div>
            {!result.existingCardComparison && (
              <p className="text-xs font-mono font-semibold text-emerald-800 mb-1">Step 3 of 4 · Your card plan</p>
            )}
            <p className="text-sm text-emerald-800 mb-1">
              We checked {result.totalCardsEvaluated} cards and ranked them only by what you&apos;d
              earn after fees.
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
              {result.existingCardComparison ? 'Or switch to your best' : 'Your best'} {result.recommendedStack.length}-card plan: you keep{' '}
              <span className="text-emerald-700 tabular-nums">
                {formatINR(result.netAnnualGain)} a year
              </span>
            </h2>
            <p className="mt-1 font-mono text-sm text-slate-600 tabular-nums">
              {formatINR(result.grossAnnualGain)} rewards − {formatINR(result.totalAnnualFees)} fees
              charged = {formatINR(result.netAnnualGain)}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onOpenHowWeRank}
              className="min-h-[44px] px-4 py-2 rounded-full border border-slate-300 bg-white hover:bg-slate-50 text-sm font-medium text-slate-700 inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Scale className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
              <span>How we rank</span>
            </button>
            <button
              type="button"
              onClick={() =>
                document.getElementById('save-plan')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
              }
              className="min-h-[44px] px-5 py-2 rounded-full border-2 border-emerald-700 text-emerald-800 bg-white hover:bg-emerald-50 text-sm font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors"
            >
              <Wallet className="w-4 h-4" aria-hidden="true" />
              <span>Save my card plan (free)</span>
            </button>
          </div>
        </div>

        {oneCardPath.length > 1 && !result.existingCardComparison && (
          <div className="mb-6 p-4 sm:p-5 rounded-2xl bg-white border border-slate-200">
            <h3 className="font-display text-lg font-bold text-slate-900">
              New to credit cards? Start with one.
            </h3>
            <ol className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-3">
              {oneCardPath.map((step, i) => (
                <li key={step.cardId} className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-xs font-mono text-slate-600">
                    {i === 0 ? 'Your first card alone' : `Adding card ${i + 1}`}
                  </div>
                  <div className="font-semibold text-slate-900 text-sm">{step.cardName}</div>
                  <div className="mt-1 font-mono text-sm text-emerald-700 tabular-nums">
                    {i === 0
                      ? `${formatINR(step.cumulativeNet)} a year`
                      : `+${formatINR(step.addedNet)} a year (total ${formatINR(step.cumulativeNet)})`}
                  </div>
                </li>
              ))}
            </ol>
          </div>
        )}

        {/* 1-3 Recommended Cards Grid */}
        <div
          className={`grid grid-cols-1 gap-6 ${
            result.recommendedStack.length === 1
              ? 'md:grid-cols-1 max-w-2xl'
              : result.recommendedStack.length === 2
              ? 'md:grid-cols-2'
              : 'md:grid-cols-2 lg:grid-cols-3'
          }`}
        >
          {result.recommendedStack.map((item, idx) => {
            const isExpanded = Boolean(expandedCardIds[item.card.id]);
            const engineMeta = ROLE_STYLES[idx] ?? ROLE_STYLES[0];
            const useFor = item.assignedCategories.map((c) => CATEGORY_LABELS[c]).join(' & ');
            const perks = extractStructuredCardPerks(item.card);
            return (
              <motion.article
                key={item.card.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, delay: idx * 0.08 }}
                className={`sgx-glass rounded-2xl p-5 sm:p-6 flex flex-col justify-between relative overflow-hidden transition-all hover:shadow-md ${engineMeta.border}`}
              >
                {idx === 0 && (
                  <div
                    className="absolute top-0 left-0 right-0 h-1 bg-emerald-700"
                    aria-hidden="true"
                  />
                )}
                <div>
                  <div className="text-sm mb-2">
                    <span className={`font-semibold ${engineMeta.accent}`}>
                      Card {idx + 1} · Use for: {useFor || 'everyday spends'}
                    </span>
                    {item.vsNextBestAnnualDelta > 0 && (
                      <div className="text-xs text-slate-600 tabular-nums">
                        Earns {formatINR(item.vsNextBestAnnualDelta)} a year more than {item.nextBestCardName}{' '}
                        on these spends
                      </div>
                    )}
                  </div>

                  <div className="text-xs text-slate-500 mb-1">
                    {item.card.bank} · {item.card.network}
                    {existingCardIds.includes(item.card.id) && (
                      <span className="text-emerald-700 font-medium"> · Already held</span>
                    )}
                  </div>
                  <h3 className="font-display text-xl font-bold text-slate-900">
                    {item.card.name}
                  </h3>
                  <p className="mt-1 text-sm text-slate-600 leading-snug">
                    {item.card.primaryTagline}
                  </p>


                  {/* Key Annual Economics */}
                  <div className="mt-4 grid grid-cols-3 gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <div>
                      <div className="text-xs text-slate-600">Rewards / yr</div>
                      <div className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                        {formatINR(item.annualGrossGain)}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-600">Fee charged</div>
                      <div className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                        {formatINR(item.effectiveAnnualFee)}
                      </div>
                      <div className="text-xs text-slate-600">
                        {item.card.annualFee === 0 ? 'No fee' : item.feeWaived ? 'Waived at your spend' : 'Not waived in this plan'}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-600">You keep</div>
                      <div className="font-mono text-sm font-bold text-emerald-700 tabular-nums">
                        {formatINR(item.netAnnualGain)}
                      </div>
                    </div>
                  </div>
                  {!item.feeWaived && item.card.annualFee > 0 && item.card.feeWaiverThreshold !== null && (
                    <p className="mt-2 text-xs text-slate-600">
                      In this plan the card gets{' '}
                      {formatINR(
                        12 *
                          result.categoryBreakdown
                            .filter((b) => item.assignedCategories.includes(b.category))
                            .reduce((sum, b) => sum + b.monthlySpend, 0)
                      )}{' '}
                      of your spends a year; the fee is waived only above{' '}
                      {formatINR(item.card.feeWaiverThreshold)}. Used on its own (table below) it would get all your
                      spends, so the fee may be waived there.
                    </p>
                  )}

                  {/* Structured Reward & Store Offers Breakdown */}
                  <div className={`mt-4 rounded-xl border border-slate-200 bg-white divide-y divide-slate-200 text-xs ${isExpanded ? '' : 'hidden sm:block'}`}>
                    <div className="p-2.5 flex items-start gap-2.5">
                      <Percent className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                      <div>
                        <span className="text-slate-500">Cashback &amp; points: </span>
                        <span className="text-slate-800 font-medium">{perks.cashbackSummary}</span>
                      </div>
                    </div>
                    {result.airTraveller && item.card.loungeVisitsPerYear > 0 && (
                      <div className="p-2.5 flex items-start gap-2.5">
                        <Plane className="w-3.5 h-3.5 text-sky-600 shrink-0 mt-0.5" aria-hidden="true" />
                        <div>
                          <span className="text-slate-600">For your flights: </span>
                          <span className="text-slate-800 font-medium">{perks.loungeSummary}</span>
                        </div>
                      </div>
                    )}
                    <div className="p-2.5 flex items-start gap-2.5">
                      <Fuel className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
                      <div>
                        <span className="text-slate-500">Fuel waiver: </span>
                        <span className="text-slate-800 font-medium">{perks.fuelWaiverSummary}</span>
                      </div>
                    </div>
                    <div className="p-2.5 flex items-start gap-2.5">
                      <Store className="w-3.5 h-3.5 text-indigo-600 shrink-0 mt-0.5" aria-hidden="true" />
                      <div className="space-y-1">
                        <span className="text-slate-500 block">Online &amp; offline offers:</span>
                        {perks.onlineOfflineOffers.slice(0, 2).map((offer, i) => (
                          <span key={i} className="block text-xs text-slate-700 leading-snug">
                            {offer}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="mt-4">
                    <button
                      type="button"
                      onClick={() => toggleCard(item.card.id)}
                      className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 hover:border-emerald-600/45 bg-slate-50 text-sm font-semibold text-slate-900 flex items-center justify-between cursor-pointer transition-colors"
                      aria-expanded={isExpanded}
                    >
                      <span>{isExpanded ? 'Hide details' : 'Show perks, maths and bank rules'}</span>
                      <ChevronDown
                        className={`w-4 h-4 text-slate-500 transition-transform ${
                          isExpanded ? 'rotate-180' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>

                    {isExpanded && (
                      <div className="mt-3 space-y-3 text-xs">
                        {item.categoryDetails.map((detail) => (
                          <div
                            key={detail.category}
                            className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5"
                          >
                            <div className="flex items-center justify-between font-medium text-slate-900">
                              <span>
                                {detail.categoryLabel} ({formatINR(detail.monthlySpend)}/mo)
                              </span>
                              <span className="font-mono font-semibold text-emerald-700 tabular-nums">
                                +{formatINR(detail.monthlyReward)}/mo ({detail.effectiveRatePercent}%)
                              </span>
                            </div>
                            {detail.capApplied && (
                              <p className="text-xs text-amber-700">
                                Monthly cap reached — capped strictly per bank terms.
                              </p>
                            )}
                            <SourceCitation citation={detail.citation} />
                          </div>
                        ))}

                        {item.loungeGainUsed > 0 && (
                          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                            <span className="text-slate-700">
                              Lounge access for your flights (separate perk, not in the total)
                            </span>
                            <span className="font-mono font-semibold text-sky-700 tabular-nums">
                              ≈{formatINR(item.loungeGainUsed)}/yr
                            </span>
                          </div>
                        )}

                        <div className="text-xs text-slate-600 pt-1">
                          {reviewerLine(item.card.verifiedDate)}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-200 space-y-3">
                  <ApplyGuide card={item.card} compact />
                  <div className="flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={onOpenAskPay}
                      className="min-h-[44px] text-sm font-semibold text-emerald-700 hover:text-emerald-800 cursor-pointer transition-colors"
                    >
                      Test a store spend →
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenReportError(item.card.name)}
                      className="min-h-[44px] text-xs text-slate-600 hover:text-slate-900 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Flag className="w-3 h-3" aria-hidden="true" />
                      <span>Report an error</span>
                    </button>
                  </div>
                  <p className="text-xs text-slate-600">
                    {disclosureLine(item.card.commissionDisclosure)} · Assumes the full bill is paid.
                  </p>
                </div>
              </motion.article>
            );
          })}
        </div>

        {/* Level 2: Merchant, Travel & Forex Card Assignment Matrix */}
        {result.detailedBreakdown && result.detailedBreakdown.length > 0 && (
          <div className="mt-8 sgx-glass-emerald rounded-2xl p-5 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-4 border-b border-slate-200">
              <div>
                <span className="text-xs font-mono font-semibold text-emerald-700 uppercase tracking-wider">
                  Detailed plan · by store
                </span>
                <h3 className="font-display text-xl font-bold text-slate-900 mt-0.5">
                  Which card to use where
                </h3>
              </div>
              {typeof result.forexSavingsAnnual === 'number' && result.forexSavingsAnnual > 0 && (
                <div className="px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-mono font-semibold text-emerald-800">
                  +{formatINR(result.forexSavingsAnnual)}/yr saved on foreign-currency fees
                </div>
              )}
            </div>

            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {result.detailedBreakdown.map((item) => (
                <div
                  key={item.merchantKey}
                  className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col justify-between gap-2"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-slate-900">{item.merchantLabel}</span>
                      <span className="font-mono text-slate-500 tabular-nums">
                        {formatINR(item.monthlySpend)}/mo
                      </span>
                    </div>
                    <div className="mt-1.5 text-sm font-bold text-emerald-700">
                      Use {item.winningCardName}
                    </div>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">{item.note}</p>
                  </div>
                  <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-xs font-mono">
                    <span className="text-slate-500">{item.citation.clauseRef}</span>
                    <span className="font-bold text-emerald-700 tabular-nums">
                      +{formatINR(item.annualReward + item.forexMarkupSavedAnnual)}/yr (
                      {item.effectiveRatePercent}%)
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Personalized Expense-Based Pros & Cons Comparison Section:
            Mobile (< md), Tablet (md to < lg), and Desktop (lg+) */}
        {comparisonRows.length > 0 && (
          <div className="mt-10 sgx-glass rounded-2xl overflow-hidden">
            <div className="p-5 sm:p-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div>
                <p className="text-xs font-mono font-semibold text-emerald-700 mb-1">
                  Based on your own spends
                </p>
                <h3 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
                  Pros and cons of each card for you
                </h3>
                <p className="text-sm text-slate-600 mt-1">
                  Each card used on its own for all your spends, so fees and waivers can differ from your plan.
                </p>
              </div>
              <button
                type="button"
                aria-expanded={showTable}
                aria-controls="pros-cons-table"
                onClick={() => setShowTable((v) => !v)}
                className="min-h-[44px] px-4 rounded-full border border-slate-300 bg-white hover:bg-slate-50 text-sm font-semibold text-slate-800 shrink-0 cursor-pointer"
              >
                {showTable ? 'Hide the comparison' : `See all ${comparisonRows.length} cards compared`}
              </button>
            </div>
            {showTable && (
            <div id="pros-cons-table">

            {/* 1. MOBILE DEDICATED VIEW (< md) */}
            <div className="md:hidden p-4 space-y-4">
              <div className="flex gap-2 overflow-x-auto pb-1">
                {comparisonRows.map((row, idx) => {
                  const selected = idx === mobileCompareIdx;
                  const isCurrent = existingCardIds.includes(row.cardId);
                  return (
                    <button
                      key={row.cardId}
                      type="button"
                      onClick={() => setMobileCompareIdx(idx)}
                      className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-left shrink-0 cursor-pointer transition-colors ${
                        selected
                          ? 'border-emerald-600 bg-emerald-50 text-slate-900'
                          : 'border-slate-200 bg-white text-slate-700'
                      }`}
                    >
                      <div className="text-xs font-semibold leading-tight max-w-[200px] whitespace-normal">
                        {row.cardName}
                      </div>
                      <div className="text-xs font-mono text-emerald-700 font-semibold mt-0.5">
                        {formatINR(row.netAnnualGain)}/yr
                        {row.inRecommendedStack ? ' · Picked' : isCurrent ? ' · Current' : ''}
                      </div>
                    </button>
                  );
                })}
              </div>

              {activeMobileRow && (
                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-3 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-display text-base font-bold text-slate-900">
                        {activeMobileRow.cardName}
                      </div>
                      <div className="text-slate-500">
                        {activeMobileRow.bank} · {activeMobileRow.network}
                      </div>
                    </div>
                    <div className="text-right font-mono">
                      <div className="text-sm font-bold text-emerald-700 tabular-nums">
                        {formatINR(activeMobileRow.netAnnualGain)}/yr
                      </div>
                      <div className="text-xs text-slate-500">
                        Fee charged: {formatINR(activeMobileRow.effectiveAnnualFee)}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1.5 pt-2 border-t border-slate-200">
                    <div className="font-semibold text-emerald-700">Pros for your spends</div>
                    {activeMobileRow.personalizedPros.map((pro, i) => (
                      <div key={i} className="flex items-start gap-1.5 text-slate-700">
                        <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{pro}</span>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-1.5 pt-2 border-t border-slate-200">
                    <div className="font-semibold text-red-600">Cons &amp; watch-outs</div>
                    {activeMobileRow.personalizedCons.map((con, i) => (
                      <div key={i} className="flex items-start gap-1.5 text-slate-700">
                        <XCircle className="w-3.5 h-3.5 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{con}</span>
                      </div>
                    ))}
                  </div>

                  <p className="text-slate-700 leading-relaxed pt-2 border-t border-slate-200">
                    {activeMobileRow.explanation}
                  </p>
                  <SourceCitation citation={activeMobileRow.citation} expandable={false} />
                </div>
              )}
            </div>

            {/* 2. TABLET DEDICATED VIEW (md to < lg): Side-by-Side 2-Column Comparison Cards */}
            <div className="hidden md:grid lg:hidden md:grid-cols-2 gap-4 p-5">
              {comparisonRows.map((row) => {
                const isCurrent = existingCardIds.includes(row.cardId);
                return (
                  <div
                    key={row.cardId}
                    className={`p-4 rounded-xl border flex flex-col justify-between gap-3 text-xs ${
                      row.inRecommendedStack
                        ? 'bg-emerald-50/70 border-emerald-600/45'
                        : isCurrent
                        ? 'bg-amber-50/70 border-amber-400'
                        : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-200">
                        <div>
                          <div className="font-semibold text-sm text-slate-900">{row.cardName}</div>
                          <div className="text-slate-500">
                            {row.bank} · {row.network}
                          </div>
                          <div className="mt-1 font-mono text-xs font-semibold text-emerald-700">
                            {row.inRecommendedStack
                              ? 'In your optimal stack'
                              : isCurrent
                              ? 'Currently in your wallet'
                              : row.cardType}
                          </div>
                        </div>
                        <div className="text-right font-mono shrink-0">
                          <div className="font-bold text-sm text-emerald-700 tabular-nums">
                            {formatINR(row.netAnnualGain)}/yr
                          </div>
                          <div className="text-xs text-slate-500">
                            {formatINR(row.effectiveAnnualFee)} fee charged
                          </div>
                        </div>
                      </div>

                      <div className="mt-3 space-y-1.5">
                        {row.personalizedPros.slice(0, 2).map((pro, idx) => (
                          <div key={idx} className="flex items-start gap-1.5 text-slate-700">
                            <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                            <span>{pro}</span>
                          </div>
                        ))}
                        {row.personalizedCons.slice(0, 2).map((con, idx) => (
                          <div key={idx} className="flex items-start gap-1.5 text-slate-700">
                            <XCircle className="w-3.5 h-3.5 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
                            <span>{con}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-200 space-y-1.5">
                      <p className="text-slate-700 leading-relaxed">{row.explanation}</p>
                      <SourceCitation citation={row.citation} expandable={false} />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* 3. DESKTOP FULL TABLE VIEW (lg+) */}
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[880px]">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <th scope="col" className="py-3.5 px-4 w-56">Card &amp; bank</th>
                    <th scope="col" className="py-3.5 px-4 w-36">You keep a year (alone)</th>
                    <th scope="col" className="py-3.5 px-4 w-36">Fee charged</th>
                    <th scope="col" className="py-3.5 px-4">Pros for your spends</th>
                    <th scope="col" className="py-3.5 px-4">Cons &amp; watch-outs</th>
                    <th scope="col" className="py-3.5 px-4 w-64">Why picked or not</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-xs align-top">
                  {comparisonRows.map((row) => {
                    const isCurrent = existingCardIds.includes(row.cardId);
                    return (
                      <tr
                        key={row.cardId}
                        className={
                          row.inRecommendedStack
                            ? 'bg-emerald-50/60'
                            : isCurrent
                            ? 'bg-amber-50/60'
                            : 'hover:bg-slate-50/70 transition-colors'
                        }
                      >
                        <td className="py-4 px-4">
                          <div className="font-semibold text-sm text-slate-900">{row.cardName}</div>
                          <div className="text-slate-500 mt-0.5">
                            {row.bank} · {row.network}
                          </div>
                          <div className="mt-1.5 font-mono text-xs font-semibold text-emerald-700">
                            {row.inRecommendedStack
                              ? 'In your optimal stack'
                              : isCurrent
                              ? 'Currently in your wallet'
                              : row.cardType}
                          </div>
                        </td>

                        <td className="py-4 px-4 font-mono tabular-nums">
                          <div className="font-bold text-sm text-emerald-700">
                            {formatINR(row.netAnnualGain)}/yr
                          </div>
                          <div className="text-xs text-slate-600 mt-0.5">
                            {formatINR(row.annualGrossGain)} − {formatINR(row.effectiveAnnualFee)}
                          </div>
                        </td>

                        <td className="py-4 px-4 font-mono tabular-nums">
                          <div className="font-semibold text-slate-900">
                            {formatINR(row.effectiveAnnualFee)}
                          </div>
                          <div className="text-xs text-slate-600 mt-0.5">
                            {row.feeWaived ? 'Waived or no fee at your spend' : 'Charged at your spend'}
                          </div>
                        </td>

                        <td className="py-4 px-4">
                          <ul className="space-y-1.5">
                            {row.personalizedPros.map((pro, idx) => (
                              <li key={idx} className="flex items-start gap-1.5 text-slate-700">
                                <Check
                                  className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5"
                                  aria-hidden="true"
                                />
                                <span>{pro}</span>
                              </li>
                            ))}
                          </ul>
                        </td>

                        <td className="py-4 px-4">
                          <ul className="space-y-1.5">
                            {row.personalizedCons.map((con, idx) => (
                              <li key={idx} className="flex items-start gap-1.5 text-slate-700">
                                <XCircle
                                  className="w-3.5 h-3.5 text-red-600 shrink-0 mt-0.5"
                                  aria-hidden="true"
                                />
                                <span>{con}</span>
                              </li>
                            ))}
                          </ul>
                        </td>

                        <td className="py-4 px-4 space-y-2">
                          <p className="text-slate-700 leading-relaxed">{row.explanation}</p>
                          <SourceCitation citation={row.citation} expandable={false} />
                          <Link
                            to={cardPath(row.cardId)}
                            className="min-h-[44px] inline-flex items-center gap-1 text-sm font-semibold text-emerald-700 hover:underline"
                          >
                            <span>Eligibility &amp; how to apply</span>
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            </div>
            )}
          </div>
        )}

        {/* Save my card plan: email-only, consent unticked (audit P0-4, P1-9) */}
        <div id="save-plan" className="mt-8 sgx-glass-emerald rounded-2xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-6 space-y-2">
            <p className="text-xs font-mono font-semibold text-emerald-800">Step 4 of 4 · Save it</p>
            <div className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold text-emerald-700">
              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
              <span>No card numbers or OTPs, ever</span>
            </div>
            <h3 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
              Save my card plan (free)
            </h3>
            <ul className="text-sm text-slate-700 space-y-1.5">
              <li className="text-sm flex gap-2"><Check className="w-4 h-4 text-emerald-700 shrink-0 mt-1" aria-hidden="true" />Come back to your {formatINR(result.netAnnualGain)}-a-year plan anytime</li>
              <li className="text-sm flex gap-2"><Check className="w-4 h-4 text-emerald-700 shrink-0 mt-1" aria-hidden="true" />When alerts launch, we&apos;ll email you the day a bank cuts rewards on your cards</li>
              <li className="text-sm flex gap-2"><Check className="w-4 h-4 text-emerald-700 shrink-0 mt-1" aria-hidden="true" />Delete everything in one tap</li>
            </ul>
          </div>

          <form
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              const email = leadEmail.trim();
              if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                setLeadError('Please enter a valid email address.');
                return;
              }
              if (!leadConsent) {
                setLeadError('Please tick the box so we can save your plan.');
                return;
              }
              setLeadError(null);
              trackEvent('plan_saved', { cards: result.recommendedStack.length });
              onSaveToWalletWithDetails(
                result.recommendedStack.map((item) => item.card.id),
                { name: leadName.trim(), email, city: leadCity.trim() }
              );
            }}
            className="lg:col-span-6 bg-slate-50 border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3"
          >
            <div>
              <label htmlFor="lead-email" className="text-sm font-semibold text-slate-900">
                Email
              </label>
              <input
                id="lead-email"
                type="email"
                autoComplete="email"
                required
                value={leadEmail}
                onChange={(e) => setLeadEmail(e.target.value)}
                className="mt-1 w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-slate-900 text-base focus:outline-none focus:border-emerald-600"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="lead-name" className="text-sm font-medium text-slate-700">
                  Name <span className="text-slate-600 font-normal">(optional)</span>
                </label>
                <input
                  id="lead-name"
                  type="text"
                  autoComplete="given-name"
                  value={leadName}
                  onChange={(e) => setLeadName(e.target.value)}
                  className="mt-1 w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-slate-900 text-base focus:outline-none focus:border-emerald-600"
                />
              </div>
              <div>
                <label htmlFor="lead-city" className="text-sm font-medium text-slate-700">
                  City <span className="text-slate-600 font-normal">(optional)</span>
                </label>
                <input
                  id="lead-city"
                  type="text"
                  autoComplete="address-level2"
                  value={leadCity}
                  onChange={(e) => setLeadCity(e.target.value)}
                  className="mt-1 w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-slate-900 text-base focus:outline-none focus:border-emerald-600"
                />
              </div>
            </div>
            <label className="flex items-start gap-2.5 text-sm text-slate-700 cursor-pointer min-h-[44px]">
              <input
                type="checkbox"
                checked={leadConsent}
                onChange={(e) => setLeadConsent(e.target.checked)}
                className="mt-1 w-5 h-5 rounded border-slate-300 accent-emerald-700 shrink-0"
              />
              <span>
                Save my email, card names and spend amounts so I can see my plan and get alerts. I
                can delete them anytime.{' '}
                <Link to={ROUTES.privacy} className="underline text-emerald-700">Privacy policy</Link>
              </span>
            </label>
            {leadError && (
              <p role="alert" className="text-sm text-red-700">
                {leadError}
              </p>
            )}
            <button
              type="submit"
              className="w-full min-h-[48px] px-5 py-2.5 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-base inline-flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-sm"
            >
              <span>Save my card plan (free)</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
            <p className="text-xs text-slate-600 text-center">
              No credit score check · No card numbers · Delete anytime
            </p>
          </form>
        </div>

        {/* "Why not others?" quick summary */}
        {result.whyNotOthers.length > 0 && (
          <div className="mt-6 sgx-glass rounded-2xl overflow-hidden">
            <button
              type="button"
              onClick={() => setShowWhyNotOthers((prev) => !prev)}
              className="w-full px-5 py-4 flex items-center justify-between text-left hover:bg-slate-50 transition-colors cursor-pointer"
              aria-expanded={showWhyNotOthers}
            >
              <div className="flex items-center gap-2.5">
                <AlertCircle className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
                <span className="text-sm font-semibold text-slate-900">
                  Why other popular cards didn&apos;t make your plan
                </span>
              </div>
              <ChevronDown
                className={`w-4 h-4 text-slate-500 transition-transform ${
                  showWhyNotOthers ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>

            {showWhyNotOthers && (
              <div className="px-5 pb-5 pt-2 border-t border-slate-200 grid grid-cols-1 md:grid-cols-3 gap-4">
                {result.whyNotOthers.map((rej) => (
                  <div
                    key={rej.cardId}
                    className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-sm text-slate-900">{rej.cardName}</span>
                      <span className="font-mono text-xs text-slate-700 tabular-nums">
                        {formatINR(rej.netAnnualGain)}/yr solo
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">{rej.reason}</p>
                    <SourceCitation citation={rej.citation} />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Guardrails bar */}
        <div className="mt-6 p-4 rounded-xl bg-white border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-600">
          <div className="flex items-start sm:items-center gap-2">
            <CheckCircle2
              className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5 sm:mt-0"
              aria-hidden="true"
            />
            <span>
              Pay the full bill on time and you never pay interest.{' '}
              <Link to={ROUTES.learn} className="font-semibold text-emerald-700 underline">
                Here&apos;s how to set up auto-pay
              </Link>
              .
            </span>
          </div>
          <span className="text-slate-600 shrink-0">Not investment advice</span>
        </div>
      </div>
    </section>
  );
}
