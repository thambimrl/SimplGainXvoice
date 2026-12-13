import { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Volume2, Loader2, ShieldCheck } from 'lucide-react';
import { formatINR, trackEvent } from '../utils/format';

type Line = { who: 'you' | 'agent'; text: string };
type ToolUi = Record<string, any> | null;
type Status = 'idle' | 'connecting' | 'listening' | 'error';

const EXAMPLES = [
  '“Croma pe 40,000 ka TV le raha hoon, kaunsa card?”',
  '“Swiggy order 850 rupees, which card?”',
  '“Flipkart la 15,000 ku phone, endha card best?”',
];

function voiceUrl(): string {
  const configured = (import.meta as any).env?.VITE_VOICE_WS_URL as string | undefined;
  if (configured) return configured;
  const proto = window.location.protocol === 'https:' ? 'wss' : 'ws';
  return `${proto}://${window.location.host}/api/voice`;
}

function pcm16ToFloat(base64: string): Float32Array {
  const bin = atob(base64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const view = new DataView(bytes.buffer);
  const out = new Float32Array(bytes.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = view.getInt16(i * 2, true) / 0x8000;
  return out;
}

export function VoiceAgent() {
  const [status, setStatus] = useState<Status>('idle');
  const [lines, setLines] = useState<Line[]>([]);
  const [tool, setTool] = useState<ToolUi>(null);
  const [speaking, setSpeaking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const micCtxRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const playCtxRef = useRef<AudioContext | null>(null);
  const playAtRef = useRef(0);
  const sourcesRef = useRef<AudioBufferSourceNode[]>([]);

  const appendLine = (who: Line['who'], text: string) =>
    setLines((prev) => {
      const last = prev[prev.length - 1];
      if (last && last.who === who) return [...prev.slice(0, -1), { who, text: last.text + text }];
      return [...prev.slice(-7), { who, text }];
    });

  const stopPlayback = () => {
    sourcesRef.current.forEach((s) => {
      try {
        s.stop();
      } catch {
        /* already stopped */
      }
    });
    sourcesRef.current = [];
    playAtRef.current = 0;
    setSpeaking(false);
  };

  const playChunk = (base64: string) => {
    const ctx = playCtxRef.current ?? new AudioContext({ sampleRate: 24000 });
    playCtxRef.current = ctx;
    const samples = pcm16ToFloat(base64);
    const buffer = ctx.createBuffer(1, samples.length, 24000);
    buffer.copyToChannel(samples, 0);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.connect(ctx.destination);
    const startAt = Math.max(ctx.currentTime + 0.02, playAtRef.current);
    src.start(startAt);
    playAtRef.current = startAt + buffer.duration;
    sourcesRef.current.push(src);
    setSpeaking(true);
    src.onended = () => {
      sourcesRef.current = sourcesRef.current.filter((s) => s !== src);
      if (sourcesRef.current.length === 0) setSpeaking(false);
    };
  };

  const stop = () => {
    try {
      wsRef.current?.send(JSON.stringify({ type: 'mic_off' }));
    } catch {
      /* socket closed */
    }
    wsRef.current?.close();
    wsRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    micCtxRef.current?.close();
    micCtxRef.current = null;
    setStatus('idle');
  };

  const start = async () => {
    setError(null);
    setStatus('connecting');
    trackEvent('voice_started');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
      streamRef.current = stream;
      const micCtx = new AudioContext();
      micCtxRef.current = micCtx;
      await micCtx.audioWorklet.addModule('/voice-capture-worklet.js');
      const node = new AudioWorkletNode(micCtx, 'voice-capture');
      micCtx.createMediaStreamSource(stream).connect(node);

      const ws = new WebSocket(voiceUrl());
      ws.binaryType = 'arraybuffer';
      wsRef.current = ws;
      node.port.onmessage = (e) => {
        if (ws.readyState === WebSocket.OPEN) ws.send(e.data as ArrayBuffer);
      };
      ws.onmessage = (e) => {
        const msg = JSON.parse(String(e.data));
        if (msg.type === 'ready') setStatus('listening');
        else if (msg.type === 'audio') playChunk(msg.data);
        else if (msg.type === 'user_text') appendLine('you', msg.text);
        else if (msg.type === 'agent_text') appendLine('agent', msg.text);
        else if (msg.type === 'tool') {
          setTool(msg.ui);
          trackEvent('voice_tool', { tool: msg.name });
        } else if (msg.type === 'interrupted') stopPlayback();
        else if (msg.type === 'error') {
          setError(msg.message);
          setStatus('error');
        }
      };
      ws.onclose = () => {
        setStatus((s) => (s === 'error' ? s : 'idle'));
        streamRef.current?.getTracks().forEach((t) => t.stop());
      };
      ws.onerror = () => {
        setError('Could not connect to the voice service.');
        setStatus('error');
      };
    } catch (err) {
      setError(err instanceof Error && err.name === 'NotAllowedError' ? 'Please allow microphone access to talk.' : 'Could not start the microphone.');
      setStatus('error');
    }
  };

  useEffect(() => () => stop(), []); // eslint-disable-line react-hooks/exhaustive-deps

  const live = status === 'listening' || status === 'connecting';

  return (
    <section className="sgx-glass rounded-2xl p-5 sm:p-7 mb-8" aria-labelledby="voice-title">
      <div className="flex flex-col md:flex-row md:items-center gap-5">
        <button
          type="button"
          onClick={live ? stop : start}
          aria-pressed={live}
          aria-label={live ? 'Stop talking' : 'Tap and ask by voice'}
          className={`shrink-0 w-24 h-24 rounded-full flex items-center justify-center text-white shadow-lg transition-all cursor-pointer ${
            live ? 'bg-rose-600 hover:bg-rose-700 animate-pulse' : 'bg-emerald-700 hover:bg-emerald-800'
          }`}
        >
          {status === 'connecting' ? <Loader2 className="w-10 h-10 animate-spin" /> : live ? <MicOff className="w-10 h-10" /> : <Mic className="w-10 h-10" />}
        </button>
        <div className="flex-1">
          <p className="text-xs font-mono font-semibold text-emerald-700 uppercase tracking-wider">New · Ask by voice</p>
          <h2 id="voice-title" className="font-display text-2xl font-bold text-slate-900">
            {live ? (speaking ? 'Speaking…' : 'Listening… ask your question') : 'Tap the mic and just ask'}
          </h2>
          <p className="text-sm text-slate-600 mt-1">English, Hindi, Tamil or a mix. Try: {EXAMPLES.join('  ·  ')}</p>
          <p className="text-xs text-slate-500 mt-2 inline-flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" /> Never say card numbers. Every rupee comes from the bank&apos;s own terms. Earphones recommended in busy shops.
          </p>
        </div>
      </div>

      {error && <p className="mt-4 text-sm text-rose-700" role="alert">{error}</p>}

      {(lines.length > 0 || tool) && (
        <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-xl bg-white/70 border border-slate-200 p-4 space-y-2 max-h-64 overflow-y-auto" aria-live="polite">
            {lines.map((l, i) => (
              <p key={i} className={`text-sm ${l.who === 'you' ? 'text-slate-700' : 'text-emerald-800 font-medium'}`}>
                <span className="font-semibold">{l.who === 'you' ? 'You: ' : 'SimplGainX: '}</span>
                {l.text}
              </p>
            ))}
          </div>
          {tool && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4">
              {tool.kind === 'purchase' && (
                <>
                  <p className="text-xs text-slate-600">{tool.store} · {formatINR(tool.amount)} · {tool.category}</p>
                  <p className="text-lg font-bold text-slate-900 mt-1">{tool.cardName}</p>
                  <p className="text-3xl font-bold text-emerald-700 mt-1">+{formatINR(tool.reward)}</p>
                  <p className="text-sm text-slate-700">{tool.ratePercent}% back{tool.capWarning ? ` · ${tool.capWarning}` : ''}</p>
                  {tool.runnerUp && <p className="text-xs text-slate-600 mt-2">Next best: {tool.runnerUp}</p>}
                  <p className="text-xs text-slate-500 mt-2">Source: {tool.source}</p>
                </>
              )}
              {tool.kind === 'yearly' && (
                <>
                  <p className="text-xs text-slate-600">For {formatINR(tool.monthlySpend)} a month</p>
                  <p className="text-3xl font-bold text-emerald-700">+{formatINR(tool.yearlyGain)} a year</p>
                  <ul className="mt-2 space-y-1">
                    {(tool.cards ?? []).map((c: any, i: number) => (
                      <li key={i} className="text-sm text-slate-800">{c.card}: {c.useFor}</li>
                    ))}
                  </ul>
                </>
              )}
              {tool.kind === 'card' && (
                <p className="text-sm text-slate-800"><span className="font-bold">{tool.cardName}</span> · {tool.bank} · annual fee {formatINR(tool.annualFee)}</p>
              )}
              {tool.kind === 'guardrail' && <p className="text-sm text-rose-800">{tool.message}</p>}
              <p className="text-[11px] text-slate-500 mt-3 inline-flex items-center gap-1"><Volume2 className="w-3 h-3" aria-hidden="true" /> Calculated by our rules engine, spoken by Gemini Live</p>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
