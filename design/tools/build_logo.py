"""Build every WaryMind logo asset from the fitted geometry.

Reads  design/tools/logo_geometry.json  (produced by logo_geometry.py)
Writes public/favicon.svg, public/logo-mark.svg, public/logo.svg,
       public/logo-white.svg, public/logo-orange.svg
       src/lib/logo-geometry.ts   (paths reused by Logo.astro / LiquidW.astro)

The wordmark is converted to outlines from Plus Jakarta Sans (wght 700) so the
standalone SVG files render identically without the webfont.

Usage:  python design/tools/build_logo.py
"""

from __future__ import annotations

import io
import json
import math
from pathlib import Path

from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

ROOT = Path(__file__).resolve().parents[2]
GEOM = json.loads((ROOT / "design/tools/logo_geometry.json").read_text())
FONT = ROOT / "node_modules/@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2"

R_TOP, R_BOT, R_NOTCH = 5.0, 6.2, 1.6

# Official brand palette (design/reference/brand-guidelines.webp)
BRAND_ORANGE = "#FF6A00"
BRAND_AMBER = "#FFA726"
DEEP_NAVY = "#0B1220"
SLATE = "#475569"
CLOUD = "#F3F4F6"
# Flat brand mark: front ribbons s2 (amber) / s4 (orange); back ribbon s3 is the
# shaded fold (sampled #CC4501 under s2 -> #E85200 at the bottom).
FLAT = {
    "s1": [(0, BRAND_ORANGE), (1, BRAND_ORANGE)],
    "s2": [(0, BRAND_AMBER), (1, BRAND_AMBER)],
    "s3": [(0, "#C94400"), (0.55, "#E04C00"), (1, "#EA5600")],
    "s4": [(0, BRAND_ORANGE), (1, BRAND_ORANGE)],
}


def fmt(v: float) -> str:
    s = f"{v:.2f}".rstrip("0").rstrip(".")
    return "0" if s == "-0" else s


def rounded_path(points, radii) -> str:
    n = len(points)
    segs = []
    for i in range(n):
        p = points[i]
        prv, nxt = points[i - 1], points[(i + 1) % n]
        r = radii[i]

        def toward(q):
            dx, dy = q[0] - p[0], q[1] - p[1]
            d = math.hypot(dx, dy)
            k = min(r, d / 2) / d
            return (p[0] + dx * k, p[1] + dy * k)

        segs.append((toward(prv), p, toward(nxt)))
    d = f"M{fmt(segs[0][2][0])} {fmt(segs[0][2][1])}"
    for a, v, b in segs[1:] + segs[:1]:
        d += f"L{fmt(a[0])} {fmt(a[1])}Q{fmt(v[0])} {fmt(v[1])} {fmt(b[0])} {fmt(b[1])}"
    return d + "Z"


sil = GEOM["silhouette"]
pts = [tuple(s["p"]) for s in sil]
radii = []
for s in sil:
    if s["kind"] == "notch":
        radii.append(R_NOTCH)
    elif s["p"][1] < 50:
        radii.append(R_TOP)
    else:
        radii.append(R_BOT)
SIL_D = rounded_path(pts, radii)
VB_W = GEOM["viewBox"][2]
VB_H = 100


def quad_d(q) -> str:
    return "M" + "L".join(f"{fmt(x)} {fmt(y)}" for x, y in q) + "Z"


QUADS = {k: quad_d(v) for k, v in GEOM["quads"].items()}

# Fold lines for the mono mark: front ribbons' left edges (L2, L4) from where they
# meet the back ribbon's left edge at the bottom up to the top notch.
_LP = GEOM["lines_px"]
_TX = GEOM["px_to_norm"]


def _cross_px(n1, n2):
    a1, b1 = _LP[n1]
    a2, b2 = _LP[n2]
    y = (a2 - a1) / (b1 - b2)
    return (a1 + b1 * y, y)


def _N(pt):
    return ((pt[0] - _TX["x0"]) * _TX["scale"], (pt[1] - _TX["top"]) * _TX["scale"])


FOLD_W = 2.6
FOLD_LINES = [
    (_N(_cross_px("L1", "L2")), _N(_cross_px("R1", "L2"))),
    (_N(_cross_px("L3", "L4")), _N(_cross_px("R3", "L4"))),
]

# ---------------------------------------------------------------- gradients
# Colours averaged from design/reference/logo.webp (7x7 px blocks).
GRADS = {
    "s1": [(0, "#FFC707"), (0.42, "#FF9C00"), (0.75, "#F56A00"), (1, "#D94A00")],
    "s2": [(0, "#FFCB24"), (0.45, "#FFA502"), (1, "#FF7A00")],
    "s3": [(0, "#C23C00"), (0.4, "#E84A00"), (0.75, "#FF5A00"), (1, "#FF7A0A")],
    "s4": [(0, "#FFB000"), (0.5, "#FF8500"), (1, "#FF5300")],
}
# gradient axes (viewBox units): roughly along each ribbon, light from top-left
AXES = {
    "s1": ((4, 0), (52, 100)),
    "s2": ((92, 0), (60, 100)),
    "s3": ((118, 0), (160, 100)),
    "s4": ((200, 0), (165, 100)),
}


def defs(prefix: str, mono: str | None = None) -> str:
    out = []
    if not mono:
        for k, stops in FLAT.items():
            (x1, y1), (x2, y2) = AXES[k]
            st = "".join(f'<stop offset="{o}" stop-color="{c}"/>' for o, c in stops)
            out.append(
                f'<linearGradient id="{prefix}{k}" gradientUnits="userSpaceOnUse" '
                f'x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}">{st}</linearGradient>'
            )
        out.append(
            f'<filter id="{prefix}sh" x="-20%" y="-20%" width="140%" height="140%">'
            f'<feGaussianBlur stdDeviation="2.2"/></filter>'
        )
    else:
        # mono: silhouette with knock-out fold lines along the front ribbons' left edges
        lines = "".join(
            f'<path d="M{fmt(a[0])} {fmt(a[1])}L{fmt(b[0])} {fmt(b[1])}" stroke="#000" '
            f'stroke-width="{FOLD_W}" stroke-linecap="round"/>' for a, b in FOLD_LINES
        )
        out.append(
            f'<mask id="{prefix}mono" maskUnits="userSpaceOnUse" x="-5" y="-5" width="{fmt(VB_W + 10)}" height="110">'
            f'<path d="{SIL_D}" fill="#fff"/>{lines}</mask>'
        )
    out.append(f'<clipPath id="{prefix}clip"><path d="{SIL_D}"/></clipPath>')
    return "<defs>" + "".join(out) + "</defs>"


def mark_body(prefix: str, mono: str | None = None) -> str:
    if mono:
        return f'<rect x="-5" y="-5" width="{fmt(VB_W + 10)}" height="110" fill="{mono}" mask="url(#{prefix}mono)"/>'
    return (
        f'<g clip-path="url(#{prefix}clip)">'
        f'<path d="{QUADS["s1"]}" fill="url(#{prefix}s1)"/>'
        f'<path d="{QUADS["s3"]}" fill="url(#{prefix}s3)"/>'
        # fold shadows cast by the front ribbons onto the back ribbons
        f'<g filter="url(#{prefix}sh)" fill="#7a2400" fill-opacity=".38">'
        f'<path d="{QUADS["s2"]}"/><path d="{QUADS["s4"]}"/></g>'
        f'<path d="{QUADS["s2"]}" fill="url(#{prefix}s2)"/>'
        f'<path d="{QUADS["s4"]}" fill="url(#{prefix}s4)"/>'
        "</g>"
    )


# ---------------------------------------------------------------- wordmark
def _font():
    font = TTFont(io.BytesIO(FONT.read_bytes()))
    return instancer.instantiateVariableFont(font, {"wght": 700})


_F = _font()
_GS = _F.getGlyphSet()
_CMAP = _F.getBestCmap()
_HMTX = _F["hmtx"]
UPM = _F["head"].unitsPerEm
WM_CAP = _F["OS/2"].sCapHeight or 0.7 * UPM


def glyphs_path(text: str, tracking_em: float = 0.0):
    pen = SVGPathPen(_GS)
    x = 0.0
    for ch in text:
        g = _CMAP[ord(ch)]
        _GS[g].draw(TransformPen(pen, (1, 0, 0, -1, x, 0)))
        x += _HMTX[g][0] + tracking_em * UPM
    return pen.getCommands(), x - tracking_em * UPM


def glyph_bounds(ch: str):
    from fontTools.pens.boundsPen import BoundsPen
    bp = BoundsPen(_GS)
    _GS[_CMAP[ord(ch)]].draw(bp)
    return bp.bounds  # xMin, yMin, xMax, yMax (font units, y up)


WM_D, WM_W = glyphs_path("WaryMind", tracking_em=-0.015)
REG_D, _ = glyphs_path("®")
REG_B = glyph_bounds("®")
D_B = glyph_bounds("d")

# Lockup proportions measured on design/reference/brand-guidelines.webp:
# cap height = 0.83 x mark height, cap top ~ mark top, gap = 0.185 x mark height,
# (R) = 0.23 x cap height, top-aligned with the caps, 0.15 x cap after the "d".
CAP_RATIO, GAP_RATIO, REG_RATIO, REG_GAP = 0.83, 0.185, 0.23, 0.15


def wordmark_group(fill: str, registered: bool = True) -> tuple[str, float]:
    """Return (<g>, total width) for the wordmark placed right of a 100-tall mark."""
    cap_target = CAP_RATIO * VB_H
    s = cap_target / WM_CAP
    tx = VB_W + GAP_RATIO * VB_H
    baseline = 2.0 + cap_target  # cap top ~2 units below mark top
    g = (
        f'<path transform="translate({fmt(tx)} {fmt(baseline)}) scale({s:.5f})" '
        f'd="{WM_D}" fill="{fill}"/>'
    )
    right = tx + (WM_W - (_HMTX[_CMAP[ord("d")]][0] - D_B[2])) * s  # ink right edge of "d"
    if registered:
        reg_h = (REG_B[3] - REG_B[1])
        rs = (REG_RATIO * cap_target) / reg_h
        rx = right + REG_GAP * cap_target - REG_B[0] * rs
        ry = baseline - cap_target - 1.0 + REG_B[3] * rs  # top of (R) slightly above cap top
        g += (
            f'<path transform="translate({fmt(rx)} {fmt(ry)}) scale({rs:.5f})" '
            f'd="{REG_D}" fill="{fill}"/>'
        )
        right = rx + REG_B[2] * rs
    return g, right


def svg(view_w: float, view_h: float, body: str, title: str, pad_x=0.0, pad_y=0.0, extra="") -> str:
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{fmt(-pad_x)} {fmt(-pad_y)} '
        f'{fmt(view_w + 2 * pad_x)} {fmt(view_h + 2 * pad_y)}" role="img" aria-label="{title}"{extra}>'
        f"<title>{title}</title>{body}</svg>\n"
    )


def write(rel: str, text: str) -> None:
    p = ROOT / rel
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(text, encoding="utf-8")
    print(f"wrote {rel} ({len(text)} bytes)")


# --- app icon / favicon: Deep Navy rounded square with the colour mark (brand sheet)
side = VB_W * 1.38
r = side * 0.225
ox, oy = (side - VB_W) / 2, (side - VB_H) / 2
icon_body = (
    f'<rect x="{fmt(-ox)}" y="{fmt(-oy)}" width="{fmt(side)}" height="{fmt(side)}" rx="{fmt(r)}" fill="{DEEP_NAVY}"/>'
    + defs("f") + mark_body("f")
)
write("public/favicon.svg", svg(VB_W, VB_H, icon_body, "WaryMind", pad_x=ox, pad_y=oy))

write("public/logo-mark.svg", svg(VB_W, VB_H, defs("m") + mark_body("m"), "WaryMind"))
write("public/logo-mark-mono.svg", svg(VB_W, VB_H, defs("n", DEEP_NAVY) + mark_body("n", DEEP_NAVY), "WaryMind"))

for name, text_fill, mono in [
    ("logo.svg", DEEP_NAVY, None),          # light backgrounds
    ("logo-white.svg", "#FFFFFF", None),    # dark backgrounds
    ("logo-orange.svg", BRAND_ORANGE, BRAND_ORANGE),
    ("logo-mono.svg", DEEP_NAVY, DEEP_NAVY),
]:
    wm, total_w = wordmark_group(text_fill)
    body = defs("l", mono) + mark_body("l", mono) + wm
    write(f"public/{name}", svg(total_w, VB_H, body, "WaryMind"))

# TS module for components
ts = f"""// AUTO-GENERATED by design/tools/build_logo.py — do not edit by hand.
// Geometry fitted from design/reference/logo.webp (IoU {GEOM['iou_sharp_vs_alpha']}),
// colours from design/reference/brand-guidelines.webp.

/** viewBox width of the W mark (height is always 100). */
export const MARK_W = {fmt(VB_W)};
export const MARK_H = 100;
export const MARK_VIEWBOX = `0 0 ${{MARK_W}} ${{MARK_H}}`;

/** Rounded union silhouette of the W. */
export const MARK_SILHOUETTE = {json.dumps(SIL_D)};

/** One quad per ribbon, extended past top/bottom — clip with the silhouette. */
export const MARK_RIBBONS = {{
  s1: {json.dumps(QUADS['s1'])}, // down-right, back
  s2: {json.dumps(QUADS['s2'])}, // up-right, front
  s3: {json.dumps(QUADS['s3'])}, // down-right, back
  s4: {json.dumps(QUADS['s4'])}, // up-right, front
}} as const;

/** Raw silhouette vertices (sharp), handy for highlights / effects. */
export const MARK_POINTS = {json.dumps({s['id']: s['p'] for s in sil})} as const;

/** Fold lines (front ribbons' left edges), used by the mono mark. */
export const MARK_FOLD_LINES = {json.dumps([[[round(a[0], 2), round(a[1], 2)], [round(b[0], 2), round(b[1], 2)]] for a, b in FOLD_LINES])} as const;

/** Official brand palette. */
export const BRAND = {json.dumps({"orange": BRAND_ORANGE, "amber": BRAND_AMBER, "navy": DEEP_NAVY, "slate": SLATE, "cloud": CLOUD})} as const;

/** Flat brand ribbon fills (official mark): offset/colour stops along each ribbon. */
export const MARK_FLAT = {json.dumps({k: {'stops': v, 'axis': AXES[k]} for k, v in FLAT.items()})} as const;

/** Legacy glossy gradients from the old 3D logo render (pre-brand-guidelines palette); not used by Logo or LiquidW. */
export const MARK_GRADIENTS = {json.dumps({k: {'stops': v, 'axis': AXES[k]} for k, v in GRADS.items()})} as const;

/** Wordmark outlines (Plus Jakarta Sans 700), baseline at y=0, units = font units. */
export const WORDMARK_PATH = {json.dumps(WM_D)};
export const WORDMARK_ADVANCE = {fmt(WM_W)};
export const WORDMARK_CAP = {WM_CAP};
"""
write("src/lib/logo-geometry.ts", ts)
