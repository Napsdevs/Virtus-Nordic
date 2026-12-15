import { useState } from "react";
import BackIcon from "@material-symbols/svg-400/outlined/arrow_back_ios_new.svg?react";
import BoltIcon from "@material-symbols/svg-400/outlined/schedule.svg?react";
import WalkIcon from "@material-symbols/svg-400/outlined/directions_walk.svg?react";
import LoyaltyIcon from "@material-symbols/svg-400/outlined/loyalty.svg?react";
import LockIcon from "@material-symbols/svg-400/outlined/lock.svg?react";
import CheckIcon from "@material-symbols/svg-400/outlined/check.svg?react";
import { Pressable, Scroll, Sheet, useDemo, useNav } from "../../kit";
import { SHOP, SLOTS, flavour, itemPrice, itemTitle, special, topping, type Item } from "./data";
import { Thumb } from "./Sundae";
import { useStore } from "./store";

type Params = { item: Item; free: boolean };

/** A drawn street map of the corner the shop sits on. No map provider tiles. */
export function MiniMap() {
  return (
    <svg className="gf-map" viewBox="0 0 358 120" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="358" height="120" fill="#f1e7d8" />
      <path d="M-10 96 C60 84 120 104 190 92 S320 70 370 84 V130 H-10Z" fill="#cfe3ea" />
      <g fill="#e6d8c3">
        <path d="M14 8h66l-6 36H10Z" />
        <path d="M100 4h70l-4 42H96Z" />
        <path d="M194 6h58l6 38h-66Z" />
        <path d="M276 10h70l4 30h-68Z" />
        <path d="M8 58h70l-4 20H12Z" />
        <path d="M250 56h96l-2 14h-90Z" />
      </g>
      <path d="M150 58h78l-2 22h-74Z" fill="#dcebc9" />
      <g stroke="#fffaf2" strokeLinecap="round" fill="none">
        <path d="M-10 51 H370" strokeWidth="9" />
        <path d="M88 -6 L84 88" strokeWidth="7" />
        <path d="M182 -6 L186 51" strokeWidth="7" />
        <path d="M264 -6 L270 82" strokeWidth="6" />
        <path d="M140 51 L134 96" strokeWidth="5" />
      </g>
      <path
        d="M318 108 C300 96 290 70 270 54 S214 52 190 51"
        stroke="#c2185b"
        strokeWidth="3"
        strokeDasharray="1 7"
        strokeLinecap="round"
        fill="none"
      />
      <circle cx="318" cy="108" r="6" fill="#fff" stroke="#3a2118" strokeWidth="3" />
    </svg>
  );
}

export function CheckoutScreen({ params }: { params: Params }) {
  const nav = useNav();
  const { after, play } = useDemo();
  const { placeOrder } = useStore();
  const { item, free } = params;
  const [slot, setSlot] = useState("now");
  const [sheet, setSheet] = useState(false);
  const [pay, setPay] = useState<"idle" | "busy" | "done">("idle");
  const price = itemPrice(item, free);
  const slotLabel = slot === "now" ? "14:10" : (SLOTS.find((s) => s.id === slot)?.label ?? "");

  const confirm = () => {
    if (pay !== "idle") return;
    setPay("busy");
    after(900, () => {
      setPay("done");
      play("success");
      after(700, () => {
        setSheet(false);
        placeOrder({ item, total: price.total, slot: slotLabel, free });
        nav.push("ticket", { fresh: true });
      });
    });
  };

  return (
    <div className="gf-checkout">
      <div className="gf-cnav">
        <Pressable tour="checkout-back" className="gf-round" onPress={nav.pop} aria-label="Tilbage">
          <BackIcon />
        </Pressable>
        <b>Din ordre</b>
        <span />
      </div>

      <Scroll className="gf-checkout__scroll">
        <div className="gf-summary">
          <span className="gf-summary__ice">
            <Thumb item={item} scale={0.24} />
          </span>
          <div className="gf-summary__text">
            <b>{itemTitle(item)}</b>
            {item.kind === "is" ? (
              <ul>
                {item.build.scoops.map((id, i) => (
                  <li key={i}>
                    <i style={{ background: flavour(id).tint }} />
                    {flavour(id).name}
                  </li>
                ))}
                {item.build.toppings.map((id) => (
                  <li key={id} className="gf-summary__top">
                    + {topping(id)?.name}
                  </li>
                ))}
              </ul>
            ) : (
              <p>{special(item.id).desc}</p>
            )}
          </div>
        </div>

        <p className="gf-label">Hvornår henter du?</p>
        <Pressable
          tour="slot-now"
          className="gf-now"
          sound="tick"
          data-on={slot === "now" ? "true" : "false"}
          onPress={() => setSlot("now")}
        >
          <BoltIcon />
          <span>
            <b>Hurtigst muligt</b>
            <small>Klar om ca. 8 minutter</small>
          </span>
          <em>14:10</em>
        </Pressable>
        <div className="gf-slots">
          {SLOTS.map((s) => (
            <Pressable
              key={s.id}
              tour={`slot-${s.id}`}
              className="gf-slot-btn"
              sound="tick"
              disabled={s.full}
              data-on={slot === s.id ? "true" : "false"}
              onPress={() => setSlot(s.id)}
            >
              <b>{s.label}</b>
              <small>{s.full ? "Optaget" : (s.note ?? "Ledig")}</small>
            </Pressable>
          ))}
        </div>

        <p className="gf-label">Afhentning</p>
        <div className="gf-shop">
          <MiniMap />
          <span className="gf-shop__pin">
            <img src="/apps/guf-kugler/img/icon.webp" alt="" draggable={false} />
          </span>
          <div className="gf-shop__row">
            <span>
              <b>{SHOP.street}</b>
              <small>{SHOP.corner}</small>
            </span>
            <em>
              <WalkIcon />
              {SHOP.walk}
            </em>
          </div>
        </div>

        <div className="gf-lines">
          <p>
            <span>{itemTitle(item)}</span>
            <b>{price.scoops} kr</b>
          </p>
          {item.kind === "is" &&
            item.build.toppings.map((id) => {
              const t = topping(id)!;
              return (
                <p key={id}>
                  <span>{t.name}</span>
                  <b>{t.price ? `${t.price} kr` : "Med i prisen"}</b>
                </p>
              );
            })}
          {price.discount > 0 && (
            <p className="gf-lines__gift">
              <span>Gratis kugle fra klubben</span>
              <b>−{price.discount} kr</b>
            </p>
          )}
          <p className="gf-lines__total">
            <span>I alt</span>
            <b>{price.total} kr</b>
          </p>
        </div>

        <p className="gf-stampnote">
          <LoyaltyIcon />
          Du får et stempel på dit isnyderkort, når du henter
        </p>
      </Scroll>

      <div className="gf-paybar">
        <Pressable tour="pay" className="gf-cta gf-cta--split" onPress={() => setSheet(true)}>
          <span>Til betaling</span>
          <span className="gf-cta__price">{price.total} kr</span>
        </Pressable>
      </div>

      <Sheet open={sheet} onClose={() => pay === "idle" && setSheet(false)}>
        <div className="gf-paysheet">
          <p className="gf-paysheet__to">Guf &amp; Kugler</p>
          <p className="gf-paysheet__sum">
            {price.total}
            <span>,00 kr</span>
          </p>
          <div className="gf-paysheet__rows">
            <p>
              <span>Kort</span>
              <b>
                <i className="gf-cardart" />
                Betalingskort ···· 4821
              </b>
            </p>
            <p>
              <span>Afhentning</span>
              <b>I dag kl. {slotLabel}</b>
            </p>
          </div>
          <Pressable
            tour="pay-confirm"
            className="gf-cta gf-pay"
            data-state={pay}
            onPress={confirm}
          >
            {pay === "idle" && (
              <>
                <LockIcon />
                Betal {price.total} kr
              </>
            )}
            {pay === "busy" && <i className="gf-spin" />}
            {pay === "done" && (
              <span className="gf-pay__ok">
                <CheckIcon />
                Betalt
              </span>
            )}
          </Pressable>
        </div>
      </Sheet>
    </div>
  );
}
