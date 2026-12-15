import { AnimatePresence, motion } from "motion/react";
import { Pressable } from "../../kit";
import { GUF, IMG, flavour, special, type Build, type Container, type Item } from "./data";

/**
 * The ice cream itself, assembled from cut-out photographs: a cone or a cup,
 * up to three scoops, and whatever goes on top. One layout serves the builder
 * (live, each scoop drops in and can be tapped off) and every thumbnail.
 *
 * Coordinates are in px on a 220 wide box, measured from its bottom edge.
 */
export const SUNDAE_W = 220;

const CONE = { w: 140, h: 314 };
const CUP = { w: 200, h: 167 };
const ASPECT = 0.975; // scoop photographs are a touch wider than tall

type Place = { x: number; y: number; w: number; r: number };

const CONE_SWAY = [
  { x: -3, r: -3 },
  { x: 6, r: 5 },
  { x: -4, r: -2 },
];

function scoopPlaces(container: Container, n: number): Place[] {
  if (container === "kraemmerhus") {
    return Array.from({ length: n }, (_, i) => ({
      x: CONE_SWAY[i].x,
      y: CONE.h - 54 + i * 102,
      w: 176,
      r: CONE_SWAY[i].r,
    }));
  }
  const base = CUP.h - 62;
  if (n === 1) return [{ x: 0, y: base, w: 150, r: -2 }];
  const pair: Place[] = [
    { x: -31, y: base, w: 132, r: -6 },
    { x: 31, y: base + 4, w: 132, r: 7 },
  ];
  return n === 2 ? pair : [...pair, { x: 2, y: base + 72, w: 136, r: -2 }];
}

export function layoutOf(build: Build) {
  const { container, toppings } = build;
  const n = build.scoops.length;
  const scoops = scoopPlaces(container, n);
  const vessel = container === "kraemmerhus" ? CONE : CUP;
  let surface = vessel.h;
  if (n > 0) {
    const top = scoops[n - 1];
    surface = top.y + top.w * ASPECT;
  }
  const lean = n > 0 ? scoops[n - 1].x : 0;
  let top = surface;
  const guf = toppings.some((t) => GUF.includes(t)) ? { x: lean, y: surface - 46, w: 128, h: 118 } : null;
  if (guf) top = guf.y + guf.h;
  const krymmel = toppings.includes("bolsche")
    ? { x: lean, y: top - (guf ? 78 : 66), w: guf ? 96 : 118 }
    : null;
  const bolle = toppings.includes("floedebolle")
    ? { x: lean + 8, y: top - (guf ? 40 : 34), w: 80, h: 91 }
    : null;
  if (bolle) top = bolle.y + bolle.h;
  return { vessel, scoops, guf, krymmel, bolle, height: Math.ceil(top + 6) };
}

/* Bolsche-crunch: crushed boiled sweets in a fixed scatter over a dome, so
   they look the same every time. */
const SPRINKLE_COLOURS = ["#c8333f", "#f6b3bd", "#fff8f6", "#e2596a", "#fbd8dd", "#d9414f"];
const SPRINKLES = Array.from({ length: 32 }, (_, i) => {
  // Golden-ratio steps spread them evenly without a visible pattern.
  const x = (((i + 1) * 0.618034) % 1) * 2 - 1;
  const depth = ((i + 1) * 0.381966 * 1.7) % 1;
  return {
    x: 50 + x * 43,
    y: 8 + x * x * 44 + depth * 40,
    rot: (i * 67) % 180,
    colour: SPRINKLE_COLOURS[i % SPRINKLE_COLOURS.length],
    delay: (i * 53) % 240,
  };
});

function Krymmel() {
  return (
    <span className="gf-krymmel">
      {SPRINKLES.map((s, i) => (
        <i
          key={i}
          style={{
            left: `${s.x}%`,
            top: `${s.y}%`,
            rotate: `${s.rot}deg`,
            background: s.colour,
            animationDelay: `${s.delay}ms`,
          }}
        />
      ))}
    </span>
  );
}

const DROP = { type: "spring", stiffness: 420, damping: 19, mass: 0.9 } as const;

export function Sundae({
  build,
  keys,
  scale = 1,
  live = false,
  onRemove,
  className = "",
}: {
  build: Build;
  /** Stable identity per scoop, so the right one animates out (builder only). */
  keys?: number[];
  scale?: number;
  live?: boolean;
  onRemove?: (index: number) => void;
  className?: string;
}) {
  const L = layoutOf(build);
  const cone = build.container === "kraemmerhus";
  const mid = SUNDAE_W / 2;
  const at = (p: { x: number; y: number; w: number }) => ({ left: mid + p.x - p.w / 2, bottom: p.y });

  return (
    <div
      className={`gf-sundae ${className}`}
      style={{ width: SUNDAE_W * scale, height: L.height * scale }}
      aria-hidden={live ? undefined : true}
    >
      <div
        className="gf-sundae__in"
        data-live={live ? "true" : "false"}
        style={{ width: SUNDAE_W, height: L.height, transform: `scale(${scale})` }}
      >
        <AnimatePresence initial={false} mode="popLayout">
          <motion.img
            key={build.container}
            className="gf-sundae__vessel"
            src={`${IMG}/${cone ? "cone" : "cup"}.webp`}
            alt=""
            draggable={false}
            style={{ left: mid - L.vessel.w / 2, bottom: 0, width: L.vessel.w, height: L.vessel.h }}
            initial={live ? { opacity: 0, y: 40 } : false}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 40, transition: { duration: 0.16 } }}
            transition={{ type: "spring", stiffness: 380, damping: 26 }}
          />
        </AnimatePresence>

        <AnimatePresence initial={false}>
          {build.scoops.map((id, i) => {
            const p = L.scoops[i];
            const f = flavour(id);
            const img = <img src={`${IMG}/${id}.webp`} alt="" draggable={false} />;
            return (
              <motion.div
                key={keys ? keys[i] : i}
                className="gf-sundae__scoop"
                style={{ ...at(p), width: p.w, height: p.w * ASPECT, zIndex: 2 + i }}
                initial={live ? { y: -300, opacity: 0, rotate: p.r - 16 } : false}
                animate={{ y: 0, opacity: 1, rotate: p.r, scale: 1 }}
                exit={{ y: -70, opacity: 0, scale: 0.7, transition: { duration: 0.2 } }}
                transition={DROP}
              >
                {live ? (
                  <Pressable
                    tour={`scoop-${i}`}
                    sound="pop"
                    aria-label={`Fjern ${f.name}`}
                    onPress={() => onRemove?.(i)}
                  >
                    {img}
                  </Pressable>
                ) : (
                  img
                )}
              </motion.div>
            );
          })}
        </AnimatePresence>

        {!cone && (
          <img
            className="gf-sundae__vessel gf-sundae__front"
            src={`${IMG}/cup.webp`}
            alt=""
            draggable={false}
            style={{ left: mid - CUP.w / 2, bottom: 0, width: CUP.w, height: CUP.h }}
          />
        )}

        <AnimatePresence initial={false}>
          {L.guf && (
            <motion.img
              key={build.toppings.includes("guflakrids") ? "guf-l" : "guf-v"}
              className="gf-sundae__top"
              src={`${IMG}/${build.toppings.includes("guflakrids") ? "guf-lakrids" : "guf-vanilje"}.webp`}
              alt=""
              draggable={false}
              style={{ ...at(L.guf), width: L.guf.w, height: L.guf.h, zIndex: 10 }}
              initial={live ? { scale: 0.2, y: -40, opacity: 0 } : false}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.4, opacity: 0, transition: { duration: 0.16 } }}
              transition={{ type: "spring", stiffness: 380, damping: 17 }}
            />
          )}
          {L.krymmel && (
            <motion.span
              key="krymmel"
              className="gf-sundae__top"
              style={{ ...at(L.krymmel), width: L.krymmel.w, height: L.krymmel.w * 0.5, zIndex: 11 }}
              initial={live ? { opacity: 0 } : false}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.16 } }}
            >
              <Krymmel />
            </motion.span>
          )}
          {L.bolle && (
            <motion.img
              key="bolle"
              className="gf-sundae__top"
              src={`${IMG}/floedebolle.webp`}
              alt=""
              draggable={false}
              style={{ ...at(L.bolle), width: L.bolle.w, height: L.bolle.h, zIndex: 12 }}
              initial={live ? { y: -260, opacity: 0, rotate: -20 } : false}
              animate={{ y: 0, opacity: 1, rotate: 9 }}
              exit={{ y: -60, opacity: 0, transition: { duration: 0.18 } }}
              transition={DROP}
            />
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

/** A small picture of anything that can be ordered: an ice, or a speciality. */
export function Thumb({ item, scale }: { item: Item; scale: number }) {
  if (item.kind === "is") return <Sundae build={item.build} scale={scale} />;
  return (
    <img
      className="gf-thumbimg"
      src={`${IMG}/sp-${special(item.id).id}.webp`}
      alt=""
      draggable={false}
    />
  );
}
