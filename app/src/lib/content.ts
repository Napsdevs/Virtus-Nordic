export type Lang = "da" | "en";

const EMAIL = "alex@virtusnordic.com";
const PHONE = "+45 41 36 90 00";
const PHONE_HREF = "tel:+4541369000";

export const CONTACT = { EMAIL, PHONE, PHONE_HREF };

export type ServiceItem = {
  title: string;
  teaser: string;
  paras: string[];
  /**
   * Starting price, shown on /ydelser.
   *
   * A "from" figure rather than a rate card: it filters out the enquiries that
   * were never going to land without pretending a bespoke build has a fixed
   * shelf price. `note` carries the qualifier (typical range, or what the
   * retainer covers) so the number never stands alone and get misread as the
   * whole cost.
   *
   * PROPOSED — lowered in December 2026. The direction was decided; the exact
   * figures are a proposal and still need the owner's confirmation.
   */
  priceFrom: string;
  priceNote: string;
};

type PageMeta = { title: string; description: string };

export type Content = {
  meta: { home: PageMeta; about: PageMeta; services: PageMeta; apps: PageMeta; contact: PageMeta };
  nav: { home: string; about: string; services: string; apps: string; contact: string; cta: string };
  hero: { tagline: string; ctaPrimary: string; ctaSecondary: string };
  intro: { quote: string; p1: string; p2: string };
  craft: { label: string; headline: string; body: string; captions: string[] };
  servicesTeaser: { label: string; headline: string; sub: string };
  /** "And everything else" — the short section that says the four services are
   *  the usual requests, not the limit of what can be built. */
  anything: { label: string; headline: string; sub: string; items: string[]; ask: string; cta: string };
  services: {
    label: string;
    headline: string;
    /** Eyebrow above each service's worked example. */
    exampleLabel: string;
    /** Link text to the example's working demo. */
    demoCta: string;
    items: ServiceItem[];
    closing: string;
    closingCta: string;
  };
  /** #applikationer — the floating application concepts. Section chrome only;
   *  the concepts themselves live in src/lib/applications.ts. */
  apps: {
    label: string;
    headline: string;
    sub: string;
    disclaimer: string;
    selectLabel: string;
    heroHint: string;
    openConcept: string;
    fields: { problem: string; journey: string; features: string; technical: string; value: string };
    detailsOpen: string;
    detailsClose: string;
    valueNote: string;
    cta: string;
    ctaSub: string;
    ctaButton: string;
  };
  process: {
    label: string;
    headline: string;
    steps: { title: string; body: string }[];
  };
  ctaBand: { headline: string; sub: string; book: string; call: string };
  booking: {
    title: string;
    intro: string;
    name: string;
    email: string;
    phone: string;
    company: string;
    date: string;
    timeslot: string;
    slots: { morning: string; afternoon: string };
    message: string;
    submit: string;
    sending: string;
    successTitle: string;
    successBody: string;
    error: string;
    close: string;
  };
  about: {
    label: string;
    headline: string;
    p1: string;
    p2: string;
    philosophyLabel: string;
    quote: string;
    p3: string;
    localLabel: string;
    p4: string;
  };
  contact: {
    headline: string;
    sub: string;
    founderName: string;
    founderRole: string;
    emailLabel: string;
    phoneLabel: string;
    basedLabel: string;
    based: string;
    form: { name: string; company: string; email: string; phone: string; message: string; send: string; note: string };
    mailSubject: string;
  };
  /** `modelCredit` is a licence obligation, not decoration: the 3D device model
   *  used in the hero is licensed from Meshy on condition of attribution. It
   *  must stay visible on the site. */
  footer: { rights: string; tagline: string; modelCredit: string };
};

export const content: Record<Lang, Content> = {
  da: {
    meta: {
      home: {
        title: "Virtus Nordic · Mobilapplikationer og redskaber der får din forretning til at vokse",
        description:
          "Boutique-udviklingsstudie i Aalborg. Skræddersyede apps, systemintegration og AI-agenter til danske virksomheder.",
      },
      about: {
        title: "Om mig · Virtus Nordic",
        description: "Et studie, ikke et bureau-maskineri. Direkte adgang til den person, der bygger din app.",
      },
      services: {
        title: "Ydelser · Virtus Nordic",
        description: "Skræddersyede apps, systemintegration, AI-agenter og løbende optimering.",
      },
      apps: {
        title: "Applikationer · Virtus Nordic",
        description:
          "Fem konceptstudier for fem rigtige nordjyske virksomheder. Fem applikationer der intet har til fælles.",
      },
      contact: {
        title: "Kontakt · Virtus Nordic",
        description: "Book et møde med Virtus Nordic i Aalborg. Ingen forpligtelser, bare en snak.",
      },
    },
    nav: {
      home: "Forside",
      about: "Om mig",
      services: "Ydelser",
      apps: "Applikationer",
      contact: "Kontakt",
      cta: "Book et møde",
    },
    hero: {
      tagline: "Mobilapplikationer og redskaber der får din forretning til at vokse",
      ctaPrimary: "Book et møde",
      ctaSecondary: "Se mine ydelser",
    },
    intro: {
      quote: "“Jeg bygger de applikationer, din forretning fortjener. Sikre, gennemtænkte og bygget til at holde. Altid efter industristandarden.”",
      p1: "Virtus Nordic er et udviklingsstudie baseret i Aalborg. Jeg arbejder med lokale virksomheder, der forstår, at en gennemført app ikke er en luksus. Det er infrastruktur.",
      p2: "Ethvert samarbejde starter med at forstå din forretning dybt og omfattende, og nøjagtigt hvad der gør den unik. Teknologien kommer bagefter.",
    },
    craft: {
      label: "Virkeligheden",
      headline: "Hvis du spørger hvem produktet er til, så bare spørg dig selv: hvem kender du uden en telefon?",
      body: "På cafeen, i toget, i byen, derhjemme i sengen. Scroll for at følge med.",
      captions: [
        "Danskerne bruger 4,4 timer af deres fritid foran en skærm. Hver dag.",
        "Det er over 1.600 timer om året. Næsten et helt arbejdsår.",
        "91 % tjekker mobilen inden for den første time, efter de vågner.",
        "49 % af danskernes onlinekøb sker nu på mobilen.",
        "Dine kunder er allerede på mobilen. Er du?",
      ],
    },
    servicesTeaser: {
      label: "Det jeg laver",
      headline: "Fire måder, jeg hjælper din forretning på",
      sub: "Jeg er specialist i mobilapplikationer og AI-systemer, der løser reelle udfordringer. Ingen trends, ingen skabeloner.",
    },
    anything: {
      label: "Og alt det andet",
      headline: "Hvis det er software, kan jeg bygge det.",
      sub: "De fire ydelser er det, jeg oftest bliver spurgt om. De er ikke grænsen for, hvad jeg laver.",
      items: [
        "Hjemmesider og webshops",
        "Webapplikationer",
        "Interne værktøjer og dashboards",
        "API'er og backend",
        "Databaser og datamigrering",
        "Cloud, hosting og drift",
        "AI og sprogmodeller",
        "Scripts og automatisering",
        "Legacy-modernisering",
        "Sikkerhed og performance",
        "UI- og UX-design",
        "Teknisk rådgivning",
      ],
      ask: "Står din opgave ikke på listen? Spørg alligevel.",
      cta: "Fortæl mig om opgaven",
    },
    services: {
      label: "Det jeg laver",
      headline: "Fire måder, jeg hjælper din forretning med at vokse",
      exampleLabel: "Et eksempel",
      demoCta: "Prøv den live →",
      items: [
        {
          title: "Skræddersyede apps",
          teaser: "Kode bygget helt fra bunden efter, hvordan din forretning rent faktisk fungerer. Ingen overflødige funktioner, ingen kompromiser.",
          paras: [
            "iOS- og Android-applikationer bygget helt fra bunden efter din faktiske arbejdsgang. Ingen overflødige skabeloner, ingen unødvendige funktioner. Bare den app, din forretning har brug for, for at fungere bedre.",
          ],
          priceFrom: "Fra 30.000 kr.",
          priceNote: "Typisk 30.000–90.000 kr. for en færdig løsning, afhængigt af omfang. Fast pris efter afdækning.",
        },
        {
          title: "Integration med dine systemer",
          teaser: "Din app taler naturligt sammen med de systemer, du allerede bruger: bookingsystemer, lager og CRM. Ingen dobbeltarbejde.",
          paras: [
            "Din app skal tale sammen med de værktøjer, du allerede bruger: bookingsystemer, lager, CRM og betaling. Jeg bygger forbindelserne, så informationen flyder automatisk, uden manuel indtastning og uden huller mellem systemerne.",
          ],
          priceFrom: "Fra 8.000 kr.",
          priceNote: "Typisk 8.000–30.000 kr., afhængigt af hvor mange systemer der skal tale sammen. Fast pris efter afdækning.",
        },
        {
          title: "Agentic Automations",
          teaser: "Software, der fungerer som ekstra medarbejdere: de læser, vurderer og handler selv, også mens du sover.",
          paras: [
            "De fleste programmer venter på, at du fortæller dem, hvad de skal gøre. Det gør en agent ikke. Den læser, hvad der kommer ind, vurderer, hvad der skal ske, og handler selv, ligesom en god medarbejder ville gøre.",
            "Forestil dig: en kunde skriver en mail klokken 23:47 og spørger, om du har tid næste tirsdag. Normalt ville den mail ligge, til du tjekker den næste morgen, og til da har kunden måske allerede booket et andet sted. Med en agent, der overvåger din indbakke, bliver beskeden læst på sekunder, tjekket op mod din faktiske kalender, besvaret på kundens eget sprog, og booket ind, inden du overhovedet er vågnet. Intet mistet kundeemne, ingen morgenstress.",
            "Det er det tætteste, du kommer på at ansætte ekstra personale, der arbejder hele døgnet, aldrig melder sig syge, og koster prisen på softwaren, ikke endnu en lønseddel.",
          ],
          priceFrom: "Fra 10.000 kr.",
          priceNote: "Typisk 10.000–35.000 kr. pr. automatisering. Fast pris efter afdækning, plus drift efter forbrug.",
        },
        {
          title: "Vækst & optimering",
          teaser: "Efter lancering fortsætter jeg med at finpudse: performance, brugsmønstre og de funktioner, der rent faktisk gør en forskel.",
          paras: [
            "Lancering er begyndelsen, ikke slutningen. Jeg følger den faktiske brug, finder friktionspunkter, og fortsætter med at forbedre appen, så den vokser i takt med din forretning.",
          ],
          priceFrom: "Fra 2.500 kr./md.",
          priceNote: "Typisk 2.500–8.000 kr./md. Løbende aftale. Overvågning, småforbedringer og udvikling i takt med forretningen.",
        },
      ],
      closing: "Er du i tvivl om, hvilken af disse der passer til din forretning?",
      closingCta: "Book et møde, så finder vi ud af det sammen",
    },
    apps: {
      label: "Applikationer",
      headline: "Fem virksomheder. Fem applikationer der intet har til fælles.",
      sub: "Virtus Nordic har én identitet. Produkterne har ikke. Hver applikation her er tegnet omkring kundens forretning, kundens brugere og kundens marked, ikke omkring min egen smag. Det er derfor de fem skærme ser ud som om de kommer fra fem forskellige studier.",
      disclaimer:
        "Alle fem virksomheder er virkelige og har givet tilladelse til, at deres forretning bruges som udgangspunkt for disse konceptstudier. Der er ikke et igangværende samarbejde mellem Virtus Nordic og virksomhederne.",
      selectLabel: "Vælg et koncept",
      heroHint: "Peg på en telefon, eller klik for hele konceptet",
      openConcept: "Åbn konceptet.",
      fields: {
        problem: "Forretningsproblemet",
        journey: "Brugerrejsen",
        features: "Nøglefunktioner",
        technical: "Tekniske kapabiliteter",
        value: "Forretningsværdi",
      },
      detailsOpen: "Se teknik og forretningsværdi",
      detailsClose: "Skjul teknik og forretningsværdi",
      valueNote: "Effektmål for konceptet, ikke målte resultater fra et kundeforløb.",
      cta: "Lad os finde applikationen i din virksomhed",
      ctaSub:
        "Din forretning har sit eget flow, sine egne kunder og sine egne spidsbelastninger. Lad os finde det sted, hvor en applikation flytter mest.",
      ctaButton: "Book et møde",
    },
    process: {
      label: "Sådan arbejder jeg",
      headline: "Fra første møde til lancering, og videre",
      steps: [
        {
          title: "Afdækning",
          body: "Jeg lærer din forretning, dine kunder og den problemstilling, der er værd at løse, at kende, før en eneste pixel designes.",
        },
        {
          title: "Design",
          body: "Hver side designes med fokus på klarhed, skønhed og praktisk anvendelse for kunden, og finpudses sammen med dig, indtil det er rigtigt.",
        },
        {
          title: "Udvikling",
          body: "Ren, testet og vedligeholdelsesvenlig kode, bygget til at holde. Ikke bare til at se godt ud til en demo.",
        },
        {
          title: "Lancering & vækst",
          body: "Jeg følger med efter lancering, holder øje med den faktiske brug igennem statistikker, og udvikler appen i takt med din forretning.",
        },
      ],
    },
    ctaBand: {
      headline: "Lad os tale om, hvad din forretning har brug for.",
      sub: "Ingen forpligtelser, ingen standardsalgstale. Bare en snak om det, du står med.",
      book: "Book et møde",
      call: `Ring på ${PHONE}`,
    },
    booking: {
      title: "Book et møde",
      intro: "Fortæl mig lidt om dig, så vender jeg tilbage og bekræfter tidspunktet.",
      name: "Navn",
      email: "E-mail",
      phone: "Telefon",
      company: "Virksomhed",
      date: "Ønsket dato",
      timeslot: "Tidsrum",
      slots: { morning: "Formiddag (9–12)", afternoon: "Eftermiddag (12–16)" },
      message: "Hvad vil du gerne tale om?",
      submit: "Send booking",
      sending: "Sender…",
      successTitle: "Tak, din booking er modtaget",
      successBody: "Jeg vender tilbage til dig hurtigst muligt og bekræfter tidspunktet.",
      error: "Noget gik galt. Prøv igen, eller ring til mig direkte.",
      close: "Luk",
    },
    about: {
      label: "Hvem jeg er",
      headline: "Et studie, ikke et bureau-maskineri",
      p1: "Virtus Nordic drives af mig, Alexander Estrada Magnussen. Selvstændig udvikler baseret i Aalborg, som løser hver eneste opgave personligt frem for at sende den gennem kontoansvarlige og juniorer.",
      p2: "Det er et bevidst valg. Det betyder færre kunder, men det betyder også, at enhver virksomhed, jeg arbejder med, har direkte adgang til den person, der skriver koden, og den person, de taler med. Ingen mellemled.",
      philosophyLabel: "Filosofi",
      quote: "“Jeg bygger de applikationer, din forretning fortjener. Sikre, gennemtænkte og bygget til at holde. Altid efter industristandarden.”",
      p3: "De fleste virksomheder har ikke brug for mere software. De har brug for den rigtige software, bygget efter hvordan de faktisk arbejder, ikke efter hvad der er hurtigst at sætte op fra en skabelon. Det er den standard, ethvert Virtus Nordic-projekt måles på.",
      localLabel: "Hvorfor lokalt",
      p4: "Danske lokale virksomheder bliver ofte overset af en branche bygget til volumen. Virtus Nordic findes for de virksomheder, der ønsker en samarbejdspartner, som forstår det danske marked og deres specifikke forretning, mødes fysisk, og stadig er der et år efter lancering.",
    },
    contact: {
      headline: "Lad os tale sammen",
      sub: "Fortæl mig om din forretning, og hvad du gerne vil løse. Jeg vender personligt tilbage, ikke med et standardsvar.",
      founderName: "Alexander Estrada Magnussen",
      founderRole: "Stifter",
      emailLabel: "Email",
      phoneLabel: "Telefon",
      basedLabel: "Baseret i",
      based: "Aalborg, Danmark",
      form: {
        name: "Navn",
        company: "Virksomhed",
        email: "Email",
        phone: "Telefon",
        message: "Besked",
        send: "Send besked",
        note: "Knappen åbner dit mailprogram med beskeden klar til afsendelse.",
      },
      mailSubject: "Henvendelse via virtusnordic.com",
    },
    footer: {
      rights: "Alle rettigheder forbeholdes",
      tagline: "Mobilapplikationer og redskaber der får din forretning til at vokse",
      // Reads with the linked "Meshy" appended: "3D-model af enheden fra Meshy".
      modelCredit: "3D-model af enheden fra",
    },
  },
  en: {
    meta: {
      home: {
        title: "Virtus Nordic · Mobile Applications and Tools for Business Growth",
        description:
          "Boutique development studio in Aalborg, Denmark. Custom apps, system integration and AI agents for Danish businesses.",
      },
      about: {
        title: "About · Virtus Nordic",
        description: "A studio, not an agency machine. Direct access to the person actually building your app.",
      },
      services: {
        title: "Services · Virtus Nordic",
        description: "Custom mobile applications, system integration, agentic automations and ongoing optimisation.",
      },
      apps: {
        title: "Applications · Virtus Nordic",
        description:
          "Five concept studies for five real North Jutland businesses. Five applications with nothing in common.",
      },
      contact: {
        title: "Contact · Virtus Nordic",
        description: "Book a meeting with Virtus Nordic in Aalborg. No obligation, just a conversation.",
      },
    },
    nav: {
      home: "Home",
      about: "About",
      services: "Services",
      apps: "Applications",
      contact: "Contact",
      cta: "Book a Meeting",
    },
    hero: {
      tagline: "Mobile Applications and Tools for Business Growth",
      ctaPrimary: "Book a Meeting",
      ctaSecondary: "View Services",
    },
    intro: {
      quote: "“I build the applications your business deserves. Purposeful, secure and made to last. Always built to industry standards.”",
      p1: "Virtus Nordic is a development studio based in Aalborg, Denmark. I work with local businesses who understand that a well-crafted application is not a luxury. It's infrastructure.",
      p2: "Every engagement begins with understanding your business first. Technology follows from there.",
    },
    craft: {
      label: "The reality",
      headline: "If you're wondering who this product is for, just ask yourself: who do you know that doesn't have a phone?",
      body: "At the café, on the train, out and about, in bed at home. Scroll to follow along.",
      captions: [
        "Danes spend 4.4 hours of their free time in front of a screen. Every day.",
        "That's over 1,600 hours a year. Nearly a full working year.",
        "91% check their phone within the first hour of waking up.",
        "49% of Danish online purchases now happen on mobile.",
        "Your customers are already on mobile. Are you?",
      ],
    },
    servicesTeaser: {
      label: "What I do",
      headline: "Four ways I help your business work better",
      sub: "I specialise in mobile applications and AI systems that solve real operational problems. No trend-chasing, no templates.",
    },
    anything: {
      label: "And everything else",
      headline: "If it is software, I can build it.",
      sub: "The four services are what I am asked for most. They are not the limit of what I do.",
      items: [
        "Websites and webshops",
        "Web applications",
        "Internal tools and dashboards",
        "APIs and backend",
        "Databases and data migration",
        "Cloud, hosting and operations",
        "AI and language models",
        "Scripts and automation",
        "Legacy modernisation",
        "Security and performance",
        "UI and UX design",
        "Technical advice",
      ],
      ask: "Is your task not on the list? Ask anyway.",
      cta: "Tell me about the task",
    },
    services: {
      label: "What I do",
      headline: "Four ways I help your business grow",
      exampleLabel: "An example",
      demoCta: "Try it live →",
      items: [
        {
          title: "Custom Mobile Applications",
          teaser: "Purpose-built apps designed around how your business actually operates, not a generic feature list.",
          paras: [
            "Purpose-built iOS and Android applications, designed from the ground up around your actual workflow. No bloated templates, no unnecessary features. Just the app your business needs to run better.",
          ],
          priceFrom: "From DKK 30,000",
          priceNote: "Typically DKK 30,000–90,000 for a finished product, depending on scope. Fixed price after discovery.",
        },
        {
          title: "Business System Integration",
          teaser: "Your app connects cleanly to the systems you already run on: no duplicate data entry, no workarounds.",
          paras: [
            "Your app should talk to the tools you already use: booking systems, inventory, CRM and payment processing. I build the connections so information flows automatically, with no manual re-entry and no gaps between systems.",
          ],
          priceFrom: "From DKK 8,000",
          priceNote: "Typically DKK 8,000–30,000, depending on how many systems have to talk to each other. Fixed price after discovery.",
        },
        {
          title: "Agentic Automations",
          teaser: "Software that acts like extra staff: it reads, decides, and handles things on its own, even while you sleep.",
          paras: [
            "Most software waits for you to tell it what to do. An agent doesn't. It reads what comes in, decides what needs to happen, and takes the action itself, the same way a good employee would.",
            "Picture this: a customer emails at midnight asking about availability next week. With an agent watching your inbox, that message is read in seconds, checked against your real calendar, replied to in the customer's own language, and booked, all before you've even woken up. No missed lead, no 9am scramble.",
            "It's the closest thing to hiring extra staff who work every hour of the day, never call in sick, and cost the price of the software, not another salary.",
          ],
          priceFrom: "From DKK 10,000",
          priceNote: "Typically DKK 10,000–35,000 per automation. Fixed price after discovery, plus usage-based running costs.",
        },
        {
          title: "Growth & Optimisation",
          teaser: "Once live, I keep refining: performance, usage patterns, and the features that actually move the needle.",
          paras: [
            "Launch is the beginning, not the finish line. I monitor real usage, identify friction points, and continue improving the app, so it keeps getting better as your business grows.",
          ],
          priceFrom: "From DKK 2,500/mo",
          priceNote: "Typically DKK 2,500–8,000/mo. Ongoing engagement. Monitoring, small improvements and development as the business moves.",
        },
      ],
      closing: "Not sure which of these fits your business?",
      closingCta: "Book a meeting and we'll figure it out together",
    },
    apps: {
      label: "Applications",
      headline: "Five businesses. Five applications with nothing in common.",
      sub: "Virtus Nordic has one identity. The products do not. Every application here is drawn around the client's business, the client's users and the client's market, not around my own taste. That is why these five screens look like they came from five different studios.",
      disclaimer:
        "All five businesses are real and have given permission for their business to be used as the basis for these concept studies. There is no ongoing engagement between Virtus Nordic and the businesses.",
      selectLabel: "Choose a concept",
      heroHint: "Hover a phone, or click for the full concept",
      openConcept: "Open the concept.",
      fields: {
        problem: "The business problem",
        journey: "The user journey",
        features: "Key features",
        technical: "Technical capabilities",
        value: "Business value",
      },
      detailsOpen: "Show technology and business value",
      detailsClose: "Hide technology and business value",
      valueNote: "Intended effects of the concept, not measured results from a client engagement.",
      cta: "Let's find the application inside your business",
      ctaSub:
        "Your business has its own flow, its own customers and its own peak hours. Let's find the place where an application moves the most.",
      ctaButton: "Book a Meeting",
    },
    process: {
      label: "How I work",
      headline: "From first meeting to launch, and beyond",
      steps: [
        {
          title: "Discovery",
          body: "I learn your business, your customers, and the problem worth solving before a single pixel is designed.",
        },
        {
          title: "Design",
          body: "Every screen is drafted around clarity and speed of use, then refined with you until it's right.",
        },
        {
          title: "Build",
          body: "Clean, tested, maintainable code, built to run reliably. Not just to demo well.",
        },
        {
          title: "Launch & Grow",
          body: "I stay involved after launch, tracking real usage and improving the app as your business grows.",
        },
      ],
    },
    ctaBand: {
      headline: "Let's talk about what your business needs.",
      sub: "No obligation, no generic pitch. Just a conversation about the problem you're trying to solve.",
      book: "Book a Meeting",
      call: `Call ${PHONE}`,
    },
    booking: {
      title: "Book a meeting",
      intro: "Tell me a little about you, and I'll get back to you to confirm the time.",
      name: "Name",
      email: "Email",
      phone: "Phone",
      company: "Company",
      date: "Preferred date",
      timeslot: "Time window",
      slots: { morning: "Morning (9–12)", afternoon: "Afternoon (12–16)" },
      message: "What would you like to talk about?",
      submit: "Send booking",
      sending: "Sending…",
      successTitle: "Thank you, your booking is in",
      successBody: "I'll get back to you as soon as possible to confirm the time.",
      error: "Something went wrong. Try again, or call me directly.",
      close: "Close",
    },
    about: {
      label: "Who I am",
      headline: "A studio, not an agency machine",
      p1: "Virtus Nordic is run by me, Alexander Estrada Magnussen. A solo developer based in Aalborg who builds every project personally rather than routing it through account managers and junior staff.",
      p2: "That's a deliberate choice. It means fewer clients, but it means every business I work with gets direct access to the person actually writing the code, and the person they're actually talking to. No layers in between.",
      philosophyLabel: "Philosophy",
      quote: "“I build the applications your business deserves. Purposeful, secure and made to last. Always built to industry standards.”",
      p3: "Most businesses don't need more software. They need the right software, built around how they actually work, not around what's fastest to template. That's the standard every Virtus Nordic project is held to.",
      localLabel: "Why local",
      p4: "Denmark's local businesses are underserved by an industry built for volume. Virtus Nordic exists for the businesses that want a partner who understands the Danish market and their specific business, meets in person, and is still there a year after launch.",
    },
    contact: {
      headline: "Let's talk",
      sub: "Tell me about your business and what you're trying to solve. I'll get back to you personally, not a form-letter reply.",
      founderName: "Alexander Estrada Magnussen",
      founderRole: "Founder",
      emailLabel: "Email",
      phoneLabel: "Phone",
      basedLabel: "Based in",
      based: "Aalborg, Denmark",
      form: {
        name: "Name",
        company: "Company",
        email: "Email",
        phone: "Phone",
        message: "Message",
        send: "Send message",
        note: "The button opens your mail client with the message ready to send.",
      },
      mailSubject: "Enquiry via virtusnordic.com",
    },
    footer: {
      rights: "All rights reserved",
      tagline: "Mobile Applications and Tools for Business Growth",
      modelCredit: "Device 3D model by",
    },
  },
};
