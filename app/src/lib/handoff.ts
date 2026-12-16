import { findDemo } from "./app-demos";
import { plateUrl } from "../components/vn/apps/screens/plate";

/**
 * The way from a hero phone into the Applications page.
 *
 * Two versions of the same moment live here side by side so they can be
 * compared in one build:
 *
 *   pull  The visitor is drawn into the phone: the view pushes into its
 *         screen, widens and saturates until the screen is all there is, and
 *         the Applications page opens by pulling back out of that same screen.
 *   stay  Nothing is entered. The chosen phone travels to where the live phone
 *         stands, the other four leave, and the app's own world arrives around
 *         it. The phone is the one thing that never changes.
 *
 * `/?transition=pull` or `/?transition=stay` picks one and remembers it for
 * the session; with no parameter the default below is used.
 *
 * ── How the seam is hidden ───────────────────────────────────────────────
 * A route change swaps the whole page in one frame. A cover that belongs to
 * neither page (it hangs off <body>) is brought to a picture the new page can
 * reproduce exactly, the route changes underneath it, and the cover lets go.
 * For `pull` that picture is the app's first screen filling the viewport; for
 * `stay` it is the app's backdrop with the phone standing in its place.
 *
 * The cover is also where a slow connection is absorbed: it simply holds
 * until the Applications page has arrived.
 *
 * This file is DOM only. The WebGL half of each version is in HeroOrbit,
 * which hands over an `Origin` so three.js stays out of the eager bundle.
 */

export type HandoffMode = "pull" | "stay";
export const HANDOFF_MODES: HandoffMode[] = ["pull", "stay"];
/** See question.md in the progress notes and the pull request for why. */
export const DEFAULT_HANDOFF: HandoffMode = "stay";

const STORE_KEY = "vn-transition";

/** The version in force: the address wins, then the session, then the default. */
export function readHandoffMode(): HandoffMode {
  if (typeof window === "undefined") return DEFAULT_HANDOFF;
  const asked = new URLSearchParams(window.location.search).get("transition");
  const fromUrl = HANDOFF_MODES.find((m) => m === asked);
  try {
    if (fromUrl) window.sessionStorage.setItem(STORE_KEY, fromUrl);
    const kept = window.sessionStorage.getItem(STORE_KEY);
    return fromUrl ?? HANDOFF_MODES.find((m) => m === kept) ?? DEFAULT_HANDOFF;
  } catch {
    return fromUrl ?? DEFAULT_HANDOFF;
  }
}

/* ──────────────────────────────── geometry ──────────────────────────────── */

export type Rect = { x: number; y: number; w: number; h: number };

/** Glass height over glass width, and chassis height over glass width. */
export const GLASS_RATIO = 2.1641;
export const CHASSIS_RATIO = 2.2261;
const bezelFor = (w: number) => Math.max(3, w * 0.031);

const viewport = () => ({
  vw: document.documentElement.clientWidth,
  vh: window.innerHeight,
});

/** A phone screen large enough to hide the whole viewport, centred on it. */
export function coverRect(): Rect {
  const { vw, vh } = viewport();
  const w = Math.max(vw, vh / GLASS_RATIO) * 1.06;
  const h = w * GLASS_RATIO;
  return { x: (vw - w) / 2, y: (vh - h) / 2, w, h };
}

/**
 * Screen width of the live phone on the Applications page. The page sizes its
 * phone with this, and the hero aims at it, so the two agree by construction.
 * `stageH` is the height of the page's stage on wide screens.
 */
export function livePhoneWidth(vw: number, vh: number, stageH: number): number {
  const w =
    vw >= 1024
      ? Math.min((stageH - 96 - 28 - 14 - 46) / CHASSIS_RATIO, 348)
      : Math.min(vw - 72, (vh - 150) / CHASSIS_RATIO, 330);
  return Math.round(Math.max(216, w));
}

/**
 * Where the live phone's glass will stand, worked out before the page exists.
 * Exact on wide screens, where the stage is one fixed grid; close on narrow
 * ones, where it depends on how the text above the phone wraps. Whatever is
 * left over is taken up on arrival (see `arrive`).
 */
export function predictGlassRect(): Rect {
  const { vw, vh } = viewport();
  const wide = vw >= 1024;
  const stageH = wide ? Math.min(1100, Math.max(660, vh)) : vh;
  const w = livePhoneWidth(vw, vh, stageH);
  const chassisH = Math.round(w * CHASSIS_RATIO);
  // Wide: the phone and its control bar are centred between the site bar and
  // the foot of the stage. Narrow: the names and the app's line come first.
  const top = wide ? 96 + (stageH - 124 - (chassisH + 14 + 46)) / 2 : 236;
  const b = bezelFor(w);
  return { x: (vw - w) / 2, y: top + b, w, h: w * GLASS_RATIO };
}

/* ─────────────────────────────── the origin ─────────────────────────────── */

/**
 * What was clicked, as far as this file needs to know.
 *
 *   orbit  a phone in the WebGL ring. `run` plays the 3D half of a version
 *          and resolves when the phone's screen stands on `rect` (viewport px).
 *   dom    a phone drawn in CSS: the swipeable rail on a phone-size screen,
 *          and the fallback where WebGL is not available.
 *   none   nothing to animate from (reduced motion).
 */
export type Origin =
  | {
      kind: "orbit";
      /** Fly the picked phone's screen to `rect` in `ms`. `follow`, if given,
       *  is an element laid out at `rect` that the scene keeps exactly on top
       *  of the phone's screen for the whole flight. */
      run: (mode: HandoffMode, rect: Rect, ms: number, follow?: HTMLElement) => Promise<void>;
    }
  | { kind: "dom"; phone: HTMLElement; rot: number }
  | { kind: "none" };

/* ──────────────────────────────── timings ───────────────────────────────── */

const MS = {
  /** pull: click to the screen filling the view. */
  dive: 600,
  /** pull: the view pulling back out to the page. */
  surface: 720,
  /** stay: the phone's flight to its place. */
  carry: 620,
  /** stay: the cover letting go once the page is underneath. */
  settle: 320,
  /** reduced motion: one fade out, one fade in. */
  calmOut: 180,
  calmIn: 260,
  /** Longest the cover holds for a page that is not arriving. */
  patience: 8000,
};

const EASE = {
  out: "cubic-bezier(0.16, 1, 0.3, 1)",
  inOut: "cubic-bezier(0.65, 0, 0.35, 1)",
  in: "cubic-bezier(0.5, 0, 0.9, 0.4)",
  soft: "cubic-bezier(0.4, 0, 0.2, 1)",
};

/* ──────────────────────────────── the cover ─────────────────────────────── */

type Cover = {
  root: HTMLDivElement;
  /** The ground: the app's colour (pull) or its backdrop (stay). */
  veil: HTMLDivElement;
  /** stay: the stand-in phone. pull: the app's first screen, view-sized. */
  flyer: HTMLElement | null;
  /** pull: the app's colour closing in from the edge of the view. */
  rim: HTMLElement | null;
};

/** Timeline marks, readable in DevTools and by the recording scripts. */
const mark = (name: string) => {
  try {
    performance.mark(`handoff:${name}`);
  } catch {
    /* ignore */
  }
};

const css = (el: HTMLElement, style: Partial<CSSStyleDeclaration>) =>
  Object.assign(el.style, style);

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The look of the screen at the deepest point of `pull`. The blur is sized
 *  to how far the screen has been enlarged: on a phone-size view it has
 *  hardly grown, and ten pixels there would wipe it out. */
const pullFilter = () =>
  `saturate(1.9) brightness(1.06) blur(${Math.min(10, Math.max(3, coverRect().w / 170)).toFixed(1)}px)`;
const CLEAR_FILTER = "saturate(1) brightness(1) blur(0px)";

function makeCover(mode: HandoffMode, id: string, calm: boolean): Cover {
  const meta = findDemo(id);
  const root = document.createElement("div");
  root.setAttribute("aria-hidden", "true");
  root.dataset.handoff = mode;
  css(root, {
    position: "fixed",
    inset: "0",
    overflow: "hidden",
    // `stay` keeps the site bar: it is the same bar on both pages. `pull`
    // takes the whole view.
    zIndex: mode === "stay" && !calm ? "55" : "95",
    contain: "strict",
  });

  const veil = document.createElement("div");
  css(veil, { position: "absolute", inset: "0", opacity: "0", background: meta.world.base });
  root.appendChild(veil);
  let flyer: HTMLElement | null = null;
  let rim: HTMLElement | null = null;

  if (calm) {
    // Nothing but the app's ground colour.
  } else if (mode === "pull") {
    // The app's first screen, as large as the view and a little out of focus:
    // what the dive ends on and what the page pulls back out of. It is one
    // bitmap, so moving it costs the compositor next to nothing, where
    // scaling the live app five times over made the arrival stutter.
    const r = coverRect();
    const plate = new Image();
    plate.src = plateUrl(id);
    plate.decoding = "sync";
    css(plate, {
      position: "absolute",
      left: `${r.x}px`,
      top: `${r.y}px`,
      width: `${r.w}px`,
      height: `${r.h}px`,
      // The site's reset caps every image at its container's width.
      maxWidth: "none",
      borderRadius: `${r.w * 0.108}px`,
      opacity: "0",
      filter: pullFilter(),
      willChange: "transform, opacity, filter",
    });
    root.appendChild(plate);
    flyer = plate;
    // The edge of the view runs to the app's own colour: the saturation the
    // dive has been building, at its fullest.
    rim = document.createElement("div");
    css(rim, {
      position: "absolute",
      inset: "0",
      opacity: "0",
      pointerEvents: "none",
      background: `radial-gradient(ellipse at center, transparent 32%, color-mix(in srgb, ${meta.world.accent} 60%, transparent) 100%)`,
    });
    root.appendChild(rim);
  } else {
    // The app's backdrop, laid out exactly as the page lays it out.
    const layer = document.createElement("div");
    css(layer, { position: "absolute", inset: "-2.5%" });
    const img = new Image();
    img.src = meta.backdrop.poster;
    css(img, {
      position: "absolute",
      inset: "0",
      width: "100%",
      height: "100%",
      objectFit: "cover",
    });
    layer.appendChild(img);
    veil.appendChild(layer);
  }

  document.body.appendChild(root);
  return { root, veil, flyer, rim };
}

/** A CSS phone showing the app's still, the same chassis the page uses. */
function makePhone(id: string, glass: Rect): HTMLElement {
  const meta = findDemo(id);
  const b = bezelFor(glass.w);
  const phone = document.createElement("div");
  phone.className = "vn-phone";
  phone.style.setProperty("--screen-n", String(glass.w));
  for (const [k, v] of Object.entries(meta.theme)) phone.style.setProperty(k, String(v));
  css(phone, {
    position: "absolute",
    left: `${glass.x - b}px`,
    top: `${glass.y - b}px`,
    willChange: "transform, opacity",
  });
  const g = document.createElement("div");
  g.className = "vn-phone__glass";
  const img = new Image();
  img.src = plateUrl(id);
  css(img, { display: "block", width: "100%", height: "100%" });
  const island = document.createElement("span");
  island.className = "vn-phone__island";
  const gloss = document.createElement("span");
  gloss.className = "vn-phone__gloss";
  g.append(img, island, gloss);
  phone.appendChild(g);
  return phone;
}

const fade = (el: HTMLElement, to: number, ms: number, delay = 0, easing = EASE.soft) =>
  el.animate([{ opacity: getComputedStyle(el).opacity }, { opacity: to }], {
    duration: ms,
    delay,
    easing,
    fill: "forwards",
  }).finished;

/** Transform that draws a box laid out at `at` on `as`, optionally turned. */
const flip = (at: Rect, as: Rect, rot = 0) =>
  `translate(${as.x + as.w / 2 - (at.x + at.w / 2)}px, ${as.y + as.h / 2 - (at.y + at.h / 2)}px) rotate(${rot}deg) scale(${as.w / at.w})`;

const rectOf = (el: Element): Rect => {
  const r = el.getBoundingClientRect();
  return { x: r.left, y: r.top, w: r.width, h: r.height };
};

/** The upright box of a turned element, from the box the browser reports. */
function uprightRect(el: HTMLElement, rot: number): Rect {
  const box = rectOf(el);
  const w0 = el.offsetWidth;
  const h0 = el.offsetHeight;
  const a = (Math.abs(rot) * Math.PI) / 180;
  const s = box.w / (w0 * Math.cos(a) + h0 * Math.sin(a)) || 1;
  const w = w0 * s;
  const h = h0 * s;
  return { x: box.x + box.w / 2 - w / 2, y: box.y + box.h / 2 - h / 2, w, h };
}

/* ─────────────────────────────── the handoff ────────────────────────────── */

type Active = {
  id: string;
  mode: HandoffMode;
  calm: boolean;
  keyboard: boolean;
  cover: Cover;
  phase: "leaving" | "going" | "arriving";
  cancelled: boolean;
  unlock: () => void;
  /** stay: where the stand-in phone's glass is. */
  glass: Rect | null;
  /** The "still loading" line, if the wait was long enough to show it. */
  line: HTMLElement | null;
  timer: number;
};

let active: Active | null = null;

export const handoffActive = () => active !== null;

function finish() {
  const a = active;
  if (!a) return;
  active = null;
  window.clearTimeout(a.timer);
  a.unlock();
  a.cover.root.remove();
  window.removeEventListener("popstate", cancelHandoff);
  window.removeEventListener("pageshow", cancelHandoff);
}

/** Drop everything at once: the visitor went somewhere else. */
export function cancelHandoff() {
  if (!active) return;
  active.cancelled = true;
  finish();
}

/** The homepage is going away. Only a problem if it was not us who left. */
export function handoffLeftHome() {
  if (active && active.phase === "leaving") cancelHandoff();
}

/** Keep the page where it is while the hero is being left. */
function lockScroll() {
  const stop = (e: Event) => e.preventDefault();
  const keys = (e: KeyboardEvent) => {
    if ([" ", "PageDown", "PageUp", "ArrowDown", "ArrowUp", "Home", "End"].includes(e.key))
      e.preventDefault();
  };
  window.addEventListener("wheel", stop, { passive: false });
  window.addEventListener("touchmove", stop, { passive: false });
  window.addEventListener("keydown", keys);
  return () => {
    window.removeEventListener("wheel", stop);
    window.removeEventListener("touchmove", stop);
    window.removeEventListener("keydown", keys);
  };
}

const wait = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms));

/**
 * Resolves once the browser is drawing steadily again.
 *
 * The first time the Applications page is drawn in a browser session, no
 * frame gets out for roughly half a second, script or no script (measured:
 * two gaps of about 400 and 200 ms, starting some 50 ms after the page
 * mounts, from any page, and gone on every later visit). An animation started
 * in that window loses its first half. So the arriving half waits here, under
 * the cover: on a first visit until frames have come on time for a tenth of a
 * second, on later visits for two frames.
 */
const DRAWN_KEY = "vn-apps-drawn";
function steadyFrames(limit = 1600) {
  let first = true;
  try {
    first = window.sessionStorage.getItem(DRAWN_KEY) !== "1";
    window.sessionStorage.setItem(DRAWN_KEY, "1");
  } catch {
    /* ignore */
  }
  const lead = first ? 140 : 0;
  const span = first ? 100 : 12;
  return new Promise<void>((resolve) => {
    const t0 = performance.now();
    let last = t0;
    let since = t0;
    const tick = (now: number) => {
      if (now - last >= 34) since = now;
      last = now;
      if ((now - t0 >= lead && now - since >= span) || now - t0 > limit) resolve();
      else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}

/** The site bar's dress over the app's world; see "the naming trap" in HANDOFF.md. */
function dressBar(tone: "dark" | "light") {
  const root = document.documentElement;
  if (tone === "dark") root.setAttribute("data-hero-theme", "dusk");
  else root.removeAttribute("data-hero-theme");
}

export type HandoffRequest = {
  id: string;
  origin: Origin;
  /** Opened from the keyboard: focus follows to the Applications page. */
  keyboard: boolean;
  /** Fetch everything the Applications page needs. May reject. */
  preload: () => Promise<unknown>;
  /** Change the route. */
  go: () => Promise<unknown>;
};

/**
 * Leave the hero for the Applications page. A second call while one is under
 * way does nothing, which is what makes a double click harmless.
 */
export async function startHandoff({ id, origin, keyboard, preload, go }: HandoffRequest) {
  if (active) return;
  const mode = readHandoffMode();
  const calm = origin.kind === "none" || reducedMotion();
  const meta = findDemo(id);
  const cover = makeCover(mode, id, calm);
  const a: Active = {
    id,
    mode,
    calm,
    keyboard,
    cover,
    phase: "leaving",
    cancelled: false,
    unlock: lockScroll(),
    glass: null,
    line: null,
    timer: 0,
  };
  active = a;
  mark("click");
  window.addEventListener("popstate", cancelHandoff);
  window.addEventListener("pageshow", cancelHandoff);

  // On a slow line the cover may have to hold for seconds. After a beat it
  // says so, quietly: a thin line along the foot of the view, in the app's
  // own ink. On an ordinary line it never appears.
  window.setTimeout(() => {
    if (active !== a || a.phase === "arriving") return;
    const line = document.createElement("div");
    css(line, {
      position: "absolute",
      left: "0",
      right: "0",
      bottom: "0",
      height: "2px",
      overflow: "hidden",
      opacity: "0",
    });
    const run = document.createElement("div");
    css(run, { width: "30%", height: "100%", background: meta.world.ink, opacity: "0.55" });
    line.appendChild(run);
    cover.root.appendChild(line);
    void fade(line, 1, 400);
    if (!calm) {
      run.animate([{ transform: "translateX(-100%)" }, { transform: "translateX(334%)" }], {
        duration: 1500,
        iterations: Infinity,
        easing: EASE.inOut,
      });
    } else {
      run.style.width = "100%";
    }
    a.line = line;
  }, 1600);

  // Start fetching on the click, so the animation and the network overlap.
  const ready = Promise.race([preload().catch(() => undefined), wait(MS.patience)]);

  let leaving: Promise<unknown>;
  if (calm) {
    leaving = fade(cover.veil, 1, MS.calmOut);
  } else if (mode === "pull") {
    leaving = leavePull(a, origin);
  } else {
    leaving = leaveStay(a, origin);
  }

  await Promise.all([leaving.catch(() => undefined), ready]);
  if (a.cancelled) return;
  mark("covered");

  a.phase = "going";
  if (mode === "stay" || calm) dressBar(meta.world.tone);
  try {
    await go();
  } catch {
    cancelHandoff();
    return;
  }
  if (a.cancelled) return;
  mark("gone");
  a.unlock();
  a.unlock = () => {};
  // The page claims the arrival when it mounts. If it never does (the visitor
  // was sent somewhere else), let go of the cover rather than hold it forever.
  a.timer = window.setTimeout(() => {
    if (active === a && a.phase === "going") void fade(cover.root, 0, 200).then(finish);
  }, 1500);
}

/** pull, on the hero: into the screen. */
function leavePull(a: Active, origin: Origin) {
  const { cover } = a;
  const { veil, flyer: plate, rim } = cover;
  const target = coverRect();
  const hero = document.querySelector<HTMLElement>(".vn-hero");
  if (!plate || !rim) return Promise.resolve();

  // The colours run hot as the view closes in. One filter on the hero covers
  // the sky, the words and the phones alike.
  hero?.animate(
    [{ filter: "saturate(1) brightness(1)" }, { filter: "saturate(2.4) brightness(1.08)" }],
    { duration: MS.dive, easing: EASE.in, fill: "forwards" },
  );

  // The dive does not stop when the screen fills the view: the pull carries
  // on inward and spends itself, the way anything moving that fast would. The
  // first segment leaves fast and slows over 1.2 s. That is longer than the
  // page takes to arrive even on the first visit of a session (about half a
  // second, measured), so the view is still travelling when the surfacing
  // takes it over and turns the same motion round. An earlier version drifted 7% in three seconds here, which
  // read as a standstill of a third of a second in the middle of the move.
  // On a slow line the second segment keeps a slow drift going.
  const hang = () => {
    plate.style.transform = "";
    void plate.animate(
      [
        { transform: "scale(1)", easing: "cubic-bezier(0.15, 0.6, 0.35, 1)" },
        { transform: "scale(1.62)", offset: 0.137, easing: "cubic-bezier(0.2, 0.6, 0.3, 1)" },
        { transform: "scale(1.78)" },
      ],
      { duration: 8750, fill: "forwards" },
    );
  };

  if (origin.kind === "orbit") {
    // The camera does the travelling; the cover takes over for the last
    // stretch. Its picture rides exactly on the 3D phone's screen while it
    // comes in, so the two are one image and the hand-over cannot be seen.
    const at = MS.dive * 0.62;
    const over = MS.dive * 0.38;
    return Promise.all([
      origin.run("pull", target, MS.dive, plate),
      fade(veil, 1, over, at, "linear"),
      fade(plate, 1, over, at, "linear"),
      fade(rim, 1, over * 1.4, at * 0.8, "linear"),
    ]).then(hang);
  }

  if (origin.kind === "dom") {
    // No camera here: the screen itself grows out of the phone until it is
    // the visitor's own screen.
    const glass = origin.phone.querySelector<HTMLElement>(".vn-phone__glass") ?? origin.phone;
    const from = uprightRect(glass, origin.rot);
    plate.style.opacity = "1";
    return Promise.all([
      plate.animate(
        [
          { transform: flip(target, from, origin.rot), filter: CLEAR_FILTER },
          { transform: "none", filter: pullFilter() },
        ],
        { duration: MS.dive, easing: EASE.in, fill: "backwards" },
      ).finished,
      fade(veil, 1, MS.dive * 0.5, MS.dive * 0.5, "linear"),
      fade(rim, 1, MS.dive * 0.6, MS.dive * 0.4, "linear"),
    ]).then(hang);
  }
  return Promise.resolve();
}

/** stay, on the hero: the phone goes to its place and its world comes in. */
function leaveStay(a: Active, origin: Origin) {
  const { cover, id } = a;
  const glass = predictGlassRect();
  a.glass = glass;
  const phone = makePhone(id, glass);
  cover.root.appendChild(phone);
  cover.flyer = phone;
  const meta = findDemo(id);

  // The words step back as the phone they were about takes the stage.
  document.querySelector<HTMLElement>(".vn-hero-copy")?.animate([{ opacity: 1 }, { opacity: 0 }], {
    duration: 260,
    easing: EASE.soft,
    fill: "forwards",
  });

  if (origin.kind === "orbit") {
    // The real 3D phone makes the flight, quickly and with a soft landing.
    // Once it is all but there, the app's world dissolves in over the hero
    // with a stand-in phone on exactly the same spot: world and stand-in fade
    // as one, so at every moment there is one whole phone on screen.
    cover.veil.style.opacity = "1";
    cover.root.style.opacity = "0";
    const flight = MS.carry * 0.72;
    const dissolve = MS.carry * 0.56;
    window.setTimeout(
      () => {
        if (!a.cancelled) dressBar(meta.world.tone);
      },
      MS.carry - dissolve / 2,
    );
    return Promise.all([
      origin.run("stay", glass, flight),
      fade(cover.root, 1, dissolve, MS.carry - dissolve),
    ]);
  }

  if (origin.kind === "dom") {
    // A CSS phone is the same chassis the page uses, so the stand-in simply
    // takes its place and flies.
    const from = uprightRect(origin.phone, origin.rot);
    const b = bezelFor(glass.w);
    const at: Rect = {
      x: glass.x - b,
      y: glass.y - b,
      w: glass.w + b * 2,
      h: glass.h + b * 2,
    };
    origin.phone.style.visibility = "hidden";
    window.setTimeout(() => {
      if (!a.cancelled) dressBar(meta.world.tone);
    }, MS.carry * 0.5);
    return Promise.all([
      phone.animate([{ transform: flip(at, from, origin.rot) }, { transform: "none" }], {
        duration: MS.carry,
        easing: EASE.inOut,
        fill: "backwards",
      }).finished,
      fade(cover.veil, 1, MS.carry * 0.7, MS.carry * 0.15),
    ]);
  }
  return Promise.resolve();
}

/* ─────────────────────────────── the arrival ────────────────────────────── */

export type Arrival = {
  mode: HandoffMode;
  calm: boolean;
  /**
   * Play the arriving half. `device` is the element that holds the live phone
   * (it is the one that gets moved); `glass` is the phone's screen. `begin`
   * is called at the moment the cover starts to let go, which is the page's
   * cue to bring its own parts in. Resolves when the page is fully itself.
   */
  run: (els: { device: HTMLElement; glass: HTMLElement; begin: () => void }) => Promise<void>;
};

/** Called by the Applications page as it mounts. One arrival per handoff. */
export function claimArrival(id: string): Arrival | null {
  const a = active;
  if (!a || a.phase !== "going" || a.id !== id) return null;
  a.phase = "arriving";
  window.clearTimeout(a.timer);
  // Whatever happens on the page, the cover must not outlive the arrival.
  a.timer = window.setTimeout(finish, 4000);

  const run: Arrival["run"] = async ({ device, glass, begin }) => {
    if (active !== a) return;
    await steadyFrames();
    if (active !== a) return;
    mark("run");
    a.line?.remove();
    begin();
    const { cover } = a;
    if (a.keyboard) {
      document.getElementById(`ax-tab-${a.id}`)?.focus({ preventScroll: true });
    }
    if (a.calm) {
      await fade(cover.root, 0, MS.calmIn);
    } else if (a.mode === "pull" && cover.flyer && cover.rim) {
      // Out of the screen. The picture the dive ended on comes down onto the
      // live phone's glass and clears as it goes; the live phone, chassis and
      // all, makes the same move underneath it, so the edge of the phone
      // slides into view around the picture. Then the picture lets go and
      // what is left is the app itself, showing the same screen.
      const plate = cover.flyer;
      const to = rectOf(glass);
      const from = coverRect();
      const held = getComputedStyle(plate).transform;
      // A short ease in before the long ease out: the view is still moving
      // inward when this starts, and has to turn round rather than snap.
      const move = {
        duration: MS.surface,
        easing: "cubic-bezier(0.22, 0.1, 0.14, 1)",
        fill: "forwards" as const,
      };
      const out = plate.animate(
        [
          { transform: held === "none" ? "scale(1)" : held, filter: pullFilter() },
          { offset: 0.55, filter: CLEAR_FILTER },
          { transform: flip(from, to), filter: CLEAR_FILTER },
        ],
        move,
      ).finished;
      // The live phone only settles the last little way. Drawing the real
      // app at five times its size, to make the whole move with the picture,
      // cost a third of a second of dropped frames at the worst moment.
      device.animate(
        [
          { transform: "scale(1.14)", opacity: 0 },
          { offset: 0.35, opacity: 1 },
          { transform: "none", opacity: 1 },
        ],
        { duration: MS.surface, easing: EASE.out },
      );
      void fade(cover.veil, 0, MS.surface * 0.32, 0, "linear");
      void fade(cover.rim, 0, MS.surface * 0.5, 0, "linear");
      await out;
      await fade(plate, 0, 160);
    } else {
      // The phone is already there. Take up whatever the forecast missed, then
      // let the page through.
      const to = rectOf(glass);
      const at = a.glass;
      const phone = cover.flyer;
      if (
        at &&
        phone &&
        (Math.abs(to.x - at.x) > 0.5 || Math.abs(to.y - at.y) > 0.5 || Math.abs(to.w - at.w) > 0.5)
      ) {
        await phone.animate([{ transform: "none" }, { transform: flip(at, to) }], {
          duration: 240,
          easing: EASE.inOut,
          fill: "forwards",
        }).finished;
      }
      await fade(cover.root, 0, MS.settle);
    }
    mark("done");
    if (active === a) finish();
  };

  return { mode: a.mode, calm: a.calm, run };
}
