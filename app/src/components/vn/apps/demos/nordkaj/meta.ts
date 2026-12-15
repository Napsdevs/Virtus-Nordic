import type { CSSProperties } from "react";
import type { DemoMeta } from "../../kit/types";

/** Page-facing half of the Nordkaj demo. No component imports in here. */
export const meta: DemoMeta = {
  id: "nordkaj",
  name: "Nordkaj",
  category: { da: "Kurér og fragt", en: "Courier and freight" },
  tagline: {
    da: "Bestil en afhentning og følg bilen hele vejen.",
    en: "Book a pickup and follow the van all the way.",
  },
  chapters: [
    { id: "book", label: { da: "Bestil afhentning", en: "Book a pickup" } },
    { id: "price", label: { da: "Pris og tidsvindue", en: "Price and time window" } },
    { id: "track", label: { da: "Følg bilen live", en: "Live tracking" } },
    { id: "delivered", label: { da: "Kvittering for levering", en: "Proof of delivery" } },
    { id: "history", label: { da: "Forsendelser", en: "Shipments" } },
  ],
  theme: {
    "--app-bg": "#f4f6fa",
    "--app-surface": "#ffffff",
    "--app-ink": "#0b1b33",
    "--app-ink-soft": "#5b6b82",
    "--app-accent": "#1f5eff",
    "--app-accent-2": "#ff9f1c",
    "--app-accent-3": "#d7e0ee",
    "--app-radius": "14px",
    "--app-line": "rgba(11, 27, 51, 0.1)",
    "--app-font-display": '"Inter", "Segoe UI", sans-serif',
    "--app-font-ui": '"Inter", "Segoe UI", sans-serif',
  } as CSSProperties,
  world: { base: "#06122a", ink: "#eaf1ff", accent: "#5b8cff", tone: "dark" },
  backdrop: { poster: "/apps/nordkaj/backdrop.jpg" },
  statusBar: "dark",
};
