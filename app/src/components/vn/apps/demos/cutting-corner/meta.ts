import type { CSSProperties } from "react";
import type { DemoMeta } from "../../kit/types";

/** Page-facing half of the Cutting Corner demo. No component imports in here. */
export const meta: DemoMeta = {
  id: "cutting-corner",
  name: "Cutting Corner",
  category: { da: "Booking og medlemskab", en: "Booking and membership" },
  tagline: {
    da: "Din barber, din tid og dit medlemskab i lommen.",
    en: "Your barber, your slot and your membership in your pocket.",
  },
  chapters: [
    { id: "book", label: { da: "Vælg barber og behandling", en: "Choose barber and service" } },
    { id: "time", label: { da: "Find en tid", en: "Pick a time" } },
    { id: "confirm", label: { da: "Bekræftelse", en: "Confirmation" } },
    { id: "club", label: { da: "Medlemskortet", en: "The membership card" } },
    { id: "move", label: { da: "Flyt tiden", en: "Reschedule" } },
  ],
  theme: {
    "--app-bg": "#191512",
    "--app-surface": "#241d18",
    "--app-ink": "#f2e7d8",
    "--app-ink-soft": "#a3907c",
    "--app-accent": "#b87333",
    "--app-accent-2": "#3d2c22",
    "--app-accent-3": "#e8d5bc",
    "--app-radius": "4px",
    "--app-icon": 'url("/apps/cutting-corner/img/icon.svg") center / cover',
    "--app-line": "rgba(184, 115, 51, 0.22)",
    "--app-font-display": '"Cormorant Garamond", Georgia, serif',
    "--app-font-ui": '"Jost", "Segoe UI", sans-serif',
  } as CSSProperties,
  world: { base: "#120d0a", ink: "#f2e7d8", accent: "#c98a4b", tone: "dark" },
  backdrop: {
    poster: "/apps/cutting-corner/backdrop.jpg",
    video: "/apps/cutting-corner/backdrop.mp4",
  },
  statusBar: "light",
};
