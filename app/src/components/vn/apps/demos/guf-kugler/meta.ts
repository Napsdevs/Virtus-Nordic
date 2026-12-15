import type { CSSProperties } from "react";
import type { DemoMeta } from "../../kit/types";

/** Page-facing half of the Guf & Kugler demo. No component imports in here. */
export const meta: DemoMeta = {
  id: "guf-kugler",
  name: "Guf & Kugler",
  category: { da: "Mad og takeaway", en: "Food and takeaway" },
  tagline: {
    da: "Byg din is, betal og hent den uden kø.",
    en: "Build your cone, pay and collect it without queueing.",
  },
  chapters: [
    { id: "flavours", label: { da: "Dagens smage", en: "Today's flavours" } },
    { id: "build", label: { da: "Byg din is", en: "Build your cone" } },
    { id: "collect", label: { da: "Afhentning og betaling", en: "Collection and payment" } },
    { id: "order", label: { da: "Ordren live", en: "Live order" } },
    { id: "club", label: { da: "Klubben", en: "The club" } },
  ],
  theme: {
    "--app-bg": "#fdf6ec",
    "--app-surface": "#ffffff",
    "--app-ink": "#3a2118",
    "--app-ink-soft": "#8a6a5b",
    "--app-accent": "#c2185b",
    "--app-accent-2": "#7cb342",
    "--app-accent-3": "#f2b705",
    "--app-radius": "20px",
    "--app-line": "rgba(58, 33, 24, 0.1)",
    "--app-font-display": '"GK Fraunces", Georgia, serif',
    "--app-font-ui": '"GK Jost", "Jost", "Segoe UI", sans-serif',
    "--app-icon": 'url("/apps/guf-kugler/img/icon.webp") center / cover',
  } as CSSProperties,
  world: { base: "#f3e6d8", ink: "#3a2118", accent: "#c2185b", tone: "light" },
  backdrop: { poster: "/apps/guf-kugler/backdrop.jpg", video: "/apps/guf-kugler/backdrop.mp4" },
  statusBar: "dark",
};
