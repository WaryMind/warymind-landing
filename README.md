# WaryMind — corporate website

Security intelligence for modern infrastructure. Statik, tez va SEO-friendly landing sayt.

| Qatlam     | Texnologiya                                          |
| ---------- | ---------------------------------------------------- |
| Framework  | [Astro 7](https://astro.build) (static output)       |
| Til        | TypeScript (strict)                                  |
| Styling    | Tailwind CSS v4 (`src/styles/global.css` → `@theme`) |
| Animatsiya | CSS + [Motion](https://motion.dev) (vanilla API)     |
| Ikonlar    | Lucide (`@lucide/astro`), brend ikonlar simple-icons |
| Hosting    | Cloudflare Pages (+ Cloudflare DNS / security)       |

## Ishga tushirish

Node `>= 22.23.4` kerak (`.node-version` → 24).

```bash
npm install
npm run dev        # http://localhost:4321
npm run build      # astro check + static build → dist/
npm run preview    # dist/ ni lokal ko'rish
```

## Struktura

```
public/
  favicon.svg, favicon.ico, logo.svg, logo-white.svg, logo-orange.svg, logo-mark.svg
  logo-mono.svg, logo-mark-mono.svg       ← bir rangli brend-kit variantlari (saytda ishlatilmaydi)
  apple-touch-icon.png, og.png
  images/products/*.svg
  _headers, _redirects, robots.txt        ← Cloudflare Pages konfiguratsiyasi
src/
  config/site.ts        ← barcha matn, nav, mahsulotlar, kontakt (shu yerdan tahrirlang)
  layouts/BaseLayout.astro   ← <head>, SEO, OG, JSON-LD
  components/           ← Navbar, Hero, LiquidW, ParticleWave, Products, ProductCard,
                           Approach, WhyWaryMind, ContactCta, Footer, OverviewDialog, Logo
  scripts/              ← reveal.ts (Motion scroll-reveal), particle-wave.ts, ...
  styles/global.css     ← dizayn tokenlari (ranglar, radius, shadow, easing)
  lib/logo-geometry.ts  ← AUTO-GENERATED W geometriyasi
design/
  BRIEF.md              ← dizayn qoidalari va tokenlar (agentlar/dasturchilar uchun)
  reference/            ← mockup, logo va brand-guidelines manbalari
  exports/              ← saytda ishlatilmaydigan eksportlar (liquid-w.webp)
  tools/                ← logo generator (python), screenshot/probe (node), serve-dist
    generators/         ← mahsulot illyustratsiyalari va LiquidW generatorlari
    qa/                 ← CSP, regressiya, JS-failsafe, overlay tekshiruvlari
```

### Logoni qayta generatsiya qilish

`design/tools/logo_geometry.py` logo.webp dan W chiziqlarini o'lchaydi, `build_logo.py`
barcha SVG logolar va `src/lib/logo-geometry.ts` ni yaratadi:

```bash
pip install --user pillow fonttools brotli
python design/tools/logo_geometry.py --json design/tools/logo_geometry.json
python design/tools/build_logo.py
```

## Tekshiruv (QA)

Skriptlar Playwright'ni `design/tools/pw.mjs` orqali topadi: `PLAYWRIGHT_PATH`, lokal yoki
global npm (`npm i -g playwright && npx playwright install chromium`). Loyiha dependency emas.

```bash
npm run build
node design/tools/serve-dist.mjs --port 4400         # dist/ + _headers (CSP) + _redirects
node design/tools/qa/csp-check.mjs http://127.0.0.1:4400   # CSP buzilishlari, konsol xatolari
node design/tools/qa/jsfail.mjs http://127.0.0.1:4400      # JS yuklanmasa ham kontent ko'rinadimi
node design/tools/qa/regress.mjs http://127.0.0.1:4400     # 320–1920px: overlap, overflow, reveal
node design/tools/qa/overlays.mjs http://127.0.0.1:4400    # dialog / menyu / dropdown ochish-yopish
# skrinshot (npm run dev ishlab turgan bo'lsa):
node design/tools/shot.mjs --url http://127.0.0.1:4321/ --out design/shots/home.png --width 1024 --full
```

## Cloudflare Pages'ga deploy

**GitHub orqali (tavsiya):**

1. Repo'ni GitHub'ga push qiling.
2. Cloudflare dashboard → Workers & Pages → Create → Pages → Connect to Git.
3. Build settings: Framework preset **Astro**, build command `npm run build`,
   output directory `dist`. Node versiyasi `.node-version` dan olinadi.
4. Custom domain: `warymind.com` (Cloudflare DNS'da bo'lsa avtomatik SSL).

Har bir `main` push → production deploy, har bir PR → preview URL.

**CLI orqali (qo'lda):**

```bash
npm run build
npx wrangler pages deploy dist --project-name warymind
```

### Xavfsizlik headerlari

`public/_headers` — CSP (`script-src 'self'`, inline JS yo'q), HSTS, `X-Frame-Options: DENY`,
`Permissions-Policy`, `/_astro/*` uchun immutable cache. Yangi tashqi resurs (masalan,
analytics) qo'shilsa CSP'ni yangilang.

## Keyinchalik

- Contact form: Cloudflare Turnstile → Pages Function / Worker → email (hozircha `mailto:`).
- Research/blog: Astro content collections (`src/content/`).
- `site.ts` dagi `TODO(warymind)` joylari: ijtimoiy tarmoq havolalari, overview video.
  Kontakt email: `info@warymind.com` (`site.email`).
