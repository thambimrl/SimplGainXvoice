# SimplGainX Voice — *Ask before you pay, out loud, in your language*

**Build with Google Gemini hackathon · Customer & Frontline Voice Agents**

SimplGainX is a money-saving assistant for India's city earners. At a shop counter or while shopping online, you ask out loud — in English, Hindi, Tamil or a mix — *"Croma pe 40,000 ka TV le raha hoon, kaunsa card?"* — and hear the best card, the rupees you get back, and the bank clause it comes from.

- **Live prototype:** https://simplgainx-voice-748536256060.asia-south1.run.app/ask-before-you-pay
- **Runs on:** Google Cloud Run (Mumbai, `asia-south1`) + Gemini Live on Vertex AI (Mumbai)

## How it works: AI listens and speaks, code calculates

```
Browser mic (PCM16, 16 kHz)
   │  WebSocket  /api/voice
   ▼
Cloud Run · Node/Express voice gateway (server/voice/voiceAgent.ts)
   │  Gemini Live API session (native audio, multilingual, voice activity detection tuned for noisy counters)
   ▼
Gemini Live ──toolCall──▶ runVoiceTool()  ──▶  rules engine (deterministic)
            ◀─toolResponse──                  checkMerchantSpend · calculateBestCards · lookupCardClause
   │  spoken answer (PCM16, 24 kHz) + transcripts + result card
   ▼
Browser speaker + on-screen card with the bank clause
```

The voice model never does the money maths. Every rupee it speaks comes from a tool call into the rules engine, and it says back the store and amount it heard so the customer can correct it.

## What is in this repository (and what is not)

| Included (public) | Not included (proprietary, kept private) |
|---|---|
| Gemini Live voice gateway and tools (`server/voice/`) | Production rules engine (caps, exclusions, milestones, fee waivers, card-stack optimisation) |
| Browser voice client (`src/components/VoiceAgent.tsx`, `public/voice-capture-worklet.js`) | Verified card database (130+ Indian cards, clause-cited, maker-checker approved) |
| React web app, Express API, Gemini text advisor | Card collector (issuer crawler) and bank-terms (MITC) extractor |
| Noisy retail-counter voice test harness (`scripts/voice-noise-test.ts`, `tests/voice/`) | |
| **Demo engine** with three fictional cards (`server/engine/`) so everything runs | |

The demo engine keeps the same function names and result shapes as the production engine, so the app and voice agent run unchanged. Its card names and numbers are fictional.

## Run it locally

```bash
npm install
cp .env.example .env        # then edit .env (see below)
npm run dev                 # http://localhost:3000/ask-before-you-pay — tap the mic
```

`.env` options:

```
# Option A — Google Cloud / Vertex AI (recommended)
USE_VERTEX=1
GOOGLE_CLOUD_PROJECT=your-project-id
GOOGLE_CLOUD_LOCATION=asia-south1
# then once: gcloud auth application-default login

# Option B — Gemini API key from AI Studio
GEMINI_API_KEY=your-key
```

Voice model defaults: `gemini-3.8-live` on Vertex AI, `gemini-2.5-flash-native-audio-preview-12-2025` with an API key. Override with `LIVE_MODEL` (and `LIVE_LOCATION` if your region does not offer it).

## Noisy retail-counter voice test

12 spoken questions (English, Hinglish, Tanglish) × 3 shop-noise tracks (crowd chatter, billing beeps + music, full counter) × 4 noise levels + clean = 156 live sessions, streamed in real time to the same Gemini Live session the app uses.

```bash
npm run voice:synth        # makes the 12 test questions with Gemini TTS (or record your own 16 kHz WAVs)
npm run test:voice:quick   # 12 runs, ~2 min
npm run test:voice         # 156 runs, ~40 min → tests/voice/results/<time>/summary.md
npm run test:voice:dry     # no API calls: mixes audio and prints expected answers
```

Each run is scored **Correct** (right store and amount passed to the engine), **Asked to repeat** (safe), **Wrong**, or **No response**. Summaries of our runs are in `tests/voice/results/`. With this public demo engine, expected answers come from the demo cards.

## Deploy to Cloud Run (Mumbai)

```bash
gcloud run deploy simplgainx-voice --source . --region asia-south1 --allow-unauthenticated \
  --memory 1Gi --timeout 3600 --session-affinity \
  --set-env-vars USE_VERTEX=1,GOOGLE_CLOUD_PROJECT=your-project-id,GOOGLE_CLOUD_LOCATION=asia-south1
```

Give the Cloud Run service account the **Vertex AI User** role. WebSockets go straight to Cloud Run (Firebase Hosting rewrites do not carry WebSockets).

## Safety and privacy

- Never asks for, stores or repeats card numbers, CVV, OTP or PINs; refuses if a user reads one out.
- Recommends cards only to people who pay their bill in full.
- No audio is stored by the app; the API key never leaves the server.
- Rewards are estimates based on the bank's published terms, not financial advice.

## Team

Simplfin Technologies — Thambi M (product, banking domain) and team.

© Simplfin Technologies. The public code in this repository is shared for hackathon evaluation. The SimplGainX production rules engine and card data are proprietary.
