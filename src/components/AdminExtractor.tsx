import { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Database,
  FileText,
  Globe,
  RefreshCw,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import type { ExtractedMitcRuleDraft } from '../types/simplgainx';
import { formatINR } from '../utils/format';

interface SampleMitc {
  id: string;
  label: string;
  bank: string;
  cardName: string;
  text: string;
}

interface CrawlResultRow {
  url: string;
  status: number | 'ERROR';
  reachable: boolean;
  pageTitle: string | null;
  detectedCardMentions: number;
  mitcLinksFound: string[];
  strategyNote?: string;
  errorMessage?: string;
}

interface AdminExtractorProps {
  sampleDocuments: SampleMitc[];
}

export function AdminExtractor({ sampleDocuments }: AdminExtractorProps) {
  const [rawText, setRawText] = useState(sampleDocuments[0]?.text ?? '');
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);
  const [filePayload, setFilePayload] = useState<{ base64: string; mimeType: string } | null>(null);
  const [drafts, setDrafts] = useState<ExtractedMitcRuleDraft[]>([]);
  const [approverNames, setApproverNames] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Collector Skill state
  const [crawling, setCrawling] = useState(false);
  const [crawlResults, setCrawlResults] = useState<CrawlResultRow[]>([]);
  const [crawlSummary, setCrawlSummary] = useState<{
    crawledAt: string;
    totalCardsInDatabase: number;
  } | null>(null);

  const handleRunCrawl = async () => {
    setCrawling(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/crawl', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Collector crawl failed');
      }
      setCrawlResults(data.results ?? []);
      setCrawlSummary({
        crawledAt: data.crawledAt,
        totalCardsInDatabase: data.totalCardsInDatabase,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Crawler failed');
    } finally {
      setCrawling(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFileName(file.name);
    setError(null);

    if (file.type === 'text/plain' || file.name.endsWith('.txt') || file.name.endsWith('.md')) {
      const reader = new FileReader();
      reader.onload = () => {
        setRawText(String(reader.result ?? ''));
        setFilePayload(null);
      };
      reader.readAsText(file);
    } else {
      const reader = new FileReader();
      reader.onload = () => {
        const resultStr = String(reader.result ?? '');
        const base64 = resultStr.includes(',') ? resultStr.split(',')[1] : resultStr;
        setFilePayload({
          base64,
          mimeType: file.type || 'application/pdf',
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleExtract = async () => {
    if (!rawText.trim() && !filePayload) {
      setError('Paste bank MITC text or upload a bank PDF/TXT file first.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/extract-mitc', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rawText: filePayload ? undefined : rawText,
          fileBase64: filePayload?.base64,
          mimeType: filePayload?.mimeType,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Extraction failed');
      }
      setDrafts(data.drafts ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to extract rules');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (draftId: string) => {
    const name = (approverNames[draftId] ?? '').trim();
    if (name.length < 2) {
      setError('Maker-checker policy: enter a named reviewer before approving.');
      return;
    }
    setError(null);
    try {
      const res = await fetch('/api/admin/approve-rule', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ draftId, approverName: name }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Approval failed');
      }
      setDrafts((prev) =>
        prev.map((d) => (d.id === draftId ? (data.draft as ExtractedMitcRuleDraft) : d))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Approval error');
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0B132B]">
      {/* Dedicated Admin Top Bar */}
      <header className="sticky top-0 z-40 bg-[#0B132B] text-white border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-8">
          <span className="font-display text-lg font-bold tracking-tight whitespace-nowrap shrink-0">
            SimplGainX Admin
          </span>
          <div className="flex items-center gap-4">
            <a
              href="/api/cards/database"
              target="_blank"
              rel="noreferrer"
              className="text-xs font-medium text-emerald-400 hover:text-emerald-300 inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Database className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Cards JSON DB</span>
            </a>
            <a
              href="/"
              className="px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-white inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Customer App</span>
            </a>
          </div>
        </div>
      </header>

      <main className="py-8 sm:py-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
          {/* Section 1: Card Collector Skill (12 Target Bank & Fintech URLs) */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-emerald-700 mb-1">
                  Collector Skill · Internal Admin Route (/admin)
                </p>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0B132B]">
                  Bank Card Collector &amp; MITC Rule Extractor
                </h1>
                <p className="text-sm text-slate-600 mt-1">
                  Crawl official bank &amp; fintech card portals, discover MITC PDF links, and update{' '}
                  <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">
                    cardsDatabase.json
                  </code>
                  . Hidden from customer pages.
                </p>
              </div>

              <button
                type="button"
                onClick={handleRunCrawl}
                disabled={crawling}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer shrink-0"
              >
                <RefreshCw
                  className={`w-4 h-4 ${crawling ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>{crawling ? 'Crawling 12 portals...' : 'Run Collector Crawl'}</span>
              </button>
            </div>

            {crawlSummary && (
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex flex-wrap items-center justify-between gap-2">
                <span>
                  Crawl completed at {new Date(crawlSummary.crawledAt).toLocaleTimeString()} ·{' '}
                  <strong>{crawlSummary.totalCardsInDatabase} verified cards</strong> active in JSON
                  database
                </span>
                <a
                  href="/api/cards/database"
                  target="_blank"
                  rel="noreferrer"
                  className="font-mono underline font-semibold"
                >
                  Open /api/cards/database
                </a>
              </div>
            )}

            {crawlResults.length > 0 && (
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-600">
                      <th className="py-2.5 px-3">Source URL</th>
                      <th className="py-2.5 px-3">HTTP</th>
                      <th className="py-2.5 px-3">Card Mentions</th>
                      <th className="py-2.5 px-3">MITC Links Found</th>
                      <th className="py-2.5 px-3">Title / Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {crawlResults.map((row) => (
                      <tr key={row.url}>
                        <td className="py-2.5 px-3 font-mono text-[11px] text-[#0B132B]">
                          <span className="inline-flex items-center gap-1.5">
                            <Globe className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                            <span>{row.url}</span>
                          </span>
                        </td>
                        <td className="py-2.5 px-3 font-mono">
                          <span
                            className={
                              row.reachable
                                ? 'text-emerald-700 font-semibold'
                                : 'text-amber-700 font-semibold'
                            }
                          >
                            {row.status}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 font-mono tabular-nums">
                          {row.detectedCardMentions}
                        </td>
                        <td className="py-2.5 px-3 font-mono tabular-nums">
                          {row.mitcLinksFound.length}
                        </td>
                        <td className="py-2.5 px-3 text-slate-600 max-w-xs">
                          <div className="truncate font-medium">
                            {row.pageTitle || row.errorMessage || 'Blocked / Timeout'}
                          </div>
                          {row.strategyNote && (
                            <div className="text-[11px] text-slate-500 mt-0.5">{row.strategyNote}</div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Section 2: Gemini MITC Extractor + Maker-Checker Queue */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
            <div>
              <h2 className="font-display text-xl font-bold text-[#0B132B]">
                MITC PDF / Clause Extractor (Maker-Checker)
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-1">
                Gemini converts unstructured bank terms into structured rules with clause citations.
                Approval requires a named reviewer.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                {sampleDocuments.map((doc) => (
                  <button
                    key={doc.id}
                    type="button"
                    onClick={() => {
                      setRawText(doc.text);
                      setFilePayload(null);
                      setSelectedFileName(null);
                    }}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-medium text-[#0B132B] cursor-pointer"
                  >
                    Load: {doc.label}
                  </button>
                ))}
              </div>

              <label className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 hover:border-slate-400 bg-white text-xs font-semibold text-[#0B132B] inline-flex items-center gap-2 cursor-pointer shrink-0">
                <Upload className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                <span>{selectedFileName ? selectedFileName : 'Upload MITC PDF / TXT'}</span>
                <input
                  type="file"
                  accept=".pdf,.txt,.md"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            </div>

            <div>
              <label
                htmlFor="mitc-textarea"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Bank MITC Terms Excerpt{' '}
                {filePayload ? '(PDF file attached for Gemini multimodal parsing)' : ''}
              </label>
              <textarea
                id="mitc-textarea"
                rows={6}
                value={rawText}
                onChange={(e) => {
                  setRawText(e.target.value);
                  setFilePayload(null);
                }}
                className="w-full p-3.5 rounded-xl border border-slate-200 font-mono text-xs text-slate-800 leading-relaxed focus:outline-none focus:border-[#0B132B]"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4">
              <span className="text-xs text-slate-500">
                AI reads clauses · Deterministic code runs math · Named approver verifies
              </span>
              <button
                type="button"
                onClick={handleExtract}
                disabled={loading}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#0B132B] hover:bg-slate-800 disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                <FileText className="w-4 h-4 text-emerald-400" aria-hidden="true" />
                <span>{loading ? 'Extracting clauses with Gemini...' : 'Extract Rules with Gemini'}</span>
              </button>
            </div>
          </div>

          {error && (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-800">
              {error}
            </div>
          )}

          {drafts.length > 0 && (
            <div className="space-y-4">
              <h2 className="font-display text-xl font-bold text-[#0B132B]">
                Extracted Draft Rules ({drafts.length}) — Maker-Checker Queue
              </h2>

              <div className="space-y-3">
                {drafts.map((draft) => (
                  <div
                    key={draft.id}
                    className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5"
                  >
                    <div className="space-y-1.5 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span className="font-semibold text-[#0B132B]">{draft.cardName}</span>
                        <span>·</span>
                        <span>{draft.bank}</span>
                        <span>·</span>
                        <span className="font-mono text-emerald-700">
                          {draft.clauseRef} · {draft.termsDate}
                        </span>
                      </div>

                      <div className="text-sm font-medium text-[#0B132B]">
                        {draft.category}:{' '}
                        <span className="font-mono text-emerald-700 font-bold">
                          {draft.rewardRatePercent}%
                        </span>{' '}
                        {draft.monthlyCapRupees !== null
                          ? `(Cap: ${formatINR(draft.monthlyCapRupees)}/mo)`
                          : '(Uncapped)'}
                        {' · '}
                        Fee {formatINR(draft.annualFee)}
                        {draft.feeWaiverSpend
                          ? ` (Waived at ${formatINR(draft.feeWaiverSpend)}/yr)`
                          : ''}
                      </div>

                      <p className="text-xs text-slate-600">{draft.summary}</p>
                      {draft.exclusions.length > 0 && (
                        <p className="text-[11px] text-slate-500">
                          Exclusions: {draft.exclusions.join(', ')}
                        </p>
                      )}
                    </div>

                    <div className="lg:w-72 shrink-0">
                      {draft.status === 'approved' ? (
                        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center gap-2">
                          <CheckCircle2
                            className="w-4 h-4 text-emerald-700 shrink-0"
                            aria-hidden="true"
                          />
                          <span>
                            Approved by <strong>{draft.approvedBy}</strong>
                          </span>
                        </div>
                      ) : (
                        <div className="flex flex-col gap-2">
                          <input
                            type="text"
                            placeholder="Approver name (e.g. Thambi)"
                            value={approverNames[draft.id] ?? ''}
                            onChange={(e) =>
                              setApproverNames((prev) => ({
                                ...prev,
                                [draft.id]: e.target.value,
                              }))
                            }
                            className="w-full min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 text-xs text-[#0B132B]"
                          />
                          <button
                            type="button"
                            onClick={() => handleApprove(draft.id)}
                            className="w-full min-h-[38px] px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Approve rule</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
