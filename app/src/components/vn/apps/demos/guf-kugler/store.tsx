import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import { useDemo } from "../../kit";
import type { Build } from "./data";

export type TabId = "idag" | "ordrer" | "klub";

/** 0 received, 1 being scooped, 2 ready at the hatch, 3 handed over. */
export type OrderStatus = 0 | 1 | 2 | 3;

export type Order = {
  no: number;
  build: Build;
  total: number;
  slot: string;
  status: OrderStatus;
};

export const CARD_SIZE = 10;

type Store = {
  tab: TabId;
  setTab: (tab: TabId) => void;
  order: Order | null;
  placeOrder: (o: { build: Build; total: number; slot: string; free: boolean }) => void;
  /** Stamps earned, and how many of them the card has already shown landing. */
  stamps: number;
  shown: number;
  /** A full card has been turned into a free scoop that is waiting to be used. */
  reward: boolean;
  /** The club tab is on screen: let any new stamp land. */
  showStamps: () => void;
  /** Status bar and home indicator colour for the screen on top. */
  tone: "dark" | "light";
  setTone: (tone: "dark" | "light") => void;
};

const Ctx = createContext<Store | null>(null);

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error("store missing");
  return s;
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const { after, play, notify } = useDemo();
  const [tab, setTab] = useState<TabId>("idag");
  const [order, setOrder] = useState<Order | null>(null);
  const [stamps, setStamps] = useState(CARD_SIZE - 1);
  const [shown, setShown] = useState(CARD_SIZE - 1);
  const [reward, setReward] = useState(false);
  const [tone, setTone] = useState<"dark" | "light">("dark");
  const orderNo = useRef(46);
  const landing = useRef(false);
  const stampsRef = useRef(stamps);
  stampsRef.current = stamps;
  const shownRef = useRef(shown);
  shownRef.current = shown;

  const placeOrder = useCallback<Store["placeOrder"]>(
    ({ build, total, slot, free }) => {
      orderNo.current += 1;
      const no = orderNo.current;
      setOrder({ no, build, total, slot, status: 0 });
      if (free) {
        // The full card was spent on this order; a fresh one starts.
        setReward(false);
        setStamps(0);
        setShown(0);
      }
      // Kept short on purpose: the device hands the app back to the tour after
      // nine untouched seconds, and a visitor's own order should finish first.
      const step = (status: OrderStatus) =>
        setOrder((o) => (o && o.no === no ? { ...o, status } : o));
      after(1600, () => {
        step(1);
        play("pop", { volume: 0.5 });
      });
      after(3600, () => {
        step(2);
        play("ready");
        notify({ title: "Din is er klar", body: `Ordre ${no} står klar ved lugen i Bispensgade.` });
      });
      after(6000, () => {
        step(3);
        play("crunch", { volume: 0.7 });
        setStamps((n) => Math.min(CARD_SIZE, n + 1));
      });
    },
    [after, notify, play],
  );

  const showStamps = useCallback(() => {
    if (landing.current || shownRef.current >= stampsRef.current) return;
    landing.current = true;
    after(700, () => {
      landing.current = false;
      const n = stampsRef.current;
      setShown(n);
      play("stamp");
      if (n >= CARD_SIZE) {
        after(1150, () => {
          setReward(true);
          play("success");
        });
      }
    });
  }, [after, play]);

  const value = useMemo<Store>(
    () => ({ tab, setTab, order, placeOrder, stamps, shown, reward, showStamps, tone, setTone }),
    [tab, order, placeOrder, stamps, shown, reward, showStamps, tone],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
