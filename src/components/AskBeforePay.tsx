import { useEffect, useState } from 'react';
import { AlertTriangle, ArrowRight, Search, Sparkles } from 'lucide-react';
import type { AskBeforePayResult } from '../types/simplgainx';
import { formatINR, trackEvent } from '../utils/format';
import { SourceCitation } from './SourceCitation';

const QUICK_SCENARIOS = [
  { label: 'Dell laptop on Amazon · ₹55,000', merchant: 'Dell laptop on Amazon', amount: 55000 },
  { label: 'Swiggy dinner · ₹850', merchant: 'Swiggy dinner', amount: 850 },
  { label: 'BPCL Petrol · ₹2,500', merchant: 'BPCL Petrol pump', amount: 2500 },
  { label: 'BESCOM Electricity · ₹3,200', merchant: 'BESCOM Electricity Bill', amount: 3200 },
  { label: 'Kirana QR UPI · ₹1,200', merchant: 'Kirana shop UPI QR', amount: 1200 },
];

function initialFromUrl(): { q: string; amt: number } {
  if (typeof window === 'undefined') return { q: 'Dell laptop on Amazon', amt: 55000 };
  const params = new URLSearchParams(window.location.search);
  const q = params.get('q')?.slice(0, 80);
  const amt = Number(params.get('amt'));
  return q && amt > 0 ? { q, amt } : { q: 'Dell laptop on Amazon', amt: 55000 };
}

export function AskBeforePay() {
  const [initial] = useState(initialFromUrl);
  const [merchantQuery, setMerchantQuery] = useState(initial.q);
  const [amountInput, setAmountInput] = useState(String(initial.amt));
  const [result, setResult] = useState<AskBeforePayResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runCheck = async (query: string, amt: number) => {
    setLoading(true);
    setError(null);
    trackEvent('ask_before_pay_used', { amount: amt });
    try {
      const res = await fetch('/api/ask-before-pay', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ merchantQuery: query, amount: amt }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not evaluate this purchase');
      }
      setResult(data as AskBeforePayResult);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error');
    } finally {
      setLoading(false);
    }
  };

  // Pre-populate (from the homepage chip if one was tapped) so users immediately see a result
  useEffect(() => {
    runCheck(initial.q, initial.amt);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(amountInput.replace(/[^0-9]/g, ''));
    if (!merchantQuery.trim() || !numeric || numeric <= 0) {
      setError('Enter both a store/merchant name and a valid ₹ amount.');
      return;
    }
    runCheck(merchantQuery.trim(), numeric);
  };

  return (
    <section className="py-8 sm:py-12 pb-28 sm:pb-16">
      <div className="max-w-5xl mx-auto px-4 sm:px-6">
        <div className="mb-8">
          <p className="text-xs font-mono font-semibold text-emerald-700 mb-1 uppercase tracking-wider">
            Ask before you pay
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900">
            Which card earns most on this spend?
          </h1>
          <p className="mt-2 text-base text-slate-600 max-w-2xl">
            Enter a store or bill and the amount. We check each bank&apos;s caps and exclusions and
            show the card that gives you the most back.
          </p>
        </div>

        {/* Input Card */}
        <div className="sgx-glass rounded-2xl p-5 sm:p-7">
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
            <div className="md:col-span-6">
              <label
                htmlFor="merchant-input"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Where are you paying?
              </label>
              <div className="relative">
                <Search
                  className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  id="merchant-input"
                  type="text"
                  value={merchantQuery}
                  onChange={(e) => setMerchantQuery(e.target.value)}
                  placeholder="e.g. Dell laptop on Amazon, Swiggy, BPCL"
                  className="w-full min-h-[46px] pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 bg-slate-50 text-base text-slate-900 placeholder:text-slate-500 focus:outline-none focus:bg-white focus:border-emerald-600"
                />
              </div>
            </div>

            <div className="md:col-span-3">
              <label
                htmlFor="amount-input"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Amount (₹)
              </label>
              <input
                id="amount-input"
                type="number"
                min={1}
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                inputMode="numeric"
                className="w-full min-h-[46px] px-4 py-2.5 rounded-xl border border-slate-300 bg-slate-50 font-mono text-base text-slate-900 tabular-nums focus:outline-none focus:bg-white focus:border-emerald-600"
              />
            </div>

            <div className="md:col-span-3">
              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[46px] px-5 py-2.5 rounded-full bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-sm"
              >
                <span>{loading ? 'Checking...' : 'Which card for this?'}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </form>

          {/* 1-Tap Scenarios */}
          <div className="mt-5 pt-4 border-t border-slate-200">
            <div className="text-xs font-medium text-slate-500 mb-2.5">Try a common checkout:</div>
            <div className="flex flex-wrap gap-2">
              {QUICK_SCENARIOS.map((sc) => (
                <button
                  key={sc.label}
                  type="button"
                  onClick={() => {
                    setMerchantQuery(sc.merchant);
                    setAmountInput(String(sc.amount));
                    runCheck(sc.merchant, sc.amount);
                  }}
                  className="min-h-[44px] px-3.5 py-1.5 rounded-full border border-slate-200 bg-slate-50 hover:border-emerald-500 hover:bg-emerald-50 hover:text-emerald-800 text-xs font-medium text-slate-700 cursor-pointer transition-colors"
                >
                  {sc.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {error && (
          <div className="mt-4 p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* Result Panel */}
        {result && (
          <div className="mt-6 sgx-glass-emerald rounded-2xl p-6 sm:p-7">
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
              <div className="space-y-3 flex-1">
                <div className="text-xs text-slate-500">
                  Category detected:{' '}
                  <strong className="text-slate-900">{result.detectedCategoryLabel}</strong> · Spend{' '}
                  <span className="font-mono tabular-nums font-semibold text-emerald-700">
                    {formatINR(result.amount)}
                  </span>
                </div>

                <div>
                  <span className="text-xs font-mono font-semibold text-emerald-700">
                    Best card for this purchase
                  </span>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-0.5">
                    {result.winningCard.cardName}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {result.winningCard.bank} · {result.winningCard.network}
                  </p>
                </div>

                <p className="text-sm text-slate-700 leading-relaxed max-w-xl">
                  {result.winningCard.reason}
                </p>

                {result.winningCard.capWarning && (
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2">
                    <AlertTriangle
                      className="w-4 h-4 text-amber-600 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>{result.winningCard.capWarning}</span>
                  </div>
                )}

                <div className="pt-1">
                  <SourceCitation citation={result.winningCard.citation} />
                </div>
              </div>

              {/* Signature Metallic Dark Card for Checkout Reward Pop */}
              <div className="md:w-64 shrink-0 p-5 rounded-2xl bg-gradient-to-br from-[#0f2428] via-[#0a1518] to-[#060c0e] border border-emerald-500/30 text-white shadow-lg flex flex-col justify-between">
                <div>
                  <div className="text-xs text-slate-400">You earn on this spend</div>
                  <div className="font-display text-4xl font-bold text-emerald-400 tabular-nums mt-1">
                    {formatINR(result.winningCard.estimatedReward)}
                  </div>
                  <div className="text-xs text-slate-300 mt-1 font-mono tabular-nums">
                    {result.winningCard.effectiveRatePercent}% effective return
                  </div>
                </div>

                {result.runnerUp && (
                  <div className="mt-5 pt-4 border-t border-white/10 text-xs text-slate-300">
                    <div className="inline-flex items-center gap-1 text-emerald-400 font-medium mb-1">
                      <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>+{formatINR(result.runnerUp.deltaRupees)} more</span>
                    </div>
                    <p className="text-slate-400">
                      vs {result.runnerUp.cardName} ({formatINR(result.runnerUp.estimatedReward)})
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div className="mt-5 pt-4 border-t border-slate-200 text-xs text-slate-500">
              {result.guardrailNote}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
