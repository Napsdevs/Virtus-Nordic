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

/* ══════════════════════════════════ data ══════════════════════════════════
   Names, prices, durations, add-ons, hours, address and the cancellation fee
   are the ones the shop publishes on its own site and booking page. */

const IMG = "/apps/cutting-corner/img";
const ADDRESS = "Turøgade 10B";
const CITY = "9000 Aalborg";
const NO_SHOW_FEE = 150;

const SERVICES = [
  { id: "klip", name: "Herreklip", note: "Inklusiv styling, hvis det ønskes", min: 45 },
  {
    id: "begge",
    name: "Herreklip & barbering",
    note: "Inklusiv styling, hvis det ønskes",
    min: 45,
  },
  { id: "skaeg", name: "Barbering", note: "Trimning af skæg og evt. fade", min: 45 },
] as const;
type Service = (typeof SERVICES)[number];
type ServiceId = Service["id"];

const BARBERS: {
  id: string;
  name: string;
  full: string;
  initials: string;
  seed: number;
  prices: Record<ServiceId, number>;
}[] = [
  {
    id: "rico",
    name: "Rico",
    full: "Rico Ribeiro",
    initials: "RR",
    seed: 1,
    prices: { klip: 300, skaeg: 200, begge: 350 },
  },
  {
    id: "emil",
    name: "Emil",
    full: "Emil Birch",
    initials: "EB",
    seed: 2,
    prices: { klip: 200, skaeg: 150, begge: 250 },
  },
  {
    id: "marcus",
    name: "Marcus",
    full: "Marcus Costa",
    initials: "MC",
    seed: 3,
    prices: { klip: 150, skaeg: 100, begge: 200 },
  },
];
type Barber = (typeof BARBERS)[number];

const EXTRAS = [
  { id: "design", name: "Design", price: 50 },
  { id: "enhancement", name: "Enhancement", price: 50 },
  { id: "bryn", name: "Øjenbryn", price: 25 },
  { id: "goatee", name: "Goatee", price: 25 },
  { id: "hairline", name: "Hairline", price: 25 },
] as const;
type Extra = (typeof EXTRAS)[number];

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

/** Open 09.00 to 20.00 on weekdays; every service takes 45 minutes. */
const SLOTS = Array.from({ length: 14 }, (_, i) => {
  const m = 9 * 60 + i * 45;
  return `${Math.floor(m / 60)}.${String(m % 60).padStart(2, "0")}`;
});
const SLOT_GROUPS = [
  { label: "Formiddag", from: 0, to: 4 },
  { label: "Eftermiddag", from: 4, to: 11 },
  { label: "Aften", from: 11, to: 14 },
];

type Day = {
  date: Date;
  /** Position among the days the shop is open, or -1 on a closed day. The
   *  tour addresses days by this, so the script never lands on a weekend. */
  open: number;
};

/** Month-day pairs the shop is taken to be closed on: Christmas and New Year. */
const HOLIDAYS = ["12-24", "12-25", "12-26", "12-31", "1-1"];
const isClosed = (d: Date) =>
  d.getDay() === 0 || d.getDay() === 6 || HOLIDAYS.includes(`${d.getMonth() + 1}-${d.getDate()}`);

function buildDays(): Day[] {
  const base = new Date();
  base.setHours(12, 0, 0, 0);
  let open = 0;
  return Array.from({ length: 7 }, (_, i) => {
    const date = new Date(base);
    date.setDate(base.getDate() + i + 1);
    return { date, open: isClosed(date) ? -1 : open++ };
  });
}

function openLabel(now: Date) {
  const h = now.getHours();
  if (!isClosed(now) && h >= 9 && h < 20) return { open: true, text: "Åbent til 20.00" };
  const next = new Date(now);
  if (isClosed(now) || h >= 20) next.setDate(now.getDate() + 1);
  while (isClosed(next)) next.setDate(next.getDate() + 1);
  const same = next.getDate() === now.getDate();
  return {
    open: false,
    text: `Åbner ${same ? "" : `${WD_LONG[next.getDay()]} `}09.00`,
  };
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const longDate = (d: Date) => `${cap(WD_LONG[d.getDay()])} ${d.getDate()}. ${MONTHS[d.getMonth()]}`;
const shortDate = (d: Date) =>
  `${WD_SHORT[d.getDay()]} ${d.getDate()}. ${MONTHS[d.getMonth()].slice(0, 3)}`;
const kr = (n: number) => `${n},-`;

/** Someone else has this slot. Stable for a given day, barber and time. */
const isTaken = (day: Day, barber: Barber, slot: number) =>
  (day.open * 7 + slot * 13 + barber.seed * 5) % 10 < 4;

type Appt = {
  id: number;
  barber: Barber;
  service: Service;
  extras: Extra[];
  day: Day;
  slot: string;
  price: number;
  moved: boolean;
};

const priceOf = (barber: Barber, service: Service, extras: readonly Extra[]) =>
  barber.prices[service.id] + extras.reduce((sum, e) => sum + e.price, 0);
const when = (a: Appt) => a.day.date.getTime() + SLOTS.indexOf(a.slot);
const withExtras = (name: string, extras: readonly Extra[]) =>
  extras.length ? `${name} + ${extras.map((e) => e.name).join(", ")}` : name;

/** The stamp card: a stamp for every cut, and the tenth cut is on the house. */
const earnsStamp = (a: Appt) => a.service.id !== "skaeg";
const STAMPS = 9;
const STAMPED = 6;

/* ═════════════════════════════════ app state ══════════════════════════════ */

type TabId = "book" | "visits" | "club" | "profile";

type Shop = {
  days: Day[];
  today: Date;
  barberId: string | null;
  serviceId: string | null;
  extraIds: string[];
  choose: (next: { barberId?: string | null; serviceId?: string | null }) => void;
  toggleExtra: (id: string) => void;
  /** Upcoming appointments, soonest first. */
  appts: Appt[];
  book: (a: Pick<Appt, "barber" | "service" | "extras" | "day" | "slot">) => number;
  move: (id: number, day: Day, slot: string) => void;
  cancel: (id: number) => void;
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

/** Staff are shown by their initials; the app never invents a face for them. */
const Avatar = ({ barber, className = "" }: { barber: Barber; className?: string }) => (
  <span className={`cc-ava ${className}`} aria-hidden="true">
    {barber.initials}
  </span>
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

/** The name set in type, the way the shop writes it. */
const Wordmark = ({ className = "" }: { className?: string }) => (
  <span className={`cc-word ${className}`}>
    CUTTING<i>x</i>CORNER
  </span>
);

/* ══════════════════════════════════ ticket ════════════════════════════════ */

function Ticket({ appt }: { appt: Appt }) {
  const moved = appt.moved;
  return (
    <div className="cc-ticket" data-tour="ticket">
      <div className="cc-ticket__top">
        <div className="cc-ticket__head">
          <Wordmark />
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
        <Avatar barber={appt.barber} className="cc-ava--ink" />
        <span className="cc-ticket__who">
          <b>{appt.service.name}</b>
          <small>
            {appt.barber.full} · {appt.service.min} min
          </small>
          {appt.extras.length > 0 && <small>+ {appt.extras.map((e) => e.name).join(", ")}</small>}
        </span>
        <span className="cc-ticket__price">
          <b>{kr(appt.price)}</b>
        </span>
      </div>
      <p className="cc-ticket__where">
        <PinIcon />
        {ADDRESS}, {CITY}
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
        {SLOT_GROUPS.map((g) => (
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
  const { barberId, serviceId, extraIds, choose, toggleExtra, appts, setTab, today } = useShop();
  const appt = appts[0];
  const barber = BARBERS.find((b) => b.id === barberId);
  const service = SERVICES.find((s) => s.id === serviceId);
  const extras = EXTRAS.filter((e) => extraIds.includes(e.id));
  const ready = Boolean(barber && service);
  const status = openLabel(today);

  return (
    <div className="cc-screen">
      <header className="cc-brand">
        <Wordmark />
        <span className="cc-brand__open" data-open={status.open ? "true" : "false"}>
          <i />
          {status.text}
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
            <Avatar barber={appt.barber} />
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
              <b>{ADDRESS}</b>
              <span>{CITY}</span>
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
                <span className="cc-barber__mark" aria-hidden="true">
                  {b.initials}
                </span>
                {on && (
                  <motion.span
                    className="cc-barber__ring"
                    layoutId="cc-barber-ring"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  />
                )}
                <span className="cc-barber__text">
                  <b>{b.name}</b>
                  <small>Herreklip {kr(b.prices.klip)}</small>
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
                  <b>
                    <Roll
                      value={
                        barber
                          ? kr(barber.prices[s.id])
                          : `fra ${kr(Math.min(...BARBERS.map((b) => b.prices[s.id])))}`
                      }
                    />
                  </b>
                  <small>{s.min} min</small>
                </span>
              </Pressable>
            );
          })}
        </div>

        <h3 className="cc-label">Tilvalg</h3>
        <div className="cc-extras">
          {EXTRAS.map((e) => {
            const on = extraIds.includes(e.id);
            return (
              <Pressable
                key={e.id}
                tour={`extra-${e.id}`}
                className="cc-extra"
                sound="tick"
                aria-pressed={on}
                data-on={on ? "true" : "false"}
                onPress={() => toggleExtra(e.id)}
              >
                {e.name}
                <small>+{e.price}</small>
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
          {barber && service
            ? `Find en tid · ${kr(priceOf(barber, service, extras))}`
            : "Find en tid"}
        </Pressable>
      </div>
    </div>
  );
}

/* ═══════════════════════════════ Book: time ═══════════════════════════════ */

function TimeScreen() {
  const nav = useNav();
  const { after, play, instant } = useDemo();
  const { barberId, serviceId, extraIds, book: add, choose, toggleExtra } = useShop();
  const barber = BARBERS.find((b) => b.id === barberId) ?? BARBERS[0];
  const service = SERVICES.find((s) => s.id === serviceId) ?? SERVICES[0];
  const extras = EXTRAS.filter((e) => extraIds.includes(e.id));
  const total = priceOf(barber, service, extras);
  const [pick, setPick] = useState<{ day: Day; slot: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const book = () => {
    if (!pick || busy) return;
    setBusy(true);
    play("snip", { volume: 0.8 });
    after(950, () => {
      const id = add({ barber, service, extras, ...pick });
      choose({ barberId: null, serviceId: null });
      extras.forEach((e) => toggleExtra(e.id));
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
          <Avatar barber={barber} />
          <span>
            <b>{service.name}</b>
            <small>{withExtras(`${barber.full} · ${service.min} min`, extras)}</small>
          </span>
          <em>{kr(total)}</em>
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
              {busy ? <i className="cc-spin" /> : `Book tid · ${kr(total)}`}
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

  // The customer's history is made up, so it names no barber: a real person
  // is only ever shown as someone to choose.
  const past = useMemo(() => {
    const base = days[0].date;
    return [
      { ago: 25, service: SERVICES[1] },
      { ago: 53, service: SERVICES[0] },
      { ago: 88, service: SERVICES[1] },
    ].map((v) => {
      const date = new Date(base);
      date.setDate(base.getDate() - v.ago);
      // A visit can only have happened on a day the shop was open.
      while (isClosed(date)) date.setDate(date.getDate() - 1);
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
                choose({ barberId: null, serviceId: v.service.id });
                setTab("book");
              }}
            >
              <span className="cc-ava cc-ava--icon" aria-hidden="true">
                <CutIcon />
              </span>
              <span>
                <b>{v.service.name}</b>
                <small>
                  {v.date.getDate()}. {MONTHS[v.date.getMonth()]} · {v.service.min} min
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
              ? `${shortDate(shown.day.date)} kl. ${shown.slot}. Gratis afbud til og med dagen før. Afbudsgebyr på ${NO_SHOW_FEE} kr, hvis du udebliver eller først aflyser på dagen.`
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
  const { appts } = useShop();
  const pending = Math.min(appts.filter(earnsStamp).length, STAMPS - STAMPED);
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
          <span className="cc-card__hex" />
          <span className="cc-card__brand">
            CUTTING<i>x</i>CORNER
          </span>
          <span className="cc-card__tier">Klippekort</span>
          <span className="cc-card__name">
            <b>Jonas Bak</b>
            <small>Kunde siden 2024</small>
          </span>
          <span className="cc-card__no">Nr. 0417</span>
          <span className="cc-card__glare" />
        </div>
        <div className="cc-card__face cc-card__back">
          <span className="cc-card__hex" />
          <div className="cc-card__cuts">
            <b>
              {STAMPED} af {STAMPS} stempler
            </b>
            <small>Det 10. klip er gratis</small>
          </div>
          <div className="cc-stamps">
            {Array.from({ length: STAMPS }, (_, i) => (
              <i key={i} data-state={i < STAMPED ? "on" : i < STAMPED + pending ? "next" : "off"}>
                <CutIcon />
              </i>
            ))}
            <i data-state="free">Gratis</i>
          </div>
          <span className="cc-card__glare" />
        </div>
      </motion.div>
    </div>
  );
}

const INVITE_CODE = "JONAS-0417";

function ClubScreen() {
  const { appts, setTab } = useShop();
  const [inviting, setInviting] = useState(false);
  const [copied, setCopied] = useState(false);
  const next = appts.find(earnsStamp);

  return (
    <div className="cc-screen">
      <header className="cc-title">
        <h2>Klippekort</h2>
      </header>
      <Scroll className="cc-club">
        <MemberCard />

        <div className="cc-usage">
          <div>
            <small>Stempler</small>
            <b>
              {STAMPED} / {STAMPS}
            </b>
            <span className="cc-usage__bar">
              <i style={{ width: `${(STAMPED / STAMPS) * 100}%` }} />
            </span>
          </div>
          <div>
            <small>Til gratis klip</small>
            <b>{STAMPS - STAMPED} besøg</b>
          </div>
        </div>

        <div className="cc-list cc-list--gap">
          {next ? (
            <Pressable
              tour="next-stamp"
              className="cc-list__row"
              feedback="dim"
              onPress={() => setTab("visits")}
            >
              <span>Næste stempel</span>
              <em>
                <Roll value={`${shortDate(next.day.date)} kl. ${next.slot}`} />
              </em>
            </Pressable>
          ) : (
            <Pressable
              tour="club-book"
              className="cc-list__row"
              feedback="dim"
              onPress={() => setTab("book")}
            >
              <span>Næste stempel</span>
              <em className="cc-link">Book en tid</em>
            </Pressable>
          )}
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

        <div className="cc-tools">
          <img src={`${IMG}/tools.webp`} alt="" draggable={false} />
        </div>
      </Scroll>

      <Sheet open={inviting} onClose={() => setInviting(false)} className="cc-sheet">
        <div className="cc-sheet__head">
          <h3>Inviter en ven</h3>
          <p>I får begge et ekstra stempel, når din ven har været forbi første gang.</p>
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
    ["Adresse", `${ADDRESS}, ${CITY}`],
    ["Mandag til fredag", "09.00 til 20.00"],
    ["Lørdag og søndag", "Lukket"],
    ["Instagram", "@cuttingxcorner.dk"],
    ["E-mail", "cuttingxcorner@gmail.com"],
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
            <small>Kunde siden 2024</small>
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
  const [extraIds, setExtraIds] = useState<string[]>([]);
  const [appts, setAppts] = useState<Appt[]>([]);
  const [reminder, setReminderState] = useState(false);
  const [news, setNews] = useState(true);
  const nextId = useRef(1);

  const apptsRef = useRef(appts);
  apptsRef.current = appts;

  const shop = useMemo<Shop>(() => {
    return {
      days,
      today,
      barberId,
      serviceId,
      extraIds,
      toggleExtra: (id) =>
        setExtraIds((list) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id])),
      choose: (next) => {
        if (next.barberId !== undefined) setBarberId(next.barberId);
        if (next.serviceId !== undefined) setServiceId(next.serviceId);
      },
      appts,
      book: (a) => {
        const id = nextId.current++;
        const appt: Appt = {
          ...a,
          price: priceOf(a.barber, a.service, a.extras),
          id,
          moved: false,
        };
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
      reminder,
      setReminder: (on) => {
        setReminderState(on);
        if (!on) return;
        after(1500, () => {
          const a = apptsRef.current[0];
          if (!a) return;
          notify({
            app: "CUTTINGxCORNER",
            title: `Om en time: ${a.service.name}`,
            body: `Din tid starter kl. ${a.slot} på ${ADDRESS}.`,
          });
        });
      },
      news,
      setNews,
      tab,
      setTab,
    };
  }, [after, appts, barberId, days, extraIds, news, notify, reminder, serviceId, tab, today]);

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
          { id: "club", label: "Kort", icon: ClubIcon },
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
  { do: "tap", target: "barber-rico" },
  { do: "wait", ms: 800 },
  { do: "tap", target: "service-begge" },
  { do: "wait", ms: 700 },
  { do: "tap", target: "extra-design" },
  { do: "wait", ms: 800 },
  { do: "tap", target: "find-time" },

  { do: "chapter", id: "time" },
  { do: "wait", ms: 1100 },
  { do: "tap", target: "day-1" },
  { do: "wait", ms: 800 },
  { do: "tap", target: "slot-1500" },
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
  // Any seven days hold at least three open ones, even over Christmas and New
  // Year, so the script only ever asks for open days 0 to 2.
  { do: "tap", target: "mday-2" },
  { do: "wait", ms: 700 },
  { do: "tap", target: "mslot-1115" },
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
