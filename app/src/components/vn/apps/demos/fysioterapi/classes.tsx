import { useState } from "react";
import ClockIcon from "@material-symbols/svg-400/outlined/schedule.svg?react";
import PinIcon from "@material-symbols/svg-400/outlined/location_on.svg?react";
import PersonIcon from "@material-symbols/svg-400/outlined/person.svg?react";
import CheckIcon from "@material-symbols/svg-400/outlined/check.svg?react";
import { NavBar } from "../../ios";
import { Pressable, Scroll, Sheet, useDemo } from "../../kit";
import { SCHEDULE, cap, day, type ClassSlot } from "./data";
import { Photo } from "./parts";
import { useStore } from "./store";

const spotsLabel = (s: ClassSlot) =>
  s.spots === 0 ? "Fuldt" : s.spots === 1 ? "1 plads tilbage" : `${s.spots} pladser tilbage`;

const mineLabel = (s: ClassSlot) => (s.spots === 0 ? "På ventelisten" : "Du er tilmeldt");

const endTime = (s: ClassSlot) => {
  const [h, m] = s.time.split(":").map(Number);
  const t = h * 60 + m + s.kind.minutes;
  return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
};

export function ClassesScreen() {
  const store = useStore();
  const { after, play, notify } = useDemo();
  const [offset, setOffset] = useState(0);
  const [open, setOpen] = useState<ClassSlot | null>(null);
  /** Kept after closing so the sheet does not empty while it slides away. */
  const [shown, setShown] = useState<ClassSlot | null>(null);
  const [busy, setBusy] = useState(false);
  const [justBooked, setJustBooked] = useState(false);

  const mine = SCHEDULE.filter((s) => store.booked.includes(s.id));
  const today = SCHEDULE.filter((s) => s.offset === offset);
  const slot = open ?? shown;
  const isMine = slot ? store.booked.includes(slot.id) : false;

  const show = (s: ClassSlot) => {
    setShown(s);
    setOpen(s);
    setJustBooked(false);
    setBusy(false);
  };
  const close = () => setOpen(null);

  const book = () => {
    if (!slot) return;
    setBusy(true);
    after(1000, () => {
      setBusy(false);
      setJustBooked(true);
      store.book(slot.id);
      play("success");
    });
  };

  const finish = () => {
    if (!slot) return;
    const d = day(slot.offset);
    close();
    after(700, () =>
      notify({
        title: slot.spots === 0 ? "Du står på ventelisten" : "Din plads er bekræftet",
        body: `${slot.kind.name} ${d.label} kl. ${slot.time} i ${slot.kind.room}.`,
      }),
    );
  };

  const cancel = () => {
    if (!slot) return;
    store.unbook(slot.id);
    close();
  };

  return (
    <>
      <NavBar title="Hold" eyebrow="Aalborg Fysioterapi · Vesterbro" />
      <div className="ft-days">
        {[0, 1, 2, 3, 4, 5, 6].map((o) => {
          const d = day(o);
          return (
            <Pressable
              key={o}
              tour={`day-${o}`}
              className="ft-day"
              feedback="none"
              sound="tick"
              data-on={o === offset}
              onPress={() => setOffset(o)}
            >
              <small>{o === 0 ? "i dag" : d.short}</small>
              <b>{d.date}</b>
              <i data-has={SCHEDULE.some((s) => s.offset === o && store.booked.includes(s.id))} />
            </Pressable>
          );
        })}
      </div>
      <Scroll>
        <div className="ft-pad">
          {mine.length > 0 && (
            <section className="ft-mine" data-tour="mine">
              <p className="ft-label">Dine tider</p>
              {mine.map((s) => (
                <Pressable
                  key={s.id}
                  tour={`mine-${s.id}`}
                  className="ft-ticket"
                  onPress={() => show(s)}
                >
                  <span className="ft-ticket__when">
                    <small>{day(s.offset).short}</small>
                    <b>{day(s.offset).date}</b>
                  </span>
                  <span className="ft-ticket__text">
                    <b>{s.kind.name}</b>
                    Kl. {s.time} · {s.kind.room} · {s.kind.coach}
                  </span>
                  <i className="ft-ticket__ok">
                    <CheckIcon />
                  </i>
                </Pressable>
              ))}
            </section>
          )}

          <p className="ft-label">
            {cap(day(offset).label)} {day(offset).date}. {day(offset).month}
          </p>
          <div className="ft-classes" key={offset}>
            {today.map((s) => {
              const booked = store.booked.includes(s.id);
              return (
                <Pressable
                  key={s.id}
                  tour={`class-${s.id}`}
                  className="ft-class"
                  onPress={() => show(s)}
                >
                  <Photo src={s.kind.image} className="ft-class__img" />
                  <span className="ft-class__text">
                    <small>
                      {s.time} – {endTime(s)}
                    </small>
                    <b>{s.kind.name}</b>
                    <span>
                      {s.kind.coach} · {s.kind.room}
                    </span>
                    <em
                      data-state={
                        booked ? "booked" : s.spots === 0 ? "full" : s.spots <= 3 ? "few" : "open"
                      }
                    >
                      {booked ? (
                        <>
                          <CheckIcon />
                          {mineLabel(s)}
                        </>
                      ) : (
                        spotsLabel(s)
                      )}
                    </em>
                  </span>
                </Pressable>
              );
            })}
          </div>
        </div>
      </Scroll>

      <Sheet open={open !== null} onClose={close}>
        {slot && (
          <div className="ft-sheet ft-book">
            {justBooked ? (
              <div className="ft-booked" data-tour="booked">
                <svg className="ft-done__mark" viewBox="0 0 120 120" aria-hidden="true">
                  <circle cx="60" cy="60" r="54" pathLength={1} />
                  <path d="M38 62 L54 78 L84 45" pathLength={1} />
                </svg>
                <h3>{slot.spots === 0 ? "Du står på ventelisten" : "Du er tilmeldt"}</h3>
                <p>
                  {slot.kind.name} {day(slot.offset).label} kl. {slot.time}.{" "}
                  {slot.spots === 0
                    ? "Du får besked med det samme, hvis der bliver en plads."
                    : "Vi sender en påmindelse to timer før."}
                </p>
                <Pressable tour="book-close" className="ft-btn ft-btn--main" onPress={finish}>
                  Færdig
                </Pressable>
              </div>
            ) : (
              <>
                <Photo src={slot.kind.image} className="ft-book__img" />
                <h3>{slot.kind.name}</h3>
                <p className="ft-sheet__sub">{slot.kind.blurb}</p>
                <ul className="ft-facts">
                  <li>
                    <ClockIcon />
                    <span>
                      <b>
                        {cap(day(slot.offset).label)} {day(slot.offset).date}.{" "}
                        {day(slot.offset).month}
                      </b>
                      Kl. {slot.time} – {endTime(slot)}
                    </span>
                  </li>
                  <li>
                    <PinIcon />
                    <span>
                      <b>{slot.kind.room}</b>
                      Vesterbro 62, 1. sal
                    </span>
                  </li>
                  <li>
                    <PersonIcon />
                    <span>
                      <b>{slot.kind.coach}</b>
                      {isMine ? mineLabel(slot) : spotsLabel(slot)} · hold på {slot.size}
                    </span>
                  </li>
                </ul>
                {isMine ? (
                  <Pressable
                    tour="unbook"
                    className="ft-btn ft-btn--soft ft-btn--wide"
                    onPress={cancel}
                  >
                    Meld afbud
                  </Pressable>
                ) : slot.spots === 0 ? (
                  <Pressable
                    tour="book"
                    className="ft-btn ft-btn--main"
                    disabled={busy}
                    onPress={book}
                  >
                    {busy ? <i className="ft-spin" /> : "Skriv mig på ventelisten"}
                  </Pressable>
                ) : (
                  <Pressable
                    tour="book"
                    className="ft-btn ft-btn--main"
                    disabled={busy}
                    onPress={book}
                  >
                    {busy ? <i className="ft-spin" /> : "Book plads"}
                  </Pressable>
                )}
                <p className="ft-fine">Gratis afbud indtil 4 timer før holdet starter.</p>
              </>
            )}
          </div>
        )}
      </Sheet>
    </>
  );
}
