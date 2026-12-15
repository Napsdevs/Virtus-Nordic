# Live app demos

The Applications page shows each concept as a running app inside the phone, not
a picture of one. A visitor can use it; left alone, a tour uses it for them.

## Where things live

| Path | What |
| --- | --- |
| `app/src/components/vn/apps/kit/` | The shared kit: `LiveDevice`, tour engine, sound, `Stack`, `Sheet`, `Tabs`, `Pressable`, `Scroll` |
| `app/src/styles/demo-kit.css` | Kit styles |
| `app/src/components/vn/apps/demos/<id>/meta.ts` | Page-facing data for one demo. No component imports |
| `app/src/components/vn/apps/demos/<id>/index.tsx` | The app, its tour and its sounds. Loaded on demand |
| `app/src/components/vn/apps/demos/<id>/styles.css` | The demo's look, scoped under `.demo-<id>` |
| `app/public/apps/<id>/` | Backdrop, imagery and `sfx/` for one demo |
| `app/src/lib/app-demos.ts` | Registry: `DEMOS` (metas) and `DEMO_LOADERS` |
| `app/src/components/vn/apps/demos/_reference/` | A small app that uses every kit feature once. Read it first |
| `/lab/demo?app=<id>` | The bench: one demo with play, pause, restart, chapter and sound controls |

Demo ids: `guf-kugler`, `cutting-corner`, `nordkaj`, `el-service`, `fysioterapi`.

## Rules for a demo

1. **It is an app.** Real navigation (`Stack`), real state, every visible
   control does something. Nothing in the glass explains the concept, the
   design or the technology: the only text is text a shipped app would show.
   In-app copy is Danish.
2. **Authored at 390 x 844** in px, on the iOS metrics in `ios-kit.css`
   (`StatusBar`, `NavBar`, `HomeIndicator` from `apps/ios`). The device scales
   the stage; never use viewport units or media queries inside a demo.
3. **Everything tappable is a `Pressable`** (or a real `<button>`/`<input>`)
   with a `tour="name"` when the tour needs it.
4. **No `setTimeout`/`setInterval`.** Use `useDemo().after(ms, fn)` or
   `useAfter`. Jumping to a chapter replays the script with time collapsed,
   and only kit timers collapse. Purely decorative motion (CSS, `motion`,
   `requestAnimationFrame`) is exempt.
5. **Scroll with `Scroll`**, so the tour can scroll it and the page does not
   scroll when the app hits an end.
6. **Sheets and anything above the tab bar** go through `Sheet`, which portals
   into the device overlay.
7. **Sound** through `useDemo().play(name)`. Built in: `tap`, `tick`, `pop`,
   `swoosh`, `sheet`, `success`, `error`, `notify`. Register samples in the
   module's `sounds` (`{ name: "/apps/<id>/sfx/file.mp3" }`); a sample named
   like a built-in replaces it for that demo. Keep each file small (mono,
   under about 40 KB) and the set under about 250 KB.
8. **Scope every style** under `.demo-<id>` with a short class prefix. Use the
   `--app-*` properties from the meta's `theme` for colour and type.
9. **Stay in your folder.** A demo only edits `demos/<id>/` and
   `public/apps/<id>/`. Kit changes go through the integration branch owner.
10. **No real brands** other than the business the concept is for: no payment
    marks, map provider tiles, or third-party logos. Draw maps and pay sheets.

## The tour

`tour` is a flat list of steps acting on `data-tour` targets:

```ts
{ do: "chapter", id: "build" }            // must match a chapter id in meta.ts
{ do: "tap", target: "flavour-pistacie" }
{ do: "wait", ms: 1200 }
{ do: "waitFor", target: "order-ready" }  // something that arrives after a delay
{ do: "type", target: "address", text: "Vesterbro 44" }
{ do: "scroll", target: "club-card" }
{ do: "set", target: "pain", from: 0.2, to: 0.6, over: 900 }  // see useTourValue
```

- Aim for 35 to 50 seconds, four or five chapters, ending on a screen worth
  resting on (the loop restarts after a short pause).
- The script must be deterministic: the same taps always produce the same
  screens, at real speed and collapsed. Test every chapter button on the bench.
- When a visitor touches the glass the tour stops; after nine quiet seconds it
  restarts from the top of the chapter it was in, on a fresh app.

## Using a demo on a page

```tsx
const meta = findDemo(id);                      // static, SSR-safe
const { demo } = await DEMO_LOADERS[id]();      // lazy
<LiveDevice key={meta.id} ref={handle} meta={meta} module={demo} width={320}
            label={meta.name} onState={setTourState} />
// handle: play(), pause(), restart(), goTo(chapterId)
// tourState: { status, chapter, progress }
```

`meta.world` gives the page its colours for that demo, `meta.backdrop` the
poster (and optional video loop). `useSoundMuted()` backs the sound toggle.

## Checking work

From `app/`: `bun install`, `npx tsc --noEmit`, `npx vite build`, then
`npx vite preview` and open `/lab/demo?app=<id>`. Useful bench params:
`?chapter=<id>` (start there), `?auto=0`, `?w=<px>`, `?bare=1`.

## The Applications page

`/applikationer` and `/en/applications` render `components/vn/apps/Showcase.tsx`
(styles in `styles/showcase.css`, prefix `ax-`).

- The stage reads everything about a demo from its meta: `world` sets the
  page colours and whether the site bar goes light-on-dark, `backdrop.poster`
  fills the stage, and `backdrop.video` (optional) fades in over it. The loop
  is skipped under reduced motion and on Save-Data.
- Backdrops should keep the middle third calm: the phone stands there. Text
  sits left and right over a veil in `world.base`.
- Chapter markers come from `meta.chapters` and are matched to the tour's
  `chapter` steps by id. If the ids differ (a placeholder), they match by
  position.
- When a tour ends and the visitor is at the top of the page, the stage moves
  on to the next demo; otherwise the same tour plays again.
- The glass has to be left alone for 16 seconds before the tour picks up
  again (`RESUME_AFTER` in `Showcase.tsx`); the kit's default is 9.
- The words under the fold live in `lib/app-stories.ts`, keyed by demo id.
  They are about real businesses: only say how a business works today where
  its research notes have a source, and name no person.
- `?app=` takes a public name per demo: the id, except `nordkaj`, which is
  addressed as `nordjysk-transport`. `barber-club`, `aalborgbox` and `nordkaj`
  still resolve. The mapping is in `lib/app-stories.ts`.

## The homepage hero

The five phones on the homepage are the same five demos. `lib/applications.ts`
builds them from `DEMOS`, so names and lines cannot drift, and each glass shows
a still of the demo from `public/lab-textures/<id>.webp`. After a demo's first
screen changes, re-bake the plates against a running build:

```
TOOLS=<folder with playwright and sharp in node_modules> \
  node art-source/bake-demo-plates.cjs http://localhost:4616
```

A sixth demo gets a sixth phone by itself. Measured cost of each extra phone:
about 4 to 5 % of the hero's frame time and about 85 KB (model and plate).

The ring and the stage are fitted to the window every frame by `fitScene()`
in `HeroOrbit.tsx`. The copy is sized by the window's width and the phones by
its height, so on a short, wide window (a laptop at 100% zoom is about
1366×641 inside the browser) there is little room under the buttons. The
rules, all of which have to survive any change there:

- A hovered or focused phone comes to centre stage, always nearer the camera
  than the ring, and is sized to fit between the buttons and the room its
  caption needs. The caption is measured, so a longer one gets its room.
- While a phone is staged the ring steps back above the caption and levels
  out, so nothing in the ring hangs over the caption.
- The staged phone keeps the stage until the pointer leaves the place it was
  picked from; phones travelling underneath do not take it. So the caption,
  the phone in front and the app a click opens are always the same one.
- At rest the ring shrinks as far as it must to clear the buttons.

Check 1366×641, 1536×730 and 1920×953 in both languages after touching it.

## From a hero phone to the Applications page

A click, tap or Enter on a hero phone opens that demo on the Applications
page. `lib/handoff.ts` owns the moment; the hero (`HeroOrbit.tsx`, or the CSS
phones in `PhoneCard.tsx` where the 3D hero is not used) only reports which
phone was picked and where it is.

- A cover element on `<body>` outlives the route change. The Applications page
  takes it over with `claimArrival(id)` and lets go once its first frames have
  drawn. The live app and the backdrop video mount after that, never under it.
- Two versions ship. `stay` (default): the picked phone stays on screen, moves
  to where the Applications phone stands, and the app's world fades in around
  it. `pull`: the camera dives into the glass with a wide lens and saturated
  colour, and the visitor comes out on the Applications page. Compare with
  `/?transition=pull` and `/?transition=stay`; the choice is kept for the tab.
- Under reduced motion both become one short fade through the app's ground
  colour, and the tour waits to be started.
- On a slow connection the cover holds until the page is ready and shows a
  thin moving line after 1.6 s. Back, a second click and a menu click during
  the transition are all handled in `handoff.ts`; change them there.
- Timings are in `MS` at the top of `handoff.ts`. `performance.mark`s named
  `handoff:click`, `covered`, `gone`, `run` and `done` are left for measuring.
- The stand-in phone has to land exactly on the real one: `livePhoneWidth()`
  is shared by the forecast and by `Showcase.tsx`. Change the phone's size
  there, not in CSS.

## The 3D phone on the Applications page

With a mouse and a window at least 1024 px wide, the phone around the live app
is the hero's 3D model (`device/LiveShell3D.tsx`) and leans a few degrees with
the pointer. The app itself stays ordinary DOM seen through a hole in the
canvas, with the same CSS perspective transform, so text is as sharp and taps
land as before; the phone straightens while the pointer is over it. It draws
only when something moves. Touch devices, Save-Data and machines without
usable WebGL keep the CSS phone and fetch no 3D code. `?phone=css` and
`?phone=3d` force either for the tab.
