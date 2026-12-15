import type { CSSProperties } from "react";
import type { DemoMeta } from "../../kit/types";

/** Page-facing half of the Aalborg Fysioterapi demo. No component imports in here. */
export const meta: DemoMeta = {
  id: "fysioterapi",
  name: "Aalborg Fysioterapi",
  category: { da: "Sundhed og genoptræning", en: "Health and rehabilitation" },
  tagline: {
    da: "Dagens program, din fremgang og din næste tid.",
    en: "Today's programme, your progress and your next appointment.",
  },
  chapters: [
    { id: "today", label: { da: "Dagens program", en: "Today's programme" } },
    { id: "exercise", label: { da: "Øvelsen", en: "The exercise" } },
    { id: "checkin", label: { da: "Dagens check-in", en: "Daily check-in" } },
    { id: "progress", label: { da: "Fremgang", en: "Progress" } },
    { id: "class", label: { da: "Book et hold", en: "Book a class" } },
  ],
  theme: {
    "--app-bg": "#fbf8f2",
    "--app-surface": "#ffffff",
    "--app-ink": "#26332f",
    "--app-ink-soft": "#6a7a74",
    "--app-accent": "#2f7d63",
    "--app-accent-2": "#7ea8c4",
    "--app-accent-3": "#e6efe9",
    "--app-radius": "16px",
    "--app-line": "rgba(38, 51, 47, 0.1)",
    "--app-font-display": '"Jost", "Segoe UI", sans-serif',
    "--app-font-ui": '"Inter", "Segoe UI", sans-serif',
  } as CSSProperties,
  world: { base: "#ece5da", ink: "#26332f", accent: "#2f7d63", tone: "light" },
  backdrop: { poster: "/apps/fysioterapi/backdrop.jpg" },
  statusBar: "dark",
};
