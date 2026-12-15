import type { CSSProperties } from "react";
import type { DemoMeta } from "../../kit/types";

/**
 * Page-facing half of the demo. No component imports in here.
 *
 * The id stays `nordkaj` so the registry keeps working; the app itself is a
 * concept for Nordjysk Transport ApS in Aalborg, built from what the company
 * publishes about itself.
 */
export const meta: DemoMeta = {
  id: "nordkaj",
  name: "Nordjysk Transport",
  category: { da: "Fragt og distribution", en: "Freight and distribution" },
  tagline: {
    da: "Book transport til fast pris, og følg bilen helt ind ad døren.",
    en: "Book transport at a fixed price and follow the van right through the door.",
  },
  chapters: [
    { id: "book", label: { da: "Book transport", en: "Book transport" } },
    { id: "price", label: { da: "Fast pris", en: "Fixed price" } },
    { id: "track", label: { da: "Følg bilen live", en: "Live tracking" } },
    { id: "delivered", label: { da: "Kvittering", en: "Proof of delivery" } },
    { id: "history", label: { da: "Forsendelser", en: "Shipments" } },
  ],
  theme: {
    "--app-bg": "#f3f4f6",
    "--app-surface": "#ffffff",
    "--app-ink": "#2b2b2b",
    "--app-ink-soft": "#686d73",
    "--app-accent": "#167a2c",
    "--app-accent-2": "#7ac142",
    "--app-accent-3": "#e3e6e9",
    "--app-radius": "14px",
    "--app-line": "rgba(24, 26, 28, 0.1)",
    "--app-font-display": '"Poppins", "Inter", "Segoe UI", sans-serif',
    "--app-font-ui": '"Inter", "Segoe UI", sans-serif',
  } as CSSProperties,
  world: { base: "#17191a", ink: "#f4f5f6", accent: "#3bb155", tone: "dark" },
  backdrop: { poster: "/apps/nordkaj/backdrop.jpg" },
  statusBar: "dark",
};
