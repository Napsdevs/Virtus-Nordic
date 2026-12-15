/**
 * The drawn city: geometry, places and routes for the map.
 *
 * The map is drawn, not fetched: a stylised Aalborg with the fjord through the
 * middle, in a coordinate space of roughly 800 x 1100 units (north up) with a
 * generous apron around it so the camera never finds an edge.
 */

export type Pt = readonly [number, number];
export type Pose = { x: number; y: number; a: number };
export type Measured = { pts: Pt[]; cum: number[]; len: number; d: string };

/* ───────────────────────────── path helpers ────────────────────────────── */

/** Replace every interior corner with a short arc so a van can turn it. */
export function roundCorners(pts: readonly Pt[], r = 12): Pt[] {
  if (pts.length < 3) return pts.map((p) => [p[0], p[1]] as const);
  const out: Pt[] = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const [px, py] = pts[i - 1];
    const [cx, cy] = pts[i];
    const [nx, ny] = pts[i + 1];
    const d1 = Math.hypot(cx - px, cy - py);
    const d2 = Math.hypot(nx - cx, ny - cy);
    const k = Math.min(r, d1 / 2, d2 / 2);
    const a: Pt = [cx + ((px - cx) / d1) * k, cy + ((py - cy) / d1) * k];
    const b: Pt = [cx + ((nx - cx) / d2) * k, cy + ((ny - cy) / d2) * k];
    for (let s = 0; s <= 6; s++) {
      const t = s / 6;
      const u = 1 - t;
      out.push([
        u * u * a[0] + 2 * u * t * cx + t * t * b[0],
        u * u * a[1] + 2 * u * t * cy + t * t * b[1],
      ]);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

export function measure(raw: readonly Pt[], r = 12): Measured {
  const pts = roundCorners(raw, r);
  const cum = [0];
  for (let i = 1; i < pts.length; i++) {
    cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  }
  const d = pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join("");
  return { pts, cum, len: cum[cum.length - 1], d };
}

export function poseAt(m: Measured, dist: number): Pose {
  const d = Math.max(0, Math.min(m.len, dist));
  let i = 1;
  while (i < m.cum.length - 1 && m.cum[i] < d) i++;
  const a = m.pts[i - 1];
  const b = m.pts[i];
  const seg = m.cum[i] - m.cum[i - 1] || 1;
  const t = (d - m.cum[i - 1]) / seg;
  return {
    x: a[0] + (b[0] - a[0]) * t,
    y: a[1] + (b[1] - a[1]) * t,
    a: Math.atan2(b[1] - a[1], b[0] - a[0]),
  };
}

const line = (pts: readonly Pt[]) => pts.map((p, i) => `${i ? "L" : "M"}${p[0]} ${p[1]}`).join("");

/* ───────────────────────────────── the city ────────────────────────────── */

export const MAP = { x: -220, y: -320, w: 1240, h: 1740 };

export const WATER =
  "M-240 458C-60 456 180 444 420 404S760 334 1040 318L1040 452C800 470 620 496 470 528S60 572-240 580Z";

type Road = { id: string; pts: Pt[]; w: number };

export const ROADS: Road[] = [
  // Aalborg, south of the fjord
  {
    id: "vesterbro",
    w: 13,
    pts: [
      [282, 1420],
      [296, 1100],
      [310, 860],
      [322, 656],
      [326, 572],
    ],
  },
  {
    id: "nyhavnsgade",
    w: 12,
    pts: [
      [326, 572],
      [400, 560],
      [470, 550],
      [580, 524],
      [700, 498],
      [1040, 466],
    ],
  },
  {
    id: "borgergade",
    w: 12,
    pts: [
      [-240, 680],
      [160, 664],
      [322, 656],
      [432, 646],
      [560, 632],
      [640, 622],
      [1040, 580],
    ],
  },
  {
    id: "osteraagade",
    w: 11,
    pts: [
      [470, 550],
      [452, 600],
      [432, 646],
    ],
  },
  {
    id: "boulevarden",
    w: 12,
    pts: [
      [432, 646],
      [438, 760],
      [444, 872],
    ],
  },
  {
    id: "jyllandsgade",
    w: 12,
    pts: [
      [308, 884],
      [444, 872],
      [600, 860],
      [650, 856],
      [1040, 830],
    ],
  },
  {
    id: "osterbro",
    w: 12,
    pts: [
      [596, 520],
      [640, 622],
      [650, 856],
      [662, 1100],
      [676, 1420],
    ],
  },
  {
    id: "kastetvej",
    w: 9,
    pts: [
      [-240, 602],
      [170, 588],
      [324, 604],
    ],
  },
  {
    id: "s1",
    w: 8,
    pts: [
      [160, 664],
      [150, 900],
      [132, 1420],
    ],
  },
  {
    id: "s2",
    w: 8,
    pts: [
      [-240, 1040],
      [140, 1012],
      [302, 1000],
      [450, 990],
      [656, 978],
      [1040, 950],
    ],
  },
  {
    id: "s3",
    w: 8,
    pts: [
      [560, 632],
      [570, 860],
      [578, 984],
    ],
  },
  {
    id: "s4",
    w: 8,
    pts: [
      [444, 872],
      [450, 990],
      [462, 1420],
    ],
  },
  {
    id: "s5",
    w: 8,
    pts: [
      [-240, 800],
      [154, 790],
      [314, 780],
    ],
  },
  {
    id: "s6",
    w: 8,
    pts: [
      [800, 604],
      [812, 848],
      [830, 1420],
    ],
  },
  {
    id: "s7",
    w: 8,
    pts: [
      [20, 596],
      [10, 1030],
    ],
  },
  {
    id: "s8",
    w: 8,
    pts: [
      [-240, 1240],
      [290, 1210],
      [668, 1190],
      [1040, 1170],
    ],
  },
  // Nørresundby, north of it
  {
    id: "nmain",
    w: 13,
    pts: [
      [348, 408],
      [362, 330],
      [372, 200],
      [384, -340],
    ],
  },
  {
    id: "skansevej",
    w: 12,
    pts: [
      [362, 330],
      [470, 300],
      [566, 268],
      [700, 250],
      [1040, 232],
    ],
  },
  {
    id: "lindholm",
    w: 9,
    pts: [
      [-240, 392],
      [180, 372],
      [355, 368],
    ],
  },
  {
    id: "n2",
    w: 8,
    pts: [
      [372, 200],
      [560, 170],
      [1040, 130],
    ],
  },
  {
    id: "n3",
    w: 8,
    pts: [
      [566, 268],
      [560, 170],
      [548, -340],
    ],
  },
  {
    id: "n4",
    w: 8,
    pts: [
      [-240, 236],
      [160, 220],
      [372, 200],
    ],
  },
  {
    id: "n5",
    w: 8,
    pts: [
      [180, 372],
      [160, 220],
      [140, -340],
    ],
  },
  {
    id: "n6",
    w: 8,
    pts: [
      [760, 246],
      [748, 150],
      [730, -340],
    ],
  },
  {
    id: "n7",
    w: 8,
    pts: [
      [-240, 40],
      [376, 20],
      [1040, -20],
    ],
  },
  {
    id: "n8",
    w: 8,
    pts: [
      [700, 250],
      [716, 340],
    ],
  },
].map((r) => ({ ...r, pts: r.pts as unknown as Pt[] }));

export const ROADS_MINOR_D = ROADS.filter((r) => r.w < 11)
  .map((r) => line(r.pts))
  .join("");
export const ROADS_MAJOR_D = ROADS.filter((r) => r.w >= 11)
  .map((r) => line(r.pts))
  .join("");

export const BRIDGE: Pt[] = [
  [326, 572],
  [348, 408],
];
export const BRIDGE_D = line(BRIDGE);
/** The railway and its own bridge, west of the road bridge. */
export const RAIL_D = "M96 1420C110 1100 190 900 176 700S150 520 170 440S210 100 196-340";

export const PARKS = [
  "M326 902L432 893L437 984L318 993Z",
  "M676 640L786 630L792 724L684 732Z",
  "M30 398L300 380L318 420L30 446Z",
  "M590 180L690 172L694 244L596 256Z",
  "M30 700L140 694L136 780L30 786Z",
];

/* City blocks: a seeded lattice per bank, rotated to that bank's street grid.
   Roads are drawn over it with a land-coloured casing, which is what carves
   the lattice into believable blocks. */
function mulberry(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function lattice(
  seed: number,
  box: [number, number, number, number],
  cell: [number, number],
  deg: number,
  pivot: Pt,
) {
  const rnd = mulberry(seed);
  const tints: string[] = ["", "", ""];
  const [x0, y0, x1, y1] = box;
  const [cw, ch] = cell;
  const gap = 9;
  const cos = Math.cos((deg * Math.PI) / 180);
  const sin = Math.sin((deg * Math.PI) / 180);
  const rot = (x: number, y: number) => {
    const dx = x - pivot[0];
    const dy = y - pivot[1];
    return `${(pivot[0] + dx * cos - dy * sin).toFixed(1)} ${(pivot[1] + dx * sin + dy * cos).toFixed(1)}`;
  };
  const rect = (x: number, y: number, w: number, h: number) =>
    `M${rot(x, y)}L${rot(x + w, y)}L${rot(x + w, y + h)}L${rot(x, y + h)}Z`;
  for (let y = y0; y < y1; y += ch) {
    for (let x = x0; x < x1; x += cw) {
      const roll = rnd();
      const tint = Math.floor(rnd() * 3);
      if (roll < 0.07) continue;
      const w = cw - gap;
      const h = ch - gap;
      if (roll < 0.4) {
        const cut = 0.35 + rnd() * 0.3;
        tints[tint] += rect(x, y, w * cut - 2, h);
        tints[(tint + 1) % 3] += rect(x + w * cut + 2, y, w * (1 - cut) - 2, h);
      } else if (roll < 0.55) {
        const cut = 0.4 + rnd() * 0.2;
        tints[tint] += rect(x, y, w, h * cut - 2);
        tints[(tint + 2) % 3] += rect(x, y + h * cut + 2, w, h * (1 - cut) - 2);
      } else {
        tints[tint] += rect(x, y, w, h);
      }
    }
  }
  return tints;
}

const south = lattice(7, [-320, 520, 1140, 1520], [58, 46], -3.5, [400, 800]);
const north = lattice(19, [-320, -420, 1140, 470], [54, 50], 9, [400, 200]);
export const BLOCKS = [0, 1, 2].map((i) => south[i] + north[i]);

export const LABELS: { t: string; x: number; y: number; r: number; k?: "water" | "area" }[] = [
  { t: "LIMFJORDEN", x: 610, y: 418, r: -13, k: "water" },
  { t: "NØRRESUNDBY", x: 470, y: 112, r: 0, k: "area" },
  { t: "AALBORG", x: 520, y: 792, r: 0, k: "area" },
  { t: "Vesterbro", x: 303, y: 760, r: -87 },
  { t: "Boulevarden", x: 449, y: 800, r: 87 },
  { t: "Nyhavnsgade", x: 650, y: 498, r: -12 },
  { t: "Borgergade", x: 230, y: 650, r: -3 },
  { t: "Jyllandsgade", x: 720, y: 842, r: -4 },
  { t: "Østerbro", x: 657, y: 760, r: 88 },
  { t: "Skansevej", x: 470, y: 290, r: -17 },
  { t: "Kastetvej", x: 90, y: 583, r: -2 },
  { t: "Limfjordsbroen", x: 322, y: 492, r: -82 },
];

/* ─────────────────────────────── places ────────────────────────────────── */

export const PICKUP = {
  name: "Studio Havn",
  street: "Boulevarden 9",
  city: "9000 Aalborg",
  pt: [435, 704] as Pt,
};

export type Place = {
  id: string;
  name: string;
  street: string;
  city: string;
  contact: string;
  pt: Pt;
  route: Measured;
  km: number;
  /** Minutes on the road from pickup to door. */
  mins: number;
  gps: string;
};

const place = (
  id: string,
  name: string,
  street: string,
  city: string,
  contact: string,
  gps: string,
  via: Pt[],
): Place => {
  const route = measure([PICKUP.pt, ...via]);
  const km = Math.round(route.len / 17) / 10;
  return {
    id,
    name,
    street,
    city,
    contact,
    gps,
    pt: via[via.length - 1],
    route,
    km,
    mins: Math.max(5, Math.round(km * 2.9)),
  };
};

export const PLACES: Place[] = [
  place(
    "skansevej",
    "Restaurant Fjordlys",
    "Skansevej 24",
    "9400 Nørresundby",
    "Jonas Holm",
    "57.0612° N, 9.9248° Ø",
    [
      [432, 646],
      [322, 656],
      [326, 572],
      [348, 408],
      [362, 330],
      [470, 300],
      [566, 268],
    ],
  ),
  place(
    "osterbro",
    "Galleri Østre",
    "Østerbro 41",
    "9000 Aalborg",
    "Signe Bach",
    "57.0466° N, 9.9361° Ø",
    [
      [432, 646],
      [560, 632],
      [640, 622],
      [645, 740],
    ],
  ),
  place(
    "jyllandsgade",
    "Tegnestuen Nord",
    "Jyllandsgade 18",
    "9000 Aalborg",
    "Emil Krogh",
    "57.0421° N, 9.9302° Ø",
    [
      [438, 760],
      [444, 872],
      [600, 860],
    ],
  ),
  place(
    "kastetvej",
    "Café Vestre",
    "Kastetvej 62",
    "9000 Aalborg",
    "Maja Lund",
    "57.0519° N, 9.9004° Ø",
    [
      [432, 646],
      [322, 656],
      [324.5, 604],
      [170, 588],
    ],
  ),
];

/** From the terminal on the east harbour to the pickup door. */
export const APPROACH = measure([
  [700, 498],
  [580, 524],
  [470, 550],
  [452, 600],
  [432, 646],
  PICKUP.pt,
]);

/** Loops the idle vans on the home map drive. */
export const AMBIENT: Measured[] = [
  measure(
    [
      [432, 646],
      [560, 632],
      [570, 860],
      [444, 872],
      [432, 646],
    ],
    10,
  ),
  measure(
    [
      [322, 656],
      [432, 646],
      [452, 600],
      [470, 550],
      [400, 560],
      [326, 572],
      [322, 656],
    ],
    10,
  ),
  measure(
    [
      [640, 622],
      [650, 856],
      [570, 860],
      [560, 632],
      [640, 622],
    ],
    10,
  ),
];
