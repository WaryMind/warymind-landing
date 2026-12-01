<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../public/logo-white.svg">
    <img src="../public/logo.svg" alt="WaryMind" width="300">
  </picture>
</p>

# WaryMind — corporate website

> To'liq o'zbekcha qo'llanma. Qisqa inglizcha versiya: [README.md](../README.md).

Security intelligence for modern infrastructure. Statik, tez va SEO-friendly landing sayt.

| Qatlam     | Texnologiya                                          |
| ---------- | ---------------------------------------------------- |
| Framework  | [Astro 7](https://astro.build) (static output)       |
| Til        | TypeScript (strict)                                  |
| Styling    | Tailwind CSS v4 (`src/styles/global.css` → `@theme`) |
| Animatsiya | CSS + [Motion](https://motion.dev) (vanilla API)     |
| Ikonlar    | Lucide (`@lucide/astro`), brend ikonlar simple-icons |
| Hosting    | Cloudflare Workers static assets (+ DNS / security)  |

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
  logo.svg (oq fon), logo-white.svg (qora fon), logo-mono.svg, logo-mark*.svg
  favicon.svg, favicon.ico, apple-touch-icon.png, icon-192/512.png, og.png  ← generatsiya qilinadi
  images/products/*.svg                   ← mahsulot kartalari illyustratsiyalari
  images/screens/<id>.webp, <id>-960.webp ← hero: mahsulot dashboard skrinshotlari (hozircha mock)
  images/hero/mountains-*.webp            ← hero: tog'lar qatlamlari (oflayn render)
  _headers, _redirects, robots.txt        ← Cloudflare (Workers static assets) konfiguratsiyasi
src/
  config/site.ts        ← barcha matn, nav, mahsulotlar, kontakt (shu yerdan tahrirlang)
  layouts/BaseLayout.astro   ← <head>, SEO, OG, JSON-LD
  components/           ← Navbar, Hero, HeroShowcase, ParticleWave, Products, ProductCard,
                           Approach, WhyWaryMind, ContactCta, Footer, OverviewDialog, Logo
                           (LiquidW — hozir ishlatilmaydi, keyinchalik uchun saqlangan)
  scripts/              ← reveal.ts (Motion scroll-reveal), particle-wave.ts,
                           hero-showcase.ts (hero karuseli), ...
  styles/global.css     ← dizayn tokenlari (ranglar, radius, shadow, easing)
  lib/logo-geometry.ts  ← AUTO-GENERATED logo geometriyasi (build_logo.py)
design/
  BRIEF.md              ← dizayn qoidalari va tokenlar (agentlar/dasturchilar uchun)
  reference/            ← mockup.webp (layout); hero-mountains.webp (hero sahnasi namunasi);
                           brand-guidelines.webp — eski palitra, BEKOR QILINGAN (amaldagi: BRIEF.md → PLATINUM)
    brand-kit/          ← RASMIY logo: svg/ masterlar + BRAND.md (geometriya yakuniy)
  tools/                ← logo generator (python), screenshot/probe (node), serve-dist
    generators/         ← mahsulot illyustratsiyalari (gen_*.py), screens/ (mock dashboardlar),
                           terrain/ (hero tog'lari)
    qa/                 ← CSP, regressiya, JS-failsafe, overlay, hero karusel tekshiruvlari
```

### Hero

Chapda sarlavha, matn, tugmalar va 4 ta afzallik qatori turadi (mockup bo'yicha, o'zgarmagan).
O'ngda `HeroShowcase`: titan rangli qurilma (3D burilgan, faqat CSS) qorong'i tog'lar orasidagi
ko'lda turadi va uchta mahsulot dashboardini navbat bilan ko'rsatadi: har biri 6 s, almashish
700 ms. Qurilma ostida pauza/play tugmasi va mahsulot tablari bor. Kursor ustida turganda, hero
ekrandan chiqqanda yoki brauzer tabi yashirilganda aylanish to'xtab turadi va keyin davom etadi.
Mahsulot tanlansa, pauza bosilsa yoki klaviatura fokusi karuselga kirsa, Play bosilguncha
to'xtaydi. `prefers-reduced-motion`
da avtomatik aylanish yo'q. Yorug'lik faqat sovuq platina rangida (to'q sariq yo'q), ramka hamma
mahsulotda platina. SupremeHost va LeakWatch nomlari oxirida "by WaryMind" yozuvi bor
(kartalarda, dashboardlar yon panelida, slayd alt matnlarida); WaryMind IR'da yo'q, chunki nomning
o'zida WaryMind bor. Nav, footer va hero tablarida oddiy nom turibdi.

Harakat (faqat `prefers-reduced-motion: no-preference` da, sahna ekrandan chiqqanda yoki tab
yashirilganda to'xtaydi): ko'l ustida sekin suzib yuradigan tuman, qoyalar ustidan har 13 soniyada
o'tadigan sovuq yorug'lik (glint), mahsulot almashganda dashboardning yumshoq "joyiga o'tirishi"
va oynadan bitta yaltirash o'tishi. Qurilma va old qoya qatlami qimirlamaydi (qoya qurilma
pozasiga moslab kesilgan).

### Skrinshotlarni almashtirish

Hozirgi dashboardlar mock (to'qima ma'lumot). Haqiqiy skrinshot tayyor bo'lsa, markup, CSS
yoki layout o'zgartirilmaydi, faqat fayllar ustidan yoziladi (yagona istisno: rasm mazmuni
boshqacha bo'lsa, alt matn, pastga qarang):

| Fayl                                  | O'lcham     |
| ------------------------------------- | ----------- |
| `public/images/screens/<id>.webp`     | 1920 × 1200 |
| `public/images/screens/<id>-960.webp` | 960 × 600   |

`<id>`: `warymind-ir`, `supremehost`, `leakwatch`.

- **Ikkala faylni ham** almashtiring. Faqat bittasi almashsa, ekran zichligiga qarab (srcset)
  ba'zi foydalanuvchilar eski rasmni ko'radi.
- O'lcham aynan jadvaldagidek (nisbat **16:10**) bo'lsin va format haqiqiy WebP bo'lsin.
  Boshqa nisbat kesib olinadi (`object-fit: cover`); kichikroq `<id>.webp` esa retina
  ekranlarda xira ko'rinadi (srcset `960w` / `1920w` deb hisoblaydi). Mock'lar uchun hajm limiti 170 kB / 70 kB, real skrinshotga ham
  shunga yaqin hajm tavsiya qilinadi.
- Old plandagi tosh ekranning ikki pastki burchagini qisman yopadi (960 × 600 rasm
  koordinatalarida, zaxira bilan):
  - o'ng burchak: y ≥ 480 da x ≥ 900, y ≥ 530 da x ≥ 840, y ≥ 580 da x ≥ 815;
  - chap burchak: y ≥ 550 da x ≤ 74.

  Muhim ma'lumotni (matn, tugma) u yerga qo'ymang. Aniq jadval:
  `design/tools/generators/screens/README.md` → "Keep-out zone". Mock'lar render paytida shu
  zonaga tekshiriladi, real skrinshot esa tekshirilmaydi.

- Rasm mazmuni o'zgarsa, alt matnni ham yangilang: `src/components/HeroShowcase.astro` → `ALT`.
- `/images/*` brauzerda 7 kun keshlanadi (`public/_headers`, `max-age=604800`), lekin
  `HeroShowcase.astro` build paytida har bir rasm manziliga fayl mazmunidan hisoblangan
  `?v=<hash>` qo'shadi. Shuning uchun fayl o'sha nom bilan almashtirilsa ham, keyingi
  deploy'dan so'ng avval kirgan foydalanuvchilar ham yangi rasmni ko'radi; fayl nomini
  o'zgartirish shart emas.
- Real skrinshot qo'yilgandan keyin `screens/render.mjs` ni **o'sha id uchun ham, `all` bilan
  ham ishga tushirmang**: u faylni yana mock bilan qayta yozadi.

Mock dashboardlarni va tog'larni qayta render qilish (`npm install` qilingan bo'lishi va
Playwright o'rnatilgan bo'lishi kerak, pastdagi QA bo'limiga qarang):

```bash
# mock dashboardlar: design/tools/generators/screens/<id>.html → public/images/screens/
node design/tools/generators/screens/render.mjs all            # yoki warymind-ir | supremehost | leakwatch
# all: supremehost va leakwatch'ni o'tkazib yuboradi (ular haqiqiy skrinshotlar); nomi bilan berilsa mock qaytadi
# tekshiruv o'tmasa (exit 1) public fayllar yozilmaydi; --force baribir yozadi;
# --dry-run faqat tekshiradi va preview yozadi, public fayllarga tegmaydi

# tog'lar: design/tools/generators/terrain/ → public/images/hero/ (har biri bir necha daqiqa)
node design/tools/generators/terrain/render.mjs --preset desktop --final   # mountains-3120 + 1560
node design/tools/generators/terrain/render.mjs --preset mobile  --final   # mountains-mobile
node design/tools/generators/terrain/render.mjs --preset back    --final   # mountains-back
node design/tools/generators/terrain/render.mjs --preset mobile  --verify  # qayta render, sha256 bir xilmi
```

Tog' rasmlari qurilmaning aniq pozasiga moslab kesilgan. Qurilma burchagi, ramka o'lchami yoki
qatlam joylashuvi o'zgarsa, avval `measure.mjs`, keyin `presets.json`, keyin qayta render
qilinadi. Batafsil: `design/tools/generators/terrain/README.md` va
`design/tools/generators/screens/README.md`.

### Logo

Rasmiy logo — `design/reference/brand-kit/svg/` dagi hexagon-W belgisi va maxsus chizilgan
WARYMIND yozuvi (shrift emas, vektor). Geometriya o'zgarmaydi; ranglar loyiha palitrasida:
qora fonda belgi platina metall gradient `#FFFFFF → #D5DAE1 → #9AA1AB` (32px dan kichikda tekis
`#DFE3E9`) + yozuv `#F3F4F6`; oq fonda belgi gunmetal `#5A616C → #3A3F48 → #1C2027` + yozuv
`#0B1220`. Saytda `<Logo />` komponenti ishlatiladi (`src/components/Logo.astro`).

```bash
python design/tools/build_logo.py            # public/logo*.svg, favicon.svg, src/lib/logo-geometry.ts
node design/tools/build_icons.mjs            # apple-touch-icon, icon-192/512, favicon.ico, og.png
python3 design/tools/build_social_avatars.py # design/exports/social/ — LinkedIn, GitHub va boshqa avatarlar
python3 design/tools/build_social_covers.py  # LinkedIn cover + GitHub org banner (design/exports/social/)
```

Ijtimoiy tarmoq avatarlari (`design/exports/social/`): `warymind-avatar-dark-*.png` (asosiy:
navy fon + platina belgi) va `warymind-avatar-light-*.png` (oq fon + gunmetal belgi), 1024 / 512 /
400 px. Belgi doira ichida xavfsiz joylashgan — dumaloq va yumaloq-burchakli qirqishda ham kesilmaydi.
LinkedIn cover: `warymind-linkedin-cover.png` (2256×382 = 1128×191 @2x; yuklash uchun shu) — matn
LinkedIn logosi tushadigan chap-past burchakdan va mobil qirqiladigan chetlardan tashqarida
(`linkedin-cover-preview.png` — faqat tekshiruv uchun). GitHub organizatsiya banneri:
`warymind-github-banner.png` (2560×640 = 1280×320 @2x) — `WaryMind/.github` → `profile/README.md`
boshiga qo'yiladi (GitHub'da organizatsiyaning alohida cover maydoni yo'q).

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
node design/tools/qa/hero.mjs http://127.0.0.1:4400        # hero karuseli: avto-aylanish, pauza, klaviatura, a11y, HiDPI aniqlik
# skrinshot (npm run dev ishlab turgan bo'lsa):
node design/tools/shot.mjs --url http://localhost:4321/ --out design/shots/home.png --width 1024 --full
# hero tog'lari: ekranni qancha yopadi, matn va afzalliklar qatoriga tegmaydimi (dev server)
node design/tools/generators/terrain/probe.mjs --widths 375,768,1024,1440,1920
```

## Cloudflare'ga deploy

Sayt — kodsiz Cloudflare **Worker** `warymind-landing`, faqat `dist/` dagi statik fayllarni beradi
(`wrangler.toml` → `[assets]`). `dist/_headers` va `dist/_redirects` Workers static assets'da
ham ishlaydi.

**GitHub orqali (Workers Builds, ulangan):**

1. Cloudflare dashboard → Workers & Pages → Create → Import a repository → `WaryMind/warymind-landing`.
2. Build command `npm run build`, deploy command `npx wrangler deploy`. Node versiyasi `.node-version` dan.
3. Worker nomi `wrangler.toml` dagi `name` bilan bir xil bo'lishi shart (`warymind-landing`).
4. Custom domain: Worker → Settings → Domains & Routes → `warymind.com` (zona shu akkauntda → DNS va SSL avtomatik).

Har bir `main` push → production deploy.

**CLI orqali (qo'lda):**

```bash
npm run build
npx wrangler deploy
```

### Xavfsizlik headerlari

`public/_headers` — CSP (`script-src 'self'`, inline JS yo'q), HSTS, `X-Frame-Options: DENY`,
`Permissions-Policy`, `/_astro/*` uchun immutable cache, `/images/*` uchun 7 kunlik cache.
Yangi tashqi resurs (masalan,
analytics) qo'shilsa CSP'ni yangilang.

## Keyinchalik

- Hero: mock dashboardlar o'rniga haqiqiy mahsulot skrinshotlari ("Skrinshotlarni
  almashtirish" bo'limiga qarang).
- Contact form: Cloudflare Turnstile → Pages Function / Worker → email (hozircha `mailto:`).
- Research/blog: Astro content collections (`src/content/`).
- `site.ts` dagi `TODO(warymind)` joylari: ijtimoiy tarmoq havolalari, overview video.
  Kontakt email: `info@warymind.com` (`site.email`).
