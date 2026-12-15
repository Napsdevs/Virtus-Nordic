/** Menu, prices and the shape of an order for Guf & Kugler. */

export type FlavourKind = "floede" | "sorbet";

export type Flavour = {
  id: string;
  name: string;
  /** Short label for tight spots (the builder grid). */
  short: string;
  note: string;
  desc: string;
  kind: FlavourKind;
  vegan: boolean;
  /** The scoop's own colour, and a pale version for the card behind it. */
  tint: string;
  soft: string;
  tag?: string;
  allergens: string;
};

export const IMG = "/apps/guf-kugler/img";

export const FLAVOURS: Flavour[] = [
  {
    id: "pistacie",
    name: "Pistacie",
    short: "Pistacie",
    note: "Ristede sicilianske nødder",
    desc: "Rørt på pistacienødder fra Bronte, som vi rister og maler selv. Cremet, nøddefyldig og kun let sød.",
    kind: "floede",
    vegan: false,
    tint: "#a8b46a",
    soft: "#eef0d9",
    tag: "Favorit",
    allergens: "Mælk, pistacienødder",
  },
  {
    id: "hindbaer",
    name: "Hindbær & lakrids",
    short: "Hindbær",
    note: "Sorbet med lakridssirup",
    desc: "Syrlig hindbærsorbet med et bånd af sød lakridssirup. Frisk først, varm og rund til sidst.",
    kind: "sorbet",
    vegan: true,
    tint: "#d2386c",
    soft: "#fbdfe7",
    allergens: "Lakridsrod",
  },
  {
    id: "koldskaal",
    name: "Koldskål",
    short: "Koldskål",
    note: "Med knuste kammerjunkere",
    desc: "Kærnemælk, citron og vanilje som i den klassiske koldskål, vendt med sprøde kammerjunkere.",
    kind: "floede",
    vegan: false,
    tint: "#f1dfa0",
    soft: "#fbf3d6",
    tag: "Kun i sommer",
    allergens: "Mælk, æg, hvede",
  },
  {
    id: "citron",
    name: "Citron & basilikum",
    short: "Citron",
    note: "Sorbet på Amalfi-citroner",
    desc: "Presset citron og frisk basilikum fra vindueskarmen. Den mest læskende kugle i disken.",
    kind: "sorbet",
    vegan: true,
    tint: "#ecd94e",
    soft: "#fbf6c9",
    allergens: "Ingen",
  },
  {
    id: "karamel",
    name: "Saltkaramel",
    short: "Karamel",
    note: "Brunet smør og havsalt",
    desc: "Karamel kogt mørk i kobbergryde, rørt i fløde og afsluttet med flagesalt fra Læsø.",
    kind: "floede",
    vegan: false,
    tint: "#dfa55a",
    soft: "#fae7cc",
    allergens: "Mælk",
  },
  {
    id: "jordbaer",
    name: "Jordbær",
    short: "Jordbær",
    note: "Sorbet på danske bær",
    desc: "Solmodne jordbær fra Samsø og næsten ikke andet. Smager som at stå i marken i juli.",
    kind: "sorbet",
    vegan: true,
    tint: "#ec5757",
    soft: "#fde0dc",
    tag: "Få tilbage",
    allergens: "Ingen",
  },
  {
    id: "chokolade",
    name: "Mørk chokolade",
    short: "Chokolade",
    note: "70 % kakao fra Ecuador",
    desc: "Tæt og mørk som en trøffel. Rørt på 70 % chokolade og en knivspids espresso.",
    kind: "floede",
    vegan: false,
    tint: "#6a3c26",
    soft: "#ecdcd1",
    allergens: "Mælk, soja",
  },
  {
    id: "vanilje",
    name: "Vanilje",
    short: "Vanilje",
    note: "Ægte Tahiti-vanilje",
    desc: "Fløde fra Thise og hele vaniljestænger, der får lov at trække natten over.",
    kind: "floede",
    vegan: false,
    tint: "#efdcaa",
    soft: "#fbf2da",
    allergens: "Mælk, æg",
  },
];

export const flavour = (id: string) => FLAVOURS.find((f) => f.id === id) ?? FLAVOURS[0];

export type Topping = { id: string; name: string; price: number; img?: string };

export const TOPPINGS: Topping[] = [
  { id: "guf", name: "Guf", price: 6, img: `${IMG}/guf.webp` },
  { id: "floedebolle", name: "Flødebolle", price: 10, img: `${IMG}/floedebolle.webp` },
  { id: "krymmel", name: "Krymmel", price: 4 },
];

export type Container = "vaffel" | "baeger";

export type Build = {
  container: Container;
  scoops: string[];
  toppings: string[];
};

export const MAX_SCOOPS = 3;
const SCOOP_PRICE = [0, 32, 44, 54];

export function priceOf(build: Build, free = false) {
  const scoops = SCOOP_PRICE[Math.min(build.scoops.length, MAX_SCOOPS)];
  const toppings = build.toppings.reduce(
    (sum, id) => sum + (TOPPINGS.find((t) => t.id === id)?.price ?? 0),
    0,
  );
  const discount = free && build.scoops.length > 0 ? SCOOP_PRICE[1] : 0;
  return { scoops, toppings, discount, total: scoops + toppings - discount };
}

const COUNT = ["", "1 kugle", "2 kugler", "3 kugler"];

export const titleOf = (build: Build) =>
  `${build.container === "vaffel" ? "Vaffel" : "Bæger"} med ${COUNT[build.scoops.length]}`;

/** "Pistacie, hindbær & lakrids og koldskål" */
export function listOf(ids: string[]) {
  const names = ids.map((id, i) => {
    const n = flavour(id).name;
    return i === 0 ? n : n.charAt(0).toLowerCase() + n.slice(1);
  });
  if (names.length < 2) return names.join("");
  return `${names.slice(0, -1).join(", ")} og ${names[names.length - 1]}`;
}

export const USUAL: Build = { container: "vaffel", scoops: ["pistacie", "hindbaer"], toppings: [] };

export type Slot = { id: string; label: string; note?: string; full?: boolean };

export const SLOTS: Slot[] = [
  { id: "1415", label: "14:15" },
  { id: "1430", label: "14:30" },
  { id: "1445", label: "14:45", note: "Få pladser" },
  { id: "1500", label: "15:00" },
  { id: "1515", label: "15:15", full: true },
  { id: "1530", label: "15:30" },
];

export const PAST: { id: string; when: string; build: Build }[] = [
  { id: "a", when: "I lørdags · 15:40", build: USUAL },
  {
    id: "b",
    when: "28. juni · 19:05",
    build: { container: "baeger", scoops: ["jordbaer", "citron", "vanilje"], toppings: ["krymmel"] },
  },
  {
    id: "c",
    when: "21. juni · 14:20",
    build: { container: "vaffel", scoops: ["karamel"], toppings: ["guf", "floedebolle"] },
  },
];

export const SHOP = { street: "Bispensgade 14", city: "9000 Aalborg", walk: "6 min til fods" };
