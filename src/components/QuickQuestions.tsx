import { useEffect, useState } from 'react';
import { AlertTriangle, ArrowRight, Check, HelpCircle, ShieldCheck } from 'lucide-react';
import type {
  CardHoldingStatus,
  CreditCardRuleProfile,
  FlightFrequency,
  PaymentBehavior,
  UserSpendProfile,
} from '../types/simplgainx';
import { formatINR, trackEvent } from '../utils/format';

/** Same threshold as the engine: below ₹5k/mo travel we don't ask about flights or count lounges. */
const AIR_TRAVEL_MIN_MONTHLY_SPEND = 5000;
import { ExistingCardSelector } from './ExistingCardSelector';

interface QuickQuestionsProps {
  profile: UserSpendProfile;
  cardsCatalogue: CreditCardRuleProfile[];
  onUpdateQuestions: (patch: Partial<UserSpendProfile>) => void;
  onComplete: () => void;
}

export function QuickQuestions({
  profile,
  cardsCatalogue,
  onUpdateQuestions,
  onComplete,
}: QuickQuestionsProps) {
  // The "do you hold a card?" question is answered by the hero tab, so it is no longer asked
  // here (v2 report). Internal step 2 = payment habit, step 3 = flights (only if travel ≥ ₹5k/mo).
  const [step, setStep] = useState<2 | 3>(2);

  const asksFlights = (profile.spends.travel ?? 0) >= AIR_TRAVEL_MIN_MONTHLY_SPEND;
  const questions: Array<2 | 3> = asksFlights ? [2, 3] : [2];
  const totalSteps = questions.length;
  const position = questions.indexOf(step) + 1;
  useEffect(() => {
    if (!asksFlights && step === 3) setStep(2);
  }, [asksFlights, step]);

  const selectedExistingIds = profile.existingCardIds ?? [];

  const handleSelect = <K extends keyof UserSpendProfile>(
    key: K,
    val: UserSpendProfile[K]
  ) => {
    onUpdateQuestions({ [key]: val });
    if (step === 2 && asksFlights) {
      setStep(3);
    } else {
      trackEvent('questions_completed', {
        cardStatus: profile.cardStatus,
        paymentBehavior: profile.paymentBehavior,
        flightFrequency: String(val),
        existingCardCount: selectedExistingIds.length,
      });
      onComplete();
    }
  };

  return (
    <section id="quick-questions" className="py-6">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="sgx-glass rounded-2xl p-5 sm:p-7">
          {/* Header & Stepper */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200">
            <div>
              <span className="text-xs font-mono font-semibold text-emerald-800">
                Step 2 of 4 · Takes 10 seconds
              </span>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 mt-0.5">
                {totalSteps === 2 ? 'Two quick questions' : 'One quick question'} before we rank your cards
              </h2>
            </div>

            <div className="flex items-center gap-2">
              {totalSteps > 1 && questions.map((idx, i) => (
                <button
                  key={idx}
                  type="button"
                  aria-label={`Question ${i + 1}`}
                  aria-current={step === idx ? 'step' : undefined}
                  onClick={() => setStep(idx)}
                  className={`min-h-[44px] min-w-[44px] px-4 py-1.5 rounded-full text-xs font-mono font-semibold transition-colors cursor-pointer border ${
                    step === idx
                      ? 'bg-emerald-700 text-white border-emerald-600'
                      : 'bg-slate-50 text-slate-600 border-slate-300 hover:text-slate-900'
                  }`}
                >
                  Q{i + 1}
                </button>
              ))}
            </div>
          </div>

          {/* Progress Bar */}
          <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden mt-4 mb-6">
            <div
              className="h-full bg-emerald-700 transition-all duration-300"
              style={{ width: `${(position / totalSteps) * 100}%` }}
            />
          </div>

          {/* Step 2 */}
          {step === 2 && (
            <div>
              <h3 className="text-lg font-semibold text-slate-900">
                How do you pay your card or monthly bills?
              </h3>
              <div className="mt-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-950 flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-1" aria-hidden="true" />
                <span>
                  Why we ask: rewards only pay off when the full bill is cleared every month. Interest
                  on an unpaid balance (often 36–42% a year) is far more than any reward, so in that
                  case we suggest clearing the balance first.
                </span>
              </div>

              <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
                {(
                  [
                    {
                      value: 'full',
                      title: 'Always pay in full',
                      desc: 'Auto-pay or full bill cleared every month',
                    },
                    {
                      value: 'sometimes_carry',
                      title: 'Sometimes carry a balance',
                      desc: 'I occasionally leave part of the bill unpaid',
                    },
                    {
                      value: 'minimum_due',
                      title: 'Pay minimum due / EMI',
                      desc: 'I need lower-interest repayment help first',
                    },
                  ] satisfies Array<{ value: PaymentBehavior; title: string; desc: string }>
                ).map((opt) => {
                  const selected = profile.paymentBehavior === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => handleSelect('paymentBehavior', opt.value)}
                      className={`p-4 rounded-xl border text-left transition-all min-h-[84px] cursor-pointer flex flex-col justify-between ${
                        selected
                          ? opt.value === 'full'
                            ? 'border-emerald-600 bg-emerald-50'
                            : 'border-red-600 bg-red-50'
                          : 'border-slate-200 hover:border-slate-400 bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-sm text-slate-900">{opt.title}</span>
                        {selected && (
                          <Check
                            className={`w-4 h-4 shrink-0 ${
                              opt.value === 'full' ? 'text-emerald-700' : 'text-red-600'
                            }`}
                          />
                        )}
                      </div>
                      <span className="text-xs text-slate-600 mt-1">{opt.desc}</span>
                    </button>
                  );
                })}
              </div>

              {profile.paymentBehavior !== 'full' && (
                <div className="mt-4 p-4 rounded-xl bg-red-100/90 border border-red-400 flex items-start gap-3 text-sm text-red-950">
                  <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <p className="font-bold text-red-950">Clear the balance first</p>
                    <p className="text-xs text-red-900 mt-0.5 font-medium">
                      We won&apos;t suggest reward cards until the bill is paid in full each month,
                      because interest would cancel out the rewards. Switch to &quot;Always pay in
                      full&quot; once you&apos;re there.
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Step 3 */}
          {step === 3 && asksFlights && (
            <div>
              <h3 className="text-lg font-semibold text-slate-900">
                How many times do you fly in a typical year?
              </h3>
              <p className="mt-1 text-xs text-slate-600 inline-flex items-center gap-1.5">
                <HelpCircle className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                <span>
                  Why we ask: you spend {formatINR(profile.spends.travel)} a month on travel. Some
                  cards include free airport lounge visits. We show them as a separate perk for the
                  flights you actually take, never added to your rupee total.
                </span>
              </p>

              <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
                {(
                  [
                    {
                      value: '0_1',
                      title: '0–1 flights a year',
                      desc: 'Lounge access is not useful to me',
                    },
                    {
                      value: '2_4',
                      title: '2–4 flights a year',
                      desc: 'Show cards with a couple of lounge visits',
                    },
                    {
                      value: '5_plus',
                      title: '5+ flights a year',
                      desc: 'Lounge access matters to me',
                    },
                  ] satisfies Array<{ value: FlightFrequency; title: string; desc: string }>
                ).map((opt) => {
                  const selected = profile.flightFrequency === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => handleSelect('flightFrequency', opt.value)}
                      className={`p-4 rounded-xl border text-left transition-all min-h-[84px] cursor-pointer flex flex-col justify-between ${
                        selected
                          ? 'border-emerald-600 bg-emerald-50'
                          : 'border-slate-200 hover:border-slate-400 bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-sm text-slate-900">{opt.title}</span>
                        {selected && <Check className="w-4 h-4 text-emerald-700 shrink-0" />}
                      </div>
                      <span className="text-xs text-slate-600 mt-1">{opt.desc}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
