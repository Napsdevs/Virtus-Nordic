import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import {
  AnimatePresence,
  motion,
  useAnimationFrame,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";
import CutIcon from "@material-symbols/svg-400/outlined/content_cut.svg?react";
import EventIcon from "@material-symbols/svg-400/outlined/event.svg?react";
import ClubIcon from "@material-symbols/svg-400/outlined/id_card.svg?react";
import PersonIcon from "@material-symbols/svg-400/outlined/person.svg?react";
import BackIcon from "@material-symbols/svg-400/outlined/arrow_back_ios_new.svg?react";
import CheckIcon from "@material-symbols/svg-400/outlined/check.svg?react";
import PinIcon from "@material-symbols/svg-400/outlined/location_on.svg?react";
import CalendarAddIcon from "@material-symbols/svg-400/outlined/calendar_add_on.svg?react";
import BellIcon from "@material-symbols/svg-400/outlined/notifications.svg?react";
import ChevronIcon from "@material-symbols/svg-400/outlined/chevron_right.svg?react";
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
import "./styles.css";

/* ══════════════════════════════════ data ══════════════════════════════════ */

const IMG = "/apps/cutting-corner/img";

const BARBERS = [
  { id: "malthe", name: "Malthe", full: "Malthe Kjær", role: "Indehaver", seed: 1 },
  { id: "elias", name: "Elias", full: "Elias Haddad", role: "Fades og skæg", seed: 2 },
  { id: "signe", name: "Signe", full: "Signe Holm", role: "Klassisk klip", seed: 3 },
] as const;
type Barber = (typeof BARBERS)[number];

const SERVICES = [
  { id: "klip", name: "Klip", note: "Vask, klip og styling", min: 30, price: 320, covered: 320 },
  {
    id: "klipskaeg",
    name: "Klip og skæg",
    note: "Klip, skægtrim og varm serviet",
    min: 50,
    price: 450,
    covered: 320,
  },
  { id: "skaeg", name: "Skægtrim", note: "Form, kant og olie", min: 20, price: 180, covered: 0 },
] as const;
type Service = (typeof SERVICES)[number];

const WD_SHORT = ["Søn", "Man", "Tirs", "Ons", "Tors", "Fre", "Lør"];
const WD_LONG = ["søndag", "mandag", "tirsdag", "onsdag", "torsdag", "fredag", "lørdag"];
const MONTHS = [
  "januar",
  "februar",
  "marts",
  "april",
  "maj",
  "juni",
  "juli",
  "august",
  "september",
  "oktober",
  "november",
  "december",
];

const SLOTS = Array.from({ length: 18 }, (_, i) => {
  const h = 9 + Math.floor(i / 2);
  return `${h}.${i % 2 ? "30" : "00"}`;
});

type Day = {
  date: Date;
  /** Position among the days the shop is open, or -1 on a closed day. The
   *  tour addresses days by this, so the script never lands on a Sunday. */
  open: number;
};

function buildDays(): Day[] {
  const base = new Date();
  base.setHours(12, 0, 0, 0);
  let open = 0;
  return Array.from({ length: 7 }, (_, i) => {
    const date = new Date(base);
    date.setDate(base.getDate() + i + 1);
    return { date, open: date.getDay() === 0 ? -1 : open++ };
  });
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const longDate = (d: Date) => `${cap(WD_LONG[d.getDay()])} ${d.getDate()}. ${MONTHS[d.getMonth()]}`;
const shortDate = (d: Date) =>
  `${WD_SHORT[d.getDay()]} ${d.getDate()}. ${MONTHS[d.getMonth()].slice(0, 3)}`;

/** Someone else has this slot. Stable for a given day, barber and time. */
const isTaken = (day: Day, barber: Barber, slot: number) =>
  (day.open * 7 + slot * 13 + barber.seed * 5) % 10 < 4;

type Appt = {
  id: number;
  barber: Barber;
  service: Service;
  day: Day;
  slot: string;
  /** What the visitor pays in the shop. */
  price: number;
  /** Booked on one of the month's club cuts. */
  clip: boolean;
  moved: boolean;
};

/** The club includes two cuts a month. */
const CLIPS = 2;
const CLIPS_USED = 0;
const SAVED = 1840;
const kr = (n: number) => `${n.toLocaleString("da-DK")} kr`;
const when = (a: Appt) => a.day.date.getTime() + SLOTS.indexOf(a.slot);

/* ═════════════════════════════════ app state ══════════════════════════════ */

type TabId = "book" | "visits" | "club" | "profile";

type Shop = {
  days: Day[];
  today: Date;
  barberId: string | null;
  serviceId: string | null;
  choose: (next: { barberId?: string | null; serviceId?: string | null }) => void;
  /** Upcoming appointments, soonest first. */
  appts: Appt[];
  book: (a: Pick<Appt, "barber" | "service" | "day" | "slot">) => number;
  move: (id: number, day: Day, slot: string) => void;
  cancel: (id: number) => void;
  clipsLeft: number;
  saved: number;
  /** Price and club-cut use for a service booked right now. */
  quote: (s: Service) => { price: number; clip: boolean };
  reminder: boolean;
  setReminder: (on: boolean) => void;
  news: boolean;
  setNews: (on: boolean) => void;
  tab: TabId;
  setTab: (t: TabId) => void;
};

const ShopContext = createContext<Shop | null>(null);
const useShop = () => {
  const ctx = useContext(ShopContext);
  if (!ctx) throw new Error("useShop outside the app");
  return ctx;
};

/* ════════════════════════════════ small parts ═════════════════════════════ */

const Portrait = ({ barber, className = "" }: { barber: Barber; className?: string }) => (
  <img
    className={className}
    src={`${IMG}/${barber.id}.webp`}
    alt=""
    draggable={false}
    loading="eager"
  />
);

function Switch({
  on,
  onChange,
  tour,
}: {
  on: boolean;
  onChange: (on: boolean) => void;
  tour?: string;
}) {
  return (
    <Pressable
      tour={tour}
      className="cc-switch"
      feedback="none"
      sound="tick"
      role="switch"
      aria-checked={on}
      data-on={on ? "true" : "false"}
      onPress={() => onChange(!on)}
    >
      <i />
    </Pressable>
  );
}

/** A value that rolls to its next state, like a departure board. */
function Roll({ value, className = "" }: { value: string; className?: string }) {
  return (
    <span className={`cc-roll ${className}`}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={value}
          initial={{ y: "60%", opacity: 0, filter: "blur(3px)" }}
          animate={{ y: "0%", opacity: 1, filter: "blur(0px)" }}
          exit={{ y: "-60%", opacity: 0, filter: "blur(3px)" }}
          transition={{ type: "spring", stiffness: 260, damping: 26 }}
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/** What a service costs right now, with the list price struck when a club cut
 *  covers part of it. */
function Price({ service }: { service: Service }) {
  const q = useShop().quote(service);
  return (
    <span className="cc-price" data-club={q.clip ? "true" : "false"}>
      {q.clip && <s>{service.price}</s>}
      <b>{kr(q.price)}</b>
    </span>
  );
}

const Wordmark = ({ className = "" }: { className?: string }) => (
  <span className={`cc-word ${className}`}>
    Cutting <i>Corner</i>
  </span>
);

/* ══════════════════════════════════ ticket ════════════════════════════════ */

function Ticket({ appt }: { appt: Appt }) {
  const moved = appt.moved;
  return (
    <div className="cc-ticket" data-tour="ticket">
      <div className="cc-ticket__top">
        <div className="cc-ticket__head">
          <span>Cutting Corner</span>
          <AnimatePresence>
            {moved && (
              <motion.em
                data-tour="moved"
                initial={{ scale: 1.6, opacity: 0, rotate: -14 }}
                animate={{ scale: 1, opacity: 1, rotate: -4 }}
                exit={{ opacity: 0 }}
                transition={{ type: "spring", stiffness: 420, damping: 20, delay: 0.35 }}
              >
                Flyttet
              </motion.em>
            )}
          </AnimatePresence>
        </div>
        <Roll className="cc-ticket__time" value={appt.slot} />
        <Roll className="cc-ticket__date" value={longDate(appt.day.date)} />
      </div>
      <div className="cc-ticket__perf" aria-hidden="true" />
      <div className="cc-ticket__stub">
        <Portrait barber={appt.barber} className="cc-ticket__face" />
        <span className="cc-ticket__who">
          <b>{appt.service.name}</b>
          <small>
            {appt.barber.full} · {appt.service.min} min
          </small>
        </span>
        <span className="cc-ticket__price">
          <b>{kr(appt.price)}</b>
          {appt.clip && <small>Klubklip</small>}
        </span>
      </div>
      <p className="cc-ticket__where">
        <PinIcon />
        Algade 22, 9000 Aalborg
      </p>
    </div>
  );
}

/* ═══════════════════════════════ time picker ══════════════════════════════ */

function TimePicker({
  barber,
  value,
  current,
  onPick,
  prefix = "",
}: {
  barber: Barber;
  value: { day: Day; slot: string } | null;
  /** The slot the visitor already holds, when rescheduling. */
  current?: { day: Day; slot: string } | null;
  onPick: (day: Day, slot: string) => void;
  /** Namespaces the tour targets, so two pickers can exist at once. */
  prefix?: string;
}) {
  const { days, appts } = useShop();
  const { play } = useDemo();
  const firstOpen = days.find((d) => d.open >= 0) ?? days[0];
  const [day, setDay] = useState<Day>(current?.day ?? firstOpen);
  const month = cap(MONTHS[day.date.getMonth()]);

  const groups = [
    { label: "Formiddag", from: 0, to: 6 },
    { label: "Eftermiddag", from: 6, to: 18 },
  ];

  return (
    <div className="cc-pick">
      <p className="cc-pick__month">
        <Roll value={`${month} ${day.date.getFullYear()}`} />
      </p>
      <div className="cc-week">
        {days.map((d) => {
          const closed = d.open < 0;
          const on = d === day;
          return (
            <Pressable
              key={d.date.getTime()}
              tour={closed ? undefined : `${prefix}day-${d.open}`}
              className="cc-day"
              feedback="none"
              sound="tick"
              disabled={closed}
              data-on={on ? "true" : "false"}
              onPress={() => setDay(d)}
            >
              <small>{WD_SHORT[d.date.getDay()]}</small>
              <b>
                {on && (
                  <motion.i
                    layoutId={`${prefix}cc-day-dot`}
                    transition={{ type: "spring", stiffness: 480, damping: 34 }}
                  />
                )}
                <span>{d.date.getDate()}</span>
              </b>
            </Pressable>
          );
        })}
      </div>

      <div className="cc-slots" key={day.date.getTime()}>
        {groups.map((g) => (
          <section key={g.label}>
            <h4>{g.label}</h4>
            <div className="cc-slots__grid">
              {SLOTS.slice(g.from, g.to).map((slot, n) => {
                const i = g.from + n;
                const mine = current?.day === day && current.slot === slot;
                const taken =
                  !mine &&
                  (isTaken(day, barber, i) || appts.some((a) => a.day === day && a.slot === slot));
                const on = value?.day === day && value.slot === slot;
                return (
                  <Pressable
                    key={slot}
                    tour={`${prefix}slot-${slot.replace(".", "")}`}
                    className="cc-slot"
                    sound={false}
                    feedback="none"
                    disabled={taken || mine}
                    data-state={on ? "on" : mine ? "mine" : taken ? "taken" : "free"}
                    data-dim={value && !on ? "true" : "false"}
                    style={{ "--i": i } as CSSProperties}
                    onPress={() => {
                      play("stamp", { volume: 0.7 });
                      onPick(day, slot);
                    }}
                  >
                    {slot}
                  </Pressable>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

/* ═══════════════════════════════ Book: home ═══════════════════════════════ */

function HomeScreen() {
  const nav = useNav();
  const { barberId, serviceId, choose, appts, setTab } = useShop();
  const appt = appts[0];
  const ready = Boolean(barberId && serviceId);

  return (
    <div className="cc-screen">
      <header className="cc-brand">
        <Wordmark />
        <span className="cc-brand__open">
          <i />
          Åbent til 18.00
        </span>
      </header>
      <Scroll className="cc-home">
        {appt ? (
          <Pressable
            tour="next-visit"
            className="cc-next"
            feedback="dim"
            onPress={() => setTab("visits")}
          >
            <Portrait barber={appt.barber} />
            <span>
              <small>Din næste tid</small>
              <b>
                {shortDate(appt.day.date)} kl. {appt.slot}
              </b>
            </span>
            <ChevronIcon />
          </Pressable>
        ) : (
          <div className="cc-hero">
            <img src={`${IMG}/shop.webp`} alt="" draggable={false} />
            <p>
              <b>Algade 22</b>
              <span>Aalborg C</span>
            </p>
          </div>
        )}

        <h3 className="cc-label">Vælg barber</h3>
        <div className="cc-barbers" data-chosen={barberId ? "true" : "false"}>
          {BARBERS.map((b) => {
            const on = b.id === barberId;
            return (
              <Pressable
                key={b.id}
                tour={`barber-${b.id}`}
                className="cc-barber"
                sound="tick"
                data-on={on ? "true" : "false"}
                onPress={() => choose({ barberId: on ? null : b.id })}
              >
                <Portrait barber={b} />
                {on && (
                  <motion.span
                    className="cc-barber__ring"
                    layoutId="cc-barber-ring"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  />
                )}
                <span className="cc-barber__text">
                  <b>{b.name}</b>
                  <small>{b.role}</small>
                </span>
                <AnimatePresence>
                  {on && (
                    <motion.i
                      className="cc-tick"
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      exit={{ scale: 0 }}
                      transition={{ type: "spring", stiffness: 520, damping: 24 }}
                    >
                      <CheckIcon />
                    </motion.i>
                  )}
                </AnimatePresence>
              </Pressable>
            );
          })}
        </div>

        <h3 className="cc-label">Behandling</h3>
        <div className="cc-services">
          {SERVICES.map((s) => {
            const on = s.id === serviceId;
            return (
              <Pressable
                key={s.id}
                tour={`service-${s.id}`}
                className="cc-service"
                feedback="dim"
                sound="tick"
                data-on={on ? "true" : "false"}
                onPress={() => choose({ serviceId: s.id })}
              >
                <i className="cc-radio" />
                <span className="cc-service__text">
                  <b>{s.name}</b>
                  <small>{s.note}</small>
                </span>
                <span className="cc-service__price">
                  <Price service={s} />
                  <small>{s.min} min</small>
                </span>
              </Pressable>
            );
          })}
        </div>
      </Scroll>
      <div className="cc-dock">
        <Pressable
          tour="find-time"
          className="cc-cta"
          disabled={!ready}
          onPress={() => nav.push("time")}
        >
          Find en tid
        </Pressable>
      </div>
    </div>
  );
}

/* ═══════════════════════════════ Book: time ═══════════════════════════════ */

function TimeScreen() {
  const nav = useNav();
  const { after, play, instant } = useDemo();
  const { barberId, serviceId, book: add, choose, quote } = useShop();
  const barber = BARBERS.find((b) => b.id === barberId) ?? BARBERS[0];
  const service = SERVICES.find((s) => s.id === serviceId) ?? SERVICES[0];
  const [pick, setPick] = useState<{ day: Day; slot: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const book = () => {
    if (!pick || busy) return;
    setBusy(true);
    play("snip", { volume: 0.8 });
    after(950, () => {
      const id = add({ barber, service, ...pick });
      choose({ barberId: null, serviceId: null });
      if (!instant()) play("bell", { volume: 0.55 });
      nav.push("done", { id });
    });
  };

  return (
    <div className="cc-screen">
      <header className="cc-bar">
        <Pressable tour="back" className="cc-bar__back" feedback="dim" onPress={nav.pop}>
          <BackIcon />
          Tilbage
        </Pressable>
        <b>Vælg tid</b>
      </header>
      <Scroll className="cc-time">
        <div className="cc-summary">
          <Portrait barber={barber} />
          <span>
            <b>{service.name}</b>
            <small>
              {barber.full} · {service.min} min
            </small>
          </span>
          <em>
            <Price service={service} />
          </em>
        </div>
        <TimePicker barber={barber} value={pick} onPick={(day, slot) => setPick({ day, slot })} />
      </Scroll>
      <AnimatePresence>
        {pick && (
          <motion.div
            className="cc-dock cc-dock--raised"
            initial={{ y: 110 }}
            animate={{ y: 0 }}
            exit={{ y: 110 }}
            transition={{ type: "spring", stiffness: 380, damping: 32 }}
          >
            <p className="cc-dock__line">
              <Roll value={`${shortDate(pick.day.date)} · kl. ${pick.slot}`} />
            </p>
            <Pressable
              tour="confirm"
              className="cc-cta"
              sound={false}
              data-busy={busy ? "true" : "false"}
              onPress={book}
            >
              {busy ? <i className="cc-spin" /> : `Book tid · ${kr(quote(service).price)}`}
            </Pressable>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ═══════════════════════════════ Book: done ═══════════════════════════════ */

function DoneScreen({ params }: { params?: { id: number } }) {
  const nav = useNav();
  const { appts, reminder, setReminder, setTab } = useShop();
  const appt = appts.find((a) => a.id === params?.id);
  const [inCalendar, setInCalendar] = useState(false);
  if (!appt) return null;

  return (
    <div className="cc-screen">
      <Scroll className="cc-done">
        <motion.div
          className="cc-done__head"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
        >
          <svg className="cc-done__check" viewBox="0 0 44 44" aria-hidden="true">
            <circle cx="22" cy="22" r="20" />
            <path d="M13.5 22.5l6 6 11.5-13" />
          </svg>
          <h2>Vi ses {WD_LONG[appt.day.date.getDay()]}</h2>
          <p>Din tid er booket</p>
        </motion.div>

        <motion.div
          className="cc-done__ticket"
          initial={{ opacity: 0, y: 46, rotate: -3, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, rotate: 0, scale: 1 }}
          transition={{ type: "spring", stiffness: 190, damping: 19, delay: 0.25 }}
        >
          <Ticket appt={appt} />
        </motion.div>

        <motion.div
          className="cc-actions"
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.7 }}
        >
          <Pressable
            tour="add-calendar"
            className="cc-action"
            feedback="dim"
            sound={inCalendar ? false : "pop"}
            data-done={inCalendar ? "true" : "false"}
            onPress={() => setInCalendar(true)}
          >
            <span className="cc-action__icon">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={inCalendar ? "y" : "n"}
                  initial={{ scale: 0.3, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.3, opacity: 0 }}
                  transition={{ type: "spring", stiffness: 520, damping: 26 }}
                >
                  {inCalendar ? <CheckIcon /> : <CalendarAddIcon />}
                </motion.span>
              </AnimatePresence>
            </span>
            <span className="cc-action__text">
              {inCalendar ? "Tilføjet til kalender" : "Føj til kalender"}
            </span>
          </Pressable>
          <div className="cc-action">
            <span className="cc-action__icon">
              <BellIcon />
            </span>
            <span className="cc-action__text">Påmind mig en time før</span>
            <Switch tour="reminder" on={reminder} onChange={setReminder} />
          </div>
        </motion.div>
      </Scroll>
      <div className="cc-dock">
        <Pressable
          tour="done"
          className="cc-cta cc-cta--quiet"
          onPress={() => {
            nav.popToRoot();
            setTab("visits");
          }}
        >
          Færdig
        </Pressable>
      </div>
    </div>
  );
}

/* ══════════════════════════════════ Tider ═════════════════════════════════ */

function VisitsScreen() {
  const { after, play } = useDemo();
  const { appts, move: moveAppt, cancel, setTab, choose, days } = useShop();
  const [movingId, setMovingId] = useState<number | null>(null);
  const [cancelId, setCancelId] = useState<number | null>(null);
  const [pick, setPick] = useState<{ day: Day; slot: string } | null>(null);
  // The sheets keep showing their appointment while they slide away.
  const [subject, setSubject] = useState<Appt | null>(null);
  const moving = appts.find((a) => a.id === movingId) ?? null;
  const cancelling = appts.find((a) => a.id === cancelId) ?? null;
  const shown = moving ?? cancelling ?? subject;

  const past = useMemo(() => {
    const base = days[0].date;
    return [
      { ago: 25, barber: BARBERS[0], service: SERVICES[1] },
      { ago: 53, barber: BARBERS[0], service: SERVICES[0] },
      { ago: 88, barber: BARBERS[2], service: SERVICES[1] },
    ].map((v) => {
      const date = new Date(base);
      date.setDate(base.getDate() - v.ago);
      return { ...v, date };
    });
  }, [days]);

  const move = (day: Day, slot: string) => {
    if (!moving || pick) return;
    const id = moving.id;
    setPick({ day, slot });
    after(620, () => {
      setMovingId(null);
      after(380, () => {
        moveAppt(id, day, slot);
        setPick(null);
        play("flip", { volume: 0.6 });
      });
    });
  };

  return (
    <div className="cc-screen">
      <header className="cc-title">
        <h2>Dine tider</h2>
      </header>
      <Scroll className="cc-visits">
        <h3 className="cc-label">Kommende</h3>
        <AnimatePresence mode="popLayout" initial={false}>
          {appts.map((appt) => (
            <motion.section
              key={appt.id}
              layout="position"
              className="cc-upcoming"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94 }}
              transition={{ duration: 0.3 }}
            >
              <Ticket appt={appt} />
              <div className="cc-ticket-actions">
                <Pressable
                  tour="move"
                  className="cc-btn"
                  onPress={() => {
                    setPick(null);
                    setSubject(appt);
                    setMovingId(appt.id);
                  }}
                >
                  Flyt tid
                </Pressable>
                <Pressable
                  tour="cancel"
                  className="cc-btn cc-btn--plain"
                  feedback="dim"
                  onPress={() => {
                    setSubject(appt);
                    setCancelId(appt.id);
                  }}
                >
                  Aflys
                </Pressable>
              </div>
            </motion.section>
          ))}
          {appts.length === 0 && (
            <motion.section
              key="empty"
              className="cc-empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <span>
                <EventIcon />
              </span>
              <b>Ingen kommende tider</b>
              <Pressable tour="book-now" className="cc-btn" onPress={() => setTab("book")}>
                Book en tid
              </Pressable>
            </motion.section>
          )}
        </AnimatePresence>

        <h3 className="cc-label">Tidligere</h3>
        <div className="cc-past">
          {past.map((v, i) => (
            <Pressable
              key={v.ago}
              tour={`again-${i}`}
              className="cc-past__row"
              feedback="dim"
              onPress={() => {
                choose({ barberId: v.barber.id, serviceId: v.service.id });
                setTab("book");
              }}
            >
              <Portrait barber={v.barber} />
              <span>
                <b>{v.service.name}</b>
                <small>
                  {v.date.getDate()}. {MONTHS[v.date.getMonth()]} · {v.barber.name}
                </small>
              </span>
              <em>Book igen</em>
            </Pressable>
          ))}
        </div>
      </Scroll>

      <Sheet open={Boolean(moving)} onClose={() => setMovingId(null)} className="cc-sheet">
        {shown && (
          <>
            <div className="cc-sheet__head">
              <h3>Flyt din tid</h3>
              <p>
                {shown.service.name} hos {shown.barber.name}
              </p>
            </div>
            <TimePicker
              prefix="m"
              barber={shown.barber}
              value={pick}
              current={shown}
              onPick={move}
            />
          </>
        )}
      </Sheet>

      <Sheet open={Boolean(cancelling)} onClose={() => setCancelId(null)} className="cc-sheet">
        <div className="cc-sheet__head">
          <h3>Aflys tiden?</h3>
          <p>
            {shown
              ? `${cap(shortDate(shown.day.date))} kl. ${shown.slot}. Du kan aflyse uden gebyr indtil 24 timer før.`
              : ""}
          </p>
        </div>
        <div className="cc-sheet__buttons">
          <Pressable tour="keep" className="cc-cta" onPress={() => setCancelId(null)}>
            Behold tiden
          </Pressable>
          <Pressable
            tour="cancel-yes"
            className="cc-cta cc-cta--quiet"
            onPress={() => {
              if (cancelling) cancel(cancelling.id);
              setCancelId(null);
            }}
          >
            Aflys tid
          </Pressable>
        </div>
      </Sheet>
    </div>
  );
}

/* ══════════════════════════════════ Klub ══════════════════════════════════
   The card is the thing people remember, so it gets real physics: two springs
   for tilt, one for the flip, and a brushed copper face whose light is driven
   by the same numbers. A pointer, a tilted phone and the tour all write to the
   same two motion values. */

function MemberCard() {
  const { play, instant } = useDemo();
  const { clipsLeft, today } = useShop();
  const reduce = useReducedMotion();
  const [flipped, setFlipped] = useState(false);
  const zone = useRef<HTMLDivElement | null>(null);
  const heldUntil = useRef(0);

  const tx = useMotionValue(0); // degrees around X (up/down)
  const ty = useMotionValue(0); // degrees around Y (left/right)
  const sx = useSpring(tx, { stiffness: 140, damping: 16, mass: 0.7 });
  const sy = useSpring(ty, { stiffness: 140, damping: 16, mass: 0.7 });
  const flip = useSpring(0, { stiffness: 110, damping: 15, mass: 0.9 });

  const rotateY = useTransform<number, number>([sy, flip], ([a, b]) => a + b);
  const scale = useTransform(flip, (v) => 1 + Math.sin((v / 180) * Math.PI) * 0.07);
  // 0..1 across the card; the metal and the glare read these.
  const mx = useTransform(sy, (v) => 0.5 + v / 36);
  const my = useTransform(sx, (v) => 0.5 - v / 30);
  const shadowX = useTransform(sy, (v) => `${-v * 0.9}px`);
  const shadowY = useTransform(sx, (v) => `${18 + v * 0.8}px`);

  const hold = (ms = 1600) => {
    heldUntil.current = performance.now() + ms;
  };

  // Left alone, the card breathes a little so the metal is never static.
  useAnimationFrame((t) => {
    if (reduce || instant() || performance.now() < heldUntil.current) return;
    ty.set(Math.sin(t / 1700) * 7);
    tx.set(Math.cos(t / 2300) * 3.5);
  });

  // A phone in the hand tilts the card for real.
  useEffect(() => {
    const onTilt = (e: DeviceOrientationEvent) => {
      if (e.gamma == null || e.beta == null) return;
      hold(900);
      ty.set(Math.max(-16, Math.min(16, e.gamma * 0.5)));
      tx.set(Math.max(-12, Math.min(12, (e.beta - 45) * -0.35)));
    };
    window.addEventListener("deviceorientation", onTilt);
    return () => window.removeEventListener("deviceorientation", onTilt);
  }, [tx, ty]);

  // The tour sweeps the light across the card: 0..1 is one slow pass.
  const tourRef = useTourValue<HTMLDivElement>((v) => {
    hold(1200);
    ty.set(Math.sin(v * Math.PI * 2) * 15);
    tx.set(Math.sin(v * Math.PI) * -7);
  });

  const setZone = useCallback(
    (el: HTMLDivElement | null) => {
      zone.current = el;
      tourRef.current = el;
    },
    [tourRef],
  );

  const onMove = (e: ReactPointerEvent) => {
    const r = zone.current?.getBoundingClientRect();
    if (!r) return;
    hold();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    ty.set(px * 30);
    tx.set(py * -22);
  };

  const turn = () => {
    const next = !flipped;
    setFlipped(next);
    flip.set(next ? 180 : 0);
    play("flip", { volume: 0.8 });
  };

  const renews = new Date(today.getFullYear(), today.getMonth() + 1, 1);

  return (
    <div
      className="cc-cardzone"
      data-tour="card-tilt"
      ref={setZone}
      onPointerMove={onMove}
      onPointerLeave={() => hold(300)}
    >
      <motion.span className="cc-card__shadow" style={{ x: shadowX, y: shadowY }} />
      <motion.div
        className="cc-card"
        style={
          {
            rotateX: sx,
            rotateY,
            scale,
            "--mx": mx,
            "--my": my,
          } as unknown as CSSProperties
        }
      >
        <Pressable
          tour="card"
          className="cc-card__hit"
          feedback="none"
          sound={false}
          aria-label="Vend kortet"
          onPress={turn}
        />
        <div className="cc-card__face cc-card__front">
          <span className="cc-card__metal" />
          <span className="cc-card__mono">CC</span>
          <span className="cc-card__frame" />
          <span className="cc-card__brand cc-cut">
            Cutting <i>Corner</i>
          </span>
          <span className="cc-card__tier cc-cut">Klub</span>
          <span className="cc-card__name cc-cut">
            <b>Jonas Bak</b>
            <small>Medlem siden 2023</small>
          </span>
          <span className="cc-card__no cc-cut">Nr. 0417</span>
          <span className="cc-card__glare" />
        </div>
        <div className="cc-card__face cc-card__back">
          <span className="cc-card__metal" />
          <span className="cc-card__frame" />
          <div className="cc-card__cuts cc-cut">
            <span>
              <small>{MONTHS[today.getMonth()]}</small>
              <b>
                {clipsLeft} af {CLIPS} klip tilbage
              </b>
            </span>
            {Array.from({ length: CLIPS }, (_, i) => (
              <i key={i} data-used={i < CLIPS - clipsLeft ? "true" : "false"}>
                <CutIcon />
              </i>
            ))}
          </div>
          <ul className="cc-cut">
            <li>2 klip om måneden</li>
            <li>10 % på alle produkter</li>
            <li>Forrang til fredag og lørdag</li>
          </ul>
          <p className="cc-card__renew cc-cut">
            Fornyes {renews.getDate()}. {MONTHS[renews.getMonth()]} · 349 kr/md.
          </p>
          <span className="cc-card__glare" />
        </div>
      </motion.div>
    </div>
  );
}

const INVITE_CODE = "JONAS-0417";

function ClubScreen() {
  const { appts, clipsLeft, saved, setTab, today } = useShop();
  const [inviting, setInviting] = useState(false);
  const [copied, setCopied] = useState(false);
  const used = CLIPS - clipsLeft;
  const renews = new Date(today.getFullYear(), today.getMonth() + 1, 1);

  return (
    <div className="cc-screen">
      <header className="cc-title">
        <h2>Klubben</h2>
      </header>
      <Scroll className="cc-club">
        <MemberCard />

        <div className="cc-usage">
          <div>
            <small>Klip i {MONTHS[today.getMonth()]}</small>
            <b>
              <Roll value={String(used)} /> / {CLIPS}
            </b>
            <span className="cc-usage__bar">
              <i style={{ width: `${(used / CLIPS) * 100}%` }} />
            </span>
          </div>
          <div>
            <small>Sparet i år</small>
            <b>
              <Roll value={kr(saved)} />
            </b>
          </div>
        </div>

        {clipsLeft > 0 && appts.length === 0 && (
          <Pressable
            tour="club-book"
            className="cc-btn cc-btn--wide"
            onPress={() => setTab("book")}
          >
            Brug dit næste klip
          </Pressable>
        )}

        <h3 className="cc-label">Fordele</h3>
        <div className="cc-perk">
          <img src={`${IMG}/products.webp`} alt="" draggable={false} />
          <span>
            <b>10 % på pomade og skægolie</b>
            <small>Trækkes fra ved kassen i salonen</small>
          </span>
        </div>

        <h3 className="cc-label">Medlemskab</h3>
        <div className="cc-list">
          <div className="cc-list__row">
            <span>Næste betaling</span>
            <em>
              {renews.getDate()}. {MONTHS[renews.getMonth()]} · 349 kr
            </em>
          </div>
          <Pressable
            tour="invite"
            className="cc-list__row"
            feedback="dim"
            onPress={() => {
              setCopied(false);
              setInviting(true);
            }}
          >
            <span>Inviter en ven</span>
            <ChevronIcon />
          </Pressable>
        </div>
      </Scroll>

      <Sheet open={inviting} onClose={() => setInviting(false)} className="cc-sheet">
        <div className="cc-sheet__head">
          <h3>Inviter en ven</h3>
          <p>Din ven får sit første klip til halv pris. Du får et ekstra klip i klubben.</p>
        </div>
        <div className="cc-code">
          <small>Din kode</small>
          <b>{INVITE_CODE}</b>
        </div>
        <div className="cc-sheet__buttons">
          <Pressable
            tour="copy-code"
            className="cc-cta"
            sound={copied ? false : "pop"}
            onPress={() => setCopied(true)}
          >
            {copied ? "Koden er kopieret" : "Kopiér kode"}
          </Pressable>
        </div>
      </Sheet>
    </div>
  );
}

/* ═════════════════════════════════ Profil ═════════════════════════════════ */

function ProfileScreen() {
  const { reminder, setReminder, news, setNews } = useShop();
  const rows: [string, ReactNode][] = [
    ["Adresse", "Algade 22, 9000 Aalborg"],
    ["Mandag til fredag", "9.00 til 18.00"],
    ["Lørdag", "9.00 til 15.00"],
    ["Søndag", "Lukket"],
    ["Telefon", "98 12 40 22"],
  ];
  return (
    <div className="cc-screen">
      <header className="cc-title">
        <h2>Profil</h2>
      </header>
      <Scroll className="cc-profile">
        <div className="cc-me">
          <span>JB</span>
          <p>
            <b>Jonas Bak</b>
            <small>28 41 07 93</small>
          </p>
        </div>

        <h3 className="cc-label">Notifikationer</h3>
        <div className="cc-list">
          <div className="cc-list__row">
            <span>Påmindelse en time før</span>
            <Switch tour="profile-reminder" on={reminder} onChange={setReminder} />
          </div>
          <div className="cc-list__row">
            <span>Nyt fra salonen</span>
            <Switch tour="profile-news" on={news} onChange={setNews} />
          </div>
        </div>

        <h3 className="cc-label">Salonen</h3>
        <div className="cc-list">
          {rows.map(([k, v]) => (
            <div key={k} className="cc-list__row">
              <span>{k}</span>
              <em>{v}</em>
            </div>
          ))}
        </div>
      </Scroll>
    </div>
  );
}

/* ═══════════════════════════════════ app ══════════════════════════════════ */

function App() {
  const { after, notify } = useDemo();
  const days = useMemo(buildDays, []);
  const today = useMemo(() => new Date(), []);
  const [tab, setTab] = useState<TabId>("book");
  const [barberId, setBarberId] = useState<string | null>(null);
  const [serviceId, setServiceId] = useState<string | null>(null);
  const [appts, setAppts] = useState<Appt[]>([]);
  const [reminder, setReminderState] = useState(false);
  const [news, setNews] = useState(true);
  const nextId = useRef(1);

  const apptsRef = useRef(appts);
  apptsRef.current = appts;

  const shop = useMemo<Shop>(() => {
    const clipsLeft = CLIPS - CLIPS_USED - appts.filter((a) => a.clip).length;
    const quote = (s: Service) =>
      clipsLeft > 0 && s.covered > 0
        ? { price: s.price - s.covered, clip: true }
        : { price: s.price, clip: false };
    return {
      days,
      today,
      barberId,
      serviceId,
      choose: (next) => {
        if (next.barberId !== undefined) setBarberId(next.barberId);
        if (next.serviceId !== undefined) setServiceId(next.serviceId);
      },
      appts,
      book: (a) => {
        const id = nextId.current++;
        const appt: Appt = { ...a, ...quote(a.service), id, moved: false };
        setAppts((list) => [...list, appt].sort((x, y) => when(x) - when(y)));
        return id;
      },
      move: (id, day, slot) =>
        setAppts((list) =>
          list
            .map((a) => (a.id === id ? { ...a, day, slot, moved: true } : a))
            .sort((x, y) => when(x) - when(y)),
        ),
      cancel: (id) => setAppts((list) => list.filter((a) => a.id !== id)),
      clipsLeft,
      saved: SAVED + appts.reduce((sum, a) => sum + (a.clip ? a.service.covered : 0), 0),
      quote,
      reminder,
      setReminder: (on) => {
        setReminderState(on);
        if (!on) return;
        after(1500, () => {
          const a = apptsRef.current[0];
          if (!a) return;
          notify({
            title: `Om en time: ${a.service.name}`,
            body: `${a.barber.name} er klar til dig kl. ${a.slot} på Algade 22.`,
          });
        });
      },
      news,
      setNews,
      tab,
      setTab,
    };
  }, [after, appts, barberId, days, news, notify, reminder, serviceId, tab, today]);

  const pane = (id: TabId, node: ReactNode) => (
    <div className="cc-pane" hidden={tab !== id} data-on={tab === id ? "true" : "false"}>
      {node}
    </div>
  );

  return (
    <ShopContext.Provider value={shop}>
      <StatusBar />
      {pane(
        "book",
        <Stack initial="home" screens={{ home: HomeScreen, time: TimeScreen, done: DoneScreen }} />,
      )}
      {pane("visits", <VisitsScreen />)}
      {pane("club", <ClubScreen />)}
      {pane("profile", <ProfileScreen />)}
      <Tabs
        value={tab}
        onChange={setTab}
        items={[
          { id: "book", label: "Book", icon: CutIcon },
          {
            id: "visits",
            label: "Tider",
            icon: EventIcon,
            badge: appts.length || undefined,
          },
          { id: "club", label: "Klub", icon: ClubIcon },
          { id: "profile", label: "Profil", icon: PersonIcon },
        ]}
      />
      <HomeIndicator />
    </ShopContext.Provider>
  );
}

/* ══════════════════════════════════ tour ══════════════════════════════════ */

const tour: TourStep[] = [
  { do: "chapter", id: "book" },
  { do: "wait", ms: 1500 },
  { do: "tap", target: "barber-malthe" },
  { do: "wait", ms: 800 },
  { do: "tap", target: "service-klipskaeg" },
  { do: "wait", ms: 800 },
  { do: "tap", target: "find-time" },

  { do: "chapter", id: "time" },
  { do: "wait", ms: 1100 },
  { do: "tap", target: "day-1" },
  { do: "wait", ms: 800 },
  { do: "tap", target: "slot-1430" },
  { do: "wait", ms: 1100 },
  { do: "tap", target: "confirm" },

  { do: "chapter", id: "confirm" },
  { do: "waitFor", target: "add-calendar" },
  { do: "wait", ms: 2300 },
  { do: "tap", target: "add-calendar" },
  { do: "wait", ms: 700 },
  { do: "tap", target: "reminder" },
  { do: "wait", ms: 4400 },

  { do: "chapter", id: "club" },
  { do: "tap", target: "tab-club" },
  { do: "wait", ms: 900 },
  { do: "set", target: "card-tilt", from: 0, to: 1, over: 2600 },
  { do: "wait", ms: 300 },
  { do: "tap", target: "card" },
  { do: "wait", ms: 3200 },

  { do: "chapter", id: "move" },
  { do: "tap", target: "tab-visits" },
  { do: "wait", ms: 1300 },
  { do: "tap", target: "move" },
  { do: "wait", ms: 1000 },
  { do: "tap", target: "mday-3" },
  { do: "wait", ms: 700 },
  { do: "tap", target: "mslot-1030" },
  { do: "waitFor", target: "moved" },
  { do: "wait", ms: 5000 },
];

export const demo: DemoModule = {
  App,
  tour,
  sounds: {
    snip: "/apps/cutting-corner/sfx/snip.mp3",
    flip: "/apps/cutting-corner/sfx/flip.mp3",
    stamp: "/apps/cutting-corner/sfx/stamp.mp3",
    bell: "/apps/cutting-corner/sfx/bell.mp3",
  },
};
