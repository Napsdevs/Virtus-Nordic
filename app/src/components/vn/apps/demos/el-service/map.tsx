import type { CSSProperties } from "react";
import NavIcon from "@material-symbols/svg-400/outlined/navigation-fill.svg?react";
import { reached, type Phase } from "./store";

/**
 * The live map: a drawn piece of central Aalborg, the route from the van to
 * the customer's door, and the van itself. Everything is positioned in the
 * map's own 390 x 330 box, so the HTML markers and the SVG share coordinates.
 */

const ROUTE = "M85.2 318 L89.2 250 Q90 233.3 105 232.6 L229 226.7 Q244 226 243.2 211 L239.6 140";

const BLOCKS = [
  [8, 132, 70, 36],
  [106, 128, 56, 38],
  [184, 124, 44, 34],
  [252, 120, 56, 34],
  [330, 114, 60, 34],
  [8, 192, 68, 36],
  [104, 188, 56, 36],
  [182, 184, 50, 34],
  [258, 178, 54, 34],
  [334, 174, 56, 32],
  [8, 250, 66, 34],
  [102, 246, 54, 38],
  [180, 242, 54, 38],
  [262, 238, 52, 34],
  [110, 74, 54, 34],
  [186, 72, 40, 30],
  [8, 80, 76, 30],
  [250, 60, 56, 34],
  [100, 304, 56, 30],
  [178, 300, 58, 30],
];

export function LiveMap({ phase, drive }: { phase: Phase; drive: number }) {
  const routed = reached(phase, "onway");
  const here = reached(phase, "arrived");
  return (
    <div className="el-map" data-routed={routed} data-here={here}>
      <svg viewBox="0 0 390 330" aria-hidden="true">
        <rect width="390" height="330" fill="#e8edf3" />
        {/* Limfjorden */}
        <path
          d="M0 0H390V40C340 54 296 30 236 40C176 50 124 34 62 44C40 47 16 44 0 48Z"
          fill="#c9dcf6"
        />
        <path
          d="M0 48C16 44 40 47 62 44C124 34 176 50 236 40C296 30 340 54 390 40"
          fill="none"
          stroke="#b4cbee"
          strokeWidth="1.5"
        />
        {/* a park and a square */}
        <rect x="332" y="232" width="70" height="42" rx="8" fill="#d3e8d6" />
        <rect x="258" y="296" width="60" height="44" rx="8" fill="#d3e8d6" />
        <rect x="8" y="306" width="66" height="30" rx="6" fill="#d3e8d6" />
        {BLOCKS.map(([x, y, w, h], i) => (
          <rect key={i} x={x} y={y} width={w} height={h} rx="5" fill="#dde4ec" />
        ))}

        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          {/* side streets */}
          <g stroke="#f6f8fb" strokeWidth="7">
            <path d="M84 340L90 235L96 118L100 46" />
            <path d="M166 340L170 232L174 116L176 44" />
            <path d="M326 340L322 220L318 104L316 44" />
            <path d="M-10 182L400 162" />
            <path d="M-10 296L400 280" />
            <path d="M-10 70L236 62" />
          </g>
          {/* main streets, with a casing so they sit above the rest */}
          <g stroke="#d3dbe6" strokeWidth="14">
            <path d="M252 340L244 226L238 110L232 -10" />
            <path d="M-10 238L244 226L400 214" />
            <path d="M-10 122L238 110L400 98" />
          </g>
          <g stroke="#ffffff" strokeWidth="12">
            <path d="M252 340L244 226L238 110L232 -10" />
            <path d="M-10 238L244 226L400 214" />
            <path d="M-10 122L238 110L400 98" />
          </g>

          {/* the route: what is left in blue, what is driven fades out */}
          <path className="el-map__route" d={ROUTE} stroke="var(--app-accent)" strokeWidth="5.5" />
          <path
            className="el-map__driven"
            d={ROUTE}
            pathLength={1}
            stroke="#aebbd0"
            strokeWidth="5.5"
            style={{ strokeDashoffset: 1 - drive } as CSSProperties}
          />
        </g>

        <g className="el-map__labels">
          <text x="34" y="233" transform="rotate(-2.7 34 233)">
            Kong Christians Allé
          </text>
          <text x="276" y="106" transform="rotate(-4.4 276 106)">
            Borgergade
          </text>
          <text transform="translate(248 300) rotate(-94)">Vesterbro</text>
          <text className="el-map__water" x="92" y="26">
            Limfjorden
          </text>
        </g>
      </svg>

      <span className="el-map__pin" style={{ left: 239.6, top: 140 }}>
        <i />
      </span>
      <span
        className="el-map__van"
        style={
          { offsetPath: `path("${ROUTE}")`, offsetDistance: `${drive * 100}%` } as CSSProperties
        }
      >
        <NavIcon />
      </span>
    </div>
  );
}
