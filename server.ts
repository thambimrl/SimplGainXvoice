import fs from 'node:fs';
import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type {
  ExtractedMitcRuleDraft,
  UserSpendProfile,
  WalletCardEntry,
  WalletState,
} from './src/types/simplgainx.ts';
import {
  calculateRecommendation,
  evaluateAskBeforePay,
  evaluateSingleCard,
} from './server/engine/calculator.ts';
import {
  getVerifiedCardCatalogue,
  SAMPLE_MITC_DOCUMENTS,
} from './server/engine/rulesCatalogue.ts';
import { loadCardsDatabase, runCollectorCrawl } from './server/skills/cardCollector.ts';
import { runAdvisorAgent } from './server/agents/advisorAgent.ts';
import { extractRulesFromMitc } from './server/agents/mitcExtractorAgent.ts';
import { attachVoiceGateway, LIVE_MODEL } from './server/voice/voiceAgent.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
app.use(express.json({ limit: '10mb' }));

// In-memory store for demo session wallets, extracted rule drafts, and error reports
const walletStore = new Map<string, WalletState>();
const ruleDraftStore = new Map<string, ExtractedMitcRuleDraft>();
const errorReports: Array<{ id: string; context: string; note: string; createdAt: string }> = [];

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'simplgainx', geminiConfigured: Boolean(process.env.GEMINI_API_KEY), voice: { path: '/api/voice', model: LIVE_MODEL } });
});

app.get('/api/cards', (_req, res) => {
  res.json({
    cards: getVerifiedCardCatalogue(),
    sampleMitcDocuments: SAMPLE_MITC_DOCUMENTS,
  });
});

app.get('/api/cards/database', async (_req, res) => {
  try {
    const db = await loadCardsDatabase();
    res.json(db);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to load cards database';
    res.status(500).json({ error: message });
  }
});

app.post('/api/admin/crawl', async (req, res) => {
  try {
    const { urls } = req.body as { urls?: string[] };
    const crawlSummary = await runCollectorCrawl(urls);
    res.json(crawlSummary);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Crawler failed';
    res.status(500).json({ error: message });
  }
});

app.post('/api/calculate', (req, res) => {
  try {
    const profile = req.body as UserSpendProfile;
    const result = calculateRecommendation(profile);
    res.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to calculate recommendation';
    res.status(400).json({ error: message });
  }
});

app.post('/api/card-estimate', (req, res) => {
  try {
    const { cardId, profile } = req.body as { cardId?: string; profile?: UserSpendProfile };
    if (!cardId || !profile) {
      res.status(400).json({ error: 'cardId and profile are required.' });
      return;
    }
    const result = evaluateSingleCard(cardId, profile);
    if (!result) {
      res.status(404).json({ error: 'Card not found.' });
      return;
    }
    res.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to estimate card';
    res.status(400).json({ error: message });
  }
});

// "Plans worked out" counter, stored in a local JSON file (owner decision, 23 Nov).
// NOTE: on Cloud Run the container filesystem resets on every deploy/restart, so the count
// starts again from zero there. Point STATS_FILE at a mounted volume, or move to Firestore, to keep it.
const STATS_FILE = process.env.STATS_FILE || path.join(process.cwd(), 'data', 'stats.json');
type StatsFile = { totalPlans: number; byMonth: Record<string, number> };
function readStats(): StatsFile {
  try {
    const raw = JSON.parse(fs.readFileSync(STATS_FILE, 'utf-8')) as Partial<StatsFile>;
    return { totalPlans: Number(raw.totalPlans) || 0, byMonth: raw.byMonth ?? {} };
  } catch {
    return { totalPlans: 0, byMonth: {} };
  }
}
function writeStats(stats: StatsFile) {
  try {
    fs.mkdirSync(path.dirname(STATS_FILE), { recursive: true });
    const tmp = `${STATS_FILE}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(stats, null, 2));
    fs.renameSync(tmp, STATS_FILE);
  } catch (err) {
    console.error('Could not write stats file', err);
  }
}
const monthKey = () => new Date().toISOString().slice(0, 7);
let statsCache = readStats();

app.get('/api/stats', (_req, res) => {
  res.json({ totalPlans: statsCache.totalPlans, plansThisMonth: statsCache.byMonth[monthKey()] ?? 0 });
});
// Counted once per browser session by the client, after the first plan is shown.
app.post('/api/stats/plan', (_req, res) => {
  const key = monthKey();
  statsCache = {
    totalPlans: statsCache.totalPlans + 1,
    byMonth: { ...statsCache.byMonth, [key]: (statsCache.byMonth[key] ?? 0) + 1 },
  };
  writeStats(statsCache);
  res.json({ ok: true });
});

// Waitlists for features that are not live yet (Pro alerts, Family Circle).
// TODO(owner): persist to a real datastore (e.g. Firestore) before launch — this store resets on restart.
const waitlistStore: Array<{ list: string; email: string; createdAt: string }> = [];
app.post('/api/waitlist', (req, res) => {
  const { list, email, consent } = req.body as { list?: string; email?: string; consent?: boolean };
  if (!list || !['pro_alerts', 'family_circle'].includes(list)) {
    res.status(400).json({ error: 'Unknown waitlist.' });
    return;
  }
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }
  if (consent !== true) {
    res.status(400).json({ error: 'Please tick the consent box so we can email you.' });
    return;
  }
  if (!waitlistStore.some((w) => w.list === list && w.email === email)) {
    waitlistStore.push({ list, email, createdAt: new Date().toISOString() });
  }
  res.json({ ok: true });
});

app.post('/api/ask-before-pay', (req, res) => {
  try {
    const { merchantQuery, amount } = req.body as { merchantQuery?: string; amount?: number };
    if (!merchantQuery || typeof amount !== 'number' || amount <= 0) {
      res.status(400).json({ error: 'Please enter a store name and a valid spend amount.' });
      return;
    }
    const result = evaluateAskBeforePay(merchantQuery, amount);
    res.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to evaluate transaction';
    res.status(400).json({ error: message });
  }
});

app.post('/api/advisor', async (req, res) => {
  try {
    const { message, profile } = req.body as {
      message?: string;
      profile?: Partial<UserSpendProfile>;
    };
    if (!message || !message.trim()) {
      res.status(400).json({ error: 'Please enter a question for the Advisor.' });
      return;
    }
    const response = await runAdvisorAgent(message.trim(), profile);
    const cleanReply = String(response.reply ?? '')
      .replace(/\*\*/g, '')
      .replace(/^#{1,6}\s*/gm, '')
      .replace(/^(\s*)[*-]\s+/gm, (_m, sp: string) => (sp.length >= 2 ? '   \u2013 ' : '\u2022 '));
    res.json({ ...response, reply: cleanReply });
  } catch (err) {
    const raw = err instanceof Error ? err.message : 'Unable to reach AI Advisor right now.';
    let cleanMessage = raw;
    if (raw.includes('503') || raw.includes('UNAVAILABLE') || raw.includes('high demand')) {
      cleanMessage =
        'AI Advisor is experiencing temporary high demand. Please retry in a few seconds or use the Calculator / Ask Before Pay tabs for instant results.';
    }
    res.status(503).json({ error: cleanMessage });
  }
});

app.post('/api/admin/extract-mitc', async (req, res) => {
  try {
    const { rawText, fileBase64, mimeType } = req.body as {
      rawText?: string;
      fileBase64?: string;
      mimeType?: string;
    };
    if (!rawText && !fileBase64) {
      res.status(400).json({ error: 'Provide MITC text or upload a bank terms document.' });
      return;
    }
    const drafts = await extractRulesFromMitc({ rawText, fileBase64, mimeType });
    for (const d of drafts) {
      ruleDraftStore.set(d.id, d);
    }
    res.json({ drafts });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to extract MITC rules';
    res.status(500).json({ error: message });
  }
});

app.post('/api/admin/approve-rule', (req, res) => {
  const { draftId, approverName } = req.body as { draftId?: string; approverName?: string };
  if (!draftId || !approverName || approverName.trim().length < 2) {
    res.status(400).json({ error: 'Maker-checker rule requires a named approver.' });
    return;
  }
  const existing = ruleDraftStore.get(draftId);
  if (!existing) {
    res.status(404).json({ error: 'Rule draft not found.' });
    return;
  }
  const updated: ExtractedMitcRuleDraft = {
    ...existing,
    status: 'approved',
    approvedBy: approverName.trim(),
    approvedAt: new Date().toISOString(),
  };
  ruleDraftStore.set(draftId, updated);
  res.json({ draft: updated });
});

app.get('/api/wallet/:userId', (req, res) => {
  const wallet = walletStore.get(req.params.userId);
  if (!wallet) {
    res.json({
      userId: req.params.userId,
      userName: '',
      userEmail: '',
      signedIn: false,
      cards: [],
      consentGiven: false,
      alertsOptIn: false,
    } satisfies WalletState);
    return;
  }
  res.json(wallet);
});

app.post('/api/wallet', (req, res) => {
  const payload = req.body as {
    userId: string;
    userName: string;
    userEmail: string;
    cards: WalletCardEntry[];
    consentGiven: boolean;
    alertsOptIn: boolean;
  };
  if (!payload.userId) {
    res.status(400).json({ error: 'Missing userId' });
    return;
  }
  const saved: WalletState = {
    userId: payload.userId,
    userName: payload.userName || '',
    userEmail: payload.userEmail || '',
    signedIn: true,
    cards: payload.cards ?? [],
    consentGiven: Boolean(payload.consentGiven),
    alertsOptIn: Boolean(payload.alertsOptIn),
  };
  walletStore.set(payload.userId, saved);
  res.json(saved);
});

app.delete('/api/wallet/:userId', (req, res) => {
  walletStore.delete(req.params.userId);
  res.json({ deleted: true, message: 'All saved wallet and preference data removed under DPDP.' });
});

app.post('/api/report-error', (req, res) => {
  const { context, note } = req.body as { context?: string; note?: string };
  if (!note || !note.trim()) {
    res.status(400).json({ error: 'Please describe the error so our team can fix it within 24 hours.' });
    return;
  }
  const ticket = {
    id: `ERR-${Math.floor(1000 + Math.random() * 9000)}`,
    context: context || 'General',
    note: note.trim(),
    createdAt: new Date().toISOString(),
  };
  errorReports.push(ticket);
  res.json({ ticket, sla: 'Reviewed and corrected within 24 hours.' });
});

async function startServer() {
  const port = Number(process.env.PORT || 3000);

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    // Only real app routes get the SPA shell; anything else is a true 404.
    const APP_ROUTE = /^\/(|ask-before-you-pay|why-simplgainx|advisor|wallet|learn|cards|cards\/[a-z0-9-]+|how-we-rank|how-it-works|about|contact|privacy|terms|grievance|admin)\/?$/;
    app.get('*', (req, res) => {
      if (APP_ROUTE.test(req.path)) {
        res.sendFile(path.join(distPath, 'index.html'));
      } else {
        res.status(404).sendFile(path.join(distPath, '404.html'));
      }
    });
  }

  const httpServer = app.listen(port, '0.0.0.0', () => {
    console.log(`SimplGainX server running on http://0.0.0.0:${port}`);
  });
  // Gemini Live voice agent: browser mic <-> /api/voice WebSocket <-> Gemini Live (tools run on our engine)
  attachVoiceGateway(httpServer);
  console.log(`Voice agent ready at ws://0.0.0.0:${port}/api/voice (model ${LIVE_MODEL})`);
}

startServer();
