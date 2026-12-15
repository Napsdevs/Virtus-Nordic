import { useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";
import CloseIcon from "@material-symbols/svg-400/outlined/close.svg?react";
import CheckIcon from "@material-symbols/svg-400/outlined/check.svg?react";
import LoyaltyIcon from "@material-symbols/svg-400/outlined/loyalty.svg?react";
import ChevronIcon from "@material-symbols/svg-400/outlined/chevron_right.svg?react";
import { Pressable, useNav } from "../../kit";
import { SHOP, TOPPINGS, listOf, titleOf } from "./data";
import WalkIcon from "@material-symbols/svg-400/outlined/directions_walk.svg?react";
import { MiniMap } from "./Checkout";
import { Sundae } from "./Sundae";
import { STATUS_LINE } from "./Home";
import { useStore } from "./store";

const STEPS = ["Modtaget", "Formes", "Klar"];

const SUB = [
  "Vi går i gang om et øjeblik",
  "Friske kugler på vej i din vaffel",
  "Vis nummeret ved lugen mod gaden",
  "Tak for i dag. Nyd den i solen.",
];

/** Bars for the pickup code, derived from the order number. */
function bars(no: number) {
  let seed = no * 7919;
  return Array.from({ length: 34 }, () => {
    seed = (seed * 16807) % 2147483647;
    return 1 + (seed % 4);
  });
}

export function TicketScreen() {
  const nav = useNav();
  const { order, setTone, setTab } = useStore();

  useEffect(() => {
    setTone("light");
    return () => setTone("dark");
  }, [setTone]);

  if (!order) return null;
  const { status, build } = order;
  const done = status === 3;
  const sub = status === 1 && build.container === "baeger" ? "Friske kugler på vej i dit bæger" : SUB[status];

  return (
    <div className="gf-ticket" data-status={status}>
      <div className="gf-tnav">
        <Pressable
          tour="ticket-close"
          className="gf-round gf-round--glass"
          onPress={nav.popToRoot}
          aria-label="Luk"
        >
          <CloseIcon />
        </Pressable>
        <span>I dag kl. {order.slot}</span>
        <span className="gf-tnav__pad" />
      </div>

      <div className="gf-paper">
        <div className="gf-paper__top">
          <div className="gf-paper__no">
            <small>Ordre</small>
            <strong>{order.no}</strong>
          </div>
          <span className="gf-paper__ice">
            <Sundae build={build} scale={0.3} />
          </span>
          {done && (
            <span className="gf-inkstamp" data-tour="ticket-done">
              Udleveret
            </span>
          )}
        </div>

        <div className="gf-paper__status" aria-live="polite">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div
              key={status}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.28 }}
            >
              <h2>{STATUS_LINE[status]}</h2>
              <p>{sub}</p>
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="gf-track">
          {STEPS.map((label, i) => (
            <span
              key={label}
              className="gf-track__step"
              data-state={status > i || status === 3 ? "done" : status === i ? "now" : "todo"}
            >
              <i>{(status > i || (i === 2 && status >= 2)) && <CheckIcon />}</i>
              <small>{label}</small>
            </span>
          ))}
          <span className="gf-track__bar">
            <i style={{ width: `${Math.min(status, 2) * 50}%` }} />
          </span>
        </div>

        <div className="gf-paper__tear" />

        <div className="gf-paper__body">
          <p>
            <b>{titleOf(build)}</b>
            <span>{order.total} kr</span>
          </p>
          <small>
            {listOf(build.scoops)}
            {build.toppings.length > 0 &&
              ` · ${build.toppings.map((id) => TOPPINGS.find((t) => t.id === id)?.name.toLowerCase()).join(", ")}`}
          </small>
          <small>
            {SHOP.street}, {SHOP.city}
          </small>
          <div
            className="gf-code"
            data-on={status >= 2 && !done ? "true" : "false"}
            data-tour={status >= 2 ? "ticket-ready" : undefined}
          >
            {bars(order.no).map((w, i) => (
              <i key={i} style={{ width: w * 1.5 }} />
            ))}
          </div>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {!done && (
          <motion.div
            key="way"
            className="gf-way"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, y: 30 }}
            transition={{ duration: 0.3 }}
          >
            <MiniMap />
            <span className="gf-shop__pin">
              <img src="/apps/guf-kugler/img/icon.webp" alt="" draggable={false} />
            </span>
            <p>
              <b>Lugen mod gaden</b>
              <em>
                <WalkIcon />
                {SHOP.walk}
              </em>
            </p>
          </motion.div>
        )}
        {done && (
          <motion.div
            key="earned"
            className="gf-earned"
            initial={{ y: 120, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 120, opacity: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 26, delay: 0.35 }}
          >
            <Pressable
              tour="see-stamp"
              className="gf-earned__btn"
              onPress={() => {
                setTab("klub");
                nav.popToRoot();
              }}
            >
              <span className="gf-earned__icon">
                <LoyaltyIcon />
              </span>
              <span>
                <b>Nyt stempel</b>
                <small>Se dit klubkort</small>
              </span>
              <ChevronIcon />
            </Pressable>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
