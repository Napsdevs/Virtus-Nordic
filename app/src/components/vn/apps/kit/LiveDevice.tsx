import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { flushSync } from "react-dom";
import { AnimatePresence, MotionGlobalConfig, motion } from "motion/react";
import { DemoContext, useTimers, type DemoRuntime } from "./runtime";
import { sfx } from "./sfx";
import { chapterIndex, runTour } from "./tour";
import type { DemoMeta, DemoModule, TourState } from "./types";

/**
 * The live phone.
 *
 * Same chassis as PhoneFrame, but the glass is a real, interactive 390 x 844
 * app instead of a picture of one. It owns three things the app itself should
 * not have to think about:
 *
 *   1. the tour: plays the demo's script with a visible touch point, steps
 *      aside the moment a visitor touches the glass, and picks up again from
 *      the start of the same chapter after a quiet spell;
 *   2. the runtime handed to the app through useDemo(): tour-safe timers,
 *      sound, notification banners and the overlay layer for sheets;
 *   3. being a good citizen on the page: nothing plays off-screen or in a
 *      background tab, and nothing plays by itself under reduced motion.
 */

export type LiveDeviceHandle = {
  play: () => void;
  pause: () => void;
  restart: () => void;
  /** Bring the app to the start of a chapter and continue the tour there. */
  goTo: (chapterId: string) => void;
};

type Props = {
  meta: DemoMeta;
  module: DemoModule;
  /** Screen width in CSS px; the chassis derives everything else. */
  width: number;
  /** Start the tour by itself once the phone is on screen. Default true. */
  autoplay?: boolean;
  /** Start over when the tour ends. Default true. */
  loop?: boolean;
  /** How long after the visitor's last touch the tour resumes. */
  resumeAfter?: number;
  onState?: (state: TourState) => void;
  onEnd?: () => void;
  className?: string;
  /** Accessible name for the app region. */
  label: string;
};

type Banner = { key: number; title: string; body: string; app: string };

const reducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export const LiveDevice = forwardRef<LiveDeviceHandle, Props>(function LiveDevice(
  {
    meta,
    module,
    width,
    autoplay = true,
    loop = true,
    resumeAfter = 9000,
    onState,
    onEnd,
    className = "",
    label,
  },
  ref,
) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const pointerRef = useRef<HTMLSpanElement | null>(null);
  const overlayRef = useRef<HTMLDivElement | null>(null);

  const [epoch, setEpoch] = useState(0);
  const [instant, setInstant] = useState(false);
  const [banner, setBanner] = useState<Banner | null>(null);

  const instantRef = useRef(false);
  const isInstant = useCallback(() => instantRef.current, []);
  const timers = useTimers(isInstant);

  /* ── tour state, kept in refs: the engine runs outside React's render ── */
  const run = useRef<AbortController | null>(null);
  const state = useRef<TourState>({ status: "idle", chapter: null, progress: 0 });
  const onStateRef = useRef(onState);
  onStateRef.current = onState;
  const onEndRef = useRef(onEnd);
  onEndRef.current = onEnd;
  const visible = useRef(false);
  const idleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const loopTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const publish = useCallback((patch: Partial<TourState>) => {
    state.current = { ...state.current, ...patch };
    onStateRef.current?.(state.current);
  }, []);

  const stop = useCallback(() => {
    run.current?.abort();
    run.current = null;
    if (idleTimer.current) clearTimeout(idleTimer.current);
    if (loopTimer.current) clearTimeout(loopTimer.current);
    if (pointerRef.current) pointerRef.current.dataset.show = "false";
  }, []);

  const start = useCallback(
    async (chapterId?: string | null) => {
      stop();
      const stage = stageRef.current;
      const pointer = pointerRef.current;
      if (!stage || !pointer) return;

      const ac = new AbortController();
      run.current = ac;
      const idx = chapterId ? Math.max(0, chapterIndex(module.tour, chapterId)) : 0;

      // A fresh app every time: the only state a tour can rely on is the one
      // it built itself.
      timers.clear();
      const fastForward = idx > 0;
      const release = fastForward ? sfx.suspend() : null;
      if (fastForward) {
        instantRef.current = true;
        MotionGlobalConfig.skipAnimations = true;
      }
      flushSync(() => {
        setBanner(null);
        setInstant(fastForward);
        setEpoch((e) => e + 1);
      });
      delete pointer.dataset.x;
      delete pointer.dataset.y;

      const hooks = {
        stage,
        pointer,
        pendingTimers: timers.pending,
        onChapter: (id: string) => publish({ chapter: id }),
        onProgress: (progress: number) => publish({ progress }),
        onTap: () => sfx.play(meta.id, "tap"),
        onType: () => sfx.play(meta.id, "tick", { volume: 0.7 }),
      };

      publish({ status: "playing", chapter: chapterId ?? null });

      if (fastForward) {
        const res = await runTour(module.tour, hooks, {
          signal: ac.signal,
          until: idx,
          instant: true,
        });
        instantRef.current = false;
        MotionGlobalConfig.skipAnimations = false;
        release?.();
        if (res === "cancelled") {
          setInstant(false);
          return;
        }
        setInstant(false);
      }

      const res = await runTour(module.tour, hooks, { signal: ac.signal, from: idx });
      if (res !== "done" || run.current !== ac) return;
      run.current = null;
      publish({ status: "ended", progress: 1 });
      onEndRef.current?.();
      if (loop) loopTimer.current = setTimeout(() => void start(), 2600);
    },
    [loop, meta.id, module.tour, publish, stop, timers],
  );
  const startRef = useRef(start);
  startRef.current = start;

  useImperativeHandle(
    ref,
    () => ({
      play: () => void start(state.current.status === "ended" ? null : state.current.chapter),
      pause: () => {
        stop();
        publish({ status: "paused" });
      },
      restart: () => void start(),
      goTo: (chapterId) => void start(chapterId),
    }),
    [publish, start, stop],
  );

  /* ── the visitor takes over ── */
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const takeOver = (e: Event) => {
      if (!e.isTrusted) return;
      sfx.unlock();
      const status = state.current.status;
      // Paused from the page, or never started: the visitor is simply using
      // the app, and nothing should start by itself behind their back.
      if (status === "paused" || status === "idle") return;
      stop();
      if (status !== "user") publish({ status: "user" });
      idleTimer.current = setTimeout(() => {
        if (visible.current && !document.hidden) void startRef.current(state.current.chapter);
      }, resumeAfter);
    };
    stage.addEventListener("pointerdown", takeOver, true);
    stage.addEventListener("keydown", takeOver, true);
    stage.addEventListener("wheel", takeOver, { capture: true, passive: true });
    return () => {
      stage.removeEventListener("pointerdown", takeOver, true);
      stage.removeEventListener("keydown", takeOver, true);
      stage.removeEventListener("wheel", takeOver, true);
    };
  }, [publish, resumeAfter, stop]);

  /* ── any gesture on the page unlocks audio ── */
  useEffect(() => {
    const unlock = () => sfx.unlock();
    window.addEventListener("pointerdown", unlock, { passive: true });
    window.addEventListener("keydown", unlock);
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, []);

  /* ── only play while on screen and in the foreground ── */
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let auto = autoplay && !reducedMotion();
    let parked = false; // stopped by us, not by the visitor or the page

    const sync = () => {
      const shouldRun = visible.current && !document.hidden;
      if (shouldRun && (auto || parked)) {
        const chapter = parked ? state.current.chapter : null;
        auto = false;
        parked = false;
        void startRef.current(chapter);
      } else if (!shouldRun && state.current.status === "playing") {
        stop();
        parked = true;
        publish({ status: "idle" });
      }
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        visible.current = entry.isIntersecting && entry.intersectionRatio >= 0.35;
        sync();
      },
      { threshold: [0, 0.35, 0.6] },
    );
    io.observe(root);
    document.addEventListener("visibilitychange", sync);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", sync);
    };
  }, [autoplay, publish, stop]);

  /* ── a different demo in the same device: start clean ── */
  useEffect(() => {
    if (module.sounds) sfx.load(meta.id, module.sounds);
    return () => {
      stop();
      timers.clear();
      instantRef.current = false;
      MotionGlobalConfig.skipAnimations = false;
    };
  }, [meta.id, module, stop, timers]);

  const bannerKey = useRef(0);
  const runtime = useMemo<DemoRuntime>(
    () => ({
      id: meta.id,
      instant: isInstant,
      after: timers.after,
      play: (name, opts) => sfx.play(meta.id, name, opts),
      notify: ({ title, body, app }) => {
        if (instantRef.current) return;
        bannerKey.current += 1;
        const key = bannerKey.current;
        setBanner({ key, title, body, app: app ?? meta.name });
        sfx.play(meta.id, "notify");
        setTimeout(() => setBanner((b) => (b?.key === key ? null : b)), 4200);
      },
      overlay: overlayRef,
    }),
    [isInstant, meta.id, meta.name, timers.after],
  );

  const App = module.App;

  return (
    <div
      ref={rootRef}
      className={`vn-phone vn-live ${className}`}
      data-instant={instant ? "true" : "false"}
      data-status-bar={meta.statusBar ?? "dark"}
      style={{ "--screen-n": `var(--phone-n, ${width})`, ...meta.theme } as CSSProperties}
    >
      <div className="vn-phone__glass">
        <div ref={stageRef} className="vn-screen" role="application" aria-label={label}>
          <div className={`vn-scr k-root demo-${meta.id}`}>
            <DemoContext.Provider value={runtime}>
              <div className="k-app" key={epoch}>
                <App />
              </div>
              <div ref={overlayRef} className="k-overlay" key={`o${epoch}`} />
            </DemoContext.Provider>
            <AnimatePresence>
              {banner && (
                <motion.div
                  key={banner.key}
                  className="k-banner"
                  initial={{ y: -120, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: -120, opacity: 0 }}
                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  onClick={() => setBanner(null)}
                >
                  <span className="k-banner__icon" aria-hidden="true" />
                  <span className="k-banner__text">
                    <span className="k-banner__app">
                      {banner.app}
                      <i>nu</i>
                    </span>
                    <b>{banner.title}</b>
                    <span>{banner.body}</span>
                  </span>
                </motion.div>
              )}
            </AnimatePresence>
            <span ref={pointerRef} className="k-pointer" data-show="false" aria-hidden="true" />
          </div>
        </div>
        <span className="vn-phone__island" />
        <span className="vn-phone__gloss" />
      </div>
    </div>
  );
});
