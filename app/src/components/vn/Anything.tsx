import { Link } from "@tanstack/react-router";
import { useLang } from "../../lib/language";
import { pathFor } from "../../lib/site";
import { Reveal } from "./visuals";

/**
 * "And everything else."
 *
 * The four services are the usual requests, and a visitor whose task is not
 * one of them should not have to guess whether it is worth asking. This says
 * so once, briefly: a claim, a list short enough to scan, and a way to ask.
 *
 * The list is deliberately plain words in a ruled grid rather than logos or a
 * tag cloud: it has to read as a range of work, not as a pile of buzzwords.
 * Shown on the homepage and on the services page; the copy lives in
 * content.ts under `anything`.
 */
export function Anything() {
  const { t, lang } = useLang();
  const a = t.anything;
  return (
    <section className="mx-auto max-w-6xl px-5 py-14 md:px-8 md:py-16">
      <div className="grid gap-10 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] md:gap-16">
        <Reveal>
          <span className="label-eyebrow">{a.label}</span>
          <h2 className="mt-3 font-display text-4xl font-semibold leading-tight text-navy md:text-5xl">
            {a.headline}
          </h2>
          <p className="mt-5 max-w-md leading-relaxed text-navy/85">{a.sub}</p>
          <p className="mt-8 font-display text-xl font-medium italic text-navy">{a.ask}</p>
          <Link to={pathFor("contact", lang)} className="btn btn-outline mt-5">
            {a.cta}
          </Link>
        </Reveal>
        <Reveal delay={0.12}>
          <ul className="anything-list">
            {a.items.map((item, i) => (
              <li key={item}>
                <span className="anything-n" aria-hidden="true">
                  {String(i + 1).padStart(2, "0")}
                </span>
                {item}
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  );
}
