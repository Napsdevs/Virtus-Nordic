import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useLoader, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { APPLICATIONS, pick } from "../../../lib/applications";
import { useLang } from "../../../lib/language";
import { getQuality, stepDown } from "../../../lib/quality";
import type { HandoffMode, Origin, Rect } from "../../../lib/handoff";
import { PhoneModel, type Finish } from "./device/PhoneModel";
import { BLOOM_RIGS, StudioLighting, type StudioVariant } from "./device/Studio";

/**
 * The hero carousel: five devices orbiting a shared centre, each facing
 * radially outward so whichever swings nearest presents its screen.
 *
 * ── Hovering ──────────────────────────────────────────────────────────────
 * Pointing at a device pulls it out of the ring, through a full revolution, to
 * centre stage squared up to the camera. The ring itself never stops, and the
 * hovered device never stops travelling its own lap either — staging is a blend
 * away from a position that keeps advancing underneath it. That is what lets it
 * drop back into formation in exactly the right place, however long it was held
 * out, with no bookkeeping.
 *
 * ── The accessibility problem, and how it is solved ───────────────────────
 * A <canvas> contains nothing focusable and nothing a screen reader can see,
 * so the interaction contract cannot live in the 3D scene. Instead a list of
 * five REAL buttons sits over the canvas, and each frame every device projects
 * its world position to screen space and writes it onto its own button. The
 * buttons are the interaction; the canvas is just what you look at.
 *
 * That keeps pointer, hover, focus, Enter and Space all landing on one real
 * control per concept, in DOM order, with a proper accessible name — the same
 * contract the CSS hero had, unchanged.
 *
 * Positions are written straight to element style in the render loop rather
 * than through React state: this runs at frame rate, and setState per frame
 * would re-render the whole hero sixty times a second.
 *
 * ── Fallback ─────────────────────────────────────────────────────────────
 * This component only ever mounts on a pointer-capable wide viewport with
 * working WebGL (see HeroDevices in routes/index.tsx). Everywhere else the
 * original CSS field stays exactly as it was, which is also what happens if
 * WebGL fails, if a phone is used, or if JavaScript never runs.
 */

const MM = 0.1; // 1 scene unit = 10mm
const BODY_W = 71.5 * MM;
/** Device height in scene units, i.e. after the NORMALISE scale below. */
const DEVICE_H = 149.6 * MM;
/** Scene scale for the phone models. 0.9518 is the width of the first exports;
 *  the current models are the same 1.90 units tall, so keeping it keeps every
 *  phone the same height on screen (they are 2% narrower, at real proportions). */
const NORMALISE = BODY_W / 0.9518;

/**
 * The row: the still hero's other arrangement. Five phones side by side, all
 * showing their screens, each a click away from its demo.
 *   gap  centre to centre, scene units (a phone is BODY_W wide);
 *   z    how near the camera the row stands, as the ring measures depth;
 *   bow  how far each step from the middle sets a phone back;
 *   fan  how far each step from the middle turns a phone outward, radians;
 *   dy   the row's height against the ring's centre.
 */
const LINEUP = { gap: 9.8, z: 30, bow: 1.6, fan: -0.16, dy: -1.6 };

const FINISHES: Finish[] = ["graphite", "copper", "silver", "green", "navy"];

/** Tuned in the lab (see /lab/orbit) and frozen here. */
const ORBIT = {
  /** Scene units from centre. */
  radius: 22.6,
  /** Vertical travel as a fraction of radius: one rise and fall per lap.
   *  Shallower than it was, because the devices are considerably larger now:
   *  at 0.34 the top of the arc climbed behind the hero copy, where a bright
   *  screen sits under cream text with no scrim to separate them. */
  rise: 0.14,
  /** Degrees per second of phase. A lap is 360/speed seconds. */
  speed: 8,
  /** How much a device slows as it reaches the front, 0..1. */
  dwell: 0.82,
  /** Width of that slow stretch as a fraction of a lap. Narrow, so devices do
   *  not pile up at the front and present several screens at once. */
  dwellWidth: 0.055,
  /** Camera distance. Everything below is derived from one target: the nearest
   *  device should render ~45% of viewport height. Apparent height is
   *  DEVICE_H * canvasH / (2 * dist * tan(fov/2)), and the canvas is the hero,
   *  now 114svh — so with dist ≈ 78 the front device measures ~0.45vh. It read
   *  as distant at the previous 120. */
  cameraZ: 101,
  fov: 27,
  /** Pushes the formation down so it arcs below the hero copy rather than
   *  through it. Derived, not guessed: for the nearest device's centre to land
   *  at ~70% of viewport height, y = ndc * dist * tan(fov/2). Negative is
   *  down. */
  centreY: -4.5,
};

/**
 * Centre stage: where a hovered device flies to.
 *
 * Always at z 30, nearer the camera than the ring's own front (radius 22.6),
 * so nothing in the ring can ever pass in front of the phone whose caption is
 * showing. What changes with the window is the phone's SIZE there, not its
 * depth: an earlier version made it fit a short window by pushing it further
 * away, which put it inside the ring, and the phone at the front of the ring
 * then stood in front of it under the other phone's caption.
 */
const STAGE = { y: -2.25, z: 30 };

/** Room kept around the phones, in px.
 *  - `gap`: between a staged phone and its caption (the caption's own offset
 *    in applications.css, .vn-orbit-label).
 *  - `foot`: under the caption, to the bottom of the window.
 *  - `cta`: between the CTA row and a staged phone.
 *  - `step`: how far above a staged phone's foot the ring's own foot stands
 *    while a phone is staged.
 *  - `caption`: the caption's height until it has been measured.
 *  `tallest` is a staged phone's height as a fraction of the window. */
const ROOM = { gap: 20, foot: 14, cta: 16, step: 12, caption: 40, tallest: 0.5 };

/** The ring's front phone has to clear the CTA row by more than its own
 *  height: all the phones bob, and the ones to the right of the front ride
 *  higher (ORBIT.rise). Both as fractions of the front phone's height. */
const RING_HEADROOM = { bob: 0.04, rise: 0.15 };

const TAN_HALF_FOV = Math.tan((ORBIT.fov * Math.PI) / 360);

/** How the scene is fitted to this window; see fitScene. */
type Fit = {
  /** The ring's scale: its radius and its phones alike. */
  k: number;
  /** How far the ring is moved down (negative) to stand where it should. */
  dy: number;
  /** The ring's tilt, ORBIT.rise at rest. */
  rise: number;
  /** The same two with no phone staged: where a staged phone's slot was when
   *  the pointer found it. */
  k0: number;
  dy0: number;
  /** A staged phone's scale and height in the scene. */
  s: number;
  sy: number;
};

/**
 * Fit the ring and the stage to the window that is really there.
 *
 * The copy above the phones is sized by the window's width; the phones are
 * sized by its height. On a short, wide window (a laptop at 100% zoom, once
 * the browser's own bars are taken off) there is less room under the buttons
 * than the phones need, and they ran up behind the buttons and off the foot.
 *
 * So both are worked out from the room there is, every frame:
 * - The ring keeps its foot where it is, and shrinks (radius and phones
 *   together) until the phones at its front clear the CTA row.
 * - A staged phone stands on the room its caption needs, two lines or three,
 *   and is as tall as fits between that and the CTA row.
 * - While a phone is staged (`recede`, 0 to 1) the ring steps back: its foot
 *   rises to just above the staged phone's and it levels out (its left side
 *   otherwise rides lower than its front), so no phone in the ring can hang
 *   down over the caption. Before this, the phone at the front of the ring
 *   ended a few pixels above another phone's caption and read as its owner.
 * Under reduced motion nothing is staged, so the ring itself leaves the
 * caption's room under it.
 */
function fitScene(
  out: Fit,
  canvasH: number,
  copyBottom: number | null,
  caption: number,
  reduced: boolean,
  recede: number,
) {
  out.k = out.k0 = 1;
  out.dy = out.dy0 = 0;
  out.rise = ORBIT.rise;
  out.s = 1;
  out.sy = STAGE.y;
  if (typeof window === "undefined" || copyBottom === null) return out;
  const vh = Math.min(window.innerHeight, canvasH);
  const T = TAN_HALF_FOV;
  const under = (caption || ROOM.caption) + ROOM.gap + ROOM.foot;

  // The stage.
  const ds = ORBIT.cameraZ - STAGE.z;
  const full = (DEVICE_H * canvasH) / (2 * ds * T);
  const stand = vh - under;
  const hs = Math.max(
    full * 0.45,
    Math.min(full, vh * ROOM.tallest, stand - copyBottom - ROOM.cta),
  );
  out.s = hs / full;
  out.sy = (1 - ((stand - hs / 2) / canvasH) * 2) * ds * T;

  // The ring. Its front phone at full size, in px from the top of the canvas.
  const d1 = ORBIT.cameraZ - ORBIT.radius;
  const h1 = (DEVICE_H * canvasH) / (2 * d1 * T);
  const b1 = (0.5 - ORBIT.centreY / (2 * d1 * T)) * canvasH + h1 / 2;
  // tilt: 1 for the ring as it turns at rest, 0 for a level one.
  const ring = (foot: number, tilt: number) => {
    const h = Math.max(
      h1 * 0.4,
      Math.min(
        h1,
        (foot - copyBottom - ROOM.cta) / (1 + RING_HEADROOM.bob + RING_HEADROOM.rise * tilt),
      ),
    );
    const k = (h * 2 * T * ORBIT.cameraZ) / (DEVICE_H * canvasH + h * 2 * T * ORBIT.radius);
    const d = ORBIT.cameraZ - ORBIT.radius * k;
    return { k, dy: (1 - ((foot - h / 2) / canvasH) * 2) * d * T - ORBIT.centreY };
  };
  // Under reduced motion the caption goes under a phone where it stands in
  // the ring, and the ones left of the front stand lower than the front.
  const free = Math.min(b1, vh - (reduced ? under + h1 * RING_HEADROOM.rise : ROOM.foot));
  const rest = ring(free, 1);
  out.k = out.k0 = rest.k;
  out.dy = out.dy0 = rest.dy;
  if (recede > 0) {
    const back = ring(Math.min(free, stand - ROOM.step), 0);
    const m = recede * recede * (3 - 2 * recede);
    out.k += (back.k - out.k) * m;
    out.dy += (back.dy - out.dy) * m;
    out.rise = ORBIT.rise * (1 - m);
  }
  return out;
}

/** Time constants for the flight out and back, in seconds. Out is a little
 *  slower: arriving should feel decisive, leaving should feel like release. */
const STAGE_TAU = { in: 0.17, out: 0.24 };

/**
 * Scrolling the hero: the copy stays pinned for one screen of scroll while the
 * ring rises up past it and out of the top of the frame. Scroll back up and it
 * comes back down. Nothing moves on a timer; the scroll is the cause, which is
 * what makes the motion read as one piece rather than a trick.
 *
 * Every phone follows its share of the lift on its own spring, a little under
 * critically damped, so it lags, overshoots by about a tenth and settles. Far
 * phones are given softer springs than near ones, so the near ones answer the
 * scroll first: the same order as the parallax, which is what makes the ring
 * read as a body with depth. Scrolling also spins the ring like a flywheel,
 * and the spin coasts back to cruise.
 *
 * The depth is real. The copy (headline and CTAs) is given a place in the
 * scene, COPY_Z, the ring's own centre, so the ring wraps around it.
 * CopyOccluder writes the copy's glyphs and button outlines into the depth
 * buffer there, and the canvas sits above the copy in the page. A phone nearer
 * than COPY_Z paints over the words; one further away fails the depth test
 * exactly where the letters are, so the real HTML text shows through it.
 * Perspective does the rest: the near half of the ring moves further on screen
 * for the same lift, so the front phones sweep up across the words and the far
 * ones pass behind them.
 *
 * The pinned stretch itself is CSS (.vn-hero-pin in applications.css); this
 * file only reads how far through it the page is.
 */
const COPY_Z = 0;

const SCROLL = {
  /** Scene units the ring rises over the pinned stretch: enough to carry the
   *  farthest slot clear of the top of the frame. */
  lift: 46,
  /** Spring stiffness, back slot to front slot, in 1/s^2. */
  stiffBack: 34,
  stiffFront: 64,
  /** Damping ratio. Under 1 is what gives the bop; at 0.55 a phone overshoots
   *  a sudden stop by about a tenth of the distance and settles in a second. */
  damping: 0.55,
  /** Spin the scroll gives the ring: degrees per second added for each whole
   *  pinned stretch scrolled, in either direction, and the time constant it
   *  coasts back to cruise on, in seconds. */
  spinGain: 50,
  spinCoast: 1.2,
  /** Pointer and staging stay off while a phone is further than this from its
   *  resting height, in scene units: a phone in flight is not a target. */
  restBand: 0.25,
  /** Pitch a moving phone takes per scene unit per second of vertical speed,
   *  in radians, and its limit: secondary motion, the phone leaning into its
   *  own movement and rocking as the spring settles. */
  tiltPerSpeed: 0.004,
  tiltMax: 0.09,
};

/** At rest, the phones float on one slow wave that runs round the ring: each
 *  peaks a little after the one ahead of it. Small enough never to reach the
 *  copy; faded in after the entrance so it cannot jolt a phone as it merges. */
const BOB = { amp: 0.45, period: 3.6, fadeIn: 3 };

/** C2-smooth 0 -> 1, so nothing faded with it starts or stops with a jolt. */
const smootherstep = (x: number) => {
  const t = x < 0 ? 0 : x > 1 ? 1 : x;
  return t * t * t * (t * (t * 6 - 15) + 10);
};

/** What CopyOccluder shares with the ring. */
type CopyDepth = {
  /** The copy's box (headline and CTAs) in canvas px, for keeping phones
   *  behind it inert. Null until it has been measured. */
  box: { l: number; t: number; r: number; b: number } | null;
};

/** `letterSpacing` on a 2D context is newer than some DOM typings. */
type Ctx2D = CanvasRenderingContext2D & { letterSpacing?: string };

/**
 * Draws the hero copy's ink into a 2D canvas, white on transparent, exactly
 * where the browser laid it out: every word of the headline and the CTA
 * labels, and the CTA outlines. Each word is drawn at its own measured
 * rectangle and scaled to that rectangle's width, so line breaks, balance,
 * centring, letter-spacing and capitals are the browser's own rather than a
 * re-implementation of them.
 */
function drawCopyMask(copy: HTMLElement, host: HTMLElement) {
  const box = copy.getBoundingClientRect();
  const hostBox = host.getBoundingClientRect();
  if (!box.width || !box.height) return null;
  const PAD = 8;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil((box.width + PAD * 2) * dpr);
  canvas.height = Math.ceil((box.height + PAD * 2) * dpr);
  const ctx = canvas.getContext("2d") as Ctx2D | null;
  if (!ctx) return null;
  ctx.scale(dpr, dpr);
  ctx.translate(PAD - box.left, PAD - box.top);
  ctx.fillStyle = "#fff";
  ctx.strokeStyle = "#fff";
  ctx.lineJoin = "round";

  // Every edge below gets half a pixel of growth all round, so a phone behind
  // the copy never cuts into the anti-aliased edge of a letter or a line.
  for (const btn of copy.querySelectorAll<HTMLElement>(".vn-hero-ctas > *")) {
    const r = btn.getBoundingClientRect();
    const cs = getComputedStyle(btn);
    const bw = parseFloat(cs.borderTopWidth) || 0;
    if (!r.width || !bw) continue;
    ctx.lineWidth = bw + 1;
    ctx.beginPath();
    ctx.roundRect(
      r.left + bw / 2,
      r.top + bw / 2,
      r.width - bw,
      r.height - bw,
      parseFloat(cs.borderTopLeftRadius) || 0,
    );
    ctx.stroke();
  }

  ctx.lineWidth = 1;
  const range = document.createRange();
  const walker = document.createTreeWalker(copy, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode() as Text | null; n; n = walker.nextNode() as Text | null) {
    const el = n.parentElement;
    if (!el) continue;
    const cs = getComputedStyle(el);
    ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    ctx.letterSpacing = cs.letterSpacing === "normal" ? "0px" : cs.letterSpacing;
    const upper = cs.textTransform === "uppercase";
    for (const m of n.data.matchAll(/\S+/g)) {
      const at = m.index ?? 0;
      range.setStart(n, at);
      range.setEnd(n, at + m[0].length);
      const r = range.getClientRects()[0];
      if (!r || !r.width) continue;
      const word = upper ? m[0].toUpperCase() : m[0];
      const fm = ctx.measureText(word);
      const asc = fm.fontBoundingBoxAscent;
      const desc = fm.fontBoundingBoxDescent;
      ctx.save();
      ctx.translate(r.left, r.top + (r.height - (asc + desc)) / 2 + asc);
      ctx.scale(r.width / fm.width, 1);
      ctx.fillText(word, 0, 0);
      ctx.strokeText(word, 0, 0);
      ctx.restore();
    }
  }

  const l = box.left - hostBox.left;
  const t = box.top - hostBox.top;
  return {
    canvas,
    rect: { l: l - PAD, t: t - PAD, w: box.width + PAD * 2, h: box.height + PAD * 2 },
    box: { l, t, r: l + box.width, b: t + box.height },
  };
}

/**
 * The copy's stand-in inside the scene: a plane at COPY_Z that writes depth
 * where the headline and CTAs have ink and nothing else. It never writes
 * colour, so it is invisible; all it does is stop a phone further away than
 * the words from painting over them.
 *
 * Rebuilt whenever the copy could have moved: once the fonts and its entrance
 * have settled (the entrance is held paused until the ring cues it, and
 * `finished` waits for that), when it or the canvas resizes, when its text
 * changes with the language toggle, and when a CTA's hover lift settles. The previous mask stays in place until the
 * new one is ready, so a rebuild never leaves a gap.
 */
function CopyOccluder({
  copyRef,
  transitRef,
}: {
  copyRef: { current: CopyDepth };
  transitRef: { current: Transit | null };
}) {
  const mesh = useRef<THREE.Mesh>(null);
  const { camera, size, gl } = useThree();
  const [tex, setTex] = useState<THREE.CanvasTexture | null>(null);
  const rectRef = useRef<{ l: number; t: number; w: number; h: number } | null>(null);
  const buildRef = useRef<() => void>(() => {});

  useEffect(() => {
    const copy = document.querySelector<HTMLElement>(".vn-hero .vn-hero-copy");
    if (!copy) return;
    let disposed = false;
    let ticket = 0;
    let current: THREE.CanvasTexture | null = null;

    const build = async () => {
      const mine = ++ticket;
      await document.fonts.ready;
      const settling = copy
        .getAnimations({ subtree: true })
        .filter((a) => a.effect?.getComputedTiming().endTime !== Infinity);
      await Promise.all(settling.map((a) => a.finished.catch(() => undefined)));
      if (disposed || mine !== ticket) return;
      const result = drawCopyMask(copy, gl.domElement);
      if (!result) return;
      const next = new THREE.CanvasTexture(result.canvas);
      next.generateMipmaps = false;
      next.minFilter = THREE.LinearFilter;
      next.magFilter = THREE.LinearFilter;
      current?.dispose();
      current = next;
      rectRef.current = result.rect;
      copyRef.current.box = result.box;
      setTex(next);
    };
    buildRef.current = () => void build();
    void build();

    const ro = new ResizeObserver(() => void build());
    ro.observe(copy);
    const mo = new MutationObserver(() => void build());
    mo.observe(copy, { subtree: true, childList: true, characterData: true });
    // A hovered CTA lifts a couple of pixels. The pointer often rests on one
    // while the page is scrolled, so its outline in the mask has to follow it
    // there and back, or a phone behind it would cut the line just under it.
    const settle = () => void build();
    copy.addEventListener("transitionend", settle);
    copy.addEventListener("transitioncancel", settle);
    return () => {
      disposed = true;
      ro.disconnect();
      mo.disconnect();
      copy.removeEventListener("transitionend", settle);
      copy.removeEventListener("transitioncancel", settle);
      current?.dispose();
    };
  }, [gl, copyRef]);

  // A wider or taller canvas moves the copy relative to it even when the
  // copy's own box does not change.
  useEffect(() => {
    buildRef.current();
  }, [size.width, size.height]);

  useFrame(() => {
    const m = mesh.current;
    const r = rectRef.current;
    if (!m || !r) return;
    // Once a phone is on its way out of the hero the words are leaving too,
    // and the camera may no longer be where this plane was measured from.
    if (transitRef.current) {
      m.visible = false;
      return;
    }
    // The frustum's half-height at the copy's depth; the camera looks straight
    // down -z, so canvas px map onto that plane linearly.
    const halfH =
      (camera.position.z - COPY_Z) *
      Math.tan(((camera as THREE.PerspectiveCamera).fov * Math.PI) / 360);
    const halfW = halfH * (size.width / size.height);
    m.position.set(
      ((r.l + r.w / 2) / size.width) * 2 * halfW - halfW,
      halfH - ((r.t + r.h / 2) / size.height) * 2 * halfH,
      COPY_Z,
    );
    m.scale.set((r.w / size.width) * 2 * halfW, (r.h / size.height) * 2 * halfH, 1);
  });

  if (!tex) return null;
  return (
    // Drawn first, so its depth is in place before any phone is tested
    // against it.
    <mesh ref={mesh} renderOrder={-10} frustumCulled={false}>
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial map={tex} alphaTest={0.5} colorWrite={false} toneMapped={false} />
    </mesh>
  );
}

/**
 * The entrance: a conveyor feeding a whirling ring, one phone at a time.
 *
 * Every phone travels the same straight, fixed line: off-screen left to the
 * GATE, the right-hand side of the ring. It merges at the exact moment its own
 * slot sweeps through that point — merges are driven by ring rotation, not by
 * a clock. Between one merge and the next the ring turns exactly `spacing`
 * degrees (a full lap plus one slot), so each phone hooks on one slot directly
 * behind the one before it and the queue assembles nose to tail; and because
 * the boarding speed is constant, the arrival tempo is a metronome by
 * construction: spacing / boardSpeed seconds per phone, exactly. The earlier
 * version timed entries with a clock and let each phone chase its own whirling
 * slot — tempos drifted and the flights wobbled; this one cannot do either.
 *
 * Boarding runs at two laps a second — the blur — and the moment the last
 * phone merges, the speed decays on one exponential to the cruising 8°/s.
 *
 * A phone's rotation is the carousel rule from its first frame, so it is
 * already spinning about its own axis as it crosses. Its flight ends AT the
 * gate at the exact moment its slot arrives, so position is continuous at the
 * merge — the velocity change there is deliberate: the spiral snatches it.
 *
 * The dwell fade (see the angle computation in Device) is what keeps the fast
 * ring turning uniformly instead of lurching five times a lap; the dwell
 * returns as the ring slows. Everything here is tuned against
 * art-source/capture-hero.mjs and probe-hero.mjs — change a number, run them
 * again.
 */
const INTRO = {
  /** Degrees the ring turns between one merge and the next: one lap plus one
   *  slot, so every phone joins directly behind the previous one. */
  spacing: 360 + 360 / APPLICATIONS.length,
  /** The slot angle at which a phone merges, in degrees — the ring's right
   *  side, just short of its rightmost point so the slot is still moving
   *  rightward as it takes the phone. */
  gate: 80,
  /** Seconds for one phone's crossing from off-screen to the gate. Longer than
   *  the tempo on purpose: the next phone sets off while the previous one is
   *  still crossing, so the line always carries evenly spaced traffic — it is
   *  the belt, not a queue of solo runs. */
  glide: 0.9,
  /** Lap speed while boarding, degrees per second. Constant — that is what
   *  makes the tempo exact — and two laps a second, which is the blur. */
  boardSpeed: 720,
  /** Seconds for the post-boarding decay towards cruise. */
  decay: 1.0,
  /** Below this multiple of the cruising speed the devices become targetable.
   *  A threshold rather than a timeout, so it tracks the speed curve if it is
   *  retuned. */
  grabbable: 4,
  /** Clearance beyond the frustum edge, in scene units. A device is 7.15 wide,
   *  so this puts its trailing edge 3.4 units clear — and the frustum is
   *  measured each frame rather than tuned once, so entry is off-screen at
   *  every aspect. */
  margin: 7,
};

/** Where the conveyor delivers: the gate's fixed position in world space. */
const GATE = (() => {
  const a = (INTRO.gate * Math.PI) / 180;
  return {
    x: Math.sin(a) * ORBIT.radius,
    y: Math.sin(a) * ORBIT.radius * ORBIT.rise + ORBIT.centreY,
    z: Math.cos(a) * ORBIT.radius,
  };
})();

/** Boarding order. Slot angles grow with index, so "one slot directly behind
 *  the previous phone" means descending index: 0, 4, 3, 2, 1. */
const mergeK = (i: number) => (APPLICATIONS.length - i) % APPLICATIONS.length;
/** When the k-th merge happens, in seconds. The first flight starts at t = 0 —
 *  no dead air — and lands `glide` later; each subsequent merge is exactly one
 *  tempo after the previous. */
const mergeTime = (k: number) => INTRO.glide + (INTRO.spacing / INTRO.boardSpeed) * k;
const BOARD_END = mergeTime(APPLICATIONS.length - 1);
/** Spin at t = 0, chosen so that slot k is at the gate precisely at
 *  mergeTime(k): spin(t) = SPIN_FROM + boardSpeed * t while boarding, and
 *  SPIN_FROM + boardSpeed * mergeTime(0) = gate by construction. */
const SPIN_FROM = INTRO.gate - INTRO.boardSpeed * INTRO.glide;

/** The crossing: gathers speed off-screen, sails, and settles onto the gate. */
const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const clamp01 = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t);

/**
 * When the hero copy is cued in, in seconds of entrance time.
 *
 * Mid-spin, a beat after the last phone has merged. The ring is still turning
 * better than a lap a second at this point, and the copy arrives slowly
 * against it — the contrast is the point, and the calmer the words land the
 * faster the carousel reads.
 *
 * This is the reverse of what the hero did before, where the ring waited for
 * the copy on the grounds that gating words behind WebGL is the preloader
 * mistake in a different hat. That objection has not gone away; it has been
 * accepted in exchange for the composition. What keeps it honest is that the
 * trade is confined to browsers that actually get an entrance: the CSS hold is
 * scoped to the same conditions canRunOrbit tests, and HeroDevices releases
 * the copy immediately anywhere the orbit will not run — and on a backstop
 * timer if the models never arrive.
 */
const HERO_CUE_AT = BOARD_END + 0.4;

/** When the resting float starts to fade in: once the entrance spin has
 *  mostly settled, so it never jolts a phone that is still merging. */
const BOB_FROM = BOARD_END + INTRO.decay;

/** Hands the hero its copy. Written straight to the DOM from the render loop
 *  rather than lifted into React state: it fires once, mid-animation, and a
 *  re-render of the hero at that exact moment is what should not happen. */
function cueHeroCopy() {
  document.querySelector(".vn-hero")?.setAttribute("data-hero-cue", "go");
}

/**
 * Lap speed at `t` seconds after the ring appeared, in degrees per second.
 *
 * Constant while the phones board — the tempo depends on it — then one
 * exponential decay to cruise, starting the instant the last phone merges.
 * Continuous at the junction: the decay starts FROM the boarding speed.
 */
function lapSpeed(t: number) {
  if (t <= BOARD_END) return INTRO.boardSpeed;
  return ORBIT.speed + (INTRO.boardSpeed - ORBIT.speed) * Math.exp(-(t - BOARD_END) / INTRO.decay);
}

const plateUrl = (id: string) => `/lab-textures/${id}.webp`;

/**
 * Put the screen plates in flight with the models rather than behind them.
 *
 * PhoneModel calls useGLTF before useLoader, and the first hook to suspend
 * stops the ones after it from running at all — so without this, every device
 * fetched its 730KB model, and only then started on its screen. Preloading here
 * costs nothing (drei does the same for the models) and takes a whole
 * round-trip out of each device's arrival.
 */
if (typeof window !== "undefined") {
  for (const app of APPLICATIONS) useLoader.preload(THREE.TextureLoader, plateUrl(app.id));
}

/**
 * Easing table for one lap, integrated once.
 *
 * We need position as a function of phase, not a velocity integrated per
 * frame: all five devices read one curve at their own offset, and integrating
 * separately would let them drift apart over a long-running page. A narrow
 * Gaussian dip in velocity gives a brief, well-defined pause at the front and
 * has no closed-form integral, so it is summed into a lookup table and
 * normalised to keep a lap exactly one cycle.
 */
function useOrbitEasing() {
  return useMemo(() => {
    const N = 1024;
    const table = new Float32Array(N + 1);
    let acc = 0;
    for (let i = 0; i < N; i++) {
      const u = i / N;
      const d = Math.min(u, 1 - u); // distance to the front, wrapping
      acc += 1 - ORBIT.dwell * Math.exp(-(d * d) / (2 * ORBIT.dwellWidth ** 2));
      table[i + 1] = acc;
    }
    for (let i = 0; i <= N; i++) table[i] /= acc;
    return table;
  }, []);
}

const sampleEasing = (t: Float32Array, u: number) => {
  const N = t.length - 1;
  const x = u * N;
  const i = Math.floor(x);
  return t[i] * (1 - (x - i)) + t[Math.min(i + 1, N)] * (x - i);
};

/**
 * Signed rotation from `a` to facing the camera, in (-π, π].
 *
 * The stage rotation is `a + (turnToCamera(a) + 2π) * e`, which is exactly one
 * extra revolution on top of whatever it takes to square up. That expression
 * has to stay continuous while `e` is between 0 and 1, and it does: the only
 * discontinuity is where the shortest path flips sign, at a ≡ π — the back of
 * the orbit, where the control is hidden and a device cannot be hovered. The
 * lap's own 2π → 0 wrap is safe too, because `a` and this term jump by equal
 * and opposite amounts, and a 2π step in a rotation is invisible.
 */
function turnToCamera(a: number) {
  return -(((a + Math.PI) % (Math.PI * 2)) - Math.PI);
}

/**
 * The two DOM elements tracked to each device.
 *
 * `el` is the real control, tracked to the device you can SEE — so it is at
 * centre stage while the device is.
 *
 * `berth` is the slot the device left behind: an invisible span held at the
 * position the device would occupy if it were still in the ring. It exists
 * only to answer "is the pointer still on this device?" honestly. Without it,
 * pointing at a device sends it flying to centre stage, out from under the
 * pointer, which reads as leaving it — the device comes home, lands under the
 * pointer again, and the whole thing oscillates. With it, the pointer is still
 * on the device's place in the carousel, and the answer is yes.
 *
 * The berth keeps orbiting while the device is staged, so a resting pointer
 * eventually falls out of it and the device is released on its own. That is
 * the intended behaviour, not a side effect.
 */
type Hit = {
  el: HTMLButtonElement | null;
  berth: HTMLSpanElement | null;
  /** The caption's height in px, 0 until measured; see captionRoom. */
  caption: number;
};

/** The tallest caption of the five, measured once per window width and
 *  language (HeroOrbit zeroes the cache). One number for all five, so every
 *  phone stages at the same size and the ring does not twitch between them. */
function captionRoom(hits: Hit[]) {
  let max = 0;
  for (const hit of hits) {
    if (!hit.caption && hit.el) {
      hit.caption = (hit.el.lastElementChild as HTMLElement | null)?.offsetHeight ?? 0;
    }
    if (hit.caption > max) max = hit.caption;
  }
  return max;
}

/**
 * A phone on its way to the Applications page (see lib/handoff.ts for the two
 * versions and for what happens outside the canvas).
 *
 *   pull  The phone squares up at centre stage and the CAMERA goes to it:
 *         nearer and wider at once, so the screen grows to fill the view
 *         while everything behind it falls away. The screen's place in the
 *         frame is prescribed for every frame (from where it was clicked to
 *         the rectangle the page will open from) and the camera is solved
 *         from that, so the last frame lands on the cover exactly.
 *   stay  The camera does not move. The phone flies to the spot where the
 *         live phone will stand and the other four rise out of the frame on
 *         the same springs the scroll uses.
 *
 * Either way the chosen phone first finishes squaring up to the camera, from
 * whatever angle it was caught at: a phone clicked side-on completes its turn
 * on the way.
 */
type Transit = {
  index: number;
  mode: HandoffMode;
  /** Where the screen has to end up, in canvas px. */
  rect: Rect;
  /** Seconds the move takes, and seconds of it elapsed. */
  dur: number;
  t: number;
  /** How far the phone was towards centre stage when it was chosen. */
  f0: number | null;
  /** pull: the screen's centre and height in canvas px on the first frame. */
  from: { cx: number; cy: number; h: number } | null;
  copy: HTMLElement | null;
  /** pull: the cover's picture, kept on top of the screen; see Origin. */
  follow: HTMLElement | null;
  done: boolean;
  resolve: () => void;
};

const TRANSIT = {
  /** Seconds for the chosen phone to finish squaring up. */
  square: 0.4,
  /** pull: the field of view at the deepest point, in degrees. */
  fov: 74,
};

const easeOutCubic = (t: number) => 1 - (1 - t) ** 3;

function Device({
  index,
  screenTexture,
  spinRef,
  speedRef,
  clockRef,
  progressRef,
  homeRef,
  easing,
  hits,
  stagedRef,
  copyRef,
  transitRef,
  recedeRef,
  reduced,
  lineup,
}: {
  /** Stand in a row facing the camera instead of on the ring (see LINEUP). */
  lineup: boolean;
  index: number;
  screenTexture: string;
  /** Total degrees the lap has turned since the ring appeared. */
  spinRef: { current: number };
  /** The lap's speed right now in degrees per second, scroll spin included. */
  speedRef: { current: number };
  /** Seconds since the whole formation appeared. Shared, so the entrance is one
   *  piece of choreography rather than five. */
  clockRef: { current: number };
  /** How far through the hero's pinned stretch the page is scrolled, 0..1. */
  progressRef: { current: number };
  /** Per device, whether it is home: at its own height in the ring rather than
   *  lifted by the scroll. Written here, read by Ring. */
  homeRef: { current: boolean[] };
  easing: Float32Array;
  hits: { current: Hit[] };
  /** Index of the device currently held at centre stage, or null. */
  stagedRef: { current: number | null };
  /** The copy's place in the scene; see CopyOccluder. */
  copyRef: { current: CopyDepth };
  /** The handoff under way, if any. */
  transitRef: { current: Transit | null };
  /** 0 to 1: how far the ring has stepped back for a staged phone. */
  recedeRef: { current: number };
  reduced: boolean;
}) {
  const group = useRef<THREE.Group>(null);
  const screen = useRef<THREE.Mesh>(null);
  const screenAt = useMemo(() => new THREE.Vector3(), []);
  const fit = useMemo<Fit>(
    () => ({ k: 1, dy: 0, rise: ORBIT.rise, k0: 1, dy0: 0, s: 1, sy: STAGE.y }),
    [],
  );
  const { camera, size } = useThree();
  // Reused across frames; allocating a Vector3 per frame per device would churn
  // the GC for no reason.
  const projected = useMemo(() => new THREE.Vector3(), []);
  const berthAt = useMemo(() => new THREE.Vector3(), []);
  /** 0 = in the ring, 1 = at centre stage. Its own value per device, so several
   *  can be mid-flight at once when the pointer moves between them. */
  const focus = useRef(0);
  /** This phone's scroll lift in scene units, and how fast it is changing: one
   *  spring per phone (see SCROLL). Null until the first frame. */
  const spring = useRef<{ y: number; v: number } | null>(null);

  useFrame((_, delta) => {
    const g = group.current;
    if (!g) return;

    const clock = clockRef.current;
    // Clamped like the lap advance: a backgrounded tab must not teleport a
    // device on return.
    const dt = Math.min(delta, 0.1);
    const n = APPLICATIONS.length;
    const phase = spinRef.current / 360 + index / n;
    const u = phase - Math.floor(phase);
    // The dwell fade. At cruise (w = 1) each device eases to a near-stop at the
    // front of the ring, which is the point of a carousel; at launch speed that
    // same easing lurched the ring in bursts, five per lap. Weighting it by
    // cruise-speed / lap-speed makes the fast ring turn uniformly and hands the
    // dwell back exactly as smoothly as the speed decays. The two curves agree
    // at u = 0 and u = 1, so the blend cannot jump at a lap boundary. The lap
    // speed includes any spin the scroll has given the ring, for the same
    // reason.
    const w = reduced ? 1 : ORBIT.speed / speedRef.current;
    const aLin = u * 2 * Math.PI;
    // Lined up, a phone has no place on the lap: it faces the camera, fanned
    // a few degrees away from the middle so the row reads as objects.
    const row = index - (n - 1) / 2;
    const a = lineup
      ? row * LINEUP.fan
      : aLin + (sampleEasing(easing, u) * 2 * Math.PI - aLin) * w;

    // The scroll lift: this phone's spring, pulled towards its share of the
    // rise. Near phones get the stiffer springs (depth runs from 0 at the back
    // of the ring to 1 at the front), so they answer the scroll first.
    const tr = transitRef.current;
    const mine = tr !== null && tr.index === index;
    // The four that were not chosen leave the way the scroll takes them.
    const leaving = tr !== null && !mine && tr.mode === "stay";
    const goal = reduced ? 0 : leaving ? SCROLL.lift * 1.25 : SCROLL.lift * progressRef.current;
    let s = spring.current;
    if (!s) {
      // Start where the page already is, so a page restored part-way down
      // the hero does not launch every phone from the floor.
      s = spring.current = { y: goal, v: 0 };
    } else {
      const depth = (Math.cos(a) + 1) / 2;
      const k = SCROLL.stiffBack + (SCROLL.stiffFront - SCROLL.stiffBack) * depth;
      const c = 2 * SCROLL.damping * Math.sqrt(k);
      // Fixed sub-steps, so the spring behaves the same at any frame rate.
      const steps = Math.max(1, Math.ceil(dt * 240));
      const h = dt / steps;
      for (let i = 0; i < steps; i++) {
        s.v += (k * (goal - s.y) - c * s.v) * h;
        s.y += s.v * h;
      }
    }
    const lift = s.y;
    const home = Math.abs(lift) < SCROLL.restBand;
    homeRef.current[index] = home;

    // At rest the ring floats on one slow wave: each phone peaks a little
    // after the one ahead of it.
    const bob = reduced
      ? 0
      : BOB.amp *
        smootherstep((clock - BOB_FROM) / BOB.fadeIn) *
        Math.sin((clock / BOB.period) * 2 * Math.PI - a);

    fitScene(
      fit,
      size.height,
      copyRef.current.box ? copyRef.current.box.b : null,
      captionRoom(hits.current),
      reduced,
      recedeRef.current,
    );
    const radius = ORBIT.radius * fit.k;
    const centreY = ORBIT.centreY + fit.dy;

    // The ring never stops for a hover, and this device never stops travelling
    // along it. Staging is a blend AWAY from a position that keeps advancing
    // underneath — which is what lets it land back in formation, in the right
    // place, however long it was held out.
    const ox = lineup ? row * LINEUP.gap * fit.k : Math.sin(a) * radius;
    const oy = lineup
      ? centreY + LINEUP.dy * fit.k
      : Math.sin(a) * radius * fit.rise + centreY + lift + bob * fit.k;
    const oz = lineup ? LINEUP.z * fit.k - Math.abs(row) * LINEUP.bow * fit.k : Math.cos(a) * radius;

    // This device's crossing, 0 -> 1, timed to end at the exact moment its own
    // slot sweeps through the gate. Past its merge time it is 1 by definition —
    // the phone belongs to the ring from then on.
    const tm = mergeTime(mergeK(index));
    const entry =
      reduced || clock >= tm
        ? 1
        : easeInOutCubic(clamp01((clock - (tm - INTRO.glide)) / INTRO.glide));

    if (reduced || entry < 1) {
      // No staging mid-flight: hovering would blend towards a ring position the
      // device has not reached yet.
      focus.current = 0;
    } else if (mine) {
      // Chosen: it finishes the flight to centre stage on a clock, whatever
      // the pointer does from here on.
      if (tr.f0 === null) tr.f0 = focus.current;
      focus.current = tr.f0 + (1 - tr.f0) * easeOutCubic(clamp01(tr.t / TRANSIT.square));
    } else {
      // Nor while the scroll has it up out of the ring: a hover lets go of a
      // phone as the scroll lifts it away.
      const target = stagedRef.current === index && home && !tr ? 1 : 0;
      const tau = target === 1 ? STAGE_TAU.in : STAGE_TAU.out;
      focus.current += (target - focus.current) * (1 - Math.exp(-dt / tau));
      if (Math.abs(target - focus.current) < 0.001) focus.current = target;
    }
    // Smoothstep on top of the exponential approach, so the flight eases out of
    // the ring as well as into the stage.
    const f = focus.current;
    const e = f * f * (3 - 2 * f);

    // Where the device belongs right now: its ring slot, blended towards centre
    // stage by any hover. Centre stage is measured against the default lens,
    // not the camera's current one, which a handoff may be changing.
    const tanHalfFov = Math.tan(((camera as THREE.PerspectiveCamera).fov * Math.PI) / 360);
    const rx = ox + (0 - ox) * e;
    const ry = oy + (fit.sy - oy) * e;
    const rz = oz + (STAGE.z - oz) * e;
    // The phone's size: the ring's in the ring, the stage's on the stage.
    let scale = fit.k + (fit.s - fit.k) * e;

    if (entry < 1) {
      // The crossing: a straight, fixed line at the gate's own height and
      // depth, from off the left edge of the frustum to the gate. The target
      // does not move — the SLOT arrives at the gate as the phone does — which
      // is what makes the line read as a belt. The earlier version aimed each
      // phone at its own whirling slot, and the flights wobbled and bunched.
      // Lifted with the rest of the ring, so a page that is already scrolled
      // boards in line.
      //
      // Frustum width measured on the gate's plane, since that is where the
      // phone is when "off the edge of the frame" has to be true.
      const gz = GATE.z * fit.k;
      const halfWidth = (ORBIT.cameraZ - gz) * tanHalfFov * (size.width / size.height);
      const ex = -(halfWidth + INTRO.margin);
      const gx = GATE.x * fit.k;
      const gy = (GATE.y - ORBIT.centreY) * fit.k + centreY;
      g.position.set(ex + (gx - ex) * entry, gy + lift, gz);
    } else {
      g.position.set(rx, ry, rz);
    }
    // Face radially outward — the entire carousel rule in one line. The device
    // nearest the camera presents its screen with no keyframing, and a device
    // flying in is already rotating about its own axis, because this IS its
    // rotation from its first frame: the ring's spin and the device's spin are
    // one number. The `turnToCamera` term adds a full revolution ending square
    // to the camera as a device reaches centre stage, and unwinds it on the way
    // back.
    //
    // Wrapped angle throughout. The 2π jump at a lap boundary is invisible
    // because the rotation is set absolutely every frame; the unwrapped angle
    // an earlier version needed existed only for a partial multiplier over this
    // term, and the multiplier is gone.
    //
    // Plus two leans, both about the world's x axis (Euler order is XYZ, so
    // whatever the phone's heading) and both fading out as a phone flies to
    // centre stage, which squares it up:
    // - Height. A lifted phone tips its top towards the viewer by half the
    //   angle it has been raised through, as seen from the camera. Half,
    //   because a mirror turns a reflection through twice its own tilt: this
    //   keeps every reflection on the glossy backs where it is at rest. Without
    //   it a raised phone, seen from below, mirrored the environment's bright
    //   teal strip across its whole back and the bloom turned it into a glow.
    // - Speed. Secondary motion: a rising phone tips its face up into the
    //   climb, and rocks through level as its spring settles.
    const lean = 0.5 * Math.atan2(lift, camera.position.z - g.position.z);
    const pitch = Math.max(-SCROLL.tiltMax, Math.min(SCROLL.tiltMax, -s.v * SCROLL.tiltPerSpeed));
    g.rotation.set((lean + pitch) * (1 - e), a + (turnToCamera(a) + Math.PI * 2) * e, 0);

    if (mine && screen.current) {
      const cam = camera as THREE.PerspectiveCamera;
      const p = clamp01(tr.t / tr.dur);
      // The glass, measured off the model rather than assumed: its height in
      // scene units, and how far its centre sits from the phone's own.
      const geo = screen.current.geometry;
      if (!geo.boundingBox) geo.computeBoundingBox();
      const bb = geo.boundingBox as THREE.Box3;
      // A phone handed to the Applications page arrives at its full size.
      if (tr.mode === "stay") scale += (1 - scale) * easeOutCubic(p);
      const sh = (bb.max.y - bb.min.y) * NORMALISE * scale;
      const offY = screen.current.position.y * NORMALISE * scale;
      const offZ = screen.current.position.z * NORMALISE * scale;
      const T0 = Math.tan((ORBIT.fov * Math.PI) / 360);
      const aspect = size.width / size.height;

      if (tr.mode === "stay") {
        // Where a screen of that size, in that place, is in the scene, once
        // the phone is back at full size.
        const dist = ((sh / scale) * size.height) / (2 * tr.rect.h * T0);
        const nx = ((tr.rect.x + tr.rect.w / 2) / size.width) * 2 - 1;
        const ny = 1 - ((tr.rect.y + tr.rect.h / 2) / size.height) * 2;
        // Out fast, in soft: it has to be standing before the world arrives.
        const q = easeOutCubic(p);
        g.position.set(
          rx + (nx * dist * T0 * aspect - rx) * q,
          ry + (ny * dist * T0 - offY / scale - ry) * q,
          rz + (ORBIT.cameraZ - dist - offZ / scale - rz) * q,
        );
      } else {
        screenAt.set(g.position.x, g.position.y + offY, g.position.z + offZ * e);
        if (!tr.from) {
          const d0 = cam.position.z - screenAt.z;
          tr.from = {
            cx: (screenAt.x / (d0 * T0 * aspect)) * 0.5 * size.width + size.width / 2,
            cy: size.height / 2 - (screenAt.y / (d0 * T0)) * 0.5 * size.height,
            h: (sh * size.height) / (2 * d0 * T0),
          };
        }
        // Size grows as a ratio, not a sum, so the approach reads as one
        // steady pull that gathers pace; the place in the frame eases across.
        const grow = 0.18 * p + 0.82 * p * p * p;
        const slide = easeInOutCubic(p);
        const h = tr.from.h * (tr.rect.h / tr.from.h) ** grow;
        const cx = tr.from.cx + (tr.rect.x + tr.rect.w / 2 - tr.from.cx) * slide;
        const cy = tr.from.cy + (tr.rect.y + tr.rect.h / 2 - tr.from.cy) * slide;
        if (tr.follow) {
          const k = h / tr.rect.h;
          const dx = cx - (tr.rect.x + tr.rect.w / 2);
          const dy = cy - (tr.rect.y + tr.rect.h / 2);
          tr.follow.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) scale(${k.toFixed(4)})`;
        }
        const fov = ORBIT.fov + (TRANSIT.fov - ORBIT.fov) * (p * p);
        const T = Math.tan((fov * Math.PI) / 360);
        const dist = (sh * size.height) / (2 * h * T);
        const nx = (cx / size.width) * 2 - 1;
        const ny = 1 - (cy / size.height) * 2;
        cam.position.set(
          screenAt.x - nx * dist * T * aspect,
          screenAt.y - ny * dist * T,
          screenAt.z + dist,
        );
        cam.fov = fov;
        cam.updateProjectionMatrix();

        // The words are at COPY_Z in the scene, so they move as that plane
        // moves under this camera, and thin out as the phone passes them.
        if (tr.copy) {
          const k = (ORBIT.cameraZ * T0) / ((cam.position.z - COPY_Z) * T);
          const tx =
            (-cam.position.x / ((cam.position.z - COPY_Z) * T * aspect)) * (size.width / 2);
          const ty = (cam.position.y / ((cam.position.z - COPY_Z) * T)) * (size.height / 2);
          tr.copy.style.transformOrigin = `${size.width / 2 - tr.copy.offsetLeft}px ${size.height / 2 - tr.copy.offsetTop}px`;
          tr.copy.style.transform = `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px) scale(${k.toFixed(4)})`;
          tr.copy.style.opacity = String(Math.max(0, 1 - p * 2.2));
        }
      }
      if (p >= 1 && !tr.done) {
        tr.done = true;
        tr.resolve();
      }
    }

    // Apparent height from the perspective divide, so a hit area shrinks with
    // its device as it travels to the back of the orbit.
    //
    // DEVICE_H is already in scene units (1 unit = 10mm), which is what the
    // group's NORMALISE scale produces — multiplying by NORMALISE again here
    // inflated every control to ~7.5x the device.
    g.scale.setScalar(scale);
    const rectAt = (at: THREE.Vector3, k: number) => {
      projected.copy(at).project(camera);
      const dist = camera.position.distanceTo(at);
      const h = (DEVICE_H * k * size.height) / (2 * dist * tanHalfFov);
      const w = h * (71.5 / 149.6);
      const x = (projected.x * 0.5 + 0.5) * size.width;
      const y = (-projected.y * 0.5 + 0.5) * size.height;
      return { l: x - w / 2, t: y - h / 2, r: x + w / 2, b: y + h / 2, dist };
    };
    type Box = ReturnType<typeof rectAt>;
    const place = (el: HTMLElement, box: Box, z: number) => {
      el.style.transform = `translate3d(${Math.round(box.l)}px, ${Math.round(box.t)}px, 0)`;
      el.style.width = `${Math.round(box.r - box.l)}px`;
      el.style.height = `${Math.round(box.b - box.t)}px`;
      el.style.zIndex = String(z - Math.round(box.dist));
      return box;
    };

    // Track the accessible control to the device you can see.
    const el = hits.current[index]?.el;
    if (!el) return;
    // Depth-sort the controls so the front device wins the pointer where two
    // overlap on screen, matching what the viewer sees.
    const box = place(el, rectAt(g.position, scale), 1000);
    // Hide the control while its device is on the far side and facing away:
    // clicking a phone you are seeing the back of is not a meaningful target.
    // Tested against the rotation actually rendered rather than the orbit angle,
    // so it agrees with the entrance — during the run in the devices are square
    // to the camera whatever their slot angle says.
    //
    // Never while it is staged, though. A staged device keeps travelling its
    // lap underneath, so its orbit angle eventually says "facing away" even
    // though the thing on screen is squared up at centre stage — and switching
    // its control off there would drop the hover and fling it home.
    //
    // And never before the device has arrived, while the ring is whipping
    // round, or while the scroll has it up out of the ring — yanking a device
    // to centre stage out of a formation in motion reads as a glitch, not a
    // hover.
    //
    // Nor while it is behind the copy. The words are in front of it, so the
    // pointer belongs to them: reading or selecting the headline must not pull
    // a phone out through it.
    const copy = copyRef.current.box;
    const behindCopy =
      g.position.z < COPY_Z &&
      copy !== null &&
      box.l < copy.r &&
      box.r > copy.l &&
      box.t < copy.b &&
      box.b > copy.t;
    // Nor on its way home from centre stage. Its flight back can cross the
    // pointer that has just let go of it, or the place of the phone staged
    // after it, and taking the pointer there sent the two of them to the
    // stage and back in turns for as long as the pointer stayed put.
    const returning = stagedRef.current !== index && e > 0.02;
    const inert =
      entry < 1 ||
      !home ||
      tr !== null ||
      behindCopy ||
      returning ||
      (!reduced && speedRef.current > ORBIT.speed * INTRO.grabbable);
    const facingAway = (Math.cos(g.rotation.y) < -0.35 && e < 0.02) || inert;
    el.style.pointerEvents = facingAway ? "none" : "auto";
    el.style.opacity = facingAway ? "0" : "1";

    // The vacated slot, live only while the device is away from it. While its
    // phone is staged it ranks above every control: the phone whose caption
    // is showing keeps the stage until the pointer leaves its place, whatever
    // else in the ring travels underneath. (It used to rank below, and two
    // phones whose places overlapped under a resting pointer traded the stage
    // back and forth.) On the way home it ranks below them again.
    const berth = hits.current[index]?.berth;
    if (!berth) return;
    // Live from the frame the phone is staged, not from when it has visibly
    // left: the ring steps back as it goes, and for those first frames the
    // phone's edge could slide out from under a pointer resting on it, which
    // let go of it, which brought it back: a flicker.
    const held = stagedRef.current === index && home && !tr && entry >= 1 && !reduced;
    if (e < 0.01 && !held) {
      berth.style.pointerEvents = "none";
    } else {
      // Its slot as the ring stands now, and as it stood before the ring
      // stepped back for this phone: the pointer is resting on the second, and
      // must not fall off it because the ring moved.
      const now = rectAt(berthAt.set(ox, oy, oz), fit.k);
      const r0 = ORBIT.radius * fit.k0;
      const was = rectAt(
        berthAt.set(
          Math.sin(a) * r0,
          Math.sin(a) * r0 * ORBIT.rise + ORBIT.centreY + fit.dy0 + lift + bob * fit.k0,
          Math.cos(a) * r0,
        ),
        fit.k0,
      );
      now.l = Math.min(now.l, was.l);
      now.t = Math.min(now.t, was.t);
      now.r = Math.max(now.r, was.r);
      now.b = Math.max(now.b, was.b);
      place(berth, now, held ? 2000 : 500);
      berth.style.pointerEvents = "auto";
    }
  });

  return (
    <group ref={group}>
      <group scale={NORMALISE}>
        <PhoneModel
          screenRef={screen}
          screenTexture={screenTexture}
          finish={FINISHES[index % FINISHES.length]}
          envIntensity={1.25}
        />
      </group>
    </group>
  );
}

function Ring({
  hits,
  stagedRef,
  progressRef,
  transitRef,
  reduced,
  still,
  lineup,
}: {
  lineup: boolean;
  hits: { current: Hit[] };
  stagedRef: { current: number | null };
  transitRef: { current: Transit | null };
  progressRef: { current: number };
  reduced: boolean;
  still: boolean;
}) {
  const easing = useOrbitEasing();
  /** Total degrees turned. Starts at SPIN_FROM so slot k reaches the gate at
   *  exactly mergeTime(k). Static but composed under reduce: an arrangement
   *  where all five are visible rather than stacking behind one another. */
  // Held still by the quality level, the ring is the hero's picture for the
  // whole visit, so it gets the arrangement that reads best as one: a phone
  // square to the camera in the middle and two to each side.
  const spinRef = useRef(still ? 0 : reduced ? 18 : SPIN_FROM);
  /** The lap's speed right now, degrees per second: lapSpeed plus the spin the
   *  scroll has given it. */
  const speedRef = useRef(reduced ? ORBIT.speed : lapSpeed(0));
  /** The scroll's share of that speed. Every bit of scroll adds to it and it
   *  coasts back to nothing: a flywheel. */
  const boost = useRef(0);
  const lastProgress = useRef<number | null>(null);
  /** Seconds of entrance elapsed, counted from the moment the models were
   *  ready. Everything in the entrance is timed off this one value. */
  const clockRef = useRef(0);
  /** The copy is cued once, partway through the spin. */
  const cued = useRef(false);
  /** Filled in by CopyOccluder once it has measured the copy. */
  const copyRef = useRef<CopyDepth>({ box: null });
  const homeRef = useRef<boolean[]>(APPLICATIONS.map(() => true));
  const recedeRef = useRef(0);
  /** Whether the CTAs are currently handed to the depth test; see below. */
  const flying = useRef(false);

  useFrame((_, delta) => {
    if (reduced) return;
    // Clamp delta so a backgrounded tab does not jump the orbit on return.
    const dt = Math.min(delta, 0.1);
    clockRef.current += dt;
    if (transitRef.current) transitRef.current.t += dt;
    const p = progressRef.current;
    if (lastProgress.current !== null) {
      boost.current += SCROLL.spinGain * Math.abs(p - lastProgress.current);
    }
    lastProgress.current = p;
    // The ring steps back while a phone is out at centre stage; see fitScene.
    const staged = stagedRef.current;
    const back = staged !== null && homeRef.current[staged] ? 1 : 0;
    recedeRef.current +=
      (back - recedeRef.current) * (1 - Math.exp(-dt / (back ? STAGE_TAU.in : STAGE_TAU.out)));
    boost.current *= Math.exp(-dt / SCROLL.spinCoast);
    // The lap runs from the ring's first frame — the whole entrance happens
    // inside an already-spinning system — and it never stops for the pointer
    // either: freezing it on hover made the hero look broken for as long as the
    // pointer rested anywhere near a device.
    speedRef.current = lapSpeed(clockRef.current) + boost.current;
    spinRef.current += dt * speedRef.current;
    if (!cued.current && clockRef.current >= HERO_CUE_AT) {
      cued.current = true;
      cueHeroCopy();
    }

    // Where the CTAs sit. At rest they stay above the canvas: no phone reaches
    // them there, and on top is the safe place for something to be clicked.
    // While the scroll has the ring up they drop to the copy's own depth like
    // the headline, so a near phone sweeping past goes in front of them as
    // well as the words. The switch happens with every phone at home, where
    // none of them reaches the CTAs, so it is never seen.
    const up = p > 0 || transitRef.current !== null || homeRef.current.some((home) => !home);
    if (up !== flying.current) {
      flying.current = up;
      document.querySelector(".vn-hero")?.setAttribute("data-ring", up ? "flight" : "rest");
    }
  });

  return (
    <>
      <CopyOccluder copyRef={copyRef} transitRef={transitRef} />
      {APPLICATIONS.map((app, i) => (
        <Device
          key={app.id}
          index={i}
          screenTexture={plateUrl(app.id)}
          spinRef={spinRef}
          speedRef={speedRef}
          clockRef={clockRef}
          progressRef={progressRef}
          homeRef={homeRef}
          easing={easing}
          hits={hits}
          stagedRef={stagedRef}
          copyRef={copyRef}
          transitRef={transitRef}
          recedeRef={recedeRef}
          reduced={reduced}
          lineup={lineup}
        />
      ))}
    </>
  );
}

/** The most device pixels the hero canvas starts out drawing: 1440x900 at 1.5x. */
const PIXEL_BUDGET = 1440 * 900 * 1.5 * 1.5;
const DPR_FLOOR = 1;

function startingDpr() {
  if (typeof window === "undefined") return 1;
  const area = Math.max(1, window.innerWidth * window.innerHeight);
  const fit = Math.sqrt(PIXEL_BUDGET / area);
  // A machine already judged slow (lib/quality.ts) starts at the floor.
  if (getQuality() !== "full") return DPR_FLOOR;
  return Math.max(1, Math.min(1.5, window.devicePixelRatio || 1, Math.round(fit * 20) / 20));
}

/**
 * Notices when the scene is not holding its frame rate and says so.
 *
 * Averages a second and a half of frames at a time. If the average is under
 * ~45fps the canvas is asked to draw fewer pixels, then the count starts over
 * so the next step is judged on the new resolution. The first window after
 * mounting is thrown away: it holds shader compilation and model uploads,
 * which say nothing about the steady state. Frames longer than a quarter of a
 * second are the tab coming back from the background, not a slow GPU.
 */
function FrameBudget({ onSlow }: { onSlow: () => void }) {
  const acc = useRef({ time: 0, frames: 0, warm: false });
  useFrame((_, delta) => {
    if (delta > 0.25) return;
    const a = acc.current;
    a.time += delta;
    a.frames += 1;
    if (a.time < 1.5) return;
    const fps = a.frames / a.time;
    a.time = 0;
    a.frames = 0;
    if (!a.warm) {
      a.warm = true;
      return;
    }
    if (fps < 45) onSlow();
  });
  return null;
}

export function HeroOrbit({
  onSelect,
  onIntent,
  look = "aurora",
  still = false,
  lineup = false,
}: {
  /** With `still`: the five phones side by side, every screen to the camera,
   *  instead of the ring's arrangement. */
  lineup?: boolean;
  /** Hold the ring still: the site's lowest quality level (lib/quality.ts).
   *  The same 3D phones, drawn once instead of sixty times a second. */
  still?: boolean;
  onSelect: (id: string, origin: Origin, keyboard: boolean) => void;
  /** A phone has the visitor's attention: a good moment to start fetching. */
  onIntent?: (id: string) => void;
  /** Which lighting rig to run. `aurora` ships; the alternatives are reachable
   *  at /?look=dusk | noir | gallery — see Studio.tsx. */
  look?: StudioVariant;
}) {
  const { lang, t } = useLang();
  const hits = useRef<Hit[]>(APPLICATIONS.map(() => ({ el: null, berth: null, caption: 0 })));
  // The captions are measured again when their words or their room change.
  useEffect(() => {
    const forget = () => {
      for (const hit of hits.current) hit.caption = 0;
    };
    forget();
    void document.fonts?.ready.then(forget);
    window.addEventListener("resize", forget);
    return () => window.removeEventListener("resize", forget);
  }, [lang]);
  /** Which device is out at centre stage. A ref as well as state because the
   *  render loop reads it every frame and must not re-render the hero to do so;
   *  the state copy only drives the label. */
  const stagedRef = useRef<number | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);

  // `still` asks for exactly what reduced motion already gets: the ring as a
  // composed still, drawn when something changes and otherwise not at all.
  const reduced =
    still ||
    (typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  /**
   * Render only while the hero is actually on screen and the tab is in front.
   *
   * R3F's default is `always`, which meant this scene — five PBR bodies under
   * image-based lighting, through a bloom chain — kept rendering for the whole
   * life of the page. The hero is `min-height: 114svh`, so that is the entire
   * rest of the homepage spent driving the GPU for something nobody is looking
   * at, and every scroll after it competed with a loop that had no reason to be
   * running.
   *
   * `never` rather than `demand` while away: this is a continuous animation, so
   * there is no invalidation to respond to — the honest state is "stopped". The
   * clocks are refs advanced by delta (see Ring), and `useFrame` deltas are
   * already clamped to 0.1s at :380 and :521, so coming back resumes rather
   * than jumping.
   *
   * Under reduced motion the scene is static by construction — Ring's useFrame
   * returns early and spinRef holds a composed arrangement — so `demand` is
   * exactly right: React commits (models resolving out of Suspense) invalidate
   * and draw, and nothing loops.
   */
  const wrapRef = useRef<HTMLDivElement | null>(null);

  /**
   * How many device pixels the canvas draws per CSS pixel.
   *
   * It starts from a pixel budget rather than a fixed ratio: the canvas fills
   * the hero, so 1.5x on a 13" laptop and 1.5x on a 27" display are very
   * different amounts of work, and the big display was paying for four times
   * the pixels to show the same five phones. Then FrameBudget watches the
   * actual frame rate and steps it down if this machine is not keeping up.
   */
  const [dpr, setDpr] = useState(startingDpr);
  const dprRef = useRef(dpr);
  dprRef.current = dpr;
  const easeOff = useCallback(() => {
    // Nothing left to give up here: tell the site, which drops a level — and
    // at the lowest level the homepage swaps this ring for the CSS phones.
    if (dprRef.current <= DPR_FLOOR) stepDown();
    else setDpr((d) => Math.max(DPR_FLOOR, d - 0.25));
  }, []);

  const [frameloop, setFrameloop] = useState<"always" | "demand" | "never">(
    reduced ? "demand" : "always",
  );

  useEffect(() => {
    if (reduced) return;
    const el = wrapRef.current;
    if (!el) return;

    let onScreen = true;
    const sync = () => setFrameloop(onScreen && !document.hidden ? "always" : "never");

    const io = new IntersectionObserver(
      (entries) => {
        onScreen = entries.some((e) => e.isIntersecting);
        sync();
      },
      // A little margin so the ring is already moving by the time it is looked
      // at, rather than starting from a freeze-frame at the edge of the screen.
      { rootMargin: "15% 0px" },
    );
    io.observe(el);
    document.addEventListener("visibilitychange", sync);

    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", sync);
    };
  }, [reduced]);

  /**
   * How far through the hero's pinned stretch the page has been scrolled, 0
   * at the top and 1 at the end. The stretch is a spacer after the hero
   * (.vn-hero-pin-run) that the sticky hero holds still over; see
   * applications.css. Read on scroll and written to a ref, like everything
   * else the render loop reads.
   */
  const progressRef = useRef(0);

  useEffect(() => {
    if (reduced) return;
    const run = document.querySelector<HTMLElement>(".vn-hero-pin-run");
    const pin = run?.parentElement;
    if (!run || !pin) return;
    // The first few pixels do nothing, so a page left a hair short of the top
    // still has its ring at home, and hoverable.
    const DEAD = 16;
    const read = () => {
      const length = run.offsetHeight - DEAD;
      progressRef.current =
        length > 0 ? clamp01((-pin.getBoundingClientRect().top - DEAD) / length) : 0;
      // The canvas only needs its fade-out band while the ring is on its way
      // up (see `.vn-orbit[data-fade]` in applications.css).
      const fade = progressRef.current > 0 || transitRef.current ? "true" : "false";
      const wrap = wrapRef.current;
      if (wrap && wrap.dataset.fade !== fade) wrap.dataset.fade = fade;
    };
    read();
    window.addEventListener("scroll", read, { passive: true });
    window.addEventListener("resize", read);
    return () => {
      window.removeEventListener("scroll", read);
      window.removeEventListener("resize", read);
    };
  }, [reduced]);

  /** The handoff to the Applications page, once a phone has been chosen. */
  const transitRef = useRef<Transit | null>(null);

  const choose = (index: number, keyboard: boolean) => {
    if (transitRef.current) return;
    const canvas = wrapRef.current?.querySelector("canvas");
    // Under reduced motion the scene is a still: nothing flies anywhere.
    const origin: Origin =
      reduced || !canvas
        ? { kind: "none" }
        : {
            kind: "orbit",
            run: (mode, rect, ms, follow) =>
              new Promise<void>((resolve) => {
                const c = canvas.getBoundingClientRect();
                if (wrapRef.current) wrapRef.current.dataset.fade = "true";
                stagedRef.current = index;
                setActiveId(null);
                transitRef.current = {
                  index,
                  mode,
                  rect: { x: rect.x - c.left, y: rect.y - c.top, w: rect.w, h: rect.h },
                  dur: ms / 1000,
                  t: 0,
                  f0: null,
                  from: null,
                  copy: document.querySelector<HTMLElement>(".vn-hero .vn-hero-copy"),
                  follow: follow ?? null,
                  done: false,
                  resolve,
                };
              }),
          };
    onSelect(APPLICATIONS[index].id, origin, keyboard);
  };

  const stage = (index: number | null) => {
    if (transitRef.current) return;
    if (stagedRef.current === index) return;
    stagedRef.current = index;
    setActiveId(index === null ? null : APPLICATIONS[index].id);
  };

  /**
   * Leaving releases immediately — the whole point is that the moment the
   * pointer is off a phone, that phone goes home.
   *
   * The one microtask of grace is not a delay for the viewer's benefit; it is
   * there because a single pointer movement can dispatch leave-then-enter as it
   * crosses from a device to its own berth, or between two overlapping devices.
   * Both arrive before microtasks run, so an enter in the same movement cancels
   * the release and nothing flickers. Anything slower than a microtask — a
   * timeout, a frame — would be a real delay and would feel sticky.
   */
  const releasing = useRef(false);
  const leave = () => {
    releasing.current = true;
    queueMicrotask(() => {
      if (releasing.current) stage(null);
    });
  };
  const enter = (index: number) => {
    onIntent?.(APPLICATIONS[index].id);
    releasing.current = false;
    stage(index);
  };

  return (
    <div
      className="vn-orbit"
      data-active={activeId ? "true" : "false"}
      data-row={still && lineup ? "true" : undefined}
      ref={wrapRef}
    >
      <Canvas
        frameloop={frameloop}
        dpr={dpr}
        camera={{ position: [0, 0, ORBIT.cameraZ], fov: ORBIT.fov, near: 1, far: 400 }}
        // The scene draws straight to the canvas — there is no post-processing
        // chain (see `bloom` on StudioLighting) — so the canvas's own MSAA is
        // what smooths the phones' edges. It only costs where there is an
        // edge; the bloom chain it replaces touched every pixel, every frame.
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
        // The dark rigs were tuned under the bloom chain, which switches the
        // renderer's tone mapping off. Keep it off for them so they look as
        // they did.
        flat={BLOOM_RIGS.includes(look)}
        // The canvas sits above the headline in the page (see CopyOccluder), so
        // it must let the pointer through to the words. Nothing in the scene
        // is clicked directly; the button list below is the interaction.
        style={{ background: "transparent", pointerEvents: "none" }}
        // Decorative: the accessible content is the button list below.
        aria-hidden="true"
      >
        <FrameBudget onSlow={easeOff} />
        <StudioLighting variant={look} bloom={false} />
        {/* One boundary for the whole ring, deliberately. PhoneModel suspends
            while its GLB and plate decode, and the entrance is a formation —
            five devices trickling in as their own assets resolve cannot fly in
            as a line. Mounting Ring is therefore the starting gun, and its
            clock starts from zero at that moment. */}
        <Suspense fallback={null}>
          <Ring
            hits={hits}
            stagedRef={stagedRef}
            progressRef={progressRef}
            transitRef={transitRef}
            reduced={reduced}
            still={still}
            lineup={still && lineup}
          />
        </Suspense>
      </Canvas>

      {/* The real interaction layer. One button per concept, tracked to its
          device by the render loop above, plus the berth it leaves behind while
          it is staged. Between them they answer "is the pointer on this
          device?" — nothing wider than that holds a device out. */}
      <ul className="vn-orbit-hits">
        {APPLICATIONS.map((app, i) => {
          const category = pick(app.category, lang);
          const valueLine = pick(app.valueLine, lang);
          return (
            <li key={app.id}>
              <button
                type="button"
                ref={(el) => {
                  hits.current[i].el = el;
                }}
                className="vn-orbit-hit"
                data-active={activeId === app.id ? "true" : "false"}
                onClick={(e) => choose(i, e.detail === 0)}
                onPointerEnter={() => enter(i)}
                onPointerLeave={leave}
                onFocus={() => enter(i)}
                onBlur={leave}
              >
                <span className="sr-only">{`${app.name}. ${category}. ${valueLine} ${t.apps.openConcept}`}</span>
                <span className="vn-orbit-label" aria-hidden="true">
                  <b>{category}</b>
                  <i>{valueLine}</i>
                </span>
              </button>
              <span
                ref={(el) => {
                  hits.current[i].berth = el;
                }}
                className="vn-orbit-berth"
                aria-hidden="true"
                onPointerEnter={() => enter(i)}
                onPointerLeave={leave}
                // Pointing at a phone sends it to centre stage and leaves the
                // pointer here, on the place it left. A click here is a click
                // on that phone.
                onClick={() => choose(i, false)}
              />
            </li>
          );
        })}
      </ul>
    </div>
  );
}

// canRunOrbit lives in ./can-run-orbit so the homepage can ask the question
// without importing this module — see the note there.
