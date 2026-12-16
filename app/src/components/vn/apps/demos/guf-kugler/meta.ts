import type { CSSProperties } from "react";
import type { DemoMeta } from "../../kit/types";

/** Page-facing half of the Guf & Kugler demo. No component imports in here. */
export const meta: DemoMeta = {
  id: "guf-kugler",
  name: "Guf & Kugler",
  category: { da: "Mad og takeaway", en: "Food and takeaway" },
  tagline: {
    da: "Byg din is, betal og hent den i isbaren uden kø.",
    en: "Build your cone, pay and collect it without queueing.",
  },
  chapters: [
    { id: "flavours", label: { da: "I isbaren i dag", en: "In the ice bar today" } },
    { id: "build", label: { da: "Byg din is", en: "Build your cone" } },
    { id: "collect", label: { da: "Afhentning og betaling", en: "Collection and payment" } },
    { id: "order", label: { da: "Ordren live", en: "Live order" } },
    { id: "club", label: { da: "Isnyderkortet", en: "The stamp card" } },
  ],
  theme: {
    "--app-bg": "#fdf9f5",
    "--app-surface": "#ffffff",
    "--app-ink": "#052a44",
    "--app-ink-soft": "#616c75",
    "--app-accent": "#af474d",
    "--app-accent-2": "#61a229",
    "--app-accent-3": "#f2c14e",
    "--app-radius": "20px",
    "--app-line": "rgba(5, 42, 68, 0.1)",
    "--app-font-display": '"GK Londrina", "Arial Narrow", sans-serif',
    "--app-font-ui": '"GK Raleway", "Segoe UI", sans-serif',
    "--app-icon": 'url("/apps/guf-kugler/img/icon.webp") center / cover',
  } as CSSProperties,
  world: { base: "#f1ebe4", ink: "#052a44", accent: "#af474d", tone: "light" },
  backdrop: { poster: "/apps/guf-kugler/backdrop.jpg", video: "/apps/guf-kugler/backdrop.mp4" },
  statusBar: "dark",
};
