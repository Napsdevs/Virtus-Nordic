import { useSyncExternalStore } from "react";

/**
 * How much the site asks of the machine it is running on.
 *
 *   full  everything: the 3D ring, the backdrop loops, the tilting phone;
 *   lite  the same pages with the continuous extras off — still backdrops, a
 *         phone that does not tilt, the 3D ring at 1x;
 *   min   as lite, and the 3D ring is a still: one frame, drawn once.
 *
 * A browser will not say which machine it is on, so the level is found in two
 * steps. A first guess from the few hints there are (cores, memory, the
 * graphics chip's name where the browser gives it), and then the only signal
 * that is actually true: the frame rate. `watchFrames` measures it while the
 * page is in use and `stepDown` drops a level when it is not holding. The
 * level only ever goes down by itself, and it is remembered for a week so a
 * slow machine does not have to prove it again on every page.
 *
 * `?quality=full|lite|min` forces a level (and remembers it); `?quality=auto`
 * forgets what was remembered.
 *
 * The level is also on <html data-quality>, for CSS.
 */
export type Quality = "full" | "lite" | "min";

const LEVELS: readonly Quality[] = ["full", "lite", "min"];
const KEY = "vn-quality";
const KEEP_MS = 7 * 24 * 60 * 60 * 1000;

const isLevel = (v: unknown): v is Quality => LEVELS.includes(v as Quality);

type Saved = { level: Quality; at: number; forced?: boolean };

function readSaved(): Saved | null {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const saved = JSON.parse(raw) as Saved;
    if (!isLevel(saved.level) || Date.now() - saved.at > KEEP_MS) return null;
    return saved;
  } catch {
    return null;
  }
}

function save(level: Quality, forced: boolean) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify({ level, at: Date.now(), forced }));
  } catch {
    /* private mode: the level just lasts for this page */
  }
}

/** The graphics chip's name, where the browser will say. Chrome does; Safari
 *  and Firefox answer with something generic, which matches nothing below. */
function gpuName(): string {
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl") as WebGLRenderingContext | null;
    if (!gl) return "none";
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const name = String(
      gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER) ?? "",
    ).toLowerCase();
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return name;
  } catch {
    return "none";
  }
}

/** The first guess, before a single frame has been timed. */
function guess(): Quality {
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean };
  };
  const gpu = gpuName();
  // No GPU behind WebGL at all: every frame would be drawn by the processor.
  if (gpu === "none" || /swiftshader|llvmpipe|software/.test(gpu)) return "min";
  // Integrated Intel graphics — every Intel Mac laptop without a second chip,
  // and most office PCs. They run the site, but not all of it at once on a
  // high-density screen.
  if (/intel/.test(gpu)) return "lite";
  if ((nav.hardwareConcurrency ?? 8) <= 4) return "lite";
  if ((nav.deviceMemory ?? 8) <= 4) return "lite";
  if (nav.connection?.saveData) return "lite";
  return "full";
}

let level: Quality = "full";
let forced = false;
let started = false;
const listeners = new Set<() => void>();

function apply(next: Quality) {
  level = next;
  document.documentElement.dataset.quality = next;
  for (const fn of listeners) fn();
}

/** Decide the level for this visit. Safe to call more than once. */
export function initQuality() {
  if (typeof window === "undefined" || started) return;
  started = true;
  const asked = new URLSearchParams(window.location.search).get("quality");
  if (asked === "auto") {
    try {
      window.localStorage.removeItem(KEY);
    } catch {
      /* ignore */
    }
  }
  if (isLevel(asked)) {
    forced = true;
    save(asked, true);
    apply(asked);
    return;
  }
  const saved = readSaved();
  if (saved) {
    forced = !!saved.forced;
    apply(saved.level);
    return;
  }
  apply(guess());
}

export function getQuality(): Quality {
  initQuality();
  return level;
}

/** One level down, because something measured that this machine is not
 *  keeping up. Does nothing at the bottom, or when a level was forced. */
export function stepDown() {
  if (forced) return;
  const i = LEVELS.indexOf(level);
  if (i >= LEVELS.length - 1) return;
  const next = LEVELS[i + 1];
  save(next, false);
  apply(next);
}

const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

/** The current level. "full" on the server and for the first client render, so
 *  hydration matches; the real level arrives with the first effect. */
export function useQuality(): Quality {
  return useSyncExternalStore(subscribe, getQuality, () => "full");
}

/**
 * Time the page's frames and step down when they are slow.
 *
 * Frames are averaged over two-second windows. A window only counts when the
 * page was visible and animating for all of it, the first one after a start or
 * a return is thrown away (loading, shader compilation), and it takes two slow
 * windows in a row to act — one slow stretch is a download finishing, two is
 * the machine. "Slow" is under 40 frames a second, which a 60Hz screen only
 * shows when frames are being missed.
 */
export function watchFrames() {
  if (typeof window === "undefined") return () => {};
  let raf = 0;
  let last = 0;
  let time = 0;
  let frames = 0;
  let warm = false;
  let slow = 0;
  const reset = () => {
    last = 0;
    time = 0;
    frames = 0;
    warm = false;
  };
  const tick = (now: number) => {
    raf = requestAnimationFrame(tick);
    if (!last) {
      last = now;
      return;
    }
    const delta = now - last;
    last = now;
    // The tab was away, or the browser stopped giving frames: not a reading.
    if (delta > 250) {
      reset();
      return;
    }
    time += delta;
    frames += 1;
    if (time < 2000) return;
    const fps = (frames / time) * 1000;
    time = 0;
    frames = 0;
    if (!warm) {
      warm = true;
      return;
    }
    slow = fps < 40 ? slow + 1 : 0;
    if (slow >= 2) {
      slow = 0;
      warm = false;
      stepDown();
    }
  };
  const onVisibility = () => {
    reset();
  };
  document.addEventListener("visibilitychange", onVisibility);
  raf = requestAnimationFrame(tick);
  return () => {
    cancelAnimationFrame(raf);
    document.removeEventListener("visibilitychange", onVisibility);
  };
}
