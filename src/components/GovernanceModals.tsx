import { useState } from 'react';
import { CheckCircle2, Scale, X } from 'lucide-react';

interface HowWeRankModalProps {
  open: boolean;
  onClose: () => void;
}

export function HowWeRankModal({ open, onClose }: HowWeRankModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rank-modal-title"
    >
      <div className="sgx-glass-emerald rounded-2xl max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto text-slate-900">
        <div className="flex items-center justify-between gap-4 mb-4">
          <div className="flex items-center gap-2">
            <Scale className="w-5 h-5 text-emerald-700" aria-hidden="true" />
            <h3 id="rank-modal-title" className="font-display text-lg font-bold text-slate-900">
              How we rank cards
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[40px] flex items-center justify-center rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-900 cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4 text-sm text-slate-600 leading-relaxed">
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 font-mono text-xs text-emerald-800">
            You keep = rewards earned − fees actually charged
            <br />
            You miss = what the best cards keep − what you keep today
          </div>
          <ul className="space-y-2 list-disc pl-5">
            <li>
              <strong className="text-slate-900">Zero commission weight:</strong> Bank payouts or affiliate
              rates are never an input to the ranking engine.
            </li>
            <li>
              <strong className="text-slate-900">Caps &amp; exclusions enforced:</strong> Monthly reward
              caps, fuel surcharge caps, and rent/wallet exclusions from bank MITC PDFs are enforced
              in TypeScript code.
            </li>
            <li>
              <strong className="text-slate-900">Waived fees are not income:</strong> a waived fee is
              simply ₹0 charged. Lounge access is shown separately, only if you travel ₹5,000+ a month
              and fly, and is never added to your rupee total.
            </li>
            <li>
              <strong className="text-slate-900">Safety first:</strong> if you carry a balance or pay
              only the minimum, we stop recommending reward cards, because interest would outweigh
              the rewards.
            </li>
          </ul>
          <a href="/how-we-rank" className="min-h-[44px] inline-flex items-center font-semibold text-emerald-700 underline">
            Read the full method →
          </a>
        </div>
      </div>
    </div>
  );
}

interface ReportErrorModalProps {
  open: boolean;
  context: string;
  onClose: () => void;
}

export function ReportErrorModal({ open, context, onClose }: ReportErrorModalProps) {
  const [note, setNote] = useState('');
  const [submittedId, setSubmittedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!note.trim()) return;
    setLoading(true);
    try {
      const res = await fetch('/api/report-error', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ context, note }),
      });
      const data = await res.json();
      setSubmittedId(data.ticket?.id ?? 'ERR-LOGGED');
      setNote('');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-modal-title"
    >
      <div className="sgx-glass-emerald rounded-2xl max-w-md w-full p-6 text-slate-900">
        <div className="flex items-center justify-between gap-4 mb-4">
          <h3 id="report-modal-title" className="font-display text-lg font-bold text-slate-900">
            Report a Rule or Maths Error
          </h3>
          <button
            type="button"
            onClick={() => {
              setSubmittedId(null);
              onClose();
            }}
            className="min-h-[44px] min-w-[40px] flex items-center justify-center rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-900 cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {submittedId ? (
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-900 space-y-2">
            <div className="flex items-center gap-2 font-semibold text-emerald-700">
              <CheckCircle2 className="w-4 h-4" />
              <span>Ticket {submittedId} logged</span>
            </div>
            <p className="text-xs text-slate-600">
              Our banking rules team reviews and corrects verified errors within 24 hours.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <p className="text-xs text-slate-600">
              Spotted an outdated cap, changed MITC clause, or calculation issue on{' '}
              <strong className="text-slate-900">{context}</strong>? Tell us below (24h fix SLA).
            </p>
            <textarea
              rows={4}
              required
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. HDFC Millennia Clause 3.1a updated cap or merchant exclusion..."
              className="w-full p-3 rounded-xl border border-slate-300 bg-slate-50 text-sm text-slate-900 placeholder:text-slate-500 focus:outline-none focus:bg-white focus:border-emerald-600"
            />
            <button
              type="submit"
              disabled={loading || !note.trim()}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-sm font-bold cursor-pointer transition-colors"
            >
              {loading ? 'Submitting...' : 'Submit error report'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
