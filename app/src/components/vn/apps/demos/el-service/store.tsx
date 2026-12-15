import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useDemo } from "../../kit";

/**
 * The one piece of state the whole app shares: the customer's current case and
 * where it is in its life. Screens read it and call the actions; the timeline
 * (electrician accepts, drives, arrives, quotes, works) runs from here so it
 * keeps going whichever screen is on top.
 */

export type Phase =
  | "none"
  | "booked"
  | "onway"
  | "arrived"
  | "inspecting"
  | "quoted"
  | "working"
  | "done";

const ORDER: Phase[] = [
  "none",
  "booked",
  "onway",
  "arrived",
  "inspecting",
  "quoted",
  "working",
  "done",
];
export const reached = (phase: Phase, at: Phase) => ORDER.indexOf(phase) >= ORDER.indexOf(at);

export type Draft = { category: string | null; photo: boolean; note: string };
export type Slot = { id: string; label: string; urgent: boolean; fee: number };

export type Job = {
  phase: Phase;
  category: string;
  photo: boolean;
  note: string;
  slot: Slot;
  /** Minutes until arrival while driving. */
  eta: number;
  /** 0..1 along the route. */
  drive: number;
  /** Finished steps of the work checklist, 0..3. */
  workStep: number;
  /** The optional line on the quote. */
  extra: boolean;
  rating: number;
};

export type TabId = "home" | "cases" | "account";

type Store = {
  tab: TabId;
  setTab: (t: TabId) => void;
  draft: Draft;
  setDraft: (patch: Partial<Draft>) => void;
  camera: boolean;
  setCamera: (open: boolean) => void;
  job: Job | null;
  /** Status bar clock; follows the case so the time-lapse reads honestly. */
  clock: string;
  book: (slot: Slot) => void;
  /** The case screen is open: make sure the timeline is running. */
  track: () => void;
  setExtra: (on: boolean) => void;
  approve: () => void;
  rate: (n: number) => void;
};

const Ctx = createContext<Store | null>(null);
export const useEl = () => {
  const s = useContext(Ctx);
  if (!s) throw new Error("useEl outside ElProvider");
  return s;
};

const EMPTY: Draft = { category: null, photo: false, note: "" };

const DRIVE = [
  { eta: 12, drive: 0.03 },
  { eta: 10, drive: 0.21 },
  { eta: 7, drive: 0.42 },
  { eta: 5, drive: 0.62 },
  { eta: 3, drive: 0.8 },
  { eta: 1, drive: 0.94 },
];
export const DRIVE_TICK = 1000;

const CLOCK: Record<Phase, string> = {
  none: "9:41",
  booked: "9:41",
  onway: "9:42",
  arrived: "9:54",
  inspecting: "9:54",
  quoted: "10:02",
  working: "10:06",
  done: "10:48",
};

export function ElProvider({ children }: { children: ReactNode }) {
  const { after, notify, play, instant } = useDemo();
  const [tab, setTab] = useState<TabId>("home");
  const [draft, setDraftState] = useState<Draft>(EMPTY);
  const [camera, setCamera] = useState(false);
  const [job, setJob] = useState<Job | null>(null);

  // A second booking must not be driven by the first one's timers.
  const run = useRef(0);
  const started = useRef(false);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const patch = useCallback((id: number, p: Partial<Job>) => {
    if (run.current !== id) return;
    setJob((j) => (j ? { ...j, ...p } : j));
  }, []);

  /* Run now, or as soon as a chapter jump has finished fast-forwarding. Used
     where a chapter opens on something that should be watched arriving. */
  const whenLive = useCallback(
    (fn: () => void) => {
      const loop = () => {
        if (!alive.current) return;
        if (instant()) requestAnimationFrame(loop);
        else fn();
      };
      loop();
    },
    [instant],
  );

  const dispatch = useCallback(
    (id: number) => {
      if (run.current !== id || started.current) return;
      started.current = true;
      after(2200, () => {
        patch(id, { phase: "onway", ...DRIVE[0] });
        if (run.current === id) {
          notify({ title: "Jonas er på vej", body: "Ankommer om ca. 12 min. Følg ham på kortet." });
        }
        const tick = (i: number) =>
          after(DRIVE_TICK, () => {
            if (run.current !== id) return;
            if (i < DRIVE.length) {
              patch(id, DRIVE[i]);
              tick(i + 1);
              return;
            }
            patch(id, { phase: "arrived", drive: 1, eta: 0 });
            play("doorbell");
            after(1600, () => {
              patch(id, { phase: "inspecting" });
              after(2100, () => {
                patch(id, { phase: "quoted" });
                // The customer is watching the case, so a chime is enough.
                if (run.current === id) play("notify");
              });
            });
          });
        tick(1);
      });
    },
    [after, notify, patch, play],
  );

  const book = useCallback(
    (slot: Slot) => {
      run.current += 1;
      started.current = false;
      const id = run.current;
      setJob({
        phase: "booked",
        category: draft.category ?? "other",
        photo: draft.photo,
        note: draft.note.trim(),
        slot,
        eta: 12,
        drive: 0,
        workStep: 0,
        extra: false,
        rating: 0,
      });
      setDraftState(EMPTY);
      whenLive(() => dispatch(id));
    },
    [dispatch, draft, whenLive],
  );

  const track = useCallback(() => dispatch(run.current), [dispatch]);

  const approve = useCallback(() => {
    const id = run.current;
    patch(id, { phase: "working", workStep: 0 });
    whenLive(() => {
      after(1100, () => patch(id, { workStep: 1 }));
      after(2200, () => patch(id, { workStep: 2 }));
      after(3300, () => patch(id, { workStep: 3 }));
      after(4100, () => {
        patch(id, { phase: "done" });
        if (run.current === id) play("success");
      });
    });
  }, [after, patch, play, whenLive]);

  const store = useMemo<Store>(
    () => ({
      tab,
      setTab,
      draft,
      setDraft: (p) => setDraftState((d) => ({ ...d, ...p })),
      camera,
      setCamera,
      job,
      clock: CLOCK[job?.phase ?? "none"],
      book,
      track,
      setExtra: (on) => setJob((j) => (j ? { ...j, extra: on } : j)),
      approve,
      rate: (n) => setJob((j) => (j ? { ...j, rating: n } : j)),
    }),
    [approve, book, camera, draft, job, tab, track],
  );

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

/* ───────────────────────────────── data ────────────────────────────────── */

export const CASE_NO = "4821";

export const kr = (n: number) =>
  `${n.toLocaleString("da-DK", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} kr.`;

export const EXTRA_PRICE = 160;

export function quoteLines(job: Job) {
  const lines = [
    { name: "HPFI-afbryder 40 A, type A", qty: "1 stk.", price: 645 },
    { name: "Montering og test", qty: "1 time", price: 600 },
    { name: job.slot.urgent ? "Akut udkald" : "Udkald", qty: "", price: job.slot.fee },
  ];
  if (job.extra) lines.push({ name: "Ny mærkning af grupper", qty: "", price: EXTRA_PRICE });
  const sub = lines.reduce((s, l) => s + l.price, 0);
  const vat = Math.round(sub * 0.25);
  return { lines, sub, vat, total: sub + vat };
}
