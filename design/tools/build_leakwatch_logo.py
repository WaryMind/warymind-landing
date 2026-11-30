"""Build the LeakWatch product logo: a turned, extruded droplet badge with a raised eye glyph.

It is drawn as a sibling of the SupremeHost logo (public/images/products/supremehost-logo.svg,
the supplied "sentinel" shield) so the two product tiles read as one family:

  same 48 x 48 box and optical size, same contact shadow, same light (upper left: thin lit left
  lip, thick dark right side), same layer order: back body, side facets, side sheen, outer lip,
  rim ring, recessed bevel, field, glyph glow, extruded glyph, glyph core highlight, specular
  edges. Body = LeakWatch violet (the leak-* ramp); glyph = the sentinel's exact cyan, shared by
  both products.

Geometry is built in screen space from a teardrop curve (x = sin t * sin(t/2), y = -cos t),
"turned" by a small vertical shear like the sentinel's front face, then offset/extruded edge by
edge. Every facet carries a hairline stroke in its own fill so neighbouring facets never show
anti-aliasing seams.

usage: python3 design/tools/build_leakwatch_logo.py
writes public/images/products/leakwatch-logo.svg
"""

from __future__ import annotations

import math
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "public" / "images" / "products" / "leakwatch-logo.svg"

# ---------------------------------------------------------------- layout (48 x 48 box)
N = 64  # segments around the droplet, equal arc length (the sentinel uses ~50 per side)
CX = 21.6  # front-face axis (sentinel 21.56)
TOP, BOTTOM = 6.2, 41.2  # front-face apex / bottom (sentinel front 5.64 .. 41.23)
WIDTH = 24.6  # front-face width
SHEAR = 0.09  # turn: y += SHEAR * (x - CX)  (right side sits lower, like the sentinel)
DEPTH = (3.4, -0.95)  # extrusion towards the back (sentinel ~ (3.26, -0.88))
LIP = 0.8  # raised outer lip around the rim (sentinel ~0.78)
RIM = 1.75  # rim ring width
BEVEL = 0.75  # recessed wall between rim and field
LIGHT = (-0.55, -0.83)  # towards the light (upper left)

# ---------------------------------------------------------------- colours
SIDE_DARK, SIDE_LIGHT = (30, 20, 74), (104, 76, 214)  # extrusion faces
LIP_DARK, LIP_LIGHT = (70, 44, 170), (206, 190, 255)  # outer lip (lit top-left)
WALL_DARK, WALL_LIGHT = (24, 16, 64), (128, 98, 246)  # recessed wall (lit bottom-right)
BACK = "#2a1d6b"
RIM_STOPS = [(0, "#c9b2ff"), (0.5, "#8b5cf6"), (1, "#6d3fe0")]
FIELD_STOPS = [(0, "#5b3fc0"), (0.6, "#2e1f73"), (1, "#22184a")]
CYAN_TOP = [(0, "#A5F3FC"), (0.5, "#67E8F9"), (1, "#22D3EE")]  # = sentinel d1-b-top
CYAN_SIDE = "#168393"  # = sentinel glyph sides (#158193 / #1b8496)
CYAN_GLOW = "#22D3EE"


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


# ---------------------------------------------------------------- droplet outline (clockwise)
def droplet() -> list[tuple[float, float]]:
    """Teardrop, resampled to equal arc length: t-uniform samples bunch up at the apex, and the
    inward offsets of those tiny edges cross each other (swallowtails)."""
    dense = []
    for i in range(4000):
        t = 2 * math.pi * i / 4000
        dense.append((math.sin(t) * math.sin(t / 2), -math.cos(t)))
    xs = [p[0] for p in dense]
    sx = WIDTH / (max(xs) - min(xs))
    sy = (BOTTOM - TOP) / 2
    dense = [(CX + x * sx, TOP + (y + 1) * sy) for x, y in dense]
    cum = [0.0]
    for a, b in zip(dense, dense[1:] + dense[:1]):
        cum.append(cum[-1] + math.dist(a, b))
    total, out, j = cum[-1], [], 0
    for k in range(N):  # k = 0 is the apex
        s = total * k / N
        while cum[j + 1] < s:
            j += 1
        a, b = dense[j], dense[(j + 1) % len(dense)]
        u = (s - cum[j]) / ((cum[j + 1] - cum[j]) or 1)
        out.append(turn(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u))
    return out


def area(poly) -> float:
    return 0.5 * sum(poly[i][0] * poly[i - 1][1] - poly[i - 1][0] * poly[i][1] for i in range(len(poly)))


def offset(poly, d):
    """Offset a convex polygon outward by d (negative = inward): intersect shifted edge lines."""
    n = len(poly)
    s = 1 if area(poly) > 0 else -1  # screen space (y down): area > 0 means clockwise on screen
    lines = []
    for i in range(n):
        (x1, y1), (x2, y2) = poly[i], poly[(i + 1) % n]
        ex, ey = x2 - x1, y2 - y1
        L = math.hypot(ex, ey)
        nx, ny = (-ey / L, ex / L) if s > 0 else (ey / L, -ex / L)  # outward normal
        lines.append(((x1 + nx * d, y1 + ny * d), (ex, ey)))

    def corners(ls):
        out = []
        for i in range(len(ls)):
            (p1, d1), (p2, d2) = ls[i - 1], ls[i]
            den = d1[0] * d2[1] - d1[1] * d2[0]
            if abs(den) < 1e-9:
                out.append(p2)
                continue
            t = ((p2[0] - p1[0]) * d2[1] - (p2[1] - p1[1]) * d2[0]) / den
            out.append((p1[0] + d1[0] * t, p1[1] + d1[1] * t))
        return out

    # an inward offset longer than a short edge flips that edge (swallowtail): drop flipped
    # edges and re-intersect their neighbours until every edge keeps its direction (convex input).
    # Dropped edges collapse to a point, so the result keeps one vertex per input vertex and
    # stays index-aligned with `poly` (ring_facets pairs vertices by index).
    keep = list(range(n))
    while True:
        out = corners([lines[i] for i in keep])
        m = len(keep)
        flipped = {
            keep[k] for k in range(m)
            if (out[(k + 1) % m][0] - out[k][0]) * lines[keep[k]][1][0]
            + (out[(k + 1) % m][1] - out[k][1]) * lines[keep[k]][1][1] < 0
        }
        if not flipped or m - len(flipped) < 3:
            break
        keep = [i for i in keep if i not in flipped]
    start = {i: out[k] for k, i in enumerate(keep)}  # corner at the start of each kept edge
    res = []
    for i in range(n):
        j = i
        while j % n not in start:  # dropped edge: collapse onto the next kept edge's start
            j += 1
        res.append(start[j % n])
    return res


def normals(poly):
    n = len(poly)
    s = 1 if area(poly) > 0 else -1
    res: list[tuple[float, float] | None] = []
    for i in range(n):
        (x1, y1), (x2, y2) = poly[i], poly[(i + 1) % n]
        ex, ey = x2 - x1, y2 - y1
        L = math.hypot(ex, ey)
        if L < 1e-9:  # edge collapsed by offset(): borrow a neighbour's normal below
            res.append(None)
            continue
        res.append((-ey / L, ex / L) if s > 0 else (ey / L, -ex / L))
    for i in range(n):
        if res[i] is None:
            res[i] = next(res[(i + k) % n] for k in range(1, n) if res[(i + k) % n] is not None)
    return res  # type: ignore[return-value]


FACETS = '<g stroke-width=".1" stroke-linejoin="round">'  # hairline seam stroke, set once per group


def facet(a1, a2, b2, b1, colour):
    return f'<path d="M{pts([a1, a2, b2, b1])}Z" fill="{colour}" stroke="{colour}"/>'


def ring_facets(outer, inner, dark, light, lit_sign=1):
    """One quad per edge between two offset outlines, shaded by its normal vs the light."""
    out = []
    for i, (nx, ny) in enumerate(normals(outer)):
        k = (nx * LIGHT[0] + ny * LIGHT[1]) * lit_sign
        j = (i + 1) % len(outer)
        out.append(facet(outer[i], outer[j], inner[j], inner[i], mix(dark, light, 0.5 + 0.5 * k)))
    return out


def hull(points):
    pts_ = sorted(set((round(x, 4), round(y, 4)) for x, y in points))

    def cross(o, a, b):
        return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])

    lower, upper = [], []
    for p in pts_:
        while len(lower) >= 2 and cross(lower[-2], lower[-1], p) <= 0:
            lower.pop()
        lower.append(p)
    for p in reversed(pts_):
        while len(upper) >= 2 and cross(upper[-2], upper[-1], p) <= 0:
            upper.pop()
        upper.append(p)
    return lower[:-1] + upper[:-1]


# ---------------------------------------------------------------- body
front = droplet()
lip = offset(front, LIP)
back = [(x + DEPTH[0], y + DEPTH[1]) for x, y in lip]
rim_in = offset(front, -RIM)
field = offset(front, -(RIM + BEVEL))  # from the front, not rim_in: never offset a collapsed edge

parts: list[str] = []
defs: list[str] = []


def lin(id_, stops, x1, y1, x2, y2):
    s = "".join(f'<stop offset="{o}" stop-color="{c}"/>' for o, c in stops)
    defs.append(f'<linearGradient id="{id_}" x1="{f(x1)}" y1="{f(y1)}" x2="{f(x2)}" y2="{f(y2)}" '
                f'gradientUnits="userSpaceOnUse">{s}</linearGradient>')


xs = [p[0] for p in lip]
ys = [p[1] for p in lip]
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
defs.append('<filter id="lw-blur" x="-30%" y="-60%" width="160%" height="220%">'
            '<feGaussianBlur stdDeviation="1"/></filter>')
defs.append('<filter id="lw-glow" x="-30%" y="-30%" width="160%" height="160%">'
            '<feGaussianBlur stdDeviation=".9"/></filter>')

silhouette = hull(lip + back)
defs.append(f'<path id="lw-sil" d="{path(silhouette)}"/>')
defs.append(f'<clipPath id="lw-fc"><path d="{path(field)}"/></clipPath>')

# contact shadow (= sentinel)
parts.append('<ellipse cx="26.2" cy="45" rx="12" ry="1.5" fill="#0B1220" opacity=".28" filter="url(#lw-blur)"/>')
parts.append(f'<use href="#lw-sil" fill="{BACK}"/>')

# extrusion sides: edges of the lip that face the depth direction
side = [FACETS]
for i, (nx, ny) in enumerate(normals(lip)):
    if nx * DEPTH[0] + ny * DEPTH[1] <= 0:
        continue
    j = (i + 1) % len(lip)
    k = nx * LIGHT[0] + ny * LIGHT[1]
    side.append(facet(lip[i], lip[j], back[j], back[i], mix(SIDE_DARK, SIDE_LIGHT, 0.55 + 0.6 * k)))
side.append("</g>")
parts += side
parts.append('<use href="#lw-sil" fill="url(#lw-side)"/>')

# raised outer lip (lit top-left), rim ring, recessed wall (lit bottom-right), field
parts += [FACETS] + ring_facets(lip, front, LIP_DARK, LIP_LIGHT) + ["</g>"]
parts.append(f'<path d="{path(front)}{path(list(reversed(rim_in)))}" fill="url(#lw-rim)" fill-rule="evenodd"/>')
parts += [FACETS] + ring_facets(rim_in, field, WALL_DARK, WALL_LIGHT, lit_sign=-1) + ["</g>"]
parts.append(f'<path d="{path(field)}" fill="url(#lw-fld)"/>')

# ---------------------------------------------------------------- eye glyph
# centred on the widest part of the field, sized like the sentinel's pulse (~14 wide)
EYE_CX, EYE_CY = CX + 0.15, TOP + (BOTTOM - TOP) * 0.64
EW, EH, ET = 7.3, 4.1, 1.8  # half width, half height, lid thickness
PUPIL = 2.25
M = 28


def lens(hw, hh):
    top = [(EYE_CX + hw * (2 * i / M - 1), EYE_CY - hh * (1 - (2 * i / M - 1) ** 2)) for i in range(M + 1)]
    bot = [(EYE_CX + hw * (1 - 2 * i / M), EYE_CY + hh * (1 - (1 - 2 * i / M) ** 2)) for i in range(1, M)]
    return [turn(x, y) for x, y in top + bot]


def circle(cx, cy, r, n=20):
    return [turn(cx + r * math.cos(2 * math.pi * i / n), cy + r * math.sin(2 * math.pi * i / n)) for i in range(n)]


outer_eye = lens(EW, EH)
inner_eye = lens(EW - ET * 1.45, EH - ET)
pupil = circle(EYE_CX, EYE_CY, PUPIL)
glyph_d = f"{path(outer_eye)}{path(list(reversed(inner_eye)))}{path(pupil)}"
defs.append(f'<path id="lw-eye" d="{glyph_d}" fill-rule="evenodd"/>')  # drawn once, reused

# glow under the glyph, clipped to the field (= sentinel pulse glow)
parts.append(f'<g clip-path="url(#lw-fc)"><path d="{glyph_d}" fill="{CYAN_GLOW}" stroke="{CYAN_GLOW}" '
             f'stroke-width="1.4" stroke-linejoin="round" opacity=".5" filter="url(#lw-glow)"/></g>')

# raised glyph: solid extrusion = stacked copies towards the lower right, then the lit top face
GLYPH_RISE = (-1.0, -0.26)  # top face sits up-left of its base (sentinel ~(-1.03, -0.25))
steps = 4
ext = ['<g fill="%s">' % CYAN_SIDE]
for s in range(steps, 0, -1):
    t = s / steps
    dx, dy = -GLYPH_RISE[0] * t, -GLYPH_RISE[1] * t
    ext.append(f'<use href="#lw-eye" transform="translate({f(dx)} {f(dy)})"/>')
ext.append("</g>")
parts += ext
gx = [p[0] for p in outer_eye]
gy = [p[1] for p in outer_eye]
lin("lw-top", CYAN_TOP, min(gx), min(gy) - 2, max(gx), max(gy) + 2)
parts.append('<use href="#lw-eye" fill="url(#lw-top)"/>')

# core highlight along the upper lid (= sentinel d1-b-core)
defs.append('<linearGradient id="lw-core" x1="14" y1="0" x2="29" y2="0" gradientUnits="userSpaceOnUse">'
            '<stop offset="0" stop-color="#E0FDFF" stop-opacity=".85"/>'
            '<stop offset=".5" stop-color="#CFFAFE" stop-opacity=".4"/>'
            '<stop offset="1" stop-color="#CFFAFE" stop-opacity=".12"/></linearGradient>')
mid_lid = lens(EW - ET * 0.72, EH - ET / 2)[: M // 2 + M // 4]
parts.append(f'<path d="M{pts(mid_lid)}" fill="none" stroke="url(#lw-core)" stroke-width=".26" '
             f'stroke-linecap="round" stroke-linejoin="round"/>')
parts.append(f'<circle cx="{f(turn(EYE_CX - 0.8, EYE_CY - 0.8)[0])}" cy="{f(turn(EYE_CX - 0.8, EYE_CY - 0.8)[1])}" '
             f'r=".55" fill="#ECFEFF" opacity=".9"/>')

# ---------------------------------------------------------------- specular edges (= sentinel)
lit = [i for i, (nx, ny) in enumerate(normals(front)) if nx * LIGHT[0] + ny * LIGHT[1] > 0.35]
if lit:
    # longest contiguous lit run on the upper left
    runs, cur = [], [lit[0]]
    for a, b in zip(lit, lit[1:]):
        if b == a + 1:
            cur.append(b)
        else:
            runs.append(cur)
            cur = [b]
    runs.append(cur)
    if len(runs) > 1 and runs[0][0] == 0 and runs[-1][-1] == len(front) - 1:
        runs[0] = runs[-1] + runs[0]
        runs.pop()
    run = max(runs, key=len)
    seg = [front[i] for i in run] + [front[(run[-1] + 1) % len(front)]]
    parts.append(f'<path d="M{pts(seg)}" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width=".32" '
                 f'stroke-linecap="round" stroke-linejoin="round"/>')
    seg2 = [lip[i] for i in run[: max(2, len(run) // 2)]]
    parts.append(f'<path d="M{pts(seg2)}" fill="none" stroke="#fff" stroke-opacity=".38" stroke-width=".28" '
                 f'stroke-linecap="round" stroke-linejoin="round"/>')
parts.append('<use href="#lw-sil" fill="none" stroke="url(#lw-edge)" stroke-width=".26" stroke-linejoin="round"/>')

svg = ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">\n<defs>'
       + "".join(defs) + "</defs>\n" + "\n".join(parts) + "\n</svg>\n")
OUT.write_text(svg, encoding="utf-8", newline="\n")
print(f"wrote {OUT.relative_to(ROOT)} ({len(svg.encode())} bytes)")
bx = [p[0] for p in silhouette]
by = [p[1] for p in silhouette]
print(f"body x {min(bx):.2f}..{max(bx):.2f}  y {min(by):.2f}..{max(by):.2f}  (sentinel 9.61..38.39, 2.6..43.1)")
print(f"eye width {max(gx) - min(gx):.2f}  (sentinel pulse ~14.2)")
