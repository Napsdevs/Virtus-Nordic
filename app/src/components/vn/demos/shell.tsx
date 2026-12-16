import { Link } from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import type { Lang } from "../../../lib/content";
import type { L10n } from "../../../lib/applications";
import { pick } from "../../../lib/applications";

/**
 * Chrome shared by the three live demos.
 *
 * The demos are the portfolio: rather than describing integration, automation
 * and ongoing optimisation, each one is a working thing a visitor can press
 * buttons in. This wraps them so they share a header, a way back to the site,
 * and — non-negotiably — the line saying the data is invented.
 *
 * The dark register is set here by putting `.demo` on <body>'s child; the
 * marketing pages are cream and stay that way.
 */

const BACK: L10n = { da: "Tilbage til ydelser", en: "Back to services" };
const DISCLAIMER: L10n = {
  da: "Demo. Alle data er opdigtede, og intet forlader din browser. Flowet er bygget efter, hvordan integrationen faktisk ville køre — ikke som en optagelse.",
  en: "Demo. All data is invented and nothing leaves your browser. The flow is built the way the real integration would run — not as a recording.",
};

export function DemoShell({
  lang,
  eyebrow,
  title,
  sub,
  backTo,
  disclaimer,
  children,
}: {
  lang: Lang;
  eyebrow: L10n;
  title: L10n;
  sub: L10n;
  /** Where "back" goes — the services page in the visitor's language. */
  backTo: string;
  /** Replaces the standard disclaimer. The agent demo needs this when it is
   *  live: "nothing leaves your browser" stops being true there. */
  disclaimer?: L10n;
  children: ReactNode;
}) {
  // These pages are dark and full-bleed; the site's paper grain and cream
  // background would show through at the edges otherwise.
  //
  // Must track the TOP stop of .demo-sky's ramp in styles/demos.css, not
  // --d-bg — you only ever see this colour by overscrolling past the top of
  // the page, so matching the bottom of the ramp would show a seam. It is
  // duplicated rather than read from a custom property because <html> sits
  // above .demo in the tree, so var() does not resolve there.
  useEffect(() => {
    const prev = document.documentElement.style.background;
    document.documentElement.style.background = "#03151a";
    return () => {
      document.documentElement.style.background = prev;
    };
  }, []);

  return (
    <div className="demo">
      {/* The aurora. Decorative and inert — the <i> elements are the drifting
          bands, empty on purpose; all of their appearance is in the CSS. */}
      <div className="demo-sky" aria-hidden="true">
        <i className="demo-sky-a" />
        <i className="demo-sky-b" />
        <i className="demo-sky-c" />
      </div>

      <div className="demo-shell">
        <div className="demo-top">
          <Link to={backTo} className="demo-back">
            <span aria-hidden="true">&larr;</span>
            {pick(BACK, lang)}
          </Link>
          <span className="demo-wordmark">Virtus Nordic</span>
        </div>

        <header className="demo-head">
          <span className="demo-eyebrow">{pick(eyebrow, lang)}</span>
          <h1 className="demo-title">{pick(title, lang)}</h1>
          <p className="demo-sub">{pick(sub, lang)}</p>
          <p className="demo-note">
            <span aria-hidden="true">&#9888;</span>
            <span>{pick(disclaimer ?? DISCLAIMER, lang)}</span>
          </p>
        </header>

        {children}
      </div>
    </div>
  );
}

/** A metric tile. `accent` marks the number the demo is actually arguing for. */
export function Stat({
  k,
  v,
  unit,
  accent,
}: {
  k: string;
  v: string | number;
  unit?: string;
  accent?: boolean;
}) {
  return (
    <div className="d-stat">
      <div className="d-stat-k">{k}</div>
      <div className="d-stat-v" data-accent={accent ? "true" : "false"}>
        {v}
        {unit ? <span className="d-stat-u">{unit}</span> : null}
      </div>
    </div>
  );
}

/** Language for a demo, from ?lang=en. Demos live outside the /en route tree —
 *  they are one page each, linked from whichever edition the visitor was in. */
export function demoLang(search: { lang?: string }): Lang {
  return search.lang === "en" ? "en" : "da";
}
