import { useState } from "react";
import Pendul from "@material-symbols/svg-400/outlined/accessibility_new.svg?react";
import Vaeg from "@material-symbols/svg-400/outlined/emoji_people.svg?react";
import Klem from "@material-symbols/svg-400/outlined/self_improvement.svg?react";
import Elastik from "@material-symbols/svg-400/outlined/physical_therapy.svg?react";
import Balance from "@material-symbols/svg-400/outlined/settings_accessibility.svg?react";
import Ryg from "@material-symbols/svg-400/outlined/sports_gymnastics.svg?react";
import type { Glyph } from "../../ios";

/** What stands on the plate until the photograph has arrived. */
const GLYPHS: Record<string, Glyph> = {
  "ex-pendul": Pendul,
  "ex-vaeg": Vaeg,
  "ex-klem": Klem,
  "ex-elastik": Elastik,
  "class-ryg": Ryg,
  "class-reformer": Klem,
  "class-puls": Ryg,
  "class-trx": Pendul,
  "class-yoga": Klem,
  "class-bassin": Vaeg,
  "class-styrke": Elastik,
  "class-bold": Balance,
  "class-balance": Balance,
  "class-pilates": Klem,
};

/** A photograph on a tinted plate, so a slow image never leaves a hole. */
export function Photo({ src, className = "" }: { src: string; className?: string }) {
  const [state, setState] = useState<"wait" | "ok" | "gone">("wait");
  const Mark = GLYPHS[src.slice(src.lastIndexOf("/") + 1, src.lastIndexOf("."))];
  return (
    <span className={`ft-photo ${className}`} data-state={state}>
      {Mark && state !== "ok" && <Mark />}
      {state !== "gone" && (
        <img
          src={src}
          alt=""
          draggable={false}
          onLoad={() => setState("ok")}
          onError={() => setState("gone")}
        />
      )}
    </span>
  );
}

/** Progress ring with a centred slot. */
export function Ring({
  value,
  size,
  stroke,
  children,
}: {
  value: number;
  size: number;
  stroke: number;
  children?: React.ReactNode;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <span className="ft-mini-ring" style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          strokeWidth={stroke}
          className="ft-mini-ring__t"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          strokeWidth={stroke}
          className="ft-mini-ring__a"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - Math.max(0, Math.min(1, value)))}
        />
      </svg>
      <span className="ft-mini-ring__in">{children}</span>
    </span>
  );
}

/** A member of staff: an initial on a plate. Never a portrait. */
export function Avatar({ initial, className = "" }: { initial: string; className?: string }) {
  return <span className={`ft-avatar ft-avatar--initial ${className}`}>{initial}</span>;
}
