import { PICKUP, PLACES, poseAt, type Pose } from "./data";

/**
 * The business this app is for, and the fictional customer using it.
 *
 * What the company publishes (services, hours, phone numbers, address, moving
 * rates, payment terms, the wording of its promises) is taken from its own
 * site. What it does not publish (freight prices, the customer, recipients,
 * shipment numbers) is a stand-in.
 */

export const FIRM = {
  name: "Nordjysk Transport",
  address: "Hjulmagervej 19, 9000 Aalborg",
  phone: "25 22 00 88",
  accounts: "20 85 93 85",
  mail: "info@nordjysktransport.dk",
  hours: "05.00–18.00",
};

/** The customer using the app. Fictional. */
export const SENDER = {
  name: "Limfjord Køkken & Bad",
  street: "Håndværkervej 12",
  city: "9000 Aalborg",
  contact: "Clara Winther",
};

export type Recipient = {
  id: string;
  name: string;
  street: string;
  zip: string;
  town: string;
  km: number;
  contact: string;
};

/** The customer's own recipients (fictional), in towns the company lists. */
export const RECIPIENTS: Recipient[] = [
  {
    id: "hjorring",
    name: "Byg & Bolig Vendsyssel",
    street: "Frederikshavnsvej 88",
    zip: "9800",
    town: "Hjørring",
    km: 52,
    contact: "Mette Krogh",
  },
  {
    id: "bronderslev",
    name: "Familien Lund",
    street: "Nørregade 23",
    zip: "9700",
    town: "Brønderslev",
    km: 27,
    contact: "Maja Lund",
  },
  {
    id: "frederikshavn",
    name: "Snedker Bach",
    street: "Søndergade 41",
    zip: "9900",
    town: "Frederikshavn",
    km: 64,
    contact: "Søren Bach",
  },
  {
    id: "hobro",
    name: "Fjordens Tømrerhandel",
    street: "Jernbanegade 17",
    zip: "9500",
    town: "Hobro",
    km: 50,
    contact: "Lars Dam",
  },
  {
    id: "thisted",
    name: "Thy Køkkenmontage",
    street: "Industrivej 9",
    zip: "7700",
    town: "Thisted",
    km: 92,
    contact: "Ole Madsen",
  },
];

export const GOODS = [
  { id: "styk", name: "Stykgods", one: "kolli", many: "kolli", base: 245 },
  { id: "halv", name: "Halv palle", one: "halv palle", many: "halve paller", base: 395 },
  { id: "hel", name: "Hel palle", one: "hel palle", many: "hele paller", base: 545 },
  { id: "tung", name: "Tungt kolli", one: "tungt kolli", many: "tunge kolli", base: 745 },
] as const;
export type GoodsId = (typeof GOODS)[number]["id"];
export const goodsOf = (id: GoodsId) => GOODS.find((g) => g.id === id)!;
export const goodsLine = (id: GoodsId, n: number) => {
  const g = goodsOf(id);
  return `${n} ${n === 1 ? g.one : g.many}`;
};

export const SPEEDS = [
  { id: "standard", name: "Standard", note: "Hentes i morgen, leveres torsdag", add: 0 },
  { id: "next", name: "Næste dag", note: "Hentes i dag, leveres i morgen", add: 95 },
] as const;
export type SpeedId = (typeof SPEEDS)[number]["id"];
export const speedOf = (id: SpeedId) => SPEEDS.find((w) => w.id === id)!;

/** A fixed price, excl. VAT with the oil surcharge included. The formula is a
 *  stand-in: the company quotes by zone, weight and number of kolli. */
export const priceFor = (
  goods: GoodsId,
  kolli: number,
  speed: SpeedId,
  twoMen: boolean,
  km: number,
) =>
  Math.round(
    (goodsOf(goods).base * (1 + 0.6 * (kolli - 1)) +
      Math.max(0, km - 20) * 3.2 +
      speedOf(speed).add +
      (twoMen || goods === "tung" ? 350 : 0)) /
      5,
  ) * 5;

/** Moving for businesses, per hour excl. VAT, as published. */
export const MOVERS = [806, 1119, 1433];

export const kr = (n: number) => n.toLocaleString("da-DK");
export const kr2 = (n: number) =>
  n.toLocaleString("da-DK", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const clock = (minute: number, pad = false) => {
  const h = Math.floor(minute / 60);
  const m = String(minute % 60).padStart(2, "0");
  return `${pad ? String(h).padStart(2, "0") : h}:${m}`;
};

/* ───────────────────────── today's live delivery ───────────────────────── */

export type LivePhase = "queued" | "toDrop" | "delivered";
export type Live = { phase: LivePhase; phaseAt: number };

export const LIVE_ROUTE = PLACES[0].route;
export const LIVE_END = PLACES[0].pt;
export const LIVE_START = PICKUP.pt;
export const LIVE_MS = 9000;
export const NOW_MIN = 9 * 60 + 41;
export const LIVE_MINS = 17;
export const DROP_MIN = NOW_MIN + LIVE_MINS;

const ease = (t: number) => t * t * (3 - 2 * t);
export const liveProgress = (l: Live, now: number) =>
  l.phase === "queued"
    ? 0
    : l.phase === "delivered"
      ? 1
      : Math.max(0, Math.min(1, (now - l.phaseAt) / LIVE_MS));

/** The clock the whole app shows. Time on the road is compressed. */
export const minuteFor = (l: Live, now: number) =>
  l.phase === "delivered"
    ? DROP_MIN
    : NOW_MIN + Math.floor(liveProgress(l, now) * (LIVE_MINS - 0.01));

export function vanFor(l: Live, now: number): { pose: Pose; travelled: number } {
  const d = LIVE_ROUTE.len * ease(liveProgress(l, now));
  return { pose: poseAt(LIVE_ROUTE, d), travelled: d };
}

/* ───────────────────────────── shipments list ──────────────────────────── */

export type Shipment = {
  id: string;
  name: string;
  street: string;
  city: string;
  contact: string;
  goods: string;
  price: number;
  km: number;
  status: "live" | "booked" | "delivered";
  day: string;
  /** Three-hour window the recipient was given. */
  window: string;
  placed: string;
  picked?: string;
  delivered?: string;
  gps: string;
  sig: number;
  photo: number;
};

export const LIVE_SHIPMENT: Shipment = {
  id: "NT-48203",
  name: "Familien Holm",
  street: "Skansevej 24",
  city: "9400 Nørresundby",
  contact: "Jonas Holm",
  goods: "2 hele paller",
  price: 1295,
  km: 6,
  status: "live",
  day: "I dag",
  window: "9–12",
  placed: "I går 11:20",
  picked: "I går 14:35",
  gps: "57.0612° N, 9.9248° Ø",
  sig: 0,
  photo: 0,
};

const past = (
  id: string,
  day: string,
  r: Recipient,
  goods: string,
  price: number,
  window: string,
  delivered: string,
  sig: number,
  photo: number,
): Shipment => ({
  id,
  day,
  name: r.name,
  street: r.street,
  city: `${r.zip} ${r.town}`,
  contact: r.contact,
  goods,
  price,
  km: r.km,
  status: "delivered",
  window,
  placed: "Dagen før 10:05",
  picked: "Dagen før 14:20",
  delivered,
  gps: "57.4562° N, 9.9823° Ø",
  sig,
  photo,
});

export const HISTORY: Shipment[] = [
  past("NT-48177", "I går", RECIPIENTS[0], "1 hel palle", 650, "12–15", "13:05", 1, 1),
  past("NT-48162", "I går", RECIPIENTS[1], "3 kolli", 560, "8–11", "09:48", 2, 2),
  past("NT-48102", "Fredag", RECIPIENTS[3], "2 halve paller", 730, "10–13", "10:52", 2, 1),
  past("NT-48054", "Torsdag", RECIPIENTS[2], "1 tungt kolli", 1235, "13–16", "14:14", 0, 2),
  past("NT-47981", "Onsdag", RECIPIENTS[4], "4 hele paller", 2305, "9–12", "11:36", 1, 0),
];
