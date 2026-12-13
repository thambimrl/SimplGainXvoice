import { useState } from 'react';
import {
  ArrowRight,
  ArrowUp,
  BadgeCheck,
  Bell,
  Check,
  ChevronDown,
  Lock,
  Minus,
  Scale,
  ShieldCheck,
  Users,
} from 'lucide-react';
import type { CalculationResult } from '../../types/simplgainx';
import { PLANS_COUNTER_MIN, RBI_CARD_STATS, reviewerLine } from '../../config/company';
import { Link, navigate, ROUTES } from '../../router';
import { formatINR } from '../../utils/format';

interface HomeSectionsProps {
  door: 'new' | 'holder';
  priyaResult: CalculationResult | null;
  plansThisMonth: number | null;
  onScrollToCalculator: () => void;
}

/* ---------- 1. Lose the fear (owner message #3, audit §0 P0) ---------- */
export function LoseTheFear({
  yearlyGain,
  ready,
  context = 'home',
}: {
  yearlyGain: number;
  ready: boolean;
  context?: 'home' | 'learn';
}) {
  return (
    <section id="lose-the-fear" className="py-14 sm:py-20 border-b border-slate-200 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-5">
          <p className="text-xs font-mono font-semibold text-emerald-700 mb-2 uppercase tracking-wider">
            New to credit cards? Start here
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 text-balance">
            A credit card is only risky if you use it like a loan.
          </h2>
          <p className="mt-3 text-sm text-slate-600 leading-relaxed">
            Used with three simple habits, a credit card works like a debit card that pays you
            back. You spend the same money you already have. The bank just pays you a little for
            using its card.
          </p>
          <div className="mt-5 p-4 rounded-xl bg-emerald-50 border border-emerald-200">
            <p className="text-sm text-emerald-950 leading-relaxed">
              Do this and you pay <strong>₹0 interest</strong> and earn{' '}
              <strong className="tabular-nums">
                {ready ? `${formatINR(yearlyGain)} a year` : 'your amount'}
              </strong>{' '}
              {context === 'home' ? 'on the spends you entered.' : 'on a typical ₹35,000 month.'}
            </p>
          </div>
          {context === 'home' ? (
            <div className="mt-5 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() =>
                  document.getElementById('best-cards-result')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                }
                className="min-h-[48px] px-6 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-base inline-flex items-center gap-2 cursor-pointer"
              >
                See my card plan <ArrowUp className="w-4 h-4" aria-hidden="true" />
              </button>
              <Link
                to={ROUTES.learn}
                className="min-h-[44px] inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-800 hover:text-emerald-900"
              >
                Read the 5-minute guide <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          ) : (
            <Link
              to={ROUTES.home}
              className="mt-5 min-h-[48px] px-6 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-base inline-flex items-center gap-2"
            >
              Try it with your own spends <ArrowRight className="w-4 h-4" />
            </Link>
          )}
        </div>

        <ol className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            {
              n: '1',
              t: 'Spend only what is already in your bank account',
              d: 'Treat the card limit as zero. If you could not pay for it by UPI today, do not put it on the card.',
            },
            {
              n: '2',
              t: 'Turn on auto-pay for the full amount',
              d: 'Set it once in your bank app: "Total amount due", not "Minimum due". The bill then clears itself every month.',
            },
            {
              n: '3',
              t: 'Never pay just the minimum due',
              d: 'Interest only starts when you leave part of the bill unpaid. Pay it all and the card costs you nothing.',
            },
          ].map((s) => (
            <li key={s.n} className="sgx-glass rounded-2xl p-5">
              <span className="w-9 h-9 rounded-full bg-emerald-700 text-white font-display font-bold flex items-center justify-center">
                {s.n}
              </span>
              <h3 className="mt-3 font-display text-base font-bold text-slate-900">{s.t}</h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">{s.d}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* ---------- 2. Myths vs facts (audit §0 P1) ---------- */
const MYTHS = [
  {
    myth: 'Credit cards push you into debt.',
    fact: 'Debt comes from paying only the minimum. Pay the full bill and a card is just a debit card that pays you back.',
  },
  {
    myth: 'Getting a credit card will hurt my CIBIL score.',
    fact: 'Applying adds one enquiry, which can dip your score a little for a short time. After that, paying in full every month is one of the best ways to build a good score. Avoid applying to many cards at once.',
  },
  {
    myth: 'One missed payment ruins everything.',
    fact: 'By RBI rules, a bank can charge a late fee or report you to credit bureaus only if the bill is more than 3 days past the due date. Auto-pay for the full amount removes this risk.',
  },
  {
    myth: 'You need 3 cards to benefit.',
    fact: 'No. Start with one card. We show what your first card earns on its own, and what a second card would add.',
  },
];

export function MythsFacts() {
  return (
    <section id="myths" className="py-14 sm:py-16 border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
          Credit card myths vs facts
        </h2>
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          {MYTHS.map((m) => (
            <div key={m.myth} className="sgx-glass rounded-2xl p-5">
              <p className="text-sm text-slate-600">
                <span className="font-semibold text-red-700">Myth: </span>
                {m.myth}
              </p>
              <p className="mt-2 text-sm text-slate-900 leading-relaxed">
                <span className="font-semibold text-emerald-700">Fact: </span>
                {m.fact}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------- 3. Ask Before You Pay widget (owner journey step 7) ---------- */
const DAILY_CHIPS = [
  { label: 'Groceries', q: 'Swiggy Instamart groceries', amt: 1500 },
  { label: 'Swiggy', q: 'Swiggy dinner', amt: 600 },
  { label: 'Petrol', q: 'IndianOil petrol', amt: 2000 },
  { label: 'Electricity bill', q: 'Electricity bill', amt: 2500 },
  { label: 'Amazon order', q: 'Amazon order', amt: 5000 },
];

export function AskPayWidget() {
  return (
    <section id="ask-before-you-pay" className="py-12 sm:py-14 border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="sgx-glass-emerald rounded-2xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-5">
            <p className="text-xs font-mono font-semibold text-emerald-700 uppercase tracking-wider">
              Ask before you pay · a daily habit
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold text-slate-900">
              Paying for something today? Check which card earns most.
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Tap a purchase. We show the card that gives the most back, and by how much.
            </p>
          </div>
          <div className="lg:col-span-7 flex flex-wrap gap-2.5">
            {DAILY_CHIPS.map((c) => (
              <button
                key={c.label}
                type="button"
                onClick={() =>
                  navigate(`${ROUTES.askPay}?q=${encodeURIComponent(c.q)}&amt=${c.amt}`)
                }
                className="min-h-[44px] px-4 rounded-full bg-white border border-slate-300 hover:border-emerald-600 text-sm font-medium text-slate-800 cursor-pointer"
              >
                {c.label} · {formatINR(c.amt)}
              </button>
            ))}
            <Link
              to={ROUTES.askPay}
              className="min-h-[44px] px-4 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold inline-flex items-center gap-1.5"
            >
              Check any purchase <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- 4. Why trust us strip (audit §17.5) ---------- */
export function TrustStrip({ plansThisMonth = null }: { plansThisMonth?: number | null }) {
  const showCounter = plansThisMonth !== null && plansThisMonth >= PLANS_COUNTER_MIN;
  const items = [
    { Icon: Lock, t: 'No card numbers, CVV or OTP. Ever.' },
    { Icon: Scale, t: 'Ranked only by what you earn after fees' },
    { Icon: BadgeCheck, t: reviewerLine() },
    { Icon: ShieldCheck, t: 'Bank rules re-checked every week' },
  ];
  return (
    <section aria-label="Why trust us" className="py-8 border-b border-slate-200 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {showCounter && (
          <p className="sm:col-span-2 lg:col-span-4 text-base font-semibold text-slate-900">
            <span className="tabular-nums text-emerald-800">{plansThisMonth!.toLocaleString('en-IN')}</span> card plans
            worked out this month
          </p>
        )}
        {items.map(({ Icon, t }) => (
          <div key={t} className="flex items-start gap-2.5 text-sm text-slate-700">
            <Icon className="w-5 h-5 text-emerald-700 shrink-0" aria-hidden="true" />
            <span>{t}</span>
          </div>
        ))}
        <Link
          to={ROUTES.howWeRank}
          className="sm:col-span-2 lg:col-span-4 min-h-[44px] inline-flex items-center text-sm font-semibold text-emerald-700 hover:text-emerald-800"
        >
          Read exactly how we rank cards →
        </Link>
      </div>
    </section>
  );
}

/* ---------- 5. Priya story, pulled from the live engine (audit P0-2) ---------- */
function PriyaStory({ priya }: { priya: CalculationResult | null }) {
  if (!priya || priya.recommendedStack.length === 0) return null;
  const maxMonthly = Math.max(...priya.categoryBreakdown.map((b) => b.monthlyReward), 1);
  return (
    <section className="py-14 sm:py-20 border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-5">
          <p className="text-xs font-mono font-semibold text-emerald-700 mb-2">
            Example profile · Priya, 29, Chennai
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 text-balance">
            Same {formatINR(priya.totalMonthlySpend)} a month. ₹0 back today vs{' '}
            {formatINR(priya.monthlyGainAfterFees)} a month with the right cards.
          </h2>
          <p className="mt-3 text-sm text-slate-600 leading-relaxed">
            Priya pays every bill, fuel fill, Swiggy order and Amazon cart by debit card or UPI.
            Without spending a rupee more, she misses {formatINR(priya.netAnnualGain)} a year after
            card fees.
          </p>
          <p className="mt-4 text-xs text-slate-600">
            Worked out live by the same calculator above · Assumes the full bill is paid every month
            · Lounge access not counted.
          </p>
        </div>

        <div className="lg:col-span-7 sgx-glass rounded-2xl p-5 sm:p-7 space-y-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-600 pb-2 border-b border-slate-200">
            <span>Monthly spend</span>
            <span>Debit / UPI today → right card</span>
          </div>
          {priya.categoryBreakdown.map((row) => (
            <div key={row.category} className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-sm">
                <span className="font-medium text-slate-900">
                  {row.categoryLabel} ({formatINR(row.monthlySpend)}/mo)
                </span>
                <span className="font-mono text-emerald-700 font-semibold tabular-nums">
                  ₹0 → +{formatINR(row.monthlyReward)}/mo ({row.effectiveRatePercent}%)
                </span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-slate-200 overflow-hidden">
                <div
                  className="h-full bg-emerald-700 rounded-full"
                  style={{ width: `${Math.max(8, Math.round((row.monthlyReward / maxMonthly) * 100))}%` }}
                />
              </div>
            </div>
          ))}
          <div className="pt-3 border-t border-slate-200 text-sm text-slate-700 space-y-1 font-mono tabular-nums">
            <div className="flex justify-between">
              <span>Rewards a year</span>
              <span>{formatINR(priya.grossAnnualGain)}</span>
            </div>
            <div className="flex justify-between">
              <span>Card fees charged</span>
              <span>− {formatINR(priya.totalAnnualFees)}</span>
            </div>
            <div className="flex justify-between font-display font-bold text-slate-900 text-base">
              <span>She keeps</span>
              <span className="text-emerald-700">{formatINR(priya.netAnnualGain)} a year</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- 6. Why SimplGainX (softened, defensible comparison) ---------- */
const COMPARE_ROWS = [
  {
    criterion: 'Who it is built for first',
    us: 'People paying by debit card or UPI, and existing cardholders',
    trackers: 'Mostly people who already hold several cards',
    billApps: 'Mostly people paying existing card bills',
  },
  {
    criterion: 'Time to your own ₹ answer',
    us: 'Seconds. No sign-up, no phone number',
    trackers: 'Usually after sign-up or app download',
    billApps: 'Usually after linking cards for bill pay',
  },
  {
    criterion: 'Proof behind every rupee',
    us: 'Bank, clause and terms date shown for each ₹',
    trackers: 'Often summary reward rates',
    billApps: 'Often platform coins and offers',
  },
  {
    criterion: 'Card details we ask for',
    us: 'None. Only the card name if you choose to save it',
    trackers: 'Often card or SMS access to track spends',
    billApps: 'Card numbers to settle bills',
  },
  {
    criterion: 'Price',
    us: 'Calculator and card plan are free',
    trackers: 'Some features may be paid',
    billApps: 'Free; earn from offers and lending',
  },
];

export function WhySimplGainX({ asPage = false }: { asPage?: boolean }) {
  const total = RBI_CARD_STATS.debitCrore + RBI_CARD_STATS.creditCrore;
  return (
    <section id="why-simplgainx" className="py-14 sm:py-20 border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="max-w-2xl mb-8">
          <p className="text-xs font-mono font-semibold text-emerald-700 mb-2 uppercase tracking-wider">
            Why SimplGainX
          </p>
          {asPage ? (
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 text-balance">
              Built for people who pay by UPI or debit card today
            </h1>
          ) : (
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 text-balance">
              Built for people who pay by UPI or debit card today
            </h2>
          )}
          <p className="mt-2 text-sm text-slate-600">
            We show the rupee answer and the bank rule behind it before asking you for anything.
            Typical practices of other app types are shown for comparison; individual apps differ.
          </p>
        </div>

        <div className="overflow-x-auto sgx-glass rounded-2xl">
          <table className="w-full text-left border-collapse min-w-[680px]">
            <caption className="sr-only">SimplGainX compared with other types of card apps</caption>
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-600">
                <th scope="col" className="py-3.5 px-4 w-52">What matters to you</th>
                <th scope="col" className="py-3.5 px-4 bg-emerald-50 text-emerald-800">SimplGainX</th>
                <th scope="col" className="py-3.5 px-4">Card-tracker apps</th>
                <th scope="col" className="py-3.5 px-4">Bill-pay & rewards apps</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {COMPARE_ROWS.map((row) => (
                <tr key={row.criterion}>
                  <th scope="row" className="py-3.5 px-4 font-semibold text-slate-900">{row.criterion}</th>
                  <td className="py-3.5 px-4 bg-emerald-50/55 text-slate-900 font-medium">
                    <span className="inline-flex items-start gap-2">
                      <Check className="w-4 h-4 text-emerald-700 shrink-0 mt-1" aria-hidden="true" />
                      <span>{row.us}</span>
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-slate-600">
                    <span className="inline-flex items-start gap-2">
                      <Minus className="w-4 h-4 text-slate-400 shrink-0 mt-1" aria-hidden="true" />
                      <span>{row.trackers}</span>
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-slate-600">
                    <span className="inline-flex items-start gap-2">
                      <Minus className="w-4 h-4 text-slate-400 shrink-0 mt-1" aria-hidden="true" />
                      <span>{row.billApps}</span>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-6 sgx-glass-emerald rounded-2xl p-6 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-5 space-y-1.5">
            <h3 className="font-display text-xl sm:text-2xl font-bold text-slate-900 text-balance">
              Almost 9 in 10 cards in India are debit cards.
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Most of them earn little or nothing back. That is the group we serve first.
            </p>
          </div>
          <div className="lg:col-span-7 space-y-4">
            {[
              { label: 'Debit cards', v: RBI_CARD_STATS.debitCrore, color: 'bg-orange-600', text: 'text-orange-800' },
              { label: 'Credit cards', v: RBI_CARD_STATS.creditCrore, color: 'bg-emerald-700', text: 'text-emerald-700' },
            ].map((r) => (
              <div key={r.label} className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-slate-800">{r.label} in India</span>
                  <span className={`font-mono font-bold tabular-nums ${r.text}`}>{r.v} crore</span>
                </div>
                <div className="w-full h-3 rounded-full bg-slate-200 overflow-hidden">
                  <div className={`h-full ${r.color} rounded-full`} style={{ width: `${Math.round((r.v / total) * 100)}%` }} />
                </div>
              </div>
            ))}
            <p className="text-xs text-slate-600">
              Source:{' '}
              <a
                href={RBI_CARD_STATS.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="underline hover:text-emerald-700"
              >
                {RBI_CARD_STATS.sourceLabel}
              </a>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- 7. FAQ ---------- */
const FAQS = [
  {
    q: 'Will applying for a card hurt my CIBIL score?',
    a: 'Using SimplGainX never checks your credit score. When you apply to a bank, the bank checks your report, which adds one enquiry and can lower your score slightly for a short time. Apply for one card at a time. Paying the full bill on time every month then builds your score.',
  },
  {
    q: 'How do I apply for the card you recommend?',
    a: 'Tap "Check eligibility & apply" on the card. It opens the bank\'s own page, where applying usually takes about 5 minutes. Keep your PAN, Aadhaar (or address proof) and a recent salary slip or bank statement ready. Approval is decided by the bank, not by us.',
  },
  {
    q: 'Do I really need 3 cards?',
    a: 'No. Your plan shows what your first card earns on its own and what each extra card adds. Many people start with one.',
  },
  {
    q: 'Are you pushing people into credit card debt?',
    a: 'No. Our numbers only work if you pay the full bill every month. If you tell us you carry a balance or pay only the minimum, we stop recommending reward cards and suggest clearing the balance first.',
  },
  {
    q: 'How does SimplGainX make money?',
    a: 'Today it does not: the calculator and card plan are free, and there are no affiliate links yet. Later we plan optional paid alerts and, if we add bank apply links, we will label any commission clearly. Commissions will never change the ranking.',
  },
  {
    q: 'Why should I trust your numbers?',
    a: 'Every rupee shows its formula (rewards minus fees actually charged) and the bank clause it comes from. If you spot a mistake, use "Report an error" and we fix confirmed errors within 24 hours.',
  },
];

const HOLDER_FAQ_QUESTIONS = new Set([
  'Will applying for a card hurt my CIBIL score?',
  'How do I apply for the card you recommend?',
  'How does SimplGainX make money?',
  'Why should I trust your numbers?',
]);

function Faq({ door }: { door: 'new' | 'holder' }) {
  const [open, setOpen] = useState<number | null>(0);
  const faqs = door === 'holder' ? FAQS.filter((f) => HOLDER_FAQ_QUESTIONS.has(f.q)) : FAQS;
  return (
    <section id="faq" className="py-14 sm:py-20 border-b border-slate-200">
      <div className="max-w-3xl mx-auto px-4 sm:px-6">
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mb-8">
          Common questions
        </h2>
        <div className="divide-y divide-slate-200 border-y border-slate-200">
          {faqs.map((faq, idx) => {
            const isOpen = open === idx;
            return (
              <div key={faq.q} className="py-2">
                <button
                  type="button"
                  onClick={() => setOpen(isOpen ? null : idx)}
                  className="w-full min-h-[48px] flex items-center justify-between gap-4 text-left font-semibold text-base text-slate-900 cursor-pointer"
                  aria-expanded={isOpen}
                >
                  <span>{faq.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-emerald-700 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                    aria-hidden="true"
                  />
                </button>
                {isOpen && <p className="pb-3 text-sm text-slate-600 leading-relaxed pr-6">{faq.a}</p>}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ---------- 8. Final CTA ---------- */
function FinalCta({ onScrollToCalculator }: { onScrollToCalculator: () => void }) {
  return (
    <section className="py-14 sm:py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="rounded-3xl p-8 sm:p-12 bg-gradient-to-br from-[#0f2428] via-[#0a1518] to-[#060c0e] border border-slate-800 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-white">
              Get back what your spending already earns.
            </h2>
            <p className="mt-2 text-base text-slate-300">
              Save your card plan free. Delete it anytime.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 shrink-0">
            <Link
              to={ROUTES.wallet}
              className="min-h-[48px] px-7 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-base inline-flex items-center justify-center gap-2 shadow-md"
            >
              Save my card plan
            </Link>
            <button
              type="button"
              onClick={onScrollToCalculator}
              className="min-h-[48px] px-6 rounded-full border border-slate-500 text-white font-semibold text-base inline-flex items-center justify-center gap-2 cursor-pointer hover:bg-white/10"
            >
              <span>Change my spends</span>
              <ArrowUp className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

export function HomeSections({ door, priyaResult, plansThisMonth, onScrollToCalculator }: HomeSectionsProps) {
  return (
    <div className="border-t border-slate-200">
      <AskPayWidget />
      <TrustStrip plansThisMonth={plansThisMonth} />
      {door === 'new' && <MythsFacts />}
      {door === 'new' && <PriyaStory priya={priyaResult} />}
      <Faq door={door} />
      <section aria-label="Coming soon" className="py-10 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex items-start gap-3 text-sm text-slate-700">
            <Bell className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
            <p className="text-sm">
              <strong>Pro alerts launch soon.</strong> Get told the day your bank cuts rewards.{' '}
              <Link to={`${ROUTES.wallet}#waitlist`} className="font-semibold text-emerald-800 underline">
                Join the waitlist (free)
              </Link>
            </p>
          </div>
          <div className="flex items-start gap-3 text-sm text-slate-700">
            <Users className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
            <p className="text-sm">
              <strong>Family Circle</strong>, one plan for the whole household, is coming soon. Try the{' '}
              <strong>Family · ₹80k/mo</strong> profile now.{' '}
              <Link to={`${ROUTES.wallet}#waitlist`} className="font-semibold text-emerald-800 underline">
                Join the waitlist
              </Link>
            </p>
          </div>
        </div>
      </section>
      <FinalCta onScrollToCalculator={onScrollToCalculator} />
    </div>
  );
}
