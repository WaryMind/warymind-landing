<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="public/logo-white.svg">
    <img src="public/logo.svg" alt="WaryMind" width="300">
  </picture>
</p>

# WaryMind — corporate website

Source of [warymind.com](https://warymind.com): a static, fast, SEO-friendly site for WaryMind, an
AI-native cybersecurity company, and its products WaryMind IR, SupremeHost and LeakWatch.

**Stack:** [Astro 7](https://astro.build) (static output) · TypeScript (strict) · Tailwind CSS v4 ·
CSS + [Motion](https://motion.dev) · Lucide icons · hosted as a Cloudflare Worker (static assets).

## Quick start

Requires Node `>= 22.23.4` (`.node-version` → 24).

```bash
npm install
npm run dev        # http://localhost:4321
npm run build      # astro check + static build → dist/
npm run preview    # serve dist/ locally
```

## Project layout

```
src/
  config/site.ts         all copy: site info, navigation, products, contacts — edit here
  pages/                 home, products/[id], about, contact, security, privacy, terms, 404,
                         .well-known/security.txt (generated at build time)
  components/            Navbar, Hero, HeroShowcase, Products, ProductCard, Footer, Logo, IrLogo, …
  layouts/               BaseLayout (head, SEO, Open Graph, JSON-LD), DocLayout (policy pages)
  styles/global.css      design tokens (colours, radii, shadows, easing)
public/                  logos, icons, product art, dashboard screenshots, _headers, _redirects
design/                  BRIEF.md (design rules), brand kit, generators, QA scripts, exported assets
docs/                    readme-uz.md — the full guide in Uzbek
```

## Deployment

The site is a code-less Cloudflare Worker, `warymind-landing`, serving `dist/` (`wrangler.toml` →
`[assets]`). It is connected to this repository through Workers Builds: every push to `main`
runs `npm run build` and `npx wrangler deploy` and goes live on warymind.com.

Manual deploy: `npm run build && npx wrangler deploy`.

## Security

- `public/_headers`: strict CSP (no inline scripts), HSTS, `X-Frame-Options: DENY`, cache rules.
  Update the CSP before adding any third-party resource.
- Vulnerability reports: [warymind.com/security](https://warymind.com/security) or
  security@warymind.com (see also [`security.txt`](https://warymind.com/.well-known/security.txt)).

## Brand assets

Designers: start with [design/DESIGN.md](design/DESIGN.md) and the brand kit in
[design/brand-kit/](design/brand-kit/), which holds the logos, swatches, fonts and a brand sheet.

| What | Where | Regenerate with |
| --- | --- | --- |
| Brand kit (logos SVG + PNG, swatches, fonts, brand sheet) | `design/brand-kit/` | `build_brand_kit.py` |
| Logo SVGs, favicons, logo geometry | `public/`, `src/lib/logo-geometry.ts` | `design/tools/build_logo.py`, `build_icons.mjs` |
| WaryMind IR / LeakWatch logos | `src/lib/ir-logo-geometry.ts`, `public/images/products/` | `build_ir_logo.py`, `build_leakwatch_logo.py` |
| Social avatars, LinkedIn cover, GitHub and YouTube banners | `design/exports/social/` | `build_social_avatars.py`, `build_social_covers.py` |

All generators live in `design/tools/`. The Python ones run in a local venv:
`python3 -m venv .venv && .venv/bin/pip install -r design/tools/requirements.txt`.

## Further reading

- [docs/readme-uz.md](docs/readme-uz.md) — full guide (Uzbek): hero, replacing dashboard
  screenshots, keep-out zones, QA scripts.
- [design/DESIGN.md](design/DESIGN.md) — brand guide for designers (posters, banners, print).
- [design/BRIEF.md](design/BRIEF.md) — design system and rules for contributors.
- `design/tools/generators/*/README.md` — mock dashboards and hero terrain renders.

© 2026 WaryMind, Inc. All rights reserved.
