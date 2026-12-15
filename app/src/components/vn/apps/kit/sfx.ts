/**
 * Sound for the live demos.
 *
 * One AudioContext for the whole page, created on the visitor's first real
 * gesture (browsers refuse audio before that). Until then every play() is a
 * silent no-op, so a tour that starts by itself never throws and never blares.
 *
 * Two sources, one API:
 *   - a small synthesised set (tap, tick, pop, swoosh, sheet, success, error,
 *     notify) that every demo gets for free, so the five apps share a baseline
 *     feel;
 *   - samples a demo registers with load(). A sample registered under a
 *     built-in name replaces the synthesised version for that demo only,
 *     because names are namespaced by demo id.
 */

export type BuiltinSound =
  | "tap"
  | "tick"
  | "pop"
  | "swoosh"
  | "sheet"
  | "success"
  | "error"
  | "notify";

type PlayOptions = { volume?: number; rate?: number };

const STORE_KEY = "vn-demo-sound";

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let muted = false;
let suspended = 0;
const buffers = new Map<string, AudioBuffer>();
const pending = new Map<string, Promise<void>>();
const listeners = new Set<() => void>();

if (typeof window !== "undefined") {
  try {
    muted = window.localStorage.getItem(STORE_KEY) === "off";
  } catch {
    /* private mode: keep the default */
  }
}

const emit = () => listeners.forEach((fn) => fn());

function ensure(): AudioContext | null {
  if (ctx || typeof window === "undefined") return ctx;
  const Ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  ctx = new Ctor();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 1;
  master.connect(ctx.destination);
  return ctx;
}

/* ───────────────────────────── synthesised set ─────────────────────────── */

function tone(
  ac: AudioContext,
  out: AudioNode,
  {
    type = "sine",
    from,
    to = from,
    at = 0,
    dur,
    gain,
    attack = 0.004,
  }: {
    type?: OscillatorType;
    from: number;
    to?: number;
    at?: number;
    dur: number;
    gain: number;
    attack?: number;
  },
) {
  const t0 = ac.currentTime + at;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t0);
  if (to !== from) osc.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(out);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

let noiseBuf: AudioBuffer | null = null;
function noise(
  ac: AudioContext,
  out: AudioNode,
  {
    at = 0,
    dur,
    gain,
    from,
    to = from,
    q = 1,
  }: { at?: number; dur: number; gain: number; from: number; to?: number; q?: number },
) {
  if (!noiseBuf) {
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const t0 = ac.currentTime + at;
  const src = ac.createBufferSource();
  src.buffer = noiseBuf;
  const f = ac.createBiquadFilter();
  f.type = "bandpass";
  f.Q.value = q;
  f.frequency.setValueAtTime(from, t0);
  if (to !== from) f.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + Math.min(0.03, dur / 3));
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(f).connect(g).connect(out);
  src.start(t0);
  src.stop(t0 + dur + 0.02);
}

const SYNTH: Record<BuiltinSound, (ac: AudioContext, out: AudioNode) => void> = {
  // A soft, dry key click: mostly a filtered transient with a hint of pitch.
  tap(ac, out) {
    noise(ac, out, { dur: 0.022, gain: 0.16, from: 3200, q: 0.8 });
    tone(ac, out, { from: 1250, to: 820, dur: 0.045, gain: 0.07, attack: 0.002 });
  },
  tick(ac, out) {
    tone(ac, out, { from: 2100, to: 1900, dur: 0.02, gain: 0.05, attack: 0.001 });
  },
  pop(ac, out) {
    tone(ac, out, { from: 420, to: 880, dur: 0.085, gain: 0.14 });
  },
  swoosh(ac, out) {
    noise(ac, out, { dur: 0.2, gain: 0.07, from: 700, to: 3600, q: 0.7 });
  },
  sheet(ac, out) {
    noise(ac, out, { dur: 0.16, gain: 0.05, from: 2400, to: 600, q: 0.6 });
    tone(ac, out, { from: 220, to: 150, dur: 0.12, gain: 0.05 });
  },
  // Two rising bell notes with a quiet octave on top.
  success(ac, out) {
    tone(ac, out, { from: 1046.5, dur: 0.32, gain: 0.11 });
    tone(ac, out, { from: 2093, dur: 0.2, gain: 0.025 });
    tone(ac, out, { from: 1568, at: 0.09, dur: 0.5, gain: 0.12 });
    tone(ac, out, { from: 3136, at: 0.09, dur: 0.3, gain: 0.025 });
  },
  error(ac, out) {
    tone(ac, out, { type: "triangle", from: 330, dur: 0.12, gain: 0.12 });
    tone(ac, out, { type: "triangle", from: 247, at: 0.1, dur: 0.2, gain: 0.12 });
  },
  notify(ac, out) {
    tone(ac, out, { from: 1318.5, dur: 0.16, gain: 0.1 });
    tone(ac, out, { from: 1760, at: 0.11, dur: 0.16, gain: 0.1 });
    tone(ac, out, { from: 2217.5, at: 0.22, dur: 0.42, gain: 0.1 });
  },
};

/* ──────────────────────────────── public API ───────────────────────────── */

export const sfx = {
  /** Call from a real user gesture. Safe to call repeatedly. */
  unlock() {
    const ac = ensure();
    if (ac && ac.state === "suspended") void ac.resume();
  },

  get unlocked() {
    return Boolean(ctx && ctx.state === "running");
  },

  get muted() {
    return muted;
  },

  setMuted(next: boolean) {
    muted = next;
    if (master && ctx) master.gain.setTargetAtTime(next ? 0 : 1, ctx.currentTime, 0.02);
    try {
      window.localStorage.setItem(STORE_KEY, next ? "off" : "on");
    } catch {
      /* ignore */
    }
    emit();
  },

  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },

  /** Silence everything while a tour fast-forwards. Calls nest. */
  suspend() {
    suspended += 1;
    return () => {
      suspended = Math.max(0, suspended - 1);
    };
  },

  /** Register samples for one demo. Safe before the first gesture. */
  load(scope: string, sounds: Record<string, string>) {
    for (const [name, url] of Object.entries(sounds)) {
      const key = `${scope}:${name}`;
      if (buffers.has(key) || pending.has(key)) continue;
      const run = async () => {
        const ac = ensure();
        if (!ac) return;
        const res = await fetch(url);
        const data = await res.arrayBuffer();
        buffers.set(key, await ac.decodeAudioData(data));
      };
      pending.set(
        key,
        run().catch(() => {
          pending.delete(key);
        }),
      );
    }
  },

  play(scope: string, name: string, { volume = 1, rate = 1 }: PlayOptions = {}) {
    if (muted || suspended > 0 || !ctx || !master || ctx.state !== "running") return;
    const buf = buffers.get(`${scope}:${name}`);
    const out = ctx.createGain();
    out.gain.value = volume;
    out.connect(master);
    if (buf) {
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.playbackRate.value = rate;
      src.connect(out);
      src.start();
      return;
    }
    const synth = SYNTH[name as BuiltinSound];
    if (synth) synth(ctx, out);
  },
};
