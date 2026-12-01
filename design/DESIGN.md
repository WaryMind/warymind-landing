# WaryMind design guide

For designers making posters, ad banners, decks, social posts and print. Everything here matches
the live site, warymind.com.

**Start here:**
- [`brand-kit/`](brand-kit/) holds every logo (SVG + PNG), the colour swatches and the font.
- [`brand-kit/brand-sheet.png`](brand-kit/brand-sheet.png) is the one-page overview.

When this guide and the old `reference/brand-kit/BRAND.md` disagree, **this guide wins** on colour
and type. The old kit's Halo Peach / Lacquer colours, system fonts and Inter are retired. Logo
geometry (shapes, proportions, clear space) still comes from that kit.

---

## 1. Brand at a glance

| | |
| --- | --- |
| Company | **WaryMind** (one word, capital W and M in running text) |
| Category | AI-Native Cybersecurity Company |
| Tagline | Security intelligence for modern infrastructure. |
| Products | **WaryMind IR**, **SupremeHost by WaryMind**, **LeakWatch by WaryMind** |
| Voice | Calm, declarative, precise. Short sentences. No hype words, no exclamation marks. |
| Look | Deep navy night, platinum metal, cool light. Premium and quiet, not "hacker green". |

---

## 2. Logo

The logo is the hexagon **W mark** plus the custom **WARYMIND** wordmark. The wordmark is drawn
artwork, **not a font**. Never retype "WARYMIND" in Plus Jakarta Sans or any other typeface. Always
place the file.

### Files: `brand-kit/logos/warymind/`

File names say which background the logo is for.

| Suffix | Colours | Use on |
| --- | --- | --- |
| `-on-dark` | platinum metal mark + Cloud name | navy / dark backgrounds, photos with a dark scrim (**primary**) |
| `-on-light` | gunmetal mark + Deep Navy name | white / light backgrounds |
| `-mono-navy` | one colour, Deep Navy | one-colour print on light stock, stamps |
| `-mono-white` | one colour, white | one-colour print on dark stock, embossing, video titles |

| Artwork | Files |
| --- | --- |
| Horizontal lockup (default) | `warymind-lockup-*.svg`, `png/warymind-lockup-*-{1024,4096}.png` |
| Stacked lockup (square-ish spaces) | `warymind-lockup-stacked-*.svg`, `png/warymind-lockup-stacked-*-1024h.png` |
| Mark alone | `warymind-mark-*.svg`, `png/warymind-mark-*-{512,2048}.png` |
| Small cuts, pixel-fitted for 16 / 24 px | `small/warymind-mark-{16,24}px-on-{dark,light}.svg` |
| App icon (navy plate) | `warymind-app-icon.svg`, `png/warymind-app-icon-512.png` |
| Social avatars | `exports/social/warymind-avatar-{dark,light}-{1024,512,400}.png` |

Use the SVG wherever the tool accepts it (Figma, Illustrator, InDesign, Affinity, Canva). Use the PNGs
(transparent) for Word, PowerPoint and Google Slides.

### Rules

- **Uppercase.** The logo always reads WARYMIND in capitals. Mixed case "WaryMind" appears only in
  running text.
- **Clear space:** at least 0.3 × the mark height on every side. Nothing enters that zone. The files
  are cropped to the artwork, so add the clear space yourself.
- **Minimum size:**
  - On screen: lockup 140 px wide, mark 32 px. Below 32 px, use the small cuts.
  - In print: lockup 35 mm wide, mark 8 mm. These print sizes are not yet proofed.
- **Proportions:** lockup width = 4.7258 × its height. Never stretch or squash it.
- **Colour:** platinum is for dark grounds only. On white it looks washed out, so use the
  `-on-light` file there.
- **Don't:**
  - recolour the mark in Signal aqua or product colours;
  - add shadows, glows or outlines;
  - rotate it;
  - put it on a busy photo without a dark scrim;
  - rebuild the wordmark from a font.

---

## 3. Colour

All values are sRGB hex, the same tokens as `src/styles/global.css`. Swatch files are in
`brand-kit/colors/`:

| File | For |
| --- | --- |
| `palette.ase` | Illustrator, Photoshop, InDesign (Swatches → Import) |
| `palette.gpl` | GIMP, Inkscape, Krita |
| `palette.css` | web |
| `palette.json` | everything else |

### Grounds (dark navy family)

| Token | Hex | Use |
| --- | --- | --- |
| ink-950 | `#060A13` | Deepest background, gradient end |
| navy (Deep Navy) | `#0B1220` | **Main background** |
| ink-800 | `#121B2C` | Cards, panels, gradient start |

Standard background: vertical gradient `#121B2C` → `#060A13`, or flat `#0B1220`.

### Text on dark

| Token | Hex | Use |
| --- | --- | --- |
| cloud | `#F3F4F6` | Headlines, wordmark |
| fg-soft | `#D5DAE1` | Body copy |
| fg-muted | `#A1AAB6` | Captions, bylines, second clause of two-tone headlines |

### Metals (logo and premium accents)

| Name | Values | Use |
| --- | --- | --- |
| Platinum metal gradient | `#FFFFFF` 0% → `#D5DAE1` 55% → `#9AA1AB` 100% (top → bottom) | Mark on dark |
| Platinum flat | `#DFE3E9` | Small mark cuts, flat metal |
| Platinum core | `#B8BFC9` | Hairlines, icons, dashes |
| Gunmetal gradient | `#5A616C` 0% → `#3A3F48` 55% → `#1C2027` 100% | Mark on light grounds |

### Signal (the one accent)

| Token | Hex | Use |
| --- | --- | --- |
| signal-400 | `#33D9CF` | **Small marks only:** eyebrow dash, focus ring, a single highlight word, a dot |
| Signal on white (text) | `#0E7570` | Accent text on light grounds (5.5:1 on white) |
| Signal on white (icons) | `#0F978F` | Accent icons on light grounds |

Signal is a spice. It never fills large areas, buttons or backgrounds, and never colours the logo.
Keep it to roughly 1–3 % of a layout.

### Product accents

| Product | Hex | Notes |
| --- | --- | --- |
| SupremeHost | `#1F9EFF` | Blue. Only on SupremeHost material |
| LeakWatch | `#8B5CF6` | Violet. Only on LeakWatch material |
| WaryMind IR | platinum | Uses the parent's metal, no own colour |

### Status colours (dashboards and charts only)

ok `#2DD4BF` · critical `#F43F6B` · high `#FB7196` · medium `#A5B4FC` · low `#94A3B8`

**No warm colours.** No orange, red, yellow or green as brand colours. Red/pink appear only as
severity states inside product UI.

---

## 4. Typography

**Typeface: Plus Jakarta Sans.** It is a variable font, weights 200–800, under the SIL Open Font
License, so it is free for print, web and commercial use. Install it from `brand-kit/fonts/`:

| File | Notes |
| --- | --- |
| `PlusJakartaSans-VariableFont_wght.ttf` | All weights in one file (Figma, Adobe CC, Affinity) |
| `PlusJakartaSans-{Regular,Medium,SemiBold,Bold,ExtraBold}.ttf` | Static weights, for apps without variable-font support (Office, older tools) |
| `OFL.txt` | The licence; keep it with the fonts |

These are the **Latin** cut that the website uses. It covers English, Uzbek Latin and Western
European languages. For other languages, install the full family from Google Fonts instead. Install
one or the other, not both.

Also install **either** the variable file **or** the static files, not both. Both together show up
as duplicate fonts in Adobe apps and Font Book.

- **Uzbek oʻ / gʻ:** the font has no ʻ (U+02BB), so type the ‘ (U+2018) or ' apostrophe, as in
  O‘zbekiston, g‘oya.
- **Russian / Cyrillic:** Plus Jakarta Sans has **no basic Cyrillic**. For Russian or Uzbek Cyrillic
  copy, use **Manrope** (Google Fonts, OFL), a close geometric companion, at the same weights.
  This is a recommendation, not yet tried in a real design.

| Weight | Name | Used for |
| --- | --- | --- |
| 400 | Regular | Body |
| 500–600 | Medium / **SemiBold** | Tags, bylines, small labels (600 = SemiBold) |
| 650–700 | SemiBold+ / Bold | Buttons, section headings, product names |
| 750–800 | ExtraBold | Display headlines |

### Hierarchy (site values; scale proportionally for print)

| Style | Size | Weight | Line height | Tracking | Case |
| --- | --- | --- | --- | --- | --- |
| Display headline | 40–68 px | 750 | 1.02 | −0.035 em | Sentence |
| Section heading | 28–42 px | 700 | 1.12 | −0.03 em | Sentence |
| Product name | 22 px | 700 | 1.2 | −0.022 em | As written |
| Lead / body | 15–17 px | 400 | 1.45 | −0.011 em | Sentence |
| Button | 15 px | 650 | 1 | −0.005 em | Sentence |
| Eyebrow | 11 px | 700 | 1 | 0.05 em (hero 0.12 em) | UPPERCASE, Signal dash before it |
| Tag / chip | 11 px | 550 | 1 | 0 | Sentence |
| Byline "BY" | 10 px | 600 | 1 | 0.22 em | UPPERCASE |

- Headlines are sentence case and **end without a decorative coloured period**. The house style is a
  two-tone headline: first clause in Cloud, second clause in fg-muted.
- Large type is tight (negative tracking). Small caps text is open (positive tracking).
- Never use tracked capitals to imitate the wordmark.

---

## 5. Product logos and the endorsement

| Product | Files in `brand-kit/logos/` | Notes |
| --- | --- | --- |
| WaryMind IR | `warymind-ir/warymind-ir-{compact,lockup}-{on-dark,on-light,mono-navy,mono-white}.svg` + `png/` | Mark + the wordmark's own I and R. The full lockup ⬢ WARYMIND IR **is** the name: never set the compact ⬢ IR next to the words "WaryMind IR" (it reads twice). Compact only where space is tight. Compact ≥ 20 px tall, full lockup ≥ 28 px |
| SupremeHost | `supremehost/supremehost-logo.svg` + `png/` | Blue "sentinel" shield |
| LeakWatch | `leakwatch/leakwatch-logo.svg` + `png/` | Violet hexagon badge (switch, server, BMC chip) |

**Endorsement "BY ⬢ WARYMIND":** place the ready-made, outlined files from `brand-kit/logos/byline/`
(`by-warymind-on-dark.svg`, `by-warymind-on-light.svg`, PNGs in `png/`). Don't rebuild it by hand.
It goes under or beside SupremeHost and LeakWatch names and never stands alone. WaryMind IR doesn't
take it: the name already says WaryMind.

How it is built, for reference:
- BY is Plus Jakarta Sans SemiBold 600, uppercase, tracking 0.22 em.
- Its cap height equals the wordmark's cap height (0.4 × lockup height), on the same baseline.
- Colour: `#A1AAB6` on dark grounds, `#5A616C` on light grounds.

---

## 6. Imagery

- **Hero art:** dark mountain terrain with platinum rim light and a cool blue-white glow
  (`public/images/hero/mountains-*.webp`, generators in `tools/generators/`).
- **Product screenshots:** `public/images/screens/` (dark dashboards). Show them on a navy ground,
  with a subtle 1 px light border and a soft shadow.
  - Use these files as they are.
  - The mock sources in `tools/generators/screens/` still carry the old product icons, so
    re-rendering them would bring the old logos back.
- **Mood:** night, precision, calm. Cool light only. No stock photos of hooded hackers, padlocks,
  green Matrix code or glowing skulls.
- **Photos behind text** need a navy gradient scrim (`#0B1220` at 70–90 %) so the text keeps its
  contrast.

---

## 7. Layouts for posters and banners

Every layout follows the same pattern:
- navy ground (see §3);
- logo top-left or bottom-left;
- one headline, one supporting line and one call to action;
- a 6–8 % safe margin on every edge;
- one Signal accent at most.

| Format | Size | Notes |
| --- | --- | --- |
| LinkedIn / X post | 1200 × 627 px | Logo ≥ 180 px wide |
| Instagram / LinkedIn square | 1080 × 1080 px | |
| Story / Reel | 1080 × 1920 px | Keep text out of the top and bottom 250 px |
| LinkedIn company cover | 1128 × 191 px (make at 2×) | Ready: `exports/social/warymind-linkedin-cover.png` |
| GitHub org banner | 1280 × 320 px (make at 2×) | Ready: `exports/social/warymind-github-banner.png` |
| YouTube channel banner | 2560 × 1440 px; text and logo inside the centred 1546 × 423 safe area | Ready: `exports/social/warymind-youtube-banner.png` |
| Open Graph / link preview | 1200 × 630 px | Current: `public/og.png` |
| IAB display ads | 300 × 250, 728 × 90, 160 × 600, 320 × 50, 970 × 250 px | Mark-only logo on the smallest sizes |
| Print poster | A3 / A2 / A1 at 300 dpi, **3 mm bleed** | Text ≥ 10 mm from the trim edge |
| Flyer | A4 / A5 at 300 dpi, 3 mm bleed | |

**Print colour:**
- Design in sRGB with the hex values above and send the printer a PDF/X file.
- Ask for a proof: the navy and the metal gradients shift on uncoated paper.
- Always place the vector SVG logo, never a screenshot of it.

---

## 8. Where everything is

```
design/
  DESIGN.md                     this guide
  brand-kit/                    ← designers start here (generated, see §9)
    brand-sheet.png             one-page overview
    logos/warymind/             lockup, stacked lockup, mark, small cuts, app icon (SVG + png/)
    logos/warymind-ir/          WaryMind IR compact + full lockup
    logos/supremehost/, logos/leakwatch/
    logos/byline/               "BY ⬢ WARYMIND" endorsement
    colors/                     palette.ase / .gpl / .css / .json
    fonts/                      Plus Jakarta Sans (variable + static) + OFL.txt
  exports/social/               avatars, LinkedIn cover, GitHub banner (ready to upload)
  exports/warymind-ir/          WaryMind IR SVG sources
  BRIEF.md                      web design rules (for developers)
  reference/brand-kit/          old kit: logo geometry masters (old colours, don't use directly)
  reference/*.webp              mood references (hero mountains, brand-guidelines board, mockup)
  tools/                        the scripts (§9)
public/
  logo*.svg, favicon.svg, og.png, icon-*.png      the site's own logo files
  images/products/*-logo.svg                      SupremeHost and LeakWatch logos
  images/hero/, images/screens/                   hero art and dashboard screenshots
```

---

## 9. Scripts designers can run

These Python scripts regenerate the brand files from the masters, so logos and colours stay
identical everywhere. Run them from the repository root.

**Setup (once).** Homebrew Python refuses a global `pip install`, so the scripts use their own
environment in `.venv/`, which git ignores:

```bash
npm install
```

```bash
python3 -m venv .venv
```

```bash
.venv/bin/pip install -r design/tools/requirements.txt
```

- `npm install` provides the font source.
- `requirements.txt` installs Pillow (drawing) plus fonttools and brotli (font conversion).
- The PNGs of product logos and the byline are rendered with macOS QuickLook, so they need a Mac.

| Script | What it makes | Output |
| --- | --- | --- |
| `design/tools/build_brand_kit.py` | **The whole brand kit**: fonts, swatches, every logo as SVG + PNG, the byline, then the brand sheet | `design/brand-kit/` |
| `design/tools/build_brand_sheet.py` | Only the one-page overview (run after the kit) | `design/brand-kit/brand-sheet.png` |
| `design/tools/build_logo.py` | The site's WaryMind logo SVGs and favicons, recoloured from the old kit's geometry masters | `public/logo*.svg`, `public/favicon.svg`, `src/lib/logo-geometry.ts` |
| `design/tools/build_ir_logo.py` | WaryMind IR logos (compact + full, dark/light/mono) | `design/exports/warymind-ir/`, `src/lib/ir-logo-geometry.ts` |
| `design/tools/build_leakwatch_logo.py` | LeakWatch hexagon badge logo | `public/images/products/leakwatch-logo.svg` |
| `design/tools/build_social_avatars.py` | Profile avatars, dark and light, 1024/512/400 px, plus a crop preview | `design/exports/social/warymind-avatar-*.png` |
| `design/tools/capture-leakwatch/run.sh` | Fresh LeakWatch hero screenshot from the real dashboard (synthetic runs, English, dark), when the product UI changes | `public/images/screens/leakwatch*.webp` |
| `design/tools/build_social_covers.py` | LinkedIn cover and GitHub banner in the site's look | `design/exports/social/` |
| `design/tools/brand_raster.py` | Helper library with no output of its own: font, tracked text, gradients, the lockup/mark as transparent PNG, SVG → PNG | import it in your own script |

Run a script like this:

```bash
.venv/bin/python design/tools/build_brand_kit.py
```

**Example: a LinkedIn post background with the logo and headline**, using the helper library:

```python
import sys; sys.path.insert(0, "design/tools")
from brand_raster import lockup, vgradient, font, tracked
from PIL import ImageDraw

W, H = 1200, 627
img = vgradient((W, H), [(0, "#121B2C"), (1, "#060A13")]).convert("RGBA")
img.alpha_composite(lockup(40, on="dark"), (72, 72))     # 40 px tall; on = dark | light | navy | white
d = ImageDraw.Draw(img)
d.rectangle((72, 291, 96, 293), fill="#33D9CF")            # Signal dash of the eyebrow
tracked(d, (108, 300), "AI-NATIVE CYBERSECURITY", font(16, 700), "#A1AAB6", 0.12, anchor="ls")
tracked(d, (72, 390), "Security intelligence", font(64, 750), "#F3F4F6", -0.03, anchor="ls")
tracked(d, (72, 466), "for modern infrastructure.", font(64, 750), "#A1AAB6", -0.03, anchor="ls")
img.convert("RGB").save("linkedin-post.png")
```

**Rules for the scripts:**
- **Don't hand-edit generated files** (`brand-kit/`, `public/logo*.svg`, `src/lib/*-geometry.ts`,
  `exports/`). Change the script and run it again.
- **Logo changes go through `build_logo.py` first.** The other scripts read its output, so finish
  with `build_brand_kit.py` to refresh the kit.
- **The scripts overwrite their outputs.** Commit or copy anything you want to keep before running
  them.

---

## 10. Checklist before you send a design

- [ ] Logo is a placed file, uppercase WARYMIND, right variant for the ground, clear space kept
- [ ] Plus Jakarta Sans only (Manrope for Cyrillic); headline in sentence case, no coloured period
- [ ] Navy/platinum base; Signal aqua used once at most, small
- [ ] Product colour only on that product's material; "BY ⬢ WARYMIND" under SupremeHost / LeakWatch
- [ ] No warm brand colours, no hacker clichés
- [ ] Correct size, safe margins; print files at 300 dpi with 3 mm bleed
