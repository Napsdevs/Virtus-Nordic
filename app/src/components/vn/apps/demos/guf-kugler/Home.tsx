import { useEffect, useState } from "react";
import { motion } from "motion/react";
import IcecreamIcon from "@material-symbols/svg-400/outlined/icecream.svg?react";
import ReceiptIcon from "@material-symbols/svg-400/outlined/receipt_long.svg?react";
import LoyaltyIcon from "@material-symbols/svg-400/outlined/loyalty.svg?react";
import ChevronIcon from "@material-symbols/svg-400/outlined/chevron_right.svg?react";
import EcoIcon from "@material-symbols/svg-400/outlined/eco.svg?react";
import RedeemIcon from "@material-symbols/svg-400/outlined/redeem.svg?react";
import CakeIcon from "@material-symbols/svg-400/outlined/cake.svg?react";
import StarIcon from "@material-symbols/svg-400/outlined/star.svg?react";
import ReplayIcon from "@material-symbols/svg-400/outlined/replay.svg?react";
import { Pressable, Scroll, Sheet, Tabs, useNav } from "../../kit";
import {
  FLAVOURS,
  IMG,
  PAST,
  SHOP,
  SPECIALS,
  USUAL,
  itemPrice,
  itemTitle,
  priceOf,
  type Build,
  type Flavour,
  type Item,
  type Special,
} from "./data";
import { Sundae, Thumb } from "./Sundae";
import { CARD_SIZE, useStore, type Order } from "./store";

const KIND = { gelato: "Gelato", sorbet: "Sorbet" } as const;

const FILTERS = [
  { id: "alle", label: "Alle", test: () => true },
  { id: "gelato", label: "Gelato", test: (f: Flavour) => f.kind === "gelato" },
  { id: "sorbet", label: "Sorbet", test: (f: Flavour) => f.kind === "sorbet" },
] as const;

export const STATUS_LINE = [
  "Ordren er modtaget",
  "Vi forkæler din is",
  "Klar i isbaren",
  "Udleveret",
] as const;

const HERO: Build = {
  container: "kraemmerhus",
  scoops: ["jordbaer", "pistacie"],
  toppings: ["gufvanilje"],
};

/* ───────────────────────────────── I dag ───────────────────────────────── */

function Today() {
  const nav = useNav();
  const { setTab, shown, order } = useStore();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["id"]>("alle");
  const [open, setOpen] = useState<Flavour | null>(null);
  const [last, setLast] = useState<Flavour>(FLAVOURS[0]);
  const test = FILTERS.find((f) => f.id === filter)!.test;
  const shownFlavours = FLAVOURS.filter(test);
  const detail = open ?? last;
  const [spOpen, setSpOpen] = useState<Special | null>(null);
  const [spLast, setSpLast] = useState<Special>(SPECIALS[0]);
  const sp = spOpen ?? spLast;

  return (
    <>
      <Scroll className="gf-today">
        <header className="gf-top">
          <div>
            <h1 className="gf-wordmark">
              Guf <i>&amp;</i> Kugler
            </h1>
            <p className="gf-open">
              <i />
              Åbent til {SHOP.closes} · {SHOP.street}
            </p>
          </div>
          <Pressable tour="club-chip" className="gf-chip-club" onPress={() => setTab("klub")}>
            <LoyaltyIcon />
            <b>
              {shown}/{CARD_SIZE}
            </b>
          </Pressable>
        </header>

        {order && order.status < 3 && (
          <Pressable
            tour="live-order"
            className="gf-live"
            feedback="dim"
            onPress={() => nav.push("ticket")}
          >
            <span className="gf-live__dot" data-ready={order.status === 2 ? "true" : "false"} />
            <span>
              <b>{STATUS_LINE[order.status]}</b>
              <small>
                Ordre {order.no} · {order.slot}
              </small>
            </span>
            <ChevronIcon />
          </Pressable>
        )}

        <Pressable tour="hero-build" className="gf-hero" onPress={() => nav.push("builder")}>
          <span className="gf-hero__text">
            <small>Vi forkæler din is</small>
            <strong>
              Byg din
              <br />
              egen is
            </strong>
            <span className="gf-hero__cta">
              Start her
              <ChevronIcon />
            </span>
          </span>
          <Sundae build={HERO} scale={0.47} className="gf-hero__ice" />
        </Pressable>

        <Pressable
          tour="usual"
          className="gf-usual"
          feedback="dim"
          onPress={() => nav.push("builder", { build: USUAL })}
        >
          <span className="gf-usual__ice">
            <Sundae build={USUAL} scale={0.16} />
          </span>
          <span className="gf-usual__text">
            <small>Din sædvanlige</small>
            <b>Pistacie og lakrids</b>
          </span>
          <span className="gf-usual__go">
            <ReplayIcon />
            {priceOf(USUAL).total} kr
          </span>
        </Pressable>

        <div className="gf-sec">
          <h2>I isbaren i dag</h2>
          <span>Håndrørt i Nibe</span>
        </div>

        <div className="gf-filters">
          {FILTERS.map((f) => (
            <Pressable
              key={f.id}
              tour={`filter-${f.id}`}
              className="gf-filter"
              sound="tick"
              data-on={f.id === filter ? "true" : "false"}
              onPress={() => setFilter(f.id)}
            >
              {f.label}
            </Pressable>
          ))}
        </div>

        <div className="gf-grid">
          {shownFlavours.map((f, i) => (
            <motion.div
              key={`${filter}-${f.id}`}
              initial={{ opacity: 0, y: 14, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ delay: i * 0.035, type: "spring", stiffness: 380, damping: 28 }}
            >
              <Pressable
                tour={`flavour-${f.id}`}
                className="gf-card"
                style={{ ["--soft" as string]: f.soft, ["--tint" as string]: f.tint }}
                onPress={() => {
                  setLast(f);
                  setOpen(f);
                }}
              >
                <span className="gf-card__img">
                  <img src={`${IMG}/${f.id}.webp`} alt="" draggable={false} />
                </span>
                {f.tag && <em className="gf-card__tag">{f.tag}</em>}
                <b>{f.name}</b>
                <small>{f.note}</small>
              </Pressable>
            </motion.div>
          ))}
        </div>

        <div className="gf-sec">
          <h2>Husets specialiteter</h2>
        </div>
        <div className="gf-specials">
          {SPECIALS.map((x) => (
            <Pressable
              key={x.id}
              tour={`special-${x.id}`}
              className="gf-special"
              onPress={() => {
                setSpLast(x);
                setSpOpen(x);
              }}
            >
              <span className="gf-special__img">
                <img src={`${IMG}/sp-${x.id}.webp`} alt="" draggable={false} />
              </span>
              <b>{x.short}</b>
              <small>{x.price} kr</small>
            </Pressable>
          ))}
        </div>

        <p className="gf-foot">
          Vores is er håndrørt på økologisk sødmælk og fløde i ismejeriet i Nibe. Spørg altid en
          isforkæler, hvis du har en allergi.
        </p>
        <p className="gf-foot gf-foot--award">
          Kåret til Danmarks bedste ishus 2018, 2022, 2023, 2024 og 2025
        </p>
      </Scroll>

      <Sheet open={open !== null} onClose={() => setOpen(null)}>
        <div
          className="gf-fsheet"
          style={{ ["--soft" as string]: detail.soft, ["--tint" as string]: detail.tint }}
        >
          <div className="gf-fsheet__img">
            <img src={`${IMG}/${detail.id}.webp`} alt="" draggable={false} />
          </div>
          <p className="gf-fsheet__kind">
            {KIND[detail.kind]}
            {detail.kind === "sorbet" && (
              <span>
                <EcoIcon />
                Vegansk
              </span>
            )}
          </p>
          <h3>{detail.name}</h3>
          <p className="gf-fsheet__desc">{detail.desc}</p>
          <p className="gf-fsheet__all">
            <span>Allergener</span>
            {detail.allergens}
          </p>
          <Pressable
            tour="flavour-add"
            className="gf-cta"
            onPress={() => {
              setOpen(null);
              nav.push("builder", { start: detail.id });
            }}
          >
            Byg en is med {detail.short.toLowerCase()}
          </Pressable>
        </div>
      </Sheet>

      <Sheet open={spOpen !== null} onClose={() => setSpOpen(null)}>
        <div className="gf-fsheet gf-fsheet--photo">
          <div className="gf-fsheet__photo">
            <img src={`${IMG}/sp-${sp.id}.webp`} alt="" draggable={false} />
          </div>
          <p className="gf-fsheet__kind">Specialitet</p>
          <h3>{sp.name}</h3>
          <p className="gf-fsheet__desc">{sp.desc}</p>
          <Pressable
            tour="special-add"
            className="gf-cta gf-cta--split gf-fsheet__go"
            onPress={() => {
              setSpOpen(null);
              nav.push("checkout", { item: { kind: "special", id: sp.id }, free: false });
            }}
          >
            <span>Bestil til afhentning</span>
            <span>{sp.price} kr</span>
          </Pressable>
        </div>
      </Sheet>
    </>
  );
}

/** Order the same thing again: an ice reopens in the builder, ready to tweak. */
function useAgain() {
  const nav = useNav();
  return (item: Item) =>
    item.kind === "is"
      ? nav.push("builder", { build: item.build })
      : nav.push("checkout", { item, free: false });
}

/* ───────────────────────────────── Ordrer ──────────────────────────────── */

function ActiveOrder({ order }: { order: Order }) {
  const nav = useNav();
  return (
    <Pressable tour="order-open" className="gf-active" onPress={() => nav.push("ticket")}>
      <span className="gf-active__ice">
        <Thumb item={order.item} scale={0.2} />
      </span>
      <span className="gf-active__text">
        <small>Ordre {order.no}</small>
        <b>{STATUS_LINE[order.status]}</b>
        <span>
          {itemTitle(order.item)} · {order.slot}
        </span>
      </span>
      <ChevronIcon />
    </Pressable>
  );
}

function Orders() {
  const again = useAgain();
  const { order } = useStore();
  return (
    <Scroll className="gf-page">
      <h1 className="gf-title">Ordrer</h1>
      {order && order.status < 3 ? (
        <>
          <p className="gf-label">I gang</p>
          <ActiveOrder order={order} />
        </>
      ) : null}
      <p className="gf-label">Tidligere</p>
      <div className="gf-list">
        {order && order.status === 3 && (
          <div className="gf-past">
            <span className="gf-past__ice">
              <Thumb item={order.item} scale={0.15} />
            </span>
            <span className="gf-past__text">
              <b>{itemTitle(order.item)}</b>
              <small>I dag · {order.total} kr</small>
            </span>
            <Pressable
              className="gf-again"
              onPress={() => again(order.item)}
            >
              Igen
            </Pressable>
          </div>
        )}
        {PAST.map((p) => (
          <div key={p.id} className="gf-past">
            <span className="gf-past__ice">
              <Thumb item={p.item} scale={0.15} />
            </span>
            <span className="gf-past__text">
              <b>{itemTitle(p.item)}</b>
              <small>
                {p.when} · {itemPrice(p.item).total} kr
              </small>
            </span>
            <Pressable
              tour={`again-${p.id}`}
              className="gf-again"
              onPress={() => again(p.item)}
            >
              Igen
            </Pressable>
          </div>
        ))}
      </div>
    </Scroll>
  );
}

/* ────────────────────────────────── Klub ───────────────────────────────── */

const TILT = [-8, 5, -3, 9, -6, 4, -10, 7, -4, 6];
const CONFETTI = Array.from({ length: 18 }, (_, i) => {
  const a = (i / 18) * Math.PI * 2 + (i % 2 ? 0.2 : -0.1);
  const d = 70 + ((i * 37) % 60);
  return {
    x: Math.cos(a) * d,
    y: Math.sin(a) * d * 0.7 - 20,
    c: ["#d2386c", "#a8b46a", "#ecd94e", "#dfa55a", "#ec5757"][i % 5],
    r: (i * 47) % 180,
  };
});

function Club({ active }: { active: boolean }) {
  const nav = useNav();
  const { stamps, shown, reward, showStamps, setTab } = useStore();
  const [fresh, setFresh] = useState<number | null>(null);

  useEffect(() => {
    if (active && shown < stamps) showStamps();
  }, [active, shown, stamps, showStamps]);

  // Remember which stamp just landed, so only that one plays the thump.
  const [prev, setPrev] = useState(shown);
  if (prev !== shown) {
    setPrev(shown);
    setFresh(shown > prev ? shown - 1 : null);
  }

  const full = shown >= CARD_SIZE;
  const left = CARD_SIZE - shown;

  return (
    <Scroll className="gf-page">
      <h1 className="gf-title">Klubben</h1>

      <div
        className="gf-stampcard"
        data-full={full ? "true" : "false"}
        data-shake={fresh !== null ? "true" : "false"}
        key={`card-${fresh}`}
      >
        <div className="gf-stampcard__head">
          <span>
            <small>Isnyderkort</small>
            <b>Freja Holm</b>
          </span>
          <em>
            {shown}
            <i>/{CARD_SIZE}</i>
          </em>
        </div>
        <div className="gf-stamps" data-tour="stamp-card">
          {Array.from({ length: CARD_SIZE }, (_, i) => {
            const on = i < shown;
            const gift = i === CARD_SIZE - 1;
            return (
              <span key={i} className="gf-slot" data-gift={gift ? "true" : "false"}>
                {gift && !on ? <RedeemIcon /> : null}
                {on && (
                  <span
                    className="gf-stamp"
                    data-fresh={fresh === i ? "true" : "false"}
                    style={{ rotate: `${TILT[i]}deg` }}
                  >
                    <IcecreamIcon />
                  </span>
                )}
              </span>
            );
          })}
        </div>
        <p className="gf-stampcard__foot">
          {full
            ? "Kortet er fuldt. Din næste kugle er på os."
            : `${left} ${left === 1 ? "stempel" : "stempler"} til en gratis kugle`}
        </p>
        {full && fresh !== null && (
          <span className="gf-confetti" aria-hidden="true">
            {CONFETTI.map((c, i) => (
              <i
                key={i}
                style={{
                  ["--x" as string]: `${c.x}px`,
                  ["--y" as string]: `${c.y}px`,
                  ["--r" as string]: `${c.r}deg`,
                  background: c.c,
                }}
              />
            ))}
          </span>
        )}
      </div>

      {reward && (
        <motion.div
          className="gf-voucher"
          data-tour="voucher"
          initial={{ opacity: 0, y: 26, scale: 0.92 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ type: "spring", stiffness: 300, damping: 20 }}
        >
          <span className="gf-voucher__icon">
            <RedeemIcon />
          </span>
          <span className="gf-voucher__text">
            <b>Gratis kugle</b>
            <small>Gælder i Aalborg og Nibe</small>
          </span>
          <Pressable
            tour="voucher-use"
            className="gf-voucher__use"
            onPress={() => {
              setTab("idag");
              nav.push("builder", { free: true });
            }}
          >
            Brug nu
          </Pressable>
        </motion.div>
      )}

      <p className="gf-label">Dine fordele</p>
      <div className="gf-list">
        <div className="gf-perk">
          <span className="gf-perk__icon" data-c="1">
            <CakeIcon />
          </span>
          <span>
            <b>Fødselsdagsis</b>
            <small>Vi forkæler dig med en is i din fødselsdagsuge</small>
          </span>
        </div>
        <div className="gf-perk">
          <span className="gf-perk__icon" data-c="2">
            <StarIcon />
          </span>
          <span>
            <b>Dagens isbar</b>
            <small>Få besked, når din favorit er i isbaren</small>
          </span>
        </div>
      </div>

      <p className="gf-label">Seneste stempler</p>
      <div className="gf-list">
        {PAST.map((p) => (
          <div key={p.id} className="gf-visit">
            <span>{p.when.split(" · ")[0]}</span>
            <small>{itemTitle(p.item)}</small>
            <em>+1</em>
          </div>
        ))}
      </div>
    </Scroll>
  );
}

/* ─────────────────────────────── root screen ───────────────────────────── */

export function HomeScreen() {
  const { tab, setTab, order } = useStore();
  return (
    <div className="gf-root">
      <div className="gf-pane" hidden={tab !== "idag"}>
        <Today />
      </div>
      <div className="gf-pane" hidden={tab !== "ordrer"}>
        <Orders />
      </div>
      <div className="gf-pane" hidden={tab !== "klub"}>
        <Club active={tab === "klub"} />
      </div>
      <Tabs
        value={tab}
        onChange={setTab}
        items={[
          { id: "idag", label: "I dag", icon: IcecreamIcon },
          {
            id: "ordrer",
            label: "Ordrer",
            icon: ReceiptIcon,
            badge: order && order.status < 3 ? 1 : undefined,
          },
          { id: "klub", label: "Klub", icon: LoyaltyIcon },
        ]}
      />
      <div className="gf-homepad" />
    </div>
  );
}
