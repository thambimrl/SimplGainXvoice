import { useState } from 'react';
import { ChevronDown, FileCheck2 } from 'lucide-react';
import type { SourceCitationInfo } from '../types/simplgainx';

interface SourceCitationProps {
  citation: SourceCitationInfo;
  expandable?: boolean;
}

export function SourceCitation({ citation, expandable = true }: SourceCitationProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className="text-xs text-slate-600">
      <button
        type="button"
        onClick={() => expandable && setOpen((prev) => !prev)}
        className={`inline-flex items-center gap-1.5 font-mono text-left transition-colors ${
          expandable ? 'hover:text-emerald-700 cursor-pointer' : 'cursor-default'
        }`}
        aria-expanded={expandable ? open : undefined}
      >
        <FileCheck2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" aria-hidden="true" />
        <span className="truncate max-w-full">
          {citation.bank} · {citation.clauseRef} · {citation.termsDate}
        </span>
        {expandable && (
          <ChevronDown
            className={`w-3.5 h-3.5 text-slate-400 transition-transform ${
              open ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        )}
      </button>

      {expandable && open && (
        <div className="mt-2 p-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 leading-relaxed">
          <div className="font-semibold text-slate-900 mb-0.5">
            {citation.cardName} — {citation.clauseRef}
          </div>
          <p>{citation.summary}</p>
        </div>
      )}
    </div>
  );
}
