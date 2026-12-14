# Handoff — Virtus Nordic site

`main`, everything pushed to `origin`. No open PR, no branch in flight.
Started 2026-07-29 as a handoff for the floating-application-worlds feature;
revised 2026-09-10, by which point it had become the site's running notes.
Last commit at this revision: `da32018`.

## Start here

- Dev server: `npm --prefix Virtus-Nordic/app run dev` on port 5173. The
  workspace-root `.claude/launch.json` points the preview tooling at it.
- `npx tsc --noEmit` in `app/` is clean — verified 2026-09-10.
- No known bugs.

## Blocked on Alex

The actionable list, in the order it will bite.

1. **Prices on `/ydelser` are PROPOSED and are live.** Lowered in December
   2026 (apps 30.000–90.000 kr., integration 8.000–30.000 kr., automation
   10.000–35.000 kr., growth 2.500–8.000 kr./md.; each shown as "from X,
   typically X–Y"). The figures in
   `src/lib/content.ts` are a proposal; confirm or replace them.
2. **`/unruled` has a placeholder support address.** `SUPPORT_EMAIL` is the
   literal string `[YOUR SUPPORT EMAIL]` (`src/routes/unruled/index.tsx:8`).
   The same address appears in `Marketing/privacy-policy.md` and
   `terms-of-service.md` in the Unruled repo; change all three together, then
   regenerate `src/lib/legal-content.ts`. This blocks App Review.
3. **The app screens — still the biggest remaining piece.** Needs logos, brand
   assets and sketches, plus Higgsfield access for generated imagery. Fifteen
   planned: a hero plus two supporting screens per concept. Four of the five
   concepts still use the old `screens/parts.tsx`; only Guf & Kugler is
   rebuilt on the iOS foundation kit (`components/vn/apps/ios`).
4. **Device models.** Alex was trying other AI 3D generators. Any replacement
   drops into `art-source/optimise-all.mjs` -> `public/lab-models/opt/`; the
   hero is model-agnostic.

## The naming trap — read before touching the hero's colour

`data-hero-theme="dusk"` does **not** mean the dusk palette any more. The
attribute value was never renamed; it now means "the dark hero treatment", and
the palette it carries is **aurora** (`4357324`, cooled in `f3dc898`).
`StudioVariant` in `device/Studio.tsx` still lists `dusk` and `aurora` as
separate 3D rigs, which is the other half of the confusion. The CSS documents
this inline at `styles/applications.css:2567` — do not "fix" the mismatch by
changing one side.

## What landed between 2026-07-29 and 2026-09-10

Summarised from the commit log. **Not re-verified in this revision** except
where a later section says otherwise — treat as a map, not as evidence.

- **Merged to `main`** (`d98234d`). The `claude/floating-apps-showcase-qt56cx`
  branch this file was originally written against is gone.
- **Hero entrance choreography** — an eight-commit sequence ending in a gate
  driven by ring rotation rather than a clock (`ff62842`), with the copy cued
  mid-spin (`df6c32e`).
- **The scroll film** moved to the foot of the homepage above the CTA
  (`834036c`), then dissolved into the page instead of butting against it
  (`2a9f1f9`). Audio synthesised and muxed in (`162c489`).
- **Mobile** — hero and film made to move properly on a phone (`95cab6d`).
- **Performance** — three permanent homepage costs removed (`e2e2b9c`);
  models started during parse instead of after hydration (`36eeebd`); the
  warm-up dropped because it was double-downloading the phones (`5f2e8bb`);
  device geometry Draco-compressed, 3.52 MB -> 1.36 MB (`74ef5ea`).
- **English got a real address** — `/en` routes, hreflang, language in the URL
  (`4d54922`). Canonical identity pinned to virtusnordic.com (`587ff67`),
  metadata made addressable (`b3429d4`).
- **Legal** — `/unruled` support, privacy and terms pages (`5790993`).
- **Analytics** — page views counted without a third party and without
  cookies (`f799ba7`).
- **`/ydelser`** — starting prices published (`9a57011`, see Blocked #1) and a
  worked example added to each of the three non-app services (`1b18bee`).
- **Three working demos** linked from the services page (`aa955c1`).
- **`.claude/` gitignored** (`595876e`).

## The demos

`/demo/flow`, `/demo/agent`, `/demo/vaekst` — one working thing a visitor can
press buttons in, per non-app service. Shared chrome in
`components/vn/demos/shell.tsx`, styling in `styles/demos.css`. Every one
carries the invented-data disclaimer; that line is not optional.

**The sky** (`da32018`, verified in-browser 2026-09-10). These pages share the
homepage hero's gradient, but only its dark half: a five-stop ramp from
`#03151a` to `#154b57`, measured hue 191-197deg against the hero's 190-193deg.
It stops before the hero's turn into teal and cream, which would strand the
light text the console is built for.

- The point is the **climb**, not the colours. An earlier version used only the
  hero's two darkest stops and read as one flat field — two stops 8% apart in
  lightness have nowhere to climb to. The ramp is now a 9.3x luminance change
  where it was 2.3x.
- Three bands drift on 58 s, 74 s and 92 s. The periods are deliberately not
  multiples of one another, so the pattern they make never visibly repeats.
  Only `transform` is animated, so the drift is compositor-only.
- **The noise overlay is doing more work than the motion is.** Dark,
  low-contrast gradients quantise into visible bands on 8-bit displays, and
  that stepping — not the animation — is what reads as jagged. Do not remove
  it to "simplify".
- **Panels are a lift, not a colour.** `--d-panel` is a translucent white veil.
  Opaque panels worked against a flat background; against a ramp the same panel
  is lighter than the sky at the top of the viewport and darker at the bottom,
  flipping from raised to a hole punched through the page. `--d-panel-2`
  composites over `--d-panel`, so their alphas compound — 0.055 then 0.06 is an
  effective 0.112, and the text alphas are set against that worst case.
- `shell.tsx` sets `<html>`'s background to `#03151a` — the ramp's **top**
  stop, not `--d-bg`, because that colour is only ever seen by overscrolling
  past the top. If the ramp moves, move this with it.
- Measured: body text 6.0-14.0:1, dim 4.5-9.4:1, buttons 7.7:1. The
  micro-labels on `--d-faint` sit at 3.1-5.3:1 depending on screen position —
  short of AA, as they were at a flat 3.2:1 before. Raising them until they
  pass everywhere makes them indistinguishable from `--d-dim`. Alex's call,
  not yet made.

## Hero, second pass

- **The theme lands pre-paint.** An inline script in `__root.tsx` sets
  `data-hero-theme` on `<html>` for `/` before the body is parsed. The route
  effect still runs, for client-side navigation.
- **The CSS fallback field no longer flashes.** `data-orbit` is a three-state
  (`pending` | `true` | `false`) resolved in a layout effect, and
  `.js .vn-hero-devices[data-orbit="pending"] .vn-app-field` is hidden. The
  `.js` guard is load-bearing: with JavaScript off the class is never added,
  so the field stays visible. The matrix is verified in all four states.
- **Devices are 43% larger** (front of the orbit: 0.45vh, was 0.315vh) and the
  hero runs to `114svh` with a matching `padding-bottom`, so nothing is sliced
  off by its own bottom edge. `justify-content: flex-start` plus a `15svh`
  top pad replaced the `-7vh` translate, which put the copy in a different
  place at every viewport height.
- **The hero gradient lands exactly on `var(--color-cream)`** before 100%, and
  the warm pool is contained well inside. The ruled line where the hero met the
  next section is gone by construction, not by eye.
- **Hover stages a device.** It leaves the ring, turns a full revolution and
  squares up to the camera at `STAGE`; releasing returns it to the position its
  own lap has meanwhile reached. The ring never pauses.
- **Release is immediate, and the berth is why it can be.** A staged device
  carries its control to centre stage, out from under the pointer — release it
  on that and the device comes home, lands under the pointer, and oscillates.
  So each device also owns a `.vn-orbit-berth`: an invisible span pinned to the
  slot it left, live only while it is away, ranked below every control. Hover
  is held by the device OR its berth and by nothing else, so stepping off both
  releases at once. A first attempt widened the catchment to the whole hero
  instead; that stopped the oscillation but left devices stuck out until the
  pointer left the hero entirely, which is what Alex reported. The berth also
  keeps orbiting, so a resting pointer falls out of it and releases on its own.
- **The nav is cream on the homepage,** not white.
- **Applications live at `/applikationer`,** with `?app=<id>` for the hero
  hand-off. It is a route, so the nav's hash-scroll machinery is gone.

Framing numbers in `HeroOrbit.tsx` are derived against a `114svh` hero — if
that changes, re-derive `cameraZ` / `centreY` / `STAGE` rather than nudging.

**Interaction contract** (verified at 1440x900, 2026-07-29): five DOM buttons
over the canvas, tracked per frame to each device's projected screen position.
Accessible names, keyboard focus, Enter-to-select, reduced-motion static
fallback, mobile rail, hero CTAs reachable through the overlay. 3.3 ms median
frame, zero long frames.

**Caveat from that review:** the environment could not composite frames, so
`requestAnimationFrame` never fired and the orbit could not be watched. Layout,
routing, the fallback matrix and hit-testing were verified live in the DOM; the
camera framing by replaying the projection arithmetic at 1280x800, 1440x900,
2000x1000 and 2560x1080. The hover choreography has still never been seen
running.

## One pigment per page

`src/lib/accent.ts` is the single source of truth: a five-entry table mapping
route to a four-stop pigment ramp. It feeds both the SVG filters and the
`--vn-accent` custom property, so there is no colour defined twice.

- **The wash is recoloured, not hue-rotated.** `InkFilters` reads the scan's
  density off its luminance and maps it onto the ramp with a four-stop
  `feComponentTransfer`. Two stops would have been a plain duotone and would
  have desaturated the midtones to grey — and the midtones *are* the wash: 90%
  of the scan sits above luminance 0.9 and its character lives in the 0.6-0.9
  band. Measured chroma there is 41-81 per accent, against 8-26 at the pale
  tail. `color-interpolation-filters="sRGB"` is load-bearing; filters default
  to linearRGB and the ramp lands several shades off without it.
- **Shape variation is applied, not drawn.** `INK_VARIANTS` pairs a seeded
  `feTurbulence`/`feDisplacementMap` with a varied radial mask and transform.
  The mask does most of the visible work; the displacement is the organic
  layer. Four gestures, spread across the call sites so no page repeats one.
- **The accent owns the page, not just the stroke** — eyebrows, focus rings,
  filled-button hover, selection, and the `.vn-app-*` chrome all read
  `var(--vn-accent)`. A recoloured divider on an otherwise teal page reads as a
  colour picker; a coloured page reads as identity.
- **The nav is deliberately excluded.** It keeps the `:root` teal. Holding the
  persistent chrome still is what makes the shift between pages legible.
- **The homepage renders the original scan untouched** — teal ships zero filter
  defs and sets no custom properties on the stroke. Verified.
- Applied from the route during render, so the pigment is in the server HTML
  and never repaints a beat late. All five clear 4.5:1 on cream (4.93-7.46).
- The divider under the hero devices is gone: the hero resolves into the page
  background now, and a stroke across that join reinstates the very rule the
  gradient work removed.

## Hard-won facts — do not rediscover these

- **Never split the device GLBs into shared geometry + loose textures.** It
  renders camera lenses in body colour. Proven by A/B: identical bytes are
  correct embedded via GLTFLoader, wrong as loose files through TextureLoader.
  `build-shared.mjs` was deleted so the layout cannot be regenerated. The lens
  test is the regression gate for any future size optimisation. (Draco geometry
  compression in `74ef5ea` is a different thing and is fine — it does not touch
  how textures are packaged.)
- **Do not override `metalness` or `roughness` on these models.** Both are
  multipliers against the maps, not absolutes. `roughness = 0.42` drove silver
  to ~0.05 (a mirror, which rendered black); `metalness = 0.3` turned saturated
  finishes into flat plastic. The maps as authored are correct.
- **`<Environment>` needs `frames={1}`.** Without it drei re-renders all six
  cubemap faces every frame: 12.1 ms/frame versus 3.3 ms.
- **An env map cannot put a gradient across a flat surface** — one normal means
  one uniform value. Only lights with distance falloff can do bright-below.
- **Metal has no diffuse term.** A sparse environment therefore renders it
  black. The enclosing dome in `device/Studio.tsx` is load-bearing.
- **`<Environment>` suspends** while an `.hdr` decodes and must sit inside a
  Suspense boundary or the whole route goes white.
- Loose textures need `flipY = false` to match glTF, and materials must be
  **cloned per device** or the last finish mounted wins for all five.
- **Dark gradients band.** Any large dark gradient on this site needs a noise
  dither or it steps visibly on 8-bit displays. See the demo sky.

## Tooling

`art-source/` holds the asset pipeline (not served):

- `optimise-all.mjs` — raw -> shipped GLBs
- `eval-prep.mjs` — inspect new candidate models
- `bake.mjs` — screen plates
- `to-webp.mjs` — image conversion
- `img-resize.mjs` — Chrome-backed; sharp will not load on this machine and
  jpeg-js cannot decode 8K
- `film-hero.mjs`, `hero-audio.mjs`, `capture-hero.mjs` — the hero entrance
  video and its soundtrack
- `measure-hero.mjs`, `probe-hero.mjs`, `compare-looks.mjs` — measurement, so
  look questions get settled by comparison rather than by eye

`/lab/orbit` is the prototype bench, URL-addressable:
`?solo=<finish>&yaw=&env=studio-hdr|room-hdr|room|dusk|day&bloom=&bg=dark` for
material questions, `?branch=b&bare=1&freeze=<deg>` for orbit captures.
Delete the route, `components/vn/apps/lab/`, `styles/orbit-lab.css` and the
HDRIs before production.

## Reversibility

Hero: drop `HeroDevices` for a plain `<PhoneField>` and remove the
`data-hero-theme` effect in `routes/index.tsx`. Dusk in the lab: `?theme=day`.
Demo sky: `styles/demos.css` and `components/vn/demos/shell.tsx` are the whole
change; `da32018` is a clean revert.

## Known debt

- `public/lab-models/hdri/` is 3 MB serving only the lab bench.
- `npm` is being used against a repo with `app/bun.lock`; `package-lock.json`
  is gitignored. Install with `--legacy-peer-deps`.
- The `higgsfield` git remote embeds an access token in its URL, and it has
  been printed to a terminal at least once. There is no rotate or revoke
  capability in the tooling available here — it needs doing on the Higgsfield
  platform. Stripping the credential from the remote
  (`git remote set-url higgsfield <url-without-credentials>`) would break the
  deploy path, so it has been left alone pending Alex's decision.

Resolved since the last revision: the 4.7 MB of PNG screen plates are now five
WebP files totalling 136 KB, and `packages/quanta` — which carried a permanent
`tsc` error from duplicate `@types/react` — no longer exists. `tsc` is clean.
