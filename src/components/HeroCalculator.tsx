import { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  Car,
  ChevronDown,
  CreditCard,
  Globe,
  Plane,
  Plus,
  Receipt,
  Share2,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Utensils,
} from 'lucide-react';
import { motion } from 'motion/react';
import type {
  CalculationResult,
  CreditCardRuleProfile,
  DetailedMerchantKey,
  SpendCategory,
  UserSpendProfile,
} from '../types/simplgainx';
import { formatINR, trackEvent } from '../utils/format';
import { Link, ROUTES } from '../router';
import { ExistingCardSelector } from './ExistingCardSelector';
import { YearlyLossGauge } from './YearlyLossGauge';

export type HeroDoor = 'new' | 'holder';
export type PresetId = 'priya' | 'heavy' | 'starter' | 'family';

interface HeroCalculatorProps {
  profile: UserSpendProfile;
  result: CalculationResult;
  ready: boolean;
  door: HeroDoor;
  onSetDoor: (door: HeroDoor) => void;
  onOpenHowWeRank: () => void;
  cardsCatalogue: CreditCardRuleProfile[];
  loading: boolean;
  activePreset: string;
  showGainView: boolean;
  onToggleGainView: (val: boolean) => void;
  onApplyPreset: (presetId: PresetId) => void;
  onUpdateSalary: (salary: number) => void;
  onUpdateSpend: (category: SpendCategory, value: number) => void;
  onToggleCalculatorMode: (mode: 'quick' | 'detailed') => void;
  onUpdateDetailedSpend: (key: DetailedMerchantKey, value: number) => void;
  onUpdateExistingCards: (ids: string[]) => void;
  onContinueToQuestions: () => void;
  onJumpToResults: () => void;
  onOpenShare: () => void;
}

const MONTHLY_SPEND_HOOKS: Array<{
  label: string;
  category: SpendCategory;
  bump: number;
  lostPerMonth: string;
}> = [
  { label: 'Amazon / mo +₹3,000', category: 'online_shopping', bump: 3000, lostPerMonth: 'loses ₹150/mo' },
  { label: 'Swiggy / mo +₹1,000', category: 'food_delivery', bump: 1000, lostPerMonth: 'loses ₹100/mo' },
  { label: 'Kirana UPI / mo +₹2,000', category: 'upi_shops', bump: 2000, lostPerMonth: 'loses ₹30/mo' },
  { label: 'Fuel / mo +₹2,000', category: 'fuel', bump: 2000, lostPerMonth: 'loses ₹85/mo' },
  { label: 'Power bill / mo +₹2,000', category: 'bills', bump: 2000, lostPerMonth: 'loses ₹200/mo' },
];

const SPEND_META: Array<{
  key: SpendCategory;
  label: string;
  hint: string;
  max: number;
  step: number;
  icon: typeof ShoppingBag;
}> = [
  {
    key: 'online_shopping',
    label: 'Online shopping',
    hint: 'Amazon, Flipkart, Myntra',
    max: 40000,
    step: 500,
    icon: ShoppingBag,
  },
  {
    key: 'food_delivery',
    label: 'Food delivery',
    hint: 'Swiggy, Zomato',
    max: 20000,
    step: 500,
    icon: Utensils,
  },
  {
    key: 'upi_shops',
    label: 'UPI at shops',
    hint: 'Kirana, cafes, QR scan',
    max: 30000,
    step: 500,
    icon: Smartphone,
  },
  {
    key: 'fuel',
    label: 'Fuel',
    hint: 'Petrol & diesel pumps',
    max: 15000,
    step: 500,
    icon: Car,
  },
  {
    key: 'bills',
    label: 'Bills & utilities',
    hint: 'Electricity, broadband, gas',
    max: 20000,
    step: 500,
    icon: Receipt,
  },
  {
    key: 'travel',
    label: 'Travel & flights',
    hint: 'Flights, hotels, cabs',
    max: 30000,
    step: 1000,
    icon: Plane,
  },
];

const DETAILED_SPEND_META: Array<{
  key: DetailedMerchantKey;
  label: string;
  hint: string;
  max: number;
  step: number;
  icon: typeof ShoppingBag;
}> = [
  { key: 'amazon', label: 'Amazon', hint: 'Shopping & Prime', max: 30000, step: 500, icon: ShoppingBag },
  { key: 'flipkart', label: 'Flipkart', hint: 'Electronics & home', max: 30000, step: 500, icon: ShoppingBag },
  { key: 'myntra', label: 'Myntra & Fashion', hint: 'Apparel & lifestyle', max: 20000, step: 500, icon: ShoppingBag },
  { key: 'swiggy', label: 'Swiggy & Instamart', hint: 'Food & groceries', max: 15000, step: 500, icon: Utensils },
  { key: 'zomato', label: 'Zomato & Dining', hint: 'Orders & dining out', max: 15000, step: 500, icon: Utensils },
  { key: 'upi_shops', label: 'Merchant UPI (QR)', hint: 'Kirana, cafes, autos', max: 30000, step: 500, icon: Smartphone },
  { key: 'fuel', label: 'Petrol & Fuel', hint: 'IOCL, HPCL, BPCL', max: 15000, step: 500, icon: Car },
  { key: 'bills', label: 'Electricity & Bills', hint: 'Power, fiber, gas', max: 20000, step: 500, icon: Receipt },
  { key: 'domestic_travel', label: 'Domestic Travel', hint: 'Domestic flights, hotels', max: 30000, step: 1000, icon: Plane },
  { key: 'international_travel', label: 'International Travel', hint: 'Overseas flights & stays', max: 50000, step: 1000, icon: Plane },
  { key: 'forex_spend', label: 'Overseas / Forex Spend', hint: 'Foreign currency (3.5% vs 0%)', max: 50000, step: 1000, icon: Globe },
];

export function HeroCalculator({
  profile,
  result,
  ready,
  door,
  onSetDoor,
  onOpenHowWeRank,
  cardsCatalogue,
  loading,
  activePreset,
  showGainView,
  onToggleGainView,
  onApplyPreset,
  onUpdateSalary,
  onUpdateSpend,
  onToggleCalculatorMode,
  onUpdateDetailedSpend,
  onUpdateExistingCards,
  onContinueToQuestions,
  onJumpToResults,
  onOpenShare,
}: HeroCalculatorProps) {
  const [recentHabitIdx, setRecentHabitIdx] = useState<number | null>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [showCardCompareDrawer, setShowCardCompareDrawer] = useState(
    (profile.existingCardIds?.length ?? 0) > 0 || door === 'holder'
  );
  useEffect(() => {
    if (door === 'holder') setShowCardCompareDrawer(true);
  }, [door]);
  const [pulseHighlight, setPulseHighlight] = useState(false);

  // v2 report D3: the sticky result bar appears only once the hero's main button has scrolled away.
  const heroCtaRef = useRef<HTMLButtonElement>(null);
  const [heroCtaVisible, setHeroCtaVisible] = useState(true);
  useEffect(() => {
    const el = heroCtaRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([entry]) => setHeroCtaVisible(entry.isIntersecting || entry.boundingClientRect.top > 0), {
      threshold: 0,
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const isDetailed = profile.calculatorMode === 'detailed';
  const totalMonthlySpend = isDetailed
    ? Object.values(profile.detailedSpends ?? {}).reduce((a, b) => a + (b ?? 0), 0)
    : Object.values(profile.spends).reduce((a, b) => a + b, 0);
  const existingIds = profile.existingCardIds ?? [];

  useEffect(() => {
    setPulseHighlight(true);
    const t = window.setTimeout(() => setPulseHighlight(false), 650);
    return () => window.clearTimeout(t);
  }, [result.netAnnualGain, result.yearlyLoss, result.recommendedStack.length]);

  const handleHabitTap = (idx: number, cat: SpendCategory, bump: number) => {
    const meta = SPEND_META.find((m) => m.key === cat);
    const max = meta?.max ?? 40000;
    const next = Math.min(max, (profile.spends[cat] ?? 0) + bump);
    setRecentHabitIdx(idx);
    onUpdateSpend(cat, next);
    setTimeout(() => setRecentHabitIdx(null), 500);
  };

  const handleCardMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const ry = ((x - rect.width / 2) / rect.width) * 14;
    const rx = ((rect.height / 2 - y) / rect.height) * 14;
    setTilt({ rx, ry });
  };

  return (
    <section className="pt-6 pb-10 sm:pt-10 sm:pb-14 sgx-short-pt">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        {/* Hero Headline + Signature Metallic Dark 3D Card Showcase */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-7 lg:gap-8 items-center mb-8">
          <div className="md:col-span-7">
            <p className="text-xs font-mono font-semibold text-emerald-700 tracking-wider uppercase mb-3 sgx-short-hide">
              Free · No card numbers · Built in India
            </p>

            {/* Two doors: non-cardholders vs existing cardholders (owner messages #4 and #5) */}
            <div role="tablist" aria-label="Do you have a credit card?" className="grid grid-cols-2 w-full sm:w-auto sm:inline-grid gap-1 p-1 rounded-2xl sm:rounded-full bg-slate-100 border border-slate-200 mb-4 sgx-short-mb">
              {(
                [
                  { id: 'new', label: "I don't have a credit card" },
                  { id: 'holder', label: 'I already have cards' },
                ] as const
              ).map((d) => (
                <button
                  key={d.id}
                  type="button"
                  role="tab"
                  aria-selected={door === d.id}
                  onClick={() => {
                    trackEvent('hero_door_selected', { door: d.id });
                    onSetDoor(d.id);
                  }}
                  className={`min-h-[44px] px-3 sm:px-4 rounded-xl sm:rounded-full text-sm leading-tight font-semibold cursor-pointer transition-colors ${
                    door === d.id ? 'bg-white text-slate-900 shadow-sm border border-slate-200' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>

            <h1 className="font-display text-3xl sm:text-5xl lg:text-[3.4rem] sgx-short-h1 font-bold tracking-tight text-slate-900 text-balance leading-[1.08]">
              {door === 'new' ? (
                <>
                  Paying by UPI or debit card? You could be missing{' '}
                  <span className="text-emerald-700 tabular-nums">
                    {ready ? formatINR(result.yearlyLoss) : '₹…'}
                  </span>{' '}
                  a year.
                </>
              ) : result.existingCardComparison ? (
                <>
                  Your current cards could be costing you{' '}
                  <span className="text-orange-700 tabular-nums">{formatINR(result.yearlyLoss)}</span> a
                  year. See what you&apos;re missing.
                </>
              ) : (
                <>
                  Your current cards could be costing you money every year.{' '}
                  <span className="text-emerald-700">See what you&apos;re missing.</span>
                </>
              )}
            </h1>
            <p className="mt-4 text-base lg:text-lg text-slate-600 leading-relaxed max-w-2xl sgx-short-hide">
              {door === 'new'
                ? "Move the sliders. We'll show what you lose today and the 1–3 cards that win it back, with the bank rule behind every rupee."
                : 'Pick the cards you hold below. We compare them with the best cards for your spends, rupee by rupee.'}
            </p>

            <div className="mt-5 sgx-short-mt flex flex-wrap items-center gap-3">
              <button
                ref={heroCtaRef}
                type="button"
                onClick={() => {
                  trackEvent('hero_cta_clicked', { door });
                  if (door === 'holder') {
                    setShowCardCompareDrawer(true);
                    // v2 report D10: move keyboard focus to the card search box.
                    window.setTimeout(() => {
                      const input = document.getElementById('existing-card-search') as HTMLInputElement | null;
                      input?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                      input?.focus({ preventScroll: true });
                    }, 60);
                  } else {
                    document.getElementById('calculator')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }
                }}
                className="min-h-[48px] px-6 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-base inline-flex items-center gap-2 cursor-pointer shadow-sm"
              >
                <span>{door === 'new' ? 'Show my number' : 'Compare my cards'}</span>
                <ArrowDown className="w-4 h-4" aria-hidden="true" />
              </button>
              <span className="text-sm text-slate-600">
                By Simplfin Technologies ·{' '}
                <button
                  type="button"
                  onClick={onOpenHowWeRank}
                  className="min-h-[44px] font-semibold text-emerald-700 underline cursor-pointer"
                >
                  Read how we rank
                </button>
              </span>
            </div>

            {/* City Persona Quick Switcher */}
            <div className="mt-5 flex flex-col gap-2">
              <span className="text-xs font-medium text-slate-500">
                Or start from an example profile:
              </span>
              <div className="flex flex-wrap items-center gap-2.5">
                {[
                  { id: 'priya' as const, label: 'Priya · ₹35k/mo' },
                  { id: 'starter' as const, label: 'Starter UPI · ₹18k/mo' },
                  { id: 'family' as const, label: 'Family · ₹80k/mo' },
                  { id: 'heavy' as const, label: 'Heavy online · ₹75k/mo' },
                ].map((preset) => {
                  const selected = activePreset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => {
                        trackEvent('preset_selected', { preset: preset.id });
                        onApplyPreset(preset.id);
                      }}
                      className={`min-h-[44px] px-4 py-2 rounded-full text-xs sm:text-sm font-medium border transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                        selected
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-600 font-semibold shadow-sm'
                          : 'bg-white text-slate-700 border-slate-300 hover:border-emerald-600/50 hover:text-slate-900'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
              {activePreset === 'family' && (
                <p className="text-xs text-slate-600">
                  Family Circle, one plan for the whole household, is coming soon.{' '}
                  <Link to={`${ROUTES.wallet}#waitlist`} className="font-semibold text-emerald-700 underline">
                    Join the waitlist
                  </Link>
                </p>
              )}
            </div>
          </div>

          {/* Signature Metallic Dark Card Showcase (anchored contrast on Light Banking Canvas) */}
          <div className="md:col-span-5 flex flex-col items-center md:items-end">
            <div
              onMouseMove={handleCardMove}
              onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
              style={{
                transform: `perspective(1000px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
                transition: 'transform 0.18s cubic-bezier(0.16, 1, 0.3, 1)',
              }}
              className="w-full max-w-[390px] rounded-2xl p-5 sm:p-6 bg-gradient-to-br from-[#0f2428] via-[#0a1518] to-[#060c0e] border border-slate-700/80 shadow-[0_24px_48px_-14px_rgba(15,23,42,0.35)] relative overflow-hidden cursor-pointer select-none text-white"
            >
              <div
                className="absolute -top-16 -right-16 w-40 h-40 rounded-full bg-emerald-500/15 blur-2xl pointer-events-none"
                aria-hidden="true"
              />
              <div className="flex items-center justify-between mb-5 relative">
                <div className="min-w-0 pr-2">
                  <span className="text-xs font-mono uppercase tracking-widest text-emerald-400">
                    Your best cards
                  </span>
                  <div className="font-display text-base sm:text-lg font-bold text-white mt-0.5 leading-snug">
                    {ready ? result.recommendedStack[0]?.card.name ?? 'Your best cards' : 'Working out your cards…'}
                  </div>
                </div>
                <Sparkles className="w-5 h-5 text-emerald-400 shrink-0" aria-hidden="true" />
              </div>

              <div className="flex items-center justify-between py-3 px-4 rounded-xl bg-white/[0.06] border border-white/10 mb-4 relative">
                <div>
                  <div className="text-xs text-slate-300">You keep a year</div>
                  <div className="font-display text-xl sm:text-2xl font-bold text-emerald-400 tabular-nums">
                    <span className="whitespace-nowrap">{ready ? `+${formatINR(result.netAnnualGain)}` : '—'}</span>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-slate-300">Back on your spend</div>
                  <div className="font-mono text-base font-bold text-sky-300 tabular-nums">
                    {ready && result.totalAnnualSpend > 0
                      ? `${((result.netAnnualGain / result.totalAnnualSpend) * 100).toFixed(1)}%`
                      : '—'}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-slate-300 relative">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" aria-hidden="true" />
                  <span>No card numbers · Bank rule for every ₹</span>
                </span>
                <span className="font-mono text-emerald-400 tabular-nums">
                  {result.totalCardsEvaluated || 132} cards
                </span>
              </div>
            </div>
          </div>
        </div>



        {/* Responsive 2-Column Workspace */}
        <div id="calculator" className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          {/* Left: Calculator Inputs + Optional Existing Card Comparator */}
          <div className="md:col-span-6 lg:col-span-7 sgx-glass rounded-2xl p-5 sm:p-6 lg:p-7 flex flex-col justify-between">
            <p className="text-xs font-mono font-semibold text-emerald-800 mb-3">
              Step 1 of 4 · {door === 'holder' ? 'Your spends and your cards' : 'Your spends'}
            </p>
            <div>
              {/* Salary Slider */}
              <div className="pb-5 border-b border-slate-200">
                <div className="flex items-center justify-between gap-4 mb-2.5">
                  <div>
                    <label htmlFor="salary-slider" className="text-sm font-semibold text-slate-900">
                      Monthly take-home salary
                    </label>
                    <p className="text-xs text-slate-500">
                      Filters cards you actually qualify for
                    </p>
                  </div>
                  <span className="font-display text-xl sm:text-2xl font-bold text-emerald-700 tabular-nums">
                    {formatINR(profile.monthlySalary)}
                  </span>
                </div>
                <input
                  id="salary-slider"
                  type="range"
                  min={20000}
                  max={300000}
                  step={5000}
                  value={profile.monthlySalary}
                  onChange={(e) => {
                    trackEvent('slider_first_move', { field: 'salary' });
                    onUpdateSalary(Number(e.target.value));
                  }}
                  className="sgx-slider"
                />
                <div className="flex justify-between text-xs text-slate-500 mt-1.5 tabular-nums font-mono">
                  <span>₹20,000</span>
                  <span>₹1,50,000</span>
                  <span>₹3,00,000</span>
                </div>
              </div>

              {/* Spend Categories Grid with Level 1 vs Level 2 Mode Switcher */}
              <div className="pt-5">
                <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 mb-4">
                  <div className="min-w-0 pr-2">
                    <span className="text-sm font-semibold text-slate-900 block">
                      Your monthly spends ({formatINR(totalMonthlySpend)}/mo)
                    </span>
                    <span className="text-xs text-slate-500 block leading-snug">
                      {isDetailed
                        ? 'Detailed: by store, travel and foreign spends'
                        : 'Quick: 6 spend types'}
                    </span>
                  </div>

                  <div className="inline-flex items-center p-1 rounded-full bg-slate-100 border border-slate-200 self-start sm:self-auto">
                    <button
                      type="button"
                      onClick={() => onToggleCalculatorMode('quick')}
                      aria-pressed={!isDetailed}
                      className={`min-h-[44px] px-3 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        !isDetailed
                          ? 'bg-white text-emerald-900 shadow-sm ring-1 ring-emerald-700'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Quick
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleCalculatorMode('detailed')}
                      aria-pressed={isDetailed}
                      className={`min-h-[44px] px-3 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 ${
                        isDetailed
                          ? 'bg-white text-emerald-900 shadow-sm ring-1 ring-emerald-700'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Detailed (by store)</span>
                    </button>
                  </div>
                </div>

                {!isDetailed ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 gap-x-6 gap-y-5">
                    {SPEND_META.map((cat) => {
                      const Icon = cat.icon;
                      const value = profile.spends[cat.key] ?? 0;
                      const isActive = value > 0;
                      return (
                        <div key={cat.key} className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateSpend(cat.key, isActive ? 0 : Math.min(cat.max, 4000))
                              }
                              className="inline-flex items-center gap-2.5 text-left cursor-pointer group min-h-[44px]"
                            >
                              <span
                                className={`w-9 h-9 rounded-lg flex items-center justify-center transition-colors border shrink-0 ${
                                  isActive
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-600/35'
                                    : 'bg-slate-100 text-slate-500 border-slate-200'
                                }`}
                              >
                                <Icon className="w-4 h-4" aria-hidden="true" />
                              </span>
                              <span>
                                <span className="block text-sm font-medium text-slate-900 leading-tight">
                                  {cat.label}
                                </span>
                                <span className="block text-xs text-slate-500">{cat.hint}</span>
                              </span>
                            </button>
                            <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                              {formatINR(value)}
                            </span>
                          </div>
                          <input
                            aria-label={`${cat.label} monthly spend`}
                            type="range"
                            min={0}
                            max={cat.max}
                            step={cat.step}
                            value={value}
                            onChange={(e) => {
                              trackEvent('slider_first_move', { field: cat.key });
                              onUpdateSpend(cat.key, Number(e.target.value));
                            }}
                            className="sgx-slider"
                          />
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 gap-x-6 gap-y-4">
                    {DETAILED_SPEND_META.map((item) => {
                      const Icon = item.icon;
                      const value = profile.detailedSpends?.[item.key] ?? 0;
                      const isActive = value > 0;
                      return (
                        <div key={item.key} className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateDetailedSpend(
                                  item.key,
                                  isActive ? 0 : Math.min(item.max, 3000)
                                )
                              }
                              className="inline-flex items-center gap-2 text-left cursor-pointer min-h-[44px]"
                            >
                              <span
                                className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors border shrink-0 ${
                                  isActive
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-600/35'
                                    : 'bg-slate-100 text-slate-500 border-slate-200'
                                }`}
                              >
                                <Icon className="w-4 h-4" aria-hidden="true" />
                              </span>
                              <span>
                                <span className="block text-xs sm:text-sm font-medium text-slate-900 leading-tight">
                                  {item.label}
                                </span>
                                <span className="block text-xs text-slate-500">{item.hint}</span>
                              </span>
                            </button>
                            <span className="font-mono text-xs sm:text-sm font-semibold text-slate-900 tabular-nums">
                              {formatINR(value)}
                            </span>
                          </div>
                          <input
                            aria-label={`${item.label} monthly spend`}
                            type="range"
                            min={0}
                            max={item.max}
                            step={item.step}
                            value={value}
                            onChange={(e) => {
                              trackEvent('slider_first_move', { field: item.key });
                              onUpdateDetailedSpend(item.key, Number(e.target.value));
                            }}
                            className="sgx-slider"
                          />
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Optional Current Card Name Picker right inside Hero */}
              <div className="mt-6 pt-5 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowCardCompareDrawer((prev) => !prev)}
                  className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 flex items-center justify-between gap-3 text-left cursor-pointer transition-colors"
                  aria-expanded={showCardCompareDrawer}
                >
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-semibold text-slate-900 flex items-center gap-2">
                      <CreditCard className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
                      <span className="truncate">
                        {existingIds.length > 0
                          ? `Comparing against ${existingIds.length} current card${
                              existingIds.length > 1 ? 's' : ''
                            }`
                          : 'Already hold a credit card? Pick it to see what you lose'}
                      </span>
                    </div>
                  </div>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-500 shrink-0 transition-transform ${
                      showCardCompareDrawer ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>

                {showCardCompareDrawer && (
                  <div className="mt-3">
                    <ExistingCardSelector
                      cardsCatalogue={cardsCatalogue}
                      selectedCardIds={existingIds}
                      onChangeSelectedIds={onUpdateExistingCards}
                      compact
                    />
                  </div>
                )}
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
              <span>No sign-up to calculate · No card numbers</span>
              <Link to={ROUTES.advisor} className="min-h-[44px] inline-flex items-center text-emerald-700 font-semibold">
                Have a question? Ask our advisor →
              </Link>
            </div>
          </div>

          {/* Right: Live Loss/Gain Reveal Panel — sticky on Tablet (md:) */}
          <div className="md:col-span-6 lg:col-span-5 md:sticky md:top-20 sgx-glass-emerald rounded-2xl p-5 sm:p-6 lg:p-8 flex flex-col justify-between relative overflow-hidden">
            <div
              className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-500 to-teal-500"
              aria-hidden="true"
            />
            <div>
              <div className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-slate-100 border border-slate-200 mb-5">
                <button
                  type="button"
                  onClick={() => onToggleGainView(false)}
                  aria-pressed={!showGainView}
                  className={`min-h-[44px] px-2 py-1.5 rounded-xl text-sm font-semibold leading-tight transition-colors cursor-pointer ${
                    !showGainView
                      ? 'bg-white text-orange-800 shadow-sm ring-1 ring-orange-600'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  What you miss today
                </button>
                <button
                  type="button"
                  onClick={() => onToggleGainView(true)}
                  aria-pressed={showGainView}
                  className={`min-h-[44px] px-2 py-1.5 rounded-xl text-sm font-semibold leading-tight transition-colors cursor-pointer ${
                    showGainView
                      ? 'bg-white text-emerald-900 shadow-sm ring-1 ring-emerald-700'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Win back with 1–3 cards
                </button>
              </div>

              {result.debtGuardrailTriggered ? (
                <div className="p-4 rounded-xl bg-red-50 border border-red-300 text-red-950 my-2">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-red-700 mb-2">
                    <ShieldAlert className="w-4 h-4 text-red-600 shrink-0" aria-hidden="true" />
                    <span>Pay off your balance first</span>
                  </div>
                  <div className="font-display text-2xl sm:text-3xl font-bold text-red-950 mb-2">
                    Clear the balance, then come back
                  </div>
                  <p className="text-sm text-red-900 leading-relaxed font-medium">
                    {result.debtGuardrailMessage}
                  </p>
                </div>
              ) : !ready ? (
                <div aria-busy="true" aria-live="polite" className="space-y-3 py-4">
                  <span className="sr-only">Working out your number…</span>
                  <div className="sgx-skeleton h-36 w-full max-w-[300px] mx-auto rounded-full" />
                  <div className="sgx-skeleton h-4 w-2/3 mx-auto" />
                  <div className="sgx-skeleton h-4 w-1/2 mx-auto" />
                </div>
              ) : (
                <motion.div
                  key={showGainView ? 'gain' : 'loss'}
                  initial={{ opacity: 0.75, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <YearlyLossGauge
                    yearlyLoss={result.yearlyLoss}
                    totalAnnualSpend={result.totalAnnualSpend}
                    showGainView={showGainView}
                    onToggleGainView={onToggleGainView}
                  />

                  <p className="mt-2 text-xs text-slate-600 text-center font-mono tabular-nums" aria-live="polite">
                    {loading
                      ? 'Updating from bank rules…'
                      : result.existingCardComparison
                      ? `Best cards: ${formatINR(result.netAnnualGain)} − your cards: ${formatINR(
                          result.existingCardComparison.netAnnualGain
                        )} = ${formatINR(result.yearlyLoss)} a year`
                      : `${formatINR(result.grossAnnualGain)} rewards − ${formatINR(
                          result.totalAnnualFees
                        )} fees = ${formatINR(result.netAnnualGain)} a year`}
                  </p>
                  {result.airTraveller && result.loungeValueCounted > 0 && (
                    <p className="mt-1 text-xs text-sky-800 text-center">
                      Plus airport lounge access worth about {formatINR(result.loungeValueCounted)} for
                      your flights (not added to the total).
                    </p>
                  )}

                  {/* Tablet-only Instant Live Stack Preview */}
                  {result.recommendedStack.length > 0 && (
                    <div
                      className={`hidden md:block lg:hidden mt-4 p-3.5 rounded-xl border transition-all duration-300 ${
                        pulseHighlight
                          ? 'bg-emerald-50 border-emerald-500'
                          : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs font-mono font-semibold text-emerald-700 mb-2">
                        <span>Your best cards</span>
                        <button
                          type="button"
                          onClick={onJumpToResults}
                          className="underline hover:text-emerald-900 cursor-pointer"
                        >
                          See full table ↓
                        </button>
                      </div>
                      <div className="space-y-1.5">
                        {result.recommendedStack.map((item, idx) => (
                          <div
                            key={item.card.id}
                            className="flex items-start justify-between gap-2 text-xs"
                          >
                            <span className="font-medium text-slate-900 leading-snug">
                              {idx + 1}. {item.card.name}
                            </span>
                            <span className="font-mono font-semibold text-emerald-700 shrink-0 tabular-nums">
                              +{formatINR(item.netAnnualGain)}/yr
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Cardholders: keep your card + add one (v2 report P1-7) */}
                  {result.existingCardComparison && (
                    <div className="mt-4 p-4 rounded-xl bg-white border border-emerald-700/40 space-y-2">
                      <div className="text-sm text-slate-700">
                        Your card{result.existingCardComparison.cardNames.length > 1 ? 's' : ''}:{' '}
                        <strong className="text-slate-900">{result.existingCardComparison.cardNames.join(', ')}</strong>{' '}
                        keep <span className="font-mono tabular-nums">{formatINR(result.existingCardComparison.netAnnualGain)}</span> a year
                      </div>
                      {result.keepPlusOne ? (
                        <div className="text-base text-slate-900">
                          <strong>Keep {result.keepPlusOne.keepCardNames.length > 1 ? 'your cards' : result.keepPlusOne.keepCardNames[0]}</strong>, add{' '}
                          <strong>{result.keepPlusOne.addCardName}</strong>:{' '}
                          <span className="font-mono font-bold text-emerald-800 tabular-nums">
                            +{formatINR(result.keepPlusOne.gainVsCurrent)} a year
                          </span>
                        </div>
                      ) : (
                        <div className="text-base text-slate-900">Your cards already suit your spends well.</div>
                      )}
                      <p className="text-xs text-slate-600">
                        Or switch to the best cards for you: {formatINR(result.netAnnualGain)} a year (
                        {formatINR(result.yearlyLoss)} more than today).
                      </p>
                    </div>
                  )}

                  {/* Animated Category Leak Distribution Bar */}
                  {result.categoryBreakdown.length > 0 && (
                    <div className="mt-5 space-y-2">
                      <div className="text-xs font-medium text-slate-600">
                        Where your {formatINR(result.grossAnnualGain)} of yearly rewards comes from:
                      </div>
                      <div className="space-y-1.5">
                        {result.categoryBreakdown.map((b) => {
                          const share =
                            result.grossAnnualGain > 0
                              ? Math.max(8, Math.round((b.annualReward / result.grossAnnualGain) * 100))
                              : 10;
                          return (
                            <div key={b.category} className="space-y-1">
                              <div className="flex justify-between text-xs">
                                <span className="text-slate-700 font-medium">{b.categoryLabel}</span>
                                <span className="font-mono font-semibold text-emerald-700 tabular-nums">
                                  +{formatINR(b.annualReward)}/yr
                                </span>
                              </div>
                              <div className="w-full h-1.5 rounded-full bg-slate-200 overflow-hidden">
                                <motion.div
                                  initial={{ scaleX: 0 }}
                                  animate={{ scaleX: 1 }}
                                  transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                                  style={{ width: `${share}%`, transformOrigin: 'left' }}
                                  className="h-full bg-emerald-700 rounded-full"
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </motion.div>
              )}

              {!result.debtGuardrailTriggered && (
                <div className="mt-5 pt-4 border-t border-slate-200 grid grid-cols-3 gap-3">
                  <div>
                    <div className="text-xs text-slate-500">Monthly spend</div>
                    <div className="font-mono text-sm sm:text-base font-semibold text-slate-900 tabular-nums mt-0.5">
                      {formatINR(result.totalMonthlySpend)}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-600">You keep / month</div>
                    <div className="font-mono text-sm sm:text-base font-semibold text-emerald-700 tabular-nums mt-0.5">
                      {formatINR(result.monthlyGainAfterFees)}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-600">{result.keepPlusOne ? 'Cards to add' : 'Cards in plan'}</div>
                    <div className="font-mono text-sm sm:text-base font-semibold text-slate-900 tabular-nums mt-0.5">
                      {result.keepPlusOne ? '1 card' : `${result.recommendedStack.length} card${result.recommendedStack.length === 1 ? '' : 's'}`}
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="mt-6 space-y-3">
              <button
                type="button"
                onClick={() => {
                  trackEvent('loss_revealed', { yearlyLoss: result.yearlyLoss });
                  onContinueToQuestions();
                }}
                className="w-full min-h-[48px] px-5 py-3 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-sm sm:text-base shadow-sm transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <CreditCard className="w-4 h-4" aria-hidden="true" />
                <span>
                  {result.debtGuardrailTriggered
                    ? 'Review my answers'
                    : 'Get my card plan'}
                </span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>

              {!result.debtGuardrailTriggered && (
                <button
                  type="button"
                  onClick={() => {
                    trackEvent('share_clicked', { yearlyLoss: result.yearlyLoss });
                    onOpenShare();
                  }}
                  className="w-full min-h-[44px] px-4 py-2.5 rounded-full bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 font-medium text-sm transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Share2 className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                  <span>Share &amp; challenge a friend</span>
                </button>
              )}

              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-950 leading-relaxed flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  Pay the full bill on time and you never pay interest.{' '}
                  <a href="#lose-the-fear" className="font-semibold underline">
                    Here&apos;s how to set up auto-pay
                  </a>
                  .
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Dedicated Mobile Sticky Live Dock cleanly seated ABOVE the 56px mobile nav bar (bottom-14) */}
      <div
        aria-hidden={heroCtaVisible}
        className={`sgx-sticky-result sm:hidden fixed bottom-14 inset-x-0 z-30 px-3 pb-1.5 pointer-events-none transition-all duration-200 ${
          heroCtaVisible ? 'opacity-0 translate-y-4 invisible' : 'opacity-100 translate-y-0 visible'
        }`}
      >
        <div
          className={`pointer-events-auto min-h-14 py-1.5 px-3.5 rounded-xl bg-white/95 backdrop-blur-md border shadow-md flex items-center justify-between gap-2 transition-colors duration-300 ${
            pulseHighlight ? 'border-emerald-600' : 'border-slate-300'
          }`}
        >
          <div className="min-w-0">
            <div className="text-xs font-mono text-slate-500 truncate">
              {ready ? result.recommendedStack[0]?.card.name ?? 'Your card plan' : 'Working out your cards…'}
              {result.recommendedStack.length > 1
                ? ` +${result.recommendedStack.length - 1}`
                : ''}
            </div>
            <div className="font-display text-xs sm:text-sm font-bold tabular-nums text-emerald-700 leading-tight">
              {result.debtGuardrailTriggered
                ? 'Pay balance in full first'
                : ready
                ? result.keepPlusOne
                  ? `Add 1 card: +${formatINR(result.keepPlusOne.gainVsCurrent)} a year`
                  : `You miss ${formatINR(result.yearlyLoss)} a year`
                : '…'}
            </div>
          </div>

          <button
            type="button"
            onClick={onJumpToResults}
            tabIndex={heroCtaVisible ? -1 : 0}
            className="min-h-[44px] px-3.5 rounded-full bg-emerald-700 text-white font-semibold text-sm inline-flex items-center gap-1 shrink-0 cursor-pointer"
          >
            <span>See my cards</span>
            <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}
