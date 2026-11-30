"""Build the WaryMind IR product logo from the WaryMind master artwork.

Nothing is redrawn. The IR logo is the hexagon W mark, unchanged, followed by the letters I and R
taken verbatim from the custom WARYMIND wordmark (its I and its R, counter included). The letters
are placed by the master lockup's own rules (brand-kit/BRAND.md §2, src/lib/logo-geometry.ts):

  letter scale     0.69282 of the wordmark (cap line on the W notch y 51.96,
                   baseline on the W valley floors y 121.24, mark height 173.21)
  mark -> letters  51.96 = 0.3 x mark height (same gap as mark -> WARYMIND)
  I -> R           21.75 wordmark units stem to stem (the wordmark's own letter gap)
  WARYMIND -> IR   word space 34.64 = 0.5 x cap height (full lockup only)

Two lockups:
  compact   [mark] IR             product tile, sidebars, favicons of the product (>= 20 px tall)
  full      [mark] WARYMIND IR    headers, decks, press (>= 28 px tall)

Colours follow build_logo.py (Platinum palette):
  dark grounds   mark = platinum metal gradient; IR = Cloud (compact) / metal (full);
                 WARYMIND = Cloud
  light grounds  metal parts = gunmetal gradient (#5A616C -> #3A3F48 -> #1C2027), text = Deep Navy
  mono           currentColor

Writes
  src/lib/ir-logo-geometry.ts                 paths + ratios for src/components/IrLogo.astro
  design/exports/warymind-ir/*.svg            standalone files, cropped to the artwork
                                              (keep X = 0.3 x mark height clear around them)

Reads src/lib/logo-geometry.ts, so run it after build_logo.py:
usage: python3 design/tools/build_ir_logo.py
"""

from __future__ import annotations

import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
GEOM = (ROOT / "src" / "lib" / "logo-geometry.ts").read_text(encoding="utf-8")


def const(name: str) -> str:
    m = re.search(rf'export const {name} = "([^"]+)"', GEOM)
    assert m, name
    return m.group(1)


MARK_D = const("MARK_PATH")
WORDMARK_D = const("WORDMARK_PATH")
LOCK_MARK_D = const("LOCKUP_MARK_PATH")
LOCK_WORD_D = const("LOCKUP_WORDMARK_PATH")
LOCK_VB = [float(v) for v in const("LOCKUP_VIEWBOX").split()]

MARK_W, MARK_H = 200.0, 173.21
CAP_Y = 51.96  # W notch: cap line of the lockup letters
SCALE = 0.69282  # wordmark -> lockup (cap height 100 -> 69.28)
GAP = 51.96  # mark -> letters, 0.3 x mark height
LETTER_GAP = 21.75  # stem to stem, wordmark units
WORD_SPACE = 0.5 * 69.28  # WARYMIND -> IR, lockup units

METAL = [(0, "#FFFFFF"), (0.55, "#D5DAE1"), (1, "#9AA1AB")]
CLOUD = "#F3F4F6"
NAVY = "#0B1220"
GUNMETAL = [(0, "#5A616C"), (0.55, "#3A3F48"), (1, "#1C2027")]  # = LOGO_COLORS.gunmetal

NUM = r"-?\d+(?:\.\d+)?"


def subpaths(d: str) -> list[str]:
    return ["M" + p for p in d.split("M") if p.strip()]


def bbox_x(d: str) -> tuple[float, float]:
    xs = [float(v) for v in re.findall(NUM, d)][0::2]
    return min(xs), max(xs)


def fmt(v: float) -> str:
    return f"{round(v, 2):g}"


def transform(d: str, dx: float, s: float, tx: float, ty: float) -> str:
    """Absolute M/L/C/Z paths only (true for the masters): map every x,y pair."""
    out: list[str] = []
    nums: list[float] = []

    def flush() -> None:
        while nums:
            x, y = nums.pop(0), nums.pop(0)
            out.append(f"{fmt((x + dx) * s + tx)} {fmt(y * s + ty)}")

    for tok in re.findall(rf"[MLCZ]|{NUM}", d):
        if tok in "MLCZ":
            flush()
            out.append(tok)
        else:
            nums.append(float(tok))
    flush()
    return re.sub(r"([MLCZ]) ", r"\1", " ".join(out)).replace(" Z", "Z")


# --- the brand's own I and R ------------------------------------------------------------------
subs = subpaths(WORDMARK_D)
GLYPH_I = [p for p in subs if p.startswith("M568.29 0")]
GLYPH_R = [p for p in subs if p.startswith("M232.79 0") or p.startswith("M250.79 15.84")]
assert len(GLYPH_I) == 1 and len(GLYPH_R) == 2, "wordmark geometry changed: update the glyph picks"
i_x0, i_x1 = bbox_x(GLYPH_I[0])
r_x0, r_x1 = bbox_x(GLYPH_R[0])
IR_W_UNITS = (i_x1 - i_x0) + LETTER_GAP + (r_x1 - r_x0)  # 129.75
IR_W = IR_W_UNITS * SCALE


def ir_letters(tx: float, ty: float) -> str:
    i = transform(GLYPH_I[0], -i_x0, SCALE, tx, ty)
    r = "".join(transform(p, -r_x0 + (i_x1 - i_x0) + LETTER_GAP, SCALE, tx, ty) for p in GLYPH_R)
    return i + r


# --- compact: mark + IR (viewBox 0 0 W 173.21) --------------------------------------------------
COMPACT_IR_D = ir_letters(MARK_W + GAP, CAP_Y)
COMPACT_W = MARK_W + GAP + IR_W
COMPACT_VB = f"0 0 {fmt(COMPACT_W)} {fmt(MARK_H)}"

# --- full: master lockup + word space + IR (master lockup coordinates) --------------------------
word_end = LOCK_VB[0] + LOCK_VB[2]  # 870.51, right edge of WARYMIND
FULL_IR_D = ir_letters(word_end + WORD_SPACE, LOCK_VB[1] + CAP_Y)
FULL_W = LOCK_VB[2] + WORD_SPACE + IR_W
FULL_VB = f"{fmt(LOCK_VB[0])} {fmt(LOCK_VB[1])} {fmt(FULL_W)} {fmt(MARK_H)}"


# --- files --------------------------------------------------------------------------------------
def write(rel: str, text: str) -> None:
    p = ROOT / rel
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(text, encoding="utf-8", newline="\n")
    print("wrote", rel)


def doc(vb: str, body: str, w: float, h: float, title: str) -> str:
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" width="{fmt(w)}" height="{fmt(h)}" '
        f'role="img" aria-label="{title}"><title>{title}</title>{body}</svg>\n'
    )


metal_defs = (
    '<defs><linearGradient id="ir-metal" x1="0" y1="0" x2="0" y2="1">'
    + "".join(f'<stop offset="{o}" stop-color="{c}"/>' for o, c in METAL)
    + "</linearGradient></defs>"
)
M = 'fill="url(#ir-metal)"'
gun_defs = (
    '<defs><linearGradient id="ir-gunmetal" x1="0" y1="0" x2="0" y2="1">'
    + "".join(f'<stop offset="{o}" stop-color="{c}"/>' for o, c in GUNMETAL)
    + "</linearGradient></defs>"
)
G = 'fill="url(#ir-gunmetal)"'
NAME = "WaryMind IR"
OUT = "design/exports/warymind-ir"

write(
    f"{OUT}/warymind-ir-compact-dark.svg",
    doc(COMPACT_VB, f'{metal_defs}<path {M} d="{MARK_D}"/><path fill="{CLOUD}" d="{COMPACT_IR_D}"/>',
        COMPACT_W, MARK_H, NAME),
)
write(f"{OUT}/warymind-ir-compact-light.svg",
      doc(COMPACT_VB, f'{gun_defs}<path {G} d="{MARK_D}"/><path fill="{NAVY}" d="{COMPACT_IR_D}"/>',
          COMPACT_W, MARK_H, NAME))
write(f"{OUT}/warymind-ir-compact-mono.svg",
      doc(COMPACT_VB, f'<path fill="currentColor" d="{MARK_D}{COMPACT_IR_D}"/>', COMPACT_W, MARK_H, NAME))
write(
    f"{OUT}/warymind-ir-lockup-dark.svg",
    doc(FULL_VB, f'{metal_defs}<path {M} d="{LOCK_MARK_D}"/><path fill="{CLOUD}" d="{LOCK_WORD_D}"/>'
        f'<path {M} d="{FULL_IR_D}"/>', FULL_W, MARK_H, NAME),
)
write(f"{OUT}/warymind-ir-lockup-light.svg",
      doc(FULL_VB, f'{gun_defs}<path {G} d="{LOCK_MARK_D}"/><path fill="{NAVY}" d="{LOCK_WORD_D}"/>'
          f'<path {G} d="{FULL_IR_D}"/>', FULL_W, MARK_H, NAME))
write(f"{OUT}/warymind-ir-lockup-mono.svg",
      doc(FULL_VB, f'<path fill="currentColor" d="{LOCK_MARK_D}{LOCK_WORD_D}{FULL_IR_D}"/>',
          FULL_W, MARK_H, NAME))

ts = f'''// AUTO-GENERATED by design/tools/build_ir_logo.py from src/lib/logo-geometry.ts — do not edit.
// WaryMind IR product logo: the master hexagon W mark (unchanged) + the wordmark's own I and R,
// placed by the master lockup rules. Colours: see src/components/IrLogo.astro.

/** Compact lockup [mark] IR. Mark path = MARK_PATH (logo-geometry.ts) at the origin. */
export const IR_COMPACT_VIEWBOX = "{COMPACT_VB}";
export const IR_COMPACT_RATIO = {round(COMPACT_W / MARK_H, 4)}; // width / height
export const IR_COMPACT_LETTERS_PATH = "{COMPACT_IR_D}";

/** Full lockup [mark] WARYMIND IR, in master lockup coordinates (LOCKUP_MARK_PATH + LOCKUP_WORDMARK_PATH). */
export const IR_FULL_VIEWBOX = "{FULL_VB}";
export const IR_FULL_RATIO = {round(FULL_W / MARK_H, 4)}; // width / height
export const IR_FULL_LETTERS_PATH = "{FULL_IR_D}";
'''
write("src/lib/ir-logo-geometry.ts", ts)
