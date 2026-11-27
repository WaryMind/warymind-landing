# WaryMind landing — build brief (shared by every agent)

Goal: rebuild `design/reference/mockup.webp` (1024×1536) as a **premium, production-quality**
Astro landing page. Match the mockup closely, then make it better: crisp vector art, tasteful
motion, fully responsive, accessible.

## Stack (fixed — do not add dependencies, do not run `npm install`)

Astro 7 (static) · TypeScript (strict) · Tailwind CSS v4 (via `@tailwindcss/vite`, tokens in
`src/styles/global.css` `@theme`) · Motion (`import { animate, inView, scroll, hover } from "motion"`,
vanilla API inside Astro `<script>` blocks — **no React**) · Lucide icons (`@lucide/astro`, e.g.
`import Shield from "@lucide/astro/icons/shield"`) · `simple-icons` (devDep) for brand glyphs
(`import { siGithub, siX, siYoutube } from "simple-icons"` → `.path`, 24×24 viewBox; LinkedIn is NOT
in simple-icons — hand-draw it) · Font: Plus Jakarta Sans Variable (already loaded).

Hosting: Cloudflare Pages, strict CSP → **no inline `<script>` with code** (Astro-processed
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

- Official palette: `design/reference/brand-guidelines.webp`: WaryMind Orange #FF6A00, Amber
  #FFA726, Deep Navy #0B1220, Slate #475569, Cloud #F3F4F6. It **overrides the mockup's colours**.
  The earlier mockup-sampled values (old orange primary, gold, ember, background and fg) are
  retired. Use only the tokens below, never colours picked from the mockup.
- Background `bg-ink-950` (#060a13). Card base `bg-ink-900` (#0a101c). Brand Deep Navy = `ink-850`
  / `navy` (#0B1220). Hairlines `border-line` (white/8%).
- Text `text-fg` (#F3F4F6, brand Cloud), `text-fg-soft`, `text-fg-muted` (#a1aab6), `text-fg-subtle`.
- Brand orange `brand-50…950`, primary `brand-500` = WaryMind Orange #FF6A00, `brand-300` = Amber
  #FFA726 (also `amber`), `gold` #FFC24D (warm highlight for glass and glows), `ember` #E04C00
  (shaded fold of the mark). Brand Slate #475569 = `slate` for neutral UI where needed.
- Use the token classes and `var(--color-*)`. Write a `var()` fallback only as the current token
  value, or leave it out. Keep raw hex/rgb for glow and gradient art only, and take it from the
  brand palette (e.g. `rgb(255 106 0 / …)` = brand-500, `rgb(255 167 38 / …)` = brand-300).
- Tailwind v4 emits a theme variable on `:root` only when a scanned source file references it (a
  utility class or a `var(--color-…)`), so an unused token reads as empty in `getComputedStyle`.
  That is expected; referencing it is enough to make it appear.
- SupremeHost accent `host-300…900` (cyan/blue). LeakWatch accent `leak-300…900` (violet).
- Ready-made classes: `.container-site` (main column, ~912px wide at 1024 viewport, 1200 max),
  `.container-wide` (Why/CTA cards, ~974px at 1024), `.eyebrow` (orange dash + tracked caps),
  `.text-gradient-brand`, `.h-display`, `.h-section`, `.btn .btn-primary .btn-ghost .btn-sm .btn-arrow`,
  `.card-surface`, `.tag`. Radii `rounded-card` (20px) / `rounded-tile` / `rounded-btn`.
- Easing `ease-out-expo`, CSS animations `animate-float`, `animate-glow`.

## Content & config

Read copy, nav, products and links from `src/config/site.ts` (`site`, `products`, `nav`,
`footerColumns`, `contactHref`). Do not invent new claims, stats, customers, or legal text.
Copy must match the mockup word-for-word.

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

## Shared component contracts

**`<Logo markHeight={28} wordmark />`** — exists (`src/components/Logo.astro`).

**`<LiquidW class="..." />`** (`src/components/LiquidW.astro`) — the glowing liquid-glass W from
the hero. Fills its container's width, keeps aspect ratio (≈ 2.3757:1 plus glow bleed that may
overflow), `aria-hidden`. Owns its own glow/float CSS and optional pointer tilt.

**`<ParticleWave variant="hero" | "why" | "footer" class="..." />`**
(`src/components/ParticleWave.astro` + `src/scripts/particle-wave.ts`) — a `<canvas>` absolutely
filling its positioned parent (`absolute inset-0`), `aria-hidden`, pointer-events none.
Orange dotted perspective wave like the mockup (hero: bottom-right under the W; why: left
half of the Why card; footer: bottom-right corner glow).

**Product visuals** — `public/images/products/{warymind-ir,supremehost,leakwatch}.svg`,
viewBox `0 0 480 320`, transparent background, the object sits right-aligned and may bleed.

## Verification (required — evidence, not opinion)

- Dev server: `http://127.0.0.1:4321/` (already running; don't start another).
- Screenshot helper: `node design/tools/shot.mjs --url http://127.0.0.1:4321/ --out design/shots/<name>.png --width 1024 [--height 900] [--selector "#products"] [--full] [--scale 2] [--console] [--reduced-motion]`.
  It also accepts a local file path for `--url` (e.g. an SVG or a lab HTML file).
- Compare your output with `design/reference/mockup.webp` (the full 1024px design; zoom into the
  matching region) and `design/reference/brand-guidelines.webp` for brand marks. Any
  `design/reference/crop-*.png` you see locally are untracked derived crops, not part of the repo.
- Also check 375px (mobile) and 1440px widths, and `--console` for errors.
- Another agent's component may briefly be mid-edit; if the page errors because of a file you
  don't own, wait ~20 s and retry rather than touching it.
- Run `npx astro check` scoped mentally to your files; fix any errors you introduced.
