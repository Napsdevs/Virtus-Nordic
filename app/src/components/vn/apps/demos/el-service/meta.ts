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
    "--app-icon":
      "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Crect width='40' height='40' fill='%231554f0'/%3E%3Cpath d='M22.5 7 11.5 22.5h7L16.5 33l12-16.5h-7.5z' fill='%23fff'/%3E%3C/svg%3E\")",
    "--app-font-display": '"Jost", "Segoe UI", sans-serif',
    "--app-font-ui": '"Inter", "Segoe UI", sans-serif',
  } as CSSProperties,
  world: { base: "#23272e", ink: "#f1f5f9", accent: "#5a8bff", tone: "dark" },
  backdrop: { poster: "/apps/el-service/backdrop.jpg" },
  statusBar: "dark",
};
