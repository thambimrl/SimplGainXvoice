import { useState } from 'react';
import { Bot, RefreshCw, Send, ShieldAlert, ShieldCheck, User } from 'lucide-react';
import type { AdvisorMessage, UserSpendProfile } from '../types/simplgainx';
import { trackEvent } from '../utils/format';
import { SourceCitation } from './SourceCitation';

interface AdvisorChatProps {
  profile: UserSpendProfile;
}

const SUGGESTED_PROMPTS = [
  'I spend 8k on Amazon and 12k on UPI, what should I use?',
  'Which card is best for a ₹55,000 Dell laptop on Amazon?',
  'I sometimes carry a ₹20,000 balance — which reward card should I get?',
  'Why does HDFC Millennia lose to SBI Cashback for ₹15,000/mo online shopping?',
];

function cleanAdvisorError(raw: string): string {
  if (raw.includes('503') || raw.includes('UNAVAILABLE') || raw.includes('high demand')) {
    return 'AI Advisor is temporarily busy due to high demand. Please tap Retry in a few seconds, or check Loss Calculator / Ask Before Pay for instant verified answers.';
  }
  return raw;
}

export function AdvisorChat({ profile }: AdvisorChatProps) {
  const [messages, setMessages] = useState<AdvisorMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        'Ask me any card or spending question in plain English. I never guess reward numbers — I call our deterministic rules engine and cite the exact bank MITC clause behind every rupee.',
      timestamp: 'Ready',
    },
  ]);
  const [input, setInput] = useState('');
  const [lastSubmittedPrompt, setLastSubmittedPrompt] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sendMessage = async (text: string, isRetry = false) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    trackEvent('advisor_message_sent', { length: trimmed.length });
    setError(null);
    setLastSubmittedPrompt(trimmed);

    if (!isRetry) {
      const userMsg: AdvisorMessage = {
        id: `u_${Date.now()}`,
        role: 'user',
        content: trimmed,
        timestamp: 'Just now',
      };
      setMessages((prev) => [...prev, userMsg]);
      setInput('');
    }
    setLoading(true);

    try {
      const res = await fetch('/api/advisor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: trimmed, profile }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(cleanAdvisorError(data.error || 'Advisor request failed'));
      }

      const assistantMsg: AdvisorMessage = {
        id: `a_${Date.now()}`,
        role: 'assistant',
        content: data.reply,
        citations: data.citations ?? [],
        toolUsed: data.toolUsed ?? undefined,
        timestamp: 'Verified',
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      const raw = err instanceof Error ? err.message : 'Unable to reach Advisor service';
      setError(cleanAdvisorError(raw));
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="py-8 sm:py-12 pb-28 sm:pb-16">
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        <div className="mb-5">
          <p className="text-xs font-mono font-semibold text-emerald-700 mb-1 uppercase tracking-wider">
            Ask our advisor
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900">
            Have a question about cards?
          </h1>
          <p className="mt-2 text-sm sm:text-base text-slate-600">
            Ask in plain words. Every rupee in the answer comes from our calculator, never guessed
            by AI. We use the amounts you type, and say when we assume anything.
          </p>
        </div>

        {/* Highlighted Red Safety & Privacy Guardrail Strip */}
        <div className="mb-5 p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 flex items-start sm:items-center gap-3">
          <ShieldAlert className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
          <div className="text-sm leading-snug">
            Never type card numbers, CVV or OTP here. Answers are not investment advice and assume
            you pay the full bill each month.
          </div>
        </div>

        {/* Suggested Prompts */}
        <div className="mb-5">
          <div className="text-xs font-medium text-slate-500 mb-2">Tap a question to test:</div>
          <div className="flex flex-wrap gap-2">
            {SUGGESTED_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => sendMessage(prompt)}
                disabled={loading}
                className="min-h-[44px] px-3.5 py-2 rounded-full border border-slate-200 bg-white hover:border-emerald-500 hover:bg-emerald-50 hover:text-emerald-800 text-xs font-medium text-slate-700 text-left cursor-pointer transition-colors disabled:opacity-50"
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>

        {/* Chat Container */}
        <div className="sgx-glass-emerald rounded-2xl overflow-hidden flex flex-col">
          <div className="p-5 sm:p-6 space-y-5 max-h-[520px] overflow-y-auto bg-white">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex items-start gap-3 ${
                  msg.role === 'user' ? 'justify-end' : 'justify-start'
                }`}
              >
                {msg.role === 'assistant' && (
                  <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
                    <Bot className="w-4 h-4" aria-hidden="true" />
                  </div>
                )}

                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-emerald-700 text-white font-medium shadow-sm'
                      : 'bg-slate-50 border border-slate-200 text-slate-800'
                  }`}
                >
                  {msg.toolUsed && (
                    <div className="mb-2 text-xs font-mono text-emerald-700 inline-flex items-center gap-1 font-medium">
                      <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Verified via engine tool: {msg.toolUsed}</span>
                    </div>
                  )}

                  <div className="whitespace-pre-wrap">{msg.content}</div>

                  {msg.citations && msg.citations.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-slate-200 space-y-2">
                      <div className="text-xs font-medium text-slate-500">
                        Cited bank clauses:
                      </div>
                      {msg.citations.map((cit, i) => (
                        <SourceCitation key={`${cit.cardName}_${i}`} citation={cit} />
                      ))}
                    </div>
                  )}
                </div>

                {msg.role === 'user' && (
                  <div className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0 mt-0.5">
                    <User className="w-4 h-4" aria-hidden="true" />
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className="flex items-center gap-3 text-xs text-slate-600">
                <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
                  <Bot className="w-4 h-4" aria-hidden="true" />
                </div>
                <span>Calling deterministic rules engine &amp; verifying clauses...</span>
              </div>
            )}
          </div>

          {error && (
            <div className="mx-5 mb-4 p-3.5 rounded-xl bg-red-50 border border-red-300 text-xs text-red-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2">
                <ShieldAlert className="w-4 h-4 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
                <span className="font-medium">{error}</span>
              </div>
              {lastSubmittedPrompt && (
                <button
                  type="button"
                  onClick={() => sendMessage(lastSubmittedPrompt, true)}
                  disabled={loading}
                  className="min-h-[44px] px-3.5 py-1.5 rounded-full bg-red-600 hover:bg-red-700 text-white font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0 self-start sm:self-center"
                >
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Retry</span>
                </button>
              )}
            </div>
          )}

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className="p-4 border-t border-slate-200 bg-slate-50 flex items-center gap-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about spends, store purchases, or card clauses..."
              className="flex-1 min-h-[44px] px-4 py-2 rounded-full border border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-500 focus:outline-none focus:border-emerald-600"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="min-h-[44px] px-5 py-2.5 rounded-full bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-sm font-bold inline-flex items-center gap-2 cursor-pointer transition-colors shadow-sm"
            >
              <span>Ask</span>
              <Send className="w-4 h-4" aria-hidden="true" />
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
