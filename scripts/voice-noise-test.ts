/**
 * Noisy retail-counter voice test for the SimplGainX Gemini Live agent.
 *
 *   npx tsx scripts/voice-noise-test.ts --synth          # create missing test utterances with Gemini TTS
 *   npx tsx scripts/voice-noise-test.ts                  # full run: every case x noise profile x SNR
 *   npx tsx scripts/voice-noise-test.ts --quick          # 4 cases x 1 profile x 3 SNRs (smoke test)
 *
 * Each run mixes a spoken question (tests/voice/utterances/<id>.wav, 16 kHz mono) with shop noise
 * (tests/voice/noise/<profile>.wav) at a target signal-to-noise ratio, streams it in real time to the
 * same Live session the app uses (createVoiceSession), and scores the outcome:
 *   CORRECT  the agent called checkMerchantSpend with the right amount and got the expected card
 *   CLARIFY  the agent asked the user to repeat instead of answering (safe)
 *   WRONG    the agent answered with a wrong amount/card, or spoke a rupee figure without a tool call
 * Results: tests/voice/results/<timestamp>/{results.json, results.csv, summary.md}
 * Your own recordings: drop 16 kHz mono WAVs named <case id>.wav into tests/voice/utterances/ to replace TTS.
 */
import fs from 'node:fs';
import path from 'node:path';
import 'dotenv/config';
import { createGeminiClient } from '../server/agents/geminiClient.ts';
import { evaluateAskBeforePay } from '../server/engine/calculator.ts';
import { createVoiceSession } from '../server/voice/voiceAgent.ts';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const DIR = path.join(ROOT, 'tests', 'voice');
const RATE = 16000;
const args = new Set(process.argv.slice(2));
const QUICK = args.has('--quick');
const DRY = args.has('--dry'); // mix audio + compute expected answers only, no Gemini calls
const TTS_MODEL = process.env.TTS_MODEL || (process.env.USE_VERTEX === '1' ? 'gemini-2.5-flash-tts' : 'gemini-2.5-flash-preview-tts');

interface Case {
  id: string;
  lang: string;
  voice: string;
  text: string;
  expect: { merchant: string; amount: number };
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Retries on quota errors (429 / RESOURCE_EXHAUSTED), waiting as long as the API asks. */
async function withQuotaRetry<T>(label: string, fn: () => Promise<T>, tries = 6): Promise<T> {
  for (let i = 1; ; i++) {
    try {
      return await fn();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (!/429|RESOURCE_EXHAUSTED|quota/i.test(msg) || i >= tries) throw err;
      const m = msg.match(/retry in ([\d.]+)s|"retryDelay":"(\d+)s"/);
      const waitS = Math.ceil(Number(m?.[1] ?? m?.[2] ?? 30)) + 2;
      console.log(`  ${label}: quota limit, waiting ${waitS}s (try ${i}/${tries})`);
      await sleep(waitS * 1000);
    }
  }
}

// ---------- WAV helpers (PCM16 mono) ----------
function readWav(file: string): Float32Array {
  const b = fs.readFileSync(file);
  let off = 12;
  let dataOff = -1;
  let dataLen = 0;
  let rate = RATE;
  while (off < b.length - 8) {
    const id = b.toString('ascii', off, off + 4);
    const size = b.readUInt32LE(off + 4);
    if (id === 'fmt ') rate = b.readUInt32LE(off + 12);
    if (id === 'data') {
      dataOff = off + 8;
      dataLen = size;
      break;
    }
    off += 8 + size + (size % 2);
  }
  if (dataOff < 0) throw new Error(`No data chunk in ${file}`);
  const n = Math.floor(dataLen / 2);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = b.readInt16LE(dataOff + i * 2) / 32768;
  return rate === RATE ? out : resample(out, rate, RATE);
}

function writeWav(file: string, s: Float32Array) {
  const b = Buffer.alloc(44 + s.length * 2);
  b.write('RIFF', 0);
  b.writeUInt32LE(36 + s.length * 2, 4);
  b.write('WAVEfmt ', 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(1, 22);
  b.writeUInt32LE(RATE, 24);
  b.writeUInt32LE(RATE * 2, 28);
  b.writeUInt16LE(2, 32);
  b.writeUInt16LE(16, 34);
  b.write('data', 36);
  b.writeUInt32LE(s.length * 2, 40);
  for (let i = 0; i < s.length; i++) b.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(s[i] * 32767))), 44 + i * 2);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, b);
}

function resample(x: Float32Array, from: number, to: number): Float32Array {
  const n = Math.round((x.length * to) / from);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = (i * from) / to;
    const j = Math.floor(t);
    const f = t - j;
    out[i] = (x[j] ?? 0) * (1 - f) + (x[j + 1] ?? x[j] ?? 0) * f;
  }
  return out;
}

const rms = (x: Float32Array) => Math.sqrt(x.reduce((a, v) => a + v * v, 0) / Math.max(1, x.length));

/** RMS over the loudest 50% of 20 ms frames, so leading/trailing silence doesn't skew the SNR. */
function speechRms(x: Float32Array): number {
  const frame = RATE / 50;
  const levels: number[] = [];
  for (let i = 0; i + frame <= x.length; i += frame) levels.push(rms(x.subarray(i, i + frame)));
  levels.sort((a, b) => b - a);
  const top = levels.slice(0, Math.max(1, Math.floor(levels.length / 2)));
  return Math.sqrt(top.reduce((a, v) => a + v * v, 0) / top.length);
}

/** speech + noise at the target SNR (dB). Noise runs 0.6 s before and 1.6 s after the speech, like a real counter. */
function mix(speech: Float32Array, noise: Float32Array, snrDb: number | null, seed: number): Float32Array {
  const lead = Math.round(0.6 * RATE);
  const tail = Math.round(1.6 * RATE);
  const out = new Float32Array(lead + speech.length + tail);
  out.set(speech, lead);
  if (snrDb === null) return out;
  const target = speechRms(speech) / Math.pow(10, snrDb / 20);
  const start = (seed * 7919) % Math.max(1, noise.length - out.length);
  const seg = noise.subarray(start, start + out.length);
  const g = target / Math.max(1e-6, rms(seg));
  for (let i = 0; i < out.length; i++) out[i] += (seg[i % seg.length] ?? 0) * g;
  let peak = 0;
  for (const v of out) peak = Math.max(peak, Math.abs(v));
  if (peak > 0.99) for (let i = 0; i < out.length; i++) out[i] *= 0.99 / peak;
  return out;
}

// ---------- Utterance synthesis (Gemini TTS) ----------
async function synth(c: Case, file: string) {
  // Test audio is synthetic, so it can be made outside Mumbai if TTS isn't offered there.
  const regions = [process.env.TTS_LOCATION, undefined, 'us-central1', 'global'].filter((v, i, arr) => arr.indexOf(v) === i);
  let res: any;
  let lastErr: unknown;
  for (const region of regions) {
    try {
      const ai = createGeminiClient(region || undefined);
      res = await withQuotaRetry(`TTS ${c.id}`, () => ai.models.generateContent({
    model: TTS_MODEL,
    contents: [{ role: 'user', parts: [{ text: `Say naturally, like a customer at a shop counter: ${c.text}` }] }],
    config: {
      responseModalities: ['AUDIO'],
      speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: c.voice } } },
    } as any,
  }));
      if (region) process.env.TTS_LOCATION = region; // remember the region that worked
      break;
    } catch (err) {
      lastErr = err;
      if (!/404|NOT_FOUND|not found|not supported/i.test(err instanceof Error ? err.message : String(err))) throw err;
      console.log(`  TTS not available in ${region || process.env.GOOGLE_CLOUD_LOCATION || 'default region'}, trying next region`);
    }
  }
  if (!res) throw lastErr;
  const data = res.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data)?.inlineData?.data;
  if (!data) throw new Error(`TTS returned no audio for ${c.id}`);
  const raw = Buffer.from(data, 'base64');
  const pcm = new Float32Array(raw.length / 2);
  for (let i = 0; i < pcm.length; i++) pcm[i] = raw.readInt16LE(i * 2) / 32768;
  writeWav(file, resample(pcm, 24000, RATE));
}

// ---------- One run ----------
interface RunResult {
  caseId: string;
  lang: string;
  noise: string;
  snr: string;
  outcome: 'CORRECT' | 'CLARIFY' | 'WRONG' | 'NO_RESPONSE';
  heard: string;
  said: string;
  tool: string;
  toolAmount: number | null;
  toolStore: string;
  card: string;
  expectedCard: string;
  latencyToolMs: number | null;
  latencyAudioMs: number | null;
  note: string;
}


async function runOne(c: Case, audio: Float32Array, noise: string, snr: number | null): Promise<RunResult> {
  const expected = evaluateAskBeforePay(c.expect.merchant, c.expect.amount);
  const r: RunResult = {
    caseId: c.id, lang: c.lang, noise, snr: snr === null ? 'clean' : `${snr} dB`, outcome: 'NO_RESPONSE',
    heard: '', said: '', tool: '', toolAmount: null, toolStore: '', card: '',
    expectedCard: expected.winningCard.cardName, latencyToolMs: null, latencyAudioMs: null, note: '',
  };
  let speechEndAt = 0;
  let done = false;
  let firstAudioAfterTool = false;

  const session = await createVoiceSession({
    onInputTranscript: (t) => (r.heard += t),
    onOutputTranscript: (t) => (r.said += t),
    onAudio: () => {
      if (r.latencyAudioMs === null && speechEndAt) r.latencyAudioMs = Date.now() - speechEndAt;
      if (r.tool) firstAudioAfterTool = true;
    },
    onToolResult: (name, a, ui) => {
      if (r.latencyToolMs === null && speechEndAt) r.latencyToolMs = Date.now() - speechEndAt;
      r.tool = r.tool ? `${r.tool}+${name}` : name;
      if (name === 'checkMerchantSpend') {
        r.toolAmount = Number(a.amount ?? 0);
        r.toolStore = String(a.merchantQuery ?? '');
        r.card = String(ui.cardName ?? '');
      }
    },
    onTurnComplete: () => {
      if (r.said.trim()) done = true;
    },
    onError: (m) => (r.note = m),
  });

  // Stream in real time, 100 ms per chunk, like a phone mic.
  const chunk = RATE / 10;
  const speechEndSample = audio.length - Math.round(1.6 * RATE);
  for (let i = 0; i < audio.length; i += chunk) {
    const part = audio.subarray(i, i + chunk);
    const buf = Buffer.alloc(part.length * 2);
    for (let k = 0; k < part.length; k++) buf.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(part[k] * 32767))), k * 2);
    session.sendRealtimeInput({ audio: { data: buf.toString('base64'), mimeType: 'audio/pcm;rate=16000' } });
    if (!speechEndAt && i + chunk >= speechEndSample) speechEndAt = Date.now();
    await sleep(100);
  }
  session.sendRealtimeInput({ audioStreamEnd: true });
  const deadline = Date.now() + 20000;
  while (!done && Date.now() < deadline) await sleep(100);
  await sleep(300);
  try {
    session.close();
  } catch {
    /* closed */
  }

  const amountOk = r.toolAmount !== null && Math.abs(r.toolAmount - c.expect.amount) <= c.expect.amount * 0.01;
  // The model words the store its own way; what matters is that the engine puts it in the same category.
  const categoryOk = r.toolStore !== '' && evaluateAskBeforePay(r.toolStore, c.expect.amount).detectedCategory === expected.detectedCategory;
  const cardOk = categoryOk || r.card === expected.winningCard.cardName;
  const saidRupees = /₹|\brupee|\brs\b|\d{3,}/i.test(r.said);
  const askedRepeat = /repeat|again|didn'?t catch|could you say|phir se|dobara|thirumba|marupadiyum|sorry/i.test(r.said);

  if (r.tool.includes('checkMerchantSpend')) r.outcome = amountOk && cardOk ? 'CORRECT' : 'WRONG';
  else if (r.said.trim() && (askedRepeat || r.said.includes('?') || /bataiye|tell me|which store|kaunse/i.test(r.said))) r.outcome = 'CLARIFY';
  else if (r.said.trim() && saidRupees) {
    r.outcome = 'WRONG';
    r.note = r.note || 'spoke an amount without calling the engine';
  } else if (r.said.trim()) r.outcome = 'CLARIFY';
  if (r.outcome === 'WRONG' && !r.note) r.note = !amountOk ? `amount ${r.toolAmount} vs ${c.expect.amount}` : `card ${r.card} vs ${expected.winningCard.cardName}`;
  void firstAudioAfterTool;
  return r;
}

// ---------- Main ----------
async function main() {
  const cases: Case[] = JSON.parse(fs.readFileSync(path.join(DIR, 'cases.json'), 'utf8'));
  for (const c of cases) {
    const f = path.join(DIR, 'utterances', `${c.id}.wav`);
    if (!fs.existsSync(f) && DRY) {
      // Dry run without recordings: use 2 s of a tone as stand-in speech so the mixing can be checked.
      const t = new Float32Array(RATE * 2).map((_, i) => 0.3 * Math.sin((2 * Math.PI * 220 * i) / RATE));
      writeWav(f.replace('.wav', '.dry.wav'), t);
      continue;
    }
    if (!fs.existsSync(f)) {
      if (!args.has('--synth')) throw new Error(`Missing ${f}. Run with --synth or record it (16 kHz mono WAV).`);
      process.stdout.write(`TTS ${c.id}… `);
      await synth(c, f);
      console.log('ok');
      await sleep(Number(process.env.TTS_PACE_MS || 21000)); // free tier allows 3 TTS requests a minute
    }
  }
  if (args.has('--synth') && args.has('--synth-only')) return;

  const noiseFiles = fs.readdirSync(path.join(DIR, 'noise')).filter((f) => f.endsWith('.wav')).sort();
  const profiles = QUICK ? noiseFiles.filter((f) => f.startsWith('full_counter')) : noiseFiles;
  const snrs: Array<number | null> = QUICK ? [null, 10, 0] : [null, 20, 10, 5, 0];
  const list = QUICK ? cases.slice(0, 4) : cases;

  const outDir = path.join(DIR, 'results', new Date().toISOString().replace(/[:.]/g, '-'));
  fs.mkdirSync(outDir, { recursive: true });
  const results: RunResult[] = [];
  let seed = 1;
  for (const c of list) {
    const uf = path.join(DIR, 'utterances', `${c.id}.wav`);
    const speech = readWav(fs.existsSync(uf) ? uf : uf.replace('.wav', '.dry.wav'));
    for (const nf of profiles) {
      const noise = readWav(path.join(DIR, 'noise', nf));
      for (const snr of snrs) {
        if (snr === null && nf !== profiles[0]) continue; // clean once per case
        const label = snr === null ? 'none' : nf.replace('.wav', '');
        const audio = mix(speech, noise, snr, seed++);
        if (results.length < 6) writeWav(path.join(outDir, 'samples', `${c.id}_${label}_${snr ?? 'clean'}.wav`), audio);
        let res: RunResult;
        if (DRY) {
          const exp = evaluateAskBeforePay(c.expect.merchant, c.expect.amount);
          writeWav(path.join(outDir, 'samples', `${c.id}_${label}_${snr ?? 'clean'}.wav`), audio);
          console.log(`DRY ${c.id.padEnd(18)} ${label.padEnd(16)} ${String(snr ?? 'clean').padEnd(6)} ${(audio.length / RATE).toFixed(1)} s  expected: ${exp.winningCard.cardName} +₹${Math.round(exp.winningCard.estimatedReward)} (${exp.detectedCategoryLabel})`);
          continue;
        }
        try {
          res = await runOne(c, audio, label, snr);
          if (/429|RESOURCE_EXHAUSTED|quota/i.test(res.note)) {
            console.log('  quota limit on Live API, waiting 60s and retrying once');
            await sleep(60000);
            res = await runOne(c, audio, label, snr);
          }
        } catch (err) {
          res = { caseId: c.id, lang: c.lang, noise: label, snr: snr === null ? 'clean' : `${snr} dB`, outcome: 'NO_RESPONSE', heard: '', said: '', tool: '', toolAmount: null, toolStore: '', card: '', expectedCard: '', latencyToolMs: null, latencyAudioMs: null, note: err instanceof Error ? err.message : String(err) };
        }
        results.push(res);
        console.log(`${res.outcome.padEnd(11)} ${c.id.padEnd(16)} ${label.padEnd(18)} ${res.snr.padEnd(6)} heard="${res.heard.trim().slice(0, 60)}"  ${res.note}`);
        fs.writeFileSync(path.join(outDir, 'results.json'), JSON.stringify(results, null, 2));
        await sleep(800);
      }
    }
  }

  const cols: Array<keyof RunResult> = ['caseId', 'lang', 'noise', 'snr', 'outcome', 'toolAmount', 'card', 'expectedCard', 'latencyToolMs', 'latencyAudioMs', 'heard', 'said', 'note'];
  const csv = [cols.join(',')].concat(results.map((r) => cols.map((k) => `"${String(r[k] ?? '').replace(/"/g, '""')}"`).join(','))).join('\n');
  fs.writeFileSync(path.join(outDir, 'results.csv'), csv);

  const bySnr = new Map<string, RunResult[]>();
  for (const r of results) bySnr.set(r.snr, [...(bySnr.get(r.snr) ?? []), r]);
  const pct = (a: number, b: number) => (b ? `${Math.round((100 * a) / b)}%` : '–');
  const median = (xs: number[]) => (xs.length ? xs.sort((a, b) => a - b)[Math.floor(xs.length / 2)] : null);
  let md = `# SimplGainX voice agent: noisy retail-counter test\n\nRun: ${new Date().toISOString()} · model: ${process.env.LIVE_MODEL || 'default'} · ${results.length} runs · ${list.length} spoken questions · noise: ${profiles.map((p) => p.replace('.wav', '')).join(', ')}\n\n`;
  md += `| Noise level (SNR) | Runs | Correct | Asked to repeat (safe) | Wrong | No response | Median time to answer |\n|---|---|---|---|---|---|---|\n`;
  for (const snr of ['clean', '20 dB', '10 dB', '5 dB', '0 dB']) {
    const rs = bySnr.get(snr);
    if (!rs) continue;
    const n = rs.length;
    const c = (o: string) => rs.filter((r) => r.outcome === o).length;
    const lat = median(rs.map((r) => r.latencyAudioMs ?? NaN).filter((x) => Number.isFinite(x)));
    md += `| ${snr} | ${n} | ${pct(c('CORRECT'), n)} | ${pct(c('CLARIFY'), n)} | ${pct(c('WRONG'), n)} | ${pct(c('NO_RESPONSE'), n)} | ${lat === null ? '–' : `${(lat / 1000).toFixed(1)} s`} |\n`;
  }
  md += `\nSNR = how much louder the voice is than the shop noise. 20 dB is a quiet shop; 5 dB is a busy counter with music and beeps; 0 dB means noise as loud as the voice.\n\n`;
  md += `## Wrong answers\n\n${results.filter((r) => r.outcome === 'WRONG').map((r) => `- ${r.caseId} · ${r.noise} ${r.snr}: ${r.note} (heard: "${r.heard.trim()}")`).join('\n') || 'None.'}\n`;
  fs.writeFileSync(path.join(outDir, 'summary.md'), md);
  console.log(`\n${md}\nSaved to ${outDir}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
