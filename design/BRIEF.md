# WaryMind landing — build brief (shared by every agent)

Goal: rebuild `design/reference/mockup.webp` (1024×1536) as a **premium, production-quality**
Astro landing page. Match the mockup closely, then make it better: crisp vector art, tasteful
motion, fully responsive, accessible. One owner-requested exception: the hero's right column is
no longer the mockup's W but a product showcase (see **Hero** below), whose scene follows
`design/reference/hero-mountains.webp`.

## Stack (fixed — do not add dependencies, do not run `npm install`)

Astro 7 (static) · TypeScript (strict) · Tailwind CSS v4 (via `@tailwindcss/vite`, tokens in
`src/styles/global.css` `@theme`) · Motion (`import { animate, inView, scroll, hover } from "motion"`,
vanilla API inside Astro `<script>` blocks — **no React**) · Lucide icons (`@lucide/astro`, e.g.
`import Shield from "@lucide/astro/icons/shield"`) · `simple-icons` (devDep) for brand glyphs
(`import { siGithub, siX, siYoutube } from "simple-icons"` → `.path`, 24×24 viewBox; LinkedIn is NOT
in simple-icons — hand-draw it) · Font: Plus Jakarta Sans Variable (already loaded).

Hosting: Cloudflare (Workers static assets, `wrangler.toml`), strict CSP → **no inline `<script>` with code** (Astro-processed
`<script>` blocks are bundled to external files — that's fine; never use `is:inline` for JS),
no inline event handlers, no external CDNs, no remote fonts/images.

## Files you may and may not touch

- Only edit the files your task names. **Never edit** `src/styles/global.css`,
  `src/config/site.ts`, `src/layouts/BaseLayout.astro`, `src/pages/index.astro`,
  `src/lib/logo-geometry.ts`, `src/scripts/reveal.ts`, or another agent's component.
- If you need a shared token/utility that doesn't exist, use a scoped `<style>` in your own
  component (Astro scopes it) or Tailwind arbitrary values, and mention it in your report.
- Component-specific scripts: an Astro `<script>` inside your component, or a module in
  `src/scripts/<your-name>.ts` that your component imports.

## Design tokens (see `src/styles/global.css`)

- Logo: the official logo is the hexagon-W mark + custom WARYMIND wordmark in
  `design/reference/brand-kit/` (geometry final; never redraw it or retype the wordmark in a
  font). The site owner chose the PLATINUM palette instead of the kit's Halo Peach, so the kit's
  colour rules do not apply here. Always render it through `<Logo />`.
- **Palette = PLATINUM on Deep Navy** (owner's decision; it overrides the mockup's colours and the
  retired orange of `design/reference/brand-guidelines.webp`). The brand's main voice is cool
  brushed metal — white highlights, platinum #DFE3E9, silver #9AA1AB, graphite shades — on the
  navy-black page.
- **Brand hue = Signal aqua `signal-*`** (owner's choice, 400 = #33D9CF, halo `rgb(51 217 207 / a)`),
  for SMALL MARKS ONLY: eyebrow dash, icons
  (hero features, Approach steps, play glyph), step numbers, checkmarks, the "Why" label, focus
  ring, selection, links, skip link. Never on buttons, cards, fills, the logo, headline words or
  product accents. Swap a mark's `198 210 228` cool-white halo for the aqua halo along with it.
  It reads the same as the mock dashboards' teal `--ok` (healthy) on purpose: secure = healthy.
  Other saturated colours: the product accents (SupremeHost `host-*` blue, LeakWatch `leak-*`
  violet), plus the status colours inside the dashboard screenshots (see **Mock dashboards**;
  the real SupremeHost screenshot also carries amber warnings). **No orange anywhere** (no
  #FF6A00/#FFA726/#E04C00, no `rgb(255 106 0 / …)`, no warm amber/gold/yellow glows or light).
  This includes raster art: the hero mountains and the dashboards are audited for warm pixels
  when they are rendered. Premium = restraint: low-saturation glows, crisp white speculars,
  generous dark space.
- Background `bg-ink-950` (#060a13). Card base `bg-ink-900` (#0a101c). Brand Deep Navy = `ink-850`
  / `navy` (#0B1220). Hairlines `border-line` (white/8%).
- Text `text-fg` (#F3F4F6, brand Cloud), `text-fg-soft`, `text-fg-muted` (#a1aab6), `text-fg-subtle`.
- Brand platinum ramp `brand-50…950`: 50 #FFFFFF (speculars), 300 #DFE3E9 = `platinum`,
  400 #CDD3DB, 500 #B8BFC9 (icons, dashes, small accents on dark), 600 #9AA1AB = `silver`
  (gradient ends, shading), 700–950 graphite shades. `glow` #C6D2E4 = cool white for halos,
  blooms and light pools — use it as `rgb(198 210 228 / a)` with LOW alpha (≈0.08–0.35).
  Brand Slate #475569 = `slate` for neutral UI where needed.
- Use the token classes and `var(--color-*)`. Write a `var()` fallback only as the current token
  value, or leave it out. Keep raw hex/rgb for glow and gradient art only, and take it from the
  platinum palette (e.g. `rgb(198 210 228 / …)` = glow, `#FFFFFF → #DFE3E9 → #9AA1AB` metal).
- Metal recipe: object gradients run white → platinum → silver (vertical). Accent TEXT is the
  exception: `.text-gradient-brand` runs white → light platinum (~100deg, never down to silver)
  with a faint cool halo, and the plain words of that heading are set in platinum
  (`brand-300`), so the accent is the brightest word. A silver-ended accent next to Cloud-white
  words reads dimmer than them and inverts the emphasis. Primary buttons are light metal
  (`.btn-primary`, dark #0a0d14 text); metal accents on dark use brand-300…500, small marks use
  `signal-*` (see above); never grey-on-grey
  below 4.5:1 for text.
- Tailwind v4 emits a theme variable on `:root` only when a scanned source file references it (a
  utility class or a `var(--color-…)`), so an unused token reads as empty in `getComputedStyle`.
  That is expected; referencing it is enough to make it appear.
- SupremeHost accent `host-300…900` (cyan/blue). LeakWatch accent `leak-300…900` (violet).
- Ready-made classes: `.container-site` (main column, ~912px wide at 1024 viewport, 1200 max),
  `.container-wide` (Why/CTA cards, ~974px at 1024), `.eyebrow` (platinum dash + tracked caps),
  `.text-gradient-brand`, `.h-display`, `.h-section`, `.btn .btn-primary .btn-ghost .btn-sm .btn-arrow`,
  `.card-surface`, `.tag`. Radii `rounded-card` (20px) / `rounded-tile` / `rounded-btn`.
- Easing `ease-out-expo`, CSS animations `animate-float`, `animate-glow`.

## Content & config

Read copy, nav, products and links from `src/config/site.ts` (`site`, `products`, `nav`,
`footerColumns`, `contactHref`). Do not invent new claims, stats, customers, or legal text.
Copy must match the mockup word-for-word, except for these owner-requested changes:

- **"by WaryMind" byline.** SupremeHost and LeakWatch carry it; **WaryMind IR does not** (the
  name already says WaryMind; the owner's explicit call). It appears in the product cards
  (`ProductCard.astro`, `showBy = !/warymind/i.test(name)`: a block of small tracked caps under
  the name), in those two dashboards' sidebar logos and in their hero slide alt texts. Plain
  names are still used in the nav and footer product lists and in the hero tour tabs (which
  also name the slide panels, via `aria-labelledby`).
- **Mock dashboards are illustration, not claims.** Their numbers, hosts and events are
  fictional and follow the fake-data rules in **Mock dashboards** below. Never reuse them as
  product facts in page copy.

## Motion conventions

- Scroll reveal is global: add `data-reveal` (or `data-reveal="fade" | "scale"`) to elements;
  wrap siblings in `data-reveal-group` to stagger them. Don't write your own reveal code.
- Component-level motion: CSS for ambient loops (glow, float, shimmer), Motion for interaction
  (hover/press/pointer). Everything must respect `prefers-reduced-motion: reduce`
  (disable loops/parallax; content stays visible).
- Canvas/RAF work must pause when offscreen (IntersectionObserver) and when the tab is hidden.

## Section ids (anchors used by nav)

`#site-header`, `#top` (hero), `#products` (cards have ids `warymind-ir`, `supremehost`,
`leakwatch`), `#approach`, `#why`, `#contact` (CTA band), `#site-footer`.

## Hero (`#top`)

- **Left / top:** the eyebrow, h1, lead and both CTAs, then the 4-item features row. These
  match the mockup and do not change.
- **Right / below the copy on narrow screens:** `.hero-stage` > `<HeroShowcase />`. A
  brushed-titanium device, tilted in 3D, stands in a dark mountain lake. It shows the three
  product dashboards in turn, with tour controls under it. The hero has no hexagon-W and no
  particle wave. Why and Footer keep their particle waves.
- **References.** `design/reference/hero-mountains.webp` gives the scene: dark jagged rock and
  a lake, lit from the device. A SupremeHost product-page hero (not on disk) gave the device
  idea: a thick rounded bezel, rotated in perspective, rim-lit, with a dashboard inside. Both
  references are orange. Here every light is cool: `glow` `rgb(198 210 228 / a)`, white
  speculars, silver. The frame and its glows are platinum for every product. Product accents
  appear only inside the screen (a faint inner tint) and in the tour controls.
- **Accessibility.** `.hero-stage` is NOT `aria-hidden`, because it holds the controls. Only
  the decorative layers inside the showcase are.

## Shared component contracts

**`<Logo markHeight={32} wordmark tone="light" />`** — exists (`src/components/Logo.astro`):
one inline SVG, hexagon mark in the platinum metal gradient (#FFFFFF → #D5DAE1 → #9AA1AB) +
WARYMIND wordmark artwork (Cloud on dark). **Light grounds (owner's choice): `tone="dark"` =
gunmetal mark (#5A616C → #3A3F48 → #1C2027, the dark member of the metal family) + Deep Navy
wordmark** — platinum is never used on white (1.3:1); the small cuts on light are flat Deep Navy.
`public/logo.svg` (JSON-LD) is this light version; `IrLogo tone="dark"` follows the same rule.
On light grounds the Signal accent needs its dark steps: `#0E7570` for text/links (5.5:1 on
white), `#0F978F` for icons (3.6:1); `signal-400` is too light there (1.75:1).
Lockup width = 4.7258 × markHeight;
keep markHeight ≥ 30 (brand minimum 140 px wide) and 0.3 × markHeight clear space.
`wordmark={false}` gives the mark alone; below 32 px wide it switches to the pixel-fitted
24/16 px cuts in flat platinum #DFE3E9. Assets are generated by `design/tools/build_logo.py` +
`design/tools/build_icons.mjs`; never hand-edit `public/logo*.svg`, icons or `logo-geometry.ts`.

**`<HeroShowcase />`** (`src/components/HeroShowcase.astro` + `src/scripts/hero-showcase.ts`)
— used once, inside `Hero.astro`'s `.hero-stage`.

- **Box.** `.sc` is the device's OUTER box and the size container
  (`container-type: inline-size`). Everything inside is sized in `cqw` or % of it. `--dev-w`
  sets the width:
  - below 40rem: 100% of the column;
  - from 40rem: `min(100%, 34rem)`, centred;
  - from 64rem: `clamp(25rem, 48.08vw - 5.77rem, 37.5rem)`, flush right, overhanging the
    content column by `clamp(1.5rem, 1.5rem + (100vw - 64rem) * 0.1, 4.5rem)`.
- **Layers, bottom to top**, all decorative ones `aria-hidden`:
  - `.sc-halo`: a cool ambient ellipse that breathes over 7 s. It is static under reduced
    motion and paused offscreen.
  - `.sc-back`: far ranges and haze, from 40rem only (below that a blank GIF stands in, so the
    file is not fetched).
  - `.sc-scene::before`: the device's cool rim glow and contact shadow, on a box with the same
    size (`100cqw` × `64.675cqw`) and pose as the device, painted just under it.
  - `.sc-device`: the titanium frame, CSS only. It has a uniform 2.9% bezel around an exact
    16:10 screen, concentric radii (`5.6cqw` outer), inset chamfers, a specular ring and a
    camera dot. **No outset `box-shadow` on `.sc-device`, not even 14 px** (and none on its
    `::before`/`::after`): it enlarges the 3D layer, and Chrome then rasterizes the layer,
    screenshot included, below device scale, so the dashboard is blurry on HiDPI screens
    (1440@2, 430@3). Outer light goes on `.sc-scene::before`; if the bezel or the screen
    aspect changes, update its `64.675cqw` height.
  - `.sc-front`: the rock band in front of the device.
  - `.sc-glint`: the band's twin box (same `--band-w/-l/-t/-ar` custom properties as the band
    `<img>`), masked by the band's own luminance (`mask-mode: luminance`, the URL being the
    band's `currentSrc`, set by the script once it has loaded). A cool light band crosses the
    rocks every 13 s; the device cutout has alpha 0, so the device never catches it.
  - `.sc-contact`: a static contact light on the water.
  - `.sc-mist`: two `repeat-x` gradient layers of low lake mist, each drifting exactly one
    period per loop (44 s and 80 s), faded at all four edges.
- **Motion.** Only under `prefers-reduced-motion: no-preference`; halo, mist and glint pause
  with `.sc[data-offscreen]` (offscreen or hidden tab). On every product change the incoming
  slide settles from `scale: 1.035` + `translate: 1.6cqw` to none over 1.1 s while it fades up,
  and one glass sheen (`.sc-slide::before`) crosses it. **Never animate `.sc-device`,
  `.sc-front` or a screenshot `<img>` at rest**: the band is a cutout baked to the pose, and a
  transform left on anything in the 3D layer costs the dashboard its HiDPI sharpness. The
  only device motion is the 1.1 s `sc-rise` entrance.
- **Pose.** Two poses, both with the perspective in `cqw`, so the projected shape is the same
  at every width:
  - A, from 40rem: `perspective(266.67cqw) rotateY(-20deg) rotateX(8deg) rotateZ(-3deg)`;
  - B, below 40rem, lighter so phones can read the dashboard:
    `perspective(266.67cqw) rotateY(-13deg) rotateX(6deg) rotateZ(-2deg)`.
- **Baked to the pose.** The mountain WebPs are cut out exactly where the device stands and
  are placed in % of the box:
  - desktop band: 260% wide, left −86%, top 3.4%;
  - back layer: 260% wide, left −20%, top 3.4%;
  - mobile band: 124% wide, left −12%, top 46%.

  So: no pointer tilt, no float, and no change to the pose, bezel, screen aspect or any band's
  width/left/top without re-measuring and re-rendering (`design/tools/generators/terrain/`).

- **Screens.** Each slide is a plain `role="tabpanel"` (no `aria-roledescription`, as the APG
  tabbed carousel requires), labelled by its tab through `aria-labelledby`. It holds one
  `<img>` (`width=960 height=600`, srcset `<id>-960.webp 960w, <id>.webp 1920w`,
  `object-fit: cover`) with its own descriptive alt text. Inactive slides are `aria-hidden`
  and `inert`. The first image is eager (default priority). Slides 2-3 ship with a blank GIF
  `src` plus `data-src`/`data-srcset` and are hydrated by the script on window `load` (or just
  before the first slide change), so they never share bandwidth with the LCP image. The per-product tint is an inner `inset 0 0 40px` at 0.10
  alpha (SupremeHost `rgb(31 158 255)`, LeakWatch `rgb(139 92 246)`, IR none). The glass
  sheen adds at most +0.085 white, so the dashboard text keeps its contrast.
- **Controls** (`.sc-controls`, a glass pill): the pause/play button comes first, then a
  `role="tablist"` of three product tabs with a roving tabindex and ←/→/Home/End keys. Each
  tab has an accent dot (brand-300 / host-400 / leak-400) and a 2 px progress bar. The pill
  comes first in the DOM but sits under the device (flex `order`). It is never inside an
  `aria-hidden` subtree. It stays hidden, with its space kept, until the script sets
  `data-ready`, and it stays hidden without scripting. Below 30rem it is compact (no dots,
  smaller padding) so it fits the 288 px column at 320. The selected tab keeps a full accent
  underline whenever the tour is stopped. Under `forced-colors: active` it is a `Highlight`
  pill with `HighlightText` label, dot and bar, and a `CanvasText` focus ring. Arrow/Home/End
  with a modifier (Alt, Ctrl, Meta, Shift) are left to the browser.
- **Behaviour** (APG tabbed carousel):
  - Timing: 6 s per product (`--sc-interval`) and a 700 ms crossfade (`--sc-fade`). The slide
    advances on the active progress fill's `animationend`, so the bar and the rotation cannot
    drift apart.
  - Holds: hovering, being offscreen and a hidden tab pause the tour (the progress bar pauses
    with it), and it resumes when the hold ends. A run that still ends during a hold advances
    as soon as the hold ends. The bar's animation is set with longhands: the `animation`
    shorthand would reset `animation-play-state` and the holds would stop pausing it.
  - Stops: picking a product (click or keys), pressing pause, or keyboard focus entering the
    carousel (APG) stops it until Play. After Play, moving focus inside the carousel does not
    stop it again; pointer focus and a window refocus never count as entry.
  - Live region: `aria-live` is off while the tour rotates and polite otherwise.
  - Reduced motion: no autoplay and instant swaps. The picker and Play still work.
  - State lives in data attributes on `[data-showcase]`: `data-auto` on/off, `data-hold`,
    `data-offscreen`, `data-ready`.
  - There are no `style=` attributes and no inline scripts (CSP).
- **LCP.** The LCP element is the front mountain band at every width. Its `<img>` carries
  `fetchpriority="high"` (it applies to whichever `<source>` is picked); the back layer is
  `fetchpriority="low"`; the first screenshot is eager. Nothing in the hero is opacity-gated:
  the device's entrance is a translate-only rise. Trade-off: on slow links the first
  screenshot finishes after the band (measured at 150 ms RTT / 1.6 Mbps / CPU 4x: LCP 1440@2
  4.9 s → 3.2 s, 375@3 3.0 s → 2.0 s).
- **Cache-busting.** `/images/*` is cached for 7 days (`public/_headers`). Every screen and
  mountain URL in `HeroShowcase.astro` goes through `v()`, which appends `?v=<hash>` (the
  first 8 hex digits of the file's sha1) at build time, so a file written over the same name
  reaches returning visitors on the next deploy.
- **Screenshot contract:** `public/images/screens/<id>.webp` (1920×1200) and
  `public/images/screens/<id>-960.webp` (960×600), where `<id>` is `warymind-ir`,
  `supremehost` or `leakwatch`. A 16:10 WebP at exactly those pixel sizes, written over BOTH
  files, replaces a mock with no markup, CSS or layout change. The srcset `960w`/`1920w`
  descriptors assume those sizes. The only edit is that slide's alt string (`ALT` in
  `HeroShowcase.astro`), and only if the real screen shows different content.
  The front rock covers part of the screen's lower corners. Keep text and controls out of the
  **keep-out zone** in `design/tools/generators/screens/README.md` (conservative short form,
  in 960×600 px: x ≥ 900 below y 480, x ≥ 840 below y 530, x ≥ 815 below y 580, and x ≤ 74
  below y 550).
  The mocks are checked against it on every render; a real screenshot is not, so pad or crop
  it so nothing important lands there.

**Mock dashboards** (`design/tools/generators/screens/`, see its `README.md`) — `<id>.html`
pages, 960×600 CSS px, rendered at DPR 2 by `render.mjs` into the screenshot files above.
`shell.css` fixes the chrome geometry (sidebar 180, topbar 52, content rows 84/220/188,
padding 16, gap 12, 12 columns) so the three images line up when they crossfade. The render
fails if a page overrides it.

- **Accent.** It comes only from `<body data-accent="brand|host|leak">` through `--acc*`.
  Never hard-code a product hex.
- **Palette.** No amber, orange, yellow or brown, and the render fails on warm pixels in the
  decoded WebP. The status colours are all cool:
  - teal `--ok` for positive and healthy;
  - rose `--crit` / `--high`, reserved for critical and high severity and for bad deltas;
  - indigo `--med` for medium;
  - slate `--low` for low and info.

  A new colour must keep B > G by at least 35, or R < G.

- **Sidebar logo.** It reads "<Product> by WaryMind" on SupremeHost and LeakWatch; WaryMind IR
  shows its name alone.
- **Fake data only:**
  - IPs from 192.0.2.x, 198.51.100.x or 203.0.113.x;
  - `example.com`, `example.net` and `example.org` domains;
  - hosts like `web-01`;
  - no real company, person, CVE or benchmark names;
  - numbers that add up.

**Hero mountains** (`design/tools/generators/terrain/`, see its `README.md`) — WebPs with
alpha, rendered OFFLINE by a seeded, deterministic WebGL2 ray-marcher in headless Chromium.
No WebGL runs on the site. The scene is device-relative: `presets.json` holds the live
frame's corners in each band's uv, measured by `measure.mjs`. Colour is clamped cool before
encoding (R ≤ B·(1−coolK) − cool, G ≤ B·(1−coolK/2)), and every shipped file is decoded and
audited for R > B pixels. Sizes, qualities and sha256 are in `renders.json`.

**`<LiquidW class="..." />`** (`src/components/LiquidW.astro`) — **unused, kept.** It was the
hero mark until the showcase replaced it. Do not delete it. It is unmounted, kept for reuse
(a brand moment, the 404 page, OG art). It draws the hexagon-W as a brushed-platinum bevelled
slab, computed at build time from `design/reference/brand-kit/svg/mark.svg`; the component is
the single source of truth. Its aspect is 200 × 173.21, and the halo, bloom, floor and
reflection bleed outside the box. It is `aria-hidden` and owns its glow/float CSS and a
fine-pointer tilt, which is off under reduced motion.

**`<ParticleWave variant="why" | "footer" class="..." />`**
(`src/components/ParticleWave.astro` + `src/scripts/particle-wave.ts`) — a `<canvas>` absolutely
filling its positioned parent (`absolute inset-0`), `aria-hidden`, pointer-events none.
Dotted perspective wave like the mockup, in platinum/cool-white dots (why: left half of the Why
card; footer: bottom-right corner glow). A `hero` variant still exists in the code (and is the
prop's default) but is no longer mounted anywhere.

**Product visuals** — `public/images/products/{warymind-ir,supremehost,leakwatch}.svg`,
viewBox `0 0 480 320`, transparent background, the object sits right-aligned and may bleed.
They are used by the product cards; the hero uses the screenshots above.

## Verification (required — evidence, not opinion)

- Dev server: `http://localhost:4321/` (already running; don't start another).
- Screenshot helper: `node design/tools/shot.mjs --url http://localhost:4321/ --out design/shots/<name>.png --width 1024 [--height 900] [--selector "#products"] [--full] [--scale 2] [--console] [--reduced-motion]`.
  It also accepts a local file path for `--url` (e.g. an SVG or a lab HTML file).
- Compare your output with `design/reference/mockup.webp` (the full 1024px design; zoom into the
  matching region) and `design/reference/brand-kit/svg/` for the logo. Any
  `design/reference/crop-*.png` you see locally are untracked derived crops, not part of the repo.
- Also check 375px (mobile) and 1440px widths, and `--console` for errors.
- Hero showcase:
  - `node design/tools/qa/hero.mjs http://localhost:4321` checks carousel behaviour and a11y
    state, with and without reduced motion, and the HiDPI raster check: at 1440@2 and 430@3
    the tilted screen must be at least 0.65× as sharp (mean |Laplacian|) as the same screen
    flat. DPR-1 shots never show that blur.
  - Add `--shots` (or `--only-shots`) for deterministic shots, written to
    `design/shots/<prefix>-*.png` (`--prefix`, default `impl`) at `--dpr` (default 2), plus a
    430@3 phone shot. A tab click stops the tour, and every ambient animation in the
    showcase (halo, mist, glint) is paused at a fixed time so shots are reproducible.
  - `--lcp` prints LCP entries.
  - `node design/tools/generators/terrain/probe.mjs [--widths 375,1440]` prints how much of
    the screen the rock covers (the target is 3% or less; the probe reports it but does not
    enforce it). It fails if terrain shows (a delta of 8 or more) within 32 px of the copy or
    inside a features item.
- Another agent's component may briefly be mid-edit; if the page errors because of a file you
  don't own, wait ~20 s and retry rather than touching it.
- Run `npx astro check` scoped mentally to your files; fix any errors you introduced.
