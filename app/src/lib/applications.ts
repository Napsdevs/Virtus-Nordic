import type { ComponentType, CSSProperties } from "react";
import type { Lang } from "./content";
import { DEMOS } from "./app-demos";
import { plateScreen } from "../components/vn/apps/screens/plate";

/**
 * The five application concepts as the homepage hero shows them.
 *
 * There is one source of truth for what a concept is called, what it says and
 * what it looks like: the demo's own meta (components/vn/apps/demos/<id>/meta.ts,
 * listed in lib/app-demos.ts). This file only adds what the hero needs on top:
 * where each phone floats, and a still of the demo for its glass.
 *
 * The concepts are studies for real businesses, built from what each business
 * publishes about itself and made to be shown to them. They are not commissioned
 * work, and the page says so (see `disclaimer` in lib/app-stories.ts). No logo
 * file, photograph or website design of a business is reproduced: names are set
 * in type and imagery is generated.
 */

/** A string in both site languages. Mirrors the shape of src/lib/content.ts. */
export type L10n = Record<Lang, string>;

export const pick = (value: L10n, lang: Lang): string => value[lang];

export type ValueItem = { label: L10n; body: L10n };

/** Hero placement. Percentages are of the hero field box; `w` is the screen
 *  width in px at scale 1 (screens are authored on a 390x844 stage). */
export type FloatSpec = {
  x: number;
  y: number;
  w: number;
  /** Base 2D rotation, degrees. */
  rot: number;
  /** 0 (far back, hazy, small parallax) .. 1 (front, sharp, full parallax). */
  depth: number;
  /** Drift keyframe variant, 1..5 — each phone gets its own path. */
  drift: 1 | 2 | 3 | 4 | 5;
  /** Drift duration in seconds, and its negative start offset (desynchronises). */
  dur: number;
  delay: number;
};

export type AppConcept = {
  /** The demo's id. Also the name of its plate in public/lab-textures. */
  id: string;
  /** Typography-led representation of the business name. Not a logo. */
  name: string;
  category: L10n;
  /** One line revealed on hover/focus in the hero. */
  valueLine: L10n;
  /** Screen-scoped custom properties. Never leaks outside the device glass. */
  theme: CSSProperties;
  float: FloatSpec;
  Screen: ComponentType;
};

/** One berth per position in the list, so the composition holds whichever
 *  demos fill it. */
const FLOATS: FloatSpec[] = [
  { x: 14, y: 30, w: 168, rot: -8, depth: 1, drift: 1, dur: 19, delay: -2 },
  { x: 24, y: 88, w: 126, rot: 7, depth: 0.5, drift: 2, dur: 26, delay: -11 },
  { x: 86, y: 31, w: 160, rot: 9, depth: 0.92, drift: 3, dur: 21, delay: -6 },
  { x: 77, y: 86, w: 130, rot: -6, depth: 0.62, drift: 4, dur: 24, delay: -15 },
  { x: 6, y: 66, w: 136, rot: 4, depth: 0.74, drift: 5, dur: 23, delay: -18 },
];

export const APPLICATIONS: AppConcept[] = DEMOS.map((demo, i) => ({
  id: demo.id,
  name: demo.name,
  category: demo.category,
  valueLine: demo.tagline,
  theme: demo.theme,
  float: FLOATS[i % FLOATS.length],
  Screen: plateScreen(demo.id),
}));

export const findApplication = (id: string): AppConcept =>
  APPLICATIONS.find((a) => a.id === id) ?? APPLICATIONS[0];
