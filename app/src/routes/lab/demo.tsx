import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { DEMOS, DEMO_LOADERS } from "../../lib/app-demos";
import {
  LiveDevice,
  useSoundMuted,
  type DemoMeta,
  type DemoModule,
  type LiveDeviceHandle,
  type TourState,
} from "../../components/vn/apps/kit";
import { meta as referenceMeta } from "../../components/vn/apps/demos/_reference";

/**
 * /lab/demo?app=<id> — the bench a live demo is built on.
 *
 * One demo, alone, on its backdrop, with every control the Applications page
 * will have: play, pause, restart, jump to a chapter, sound. Not linked from
 * the site and not indexed.
 *
 *   ?app=<id>        which demo (default: the kit reference app)
 *   ?w=<px>          screen width (default 330)
 *   ?auto=0          do not start the tour
 *   ?chapter=<id>    start at a chapter (used for screenshots)
 *   ?bare=1          phone only, no controls
 */
type Search = { app?: string; w?: number; auto?: string; chapter?: string; bare?: string };

export const Route = createFileRoute("/lab/demo")({
  validateSearch: (s: Record<string, unknown>): Search => ({
    app: typeof s.app === "string" ? s.app : undefined,
    w: Number(s.w) > 0 ? Number(s.w) : undefined,
    auto: s.auto != null ? String(s.auto) : undefined,
    chapter: typeof s.chapter === "string" ? s.chapter : undefined,
    bare: s.bare != null ? String(s.bare) : undefined,
  }),
  head: () => ({ meta: [{ title: "Demo bench" }, { name: "robots", content: "noindex" }] }),
  component: DemoBench,
});

function DemoBench() {
  const { app = "_reference", w = 330, auto, chapter, bare } = Route.useSearch();
  const meta: DemoMeta = DEMOS.find((d) => d.id === app) ?? referenceMeta;
  const [mod, setMod] = useState<DemoModule | null>(null);
  const [state, setState] = useState<TourState>({ status: "idle", chapter: null, progress: 0 });
  const [muted, setMuted] = useSoundMuted();
  const device = useRef<LiveDeviceHandle>(null);

  useEffect(() => {
    let live = true;
    setMod(null);
    void (DEMO_LOADERS[meta.id] ?? DEMO_LOADERS._reference)().then((m) => {
      if (live) setMod(m.demo);
    });
    return () => {
      live = false;
    };
  }, [meta.id]);

  // Not straight from the effect. goTo() remounts the app with flushSync, and
  // React will not flush synchronously while it is still committing effects:
  // the tour would start on the old app, which is then replaced under it, and
  // the fast-forward waits for ever on elements that are gone. One task later
  // is the same situation a chapter button is pressed in.
  useEffect(() => {
    if (!mod || !chapter) return;
    const t = window.setTimeout(() => device.current?.goTo(chapter), 0);
    return () => window.clearTimeout(t);
  }, [mod, chapter]);

  const dark = meta.world.tone === "dark";
  return (
    <div
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        gap: 20,
        padding: "32px 16px",
        color: meta.world.ink,
        background: `${meta.world.base} url(${meta.backdrop.poster}) center / cover no-repeat`,
        fontFamily: "Inter, system-ui, sans-serif",
      }}
    >
      {mod && (
        <LiveDevice
          key={meta.id}
          ref={device}
          meta={meta}
          module={mod}
          width={w}
          autoplay={auto !== "0" && !chapter}
          onState={setState}
          label={meta.name}
        />
      )}
      {!bare && (
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 8,
            justifyContent: "center",
            padding: "10px 14px",
            borderRadius: 14,
            fontSize: 13,
            background: dark ? "rgba(0,0,0,.45)" : "rgba(255,255,255,.7)",
            backdropFilter: "blur(12px)",
          }}
        >
          <button onClick={() => device.current?.play()}>Play</button>
          <button onClick={() => device.current?.pause()}>Pause</button>
          <button onClick={() => device.current?.restart()}>Restart</button>
          <button onClick={() => setMuted(!muted)}>{muted ? "Sound off" : "Sound on"}</button>
          {meta.chapters.map((c) => (
            <button
              key={c.id}
              onClick={() => device.current?.goTo(c.id)}
              style={{ fontWeight: state.chapter === c.id ? 700 : 400 }}
            >
              {c.label.da}
            </button>
          ))}
          <span data-testid="tour-state">
            {state.status} · {state.chapter ?? "-"} · {Math.round(state.progress * 100)}%
          </span>
        </div>
      )}
    </div>
  );
}
