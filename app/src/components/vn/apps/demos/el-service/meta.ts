import type { CSSProperties } from "react";
import type { DemoMeta } from "../../kit/types";

/** Page-facing half of the Aalborg El-service demo. No component imports in here. */
export const meta: DemoMeta = {
  id: "el-service",
  name: "Aalborg El-service",
  category: { da: "Service og håndværk", en: "Field service" },
  tagline: {
    da: "Meld en fejl med et billede, følg elektrikeren og godkend tilbuddet.",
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
    "--app-surface": "#f2f4f8",
    "--app-ink": "#172749",
    "--app-ink-soft": "#667189",
    "--app-accent": "#223d78",
    "--app-accent-2": "#78aa39",
    "--app-accent-3": "#dbe3ec",
    "--app-radius": "10px",
    "--app-line": "#e5eaf2",
    "--app-icon":
      "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Crect width='40' height='40' fill='%23223d78'/%3E%3Cpath d='M22.5 7 11.5 22.5h7L16.5 33l12-16.5h-7.5z' fill='%2390c547'/%3E%3C/svg%3E\")",
    "--app-font-display": '"Outfit", "Inter", "Segoe UI", sans-serif',
    "--app-font-ui": '"Outfit", "Inter", "Segoe UI", sans-serif',
  } as CSSProperties,
  world: { base: "#111d38", ink: "#f2f4f8", accent: "#8fc443", tone: "dark" },
  backdrop: { poster: "/apps/el-service/backdrop.jpg", video: "/apps/el-service/backdrop.mp4" },
  statusBar: "dark",
};
