import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { motion } from "motion/react";
import HomeIcon from "@material-symbols/svg-400/outlined/home.svg?react";
import BoxIcon from "@material-symbols/svg-400/outlined/package_2.svg?react";
import PersonIcon from "@material-symbols/svg-400/outlined/person.svg?react";
import SearchIcon from "@material-symbols/svg-400/outlined/search.svg?react";
import CloseIcon from "@material-symbols/svg-400/outlined/close.svg?react";
import BackIcon from "@material-symbols/svg-400/outlined/arrow_back_ios_new.svg?react";
import ChevronIcon from "@material-symbols/svg-400/outlined/chevron_right.svg?react";
import LocateIcon from "@material-symbols/svg-400/outlined/my_location.svg?react";
import RouteIcon from "@material-symbols/svg-400/outlined/route.svg?react";
import ChatIcon from "@material-symbols/svg-400/outlined/chat_bubble.svg?react";
import CheckIcon from "@material-symbols/svg-400/outlined/check.svg?react";
import ClockIcon from "@material-symbols/svg-400/outlined/schedule.svg?react";
import BoltIcon from "@material-symbols/svg-400/outlined/bolt.svg?react";
import VanIcon from "@material-symbols/svg-400/outlined/local_shipping.svg?react";
import ShareIcon from "@material-symbols/svg-400/outlined/ios_share.svg?react";
import LinkIcon from "@material-symbols/svg-400/outlined/link.svg?react";
import MailIcon from "@material-symbols/svg-400/outlined/mail.svg?react";
import PdfIcon from "@material-symbols/svg-400/outlined/picture_as_pdf.svg?react";
import PinIcon from "@material-symbols/svg-400/outlined/location_on.svg?react";
import PhoneIcon from "@material-symbols/svg-400/outlined/call.svg?react";
import HangIcon from "@material-symbols/svg-400/outlined/call_end.svg?react";
import PalletIcon from "@material-symbols/svg-400/outlined/pallet.svg?react";
import RoundsIcon from "@material-symbols/svg-400/outlined/sync_alt.svg?react";
import MoveIcon from "@material-symbols/svg-400/outlined/door_front.svg?react";
import BellIcon from "@material-symbols/svg-400/outlined/notifications_active.svg?react";
import MapIcon from "@material-symbols/svg-400/outlined/map.svg?react";
import PlusIcon from "@material-symbols/svg-400/outlined/add.svg?react";
import MinusIcon from "@material-symbols/svg-400/outlined/remove.svg?react";
import { HomeIndicator, NavBar, StatusBar, type Glyph } from "../../ios";
import {
  Pressable,
  Scroll,
  Sheet,
  Stack,
  Tabs,
  useAfter,
  useDemo,
  useNav,
  type DemoModule,
  type TourStep,
} from "../../kit";
import { CityMap, fit, type Frame, type Insets, type View } from "./CityMap";
import { AMBIENT, poseAt } from "./data";
import {
  DROP_MIN,
  FIRM,
  GOODS,
  HISTORY,
  LIVE_END,
  LIVE_MS,
  LIVE_ROUTE,
  LIVE_SHIPMENT,
  LIVE_START,
  MOVERS,
  NOW_MIN,
  RECIPIENTS,
  SENDER,
  SPEEDS,
  clock,
  goodsLine,
  kr,
  kr2,
  liveProgress,
  minuteFor,
  priceFor,
  speedOf,
  vanFor,
  type GoodsId,
  type Live,
  type Recipient,
  type Shipment,
  type SpeedId,
} from "./firm";
import "./styles.css";

/* ═════════════════════════════════ the store ══════════════════════════════
   One customer with one delivery on the road today. Its drive is run from here
   with kit timers, so the van keeps going whichever screen is up. */

type TabId = "home" | "ship" | "account";
type Prefs = { before: boolean; delivered: boolean; mail: boolean };
type Draft = { rcp: Recipient; goods: GoodsId; kolli: number; speed: SpeedId; twoMen: boolean };

type Store = {
  tab: TabId;
  setTab: (t: TabId) => void;
  minute: number;
  live: Live;
  startLive: () => void;
  book: (d: Draft) => void;
  shipments: Shipment[];
  prefs: Prefs;
  togglePref: (k: keyof Prefs) => void;
};

const StoreContext = createContext<Store | null>(null);
const useStore = () => useContext(StoreContext)!;

function useStoreValue(): Store {
  const { after, play, notify } = useDemo();
  const [tab, setTab] = useState<TabId>("home");
  const [live, setLive] = useState<Live>({ phase: "queued", phaseAt: 0 });
  const [booked, setBooked] = useState<Shipment[]>([]);
  const [minute, setMinute] = useState(NOW_MIN);
  const [prefs, setPrefs] = useState<Prefs>({ before: true, delivered: true, mail: false });
  const ref = useRef({ live, started: false, n: 48231 });
  ref.current.live = live;

  // The clock in the status bar follows the van, never backwards.
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const m = minuteFor(ref.current.live, performance.now());
      setMinute((prev) => Math.max(prev, m));
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const startLive = useCallback(() => {
    if (ref.current.started) return;
    ref.current.started = true;
    setLive({ phase: "toDrop", phaseAt: performance.now() });
    after(LIVE_MS, () => {
      setLive({ phase: "delivered", phaseAt: performance.now() });
      play("success");
      notify({
        title: "Leveret ind ad døren",
        body: `${LIVE_SHIPMENT.contact} har kvitteret på ${LIVE_SHIPMENT.street}.`,
      });
    });
  }, [after, notify, play]);

  const book = useCallback((d: Draft) => {
    const next = d.speed === "next";
    const item: Shipment = {
      id: `NT-${ref.current.n++}`,
      name: d.rcp.name,
      street: d.rcp.street,
      city: `${d.rcp.zip} ${d.rcp.town}`,
      contact: d.rcp.contact,
      goods: goodsLine(d.goods, d.kolli),
      price: priceFor(d.goods, d.kolli, d.speed, d.twoMen, d.rcp.km),
      km: d.rcp.km,
      status: "booked",
      day: "I dag",
      window: next ? "Hentes 13–16" : "Hentes i morgen",
      placed: "I dag",
      gps: "",
      sig: 0,
      photo: 0,
    };
    setBooked((list) => [item, ...list]);
  }, []);

  const shipments = useMemo(() => {
    const today: Shipment =
      live.phase === "delivered"
        ? { ...LIVE_SHIPMENT, status: "delivered", delivered: clock(DROP_MIN, true) }
        : LIVE_SHIPMENT;
    return [...booked, today, ...HISTORY];
  }, [booked, live.phase]);

  return {
    tab,
    setTab,
    minute,
    live,
    startLive,
    book,
    shipments,
    prefs,
    togglePref: useCallback((k) => setPrefs((p) => ({ ...p, [k]: !p[k] })), []),
  };
}

/* ═════════════════════════════════ small parts ════════════════════════════ */

/** The name, set in type. */
const Wordmark = () => (
  <span className="nk-word">
    <b>Nordjysk</b>
    <i>Transport ApS</i>
  </span>
);

/** Drawn goods for the four kinds of freight. */
function Goods({ kind }: { kind: GoodsId }) {
  const box = (x: number, y: number, s: number, key?: string) => (
    <g key={key} transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M0 -20 22 -10 0 0 -22 -10Z" fill="#ecd0aa" />
      <path d="M-22 -10 0 0v22l-22 -10Z" fill="#cfa675" />
      <path d="M22 -10 0 0v22l22 -10Z" fill="#b98c5a" />
      <path d="M-11 -15 11 -5v8" fill="none" stroke="#1f9a3a" strokeWidth="3.4" />
    </g>
  );
  const pallet = (
    <>
      <path d="M28 34 52 44 28 54 4 44Z" fill="#d9b98c" />
      <path d="M4 44 28 54v4L4 48Z" fill="#a67c4d" />
      <path d="M52 44 28 54v4l24-10Z" fill="#8f6a40" />
    </>
  );
  return (
    <svg className="nk-parcel" viewBox="0 0 56 60" aria-hidden="true">
      {kind === "styk" && box(28, 34, 0.86)}
      {kind === "halv" && (
        <>
          {pallet}
          {box(28, 34, 0.74)}
        </>
      )}
      {kind === "hel" && (
        <>
          {pallet}
          {box(28, 35, 0.8)}
          {box(28, 18, 0.8, "top")}
        </>
      )}
      {kind === "tung" && (
        <>
          <path d="M28 12 52 23 28 34 4 23Z" fill="#8b9299" />
          <path d="M4 23 28 34v20L4 43Z" fill="#5b6168" />
          <path d="M52 23 28 34v20l24-11Z" fill="#454a50" />
          <path
            d="M10 30.500 22 36v10L10 40.500Z"
            fill="none"
            stroke="#c9ced3"
            strokeWidth="1.600"
          />
          <path d="M34 36 46 30.500v10L34 46Z" fill="none" stroke="#7a8087" strokeWidth="1.600" />
        </>
      )}
    </svg>
  );
}

/** A number that rolls when it changes. */
const Roll = ({ value }: { value: ReactNode }) => (
  <span className="nk-roll" key={String(value)}>
    {value}
  </span>
);

const liveLine = (live: Live, minute: number) =>
  live.phase === "delivered"
    ? `Leveret kl. ${clock(DROP_MIN, true)}`
    : live.phase === "toDrop"
      ? `Fremme om ${Math.max(1, DROP_MIN - minute)} min`
      : `Leveres i dag ${LIVE_SHIPMENT.window}`;

/** Express is taken by phone only, so the app dials operations. */
function CallSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [calling, setCalling] = useState(false);
  const close = () => {
    setCalling(false);
    onClose();
  };
  return (
    <Sheet open={open} onClose={close} className="nk-sheet">
      <div className="nk-call" data-on={calling ? "true" : "false"}>
        <span className="nk-call__icon">
          <PhoneIcon />
        </span>
        <h3>{calling ? "Ringer til drift" : "Ekspres tages på telefon"}</h3>
        <p>
          {calling
            ? FIRM.phone
            : "I får svar inden for få minutter: kan vi nå det, hvad det koster, og hvornår bilen er hos jer."}
        </p>
        {calling ? (
          <Pressable tour="call-end" className="nk-btn nk-btn--red" onPress={close}>
            <HangIcon />
            Læg på
          </Pressable>
        ) : (
          <Pressable
            tour="call-now"
            className="nk-btn"
            sound="pop"
            onPress={() => setCalling(true)}
          >
            <PhoneIcon />
            Ring nu {FIRM.phone}
          </Pressable>
        )}
        <small>Telefontid {FIRM.hours} · åbent 365 dage om året</small>
      </div>
    </Sheet>
  );
}

/* ═══════════════════════════════════ home ═════════════════════════════════ */

const HOME_VIEW: View = { cx: 452, cy: 628, scale: 0.84 };
const HOME_PAD: Insets = { top: 40, bottom: 30 };

const PROMISES: { icon: Glyph; title: string; note: string }[] = [
  { icon: BellIcon, title: "Varsling dagen før", note: "Med et interval på tre timer" },
  { icon: MapIcon, title: "Opkald og live-tracking", note: "Modtageren følger bilen på kortet" },
  { icon: MoveIcon, title: "Levering ind ad døren", note: "Ikke til kantstenen" },
];

function Home() {
  const nav = useNav();
  const s = useStore();
  const [sheet, setSheet] = useState<null | "dist" | "move" | "call">(null);
  const [asked, setAsked] = useState<Record<string, boolean>>({});
  const [men, setMen] = useState(1);
  const [hours, setHours] = useState(3);

  const frame = useCallback((): Frame => {
    const t = performance.now() / 1000;
    return {
      view: HOME_VIEW,
      vans: AMBIENT.map((loop, i) => poseAt(loop, (t * 24 + i * 211) % loop.len)),
    };
  }, []);

  const progress =
    s.live.phase === "delivered"
      ? 1
      : s.live.phase === "toDrop"
        ? 0.55 + 0.4 * (1 - (DROP_MIN - s.minute) / 17)
        : 0.5;

  const services: { id: string; icon: Glyph; name: string; note: string; go: () => void }[] = [
    {
      id: "fragt",
      icon: PalletIcon,
      name: "Fragt",
      note: "Paller og stykgods",
      go: () => nav.push("book"),
    },
    {
      id: "dist",
      icon: RoundsIcon,
      name: "Distribution",
      note: "Fast aftale",
      go: () => setSheet("dist"),
    },
    { id: "move", icon: MoveIcon, name: "Flytning", note: "Fast pris", go: () => setSheet("move") },
    {
      id: "express",
      icon: BoltIcon,
      name: "Ekspres",
      note: `Ring ${FIRM.phone}`,
      go: () => setSheet("call"),
    },
  ];

  return (
    <Scroll className="nk-home">
      <div className="nk-home__map">
        <CityMap frame={frame} pad={HOME_PAD} vans={3} />
        <div className="nk-home__bar">
          <Wordmark />
          <Pressable
            tour="avatar"
            className="nk-avatar"
            onPress={() => s.setTab("account")}
            aria-label="Konto"
          >
            LK
          </Pressable>
        </div>
        <span className="nk-chip nk-home__near">
          <i />
          Telefontid {FIRM.hours}
        </span>
      </div>

      <div className="nk-home__body">
        <p className="nk-hello">Godmorgen, Clara</p>
        <h1 className="nk-h1">Hvad skal vi køre for jer?</h1>

        <Pressable
          tour="live-card"
          className="nk-live"
          data-phase={s.live.phase}
          onPress={() =>
            s.live.phase === "delivered"
              ? nav.push("pod", { id: LIVE_SHIPMENT.id })
              : nav.push("track")
          }
        >
          <span className="nk-live__top">
            <span>
              <b>{liveLine(s.live, s.minute)}</b>
              <small>
                {LIVE_SHIPMENT.name} · {LIVE_SHIPMENT.goods}
              </small>
            </span>
            <span className="nk-live__go">
              {s.live.phase === "delivered" ? "Kvittering" : "Følg bilen"}
              <ChevronIcon />
            </span>
          </span>
          <span className="nk-live__bar">
            <i style={{ width: `${Math.round(progress * 100)}%` }} />
          </span>
        </Pressable>

        <Pressable tour="book" className="nk-btn" onPress={() => nav.push("book")}>
          Book transport
        </Pressable>

        <div className="nk-services">
          {services.map(({ id, icon: Icon, name, note, go }) => (
            <Pressable key={id} tour={`svc-${id}`} className="nk-service" onPress={go}>
              <span>
                <Icon />
              </span>
              <b>{name}</b>
              <small>{note}</small>
            </Pressable>
          ))}
        </div>

        <div className="nk-promo">
          <img src="/apps/nordkaj/hands.jpg" alt="" draggable={false} />
          <p>
            <b>Fast pris uden efterregning</b>
            <small>Tallet på tilbuddet er tallet på fakturaen.</small>
          </p>
        </div>
      </div>

      <Sheet open={sheet === "dist"} onClose={() => setSheet(null)} className="nk-sheet">
        <div className="nk-info">
          <div className="nk-sheet__head">
            <h3>Distribution</h3>
            <Pressable
              tour="dist-close"
              className="nk-x"
              onPress={() => setSheet(null)}
              aria-label="Luk"
            >
              <CloseIcon />
            </Pressable>
          </div>
          <p className="nk-info__lead">Jeres kunder skal ikke sidde og vente.</p>
          <div className="nk-steps">
            {PROMISES.map(({ icon: Icon, title, note }) => (
              <div key={title}>
                <span>
                  <Icon />
                </span>
                <p>
                  <b>{title}</b>
                  <small>{note}</small>
                </p>
              </div>
            ))}
          </div>
          <Pressable
            tour="dist-ask"
            className="nk-btn nk-btn--in"
            disabled={asked.dist}
            onPress={() => setAsked((a) => ({ ...a, dist: true }))}
          >
            {asked.dist ? (
              <>
                <CheckIcon />
                Vi vender tilbage med en fast pris
              </>
            ) : (
              "Bed om en fast aftale"
            )}
          </Pressable>
        </div>
      </Sheet>

      <Sheet open={sheet === "move"} onClose={() => setSheet(null)} className="nk-sheet">
        <div className="nk-info">
          <div className="nk-sheet__head">
            <h3>Erhvervsflytning</h3>
            <Pressable
              tour="move-close"
              className="nk-x"
              onPress={() => setSheet(null)}
              aria-label="Luk"
            >
              <CloseIcon />
            </Pressable>
          </div>
          <p className="nk-info__lead">Flyttebil med lift. Planlagt efter jeres nedetid.</p>
          <div className="nk-seg" data-at={men - 1}>
            <i />
            {[1, 2, 3].map((n) => (
              <Pressable
                key={n}
                tour={`men-${n}`}
                feedback="none"
                sound="tick"
                data-on={n === men ? "true" : "false"}
                onPress={() => setMen(n)}
              >
                {n} {n === 1 ? "flyttemand" : "flyttemænd"}
              </Pressable>
            ))}
          </div>
          <div className="nk-stepper">
            <span>
              <b>Timer</b>
              <small>Minimum 3 timer</small>
            </span>
            <Pressable
              tour="hours-minus"
              sound="tick"
              disabled={hours <= 3}
              onPress={() => setHours((h) => h - 1)}
              aria-label="Færre timer"
            >
              <MinusIcon />
            </Pressable>
            <em>{hours}</em>
            <Pressable
              tour="hours-plus"
              sound="tick"
              disabled={hours >= 10}
              onPress={() => setHours((h) => h + 1)}
              aria-label="Flere timer"
            >
              <PlusIcon />
            </Pressable>
          </div>
          <div className="nk-quote">
            <span>
              <small>{kr(MOVERS[men - 1])} kr. pr. time</small>
              <b>
                <Roll value={kr(MOVERS[men - 1] * hours)} /> kr.
              </b>
            </span>
            <small>Ekskl. moms, 12 % olietillæg indregnet</small>
          </div>
          <Pressable
            tour="move-ask"
            className="nk-btn nk-btn--in"
            disabled={asked.move}
            onPress={() => setAsked((a) => ({ ...a, move: true }))}
          >
            {asked.move ? (
              <>
                <CheckIcon />I får en skriftlig bekræftelse
              </>
            ) : (
              "Bed om fast pris"
            )}
          </Pressable>
        </div>
      </Sheet>

      <CallSheet open={sheet === "call"} onClose={() => setSheet(null)} />
    </Scroll>
  );
}

/* ═════════════════════════════════ book freight ═══════════════════════════ */

function Book() {
  const nav = useNav();
  const s = useStore();
  const { after, play } = useDemo();
  const [rcp, setRcp] = useState<Recipient | null>(null);
  const [goods, setGoods] = useState<GoodsId>("styk");
  const [kolli, setKolli] = useState(1);
  const [speed, setSpeed] = useState<SpeedId>("standard");
  const [twoMen, setTwoMen] = useState(false);
  const [search, setSearch] = useState(false);
  const [query, setQuery] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const two = twoMen || goods === "tung";
  const price = rcp ? priceFor(goods, kolli, speed, two, rcp.km) : 0;
  const next = speed === "next";

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return RECIPIENTS;
    return RECIPIENTS.filter((p) =>
      `${p.town} ${p.zip} ${p.name} ${p.street}`.toLowerCase().includes(q),
    );
  }, [query]);

  const submit = () => {
    if (!rcp) return;
    setBusy(true);
    after(1000, () => {
      s.book({ rcp, goods, kolli, speed, twoMen: two });
      setConfirming(false);
      setBusy(false);
      setDone(true);
      play("success");
    });
  };

  if (done && rcp) {
    const rows: { icon: Glyph; title: string; note: string }[] = [
      {
        icon: VanIcon,
        title: next ? "Afhentning i dag 13–16" : "Afhentning i morgen 8–11",
        note: `${SENDER.street}, ${SENDER.city}`,
      },
      {
        icon: BellIcon,
        title: "Modtageren varsles dagen før",
        note: "Med et interval på tre timer",
      },
      { icon: MapIcon, title: "Opkald og live-tracking", note: "Når bilen kører fra forrige stop" },
      {
        icon: MoveIcon,
        title: next ? "Levering i morgen" : "Levering torsdag",
        note: `Ind ad døren · ${rcp.street}, ${rcp.town}`,
      },
    ];
    return (
      <div className="nk-pod nk-booked">
        <Scroll className="nk-pod__scroll">
          <div className="nk-pod__hero">
            <svg className="nk-tick" viewBox="0 0 56 56" aria-hidden="true">
              <circle cx="28" cy="28" r="28" />
              <path d="M17 29l8 8 15-17" pathLength={1} />
            </svg>
            <h2>Transporten er booket</h2>
            <p>Skriftlig bekræftelse er sendt til clara@limfjordkb.dk</p>
          </div>
          <div className="nk-card nk-steps nk-steps--card">
            {rows.map(({ icon: Icon, title, note }) => (
              <div key={title}>
                <span>
                  <Icon />
                </span>
                <p>
                  <b>{title}</b>
                  <small>{note}</small>
                </p>
              </div>
            ))}
          </div>
          <div className="nk-card nk-quote nk-quote--card">
            <span>
              <small>
                {goodsLine(goods, kolli)} til {rcp.town}
              </small>
              <b>{kr(price)} kr.</b>
            </span>
            <small>Tallet på tilbuddet er tallet på fakturaen</small>
          </div>
        </Scroll>
        <div className="nk-pod__cta">
          <Pressable tour="booked-done" className="nk-btn" onPress={nav.popToRoot}>
            Færdig
          </Pressable>
        </div>
        <HomeIndicator />
      </div>
    );
  }

  return (
    <div className="nk-pod">
      <div className="nk-pod__nav">
        <NavBar title="Book transport" large={false} back="Tilbage" />
        <Pressable
          tour="book-back"
          className="nk-hit nk-hit--left"
          feedback="none"
          onPress={nav.pop}
          aria-label="Tilbage"
        />
      </div>

      <Scroll className="nk-pod__scroll nk-book">
        <h3 className="nk-h3">Rute</h3>
        <div className="nk-composer nk-composer--flat">
          <div className="nk-stop">
            <i data-k="from" />
            <span>
              <small>Fra</small>
              <b>
                {SENDER.name}, {SENDER.city}
              </b>
            </span>
          </div>
          <Pressable
            tour="dest"
            className="nk-stop nk-stop--to"
            feedback="dim"
            onPress={() => {
              setQuery("");
              setSearch(true);
            }}
          >
            <i data-k="to" />
            <span>
              <small>Til</small>
              <b data-empty={rcp ? "false" : "true"}>
                {rcp ? `${rcp.name}, ${rcp.zip} ${rcp.town}` : "Vælg modtager"}
              </b>
            </span>
            {rcp ? <em>{rcp.km} km</em> : <SearchIcon />}
          </Pressable>
        </div>

        <h3 className="nk-h3">Gods</h3>
        <div className="nk-sizes">
          {GOODS.map((g) => (
            <Pressable
              key={g.id}
              tour={`goods-${g.id}`}
              className="nk-size"
              sound="tick"
              data-on={g.id === goods ? "true" : "false"}
              onPress={() => setGoods(g.id)}
            >
              <Goods kind={g.id} />
              <b>{g.name}</b>
            </Pressable>
          ))}
        </div>
        <div className="nk-card nk-rows">
          <div className="nk-stepper">
            <span>
              <b>Antal kolli</b>
            </span>
            <Pressable
              tour="kolli-minus"
              sound="tick"
              disabled={kolli <= 1}
              onPress={() => setKolli((k) => k - 1)}
              aria-label="Færre kolli"
            >
              <MinusIcon />
            </Pressable>
            <em>{kolli}</em>
            <Pressable
              tour="kolli-plus"
              sound="tick"
              disabled={kolli >= 8}
              onPress={() => setKolli((k) => k + 1)}
              aria-label="Flere kolli"
            >
              <PlusIcon />
            </Pressable>
          </div>
          <Pressable
            tour="two-men"
            className="nk-pref"
            feedback="none"
            sound="tick"
            role="switch"
            aria-checked={two}
            disabled={goods === "tung"}
            onPress={() => setTwoMen((v) => !v)}
          >
            <span>
              <b>To mand ved levering</b>
              <small>Tungt gods bæres ind ad døren</small>
            </span>
            <i data-on={two ? "true" : "false"} />
          </Pressable>
        </div>

        <h3 className="nk-h3">Levering</h3>
        <div className="nk-wins">
          {SPEEDS.map((w) => (
            <Pressable
              key={w.id}
              tour={`speed-${w.id}`}
              className="nk-win"
              sound="tick"
              data-on={w.id === speed ? "true" : "false"}
              onPress={() => setSpeed(w.id)}
            >
              <span className="nk-win__icon">{w.id === "next" ? <BoltIcon /> : <ClockIcon />}</span>
              <span className="nk-win__text">
                <b>{w.name}</b>
                <small>{w.note}</small>
              </span>
              <em>
                {rcp ? (
                  <>
                    <Roll value={kr(priceFor(goods, kolli, w.id, two, rcp.km))} /> kr.
                  </>
                ) : w.add ? (
                  `+${w.add} kr.`
                ) : (
                  ""
                )}
              </em>
            </Pressable>
          ))}
        </div>
        <p className="nk-fine">Fast pris ekskl. moms med 12 % olietillæg indregnet.</p>
      </Scroll>

      <div className="nk-pod__cta">
        <Pressable
          tour="continue"
          className="nk-btn"
          disabled={!rcp}
          onPress={() => setConfirming(true)}
        >
          {rcp ? (
            <>
              Se fast pris
              <span className="nk-btn__price">
                <Roll value={kr(price)} /> kr.
              </span>
            </>
          ) : (
            "Vælg en modtager"
          )}
        </Pressable>
      </div>
      <HomeIndicator />

      <Sheet open={search} onClose={() => setSearch(false)} detent="large" className="nk-sheet">
        <div className="nk-sheet__head">
          <h3>Modtager</h3>
          <Pressable
            tour="search-close"
            className="nk-x"
            onPress={() => setSearch(false)}
            aria-label="Luk"
          >
            <CloseIcon />
          </Pressable>
        </div>
        <label className="nk-field">
          <SearchIcon />
          <input
            data-tour="address"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="By, postnr. eller navn"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="search"
            aria-label="Søg modtager"
          />
          {query && (
            <Pressable
              className="nk-field__clear"
              sound={false}
              onPress={() => setQuery("")}
              aria-label="Ryd"
            >
              <CloseIcon />
            </Pressable>
          )}
        </label>
        <p className="nk-cap">{query ? "Forslag" : "Jeres modtagere"}</p>
        <Scroll className="nk-results">
          {matches.map((p) => (
            <Pressable
              key={p.id}
              tour={`rcp-${p.id}`}
              className="nk-result"
              feedback="dim"
              onPress={() => {
                setRcp(p);
                setSearch(false);
              }}
            >
              <span className="nk-result__pin">
                <PinIcon />
              </span>
              <span className="nk-result__text">
                <b>{p.name}</b>
                <small>
                  {p.street}, {p.zip} {p.town}
                </small>
              </span>
              <em>{p.km} km</em>
            </Pressable>
          ))}
          {!matches.length && (
            <p className="nk-none">
              Ingen modtagere matcher “{query.trim()}”.
              <br />
              Ligger byen ikke på listen? Ring {FIRM.phone}.
            </p>
          )}
        </Scroll>
      </Sheet>

      <Sheet open={confirming} onClose={() => !busy && setConfirming(false)} className="nk-sheet">
        {rcp && (
          <div className="nk-confirm">
            <h3>Fast pris</h3>
            <div className="nk-confirm__route">
              <span>
                <i data-k="from" />
                <b>{SENDER.name}</b>
                <small>
                  {SENDER.street}, {SENDER.city}
                </small>
              </span>
              <span>
                <i data-k="to" />
                <b>{rcp.name}</b>
                <small>
                  {rcp.street}, {rcp.zip} {rcp.town}
                </small>
              </span>
            </div>
            <dl className="nk-lines">
              <div>
                <dt>Gods</dt>
                <dd>
                  {goodsLine(goods, kolli)}
                  {two ? " · to mand" : ""}
                </dd>
              </div>
              <div>
                <dt>Levering</dt>
                <dd>
                  {speedOf(speed).name} · {next ? "i morgen" : "torsdag"}
                </dd>
              </div>
              <div>
                <dt>Betaling</dt>
                <dd>Faktura, netto 14 dage</dd>
              </div>
            </dl>
            <dl className="nk-lines nk-lines--sum">
              <div>
                <dt>Fragt inkl. olietillæg</dt>
                <dd>{kr2(price)} kr.</dd>
              </div>
              <div>
                <dt>Moms 25 %</dt>
                <dd>{kr2(price * 0.25)} kr.</dd>
              </div>
              <div className="nk-lines__total">
                <dt>I alt</dt>
                <dd>{kr2(price * 1.25)} kr.</dd>
              </div>
            </dl>
            <Pressable
              tour="confirm"
              className="nk-btn nk-btn--in"
              disabled={busy}
              onPress={submit}
            >
              {busy ? <i className="nk-spin" /> : "Book transport"}
            </Pressable>
          </div>
        )}
      </Sheet>
    </div>
  );
}

/* ══════════════════════════════ follow the van ════════════════════════════ */

const STAGE = [390, 844] as const;
const PAD_TRACK: Insets = { top: 110, bottom: 300 };
const QUICK = ["Brug indgangen i gården", "Ring til modtageren igen", "Emballagen skal med retur"];

function Track() {
  const nav = useNav();
  const s = useStore();
  const { after, play } = useDemo();
  const [overview, setOverview] = useState(false);
  const [chat, setChat] = useState(false);
  const [sent, setSent] = useState<string | null>(null);
  const [reply, setReply] = useState(false);
  const fill = useRef<HTMLElement>(null);
  const { live, startLive } = s;

  useEffect(() => startLive(), [startLive]);

  const view = useRef({ live, overview });
  view.current = { live, overview };

  const frame = useCallback((): Frame => {
    const { live: l, overview: wide } = view.current;
    const now = performance.now();
    const { pose, travelled } = vanFor(l, now);
    const here = [pose.x, pose.y] as const;
    const v: View = wide
      ? fit([...LIVE_ROUTE.pts, here], STAGE, PAD_TRACK, 1.05, 56)
      : l.phase === "delivered"
        ? { cx: LIVE_END[0], cy: LIVE_END[1], scale: 1.12 }
        : fit([here, LIVE_END], STAGE, PAD_TRACK, 1.12, 84);
    if (fill.current) fill.current.style.width = `${(50 + 50 * liveProgress(l, now)).toFixed(1)}%`;
    return { view: v, vans: [pose], travelled };
  }, []);

  const send = (text: string) => {
    setSent(text);
    play("swoosh");
    after(1700, () => {
      setReply(true);
      play("pop");
    });
  };

  const done = live.phase === "delivered";

  return (
    <div className="nk-flow">
      <CityMap
        frame={frame}
        pad={PAD_TRACK}
        route={LIVE_ROUTE}
        pickup={{ pt: LIVE_START, label: done ? undefined : "Forrige stop" }}
        drop={{ pt: LIVE_END, label: LIVE_SHIPMENT.street }}
      />
      <span className="nk-flow__shade" />

      <Pressable
        tour="flow-back"
        className="nk-fab nk-fab--back"
        onPress={nav.pop}
        aria-label="Tilbage"
      >
        <BackIcon />
      </Pressable>
      <Pressable
        tour="recenter"
        className="nk-fab nk-fab--view"
        sound="tick"
        onPress={() => setOverview((v) => !v)}
        aria-label={overview ? "Følg bilen" : "Vis hele ruten"}
      >
        {overview ? <LocateIcon /> : <RouteIcon />}
      </Pressable>

      <div className="nk-track">
        <div className="nk-track__head" key={live.phase}>
          <p className="nk-eyebrow">{done ? "Leveret" : "Undervejs"}</p>
          <h2>{liveLine(live, s.minute)}</h2>
          <p className="nk-track__sub">
            {done
              ? `Båret ind ad døren · kvitteret af ${LIVE_SHIPMENT.contact}`
              : `${LIVE_SHIPMENT.name} · ${LIVE_SHIPMENT.street}`}
          </p>
        </div>

        <div className="nk-rail">
          <span className="nk-rail__line">
            <i ref={fill} />
          </span>
          <span className="nk-rail__stops">
            <span data-on="true">
              <i />
              <b>Varslet</b>
              <small>I går · {LIVE_SHIPMENT.window}</small>
            </span>
            <span data-on="true">
              <i />
              <b>Opkald</b>
              <small>{clock(NOW_MIN, true)}</small>
            </span>
            <span data-on={done ? "true" : "false"}>
              <i />
              <b>Leveret</b>
              <small>{done ? clock(DROP_MIN, true) : `ca. ${clock(DROP_MIN, true)}`}</small>
            </span>
          </span>
        </div>

        <div className="nk-driver">
          <span className="nk-driver__face">
            <VanIcon />
          </span>
          <span className="nk-driver__text">
            <b>Bil 14</b>
            <small>Kassevogn med lift · to mand</small>
          </span>
          {done ? (
            <span className="nk-driver__done">
              <CheckIcon />
            </span>
          ) : (
            <Pressable
              tour="msg"
              className="nk-round"
              onPress={() => setChat(true)}
              aria-label="Skriv til chaufføren"
            >
              <ChatIcon />
              {reply && <i />}
            </Pressable>
          )}
        </div>

        {done && (
          <Pressable
            tour="pod-open"
            className="nk-btn nk-btn--in"
            onPress={() => nav.push("pod", { id: LIVE_SHIPMENT.id })}
          >
            Se kvittering
          </Pressable>
        )}
      </div>
      <HomeIndicator />

      <Sheet open={chat} onClose={() => setChat(false)} className="nk-sheet">
        <div className="nk-chat">
          <div className="nk-sheet__head">
            <h3>Besked til chaufføren</h3>
            <Pressable
              tour="chat-close"
              className="nk-x"
              onPress={() => setChat(false)}
              aria-label="Luk"
            >
              <CloseIcon />
            </Pressable>
          </div>
          {sent ? (
            <div className="nk-bubbles">
              <p data-me="true">{sent}</p>
              {reply ? (
                <p>Det er noteret. Vi er der om lidt.</p>
              ) : (
                <p className="nk-typing">
                  <i />
                  <i />
                  <i />
                </p>
              )}
            </div>
          ) : (
            <div className="nk-quick">
              {QUICK.map((q, i) => (
                <Pressable
                  key={q}
                  tour={`quick-${i}`}
                  className="nk-quick__row"
                  feedback="dim"
                  sound={false}
                  onPress={() => send(q)}
                >
                  {q}
                  <ChevronIcon />
                </Pressable>
              ))}
            </div>
          )}
        </div>
      </Sheet>
    </div>
  );
}

/* ═════════════════════════════ delivery receipt ═══════════════════════════ */

const SIGNATURES = [
  "M22 66c4-30 16-46 24-40 9 7-4 46-16 50-12 3-6-18 12-24 12-4 16 4 15 12-1 7 6 8 12-2 4-7 9-8 9 0 0 7 5 8 10 0 4-7 9-7 9 0s5 7 10-1M132 22c-4 24-6 44-3 58M130 52c12-8 24-8 27-26 1 20-4 38 1 50 6-12 12-22 20-20 9 2 0 18 10 16 12-3 10-44 16-50 3 18-5 44 6 46 12 2 24-14 50-22M30 94c70-10 150-10 226-18",
  "M18 60c10-22 30-40 36-30 6 12-20 40-28 44-8 3 2-24 24-28 14-2 10 16 20 14s10-18 20-16c8 2-2 18 8 16 12-2 14-36 22-40 2 16-8 40 4 42 14 2 18-26 30-24 10 2-6 24 8 22 16-2 30-20 60-30M40 92c60-12 120-14 200-10",
  "M24 30c2 22 0 40 2 54M24 56c14-12 30-14 34-34 0 22-2 44 2 58M76 50c-10 4-12 22-2 24 12 2 14-22 4-24M96 48c-2 12 0 20 2 26 4-14 10-26 18-24M124 80c2-28 6-50 12-56M150 48c-12 2-14 26-2 26 14 0 14-28 4-26 8 6 14 8 24 2M190 26c-4 22-4 40 0 54 8-16 18-28 32-30M36 98c50-8 110-8 180-14",
];

const SHARE = [
  { id: "link", label: "Kopiér link", icon: LinkIcon, done: "Link kopieret" },
  {
    id: "mail",
    label: "Send til bogholderiet",
    icon: MailIcon,
    done: "Sendt til bogholderi@limfjordkb.dk",
  },
  { id: "pdf", label: "Gem som PDF", icon: PdfIcon, done: "PDF gemt i Filer" },
] as const;

function Pod({ params }: { params: { id: string } }) {
  const nav = useNav();
  const s = useStore();
  const { after, play } = useDemo();
  const [share, setShare] = useState(false);
  const [call, setCall] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const item = s.shipments.find((x) => x.id === params.id);

  useAfter(650, () => play("pen", { volume: 0.55 }));

  if (!item) return null;
  const today = item.id === LIVE_SHIPMENT.id;

  const shared = (text: string) => {
    setShare(false);
    after(320, () => {
      setToast(text);
      play("pop");
      after(2200, () => setToast(null));
    });
  };

  const steps = [
    { title: "Booket", note: SENDER.name, time: item.placed },
    { title: "Hentet", note: SENDER.street, time: item.picked },
    {
      title: "Modtager varslet",
      note: `Vindue ${item.window}`,
      time: today ? "I går 16:05" : "Dagen før",
    },
    {
      title: "Opkald til modtager",
      note: "Bilen kørte fra forrige stop",
      time: today ? clock(NOW_MIN, true) : "",
    },
    { title: "Leveret ind ad døren", note: `${item.street}, ${item.city}`, time: item.delivered },
  ];

  return (
    <div className="nk-pod">
      <div className="nk-pod__nav">
        <NavBar
          title="Kvittering"
          large={false}
          back="Tilbage"
          trailing={
            <span className="nk-pod__share">
              <ShareIcon />
            </span>
          }
        />
        <Pressable
          tour="pod-back"
          className="nk-hit nk-hit--left"
          feedback="none"
          onPress={nav.pop}
          aria-label="Tilbage"
        />
        <Pressable
          tour="pod-share"
          className="nk-hit nk-hit--right"
          feedback="none"
          onPress={() => setShare(true)}
          aria-label="Del"
        />
      </div>

      <Scroll className="nk-pod__scroll">
        <div className="nk-pod__hero">
          <svg className="nk-tick" viewBox="0 0 56 56" aria-hidden="true">
            <circle cx="28" cy="28" r="28" />
            <path d="M17 29l8 8 15-17" pathLength={1} />
          </svg>
          <h2>Leveret kl. {item.delivered}</h2>
          <p>
            {item.day} · {item.street}, {item.city}
          </p>
        </div>

        <div className="nk-card nk-proof">
          <div className="nk-proof__photo" data-tour="pod-photo">
            <img src={`/apps/nordkaj/pod-${item.photo}.jpg`} alt="" draggable={false} />
            <span>
              {item.delivered} · {item.gps}
            </span>
          </div>
          <div className="nk-proof__sig">
            <svg viewBox="0 0 280 104" aria-hidden="true">
              <path d={SIGNATURES[item.sig % SIGNATURES.length]} pathLength={1} />
            </svg>
            <p>
              <span>
                <b>{item.contact}</b>
                <small>{item.name}</small>
              </span>
              <em>Kvitteret</em>
            </p>
          </div>
        </div>

        <div className="nk-card nk-timeline" data-tour="pod-timeline">
          {steps.map((x) => (
            <div key={x.title}>
              <i />
              <span>
                <b>{x.title}</b>
                <small>{x.note}</small>
              </span>
              <em>{x.time}</em>
            </div>
          ))}
        </div>

        <dl className="nk-card nk-lines nk-lines--card">
          <div>
            <dt>Forsendelse</dt>
            <dd>{item.id}</dd>
          </div>
          <div>
            <dt>Gods</dt>
            <dd>{item.goods}</dd>
          </div>
          <div>
            <dt>Fast pris ekskl. moms</dt>
            <dd>{kr2(item.price)} kr.</dd>
          </div>
        </dl>

        <Pressable
          tour="pod-call"
          className="nk-card nk-help"
          feedback="dim"
          onPress={() => setCall(true)}
        >
          <span>
            <PhoneIcon />
          </span>
          <p>
            <b>Stemmer noget ikke?</b>
            <small>Ring til drift {FIRM.phone}</small>
          </p>
          <ChevronIcon />
        </Pressable>
      </Scroll>

      <div className="nk-pod__cta">
        <Pressable tour="pod-done" className="nk-btn" onPress={nav.popToRoot}>
          Færdig
        </Pressable>
        <motion.span
          className="nk-toast"
          initial={false}
          animate={{ opacity: toast ? 1 : 0, y: toast ? 0 : 12 }}
          transition={{ duration: 0.22 }}
        >
          <CheckIcon />
          {toast}
        </motion.span>
      </div>
      <HomeIndicator />

      <Sheet open={share} onClose={() => setShare(false)} className="nk-sheet">
        <div className="nk-share">
          <div className="nk-sheet__head">
            <h3>Del kvittering</h3>
            <Pressable
              tour="share-close"
              className="nk-x"
              onPress={() => setShare(false)}
              aria-label="Luk"
            >
              <CloseIcon />
            </Pressable>
          </div>
          <div className="nk-quick">
            {SHARE.map(({ id, label, icon: Icon, done }) => (
              <Pressable
                key={id}
                tour={`share-${id}`}
                className="nk-quick__row"
                feedback="dim"
                onPress={() => shared(done)}
              >
                <span>
                  <Icon />
                  {label}
                </span>
              </Pressable>
            ))}
          </div>
        </div>
      </Sheet>
      <CallSheet open={call} onClose={() => setCall(false)} />
    </div>
  );
}

/* ════════════════════════════════ shipments ═══════════════════════════════ */

const FILTERS = [
  { id: "all", label: "Alle" },
  { id: "open", label: "Undervejs" },
  { id: "done", label: "Leveret" },
] as const;
type Filter = (typeof FILTERS)[number]["id"];

const WEEKS = [0.52, 0.78, 0.6, 0.9];

function Shipments() {
  const nav = useNav();
  const s = useStore();
  const [filter, setFilter] = useState<Filter>("all");
  const [toast, setToast] = useState(false);
  const { after } = useDemo();

  const list = s.shipments.filter((x) =>
    filter === "all"
      ? true
      : filter === "done"
        ? x.status === "delivered"
        : x.status !== "delivered",
  );
  const days = [...new Set(list.map((x) => x.day))];
  const extra = s.shipments.filter((x) => x.status === "booked");
  const spend = extra.reduce((sum, x) => sum + x.price, 0);

  const open = (x: Shipment) => {
    if (x.status === "delivered") nav.push("pod", { id: x.id });
    else if (x.status === "live") nav.push("track");
    else {
      setToast(true);
      after(2200, () => setToast(false));
    }
  };

  return (
    <>
      <NavBar title="Forsendelser" />
      <div className="nk-seg" data-at={FILTERS.findIndex((f) => f.id === filter)}>
        <i />
        {FILTERS.map((f) => (
          <Pressable
            key={f.id}
            tour={`filter-${f.id}`}
            feedback="none"
            sound="tick"
            data-on={f.id === filter ? "true" : "false"}
            onPress={() => setFilter(f.id)}
          >
            {f.label}
          </Pressable>
        ))}
      </div>
      <Scroll className="nk-ship">
        {filter === "all" && (
          <div className="nk-card nk-month">
            <span>
              <small>December</small>
              <b>
                <Roll value={31 + extra.length} /> forsendelser
              </b>
            </span>
            <span>
              <small>Fragt ekskl. moms</small>
              <b>
                <Roll value={kr(24860 + spend)} /> kr.
              </b>
            </span>
            <span className="nk-month__bars" aria-hidden="true">
              {WEEKS.map((h, i) => (
                <i
                  key={i}
                  style={{
                    height: `${(i === 3 ? Math.min(1, h + extra.length * 0.05) : h) * 100}%`,
                  }}
                />
              ))}
            </span>
          </div>
        )}

        {days.map((day) => (
          <section key={day}>
            <h3 className="nk-day">{day}</h3>
            <div className="nk-card">
              {list
                .filter((x) => x.day === day)
                .map((x) => (
                  <Pressable
                    key={x.id}
                    tour={`ship-${x.id}`}
                    className="nk-item"
                    feedback="dim"
                    data-status={x.status}
                    onPress={() => open(x)}
                  >
                    <span className="nk-item__icon">
                      {x.status === "delivered" ? (
                        <CheckIcon />
                      ) : x.status === "live" ? (
                        <VanIcon />
                      ) : (
                        <ClockIcon />
                      )}
                    </span>
                    <span className="nk-item__text">
                      <b>{x.name}</b>
                      <small>
                        {x.city} · {x.goods}
                      </small>
                    </span>
                    <span className="nk-item__meta">
                      <b>
                        {x.status === "delivered"
                          ? x.delivered
                          : x.status === "live"
                            ? liveLine(s.live, s.minute).replace(/^(Fremme om|Leveres i dag) /, "")
                            : "Booket"}
                      </b>
                      <small>{kr(x.price)} kr.</small>
                    </span>
                  </Pressable>
                ))}
            </div>
          </section>
        ))}

        {!list.length && (
          <div className="nk-empty">
            <VanIcon />
            <b>Ingen forsendelser undervejs</b>
            <small>Bookede transporter dukker op her.</small>
          </div>
        )}
      </Scroll>
      <motion.span
        className="nk-toast nk-toast--tab"
        initial={false}
        animate={{ opacity: toast ? 1 : 0, y: toast ? 0 : 12 }}
        transition={{ duration: 0.22 }}
      >
        <ClockIcon />
        Kan følges, når bilen er på vej
      </motion.span>
    </>
  );
}

/* ═════════════════════════════════ account ════════════════════════════════ */

const PREFS = [
  { id: "before", label: "Når modtageren er varslet" },
  { id: "delivered", label: "Når varen er leveret" },
  { id: "mail", label: "Kvittering på e-mail" },
] as const;

function Account() {
  const s = useStore();
  const [call, setCall] = useState(false);
  return (
    <>
      <NavBar title="Konto" />
      <Scroll className="nk-acc">
        <div className="nk-card nk-firm">
          <span className="nk-mono nk-mono--lg">LK</span>
          <span>
            <b>{SENDER.name}</b>
            <small>
              {SENDER.contact} · {SENDER.street}
            </small>
          </span>
        </div>

        <h3 className="nk-day">Aftale</h3>
        <dl className="nk-card nk-lines nk-lines--card">
          <div>
            <dt>Betaling</dt>
            <dd>Faktura, netto 14 dage</dd>
          </div>
          <div>
            <dt>Priser</dt>
            <dd>Ekskl. moms, olietillæg indregnet</dd>
          </div>
        </dl>

        <h3 className="nk-day">Notifikationer</h3>
        <div className="nk-card">
          {PREFS.map((p) => (
            <Pressable
              key={p.id}
              tour={`pref-${p.id}`}
              className="nk-pref"
              feedback="none"
              sound="tick"
              role="switch"
              aria-checked={s.prefs[p.id]}
              onPress={() => s.togglePref(p.id)}
            >
              {p.label}
              <i data-on={s.prefs[p.id] ? "true" : "false"} />
            </Pressable>
          ))}
        </div>

        <h3 className="nk-day">{FIRM.name}</h3>
        <div className="nk-card nk-contact">
          <img src="/apps/nordkaj/hands.jpg" alt="" draggable={false} />
          <Pressable
            tour="acc-call"
            className="nk-help"
            feedback="dim"
            onPress={() => setCall(true)}
          >
            <span>
              <PhoneIcon />
            </span>
            <p>
              <b>Drift og booking {FIRM.phone}</b>
              <small>Telefontid {FIRM.hours} · 365 dage om året</small>
            </p>
            <ChevronIcon />
          </Pressable>
          <dl className="nk-lines nk-lines--card">
            <div>
              <dt>Bogholderi</dt>
              <dd>{FIRM.accounts}</dd>
            </div>
            <div>
              <dt>E-mail</dt>
              <dd>{FIRM.mail}</dd>
            </div>
            <div>
              <dt>Adresse</dt>
              <dd>{FIRM.address}</dd>
            </div>
          </dl>
        </div>
      </Scroll>
      <CallSheet open={call} onClose={() => setCall(false)} />
    </>
  );
}

/* ═══════════════════════════════════ app ══════════════════════════════════ */

function Main() {
  const s = useStore();
  const open = s.shipments.filter((x) => x.status !== "delivered").length;
  return (
    <>
      <div className="nk-tab" hidden={s.tab !== "home"}>
        <Home />
      </div>
      <div className="nk-tab nk-tab--plain" hidden={s.tab !== "ship"}>
        <Shipments />
      </div>
      <div className="nk-tab nk-tab--plain" hidden={s.tab !== "account"}>
        <Account />
      </div>
      <Tabs
        value={s.tab}
        onChange={s.setTab}
        items={[
          { id: "home", label: "Book", icon: HomeIcon },
          { id: "ship", label: "Forsendelser", icon: BoxIcon, badge: open },
          { id: "account", label: "Konto", icon: PersonIcon },
        ]}
      />
      <HomeIndicator />
    </>
  );
}

const FONT = "https://fonts.googleapis.com/css2?family=Poppins:wght@600;700&display=swap";

function App() {
  const store = useStoreValue();

  // The company's headline face. Loaded here because a demo may not touch the
  // site's own <head>.
  useEffect(() => {
    if (document.querySelector(`link[href="${FONT}"]`)) return;
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = FONT;
    document.head.appendChild(link);
  }, []);

  return (
    <StoreContext.Provider value={store}>
      <div className="nk-sb">
        <StatusBar time={clock(store.minute)} />
      </div>
      <Stack initial="main" screens={{ main: Main, book: Book, track: Track, pod: Pod }} />
    </StoreContext.Provider>
  );
}

const tour: TourStep[] = [
  { do: "chapter", id: "book" },
  { do: "wait", ms: 1800 },
  { do: "tap", target: "book" },
  { do: "wait", ms: 800 },
  { do: "tap", target: "dest" },
  { do: "waitFor", target: "address" },
  { do: "wait", ms: 500 },
  { do: "type", target: "address", text: "Hjør" },
  { do: "wait", ms: 550 },
  { do: "tap", target: "rcp-hjorring" },
  { do: "wait", ms: 900 },
  { do: "tap", target: "goods-hel" },
  { do: "wait", ms: 350 },
  { do: "tap", target: "kolli-plus" },
  { do: "wait", ms: 600 },

  { do: "chapter", id: "price" },
  { do: "tap", target: "speed-next" },
  { do: "wait", ms: 1100 },
  { do: "tap", target: "continue" },
  { do: "wait", ms: 1700 },
  { do: "tap", target: "confirm" },
  { do: "waitFor", target: "booked-done" },
  { do: "wait", ms: 3000 },
  { do: "tap", target: "booked-done" },
  { do: "wait", ms: 900 },

  { do: "chapter", id: "track" },
  { do: "tap", target: "live-card" },
  { do: "waitFor", target: "pod-open", timeout: 30000 },

  { do: "chapter", id: "delivered" },
  { do: "wait", ms: 3600 },
  { do: "tap", target: "pod-open" },
  { do: "wait", ms: 3600 },
  { do: "scroll", target: "pod-timeline", align: "end" },
  { do: "wait", ms: 2200 },

  { do: "chapter", id: "history" },
  { do: "tap", target: "pod-done" },
  { do: "wait", ms: 650 },
  { do: "tap", target: "tab-ship" },
  { do: "wait", ms: 4600 },
];

export const demo: DemoModule = {
  App,
  tour,
  sounds: {
    pen: "/apps/nordkaj/sfx/pen.mp3",
  },
};
