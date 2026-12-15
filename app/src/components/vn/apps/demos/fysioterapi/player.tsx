import { useEffect, useRef, useState, type CSSProperties } from "react";
import { motion } from "motion/react";
import CloseIcon from "@material-symbols/svg-400/outlined/close.svg?react";
import PlayIcon from "@material-symbols/svg-400/outlined/play_arrow-fill.svg?react";
import PauseIcon from "@material-symbols/svg-400/outlined/pause-fill.svg?react";
import CheckIcon from "@material-symbols/svg-400/outlined/check.svg?react";
import { Pressable, Sheet, useDemo, useNav } from "../../kit";
import { EXERCISES, THERAPIST } from "./data";
import { Photo } from "./parts";
import { useStore } from "./store";

const REP_MS = 1100;
const REST_S = 20;
const R = 88;
const C = 2 * Math.PI * R;

type Phase = "ready" | "run" | "paused" | "rest" | "done";

export function PlayerScreen({ params }: { params: string }) {
  const nav = useNav();
  const { after, play, instant } = useDemo();
  const store = useStore();
  const [exId, setExId] = useState(params);
  const ex = EXERCISES.find((e) => e.id === exId) ?? EXERCISES[0];
  const index = EXERCISES.indexOf(ex);

  const [phase, setPhase] = useState<Phase>("ready");
  const [set, setSet] = useState(0);
  const [rep, setRep] = useState(0);
  const [rest, setRest] = useState(REST_S);
  const [how, setHow] = useState(false);
  const cancel = useRef<(() => void) | null>(null);
  const video = useRef<HTMLVideoElement>(null);

  const stop = () => {
    cancel.current?.();
    cancel.current = null;
  };
  useEffect(() => stop, []);

  /* The clip only moves while the reps are counting. */
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    if (phase === "run") void v.play().catch(() => {});
    else v.pause();
  }, [phase, exId]);

  const countRest = (left: number) => {
    cancel.current = after(1000, () => {
      setRest(left - 1);
      if (left - 1 > 0) countRest(left - 1);
      else if (!instant()) play("ready");
    });
  };

  const tick = (r: number, s: number) => {
    cancel.current = after(REP_MS, () => {
      const n = r + 1;
      setRep(n);
      if (n < ex.reps) {
        play("rep", { rate: 1 + n * 0.035 });
        tick(n, s);
      } else if (s + 1 < ex.sets) {
        play("setdone");
        setPhase("rest");
        setRest(REST_S);
        countRest(REST_S);
      } else {
        play("complete");
        store.markDone(ex.id);
        setPhase("done");
      }
    });
  };

  const start = () => {
    stop();
    setPhase("run");
    tick(rep, set);
  };
  const pause = () => {
    stop();
    setPhase("paused");
  };
  const nextSet = () => {
    stop();
    setSet(set + 1);
    setRep(0);
    setPhase("run");
    tick(0, set + 1);
  };
  const load = (id: string) => {
    stop();
    setExId(id);
    setSet(0);
    setRep(0);
    setPhase("ready");
  };

  const allDone = EXERCISES.every((e) => store.done.includes(e.id));
  const next = EXERCISES.find((e) => !store.done.includes(e.id));

  const resting = phase === "rest";
  const fraction = resting
    ? rest / REST_S
    : phase === "run"
      ? Math.min(1, (rep + 1) / ex.reps)
      : rep / ex.reps;

  return (
    <div className="ft-player" data-phase={phase}>
      <div className="ft-media">
        <Photo src={ex.image} className="ft-media__img" key={ex.id} />
        {ex.video && (
          <video
            ref={video}
            key={ex.video}
            className="ft-media__video"
            src={ex.video}
            poster={ex.image}
            muted
            loop
            playsInline
            preload="auto"
          />
        )}
        <span className="ft-media__fade" />
        <Pressable tour="player-close" className="ft-round" onPress={nav.pop} aria-label="Luk">
          <CloseIcon />
        </Pressable>
        <span className="ft-media__tag">
          Øvelse {index + 1} af {EXERCISES.length}
        </span>
      </div>

      <div className="ft-pbody">
        <h2 className="ft-ptitle">{ex.name}</h2>
        <p className="ft-pcue">{ex.cue}</p>

        <div className="ft-ring" data-rest={resting}>
          <svg viewBox="0 0 200 200" aria-hidden="true">
            <circle className="ft-ring__track" cx="100" cy="100" r={R} />
            <circle
              className="ft-ring__arc"
              cx="100"
              cy="100"
              r={R}
              strokeDasharray={C}
              strokeDashoffset={C * (1 - fraction)}
              style={
                {
                  transitionDuration:
                    phase === "run" ? `${REP_MS}ms` : resting && rest < REST_S ? "1000ms" : "300ms",
                } as CSSProperties
              }
            />
          </svg>
          {resting ? (
            <div className="ft-ring__in">
              <span className="ft-ring__label">Pause</span>
              <b className="ft-ring__num">0:{String(rest).padStart(2, "0")}</b>
              <span className="ft-ring__sub">
                {rest > 0 ? "Ryst armen let" : "Klar, når du er"}
              </span>
            </div>
          ) : (
            <div className="ft-ring__in">
              <span className="ft-ring__label">
                {phase === "run" ? (
                  <i className="ft-tempo" key={rep} style={{ animationDuration: `${REP_MS}ms` }}>
                    <em>{ex.tempo[0]}</em>
                    <em>{ex.tempo[1]}</em>
                  </i>
                ) : phase === "paused" ? (
                  "På pause"
                ) : (
                  "Gentagelser"
                )}
              </span>
              <b className="ft-ring__num" key={rep} data-bump={rep > 0}>
                {rep}
              </b>
              <span className="ft-ring__sub">af {ex.reps}</span>
            </div>
          )}
        </div>

        <div className="ft-sets">
          {Array.from({ length: ex.sets }, (_, i) => {
            const state = i < set || phase === "done" ? "done" : i === set ? "now" : "todo";
            return (
              <span key={i} data-state={state}>
                {state === "done" && <CheckIcon />}
                Sæt {i + 1}
              </span>
            );
          })}
        </div>
      </div>

      <div className="ft-pbar">
        <Pressable tour="how" className="ft-btn ft-btn--soft" onPress={() => setHow(true)}>
          Sådan gør du
        </Pressable>
        {phase === "rest" ? (
          <Pressable tour="next-set" className="ft-btn ft-btn--main" sound="pop" onPress={nextSet}>
            <PlayIcon />
            Start sæt {set + 2}
          </Pressable>
        ) : phase === "run" ? (
          <Pressable tour="pause" className="ft-btn ft-btn--main" data-quiet onPress={pause}>
            <PauseIcon />
            Pause
          </Pressable>
        ) : (
          <Pressable tour="start" className="ft-btn ft-btn--main" sound="pop" onPress={start}>
            <PlayIcon />
            {phase === "paused" ? "Fortsæt" : "Start"}
          </Pressable>
        )}
      </div>

      {phase === "done" && (
        <motion.div
          className="ft-done"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.35 }}
        >
          <span className="ft-done__glow" />
          <svg className="ft-done__mark" viewBox="0 0 120 120" aria-hidden="true">
            <circle cx="60" cy="60" r="54" pathLength={1} />
            <path d="M38 62 L54 78 L84 45" pathLength={1} />
          </svg>
          <h2>{allDone ? "Dagens program er gennemført" : `${ex.name} er gennemført`}</h2>
          <p>
            {allDone
              ? "Flot arbejde, Karen. Skulderen har fået det, den skal have i dag."
              : "Godt gået. Tag et øjeblik, før du går videre."}
          </p>
          {allDone && (
            <div className="ft-done__stats">
              <span>
                <b>{EXERCISES.length}</b>øvelser
              </span>
              <span>
                <b>{EXERCISES.reduce((n, e) => n + e.minutes, 0)}</b>minutter
              </span>
              <span>
                <b>6</b>dage i træk
              </span>
            </div>
          )}
          <div className="ft-done__actions">
            {allDone && !store.checkin ? (
              <Pressable
                tour="open-checkin"
                className="ft-btn ft-btn--main"
                onPress={() => {
                  nav.popToRoot();
                  store.setCheckinOpen(true);
                }}
              >
                Dagens check-in
              </Pressable>
            ) : !allDone && next ? (
              <Pressable
                tour="next-exercise"
                className="ft-btn ft-btn--main"
                onPress={() => load(next.id)}
              >
                Næste øvelse
              </Pressable>
            ) : null}
            <Pressable tour="done-back" className="ft-link" feedback="dim" onPress={nav.popToRoot}>
              Tilbage til programmet
            </Pressable>
          </div>
        </motion.div>
      )}

      <Sheet open={how} onClose={() => setHow(false)}>
        <div className="ft-sheet">
          <h3>{ex.name}</h3>
          <p className="ft-sheet__sub">
            {ex.sets} sæt · {ex.reps} gentagelser · roligt tempo
          </p>
          <ol className="ft-steps">
            {ex.steps.map((s, i) => (
              <li key={i}>
                <i>{i + 1}</i>
                {s}
              </li>
            ))}
          </ol>
          <div className="ft-quote">
            <Photo src={THERAPIST.image} className="ft-avatar" />
            <span>
              <b>{THERAPIST.first} skriver</b>
              {ex.note}
            </span>
          </div>
          <Pressable tour="how-close" className="ft-btn ft-btn--main" onPress={() => setHow(false)}>
            Forstået
          </Pressable>
        </div>
      </Sheet>
    </div>
  );
}
