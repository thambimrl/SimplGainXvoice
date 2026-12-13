import { useMemo, useState } from 'react';
import { Check, CreditCard, Search, X } from 'lucide-react';
import type { CreditCardRuleProfile } from '../types/simplgainx';
import { type CardStatusFilter, searchCardsCatalogue } from '../utils/cardSearch';
import { formatINR } from '../utils/format';

interface ExistingCardSelectorProps {
  cardsCatalogue: CreditCardRuleProfile[];
  selectedCardIds: string[];
  onChangeSelectedIds: (ids: string[]) => void;
  compact?: boolean;
}

export function ExistingCardSelector({
  cardsCatalogue,
  selectedCardIds,
  onChangeSelectedIds,
  compact = false,
}: ExistingCardSelectorProps) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<CardStatusFilter>('all');

  const selectedCards = useMemo(
    () => cardsCatalogue.filter((c) => selectedCardIds.includes(c.id)),
    [cardsCatalogue, selectedCardIds]
  );

  const legacyCount = useMemo(
    () => cardsCatalogue.filter((c) => c.isActiveForNewApplicants === false).length,
    [cardsCatalogue]
  );

  const filteredCards = useMemo(() => {
    const matched = searchCardsCatalogue(cardsCatalogue, query, statusFilter, false);
    if (!query.trim() && statusFilter === 'all') {
      return matched.slice(0, compact ? 24 : 36);
    }
    return matched.slice(0, 50);
  }, [cardsCatalogue, query, statusFilter, compact]);

  const toggleCard = (cardId: string) => {
    if (selectedCardIds.includes(cardId)) {
      onChangeSelectedIds(selectedCardIds.filter((id) => id !== cardId));
      return;
    }
    if (selectedCardIds.length >= 3) {
      onChangeSelectedIds([...selectedCardIds.slice(1), cardId]);
      return;
    }
    onChangeSelectedIds([...selectedCardIds, cardId]);
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <CreditCard className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
          <span className="text-xs sm:text-sm font-semibold text-slate-900">
            Pick your current credit card(s) — includes discontinued cards still active for old
            holders (up to 3)
          </span>
        </div>
        <span className="text-xs font-mono font-semibold text-emerald-700 shrink-0 tabular-nums">
          {selectedCardIds.length}/3 selected
        </span>
      </div>

      {selectedCards.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {selectedCards.map((card) => (
            <button
              key={card.id}
              type="button"
              onClick={() => toggleCard(card.id)}
              className="min-h-[44px] pl-3 pr-2.5 py-1.5 rounded-lg bg-emerald-50 border border-emerald-600/40 text-xs font-semibold text-emerald-900 inline-flex items-center gap-2 cursor-pointer hover:bg-emerald-100 transition-colors text-left"
            >
              <span>{card.name}</span>
              <X className="w-3.5 h-3.5 text-emerald-700 shrink-0" aria-hidden="true" />
            </button>
          ))}
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            id="existing-card-search"
            type="search"
            aria-label="Search for the card you hold"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search your card (e.g. Millennia, Regalia, Amazon Pay)"
            className="w-full min-h-[44px] pl-9 pr-3 py-2 rounded-xl bg-white border border-slate-300 text-xs sm:text-sm text-slate-900 placeholder:text-slate-500 focus:outline-none focus:border-emerald-600"
          />
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setStatusFilter('all')}
            className={`min-h-[44px] px-3 py-1.5 rounded-xl text-xs font-medium border cursor-pointer transition-colors ${
              statusFilter === 'all'
                ? 'bg-emerald-700 border-emerald-700 text-white'
                : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
            }`}
          >
            All ({cardsCatalogue.length})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter('legacy')}
            className={`min-h-[44px] px-3 py-1.5 rounded-xl text-xs font-medium border cursor-pointer transition-colors ${
              statusFilter === 'legacy'
                ? 'bg-amber-600 border-amber-600 text-white'
                : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
            }`}
          >
            Legacy / Discontinued ({legacyCount})
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-64 overflow-y-auto pr-1">
        {filteredCards.map((card) => {
          const isSelected = selectedCardIds.includes(card.id);
          const isLegacy = card.isActiveForNewApplicants === false;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => toggleCard(card.id)}
              className={`min-h-[54px] px-3.5 py-2.5 rounded-lg border text-left transition-colors cursor-pointer flex items-start justify-between gap-2.5 ${
                isSelected
                  ? 'border-emerald-600 bg-emerald-50 text-slate-900'
                  : 'border-slate-200 bg-white hover:border-slate-400 text-slate-800'
              }`}
            >
              <div className="min-w-0">
                <div className="text-xs sm:text-[13px] font-semibold leading-snug text-slate-900">
                  {card.name}
                </div>
                <div className="text-xs text-slate-500 mt-0.5 leading-snug">
                  {card.bank} · <span className="text-slate-700 font-medium">{card.network}</span> ·{' '}
                  {card.annualFee === 0 ? '₹0 fee' : `${formatINR(card.annualFee)}/yr`}
                  {isLegacy && (
                    <span className="text-amber-700 font-medium">
                      {' '}
                      · Discontinued (valid for old holders)
                    </span>
                  )}
                </div>
              </div>
              {isSelected && (
                <Check className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
              )}
            </button>
          );
        })}
        {filteredCards.length === 0 && (
          <div className="col-span-full py-4 text-xs text-slate-500 text-center">
            No matching cards found for &ldquo;{query}&rdquo;. Try bank name (HDFC, PNB, SBI) or
            tap Legacy / Discontinued ({legacyCount}).
          </div>
        )}
      </div>
    </div>
  );
}
