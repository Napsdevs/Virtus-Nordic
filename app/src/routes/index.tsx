import { createFileRoute, Link, useNavigate, useRouter, useSearch } from "@tanstack/react-router";
import {
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { useLang } from "../lib/language";
import { pathFor } from "../lib/site";
import { demoSlug } from "../lib/app-stories";
import { DEMO_LOADERS, findDemo } from "../lib/app-demos";
import {
  HANDOFF_MODES,
  handoffLeftHome,
  readHandoffMode,
  startHandoff,
  type HandoffMode,
  type Origin,
} from "../lib/handoff";
import { CONTACT, content } from "../lib/content";
import { Reveal, InkDivider, SERVICE_ICONS, useSectionProgress } from "../components/vn/visuals";
import { PhoneField } from "../components/vn/apps/PhoneField";
import { canRunOrbit } from "../components/vn/apps/can-run-orbit";
import { useBooking } from "../components/vn/BookingModal";

/**
 * The orbit is fetched, not bundled.
 *
 * It was a static import, which put three.js, drei and the postprocessing
 * chain — 292KB gzipped — plus 3.7MB of GLB and screen plates from
 * PhoneModel's module-scope preload into the homepage's eager graph. The
 * `canRunOrbit()` gate below has always been correct, but it decides in a
 * layout effect, long after a static import has already committed the bytes:
 * every phone paid for a canvas it would never mount.
 *
 * Deferring it costs desktop nothing that was not already being waited on. The
 * ring is behind a Suspense boundary for its models regardless, so the hero
 * device area is empty until those land — the chunk fetch happens inside that
 * same window rather than adding a new one.
 */
const HeroOrbit = lazy(() =>
  import("../components/vn/apps/HeroOrbit").then((m) => ({ default: m.HeroOrbit })),
);

/**
 * Lighting rigs the hero can be viewed under. `aurora` ships and needs no
 * parameter; the others are reachable at /?look=dusk | noir | gallery for
 * comparison. `dusk` is the original navy rig, kept so the change is one URL
 * away from being reviewed rather than one deploy away.
 */
export const LOOKS = ["aurora", "dusk", "noir", "gallery"] as const;
export type Look = (typeof LOOKS)[number];
export const DEFAULT_LOOK: Look = "aurora";

/** `look` picks a lighting rig; `transition` picks which way a hero phone
 *  leads into the Applications page (see lib/handoff.ts). Both are for
 *  comparing, and neither is kept in the address when it is not asked for. */
export const validateHomeSearch = (
  search: Record<string, unknown>,
): { look?: Look; transition?: HandoffMode } => {
  const look = LOOKS.find((l) => l === search.look);
  const transition = HANDOFF_MODES.find((m) => m === search.transition);
  return {
    ...(look && look !== DEFAULT_LOOK ? { look } : {}),
    ...(transition ? { transition } : {}),
  };
};

export const Route = createFileRoute("/")({
  // The default is stripped from the URL rather than pinned into it, so the
  // canonical homepage stays "/" and never picks up a redundant ?look=aurora.
  validateSearch: validateHomeSearch,
  head: () => ({
    meta: [
      { title: content.da.meta.home.title },
      { name: "description", content: content.da.meta.home.description },
    ],
  }),
  component: Index,
});

const d = (s: number) => ({ "--d": `${s}s` }) as CSSProperties;

/** useLayoutEffect warns when it runs during SSR, where it does nothing anyway. */
const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * The hero's device showcase, in whichever form this browser can support.
 *
 * Both live in the DOM together and the choice is structural rather than a
 * flag: PhoneField (the CSS field / swipeable rail) always renders, and the
 * WebGL orbit mounts over it only once the client has confirmed a wide
 * hover-capable viewport with working WebGL — at which point CSS hides the
 * field. So a phone, a WebGL failure, or JavaScript never running all land on
 * the original rail with no extra code path.
 *
 * The capability check has to run in an effect, not during render: it touches
 * matchMedia and a probe canvas, and deciding during SSR would either guess
 * wrong or mismatch on hydration. Until it has run the state is "pending" and
 * CSS hides the field, so a desktop visitor never sees the flat fallback
 * flash up before the orbit takes over. A layout effect makes that verdict
 * land before the browser paints the hydrated tree; with JavaScript off the
 * `js` class is never added and the field stays visible.
 *
 * REVERSIBLE: delete this component and render <PhoneField> directly to go
 * back to the CSS hero exactly as it was. Nothing else in the hero changed.
 */
type Select = (id: string, origin: Origin, keyboard: boolean) => void;

function HeroDevices({
  onSelect,
  onIntent,
  look,
}: {
  onSelect: Select;
  onIntent: (id: string) => void;
  look: Look;
}) {
  const [orbit, setOrbit] = useState<"pending" | "true" | "false">("pending");
  useIsoLayoutEffect(() => setOrbit(canRunOrbit() ? "true" : "false"), []);

  // The hero copy is held for the ring's cue (see HERO_CUE_AT in HeroOrbit).
  // Both escape hatches live here, because this is the component that knows
  // whether an entrance is going to happen at all:
  //   - no orbit, so no entrance to wait for: release at once;
  //   - orbit, but the models never arrive: release anyway on a backstop.
  // Copy that is late is a blemish; copy that never appears is a dead page.
  useEffect(() => {
    if (orbit === "pending") return;
    const hero = document.querySelector(".vn-hero");
    if (!hero) return;
    const release = () => hero.setAttribute("data-hero-cue", "go");
    if (orbit === "false") {
      release();
      return;
    }
    const backstop = setTimeout(release, 9000);
    return () => clearTimeout(backstop);
  }, [orbit]);

  return (
    <div className="vn-hero-devices" data-orbit={orbit}>
      {/* Fallback and mobile rail. Kept mounted so it can take over instantly
          if the orbit is not viable. */}
      <PhoneField onSelect={onSelect} onIntent={onIntent} />
      {orbit === "true" && (
        <Suspense fallback={null}>
          <HeroOrbit onSelect={onSelect} onIntent={onIntent} look={look} />
        </Suspense>
      )}
    </div>
  );
}

export function Index() {
  const { t, lang } = useLang();
  const booking = useBooking();
  const navigate = useNavigate();
  // Four process steps. The continuous parts of this section read
  // --section-progress straight from CSS; only the step count comes back into
  // React, and only when one is crossed.
  const [processRef, litSteps] = useSectionProgress<HTMLDivElement>(4);

  // Selecting a hero device hands off to the concept page with that concept
  // already open.
  //
  // The way there is lib/handoff.ts: it plays the leaving half over this page,
  // changes the route under cover and lets the Applications page play the
  // arriving half. Everything the next page needs starts downloading on the
  // click, so the animation and the network run side by side.
  const router = useRouter();
  const target = useCallback(
    (id: string) => ({ to: pathFor("apps", lang), search: { app: demoSlug(id) } }),
    [lang],
  );
  // Pointing at a phone (or tabbing to it) is the earliest honest sign of
  // where the visitor is going, so the page, the app and its backdrop start
  // loading then. Once per app; a repeat is answered from cache.
  const warmed = useRef(new Map<string, Promise<unknown>>());
  const warmConcept = useCallback(
    (id: string) => {
      let job = warmed.current.get(id);
      if (!job) {
        const poster = new Image();
        poster.src = findDemo(id).backdrop.poster;
        job = Promise.all([
          router.preloadRoute(target(id) as never),
          DEMO_LOADERS[id]?.(),
          poster.decode?.().catch(() => undefined),
        ]);
        warmed.current.set(id, job);
        job.catch(() => warmed.current.delete(id));
      }
      return job;
    },
    [router, target],
  );
  const openConcept = useCallback<Select>(
    (id, origin, keyboard) => {
      void startHandoff({
        id,
        origin,
        keyboard,
        preload: () => warmConcept(id),
        go: () => navigate(target(id)),
      });
    },
    [navigate, target, warmConcept],
  );
  // `?transition=` is read here so the choice is remembered for the session
  // even when the visitor comes back through a link that does not carry it.
  useEffect(() => {
    readHandoffMode();
    return handoffLeftHome;
  }, []);

  // The dusk hero needs to restyle the fixed nav, which is rendered outside
  // this route, so the flag goes on <html>. Removed on unmount so other pages
  // never inherit it. On a cold load the inline script in __root.tsx has
  // already set it before first paint — this effect covers client-side
  // navigation back to the homepage.
  //
  // REVERSIBLE: delete this effect (and the CSS keyed off the attribute) to put
  // the hero back on plain cream.
  useEffect(() => {
    document.documentElement.setAttribute("data-hero-theme", "dusk");
    return () => document.documentElement.removeAttribute("data-hero-theme");
  }, []);

  // The page has to tell the same story the 3D rig does — the reflections in
  // the devices come from an environment matched to this gradient, and a
  // mismatch between them is exactly what makes CGI look pasted on. Set on
  // <html> rather than the section because the nav, which lives outside this
  // route, has to move with it.
  //
  // Only the ALTERNATIVES need the attribute. Aurora is the base gradient in
  // CSS, so the default hero is correct on the first painted frame instead of
  // flashing the old palette until this effect runs.
  // `strict: false` reads the search of whichever route matched, rather than
  // binding to "/" — this component also serves /en, where Route.useSearch()
  // would be asking a route that is not in the current match tree.
  const { look = DEFAULT_LOOK } = useSearch({ strict: false }) as { look?: Look };
  useEffect(() => {
    if (look === DEFAULT_LOOK) return;
    document.documentElement.setAttribute("data-hero-look", look);
    return () => document.documentElement.removeAttribute("data-hero-look");
  }, [look]);

  return (
    <div>
      {/* ═══ HERO ═══ */}
      {/* data-hero-cue: the copy is held here until the ring has finished
          boarding and cues it. CSS only honours the hold where the orbit
          actually runs; HeroDevices releases it everywhere else. */}
      {/* The wrapper and the spacer after the hero are the stretch of scroll
          the hero holds still for while the ring rises past the copy. Inert
          unless the orbit runs; see .vn-hero-pin in applications.css. */}
      <div className="vn-hero-pin">
        <section
          className="vn-hero relative flex min-h-[100svh] flex-col items-center justify-center overflow-hidden px-5 pb-28 pt-28 text-center md:pb-0 md:pt-0"
          data-hero-cue="hold"
        >
          <div className="vn-hero-copy relative z-10">
            <span className="vn-hero-scrim" aria-hidden="true" />
            {/* The logo lives only in the header's top-left corner, so the
              hero does not repeat the name: the promise is the headline. */}
            <h1
              className="vn-hero-tagline enter mx-auto mt-4 max-w-3xl text-balance font-display text-[clamp(2.1rem,4.6vw,3.6rem)] font-medium leading-[1.08] tracking-[-0.01em] text-navy"
              style={d(0)}
            >
              {t.hero.tagline}
            </h1>
            <div
              className="vn-hero-ctas enter mt-9 flex flex-col items-center justify-center gap-4 sm:flex-row"
              style={d(0.4)}
            >
              <button type="button" onClick={booking.open} className="btn btn-outline">
                {t.hero.ctaPrimary}
              </button>
              <Link to={pathFor("services", lang)} className="btn btn-outline">
                {t.hero.ctaSecondary}
              </Link>
            </div>
          </div>

          <HeroDevices onSelect={openConcept} onIntent={warmConcept} look={look} />
        </section>
        <div className="vn-hero-pin-run" aria-hidden="true" />
      </div>

      {/* ═══ INTRO ═══
          No divider here on purpose. The hero now resolves into the page
          background rather than ending on an edge, and a stroke across that
          join puts the horizontal rule straight back. */}
      <section className="mx-auto max-w-6xl px-5 py-14 md:px-8 md:py-16">
        <div className="grid gap-10 md:grid-cols-2 md:gap-16">
          <Reveal>
            <p className="font-display text-2xl font-medium italic leading-snug text-navy md:text-[1.75rem]">
              {t.intro.quote}
            </p>
          </Reveal>
          <div>
            <Reveal delay={0.1}>
              <p className="text-navy/80 leading-relaxed">{t.intro.p1}</p>
            </Reveal>
            <Reveal delay={0.22}>
              <p className="mt-5 text-navy/80 leading-relaxed">{t.intro.p2}</p>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ═══ SERVICES TEASER ═══ */}
      <section className="mx-auto max-w-6xl px-5 py-14 md:px-8 md:py-16">
        <div className="grid gap-8 md:grid-cols-[1.1fr_1fr] md:items-end">
          <Reveal>
            <span className="label-eyebrow">{t.servicesTeaser.label}</span>
            <h2 className="mt-3 font-display text-4xl font-semibold leading-tight text-navy md:text-5xl">
              {t.servicesTeaser.headline}
            </h2>
          </Reveal>
          <Reveal delay={0.15}>
            <p className="text-navy/75 leading-relaxed">{t.servicesTeaser.sub}</p>
          </Reveal>
        </div>

        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {t.services.items.map((item, i) => (
            <Reveal key={item.title} delay={0.08 * i}>
              <Link
                to={pathFor("services", lang)}
                hash={`service-${i}`}
                className="srv-card block h-full"
                aria-label={`${item.title} — ${t.servicesTeaser.label}`}
              >
                {(() => {
                  const Icon = SERVICE_ICONS[i % SERVICE_ICONS.length];
                  return <Icon className="h-11 w-11" />;
                })()}
                <h3 className="mt-5 font-display text-xl font-semibold text-navy">{item.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-navy/70">{item.teaser}</p>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ═══ PROCESS ═══ */}
      <InkDivider variant={1} />
      <section className="mx-auto max-w-6xl px-5 py-14 md:px-8 md:py-16">
        <Reveal>
          <span className="label-eyebrow">{t.process.label}</span>
          <h2 className="mt-3 max-w-2xl font-display text-4xl font-semibold leading-tight text-navy md:text-5xl">
            {t.process.headline}
          </h2>
        </Reveal>

        <div ref={processRef} className="relative mt-14">
          {/* growing connector — horizontal on desktop */}
          <svg
            className="pointer-events-none absolute left-0 top-[1.55rem] hidden h-px w-full md:block"
            viewBox="0 0 100 1"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <line
              x1="0"
              y1="0.5"
              x2="100"
              y2="0.5"
              stroke="#1B6B6B"
              strokeWidth="1"
              opacity="0.5"
              pathLength={1}
              strokeDasharray={1}
              // Driven by CSS rather than a prop so scrolling never re-renders
              // the page; the custom property is written by useSectionProgress.
              style={{ strokeDashoffset: "calc(1 - var(--section-progress, 0))" }}
            />
          </svg>
          {/* growing connector — vertical on mobile */}
          <span
            className="absolute left-[1.55rem] top-0 block w-px bg-teal-1/50 md:hidden"
            style={{ height: "calc(var(--section-progress, 0) * 100%)" }}
            aria-hidden="true"
          />

          <ol className="grid gap-10 md:grid-cols-4 md:gap-6">
            {t.process.steps.map((step, i) => (
              <Reveal as="li" key={step.title} delay={0.1 * i} className="relative pl-16 md:pl-0">
                <div className="absolute left-0 top-0 md:relative">
                  <span className="step-num" data-lit={i < litSteps}>
                    {String(i + 1).padStart(2, "0")}
                  </span>
                </div>
                <h3 className="mt-0 font-display text-xl font-semibold text-navy md:mt-6">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-navy/70">{step.body}</p>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      {/* ═══ CRAFT — the scroll film: switched off. ═══
          The idea and the composition stay; the footage was not good enough
          to ship. Nothing was deleted: the component (components/vn/
          ScrollCraft.tsx), its styles, its copy and the clips in public/film/
          are all still here. To bring it back, import ScrollCraft and render
          <ScrollCraft /> on this line, last before the ask. */}

      {/* ═══ CTA BAND ═══ */}
      <InkDivider variant={3} />
      <section className="relative mx-auto max-w-4xl overflow-hidden px-5 py-20 text-center md:px-8 md:py-28">
        <Reveal className="relative">
          <h2 className="font-display text-4xl font-semibold leading-tight text-navy md:text-5xl">
            {t.ctaBand.headline}
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-navy/75">{t.ctaBand.sub}</p>
          <div className="mt-9 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <button type="button" onClick={booking.open} className="btn btn-fill">
              {t.ctaBand.book}
            </button>
            <a href={CONTACT.PHONE_HREF} className="btn btn-outline">
              {t.ctaBand.call}
            </a>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
