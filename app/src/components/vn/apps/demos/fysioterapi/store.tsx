import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { DONE_AT_START, KLIP_AT_START } from "./data";

export type TabId = "today" | "progress" | "classes" | "messages";
export type Checkin = { pain: number; effort: string };
export type Message = { id: number; from: "me" | "them"; text: string; time: string };

type Store = {
  tab: TabId;
  setTab: (t: TabId) => void;
  done: string[];
  markDone: (id: string) => void;
  checkin: Checkin | null;
  setCheckin: (c: Checkin) => void;
  checkinOpen: boolean;
  setCheckinOpen: (open: boolean) => void;
  booked: string[];
  book: (id: string) => void;
  unbook: (id: string) => void;
  klip: number;
  addKlip: (n: number) => void;
  messages: Message[];
  addMessage: (m: Omit<Message, "id">) => void;
  unread: number;
  clearUnread: () => void;
};

const Ctx = createContext<Store | null>(null);

export const useStore = () => {
  const s = useContext(Ctx);
  if (!s) throw new Error("store missing");
  return s;
};

const FIRST_MESSAGES: Message[] = [
  {
    id: 1,
    from: "me",
    text: "Hej Jakob. Skulderen var lidt øm efter i går, er det normalt?",
    time: "I går 18:12",
  },
  {
    id: 2,
    from: "them",
    text: "Hej Karen. Ja, lidt ømhed dagen efter er helt fint, så længe den er væk igen næste morgen.",
    time: "I går 19:40",
  },
  {
    id: 3,
    from: "them",
    text: "Jeg har lagt en ny øvelse med elastik i dit program i dag. Tag den roligt, og skriv hvordan det går.",
    time: "07:55",
  },
];

export function StoreProvider({ children }: { children: ReactNode }) {
  const [tab, setTab] = useState<TabId>("today");
  const [done, setDone] = useState<string[]>(DONE_AT_START);
  const [checkin, setCheckin] = useState<Checkin | null>(null);
  const [checkinOpen, setCheckinOpen] = useState(false);
  const [booked, setBooked] = useState<string[]>([]);
  const [messages, setMessages] = useState<Message[]>(FIRST_MESSAGES);
  const [unread, setUnread] = useState(1);
  const [klip, setKlip] = useState(KLIP_AT_START);

  const value = useMemo<Store>(
    () => ({
      tab,
      setTab,
      done,
      markDone: (id) => setDone((d) => (d.includes(id) ? d : [...d, id])),
      checkin,
      setCheckin,
      checkinOpen,
      setCheckinOpen,
      booked,
      book: (id) => setBooked((b) => (b.includes(id) ? b : [...b, id])),
      unbook: (id) => setBooked((b) => b.filter((x) => x !== id)),
      klip,
      addKlip: (n) => setKlip((k) => Math.max(0, k + n)),
      messages,
      addMessage: (m) => setMessages((list) => [...list, { ...m, id: list.length + 1 }]),
      unread,
      clearUnread: () => setUnread(0),
    }),
    [tab, done, checkin, checkinOpen, booked, messages, unread, klip],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
