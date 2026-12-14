import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import type { L10n } from "../../lib/applications";
import { pick } from "../../lib/applications";
import { DemoShell, Stat, demoLang } from "../../components/vn/demos/shell";

/**
 * /demo/agent — the support agent, working, with a person in the loop.
 *
 * The hard part of selling an AI agent is not showing that it can write; it is
 * showing that it will not embarrass you. So this demo makes the reasoning
 * visible — each lookup it performs is listed as it happens — and the reply is
 * always a DRAFT with an approve button. The visitor is put in the seat of the
 * employee who stays responsible.
 *
 * The one genuinely automatic path (a pure order-status question, answered
 * from a system of record) is shown too, clearly marked, because that is the
 * honest version of the pitch: some things can send themselves, most should not.
 */

export const Route = createFileRoute("/demo/agent")({
  validateSearch: (s: Record<string, unknown>): { lang?: string } =>
    s.lang === "en" ? { lang: "en" } : {},
  head: () => ({
    meta: [
      { title: "Agenten · Live demo · Virtus Nordic" },
      {
        name: "description",
        content:
          "Interaktiv demo: en AI-agent læser henvendelsen, slår sagen op og lægger et svarudkast klar — et menneske godkender.",
      },
    ],
  }),
  component: AgentDemo,
});

type Ticket = {
  id: number;
  from: string;
  name: string;
  question: L10n;
  /** What the agent has to look up to answer it. */
  lookups: L10n[];
  reply: L10n;
  /** True when the answer comes purely from a system of record. */
  autoSafe: boolean;
  received: string;
  /** A message the visitor typed, still with the live agent. */
  pending?: boolean;
};

const TICKETS: Omit<Ticket, "id" | "received">[] = [
  {
    from: "k.sorensen@byggemarked-nord.dk",
    name: "Karen Sørensen",
    question: {
      da: "Hej — hvor langt er I med ordre 4718? Vi skulle gerne bruge den på fredag.",
      en: "Hi — how far along is order 4718? We were hoping to use it on Friday.",
    },
    lookups: [
      { da: "Fandt ordre 4718 · Byggemarked Nord", en: "Found order 4718 · Byggemarked Nord" },
      { da: "Status: afsendt 14/8 kl. 06:20", en: "Status: shipped 14 Aug, 06:20" },
      { da: "Fragtbrev GLS 0712 4488 91 · levering 15/8", en: "Waybill GLS 0712 4488 91 · delivery 15 Aug" },
    ],
    reply: {
      da: "Hej Karen,\n\nOrdre 4718 blev afsendt i går kl. 06:20 og er undervejs med GLS på fragtbrev 0712 4488 91. Den er sat til levering fredag den 15. august, så I når det til på fredag.\n\nDu kan følge den her: gls.dk/track/0712448891\n\nGod dag,\nVirtus Nordic Support",
      en: "Hi Karen,\n\nOrder 4718 shipped yesterday at 06:20 and is on its way with GLS on waybill 0712 4488 91. It's scheduled for delivery on Friday 15 August, so you'll have it in time.\n\nYou can track it here: gls.dk/track/0712448891\n\nBest,\nVirtus Nordic Support",
    },
    autoSafe: true,
  },
  {
    from: "regnskab@thistedmaskiner.dk",
    name: "Jens Overgaard",
    question: {
      da: "Vi kan ikke finde fakturaen for juli. Kan I sende den igen?",
      en: "We can't find the invoice for July. Could you resend it?",
    },
    lookups: [
      { da: "Fandt kunde · Thisted Maskiner", en: "Found customer · Thisted Maskiner" },
      { da: "Faktura 20268841 · juli · 18.420 kr.", en: "Invoice 20268841 · July · DKK 18,420" },
      { da: "Betalt 02/08 — ingen restance", en: "Paid 2 Aug — nothing outstanding" },
    ],
    reply: {
      da: "Hej Jens,\n\nSelvfølgelig. Faktura 20268841 for juli på 18.420 kr. er vedhæftet igen. Den er registreret betalt den 2. august, så der er ikke noget udestående.\n\nSig endelig til, hvis I skal bruge flere måneder.\n\nVenlig hilsen,\nVirtus Nordic Support",
      en: "Hi Jens,\n\nOf course. Invoice 20268841 for July at DKK 18,420 is attached again. It was recorded as paid on 2 August, so there's nothing outstanding.\n\nDo say if you need more months.\n\nBest regards,\nVirtus Nordic Support",
    },
    autoSafe: true,
  },
  {
    from: "pia@nordhaller.dk",
    name: "Pia Lund",
    question: {
      da: "De kabelbakker vi fik i sidste uge er forkerte — vi bestilte 200mm og fik 150mm. Hvad gør vi?",
      en: "The cable trays we got last week are wrong — we ordered 200mm and got 150mm. What do we do?",
    },
    lookups: [
      { da: "Fandt ordre 4692 · Nordhaller A/S", en: "Found order 4692 · Nordhaller A/S" },
      { da: "Ordrelinje: 44-2210 · 200mm · 12 stk.", en: "Order line: 44-2210 · 200mm · 12 pcs" },
      { da: "Plukliste viser 44-2150 · 150mm — afvigelse", en: "Pick list shows 44-2150 · 150mm — mismatch" },
      { da: "⚠ Reklamation — kræver menneskelig vurdering", en: "⚠ Complaint — needs human judgement" },
    ],
    reply: {
      da: "Hej Pia,\n\nDu har ret, og det er vores fejl. Ordre 4692 er skrevet til 44-2210 (200mm), men der er plukket 44-2150 (150mm).\n\nJeg sender 12 stk. 200mm afsted i dag til levering i morgen, og vi henter de forkerte samtidig — I skal ikke gøre noget.\n\nBeklager besværet.\n\nVenlig hilsen,\nVirtus Nordic Support",
      en: "Hi Pia,\n\nYou're right, and it's our mistake. Order 4692 is written for 44-2210 (200mm), but 44-2150 (150mm) was picked.\n\nI'm sending 12 pcs of the 200mm today for delivery tomorrow, and we'll collect the wrong ones at the same time — you don't need to do anything.\n\nSorry for the trouble.\n\nBest regards,\nVirtus Nordic Support",
    },
    autoSafe: false,
  },
  {
    from: "info@aalborg-el.dk",
    name: "Morten Bach",
    question: {
      da: "Kan I levere 40 stk. 71-0044 inden på torsdag? Og hvad koster det ved den mængde?",
      en: "Can you deliver 40 of 71-0044 before Thursday? And what does it cost at that quantity?",
    },
    lookups: [
      { da: "Vare 71-0044 · lager: 62 stk.", en: "Item 71-0044 · stock: 62 pcs" },
      { da: "Kundeaftale: 12% på gruppe 71", en: "Customer agreement: 12% on group 71" },
      { da: "Beregnet 88 kr. → 77,44 kr. pr. stk.", en: "Calculated DKK 88 → 77.44 per unit" },
      { da: "⚠ Prisbinding — bør godkendes af sælger", en: "⚠ Price commitment — should be approved by sales" },
    ],
    reply: {
      da: "Hej Morten,\n\nJa — vi har 62 stk. på lager, så 40 stk. kan sendes i dag og være hos jer onsdag.\n\nMed jeres aftale på gruppe 71 (12%) er prisen 77,44 kr. pr. stk., i alt 3.097,60 kr. ekskl. moms.\n\nSkal jeg lægge ordren ind?\n\nVenlig hilsen,\nVirtus Nordic Support",
      en: "Hi Morten,\n\nYes — we have 62 in stock, so 40 can ship today and reach you Wednesday.\n\nWith your group 71 agreement (12%), the price is DKK 77.44 per unit, DKK 3,097.60 excl. VAT in total.\n\nShall I place the order?\n\nBest regards,\nVirtus Nordic Support",
    },
    autoSafe: false,
  },
];

const T = {
  eyebrow: { da: "Live demo · Agentic Automation", en: "Live demo · Agentic Automation" },
  title: { da: "Kollegaen der har svaret klar", en: "The colleague who has the answer ready" },
  sub: {
    da: "En henvendelse lander i den fælles indbakke. Agenten læser den, slår sagen op i systemerne og lægger et færdigt svar klar. Du kan se præcis hvad den kiggede på — og du godkender, før noget bliver sendt.",
    en: "A message lands in the shared inbox. The agent reads it, looks the case up across the systems and lays a finished reply ready. You can see exactly what it consulted — and you approve before anything is sent.",
  },
  inbox: { da: "Indbakke", en: "Inbox" },
  thinking: { da: "Agentens opslag", en: "Agent lookups" },
  draft: { da: "Svarudkast", en: "Draft reply" },
  next: { da: "Næste henvendelse", en: "Next message" },
  auto: { da: "Kør automatisk", en: "Run automatically" },
  stop: { da: "Stop", en: "Stop" },
  reset: { da: "Nulstil", en: "Reset" },
  approve: { da: "Godkend og send", en: "Approve and send" },
  edit: { da: "Rediger", en: "Edit" },
  sent: { da: "Sendt", en: "Sent" },
  handled: { da: "Besvaret", en: "Answered" },
  avg: { da: "Gns. svartid", en: "Avg. response" },
  drafted: { da: "Udkast lavet af agent", en: "Drafted by agent" },
  saved: { da: "Tid sparet", en: "Time saved" },
  waiting: { da: "Venter på en henvendelse", en: "Waiting for a message" },
  pickOne: { da: "Vælg en henvendelse til venstre", en: "Pick a message on the left" },
  autoBadge: { da: "Kan sendes automatisk", en: "Safe to send automatically" },
  humanBadge: { da: "Kræver et menneske", en: "Needs a person" },
  reading: { da: "Læser", en: "Reading" },
  note: {
    da: "Agenten foreslår. Mennesket godkender. De to nederste sager er markeret som noget, der aldrig bør sende sig selv — en reklamation og en prisbinding.",
    en: "The agent proposes. A person approves. The two lower cases are marked as things that should never send themselves — a complaint and a price commitment.",
  },
  liveBadge: { da: "Live AI", en: "Live AI" },
  composeLabel: { da: "Skriv din egen henvendelse", en: "Write your own message" },
  composeHint: {
    da: "Prøv fx: “Hvor er ordre 4718?” eller “Kan I levere 40 stk. 71-0044 inden torsdag?”",
    en: "Try: “Where is order 4718?” or “Can you deliver 40 of 71-0044 before Thursday?”",
  },
  composeSend: { da: "Send til agenten", en: "Send to the agent" },
  you: { da: "Dig", en: "You" },
  working: { da: "Agenten arbejder …", en: "The agent is working …" },
  failed: {
    da: "Agenten kunne ikke svare lige nu. Prøv igen om lidt, eller brug de færdige eksempler.",
    en: "The agent could not answer just now. Try again in a moment, or use the prepared examples.",
  },
  limited: {
    da: "Du har sendt mange beskeder. Vent et par minutter, eller brug de færdige eksempler.",
    en: "You have sent a lot of messages. Wait a few minutes, or use the prepared examples.",
  },
  liveDisclaimer: {
    da: "Demo. Virksomhedens data er opdigtede. Skriver du selv en henvendelse, sendes teksten til en AI-model (Claude), som laver udkastet. Skriv ikke personlige oplysninger. De færdige eksempler forlader ikke din browser.",
    en: "Demo. The company's data is invented. If you write your own message, the text is sent to an AI model (Claude), which writes the draft. Do not enter personal information. The prepared examples never leave your browser.",
  },
} satisfies Record<string, L10n>;

const MAX_CHARS = 600;
const same = (text: string): L10n => ({ da: text, en: text });

function AgentDemo() {
  const search = Route.useSearch();
  const lang = demoLang(search);
  const t = (k: keyof typeof T) => pick(T[k], lang);

  const [queue, setQueue] = useState<Ticket[]>([]);
  const [active, setActive] = useState<number | null>(null);
  const [step, setStep] = useState(0);
  const [sent, setSent] = useState<number[]>([]);
  const [running, setRunning] = useState(false);
  const nextId = useRef(0);
  const timers = useRef<number[]>([]);

  // Whether the server has a key for the live agent. Asked once; until the
  // answer is yes the page is the scripted demo and nothing else is offered.
  const [live, setLive] = useState(false);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<L10n | null>(null);
  useEffect(() => {
    let on = true;
    fetch("/api/agent")
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { live?: boolean } | null) => {
        if (on && j?.live === true) setLive(true);
      })
      .catch(() => {});
    return () => {
      on = false;
    };
  }, []);

  const stamp = () => {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  };

  const add = useCallback(() => {
    const base = TICKETS[nextId.current % TICKETS.length];
    const id = ++nextId.current;
    const ticket: Ticket = { ...base, id, received: stamp() };
    setQueue((q) => [ticket, ...q].slice(0, 5));
    setActive((a) => a ?? id);
  }, []);

  // Hand a typed message to the live agent. The ticket appears in the inbox at
  // once, marked pending; when the answer lands it is filled in and the same
  // lookup walk the scripted cases use plays over the agent's real lookups.
  const ask = useCallback(async () => {
    const message = text.trim();
    if (!message || busy) return;
    const id = ++nextId.current;
    setBusy(true);
    setNotice(null);
    setText("");
    setRunning(false);
    setQueue((q) =>
      [
        {
          id,
          from: lang === "en" ? "you · live" : "dig · live",
          name: pick(T.you, lang),
          question: same(message),
          lookups: [],
          reply: same(""),
          autoSafe: false,
          received: stamp(),
          pending: true,
        },
        ...q,
      ].slice(0, 5),
    );
    setActive(id);
    try {
      const res = await fetch("/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, lang }),
      });
      const j = (await res.json().catch(() => null)) as {
        ok?: boolean;
        lookups?: string[];
        reply?: string;
        autoSafe?: boolean;
      } | null;
      if (!res.ok || !j?.ok || typeof j.reply !== "string") {
        throw new Error(res.status === 429 ? "limited" : "failed");
      }
      const answer = j;
      setQueue((q) =>
        q.map((x) =>
          x.id === id
            ? {
                ...x,
                pending: false,
                lookups: (answer.lookups ?? []).map(same),
                reply: same(answer.reply ?? ""),
                autoSafe: answer.autoSafe === true,
              }
            : x,
        ),
      );
    } catch (error) {
      // The scripted cases still work, so the failed ticket is simply removed
      // and the visitor is told once.
      setQueue((q) => q.filter((x) => x.id !== id));
      setActive((a) => (a === id ? null : a));
      setText(message);
      setNotice(error instanceof Error && error.message === "limited" ? T.limited : T.failed);
    } finally {
      setBusy(false);
    }
  }, [text, busy, lang]);

  // Walk the lookups one at a time for whichever ticket is selected.
  useEffect(() => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
    if (active === null) return;
    const ticket = queue.find((q) => q.id === active);
    if (!ticket || ticket.pending || sent.includes(active)) return;
    setStep(0);
    ticket.lookups.forEach((_, i) => {
      const id = window.setTimeout(() => setStep(i + 1), 550 * (i + 1));
      timers.current.push(id);
    });
  }, [active, queue, sent]);

  useEffect(() => {
    if (!running) return;
    add();
    const iv = window.setInterval(add, 5200);
    return () => window.clearInterval(iv);
  }, [running, add]);

  useEffect(
    () => () => {
      timers.current.forEach((id) => window.clearTimeout(id));
    },
    [],
  );

  const current = queue.find((q) => q.id === active) ?? null;
  const pending = current?.pending === true;
  const ready = current ? !pending && step >= current.lookups.length : false;
  const isSent = current ? sent.includes(current.id) : false;
  const answered = sent.length;

  return (
    <DemoShell
      lang={lang}
      eyebrow={T.eyebrow}
      title={T.title}
      sub={T.sub}
      backTo={lang === "en" ? "/en/services" : "/ydelser"}
      disclaimer={live ? T.liveDisclaimer : undefined}
    >
      {live && (
        <form
          className="d-panel mb-5 p-3"
          onSubmit={(e) => {
            e.preventDefault();
            void ask();
          }}
        >
          <label className="block">
            <span className="flex items-center gap-2">
              <span className="d-panel-title">{t("composeLabel")}</span>
              <span className="d-chip" data-live="true">
                <span className="d-live-dot mr-1" /> {t("liveBadge")}
              </span>
            </span>
            <textarea
              className="d-input mt-2"
              rows={2}
              maxLength={MAX_CHARS}
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void ask();
                }
              }}
              placeholder={t("composeHint")}
            />
          </label>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <button
              type="submit"
              className="d-btn"
              data-primary="true"
              disabled={busy || !text.trim()}
            >
              {busy ? t("working") : t("composeSend")}
            </button>
            {notice && (
              <span className="text-xs" style={{ color: "var(--d-warn)" }} role="status">
                {pick(notice, lang)}
              </span>
            )}
          </div>
        </form>
      )}

      <div className="mb-5 flex flex-wrap items-center gap-3">
        <button type="button" className="d-btn" data-primary="true" onClick={add}>
          {t("next")}
        </button>
        <button type="button" className="d-btn" onClick={() => setRunning((r) => !r)}>
          {running ? t("stop") : t("auto")}
        </button>
        <button
          type="button"
          className="d-btn"
          onClick={() => {
            setRunning(false);
            setQueue([]);
            setActive(null);
            setSent([]);
            nextId.current = 0;
          }}
        >
          {t("reset")}
        </button>
        <span className="ml-auto max-w-md text-xs" style={{ color: "var(--d-faint)" }}>
          {t("note")}
        </span>
      </div>

      <div className="d-stats mb-5">
        <Stat k={t("handled")} v={answered} />
        <Stat k={t("avg")} v={answered ? "1:12" : "—"} accent />
        <Stat k={t("drafted")} v={answered ? "100" : "0"} unit="%" />
        <Stat k={t("saved")} v={answered * 4} unit="min" />
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,0.8fr)_minmax(0,1.1fr)]">
        {/* inbox */}
        <section className="d-panel">
          <div className="d-panel-head">
            <span className="d-panel-title">{t("inbox")}</span>
            <span className="d-chip">{queue.length}</span>
          </div>
          <div className="space-y-2 p-3">
            {queue.length === 0 && (
              <p className="px-1 py-6 text-center text-xs" style={{ color: "var(--d-faint)" }}>
                {t("waiting")}
              </p>
            )}
            {queue.map((q) => {
              const on = q.id === active;
              const done = sent.includes(q.id);
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setActive(q.id)}
                  className="d-enter block w-full rounded-sm border p-3 text-left transition-colors"
                  style={{
                    borderColor: on ? "rgba(79,195,172,0.45)" : "var(--d-line)",
                    background: on ? "rgba(79,195,172,0.07)" : "var(--d-panel-2)",
                    opacity: done ? 0.5 : 1,
                  }}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-[0.78rem] font-medium">{q.name}</span>
                    <span className="d-mono text-[0.62rem]" style={{ color: "var(--d-faint)" }}>
                      {q.received}
                    </span>
                  </div>
                  <p className="d-mono mt-0.5 text-[0.62rem]" style={{ color: "var(--d-accent)" }}>
                    {q.from}
                  </p>
                  <p className="mt-1.5 text-[0.76rem] leading-relaxed" style={{ color: "var(--d-dim)" }}>
                    {pick(q.question, lang)}
                  </p>
                  {done && (
                    <p className="mt-1.5 text-[0.66rem]" style={{ color: "var(--d-accent)" }}>
                      ✓ {t("sent")}
                    </p>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {/* lookups */}
        <section className="d-panel">
          <div className="d-panel-head">
            <span className="d-panel-title">{t("thinking")}</span>
            {current && !ready && !isSent && (
              <span className="d-chip" data-live="true">
                <span className="d-live-dot mr-1" /> {t("reading")}
              </span>
            )}
          </div>
          <div className="p-3">
            {!current ? (
              <p className="px-1 py-6 text-center text-xs" style={{ color: "var(--d-faint)" }}>
                {t("pickOne")}
              </p>
            ) : pending ? (
              <p className="px-1 py-6 text-center text-xs" style={{ color: "var(--d-faint)" }}>
                {t("working")}
              </p>
            ) : (
              <ol className="space-y-2">
                {current.lookups.map((l, i) => {
                  const shown = i < step;
                  const warn = pick(l, lang).startsWith("⚠");
                  return (
                    <li
                      key={i}
                      className={shown ? "d-enter-x" : ""}
                      style={{
                        opacity: shown ? 1 : 0.18,
                        transition: "opacity .3s ease",
                      }}
                    >
                      <div
                        className="rounded-sm border px-2.5 py-2 text-[0.72rem] leading-relaxed"
                        style={{
                          borderColor: warn ? "rgba(224,164,88,0.35)" : "var(--d-line)",
                          background: warn ? "rgba(224,164,88,0.07)" : "transparent",
                          color: warn ? "var(--d-warn)" : "var(--d-dim)",
                        }}
                      >
                        <span className="d-mono mr-1.5" style={{ color: "var(--d-faint)" }}>
                          {String(i + 1).padStart(2, "0")}
                        </span>
                        {pick(l, lang)}
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </div>
        </section>

        {/* draft */}
        <section className="d-panel">
          <div className="d-panel-head">
            <span className="d-panel-title">{t("draft")}</span>
            {current && !pending && (
              <span
                className="d-chip"
                style={
                  current.autoSafe
                    ? { borderColor: "rgba(79,195,172,0.4)", color: "var(--d-accent)" }
                    : { borderColor: "rgba(224,164,88,0.4)", color: "var(--d-warn)" }
                }
              >
                {current.autoSafe ? t("autoBadge") : t("humanBadge")}
              </span>
            )}
          </div>
          <div className="p-3">
            {!current || !ready ? (
              <p className="px-1 py-10 text-center text-xs" style={{ color: "var(--d-faint)" }}>
                {pending ? t("working") : current ? "…" : t("pickOne")}
              </p>
            ) : (
              <div className="d-enter">
                <pre
                  className="whitespace-pre-wrap rounded-sm border p-3 text-[0.76rem] leading-relaxed"
                  style={{
                    borderColor: "var(--d-line)",
                    background: "var(--d-panel-2)",
                    color: "var(--d-text)",
                    fontFamily: "var(--font-body)",
                  }}
                >
                  {pick(current.reply, lang)}
                </pre>
                {isSent ? (
                  <p className="mt-3 text-[0.78rem]" style={{ color: "var(--d-accent)" }}>
                    ✓ {t("sent")}
                  </p>
                ) : (
                  <div className="mt-3 flex gap-2">
                    <button
                      type="button"
                      className="d-btn flex-1"
                      data-primary="true"
                      onClick={() => setSent((s) => [...s, current.id])}
                    >
                      {t("approve")}
                    </button>
                    <button type="button" className="d-btn">
                      {t("edit")}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      </div>
    </DemoShell>
  );
}
