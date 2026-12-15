import { memo, useEffect, useRef, type ReactNode } from "react";
import { useDemo } from "../../kit";
import {
  BLOCKS,
  BRIDGE_D,
  LABELS,
  MAP,
  PARKS,
  RAIL_D,
  ROADS_MAJOR_D,
  ROADS_MINOR_D,
  WATER,
  type Measured,
  type Pose,
  type Pt,
} from "./data";

export type View = { cx: number; cy: number; scale: number };
export type Insets = { top: number; bottom: number };
export type Frame = { view: View; vans: (Pose | null)[]; travelled?: number };

/** A view that holds every point inside the visible part of the map. */
export function fit(
  pts: readonly Pt[],
  size: readonly [number, number],
  pad: Insets,
  max = 1.1,
  margin = 64,
): View {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const [x, y] of pts) {
    x0 = Math.min(x0, x);
    y0 = Math.min(y0, y);
    x1 = Math.max(x1, x);
    y1 = Math.max(y1, y);
  }
  const w = size[0] - margin * 2;
  const h = size[1] - pad.top - pad.bottom - margin * 2;
  const scale = Math.max(0.38, Math.min(max, w / Math.max(1, x1 - x0), h / Math.max(1, y1 - y0)));
  return { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, scale };
}

/* The drawn city. Static, so it renders once however often the camera moves. */
const Base = memo(function Base() {
  return (
    <>
      <rect x={MAP.x} y={MAP.y} width={MAP.w} height={MAP.h} className="nk-m-land" />
      {BLOCKS.map((d, i) => (
        <path key={i} d={d} className="nk-m-block" data-tint={i} />
      ))}
      {PARKS.map((d) => (
        <path key={d} d={d} className="nk-m-park" />
      ))}
      <path d={ROADS_MINOR_D} className="nk-m-carve" strokeWidth={17} />
      <path d={ROADS_MAJOR_D} className="nk-m-carve" strokeWidth={23} />
      <path d={WATER} className="nk-m-water" />
      <path d={WATER} className="nk-m-shore" />
      <path d={RAIL_D} className="nk-m-rail" />
      <path d={RAIL_D} className="nk-m-rail-ties" />
      <path d={ROADS_MINOR_D} className="nk-m-edge" strokeWidth={9.5} />
      <path d={ROADS_MAJOR_D} className="nk-m-edge" strokeWidth={14} />
      <path d={BRIDGE_D} className="nk-m-edge nk-m-edge--bridge" strokeWidth={19} />
      <path d={ROADS_MINOR_D} className="nk-m-road" strokeWidth={8} />
      <path d={ROADS_MAJOR_D} className="nk-m-road" strokeWidth={12} />
      <path d={BRIDGE_D} className="nk-m-road" strokeWidth={13} />
      {LABELS.map((l) => (
        <text
          key={l.t}
          className="nk-m-label"
          data-kind={l.k ?? "street"}
          transform={`translate(${l.x} ${l.y}) rotate(${l.r})`}
          textAnchor="middle"
        >
          {l.t}
        </text>
      ))}
    </>
  );
});

const Van = () => (
  <svg viewBox="0 0 30 54" width="30" height="54" aria-hidden="true">
    <rect x="3" y="2" width="24" height="50" rx="7" fill="#fff" />
    <rect
      x="3"
      y="2"
      width="24"
      height="50"
      rx="7"
      fill="none"
      stroke="#2b2b2b"
      strokeOpacity=".16"
    />
    <path
      d="M6.5 13.5c0-3.5 3-5.5 8.500-5.500s8.500 2 8.500 5.500v3.500c-5.500-1.800-11.500-1.800-17 0Z"
      fill="#2b2b2b"
    />
    <rect x="7" y="22" width="16" height="25" rx="3" fill="#167a2c" />
    <path
      d="M11 30.500h8M11 35h8"
      stroke="#fff"
      strokeWidth="1.600"
      strokeLinecap="round"
      opacity=".85"
    />
  </svg>
);

/**
 * The map and its camera.
 *
 * `frame` is asked once per animation frame where the camera should be and
 * where the vans are; the answer is written straight to the DOM, so a moving
 * van never re-renders React. Pins and vans keep their size on screen while
 * the city scales beneath them.
 */
export function CityMap({
  frame,
  pad,
  route,
  approach,
  pickup,
  drop,
  vans = 1,
  className = "",
  children,
}: {
  frame: () => Frame;
  pad: Insets;
  route?: Measured | null;
  approach?: Measured | null;
  pickup?: { pt: Pt; label?: ReactNode; pulse?: boolean };
  drop?: { pt: Pt; label?: ReactNode } | null;
  vans?: number;
  className?: string;
  children?: ReactNode;
}) {
  const { instant } = useDemo();
  const root = useRef<HTMLDivElement>(null);
  const world = useRef<HTMLDivElement>(null);
  const done = useRef<SVGPathElement>(null);
  const vanEls = useRef<(HTMLDivElement | null)[]>([]);
  const saved = useRef({ frame, pad });
  saved.current = { frame, pad };

  useEffect(() => {
    let raf = 0;
    let last = 0;
    let cam: View | null = null;
    let ins: Insets | null = null;
    const heading: number[] = [];

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const el = root.current;
      const w = world.current;
      if (!el || !w || !el.offsetWidth || el.closest('[data-covered="true"]')) {
        last = 0;
        return;
      }
      const dt = last ? Math.min(64, now - last) : 0;
      last = now;
      const f = saved.current.frame();
      const target = saved.current.pad;

      const k = !cam || instant() ? 1 : 1 - Math.exp(-dt / 260);
      cam = cam
        ? {
            cx: cam.cx + (f.view.cx - cam.cx) * k,
            cy: cam.cy + (f.view.cy - cam.cy) * k,
            scale: cam.scale + (f.view.scale - cam.scale) * k,
          }
        : { ...f.view };

      const p: Insets = ins
        ? {
            top: ins.top + (target.top - ins.top) * k,
            bottom: ins.bottom + (target.bottom - ins.bottom) * k,
          }
        : { ...target };
      ins = p;

      const s = cam.scale;
      const tx = el.offsetWidth / 2 - cam.cx * s;
      const ty = p.top + (el.offsetHeight - p.top - p.bottom) / 2 - cam.cy * s;
      w.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${s.toFixed(4)})`;
      w.style.setProperty("--inv", (1 / s).toFixed(4));
      w.dataset.far = s < 0.72 ? "true" : "false";

      f.vans.forEach((pose, i) => {
        const v = vanEls.current[i];
        if (!v) return;
        if (!pose) {
          v.style.opacity = "0";
          heading[i] = NaN;
          return;
        }
        let a = pose.a;
        const prev = heading[i];
        if (!Number.isNaN(prev) && prev !== undefined && dt) {
          let diff = a - prev;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          a = prev + diff * (1 - Math.exp(-dt / 110));
        }
        heading[i] = a;
        v.style.opacity = "1";
        v.style.transform = `translate3d(${pose.x.toFixed(2)}px, ${pose.y.toFixed(2)}px, 0)`;
        v.style.setProperty("--rot", `${(a + Math.PI / 2).toFixed(4)}rad`);
      });

      if (done.current && route) {
        const t = f.travelled ?? 0;
        done.current.style.strokeDasharray = `${t.toFixed(1)} ${(route.len + 20).toFixed(1)}`;
        done.current.style.opacity = t > 0.5 ? "1" : "0";
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [instant, route]);

  return (
    <div ref={root} className={`nk-map ${className}`}>
      <div ref={world} className="nk-map__world">
        <svg
          className="nk-map__svg"
          viewBox={`${MAP.x} ${MAP.y} ${MAP.w} ${MAP.h}`}
          width={MAP.w}
          height={MAP.h}
          style={{ left: MAP.x, top: MAP.y }}
          aria-hidden="true"
        >
          <Base />
          {approach && <path d={approach.d} className="nk-m-approach" />}
          {route && (
            <g key={route.d} className="nk-m-route">
              <path d={route.d} className="nk-m-route__case" pathLength={1} />
              <path d={route.d} className="nk-m-route__line" pathLength={1} />
              <path ref={done} d={route.d} className="nk-m-route__done" />
            </g>
          )}
        </svg>

        {pickup && (
          <div
            className="nk-pin nk-pin--pickup"
            data-pulse={pickup.pulse ? "true" : "false"}
            style={{ left: pickup.pt[0], top: pickup.pt[1] }}
          >
            <i />
            {pickup.label && <span className="nk-pin__label">{pickup.label}</span>}
          </div>
        )}
        {drop && (
          <div
            key={drop.pt.join()}
            className="nk-pin nk-pin--drop"
            style={{ left: drop.pt[0], top: drop.pt[1] }}
          >
            <i />
            {drop.label && <span className="nk-pin__label">{drop.label}</span>}
          </div>
        )}
        {Array.from({ length: vans }, (_, i) => (
          <div
            key={i}
            className="nk-van"
            ref={(node) => {
              vanEls.current[i] = node;
            }}
          >
            <span>
              <Van />
            </span>
          </div>
        ))}
      </div>
      {children}
    </div>
  );
}
