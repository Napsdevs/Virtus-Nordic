import { useState } from "react";
import CoffeeIcon from "@material-symbols/svg-400/outlined/local_cafe.svg?react";
import ReceiptIcon from "@material-symbols/svg-400/outlined/receipt_long.svg?react";
import { NavBar, StatusBar, HomeIndicator } from "../../ios";
import {
  Pressable,
  Scroll,
  Sheet,
  Stack,
  Tabs,
  useDemo,
  useNav,
  useTourValue,
  type DemoMeta,
  type DemoModule,
  type TourStep,
} from "../../kit";
import "./styles.css";

/**
 * KIT REFERENCE APP — not a client concept and not shown on the site.
 *
 * A deliberately small coffee-order app that uses every kit feature once, so
 * a new demo can be written by reading one file:
 *
 *   Stack + useNav      push / pop / reset between screens
 *   Tabs                the interactive tab bar
 *   Pressable           every tappable thing, named for the tour with `tour`
 *   Sheet               a bottom sheet in the device's overlay layer
 *   useDemo().after     the ONLY timer a demo may use (the tour collapses it)
 *   useDemo().notify    an iOS notification banner
 *   useDemo().play      sound
 *   useTourValue        a control the tour drives with a `set` step
 *
 * Open it at /lab/demo?app=_reference.
 */

const MENU = [
  { id: "flat", name: "Flat white", note: "Dobbelt shot, dampet mælk", price: 42 },
  { id: "filter", name: "Filterkaffe", note: "Dagens bønne fra Etiopien", price: 32 },
  { id: "cortado", name: "Cortado", note: "Lige dele espresso og mælk", price: 38 },
  { id: "chai", name: "Chai latte", note: "Husets krydderiblanding", price: 44 },
] as const;
type Item = (typeof MENU)[number];

const SIZES = ["Lille", "Mellem", "Stor"];

function MenuScreen() {
  const nav = useNav();
  return (
    <>
      <NavBar title="Menu" eyebrow="Reference Kaffebar" />
      <Scroll>
        <div className="rf-list">
          {MENU.map((item) => (
            <Pressable
              key={item.id}
              tour={`item-${item.id}`}
              className="rf-row"
              feedback="dim"
              onPress={() => nav.push("detail", item)}
            >
              <span>
                <b>{item.name}</b>
                <small>{item.note}</small>
              </span>
              <em>{item.price} kr</em>
            </Pressable>
          ))}
        </div>
      </Scroll>
    </>
  );
}

function DetailScreen({ params: item }: { params: Item }) {
  const nav = useNav();
  const { after, notify, play } = useDemo();
  const [size, setSize] = useState(0);
  const [sheet, setSheet] = useState(false);
  const [paying, setPaying] = useState(false);

  // The tour sends 0..1; a real finger uses the buttons.
  const sizeRef = useTourValue<HTMLDivElement>((v) => setSize(Math.round(v * 2)));
  const total = item.price + size * 6;

  const pay = () => {
    setPaying(true);
    after(1100, () => {
      play("success");
      setSheet(false);
      nav.reset("done", { item, total });
      after(1800, () =>
        notify({ title: "Din kaffe er klar", body: `${item.name} står ved disken.` }),
      );
    });
  };

  return (
    <>
      <NavBar title={item.name} large={false} back="Menu" />
      <Pressable
        tour="back"
        className="rf-back"
        feedback="none"
        onPress={nav.pop}
        aria-label="Tilbage"
      />
      <Scroll>
        <div className="rf-hero">
          <span className="rf-cup" data-size={size} />
        </div>
        <div className="rf-sizes" data-tour="size" ref={sizeRef}>
          {SIZES.map((label, i) => (
            <Pressable
              key={label}
              className="rf-size"
              sound="tick"
              data-on={i === size ? "true" : "false"}
              onPress={() => setSize(i)}
            >
              {label}
            </Pressable>
          ))}
        </div>
      </Scroll>
      <Pressable tour="add" className="rf-cta" onPress={() => setSheet(true)}>
        Bestil · {total} kr
      </Pressable>

      <Sheet open={sheet} onClose={() => setSheet(false)}>
        <div className="rf-sheet">
          <h3>Din ordre</h3>
          <p>
            <span>
              {item.name}, {SIZES[size].toLowerCase()}
            </span>
            <b>{total} kr</b>
          </p>
          <Pressable tour="pay" className="rf-cta" disabled={paying} onPress={pay}>
            {paying ? <i className="rf-spin" /> : "Betal"}
          </Pressable>
        </div>
      </Sheet>
    </>
  );
}

function DoneScreen({ params }: { params: { item: Item; total: number } }) {
  const nav = useNav();
  return (
    <div className="rf-done">
      <span className="rf-check" />
      <h2>Tak for din ordre</h2>
      <p>
        {params.item.name} · {params.total} kr
      </p>
      <Pressable tour="again" className="rf-link" feedback="dim" onPress={() => nav.reset("menu")}>
        Bestil igen
      </Pressable>
    </div>
  );
}

function OrdersScreen() {
  return (
    <>
      <NavBar title="Ordrer" />
      <Scroll>
        <p className="rf-empty">Ingen tidligere ordrer</p>
      </Scroll>
    </>
  );
}

function App() {
  const [tab, setTab] = useState<"menu" | "orders">("menu");
  return (
    <>
      <StatusBar />
      {/* Both tabs stay mounted so each keeps its own navigation state. */}
      <div className="rf-tab" hidden={tab !== "menu"}>
        <Stack
          initial="menu"
          screens={{ menu: MenuScreen, detail: DetailScreen, done: DoneScreen }}
        />
      </div>
      <div className="rf-tab" hidden={tab !== "orders"}>
        <OrdersScreen />
      </div>
      <Tabs
        value={tab}
        onChange={setTab}
        items={[
          { id: "menu", label: "Menu", icon: CoffeeIcon },
          { id: "orders", label: "Ordrer", icon: ReceiptIcon },
        ]}
      />
      <HomeIndicator />
    </>
  );
}

const tour: TourStep[] = [
  { do: "chapter", id: "menu" },
  { do: "wait", ms: 1400 },
  { do: "tap", target: "item-cortado" },
  { do: "chapter", id: "size" },
  { do: "wait", ms: 900 },
  { do: "set", target: "size", from: 0, to: 1, over: 900 },
  { do: "wait", ms: 700 },
  { do: "chapter", id: "pay" },
  { do: "tap", target: "add" },
  { do: "wait", ms: 900 },
  { do: "tap", target: "pay" },
  { do: "chapter", id: "done" },
  { do: "waitFor", target: "again" },
  { do: "wait", ms: 5200 },
];

export const demo: DemoModule = { App, tour };

export const meta: DemoMeta = {
  id: "_reference",
  name: "Reference Kaffebar",
  category: { da: "Kit-reference", en: "Kit reference" },
  tagline: { da: "Viser alle kittets byggesten.", en: "Shows every part of the kit." },
  chapters: [
    { id: "menu", label: { da: "Menu", en: "Menu" } },
    { id: "size", label: { da: "Størrelse", en: "Size" } },
    { id: "pay", label: { da: "Betaling", en: "Payment" } },
    { id: "done", label: { da: "Kvittering", en: "Receipt" } },
  ],
  theme: {
    "--app-bg": "#f7f3ee",
    "--app-surface": "#ffffff",
    "--app-ink": "#2a211b",
    "--app-ink-soft": "#85776c",
    "--app-accent": "#8a5a36",
    "--app-line": "rgba(42, 33, 27, 0.1)",
    "--app-font-ui": '"Inter", "Segoe UI", sans-serif',
    "--app-font-display": '"Inter", "Segoe UI", sans-serif',
  } as DemoMeta["theme"],
  world: { base: "#2a211b", ink: "#f7f3ee", accent: "#c99a6e", tone: "dark" },
  backdrop: { poster: "/apps/cutting-corner/backdrop.jpg" },
};
