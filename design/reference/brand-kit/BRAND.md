# WaryMind brand guidelines

*Wary by design.*

Halo Peach, version 1.0, 30 November 2026. This guide is for agencies, partners and press, and it is the single source of truth for the brand: every rule is here. The files in `svg/` are the official master artwork, and `palette.json` carries the color values of sections 4 and 6 in machine-readable form. Use them as supplied: do not redraw, re-space or recolor them. All paths are relative to this folder. An Uzbek translation for the founding team is in `BRAND.uz.md`; if the two ever differ, this English version (`BRAND.md`) applies.

Write the name as **WaryMind**: one word, with a capital W and a capital M. The first product is **WaryMind IR**. Do not add a legal-entity suffix to the name anywhere.

## 1. Brand idea

WaryMind is an AI-native cybersecurity company building intelligent security products for modern infrastructure. It is a global company that starts in the US and Europe, and its first product, WaryMind IR, investigates incidents end to end for SOC teams and MSSPs, shows the evidence behind every conclusion and acts only when a human approves. The identity carries the same idea: calm Obsidian and Porcelain grounds, a hexagon cut by a single hard W, and one jewel accent, Halo Peach, that belongs to the logo and never to the data.

## 2. The logo

- **The mark** is a flat-top hexagon built on a 60° lattice and cut by a W-shaped channel of constant width.
- **The wordmark** WARYMIND is custom-drawn in semibold capitals. It is artwork, not type.
- **In the lockups,** the wordmark's cap line sits level with the notch at the top of the W, and its baseline sits level with the floors of the W's two valleys.

The geometry is final. Never rebuild the logo from a screenshot or redraw it in another tool. Always start from the files in `svg/`.

## 3. Logo files

Every file below is in `svg/`. "Color" files are the two-tone versions; "reversed" files are for dark grounds.

| File | When to use it |
|---|---|
| `lockup-horizontal-color-reversed.svg` | **Hero signature, on dark grounds.** Halo Peach mark with Porcelain wordmark, on Obsidian. Use it for the website header, deck covers, social media, events and other dark marketing surfaces. |
| `lockup-horizontal-color.svg` | **Signature on light grounds, for marketing and print** (Porcelain or white). Lacquer mark with Obsidian wordmark. Use it for documents, letters, reports, partner pages and press. Never use it inside the product. |
| `lockup-horizontal.svg` | One color, Obsidian, on light grounds. **Required in product consoles on light** (WaryMind IR light UI). Also for single-ink print, engraving, black-and-white documents and partner logo walls. |
| `lockup-horizontal-reversed.svg` | One color, Porcelain, on dark grounds. **Recommended in product consoles on dark.** Also for single-color print on dark stock, video titles and calm areas of dark photographs. |
| `lockup-stacked-color-reversed.svg` | Stacked hero signature on dark grounds: square formats, signage, splash screens, merchandise. |
| `lockup-stacked-color.svg` | Stacked signature on light grounds, for marketing and print. |
| `lockup-stacked.svg` | Stacked, one color, Obsidian, on light grounds (including product consoles on light). |
| `lockup-stacked-reversed.svg` | Stacked, one color, Porcelain, on dark grounds (including product consoles on dark). |
| `mark-color-reversed.svg` | Mark alone, Halo Peach, on dark grounds: where the name is already present or the space is square. |
| `mark-color.svg` | Mark alone, Lacquer, on light grounds, for marketing and print. |
| `mark.svg` | Mark alone, one color, Obsidian, on light grounds (including product consoles on light). |
| `mark-reversed.svg` | Mark alone, one color, Porcelain, on dark grounds (including product consoles on dark). |
| `mark-black.svg` | Mark in pure black (#000000), only where a process needs it: laser etching, newsprint, rubber stamps. |
| `mark-white.svg` | Mark in pure white (#FFFFFF), only where a process needs it: white ink on dark material, video overlays. |
| `wordmark.svg`, `wordmark-reversed.svg` | Wordmark alone, Obsidian or Porcelain, only when the mark already appears elsewhere in the same view (for example a product footer). These files have no built-in clear space. The wordmark is never peach. |
| `mark-small-24.svg`, `mark-small-24-reversed.svg`, `mark-small-24-color.svg`, `mark-small-24-color-reversed.svg` | Pixel-fitted cut for a mark shown at 24 px: Obsidian (one color, light grounds and light consoles), Porcelain (one color, dark grounds and dark consoles), Lacquer (light marketing) and Halo Peach (dark marketing). |
| `mark-small.svg`, `mark-small-reversed.svg`, `mark-small-color.svg`, `mark-small-color-reversed.svg` | Pixel-fitted cut for a mark shown at 16 px, in the same four colorways. |
| `favicon.svg` | Browser tab icon, always flat: Obsidian plate with the Halo Peach 16 px cut at exactly 2×. PNG fallbacks are `png/favicon-32.png` and `png/favicon-16.png`. |
| `app-icon-square.svg` | **The icon to upload** to iOS, the App Store, Google Play, PWA manifests and `apple-touch-icon`. Obsidian plate with Halo Peach mark in the subtle material finish (section 4). It is full-bleed with no rounded corners, because each platform applies its own mask. |
| `app-icon.svg` | The same material icon on a rounded plate (corner radius 114 on 512). **For presentation only:** slides, mock-ups, the website. Never upload it to a platform. |
| `app-icon-flat.svg` | The same design, flat: Obsidian `#0A0B0D` plate with Halo Peach `#FEBF97` mark, on a rounded plate. Use it wherever gradients are not supported or not appropriate. |
| `mark-die.svg` | **Print dies only** (pigment foil, blind deboss). The tips are filleted so the die stamps cleanly. Never use it on screen or in ordinary print. |

**When to use the one-color Obsidian logo.** Use `lockup-horizontal.svg`, `lockup-stacked.svg`, `mark.svg`, `mark-small-24.svg` or `mark-small.svg`:

- In every product console on a light ground (WaryMind IR light UI). This is required: Lacquer sits too close to the light-UI High severity color (`#C72E28`), so a Lacquer logo in a data view could be read as an alert.
- For single-ink print, engraving, etching, embossing on light material and black-and-white documents.
- On partner logo walls and in co-branding where every logo is shown in one color.

On dark product consoles, the one-color Porcelain logo (`*-reversed.svg`) is recommended, so the console carries no brand orange at all.

Ready-made PNGs are in `png/` (section 15). Each PNG is named after its SVG. Any PNG with `reversed` in its name is for dark grounds only: its Porcelain or Halo Peach artwork all but disappears on white, so on light grounds use the `-color` PNG (marketing) or the one-color Obsidian PNG. If you need another size, export it from the matching SVG at that size. Never enlarge an existing PNG.

## 4. Color

Obsidian and Porcelain carry the system. Satin and Titanium are the metal neutrals that give it structure. Halo Peach is a single jewel accent, and Lacquer is its deep companion for light grounds. Brand orange (Halo Peach and Lacquer) has one job: the logo, in marketing and in print (section 5).

| Name | Hex | RGB | CMYK (approximate) | Role | Contrast (WCAG 2.x) |
|---|---|---|---|---|---|
| **Obsidian** | `#0A0B0D` | 10, 11, 13 | 75, 71, 64, 80 | Dark base. Dark backgrounds; text on light; one-color artwork on light, including the product-console logo on light; wordmark of the light lockup; app-icon and favicon plate; approved-chip and primary-button fill on light; business card front board. | 17.91:1 with Porcelain · 19.69:1 with white · 12.29:1 with Halo Peach |
| **Porcelain** | `#F4F4F5` | 244, 244, 245 | 3, 3, 2, 0 | Light base. Light backgrounds; text on dark; one-color artwork on dark; wordmark of the dark lockup; approved-chip and primary-button fill on dark; business card back stock. | 17.91:1 with Obsidian · 5.83:1 with Lacquer · 8.93:1 with Titanium |
| **Halo Peach** | `#FEBF97` | 254, 191, 151 | 1, 27, 36, 0 | The jewel accent. The mark on dark grounds (hero signature); favicon and app-icon mark; business card foil. Logo, marketing and print only. In print it is a pigment foil, not an ink. | 12.29:1 on Obsidian · 7.54:1 on a dark browser tab (#35363A) · **1.46:1 on Porcelain and 1.60:1 on white: never** |
| **Lacquer** | `#A93908` | 169, 57, 8 | 7, 78, 98, 22 | Deep companion. The mark on light grounds, for marketing and print; type on the business card back; alternative card foil on Porcelain board. Not used in product consoles. | 5.83:1 on Porcelain · 6.41:1 with white text on Lacquer · **3.07:1 on Obsidian: never a bare Lacquer mark on dark, and never Obsidian text on Lacquer** |
| **Satin** | `#B4B8BE` | 180, 184, 190 | 27, 20, 14, 0 | Metal neutral, dark grounds only: secondary UI text, icons, hairlines, the pending-chip outline on dark and the lattice in the social banners. | 9.88:1 on Obsidian · **1.81:1 on Porcelain: dark grounds only** |
| **Titanium** | `#3F444B` | 63, 68, 75 | 79, 69, 56, 25 | Neutral on light: secondary text, icons, hairlines and the pending-chip outline on light. | 8.93:1 on Porcelain · 9.81:1 on white |
| **Muted text, light** | `#5D626A` | 93, 98, 106 | 68, 56, 45, 9 | Captions and tertiary text on Porcelain or white. | 5.59:1 on Porcelain · 6.14:1 on white |
| **Muted text, dark** | `#8E939B` | 142, 147, 155 | 44, 34, 25, 1 | Captions and tertiary text on Obsidian. | 6.37:1 on Obsidian |

One-color extremes: pure black `#000000` (`mark-black.svg`; single-ink black, CMYK 0, 0, 0, 100) and pure white `#FFFFFF` (`mark-white.svg`).

**App-icon material, app icon only.** The plate runs `#15171A` to `#08090A` and the mark runs `#FFCDAB` to `#F7B48C`, both from top to bottom. The worst-case contrast between mark and plate is 10.14:1. The plate is always Obsidian; the material only deepens it. Everything else in the system is flat: there are no other gradients, and never an orange gradient.

**Contrast.** Ratios use the WCAG 2.x formula, recomputed from the hex values. Thresholds are 4.5:1 for normal text, and 3:1 for large text (24 px, or 18.66 px bold) and for non-text graphics.

**Machine-readable values.** `palette.json` in this folder holds the same values as sections 4 and 6 (hex, RGB, contrast, the app-icon material and the product-UI severity colors) for developers and design tools. It also repeats, in short form, the lockup, size, clear-space and print rules of sections 7 to 11. It never adds rules of its own; if it ever disagrees with this guide, report it and follow this guide.

**CMYK values are approximate.** They were converted from sRGB through a generic CMYK profile with relative colorimetric intent. Use them only as a starting point for documents printed in CMYK. Your printer must rebuild the final values against its own press profile (for example PSO Coated v3 in Europe or GRACoL 2013 in the US) and match them on a hard proof. The business card uses no CMYK for brand colors: Obsidian is the board color, Halo Peach is a pigment foil, Porcelain is the stock color, and the Lacquer type is a single ink matched to `#A93908` on a physical drawdown (section 11).

## 5. The orange rule

Brand orange means Halo Peach and Lacquer.

- Brand orange appears only in the logo, in marketing and in print.
- Brand orange is never a status color. In a product data view it is never a dot, chip, badge, chart series, focus ring, selection or alert.
- No orange backgrounds, gradients or large surfaces. Orange covers 10% of a layout or less.
- Clarification, not an extra rule: the logo-only formats (app icon, favicon, avatar) are the mark itself on its Obsidian plate, not layouts. Their plate is always Obsidian, never orange.
- Primary buttons are neutral: Porcelain fill with Obsidian text on dark, Obsidian fill with Porcelain text on light. Links, focus rings and selections are neutral too.
- The wordmark is never peach.
- Never place Halo Peach on Porcelain or white (1.46:1 and 1.60:1), never place a bare Lacquer mark on dark (3.07:1), and never set Obsidian text on Lacquer (3.07:1).

## 6. Product UI: approval and severity

These rules apply inside the WaryMind IR product only.

**Approval has no hue.**

- **Approved** is a filled neutral chip with a check glyph. On dark: Porcelain fill with Obsidian text and check (17.91:1). On light: Obsidian fill with Porcelain text and check (17.91:1).
- **Pending** is an outline chip with no fill. On dark: Satin hairline and text (9.88:1 on Obsidian). On light: Titanium hairline and text (9.81:1 on white).
- Approved is never brand orange, and never the Resolved green.

**Severity is semantic.** It is always shown as icon + label + tint, never by color alone. The label is set in the severity color on a 10% tint of the same color, and every level has its own glyph: an octagon with "!" (Critical), a triangle with "!" (High), a diamond with a bar (Medium), a down chevron (Low) and a filled disc with a knocked-out check (Resolved).

| Level | Dark UI | On Obsidian | On its tint (dark) | Light UI | On white | On its tint (light) |
|---|---|---|---|---|---|---|
| Critical | `#E84461` | 5.09:1 | 4.71:1 | `#B6143F` | 6.64:1 | 5.61:1 |
| High | `#EF5E41` | 5.95:1 | 5.44:1 | `#C72E28` | 5.45:1 | 4.67:1 |
| Medium | `#E6C540` | 11.65:1 | 9.89:1 | `#826401` | 5.57:1 | 4.87:1 |
| Low | `#74A7E8` | 7.91:1 | 6.95:1 | `#3067B8` | 5.59:1 | 4.87:1 |
| Resolved | `#3DB37A` | 7.43:1 | 6.61:1 | `#1E7A47` | 5.34:1 | 4.67:1 |

- **Light tables sit on white.** This is derived from the figures above: on Porcelain, the 10% tint drops the High and Resolved labels to 4.27:1, below AA. Use white (`#FFFFFF`) as the light-UI table surface.
- Severity colors are not brand colors. Never use them in the logo, in marketing or in print.
- Brand orange never stands in for a severity, and a severity color never stands in for brand orange.
- The logo in the product is one color: Obsidian on light consoles (required) and Porcelain on dark consoles (recommended). Below 32 px use `mark-small-24.svg` or `mark-small.svg` in the matching colorway.

## 7. Lockup color pairs

- **On dark grounds (hero signature):** Halo Peach mark with Porcelain wordmark (`*-color-reversed.svg`): 12.29:1 and 17.91:1 on Obsidian.
- **On light grounds, marketing and print:** Lacquer mark with Obsidian wordmark (`*-color.svg`): 5.83:1 and 17.91:1 on Porcelain.
- **Product consoles on light:** one-color Obsidian (`lockup-*.svg`, `mark.svg`, `mark-small*.svg`). Required.
- **Product consoles on dark:** one-color Porcelain (`*-reversed.svg`). Recommended.
- **One color on light grounds:** Obsidian (`lockup-*.svg`, `mark.svg`, `wordmark.svg`). Use pure black (`mark-black.svg`) only where a process needs it.
- **One color on dark grounds:** Porcelain (`*-reversed.svg`). Use pure white (`mark-white.svg`) only where a process needs it.
- **Never:** Halo Peach on Porcelain or white; a bare Lacquer mark on dark; a peach wordmark; the Lacquer lockup inside the product.
- **On photographs,** place the logo only on calm areas: the reversed or color-reversed files on dark areas, and the Obsidian or color files on light areas.

## 8. Clear space

- **X = 0.3 × the mark's height,** kept free on all four sides of the mark or lockup. No text, other logos, image edges or patterns may enter it.
- **Lockup files have X built into their viewBox.** The edge of the file is the edge of the clear space, so do not crop these files.
- **Mark and wordmark files are cropped tight.** Add X yourself. For the wordmark on its own, X equals 0.75 × its cap height, which is 0.75 × the height of `wordmark.svg`.

## 9. Minimum sizes

**Screen**

| Artwork | Minimum |
|---|---|
| Horizontal lockup | 140 px wide artwork (158 px file width, because the clear space is built in) |
| Stacked lockup | 100 px wide artwork (125 px file width) |
| Master mark | 32 px wide |
| Below 32 px | `mark-small-24` at 24 px and `mark-small` at 16 px, rendered at exactly those sizes |
| Browser tabs | `favicon.svg` (PNG fallbacks at 32 and 16 px) |

**Print (not yet proofed).** These figures come from the geometry system. They are confirmed only once the physical drawdown and press proofs are approved (section 16).

| Artwork | Minimum |
|---|---|
| Horizontal lockup | 35 mm wide artwork (not yet proofed) |
| Stacked lockup | Not yet set; to be fixed at proof stage (not yet proofed) |
| Master mark | 8 mm wide; below that, the small-cut artwork down to 5 mm (not yet proofed) |
| Pigment foil | Mark 10 mm or more, cap height 3.5 mm or more, die cut from `mark-die.svg` (not yet proofed) |
| Blind deboss | Mark 14 mm or more, die cut from `mark-die.svg` (not yet proofed) |

## 10. App icon and favicon

- **The production icon** is an Obsidian plate with a Halo Peach mark, the same design as the favicon. Orange is never the plate.
- `app-icon-square.svg` (`png/app-icon-square-1024.png`, `-512`, `-180`) is the production file to upload to platforms. It carries the subtle material finish of section 4. Its PNGs are opaque RGB with no transparency, because iOS fills transparent corners with black.
- `app-icon.svg` (`png/app-icon-512.png`) has the rounded plate. It is for slides and mock-ups only.
- `app-icon-flat.svg` is the same design, flat: Obsidian plate with Halo Peach mark (12.29:1), on a rounded plate. Use it wherever gradients are not supported. This kit has no flat full-bleed square; if a platform needs a flat upload, ask the brand owner for one rather than cropping `app-icon-flat.svg`.
- `favicon.svg` is always flat: Obsidian plate with the Halo Peach small cut. On light browser tabs the plate carries the contrast (15.02:1 against #DEE1E6). On dark tabs the mark carries it (7.54:1 on #35363A).

## 11. Print

- **Business card front:** pale peach **pigment** foil, double hit, matched to `#FEBF97`, on Obsidian board, with the card edges painted peach. The foil carries the mark only, set alone and centered at about 22 mm wide (10 mm minimum). The wordmark is never peach.
- **Business card back:** Porcelain stock with a blind deboss of the mark (no ink, 14 mm minimum). All type is printed in Lacquer (5.83:1 on Porcelain).
- **Alternative:** Porcelain board with Lacquer foil.
- **Never metallic foil** of any kind (gold, rose gold, chrome or similar).
- **Dies:** cut every foil and deboss die from `mark-die.svg`.
- **References:** the peach foil and the Lacquer ink are matched to `#FEBF97` and `#A93908` on a physical drawdown. No foil or ink reference has been chosen yet.
- **Status:** not yet proofed. On-screen simulations do not show foil color. A physical drawdown from the printer is required before any production run.
- **No severity colors in print,** ever.

## 12. Social media

| File | Use | Notes |
|---|---|---|
| `png/avatar-400.png` | Profile picture on every platform | Halo Peach mark on Obsidian, safe for a circular crop. The mark is 236 px wide and its farthest point is 118.5 px from the center. With its clear space it reaches 179 px from the center, inside the 200 px circle. |
| `png/linkedin-company-cover-1128x191.png` | LinkedIn company page cover | Color-reversed lockup right of center (378 px artwork). |
| `png/linkedin-banner-1584x396.png` | LinkedIn personal banner (founders, team) | Lockup right of center (473 px artwork). |
| `png/x-banner-1500x500.png` | X header | Lockup right of center (544 px artwork), vertically centered so it survives the mobile crop. |

- **Banner ground:** Obsidian with a very subtle 60° line lattice in Satin. The lattice is aligned to the mark's own grid and fades to nothing before the lockup's clear space.
- **Overlap:** the left 40% of every banner is kept free of the logo, because the profile picture or page logo overlaps it.
- **The only orange is the mark.** Do not add text, taglines or other colors to these files without brand approval.

## 13. Typography

- **The wordmark is artwork.** Never retype it, never set "WARYMIND" in a font and never imitate it with tracked capitals. Always use the files.
- **Uppercase styles never carry the name.** Eyebrows, table headers and other all-caps or letter-spaced label styles must not contain "WaryMind". Write the name in normal case outside such styles.
- **Product UI and website: system font stack.**
  - Text: `-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif`
  - Code, case IDs and hashes: `ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace`
- **Documents and decks: Inter**, an open-source typeface under the SIL Open Font License 1.1, free for commercial use and embedding.
  - Weights: Regular (400) for body, Medium (500) for labels and Semibold (600) for headings.
  - If Inter cannot be installed, use Arial. Do not substitute another display typeface.
- **Writing style:**
  - Use sentence case for headlines.
  - The tagline is written "Wary by design.", with the period.
  - In running text the name is always "WaryMind". Never write "Warymind", "Wary Mind" or all-caps "WARYMIND".
  - Spelling: US English (color, artifact, normalize, labeled, center) in all copy: website, product UI, decks, documents, press, social posts and these guidelines.

## 14. Do and don't

**Do**

- Use the supplied files unchanged.
- Use the color-reversed lockup on dark grounds and the color lockup on light marketing and print.
- Use the one-color Obsidian logo in product consoles on light.
- Keep the clear space and the minimum sizes.
- Switch to the small cuts below 32 px, and use `favicon.svg` in browser tabs.
- Upload `app-icon-square.svg` (or its PNGs) to app platforms.
- Export new PNG sizes from the SVG masters.
- Keep approval neutral and severity semantic, with icon + label + tint.
- Keep layouts calm: Obsidian and Porcelain grounds, Satin or Titanium structure, generous space, and orange at 10% of a layout or less.

**Don't**

- Recolor, outline, or add shadows, glows, bevels, gradients or chrome effects to the logo. The material app icon is the only rendered version.
- Stretch, squash, rotate, skew or mirror the logo.
- Change the size relationship or spacing between mark and wordmark, or rearrange them.
- Place Halo Peach on Porcelain or white, or a bare Lacquer mark on dark.
- Make the wordmark peach.
- Use brand orange as a status, dot, chip, badge, chart series, focus ring, selection, alert, button, background, gradient or large surface.
- Use the Lacquer logo inside the product.
- Show approval with a hue, or severity with color alone.
- Place the logo on busy images or low-contrast grounds.
- Tile or repeat the hexagon as a pattern. The only background texture is the subtle 60° line lattice used in the social banners.
- Use metallic foil, or cut a die from anything other than `mark-die.svg`.
- Upload the rounded `app-icon.svg` to a platform, or use `mark-die.svg` on screen.
- Enlarge an existing PNG.
- Add a legal-entity suffix to the name.

## 15. File index

This list is generated from the files in this folder.

<!-- file-index:start -->
| File | Size | Description |
|---|---|---|
| `BRAND.md` | text | These guidelines (English; the single source of truth) |
| `BRAND.uz.md` | text | Uzbek translation for the founding team |
| `contact-sheet.png` | 2400 × 7643 px, RGB opaque | Every SVG and PNG in this kit on its intended ground, with filenames and sizes |
| `palette.json` | JSON | Machine-readable values: hex, RGB and contrast for every brand color, plus the product-UI severity colors (same values as sections 4 and 6). Any rule text in it is a summary and never overrides this guide |
| `svg/app-icon-flat.svg` | viewBox 512 × 512 | App icon, same design flat: Obsidian plate, Halo Peach mark, rounded plate |
| `svg/app-icon-square.svg` | viewBox 512 × 512 | App icon, subtle material, full-bleed: the production file to upload to platforms |
| `svg/app-icon.svg` | viewBox 512 × 512 | App icon, subtle material, rounded plate: presentation only |
| `svg/favicon.svg` | viewBox 32 × 32 | Browser tab icon, flat: Obsidian plate, Halo Peach 16 px cut |
| `svg/lockup-horizontal-color-reversed.svg` | viewBox 922.47 × 277.13 | Horizontal lockup, Halo Peach mark, Porcelain wordmark; dark grounds (hero signature) |
| `svg/lockup-horizontal-color.svg` | viewBox 922.47 × 277.13 | Horizontal lockup, Lacquer mark, Obsidian wordmark; light grounds, marketing and print |
| `svg/lockup-horizontal-reversed.svg` | viewBox 922.47 × 277.13 | Horizontal lockup, one color, Porcelain; dark grounds and dark consoles |
| `svg/lockup-horizontal.svg` | viewBox 922.47 × 277.13 | Horizontal lockup, one color, Obsidian; light grounds and light consoles |
| `svg/lockup-stacked-color-reversed.svg` | viewBox 528.86 × 372.39 | Stacked lockup, Halo Peach mark, Porcelain wordmark; dark grounds (hero signature) |
| `svg/lockup-stacked-color.svg` | viewBox 528.86 × 372.39 | Stacked lockup, Lacquer mark, Obsidian wordmark; light grounds, marketing and print |
| `svg/lockup-stacked-reversed.svg` | viewBox 528.86 × 372.39 | Stacked lockup, one color, Porcelain; dark grounds and dark consoles |
| `svg/lockup-stacked.svg` | viewBox 528.86 × 372.39 | Stacked lockup, one color, Obsidian; light grounds and light consoles |
| `svg/mark-black.svg` | viewBox 200 × 173.21 | Mark, pure black #000000 (process use only) |
| `svg/mark-color-reversed.svg` | viewBox 200 × 173.21 | Master mark, Halo Peach; dark grounds |
| `svg/mark-color.svg` | viewBox 200 × 173.21 | Master mark, Lacquer; light grounds, marketing and print |
| `svg/mark-die.svg` | viewBox 200 × 173.21 | Print die artwork, filleted tips (pigment foil, blind deboss); never on screen |
| `svg/mark-reversed.svg` | viewBox 200 × 173.21 | Master mark, one color, Porcelain; dark grounds and dark consoles |
| `svg/mark-small-24-color-reversed.svg` | viewBox 24 × 24 | 24 px pixel-fitted cut, Halo Peach; dark grounds |
| `svg/mark-small-24-color.svg` | viewBox 24 × 24 | 24 px pixel-fitted cut, Lacquer; light grounds, marketing and print |
| `svg/mark-small-24-reversed.svg` | viewBox 24 × 24 | 24 px pixel-fitted cut, one color, Porcelain; dark grounds and dark consoles |
| `svg/mark-small-24.svg` | viewBox 24 × 24 | 24 px pixel-fitted cut, one color, Obsidian; light grounds and light consoles |
| `svg/mark-small-color-reversed.svg` | viewBox 16 × 16 | 16 px pixel-fitted cut, Halo Peach; dark grounds |
| `svg/mark-small-color.svg` | viewBox 16 × 16 | 16 px pixel-fitted cut, Lacquer; light grounds, marketing and print |
| `svg/mark-small-reversed.svg` | viewBox 16 × 16 | 16 px pixel-fitted cut, one color, Porcelain; dark grounds and dark consoles |
| `svg/mark-small.svg` | viewBox 16 × 16 | 16 px pixel-fitted cut, one color, Obsidian; light grounds and light consoles |
| `svg/mark-white.svg` | viewBox 200 × 173.21 | Mark, pure white #FFFFFF (process use only) |
| `svg/mark.svg` | viewBox 200 × 173.21 | Master mark, one color, Obsidian; light grounds and light consoles |
| `svg/wordmark-reversed.svg` | viewBox 817.79 × 100 | Wordmark alone, Porcelain; no built-in clear space |
| `svg/wordmark.svg` | viewBox 817.79 × 100 | Wordmark alone, Obsidian; no built-in clear space |
| `png/app-icon-512.png` | 512 × 512 px, RGBA transparent | Rounded material app icon for slides and mock-ups (not for platform upload) |
| `png/app-icon-square-1024.png` | 1024 × 1024 px, RGB opaque | Platform app icon (production upload), 1024 px, opaque RGB |
| `png/app-icon-square-180.png` | 180 × 180 px, RGB opaque | Platform app icon (production upload), 180 px, opaque RGB |
| `png/app-icon-square-512.png` | 512 × 512 px, RGB opaque | Platform app icon (production upload), 512 px, opaque RGB |
| `png/avatar-400.png` | 400 × 400 px, RGB opaque | Profile picture: Halo Peach mark on Obsidian, circle-safe |
| `png/favicon-16.png` | 16 × 16 px, RGBA transparent | Favicon PNG fallback, 16 px |
| `png/favicon-32.png` | 32 × 32 px, RGBA transparent | Favicon PNG fallback, 32 px |
| `png/linkedin-banner-1584x396.png` | 1584 × 396 px, RGB opaque | LinkedIn personal profile banner |
| `png/linkedin-company-cover-1128x191.png` | 1128 × 191 px, RGB opaque | LinkedIn company page cover |
| `png/lockup-horizontal-2000.png` | 2000 × 601 px, RGBA transparent | Horizontal lockup, one color, Obsidian; light grounds and light consoles; 2000 px wide |
| `png/lockup-horizontal-color-2000.png` | 2000 × 601 px, RGBA transparent | Horizontal lockup, Lacquer mark, Obsidian wordmark; light grounds, marketing and print; 2000 px wide |
| `png/lockup-horizontal-color-reversed-2000.png` | 2000 × 601 px, RGBA transparent | Horizontal lockup, Halo Peach mark, Porcelain wordmark; dark grounds (hero signature); 2000 px wide |
| `png/lockup-horizontal-reversed-2000.png` | 2000 × 601 px, RGBA transparent | Horizontal lockup, one color, Porcelain; dark grounds and dark consoles; 2000 px wide |
| `png/lockup-stacked-1600.png` | 1600 × 1127 px, RGBA transparent | Stacked lockup, one color, Obsidian; light grounds and light consoles; 1600 px wide |
| `png/lockup-stacked-color-1600.png` | 1600 × 1127 px, RGBA transparent | Stacked lockup, Lacquer mark, Obsidian wordmark; light grounds, marketing and print; 1600 px wide |
| `png/lockup-stacked-color-reversed-1600.png` | 1600 × 1127 px, RGBA transparent | Stacked lockup, Halo Peach mark, Porcelain wordmark; dark grounds (hero signature); 1600 px wide |
| `png/lockup-stacked-reversed-1600.png` | 1600 × 1127 px, RGBA transparent | Stacked lockup, one color, Porcelain; dark grounds and dark consoles; 1600 px wide |
| `png/mark-1024.png` | 1024 × 887 px, RGBA transparent | Master mark, one color, Obsidian; light grounds and light consoles; 1024 px wide |
| `png/mark-512.png` | 512 × 443 px, RGBA transparent | Master mark, one color, Obsidian; light grounds and light consoles; 512 px wide |
| `png/mark-color-1024.png` | 1024 × 887 px, RGBA transparent | Master mark, Lacquer; light grounds, marketing and print; 1024 px wide |
| `png/mark-color-512.png` | 512 × 443 px, RGBA transparent | Master mark, Lacquer; light grounds, marketing and print; 512 px wide |
| `png/mark-color-reversed-1024.png` | 1024 × 887 px, RGBA transparent | Master mark, Halo Peach; dark grounds; 1024 px wide |
| `png/mark-color-reversed-512.png` | 512 × 443 px, RGBA transparent | Master mark, Halo Peach; dark grounds; 512 px wide |
| `png/mark-reversed-1024.png` | 1024 × 887 px, RGBA transparent | Master mark, one color, Porcelain; dark grounds and dark consoles; 1024 px wide |
| `png/mark-reversed-512.png` | 512 × 443 px, RGBA transparent | Master mark, one color, Porcelain; dark grounds and dark consoles; 512 px wide |
| `png/x-banner-1500x500.png` | 1500 × 500 px, RGB opaque | X header |

59 files: 29 in `svg/`, 26 in `png/` and 4 at the top level.
<!-- file-index:end -->

## 16. Open checks

None of these is done yet. Complete them before public launch or before any print run.

- [ ] **Trademark searches:**
  - USPTO (US), EUIPO (EU) and UKIPO (UK) searches for the word mark WARYMIND and for the hexagon device, in Nice classes 9 (software) and 42 (software as a service and security services).
  - A WIPO Global Brand Database image search for the device.
  - Agree the filing route with counsel.
- [ ] **Buyer test** with 5–8 security buyers in the US and Europe (CISOs, SOC leads, MSSP owners):
  - First read, recall, and whether the logo feels premium and trustworthy.
  - Whether the mark reads as a mouth or jaw.
  - Whether the peach reads as cosmetic or skincare rather than security.
  - Legibility of the W at 16 and 24 px.
- [ ] **Printer drawdown:**
  - A physical drawdown of the pale peach pigment foil (double hit) on Obsidian board, matched to `#FEBF97`, with the painted peach edge.
  - The blind deboss and the Lacquer type on Porcelain stock, and the Lacquer foil alternative.
  - Confirm the print minimums in section 9 and set the stacked lockup print minimum.
  - Choose foil, ink and stock references from physical samples, and have the printer rebuild the CMYK values on a hard proof.
