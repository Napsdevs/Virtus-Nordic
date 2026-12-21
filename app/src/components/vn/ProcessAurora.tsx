import { useEffect, useRef } from "react";
import { prefersReducedMotion } from "./visuals";
import { AURORA_FILM } from "./auroraFilm";

/**
 * The process section: four steps under a travelling aurora.
 *
 * The old version drew a connector line that grew linearly with scroll and lit
 * each circle at a separate, hand-picked scroll threshold. Two independent
 * calculations, so the line reached a circle well before (or after) it lit.
 *
 * Here there is one number: `head`, the position of the aurora's leading edge
 * along its travel axis, in canvas pixels. The curtain is drawn up to `head`,
 * and a step is lit when `head` has reached the measured centre of its circle.
 * Both come out of the same frame, so they cannot drift apart at any width, in
 * either language.
 *
 * Three layouts share the loop:
 *  - pinned (wide and tall viewports): the panel is sticky and the ribbon
 *    crosses left to right over the pinned scroll distance;
 *  - flow (wide but short viewports): same ribbon, no pinning;
 *  - vertical (phones): the ribbon runs down the left edge and its head rides
 *    a fixed line of the viewport.
 *
 * On wide screens a filmed aurora (a Higgsfield video cut into still frames,
 * public/aurora/film/) replaces the drawn curtain once its frames have loaded:
 * scroll picks the frame, and `head` becomes the x of the film's leading
 * edge in that frame (measured per frame, see auroraFilm.ts), so the steps
 * still light exactly as the light reaches them. Until then, and on phones,
 * the drawn curtain is used.
 *
 * Nothing here goes through React state. Scroll and animation write straight
 * to the canvas and to `data-lit` attributes.
 */

type Step = { title: string; body: string };

const SCALE = 0.5; // the canvas renders at half resolution: soft, and cheap on phones
const STRIP = 3; // CSS px per curtain strip

// Colour ramps for the three curtain layers. Offset 0 is the bright lower edge.
const RAMPS: [number, string][][] = [
  [
    [0, "rgba(180,255,220,0)"],
    [0.04, "rgba(170,255,214,.95)"],
    [0.22, "rgba(84,226,160,.6)"],
    [0.6, "rgba(61,160,150,.22)"],
    [1, "rgba(120,100,220,0)"],
  ],
  [
    [0, "rgba(120,240,200,0)"],
    [0.06, "rgba(110,235,190,.7)"],
    [0.35, "rgba(60,170,160,.35)"],
    [0.75, "rgba(110,110,230,.14)"],
    [1, "rgba(140,90,220,0)"],
  ],
  [
    [0, "rgba(90,220,170,0)"],
    [0.1, "rgba(70,200,160,.45)"],
    [0.5, "rgba(50,130,150,.2)"],
    [1, "rgba(90,90,200,0)"],
  ],
];

const LAYERS = [
  { len: 0.34, amp: 26, k: 0.0052, sp: 0.16, ph: 0, a: 1 },
  { len: 0.46, amp: 40, k: 0.0037, sp: -0.11, ph: 2.1, a: 0.75 },
  { len: 0.26, amp: 18, k: 0.0081, sp: 0.22, ph: 4.4, a: 0.6 },
];

function makeRamp(stops: [number, string][], horizontal: boolean) {
  const c = document.createElement("canvas");
  c.width = horizontal ? 256 : 1;
  c.height = horizontal ? 1 : 256;
  const g = c.getContext("2d");
  if (!g) return c;
  const gr = horizontal
    ? g.createLinearGradient(0, 0, 256, 0)
    : g.createLinearGradient(0, 256, 0, 0);
  for (const [o, col] of stops) gr.addColorStop(o, col);
  g.fillStyle = gr;
  g.fillRect(0, 0, c.width, c.height);
  return c;
}

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export function ProcessAurora({
  label,
  headline,
  steps,
}: {
  label: string;
  headline: string;
  steps: Step[];
}) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ghostRef = useRef<HTMLDivElement | null>(null);
  const listRef = useRef<HTMLOListElement | null>(null);
  const filmRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!section || !canvas || !ctx) return;

    const reduced = prefersReducedMotion();
    const narrow = window.matchMedia("(max-width: 767px)");
    // Same query as the pinned layout in styles.css: the film only plays there.
    const pinnable = window.matchMedia(
      "(min-width: 768px) and (min-height: 640px) and (prefers-reduced-motion: no-preference)",
    );
    const rampV = RAMPS.map((r) => makeRamp(r, false));
    const rampH = RAMPS.map((r) => makeRamp(r, true));

    let W = 0;
    let H = 0;
    let stars: { x: number; y: number; r: number; p: number; s: number }[] = [];
    let head = Number.NaN;
    let visible = false;
    let raf = 0;
    let items: HTMLElement[] = [];
    let orbs: HTMLElement[] = [];
    let litAt: number[] = [];

    // From here on the steps start dark and are lit by the ribbon. Without
    // this flag (no JS, or before hydration) the CSS shows them all lit.
    section.dataset.live = "true";

    // The filmed aurora: frames load once the section is close, wide screens only.
    const filmCanvas = filmRef.current;
    const fctx = filmCanvas?.getContext("2d") ?? null;
    const frames: HTMLImageElement[] = [];
    let filmReady = false;
    let filmLoading = false;
    let fk = Number.NaN; // smoothed frame position
    let shownFrame = -1;
    const loadFilm = () => {
      if (filmLoading || !pinnable.matches || !fctx) return;
      filmLoading = true;
      let loaded = 0;
      for (let i = 0; i < AURORA_FILM.count; i++) {
        const img = new Image();
        img.decoding = "async";
        img.onload = () => {
          loaded += 1;
          if (loaded === AURORA_FILM.count) {
            filmReady = true;
            section.dataset.film = "true";
            draw(performance.now());
          }
        };
        img.src = `${AURORA_FILM.base}${String(i).padStart(3, "0")}.webp`;
        frames[i] = img;
      }
    };
    // Film geometry: the frames cover the panel, scaled just enough that the
    // curtain's bright edge can sit on the row of steps (at height oy).
    const filmBox = (oy: number) => {
      const { width: fw, height: fh, edge } = AURORA_FILM;
      const s = Math.max(W / fw, H / fh, oy / (edge * fh), (H - oy) / ((1 - edge) * fh));
      const dw = fw * s;
      const dh = fh * s;
      return { x: (W - dw) / 2, y: oy - edge * dh, w: dw, h: dh };
    };

    const collect = () => {
      items = Array.from(section.querySelectorAll<HTMLElement>("[data-step]"));
      orbs = items.map((li) => li.querySelector<HTMLElement>(".aurora-orb") ?? li);
      litAt = items.map((li) => (li.dataset.lit === "true" ? -10 : 0));
    };

    const resize = () => {
      const r = canvas.getBoundingClientRect();
      W = r.width;
      H = r.height;
      canvas.width = Math.max(1, Math.round(W * SCALE));
      canvas.height = Math.max(1, Math.round(H * SCALE));
      if (filmCanvas) {
        const d = Math.min(1.5, window.devicePixelRatio || 1);
        filmCanvas.width = Math.max(1, Math.round(W * d));
        filmCanvas.height = Math.max(1, Math.round(H * d));
        shownFrame = -1;
      }
      // Seeded, so the sky is the same sky on every visit and resize.
      let seed = 7;
      const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      stars = Array.from({ length: Math.min(120, Math.round((W * H) / 30000)) }, () => ({
        x: rnd() * W,
        y: rnd() * H,
        r: rnd() * 1.1 + 0.4,
        p: rnd() * 6.28,
        s: rnd() * 1.5 + 0.4,
      }));
      collect();
      if (reduced || !visible) draw(performance.now());
    };

    const glow = (x: number, y: number, r: number, col: string, a: number) => {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, col);
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.globalAlpha = Math.max(0, Math.min(1, a));
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    };

    function draw(now: number) {
      if (!ctx || !section || !canvas || !orbs.length) return;
      const t = reduced ? 20 : now / 1000;
      const vertical = narrow.matches;

      // ── read ──
      const cr = canvas.getBoundingClientRect();
      const sr = section.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const pts = orbs.map((o) => {
        const r = o.getBoundingClientRect();
        return { x: r.left + r.width / 2 - cr.left, y: r.top + r.height / 2 - cr.top };
      });
      const along = (p: { x: number; y: number }) => (vertical ? p.y : p.x);
      const span = vertical ? H : W;
      // Across a wide screen the ribbon spans the row of steps, with the same
      // margin on both sides, so it sits centred on the content instead of
      // starting at the first step and running off the right edge. On phones
      // it keeps running down past the last step.
      const lr = listRef.current?.getBoundingClientRect();
      const margin = 90;
      const start = vertical || !lr ? along(pts[0]) - margin : lr.left - cr.left - margin;
      const stop = vertical || !lr ? span : Math.min(span, lr.right - cr.left + margin);
      const pinned = !vertical && sr.height > vh * 1.5;

      // The single source of truth: where the head of the aurora is.
      let target: number;
      if (reduced) {
        target = span + 200;
      } else if (vertical) {
        target = vh * 0.6 - cr.top;
      } else {
        const p = pinned
          ? -sr.top / Math.max(1, sr.height - vh)
          : (vh * 0.9 - sr.top) / Math.max(1, vh * 0.55 + sr.height * 0.5);
        target = start + smooth(0.04, 0.9, Math.min(1, Math.max(0, p))) * (stop + 140 - start);
      }
      const film = filmReady && pinnable.matches;
      if (film) {
        // Scroll picks the frame; the frame says where the light has got to.
        const p = pinned
          ? -sr.top / Math.max(1, sr.height - vh)
          : (vh * 0.9 - sr.top) / Math.max(1, vh * 0.55 + sr.height * 0.5);
        const ft = reduced
          ? AURORA_FILM.count - 1
          : smooth(0.02, 0.92, Math.min(1, Math.max(0, p))) * (AURORA_FILM.count - 1);
        fk = reduced || Number.isNaN(fk) ? ft : fk + (ft - fk) * 0.18;
        const k = Math.round(fk);
        const box = filmBox(pts[0].y);
        head = box.x + AURORA_FILM.front[k] * box.w;
        if (k !== shownFrame && fctx && filmCanvas) {
          fctx.setTransform(filmCanvas.width / W, 0, 0, filmCanvas.height / H, 0, 0);
          fctx.drawImage(frames[k], box.x, box.y, box.w, box.h);
          shownFrame = k;
        }
      } else {
        head = reduced || Number.isNaN(head) ? target : head + (target - head) * 0.14;
      }

      // ── write ──
      let lit = 0;
      items.forEach((li, i) => {
        const on = head >= along(pts[i]);
        if (on) lit += 1;
        if ((li.dataset.lit === "true") !== on) {
          li.dataset.lit = String(on);
          litAt[i] = on ? t : 0;
        }
      });
      const ghost = ghostRef.current;
      if (ghost) {
        const text = String(Math.max(1, lit)).padStart(2, "0");
        if (ghost.textContent !== text) ghost.textContent = text;
      }

      ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = "#e8f4ff";
      if (!film) for (const s of stars) {
        ctx.globalAlpha = 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(t * s.s + s.p));
        ctx.fillRect(s.x, s.y, s.r * 1.6, s.r * 1.6);
      }

      // The curtain: thin strips, each a pre-rendered colour ramp, laid along
      // the travel axis up to the head. The bright edge weaves around the line
      // of circles; the rays reach away from it.
      ctx.globalCompositeOperation = "lighter";
      const base = vertical ? pts[0].x : pts[0].y;
      const reach = vertical ? Math.min(W * 0.8, 330) : Math.min(H, 900);
      const end = Math.min(stop, head);
      if (!film) LAYERS.forEach((L, li) => {
        for (let s = Math.max(0, start); s < end; s += STRIP) {
          const wob =
            Math.sin(s * L.k + t * L.sp + L.ph) * L.amp +
            Math.sin(s * L.k * 2.7 - t * L.sp * 0.7 + L.ph) * L.amp * 0.35;
          const fold =
            0.5 +
            0.5 * Math.sin(s * 0.011 + t * 0.25 + L.ph + Math.sin(s * 0.004 - t * 0.12) * 2.2);
          const ray =
            (0.5 +
              0.5 * Math.sin(s * 0.19 + t * 0.8 + L.ph * 3 + Math.sin(s * 0.027 + t * 0.3) * 3)) **
            2;
          const len = reach * L.len * (0.55 + 0.45 * fold);
          const edge = smooth(0, 46, head - s); // soft leading edge
          const flare = Math.min(1.6, 1 + 1.6 * (1 - smooth(0, 170, head - s))); // brighter behind the head
          const a =
            L.a *
            (0.28 + 0.5 * fold + (vertical ? 0.12 : 0.35) * ray) *
            edge *
            smooth(0, 70, s - start) *
            smooth(0, 70, stop - s) *
            flare *
            0.62;
          if (a <= 0.01) continue;
          ctx.globalAlpha = Math.min(1, a);
          if (vertical) ctx.drawImage(rampH[li], base + wob - 4, s, len, STRIP + 0.6);
          else ctx.drawImage(rampV[li], s, base + wob + 4 - len, STRIP + 0.6, len);
        }
      });

      // The flare at the head, and a pillar of light over each lit step.
      if (!film && !reduced && head > start && head < stop + 60) {
        const hw = Math.sin(head * LAYERS[0].k + t * LAYERS[0].sp) * LAYERS[0].amp;
        if (vertical) glow(base + hw, head, 90, "rgba(190,255,225,.9)", 0.8);
        else glow(head, base + hw, 130, "rgba(190,255,225,.9)", 0.8);
      }
      pts.forEach((p, i) => {
        if (items[i].dataset.lit !== "true") return;
        const age = reduced ? 10 : t - litAt[i];
        const k = Math.min(1, age / 0.9);
        const burst = Math.max(0, 1 - age / 0.7);
        glow(p.x, p.y, 120 + burst * 160, "rgba(120,240,190,.55)", 0.5 * k + burst * 0.5);
        if (!vertical && !film) {
          const top = Math.min(H * 0.62, 560);
          const g = ctx.createLinearGradient(0, p.y, 0, p.y - top);
          g.addColorStop(0, "rgba(150,250,205,.5)");
          g.addColorStop(1, "rgba(120,120,230,0)");
          ctx.fillStyle = g;
          ctx.globalAlpha = 0.5 * k;
          ctx.fillRect(p.x - 1.5, p.y - top, 3, top);
          ctx.globalAlpha = 0.1 * k;
          ctx.fillRect(p.x - 26, p.y - top, 52, top);
        }
      });
    }

    const loop = (now: number) => {
      draw(now);
      if (visible && !reduced) raf = requestAnimationFrame(loop);
    };

    // Only animate while the section is near the screen.
    const near = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) loadFilm();
      },
      { rootMargin: "150% 0px" },
    );
    near.observe(section);

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        cancelAnimationFrame(raf);
        if (visible && !reduced) raf = requestAnimationFrame(loop);
      },
      { rootMargin: "120px" },
    );
    io.observe(section);

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();
    void document.fonts?.ready.then(resize);

    return () => {
      io.disconnect();
      near.disconnect();
      delete section.dataset.film;
      ro.disconnect();
      cancelAnimationFrame(raf);
      delete section.dataset.live;
    };
    // The step count never changes; a language switch only swaps text.
  }, [steps.length]);

  return (
    <section ref={sectionRef} className="aurora">
      <div className="aurora-pin">
        <canvas ref={filmRef} className="aurora-film" aria-hidden="true" />
        <canvas ref={canvasRef} className="aurora-sky" aria-hidden="true" />
        <div ref={ghostRef} className="aurora-ghost" aria-hidden="true" />
        <div className="aurora-inner">
          <div>
            <span className="aurora-eyebrow">{label}</span>
            <h2 className="aurora-headline">{headline}</h2>
          </div>
          <ol ref={listRef} className="aurora-steps">
            {steps.map((step, i) => (
              <li key={i} data-step>
                <span className="aurora-orb">{String(i + 1).padStart(2, "0")}</span>
                <h3>{step.title}</h3>
                <p>{step.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
