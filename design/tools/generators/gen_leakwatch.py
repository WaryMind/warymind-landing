"""Generator for public/images/products/leakwatch.svg (dev-only, not shipped).

All geometry is authored in mockup crop pixels (design/reference/crop-card-leak.png,
624x420 = 2x of the card) and mapped into the 480x320 viewBox by one group transform.
"""
import sys

OUT = sys.argv[1] if len(sys.argv) > 1 else "leakwatch.svg"

# crop -> viewBox mapping
S = 1.04
TX, TY = -170.0, 12.0


def f(v):
    s = f"{v:.1f}"
    if s.endswith(".0"):
        s = s[:-2]
    if s.startswith("0."):
        s = s[1:]
    elif s.startswith("-0."):
        s = "-" + s[2:]
    return s


def f2(v):
    s = f"{v:.2f}".rstrip("0").rstrip(".")
    if s.startswith("0."):
        s = s[1:]
    return s or "0"


def pts(*ps):
    return " ".join(f"{f(x)} {f(y)}" for x, y in ps)


def lerp(p, q, t):
    return (p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t)


# ---- box vertices (crop px) ----
L = (300, 107)   # top-left
B = (475, 68)    # top-back
R = (618, 121)   # top-right
F = (452, 160)   # top-front
BL = (302, 176)
BF = (453, 231)
BR = (618, 192)
BB = (475, 136)  # hidden back-bottom (for shadow footprint)


def top(a, b):
    """bilinear point on the top face. a: L->F, b: L->B (F->R)."""
    p = lerp(lerp(L, F, a), lerp(B, R, a), b)
    return p


def lface(a, t):
    return lerp(lerp(L, F, a), lerp(BL, BF, a), t)


def rface(c, t):
    return lerp(lerp(F, R, c), lerp(BF, BR, c), t)


def rounded_poly(ps, r):
    """closed path through ps with corners rounded by distance r (quadratic)."""
    n = len(ps)
    d = []
    for i in range(n):
        p0, p1, p2 = ps[i - 1], ps[i], ps[(i + 1) % n]
        a = lerp(p1, p0, r / ((p1[0] - p0[0]) ** 2 + (p1[1] - p0[1]) ** 2) ** 0.5)
        b = lerp(p1, p2, r / ((p1[0] - p2[0]) ** 2 + (p1[1] - p2[1]) ** 2) ** 0.5)
        d.append(("M" if i == 0 else "L") + f"{f(a[0])} {f(a[1])}Q{f(p1[0])} {f(p1[1])} {f(b[0])} {f(b[1])}")
    return "".join(d) + "Z"


def lin(id_, p1, p2, stops, units_user=True):
    s = "".join(
        f'<stop offset="{f2(o)}" stop-color="{c}"' + (f' stop-opacity="{f2(op)}"' if op != 1 else "") + "/>"
        for o, c, op in stops
    )
    u = ' gradientUnits="userSpaceOnUse"' if units_user else ""
    return f'<linearGradient id="{id_}"{u} x1="{f(p1[0])}" y1="{f(p1[1])}" x2="{f(p2[0])}" y2="{f(p2[1])}">{s}</linearGradient>'


def rad(id_, c, r, stops, fr=None, sx=1.0, sy=1.0):
    s = "".join(
        f'<stop offset="{f2(o)}" stop-color="{col}"' + (f' stop-opacity="{f2(op)}"' if op != 1 else "") + "/>"
        for o, col, op in stops
    )
    tr = ""
    if sx != 1 or sy != 1:
        tr = f' gradientTransform="matrix({f2(sx)} 0 0 {f2(sy)} {f(c[0]*(1-sx))} {f(c[1]*(1-sy))})"'
    return f'<radialGradient id="{id_}" gradientUnits="userSpaceOnUse" cx="{f(c[0])}" cy="{f(c[1])}" r="{f(r)}"{tr}>{s}</radialGradient>'


defs = []
body = []

# ---------- gradients ----------
defs.append(rad("gAmb", (515, 105), 150, [(0, "#6d4bd8", .34), (.55, "#4c2fa8", .12), (1, "#2e1065", 0)], sx=1.0, sy=.78))
defs.append(rad("gFloor", (480, 222), 170, [(0, "#7c3aed", .5), (.45, "#5b21b6", .22), (1, "#2e1065", 0)], sy=.24))
defs.append(rad("gLeftGlow", (318, 182), 60, [(0, "#7c4dff", .2), (1, "#4c1d95", 0)], sy=.8))

# top face: graphite base (spec) + lighting wash
defs.append(lin("gTopBase", (330, 140), (600, 95), [(0, "#2A2D38", 1), (1, "#1A1C24", 1)]))
defs.append(lin("gTopWash", (305, 110), (618, 118), [
    (0, "#8b5cf6", .7), (.17, "#8a60ee", .7), (.36, "#7f80e4", .8),
    (.56, "#7488d4", .68), (.78, "#4f5ea2", .38), (1, "#3c4680", .16)]))
defs.append(lin("gTopShade", top(0.0, .5), top(1.0, .5), [(0, "#000", 0), (.55, "#000", .05), (1, "#05060c", .32)]))
defs.append(rad("gTopHot", (348, 100), 52, [(0, "#b48bff", .42), (.5, "#9b6bff", .17), (1, "#8b5cf6", 0)], sx=1.25, sy=.75))

# side faces
defs.append(lin("gLeft", (305, 112), (445, 228), [(0, "#2c1a5c", 1), (.32, "#1f1946", 1), (.62, "#161734", 1), (1, "#0f1125", 1)]))
defs.append(lin("gLeftV", (0, 0), (0, 1), [(0, "#000", 0), (.7, "#000", .1), (1, "#000", .35)], units_user=False))
defs.append(lin("gRight", (455, 180), (618, 150), [(0, "#0c0f1f", 1), (.35, "#080a19", 1), (1, "#0b0a1f", 1)]))

# rims
defs.append(lin("rLF", L, F, [(0, "#a17dff", .9), (.45, "#d8d2ff", .95), (1, "#b3b4f2", .85)]))
defs.append(lin("rFR", F, R, [(0, "#a7aaf0", .7), (.5, "#6d73b8", .4), (1, "#454a80", .2)]))
defs.append(lin("rLB", L, B, [(0, "#b394ff", .85), (.5, "#8f6cf0", .45), (1, "#6a5ab0", .12)]))
defs.append(lin("rLV", L, BL, [(0, "#9b74ff", .75), (1, "#6d4bd8", .15)]))
defs.append(lin("rFV", F, BF, [(0, "#b9bbf2", .7), (.6, "#6a6fb0", .25), (1, "#4a4f88", .08)]))
defs.append(lin("rBot", BF, BR, [(0, "#4c3a9a", .15), (.5, "#7c5cf0", .45), (1, "#6d4bd8", .2)]))

# antenna shading (objectBoundingBox)
defs.append(lin("gAnt", (0, 0), (1, 0), [(0, "#4a3a95", 1), (.3, "#9a86f0", 1), (.55, "#4a428a", 1), (.85, "#221f40", 1), (1, "#15142a", 1)], units_user=False))
defs.append(lin("gAntV", (0, 0), (0, 1), [(0, "#0a0a15", .12), (.5, "#8b5cf6", 0), (1, "#a37bff", .7)], units_user=False))

# LEDs
defs.append(rad("gLed", (0, 0), 1, [(0, "#fff", 1)]))  # placeholder (unused)
defs.pop()

FR = 'filterUnits="userSpaceOnUse" x="200" y="-40" width="480" height="360"'
defs.append(f'<filter id="fB1" {FR}><feGaussianBlur stdDeviation="1.1"/></filter>')
defs.append(f'<filter id="fB2" {FR}><feGaussianBlur stdDeviation="2.6"/></filter>')
defs.append(f'<filter id="fB4" {FR}><feGaussianBlur stdDeviation="4.5"/></filter>')
defs.append(f'<filter id="fB8" {FR}><feGaussianBlur stdDeviation="9"/></filter>')

# ---------- ambient + floor ----------
body.append('<ellipse cx="515" cy="105" rx="150" ry="118" fill="url(#gAmb)"/>')
body.append('<ellipse cx="480" cy="222" rx="170" ry="42" fill="url(#gFloor)"/>')
body.append('<ellipse cx="318" cy="182" rx="60" ry="40" fill="url(#gLeftGlow)"/>')

# LED spill on the floor in front of the right face
spill = [rface(.28, 1.2), rface(.98, 1.2), (BR[0] + 2, BR[1] + 30), (BF[0] + 62, BF[1] + 26)]
body.append(f'<path d="M{pts(*spill)}Z" fill="#7c3aed" opacity=".42" filter="url(#fB8)"/>')

# contact shadow
sh = [(BL[0] + 2, BL[1] + 1), (BF[0], BF[1] + 3), (BR[0] - 2, BR[1] + 2), (BB[0], BB[1] + 4)]
body.append(f'<path d="M{pts(*sh)}Z" fill="#020208" opacity=".85" filter="url(#fB4)"/>')
body.append(f'<path d="M{pts(BF, BR, (BR[0], BR[1] + 7), (BF[0], BF[1] + 8))}Z" fill="#010104" opacity=".8" filter="url(#fB2)"/>')

# ---------- antennas (behind box) ----------
ANT = [(302.6, 33, 106.5), (350.6, 19, 95.6), (417.6, 16, 81)]
W = 7
for i, (cx, tip, base) in enumerate(ANT):
    x = cx - W / 2
    h = base - tip + 4
    body.append(f'<rect x="{f(x)}" y="{f(tip)}" width="{f(W)}" height="{f(h)}" rx="{f(W/2)}" fill="url(#gAnt)"/>')
    body.append(f'<rect x="{f(x)}" y="{f(tip)}" width="{f(W)}" height="{f(h)}" rx="{f(W/2)}" fill="url(#gAntV)"/>')
    # cap highlight
    body.append(f'<ellipse cx="{f(cx-.8)}" cy="{f(tip+3.2)}" rx="1.2" ry="2.2" fill="#d9ccff" opacity=".55"/>')

# ---------- side faces ----------
lpoly = [L, F, BF, BL]
rpoly = [F, R, BR, BF]
body.append(f'<path d="M{pts(*lpoly)}Z" fill="url(#gLeft)"/>')
body.append(f'<path d="M{pts(*lpoly)}Z" fill="url(#gLeftV)"/>')
body.append(f'<path d="M{pts(*rpoly)}Z" fill="url(#gRight)"/>')

# top-edge sheen on the right face
rb = [rface(0, 0), rface(1, 0), rface(1, .16), rface(0, .16)]
defs.append(lin("gRBand", rface(.3, 0), rface(.3, .16), [(0, "#8e93d6", .16), (1, "#8e93d6", 0)]))
body.append(f'<path d="M{pts(*rb)}Z" fill="url(#gRBand)"/>')

# ---------- top face ----------
tpoly = [L, B, R, F]
td = rounded_poly(tpoly, 4.5)
body.append(f'<path d="{td}" fill="url(#gTopBase)"/>')
body.append(f'<path d="{td}" fill="url(#gTopWash)"/>')
body.append(f'<path d="{td}" fill="url(#gTopShade)"/>')
body.append(f'<path d="{td}" fill="url(#gTopHot)"/>')

# rounded-edge sheen along the front-left edge
band = [top(0, 0), top(1, 0), top(1, .1), top(0, .1)]
defs.append(lin("gBand", top(.5, 0), top(.5, .1), [(0, "#e4defd", .22), (1, "#c9c2ff", 0)]))
body.append(f'<path d="M{pts(*band)}Z" fill="url(#gBand)"/>')

# recessed panel
def inv(p):
    a, b = .5, .5
    for _ in range(60):
        q = top(a, b); e = (p[0] - q[0], p[1] - q[1])
        h = 1e-4
        qa = top(a + h, b); qb = top(a, b + h)
        ja = ((qa[0] - q[0]) / h, (qa[1] - q[1]) / h); jb = ((qb[0] - q[0]) / h, (qb[1] - q[1]) / h)
        det = ja[0] * jb[1] - ja[1] * jb[0]
        a += (e[0] * jb[1] - e[1] * jb[0]) / det
        b += (ja[0] * e[1] - ja[1] * e[0]) / det
    return a, b
pa0, pb0 = inv((436, 110))   # left corner of the panel in the mockup
pa1, pb1 = inv((501, 110))   # right corner
P00, P10, P11, P01 = top(pa0, pb0), top(pa1, pb0), top(pa1, pb1), top(pa0, pb1)
body.append(f'<path d="M{pts(P00, P10, P11, P01)}Z" fill="#0b0d1c" opacity=".2"/>')
# inner back walls (shadowed) + front lip (lit)
body.append(f'<path d="M{pts(P10, P00, P01)}" fill="none" stroke="#070814" stroke-width="1.1" opacity=".55" stroke-linejoin="round"/>')
body.append(f'<path d="M{pts(P10, P11, P01)}" fill="none" stroke="#b9bdf6" stroke-width=".8" opacity=".38" stroke-linejoin="round"/>')
# seam from panel to the right edge
g0, g1 = top(.45, pb1 + .01), top(.45, .985)
body.append(f'<path d="M{pts(g0, g1)}" stroke="#0a0c18" stroke-width=".8" opacity=".35"/>')

# ---------- rims ----------
body.append(f'<path d="M{pts(L, F)}" stroke="#b69cff" stroke-width="3.2" opacity=".55" filter="url(#fB1)"/>')
body.append(f'<path d="M{pts(L, F)}" stroke="url(#rLF)" stroke-width="1.5" stroke-linecap="round"/>')
body.append(f'<path d="M{pts(F, R)}" stroke="url(#rFR)" stroke-width="1.1" stroke-linecap="round"/>')
body.append(f'<path d="M{pts(L, B)}" stroke="url(#rLB)" stroke-width="1.1" stroke-linecap="round"/>')
body.append(f'<path d="M{pts(B, R)}" stroke="#5a5f98" stroke-width=".8" opacity=".3"/>')
body.append(f'<path d="M{pts(L, BL)}" stroke="url(#rLV)" stroke-width="1.3" stroke-linecap="round"/>')
body.append(f'<path d="M{pts(F, BF)}" stroke="url(#rFV)" stroke-width="1.2"/>')
body.append(f'<path d="M{pts(BF, BR)}" stroke="url(#rBot)" stroke-width="1"/>')
body.append(f'<path d="M{pts(BL, BF)}" stroke="#3b2f74" stroke-width=".8" opacity=".45"/>')

# ---------- ports (left face) ----------
# left face local frame: s along top edge (crop px / cos), t vertical
ux, uy = F[0] - L[0], F[1] - L[1]
ul = (ux * ux + uy * uy) ** .5
M = f"matrix({ux/ul:.4f} {uy/ul:.4f} 0 1 {L[0]} {L[1]})"
pp = [f'<g transform="{M}">']
# port cluster
pp.append('<rect x="17" y="21" width="31" height="30" rx="3" fill="#0a0b16" stroke="#3d3474" stroke-width=".8"/>')
for r_ in range(3):
    for c_ in range(3):
        pp.append(f'<rect x="{f(21 + c_*8.6)}" y="{f(25.5 + r_*8)}" width="6" height="4.2" rx="1.6" fill="#6352c8" opacity="{f2(.85 - r_*.18)}"/>')
pp.append('<circle cx="19" cy="16.5" r="1.4" fill="#c4b2ff"/>')
# pinhole
pp.append('<circle cx="92" cy="23.5" r="1.3" fill="#05060c" stroke="#3a3466" stroke-width=".5"/>')
# two RJ45 ports
for x0 in (96.5, 110.5):
    pp.append(f'<rect x="{f(x0)}" y="24" width="11" height="30" rx="1.4" fill="#04050b" stroke="#423b78" stroke-width=".8"/>')
    pp.append(f'<rect x="{f(x0+2.2)}" y="44" width="6.6" height="7" rx=".8" fill="#1a1830"/>')
    pp.append(f'<rect x="{f(x0+2)}" y="27" width="7" height="2.2" rx=".6" fill="#2b2650"/>')
# barrel jack
pp.append('<ellipse cx="133" cy="38.5" rx="7.4" ry="12" fill="#04050b" stroke="#463f80" stroke-width=".9"/>')
pp.append('<ellipse cx="133" cy="38.5" rx="4" ry="7" fill="#0d0e1a"/>')
pp.append('<circle cx="133" cy="38.5" r="1.6" fill="#d6ccff" opacity=".85"/>')
pp.append('</g>')
body.extend(pp)

# ---------- LEDs (right face) ----------
leds = []
for i in range(9):
    x = 500 + i * 11.4
    dx = x - 500
    for r_ in range(3):
        y = 176 - .264 * dx + r_ * (12 - dx / 91)
        leds.append((x, y))
# broad glow behind grid
gl = [rface(.27, .34), rface(.88, .3), rface(.88, .74), rface(.27, .8)]
body.append(f'<path d="M{pts(*gl)}Z" fill="#7c3aed" opacity=".38" filter="url(#fB4)"/>')
body.append('<g filter="url(#fB2)" fill="#8B5CF6">' + "".join(
    f'<circle cx="{f(x)}" cy="{f(y)}" r="4.7"/>' for x, y in leds) + "</g>")
body.append('<g fill="#A985FF">' + "".join(
    f'<circle cx="{f(x)}" cy="{f(y)}" r="3"/>' for x, y in leds) + "</g>")
body.append('<g fill="#fbeaff">' + "".join(
    f'<circle cx="{f(x)}" cy="{f(y)}" r="1.6"/>' for x, y in leds) + "</g>")

svg = (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 320" fill="none" aria-hidden="true" focusable="false">'
    + "<defs>" + "".join(defs) + "</defs>"
    + f'<g transform="matrix({S} 0 0 {S} {f(TX)} {f(TY)})">' + "".join(body) + "</g></svg>\n"
)
with open(OUT, "w", encoding="utf-8", newline="\n") as fh:
    fh.write(svg)
print(OUT, len(svg.encode()), "bytes")
