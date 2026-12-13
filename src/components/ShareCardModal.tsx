import { useState } from 'react';
import { Check, Copy, Share2, X } from 'lucide-react';
import { formatINR } from '../utils/format';

interface ShareCardModalProps {
  open: boolean;
  yearlyLoss: number;
  monthlySpend: number;
  onClose: () => void;
}

export function ShareCardModal({
  open,
  yearlyLoss,
  monthlySpend,
  onClose,
}: ShareCardModalProps) {
  const [format, setFormat] = useState<'story' | 'whatsapp'>('story');
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const shareUrl = `${
    typeof window !== 'undefined' ? window.location.origin : 'https://simplgainx.app'
  }/?utm_source=share_card&utm_medium=${format}`;

  const whatsappText = `I just checked SimplGainX — paying ${formatINR(
    monthlySpend
  )}/mo by debit & UPI is losing me ${formatINR(
    yearlyLoss
  )} a year. Check yours in 10 seconds (no login): ${shareUrl}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(whatsappText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'SimplGainX — How much are you losing?',
          text: whatsappText,
          url: shareUrl,
        });
        return;
      } catch {
        // Fallback to copy
      }
    }
    handleCopy();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
    >
      <div className="sgx-glass-emerald rounded-2xl max-w-md w-full p-6 max-h-[92vh] overflow-y-auto text-slate-900">
        <div className="flex items-center justify-between gap-4 mb-4">
          <h3 id="share-modal-title" className="font-display text-lg font-bold text-slate-900">
            Share &amp; challenge a friend
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[40px] flex items-center justify-center rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-900 cursor-pointer"
            aria-label="Close share dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Format Segmented Control */}
        <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 border border-slate-200 rounded-full mb-5">
          <button
            type="button"
            onClick={() => setFormat('story')}
            className={`py-2 px-3 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
              format === 'story' ? 'bg-emerald-700 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Instagram Story (9:16)
          </button>
          <button
            type="button"
            onClick={() => setFormat('whatsapp')}
            className={`py-2 px-3 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
              format === 'whatsapp' ? 'bg-emerald-700 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            WhatsApp Preview
          </button>
        </div>

        {format === 'story' ? (
          /* Keep Signature Dark Metallic Obsidian Instagram Story Card */
          <div className="mx-auto w-64 aspect-[9/16] rounded-2xl bg-gradient-to-br from-[#0f2428] via-[#0a1518] to-[#060c0e] text-white p-6 flex flex-col justify-between border border-emerald-500/35 shadow-xl">
            <div>
              <div className="font-display text-base font-bold tracking-tight">
                Simpl<span className="text-emerald-400">GainX</span>
              </div>
              <div className="text-xs text-slate-400 mt-0.5">Same spends, more gains</div>
            </div>

            <div>
              <p className="text-xs text-slate-300">By paying with debit &amp; UPI, I&apos;m losing</p>
              <div className="font-display text-4xl font-bold text-orange-300 tabular-nums mt-1">
                {formatINR(yearlyLoss)}
              </div>
              <p className="text-sm font-medium text-white mt-0.5">every single year.</p>

              <div className="mt-5 p-3 rounded-xl bg-emerald-500/15 border border-emerald-400/30">
                <p className="text-xs text-emerald-400 font-medium">
                  No sign-up · Takes 10 seconds
                </p>
                <p className="text-xs text-slate-300 mt-0.5">
                  Every rupee verified against Indian bank MITC clauses.
                </p>
              </div>
            </div>

            <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs text-slate-400">
              <span>Check yours today</span>
              <span className="font-mono text-emerald-400">simplgainx.app</span>
            </div>
          </div>
        ) : (
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 text-sm text-slate-800 leading-relaxed">
              <p>{whatsappText}</p>
              <div className="mt-2 text-xs font-medium text-emerald-700 text-right">Just now</div>
            </div>
          </div>
        )}

        <div className="mt-5 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={handleCopy}
            className="min-h-[44px] px-4 py-2.5 rounded-full border border-slate-300 bg-white hover:bg-slate-50 text-sm font-semibold text-slate-800 inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-700" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? 'Copied' : 'Copy text'}</span>
          </button>

          <button
            type="button"
            onClick={handleNativeShare}
            className="min-h-[44px] px-4 py-2.5 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer shadow-sm"
          >
            <Share2 className="w-4 h-4" />
            <span>Send now</span>
          </button>
        </div>
      </div>
    </div>
  );
}
