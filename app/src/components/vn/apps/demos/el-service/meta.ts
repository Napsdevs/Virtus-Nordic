import type { CSSProperties } from "react";
import type { DemoMeta } from "../../kit/types";

/** Page-facing half of the Aalborg El-service demo. No component imports in here. */
export const meta: DemoMeta = {
  id: "el-service",
  name: "Aalborg El-service",
  category: { da: "Service og håndværk", en: "Field service" },
  tagline: {
    da: "Meld en fejl, følg elektrikeren og godkend tilbuddet.",
    en: "Report a fault, follow the electrician and approve the quote.",
  },
  chapters: [
    { id: "report", label: { da: "Meld en fejl", en: "Report a fault" } },
    { id: "slot", label: { da: "Få en tid", en: "Get a slot" } },
    { id: "onway", label: { da: "Elektriker på vej", en: "Electrician on the way" } },
    { id: "quote", label: { da: "Godkend tilbud", en: "Approve the quote" } },
    { id: "report-done", label: { da: "Servicerapport", en: "Service report" } },
  ],
  theme: {
    "--app-bg": "#ffffff",
    "--app-surface": "#f1f5f9",
    "--app-ink": "#0f172a",
    "--app-ink-soft": "#64748b",
    "--app-accent": "#1554f0",
    "--app-accent-2": "#c25406",
    "--app-accent-3": "#dbe3ec",
    "--app-radius": "10px",
    "--app-line": "#e5eaf2",
    "--app-font-display": '"Jost", "Segoe UI", sans-serif',
    "--app-font-ui": '"Inter", "Segoe UI", sans-serif',
  } as CSSProperties,
  world: { base: "#23272e", ink: "#f1f5f9", accent: "#5a8bff", tone: "dark" },
  backdrop: { poster: "/apps/el-service/backdrop.jpg" },
  statusBar: "dark",
};
