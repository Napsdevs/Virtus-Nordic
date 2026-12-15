import type { CSSProperties } from "react";
import type { DemoMeta } from "../../kit/types";

/** Page-facing half of the Cutting Corner demo. No component imports in here. */
export const meta: DemoMeta = {
  id: "cutting-corner",
  name: "CUTTINGxCORNER",
  category: { da: "Booking og klippekort", en: "Booking and stamp card" },
  tagline: {
    da: "Din barber, din tid og dit klippekort i lommen.",
    en: "Your barber, your slot and your stamp card in your pocket.",
  },
  chapters: [
    { id: "book", label: { da: "Vælg barber og behandling", en: "Choose barber and service" } },
    { id: "time", label: { da: "Find en tid", en: "Pick a time" } },
    { id: "confirm", label: { da: "Bekræftelse", en: "Confirmation" } },
    { id: "club", label: { da: "Klippekortet", en: "The stamp card" } },
    { id: "move", label: { da: "Flyt tiden", en: "Reschedule" } },
  ],
  theme: {
    "--app-bg": "#0a0a0a",
    "--app-surface": "#151515",
    "--app-ink": "#ffffff",
    "--app-ink-soft": "#8c8c8c",
    "--app-accent": "#ffffff",
    "--app-accent-2": "#1c1c1c",
    "--app-accent-3": "#6ee787",
    "--app-radius": "12px",
    "--app-icon": 'url("/apps/cutting-corner/img/icon.svg") center / cover',
    "--app-line": "rgba(255, 255, 255, 0.1)",
    "--app-font-display": '"Bebas Neue", "Arial Narrow", Impact, sans-serif',
    "--app-font-ui": '"Inter", "Segoe UI", sans-serif',
  } as CSSProperties,
  world: { base: "#050505", ink: "#ffffff", accent: "#6ee787", tone: "dark" },
  backdrop: {
    poster: "/apps/cutting-corner/backdrop.jpg",
    video: "/apps/cutting-corner/backdrop.mp4",
  },
  statusBar: "light",
};
