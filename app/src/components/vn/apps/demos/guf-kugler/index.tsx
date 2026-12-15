import { HomeIndicator, StatusBar } from "../../ios";
import { Stack, type DemoModule, type TourStep } from "../../kit";
import { BuilderScreen } from "./Builder";
import { CheckoutScreen } from "./Checkout";
import { HomeScreen } from "./Home";
import { TicketScreen } from "./Ticket";
import { StoreProvider, useStore } from "./store";
import "./styles.css";

/**
 * Guf & Kugler: pre-order an ice cream and collect it without queueing.
 *
 *   home      three tabs: today's flavours, orders, the club stamp card
 *   builder   kræmmerhus or bæger, up to three scoops, guf and drys
 *   checkout  collection time, the shop, payment sheet
 *   ticket    the live order, from received to handed over
 */

function Chrome() {
  const { tone } = useStore();
  return (
    <>
      <div className="gf-sb" data-tone={tone}>
        <StatusBar time="14:02" />
      </div>
      <div className="gf-hi" data-tone={tone}>
        <HomeIndicator />
      </div>
    </>
  );
}

function App() {
  return (
    <StoreProvider>
      <div className="gf-app">
        <Stack
          initial="home"
          screens={{
            home: HomeScreen,
            builder: BuilderScreen,
            checkout: CheckoutScreen,
            ticket: TicketScreen,
          }}
        />
        <Chrome />
      </div>
    </StoreProvider>
  );
}

const tour: TourStep[] = [
  { do: "chapter", id: "flavours" },
  { do: "wait", ms: 1700 },
  { do: "scroll", target: "filter-sorbet", align: "center" },
  { do: "wait", ms: 500 },
  { do: "tap", target: "filter-sorbet" },
  { do: "wait", ms: 1200 },
  { do: "tap", target: "filter-alle" },
  { do: "wait", ms: 600 },
  { do: "tap", target: "flavour-pistacie" },
  { do: "wait", ms: 2000 },
  { do: "tap", target: "flavour-add" },

  { do: "chapter", id: "build" },
  { do: "wait", ms: 1200 },
  { do: "tap", target: "pick-lakrids" },
  { do: "wait", ms: 750 },
  { do: "tap", target: "pick-solbaer" },
  { do: "wait", ms: 950 },
  { do: "tap", target: "top-gufvanilje" },
  { do: "wait", ms: 700 },
  { do: "tap", target: "top-bolsche" },
  { do: "wait", ms: 1700 },
  { do: "tap", target: "builder-next" },

  { do: "chapter", id: "collect" },
  { do: "wait", ms: 1400 },
  { do: "tap", target: "slot-1415" },
  { do: "wait", ms: 900 },
  { do: "tap", target: "pay" },
  { do: "wait", ms: 1200 },

  // The chapter opens on the payment itself, so jumping here plays the whole
  // order through in real time instead of arriving after it.
  { do: "chapter", id: "order" },
  { do: "tap", target: "pay-confirm" },
  { do: "waitFor", target: "ticket-ready", timeout: 12000 },
  { do: "wait", ms: 2000 },
  { do: "waitFor", target: "see-stamp", timeout: 9000 },
  { do: "wait", ms: 1700 },

  { do: "chapter", id: "club" },
  { do: "tap", target: "see-stamp" },
  { do: "waitFor", target: "voucher", timeout: 6000 },
  { do: "wait", ms: 5200 },
];

export const demo: DemoModule = {
  App,
  tour,
  sounds: {
    plop: "/apps/guf-kugler/sfx/plop.mp3",
    crunch: "/apps/guf-kugler/sfx/crunch.mp3",
    ready: "/apps/guf-kugler/sfx/ready.mp3",
    stamp: "/apps/guf-kugler/sfx/stamp.mp3",
  },
};
