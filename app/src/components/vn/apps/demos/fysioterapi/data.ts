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
    name: "Udadrotation med elastik",
    sets: 2,
    reps: 6,
    cue: "Albuen ind til siden. Drej underarmen roligt ud.",
    tempo: ["Drej ud", "Rolig tilbage"],
    steps: [
      "Hold elastikken med begge hænder og albuerne i 90 grader.",
      "Hold albuen ind til kroppen, og drej underarmen udad.",
      "Før langsomt tilbage. Elastikken må ikke trække dig.",
    ],
    note: "Stop, hvis smerten kommer over 5. Så tager vi det på mandag.",
    minutes: 4,
    image: `${ASSET}/ex-elastik.jpg`,
    video: `${ASSET}/ex-elastik.mp4`,
  },
];

export const DONE_AT_START = ["pendul", "vaeg", "klem"];

export const THERAPIST = {
  name: "Mette Kjær",
  first: "Mette",
  role: "Fysioterapeut",
  image: `${ASSET}/mette.jpg`,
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
    label: offset === 0 ? "i dag" : offset === 1 ? "i morgen" : DAY_LONG[w],
  };
}

/** Days until the next Monday (1..7), for the standing appointment. */
export const nextMonday = () => {
  const w = new Date().getDay();
  return ((8 - w) % 7) || 7;
};

/* ─────────────────────────────── classes ───────────────────────────────── */

export type ClassKind = {
  id: string;
  name: string;
  blurb: string;
  coach: string;
  room: string;
  minutes: number;
  image: string;
};

const KINDS: Record<string, ClassKind> = {
  skulder: {
    id: "skulder",
    name: "Skulderhold",
    blurb: "Styrke og bevægelighed for skulder og nakke. Små hold med plads til den enkelte.",
    coach: "Mette Kjær",
    room: "Sal 2",
    minutes: 50,
    image: `${ASSET}/class-skulder.jpg`,
  },
  ryg: {
    id: "ryg",
    name: "Rygtræning",
    blurb: "Stabilitet og styrke for ryg og mave, tilpasset dit niveau.",
    coach: "Jonas Bak",
    room: "Sal 1",
    minutes: 55,
    image: `${ASSET}/class-ryg.jpg`,
  },
  balance: {
    id: "balance",
    name: "Balance og styrke",
    blurb: "Rolig træning med fokus på balance, ben og tryghed i hverdagen.",
    coach: "Anne Holm",
    room: "Sal 2",
    minutes: 45,
    image: `${ASSET}/class-balance.jpg`,
  },
  pilates: {
    id: "pilates",
    name: "Pilates på måtte",
    blurb: "Kontrolleret træning af kroppens dybe muskler i roligt tempo.",
    coach: "Anne Holm",
    room: "Sal 1",
    minutes: 50,
    image: `${ASSET}/class-pilates.jpg`,
  },
};

export type ClassSlot = {
  id: string;
  kind: ClassKind;
  offset: number;
  time: string;
  /** 0 means full. */
  spots: number;
  size: number;
};

const slot = (offset: number, kind: string, time: string, spots: number, size = 10): ClassSlot => ({
  id: `${offset}-${kind}`,
  kind: KINDS[kind],
  offset,
  time,
  spots,
  size,
});

/** Seven days of classes from today. The same pattern whatever the weekday. */
export const SCHEDULE: ClassSlot[] = [
  slot(0, "balance", "10:00", 0),
  slot(0, "ryg", "17:15", 5),
  slot(1, "pilates", "09:30", 4),
  slot(1, "ryg", "16:00", 0),
  slot(2, "balance", "10:00", 6),
  slot(2, "skulder", "16:30", 3, 8),
  slot(2, "pilates", "18:00", 7),
  slot(3, "ryg", "07:30", 8),
  slot(3, "balance", "10:00", 2),
  slot(4, "skulder", "09:00", 5, 8),
  slot(4, "pilates", "16:30", 0),
  slot(5, "ryg", "09:00", 6),
  slot(6, "pilates", "10:00", 9),
];

/* ─────────────────────────────── progress ──────────────────────────────── */

export const WEEKS_TOTAL = 8;
export const WEEK_NOW = 4;
/** Weekly check-in average, weeks 1..3. Week 4 is today's check-in. */
export const PAIN_HISTORY = [6, 5, 4];
export const PAIN_DEFAULT = 3;
/** Arm lift in degrees, measured in the clinic. */
export const MOBILITY = [95, 112, 128, 142];
export const MOBILITY_GOAL = 170;
