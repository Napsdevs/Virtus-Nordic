import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  type RefObject,
} from "react";
import { sfx } from "./sfx";

/**
 * What a running demo can ask of the device it runs in.
 *
 * The important one is `after`. A demo must never call setTimeout or
 * setInterval itself: when the tour jumps to a chapter it replays the script
 * with time collapsed to zero, and only timers that go through here collapse
 * with it. A raw setTimeout would leave the app half a second behind the tour.
 */
export type DemoRuntime = {
  id: string;
  /** True while the tour is fast-forwarding. Skip decorative work when set. */
  instant: () => boolean;
  /** setTimeout that the tour can collapse. Returns a cancel function. */
  after: (ms: number, fn: () => void) => () => void;
  /** Play a built-in sound or one of this demo's samples. */
  play: (name: string, opts?: { volume?: number; rate?: number }) => void;
  /** Drop an iOS notification banner from the top of the screen. */
  notify: (n: { title: string; body: string; app?: string }) => void;
  /** Element sheets and banners portal into, above the app. */
  overlay: RefObject<HTMLDivElement | null>;
};

export const DemoContext = createContext<DemoRuntime | null>(null);

export function useDemo(): DemoRuntime {
  const ctx = useContext(DemoContext);
  if (!ctx) throw new Error("useDemo must be used inside a LiveDevice");
  return ctx;
}

/** Run `fn` once, `ms` after mount (or after `deps` change). Tour-safe. */
export function useAfter(ms: number, fn: () => void, deps: unknown[] = []) {
  const { after } = useDemo();
  const saved = useRef(fn);
  saved.current = fn;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => after(ms, () => saved.current()), deps);
}

/**
 * Receive the values a `set` tour step sends to an element. Give the returned
 * ref to the element that carries the data-tour attribute.
 */
export function useTourValue<T extends HTMLElement>(onValue: (value: number) => void) {
  const ref = useRef<T | null>(null);
  const saved = useRef(onValue);
  saved.current = onValue;
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const handler = (e: Event) => saved.current((e as CustomEvent<number>).detail);
    el.addEventListener("demo:set", handler);
    return () => el.removeEventListener("demo:set", handler);
  }, []);
  return ref;
}

/** Bookkeeping for `after`, owned by LiveDevice and reset on every remount. */
export function useTimers(instant: () => boolean) {
  const live = useRef(new Set<ReturnType<typeof setTimeout>>());
  const after = useCallback(
    (ms: number, fn: () => void) => {
      const id = setTimeout(
        () => {
          live.current.delete(id);
          fn();
        },
        instant() ? 0 : ms,
      );
      live.current.add(id);
      return () => {
        clearTimeout(id);
        live.current.delete(id);
      };
    },
    [instant],
  );
  const clear = useCallback(() => {
    live.current.forEach(clearTimeout);
    live.current.clear();
  }, []);
  const pending = useCallback(() => live.current.size, []);
  return useMemo(() => ({ after, clear, pending }), [after, clear, pending]);
}

export { sfx };
