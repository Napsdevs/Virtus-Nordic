import { Link, useRouterState } from "@tanstack/react-router";
import { useEffect, useState, type CSSProperties } from "react";
import { useLang } from "../../lib/language";
import { CONTACT } from "../../lib/content";
import { counterpartPath, pathFor, type SitePath } from "../../lib/site";
import { accentProps, useAccent } from "../../lib/accent";
import { InkDivider } from "./visuals";
import { useBooking } from "./BookingModal";

function unusedBookHref(subject: string) {
  return `mailto:${CONTACT.EMAIL}?subject=${encodeURIComponent(subject)}`;
}

export function Nav() {
  const { lang, t } = useLang();
  const booking = useBooking();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => {
    // On the home page the hero holds still for a stretch of scroll while its
    // phones rise past the copy (.vn-hero-pin-run, which has no height
    // anywhere else). The bar stays open over the dark hero until that stretch
    // is over, rather than closing over a hero that has not moved.
    const onScroll = () => {
      const pinned = document.querySelector<HTMLElement>(".vn-hero-pin-run")?.offsetHeight ?? 0;
      setScrolled(window.scrollY > pinned + 24);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [pathname]);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  // Five items no longer fit beside the logo, language toggle and CTA below
  // ~1024px, so the full nav starts at lg and tablets get the same menu button
  // phones do.
  // Paths come from the route table so the nav always points at the current
  // language's URLs — the English nav links to /en/services, not /ydelser.
  const links: { to: SitePath; label: string }[] = [
    { to: pathFor("home", lang), label: t.nav.home },
    { to: pathFor("about", lang), label: t.nav.about },
    { to: pathFor("services", lang), label: t.nav.services },
    { to: pathFor("apps", lang), label: t.nav.apps },
    { to: pathFor("contact", lang), label: t.nav.contact },
  ];

  const isActive = (l: { to: string }) => pathname.replace(/(.)\/$/, "$1") === l.to;

  /**
   * Switching language is a navigation, not a state change.
   *
   * These are real links, so the counterpart URL is visible on hover, opens in
   * a new tab, and — the point of the whole exercise — is something a search
   * engine can follow to discover the other language.
   */
  const LangToggle = (
    <div className="flex items-center" aria-label="Language">
      <Link
        to={counterpartPath(pathname, "da")}
        className="lang-btn"
        data-on={lang === "da"}
        hrefLang="da"
        aria-current={lang === "da" ? "true" : undefined}
      >
        DA
      </Link>
      <span className="lang-sep text-[0.78rem] text-navy/30">·</span>
      <Link
        to={counterpartPath(pathname, "en")}
        className="lang-btn"
        data-on={lang === "en"}
        hrefLang="en"
        aria-current={lang === "en" ? "true" : undefined}
      >
        EN
      </Link>
    </div>
  );

  return (
    <>
      <header className={`nav-shell ${scrolled ? "scrolled" : ""} ${open ? "menu-open" : ""}`}>
        {/* Full width, so the logo sits in the corner rather than in from it.
            From lg up it is three columns: logo pinned left, links on the
            page's centre line, language and CTA pinned right. */}
        <div className="flex h-[4.5rem] items-center justify-between px-5 md:px-10 lg:grid lg:grid-cols-[1fr_auto_1fr] lg:gap-x-8">
          {/* The supplied Polaris artwork, never retyped. 180px is the
              brand guide's minimum width for the horizontal lockup. From lg to
              xl the centred links and the CTA leave it no room, so that band
              gets the mark alone, the guide's lockup for space-constrained
              placements. Two tones are stacked and crossfaded: cream over the
              dark top of the home hero, navy everywhere else (applications.css,
              "Over the dark top"). */}
          <Link
            to={pathFor("home", lang)}
            className="relative flex items-center lg:justify-self-start"
            aria-label="Virtus Nordic"
          >
            {(["dark", "light"] as const).map((tone) => (
              <span key={tone} className="nav-logo" data-tone={tone} aria-hidden="true">
                <img
                  src={`/brand/polaris-horizontal-${tone === "dark" ? "navy" : "cream"}.svg`}
                  alt=""
                  width={515}
                  height={105}
                  className="block h-auto w-[180px] lg:hidden xl:block xl:w-[200px]"
                />
                <img
                  src={`/brand/polaris-mark-${tone === "dark" ? "navy" : "cream"}.svg`}
                  alt=""
                  width={200}
                  height={200}
                  className="hidden h-11 w-11 lg:block xl:hidden"
                />
              </span>
            ))}
          </Link>

          <nav className="hidden items-center gap-6 lg:flex xl:gap-8" aria-label="Primary">
            {links.map((l) => (
              <Link key={l.to} to={l.to} className="nav-link" data-active={isActive(l)}>
                {l.label}
              </Link>
            ))}
          </nav>

          <div className="hidden items-center gap-5 lg:flex lg:justify-self-end">
            {LangToggle}
            <button
              type="button"
              onClick={booking.open}
              className="btn btn-fill btn-sm whitespace-nowrap"
            >
              {t.nav.cta}
            </button>
          </div>

          <div className="flex items-center gap-4 lg:hidden">
            {LangToggle}
            <button
              type="button"
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
              onClick={() => setOpen((v) => !v)}
              className="nav-burger flex h-10 w-10 flex-col items-center justify-center gap-[5px]"
            >
              <span
                className={`block h-[1.5px] w-6 bg-navy transition-transform duration-300 ${open ? "translate-y-[6.5px] rotate-45" : ""}`}
              />
              <span
                className={`block h-[1.5px] w-6 bg-navy transition-opacity duration-300 ${open ? "opacity-0" : ""}`}
              />
              <span
                className={`block h-[1.5px] w-6 bg-navy transition-transform duration-300 ${open ? "-translate-y-[6.5px] -rotate-45" : ""}`}
              />
            </button>
          </div>
        </div>
      </header>

      {open && (
        <div className="mobile-menu lg:hidden">
          {links.map((l, i) => (
            <Link
              key={l.to}
              to={l.to}
              className="nav-link"
              data-active={isActive(l)}
              onClick={() => setOpen(false)}
              style={{ "--d": `${0.08 + i * 0.07}s` } as CSSProperties}
            >
              {l.label}
            </Link>
          ))}
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              booking.open();
            }}
            className="btn btn-fill"
            style={{ "--d": "0.4s" } as CSSProperties}
          >
            {t.nav.cta}
          </button>
        </div>
      )}
    </>
  );
}

export function Footer() {
  const { t } = useLang();
  // The footer closes the page it belongs to, so it takes that page's pigment
  // rather than a house colour of its own.
  const accent = useAccent();
  return (
    <footer className="relative mt-4" {...accentProps(accent)}>
      <InkDivider variant={2} />
      <div className="mx-auto max-w-6xl px-5 pb-10 pt-2 md:px-8">
        <div className="flex flex-col items-start justify-between gap-8 md:flex-row md:items-end">
          <div>
            <img
              src="/brand/polaris-horizontal-navy.svg"
              alt="Virtus Nordic"
              width={515}
              height={105}
              loading="lazy"
              className="block h-auto w-[220px]"
            />
            <p className="mt-3 max-w-xs text-base text-navy/75">{t.footer.tagline}</p>
          </div>
          <div className="text-base text-navy/80">
            <p>
              <a
                href={`mailto:${CONTACT.EMAIL}`}
                className="underline decoration-teal-2/50 underline-offset-4 hover:text-navy"
              >
                {CONTACT.EMAIL}
              </a>
            </p>
            <p className="mt-1">
              <a href={CONTACT.PHONE_HREF} className="hover:text-navy">
                {CONTACT.PHONE}
              </a>
            </p>
            <p className="mt-1">Aalborg, Danmark</p>
          </div>
        </div>
        <hr className="hairline my-7" />
        <p className="text-sm tracking-[0.14em] text-navy/75">
          © {new Date().getFullYear()} Virtus Nordic · {t.footer.rights} ·{" "}
          {/* Licence obligation for the hero's device model — must stay visible.
              rel="noopener" because target="_blank" otherwise hands the opened
              page a reference back to this window. */}
          {t.footer.modelCredit}{" "}
          <a
            href="https://www.meshy.ai"
            target="_blank"
            rel="noopener noreferrer"
            className="underline decoration-navy/25 underline-offset-4 hover:text-navy/85"
          >
            Meshy
          </a>
        </p>
      </div>
    </footer>
  );
}
