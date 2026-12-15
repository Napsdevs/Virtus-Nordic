import { useEffect, useRef, useState } from "react";
import TodayIcon from "@material-symbols/svg-400/outlined/today.svg?react";
import ChartIcon from "@material-symbols/svg-400/outlined/monitoring.svg?react";
import GroupIcon from "@material-symbols/svg-400/outlined/groups.svg?react";
import ChatIcon from "@material-symbols/svg-400/outlined/chat_bubble.svg?react";
import CheckIcon from "@material-symbols/svg-400/outlined/check.svg?react";
import ChevronIcon from "@material-symbols/svg-400/outlined/chevron_right.svg?react";
import PlayIcon from "@material-symbols/svg-400/outlined/play_arrow-fill.svg?react";
import SendIcon from "@material-symbols/svg-400/outlined/arrow_upward.svg?react";
import { HomeIndicator, StatusBar } from "../../ios";
import {
  Pressable,
  Scroll,
  Sheet,
  Stack,
  Tabs,
  useDemo,
  useNav,
  useTourValue,
  type DemoModule,
  type TourStep,
} from "../../kit";
import { ClassesScreen } from "./classes";
import {
  ASSET,
  CLINIC,
  EXERCISES,
  THERAPIST,
  WEEK_NOW,
  WEEKS_TOTAL,
  cap,
  day,
  nextMonday,
} from "./data";
import { Avatar, Photo, Ring } from "./parts";
import { PlayerScreen } from "./player";
import { ProgressScreen } from "./progress";
import { StoreProvider, useStore } from "./store";
import "./styles.css";

/* ════════════════════════════════ I dag ═══════════════════════════════════ */

function TodayScreen() {
  const nav = useNav();
  const store = useStore();
  const total = EXERCISES.length;
  const done = EXERCISES.filter((e) => store.done.includes(e.id)).length;
  const next = EXERCISES.find((e) => !store.done.includes(e.id));
  const left = EXERCISES.filter((e) => !store.done.includes(e.id));
  const minutes = left.reduce((n, e) => n + e.minutes, 0);
  const today = day(0);
  const appt = day(nextMonday());
  const [visit, setVisit] = useState(false);

  return (
    <>
      <Scroll>
        <div className="ft-brand">
          <b>{CLINIC.name}</b>
          <small>{CLINIC.line}</small>
        </div>
        <div className="ft-hello">
          <p>
            {cap(today.long)} {today.date}. {today.month}
          </p>
          <h1>Godmorgen, Karen</h1>
        </div>

        <div className="ft-pad">
          <section className="ft-hero" data-done={!next}>
            <Ring value={done / total} size={84} stroke={8}>
              {next ? (
                <b>
                  {done}
                  <i>/{total}</i>
                </b>
              ) : (
                <CheckIcon />
              )}
            </Ring>
            <div className="ft-hero__text">
              <small>
                Skulder · uge {WEEK_NOW} af {WEEKS_TOTAL}
              </small>
              <b>{next ? "Dagens program" : "Programmet er klaret"}</b>
              <span>
                {next
                  ? `${left.length} ${left.length === 1 ? "øvelse" : "øvelser"} · ca. ${minutes} min`
                  : "Vi ses igen i morgen"}
              </span>
            </div>
            {next && (
              <Pressable
                tour="continue"
                className="ft-hero__go"
                sound="pop"
                onPress={() => nav.push("player", next.id)}
                aria-label="Fortsæt programmet"
              >
                <PlayIcon />
              </Pressable>
            )}
          </section>

          <p className="ft-label">Øvelser</p>
          <div className="ft-list">
            {EXERCISES.map((e) => {
              const isDone = store.done.includes(e.id);
              return (
                <Pressable
                  key={e.id}
                  tour={`ex-${e.id}`}
                  className="ft-ex"
                  feedback="dim"
                  data-done={isDone}
                  onPress={() => nav.push("player", e.id)}
                >
                  <Photo src={e.image} className="ft-ex__img" />
                  <span className="ft-ex__text">
                    <b>{e.name}</b>
                    {e.sets} × {e.reps} · {e.minutes} min
                  </span>
                  {isDone ? (
                    <i className="ft-tick">
                      <CheckIcon />
                    </i>
                  ) : (
                    <i className="ft-go">Start</i>
                  )}
                </Pressable>
              );
            })}
          </div>

          {store.checkin ? (
            <section className="ft-card ft-checkin" data-done data-tour="checkin-sent">
              <i className="ft-tick">
                <CheckIcon />
              </i>
              <span>
                <b>Check-in sendt til {THERAPIST.first}</b>
                Smerte {store.checkin.pain} af 10 · {store.checkin.effort.toLowerCase()}
              </span>
            </section>
          ) : (
            <Pressable
              tour="checkin"
              className="ft-card ft-checkin"
              onPress={() => store.setCheckinOpen(true)}
            >
              <Avatar initial={THERAPIST.initial} />
              <span>
                <b>Dagens check-in</b>
                Fortæl {THERAPIST.first}, hvordan skulderen har det
              </span>
              <ChevronIcon className="ft-chev" />
            </Pressable>
          )}

          <p className="ft-label">Næste tid</p>
          <Pressable tour="appointment" className="ft-card ft-appt" onPress={() => setVisit(true)}>
            <span className="ft-appt__date">
              <small>{appt.short}</small>
              <b>{appt.date}</b>
            </span>
            <span className="ft-appt__text">
              <b>Opfølgende behandling</b>
              Kl. 10.00 · {THERAPIST.name}
            </span>
            <ChevronIcon className="ft-chev" />
          </Pressable>
        </div>
      </Scroll>
      <Sheet open={visit} onClose={() => setVisit(false)}>
        <div className="ft-sheet ft-visit">
          <h3>Opfølgende behandling</h3>
          <p className="ft-sheet__sub">
            {cap(appt.long)} {appt.date}. {appt.month} kl. 10.00 · {THERAPIST.name},{" "}
            {THERAPIST.role.toLowerCase()}
          </p>
          <dl className="ft-info">
            <div>
              <dt>Adresse</dt>
              <dd>
                {CLINIC.address}
                <br />
                {CLINIC.city}
              </dd>
            </div>
            <div>
              <dt>Parkering</dt>
              <dd>{CLINIC.parking}</dd>
            </div>
            <div>
              <dt>Åbent</dt>
              <dd>
                {CLINIC.hours.map(([d, h]) => (
                  <span key={d}>
                    {d} <i>{h}</i>
                  </span>
                ))}
              </dd>
            </div>
            <div>
              <dt>Telefon</dt>
              <dd>{CLINIC.phone}</dd>
            </div>
          </dl>
          <p className="ft-remember">
            {CLINIC.bring} {CLINIC.cancel}
          </p>
          <Pressable
            tour="visit-close"
            className="ft-btn ft-btn--main"
            onPress={() => setVisit(false)}
          >
            Luk
          </Pressable>
        </div>
      </Sheet>
    </>
  );
}

/* ══════════════════════════════ check-in ══════════════════════════════════ */

const PAIN_WORDS = [
  "Ingen smerte",
  "Næsten ingen",
  "Let",
  "Let",
  "Moderat",
  "Moderat",
  "Tydelig",
  "Stærk",
  "Stærk",
  "Meget stærk",
  "Værst tænkelige",
];
const EFFORTS = ["For lette", "Passende", "For hårde"];

function PainSlider({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  const { play } = useDemo();
  const last = useRef(value);
  const apply = (v: number) => {
    const n = Math.max(0, Math.min(10, Math.round(v * 10)));
    if (n === last.current) return;
    last.current = n;
    play("tick", { rate: 0.9 + n * 0.04, volume: 0.7 });
    onChange(n);
  };
  const applyRef = useRef(apply);
  applyRef.current = apply;

  // The tour drives the slider with a `set` step; a finger drags it. The
  // listeners are native so the drag never reaches the sheet's own gesture.
  const track = useTourValue<HTMLDivElement>((v) => applyRef.current(v));
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    let dragging = false;
    const at = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      applyRef.current((e.clientX - r.left) / r.width);
    };
    const down = (e: PointerEvent) => {
      e.stopPropagation();
      dragging = true;
      el.setPointerCapture(e.pointerId);
      at(e);
    };
    const move = (e: PointerEvent) => {
      if (dragging) at(e);
    };
    const up = () => {
      dragging = false;
    };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    return () => {
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
    };
  }, [track]);

  return (
    <div
      className="ft-slider"
      data-tour="pain"
      ref={track}
      role="slider"
      aria-valuemin={0}
      aria-valuemax={10}
      aria-valuenow={value}
      aria-label="Smerte"
      style={{ ["--v" as string]: value / 10 }}
    >
      <span className="ft-slider__track">
        <i />
      </span>
      <span className="ft-slider__dots">
        {Array.from({ length: 11 }, (_, i) => (
          <i key={i} data-on={i <= value} />
        ))}
      </span>
      <span className="ft-slider__thumb" />
    </div>
  );
}

function CheckinSheet() {
  const store = useStore();
  const { after, play } = useDemo();
  const [pain, setPain] = useState(5);
  const [effort, setEffort] = useState<string | null>(null);
  const [state, setState] = useState<"edit" | "sending" | "sent">("edit");
  const open = store.checkinOpen;

  const send = () => {
    setState("sending");
    after(900, () => {
      setState("sent");
      play("success");
      after(1500, () => {
        store.setCheckin({ pain, effort: effort ?? "Passende" });
        store.setCheckinOpen(false);
      });
    });
  };

  return (
    <Sheet open={open} onClose={() => store.setCheckinOpen(false)}>
      <div className="ft-sheet ft-ci">
        {state === "sent" ? (
          <div className="ft-booked">
            <svg className="ft-done__mark" viewBox="0 0 120 120" aria-hidden="true">
              <circle cx="60" cy="60" r="54" pathLength={1} />
              <path d="M38 62 L54 78 L84 45" pathLength={1} />
            </svg>
            <h3>Sendt til {THERAPIST.first}</h3>
            <p>Dit svar er klar til jeres næste tid.</p>
          </div>
        ) : (
          <>
            <h3>Hvordan har skulderen det?</h3>
            <p className="ft-sheet__sub">Efter dagens øvelser</p>

            <div className="ft-pain" data-level={pain <= 3 ? "low" : pain <= 6 ? "mid" : "high"}>
              <b key={pain}>{pain}</b>
              <span>{PAIN_WORDS[pain]}</span>
            </div>
            <PainSlider value={pain} onChange={setPain} />
            <div className="ft-slider__ends">
              <span>0</span>
              <span>10</span>
            </div>

            <p className="ft-ci__q">Øvelserne i dag var</p>
            <div className="ft-chips">
              {EFFORTS.map((e) => (
                <Pressable
                  key={e}
                  tour={`effort-${EFFORTS.indexOf(e)}`}
                  className="ft-chip"
                  sound="tick"
                  data-on={effort === e}
                  onPress={() => setEffort(e)}
                >
                  {e}
                </Pressable>
              ))}
            </div>

            <Pressable
              tour="checkin-send"
              className="ft-btn ft-btn--main"
              disabled={state === "sending"}
              onPress={send}
            >
              {state === "sending" ? <i className="ft-spin" /> : `Send til ${THERAPIST.first}`}
            </Pressable>
          </>
        )}
      </div>
    </Sheet>
  );
}

/* ══════════════════════════════ beskeder ══════════════════════════════════ */

function MessagesScreen() {
  const store = useStore();
  const { after, play } = useDemo();
  const [text, setText] = useState("");
  const [typing, setTyping] = useState(false);
  const end = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const box = end.current?.parentElement?.parentElement;
    if (box) box.scrollTop = box.scrollHeight;
  }, [store.messages.length, typing]);

  const send = () => {
    const body = text.trim();
    if (!body) return;
    store.addMessage({ from: "me", text: body, time: "09:41" });
    setText("");
    play("swoosh");
    after(1100, () => setTyping(true));
    after(3400, () => {
      setTyping(false);
      play("pop");
      store.addMessage({
        from: "them",
        text: "Tak, Karen. Jeg kigger på det og vender tilbage inden frokost.",
        time: "09:42",
      });
    });
  };

  return (
    <>
      <div className="ft-chat-head">
        <Avatar initial={THERAPIST.initial} className="ft-avatar--lg" />
        <span>
          <b>{THERAPIST.name}</b>
          {THERAPIST.role} · {CLINIC.name}
        </span>
      </div>
      <Scroll>
        <div className="ft-chat">
          {store.messages.map((m, i) => {
            const prev = store.messages[i - 1];
            return (
              <div key={m.id} className="ft-msg" data-from={m.from}>
                {(!prev || prev.time !== m.time) && <small>{m.time}</small>}
                <p>{m.text}</p>
              </div>
            );
          })}
          {typing && (
            <div className="ft-msg" data-from="them">
              <p className="ft-typing">
                <i />
                <i />
                <i />
              </p>
            </div>
          )}
          <span ref={end} />
        </div>
      </Scroll>
      <form
        className="ft-compose"
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        <input
          data-tour="message"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={`Skriv til ${THERAPIST.first}`}
          enterKeyHint="send"
        />
        <Pressable
          tour="message-send"
          className="ft-compose__send"
          sound={false}
          disabled={!text.trim()}
          onPress={send}
          aria-label="Send"
        >
          <SendIcon />
        </Pressable>
      </form>
    </>
  );
}

/* ═════════════════════════════════ shell ══════════════════════════════════ */

function MainScreen() {
  const store = useStore();
  const { tab } = store;
  return (
    <>
      <div className="ft-tab" hidden={tab !== "today"}>
        <TodayScreen />
      </div>
      <div className="ft-tab" hidden={tab !== "progress"}>
        <ProgressScreen />
      </div>
      <div className="ft-tab" hidden={tab !== "classes"}>
        <ClassesScreen />
      </div>
      <div className="ft-tab" hidden={tab !== "messages"}>
        <MessagesScreen />
      </div>
      <Tabs
        value={tab}
        onChange={(t) => {
          store.setTab(t);
          if (t === "messages") store.clearUnread();
        }}
        items={[
          { id: "today", label: "I dag", icon: TodayIcon },
          { id: "progress", label: "Fremgang", icon: ChartIcon },
          { id: "classes", label: "Hold", icon: GroupIcon },
          { id: "messages", label: "Beskeder", icon: ChatIcon, badge: store.unread || undefined },
        ]}
      />
      <CheckinSheet />
    </>
  );
}

function App() {
  // Decode the photographs up front so no screen arrives with an empty plate.
  useEffect(() => {
    for (const e of EXERCISES) new Image().src = e.image;
    for (const n of ["class-reformer", "class-ryg", "class-trx", "class-bassin"]) {
      new Image().src = `${ASSET}/${n}.jpg`;
    }
  }, []);
  return (
    <StoreProvider>
      <div className="ft-status">
        <StatusBar />
      </div>
      <Stack initial="main" screens={{ main: MainScreen, player: PlayerScreen }} />
      <div className="ft-homebar">
        <HomeIndicator />
      </div>
    </StoreProvider>
  );
}

/* ═════════════════════════════════ tour ═══════════════════════════════════ */

const tour: TourStep[] = [
  { do: "chapter", id: "today" },
  { do: "wait", ms: 1600 },
  { do: "scroll", target: "appointment", align: "end" },
  { do: "wait", ms: 1000 },
  { do: "tap", target: "ex-elastik" },

  { do: "chapter", id: "exercise" },
  { do: "wait", ms: 1000 },
  { do: "tap", target: "start" },
  { do: "waitFor", target: "next-set", timeout: 12000 },
  { do: "wait", ms: 1800 },
  { do: "tap", target: "next-set" },
  { do: "waitFor", target: "open-checkin", timeout: 12000 },
  { do: "wait", ms: 2200 },

  { do: "chapter", id: "checkin" },
  { do: "tap", target: "open-checkin" },
  { do: "wait", ms: 1000 },
  { do: "set", target: "pain", from: 0.5, to: 0.2, over: 1300 },
  { do: "wait", ms: 500 },
  { do: "tap", target: "effort-1" },
  { do: "wait", ms: 500 },
  { do: "tap", target: "checkin-send" },
  { do: "waitFor", target: "checkin-sent" },
  { do: "wait", ms: 900 },

  { do: "chapter", id: "progress" },
  { do: "tap", target: "tab-progress" },
  { do: "wait", ms: 1800 },
  { do: "tap", target: "metric-mobility" },
  { do: "wait", ms: 1600 },
  { do: "scroll", target: "note", align: "end" },
  { do: "wait", ms: 1700 },

  { do: "chapter", id: "class" },
  { do: "tap", target: "tab-classes" },
  { do: "wait", ms: 1100 },
  { do: "tap", target: "day-4" },
  { do: "wait", ms: 800 },
  { do: "tap", target: "class-4-1600-reformer" },
  { do: "wait", ms: 1500 },
  { do: "tap", target: "book" },
  { do: "waitFor", target: "book-close" },
  { do: "wait", ms: 1300 },
  { do: "tap", target: "book-close" },
  { do: "wait", ms: 900 },
  { do: "scroll", target: "klip", align: "start" },
  { do: "wait", ms: 5000 },
];

export const demo: DemoModule = {
  App,
  tour,
  sounds: {
    rep: `${ASSET}/sfx/rep.mp3`,
    setdone: `${ASSET}/sfx/setdone.mp3`,
    complete: `${ASSET}/sfx/complete.mp3`,
    ready: `${ASSET}/sfx/ready.mp3`,
    success: `${ASSET}/sfx/success.mp3`,
  },
};
