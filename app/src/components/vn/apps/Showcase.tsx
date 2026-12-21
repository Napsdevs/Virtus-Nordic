import {
  Suspense,
  lazy,
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type KeyboardEvent,
  type RefObject,
} from "react";
import { useNavigate } from "@tanstack/react-router";
import { AnimatePresence, motion } from "motion/react";
import { useLang } from "../../../lib/language";
import { pick } from "../../../lib/applications";
import { DEMOS, DEMO_LOADERS, findDemo } from "../../../lib/app-demos";
import { getQuality, useQuality } from "../../../lib/quality";
import { APP_STORIES, STAGE_COPY, demoIdFromSlug, demoSlug } from "../../../lib/app-stories";
import { CHASSIS_RATIO, claimArrival, livePhoneWidth, type Arrival } from "../../../lib/handoff";
import { plateUrl } from "./screens/plate";
import { canRunOrbit } from "./can-run-orbit";
import { Reveal } from "../visuals";
import { useBooking } from "../BookingModal";
import {
  LiveDevice,
  useSoundMuted,
  type DemoMeta,
  type DemoModule,
  type LiveDeviceHandle,
  type TourState,
} from "./kit";

/**
 * /applikationer — the stage.
 *
 * One viewport, one phone, one world. The phone runs the selected demo for
 * real; the page around it takes on that business's backdrop, colours and
 * type. Left of the phone the five names are the navigation; right of it the
 * tour's chapters are both a progress read-out and a way to jump. Under the
 * fold, in Virtus Nordic's own paper, the two lists a buyer scans.
 *
 * What the old page had and this one does not: the problem essay, the written
 * user journey and the technical list. The tour is the journey now, and the
 * other two explained instead of showed.
 */

/**
 * The phone around the live app, as the real 3D model (device/LiveShell3D).
 * Fetched on its own, after the page is up: three.js is not part of this
 * page's first load, and where it is not wanted it is never fetched at all.
 */
const LiveShell3D = lazy(() =>
  import("./device/LiveShell3D").then((m) => ({ default: m.LiveShell3D })),
);

/**
 * Whether this visit gets the 3D phone. It needs a fine pointer to be worth
 * anything (the tilt is the point), a wide stage and working WebGL, and it is
 * a nicety, so not on a metered line. `?phone=css` and `?phone=3d` force it
 * either way for the session, for comparing.
 */
function wants3dShell() {
  if (getQuality() === "min") return false;
  const asked = new URLSearchParams(window.location.search).get("phone");
  let choice: string | null = asked === "css" || asked === "3d" ? asked : null;
  try {
    if (choice) window.sessionStorage.setItem("vn-phone", choice);
    else choice = window.sessionStorage.getItem("vn-phone");
  } catch {
    /* ignore */
  }
  if (choice === "css") return false;
  const conn = (navigator as { connection?: { saveData?: boolean } }).connection;
  if (conn?.saveData && choice !== "3d") return false;
  if (!window.matchMedia("(pointer: fine) and (min-width: 1024px)").matches) return false;
  return canRunOrbit();
}

/* ───────────────────────────── tour state store ─────────────────────────────
   The device reports every step of the tour. Keeping that in React state on
   the page would re-render the phone (and the app inside it) on each report,
   so it lives in a small store that only the read-outs subscribe to. */

const IDLE: TourState = { status: "idle", chapter: null, progress: 0 };

function createTourStore() {
  let state = IDLE;
  const subs = new Set<() => void>();
  return {
    get: () => state,
    set: (next: TourState) => {
      state = next;
      subs.forEach((fn) => fn());
    },
    subscribe: (fn: () => void) => {
      subs.add(fn);
      return () => {
        subs.delete(fn);
      };
    },
  };
}
type TourStore = ReturnType<typeof createTourStore>;

const useTour = (store: TourStore) => useSyncExternalStore(store.subscribe, store.get, () => IDLE);

/* ───────────────────────────── chapter mapping ──────────────────────────────
   The page lists the chapters from the meta; the tour marks them in its
   script. They share ids, but a demo that has not landed yet runs a stand-in
   script with its own ids, so fall back to matching by position. */

type Marker = { id: string; label: string; tourId: string | null; from: number; to: number };

function buildMarkers(meta: DemoMeta, mod: DemoModule | undefined, lang: "da" | "en"): Marker[] {
  const marks = mod
    ? mod.tour.flatMap((s, i) =>
        s.do === "chapter" ? [{ id: s.id, at: i / mod.tour.length }] : [],
      )
    : [];
  const byId = meta.chapters.every((c) => marks.some((m) => m.id === c.id));
  return meta.chapters.map((c, i) => {
    const idx = byId ? marks.findIndex((m) => m.id === c.id) : i;
    const mark = marks[idx];
    return {
      id: c.id,
      label: pick(c.label, lang),
      tourId: mark?.id ?? null,
      from: mark?.at ?? 1,
      to: marks[idx + 1]?.at ?? 1,
    };
  });
}

/* ──────────────────────────────── sizing ────────────────────────────────── */

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

function usePhoneWidth(stage: RefObject<HTMLElement | null>) {
  const [width, setWidth] = useState(300);
  // Before paint, so the phone never shows at a stand-in size first.
  useIsoLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    const measure = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      // Wide: nav, stage padding and the control bar under the phone come off
      // the stage's height. Narrow: the page scrolls, so the phone only has
      // to fit on screen by itself, below the fixed nav. The sum lives in
      // lib/handoff.ts because a hero phone aims at the same place.
      setWidth(livePhoneWidth(vw, vh, el.clientHeight));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [stage]);
  return width;
}

/** How long the glass has to be left alone before the tour picks up again.
 *  The kit's default of nine seconds turned out to be shorter than reading a
 *  screen the visitor has just opened. */
const RESUME_AFTER = 16000;

const demoFor = (app: string | undefined) => findDemo(app ? demoIdFromSlug(app) : undefined);

/* ─────────────────────────────── the page ───────────────────────────────── */

export function Showcase({ appId }: { appId?: string }) {
  const { lang, t } = useLang();
  const c = STAGE_COPY[lang];
  const booking = useBooking();
  const navigate = useNavigate();

  const [selectedId, setSelectedId] = useState(() => demoFor(appId).id);
  const [dir, setDir] = useState(1);
  const [mods, setMods] = useState<Record<string, DemoModule>>({});
  const [seen, setSeen] = useState<string[]>(() => [demoFor(appId).id]);

  const meta = findDemo(selectedId);
  const mod = mods[meta.id];
  const index = DEMOS.findIndex((d) => d.id === meta.id);

  const stageRef = useRef<HTMLElement | null>(null);
  const device = useRef<LiveDeviceHandle>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const deviceRef = useRef<HTMLDivElement | null>(null);
  const store = useMemo(createTourStore, []);
  const width = usePhoneWidth(stageRef);

  // Arriving from a hero phone: lib/handoff.ts is holding a cover over the
  // page. Claim the arrival before the first paint, play its second half once
  // the phone has its real size, and only then let the tour begin, so the
  // visitor sees it from its first step.
  const [arrival, setArrival] = useState<Arrival | null>(null);
  const [arriving, setArriving] = useState<"" | "hold" | "pull" | "stay" | "calm">("");
  useIsoLayoutEffect(() => {
    const a = claimArrival(selectedId);
    if (!a) return;
    setArrival(a);
    // "hold" until the cover starts to let go: the text around the phone
    // must not have finished coming in before anyone can see it.
    setArriving("hold");
  }, []);
  // The 3D phone: asked for once the page has settled, shown once it has
  // drawn. Until then, and wherever it is not wanted, the CSS phone is it.
  const [shell, setShell] = useState<"css" | "wanted" | "3d">("css");
  const [host, setHost] = useState<HTMLDivElement | null>(null);
  const reduced = useMemo(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    [],
  );
  // The site's quality level (lib/quality.ts): below "full" the phone holds
  // still, and at "min" it is the CSS phone again.
  const quality = useQuality();
  useEffect(() => {
    if (quality === "min" && shell !== "css") setShell("css");
  }, [quality, shell]);
  useEffect(() => {
    if (arriving || shell !== "css" || !wants3dShell()) return;
    const t = window.setTimeout(() => setShell("wanted"), 700);
    return () => window.clearTimeout(t);
  }, [arriving, shell]);

  // When the live app takes over from the still after an arrival, the still
  // lingers over it for a moment and dissolves, so an app that opens with an
  // animation of its own does not blink.
  const [veilFor, setVeilFor] = useState<string | null>(null);
  const wasArriving = useRef(false);
  useEffect(() => {
    if (arriving) wasArriving.current = true;
    else if (wasArriving.current) {
      wasArriving.current = false;
      setVeilFor(selectedId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [arriving]);

  useEffect(() => {
    if (!arrival) return;
    let live = true;
    // Two frames: one for the phone's measured width to land, one for layout.
    const raf = requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        const device = deviceRef.current;
        const glass = device?.querySelector<HTMLElement>(".vn-phone__glass");
        const done = () => live && setArriving("");
        if (!device || !glass) return done();
        const begin = () => live && setArriving(arrival.calm ? "calm" : arrival.mode);
        void arrival.run({ device, glass, begin }).then(done, done);
      }),
    );
    return () => {
      live = false;
      cancelAnimationFrame(raf);
    };
  }, [arrival]);

  const select = useCallback(
    (id: string, sync = true) => {
      setSelectedId((prev) => {
        if (prev === id) return prev;
        const a = DEMOS.findIndex((d) => d.id === prev);
        const b = DEMOS.findIndex((d) => d.id === id);
        setDir(b > a ? 1 : -1);
        return id;
      });
      setSeen((s) => (s.includes(id) ? s : [...s, id]));
      store.set(IDLE);
      if (sync) {
        void navigate({
          to: ".",
          search: { app: demoSlug(id) },
          replace: true,
          resetScroll: false,
        } as never);
      }
    },
    [navigate, store],
  );

  // A hero phone, the back button or a pasted link changes ?app= without
  // remounting the page, so follow it.
  useEffect(() => {
    if (appId) select(demoFor(appId).id, false);
  }, [appId, select]);

  // The app itself is loaded on demand; the one after it is warmed up while
  // the visitor watches this one.
  useEffect(() => {
    let live = true;
    const load = (id: string) =>
      DEMO_LOADERS[id]?.().then((m) => {
        if (live) setMods((prev) => (prev[id] ? prev : { ...prev, [id]: m.demo }));
      });
    void load(meta.id);
    const next = DEMOS[(index + 1) % DEMOS.length];
    const warm = window.setTimeout(() => {
      void load(next.id);
      new Image().src = next.backdrop.poster;
    }, 2500);
    return () => {
      live = false;
      window.clearTimeout(warm);
    };
  }, [meta.id, index]);

  // The site's bar switches to its light-on-dark dress over a dark world. The
  // attribute is the home hero's (see HANDOFF.md, "the naming trap").
  useEffect(() => {
    const root = document.documentElement;
    if (meta.world.tone === "dark") root.setAttribute("data-hero-theme", "dusk");
    else root.removeAttribute("data-hero-theme");
    return () => root.removeAttribute("data-hero-theme");
  }, [meta.world.tone]);

  // Left alone at the top of the page, the stage moves on to the next app when
  // a tour has played through. Anywhere else it simply plays again.
  const endTimer = useRef<number | null>(null);
  const onEnd = useCallback(() => {
    if (endTimer.current) window.clearTimeout(endTimer.current);
    endTimer.current = window.setTimeout(() => {
      if (store.get().status !== "ended") return;
      if (window.scrollY < 120 && !document.hidden) {
        select(DEMOS[(index + 1) % DEMOS.length].id);
      } else {
        device.current?.restart();
      }
    }, 2600);
  }, [index, select, store]);
  useEffect(
    () => () => {
      if (endTimer.current) window.clearTimeout(endTimer.current);
    },
    [meta.id],
  );

  const onTabKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    const last = DEMOS.length - 1;
    const from = Math.max(0, tabRefs.current.indexOf(e.currentTarget));
    let next = -1;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") next = from === last ? 0 : from + 1;
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = from === 0 ? last : from - 1;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = last;
    if (next < 0) return;
    e.preventDefault();
    select(DEMOS[next].id);
    tabRefs.current[next]?.focus({ preventScroll: true });
  };

  // Keep the selected name in view on the small-screen rail.
  useEffect(() => {
    const tab = tabRefs.current[index];
    const rail = tab?.parentElement;
    if (!tab || !rail || rail.scrollWidth <= rail.clientWidth) return;
    rail.scrollTo({
      left: tab.offsetLeft - (rail.clientWidth - tab.offsetWidth) / 2,
      behavior: "smooth",
    });
  }, [index]);

  const markers = useMemo(() => buildMarkers(meta, mod, lang), [meta, mod, lang]);
  const story = APP_STORIES[meta.id];

  const world = {
    "--ax-base": meta.world.base,
    "--ax-ink": meta.world.ink,
    "--ax-accent": meta.world.accent,
  } as CSSProperties;

  return (
    <>
      <section
        ref={stageRef}
        className="ax"
        data-arrive={arriving || undefined}
        data-tone={meta.world.tone}
        style={world}
        aria-label={c.eyebrow}
      >
        <Backdrop seen={seen} activeId={meta.id} stage={stageRef} still={!!arriving} />

        <div className="ax-stage">
          <div className="ax-left">
            <h1 className="ax-eyebrow">
              {c.eyebrow}
              <span>{c.headline}</span>
            </h1>

            <div className="ax-apps" role="tablist" aria-label={c.pick} aria-orientation="vertical">
              {DEMOS.map((d, i) => {
                const on = d.id === meta.id;
                return (
                  <button
                    key={d.id}
                    ref={(el) => {
                      tabRefs.current[i] = el;
                    }}
                    type="button"
                    role="tab"
                    id={`ax-tab-${d.id}`}
                    className="ax-app"
                    aria-selected={on}
                    aria-controls="ax-panel"
                    tabIndex={on ? 0 : -1}
                    onClick={() => select(d.id)}
                    onKeyDown={onTabKeyDown}
                  >
                    <span className="ax-app__no" aria-hidden="true">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="ax-app__body">
                      <span
                        className="ax-app__name"
                        style={{
                          fontFamily: (d.theme as Record<string, string>)["--app-font-display"],
                        }}
                      >
                        {/* A name with a hyphen breaks as whole words. */}
                        {d.name.replace(/-/g, "\u2011")}
                      </span>
                      <span className="ax-app__more">
                        <span>
                          <span className="ax-app__cat">{pick(d.category, lang)}</span>
                          <span className="ax-app__tag">{pick(d.tagline, lang)}</span>
                        </span>
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div
            className="ax-center"
            role="tabpanel"
            id="ax-panel"
            aria-labelledby={`ax-tab-${meta.id}`}
          >
            {/* Small screens: the selected app's line sits above the phone,
                because the list beside it has become a rail. */}
            <p className="ax-blurb" key={meta.id}>
              <span>{pick(meta.category, lang)}</span>
              {pick(meta.tagline, lang)}
            </p>

            <div
              ref={(el) => {
                deviceRef.current = el;
                setHost(el);
              }}
              className="ax-device"
              data-shell={shell === "3d" ? "3d" : "css"}
              style={
                {
                  height: Math.round(width * CHASSIS_RATIO),
                  "--ax-gw": `${width}px`,
                } as CSSProperties
              }
            >
              <AnimatePresence mode="wait" custom={dir} initial={false}>
                <motion.div
                  key={meta.id}
                  className="ax-device__slot"
                  custom={dir}
                  // One body, five apps: with the 3D phone the body stays put
                  // and only what is on the glass changes.
                  variants={shell === "3d" ? GLASS_VARIANTS : PHONE_VARIANTS}
                  initial="enter"
                  animate="rest"
                  exit="exit"
                >
                  {/* While the page is arriving from the hero the phone shows
                      the still: drawing the live app for the first time is
                      the heaviest thing this page does, and it must not land
                      in the middle of the arrival. The app's first screen is
                      that same picture, so the swap is not seen. */}
                  <div className="ax-tilt">
                    {mod && !arriving ? (
                      <Phone
                        meta={meta}
                        mod={mod}
                        width={width}
                        store={store}
                        onEnd={onEnd}
                        handle={device}
                      />
                    ) : (
                      <div
                        className="vn-phone ax-shell"
                        style={{ "--screen-n": width, ...meta.theme } as CSSProperties}
                        role="img"
                        aria-label={c.loading}
                      >
                        <div className="vn-phone__glass">
                          {/* The app's first screen as a still, so the phone is
                            never empty while the app itself is on its way. */}
                          <img className="ax-shell__plate" src={plateUrl(meta.id)} alt="" />
                          <span className="vn-phone__island" />
                          <span className="vn-phone__gloss" />
                        </div>
                      </div>
                    )}
                    {veilFor === meta.id && (
                      <img
                        className="ax-handover"
                        src={plateUrl(meta.id)}
                        alt=""
                        onAnimationEnd={() => setVeilFor(null)}
                      />
                    )}
                  </div>
                </motion.div>
              </AnimatePresence>
              {shell !== "css" && host && (
                <Suspense fallback={null}>
                  <LiveShell3D
                    glassW={width}
                    host={host}
                    still={!!arriving || reduced || quality !== "full"}
                    onReady={() => setShell("3d")}
                  />
                </Suspense>
              )}
            </div>

            <Controls store={store} device={device} ready={!!mod && !arriving} />
          </div>

          <div className="ax-right">
            <Chapters
              key={meta.id}
              store={store}
              device={device}
              markers={markers}
              title={c.tour}
            />
            <a className="ax-more" href="#om-appen">
              {c.more}
              <svg viewBox="0 0 12 12" aria-hidden="true">
                <path d="M6 1.5v9M2 6.5l4 4 4-4" />
              </svg>
            </a>
          </div>
        </div>
      </section>

      <section
        id="om-appen"
        className="ax-story mx-auto max-w-6xl scroll-mt-20 px-5 py-16 md:px-8 md:py-24"
      >
        <div key={meta.id} className="ax-story__in">
          <span className="label-eyebrow">{pick(meta.category, lang)}</span>
          <h2 className="mt-3 font-display text-4xl font-semibold leading-tight text-navy md:text-5xl">
            {meta.name}
          </h2>
          <p className="mt-4 max-w-xl text-lg leading-relaxed text-navy/80">
            {pick(meta.tagline, lang)}
          </p>

          {story && (
            <div className="mt-12 grid gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-20">
              <div>
                <span className="label-eyebrow">{c.does}</span>
                <ul className="ax-feats mt-5">
                  {story.features.map((f, i) => (
                    <li key={i}>{pick(f, lang)}</li>
                  ))}
                </ul>
              </div>
              <div>
                <span className="label-eyebrow">{c.worth}</span>
                <dl className="ax-worth mt-5">
                  {story.value.map((v, i) => (
                    <div key={i}>
                      <dt>{pick(v.label, lang)}</dt>
                      <dd>{pick(v.body, lang)}</dd>
                    </div>
                  ))}
                </dl>
                <p className="mt-5 text-xs leading-relaxed text-navy/70">{c.valueNote}</p>
              </div>
            </div>
          )}
        </div>

        <p className="mt-14 max-w-2xl text-xs leading-relaxed text-navy/70">{c.disclaimer}</p>

        <Reveal delay={0.1} className="mt-14 border-t border-navy/12 pt-12 text-center">
          <h2 className="mx-auto max-w-2xl font-display text-2xl font-semibold leading-snug text-navy md:text-3xl">
            {t.apps.cta}
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-navy/70">
            {t.apps.ctaSub}
          </p>
          <button type="button" onClick={booking.open} className="btn btn-fill mt-8">
            {t.apps.ctaButton}
          </button>
        </Reveal>
      </section>
    </>
  );
}

const PHONE_VARIANTS = {
  enter: (dir: number) => ({ opacity: 0, x: 70 * dir, y: 14, rotate: 2.5 * dir, scale: 0.96 }),
  rest: {
    opacity: 1,
    x: 0,
    y: 0,
    rotate: 0,
    scale: 1,
    transition: { type: "spring" as const, stiffness: 150, damping: 21, mass: 0.9 },
  },
  exit: (dir: number) => ({
    opacity: 0,
    x: -56 * dir,
    y: 8,
    rotate: -2 * dir,
    scale: 0.96,
    transition: { duration: 0.28, ease: [0.4, 0, 1, 1] as const },
  }),
};

const GLASS_VARIANTS = {
  enter: { opacity: 0 },
  rest: { opacity: 1, transition: { duration: 0.32, ease: [0.4, 0, 0.2, 1] as const } },
  exit: { opacity: 0, transition: { duration: 0.2, ease: [0.4, 0, 1, 1] as const } },
};

/* ──────────────────────────────── the phone ─────────────────────────────── */

const Phone = memo(function Phone({
  meta,
  mod,
  width,
  store,
  onEnd,
  handle,
}: {
  meta: DemoMeta;
  mod: DemoModule;
  width: number;
  store: TourStore;
  onEnd: () => void;
  handle: RefObject<LiveDeviceHandle | null>;
}) {
  return (
    <LiveDevice
      ref={handle}
      meta={meta}
      module={mod}
      width={width}
      loop={false}
      resumeAfter={RESUME_AFTER}
      onState={store.set}
      onEnd={onEnd}
      label={meta.name}
    />
  );
});

/* ─────────────────────────────── backdrops ──────────────────────────────── */

/** How far past a column its frosted patch reaches, in px (see showcase.css). */
const FROST_REACH = { x: 84, y: 120 };

/** A backdrop's ready-blurred copy: the same picture at 256px wide, blurred to
 *  match what blur(26px) did to it at full size. Made with
 *  `ffmpeg -i backdrop.jpg -vf "scale=256:-2:flags=area,gblur=sigma=4.2,eq=saturation=1.15" backdrop-soft.jpg`. */
const softBackdrop = (poster: string) => poster.replace(/\.jpg$/, "-soft.jpg");

function Backdrop({
  seen,
  activeId,
  stage,
  still,
}: {
  seen: string[];
  activeId: string;
  stage: RefObject<HTMLElement | null>;
  /** Hold the video loops back: the page is still arriving from the hero. */
  still: boolean;
}) {
  const ref = useRef<HTMLDivElement | null>(null);

  // The world leans a few pixels against the pointer. Compositor only.
  useEffect(() => {
    const el = ref.current;
    const host = stage.current;
    if (!el || !host) return;
    if (!window.matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches)
      return;
    let raf = 0;
    const onMove = (e: PointerEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = host.getBoundingClientRect();
        el.style.setProperty("--ax-px", ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
        el.style.setProperty("--ax-py", ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
      });
    };
    host.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      host.removeEventListener("pointermove", onMove);
    };
  }, [stage]);

  /**
   * The frosted ground under the two columns of text.
   *
   * It used to be a `backdrop-filter: blur(26px)` on each column. Over a still
   * picture that is blurred once and kept; over a playing video it is blurred
   * again for every frame of the video, on two patches that together cover
   * about half the screen — the single most expensive thing on the page, and
   * the reason it stuttered on Retina displays.
   *
   * So the blur is done ahead of time instead: each backdrop has a small,
   * already-blurred copy (backdrop-soft.jpg), stretched over the stage and cut
   * down by a mask to the same two soft-edged patches the columns used to
   * frost. All that is left to do here is tell the mask where the columns are.
   */
  const frost = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = frost.current;
    const host = stage.current;
    if (!el || !host) return;
    const cols = [
      ["l", host.querySelector<HTMLElement>(".ax-left")],
      ["r", host.querySelector<HTMLElement>(".ax-right")],
    ] as const;
    const place = () => {
      const h = host.getBoundingClientRect();
      for (const [key, col] of cols) {
        if (!col) continue;
        // offset*, not the bounding box: a column sliding in on arrival is
        // transformed, and the patch should be where it is going to stand.
        let x = 0;
        let y = 0;
        for (let n: HTMLElement | null = col; n && n !== host; n = n.offsetParent as HTMLElement | null) {
          x += n.offsetLeft;
          y += n.offsetTop;
        }
        const w = col.offsetWidth;
        const ht = col.offsetHeight;
        if (!h.width || !w) continue;
        el.style.setProperty(`--${key}x`, `${(x + w / 2).toFixed(1)}px`);
        el.style.setProperty(`--${key}y`, `${(y + ht / 2).toFixed(1)}px`);
        el.style.setProperty(`--${key}w`, `${(w / 2 + FROST_REACH.x).toFixed(1)}px`);
        el.style.setProperty(`--${key}h`, `${(ht / 2 + FROST_REACH.y).toFixed(1)}px`);
      }
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(host);
    for (const [, col] of cols) if (col) ro.observe(col);
    return () => ro.disconnect();
  }, [stage]);

  return (
    <div ref={ref} className="ax-bg" aria-hidden="true">
      {DEMOS.filter((d) => seen.includes(d.id)).map((d) => (
        <BackdropLayer key={d.id} meta={d} on={d.id === activeId} still={still} />
      ))}
      <div ref={frost} className="ax-frost">
        {DEMOS.filter((d) => seen.includes(d.id)).map((d) => (
          <img
            key={d.id}
            src={softBackdrop(d.backdrop.poster)}
            data-on={d.id === activeId}
            alt=""
            decoding="async"
          />
        ))}
      </div>
      <span className="ax-scrim" />
      <span className="ax-grain" />
    </div>
  );
}

function BackdropLayer({ meta, on, still }: { meta: DemoMeta; on: boolean; still: boolean }) {
  const video = useRef<HTMLVideoElement | null>(null);
  const [moving, setMoving] = useState(false);
  const [wantVideo, setWantVideo] = useState(false);
  // The loop is for machines with room to spare; the still under it is the
  // same picture.
  const quality = useQuality();

  // The loop is a nicety: not under reduced motion, not on a metered line.
  useEffect(() => {
    if (!meta.backdrop.video) return;
    const conn = (navigator as { connection?: { saveData?: boolean } }).connection;
    if (conn?.saveData) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (quality !== "full") {
      setWantVideo(false);
      setMoving(false);
      return;
    }
    if (on && !still) setWantVideo(true);
  }, [meta.backdrop.video, on, still, quality]);

  useEffect(() => {
    const v = video.current;
    if (!v) return;
    if (on) void v.play().catch(() => {});
    else v.pause();
  }, [on, wantVideo]);

  return (
    <div className="ax-bg__layer" data-on={on} data-moving={moving}>
      <img src={meta.backdrop.poster} alt="" decoding="async" />
      {wantVideo && meta.backdrop.video && (
        <video
          ref={video}
          src={meta.backdrop.video}
          muted
          loop
          playsInline
          preload="auto"
          onPlaying={() => setMoving(true)}
        />
      )}
    </div>
  );
}

/* ─────────────────────────────── chapters ───────────────────────────────── */

function Chapters({
  store,
  device,
  markers,
  title,
}: {
  store: TourStore;
  device: RefObject<LiveDeviceHandle | null>;
  markers: Marker[];
  title: string;
}) {
  const tour = useTour(store);
  const list = useRef<HTMLOListElement | null>(null);

  let active = markers.findIndex((m) => m.tourId !== null && m.tourId === tour.chapter);
  if (active < 0 && tour.status === "ended") active = markers.length - 1;

  // Small screens show the chapters as a rail; keep the running one in view.
  useEffect(() => {
    const el = list.current;
    const item = el?.children[active] as HTMLElement | undefined;
    if (!el || !item || el.scrollWidth <= el.clientWidth) return;
    el.scrollTo({ left: item.offsetLeft - 20, behavior: "smooth" });
  }, [active]);

  return (
    <nav className="ax-chapters" aria-label={title}>
      <span className="ax-chapters__title">{title}</span>
      <ol ref={list}>
        {markers.map((m, i) => {
          const state = i < active ? "done" : i === active ? "on" : "todo";
          const span = Math.max(0.0001, m.to - m.from);
          const fill =
            state === "done"
              ? 1
              : state === "on"
                ? tour.status === "ended"
                  ? 1
                  : Math.min(1, Math.max(0.04, (tour.progress - m.from) / span))
                : 0;
          return (
            <li key={m.id} data-state={state}>
              <button
                type="button"
                disabled={!m.tourId}
                aria-current={state === "on" ? "step" : undefined}
                onClick={() => m.tourId && device.current?.goTo(m.tourId)}
              >
                <span className="ax-ch__no" aria-hidden="true">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="ax-ch__label">{m.label}</span>
                <span className="ax-ch__bar" aria-hidden="true">
                  <i style={{ transform: `scaleX(${fill})` }} />
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/* ─────────────────────────────── controls ───────────────────────────────── */

function Controls({
  store,
  device,
  ready,
}: {
  store: TourStore;
  device: RefObject<LiveDeviceHandle | null>;
  ready: boolean;
}) {
  const { lang } = useLang();
  const c = STAGE_COPY[lang];
  const tour = useTour(store);
  const [muted, setMuted] = useSoundMuted();

  const playing = tour.status === "playing" || tour.status === "ended";
  const status =
    tour.status === "user"
      ? c.statusUser
      : tour.status === "paused"
        ? c.statusPaused
        : tour.status === "idle"
          ? c.statusIdle
          : c.statusPlaying;

  return (
    <div className="ax-ctl" data-status={tour.status}>
      <button
        type="button"
        className="ax-ctl__btn ax-ctl__btn--main"
        disabled={!ready}
        aria-label={playing ? c.pause : tour.status === "user" ? c.resume : c.play}
        title={playing ? c.pause : tour.status === "user" ? c.resume : c.play}
        onClick={() => (playing ? device.current?.pause() : device.current?.play())}
      >
        {playing ? (
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <rect x="3.5" y="3" width="3" height="10" rx="1" />
            <rect x="9.5" y="3" width="3" height="10" rx="1" />
          </svg>
        ) : (
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M5 2.9v10.2a.6.6 0 0 0 .92.5l7.9-5.1a.6.6 0 0 0 0-1L5.92 2.4A.6.6 0 0 0 5 2.9Z" />
          </svg>
        )}
      </button>
      <button
        type="button"
        className="ax-ctl__btn"
        disabled={!ready}
        aria-label={c.restart}
        title={c.restart}
        onClick={() => device.current?.restart()}
      >
        <svg viewBox="0 0 16 16" aria-hidden="true" className="ax-ctl__stroke">
          <path d="M3 8a5 5 0 1 0 1.6-3.7" />
          <path d="M3 2.6v2.9h2.9" />
        </svg>
      </button>
      <p className="ax-ctl__status" aria-live="polite">
        <i aria-hidden="true" />
        <span key={tour.status}>{status}</span>
      </p>
      <button
        type="button"
        className="ax-ctl__btn"
        aria-pressed={!muted}
        aria-label={muted ? c.soundOn : c.soundOff}
        title={muted ? c.soundOn : c.soundOff}
        onClick={() => setMuted(!muted)}
      >
        <svg viewBox="0 0 16 16" aria-hidden="true" className="ax-ctl__stroke">
          <path d="M2.5 6.2h2.2L8 3.4v9.2L4.7 9.8H2.5Z" className="ax-ctl__fill" />
          {muted ? (
            <path d="m10.6 6.2 3.4 3.6m0-3.6-3.4 3.6" />
          ) : (
            <path d="M10.4 5.6a3.4 3.4 0 0 1 0 4.8M12.2 3.8a6 6 0 0 1 0 8.4" />
          )}
        </svg>
      </button>
    </div>
  );
}
