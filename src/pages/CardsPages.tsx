import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, ExternalLink, Fuel, Percent, Plane, Search, Store, Zap } from 'lucide-react';
import type { CreditCardRuleProfile, UserSpendProfile } from '../types/simplgainx';
import { extractStructuredCardPerks } from '../utils/cardPerks';
import { type CardStatusFilter, searchCardsCatalogue } from '../utils/cardSearch';
import { formatINR } from '../utils/format';
import { CATEGORY_LABELS } from '../utils/labels';
import { usePageMeta } from '../hooks/usePageMeta';
import { cardPath, Link, ROUTES } from '../router';
import { reviewerLine } from '../config/company';
import { ApplyGuide } from '../components/ApplyGuide';
import { NotFoundPage } from './InfoPages';

const BANK_FILTERS = ['All', 'HDFC', 'SBI', 'ICICI', 'Axis', 'IDFC', 'BOBCARD', 'YES Bank', 'AU Bank', 'PNB', 'Uni / OneCard'];

/* ---------------- /cards ---------------- */
export function CardsCataloguePage({ cardsCatalogue }: { cardsCatalogue: CreditCardRuleProfile[] }) {
  usePageMeta(
    `Compare ${cardsCatalogue.length || 132} Indian credit cards · SimplGainX`,
    'Rewards, caps, fees and fee waivers for Indian credit cards, each with the bank clause it comes from.',
    ROUTES.cards
  );
  const [bankFilter, setBankFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState<CardStatusFilter>('active');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredCards = useMemo(() => {
    const bankMatched = cardsCatalogue.filter((c) => {
      const b = c.bank.toLowerCase();
      if (bankFilter === 'All') return true;
      if (bankFilter === 'Uni / OneCard') return b.includes('uni') || b.includes('onecard');
      if (bankFilter === 'AU Bank') return b.includes('au small finance') || b.includes('au bank');
      if (bankFilter === 'PNB') return b.includes('punjab national') || b.includes('pnb');
      return b.includes(bankFilter.toLowerCase());
    });
    return searchCardsCatalogue(bankMatched, searchQuery, statusFilter, true);
  }, [cardsCatalogue, bankFilter, statusFilter, searchQuery]);

  return (
    <section className="py-10 sm:py-14">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <p className="text-xs font-mono font-semibold text-emerald-700 mb-1.5 uppercase tracking-wider">
          {cardsCatalogue.length} Indian credit cards
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900">
          Every card we check, with the bank rule behind it
        </h1>
        <p className="mt-2 text-sm text-slate-600 max-w-2xl">
          Open any card to see what it would earn on your own spends after fees.
        </p>

        <div className="mt-8 sgx-glass rounded-2xl p-5 sm:p-7">
          <div className="flex flex-col lg:flex-row gap-4 justify-between mb-6">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <input
                type="search"
                aria-label="Search cards"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search card, bank or store (e.g. Swiggy, lounge, AU)"
                className="w-full min-h-[44px] pl-10 pr-4 py-2 rounded-full bg-slate-50 border border-slate-300 text-sm text-slate-900 placeholder:text-slate-500 focus:outline-none focus:border-emerald-600"
              />
            </div>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by bank">
              {BANK_FILTERS.map((bank) => (
                <button
                  key={bank}
                  type="button"
                  aria-pressed={bankFilter === bank}
                  onClick={() => setBankFilter(bank)}
                  className={`min-h-[44px] px-4 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                    bankFilter === bank ? 'bg-emerald-700 border-emerald-700 text-white' : 'bg-white border-slate-300 text-slate-700 hover:text-slate-900'
                  }`}
                >
                  {bank}
                </button>
              ))}
            </div>
          </div>

          <div className="mb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm text-slate-600">
            <span>
              Showing <strong className="text-slate-900">{filteredCards.length}</strong> of {cardsCatalogue.length} cards
            </span>
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by status">
              {([
                { id: 'active', label: 'Open for applications' },
                { id: 'legacy', label: 'No longer issued' },
                { id: 'all', label: 'All' },
              ] as const).map((st) => (
                <button
                  key={st.id}
                  type="button"
                  aria-pressed={statusFilter === st.id}
                  onClick={() => setStatusFilter(st.id)}
                  className={`min-h-[44px] px-3 rounded-full text-xs font-medium border cursor-pointer ${
                    statusFilter === st.id ? 'bg-emerald-50 border-emerald-600 text-emerald-800' : 'bg-white border-slate-300 text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>

          <ul className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredCards.map((card) => {
              const perks = extractStructuredCardPerks(card);
              return (
                <li key={card.id} className="p-4 rounded-xl bg-slate-50/70 border border-slate-200 hover:border-emerald-600/45 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-1.5">
                      <div>
                        <h2 className="font-display font-bold text-base text-slate-900">
                          <Link to={cardPath(card.id)} className="hover:text-emerald-700">{card.name}</Link>
                        </h2>
                        <div className="text-xs text-slate-600">
                          {card.bank} · {card.network}
                          {card.isActiveForNewApplicants === false && <span className="text-red-700 font-medium"> · No longer issued</span>}
                          {card.isBusinessCard && <span className="text-amber-800 font-medium"> · Business</span>}
                        </div>
                      </div>
                      <span className="font-mono text-xs font-semibold text-slate-700 shrink-0 tabular-nums">
                        Fee {card.annualFee === 0 ? '₹0' : formatINR(card.annualFee)}
                      </span>
                    </div>
                    <p className="text-xs text-emerald-800 font-medium flex items-start gap-1.5 mt-2">
                      <Zap className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{card.primaryTagline}</span>
                    </p>
                    <div className="mt-3 pt-2.5 border-t border-slate-200 space-y-1.5 text-xs text-slate-700">
                      <div className="flex items-start gap-1.5"><Percent className="w-3 h-3 text-emerald-700 shrink-0 mt-1" aria-hidden="true" /><span><strong className="text-slate-600 font-medium">Rewards: </strong>{perks.cashbackSummary}</span></div>
                      <div className="flex items-start gap-1.5"><Plane className="w-3 h-3 text-sky-600 shrink-0 mt-1" aria-hidden="true" /><span><strong className="text-slate-600 font-medium">Lounges: </strong>{perks.loungeSummary}</span></div>
                      <div className="flex items-start gap-1.5"><Fuel className="w-3 h-3 text-amber-600 shrink-0 mt-1" aria-hidden="true" /><span><strong className="text-slate-600 font-medium">Fuel: </strong>{perks.fuelWaiverSummary}</span></div>
                    </div>
                  </div>
                  <Link to={cardPath(card.id)} className="mt-3 min-h-[44px] inline-flex items-center gap-1 text-sm font-semibold text-emerald-700 hover:text-emerald-800">
                    Is it worth it for me? <ArrowRight className="w-4 h-4" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}

/* ---------------- /cards/{slug} (audit §18 template) ---------------- */
interface Estimate {
  grossAnnualGain: number;
  annualFeeCharged: number;
  feeWaived: boolean;
  netAnnualGain: number;
  loungeValue: number;
  airTraveller: boolean;
  eligibleBySalary: boolean;
  alternatives: Array<{ cardId: string; cardName: string; bank: string; netAnnualGain: number; annualFee: number }>;
}

export function CardDetailPage({
  cardId,
  cardsCatalogue,
  profile,
}: {
  cardId: string;
  cardsCatalogue: CreditCardRuleProfile[];
  profile: UserSpendProfile;
}) {
  const card = cardsCatalogue.find((c) => c.id === cardId);
  const [estimate, setEstimate] = useState<Estimate | null>(null);
  usePageMeta(
    card ? `${card.name}: is it worth it for your spends? · SimplGainX` : 'Card · SimplGainX',
    card
      ? `${card.name} by ${card.bank}: rewards by category, caps, fees and fee waiver, eligibility and how to apply, with the bank clause for each rule.`
      : 'Credit card details.',
    card ? cardPath(card.id) : ROUTES.cards
  );

  useEffect(() => {
    if (!card) return;
    fetch('/api/card-estimate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cardId: card.id, profile }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setEstimate(d))
      .catch(() => setEstimate(null));
  }, [card, profile]);

  if (cardsCatalogue.length > 0 && !card) return <NotFoundPage />;
  if (!card) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <div className="sgx-skeleton h-10 w-2/3" />
        <div className="sgx-skeleton h-24 w-full mt-6" />
      </div>
    );
  }

  const perks = extractStructuredCardPerks(card);
  const monthly = Object.values(profile.spends).reduce((a, b) => a + b, 0);
  const bestFor = (card.generalPros ?? []).slice(0, 2);
  const notFor = (card.generalCons ?? []).slice(0, 2);

  return (
    <section className="py-10 sm:py-14">
      <div className="max-w-3xl mx-auto px-4 sm:px-6">
        <Link to={ROUTES.cards} className="min-h-[44px] inline-flex items-center text-sm text-emerald-700 font-semibold">← All cards</Link>
        <p className="text-sm text-slate-600 mt-2">{card.bank} · {card.network}{card.isActiveForNewApplicants === false ? ' · No longer issued to new applicants' : ''}</p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 text-balance">
          {card.name}: is it worth it for your spends?
        </h1>

        <div className="mt-6 sgx-glass-emerald rounded-2xl p-5 sm:p-6">
          {estimate ? (
            <>
              <p className="text-base text-slate-800">
                At <strong>{formatINR(monthly)} a month</strong> you&apos;d keep{' '}
                <strong className="text-emerald-700 tabular-nums">{formatINR(estimate.netAnnualGain)} a year</strong> with this card alone.
              </p>
              <p className="mt-1 font-mono text-sm text-slate-600 tabular-nums">
                {formatINR(estimate.grossAnnualGain)} rewards − {formatINR(estimate.annualFeeCharged)} fee charged
                {estimate.feeWaived && card.annualFee > 0 ? ' (waived at your spend)' : ''} = {formatINR(estimate.netAnnualGain)}
              </p>
              {estimate.airTraveller && estimate.loungeValue > 0 && (
                <p className="mt-1 text-sm text-sky-800">Plus airport lounge access worth about {formatINR(estimate.loungeValue)} for your flights (not added above).</p>
              )}
              {!estimate.eligibleBySalary && (
                <p className="mt-2 text-sm text-amber-800">Your salary is below this card&apos;s published minimum income, so the bank may not approve it.</p>
              )}
            </>
          ) : (
            <div className="sgx-skeleton h-12 w-full" />
          )}
          <Link to={ROUTES.home} className="mt-3 min-h-[44px] inline-flex items-center text-sm font-semibold text-emerald-700">Change my spends →</Link>
        </div>

        {(bestFor.length > 0 || notFor.length > 0) && (
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">Best for</h2>
              <ul className="mt-2 list-disc pl-5 text-sm text-slate-700 space-y-1">{bestFor.map((p) => <li key={p} className="text-sm">{p}</li>)}</ul>
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">Not ideal for</h2>
              <ul className="mt-2 list-disc pl-5 text-sm text-slate-700 space-y-1">{notFor.map((p) => <li key={p} className="text-sm">{p}</li>)}</ul>
            </div>
          </div>
        )}

        <h2 className="mt-10 font-display text-xl font-bold text-slate-900">Rewards by category</h2>
        <div className="mt-3 overflow-x-auto sgx-glass rounded-2xl">
          <table className="w-full text-left text-sm min-w-[520px]">
            <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-600">
              <tr><th scope="col" className="py-3 px-4">Spend</th><th scope="col" className="py-3 px-4">Rate</th><th scope="col" className="py-3 px-4">Monthly cap</th><th scope="col" className="py-3 px-4">Bank clause</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {card.rules.map((r, i) => (
                <tr key={i}>
                  <td className="py-3 px-4">{r.category === 'general' ? 'Everything else' : CATEGORY_LABELS[r.category]}</td>
                  <td className="py-3 px-4 font-mono">{Math.round((r.rate + (r.surchargeWaiverRate ?? 0)) * 1000) / 10}%</td>
                  <td className="py-3 px-4 font-mono">{r.monthlyCapRupees === null ? 'No cap' : formatINR(r.monthlyCapRupees)}</td>
                  <td className="py-3 px-4 text-xs text-slate-600">{r.clauseRef} · {r.termsDate}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-slate-600">{reviewerLine(card.verifiedDate)}.</p>

        <h2 className="mt-10 font-display text-xl font-bold text-slate-900">Fees and how to get them waived</h2>
        <p className="mt-2 text-sm text-slate-700">
          Joining fee {formatINR(card.joiningFee ?? card.annualFee)} · Annual fee {card.annualFee === 0 ? '₹0 (lifetime free)' : formatINR(card.annualFee)}. {card.feeWaiverRule}
        </p>

        <h2 className="mt-8 font-display text-xl font-bold text-slate-900">Other benefits</h2>
        <ul className="mt-2 space-y-1.5 text-sm text-slate-700">
          <li className="flex gap-2 text-sm"><Plane className="w-4 h-4 text-sky-600 shrink-0 mt-1" aria-hidden="true" />Lounges: {perks.loungeSummary}</li>
          <li className="flex gap-2 text-sm"><Fuel className="w-4 h-4 text-amber-600 shrink-0 mt-1" aria-hidden="true" />Fuel: {perks.fuelWaiverSummary}</li>
          {perks.onlineOfflineOffers[0] && <li className="flex gap-2 text-sm"><Store className="w-4 h-4 text-indigo-600 shrink-0 mt-1" aria-hidden="true" />{perks.onlineOfflineOffers[0]}</li>}
        </ul>

        <h2 className="mt-8 font-display text-xl font-bold text-slate-900">Who gets approved</h2>
        <p className="mt-2 text-sm text-slate-700">
          {card.eligibilitySummary ?? `Published minimum income: ${formatINR(card.minMonthlySalary)} a month.`} Banks also look at your
          credit score and repayment history. Approval and the credit limit are the bank&apos;s decision.
        </p>

        {estimate && estimate.alternatives.length > 0 && (
          <>
            <h2 className="mt-8 font-display text-xl font-bold text-slate-900">Compare with</h2>
            <ul className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {estimate.alternatives.map((a) => (
                <li key={a.cardId} className="sgx-glass rounded-xl p-4">
                  <Link to={cardPath(a.cardId)} className="font-semibold text-slate-900 hover:text-emerald-700">{a.cardName}</Link>
                  <div className="text-xs text-slate-600">{a.bank}</div>
                  <div className="mt-1 font-mono text-sm text-emerald-700 tabular-nums">{formatINR(a.netAnnualGain)} a year for you</div>
                </li>
              ))}
            </ul>
          </>
        )}

        <h2 className="mt-8 font-display text-xl font-bold text-slate-900">How to apply</h2>
        <div className="mt-3">
          <ApplyGuide card={card} />
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link to={ROUTES.askPay} className="min-h-[44px] px-5 rounded-full border border-slate-300 font-semibold text-sm inline-flex items-center">Ask before you pay</Link>
          {card.mitcUrl && (
            <a href={card.mitcUrl} target="_blank" rel="noreferrer" className="min-h-[44px] px-5 rounded-full border border-slate-300 font-semibold text-sm inline-flex items-center gap-1.5">
              Bank&apos;s official terms <ExternalLink className="w-4 h-4" aria-hidden="true" />
            </a>
          )}
        </div>
      </div>
    </section>
  );
}
