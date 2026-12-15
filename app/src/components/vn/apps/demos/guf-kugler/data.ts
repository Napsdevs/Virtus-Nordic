/**
 * Menu, prices and the shape of an order for Guf & Kugler, Aalborg.
 *
 * Names follow what the business publishes on gufogkugler.dk (flavours,
 * specialities, "guf", "kræmmerhus", "isbaren", the address). Prices, the
 * daily selection, descriptions and allergens are placeholders: the business
 * publishes none of them. See the research notes for the full list.
 */

export type FlavourKind = "gelato" | "sorbet";

export type Flavour = {
  id: string;
  name: string;
  /** Short label for tight spots (the builder grid). */
  short: string;
  note: string;
  desc: string;
  kind: FlavourKind;
  /** The scoop's own colour, and a pale version for the card behind it. */
  tint: string;
  soft: string;
  tag?: string;
  allergens: string;
};

export const IMG = "/apps/guf-kugler/img";

/** Today's ten, picked from the flavours the business lists. */
export const FLAVOURS: Flavour[] = [
  {
    id: "pistacie",
    name: "Pistacie",
    short: "Pistacie",
    note: "Gelato på ægte pistacienødder",
    desc: "Cremet, nøddefyldig og kun let sød. Rørt på ægte pistacienødder uden kunstig smag.",
    kind: "gelato",
    tint: "#a8b46a",
    soft: "#eef0d9",
    tag: "Favorit",
    allergens: "Mælk, pistacienødder",
  },
  {
    id: "lakrids",
    name: "Lakrids",
    short: "Lakrids",
    note: "Gelato med lakridssirup",
    desc: "Blød flødegelato med brede bånd af sød lakridssirup. Til dig, der aldrig får lakrids nok.",
    kind: "gelato",
    tint: "#8d8378",
    soft: "#ece8e3",
    allergens: "Mælk, lakridsrod",
  },
  {
    id: "solbaer",
    name: "Solbærdrøm",
    short: "Solbær",
    note: "Gelato med solbærkompot",
    desc: "Hvid, cremet gelato vendt med syrlig solbærkompot. Frisk og fløjlsblød i samme skefuld.",
    kind: "gelato",
    tint: "#7a3b6b",
    soft: "#efe2ec",
    tag: "Nyrørt",
    allergens: "Mælk",
  },
  {
    id: "mint",
    name: "Mint",
    short: "Mint",
    note: "Gelato med mørk chokolade",
    desc: "Kølig mint og sprød mørk chokolade i hver eneste skefuld.",
    kind: "gelato",
    tint: "#8fd3bd",
    soft: "#def3ec",
    allergens: "Mælk, soja",
  },
  {
    id: "passion",
    name: "Passionsfrugt Sorbet",
    short: "Passion",
    note: "Sorbet · vegansk",
    desc: "Frisk og frugtfyldt sorbet på passionsfrugt. En af de veganske i isbaren.",
    kind: "sorbet",
    tint: "#f0a92e",
    soft: "#fdeccb",
    allergens: "Ingen",
  },
  {
    id: "karamel",
    name: "Salt-Karamel",
    short: "Karamel",
    note: "Gelato med karamelbånd",
    desc: "Mørk karamel, et nip salt og masser af fløde. Sød, rund og lige til at blive afhængig af.",
    kind: "gelato",
    tint: "#dfa55a",
    soft: "#fae7cc",
    allergens: "Mælk",
  },
  {
    id: "jordbaer",
    name: "Jordbær med Fløde",
    short: "Jordbær",
    note: "Gelato med jordbærkompot",
    desc: "Smagen af dansk sommer: flødegelato med bånd af røde jordbær.",
    kind: "gelato",
    tint: "#e98a98",
    soft: "#fce4e7",
    tag: "Få tilbage",
    allergens: "Mælk",
  },
  {
    id: "stracciatella",
    name: "Stracciatella",
    short: "Stracc.",
    note: "Gelato med chokoladeflager",
    desc: "Den italienske klassiker: hvid flødegelato med tynde flager af mørk chokolade.",
    kind: "gelato",
    tint: "#e9e2d6",
    soft: "#f4efe8",
    allergens: "Mælk, soja",
  },
  {
    id: "chokolade",
    name: "Mørk Chokolade",
    short: "Chokolade",
    note: "Gelato på mørk chokolade",
    desc: "Tæt og mørk som en trøffel. Til chokoladeelskeren, der vil have det hele.",
    kind: "gelato",
    tint: "#6a3c26",
    soft: "#ecdcd1",
    allergens: "Mælk, soja",
  },
  {
    id: "citron",
    name: "Citron Sorbet",
    short: "Citron",
    note: "Sorbet · vegansk",
    desc: "Syrlig, kold og læskende. Den friskeste kugle i isbaren på en varm dag.",
    kind: "sorbet",
    tint: "#ecd94e",
    soft: "#fbf6c9",
    allergens: "Ingen",
  },
];

export const flavour = (id: string) => FLAVOURS.find((f) => f.id === id) ?? FLAVOURS[0];

export type Topping = { id: string; name: string; short: string; price: number; img?: string };

/** The two kinds of guf share a place on the ice: picking one swaps the other. */
export const GUF = ["gufvanilje", "guflakrids"];

export const TOPPINGS: Topping[] = [
  { id: "gufvanilje", name: "Vanilje Guf", short: "Vanilje Guf", price: 0, img: `${IMG}/guf-vanilje.webp` },
  { id: "guflakrids", name: "Lakrids Guf", short: "Lakrids Guf", price: 0, img: `${IMG}/guf-lakrids.webp` },
  { id: "bolsche", name: "Bolsche-crunch", short: "Bolsche", price: 0 },
  { id: "floedebolle", name: "Flødebolle", short: "Flødebolle", price: 10, img: `${IMG}/floedebolle.webp` },
];

export const topping = (id: string) => TOPPINGS.find((t) => t.id === id);

export type Container = "kraemmerhus" | "baeger";

export type Build = {
  container: Container;
  scoops: string[];
  toppings: string[];
};

export const MAX_SCOOPS = 3;
const SCOOP_PRICE = [0, 38, 48, 58];

export function priceOf(build: Build, free = false) {
  const scoops = SCOOP_PRICE[Math.min(build.scoops.length, MAX_SCOOPS)];
  const toppings = build.toppings.reduce((sum, id) => sum + (topping(id)?.price ?? 0), 0);
  const discount = free && build.scoops.length > 0 ? SCOOP_PRICE[1] : 0;
  return { scoops, toppings, discount, total: scoops + toppings - discount };
}

const COUNT = ["", "1 kugle", "2 kugler", "3 kugler"];

export const titleOf = (build: Build) =>
  `${build.container === "kraemmerhus" ? "Kræmmerhus" : "Bæger"} med ${COUNT[build.scoops.length]}`;

/** "Pistacie, lakrids og solbærdrøm" */
export function listOf(ids: string[]) {
  const names = ids.map((id, i) => {
    const n = flavour(id).name;
    return i === 0 ? n : n.charAt(0).toLowerCase() + n.slice(1);
  });
  if (names.length < 2) return names.join("");
  return `${names.slice(0, -1).join(", ")} og ${names[names.length - 1]}`;
}

/* ─────────────────────────── house specialities ─────────────────────────── */

export type Special = { id: string; name: string; short: string; desc: string; price: number };

export const SPECIALS: Special[] = [
  {
    id: "softice",
    name: "Softice m. bolschedrys",
    short: "Softice",
    desc: "Blød softice i hjemmebagt kræmmerhus, rullet i knasende bolschedrys.",
    price: 42,
  },
  {
    id: "vaffel",
    name: "Hjemmelavet belgisk vaffel",
    short: "Belgisk vaffel",
    desc: "Bagt til dig, mens du venter, og serveret lun med softice på toppen.",
    price: 58,
  },
  {
    id: "affogato",
    name: "Affogato",
    short: "Affogato",
    desc: "En kugle gelato, der får en varm espresso af vores egen økologiske kaffe hældt over.",
    price: 48,
  },
  {
    id: "shake",
    name: "Gourmetshake",
    short: "Gourmetshake",
    desc: "Mix & shake din favorit: vi blender din yndlingsis til en tyk, kold shake.",
    price: 55,
  },
];

export const special = (id: string) => SPECIALS.find((s) => s.id === id) ?? SPECIALS[0];

/* ───────────────────────────── what is ordered ──────────────────────────── */

export type Item = { kind: "is"; build: Build } | { kind: "special"; id: string };

export const itemTitle = (item: Item) =>
  item.kind === "is" ? titleOf(item.build) : special(item.id).name;

export function itemPrice(item: Item, free = false) {
  if (item.kind === "is") return priceOf(item.build, free);
  const p = special(item.id).price;
  return { scoops: p, toppings: 0, discount: 0, total: p };
}

export const USUAL: Build = {
  container: "kraemmerhus",
  scoops: ["pistacie", "lakrids"],
  toppings: ["gufvanilje"],
};

export type Slot = { id: string; label: string; note?: string; full?: boolean };

export const SLOTS: Slot[] = [
  { id: "1415", label: "14:15" },
  { id: "1430", label: "14:30" },
  { id: "1445", label: "14:45", note: "Få pladser" },
  { id: "1500", label: "15:00" },
  { id: "1515", label: "15:15", full: true },
  { id: "1530", label: "15:30" },
];

export const PAST: { id: string; when: string; item: Item }[] = [
  { id: "a", when: "I lørdags · 15:40", item: { kind: "is", build: USUAL } },
  {
    id: "b",
    when: "28. juni · 19:05",
    item: {
      kind: "is",
      build: {
        container: "baeger",
        scoops: ["jordbaer", "citron", "solbaer"],
        toppings: ["bolsche"],
      },
    },
  },
  { id: "c", when: "21. juni · 14:20", item: { kind: "special", id: "softice" } },
];

export const SHOP = {
  street: "Bispensgade 27",
  city: "9000 Aalborg",
  corner: "Hjørnet af Gravensgade",
  walk: "6 min til fods",
  closes: "20",
};
