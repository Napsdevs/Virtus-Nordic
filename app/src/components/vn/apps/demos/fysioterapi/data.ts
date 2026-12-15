/** Content for the Aalborg Fysioterapi demo. Everything a backend would send. */

export const ASSET = "/apps/fysioterapi";

export type Exercise = {
  id: string;
  name: string;
  sets: number;
  reps: number;
  /** One short cue shown under the title while training. */
  cue: string;
  /** Out / back words for the tempo line. */
  tempo: [string, string];
  steps: string[];
  note: string;
  minutes: number;
  image: string;
  video?: string;
};

export const EXERCISES: Exercise[] = [
  {
    id: "pendul",
    name: "Pendulsving",
    sets: 2,
    reps: 10,
    cue: "Lad armen hænge tungt og sving i små cirkler.",
    tempo: ["Sving ud", "Og tilbage"],
    steps: [
      "Støt den raske hånd på et bord og læn dig let frem.",
      "Lad den anden arm hænge helt afslappet.",
      "Sving armen i små, rolige cirkler.",
    ],
    note: "Skulderen skal føles løs. Ingen kraft i armen.",
    minutes: 2,
    image: `${ASSET}/ex-pendul.jpg`,
  },
  {
    id: "vaeg",
    name: "Væg-glid",
    sets: 2,
    reps: 10,
    cue: "Lad underarmene glide op ad væggen.",
    tempo: ["Glid op", "Rolig ned"],
    steps: [
      "Stil dig med ansigtet mod væggen og underarmene mod den.",
      "Lad armene glide opad, så langt det er behageligt.",
      "Sænk roligt tilbage til start.",
    ],
    note: "Hold skuldrene nede fra ørerne hele vejen.",
    minutes: 3,
    image: `${ASSET}/ex-vaeg.jpg`,
  },
  {
    id: "klem",
    name: "Skulderblad-klem",
    sets: 2,
    reps: 8,
    cue: "Saml skulderbladene, og hold et øjeblik.",
    tempo: ["Saml", "Slip roligt"],
    steps: [
      "Sid eller stå med ret ryg og armene langs siden.",
      "Træk skulderbladene ind mod hinanden.",
      "Hold i to sekunder, og slip roligt.",
    ],
    note: "Tænk på at gøre nakken lang.",
    minutes: 3,
    image: `${ASSET}/ex-klem.jpg`,
  },
  {
    id: "elastik",
    name: "Pull-apart med elastik",
    sets: 2,
    reps: 6,
    cue: "Stræk armene frem, og træk elastikken roligt fra hinanden.",
    tempo: ["Træk ud", "Rolig tilbage"],
    steps: [
      "Hold elastikken med begge hænder og strakte arme foran brystet.",
      "Træk hænderne fra hinanden, og saml skulderbladene.",
      "Før langsomt tilbage. Elastikken må ikke trække dig.",
    ],
    note: "Stop, hvis smerten kommer over 5. Så ser vi på det næste gang.",
    minutes: 4,
    image: `${ASSET}/ex-elastik.jpg`,
    video: `${ASSET}/ex-elastik.mp4`,
  },
];

export const DONE_AT_START = ["pendul", "vaeg", "klem"];

/** As published on aalborgfysioterapi.dk. Sources in the pitch research note. */
export const CLINIC = {
  name: "Aalborg Fysioterapi",
  line: "Træningscenter • Idrætsklinik • Specialistteam",
  address: "Grønlands Torv 24",
  city: "9210 Aalborg SØ",
  phone: "98 14 33 33",
  hours: [
    ["Mandag til torsdag", "07.00 – 18.00"],
    ["Fredag", "07.00 – 16.00"],
  ],
  parking: "Gratis parkering i 2 timer på pladserne ved torvet. Husk P-skive.",
  bring: "Husk et lagen eller et stort håndklæde.",
  cancel: "Afbud senest kl. 07.00 samme dag.",
};

/** The patient's own physiotherapist. A made-up name that is not on the
 *  clinic's staff page: invented messages and notes never stand under a real
 *  person's name. Shown as an initial, never a portrait. */
export const THERAPIST = {
  name: "Jakob",
  first: "Jakob",
  role: "Fysioterapeut",
  initial: "J",
};

/* ─────────────────────────────── dates ─────────────────────────────────── */

const DAY_SHORT = ["søn", "man", "tirs", "ons", "tors", "fre", "lør"];
const DAY_LONG = ["søndag", "mandag", "tirsdag", "onsdag", "torsdag", "fredag", "lørdag"];
const MONTH = [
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

export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function day(offset: number) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  const w = d.getDay();
  return {
    short: DAY_SHORT[w],
    long: DAY_LONG[w],
    letter: DAY_LONG[w].charAt(0).toUpperCase(),
    date: d.getDate(),
    month: MONTH[d.getMonth()],
    weekday: w,
    label: offset === 0 ? "i dag" : offset === 1 ? "i morgen" : DAY_LONG[w],
  };
}

/** Days until the next Monday (1..7), for the standing appointment. */
export const nextMonday = () => {
  const w = new Date().getDay();
  return (8 - w) % 7 || 7;
};

/* ─────────────────────────────── classes ─────────────────────────────────
   The clinic's own weekly plan (holdoversigt, December 2026): names, times,
   rooms and instructors as printed. Places left are illustrative. */

export type ClassKind = {
  id: string;
  name: string;
  blurb: string;
  minutes: number;
  /** Largest group, as published (6 to 10; Reformer 6). */
  size: number;
  image: string;
};

const kind = (id: string, name: string, blurb: string, image: string, minutes = 60, size = 10) => ({
  id,
  name,
  blurb,
  minutes,
  size,
  image: `${ASSET}/class-${image}.jpg`,
});

const KINDS: Record<string, ClassKind> = {
  reformer: kind(
    "reformer",
    "Reformer Pilates",
    "Træning på reformer i små hold med højst 6 deltagere.",
    "reformer",
    60,
    6,
  ),
  ryg: kind("ryg", "Ryghold", "Styrke, stabilitet og bevægelighed for ryggen.", "ryg"),
  puls: kind("puls", "Puls & Styrke", "Kredsløb og styrke for hele kroppen.", "puls"),
  trx: kind("trx", "TRX Styrke & Core", "Styrke og core i stropper med din egen kropsvægt.", "trx"),
  yoga: kind("yoga", "Blid Yoga & Afspænding", "Rolige stræk, vejrtrækning og afspænding.", "yoga"),
  bassin: kind("bassin", "Bassinhold", "Træning i varmtvandsbassin.", "bassin", 45, 8),
  styrke: kind(
    "styrke",
    "Styrketræningshold",
    "Styrketræning i træningssalen efter dit eget program.",
    "styrke",
  ),
  kvinder: kind(
    "kvinder",
    "Styrketræning for Kvinder",
    "Styrketræning i træningssalen på hold kun for kvinder.",
    "styrke",
  ),
  basis: kind("basis", "FysioPilates Basis", "Forløb på 8 gange, én gang om ugen.", "pilates"),
  fortsaet: kind(
    "fortsaet",
    "FysioPilates Fortsætter",
    "Forløb på 8 gange, én gang om ugen.",
    "pilates",
  ),
  balance: kind(
    "balance",
    "Balance & Styrke Seniorer",
    "For dig med balanceproblemer, nedsat styrke eller gangbesvær.",
    "balance",
  ),
  efter: kind("efter", "Efterfødselstræning", "Træning for dig, der har født.", "bold"),
  gravid: kind("gravid", "Graviditetstræning", "Træning tilpasset graviditeten.", "bold"),
  parkinson: kind("parkinson", "Parkinson Hold", "Holdtræning for dig med Parkinson.", "balance"),
};

export type ClassSlot = {
  id: string;
  kind: ClassKind;
  /** 1 Monday .. 5 Friday. */
  weekday: number;
  /** As printed: "16.00". */
  time: string;
  room: string;
  coach: string;
  /** Booked with a klip; the rest are joined through the clinic. */
  klip: boolean;
  /** 0 means full. */
  spots: number;
};

const ROOMS: Record<string, string> = {
  T: "Træningssalen",
  "1": "Sal 1",
  "2": "Sal 2",
  "3": "Sal 3",
  L: "Lejbjergcentret",
};
const KLIP = ["reformer", "ryg", "puls", "trx", "yoga", "bassin"];

/** weekday | time | kind | room | instructor | places left */
const PLAN = `
1|09.00|styrke|T|Sisse|4
1|10.00|styrke|T|Niklas|2
1|10.15|bassin|L|Rikke|0
1|11.00|bassin|L|Rikke|0
1|11.00|styrke|T|Michella|5
1|11.00|efter|2|Caroline B.|3
1|12.00|styrke|T|Simon|6
1|13.00|styrke|T|Kasper|3
1|14.00|parkinson|2|Caroline L. / Rikke|4
1|15.00|styrke|T|Anders|5
1|16.00|reformer|2|Caroline L.|1
1|16.00|ryg|3|Anders|4
1|17.00|gravid|1|Thea|5
1|17.00|styrke|T|Michella|6
2|08.45|basis|2|Nina|2
2|09.00|styrke|T|Mark|3
2|10.00|styrke|T|Caroline B.|5
2|10.00|efter|2|Rikke|4
2|11.00|balance|1|Nina|3
2|11.00|styrke|T|Niklas|2
2|12.00|styrke|T|Niklas|6
2|13.00|styrke|T|Kasper|4
2|15.00|styrke|T|Maria|5
2|16.15|fortsaet|2|Nina|1
2|17.30|basis|2|Nina|3
3|08.30|reformer|2|Caroline L.|2
3|09.00|styrke|T|Sisse|4
3|10.00|styrke|T|Niklas|3
3|10.15|bassin|L|Sisse|1
3|11.00|bassin|L|Sisse|1
3|11.00|styrke|T|Simon|5
3|11.00|fortsaet|2|Nina|2
3|14.00|kvinder|T|Caroline B.|4
3|15.45|basis|2|Nina|3
3|16.00|styrke|T|Anders|6
3|16.00|gravid|3|Caroline B.|5
3|17.00|puls|3|Sisse|6
3|17.00|fortsaet|2|Nina|0
4|09.00|styrke|T|Mark|5
4|10.00|styrke|T|Caroline B.|3
4|11.00|styrke|T|Niklas|4
4|11.00|balance|1|Nina|2
4|12.00|styrke|T|Niklas|6
4|12.00|parkinson|2|Rikke / Kasper|3
4|13.00|efter|2|Thea|4
4|13.00|styrke|T|Kasper|5
4|14.15|bassin|L|Anders|1
4|15.00|bassin|L|Anders|1
4|15.00|styrke|T|Emil|4
4|16.00|reformer|2|Thea|2
4|16.00|styrke|T|Maria|6
4|16.00|ryg|3|Emil|5
4|17.00|trx|2|Maria|4
5|08.00|styrke|T|Caroline B.|5
5|09.00|styrke|T|Anders|4
5|10.00|styrke|T|Niklas|3
5|10.00|yoga|2|Thea|5
5|10.15|bassin|L|Anders|1
5|11.00|bassin|L|Anders|0
5|11.00|styrke|T|Michella|6
5|12.00|styrke|T|Simon|5
5|13.00|styrke|T|Kasper|4
5|14.00|kvinder|T|Caroline B.|3
5|15.00|kvinder|T|Caroline B.|5
`;

export const SCHEDULE: ClassSlot[] = PLAN.trim()
  .split("\n")
  .map((row) => {
    const [weekday, time, k, room, coach, spots] = row.split("|");
    return {
      id: `${weekday}-${time.replace(".", "")}-${k}`,
      kind: KINDS[k],
      weekday: Number(weekday),
      time,
      room: ROOMS[room],
      coach,
      klip: KLIP.includes(k),
      spots: Number(spots),
    };
  });

/** Klippekort, as published. */
export const KLIPPEKORT = [
  { id: "k1", klip: 1, price: 150, valid: "Gælder 1 måned" },
  { id: "k5", klip: 5, price: 535, valid: "Gælder 5 måneder" },
  { id: "k10", klip: 10, price: 965, valid: "Gælder 10 måneder" },
  { id: "k20", klip: 20, price: 1775, valid: "Gælder 20 måneder" },
];
export const KLIP_AT_START = 3;

/* ─────────────────────────────── progress ──────────────────────────────── */

export const WEEKS_TOTAL = 8;
export const WEEK_NOW = 4;
/** Weekly check-in average, weeks 1..3. Week 4 is today's check-in. */
export const PAIN_HISTORY = [6, 5, 4];
export const PAIN_DEFAULT = 3;
/** Arm lift in degrees, measured in the clinic. */
export const MOBILITY = [95, 112, 128, 142];
export const MOBILITY_GOAL = 170;
