"""Build the LeakWatch product logo: a turned, extruded hexagon badge holding a device stack.

Concept (owner's reference): a hexagon framing the testbed it watches — a switch on top, a
server below and the BMC chip they report to, linked by a data trace. Drawn as a sibling of the
SupremeHost logo (public/images/products/supremehost-logo.svg, the supplied "sentinel" shield):

  same 48 x 48 box and optical size, contact shadow, light from the upper left (lit lip on the
  left, thick dark extrusion on the right), layer order: back body, side facets, side sheen, outer
  lip, rim ring, recessed wall, field, glyph glow, glyph, specular edges.
  Body = LeakWatch violet (leak-*). Device slabs = lavender metal; port LEDs, trace and chip =
  the family cyan shared with the sentinel's pulse (#A5F3FC / #67E8F9 / #22D3EE).
  The hexagon stands on a point (WaryMind's own hexagon lies flat), so it relates to the parent
  mark without copying it.

The badge outline is a convex hexagon, so offsets are exact and every bevel is one crisp facet.
Every facet carries a hairline stroke in its own fill so neighbouring facets never show seams.

usage: python3 design/tools/build_leakwatch_logo.py
writes public/images/products/leakwatch-logo.svg
"""

from __future__ import annotations

import math
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "public" / "images" / "products" / "leakwatch-logo.svg"

# ---------------------------------------------------------------- layout (48 x 48 box)
CX, CY = 21.6, 23.6  # badge centre (sentinel's front axis 21.56)
R = 15.8  # hexagon circumradius, pointy top: y 7.8 .. 39.4
SHEAR = 0.09  # turn: y += SHEAR * (x - CX) (right side sits lower, like the sentinel)
DEPTH = (3.4, -0.95)  # extrusion towards the back (sentinel ~ (3.26, -0.88))
LIP = 0.8  # raised outer lip
RIM = 1.7  # rim ring width
BEVEL = 0.75  # recessed wall between rim and field
LIGHT = (-0.55, -0.83)  # towards the light (upper left)

# ---------------------------------------------------------------- colours
SIDE_DARK, SIDE_LIGHT = (30, 20, 74), (104, 76, 214)  # extrusion faces
LIP_DARK, LIP_LIGHT = (70, 44, 170), (206, 190, 255)  # outer lip (lit top-left)
WALL_DARK, WALL_LIGHT = (24, 16, 64), (128, 98, 246)  # recessed wall (lit bottom-right)
BACK = "#2a1d6b"
RIM_STOPS = [(0, "#c9b2ff"), (0.5, "#8b5cf6"), (1, "#6d3fe0")]
FIELD_STOPS = [(0, "#4a33a8"), (0.6, "#251a63"), (1, "#1b1347")]
SLAB_TOP = [(0, "#E4DBFF"), (1, "#A895F7")]  # device top faces (lavender metal, lit)
SLAB_FRONT = [(0, "#7A67E0"), (1, "#3E2F96")]  # device front faces
SLAB_SIDE = "#2B206C"  # device right faces
CYAN, CYAN_DEEP = "#67E8F9", "#22D3EE"
CHIP_BODY = "#140f3a"


def f(v: float) -> str:
    return f"{round(v, 2):g}"


def pts(poly) -> str:
    return " ".join(f"{f(x)} {f(y)}" for x, y in poly)


def path(poly) -> str:
    return f"M{pts(poly)}Z"


def mix(a, b, t):
    t = max(0.0, min(1.0, t))
    return "#%02x%02x%02x" % tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))


def turn(x, y):
    return x, y + SHEAR * (x - CX)


def area(poly) -> float:
    return 0.5 * sum(poly[i][0] * poly[i - 1][1] - poly[i - 1][0] * poly[i][1] for i in range(len(poly)))


def normals(poly):
    s = 1 if area(poly) > 0 else -1
    out = []
    for i in range(len(poly)):
        (x1, y1), (x2, y2) = poly[i], poly[(i + 1) % len(poly)]
        ex, ey = x2 - x1, y2 - y1
        L = math.hypot(ex, ey)
        out.append((-ey / L, ex / L) if s > 0 else (ey / L, -ex / L))
    return out


def offset(poly, d):
    """Offset a convex polygon outward by d (negative = inward): intersect the shifted edges."""
    n = len(poly)
    lines = []
    for i, (nx, ny) in enumerate(normals(poly)):
        (x1, y1), (x2, y2) = poly[i], poly[(i + 1) % n]
        lines.append(((x1 + nx * d, y1 + ny * d), (x2 - x1, y2 - y1)))
    out = []
    for i in range(n):
        (p1, d1), (p2, d2) = lines[i - 1], lines[i]
        den = d1[0] * d2[1] - d1[1] * d2[0]
        t = ((p2[0] - p1[0]) * d2[1] - (p2[1] - p1[1]) * d2[0]) / den
        out.append((p1[0] + d1[0] * t, p1[1] + d1[1] * t))
    return out


def hull(points):
    p = sorted(set((round(x, 4), round(y, 4)) for x, y in points))

    def cross(o, a, b):
        return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])

    lo, up = [], []
    for q in p:
        while len(lo) >= 2 and cross(lo[-2], lo[-1], q) <= 0:
            lo.pop()
        lo.append(q)
    for q in reversed(p):
        while len(up) >= 2 and cross(up[-2], up[-1], q) <= 0:
            up.pop()
        up.append(q)
    return lo[:-1] + up[:-1]


FACETS = '<g stroke-width=".1" stroke-linejoin="round">'  # hairline seam stroke, set once per group


def facet(a1, a2, b2, b1, colour):
    return f'<path d="M{pts([a1, a2, b2, b1])}Z" fill="{colour}" stroke="{colour}"/>'


def ring_facets(outer, inner, dark, light, lit_sign=1):
    out = []
    for i, (nx, ny) in enumerate(normals(outer)):
        k = (nx * LIGHT[0] + ny * LIGHT[1]) * lit_sign
        j = (i + 1) % len(outer)
        out.append(facet(outer[i], outer[j], inner[j], inner[i], mix(dark, light, 0.5 + 0.5 * k)))
    return out


defs: list[str] = []
parts: list[str] = []


def lin(id_, stops, x1, y1, x2, y2):
    s = "".join(f'<stop offset="{o}" stop-color="{c}"/>' for o, c in stops)
    defs.append(f'<linearGradient id="{id_}" x1="{f(x1)}" y1="{f(y1)}" x2="{f(x2)}" y2="{f(y2)}" '
                f'gradientUnits="userSpaceOnUse">{s}</linearGradient>')


# ---------------------------------------------------------------- body: pointy-top hexagon
front = [turn(CX + R * math.cos(math.radians(a)), CY + R * math.sin(math.radians(a)))
         for a in (-90, -30, 30, 90, 150, 210)]
lip = offset(front, LIP)
back = [(x + DEPTH[0], y + DEPTH[1]) for x, y in lip]
rim_in = offset(front, -RIM)
field = offset(front, -(RIM + BEVEL))
silhouette = hull(lip + back)

xs, ys = [p[0] for p in lip], [p[1] for p in lip]
lin("lw-rim", RIM_STOPS, min(xs) + 1, min(ys), max(xs) - 2, max(ys) - 2)
lin("lw-fld", FIELD_STOPS, min(xs) + 4, min(ys) + 6, max(xs) - 6, max(ys) - 4)
defs.append('<linearGradient id="lw-side" x1="0" y1="2" x2="0" y2="44" gradientUnits="userSpaceOnUse">'
            '<stop offset="0" stop-color="#C9B2FF" stop-opacity=".32"/>'
            '<stop offset=".45" stop-color="#C9B2FF" stop-opacity=".04"/>'
            '<stop offset="1" stop-color="#C9B2FF" stop-opacity="0"/></linearGradient>')
defs.append('<linearGradient id="lw-edge" x1="15" y1="0" x2="39" y2="0" gradientUnits="userSpaceOnUse">'
            '<stop offset="0" stop-color="#D9CCFF" stop-opacity="0"/>'
            '<stop offset=".5" stop-color="#D9CCFF" stop-opacity=".3"/>'
            '<stop offset="1" stop-color="#D9CCFF" stop-opacity=".6"/></linearGradient>')
defs.append('<filter id="lw-blur" x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation="1"/></filter>')
defs.append('<filter id="lw-glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation=".8"/></filter>')
defs.append(f'<path id="lw-sil" d="{path(silhouette)}"/>')
defs.append(f'<clipPath id="lw-fc"><path d="{path(field)}"/></clipPath>')

parts.append('<ellipse cx="26.2" cy="45" rx="12" ry="1.5" fill="#0B1220" opacity=".28" filter="url(#lw-blur)"/>')
parts.append(f'<use href="#lw-sil" fill="{BACK}"/>')
side = [FACETS]
for i, (nx, ny) in enumerate(normals(lip)):
    if nx * DEPTH[0] + ny * DEPTH[1] <= 0:
        continue
    j = (i + 1) % len(lip)
    k = nx * LIGHT[0] + ny * LIGHT[1]
    side.append(facet(lip[i], lip[j], back[j], back[i], mix(SIDE_DARK, SIDE_LIGHT, 0.55 + 0.6 * k)))
parts += side + ["</g>"]
parts.append('<use href="#lw-sil" fill="url(#lw-side)"/>')
parts += [FACETS] + ring_facets(lip, front, LIP_DARK, LIP_LIGHT) + ["</g>"]
parts.append(f'<path d="{path(front)}{path(list(reversed(rim_in)))}" fill="url(#lw-rim)" fill-rule="evenodd"/>')
parts += [FACETS] + ring_facets(rim_in, field, WALL_DARK, WALL_LIGHT, lit_sign=-1) + ["</g>"]
parts.append(f'<path d="{path(field)}" fill="url(#lw-fld)"/>')


# ---------------------------------------------------------------- glyph: switch, server, BMC chip
G_SCALE, G_SHIFT = 1.1, (-0.35, 0.55)  # glyph size and offset inside the field


def P(dx, dy):
    """Glyph point in badge-local units (relative to the centre), turned like the badge."""
    return turn(CX + G_SHIFT[0] + dx * G_SCALE, CY + G_SHIFT[1] + dy * G_SCALE)


ISO = (1.8, -1.3)  # top / right faces recede up and to the right
X0, X1 = -6.8, 5.2  # slab front, left / right


def slab(name: str, y0: float, y1: float) -> list[str]:
    fl, fr = P(X0, y0), P(X1, y0)  # front top edge
    bl, br = P(X0, y1), P(X1, y1)  # front bottom edge
    tl, tr = P(X0 + ISO[0], y0 + ISO[1]), P(X1 + ISO[0], y0 + ISO[1])
    rb = P(X1 + ISO[0], y1 + ISO[1])
    lin(f"lw-{name}-top", SLAB_TOP, tl[0], tl[1], fr[0], fr[1])
    lin(f"lw-{name}-front", SLAB_FRONT, fl[0], fl[1], bl[0], bl[1])
    return [
        f'<path d="{path([fr, tr, rb, br])}" fill="{SLAB_SIDE}"/>',
        f'<path d="{path([fl, fr, br, bl])}" fill="url(#lw-{name}-front)"/>',
        f'<path d="{path([tl, tr, fr, fl])}" fill="url(#lw-{name}-top)"/>',
        f'<path d="M{pts([fl, fr])}" stroke="#fff" stroke-opacity=".55" stroke-width=".18" stroke-linecap="round"/>',
    ]


def led(dx, dy, w=0.95, h=0.7):
    a, b, c, d = P(dx, dy), P(dx + w, dy), P(dx + w, dy + h), P(dx, dy + h)
    return f'<path d="{path([a, b, c, d])}" fill="{CYAN}"/>'


glyph: list[str] = []
glow: list[str] = []

# switch: a row of port LEDs
SW0, SW1 = -6.2, -3.0
glyph += slab("sw", SW0, SW1)
for k in range(5):
    x = X0 + 1.0 + k * 1.55
    glyph.append(led(x, -5.0))
    gx, gy = P(x + 0.47, -4.65)
    glow.append(f'<circle cx="{f(gx)}" cy="{f(gy)}" r=".9"/>')

# server: a drive slot and two status LEDs
SV0, SV1 = -1.4, 2.4
glyph += slab("sv", SV0, SV1)
s0, s1 = P(X0 + 1.0, 0.5), P(X0 + 6.4, 0.5)
glyph.append(f'<path d="M{pts([s0, s1])}" stroke="#1d1650" stroke-width=".55" stroke-linecap="round"/>')
for x in (X1 - 3.0, X1 - 1.6):
    glyph.append(led(x, 0.15, 0.75, 0.7))
    gx, gy = P(x + 0.37, 0.5)
    glow.append(f'<circle cx="{f(gx)}" cy="{f(gy)}" r=".8"/>')

# data trace: server -> BMC chip
CHIP_C, CHIP_S = (-0.6, 6.7), 4.4
t0, t1 = P(CHIP_C[0], SV1 + 0.25), P(CHIP_C[0], CHIP_C[1] - CHIP_S / 2 - 0.05)
glyph.append(f'<path d="M{pts([t0, t1])}" stroke="{CYAN}" stroke-width=".42" stroke-linecap="round"/>')
glow.append(f'<path d="M{pts([t0, t1])}" stroke="{CYAN_DEEP}" stroke-width="1.1" fill="none"/>')

# BMC chip: body, die and pins on the left, right and bottom
cx, cy, h = CHIP_C[0], CHIP_C[1], CHIP_S / 2
body = [P(cx - h, cy - h), P(cx + h, cy - h), P(cx + h, cy + h), P(cx - h, cy + h)]
die = [P(cx - h * 0.45, cy - h * 0.45), P(cx + h * 0.45, cy - h * 0.45),
       P(cx + h * 0.45, cy + h * 0.45), P(cx - h * 0.45, cy + h * 0.45)]
pins = []
for o in (-h * 0.42, h * 0.42):
    pins += [(P(cx - h, cy + o), P(cx - h - 1.0, cy + o)), (P(cx + h, cy + o), P(cx + h + 1.0, cy + o)),
             (P(cx + o, cy + h), P(cx + o, cy + h + 1.0))]
glyph.append(f'<path d="{"".join(f"M{pts([a, b])}" for a, b in pins)}" stroke="{CYAN}" stroke-width=".38" stroke-linecap="round"/>')
glyph.append(f'<path d="{path(body)}" fill="{CHIP_BODY}" stroke="{CYAN}" stroke-width=".42" stroke-linejoin="round"/>')
glyph.append(f'<path d="{path(die)}" fill="{CYAN_DEEP}" fill-opacity=".85"/>')
gx, gy = P(cx, cy)
glow.append(f'<circle cx="{f(gx)}" cy="{f(gy)}" r="2.6"/>')

# glow under the lit parts, clipped to the field
parts.append(f'<g clip-path="url(#lw-fc)" fill="{CYAN_DEEP}" stroke="none" opacity=".55" filter="url(#lw-glow)">'
             + "".join(glow) + "</g>")
parts.append('<g fill="none">' + "".join(glyph) + "</g>")

# ---------------------------------------------------------------- specular edges (= sentinel)
lit = [i for i, (nx, ny) in enumerate(normals(front)) if nx * LIGHT[0] + ny * LIGHT[1] > 0.35]
for i in lit:
    a, b = front[i], front[(i + 1) % len(front)]
    parts.append(f'<path d="M{pts([a, b])}" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width=".32" stroke-linecap="round"/>')
    a, b = lip[i], lip[(i + 1) % len(lip)]
    parts.append(f'<path d="M{pts([a, b])}" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width=".26" stroke-linecap="round"/>')
parts.append('<use href="#lw-sil" fill="none" stroke="url(#lw-edge)" stroke-width=".26" stroke-linejoin="round"/>')

svg = ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">\n<defs>'
       + "".join(defs) + "</defs>\n" + "\n".join(parts) + "\n</svg>\n")
OUT.write_text(svg, encoding="utf-8", newline="\n")
print(f"wrote {OUT.relative_to(ROOT)} ({len(svg.encode())} bytes)")
bx, by = [p[0] for p in silhouette], [p[1] for p in silhouette]
print(f"body x {min(bx):.2f}..{max(bx):.2f}  y {min(by):.2f}..{max(by):.2f}  (sentinel 9.61..38.39, 2.6..43.1)")
fx = [p[0] for p in field]
print(f"field width {max(fx) - min(fx):.2f}; glyph x {X0:+} .. {X1 + ISO[0]:+} around the centre")
