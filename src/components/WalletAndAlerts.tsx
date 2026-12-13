import { useEffect, useState } from 'react';
import { Bell, Check, Lock, Plus, Shield, Trash2, Users } from 'lucide-react';
import type {
  CalculationResult,
  CreditCardRuleProfile,
  UserSpendProfile,
  WalletCardEntry,
} from '../types/simplgainx';
import { formatINR, trackEvent } from '../utils/format';
import { Link, ROUTES } from '../router';

type Lead = { name: string; email: string; city: string };

interface WalletAndAlertsProps {
  cardsCatalogue: CreditCardRuleProfile[];
  savedCardIds: string[];
  profile: UserSpendProfile;
  result: CalculationResult;
  leadProfile?: Lead | null;
  onUpdateSavedCardIds: (ids: string[]) => void;
  onSaveLead: (lead: Lead | null) => void;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Random per-browser id so a saved plan is not tied to a shared demo account. */
function getPlanId(): string {
  try {
    const existing = window.localStorage.getItem('sgx_plan_id');
    if (existing) return existing;
    const id = `plan_${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
    window.localStorage.setItem('sgx_plan_id', id);
    return id;
  } catch {
    return `plan_${Date.now().toString(36)}`;
  }
}

function WaitlistForm({ list, title, desc }: { list: 'pro_alerts' | 'family_circle'; title: string; desc: string }) {
  const [email, setEmail] = useState('');
  const [consent, setConsent] = useState(false);
  const [state, setState] = useState<'idle' | 'sending' | 'done'>('idle');
  const [error, setError] = useState<string | null>(null);
  const id = `wl-${list}`;
  return (
    <form
      noValidate
      onSubmit={async (e) => {
        e.preventDefault();
        if (!EMAIL_RE.test(email.trim())) return setError('Please enter a valid email address.');
        if (!consent) return setError('Please tick the box so we can email you.');
        setError(null);
        setState('sending');
        try {
          const res = await fetch('/api/waitlist', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ list, email: email.trim(), consent }),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Could not join the waitlist');
          trackEvent('waitlist_joined', { list });
          setState('done');
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Could not join the waitlist');
          setState('idle');
        }
      }}
      className="sgx-glass rounded-2xl p-5 space-y-3"
    >
      <h3 className="font-display text-lg font-bold text-slate-900">{title}</h3>
      <p className="text-sm text-slate-600">{desc}</p>
      {state === 'done' ? (
        <p role="status" className="text-sm text-emerald-800 font-medium flex items-center gap-2">
          <Check className="w-4 h-4" aria-hidden="true" /> You&apos;re on the list. We&apos;ll email you at launch.
        </p>
      ) : (
        <>
          <label htmlFor={id} className="sr-only">Email</label>
          <input
            id={id}
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full min-h-[44px] px-3.5 rounded-xl bg-white border border-slate-300 text-base focus:outline-none focus:border-emerald-600"
          />
          <label className="flex items-start gap-2.5 text-sm text-slate-700 cursor-pointer">
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1 w-5 h-5 accent-emerald-700 shrink-0" />
            <span>Email me when this launches. Nothing else.</span>
          </label>
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          <button
            type="submit"
            disabled={state === 'sending'}
            className="min-h-[44px] px-5 rounded-full bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
          >
            Join the waitlist (free)
          </button>
        </>
      )}
    </form>
  );
}

export function WalletAndAlerts({
  cardsCatalogue,
  savedCardIds,
  profile,
  result,
  leadProfile,
  onUpdateSavedCardIds,
  onSaveLead,
}: WalletAndAlertsProps) {
  const signedIn = Boolean(leadProfile?.email);
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [consent, setConsent] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [alertsOptIn, setAlertsOptIn] = useState(false);
  const [selectedToAdd, setSelectedToAdd] = useState<string>('');
  const [notice, setNotice] = useState<string | null>(null);
  const [savedCardsNet, setSavedCardsNet] = useState<number | null>(null);

  const savedCards = cardsCatalogue.filter((c) => savedCardIds.includes(c.id));

  // Real "earned vs missed": run the engine with the saved cards as the user's current cards.
  useEffect(() => {
    if (savedCardIds.length === 0) {
      setSavedCardsNet(null);
      return;
    }
    fetch('/api/calculate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...profile, existingCardIds: savedCardIds }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: CalculationResult | null) => setSavedCardsNet(d?.existingCardComparison?.netAnnualGain ?? null))
      .catch(() => setSavedCardsNet(null));
  }, [savedCardIds, profile]);

  const persistWallet = async (nextIds: string[], lead: Lead, nextAlerts: boolean) => {
    const entries: WalletCardEntry[] = cardsCatalogue
      .filter((c) => nextIds.includes(c.id))
      .map((c) => ({ id: c.id, cardId: c.id, cardName: c.name, bank: c.bank, network: c.network, addedAt: new Date().toISOString() }));
    try {
      await fetch('/api/wallet', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: getPlanId(),
          userName: lead.name,
          userEmail: lead.email,
          cards: entries,
          consentGiven: true,
          alertsOptIn: nextAlerts,
        }),
      });
    } catch {
      setNotice('We could not reach our server. Your plan is kept on this screen for now.');
    }
  };

  const flash = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 3000);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!EMAIL_RE.test(email.trim())) return setFormError('Please enter a valid email address.');
    if (!consent) return setFormError('Please tick the box so we can save your plan.');
    setFormError(null);
    const lead = { name: name.trim(), email: email.trim(), city: '' };
    onSaveLead(lead);
    const ids = savedCardIds.length > 0 ? savedCardIds : result.recommendedStack.map((r) => r.card.id);
    onUpdateSavedCardIds(ids);
    await persistWallet(ids, lead, alertsOptIn);
    trackEvent('wallet_saved', { count: ids.length });
    flash('Your card plan is saved.');
  };

  const handleAddCard = async () => {
    if (!leadProfile || !selectedToAdd || savedCardIds.includes(selectedToAdd)) return;
    const next = [...savedCardIds, selectedToAdd];
    onUpdateSavedCardIds(next);
    await persistWallet(next, leadProfile, alertsOptIn);
    flash('Card added. Only the bank and card name are stored.');
  };

  const handleRemoveCard = async (id: string) => {
    if (!leadProfile) return;
    const next = savedCardIds.filter((c) => c !== id);
    onUpdateSavedCardIds(next);
    await persistWallet(next, leadProfile, alertsOptIn);
  };

  const handleDeleteAllData = async () => {
    try {
      await fetch(`/api/wallet/${getPlanId()}`, { method: 'DELETE' });
    } catch {
      // ignore network errors; local state is cleared below
    }
    onUpdateSavedCardIds([]);
    onSaveLead(null);
    flash('All your saved data has been deleted.');
  };

  return (
    <section className="py-8 sm:py-12 pb-28 sm:pb-16">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-6">
        <div>
          <p className="text-xs font-mono font-semibold text-emerald-700 mb-1 uppercase tracking-wider">
            Card names only · No card numbers
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900">My card plan</h1>
          <p className="mt-2 text-base text-slate-600">
            Save your plan to come back to it, and get told when a bank changes the rules on your
            cards. We never ask for card numbers, CVV, expiry or OTP.
          </p>
        </div>

        {notice && (
          <div role="status" className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-900 flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
            {notice}
          </div>
        )}

        <div className="sgx-glass-emerald rounded-2xl p-6">
          {!signedIn ? (
            <form noValidate onSubmit={handleSave} className="max-w-lg space-y-4">
              <div className="flex items-center gap-2 text-xs font-medium text-emerald-700">
                <Lock className="w-4 h-4" aria-hidden="true" />
                <span>Free · Delete anytime</span>
              </div>
              <h2 className="font-display text-xl font-bold text-slate-900">Save my card plan</h2>
              <p className="text-sm text-slate-600">
                {result.recommendedStack.length > 0
                  ? `We'll save your ${result.recommendedStack.length}-card plan (${formatINR(result.netAnnualGain)} a year). You can add the cards you already hold after saving.`
                  : 'Save the cards you hold so we can tell you what they earn and when banks change the rules.'}
              </p>
              <div>
                <label htmlFor="wallet-email" className="text-sm font-semibold text-slate-900">Email</label>
                <input id="wallet-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 w-full min-h-[44px] px-3.5 rounded-xl bg-white border border-slate-300 text-base focus:outline-none focus:border-emerald-600" />
              </div>
              <div>
                <label htmlFor="wallet-name" className="text-sm font-medium text-slate-700">Name <span className="font-normal text-slate-600">(optional)</span></label>
                <input id="wallet-name" type="text" autoComplete="given-name" value={name} onChange={(e) => setName(e.target.value)} className="mt-1 w-full min-h-[44px] px-3.5 rounded-xl bg-white border border-slate-300 text-base focus:outline-none focus:border-emerald-600" />
              </div>
              <label className="flex items-start gap-2.5 text-sm text-slate-700 cursor-pointer">
                <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1 w-5 h-5 accent-emerald-700 shrink-0" />
                <span>
                  Save my email, card names and spend amounts so I can see my plan. I can delete them
                  anytime. <Link to={ROUTES.privacy} className="underline text-emerald-700">Privacy policy</Link>
                </span>
              </label>
              <label className="flex items-start gap-2.5 text-sm text-slate-700 cursor-pointer">
                <input type="checkbox" checked={alertsOptIn} onChange={(e) => setAlertsOptIn(e.target.checked)} className="mt-1 w-5 h-5 accent-emerald-700 shrink-0" />
                <span>Also email me when a bank changes the rules on my cards (optional)</span>
              </label>
              {formError && <p role="alert" className="text-sm text-red-700">{formError}</p>}
              <button type="submit" className="min-h-[48px] px-6 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white text-base font-semibold cursor-pointer shadow-sm">
                Save my card plan (free)
              </button>
            </form>
          ) : (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
                <div>
                  <div className="text-sm text-slate-600">Saved for {leadProfile?.email}</div>
                  <h2 className="font-display text-lg font-bold text-slate-900">Your cards ({savedCards.length})</h2>
                </div>
                <button type="button" onClick={handleDeleteAllData} className="min-h-[44px] px-4 rounded-full border border-red-300 text-red-700 hover:bg-red-50 text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer self-start">
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                  <span>Delete my data</span>
                </button>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <label htmlFor="add-card" className="sr-only">Add a card you hold</label>
                <select id="add-card" value={selectedToAdd} onChange={(e) => setSelectedToAdd(e.target.value)} className="flex-1 min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-base text-slate-900 bg-white focus:outline-none focus:border-emerald-600">
                  <option value="">Add a card you hold…</option>
                  {cardsCatalogue.map((card) => (
                    <option key={card.id} value={card.id}>{card.bank} — {card.name}</option>
                  ))}
                </select>
                <button type="button" onClick={handleAddCard} disabled={!selectedToAdd} className="min-h-[44px] px-5 rounded-full bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0">
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Add card</span>
                </button>
              </div>

              {savedCards.length === 0 ? (
                <p className="text-sm text-slate-600 py-3">No cards saved yet. Add one above or save your plan from the calculator.</p>
              ) : (
                <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {savedCards.map((card) => (
                    <li key={card.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex items-start justify-between gap-3">
                      <div>
                        <div className="text-xs text-slate-600">{card.bank} · {card.network}</div>
                        <div className="font-semibold text-sm text-slate-900 mt-0.5">{card.name}</div>
                      </div>
                      <button type="button" onClick={() => handleRemoveCard(card.id)} className="min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-500 hover:text-red-600 cursor-pointer" aria-label={`Remove ${card.name}`}>
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              <div className="pt-2 flex flex-wrap items-center gap-2 text-sm text-slate-600">
                <Shield className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                <span>No card numbers, CVV or bank passwords are stored.</span>
              </div>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="sgx-glass rounded-2xl p-6">
            <h3 className="font-display text-lg font-bold text-slate-900">What your saved cards earn vs the best cards</h3>
            {savedCardsNet === null ? (
              <p className="mt-2 text-sm text-slate-600">
                Save or add the cards you hold to see this, worked out from your calculator spends.
              </p>
            ) : (
              <div className="mt-4 space-y-2 font-mono text-sm tabular-nums">
                <div className="flex justify-between"><span>Your saved cards keep</span><span>{formatINR(savedCardsNet)} a year</span></div>
                <div className="flex justify-between"><span>Best cards for you keep</span><span>{formatINR(result.netAnnualGain)} a year</span></div>
                <div className="flex justify-between font-bold text-red-700"><span>You miss</span><span>{formatINR(Math.max(0, result.netAnnualGain - savedCardsNet))} a year</span></div>
              </div>
            )}
          </div>

          <div className="sgx-glass rounded-2xl p-6">
            <div className="text-xs font-medium text-slate-600 inline-flex items-center gap-1.5">
              <Bell className="w-3.5 h-3.5 text-amber-600" aria-hidden="true" />
              <span>Example alert (illustrative)</span>
            </div>
            <h3 className="font-display text-lg font-bold text-slate-900">When a bank cuts rewards, you&apos;ll see this</h3>
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-xs font-medium text-slate-600 mb-1">Before</div>
                <p className="text-slate-700">5% back on partner stores, paid as statement credit.</p>
              </div>
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200">
                <div className="text-xs font-medium text-amber-800 mb-1">After</div>
                <p className="text-amber-950">Utility bills and wallet loads no longer count towards the fee waiver.</p>
              </div>
            </div>
            <p className="mt-3 text-sm text-slate-600">Plus what it means for you in rupees, and which card to switch to.</p>
          </div>
        </div>

        <div id="waitlist" className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <WaitlistForm
            list="pro_alerts"
            title="Pro alerts: launching soon"
            desc="Get told the day your bank cuts rewards, with the rupee impact on your spends."
          />
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm text-slate-700"><Users className="w-4 h-4 text-emerald-700" aria-hidden="true" />For households</div>
            <WaitlistForm
              list="family_circle"
              title="Family Circle: coming soon"
              desc="One card plan for the whole household, so every family member uses the right card."
            />
          </div>
        </div>
      </div>
    </section>
  );
}
