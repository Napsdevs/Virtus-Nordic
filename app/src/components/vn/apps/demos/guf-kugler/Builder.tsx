import { useRef, useState } from "react";
import { motion } from "motion/react";
import BackIcon from "@material-symbols/svg-400/outlined/arrow_back_ios_new.svg?react";
import CheckIcon from "@material-symbols/svg-400/outlined/check.svg?react";
import { Pressable, useDemo, useNav } from "../../kit";
import {
  FLAVOURS,
  GUF,
  IMG,
  MAX_SCOOPS,
  TOPPINGS,
  flavour,
  priceOf,
  type Build,
  type Container,
} from "./data";
import { Sundae, layoutOf } from "./Sundae";

type Params = { start?: string; build?: Build; free?: boolean } | undefined;

/** Room for the ice cream between the nav row and the panel, in px. */
const ROOM = 312;

/** How the camera frames the ice cream: it backs off as the stack grows, and a
 *  cone is always held from below, its tip out of frame. */
function framing(build: Build) {
  const { height } = layoutOf(build);
  if (build.container === "baeger") {
    const scale = Math.min(1.12, (ROOM - 30) / height);
    return { scale, y: -30 };
  }
  const scale = Math.max(0.5, Math.min(1, ROOM / (height - 190)));
  const hidden = Math.max(height - ROOM / scale, build.scoops.length ? 44 : 96);
  return { scale, y: hidden * scale };
}

const ICON_SPRINKLES = [
  [8, 9, 30, "#c8333f"],
  [20, 6, -40, "#f6b3bd"],
  [26, 15, 70, "#e2596a"],
  [14, 17, -15, "#fbd8dd"],
  [6, 22, 55, "#d9414f"],
  [22, 25, 10, "#f6b3bd"],
  [13, 27, -60, "#c8333f"],
] as const;

function CrunchIcon() {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      {ICON_SPRINKLES.map(([x, y, r, c], i) => (
        <rect
          key={i}
          x={x - 3.5}
          y={y - 2.6}
          width="7"
          height="5.2"
          rx="1.4"
          fill={c}
          transform={`rotate(${r} ${x} ${y})`}
        />
      ))}
    </svg>
  );
}

export function BuilderScreen({ params }: { params: Params }) {
  const nav = useNav();
  const { after, play } = useDemo();
  const seq = useRef(100);
  const initial = params?.build ?? {
    container: "kraemmerhus" as Container,
    scoops: params?.start ? [params.start] : [],
    toppings: [],
  };
  const [container, setContainer] = useState<Container>(initial.container);
  const [scoops, setScoops] = useState(() =>
    initial.scoops.map((id, i) => ({ key: i, id })),
  );
  const [toppings, setToppings] = useState<string[]>(initial.toppings);
  const [bump, setBump] = useState(0);

  const build: Build = { container, scoops: scoops.map((s) => s.id), toppings };
  const n = scoops.length;
  const price = priceOf(build, params?.free);
  const frame = framing(build);
  const tint = n ? flavour(scoops[n - 1].id).tint : "#f3c9a0";
  const full = n >= MAX_SCOOPS;

  const add = (id: string) => {
    if (full) {
      play("error", { volume: 0.5 });
      return;
    }
    seq.current += 1;
    setScoops((list) => [...list, { key: seq.current, id }]);
    after(170, () => {
      play("plop");
      setBump((b) => b + 1);
    });
  };

  const remove = (index: number) => {
    if (scoops.length === 1) setToppings([]);
    setScoops((list) => list.filter((_, i) => i !== index));
  };

  const toggle = (id: string) => {
    const on = toppings.includes(id);
    setToppings((list) => {
      if (on) return list.filter((t) => t !== id);
      // One kind of guf at a time: the other makes way.
      const kept = GUF.includes(id) ? list.filter((t) => !GUF.includes(t)) : list;
      return [...kept, id];
    });
    if (on) return;
    if (id === "bolsche") after(120, () => play("tick", { rate: 1.4 }));
    else after(id === "floedebolle" ? 170 : 60, () => play("plop", { rate: 1.25, volume: 0.8 }));
  };

  return (
    <div className="gf-builder">
      <div className="gf-stage">
        <span className="gf-stage__glow" style={{ background: tint }} />
        <span className="gf-stage__sun" />
        <motion.div
          className="gf-stage__ice"
          initial={false}
          animate={{ scale: frame.scale, y: frame.y }}
          transition={{ type: "spring", stiffness: 210, damping: 24 }}
        >
          <div className="gf-stage__bump" data-bump={bump === 0 ? "0" : bump % 2 ? "a" : "b"}>
            <Sundae
              build={build}
              keys={scoops.map((s) => s.key)}
              live
              onRemove={remove}
            />
          </div>
        </motion.div>
        {n === 0 && <p className="gf-stage__hint">Vælg din første kugle</p>}
      </div>

      <div className="gf-bnav">
        <Pressable tour="builder-back" className="gf-round" onPress={nav.pop} aria-label="Tilbage">
          <BackIcon />
        </Pressable>
        <div className="gf-seg" data-value={container}>
          <span className="gf-seg__thumb" />
          <Pressable
            tour="container-kraemmerhus"
            sound="tick"
            feedback="none"
            data-on={container === "kraemmerhus" ? "true" : "false"}
            onPress={() => setContainer("kraemmerhus")}
          >
            Kræmmerhus
          </Pressable>
          <Pressable
            tour="container-baeger"
            sound="tick"
            feedback="none"
            data-on={container === "baeger" ? "true" : "false"}
            onPress={() => setContainer("baeger")}
          >
            Bæger
          </Pressable>
        </div>
        <span className="gf-count" data-full={full ? "true" : "false"}>
          {Array.from({ length: MAX_SCOOPS }, (_, i) => (
            <i key={i} data-on={i < n ? "true" : "false"} />
          ))}
        </span>
      </div>

      <div className="gf-panel">
        <div className="gf-panel__head">
          <b>Kugler</b>
          <span>{full ? "Tryk på en kugle i isen for at fjerne den" : `Vælg op til ${MAX_SCOOPS}`}</span>
        </div>
        <div className="gf-picks" data-full={full ? "true" : "false"}>
          {FLAVOURS.map((f) => {
            const count = scoops.filter((s) => s.id === f.id).length;
            return (
              <Pressable
                key={f.id}
                tour={`pick-${f.id}`}
                className="gf-pick"
                sound={false}
                style={{ ["--soft" as string]: f.soft }}
                data-on={count > 0 ? "true" : "false"}
                onPress={() => add(f.id)}
              >
                <span className="gf-pick__img">
                  <img src={`${IMG}/${f.id}.webp`} alt="" draggable={false} />
                  {count > 0 && <em>{count}</em>}
                </span>
                <small>{f.short}</small>
              </Pressable>
            );
          })}
        </div>

        <div className="gf-panel__head">
          <b>Guf og drys</b>
        </div>
        <div className="gf-tops">
          {TOPPINGS.map((t) => {
            const on = toppings.includes(t.id);
            return (
              <Pressable
                key={t.id}
                tour={`top-${t.id}`}
                className="gf-topchip"
                sound="tick"
                disabled={n === 0}
                data-on={on ? "true" : "false"}
                onPress={() => toggle(t.id)}
              >
                <span className="gf-topchip__img">
                  {t.img ? <img src={t.img} alt="" draggable={false} /> : <CrunchIcon />}
                </span>
                <b>{t.short}</b>
                <small>{t.price ? `+${t.price} kr` : "Med i prisen"}</small>
                {on && (
                  <span className="gf-topchip__check">
                    <CheckIcon />
                  </span>
                )}
              </Pressable>
            );
          })}
        </div>

        <Pressable
          tour="builder-next"
          className="gf-cta gf-cta--split"
          disabled={n === 0}
          onPress={() => nav.push("checkout", { item: { kind: "is", build }, free: Boolean(params?.free) })}
        >
          <span>Vælg afhentning</span>
          {n > 0 && (
            <span className="gf-cta__price" key={price.total}>
              {price.total} kr
            </span>
          )}
        </Pressable>
      </div>
    </div>
  );
}
