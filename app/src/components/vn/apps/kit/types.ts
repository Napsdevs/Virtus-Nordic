import type { ComponentType, CSSProperties } from "react";
import type { L10n } from "../../../../lib/applications";

/**
 * One step of a guided tour. A tour is a flat script: the engine walks it top
 * to bottom, and every step acts on the real DOM of the running app, so the
 * tour and a visitor's finger go through exactly the same handlers.
 *
 * `target` is always the value of a `data-tour` attribute inside the device.
 */
export type TourStep =
  /** Marks where a chapter starts. Costs no time. */
  | { do: "chapter"; id: string }
  /** Move the touch point to the element and press it. Waits for the element
   *  to exist and scrolls it into view first. */
  | { do: "tap"; target: string; hold?: number }
  /** Pause so the viewer can take the screen in. */
  | { do: "wait"; ms: number }
  /** Wait until an element exists (e.g. a result that arrives after a delay). */
  | { do: "waitFor"; target: string; timeout?: number }
  /** Type into an <input> or <textarea>, one character at a time. */
  | { do: "type"; target: string; text: string }
  /** Scroll the nearest scroller so the element is in view, without tapping. */
  | { do: "scroll"; target: string; align?: "start" | "center" | "end" }
  /** Drive anything that is not a tap: a slider, a drag, a map pan. The engine
   *  moves the touch point across the element and fires `demo:set` events on
   *  it with values interpolated from..to; listen with useTourValue(). */
  | { do: "set"; target: string; from: number; to: number; over?: number };

export type DemoChapter = { id: string; label: L10n };

/**
 * Everything the Applications page needs to know about a demo WITHOUT loading
 * its code: identity, the copy around the phone, the chapter list and the
 * backdrop. Lives in demos/<id>/meta.ts and must not import components.
 */
export type DemoMeta = {
  id: string;
  /** Typography-led business name. Not a logo. */
  name: string;
  category: L10n;
  tagline: L10n;
  chapters: DemoChapter[];
  /** --app-* custom properties, scoped to the device glass. */
  theme: CSSProperties;
  /** Colours the page chrome takes on while this demo is selected. */
  world: {
    /** Page background behind the backdrop, also the overscroll colour. */
    base: string;
    /** Text colour that reads on the backdrop. */
    ink: string;
    accent: string;
    /** Whether the backdrop is dark (light chrome on top) or light. */
    tone: "dark" | "light";
  };
  backdrop: {
    /** Still image under /apps/<id>/, shown first and for reduced motion. */
    poster: string;
    /** Optional muted loop under /apps/<id>/. */
    video?: string;
  };
  /** Status bar glyph colour over the app's first screen. */
  statusBar?: "dark" | "light";
};

/** The lazily loaded half of a demo. Lives in demos/<id>/index.tsx. */
export type DemoModule = {
  App: ComponentType;
  tour: TourStep[];
  /** name -> URL under /apps/<id>/sfx/. Loaded on first use. */
  sounds?: Record<string, string>;
};

export type TourStatus =
  /** Not started (reduced motion, or autoplay off). */
  | "idle"
  | "playing"
  /** Paused from the page controls. */
  | "paused"
  /** The visitor took over; resumes by itself after a quiet spell. */
  | "user"
  | "ended";

export type TourState = {
  status: TourStatus;
  /** Chapter the tour is in, or was in when it stopped. */
  chapter: string | null;
  /** 0..1 through the whole script. */
  progress: number;
};
