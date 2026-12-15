import { useState } from "react";
import CheckIcon from "@material-symbols/svg-400/outlined/check.svg?react";
import DownIcon from "@material-symbols/svg-400/outlined/trending_down.svg?react";
import UpIcon from "@material-symbols/svg-400/outlined/arrow_upward.svg?react";
import { NavBar } from "../../ios";
import { Pressable, Scroll } from "../../kit";
import {
  MOBILITY,
  MOBILITY_GOAL,
  PAIN_DEFAULT,
  PAIN_HISTORY,
  THERAPIST,
  WEEKS_TOTAL,
  WEEK_NOW,
  day,
} from "./data";
import { Avatar } from "./parts";
import { useStore } from "./store";

type Metric = "pain" | "mobility";

/* Plot geometry, in viewBox units. */
const W = 326;
const H = 176;
const X0 = 30;
const X1 = 312;
const Y0 = 16;
const Y1 = 140;

function Chart({ metric, values }: { metric: Metric; values: number[] }) {
  const [picked, setPicked] = useState(values.length - 1);
  const [lo, hi] = metric === "pain" ? [0, 10] : [80, 180];
  const ticks = metric === "pain" ? [0, 5, 10] : [90, 130, 170];
  const x = (i: number) => X0 + (i * (X1 - X0)) / (WEEKS_TOTAL - 1);
  const y = (v: number) => Y1 - ((v - lo) / (hi - lo)) * (Y1 - Y0);
  const pts = values.map((v, i) => [x(i), y(v)] as const);
  const line = pts
    .map(([px, py], i) => `${i ? "L" : "M"}${px.toFixed(1)} ${py.toFixed(1)}`)
    .join(" ");
  const area = `${line} L${pts[pts.length - 1][0].toFixed(1)} ${Y1} L${pts[0][0]} ${Y1} Z`;
  const unit = metric === "pain" ? " / 10" : "°";
  const p = Math.min(picked, values.length - 1);

  return (
    <div className="ft-chart">
      <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
        <defs>
          <linearGradient id="ft-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--app-accent)" stopOpacity="0.2" />
            <stop offset="1" stopColor="var(--app-accent)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {ticks.map((t) => (
          <g key={t}>
            <line className="ft-chart__grid" x1={X0} x2={X1} y1={y(t)} y2={y(t)} />
            <text className="ft-chart__tick" x={X0 - 10} y={y(t) + 4} textAnchor="end">
              {t}
            </text>
          </g>
        ))}
        {metric === "mobility" && (
          <g>
            <line
              className="ft-chart__goal"
              x1={X0}
              x2={X1}
              y1={y(MOBILITY_GOAL)}
              y2={y(MOBILITY_GOAL)}
            />
            <text className="ft-chart__goal-label" x={X1} y={y(MOBILITY_GOAL) - 7} textAnchor="end">
              Mål {MOBILITY_GOAL}°
            </text>
          </g>
        )}
        {[1, WEEK_NOW, WEEKS_TOTAL].map((w) => (
          <text
            key={w}
            className="ft-chart__tick"
            x={x(w - 1)}
            y={H - 8}
            textAnchor={w === WEEKS_TOTAL ? "end" : w === 1 ? "start" : "middle"}
          >
            {w === WEEK_NOW ? "I dag" : `Uge ${w}`}
          </text>
        ))}
        <path className="ft-chart__area" d={area} fill="url(#ft-area)" />
        <path className="ft-chart__line" d={line} pathLength={1} />
        <line className="ft-chart__cursor" x1={pts[p][0]} x2={pts[p][0]} y1={pts[p][1]} y2={Y1} />
        {pts.map(([px, py], i) => (
          <circle
            key={i}
            className="ft-chart__dot"
            data-on={i === p}
            cx={px}
            cy={py}
            r={i === p ? 6 : 4.5}
          />
        ))}
      </svg>
      {pts.map(([px, py], i) => (
        <Pressable
          key={i}
          tour={`point-${i + 1}`}
          className="ft-chart__hit"
          feedback="none"
          sound="tick"
          style={{ left: `${(px / W) * 100}%`, top: `${(py / H) * 100}%` }}
          onPress={() => setPicked(i)}
          aria-label={`Uge ${i + 1}`}
        />
      ))}
      <span
        className="ft-chart__tip"
        style={{ left: `${(pts[p][0] / W) * 100}%`, top: `${(pts[p][1] / H) * 100}%` }}
        data-edge={p === 0 ? "start" : undefined}
      >
        <b>
          {values[p]}
          {unit}
        </b>
        Uge {p + 1}
      </span>
    </div>
  );
}

export function ProgressScreen() {
  const store = useStore();
  const [metric, setMetric] = useState<Metric>("pain");
  const painNow = store.checkin?.pain ?? PAIN_DEFAULT;
  const pain = [...PAIN_HISTORY, painNow];
  const values = metric === "pain" ? pain : MOBILITY;
  const delta = metric === "pain" ? pain[0] - painNow : MOBILITY[MOBILITY.length - 1] - MOBILITY[0];
  const programmeDone = store.done.length >= 4;

  return (
    <>
      <NavBar title="Fremgang" eyebrow={`Skulderforløb · uge ${WEEK_NOW} af ${WEEKS_TOTAL}`} />
      <Scroll>
        <div className="ft-pad">
          <div className="ft-seg">
            {(
              [
                ["pain", "Smerte"],
                ["mobility", "Bevægelighed"],
              ] as const
            ).map(([id, label]) => (
              <Pressable
                key={id}
                tour={`metric-${id}`}
                className="ft-seg__item"
                feedback="none"
                sound="tick"
                data-on={metric === id}
                onPress={() => setMetric(id)}
              >
                {label}
              </Pressable>
            ))}
          </div>

          <section className="ft-card ft-trend">
            <div className="ft-head">
              <span>
                <small>{metric === "pain" ? "Smerte i dag" : "Løft af arm"}</small>
                <b className="ft-trend__num">
                  {values[values.length - 1]}
                  <i>{metric === "pain" ? " / 10" : "°"}</i>
                </b>
              </span>
              {delta !== 0 && (
                <em className="ft-delta" data-worse={metric === "pain" && delta < 0}>
                  {metric === "pain" && delta > 0 ? <DownIcon /> : <UpIcon />}
                  {metric === "pain" ? `${Math.abs(delta)} point` : `${delta}°`} siden uge 1
                </em>
              )}
            </div>
            <Chart key={metric} metric={metric} values={values} />
          </section>

          <section className="ft-card ft-week">
            <div className="ft-head">
              <b>Denne uge</b>
              <span>{programmeDone ? 6 : 5} dage i træk</span>
            </div>
            <div className="ft-week__days">
              {[-6, -5, -4, -3, -2, -1, 0].map((o) => {
                const d = day(o);
                const state = o === -6 ? "rest" : o < 0 || programmeDone ? "done" : "today";
                return (
                  <span key={o} data-state={state}>
                    <i>{state === "done" && <CheckIcon />}</i>
                    {d.letter}
                  </span>
                );
              })}
            </div>
          </section>

          <div className="ft-tiles">
            <span className="ft-card">
              <b>{programmeDone ? 24 : 23}</b>
              programmer gennemført
            </span>
            <span className="ft-card">
              <b>92 %</b>
              af din plan fulgt
            </span>
          </div>

          <section className="ft-card ft-note" data-tour="note">
            <Avatar initial={THERAPIST.initial} className="ft-avatar--lg" />
            <div>
              <p>
                Du løfter armen 47° højere end ved første konsultation. Næste gang skifter vi til
                den røde elastik.
              </p>
              <small>
                {THERAPIST.name} · {THERAPIST.role.toLowerCase()}
              </small>
            </div>
          </section>
        </div>
      </Scroll>
    </>
  );
}
