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
import StarIcon from "@material-symbols/svg-400/outlined/star-fill.svg?react";
import ClockIcon from "@material-symbols/svg-400/outlined/schedule.svg?react";
import BoltIcon from "@material-symbols/svg-400/outlined/bolt.svg?react";
import MoonIcon from "@material-symbols/svg-400/outlined/dark_mode.svg?react";
import VanIcon from "@material-symbols/svg-400/outlined/local_shipping.svg?react";
import ShareIcon from "@material-symbols/svg-400/outlined/ios_share.svg?react";
import LinkIcon from "@material-symbols/svg-400/outlined/link.svg?react";
import MailIcon from "@material-symbols/svg-400/outlined/mail.svg?react";
import PdfIcon from "@material-symbols/svg-400/outlined/picture_as_pdf.svg?react";
import PinIcon from "@material-symbols/svg-400/outlined/location_on.svg?react";
import { HomeIndicator, NavBar, StatusBar } from "../../ios";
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
import {
  AMBIENT,
  APPROACH,
  DRIVER,
  DUR,
  HISTORY,
  PICKUP,
  PLACED_MIN,
  PLACES,
  SIZES,
  WINDOWS,
  clock,
  dropMinute,
  km,
  kr,
  minuteFor,
  phaseProgress,
  pickMinute,
  poseAt,
  priceFor,
  sizeOf,
  vanFor,
  windowOf,
  type Order,
  type Phase,
  type Place,
  type Shipment,
  type SizeId,
  type WindowId,
} from "./data";
import "./styles.css";

/* ═════════════════════════════════ the store ══════════════════════════════
   One customer, one live shipment at a time. The shipment's phases are driven
   from here with kit timers, so the van keeps driving whichever screen is up. */

type TabId = "home" | "ship" | "account";
type Draft = { place: Place | null; size: SizeId; window: WindowId };
type Prefs = { onway: boolean; delivered: boolean; mail: boolean };

type Store = {
  tab: TabId;
  setTab: (t: TabId) => void;
  minute: number;
  draft: Draft;
  setDraft: (patch: Partial<Draft>) => void;
  startDraft: (place: Place | null) => void;
  order: Order | null;
  confirm: () => void;
  shipments: Shipment[];
  rate: (id: string, stars: number) => void;
  prefs: Prefs;
  togglePref: (k: keyof Prefs) => void;
};

const StoreContext = createContext<Store | null>(null);
const useStore = () => useContext(StoreContext)!;

function asShipment(o: Order, done = o.phase === "delivered", rating?: number): Shipment {
  const picked = done || o.phase === "toDrop" || o.phase === "atPickup";
  return {
    id: o.id,
    name: o.place.name,
    street: o.place.street,
    city: o.place.city,
    contact: o.place.contact,
    gps: o.place.gps,
    size: o.size,
    window: o.window,
    price: o.price,
    km: o.place.km,
    status: done ? "delivered" : o.phase === "scheduled" ? "scheduled" : "live",
    day: "I dag",
    placed: clock(o.t0, true),
    picked: picked ? clock(pickMinute(o) + 1, true) : undefined,
    delivered: done ? clock(dropMinute(o), true) : undefined,
    sig: 0,
    photo: 0,
    rating,
  };
}

function useStoreValue(): Store {
  const { after, play, notify } = useDemo();
  const [tab, setTab] = useState<TabId>("home");
  const [draft, setDraftState] = useState<Draft>({ place: null, size: "s", window: "today" });
  const [order, setOrder] = useState<Order | null>(null);
  const [archive, setArchive] = useState<Shipment[]>(HISTORY);
  const [ratings, setRatings] = useState<Record<string, number>>({});
  const [minute, setMinute] = useState(PLACED_MIN);
  const [prefs, setPrefs] = useState<Prefs>({ onway: true, delivered: true, mail: false });

  const live = useRef<{
    id: string | null;
    n: number;
    order: Order | null;
    draft: Draft;
    minute: number;
  }>({
    id: null,
    n: 48217,
    order: null,
    draft,
    minute,
  });
  live.current.order = order;
  live.current.draft = draft;
  live.current.minute = minute;

  // The clock in the status bar follows the shipment, never backwards.
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const o = live.current.order;
      if (!o) return;
      const m = minuteFor(o, performance.now());
      setMinute((prev) => Math.max(prev, m));
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const confirm = useCallback(() => {
    const d = live.current.draft;
    if (!d.place) return;
    const place = d.place;
    const prev = live.current.order;
    if (prev) setArchive((list) => [asShipment(prev, true, 5), ...list]);

    const id = `NK-${live.current.n++}`;
    live.current.id = id;
    const express = d.window === "express";
    setOrder({
      id,
      place,
      size: d.size,
      window: d.window,
      price: priceFor(d.size, d.window, place.km),
      phase: express ? "searching" : "scheduled",
      phaseAt: performance.now(),
      t0: live.current.minute,
    });
    if (!express) return;

    const go = (phase: Phase) =>
      setOrder((o) => (o && o.id === id ? { ...o, phase, phaseAt: performance.now() } : o));
    const mine = () => live.current.id === id;

    after(DUR.searching, () => {
      if (!mine()) return;
      go("toPickup");
      play("pop");
      after(DUR.toPickup, () => {
        if (!mine()) return;
        go("atPickup");
        play("door");
        after(DUR.atPickup, () => {
          if (!mine()) return;
          go("toDrop");
          after(DUR.toDrop, () => {
            if (!mine()) return;
            go("delivered");
            play("success");
            notify({
              title: "Pakken er leveret",
              body: `${place.contact} har kvitteret på ${place.street}.`,
            });
          });
        });
      });
    });
  }, [after, notify, play]);

  const shipments = useMemo(() => {
    const list = order ? [asShipment(order), ...archive] : archive;
    return list.map((s) => (ratings[s.id] ? { ...s, rating: ratings[s.id] } : s));
  }, [archive, order, ratings]);

  return {
    tab,
    setTab,
    minute,
    draft,
    setDraft: useCallback((patch) => setDraftState((d) => ({ ...d, ...patch })), []),
    startDraft: useCallback((place) => setDraftState({ place, size: "s", window: "today" }), []),
    order,
    confirm,
    shipments,
    rate: useCallback((id, stars) => setRatings((r) => ({ ...r, [id]: stars })), []),
    prefs,
    togglePref: useCallback((k) => setPrefs((p) => ({ ...p, [k]: !p[k] })), []),
  };
}

/* ═════════════════════════════════ small parts ════════════════════════════ */

const Wordmark = () => (
  <span className="nk-word">
    <svg viewBox="0 0 22 22" aria-hidden="true">
      <rect width="22" height="22" rx="6" fill="currentColor" />
      <path
        d="M6.500 15.500v-9l9 9v-9"
        fill="none"
        stroke="#fff"
        strokeWidth="2.400"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
    nordkaj
  </span>
);

/** A drawn parcel; `scale` is the size option it stands for. */
function Parcel({ scale, flat = false }: { scale: number; flat?: boolean }) {
  return (
    <svg className="nk-parcel" viewBox="0 0 56 56" aria-hidden="true">
      <g transform={`translate(28 46) scale(${scale}) translate(-28 -46)`}>
        {flat ? (
          <>
            <path d="M28 30 52 40 28 50 4 40Z" fill="#e9c9a0" />
            <path d="M4 40 28 50v4L4 44Z" fill="#c99e6d" />
            <path d="M52 40 28 50v4l24-10Z" fill="#b48755" />
            <path d="M16 35 40 45" stroke="#1f5eff" strokeWidth="3" />
          </>
        ) : (
          <>
            <path d="M28 8 50 18 28 28 6 18Z" fill="#ecd0aa" />
            <path d="M6 18 28 28v24L6 42Z" fill="#cfa675" />
            <path d="M50 18 28 28v24l22-10Z" fill="#b98c5a" />
            <path d="M17 13 39 23v9" fill="none" stroke="#1f5eff" strokeWidth="3.400" />
            <path d="M10 33.500l8 3.600v5l-8-3.600Z" fill="#fff" opacity=".8" />
          </>
        )}
      </g>
    </svg>
  );
}

/** A number that rolls when it changes. */
const Roll = ({ value }: { value: ReactNode }) => (
  <span className="nk-roll" key={String(value)}>
    {value}
  </span>
);

const WINDOW_ICON = { express: BoltIcon, today: ClockIcon, evening: MoonIcon } as const;

function statusLine(o: Order, minute: number) {
  switch (o.phase) {
    case "searching":
      return "Finder en bil";
    case "toPickup":
      return `Henter om ${Math.max(1, pickMinute(o) - minute)} min`;
    case "atPickup":
      return "Pakken er hentet";
    case "toDrop":
      return `Leveres om ${Math.max(1, dropMinute(o) - minute)} min`;
    case "delivered":
      return `Leveret kl. ${clock(dropMinute(o), true)}`;
    case "scheduled":
      return o.window === "evening" ? "Leveres i aften 17–21" : "Hentes i dag 12–14";
  }
}

/* ═══════════════════════════════════ home ═════════════════════════════════ */

const HOME_VIEW: View = { cx: 452, cy: 628, scale: 0.84 };
const HOME_PAD: Insets = { top: 40, bottom: 30 };

function Home() {
  const nav = useNav();
  const s = useStore();
  const { order } = s;

  const frame = useCallback((): Frame => {
    const t = performance.now() / 1000;
    return {
      view: HOME_VIEW,
      vans: AMBIENT.map((loop, i) => poseAt(loop, (t * 24 + i * 211) % loop.len)),
    };
  }, []);

  const start = (place: Place | null) => {
    s.startDraft(place);
    nav.push("flow", { search: !place });
  };

  const progress = !order
    ? 0
    : order.phase === "delivered"
      ? 1
      : order.phase === "toDrop"
        ? 0.45 + 0.5 * (1 - (dropMinute(order) - s.minute) / order.place.mins)
        : order.phase === "atPickup"
          ? 0.45
          : order.phase === "toPickup"
            ? 0.06 + 0.36 * (1 - (pickMinute(order) - s.minute) / 12)
            : 0.04;

  return (
    <Scroll className="nk-home">
      <div className="nk-home__map">
        <CityMap frame={frame} pad={HOME_PAD} pickup={{ pt: PICKUP.pt, pulse: true }} vans={3} />
        <div className="nk-home__bar">
          <Wordmark />
          <Pressable
            tour="avatar"
            className="nk-avatar"
            onPress={() => s.setTab("account")}
            aria-label="Konto"
          >
            SH
          </Pressable>
        </div>
        <span className="nk-chip nk-home__near">
          <i />3 biler tæt på dig
        </span>
      </div>

      <div className="nk-home__body">
        <p className="nk-hello">Godmorgen, Clara</p>
        <h1 className="nk-h1">Hvad skal afsted?</h1>

        {order && (
          <Pressable
            tour="live-card"
            className="nk-live"
            data-phase={order.phase}
            onPress={() =>
              order.phase === "delivered"
                ? nav.push("pod", { id: order.id })
                : nav.push("flow", { track: true })
            }
          >
            <span className="nk-live__top">
              <span>
                <b>{statusLine(order, s.minute)}</b>
                <small>
                  {order.place.name} · {order.place.street}
                </small>
              </span>
              <ChevronIcon />
            </span>
            <span className="nk-live__bar">
              <i style={{ width: `${Math.round(progress * 100)}%` }} />
            </span>
          </Pressable>
        )}

        <div className="nk-composer">
          <div className="nk-stop">
            <i data-k="from" />
            <span>
              <small>Fra</small>
              <b>
                {PICKUP.name}, {PICKUP.street}
              </b>
            </span>
          </div>
          <Pressable
            tour="new-dest"
            className="nk-stop nk-stop--to"
            feedback="dim"
            onPress={() => start(null)}
          >
            <i data-k="to" />
            <span>
              <small>Til</small>
              <b>Hvor skal pakken hen?</b>
            </span>
            <SearchIcon />
          </Pressable>
        </div>

        <h2 className="nk-h2">Send igen</h2>
        <div className="nk-card nk-again">
          {PLACES.slice(0, 3).map((p) => (
            <Pressable
              key={p.id}
              tour={`again-${p.id}`}
              className="nk-again__row"
              feedback="dim"
              onPress={() => start(p)}
            >
              <span className="nk-mono">{p.name.replace(/[^A-ZÆØÅ]/g, "").slice(0, 2)}</span>
              <span className="nk-again__text">
                <b>{p.name}</b>
                <small>
                  {p.street}, {p.city}
                </small>
              </span>
              <em>{km(p.km)}</em>
            </Pressable>
          ))}
        </div>
      </div>
    </Scroll>
  );
}

/* ══════════════════════════ booking and live tracking ═════════════════════ */

const STAGE = [390, 844] as const;
const PAD_COMPOSE: Insets = { top: 100, bottom: 500 };
const PAD_TRACK: Insets = { top: 110, bottom: 292 };

const QUICK = ["Ring på ved receptionen", "Stil den ved bagindgangen", "Ring, når du er fremme"];

function Flow({ params }: { params?: { track?: boolean; search?: boolean } }) {
  const nav = useNav();
  const s = useStore();
  const { after, play } = useDemo();
  const [tracking, setTracking] = useState(Boolean(params?.track));
  const [search, setSearch] = useState(false);
  const [query, setQuery] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [overview, setOverview] = useState(false);
  const [chat, setChat] = useState(false);
  const [sent, setSent] = useState<string | null>(null);
  const [reply, setReply] = useState(false);
  const fill = useRef<HTMLElement>(null);

  useAfter(420, () => {
    if (params?.search) setSearch(true);
  });

  const order = tracking ? s.order : null;
  const place = order ? order.place : s.draft.place;
  const phase = order?.phase;

  const view = useRef({ order, place, overview });
  view.current = { order, place, overview };

  const frame = useCallback((): Frame => {
    const { order: o, place: p, overview: wide } = view.current;
    if (!o) {
      return {
        view: p
          ? fit(p.route.pts, STAGE, PAD_COMPOSE, 1.05, 34)
          : { cx: PICKUP.pt[0], cy: PICKUP.pt[1], scale: 1 },
        vans: [null],
      };
    }
    const now = performance.now();
    const { pose, travelled } = vanFor(o, now);
    const here = pose ? ([pose.x, pose.y] as const) : PICKUP.pt;
    let v: View;
    if (wide || o.phase === "scheduled") {
      v = fit([...o.place.route.pts, here], STAGE, PAD_TRACK, 1.05, 56);
    } else if (o.phase === "searching") {
      v = { cx: PICKUP.pt[0], cy: PICKUP.pt[1], scale: 1.08 };
    } else if (o.phase === "toPickup" || o.phase === "atPickup") {
      v = fit([here, PICKUP.pt], STAGE, PAD_TRACK, 1.12, 84);
    } else if (o.phase === "toDrop") {
      v = fit([here, o.place.pt], STAGE, PAD_TRACK, 1.12, 84);
    } else {
      v = { cx: o.place.pt[0], cy: o.place.pt[1], scale: 1.12 };
    }

    // The progress rail under the headline follows the van, not the phase.
    if (fill.current) {
      const p = phaseProgress(o, now);
      const f =
        o.phase === "toPickup"
          ? 0.5 * p
          : o.phase === "atPickup"
            ? 0.5
            : o.phase === "toDrop"
              ? 0.5 + 0.5 * p
              : o.phase === "delivered"
                ? 1
                : 0;
      fill.current.style.width = `${(f * 100).toFixed(1)}%`;
    }
    return { view: v, vans: [pose], travelled };
  }, []);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return PLACES;
    return PLACES.filter((p) => `${p.street} ${p.name} ${p.city}`.toLowerCase().includes(q));
  }, [query]);

  const openSearch = () => {
    setQuery("");
    setSearch(true);
  };

  const submit = () => {
    setBusy(true);
    after(1000, () => {
      s.confirm();
      setConfirming(false);
      setBusy(false);
      setTracking(true);
      play("pop");
    });
  };

  const send = (text: string) => {
    setSent(text);
    play("swoosh");
    after(1700, () => {
      setReply(true);
      play("pop");
    });
  };

  const price = place ? priceFor(s.draft.size, s.draft.window, place.km) : 0;
  const size = sizeOf(order?.size ?? s.draft.size);
  const win = windowOf(order?.window ?? s.draft.window);
  const picked = phase === "atPickup" || phase === "toDrop" || phase === "delivered";

  let eyebrow = "";
  let title = "";
  let sub = "";
  if (order) {
    title = statusLine(order, s.minute);
    switch (order.phase) {
      case "searching":
        eyebrow = order.id;
        sub = "Det tager som regel under et minut";
        break;
      case "toPickup":
        eyebrow = "Afhentning";
        sub = `${PICKUP.name} · ${PICKUP.street}`;
        break;
      case "atPickup":
        eyebrow = "Afhentet";
        sub = `Kl. ${clock(pickMinute(order) + 1, true)} · ${PICKUP.street}`;
        break;
      case "toDrop":
        eyebrow = "Undervejs";
        sub = `Fremme ca. ${clock(dropMinute(order), true)} · ${order.place.street}`;
        break;
      case "delivered":
        eyebrow = "Leveret";
        sub = `Modtaget af ${order.place.contact}`;
        break;
      case "scheduled":
        eyebrow = "Planlagt";
        sub = `${order.place.name} · ${order.place.street}`;
        break;
    }
  }

  return (
    <div className="nk-flow" data-tracking={tracking ? "true" : "false"}>
      <CityMap
        frame={frame}
        pad={tracking ? PAD_TRACK : PAD_COMPOSE}
        route={place?.route}
        approach={phase === "toPickup" || phase === "atPickup" ? APPROACH : null}
        pickup={{
          pt: PICKUP.pt,
          pulse: phase === "searching",
          label: picked ? undefined : PICKUP.name,
        }}
        drop={place ? { pt: place.pt, label: place.street } : null}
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
      {order && order.phase !== "scheduled" && order.phase !== "searching" && (
        <Pressable
          tour="recenter"
          className="nk-fab nk-fab--view"
          sound="tick"
          onPress={() => setOverview((v) => !v)}
          aria-label={overview ? "Følg bilen" : "Vis hele ruten"}
        >
          {overview ? <LocateIcon /> : <RouteIcon />}
        </Pressable>
      )}

      {/* ── compose ── */}
      <motion.div
        className="nk-panel"
        initial={false}
        animate={{ y: tracking ? "104%" : "0%" }}
        transition={{ type: "spring", stiffness: 260, damping: 32 }}
        inert={tracking}
      >
        <Scroll className="nk-panel__scroll">
          <h2 className="nk-panel__title">Ny afhentning</h2>
          <div className="nk-composer nk-composer--flat">
            <div className="nk-stop">
              <i data-k="from" />
              <span>
                <small>Fra</small>
                <b>
                  {PICKUP.name}, {PICKUP.street}
                </b>
              </span>
            </div>
            <Pressable
              tour="dest"
              className="nk-stop nk-stop--to"
              feedback="dim"
              onPress={openSearch}
            >
              <i data-k="to" />
              <span>
                <small>Til</small>
                <b data-empty={place ? "false" : "true"}>
                  {place ? `${place.name}, ${place.street}` : "Hvor skal pakken hen?"}
                </b>
              </span>
              {place ? <em>{km(place.km)}</em> : <SearchIcon />}
            </Pressable>
          </div>

          <h3 className="nk-h3">Størrelse</h3>
          <div className="nk-sizes">
            {SIZES.map((z) => (
              <Pressable
                key={z.id}
                tour={`size-${z.id}`}
                className="nk-size"
                sound="tick"
                data-on={z.id === s.draft.size ? "true" : "false"}
                onPress={() => s.setDraft({ size: z.id })}
              >
                <Parcel scale={z.scale} flat={z.id === "xs"} />
                <b>{z.name}</b>
                <small>{z.note}</small>
              </Pressable>
            ))}
          </div>

          <h3 className="nk-h3">Hvornår</h3>
          <div className="nk-wins">
            {WINDOWS.map((w) => {
              const Icon = WINDOW_ICON[w.id];
              const on = w.id === s.draft.window;
              return (
                <Pressable
                  key={w.id}
                  tour={`win-${w.id}`}
                  className="nk-win"
                  sound="tick"
                  data-on={on ? "true" : "false"}
                  onPress={() => s.setDraft({ window: w.id })}
                >
                  <span className="nk-win__icon">
                    <Icon />
                  </span>
                  <span className="nk-win__text">
                    <b>{w.name}</b>
                    <small>{w.note}</small>
                  </span>
                  <em>
                    {place ? (
                      <>
                        <Roll value={priceFor(s.draft.size, w.id, place.km)} /> kr
                      </>
                    ) : w.add > 0 ? (
                      `+${w.add} kr`
                    ) : w.add < 0 ? (
                      `−${-w.add} kr`
                    ) : (
                      ""
                    )}
                  </em>
                </Pressable>
              );
            })}
          </div>
        </Scroll>
        <div className="nk-panel__cta">
          <Pressable
            tour="continue"
            className="nk-btn"
            disabled={!place}
            onPress={() => setConfirming(true)}
          >
            {place ? (
              <>
                Fortsæt
                <span className="nk-btn__price">
                  <Roll value={price} /> kr
                </span>
              </>
            ) : (
              "Vælg en modtager"
            )}
          </Pressable>
        </div>
      </motion.div>

      {/* ── tracking ── */}
      <motion.div
        className="nk-track"
        initial={false}
        animate={{ y: tracking ? "0%" : "110%" }}
        transition={{ type: "spring", stiffness: 240, damping: 30, delay: tracking ? 0.12 : 0 }}
        inert={!tracking}
      >
        {order && (
          <>
            <div className="nk-track__head" key={order.phase}>
              <p className="nk-eyebrow" data-phase={order.phase}>
                {eyebrow}
              </p>
              <h2>{title}</h2>
              <p className="nk-track__sub">{sub}</p>
            </div>

            {order.phase !== "scheduled" && (
              <div className="nk-rail" data-phase={order.phase}>
                <span className="nk-rail__line">
                  <i ref={fill} />
                </span>
                <span className="nk-rail__stops">
                  <span data-on="true">
                    <i />
                    <b>Bestilt</b>
                    <small>{clock(order.t0, true)}</small>
                  </span>
                  <span data-on={picked ? "true" : "false"}>
                    <i />
                    <b>Hentet</b>
                    <small>{picked ? clock(pickMinute(order) + 1, true) : " "}</small>
                  </span>
                  <span data-on={phase === "delivered" ? "true" : "false"}>
                    <i />
                    <b>Leveret</b>
                    <small>
                      {phase === "delivered"
                        ? clock(dropMinute(order), true)
                        : picked
                          ? `ca. ${clock(dropMinute(order), true)}`
                          : " "}
                    </small>
                  </span>
                </span>
              </div>
            )}

            {order.phase === "searching" && (
              <div className="nk-driver nk-driver--ghost">
                <i />
                <span>
                  <b />
                  <small />
                </span>
              </div>
            )}

            {order.phase !== "searching" && order.phase !== "scheduled" && (
              <div className="nk-driver">
                <span className="nk-driver__face">MR</span>
                <span className="nk-driver__text">
                  <b>{DRIVER.name}</b>
                  <small>
                    {DRIVER.van} · <span className="nk-plate">{DRIVER.plate}</span>
                  </small>
                </span>
                {order.phase === "delivered" ? (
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
            )}

            {order.phase === "scheduled" && (
              <div className="nk-plan">
                <span>
                  <small>Pakke</small>
                  <b>{size.name}</b>
                </span>
                <span>
                  <small>Tidsvindue</small>
                  <b>{win.name}</b>
                </span>
                <span>
                  <small>Pris</small>
                  <b>{order.price} kr</b>
                </span>
              </div>
            )}

            {order.phase === "delivered" && (
              <Pressable
                tour="pod-open"
                className="nk-btn nk-btn--in"
                onPress={() => nav.push("pod", { id: order.id })}
              >
                Se leveringsbevis
              </Pressable>
            )}
            {order.phase === "scheduled" && (
              <Pressable tour="plan-done" className="nk-btn nk-btn--in" onPress={nav.popToRoot}>
                Færdig
              </Pressable>
            )}
          </>
        )}
      </motion.div>
      <HomeIndicator />

      {/* ── recipient search ── */}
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
            placeholder="Navn eller adresse"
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
        <p className="nk-cap">{query ? "Forslag" : "Seneste modtagere"}</p>
        <Scroll className="nk-results">
          {matches.map((p) => (
            <Pressable
              key={p.id}
              tour={`place-${p.id}`}
              className="nk-result"
              feedback="dim"
              onPress={() => {
                s.setDraft({ place: p });
                setSearch(false);
              }}
            >
              <span className="nk-result__pin">
                <PinIcon />
              </span>
              <span className="nk-result__text">
                <b>{p.street}</b>
                <small>
                  {p.name} · {p.city}
                </small>
              </span>
              <em>{km(p.km)}</em>
            </Pressable>
          ))}
          {!matches.length && <p className="nk-none">Ingen adresser matcher “{query.trim()}”</p>}
        </Scroll>
      </Sheet>

      {/* ── confirm ── */}
      <Sheet open={confirming} onClose={() => !busy && setConfirming(false)} className="nk-sheet">
        {place && (
          <div className="nk-confirm">
            <h3>Bekræft afhentning</h3>
            <div className="nk-confirm__route">
              <span>
                <i data-k="from" />
                <b>{PICKUP.street}</b>
                <small>{PICKUP.name}</small>
              </span>
              <span>
                <i data-k="to" />
                <b>{place.street}</b>
                <small>{place.name}</small>
              </span>
            </div>
            <dl className="nk-lines">
              <div>
                <dt>Pakke</dt>
                <dd>
                  {size.name} · {size.note.toLowerCase()}
                </dd>
              </div>
              <div>
                <dt>Afhentning</dt>
                <dd>
                  {win.name} · {win.note.toLowerCase()}
                </dd>
              </div>
              <div>
                <dt>Betaling</dt>
                <dd>Månedlig faktura</dd>
              </div>
            </dl>
            <dl className="nk-lines nk-lines--sum">
              <div>
                <dt>Fragt, {km(place.km)}</dt>
                <dd>{kr(price)} kr</dd>
              </div>
              <div>
                <dt>Moms 25 %</dt>
                <dd>{kr(price * 0.25)} kr</dd>
              </div>
              <div className="nk-lines__total">
                <dt>I alt</dt>
                <dd>{kr(price * 1.25)} kr</dd>
              </div>
            </dl>
            <Pressable
              tour="confirm"
              className="nk-btn nk-btn--in"
              disabled={busy}
              onPress={submit}
            >
              {busy ? <i className="nk-spin" /> : "Bestil afhentning"}
            </Pressable>
          </div>
        )}
      </Sheet>

      {/* ── message the driver ── */}
      <Sheet open={chat} onClose={() => setChat(false)} className="nk-sheet">
        <div className="nk-chat">
          <div className="nk-sheet__head">
            <h3>Besked til {DRIVER.first}</h3>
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
                <p>Det er noteret, jeg klarer det.</p>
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

/* ═════════════════════════════ proof of delivery ══════════════════════════ */

const SIGNATURES = [
  "M22 66c4-30 16-46 24-40 9 7-4 46-16 50-12 3-6-18 12-24 12-4 16 4 15 12-1 7 6 8 12-2 4-7 9-8 9 0 0 7 5 8 10 0 4-7 9-7 9 0s5 7 10-1M132 22c-4 24-6 44-3 58M130 52c12-8 24-8 27-26 1 20-4 38 1 50 6-12 12-22 20-20 9 2 0 18 10 16 12-3 10-44 16-50 3 18-5 44 6 46 12 2 24-14 50-22M30 94c70-10 150-10 226-18",
  "M18 60c10-22 30-40 36-30 6 12-20 40-28 44-8 3 2-24 24-28 14-2 10 16 20 14s10-18 20-16c8 2-2 18 8 16 12-2 14-36 22-40 2 16-8 40 4 42 14 2 18-26 30-24 10 2-6 24 8 22 16-2 30-20 60-30M40 92c60-12 120-14 200-10",
  "M24 30c2 22 0 40 2 54M24 56c14-12 30-14 34-34 0 22-2 44 2 58M76 50c-10 4-12 22-2 24 12 2 14-22 4-24M96 48c-2 12 0 20 2 26 4-14 10-26 18-24M124 80c2-28 6-50 12-56M150 48c-12 2-14 26-2 26 14 0 14-28 4-26 8 6 14 8 24 2M190 26c-4 22-4 40 0 54 8-16 18-28 32-30M36 98c50-8 110-8 180-14",
];

const SHARE = [
  { id: "link", label: "Kopiér link", icon: LinkIcon, done: "Link kopieret" },
  { id: "mail", label: "Send på e-mail", icon: MailIcon, done: "Sendt til clara@studiohavn.dk" },
  { id: "pdf", label: "Gem som PDF", icon: PdfIcon, done: "PDF gemt i Filer" },
] as const;

function Pod({ params }: { params: { id: string } }) {
  const nav = useNav();
  const s = useStore();
  const { after, play } = useDemo();
  const [share, setShare] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const item = s.shipments.find((x) => x.id === params.id);

  useAfter(650, () => play("pen", { volume: 0.55 }));

  if (!item) return null;
  const stars = item.rating ?? 0;

  const shared = (text: string) => {
    setShare(false);
    after(320, () => {
      setToast(text);
      play("pop");
      after(2200, () => setToast(null));
    });
  };

  return (
    <div className="nk-pod">
      <div className="nk-pod__nav">
        <NavBar
          title="Leveringsbevis"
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
              <em>Underskrift</em>
            </p>
          </div>
        </div>

        <div className="nk-card nk-rate">
          <p>
            <b>Hvordan gik leveringen?</b>
            <small>
              {stars ? `Tak. ${DRIVER.first} får din vurdering.` : `${DRIVER.name} kørte for dig`}
            </small>
          </p>
          <div className="nk-stars">
            {[1, 2, 3, 4, 5].map((n) => (
              <Pressable
                key={n}
                tour={`star-${n}`}
                className="nk-star"
                sound="tick"
                data-on={n <= stars ? "true" : "false"}
                style={{ transitionDelay: `${(n - 1) * 45}ms` }}
                onPress={() => s.rate(item.id, n)}
                aria-label={`${n} stjerner`}
              >
                <StarIcon />
              </Pressable>
            ))}
          </div>
        </div>

        <div className="nk-card nk-timeline">
          <div>
            <i />
            <span>
              <b>Bestilt</b>
              <small>{PICKUP.name}</small>
            </span>
            <em>{item.placed}</em>
          </div>
          <div>
            <i />
            <span>
              <b>Hentet</b>
              <small>
                {PICKUP.street}, {PICKUP.city}
              </small>
            </span>
            <em>{item.picked}</em>
          </div>
          <div>
            <i />
            <span>
              <b>Leveret</b>
              <small>
                {item.street}, {item.city}
              </small>
            </span>
            <em>{item.delivered}</em>
          </div>
        </div>

        <dl className="nk-card nk-lines nk-lines--card">
          <div>
            <dt>Forsendelse</dt>
            <dd>{item.id}</dd>
          </div>
          <div>
            <dt>Pakke</dt>
            <dd>{sizeOf(item.size).name}</dd>
          </div>
          <div>
            <dt>Distance</dt>
            <dd>{km(item.km)}</dd>
          </div>
          <div>
            <dt>Pris ekskl. moms</dt>
            <dd>{kr(item.price)} kr</dd>
          </div>
        </dl>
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
            <h3>Del leveringsbevis</h3>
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

  const list = s.shipments.filter((x) =>
    filter === "all"
      ? true
      : filter === "done"
        ? x.status === "delivered"
        : x.status !== "delivered",
  );
  const days = [...new Set(list.map((x) => x.day))];
  const extra = s.shipments.length - HISTORY.length;
  const spend = s.shipments.slice(0, extra).reduce((sum, x) => sum + x.price, 0);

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
                <Roll value={22 + extra} /> forsendelser
              </b>
            </span>
            <span>
              <small>Fragt ekskl. moms</small>
              <b>
                <Roll value={(2085 + spend).toLocaleString("da-DK")} /> kr
              </b>
            </span>
            <span className="nk-month__bars" aria-hidden="true">
              {WEEKS.map((h, i) => (
                <i
                  key={i}
                  style={{ height: `${(i === 3 ? Math.min(1, h + extra * 0.05) : h) * 100}%` }}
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
                    onPress={() =>
                      x.status === "delivered"
                        ? nav.push("pod", { id: x.id })
                        : nav.push("flow", { track: true })
                    }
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
                        {x.street} · {sizeOf(x.size).name}
                      </small>
                    </span>
                    <span className="nk-item__meta">
                      <b>
                        {x.status === "delivered"
                          ? x.delivered
                          : x.status === "live" && s.order
                            ? statusLine(s.order, s.minute).replace(/^(Henter|Leveres) om /, "")
                            : "Planlagt"}
                      </b>
                      <small>{x.price} kr</small>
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
            <small>Aktive afhentninger dukker op her.</small>
          </div>
        )}
      </Scroll>
    </>
  );
}

/* ═════════════════════════════════ account ════════════════════════════════ */

const PREFS = [
  { id: "onway", label: "Bilen er på vej" },
  { id: "delivered", label: "Pakken er leveret" },
  { id: "mail", label: "Leveringsbevis på e-mail" },
] as const;

function Account() {
  const s = useStore();
  return (
    <>
      <NavBar title="Konto" />
      <Scroll className="nk-acc">
        <div className="nk-card nk-firm">
          <span className="nk-mono nk-mono--lg">SH</span>
          <span>
            <b>Studio Havn ApS</b>
            <small>Clara Winther · CVR 41 20 77 13</small>
          </span>
        </div>

        <h3 className="nk-day">Afhentning</h3>
        <dl className="nk-card nk-lines nk-lines--card">
          <div>
            <dt>Adresse</dt>
            <dd>
              {PICKUP.street}, {PICKUP.city}
            </dd>
          </div>
          <div>
            <dt>Betaling</dt>
            <dd>Månedlig faktura</dd>
          </div>
          <div>
            <dt>Faktura sendes til</dt>
            <dd>bogholderi@studiohavn.dk</dd>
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
      </Scroll>
    </>
  );
}

/* ═══════════════════════════════════ app ══════════════════════════════════ */

function Main() {
  const s = useStore();
  const live = s.order && s.order.phase !== "delivered" ? 1 : 0;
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
          { id: "home", label: "Send", icon: HomeIcon },
          { id: "ship", label: "Forsendelser", icon: BoxIcon, badge: live },
          { id: "account", label: "Konto", icon: PersonIcon },
        ]}
      />
      <HomeIndicator />
    </>
  );
}

function App() {
  const store = useStoreValue();
  return (
    <StoreContext.Provider value={store}>
      <div className="nk-sb">
        <StatusBar time={clock(store.minute)} />
      </div>
      <Stack initial="main" screens={{ main: Main, flow: Flow, pod: Pod }} />
    </StoreContext.Provider>
  );
}

const tour: TourStep[] = [
  { do: "chapter", id: "book" },
  { do: "wait", ms: 1700 },
  { do: "tap", target: "new-dest" },
  { do: "waitFor", target: "address" },
  { do: "wait", ms: 500 },
  { do: "type", target: "address", text: "Skans" },
  { do: "wait", ms: 550 },
  { do: "tap", target: "place-skansevej" },
  { do: "wait", ms: 1900 },
  { do: "tap", target: "size-m" },
  { do: "wait", ms: 600 },

  { do: "chapter", id: "price" },
  { do: "tap", target: "win-express" },
  { do: "wait", ms: 1200 },
  { do: "tap", target: "continue" },
  { do: "wait", ms: 1500 },

  { do: "chapter", id: "track" },
  { do: "tap", target: "confirm" },
  { do: "waitFor", target: "pod-open", timeout: 40000 },

  { do: "chapter", id: "delivered" },
  { do: "wait", ms: 3800 },
  { do: "tap", target: "pod-open" },
  { do: "wait", ms: 3600 },
  { do: "tap", target: "star-5" },
  { do: "wait", ms: 1500 },

  { do: "chapter", id: "history" },
  { do: "tap", target: "pod-done" },
  { do: "wait", ms: 650 },
  { do: "tap", target: "tab-ship" },
  { do: "wait", ms: 5000 },
];

export const demo: DemoModule = {
  App,
  tour,
  sounds: {
    door: "/apps/nordkaj/sfx/door.mp3",
    pen: "/apps/nordkaj/sfx/pen.mp3",
  },
};
