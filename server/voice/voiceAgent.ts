/**
 * SimplGainX voice agent: Gemini Live API session + WebSocket gateway.
 *
 * Browser  --(PCM16 16 kHz mic audio, binary frames)-->  /api/voice (this gateway)
 * Gateway  --(sendRealtimeInput)-->  Gemini Live
 * Gemini   --(toolCall)--> runVoiceTool() on our deterministic engine --(sendToolResponse)--> Gemini
 * Gemini   --(PCM16 24 kHz audio + transcripts)--> Gateway --(JSON)--> Browser
 *
 * The API key never leaves the server. Every rupee spoken comes from runVoiceTool().
 */
import type { Server as HttpServer, IncomingMessage } from 'node:http';
import {
  EndSensitivity,
  Modality,
  StartSensitivity,
  type LiveServerMessage,
  type Session,
} from '@google/genai';
import { WebSocketServer, type WebSocket } from 'ws';
import { createGeminiClient, USE_VERTEX } from '../agents/geminiClient.ts';
import { VOICE_TOOL_DECLARATIONS, runVoiceTool } from './voiceTools.ts';

/** Live model: Vertex AI default when USE_VERTEX=1, else the Gemini Developer API preview. Override with LIVE_MODEL. */
export const LIVE_MODEL =
  process.env.LIVE_MODEL || (USE_VERTEX ? 'gemini-3.8-live' : 'gemini-2.5-flash-native-audio-preview-12-2025');
export const LIVE_VOICE = process.env.LIVE_VOICE || 'Kore';

export const VOICE_SYSTEM_INSTRUCTION = `You are SimplGainX, a friendly voice assistant at a shop counter in India. You help people pay with the right card.
LANGUAGE: Reply in the same language mix the user speaks (English, Hindi, Hinglish, Tamil or Tanglish). Keep it natural and short.
SPEAK BRIEFLY: 1 to 3 short sentences. First say back the store and amount you used (e.g. "For fifty-five thousand rupees at Amazon...") so the user can correct you, then the card name, the rupees they get back, and "as per the bank's terms". Offer more detail only if asked.
NUMBERS: NEVER calculate rewards yourself. ALWAYS call a tool first and only say rupee amounts, percentages and caps that the tool returned. Say amounts in words a listener understands, e.g. "two thousand rupees".
TOOLS:
- One purchase ("which card for this TV", "Swiggy 850") -> checkMerchantSpend.
- Yearly gain or best cards for monthly spends -> ask for missing monthly amounts one at a time with simple options, then calculateBestCards.
- A question about one card's rules -> lookupCardClause.
NOISE: The user may be at a busy counter. If you did not clearly hear the store or the amount, ask them to repeat just that part. Never guess an amount. Pass the amount exactly as heard in full rupees: "55,000" or "pachpan hazaar" is 55000, never 55.
SAFETY: Never ask for or repeat card numbers, CVV, OTP or PINs. If the user carries a card balance, say we only recommend cards to people who pay in full. Rewards are estimates, not financial advice.`;

export interface VoiceEvents {
  onAudio?: (base64Pcm24k: string) => void;
  onInputTranscript?: (text: string) => void;
  onOutputTranscript?: (text: string) => void;
  onToolResult?: (name: string, args: Record<string, unknown>, ui: Record<string, unknown>, payload: Record<string, unknown>) => void;
  onTurnComplete?: () => void;
  onInterrupted?: () => void;
  onError?: (message: string) => void;
  onClose?: () => void;
}

/** Opens one Gemini Live session wired to our engine tools. Used by the gateway and by the noise test harness. */
export async function createVoiceSession(events: VoiceEvents): Promise<Session> {
  // LIVE_LOCATION: region for the voice model only (falls back to GOOGLE_CLOUD_LOCATION).
  const ai = createGeminiClient(process.env.LIVE_LOCATION || undefined);
  let sessionRef: Session | null = null;

  const handle = (msg: LiveServerMessage) => {
    const sc = msg.serverContent;
    if (sc) {
      for (const part of sc.modelTurn?.parts ?? []) {
        const data = part.inlineData?.data;
        if (data && part.inlineData?.mimeType?.startsWith('audio/')) events.onAudio?.(data);
      }
      if (sc.inputTranscription?.text) events.onInputTranscript?.(sc.inputTranscription.text);
      if (sc.outputTranscription?.text) events.onOutputTranscript?.(sc.outputTranscription.text);
      if (sc.interrupted) events.onInterrupted?.();
      if (sc.turnComplete) events.onTurnComplete?.();
    }
    const calls = msg.toolCall?.functionCalls ?? [];
    if (calls.length && sessionRef) {
      const functionResponses = calls.map((call) => {
        const args = (call.args ?? {}) as Record<string, unknown>;
        let payload: Record<string, unknown>;
        try {
          const out = runVoiceTool(call.name ?? '', args);
          payload = out.payload;
          events.onToolResult?.(call.name ?? '', args, out.ui, out.payload);
        } catch (err) {
          payload = { error: err instanceof Error ? err.message : 'Tool failed' };
        }
        return { id: call.id, name: call.name, response: { result: payload } };
      });
      sessionRef.sendToolResponse({ functionResponses });
    }
  };

  sessionRef = await ai.live.connect({
    model: LIVE_MODEL,
    config: {
      responseModalities: [Modality.AUDIO],
      systemInstruction: VOICE_SYSTEM_INSTRUCTION,
      tools: [{ functionDeclarations: VOICE_TOOL_DECLARATIONS }],
      inputAudioTranscription: {},
      outputAudioTranscription: {},
      speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: LIVE_VOICE } } },
      realtimeInputConfig: {
        automaticActivityDetection: {
          // Tuned for a noisy counter: harder to trigger on background chatter,
          // and waits a little longer before deciding the user has finished.
          startOfSpeechSensitivity: StartSensitivity.START_SENSITIVITY_LOW,
          endOfSpeechSensitivity: EndSensitivity.END_SENSITIVITY_LOW,
          prefixPaddingMs: 200,
          silenceDurationMs: 700,
        },
      },
    },
    callbacks: {
      onmessage: handle,
      onerror: (e) => events.onError?.(String((e as ErrorEvent).message ?? 'Live API error')),
      onclose: () => events.onClose?.(),
    },
  });
  return sessionRef;
}

const MAX_SESSIONS = Number(process.env.VOICE_MAX_SESSIONS || 20);
let activeSessions = 0;

/** Attaches the browser-facing WebSocket gateway at /api/voice to the Express HTTP server. */
export function attachVoiceGateway(server: HttpServer) {
  const wss = new WebSocketServer({ noServer: true, maxPayload: 1 << 20 });

  server.on('upgrade', (req: IncomingMessage, socket, head) => {
    const url = new URL(req.url ?? '/', 'http://localhost');
    if (url.pathname !== '/api/voice') return; // let Vite HMR etc. handle their own upgrades
    const allowed = (process.env.VOICE_ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
    const origin = req.headers.origin ?? '';
    if (allowed.length && !allowed.includes(origin)) {
      socket.destroy();
      return;
    }
    wss.handleUpgrade(req, socket, head, (ws) => wss.emit('connection', ws, req));
  });

  wss.on('connection', async (ws: WebSocket) => {
    if (activeSessions >= MAX_SESSIONS) {
      ws.send(JSON.stringify({ type: 'error', message: 'Voice is busy right now. Please try again in a minute.' }));
      ws.close();
      return;
    }
    activeSessions++;
    const send = (obj: unknown) => ws.readyState === ws.OPEN && ws.send(JSON.stringify(obj));
    let session: Session | null = null;
    const idle = setTimeout(() => ws.close(), 5 * 60 * 1000); // hard cap: 5 minutes per conversation

    try {
      session = await createVoiceSession({
        onAudio: (data) => send({ type: 'audio', data }),
        onInputTranscript: (text) => send({ type: 'user_text', text }),
        onOutputTranscript: (text) => send({ type: 'agent_text', text }),
        onToolResult: (name, args, ui) => send({ type: 'tool', name, args, ui }),
        onTurnComplete: () => send({ type: 'turn_complete' }),
        onInterrupted: () => send({ type: 'interrupted' }),
        onError: (message) => send({ type: 'error', message }),
        onClose: () => ws.readyState === ws.OPEN && ws.close(),
      });
      send({ type: 'ready', model: LIVE_MODEL });
    } catch (err) {
      send({ type: 'error', message: err instanceof Error ? err.message : 'Could not start voice session' });
      ws.close();
    }

    ws.on('message', (data, isBinary) => {
      if (!session) return;
      if (isBinary) {
        session.sendRealtimeInput({
          audio: { data: Buffer.from(data as Buffer).toString('base64'), mimeType: 'audio/pcm;rate=16000' },
        });
        return;
      }
      try {
        const msg = JSON.parse(String(data));
        if (msg.type === 'mic_off') session.sendRealtimeInput({ audioStreamEnd: true });
        if (msg.type === 'text' && typeof msg.text === 'string') session.sendRealtimeInput({ text: msg.text.slice(0, 500) });
      } catch {
        /* ignore malformed control frames */
      }
    });

    ws.on('close', () => {
      clearTimeout(idle);
      activeSessions = Math.max(0, activeSessions - 1);
      try {
        session?.close();
      } catch {
        /* already closed */
      }
    });
  });
}
