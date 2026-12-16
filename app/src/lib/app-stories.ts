import type { Lang } from "./content";
import type { L10n, ValueItem } from "./applications";

/**
 * The words around the live demos on /applikationer.
 *
 * Deliberately short. The tour inside the phone shows the journey, so the page
 * does not narrate it; what stays is the two lists a buyer scans: what the app
 * does, and what that is meant to be worth to the business.
 *
 * The five apps are concept studies for real businesses, made to be shown to
 * them. Two rules follow for everything in this file:
 *
 *   1. A statement about how a business works today is only made where the
 *      business publishes it itself (see each demo's research notes). The rest
 *      is phrased as what the app does, not as what the business lacks.
 *   2. No person is named.
 */
export type AppStory = {
  features: L10n[];
  value: ValueItem[];
};

export const APP_STORIES: Record<string, AppStory> = {
  "guf-kugler": {
    features: [
      { da: "Dagens smage i isbaren", en: "Today's flavours in the ice bar" },
      { da: "Byg din is: kræmmerhus eller bæger, guf og drys", en: "Build your own: cone or cup, guf and sprinkles" },
      { da: "Husets specialiteter til afhentning", en: "The house specialities for pickup" },
      { da: "Betal i appen og hent i et tidsvindue", en: "Pay in the app, collect in a time window" },
      { da: "Følg ordren, til den står klar", en: "Follow the order until it is ready" },
      { da: "Isnyderkortet: et stempel for hvert besøg", en: "The stamp card: one stamp per visit" },
    ],
    value: [
      {
        label: { da: "To go uden sms", en: "To go without the text message" },
        body: {
          da: "Bestilling, betaling og afhentningstid samlet ét sted i stedet for i en sms-tråd.",
          en: "Order, payment and pickup time in one place instead of in a text thread.",
        },
      },
      {
        label: { da: "Kortere kø ved isbaren", en: "A shorter queue at the ice bar" },
        body: {
          da: "Forudbetalte ordrer hentes i et tidsvindue i stedet for at stå i køen.",
          en: "Pre-paid orders are collected in a time window instead of waiting in line.",
        },
      },
      {
        label: { da: "En grund til at komme igen", en: "A reason to come back" },
        body: {
          da: "Stempelkortet gør det næste besøg til en del af det første.",
          en: "The stamp card makes the next visit part of the first one.",
        },
      },
    ],
  },

  "cutting-corner": {
    features: [
      { da: "Vælg barber og se priserne med det samme", en: "Choose a barber and see the prices straight away" },
      { da: "Tilvalg lagt oveni med ét tryk", en: "Add-ons added with one tap" },
      { da: "Ledige tider, dag for dag", en: "Open slots, day by day" },
      { da: "Bekræftelse og påmindelse før tiden", en: "Confirmation, and a reminder before the appointment" },
      { da: "Klippekort med stempler", en: "A stamp card" },
      { da: "Flyt eller aflys, med afbudsreglen vist", en: "Reschedule or cancel, with the cancellation rule shown" },
    ],
    value: [
      {
        label: { da: "Færre udeblivelser", en: "Fewer no-shows" },
        body: {
          da: "En påmindelse og to tryk for at flytte tiden gør det nemt at melde fra i tide.",
          en: "A reminder and two taps to move the slot make it easy to cancel in time.",
        },
      },
      {
        label: { da: "Flere faste kunder", en: "More regulars" },
        body: {
          da: "Klippekortet giver en grund til at booke det næste klip samme sted.",
          en: "The stamp card is a reason to book the next cut in the same place.",
        },
      },
      {
        label: { da: "Egen plads på telefonen", en: "A place of its own on the phone" },
        body: {
          da: "Booking i salonens eget navn og udtryk, ét tryk fra kundens hjemmeskærm.",
          en: "Booking under the shop's own name and look, one tap from the home screen.",
        },
      },
    ],
  },

  nordkaj: {
    features: [
      { da: "Book fragt: modtager, gods og antal kolli", en: "Book freight: recipient, goods and number of parcels" },
      { da: "Fast pris og skriftlig bekræftelse med det samme", en: "A fixed price and written confirmation at once" },
      { da: "Standard eller næste dag", en: "Standard or next day" },
      { da: "Følg bilen live, fra forrige stop til døren", en: "Follow the van live, from the previous stop to the door" },
      { da: "Kvittering med tid, foto og underskrift", en: "Proof of delivery with time, photo and signature" },
      { da: "Alle forsendelser samlet, klar til bogholderiet", en: "Every shipment in one list, ready for bookkeeping" },
    ],
    value: [
      {
        label: { da: "Booking uden for telefontid", en: "Bookings outside phone hours" },
        body: {
          da: "Kunden booker, når behovet opstår, også om aftenen.",
          en: "Customers book when the need arises, in the evening too.",
        },
      },
      {
        label: { da: "Fast pris uden ventetid", en: "A fixed price without the wait" },
        body: {
          da: "Prisen står der, før kunden bekræfter, uden et tilbud frem og tilbage.",
          en: "The price is there before the customer confirms, with no quote going back and forth.",
        },
      },
      {
        label: { da: "Færre spørgsmål om leveringen", en: "Fewer questions about the delivery" },
        body: {
          da: "Kort, tidspunkt og kvittering ligger hos kunden selv.",
          en: "Map, time and proof of delivery are already in the customer's hands.",
        },
      },
    ],
  },

  "el-service": {
    features: [
      { da: "Meld en fejl med et billede og få ord", en: "Report a fault with a photo and a few words" },
      { da: "Vælg selv et tidsrum", en: "Pick your own time slot" },
      { da: "Følg elektrikeren på vej", en: "Follow the electrician on the way" },
      { da: "Uforpligtende tilbud, godkendt på telefonen", en: "A no-obligation quote, approved on the phone" },
      { da: "Servicerapport med målinger og billeder", en: "A service report with readings and photos" },
      { da: "Tidligere besøg samlet på adressen", en: "Earlier visits kept under the address" },
    ],
    value: [
      {
        label: { da: "Forberedt fra første besøg", en: "Prepared from the first visit" },
        body: {
          da: "Billedet fortæller, hvad der venter, før bilen kører.",
          en: "The photo says what is waiting before the van leaves.",
        },
      },
      {
        label: { da: "Hurtigere godkendte tilbud", en: "Faster quote approvals" },
        body: {
          da: "Kunden siger ja på telefonen, mens elektrikeren stadig er på adressen.",
          en: "The customer says yes on the phone while the electrician is still on site.",
        },
      },
      {
        label: { da: "Dokumentation uden kontorarbejde", en: "Documentation without the office work" },
        body: {
          da: "Rapporten bliver til på stedet og ligger hos kunden med det samme.",
          en: "The report is written on site and reaches the customer at once.",
        },
      },
    ],
  },

  fysioterapi: {
    features: [
      { da: "Dagens træningsprogram fra din fysioterapeut", en: "Today's programme from your physiotherapist" },
      { da: "Øvelser med video, sæt og gentagelser", en: "Exercises with video, sets and repetitions" },
      { da: "Dagligt check-in på få sekunder", en: "A daily check-in in a few seconds" },
      { da: "Fremgang, uge for uge", en: "Progress, week by week" },
      { da: "Book hold med klippekortet", en: "Book classes with the punch card" },
      { da: "Næste tid med adresse, parkering og afbudsregler", en: "Next appointment with address, parking and cancellation rules" },
    ],
    value: [
      {
        label: { da: "Højere gennemførsel", en: "Better adherence" },
        body: {
          da: "Programmet ligger i lommen og minder om sig selv.",
          en: "The programme lives in a pocket and reminds the patient of itself.",
        },
      },
      {
        label: { da: "Bedre forberedte behandlinger", en: "Better prepared sessions" },
        body: {
          da: "Fysioterapeuten ser, hvad der er lavet siden sidst, før patienten kommer ind.",
          en: "The physiotherapist sees what was done since last time before the patient walks in.",
        },
      },
      {
        label: { da: "Holdbooking uden telefon og mail", en: "Class booking without phone or e-mail" },
        body: {
          da: "Klip købes og hold bookes i appen, også uden for telefontiden.",
          en: "Punches are bought and classes booked in the app, outside phone hours too.",
        },
      },
    ],
  },
};

/* ──────────────────────────────── addresses ─────────────────────────────────
   `?app=` takes a public name per demo. It is the demo's id, except where the
   id is an internal leftover: the freight demo kept the folder name of the
   invented firm it replaced. */

const DEMO_SLUGS: Record<string, string> = {
  nordkaj: "nordjysk-transport",
};

/** Everything older links may still carry, mapped to a demo id. */
const DEMO_ALIASES: Record<string, string> = {
  "nordjysk-transport": "nordkaj",
  "barber-club": "cutting-corner",
  aalborgbox: "nordkaj",
};

/** The public `?app=` value for a demo id. */
export const demoSlug = (id: string): string => DEMO_SLUGS[id] ?? id;

/** The demo id behind a `?app=` value, old or new. */
export const demoIdFromSlug = (value: string): string => DEMO_ALIASES[value] ?? value;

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
    statusUser: "Du styrer. Turen venter, til du har sluppet et øjeblik.",
    statusPaused: "På pause. Appen er din.",
    statusIdle: "Appen er din. Start turen, når du vil.",
    resume: "Fortsæt turen",
    more: "Om appen",
    does: "Det appen gør",
    worth: "Det den er værd",
    valueNote: "Effektmål for konceptet, ikke målte resultater fra et kundeforløb.",
    disclaimer:
      "Konceptstudier lavet af Virtus Nordic på eget initiativ. Navne, adresser, ydelser og en del af priserne er virksomhedernes egne offentliggjorte oplysninger. Kunder, ordrer, beskeder og de øvrige priser er eksempler. Virksomhederne har ikke bestilt appsene, og der er ikke et samarbejde mellem dem og Virtus Nordic.",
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
    statusUser: "You are in control. The tour waits until you have let go for a moment.",
    statusPaused: "Paused. The app is yours.",
    statusIdle: "The app is yours. Start the tour whenever you like.",
    resume: "Resume the tour",
    more: "About the app",
    does: "What the app does",
    worth: "What it is worth",
    valueNote: "Intended effects of the concept, not measured results from a client engagement.",
    disclaimer:
      "Concept studies made by Virtus Nordic on its own initiative. Names, addresses, services and some of the prices are the businesses' own published information. Customers, orders, messages and the remaining prices are examples. The businesses have not commissioned the apps, and there is no collaboration between them and Virtus Nordic.",
    loading: "Loading the app",
  },
};
