import { useState } from "react";

/** A photograph on a tinted plate, so a slow image never leaves a hole. */
export function Photo({ src, className = "" }: { src: string; className?: string }) {
  const [state, setState] = useState<"wait" | "ok" | "gone">("wait");
  return (
    <span className={`ft-photo ${className}`} data-state={state}>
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
