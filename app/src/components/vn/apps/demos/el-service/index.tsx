import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import BoltIcon from "@material-symbols/svg-400/outlined/bolt-fill.svg?react";
import HomeIcon from "@material-symbols/svg-400/outlined/home.svg?react";
import CasesIcon from "@material-symbols/svg-400/outlined/assignment.svg?react";
import PersonIcon from "@material-symbols/svg-400/outlined/person.svg?react";
import BackIcon from "@material-symbols/svg-400/outlined/arrow_back_ios_new.svg?react";
import ChevronIcon from "@material-symbols/svg-400/outlined/chevron_right.svg?react";
import CallIcon from "@material-symbols/svg-400/outlined/call.svg?react";
import ChatIcon from "@material-symbols/svg-400/outlined/chat_bubble.svg?react";
import PinIcon from "@material-symbols/svg-400/outlined/location_on.svg?react";
import CameraIcon from "@material-symbols/svg-400/outlined/photo_camera.svg?react";
import AddPhotoIcon from "@material-symbols/svg-400/outlined/add_a_photo.svg?react";
import CloseIcon from "@material-symbols/svg-400/outlined/close.svg?react";
import CheckIcon from "@material-symbols/svg-400/outlined/check.svg?react";
import StarIcon from "@material-symbols/svg-400/outlined/star-fill.svg?react";
import FlashOnIcon from "@material-symbols/svg-400/outlined/flash_on.svg?react";
import FlashOffIcon from "@material-symbols/svg-400/outlined/flash_off.svg?react";
import SendIcon from "@material-symbols/svg-400/outlined/send.svg?react";
import DownloadIcon from "@material-symbols/svg-400/outlined/download.svg?react";
import ShieldIcon from "@material-symbols/svg-400/outlined/verified_user.svg?react";
import ClockIcon from "@material-symbols/svg-400/outlined/schedule.svg?react";
import PowerIcon from "@material-symbols/svg-400/outlined/power.svg?react";
import OutletIcon from "@material-symbols/svg-400/outlined/outlet.svg?react";
import LightIcon from "@material-symbols/svg-400/outlined/lightbulb.svg?react";
import PanelIcon from "@material-symbols/svg-400/outlined/electric_meter.svg?react";
import ChargerIcon from "@material-symbols/svg-400/outlined/ev_station.svg?react";
import MoreIcon from "@material-symbols/svg-400/outlined/more_horiz.svg?react";
import { HomeIndicator, StatusBar, type Glyph } from "../../ios";
import {
  Pressable,
  Scroll,
  Sheet,
  Stack,
  Tabs,
  useDemo,
  useNav,
  type DemoModule,
  type TourStep,
} from "../../kit";
import { LiveMap } from "./map";
import {
  CASE_NO,
  ElProvider,
  EXTRA_PRICE,
  kr,
  quoteLines,
  reached,
  useEl,
  type Job,
  type Slot,
} from "./store";
import "./styles.css";

const IMG = "/apps/el-service";

/* ───────────────────────────────── data ────────────────────────────────── */

const CATS: { id: string; label: string; icon: Glyph }[] = [
  { id: "power", label: "Strømmen går", icon: PowerIcon },
  { id: "outlet", label: "Stikkontakt", icon: OutletIcon },
  { id: "light", label: "Belysning", icon: LightIcon },
  { id: "panel", label: "Eltavle", icon: PanelIcon },
  { id: "charger", label: "Ladestander", icon: ChargerIcon },
  { id: "other", label: "Andet", icon: MoreIcon },
];
const catLabel = (id: string) => CATS.find((c) => c.id === id)?.label ?? "Andet";

type Report = {
  id: string;
  title: string;
  date: string;
  tech: string;
  total: number;
  work: string[];
  measures: { k: string; v: string; ref: string }[];
  photos?: boolean;
};

const PAST: Report[] = [
  {
    id: "4630",
    title: "Ny stikkontakt i køkken",
    date: "14. marts 2026",
    tech: "Sofie Holm",
    total: 1375,
    work: [
      "Dobbelt stikkontakt med jord monteret over bordpladen",
      "Ny kabelføring fra eksisterende dåse",
      "Gruppe 4 testet under belastning",
    ],
    measures: [
      { k: "Isolationsmodstand", v: "> 500 MΩ", ref: "Krav: over 1 MΩ" },
      { k: "Sløjfeimpedans", v: "0,42 Ω", ref: "Krav: under 1,5 Ω" },
    ],
  },
  {
    id: "4412",
    title: "Eltjek af bolig",
    date: "2. oktober 2025",
    tech: "Jonas Kjær",
    total: 995,
    work: [
      "Eltavle og 6 grupper gennemgået",
      "HPFI-afbryder prøvet med testknap og måling",
      "Synlige installationer i køkken og bad kontrolleret",
    ],
    measures: [
      { k: "HPFI udløsetid", v: "41 ms", ref: "Krav: under 300 ms" },
      { k: "Isolationsmodstand", v: "> 500 MΩ", ref: "Krav: over 1 MΩ" },
    ],
  },
];

const DAYS = [
  { id: "d0", top: "I dag", num: "15" },
  { id: "d1", top: "Ons", num: "16" },
  { id: "d2", top: "Tor", num: "17" },
  { id: "d3", top: "Fre", num: "18" },
  { id: "d4", top: "Man", num: "21" },
];
const DAY_NAMES: Record<string, string> = {
  d0: "I dag",
  d1: "Onsdag",
  d2: "Torsdag",
  d3: "Fredag",
  d4: "Mandag",
};

const slotsFor = (day: string): (Slot & { title: string; sub: string })[] =>
  day === "d0"
    ? [
        {
          id: "now",
          title: "Hurtigst muligt",
          sub: "Nærmeste elektriker er 12 min væk",
          label: "I dag, hurtigst muligt",
          urgent: true,
          fee: 395,
        },
        {
          id: "t13",
          title: "13:00 – 15:00",
          sub: "I dag",
          label: "I dag 13:00 – 15:00",
          urgent: false,
          fee: 295,
        },
        {
          id: "t15",
          title: "15:00 – 17:00",
          sub: "I dag",
          label: "I dag 15:00 – 17:00",
          urgent: false,
          fee: 295,
        },
      ]
    : ["8:00 – 10:00", "10:00 – 12:00", "13:00 – 15:00"].map((t, i) => ({
        id: `${day}-${i}`,
        title: t,
        sub: DAY_NAMES[day],
        label: `${DAY_NAMES[day]} ${t}`,
        urgent: false,
        fee: 295,
      }));

/* ─────────────────────────────── small parts ───────────────────────────── */

function Bar({ title, back, trailing }: { title: string; back: string; trailing?: ReactNode }) {
  const nav = useNav();
  return (
    <div className="el-bar">
      <Pressable className="el-bar__back" feedback="dim" onPress={nav.pop}>
        <BackIcon />
        {back}
      </Pressable>
      <span className="el-bar__title">{title}</span>
      <span className="el-bar__trail">{trailing}</span>
    </div>
  );
}

function Switch({
  on,
  onChange,
  label,
}: {
  on: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <Pressable
      className="el-switch"
      feedback="none"
      sound="tick"
      role="switch"
      aria-checked={on}
      aria-label={label}
      data-on={on}
      onPress={() => onChange(!on)}
    >
      <i />
    </Pressable>
  );
}

const Avatar = ({ size = 48 }: { size?: number }) => (
  <span className="el-avatar" style={{ width: size, height: size, fontSize: size * 0.36 }}>
    JK
    <i style={{ backgroundImage: `url(${IMG}/jonas.jpg)` }} />
  </span>
);

function CallSheet({
  open,
  onClose,
  name,
  sub,
  number,
  person,
}: {
  open: boolean;
  onClose: () => void;
  name: string;
  sub: string;
  number: string;
  person?: boolean;
}) {
  const { after } = useDemo();
  const [calling, setCalling] = useState(false);
  useEffect(() => {
    if (!open) setCalling(false);
  }, [open]);
  return (
    <Sheet open={open} onClose={onClose}>
      <div className="el-call">
        {person ? (
          <Avatar size={72} />
        ) : (
          <span className="el-call__mark">
            <BoltIcon />
          </span>
        )}
        <h3>{name}</h3>
        <p>{sub}</p>
        <b>{number}</b>
        <Pressable
          className="el-cta"
          data-tone="green"
          disabled={calling}
          onPress={() => {
            setCalling(true);
            after(1800, onClose);
          }}
        >
          <CallIcon />
          {calling ? "Ringer op …" : "Ring op"}
        </Pressable>
        <Pressable className="el-textbtn" feedback="dim" onPress={onClose}>
          Annuller
        </Pressable>
      </div>
    </Sheet>
  );
}

/* ══════════════════════════════════ Hjem ═══════════════════════════════════ */

function activeCopy(job: Job): { eyebrow: string; title: string; side?: ReactNode } {
  switch (job.phase) {
    case "booked":
      return { eyebrow: job.slot.label, title: "Vi finder en elektriker" };
    case "onway":
      return {
        eyebrow: "Ankommer ca. 9:54",
        title: "Jonas er på vej",
        side: (
          <>
            {job.eta}
            <small>min</small>
          </>
        ),
      };
    case "arrived":
    case "inspecting":
      return { eyebrow: "På stedet siden 9:54", title: "Jonas er hos dig" };
    case "quoted":
      return { eyebrow: "Venter på dig", title: "Tilbud klar til godkendelse" };
    case "working":
      return { eyebrow: "Tilbud godkendt", title: "Arbejdet er i gang" };
    default:
      return { eyebrow: "Afsluttet 10:48", title: "Arbejdet er udført" };
  }
}

const STEPS = ["Bekræftet", "På vej", "På stedet", "Tilbud", "Arbejde"];
const stepIndex = (job: Job) =>
  ({ none: 0, booked: 0, onway: 1, arrived: 2, inspecting: 2, quoted: 3, working: 4, done: 5 })[
    job.phase
  ];

function StepsBar({ job, labels = false }: { job: Job; labels?: boolean }) {
  const at = stepIndex(job);
  return (
    <div className="el-steps" data-labels={labels}>
      {STEPS.map((s, i) => (
        <span key={s} data-state={i < at ? "done" : i === at ? "now" : "todo"}>
          <i />
          {labels && <em>{s}</em>}
        </span>
      ))}
    </div>
  );
}

function ActiveCard({ job }: { job: Job }) {
  const nav = useNav();
  const copy = activeCopy(job);
  return (
    <Pressable
      tour="active-case"
      className="el-active"
      data-phase={job.phase}
      onPress={() => nav.push("case")}
    >
      <span className="el-active__head">
        <span className="el-live" data-done={job.phase === "done"} />
        Sag {CASE_NO}
        <ChevronIcon />
      </span>
      <span className="el-active__body">
        <span>
          <small>{copy.eyebrow}</small>
          <b>{copy.title}</b>
        </span>
        {copy.side && <span className="el-active__eta">{copy.side}</span>}
      </span>
      <StepsBar job={job} />
    </Pressable>
  );
}

function HomeTab() {
  const nav = useNav();
  const { job, setDraft, setTab } = useEl();
  const [call, setCall] = useState(false);
  const start = (category: string | null) => {
    setDraft({ category });
    nav.push("report");
  };
  return (
    <>
      <Scroll>
        <header className="el-top">
          <span className="el-logo">
            <i>
              <BoltIcon />
            </i>
            <span>
              Aalborg <b>El-service</b>
            </span>
          </span>
          <Pressable
            className="el-iconbtn"
            onPress={() => setCall(true)}
            aria-label="Ring til døgnvagten"
          >
            <CallIcon />
          </Pressable>
        </header>

        <div className="el-hello">
          <h1>Godmorgen, Mette</h1>
          <p>
            <PinIcon />
            Vesterbro 44, 2. th · 9000 Aalborg
          </p>
        </div>

        {job && <ActiveCard job={job} />}

        {(!job || job.phase === "done") && (
          <div className="el-hero">
            <svg className="el-hero__art" viewBox="0 0 358 190" aria-hidden="true">
              <g fill="none" stroke="#fff" strokeWidth="1.2" opacity="0.2">
                <path d="M210 -4V34H262V78H330V132H372" />
                <path d="M244 -4V16H300V58H372" />
                <path d="M186 194V150H238V112H296V194" />
                <path d="M330 132V194" />
              </g>
              <g fill="#fff" opacity="0.34">
                <circle cx="262" cy="78" r="3.5" />
                <circle cx="300" cy="58" r="3.5" />
                <circle cx="238" cy="112" r="3.5" />
                <circle cx="330" cy="132" r="3.5" />
              </g>
            </svg>
            <h2>Noget galt med strømmen?</h2>
            <p>Tag et billede, så sender vi en elektriker.</p>
            <Pressable tour="new-report" className="el-hero__btn" onPress={() => start(null)}>
              <CameraIcon />
              Meld en fejl
            </Pressable>
          </div>
        )}

        <h2 className="el-h">Hvad kan vi hjælpe med?</h2>
        <div className="el-quick">
          {CATS.slice(0, 4).map(({ id, label, icon: Icon }) => (
            <Pressable key={id} className="el-quick__tile" onPress={() => start(id)}>
              <i>
                <Icon />
              </i>
              {label}
            </Pressable>
          ))}
        </div>

        <div className="el-hrow">
          <h2 className="el-h">Tidligere besøg</h2>
          <Pressable className="el-link" feedback="dim" onPress={() => setTab("cases")}>
            Se alle
          </Pressable>
        </div>
        <div className="el-list">
          {PAST.map((p) => (
            <PastRow key={p.id} report={p} />
          ))}
        </div>
        <div className="el-pad" />
      </Scroll>
      <CallSheet
        open={call}
        onClose={() => setCall(false)}
        name="Døgnvagt"
        sub="Vi svarer hele døgnet, alle ugens dage."
        number="98 12 40 40"
      />
    </>
  );
}

function PastRow({ report }: { report: Report }) {
  const nav = useNav();
  return (
    <Pressable className="el-row" feedback="dim" onPress={() => nav.push("service", report)}>
      <span className="el-row__icon">
        <CheckIcon />
      </span>
      <span className="el-row__text">
        <b>{report.title}</b>
        <small>
          {report.date} · {report.tech}
        </small>
      </span>
      <ChevronIcon className="el-row__chev" />
    </Pressable>
  );
}

/* ═════════════════════════════ Sager og Konto ══════════════════════════════ */

function CasesTab() {
  const { job } = useEl();
  return (
    <Scroll>
      <h1 className="el-title">Sager</h1>
      {job && (
        <>
          <h2 className="el-h">Aktuel</h2>
          <ActiveCard job={job} />
        </>
      )}
      <h2 className="el-h">Afsluttede</h2>
      <div className="el-list">
        {PAST.map((p) => (
          <PastRow key={p.id} report={p} />
        ))}
      </div>
      <div className="el-pad" />
    </Scroll>
  );
}

function AccountTab() {
  const [push, setPush] = useState(true);
  const [sms, setSms] = useState(true);
  const [mail, setMail] = useState(false);
  return (
    <Scroll>
      <h1 className="el-title">Konto</h1>
      <div className="el-profile">
        <span className="el-profile__av">ML</span>
        <span>
          <b>Mette Lindgaard</b>
          <small>mette@lindgaard.dk · 28 41 90 37</small>
        </span>
      </div>
      <h2 className="el-h">Adresse</h2>
      <div className="el-list">
        <div className="el-row">
          <span className="el-row__icon" data-tone="blue">
            <PinIcon />
          </span>
          <span className="el-row__text">
            <b>Vesterbro 44, 2. th</b>
            <small>9000 Aalborg · Eltavle i entréen</small>
          </span>
        </div>
      </div>
      <h2 className="el-h">Beskeder</h2>
      <div className="el-list">
        <div className="el-row">
          <span className="el-row__text">
            <b>Notifikationer</b>
            <small>Når elektrikeren er på vej, og når et tilbud er klar</small>
          </span>
          <Switch on={push} onChange={setPush} label="Notifikationer" />
        </div>
        <div className="el-row">
          <span className="el-row__text">
            <b>Sms</b>
            <small>Påmindelse dagen før et besøg</small>
          </span>
          <Switch on={sms} onChange={setSms} label="Sms" />
        </div>
        <div className="el-row">
          <span className="el-row__text">
            <b>Servicerapport på e-mail</b>
            <small>Kopi som PDF efter hvert besøg</small>
          </span>
          <Switch on={mail} onChange={setMail} label="Servicerapport på e-mail" />
        </div>
      </div>
      <div className="el-pad" />
    </Scroll>
  );
}

function Main() {
  const { tab, setTab, job } = useEl();
  const open = job && job.phase !== "done" ? 1 : undefined;
  return (
    <>
      <div className="el-tab" hidden={tab !== "home"}>
        <HomeTab />
      </div>
      <div className="el-tab" hidden={tab !== "cases"}>
        <CasesTab />
      </div>
      <div className="el-tab" hidden={tab !== "account"}>
        <AccountTab />
      </div>
      <Tabs
        value={tab}
        onChange={setTab}
        items={[
          { id: "home", label: "Hjem", icon: HomeIcon },
          { id: "cases", label: "Sager", icon: CasesIcon, badge: open },
          { id: "account", label: "Konto", icon: PersonIcon },
        ]}
      />
    </>
  );
}

/* ═══════════════════════════════ Meld en fejl ══════════════════════════════ */

function ReportScreen() {
  const nav = useNav();
  const { draft, setDraft, setCamera } = useEl();
  return (
    <>
      <Bar title="Meld en fejl" back="Hjem" />
      <Scroll>
        <h2 className="el-h">Hvad drejer det sig om?</h2>
        <div className="el-cats">
          {CATS.map(({ id, label, icon: Icon }) => (
            <Pressable
              key={id}
              tour={`cat-${id}`}
              className="el-cat"
              sound="tick"
              data-on={draft.category === id}
              onPress={() => setDraft({ category: id })}
            >
              <Icon />
              {label}
            </Pressable>
          ))}
        </div>

        <h2 className="el-h">Vis os problemet</h2>
        <div className="el-photos">
          {draft.photo && (
            <span className="el-photo">
              <img src={`${IMG}/fault.jpg`} alt="" draggable={false} />
              <Pressable
                className="el-photo__x"
                onPress={() => setDraft({ photo: false })}
                aria-label="Fjern billede"
              >
                <CloseIcon />
              </Pressable>
            </span>
          )}
          {!draft.photo && (
            <Pressable tour="add-photo" className="el-addphoto" onPress={() => setCamera(true)}>
              <AddPhotoIcon />
              Tag billede
            </Pressable>
          )}
          <p>
            Et billede af eltavlen eller fejlen hjælper elektrikeren med at tage de rigtige dele
            med.
          </p>
        </div>

        <h2 className="el-h">Beskriv kort</h2>
        <textarea
          data-tour="note"
          className="el-note"
          rows={3}
          placeholder="Hvornår sker det, og hvad har du prøvet?"
          value={draft.note}
          onChange={(e) => setDraft({ note: e.target.value })}
        />

        <div className="el-list el-list--flat">
          <div className="el-row">
            <span className="el-row__icon" data-tone="blue">
              <PinIcon />
            </span>
            <span className="el-row__text">
              <b>Vesterbro 44, 2. th</b>
              <small>9000 Aalborg</small>
            </span>
          </div>
        </div>
        <div className="el-pad" />
      </Scroll>
      <div className="el-foot">
        <Pressable
          tour="to-slot"
          className="el-cta"
          disabled={!draft.category}
          onPress={() => nav.push("slot")}
        >
          Vælg tidspunkt
        </Pressable>
      </div>
    </>
  );
}

function Camera() {
  const { camera, setCamera, setDraft, clock } = useEl();
  const { play, after } = useDemo();
  const [shot, setShot] = useState(false);
  const [flash, setFlash] = useState(false);
  useEffect(() => {
    if (camera) setShot(false);
  }, [camera]);
  return (
    <AnimatePresence>
      {camera && (
        <motion.div
          className="el-cam"
          initial={{ y: "100%" }}
          animate={{ y: 0 }}
          exit={{ y: "100%" }}
          transition={{ type: "spring", stiffness: 340, damping: 36 }}
        >
          <StatusBar time={clock} />
          <div className="el-cam__view" data-shot={shot}>
            <img src={`${IMG}/fault.jpg`} alt="" draggable={false} />
            <span className="el-cam__grid" />
            {!shot && <span className="el-cam__focus" />}
            {shot && <span className="el-cam__flash" />}
          </div>
          <div className="el-cam__bar">
            {shot ? (
              <>
                <Pressable className="el-cam__text" feedback="dim" onPress={() => setShot(false)}>
                  Tag om
                </Pressable>
                <Pressable
                  tour="use-photo"
                  className="el-cam__text"
                  data-strong="true"
                  feedback="dim"
                  onPress={() => {
                    setDraft({ photo: true });
                    setCamera(false);
                    after(260, () => play("pop"));
                  }}
                >
                  Brug billede
                </Pressable>
              </>
            ) : (
              <>
                <Pressable className="el-cam__text" feedback="dim" onPress={() => setCamera(false)}>
                  Annuller
                </Pressable>
                <Pressable
                  tour="shutter"
                  className="el-cam__shutter"
                  sound={false}
                  aria-label="Tag billede"
                  onPress={() => {
                    play("shutter");
                    setShot(true);
                  }}
                >
                  <i />
                </Pressable>
                <Pressable
                  className="el-cam__flashbtn"
                  sound="tick"
                  data-on={flash}
                  aria-label="Blitz"
                  onPress={() => setFlash((f) => !f)}
                >
                  {flash ? <FlashOnIcon /> : <FlashOffIcon />}
                </Pressable>
              </>
            )}
          </div>
          <HomeIndicator />
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ═══════════════════════════════ Vælg tidspunkt ════════════════════════════ */

function SlotScreen() {
  const nav = useNav();
  const { draft, book, setTab } = useEl();
  const { after, play } = useDemo();
  const [day, setDay] = useState("d0");
  const [pick, setPick] = useState<Slot | null>(null);
  const [busy, setBusy] = useState(false);
  const slots = slotsFor(day);

  const confirm = () => {
    if (!pick) return;
    setBusy(true);
    after(1000, () => {
      play("success");
      book(pick);
      setTab("home");
      nav.popToRoot();
    });
  };

  return (
    <>
      <Bar title="Vælg tidspunkt" back="Tilbage" />
      <Scroll>
        <div className="el-days">
          {DAYS.map((d) => (
            <Pressable
              key={d.id}
              tour={`day-${d.id}`}
              className="el-day"
              sound="tick"
              data-on={day === d.id}
              onPress={() => {
                setDay(d.id);
                setPick(null);
              }}
            >
              <small>{d.top}</small>
              <b>{d.num}</b>
              <em>dec.</em>
            </Pressable>
          ))}
        </div>

        <h2 className="el-h">Ledige tider</h2>
        <div className="el-slots">
          {slots.map((s) => (
            <Pressable
              key={s.id}
              tour={`slot-${s.id}`}
              className="el-slot"
              sound="tick"
              data-on={pick?.id === s.id}
              onPress={() => setPick(s)}
            >
              <span className="el-radio" />
              <span className="el-slot__text">
                <b>
                  {s.title}
                  {s.urgent && <i className="el-tag">Akut</i>}
                </b>
                <small>{s.sub}</small>
              </span>
              <span className="el-slot__fee">
                {s.fee} kr.
                <small>udkald</small>
              </span>
            </Pressable>
          ))}
        </div>

        <h2 className="el-h">Din fejlmelding</h2>
        <div className="el-summary">
          {draft.photo && <img src={`${IMG}/fault.jpg`} alt="" draggable={false} />}
          <span>
            <b>{catLabel(draft.category ?? "other")}</b>
            <small>{draft.note.trim() || "Ingen beskrivelse"}</small>
            <small>Vesterbro 44, 2. th</small>
          </span>
        </div>
        <div className="el-pad" />
      </Scroll>
      <div className="el-foot">
        <p className="el-foot__note">Du betaler først, når arbejdet er udført.</p>
        <Pressable tour="book" className="el-cta" disabled={!pick || busy} onPress={confirm}>
          {busy ? <i className="el-spin" /> : "Bestil elektriker"}
        </Pressable>
      </div>
    </>
  );
}

/* ═════════════════════════════════ Sagen ═══════════════════════════════════ */

type Msg = { me: boolean; text: string };

function ChatSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { after, play } = useDemo();
  const [msgs, setMsgs] = useState<Msg[]>([
    { me: false, text: "Hej Mette. Jeg er på vej. Er der fri adgang til eltavlen?" },
  ]);
  const [text, setText] = useState("");
  const [typing, setTyping] = useState(false);
  const end = useRef<HTMLDivElement | null>(null);
  const answered = msgs.some((m) => m.me);

  useEffect(() => {
    const box = end.current?.parentElement;
    if (box) box.scrollTop = box.scrollHeight;
  }, [msgs, typing, open]);

  const send = (t: string) => {
    const body = t.trim();
    if (!body) return;
    play("swoosh", { volume: 0.6 });
    setMsgs((m) => [...m, { me: true, text: body }]);
    setText("");
    if (answered) return;
    after(900, () => setTyping(true));
    after(2600, () => {
      setTyping(false);
      play("pop");
      setMsgs((m) => [...m, { me: false, text: "Perfekt, tak. Vi ses om lidt." }]);
    });
  };

  return (
    <Sheet open={open} onClose={onClose} detent="large">
      <div className="el-chat">
        <header>
          <Avatar size={36} />
          <span>
            <b>Jonas Kjær</b>
            <small>Elektriker · Vogn 3</small>
          </span>
          <Pressable className="el-iconbtn" data-size="s" onPress={onClose} aria-label="Luk">
            <CloseIcon />
          </Pressable>
        </header>
        <div className="el-chat__log k-scroll">
          {msgs.map((m, i) => (
            <p key={i} data-me={m.me}>
              {m.text}
            </p>
          ))}
          {typing && (
            <p className="el-chat__typing">
              <i />
              <i />
              <i />
            </p>
          )}
          <div ref={end} />
        </div>
        {!answered && (
          <div className="el-chat__quick">
            {["Ja, den hænger i entréen", "Ring på ved 2. th"].map((q) => (
              <Pressable key={q} className="el-chip" sound={false} onPress={() => send(q)}>
                {q}
              </Pressable>
            ))}
          </div>
        )}
        <form
          className="el-chat__input"
          onSubmit={(e) => {
            e.preventDefault();
            send(text);
          }}
        >
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Skriv en besked"
            aria-label="Besked"
          />
          <Pressable
            className="el-chat__send"
            sound={false}
            disabled={!text.trim()}
            onPress={() => send(text)}
            aria-label="Send"
          >
            <SendIcon />
          </Pressable>
        </form>
      </div>
    </Sheet>
  );
}

const WORK = ["Strømmen afbrudt og sikret", "Ny HPFI-afbryder monteret", "Test og måling"];

function CaseScreen() {
  const nav = useNav();
  const { job, track } = useEl();
  const [chat, setChat] = useState(false);
  const [call, setCall] = useState(false);
  useEffect(() => {
    track();
  }, [track]);
  if (!job) return null;

  const { phase } = job;
  const quote = quoteLines(job);
  const head = (() => {
    switch (phase) {
      case "booked":
        return { title: "Vi finder en elektriker", sub: "Det tager som regel under et minut." };
      case "onway":
        return { title: "Jonas er på vej", sub: "Ankommer ca. 9:54" };
      case "arrived":
        return { title: "Jonas er ankommet", sub: "Han ringer på om et øjeblik." };
      case "inspecting":
        return {
          title: "Jonas undersøger fejlen",
          sub: "Du får et tilbud, før arbejdet går i gang.",
        };
      case "quoted":
        return { title: "Tilbud klar", sub: "Jonas venter på din godkendelse." };
      case "working":
        return { title: "Arbejdet er i gang", sub: "Forventes færdigt ca. 10:50" };
      default:
        return { title: "Arbejdet er udført", sub: "Afsluttet i dag kl. 10:48" };
    }
  })();

  const log = [
    reached(phase, "done") && ["10:48", "Arbejdet afsluttet"],
    reached(phase, "working") && ["10:06", "Tilbud godkendt"],
    reached(phase, "quoted") && ["10:02", "Tilbud modtaget"],
    reached(phase, "arrived") && ["9:54", "Jonas ankom"],
    reached(phase, "onway") && ["9:42", "Jonas kørte fra værkstedet"],
    ["9:41", "Tid bekræftet"],
    ["9:41", "Fejl meldt"],
  ].filter(Boolean) as string[][];

  return (
    <>
      <div className="el-float">
        <Pressable className="el-iconbtn" data-float="true" onPress={nav.pop} aria-label="Tilbage">
          <BackIcon />
        </Pressable>
        <span className="el-float__chip">Sag {CASE_NO}</span>
      </div>
      <Scroll>
        <LiveMap phase={phase} drive={job.drive} />
        <div className="el-panel">
          <div className="el-status">
            <span>
              <h2 key={head.title}>{head.title}</h2>
              <p>{head.sub}</p>
            </span>
            {phase === "onway" && (
              <span className="el-status__eta">
                <b key={job.eta}>{job.eta}</b>
                min
              </span>
            )}
            {reached(phase, "arrived") && <i data-tour="arrived" hidden />}
          </div>
          <StepsBar job={job} labels />

          {phase === "quoted" && (
            <div className="el-offer">
              <span>
                <small>Tilbud {CASE_NO}-A</small>
                <b>Udskiftning af HPFI-afbryder</b>
              </span>
              <em>{kr(quote.total)}</em>
              <Pressable tour="see-quote" className="el-cta" onPress={() => nav.push("quote")}>
                Se tilbud
              </Pressable>
            </div>
          )}

          {phase === "working" && (
            <ul className="el-work">
              {WORK.map((w, i) => (
                <li
                  key={w}
                  data-state={i < job.workStep ? "done" : i === job.workStep ? "now" : "todo"}
                >
                  <i>
                    <CheckIcon />
                  </i>
                  {w}
                </li>
              ))}
            </ul>
          )}

          {phase === "done" && (
            <div className="el-offer" data-tone="green">
              <span>
                <small>Servicerapport</small>
                <b>Fotos, målinger og garanti</b>
              </span>
              <em>{kr(quote.total)}</em>
              <Pressable tour="see-report" className="el-cta" onPress={() => nav.push("service")}>
                Se servicerapport
              </Pressable>
            </div>
          )}

          {reached(phase, "onway") && (
            <div className="el-tech">
              <Avatar />
              <span className="el-tech__text">
                <b>Jonas Kjær</b>
                <small>
                  Aut. elinstallatør · <StarIcon /> 4,9
                </small>
              </span>
              <Pressable
                className="el-iconbtn"
                data-tone="soft"
                onPress={() => setChat(true)}
                aria-label="Skriv til Jonas"
              >
                <ChatIcon />
              </Pressable>
              <Pressable
                className="el-iconbtn"
                data-tone="soft"
                onPress={() => setCall(true)}
                aria-label="Ring til Jonas"
              >
                <CallIcon />
              </Pressable>
            </div>
          )}

          <h3 className="el-h">Din fejlmelding</h3>
          <div className="el-summary">
            {job.photo && <img src={`${IMG}/fault.jpg`} alt="" draggable={false} />}
            <span>
              <b>{catLabel(job.category)}</b>
              <small>{job.note || "Ingen beskrivelse"}</small>
              <small>Vesterbro 44, 2. th</small>
            </span>
          </div>

          <h3 className="el-h">Forløb</h3>
          <ol className="el-log">
            {log.map(([time, label]) => (
              <li key={label}>
                <time>{time}</time>
                {label}
              </li>
            ))}
          </ol>
          <div className="el-pad" />
        </div>
      </Scroll>
      <ChatSheet open={chat} onClose={() => setChat(false)} />
      <CallSheet
        open={call}
        onClose={() => setCall(false)}
        name="Jonas Kjær"
        sub="Elektriker · Vogn 3"
        number="28 77 14 03"
        person
      />
    </>
  );
}

/* ════════════════════════════════ Tilbud ═══════════════════════════════════ */

function HoldButton({
  tour,
  children,
  onDone,
}: {
  tour: string;
  children: ReactNode;
  onDone: () => void;
}) {
  const { after, play } = useDemo();
  const [holding, setHolding] = useState(false);
  const [done, setDone] = useState(false);
  const fired = useRef(false);
  const cancel = useRef<(() => void) | null>(null);

  const finish = () => {
    if (fired.current) return;
    fired.current = true;
    setDone(true);
    setHolding(false);
    play("success");
    onDone();
  };
  const release = () => {
    cancel.current?.();
    cancel.current = null;
    setHolding(false);
  };

  return (
    <button
      type="button"
      data-tour={tour}
      className="el-hold"
      data-holding={holding}
      data-done={done}
      onPointerDown={(e) => {
        if (!e.isTrusted || fired.current) return;
        setHolding(true);
        play("tick");
        cancel.current = after(950, finish);
      }}
      onPointerUp={release}
      onPointerLeave={release}
      onPointerCancel={release}
      // A pointer has to hold; the tour's click and the keyboard confirm at once.
      onClick={(e) => {
        if (!e.nativeEvent.isTrusted || e.detail === 0) finish();
      }}
    >
      <i className="el-hold__fill" />
      <span>
        {done ? (
          <>
            <CheckIcon />
            Godkendt
          </>
        ) : (
          children
        )}
      </span>
    </button>
  );
}

function QuoteScreen() {
  const nav = useNav();
  const { job, setExtra, approve } = useEl();
  const { after } = useDemo();
  if (!job) return null;
  const q = quoteLines(job);
  return (
    <>
      <Bar title={`Tilbud ${CASE_NO}-A`} back="Sag" />
      <Scroll>
        <div className="el-finding">
          <img src={`${IMG}/fault.jpg`} alt="" draggable={false} />
          <span className="el-finding__by">
            <Avatar size={28} />
            Jonas Kjær · kl. 9:58
          </span>
        </div>
        <div className="el-findtext">
          <h2>HPFI-afbryderen skal skiftes</h2>
          <p>
            Den er slidt og kobler ud, når opvaskemaskinen starter. Jeg har en ny med i bilen og kan
            skifte den med det samme.
          </p>
        </div>

        <div className="el-lines">
          {q.lines.map((l) => (
            <div key={l.name} className="el-line">
              <span>
                {l.name}
                {l.qty && <small>{l.qty}</small>}
              </span>
              <b>{kr(l.price)}</b>
            </div>
          ))}
        </div>

        <div className="el-extra">
          <span>
            <b>Ny mærkning af grupper</b>
            <small>Tydelige mærkater på alle grupper i tavlen · {kr(EXTRA_PRICE)}</small>
          </span>
          <Switch on={job.extra} onChange={setExtra} label="Ny mærkning af grupper" />
        </div>

        <div className="el-totals" data-tour="quote-total">
          <p>
            <span>Subtotal</span>
            <span>{kr(q.sub)}</span>
          </p>
          <p>
            <span>Moms 25 %</span>
            <span>{kr(q.vat)}</span>
          </p>
          <p className="el-totals__sum">
            <span>I alt</span>
            <b key={q.total}>{kr(q.total)}</b>
          </p>
        </div>

        <div className="el-facts">
          <span>
            <CheckIcon />
            Fast pris
          </span>
          <span>
            <ClockIcon />
            Ca. 45 min
          </span>
          <span>
            <ShieldIcon />2 års garanti
          </span>
        </div>
        <div className="el-pad" />
      </Scroll>
      <div className="el-foot">
        <HoldButton
          tour="approve"
          onDone={() => {
            approve();
            after(750, nav.pop);
          }}
        >
          Hold for at godkende
        </HoldButton>
      </div>
    </>
  );
}

/* ═════════════════════════════ Servicerapport ══════════════════════════════ */

function Stars({ value, onRate }: { value: number; onRate: (n: number) => void }) {
  const { play } = useDemo();
  return (
    <div className="el-stars" data-rated={value > 0}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Pressable
          key={n}
          tour={`star-${n}`}
          className="el-star"
          sound={false}
          data-on={n <= value}
          style={{ transitionDelay: `${n * 45}ms` }}
          aria-label={`${n} af 5`}
          onPress={() => {
            onRate(n);
            play("pop", { rate: 0.8 + n * 0.08 });
          }}
        >
          <StarIcon />
        </Pressable>
      ))}
    </div>
  );
}

function ServiceScreen({ params }: { params?: Report }) {
  const { job, rate } = useEl();
  const { after, play } = useDemo();
  const [pdf, setPdf] = useState<"idle" | "busy" | "done">("idle");
  const [view, setView] = useState<null | "before" | "after">(null);
  const [pastRating, setPastRating] = useState(5);

  const current: Report | null =
    params ??
    (job
      ? {
          id: CASE_NO,
          title: "Udskiftning af HPFI-afbryder",
          date: "I dag kl. 10:48",
          tech: "Jonas Kjær",
          total: quoteLines(job).total,
          photos: true,
          work: [
            "Defekt HPFI-afbryder afmonteret",
            "Ny HPFI-afbryder 40 A, type A monteret",
            "Alle grupper testet under belastning",
            ...(job.extra ? ["Grupper mærket på ny"] : []),
          ],
          measures: [
            { k: "HPFI udløsetid", v: "18 ms", ref: "Krav: under 300 ms" },
            { k: "Udløsestrøm", v: "24 mA", ref: "Krav: 15–30 mA" },
            { k: "Isolationsmodstand", v: "> 500 MΩ", ref: "Krav: over 1 MΩ" },
          ],
        }
      : null);
  if (!current) return null;
  const live = !params;
  const rating = live ? (job?.rating ?? 0) : pastRating;

  return (
    <>
      <Bar title="Servicerapport" back={live ? "Sag" : "Tilbage"} />
      <Scroll>
        <div className="el-done">
          <span className="el-done__check">
            <CheckIcon />
          </span>
          <h2>{current.title}</h2>
          <p>
            Sag {current.id} · {current.date}
          </p>
        </div>

        <div className="el-rate">
          <span>
            <b>{rating > 0 && live ? "Tak for din vurdering" : `Hvordan var besøget?`}</b>
            <small>{current.tech}</small>
          </span>
          <Stars value={rating} onRate={live ? rate : setPastRating} />
        </div>

        {current.photos && (
          <div className="el-ba">
            <Pressable className="el-ba__tile" onPress={() => setView("before")}>
              <img src={`${IMG}/fault.jpg`} alt="" draggable={false} />
              <em>Før</em>
            </Pressable>
            <Pressable className="el-ba__tile" onPress={() => setView("after")}>
              <img src={`${IMG}/after.jpg`} alt="" draggable={false} />
              <em data-tone="green">Efter</em>
            </Pressable>
          </div>
        )}

        <h3 className="el-h">Udført arbejde</h3>
        <ul className="el-checks">
          {current.work.map((w) => (
            <li key={w}>
              <CheckIcon />
              {w}
            </li>
          ))}
        </ul>

        <h3 className="el-h">Målinger</h3>
        <div className="el-measures" data-tour="measures">
          {current.measures.map((m) => (
            <div key={m.k}>
              <span>
                {m.k}
                <small>{m.ref}</small>
              </span>
              <b>{m.v}</b>
              <i>
                <CheckIcon />
              </i>
            </div>
          ))}
        </div>

        <div className="el-warranty">
          <ShieldIcon />
          <span>
            <b>2 års garanti på arbejdet</b>
            <small>
              Gælder til {live ? "15. december 2028" : "samme dato to år efter besøget"}
            </small>
          </span>
        </div>

        <h3 className="el-h">Faktura</h3>
        <div className="el-invoice">
          <span>
            <b>{kr(current.total)}</b>
            <small>Inkl. moms · sendt til mette@lindgaard.dk</small>
          </span>
          <Pressable
            className="el-pdf"
            data-state={pdf}
            disabled={pdf !== "idle"}
            onPress={() => {
              setPdf("busy");
              after(1100, () => {
                setPdf("done");
                play("pop");
              });
            }}
          >
            {pdf === "busy" ? (
              <i className="el-spin" data-tone="blue" />
            ) : pdf === "done" ? (
              <CheckIcon />
            ) : (
              <DownloadIcon />
            )}
            {pdf === "done" ? "Gemt" : "PDF"}
          </Pressable>
        </div>
        <div className="el-pad" />
      </Scroll>

      <Sheet open={view !== null} onClose={() => setView(null)}>
        <div className="el-viewer">
          <img
            src={`${IMG}/${view === "after" ? "after" : "fault"}.jpg`}
            alt=""
            draggable={false}
          />
          <p>
            <b>{view === "after" ? "Efter" : "Før"}</b>
            {view === "after"
              ? "Ny HPFI-afbryder monteret og testet"
              : "Dit billede fra fejlmeldingen"}
          </p>
        </div>
      </Sheet>
    </>
  );
}

/* ═════════════════════════════════ App ═════════════════════════════════════ */

function Shell() {
  const { clock } = useEl();
  return (
    <>
      <StatusBar time={clock} />
      <Stack
        initial="main"
        screens={{
          main: Main,
          report: ReportScreen,
          slot: SlotScreen,
          case: CaseScreen,
          quote: QuoteScreen,
          service: ServiceScreen,
        }}
      />
      <HomeIndicator />
      <Camera />
    </>
  );
}

function App() {
  return (
    <ElProvider>
      <Shell />
    </ElProvider>
  );
}

const tour: TourStep[] = [
  { do: "chapter", id: "report" },
  { do: "wait", ms: 1300 },
  { do: "tap", target: "new-report" },
  { do: "wait", ms: 400 },
  { do: "tap", target: "cat-power" },
  { do: "tap", target: "add-photo" },
  { do: "wait", ms: 1200 },
  { do: "tap", target: "shutter" },
  { do: "wait", ms: 600 },
  { do: "tap", target: "use-photo" },
  { do: "wait", ms: 500 },
  { do: "type", target: "note", text: "Slår ud, når opvaskeren starter" },
  { do: "wait", ms: 400 },
  { do: "tap", target: "to-slot" },

  { do: "chapter", id: "slot" },
  { do: "wait", ms: 800 },
  { do: "tap", target: "slot-now" },
  { do: "wait", ms: 400 },
  { do: "tap", target: "book" },

  // The electrician accepts 2.2 s after the booking lands on the home screen.
  { do: "chapter", id: "onway" },
  { do: "wait", ms: 4300 },
  { do: "tap", target: "active-case" },
  { do: "waitFor", target: "arrived", timeout: 14000 },
  { do: "wait", ms: 1000 },

  { do: "chapter", id: "quote" },
  { do: "waitFor", target: "see-quote", timeout: 9000 },
  { do: "wait", ms: 900 },
  { do: "tap", target: "see-quote" },
  { do: "wait", ms: 1700 },
  { do: "scroll", target: "quote-total", align: "end" },
  { do: "wait", ms: 1000 },
  { do: "tap", target: "approve", hold: 1050 },

  { do: "chapter", id: "report-done" },
  { do: "waitFor", target: "see-report", timeout: 10000 },
  { do: "wait", ms: 800 },
  { do: "tap", target: "see-report" },
  { do: "wait", ms: 1400 },
  { do: "scroll", target: "measures" },
  { do: "wait", ms: 1700 },
  { do: "tap", target: "star-5" },
  { do: "wait", ms: 4600 },
];

export const demo: DemoModule = {
  App,
  tour,
  sounds: {
    shutter: `${IMG}/sfx/shutter.mp3`,
    doorbell: `${IMG}/sfx/doorbell.mp3`,
  },
};
