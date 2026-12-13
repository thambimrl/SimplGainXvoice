import { useState } from 'react';
import { ChevronDown, ExternalLink, FileCheck2 } from 'lucide-react';
import type { CreditCardRuleProfile } from '../types/simplgainx';
import { AFFILIATES_LIVE } from '../config/company';
import { formatINR, trackEvent } from '../utils/format';

/** Guided apply path (audit §0 P0): eligibility, documents, then the bank's own page. */
export function ApplyGuide({ card, compact = false }: { card: CreditCardRuleProfile; compact?: boolean }) {
  const [open, setOpen] = useState(!compact);
  const applyUrl = card.sourceUrl || card.mitcUrl;
  const closed = card.isActiveForNewApplicants === false;

  if (closed) {
    return (
      <p className="text-sm text-slate-600">
        This card is no longer issued to new applicants. Keep using it if you already hold it.
      </p>
    );
  }

  return (
    <div className="rounded-xl border border-emerald-600/30 bg-white">
      <div className="p-3.5 flex flex-col gap-2">
        {applyUrl && (
          <a
            href={applyUrl}
            target="_blank"
            rel="noreferrer"
            onClick={() => trackEvent('apply_clicked', { cardId: card.id })}
            className={`w-full min-h-[48px] px-5 rounded-full font-semibold text-sm inline-flex items-center justify-center gap-2 ${
              compact
                ? 'border-2 border-emerald-700 text-emerald-800 bg-white hover:bg-emerald-50'
                : 'bg-emerald-700 hover:bg-emerald-800 text-white'
            }`}
          >
            <span>Check eligibility &amp; apply</span>
            <ExternalLink className="w-4 h-4" aria-hidden="true" />
            <span className="sr-only">(opens the bank&apos;s website)</span>
          </a>
        )}
        <p className="text-xs text-slate-600">
          Takes about 5 minutes on {card.bank}&apos;s own site.
          {AFFILIATES_LIVE ? '' : ' We earn no commission on this link.'} No credit check on SimplGainX.
          Apply for one card at a time to protect your CIBIL score.
        </p>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="min-h-[44px] inline-flex items-center justify-between gap-2 text-sm font-semibold text-slate-800 cursor-pointer"
        >
          <span className="inline-flex items-center gap-2">
            <FileCheck2 className="w-4 h-4 text-emerald-700" aria-hidden="true" />
            Documents to keep ready
          </span>
          <ChevronDown className={`w-4 h-4 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
        </button>
        {open && (
          <div className="text-sm text-slate-700 space-y-2">
            <p className="text-sm">
              <strong>Who can apply:</strong>{' '}
              {card.eligibilitySummary ?? `Published minimum income ${formatINR(card.minMonthlySalary)} a month.`}
            </p>
            <ul className="list-disc pl-5 space-y-1">
              <li className="text-sm">PAN card</li>
              <li className="text-sm">Aadhaar or another address proof</li>
              <li className="text-sm">Last 3 months&apos; salary slips, or your latest ITR if self-employed</li>
              <li className="text-sm">Recent bank statement (some banks ask)</li>
            </ul>
            <p className="text-xs text-slate-600">
              Applying adds one enquiry to your credit report. Apply for one card at a time.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
