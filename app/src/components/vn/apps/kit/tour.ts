import type { TourStep } from "./types";

/**
 * The tour engine.
 *
 * It does not know React. It is handed the stage element (the 390 x 844 box),
 * the touch-point element and a script, and it walks the script against the
 * live DOM. A run is cancelled by aborting its signal; every await in here
 * checks the signal, so a cancelled run stops at the next step boundary and
 * never touches the DOM again.
 *
 * Two speeds:
 *   - real time: the touch point glides, presses, and the app animates;
 *   - instant: the same steps with no waiting and no pointer, used to bring a
 *     freshly mounted app to the start of a chapter. The caller hides the
 *     stage and disables CSS motion while this runs.
 */

export type TourHooks = {
  stage: HTMLElement;
  pointer: HTMLElement;
  /** Timers the app still has queued through runtime.after(). */
  pendingTimers: () => number;
  onChapter: (id: string) => void;
  onProgress: (fraction: number) => void;
  /** A tap landed (real-time runs only). Used for the tap sound. */
  onTap: () => void;
  onType: () => void;
};

class Cancelled extends Error {}

const frame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));
const macrotask = () => new Promise<void>((r) => setTimeout(r, 0));

function sleep(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal.aborted) return reject(new Cancelled());
    const id = setTimeout(() => {
      signal.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(id);
      reject(new Cancelled());
    };
    signal.addEventListener("abort", onAbort, { once: true });
  });
}

const find = (stage: HTMLElement, target: string) =>
  stage.querySelector<HTMLElement>(`[data-tour="${CSS.escape(target)}"]`);

/** Centre of an element in stage coordinates (the stage is CSS-scaled). */
function centre(stage: HTMLElement, el: HTMLElement, fx = 0.5, fy = 0.5) {
  const s = stage.getBoundingClientRect();
  const r = el.getBoundingClientRect();
  const k = s.width / stage.offsetWidth || 1;
  return {
    x: (r.left - s.left + r.width * fx) / k,
    y: (r.top - s.top + r.height * fy) / k,
  };
}

function scroller(el: HTMLElement, stage: HTMLElement): HTMLElement | null {
  let node = el.parentElement;
  while (node && node !== stage) {
    const oy = getComputedStyle(node).overflowY;
    if ((oy === "auto" || oy === "scroll") && node.scrollHeight > node.clientHeight + 1) {
      return node;
    }
    node = node.parentElement;
  }
  return null;
}

/** Scroll only the app's own scroller. Never scrollIntoView(): that would
 *  also scroll the page the phone sits on. */
function reveal(
  el: HTMLElement,
  stage: HTMLElement,
  align: "start" | "center" | "end",
  smooth: boolean,
) {
  const box = scroller(el, stage);
  if (!box) return false;
  const k = stage.getBoundingClientRect().width / stage.offsetWidth || 1;
  const b = box.getBoundingClientRect();
  const r = el.getBoundingClientRect();
  const top = (r.top - b.top) / k;
  const bottom = (r.bottom - b.top) / k;
  const margin = 24;
  const visible = top >= margin && bottom <= box.clientHeight - margin;
  if (visible && align === "center") return false;
  let delta = 0;
  if (align === "start") delta = top - margin;
  else if (align === "end") delta = bottom - box.clientHeight + margin;
  else delta = (top + bottom) / 2 - box.clientHeight / 2;
  if (Math.abs(delta) < 2) return false;
  box.scrollTo({ top: box.scrollTop + delta, behavior: smooth ? "smooth" : "auto" });
  return true;
}

function setNativeValue(el: HTMLInputElement | HTMLTextAreaElement, value: string) {
  const proto =
    el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, "value")?.set?.call(el, value);
  el.dispatchEvent(new Event("input", { bubbles: true }));
}

export async function runTour(
  steps: TourStep[],
  hooks: TourHooks,
  opts: {
    signal: AbortSignal;
    /** Index to start at (steps before it are assumed already applied). */
    from?: number;
    /** Stop before this index. */
    until?: number;
    instant?: boolean;
  },
): Promise<"done" | "cancelled"> {
  const { stage, pointer, signal } = { ...hooks, ...opts };
  const instant = Boolean(opts.instant);
  const end = opts.until ?? steps.length;

  const guard = () => {
    if (signal.aborted) throw new Cancelled();
  };

  const settle = async () => {
    // Let React commit, then drain whatever the app queued with after().
    for (let i = 0; i < 40; i++) {
      await macrotask();
      guard();
      if (hooks.pendingTimers() === 0 && i >= 1) break;
    }
    await frame();
    guard();
  };

  const waitFor = async (target: string, timeout: number) => {
    const deadline = performance.now() + timeout;
    for (;;) {
      guard();
      const el = find(stage, target);
      if (el) return el;
      if (performance.now() > deadline) return null;
      if (instant) await settle();
      else await sleep(50, signal);
    }
  };

  const moveTo = async (x: number, y: number) => {
    const from = {
      x: Number(pointer.dataset.x ?? x),
      y: Number(pointer.dataset.y ?? y + 120),
    };
    const dist = Math.hypot(x - from.x, y - from.y);
    const dur = Math.min(900, Math.max(320, dist * 2.2));
    pointer.dataset.x = String(x);
    pointer.dataset.y = String(y);
    pointer.style.transitionDuration = `${dur}ms`;
    pointer.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    pointer.dataset.show = "true";
    await sleep(dur + 60, signal);
  };

  try {
    for (let i = opts.from ?? 0; i < end; i++) {
      guard();
      const step = steps[i];
      hooks.onProgress(i / steps.length);

      switch (step.do) {
        case "chapter":
          hooks.onChapter(step.id);
          break;

        case "wait":
          if (instant) break;
          // A finger does not hover over the glass while someone reads.
          if (step.ms >= 900) {
            await sleep(450, signal);
            pointer.dataset.show = "false";
            await sleep(step.ms - 450, signal);
          } else {
            await sleep(step.ms, signal);
          }
          break;

        case "waitFor":
          if (!instant) pointer.dataset.show = "false";
          await waitFor(step.target, step.timeout ?? 6000);
          break;

        case "scroll": {
          const el = await waitFor(step.target, 4000);
          if (!el) break;
          const moved = reveal(el, stage, step.align ?? "center", !instant);
          if (moved && !instant) await sleep(520, signal);
          break;
        }

        case "tap": {
          const el = await waitFor(step.target, instant ? 1500 : 6000);
          if (!el) break; // The app moved on without us; keep the tour alive.
          const moved = reveal(el, stage, "center", !instant);
          if (instant) {
            el.click();
            await settle();
            break;
          }
          if (moved) await sleep(520, signal);
          const p = centre(stage, el);
          await moveTo(p.x, p.y);
          pointer.dataset.down = "true";
          el.dataset.pressed = "true";
          hooks.onTap();
          await sleep(step.hold ?? 130, signal);
          delete el.dataset.pressed;
          pointer.dataset.down = "false";
          // Re-resolve: the press state may have re-rendered the node.
          (find(stage, step.target) ?? el).click();
          await sleep(180, signal);
          break;
        }

        case "type": {
          const el = (await waitFor(step.target, 4000)) as
            | HTMLInputElement
            | HTMLTextAreaElement
            | null;
          if (!el) break;
          if (instant) {
            setNativeValue(el, step.text);
            await settle();
            break;
          }
          reveal(el, stage, "center", true);
          const p = centre(stage, el, 0.3);
          await moveTo(p.x, p.y);
          pointer.dataset.down = "true";
          await sleep(110, signal);
          pointer.dataset.down = "false";
          pointer.dataset.show = "false";
          for (let n = 1; n <= step.text.length; n++) {
            setNativeValue(el, step.text.slice(0, n));
            hooks.onType();
            await sleep(45 + Math.random() * 70, signal);
          }
          break;
        }

        case "set": {
          const el = await waitFor(step.target, 4000);
          if (!el) break;
          const send = (v: number) => el.dispatchEvent(new CustomEvent("demo:set", { detail: v }));
          if (instant) {
            send(step.to);
            await settle();
            break;
          }
          reveal(el, stage, "center", true);
          const a = centre(stage, el, 0.5, 0.5);
          await moveTo(a.x, a.y);
          pointer.dataset.down = "true";
          const dur = step.over ?? 900;
          const t0 = performance.now();
          for (;;) {
            guard();
            const t = Math.min(1, (performance.now() - t0) / dur);
            const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
            send(step.from + (step.to - step.from) * e);
            if (t >= 1) break;
            await frame();
          }
          pointer.dataset.down = "false";
          await sleep(160, signal);
          break;
        }
      }
    }
    hooks.onProgress(end / steps.length);
    if (!instant) pointer.dataset.show = "false";
    return "done";
  } catch (err) {
    if (err instanceof Cancelled) return "cancelled";
    throw err;
  }
}

/** Index of the step that opens a chapter, or -1. */
export const chapterIndex = (steps: TourStep[], id: string) =>
  steps.findIndex((s) => s.do === "chapter" && s.id === id);
