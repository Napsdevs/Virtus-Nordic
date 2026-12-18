import { useEffect } from "react";
import { createFileRoute, useLocation } from "@tanstack/react-router";
import { Anything } from "../components/vn/Anything";
import { useLang } from "../lib/language";
import { CONTACT, content } from "../lib/content";
import { pick } from "../lib/applications";
import { exampleFor } from "../lib/service-examples";
import { InkDivider, Reveal, SERVICE_ICONS } from "../components/vn/visuals";

export const Route = createFileRoute("/ydelser")({
  head: () => ({
    meta: [
      { title: content.da.meta.services.title },
      { name: "description", content: content.da.meta.services.description },
    ],
  }),
  component: Services,
});

export function Services() {
  const { t, lang } = useLang();
  const book = `mailto:${CONTACT.EMAIL}?subject=${encodeURIComponent(t.contact.mailSubject)}`;
  const hash = useLocation({ select: (l) => l.hash });

  // Scroll to the deep-linked service (e.g. /ydelser#service-2 from a homepage
  // teaser card). Done explicitly and retried across ~700ms because the
  // router's scroll-restoration resets to the top after the target mounts —
  // the retries ensure our scroll runs last and sticks.
  useEffect(() => {
    const id = (hash ?? "").replace(/^#/, "");
    if (!id) return;
    const timers = [80, 250, 500, 750].map((ms) =>
      setTimeout(() => {
        const el = document.getElementById(id);
        if (!el) return;
        if (Math.abs(el.getBoundingClientRect().top - 112) < 4) return; // already there
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      }, ms),
    );
    return () => timers.forEach(clearTimeout);
  }, [hash]);

  return (
    <div>
      <section className="mx-auto max-w-5xl px-5 pb-10 pt-36 md:px-8 md:pt-44">
        <Reveal>
          <span className="label-eyebrow">{t.services.label}</span>
          <h1 className="mt-3 max-w-3xl font-display text-4xl font-semibold leading-tight text-navy md:text-6xl">
            {t.services.headline}
          </h1>
        </Reveal>
      </section>

      <div className="mx-auto max-w-5xl px-5 md:px-8">
        {t.services.items.map((item, i) => (
          <div key={item.title} id={`service-${i}`} className="scroll-mt-28">
            <InkDivider variant={i} />
            <Reveal className="py-10 md:py-14">
              <article className={`grid gap-8 md:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] md:gap-14 ${i % 2 === 1 ? "md:[direction:rtl]" : ""}`}>
                <div className="md:[direction:ltr]">
                  <div className="flex items-start gap-5">
                    {(() => { const Icon = SERVICE_ICONS[i % SERVICE_ICONS.length]; return <Icon className="h-12 w-12 shrink-0" />; })()}
                    <div>
                      <span className="font-display text-base font-semibold tracking-[0.25em] text-teal-1">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <h2 className="mt-1 font-display text-3xl font-semibold leading-tight text-navy md:text-4xl">
                        {item.title}
                      </h2>
                    </div>
                  </div>
                </div>
                <div className="md:[direction:ltr]">
                  {item.paras.map((p, j) => (
                    <p key={j} className={`leading-relaxed text-navy/85 ${j > 0 ? "mt-5" : ""}`}>
                      {p}
                    </p>
                  ))}
                  {/* A starting figure, not a rate card. It answers "can I
                      afford to ask?" — the question that otherwise makes people
                      leave instead of enquiring — while the note keeps the
                      number from being read as the whole cost. */}
                  <p className="mt-7 border-t border-navy/12 pt-5">
                    <span className="font-display text-2xl font-semibold text-navy">
                      {item.priceFrom}
                    </span>
                    <span className="mt-1 block text-base leading-relaxed text-navy/75">
                      {item.priceNote}
                    </span>
                  </p>

                  {/* A worked example, for the services that are hardest to
                      picture. The app build has five concept studies at
                      /applikationer instead, so it has none here. */}
                  {(() => {
                    const ex = exampleFor(i);
                    if (!ex) return null;
                    return (
                      <div className="svc-example mt-8">
                        <span className="label-eyebrow">{t.services.exampleLabel}</span>
                        <h3 className="mt-2 font-display text-xl font-semibold leading-snug text-navy md:text-2xl">
                          {pick(ex.title, lang)}
                        </h3>
                        <p className="mt-1 text-base italic text-navy/75">{pick(ex.who, lang)}</p>
                        <p className="mt-4 text-base leading-relaxed text-navy/85">
                          {pick(ex.problem, lang)}
                        </p>
                        <ol className="svc-flow mt-5">
                          {ex.steps.map((s, k) => (
                            <li key={k}>
                              <span className="svc-flow-n">{String(k + 1).padStart(2, "0")}</span>
                              <span className="svc-flow-t">{pick(s, lang)}</span>
                            </li>
                          ))}
                        </ol>
                        <p className="mt-5 border-l-2 border-teal-2/40 pl-4">
                          <span className="block font-display text-base font-semibold text-teal-1">
                            {pick(ex.effect, lang)}
                          </span>
                          <span className="mt-1 block text-sm leading-relaxed text-navy/75">
                            {pick(ex.effectNote, lang)}
                          </span>
                        </p>
                        {/* The example, as something you can actually press. */}
                        <a
                          href={lang === "en" ? `${ex.demo}?lang=en` : ex.demo}
                          className="btn btn-outline btn-sm mt-6"
                        >
                          {t.services.demoCta}
                        </a>
                      </div>
                    );
                  })()}
                </div>
              </article>
            </Reveal>
          </div>
        ))}
      </div>

      <InkDivider variant={t.services.items.length} />
      <Anything />

      <InkDivider variant={t.services.items.length + 1} />
      <section className="mx-auto max-w-3xl px-5 py-16 pb-24 text-center md:px-8 md:py-24">
        <Reveal>
          <h2 className="font-display text-3xl font-semibold leading-tight text-navy md:text-4xl">
            {t.services.closing}
          </h2>
          <a href={book} className="btn btn-fill mt-8">
            {t.services.closingCta}
          </a>
        </Reveal>
      </section>
    </div>
  );
}
