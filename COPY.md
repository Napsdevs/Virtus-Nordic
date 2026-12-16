# Virtus Nordic — every word on the site

Written for rewriting. Every piece of real copy, Danish and English, grouped by where a visitor actually sees it.

## Where to edit

| What | File |
| --- | --- |
| All page copy, both languages | `app/src/lib/content.ts` |
| The five application concepts | each demo's `meta.ts`, and `app/src/lib/app-stories.ts` (see **Applications**) |
| A handful of hardcoded strings | see **Not in the content files**, at the end |

`content.ts` holds one object per language with identical shapes: `content.da` and `content.en`. Every key path below (e.g. `hero.tagline`) exists under both, so each one is two edits. The build fails if a key exists in one language and not the other — but it will happily let you leave old English next to new Danish, and nothing will warn you.

---

## Shared across every page

### Header navigation

*`content.ts` > `nav`*

**`nav.home`**

- DA — Forside
- EN — Home

**`nav.about`**

- DA — Om mig
- EN — About

**`nav.services`**

- DA — Ydelser
- EN — Services

**`nav.apps`**

- DA — Applikationer
- EN — Applications

**`nav.contact`**

- DA — Kontakt
- EN — Contact

**`nav.cta`**

- DA — Book et møde
- EN — Book a Meeting

The logo itself reads **VN** and is hardcoded — see the end.

### Footer

*`content.ts` > `footer`*

**`footer.tagline`**

- DA — Mobilapplikationer og redskaber der får din forretning til at vokse
- EN — Mobile Applications for Business Growth

**`footer.rights`**

- DA — Alle rettigheder forbeholdes
- EN — All rights reserved

**`footer.modelCredit`**

- DA — 3D-model af enheden fra
- EN — Device 3D model by

> `modelCredit` is a **licence obligation** for the 3D phone models. The wording is yours; the credit itself is not optional.

### Booking modal

*Opens from any Book-a-meeting button — `content.ts` > `booking`*

**`booking.title`**

- DA — Book et møde
- EN — Book a meeting

**`booking.intro`**

- DA — Fortæl mig lidt om dig, så vender jeg tilbage og bekræfter tidspunktet.
- EN — Tell me a little about you, and I'll get back to you to confirm the time.

**`booking.name`**

- DA — Navn
- EN — Name

**`booking.email`**

- DA — E-mail
- EN — Email

**`booking.phone`**

- DA — Telefon
- EN — Phone

**`booking.company`**

- DA — Virksomhed
- EN — Company

**`booking.date`**

- DA — Ønsket dato
- EN — Preferred date

**`booking.timeslot`**

- DA — Tidsrum
- EN — Time window

**`booking.slots.morning`**

- DA — Formiddag (9–12)
- EN — Morning (9–12)

**`booking.slots.afternoon`**

- DA — Eftermiddag (12–16)
- EN — Afternoon (12–16)

**`booking.message`**

- DA — Hvad vil du gerne tale om?
- EN — What would you like to talk about?

**`booking.submit`**

- DA — Send booking
- EN — Send booking

**`booking.sending`**

- DA — Sender…
- EN — Sending…

**`booking.successTitle`**

- DA — Tak, din booking er modtaget
- EN — Thank you, your booking is in

**`booking.successBody`**

- DA — Jeg vender tilbage til dig hurtigst muligt og bekræfter tidspunktet.
- EN — I'll get back to you as soon as possible to confirm the time.

**`booking.error`**

- DA — Noget gik galt. Prøv igen, eller ring til mig direkte.
- EN — Something went wrong. Try again, or call me directly.

**`booking.close`**

- DA — Luk
- EN — Close

---

## Homepage `/`

In the order a visitor scrolls them.

### 1. Hero

*`content.ts` > `hero`*

The big wordmark **Virtus Nordic** is hardcoded, not in `content.ts` — see the end.

**`hero.tagline`**

- DA — Mobilapplikationer og redskaber der får din forretning til at vokse
- EN — Mobile Applications for Business Growth

**`hero.ctaPrimary`**

- DA — Book et møde
- EN — Book a Meeting

**`hero.ctaSecondary`**

- DA — Se mine ydelser
- EN — View Services

### 2. Intro

*`content.ts` > `intro`*

**`intro.quote`**

- DA — “Jeg bygger de applikationer, din forretning fortjener. Præcise, gennemtænkte og bygget til at holde.”
- EN — “I build the applications your business deserves. Precise, purposeful, and built to last.”

**`intro.p1`**

- DA — Virtus Nordic er et udviklingsstudie baseret i Aalborg. Jeg arbejder med lokale virksomheder, der forstår, at en gennemført app ikke er en luksus. Det er infrastruktur.
- EN — Virtus Nordic is a boutique mobile development studio based in Aalborg, Denmark. I work with local businesses who understand that a well-crafted application is not an expense. It is infrastructure.

**`intro.p2`**

- DA — Ethvert samarbejde starter med at forstå din forretning dybt og omfattende, og nøjagtigt hvad der gør den unik. Teknologien kommer bagefter.
- EN — Every engagement begins with understanding your business first. Technology follows from there.

### 3. Services teaser

*`content.ts` > `servicesTeaser` for the heading. The four cards below it reuse `services.items` — full text under Services.*

**`servicesTeaser.label`**

- DA — Det jeg laver
- EN — What I do

**`servicesTeaser.headline`**

- DA — Fire måder, jeg hjælper din forretning på
- EN — Four ways I help your business work better

**`servicesTeaser.sub`**

- DA — Jeg er specialist i mobilapplikationer og AI-systemer, der løser reelle udfordringer. Ingen trends, ingen skabeloner.
- EN — I specialise in mobile applications and AI systems that solve real operational problems. No trend-chasing, no templates.

### 4. Process

*`content.ts` > `process`*

**`process.label`**

- DA — Sådan arbejder jeg
- EN — How I work

**`process.headline`**

- DA — Fra første møde til lancering, og videre
- EN — From first meeting to launch, and beyond

**`process.steps[0]`** — step 01

- DA — **Afdækning** · Jeg lærer din forretning, dine kunder og den problemstilling, der er værd at løse, at kende, før et eneste skærmbillede designes.
- EN — **Discovery** · I learn your business, your customers, and the problem worth solving before a single screen is designed.

**`process.steps[1]`** — step 02

- DA — **Design** · Hver side designes med fokus på klarhed, skønhed og hastighed, og finpudses sammen med dig, indtil det er rigtigt.
- EN — **Design** · Every screen is drafted around clarity and speed of use, then refined with you until it's right.

**`process.steps[2]`** — step 03

- DA — **Udvikling** · Ren, testet og vedligeholdelsesvenlig kode, bygget til at holde. Ikke bare til at se godt ud til en demo.
- EN — **Build** · Clean, tested, maintainable code, built to run reliably. Not just to demo well.

**`process.steps[3]`** — step 04

- DA — **Lancering & vækst** · Jeg følger med efter lancering, holder øje med den faktiske brug, og udvikler appen i takt med din forretning.
- EN — **Launch & Grow** · I stay involved after launch, tracking real usage and improving the app as your business grows.

### 5. The scroll film

*`content.ts` > `craft` — the full-screen film that plays as you scroll, now sitting just above the closing CTA*

**`craft.label`**

- DA — Virkeligheden
- EN — The reality

**`craft.headline`**

- DA — Din kunde er der allerede. På skærmen.
- EN — Your customer is already there. On the screen.

**`craft.body`**

- DA — På cafeen, i toget, ved skrivebordet, sent om aftenen. Scroll for at følge med.
- EN — At the café, on the train, at the desk, late at night. Scroll to follow along.

**`craft.captions`** — 5 captions, shown one at a time over the film

1. DA — Danskerne bruger 4,4 timer om dagen foran en skærm. Og det er kun i fritiden.
   EN — Danes spend 4.4 hours a day in front of a screen. And that's leisure time alone.
2. DA — Det svarer til over 1.600 timer om året. Næsten et helt arbejdsår.
   EN — That adds up to over 1,600 hours a year. Nearly a full working year.
3. DA — Hver tredje dansker føler sig afhængig af sin telefon. Blandt de unge: fire ud af ti.
   EN — One in three Danes feels addicted to their phone. Among young adults: four in ten.
4. DA — En dansker bruger 8,6 år af sit liv foran skærmen.
   EN — A Dane spends 8.6 years of their life looking at a screen.
5. DA — Dine kunder er der allerede. Er du?
   EN — Your customers are already there. Are you?

> Keep these short. They are set large and sit over moving footage.

### 6. Closing CTA

*`content.ts` > `ctaBand`*

**`ctaBand.headline`**

- DA — Lad os tale om, hvad din forretning har brug for.
- EN — Let's talk about what your business needs.

**`ctaBand.sub`**

- DA — Ingen forpligtelser, ingen standardsalgstale. Bare en snak om det, du står med.
- EN — No obligation, no generic pitch. Just a conversation about the problem you're trying to solve.

**`ctaBand.book`**

- DA — Book et møde
- EN — Book a Meeting

**`ctaBand.call`**

- DA — Ring på +45 41 36 90 00
- EN — Call +45 41 36 90 00

---

## About `/om`

*`content.ts` > `about`*

**`about.label`**

- DA — Hvem jeg er
- EN — Who I am

**`about.headline`**

- DA — Et studie, ikke et bureau-maskineri
- EN — A studio, not an agency machine

**`about.p1`**

- DA — Virtus Nordic drives af mig, Alexander Estrada Magnussen. Selvstændig udvikler baseret i Aalborg, som løser hver eneste opgave personligt frem for at sende den gennem kontoansvarlige og juniorer.
- EN — Virtus Nordic is run by me, Alexander Estrada Magnussen. A solo developer based in Aalborg who builds every project personally rather than routing it through account managers and junior staff.

**`about.p2`**

- DA — Det er et bevidst valg. Det betyder færre kunder, men det betyder også, at enhver virksomhed, jeg arbejder med, har direkte adgang til den person, der skriver koden, og den person, de taler med. Ingen mellemled.
- EN — That's a deliberate choice. It means fewer clients, but it means every business I work with gets direct access to the person actually writing the code, and the person they're actually talking to. No layers in between.

**`about.philosophyLabel`**

- DA — Filosofi
- EN — Philosophy

**`about.quote`**

- DA — “Jeg bygger de applikationer, din forretning fortjener. Præcise, gennemtænkte og bygget til at holde.”
- EN — “I build the applications your business deserves. Precise, purposeful, and built to last.”

**`about.p3`**

- DA — De fleste virksomheder har ikke brug for mere software. De har brug for den rigtige software, bygget efter hvordan de faktisk arbejder, ikke efter hvad der er hurtigst at sætte op fra en skabelon. Det er den standard, ethvert Virtus Nordic-projekt måles på.
- EN — Most businesses don't need more software. They need the right software, built around how they actually work, not around what's fastest to template. That's the standard every Virtus Nordic project is held to.

**`about.localLabel`**

- DA — Hvorfor lokalt
- EN — Why local

**`about.p4`**

- DA — Danske lokale virksomheder bliver ofte overset af en branche bygget til volumen. Virtus Nordic findes for de virksomheder, der ønsker en samarbejdspartner, som forstår det danske marked og deres specifikke forretning, mødes fysisk, og stadig er der et år efter lancering.
- EN — Denmark's local businesses are underserved by an industry built for volume. Virtus Nordic exists for the businesses that want a partner who understands the Danish market and their specific business, meets in person, and is still there a year after launch.

---

## Services `/ydelser`

*`content.ts` > `services`*

**`services.label`**

- DA — Det jeg laver
- EN — What I do

**`services.headline`**

- DA — Fire måder, jeg hjælper din forretning med at vokse
- EN — Four ways I help your business grow

### Service 1

**`services.items[0].title`**

- DA — Skræddersyede apps
- EN — Custom Mobile Applications

**`services.items[0].teaser`** — the short line on the homepage card

- DA — Kode bygget helt fra bunden efter, hvordan din forretning rent faktisk fungerer. Ingen overflødige funktioner, ingen kompromiser.
- EN — Purpose-built apps designed around how your business actually operates, not a generic feature list.

**`services.items[0].paras`** — the long copy on this page

1. DA — iOS- og Android-applikationer bygget helt fra bunden efter din faktiske arbejdsgang. Ingen overflødige skabeloner, ingen unødvendige funktioner. Bare den app, din forretning har brug for, for at fungere bedre.
   EN — Purpose-built iOS and Android applications, designed from the ground up around your actual workflow. No bloated templates, no unnecessary features. Just the app your business needs to run better.

### Service 2

**`services.items[1].title`**

- DA — Integration med dine systemer
- EN — Business System Integration

**`services.items[1].teaser`** — the short line on the homepage card

- DA — Din app taler naturligt sammen med de systemer, du allerede bruger: bookingsystemer, lager og CRM. Ingen dobbeltarbejde.
- EN — Your app connects cleanly to the systems you already run on: no duplicate data entry, no workarounds.

**`services.items[1].paras`** — the long copy on this page

1. DA — Din app skal tale sammen med de værktøjer, du allerede bruger: bookingsystemer, lager, CRM og betaling. Jeg bygger forbindelserne, så informationen flyder automatisk, uden manuel indtastning og uden huller mellem systemerne.
   EN — Your app should talk to the tools you already use: booking systems, inventory, CRM and payment processing. I build the connections so information flows automatically, with no manual re-entry and no gaps between systems.

### Service 3

**`services.items[2].title`**

- DA — Agentic Automations
- EN — Agentic Automations

**`services.items[2].teaser`** — the short line on the homepage card

- DA — Software, der fungerer som ekstra medarbejdere: de læser, vurderer og handler selv, også mens du sover.
- EN — Software that acts like extra staff: it reads, decides, and handles things on its own, even while you sleep.

**`services.items[2].paras`** — the long copy on this page

1. DA — De fleste programmer venter på, at du fortæller dem, hvad de skal gøre. Det gør en agent ikke. Den læser, hvad der kommer ind, vurderer, hvad der skal ske, og handler selv, ligesom en god medarbejder ville gøre.
   EN — Most software waits for you to tell it what to do. An agent doesn't. It reads what comes in, decides what needs to happen, and takes the action itself, the same way a good employee would.
2. DA — Forestil dig: en kunde skriver en mail klokken 23:47 og spørger, om du har tid næste tirsdag. Normalt ville den mail ligge, til du tjekker den næste morgen, og til da har kunden måske allerede booket et andet sted. Med en agent, der overvåger din indbakke, bliver beskeden læst på sekunder, tjekket op mod din faktiske kalender, besvaret på kundens eget sprog, og booket ind, inden du overhovedet er vågnet. Intet mistet kundeemne, ingen morgenstress.
   EN — Picture this: a customer emails at midnight asking about availability next week. With an agent watching your inbox, that message is read in seconds, checked against your real calendar, replied to in the customer's own language, and booked, all before you've even woken up. No missed lead, no 9am scramble.
3. DA — Det er det tætteste, du kommer på at ansætte ekstra personale, der arbejder hele døgnet, aldrig melder sig syge, og koster prisen på softwaren, ikke endnu en lønseddel.
   EN — It's the closest thing to hiring extra staff who work every hour of the day, never call in sick, and cost the price of the software, not another salary.

### Service 4

**`services.items[3].title`**

- DA — Vækst & optimering
- EN — Growth & Optimisation

**`services.items[3].teaser`** — the short line on the homepage card

- DA — Efter lancering fortsætter jeg med at finpudse: performance, brugsmønstre og de funktioner, der rent faktisk gør en forskel.
- EN — Once live, I keep refining: performance, usage patterns, and the features that actually move the needle.

**`services.items[3].paras`** — the long copy on this page

1. DA — Lancering er begyndelsen, ikke slutningen. Jeg følger den faktiske brug, finder friktionspunkter, og fortsætter med at forbedre appen, så den vokser i takt med din forretning.
   EN — Launch is the beginning, not the finish line. I monitor real usage, identify friction points, and continue improving the app, so it keeps getting better as your business grows.

**`services.closing`**

- DA — Er du i tvivl om, hvilken af disse der passer til din forretning?
- EN — Not sure which of these fits your business?

**`services.closingCta`**

- DA — Book et møde, så finder vi ud af det sammen
- EN — Book a meeting and we'll figure it out together

---

## Applications `/applikationer`

The page is a stage for five live demos. Very little of what a visitor reads is page copy; most of it is the demo's own.

| What the visitor reads | Where it lives |
| --- | --- |
| Each app's name, category, one-line description and chapter names | `app/src/components/vn/apps/demos/<id>/meta.ts` (both languages) |
| Everything inside the phone | `app/src/components/vn/apps/demos/<id>/index.tsx` (Danish only) |
| "What the app does" and "What it is worth", per app | `APP_STORIES` in `app/src/lib/app-stories.ts` |
| Labels on the stage, the status line under the phone, the small print | `STAGE_COPY` in `app/src/lib/app-stories.ts` |
| The closing call to action | `apps.cta`, `apps.ctaSub`, `apps.ctaButton` in `content.ts` |
| The hover line on a hero phone | the demo's one-line description, plus `apps.heroHint` and `apps.openConcept` in `content.ts` |

The demo ids are `guf-kugler`, `cutting-corner`, `nordkaj` (Nordjysk Transport; its public address is `?app=nordjysk-transport`), `el-service` and `fysioterapi`.

> **The small print (`disclaimer` in `STAGE_COPY`) is a statement of fact, not marketing copy.** The apps are concept studies for real businesses, made on Virtus Nordic's own initiative. Some of what they show is the businesses' own published information, the rest is examples, and nobody has commissioned them. Reword it however you like, but it has to keep saying those things, in both languages, and it must not claim permission or a collaboration that does not exist.

> **Two rules for anything written about the five businesses.** Say how a business works today only where the business publishes it itself (each demo's research notes list the sources). And do not put a real person's name next to invented content.

---

## Contact `/kontakt`

*`content.ts` > `contact`*

**`contact.headline`**

- DA — Lad os tale sammen
- EN — Let's talk

**`contact.sub`**

- DA — Fortæl mig om din forretning, og hvad du gerne vil løse. Jeg vender personligt tilbage, ikke med et standardsvar.
- EN — Tell me about your business and what you're trying to solve. I'll get back to you personally, not a form-letter reply.

**`contact.founderName`**

- DA — Alexander Estrada Magnussen
- EN — Alexander Estrada Magnussen

**`contact.founderRole`**

- DA — Stifter
- EN — Founder

**`contact.emailLabel`**

- DA — Email
- EN — Email

**`contact.phoneLabel`**

- DA — Telefon
- EN — Phone

**`contact.basedLabel`**

- DA — Baseret i
- EN — Based in

**`contact.based`**

- DA — Aalborg, Danmark
- EN — Aalborg, Denmark

**`contact.mailSubject`**

- DA — Henvendelse via virtusnordic.com
- EN — Enquiry via virtusnordic.com

Form field labels:

**`contact.form.name`**

- DA — Navn
- EN — Name

**`contact.form.company`**

- DA — Virksomhed
- EN — Company

**`contact.form.email`**

- DA — Email
- EN — Email

**`contact.form.phone`**

- DA — Telefon
- EN — Phone

**`contact.form.message`**

- DA — Besked
- EN — Message

**`contact.form.send`**

- DA — Send besked
- EN — Send message

**`contact.form.note`**

- DA — Knappen åbner dit mailprogram med beskeden klar til afsendelse.
- EN — The button opens your mail client with the message ready to send.

---

## Browser tab titles and search descriptions

*`content.ts` > `meta`. These show in Google results and the browser tab, never on the page.*

### /

**`meta.home.title`**

- DA — Virtus Nordic · Mobilapplikationer og redskaber der får din forretning til at vokse
- EN — Virtus Nordic · Mobile Applications for Business Growth

**`meta.home.description`**

- DA — Boutique-udviklingsstudie i Aalborg. Skræddersyede apps, systemintegration og AI-agenter til danske virksomheder.
- EN — Boutique development studio in Aalborg, Denmark. Custom apps, system integration and AI agents for Danish businesses.

### /om

**`meta.about.title`**

- DA — Om mig · Virtus Nordic
- EN — About · Virtus Nordic

**`meta.about.description`**

- DA — Et studie, ikke et bureau-maskineri. Direkte adgang til den person, der bygger din app.
- EN — A studio, not an agency machine. Direct access to the person actually building your app.

### /ydelser

**`meta.services.title`**

- DA — Ydelser · Virtus Nordic
- EN — Services · Virtus Nordic

**`meta.services.description`**

- DA — Skræddersyede apps, systemintegration, AI-agenter og løbende optimering.
- EN — Custom mobile applications, system integration, agentic automations and ongoing optimisation.

### /applikationer

**`meta.apps.title`**

- DA — Applikationer · Virtus Nordic
- EN — Applications · Virtus Nordic

**`meta.apps.description`**

- DA — Fem fungerende app-demoer til fem brancher. Se turen, eller tag over og prøv dem selv i browseren.
- EN — Five working app demos for five industries. Watch the tour, or take over and try them yourself in the browser.

### /kontakt

**`meta.contact.title`**

- DA — Kontakt · Virtus Nordic
- EN — Contact · Virtus Nordic

**`meta.contact.description`**

- DA — Book et møde med Virtus Nordic i Aalborg. Ingen forpligtelser, bare en snak.
- EN — Book a meeting with Virtus Nordic in Aalborg. No obligation, just a conversation.

> Only the Danish versions are wired up as the actual page metadata. The English ones exist but are not used yet.

---

## Contact details

*Top of `content.ts`. Used in links across the site.*

| Constant | Value |
| --- | --- |
| `EMAIL` | alex@virtusnordic.com |
| `PHONE` | +45 41 36 90 00 |
| `PHONE_HREF` | tel:+4541369000 |

> Change `PHONE` and `PHONE_HREF` together — the second is the dialable form of the first.

---

## Not in the content files

Written directly into components, and **not translated** — each shows the same in both languages.

| Text | Where it shows | File |
| --- | --- | --- |
| `Virtus Nordic` | the big hero wordmark | `app/src/routes/index.tsx` (~line 124) |
| `VN` | logo in the header | `app/src/components/vn/chrome.tsx` |
| `Aalborg, Danmark` | footer address line | `app/src/components/vn/chrome.tsx` (~165) |
| `(c) <year> Virtus Nordic` | footer copyright | `app/src/components/vn/chrome.tsx` (~170) |
| `Meshy` | footer credit link text | `app/src/components/vn/chrome.tsx` (~181) |
| `404`, `Siden findes ikke — eller er flyttet. / This page doesn't exist or has moved.`, `Forside · Home` | the 404 page | `app/src/routes/__root.tsx` |
| `Noget gik galt`, `Siden kunne ikke indlæses. Prøv igen, eller gå tilbage til forsiden.`, `Prøv igen`, `Forside` | the error page | `app/src/routes/__root.tsx` |
| `Virtus Nordic` and `Boutique-udviklingsstudie i Aalborg — mobilapplikationer og AI-agenter til danske virksomheder.` | fallback tab title and social preview | `app/src/routes/__root.tsx` (`DEFAULT_TITLE`, `DEFAULT_DESCRIPTION`) |

> The 404 and error pages carry both languages inside one string, because they can render before the language is known.

---

## Two things to keep in mind

**Every string exists twice.** Change `content.da.hero.tagline` and you must change `content.en.hero.tagline` too.

**Some copy is load-bearing.** `apps.disclaimer` is a legal statement and `footer.modelCredit` is a licence obligation. Both can be reworded; neither can be removed.
