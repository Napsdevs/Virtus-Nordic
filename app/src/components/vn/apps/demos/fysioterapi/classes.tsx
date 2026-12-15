import { useState } from "react";
import ClockIcon from "@material-symbols/svg-400/outlined/schedule.svg?react";
import PinIcon from "@material-symbols/svg-400/outlined/location_on.svg?react";
import PersonIcon from "@material-symbols/svg-400/outlined/person.svg?react";
import CheckIcon from "@material-symbols/svg-400/outlined/check.svg?react";
import ChevronIcon from "@material-symbols/svg-400/outlined/chevron_right.svg?react";
import { NavBar } from "../../ios";
import { Pressable, Scroll, Sheet, useDemo } from "../../kit";
import { CLINIC, KLIPPEKORT, SCHEDULE, cap, day, type ClassSlot } from "./data";
import { Photo } from "./parts";
import { useStore } from "./store";

const spotsLabel = (s: ClassSlot) =>
  s.spots === 0 ? "Fuldt booket" : s.spots === 1 ? "1 ledig plads" : `${s.spots} ledige pladser`;

const endTime = (s: ClassSlot) => {
  const [h, m] = s.time.split(".").map(Number);
  const t = h * 60 + m + s.kind.minutes;
  return `${String(Math.floor(t / 60)).padStart(2, "0")}.${String(t % 60).padStart(2, "0")}`;
};

const klipWord = (n: number) => `${n} klip`;
const kr = (n: number) => `${n.toLocaleString("da-DK")} kr.`;

/** The next seven days, so every weekday is always one tap away. */
const WEEK = [0, 1, 2, 3, 4, 5, 6].map((o) => ({ offset: o, ...day(o) }));
/** Open on today when it has klippekort classes, otherwise the next day that does. */
const FIRST_DAY = (
  WEEK.find((d) => SCHEDULE.some((s) => s.klip && s.weekday === d.weekday)) ?? WEEK[0]
).weekday;
const dayOf = (s: ClassSlot) => WEEK.find((d) => d.weekday === s.weekday) ?? WEEK[0];

export function ClassesScreen() {
  const store = useStore();
  const { after, play, notify } = useDemo();
  const [weekday, setWeekday] = useState(FIRST_DAY);
  const [all, setAll] = useState(false);
  const [open, setOpen] = useState<ClassSlot | null>(null);
  /** Kept after closing so the sheet does not empty while it slides away. */
  const [shown, setShown] = useState<ClassSlot | null>(null);
  const [busy, setBusy] = useState(false);
  const [justBooked, setJustBooked] = useState(false);
  const [shop, setShop] = useState(false);
  const [pick, setPick] = useState("k5");
  const [paying, setPaying] = useState<"idle" | "busy" | "done">("idle");

  const mine = SCHEDULE.filter((s) => store.booked.includes(s.id));
  const list = SCHEDULE.filter((s) => s.weekday === weekday && (all || s.klip));
  const slot = open ?? shown;
  const isMine = slot ? store.booked.includes(slot.id) : false;
  const picked = KLIPPEKORT.find((k) => k.id === pick) ?? KLIPPEKORT[1];
  const selected = WEEK.find((d) => d.weekday === weekday) ?? WEEK[0];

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
      store.addKlip(-1);
      play("success");
    });
  };

  const finish = () => {
    if (!slot) return;
    const d = dayOf(slot);
    close();
    after(700, () =>
      notify({
        title: "Din plads er bekræftet",
        body: `${slot.kind.name} ${d.label} kl. ${slot.time} i ${slot.room}.`,
      }),
    );
  };

  const cancel = () => {
    if (!slot) return;
    store.unbook(slot.id);
    store.addKlip(1);
    close();
  };

  const openShop = () => {
    close();
    setPaying("idle");
    setShop(true);
  };

  const pay = () => {
    setPaying("busy");
    after(1100, () => {
      setPaying("done");
      store.addKlip(picked.klip);
      play("success");
      after(1400, () => setShop(false));
    });
  };

  return (
    <>
      <NavBar title="Hold" eyebrow={CLINIC.name} />
      <div className="ft-days">
        {WEEK.map((d) => (
          <Pressable
            key={d.offset}
            tour={`day-${d.weekday}`}
            className="ft-day"
            feedback="none"
            sound="tick"
            data-on={d.weekday === weekday}
            data-closed={d.weekday === 0 || d.weekday === 6}
            onPress={() => setWeekday(d.weekday)}
          >
            <small>{d.offset === 0 ? "i dag" : d.short}</small>
            <b>{d.date}</b>
            <i data-has={mine.some((s) => s.weekday === d.weekday)} />
          </Pressable>
        ))}
      </div>
      <Scroll>
        <div className="ft-pad">
          <Pressable tour="klip" className="ft-klip" onPress={openShop}>
            <span className="ft-klip__n">{store.klip}</span>
            <span className="ft-klip__text">
              <b>Klippekort</b>
              {store.klip === 0 ? "Ingen klip tilbage" : "klip tilbage"}
            </span>
            <em>Køb klip</em>
            <ChevronIcon className="ft-chev" />
          </Pressable>

          {mine.length > 0 && (
            <section className="ft-mine" data-tour="mine">
              <p className="ft-label">Dine hold</p>
              {mine.map((s) => (
                <Pressable
                  key={s.id}
                  tour={`mine-${s.id}`}
                  className="ft-ticket"
                  onPress={() => show(s)}
                >
                  <span className="ft-ticket__when">
                    <small>{dayOf(s).short}</small>
                    <b>{dayOf(s).date}</b>
                  </span>
                  <span className="ft-ticket__text">
                    <b>{s.kind.name}</b>
                    Kl. {s.time} · {s.room} · {s.coach}
                  </span>
                  <i className="ft-ticket__ok">
                    <CheckIcon />
                  </i>
                </Pressable>
              ))}
            </section>
          )}

          <div className="ft-seg ft-seg--small">
            {(
              [
                [false, "Klippekort-hold"],
                [true, "Alle hold"],
              ] as const
            ).map(([value, label]) => (
              <Pressable
                key={label}
                tour={value ? "filter-all" : "filter-klip"}
                className="ft-seg__item"
                feedback="none"
                sound="tick"
                data-on={all === value}
                onPress={() => setAll(value)}
              >
                {label}
              </Pressable>
            ))}
          </div>

          <p className="ft-label ft-label--tight">
            {cap(selected.label)} {selected.date}. {selected.month}
          </p>
          <div className="ft-classes" key={`${weekday}${all}`}>
            {list.length === 0 && (
              <p className="ft-empty">
                {weekday === 0 || weekday === 6
                  ? "Ingen hold i weekenden. Klinikken har åbent alle hverdage."
                  : "Ingen klippekort-hold denne dag. Se alle hold."}
              </p>
            )}
            {list.map((s) => {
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
                      {s.room} · {s.coach}
                    </span>
                    <em
                      data-state={
                        booked ? "booked" : s.spots === 0 ? "full" : s.spots <= 2 ? "few" : "open"
                      }
                    >
                      {booked ? (
                        <>
                          <CheckIcon />
                          Du er tilmeldt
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
                <h3>Du er tilmeldt</h3>
                <p>
                  {slot.kind.name} {dayOf(slot).label} kl. {slot.time}. Du har brugt 1 klip og har{" "}
                  {klipWord(store.klip)} tilbage.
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
                        {cap(dayOf(slot).label)} {dayOf(slot).date}. {dayOf(slot).month}
                      </b>
                      Kl. {slot.time} – {endTime(slot)}
                    </span>
                  </li>
                  <li>
                    <PinIcon />
                    <span>
                      <b>{slot.room}</b>
                      {slot.room === "Lejbjergcentret"
                        ? "Sonjavej 2, 9000 Aalborg"
                        : `${CLINIC.address}, ${CLINIC.city}`}
                    </span>
                  </li>
                  <li>
                    <PersonIcon />
                    <span>
                      <b>{slot.coach}</b>
                      Fysioterapeut · {isMine ? "du er tilmeldt" : spotsLabel(slot).toLowerCase()}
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
                ) : !slot.klip ? (
                  <Pressable
                    tour="ask"
                    className="ft-btn ft-btn--main"
                    onPress={() => {
                      close();
                      store.setTab("messages");
                    }}
                  >
                    Skriv til klinikken
                  </Pressable>
                ) : slot.spots === 0 ? (
                  <Pressable tour="book" className="ft-btn ft-btn--main" disabled>
                    Holdet er fuldt
                  </Pressable>
                ) : store.klip === 0 ? (
                  <Pressable tour="book" className="ft-btn ft-btn--main" onPress={openShop}>
                    Køb klip
                  </Pressable>
                ) : (
                  <Pressable
                    tour="book"
                    className="ft-btn ft-btn--main"
                    disabled={busy}
                    onPress={book}
                  >
                    {busy ? <i className="ft-spin" /> : "Book med 1 klip"}
                  </Pressable>
                )}
                <p className="ft-fine">
                  {slot.klip
                    ? "Afbud senest kl. 08.00 samme dag, ellers bruges klippet."
                    : "Tilmelding sker gennem klinikken."}
                </p>
              </>
            )}
          </div>
        )}
      </Sheet>

      <Sheet open={shop} onClose={() => setShop(false)}>
        <div className="ft-sheet ft-shop">
          {paying === "done" ? (
            <div className="ft-booked">
              <svg className="ft-done__mark" viewBox="0 0 120 120" aria-hidden="true">
                <circle cx="60" cy="60" r="54" pathLength={1} />
                <path d="M38 62 L54 78 L84 45" pathLength={1} />
              </svg>
              <h3>{klipWord(picked.klip)} er lagt på dit kort</h3>
              <p>Du har nu {klipWord(store.klip)}.</p>
            </div>
          ) : (
            <>
              <h3>Klippekort</h3>
              <p className="ft-sheet__sub">Adgang til klinikkens klippekort-hold.</p>
              <div className="ft-options">
                {KLIPPEKORT.map((k) => (
                  <Pressable
                    key={k.id}
                    tour={`buy-${k.id}`}
                    className="ft-option"
                    feedback="none"
                    sound="tick"
                    data-on={pick === k.id}
                    onPress={() => setPick(k.id)}
                  >
                    <i />
                    <span>
                      <b>{klipWord(k.klip)}</b>
                      {k.valid}
                    </span>
                    <em>{kr(k.price)}</em>
                  </Pressable>
                ))}
              </div>
              <Pressable
                tour="pay"
                className="ft-btn ft-btn--main"
                disabled={paying === "busy"}
                onPress={pay}
              >
                {paying === "busy" ? <i className="ft-spin" /> : `Betal ${kr(picked.price)}`}
              </Pressable>
            </>
          )}
        </div>
      </Sheet>
    </>
  );
}
