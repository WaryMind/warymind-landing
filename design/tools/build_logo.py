"""Build every logo asset of the site from the brand-kit masters.

Source of truth: design/reference/brand-kit/svg/ (hexagon W mark + custom WARYMIND wordmark,
geometry final, see design/reference/brand-kit/BRAND.md). The site owner chose the PLATINUM
palette instead of the kit's Halo Peach, so this script recolours the masters:

  mark (>= 32 px)   platinum metal gradient, top -> bottom  #FFFFFF -> #D5DAE1 -> #9AA1AB
  mark (< 32 px)    flat Platinum #DFE3E9 on the pixel-fitted small cuts
  wordmark          Cloud #F3F4F6 on dark grounds
  light grounds     mark = gunmetal gradient #5A616C -> #3A3F48 -> #1C2027 (the dark member of the
                    metal family), wordmark Deep Navy #0B1220; mono/one-colour stays Deep Navy
  icon plates       Deep Navy, ink-800 #121B2C -> ink-950 #060A13

Writes
  public/logo.svg             lockup, gunmetal mark + Deep Navy name   (light grounds, JSON-LD)
  public/logo-white.svg       lockup, platinum mark + Cloud wordmark (dark grounds)
  public/logo-mono.svg        lockup, one colour currentColor (black when used as <img>)
  public/logo-mark.svg        mark, platinum gradient
  public/logo-mark-mono.svg   mark, currentColor
  public/favicon.svg          navy plate + flat platinum 16-px cut at 2x (brand favicon geometry)
  design/tools/icons/*.svg    masters for the PNG/ICO icons (rendered by build_icons.mjs)
  src/lib/logo-geometry.ts    paths + ratios for src/components/Logo.astro

Lockup files are cropped to the artwork (no built-in clear space); keep X = 0.3 x mark height
free around them when placing them.

usage: python design/tools/build_logo.py        then: node design/tools/build_icons.mjs
"""

from __future__ import annotations

import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
KIT = ROOT / "design" / "reference" / "brand-kit" / "svg"

FLAT = "#DFE3E9"  # platinum, small cuts
METAL = [(0, "#FFFFFF"), (0.55, "#D5DAE1"), (1, "#9AA1AB")]
CLOUD = "#F3F4F6"
NAVY = "#0B1220"
GUNMETAL = [(0, "#5A616C"), (0.55, "#3A3F48"), (1, "#1C2027")]  # light-ground mark
PLATE = [(0, "#121B2C"), (1, "#060A13")]


def read(name: str) -> str:
    return (KIT / name).read_text(encoding="utf-8")


def viewbox(svg: str) -> str:
    return re.search(r'viewBox="([^"]+)"', svg).group(1)


def paths(svg: str) -> list[str]:
    return re.findall(r'<path[^>]*\sd="([^"]+)"', svg)


# ---- masters -------------------------------------------------------------------------------
mark_svg = read("mark.svg")
MARK_VB = viewbox(mark_svg)  # "0 0 200 173.21"
(MARK_D,) = paths(mark_svg)
_, _, MARK_W, MARK_H = (float(v) for v in MARK_VB.split())

word_svg = read("wordmark.svg")
WORD_VB = viewbox(word_svg)
(WORD_D,) = paths(word_svg)
_, _, WORD_W, WORD_H = (float(v) for v in WORD_VB.split())

lock_svg = read("lockup-horizontal.svg")
LOCK_MARK_D, LOCK_WORD_D = paths(lock_svg)
# artwork box inside the lockup file (the file adds X = 0.3 * mark height on every side)
X = round(0.3 * MARK_H, 2)  # 51.96
LOCK_W = round(float(viewbox(lock_svg).split()[2]) - 2 * X, 2)
LOCK_VB = f"{X} {X} {LOCK_W} {MARK_H}"

small16_svg, small24_svg = read("mark-small.svg"), read("mark-small-24.svg")
(SMALL16_D,), (SMALL24_D,) = paths(small16_svg), paths(small24_svg)

fav_svg = read("favicon.svg")
FAV_D = paths(fav_svg)[-1]  # 16-px cut at 2x on a 32 grid

icon_svg = read("app-icon-square.svg")
ICON_D = paths(icon_svg)[-1]  # mark placed on a 512 plate

# sanity: the lockup's mark is the master mark moved by (X, X)
assert LOCK_MARK_D.startswith(f"M{round(50 + X, 2)} {X} "), LOCK_MARK_D[:40]


# ---- svg helpers ---------------------------------------------------------------------------
def grad(gid: str, stops, horizontal: bool = False) -> str:
    x2, y2 = ("1", "0") if horizontal else ("0", "1")
    s = "".join(f'<stop offset="{o}" stop-color="{c}"/>' for o, c in stops)
    return f'<linearGradient id="{gid}" x1="0" y1="0" x2="{x2}" y2="{y2}">{s}</linearGradient>'


def doc(vb: str, body: str, w: float | None = None, h: float | None = None, title: str = "WaryMind") -> str:
    size = f' width="{w:g}" height="{h:g}"' if w and h else ""
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}"{size} role="img">'
        f"<title>{title}</title>{body}</svg>\n"
    )


def write(rel: str, text: str) -> None:
    p = ROOT / rel
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(text, encoding="utf-8", newline="\n")
    print("wrote", rel)


metal_defs = f"<defs>{grad('wm-metal', METAL)}</defs>"
gunmetal_defs = f"<defs>{grad('wm-gunmetal', GUNMETAL)}</defs>"

# ---- public logos --------------------------------------------------------------------------
lw, lh = LOCK_W, MARK_H
for name, mark_fill, word_fill, defs in [
    ("logo.svg", "url(#wm-gunmetal)", NAVY, gunmetal_defs),
    ("logo-white.svg", "url(#wm-metal)", CLOUD, metal_defs),
    ("logo-mono.svg", "currentColor", "currentColor", ""),
]:
    body = f'{defs}<path fill="{mark_fill}" d="{LOCK_MARK_D}"/><path fill="{word_fill}" d="{LOCK_WORD_D}"/>'
    write(f"public/{name}", doc(LOCK_VB, body, lw, lh))

write("public/logo-mark.svg", doc(MARK_VB, f'{metal_defs}<path fill="url(#wm-metal)" d="{MARK_D}"/>', MARK_W, MARK_H))
write("public/logo-mark-mono.svg", doc(MARK_VB, f'<path fill="currentColor" d="{MARK_D}"/>', MARK_W, MARK_H))

# favicon: brand geometry (plate r=7 on 32, 16-px cut at exactly 2x), project colours, flat
write(
    "public/favicon.svg",
    doc("0 0 32 32", f'<rect width="32" height="32" rx="7" fill="{NAVY}"/><path fill="{FLAT}" d="{FAV_D}"/>', 32, 32),
)

# ---- icon masters for build_icons.mjs ------------------------------------------------------
plate_defs = f"<defs>{grad('wm-plate', PLATE)}{grad('wm-metal', METAL)}</defs>"
write(
    "design/tools/icons/app-icon-square.svg",
    doc("0 0 512 512", f'{plate_defs}<rect width="512" height="512" fill="url(#wm-plate)"/><path fill="url(#wm-metal)" d="{ICON_D}"/>', 512, 512),
)
write(
    "design/tools/icons/favicon-16.svg",
    doc("0 0 16 16", f'<rect width="16" height="16" rx="3.5" fill="{NAVY}"/><path fill="{FLAT}" d="{SMALL16_D}"/>', 16, 16),
)

# ---- TypeScript geometry for Logo.astro ----------------------------------------------------
ts = f"""// AUTO-GENERATED by design/tools/build_logo.py from design/reference/brand-kit/svg — do not edit.
// Hexagon W mark + custom WARYMIND wordmark. Geometry is final (brand-kit/BRAND.md §2); only
// the colours differ from the kit (Platinum palette chosen by the site owner).

/** Master mark, viewBox {MARK_VB}. */
export const MARK_VIEWBOX = {json.dumps(MARK_VB)};
export const MARK_W = {MARK_W:g};
export const MARK_H = {MARK_H:g};
export const MARK_PATH = {json.dumps(MARK_D)};

/** Pixel-fitted cuts for marks shown below 32 px wide: render at exactly 16 / 24 px. */
export const MARK_SMALL_16 = {{ viewBox: "0 0 16 16", size: 16, d: {json.dumps(SMALL16_D)} }} as const;
export const MARK_SMALL_24 = {{ viewBox: "0 0 24 24", size: 24, d: {json.dumps(SMALL24_D)} }} as const;

/** Wordmark alone (artwork, never retype it), viewBox {WORD_VB}. */
export const WORDMARK_VIEWBOX = {json.dumps(WORD_VB)};
export const WORDMARK_PATH = {json.dumps(WORD_D)};

/**
 * Horizontal lockup cropped to the artwork (no clear space). Height = mark height; the
 * wordmark cap line sits at the W notch and its baseline on the W valley floors.
 */
export const LOCKUP_VIEWBOX = {json.dumps(LOCK_VB)};
export const LOCKUP_RATIO = {LOCK_W / MARK_H:.4f}; // width / height
export const LOCKUP_MARK_PATH = {json.dumps(LOCK_MARK_D)};
export const LOCKUP_WORDMARK_PATH = {json.dumps(LOCK_WORD_D)};

/** Clear space around mark or lockup: 0.3 x mark height. */
export const CLEAR_SPACE = 0.3;

export const LOGO_COLORS = {{
  /** flat platinum for the small cuts */
  flat: {json.dumps(FLAT)},
  cloud: {json.dumps(CLOUD)},
  navy: {json.dumps(NAVY)},
  /** platinum metal gradient, top -> bottom (dark grounds) */
  metal: {json.dumps([list(s) for s in METAL])} as [number, string][],
  /** gunmetal gradient, top -> bottom: the mark on light grounds (name in navy) */
  gunmetal: {json.dumps([list(s) for s in GUNMETAL])} as [number, string][],
}} as const;
"""
write("src/lib/logo-geometry.ts", ts)
