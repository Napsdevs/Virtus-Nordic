import type { Lang } from "./content";
import type { L10n, ValueItem } from "./applications";

/**
 * The words around the live demos on /applikationer.
 *
 * Deliberately short. The tour inside the phone shows the journey, so the page
 * does not narrate it; what stays is the two lists a buyer actually scans: what
 * the app does, and what that is worth to the business.
 */
export type AppStory = {
  features: L10n[];
  value: ValueItem[];
};

export const APP_STORIES: Record<string, AppStory> = {
  "guf-kugler": {
    features: [
      { da: "Dagens smage, opdateret fra disken", en: "Daily flavours, updated from the counter" },
      { da: "Byg din egen is, kugle for kugle", en: "Build your own cone, scoop by scoop" },
      { da: "Betal i appen og hent i et tidsvindue", en: "Pay in the app, collect in a time window" },
      { da: "Ordren live, fra bestilt til klar", en: "The order live, from placed to ready" },
      { da: "Klub med point og niveauer", en: "A club with points and tiers" },
      { da: "Besked når dagens smage er klar", en: "A nudge when today's flavours go live" },
    ],
    value: [
      {
        label: { da: "Kortere kø i spidsbelastningen", en: "Shorter queues at peak" },
        body: {
          da: "Forudbetalte ordrer flytter ud af kassekøen og ind i et afhentningsvindue.",
          en: "Pre-paid orders move out of the till queue and into a collection window.",
        },
      },
      {
        label: { da: "Højere gennemsnitsordre", en: "Higher average order" },
        body: {
          da: "Tilvalg foreslås mens isen bygges, ikke glemt ved disken.",
          en: "Extras are offered while the cone is built, not forgotten at the counter.",
        },
      },
      {
        label: { da: "Genkøb der kan måles", en: "Repeat business you can measure" },
        body: {
          da: "Klubben viser hvem der kommer igen, og hvad der får dem tilbage.",
          en: "The club shows who returns, and what brings them back.",
        },
      },
    ],
  },

  "cutting-corner": {
    features: [
      { da: "Booking med valg af barber og behandling", en: "Booking by barber and service" },
      { da: "Ledige tider i realtid, dag for dag", en: "Live availability, day by day" },
      { da: "Digital billet med check-in i salonen", en: "A digital ticket with check-in at the shop" },
      { da: "Medlemskort med klip og fordele", en: "A membership card with cuts and perks" },
      { da: "Flyt eller aflys tiden med to tryk", en: "Reschedule or cancel in two taps" },
      { da: "Påmindelse før tiden", en: "A reminder before the appointment" },
    ],
    value: [
      {
        label: { da: "Færre tomme stole", en: "Fewer empty chairs" },
        body: {
          da: "Kunden flytter selv sin tid i stedet for at blive væk.",
          en: "Clients move their own slot instead of not showing up.",
        },
      },
      {
        label: { da: "Forudsigelig omsætning", en: "Predictable revenue" },
        body: {
          da: "Medlemskaber gør tilfældige besøg til faste træk hver måned.",
          en: "Memberships turn chance visits into recurring monthly billing.",
        },
      },
      {
        label: { da: "Telefonen ringer mindre", en: "A quieter phone" },
        body: {
          da: "Booking, ændringer og afbud klares uden at nogen lægger saksen.",
          en: "Bookings, changes and cancellations happen without anyone putting the scissors down.",
        },
      },
    ],
  },

  nordkaj: {
    features: [
      { da: "Afhentning bestilt på under et minut", en: "A pickup booked in under a minute" },
      { da: "Fast pris og tidsvindue før du bekræfter", en: "Fixed price and time window before you confirm" },
      { da: "Bilen på kortet, hele vejen", en: "The van on the map, all the way" },
      { da: "Kvittering med navn, tid og foto", en: "Proof of delivery with name, time and photo" },
      { da: "Forsendelser og fakturaer samlet ét sted", en: "Shipments and invoices in one place" },
      { da: "Besked når chaufføren er tæt på", en: "A heads-up when the driver is close" },
    ],
    value: [
      {
        label: { da: "Færre opkald til kontoret", en: "Fewer calls to the office" },
        body: {
          da: "“Hvor er min pakke?” besvares af kortet, ikke af en disponent.",
          en: "“Where is my parcel?” is answered by the map, not by a dispatcher.",
        },
      },
      {
        label: { da: "Ordrer uden for kontortid", en: "Orders outside office hours" },
        body: {
          da: "Kunden bestiller når behovet opstår, også klokken 22.",
          en: "Customers book when the need arises, at 10 pm too.",
        },
      },
      {
        label: { da: "Færre tvister om levering", en: "Fewer delivery disputes" },
        body: {
          da: "Hver levering er dokumenteret med tid, navn og foto.",
          en: "Every delivery is documented with time, name and photo.",
        },
      },
    ],
  },

  "el-service": {
    features: [
      { da: "Fejlmelding på under et minut", en: "A fault reported in under a minute" },
      { da: "Billeder af fejlen direkte på sagen", en: "Photos of the fault straight onto the case" },
      { da: "Vælg selv et tidsrum", en: "Pick your own time slot" },
      { da: "Følg elektrikeren på vej", en: "Follow the electrician on the way" },
      { da: "Tilbud godkendt fra telefonen", en: "Quotes approved from the phone" },
      { da: "Servicerapport gemt på adressen", en: "A service report filed under the address" },
    ],
    value: [
      {
        label: { da: "Flere sager pr. dag", en: "More jobs per day" },
        body: {
          da: "Elektrikeren kører ud forberedt, med de rigtige materialer på bilen.",
          en: "The electrician drives out prepared, with the right materials on the van.",
        },
      },
      {
        label: { da: "Mindre administration pr. sag", en: "Less admin per job" },
        body: {
          da: "Rapport og timer registreres på stedet, ikke på kontoret om aftenen.",
          en: "Report and hours are logged on site, not at the office in the evening.",
        },
      },
      {
        label: { da: "Hurtigere godkendte tilbud", en: "Faster quote approvals" },
        body: {
          da: "Kunden godkender samme dag som tilbuddet sendes.",
          en: "The customer approves the same day the quote goes out.",
        },
      },
    ],
  },

  fysioterapi: {
    features: [
      { da: "Dagens program, lagt af behandleren", en: "Today's programme, set by the therapist" },
      { da: "Øvelser med tempo og gentagelser", en: "Exercises with tempo and repetitions" },
      { da: "Dagligt check-in på få sekunder", en: "A daily check-in in a few seconds" },
      { da: "Fremgang over tid, uge for uge", en: "Progress over time, week by week" },
      { da: "Tider og holdtræning", en: "Appointments and group classes" },
      { da: "Påmindelser på de dage der glider", en: "Reminders on the days that slip" },
    ],
    value: [
      {
        label: { da: "Højere gennemførsel", en: "Better adherence" },
        body: {
          da: "Programmet ligger i lommen i stedet for på et stykke papir.",
          en: "The programme lives in a pocket instead of on a sheet of paper.",
        },
      },
      {
        label: { da: "Bedre forberedte konsultationer", en: "Better prepared sessions" },
        body: {
          da: "Behandleren ser hvad der er lavet siden sidst, før klienten sætter sig.",
          en: "The therapist sees what was done since last time, before the client sits down.",
        },
      },
      {
        label: { da: "Færre aflyste tider", en: "Fewer cancelled appointments" },
        body: {
          da: "Tider, hold og venteliste ligger samme sted som programmet.",
          en: "Appointments, classes and the waiting list sit next to the programme.",
        },
      },
    ],
  },
};

/** Ids the hero and old links still use, mapped to the demo that replaced them. */
export const DEMO_ALIASES: Record<string, string> = {
  "barber-club": "cutting-corner",
  aalborgbox: "nordkaj",
};

type StageCopy = {
  eyebrow: string;
  headline: string;
  pick: string;
  tour: string;
  play: string;
  pause: string;
  restart: string;
  soundOn: string;
  soundOff: string;
  statusPlaying: string;
  statusUser: string;
  statusPaused: string;
  statusIdle: string;
  resume: string;
  more: string;
  does: string;
  worth: string;
  valueNote: string;
  disclaimer: string;
  loading: string;
};

export const STAGE_COPY: Record<Lang, StageCopy> = {
  da: {
    eyebrow: "Applikationer",
    headline: "Fem apps. Prøv dem selv.",
    pick: "Vælg en app",
    tour: "Turen",
    play: "Afspil turen",
    pause: "Sæt turen på pause",
    restart: "Start forfra",
    soundOn: "Slå lyd til",
    soundOff: "Slå lyd fra",
    statusPlaying: "Turen kører. Rør telefonen for at overtage.",
    statusUser: "Du styrer. Turen fortsætter, når du slipper.",
    statusPaused: "På pause. Appen er din.",
    statusIdle: "Appen er din. Start turen, når du vil.",
    resume: "Fortsæt turen",
    more: "Om appen",
    does: "Det appen gør",
    worth: "Det den er værd",
    valueNote: "Effektmål for konceptet, ikke målte resultater fra et kundeforløb.",
    disclaimer:
      "Konceptstudier bygget af Virtus Nordic. Alt indhold i appsene er opdigtet, og der er ikke et igangværende samarbejde med de viste virksomheder.",
    loading: "Henter appen",
  },
  en: {
    eyebrow: "Applications",
    headline: "Five apps. Try them yourself.",
    pick: "Choose an app",
    tour: "The tour",
    play: "Play the tour",
    pause: "Pause the tour",
    restart: "Start over",
    soundOn: "Turn sound on",
    soundOff: "Turn sound off",
    statusPlaying: "The tour is running. Touch the phone to take over.",
    statusUser: "You are in control. The tour picks up when you let go.",
    statusPaused: "Paused. The app is yours.",
    statusIdle: "The app is yours. Start the tour whenever you like.",
    resume: "Resume the tour",
    more: "About the app",
    does: "What the app does",
    worth: "What it is worth",
    valueNote: "Intended effects of the concept, not measured results from a client engagement.",
    disclaimer:
      "Concept studies built by Virtus Nordic. Everything inside the apps is invented, and there is no ongoing engagement with the businesses shown.",
    loading: "Loading the app",
  },
};
