import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import type {
  CalculationResult,
  CreditCardRuleProfile,
  DetailedMerchantKey,
  DetailedMerchantSpends,
  SpendBreakdown,
  SpendCategory,
  UserSpendProfile,
} from './types/simplgainx';
import { Header, type ActiveNav } from './components/Header';
import { HeroCalculator, type HeroDoor } from './components/HeroCalculator';
import { buildDetailedFromQuick, PRESET_PROFILES, type PresetId } from './data/presets';
import initialResultJson from './data/initialResult.json';
import { QuickQuestions } from './components/QuickQuestions';
import { BestCardsResult } from './components/BestCardsResult';
import { ShareCardModal } from './components/ShareCardModal';
import { AskBeforePay } from './components/AskBeforePay';
import { VoiceAgent } from './components/VoiceAgent';
import { AdvisorChat } from './components/AdvisorChat';
import { WalletAndAlerts } from './components/WalletAndAlerts';
import { AdminExtractor } from './components/AdminExtractor';
import { HomeSections, LoseTheFear } from './components/home/HomeSections';
import { SiteFooter } from './components/SiteFooter';
import { HowWeRankModal, ReportErrorModal } from './components/GovernanceModals';
import {
  AboutPage,
  ContactPage,
  GrievancePage,
  HowItWorksPage,
  HowWeRankPage,
  LearnPage,
  NotFoundPage,
  PrivacyPage,
  TermsPage,
  WhyPage,
} from './pages/InfoPages';
import { CardDetailPage, CardsCataloguePage } from './pages/CardsPages';
import { cardIdFromSlug, navigate, ROUTES, usePath } from './router';
import { usePageMeta } from './hooks/usePageMeta';

/** Default (Priya) result computed at build time: the homepage paints the real figure instantly (v2 report D9). */
const INITIAL_RESULT = initialResultJson as unknown as CalculationResult;

/** Neutral placeholder (kept for reference; the build-time result is used instead). */
export const EMPTY_RESULT: CalculationResult = {
  totalMonthlySpend: 0,
  totalAnnualSpend: 0,
  currentAnnualRewards: 0,
  grossAnnualGain: 0,
  loungeValueCounted: 0,
  totalAnnualFees: 0,
  netAnnualGain: 0,
  yearlyLoss: 0,
  monthlyGainAfterFees: 0,
  debtGuardrailTriggered: false,
  debtGuardrailMessage: null,
  recommendedStack: [],
  categoryBreakdown: [],
  whyNotOthers: [],
  comparisonTable: [],
  totalCardsEvaluated: 0,
  assumptions: [],
  existingCardComparison: null,
};

function HomeMeta() {
  usePageMeta(
    'SimplGainX: see what UPI & debit cards cost you a year',
    'Free and no sign-up. See how much reward money you miss paying by UPI or debit card, and the 1–3 credit cards that win it back, with the bank rule behind every rupee.',
    ROUTES.home
  );
  return null;
}
function ToolMeta({ title, description, path }: { title: string; description: string; path: string }) {
  usePageMeta(title, description, path);
  return null;
}

async function postCalculate(profile: UserSpendProfile): Promise<CalculationResult | null> {
  const res = await fetch('/api/calculate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(profile),
  });
  return res.ok ? ((await res.json()) as CalculationResult) : null;
}

export default function App() {
  const path = usePath();
  const isAdminRoute = path === ROUTES.admin;

  const [activePreset, setActivePreset] = useState<string>('priya');
  const [door, setDoor] = useState<HeroDoor>('new');
  const [profile, setProfile] = useState<UserSpendProfile>(PRESET_PROFILES.priya);
  const [result, setResult] = useState<CalculationResult>(INITIAL_RESULT);
  const [priyaResult, setPriyaResult] = useState<CalculationResult | null>(INITIAL_RESULT);
  const [calcReady, setCalcReady] = useState(true);
  const [plansThisMonth, setPlansThisMonth] = useState<number | null>(null);
  const [calcLoading, setCalcLoading] = useState(false);
  const [calcError, setCalcError] = useState(false);
  const [showGainView, setShowGainView] = useState(false);

  const [cardsCatalogue, setCardsCatalogue] = useState<CreditCardRuleProfile[]>([]);
  const [sampleMitcDocs, setSampleMitcDocs] = useState<
    Array<{ id: string; label: string; bank: string; cardName: string; text: string }>
  >([]);
  const [savedCardIds, setSavedCardIds] = useState<string[]>([]);
  const [leadProfile, setLeadProfile] = useState<{ name: string; email: string; city: string } | null>(null);

  const [shareOpen, setShareOpen] = useState(false);
  const [rankModalOpen, setRankModalOpen] = useState(false);
  const [reportContext, setReportContext] = useState<string | null>(null);

  const debounceRef = useRef<number | null>(null);
  const hasMountedRef = useRef(false);

  useEffect(() => {
    fetch('/api/cards')
      .then((res) => res.json())
      .then((data) => {
        setCardsCatalogue(data.cards ?? []);
        setSampleMitcDocs(data.sampleMitcDocuments ?? []);
      })
      .catch(() => {
        // ignore transient startup race
      });
    // Priya's homepage story always comes from the same engine as the calculator.
    postCalculate(PRESET_PROFILES.priya)
      .then((r) => r && setPriyaResult(r))
      .catch(() => undefined);
    // Real "plans worked out" counter: count this browser session once, then read the total.
    (async () => {
      try {
        if (!window.sessionStorage.getItem('sgx_plan_counted')) {
          window.sessionStorage.setItem('sgx_plan_counted', '1');
          await fetch('/api/stats/plan', { method: 'POST' });
        }
        const stats = await fetch('/api/stats').then((r) => (r.ok ? r.json() : null));
        if (stats && typeof stats.plansThisMonth === 'number') setPlansThisMonth(stats.plansThisMonth);
      } catch {
        // counter is optional
      }
    })();
  }, []);

  // Honour /#anchor links on first load.
  useEffect(() => {
    if (window.location.hash) {
      const id = window.location.hash.slice(1);
      window.setTimeout(() => document.getElementById(id)?.scrollIntoView({ block: 'start' }), 400);
    }
  }, []);

  const runCalculation = useCallback(async (nextProfile: UserSpendProfile) => {
    setCalcLoading(true);
    try {
      const data = await postCalculate(nextProfile);
      if (data) {
        setResult(data);
        setCalcReady(true);
        setCalcError(false);
      } else {
        setCalcError(true);
      }
    } catch {
      setCalcError(true);
    } finally {
      setCalcLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAdminRoute) return;
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      runCalculation(profile);
      return;
    }
    if (debounceRef.current) window.clearTimeout(debounceRef.current);
    debounceRef.current = window.setTimeout(() => runCalculation(profile), 80);
    return () => {
      if (debounceRef.current) window.clearTimeout(debounceRef.current);
    };
  }, [profile, runCalculation, isAdminRoute]);

  if (isAdminRoute) {
    return <AdminExtractor sampleDocuments={sampleMitcDocs} />;
  }

  const handleApplyPreset = (presetId: PresetId) => {
    setActivePreset(presetId);
    setProfile((prev) => ({
      ...PRESET_PROFILES[presetId],
      calculatorMode: prev.calculatorMode ?? 'quick',
      existingCardIds: prev.existingCardIds,
      cardStatus: (prev.existingCardIds?.length ?? 0) > 0 ? prev.cardStatus : PRESET_PROFILES[presetId].cardStatus,
    }));
  };

  const handleSetDoor = (next: HeroDoor) => {
    setDoor(next);
    setProfile((prev) =>
      next === 'new'
        ? { ...prev, cardStatus: 'none', existingCardIds: [] }
        : { ...prev, cardStatus: (prev.existingCardIds?.length ?? 0) >= 3 ? 'three_plus' : 'one_two' }
    );
  };

  const handleUpdateSpend = (category: SpendCategory, value: number) => {
    setActivePreset('custom');
    setProfile((prev) => {
      const nextSpends: SpendBreakdown = { ...prev.spends, [category]: value };
      return {
        ...prev,
        spends: nextSpends,
        detailedSpends: buildDetailedFromQuick(nextSpends),
        flightFrequency: nextSpends.travel >= 5000 ? prev.flightFrequency : '0_1',
      };
    });
  };

  const handleToggleCalculatorMode = (mode: 'quick' | 'detailed') => {
    setProfile((prev) => {
      if (mode === 'detailed') {
        const detailed = prev.detailedSpends
          ? { ...buildDetailedFromQuick(prev.spends), ...prev.detailedSpends }
          : buildDetailedFromQuick(prev.spends);
        return { ...prev, calculatorMode: 'detailed', detailedSpends: detailed };
      }
      const d = prev.detailedSpends;
      const syncedSpends: SpendBreakdown = d
        ? {
            online_shopping: (d.amazon ?? 0) + (d.flipkart ?? 0) + (d.myntra ?? 0),
            food_delivery: (d.swiggy ?? 0) + (d.zomato ?? 0),
            upi_shops: d.upi_shops ?? 0,
            fuel: d.fuel ?? 0,
            bills: d.bills ?? 0,
            travel: (d.domestic_travel ?? 0) + (d.international_travel ?? 0) + (d.forex_spend ?? 0),
          }
        : prev.spends;
      return { ...prev, calculatorMode: 'quick', spends: syncedSpends };
    });
  };

  const handleUpdateDetailedSpend = (key: DetailedMerchantKey, value: number) => {
    setActivePreset('custom');
    setProfile((prev) => {
      const d: DetailedMerchantSpends = {
        ...buildDetailedFromQuick(prev.spends),
        ...(prev.detailedSpends ?? {}),
        [key]: value,
      };
      const syncedSpends: SpendBreakdown = {
        online_shopping: d.amazon + d.flipkart + d.myntra,
        food_delivery: d.swiggy + d.zomato,
        upi_shops: d.upi_shops,
        fuel: d.fuel,
        bills: d.bills,
        travel: d.domestic_travel + d.international_travel + d.forex_spend,
      };
      return {
        ...prev,
        calculatorMode: 'detailed',
        detailedSpends: d,
        spends: syncedSpends,
        flightFrequency: syncedSpends.travel >= 5000 ? prev.flightFrequency : '0_1',
      };
    });
  };

  const handleUpdateExistingCards = (existingCardIds: string[]) => {
    setProfile((prev) => ({
      ...prev,
      existingCardIds,
      cardStatus: existingCardIds.length >= 3 ? 'three_plus' : existingCardIds.length > 0 ? 'one_two' : prev.cardStatus,
    }));
    if (existingCardIds.length > 0) setDoor('holder');
  };

  const scrollToElement = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSaveStackToWallet = (cardIds: string[], leadDetails?: { name: string; email: string; city: string }) => {
    setSavedCardIds((prev) => Array.from(new Set([...prev, ...cardIds])));
    if (leadDetails) setLeadProfile(leadDetails);
    navigate(ROUTES.wallet);
  };

  // ---------- routing ----------
  let activeNav: ActiveNav = 'other';
  let view: ReactNode;
  const cardMatch = path.match(/^\/cards\/([a-z0-9-]+)$/);

  if (path === ROUTES.home) {
    activeNav = 'calculator';
    view = (
      <>
        <HomeMeta />
        <HeroCalculator
          profile={profile}
          result={result}
          ready={calcReady}
          door={door}
          onSetDoor={handleSetDoor}
          onOpenHowWeRank={() => setRankModalOpen(true)}
          cardsCatalogue={cardsCatalogue}
          loading={calcLoading}
          activePreset={activePreset}
          showGainView={showGainView}
          onToggleGainView={setShowGainView}
          onApplyPreset={handleApplyPreset}
          onUpdateSalary={(monthlySalary) => {
            setActivePreset('custom');
            setProfile((prev) => ({ ...prev, monthlySalary }));
          }}
          onUpdateSpend={handleUpdateSpend}
          onToggleCalculatorMode={handleToggleCalculatorMode}
          onUpdateDetailedSpend={handleUpdateDetailedSpend}
          onUpdateExistingCards={handleUpdateExistingCards}
          onContinueToQuestions={() => scrollToElement('quick-questions')}
          onJumpToResults={() => scrollToElement('best-cards-result')}
          onOpenShare={() => setShareOpen(true)}
        />
        {calcError && !calcReady && (
          <p role="alert" className="max-w-7xl mx-auto px-4 sm:px-6 text-sm text-red-700">
            We couldn&apos;t reach our calculator. Please check your connection and refresh.
          </p>
        )}
        <QuickQuestions
          profile={profile}
          cardsCatalogue={cardsCatalogue}
          onUpdateQuestions={(patch) => setProfile((prev) => ({ ...prev, ...patch }))}
          onComplete={() => scrollToElement('best-cards-result')}
        />
        <BestCardsResult
          result={result}
          ready={calcReady}
          existingCardIds={profile.existingCardIds}
          onSaveToWalletWithDetails={handleSaveStackToWallet}
          onOpenAskPay={() => navigate(ROUTES.askPay)}
          onOpenHowWeRank={() => setRankModalOpen(true)}
          onOpenReportError={(ctx) => setReportContext(ctx)}
        />
        {door === 'new' && <LoseTheFear yearlyGain={result.netAnnualGain} ready={calcReady} />}
        <HomeSections
          door={door}
          priyaResult={priyaResult}
          plansThisMonth={plansThisMonth}
          onScrollToCalculator={() => scrollToElement('calculator')}
        />
      </>
    );
  } else if (path === ROUTES.askPay) {
    activeNav = 'ask_pay';
    view = (
      <>
        <ToolMeta
          title="Ask before you pay: which card earns most on this purchase? · SimplGainX"
          description="Type a store and amount. See which credit card gives the most back on it, after caps and exclusions."
          path={ROUTES.askPay}
        />
        <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-8">
          <VoiceAgent />
        </div>
        <AskBeforePay />
      </>
    );
  } else if (path === ROUTES.advisor) {
    view = (
      <>
        <ToolMeta
          title="Ask our card advisor · SimplGainX"
          description="Ask any credit card question in plain words. Every rupee in the answer comes from our calculator."
          path={ROUTES.advisor}
        />
        <AdvisorChat profile={profile} />
      </>
    );
  } else if (path === ROUTES.wallet) {
    activeNav = 'wallet';
    view = (
      <>
        <ToolMeta
          title="My card plan · SimplGainX"
          description="Save your card plan free, add the cards you hold, and delete it anytime."
          path={ROUTES.wallet}
        />
        <WalletAndAlerts
          cardsCatalogue={cardsCatalogue}
          savedCardIds={savedCardIds}
          profile={profile}
          result={result}
          leadProfile={leadProfile}
          onUpdateSavedCardIds={setSavedCardIds}
          onSaveLead={setLeadProfile}
        />
      </>
    );
  } else if (path === ROUTES.learn) {
    activeNav = 'learn';
    view = <LearnPage yearlyGain={priyaResult?.netAnnualGain ?? INITIAL_RESULT.netAnnualGain} ready />;
  } else if (path === ROUTES.why) {
    activeNav = 'why_simplgainx';
    view = <WhyPage />;
  } else if (path === ROUTES.cards) {
    view = <CardsCataloguePage cardsCatalogue={cardsCatalogue} />;
  } else if (cardMatch) {
    view = <CardDetailPage cardId={cardIdFromSlug(cardMatch[1])} cardsCatalogue={cardsCatalogue} profile={profile} />;
  } else if (path === ROUTES.howWeRank) {
    view = <HowWeRankPage />;
  } else if (path === ROUTES.howItWorks) {
    view = <HowItWorksPage cardCount={cardsCatalogue.length} />;
  } else if (path === ROUTES.about) {
    view = <AboutPage />;
  } else if (path === ROUTES.contact) {
    view = <ContactPage />;
  } else if (path === ROUTES.privacy) {
    view = <PrivacyPage />;
  } else if (path === ROUTES.terms) {
    view = <TermsPage />;
  } else if (path === ROUTES.grievance) {
    view = <GrievancePage />;
  } else {
    view = <NotFoundPage />;
  }

  return (
    <div className="min-h-screen flex flex-col relative bg-slate-50 text-slate-900">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:bg-white focus:rounded-lg focus:shadow"
      >
        Skip to content
      </a>
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden" aria-hidden="true">
        <div
          className="absolute -top-56 left-1/2 -translate-x-1/2 w-[900px] h-[520px] rounded-full blur-[110px] opacity-60"
          style={{ background: 'radial-gradient(circle, rgba(16,185,129,0.12) 0%, rgba(248,250,252,0) 70%)' }}
        />
        <div className="absolute inset-0 sgx-grid-pattern opacity-60" />
      </div>

      <Header activeNav={activeNav} walletCount={savedCardIds.length} />

      <main id="main" className="flex-1 relative z-10">
        {view}
      </main>

      <div className="relative z-10">
        <SiteFooter onReportError={() => setReportContext('Footer')} />
      </div>

      <ShareCardModal
        open={shareOpen}
        yearlyLoss={result.yearlyLoss}
        monthlySpend={result.totalMonthlySpend}
        onClose={() => setShareOpen(false)}
      />
      <HowWeRankModal open={rankModalOpen} onClose={() => setRankModalOpen(false)} />
      <ReportErrorModal
        open={Boolean(reportContext)}
        context={reportContext ?? 'General'}
        onClose={() => setReportContext(null)}
      />
    </div>
  );
}
