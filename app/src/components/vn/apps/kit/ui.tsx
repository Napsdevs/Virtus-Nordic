import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ButtonHTMLAttributes,
  type ComponentType,
  type CSSProperties,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, type PanInfo } from "motion/react";
import { useDemo } from "./runtime";
import type { Glyph } from "../ios";

/* ════════════════════════════════ Pressable ═══════════════════════════════
   The one way to make something tappable. It is a real <button>, it carries
   the data-tour name the script refers to, it plays the tap sound for a real
   finger (the tour plays its own), and it gets the shared press feedback from
   kit.css. Style it however the app's design calls for. */

type PressableProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "onClick"> & {
  /** Name the tour script uses for this control. */
  tour?: string;
  onPress?: () => void;
  /** Sound for a real press. `false` for silent. Default "tap". */
  sound?: string | false;
  /** Press feedback. "scale" shrinks, "dim" lowers opacity, "none" opts out. */
  feedback?: "scale" | "dim" | "none";
};

export function Pressable({
  tour,
  onPress,
  sound = "tap",
  feedback = "scale",
  className = "",
  children,
  ...rest
}: PressableProps) {
  const { play } = useDemo();
  return (
    <button
      type="button"
      {...rest}
      data-tour={tour}
      data-feedback={feedback}
      className={`k-press ${className}`}
      onClick={(e) => {
        // The tour's synthetic click already made its own sound.
        if (e.isTrusted && sound) play(sound);
        onPress?.();
      }}
    >
      {children}
    </button>
  );
}

/* ══════════════════════════════════ Stack ═════════════════════════════════
   iOS push navigation. Screens stay mounted underneath, so going back returns
   to the same scroll position and the same state, like the real thing. */

type Entry = { key: number; name: string; params: unknown };

type NavApi = {
  push: (name: string, params?: unknown) => void;
  pop: () => void;
  /** Back to the root screen. */
  popToRoot: () => void;
  /** Swap the whole stack for one screen (after a completed flow). */
  reset: (name: string, params?: unknown) => void;
  depth: number;
};

const NavContext = createContext<NavApi | null>(null);

export function useNav(): NavApi {
  const ctx = useContext(NavContext);
  if (!ctx) throw new Error("useNav must be used inside a Stack");
  return ctx;
}

const PUSH = { type: "spring", stiffness: 380, damping: 38, mass: 0.9 } as const;

export function Stack({
  initial,
  screens,
}: {
  initial: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  screens: Record<string, ComponentType<any>>;
}) {
  const [entries, setEntries] = useState<Entry[]>([{ key: 0, name: initial, params: undefined }]);
  const { play } = useDemo();

  const api = useMemo<NavApi>(() => {
    let next = 1;
    return {
      push: (name, params) => {
        play("swoosh", { volume: 0.5 });
        setEntries((list) => [...list, { key: Date.now() + next++, name, params }]);
      },
      pop: () => setEntries((list) => (list.length > 1 ? list.slice(0, -1) : list)),
      popToRoot: () => setEntries((list) => list.slice(0, 1)),
      reset: (name, params) => setEntries([{ key: Date.now() + next++, name, params }]),
      depth: 0,
    };
  }, [play]);

  const top = entries.length - 1;

  return (
    <div className="k-stack">
      <AnimatePresence initial={false}>
        {entries.map((entry, i) => {
          const Screen = screens[entry.name];
          const covered = i < top;
          return (
            <motion.div
              key={entry.key}
              className="k-stack__screen"
              data-covered={covered ? "true" : "false"}
              // Only the top two screens are ever visible.
              style={{ zIndex: i, visibility: i < top - 1 ? "hidden" : "visible" }}
              initial={{ x: "100%" }}
              animate={{ x: covered ? "-28%" : "0%" }}
              exit={{ x: "100%" }}
              transition={PUSH}
              inert={covered}
            >
              <NavContext.Provider value={{ ...api, depth: i }}>
                <Screen params={entry.params} />
              </NavContext.Provider>
              <motion.span
                className="k-stack__dim"
                initial={false}
                animate={{ opacity: covered ? 1 : 0 }}
                transition={PUSH}
              />
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}

/* ══════════════════════════════════ Sheet ═════════════════════════════════
   A bottom sheet over everything, tab bar included. Drag it down or tap the
   scrim to dismiss. Portals into the device's overlay layer. */

export function Sheet({
  open,
  onClose,
  children,
  /** "auto" hugs its content; "large" leaves only the top of the screen. */
  detent = "auto",
  className = "",
  style,
}: {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  detent?: "auto" | "large";
  className?: string;
  style?: CSSProperties;
}) {
  const { overlay, play } = useDemo();
  const onDragEnd = useCallback(
    (_: unknown, info: PanInfo) => {
      if (info.offset.y > 110 || info.velocity.y > 600) onClose();
    },
    [onClose],
  );

  useEffect(() => {
    if (open) play("sheet", { volume: 0.6 });
  }, [open, play]);

  if (!overlay.current) return null;
  return createPortal(
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            key="scrim"
            className="k-sheet__scrim"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={onClose}
          />
          <motion.div
            key="sheet"
            className={`k-sheet ${className}`}
            data-detent={detent}
            style={style}
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", stiffness: 360, damping: 36 }}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={onDragEnd}
          >
            <span className="k-sheet__grabber" aria-hidden="true" />
            {children}
          </motion.div>
        </>
      )}
    </AnimatePresence>,
    overlay.current,
  );
}

/* ═════════════════════════════════ TabBar ═════════════════════════════════
   The interactive counterpart of the static ios TabBar; same markup, so it
   inherits the same metrics from ios-kit.css. */

export function Tabs<T extends string>({
  items,
  value,
  onChange,
}: {
  items: { id: T; label: string; icon: Glyph; badge?: number }[];
  value: T;
  onChange: (id: T) => void;
}) {
  return (
    <nav className="ios-tabbar k-tabs">
      {items.map(({ id, label, icon: Icon, badge }) => (
        <Pressable
          key={id}
          tour={`tab-${id}`}
          className="ios-tab"
          feedback="none"
          sound="tick"
          data-on={id === value ? "true" : "false"}
          onPress={() => onChange(id)}
        >
          <Icon />
          <span>{label}</span>
          {badge ? <i className="k-tabs__badge">{badge}</i> : null}
        </Pressable>
      ))}
    </nav>
  );
}

/** The scrolling region of a screen. Keeps wheel and touch scrolling inside
 *  the phone instead of handing it to the page when it reaches an end. */
export const Scroll = ({
  children,
  className = "",
  tour,
}: {
  children: ReactNode;
  className?: string;
  tour?: string;
}) => (
  <div className={`ios-scroll k-scroll ${className}`} data-tour={tour}>
    {children}
  </div>
);
