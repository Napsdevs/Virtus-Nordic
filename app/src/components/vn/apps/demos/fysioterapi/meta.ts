import type { CSSProperties } from "react";
import type { DemoMeta } from "../../kit/types";

/** Page-facing half of the Aalborg Fysioterapi demo. No component imports in here. */
export const meta: DemoMeta = {
  id: "fysioterapi",
  name: "Aalborg Fysioterapi",
  category: { da: "Fysioterapi og træningscenter", en: "Physiotherapy and training centre" },
  tagline: {
    da: "Dit træningsprogram, din fremgang og dit næste hold.",
    en: "Your training programme, your progress and your next class.",
  },
  chapters: [
    { id: "today", label: { da: "Dagens program", en: "Today's programme" } },
    { id: "exercise", label: { da: "Øvelsen", en: "The exercise" } },
    { id: "checkin", label: { da: "Dagens check-in", en: "Daily check-in" } },
    { id: "progress", label: { da: "Fremgang", en: "Progress" } },
    { id: "class", label: { da: "Book et hold", en: "Book a class" } },
  ],
  theme: {
    "--app-bg": "#f4f5f6",
    "--app-surface": "#ffffff",
    "--app-ink": "#121417",
    "--app-ink-soft": "#646a73",
    "--app-accent": "#1d6fd6",
    "--app-accent-2": "#8a94a3",
    "--app-accent-3": "#e6effb",
    "--app-radius": "16px",
    "--app-line": "rgba(18, 20, 23, 0.1)",
    "--app-font-display": '"Inter", "Segoe UI", sans-serif',
    "--app-font-ui": '"Inter", "Segoe UI", sans-serif',
  } as CSSProperties,
  world: { base: "#e9ebee", ink: "#121417", accent: "#1d6fd6", tone: "light" },
  backdrop: { poster: "/apps/fysioterapi/backdrop.jpg" },
  statusBar: "dark",
};
