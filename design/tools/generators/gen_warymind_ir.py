"""Generator for public/images/products/warymind-ir.svg (three stacked glass slabs).

Geometry: a rounded unit square in plan space (p, q in [-1, 1], corner radius RHO)
is projected to a flat diamond: X = (p - q) * hx, Y = (p + q) * hy.
Arcs are emitted as cubic Beziers in plan space and mapped through the affine
projection, which is exact for the Bezier approximation.

Colour: PLATINUM brushed metal (see design/BRIEF.md "Design tokens"): white speculars,
platinum #DFE3E9, silver #9AA1AB, graphite shading with a slight cool (blue) bias, and
cool-white light (#C6D2E4 = --color-glow) at low alpha for the core, blooms and inner light.
No warm hues.
"""
import math, sys, pathlib

# ---- colour constants (inline fills/strokes; gradient stops live in `defs`) ---
GLOW = "#C6D2E4"      # --color-glow: halos, blooms, inner light
SPEC = "#FFFFFF"      # speculars
EDGE_LIGHT = "#E8EEF6"  # inner light along the lit front-left edge
SHADOW = "#020409"    # cast shadow between slabs (near-black navy)

# ---- tunables (svg units) -------------------------------------------------
CX = 314.0        # stack centre x
A = 150.0         # diamond half-width (corner to corner)
RATIO = 2.85      # width : height of the top face (measured ~2.9 in the mockup)
RHO = 0.08        # corner radius as fraction of the half side
Y0 = 22.0         # y of the back corner of the top face
STEP = 54.0       # vertical distance between slab faces
T = 14.0          # slab thickness (screen units)
INSET = 0.316     # inset square size relative to the face
INSET_D = 2.6     # recess depth (screen units)

B = A / RATIO
K = 2 * (1 - RHO) + math.sqrt(2) * RHO
HX, HY = A / K, B / K
C = 1 - RHO


def P(p, q):
    return ((p - q) * HX, (p + q) * HY)


def arc(cp, cq, a1, a2):
    a1, a2 = math.radians(a1), math.radians(a2)
    kk = 4 / 3 * math.tan((a2 - a1) / 4)
    p0 = (cp + RHO * math.cos(a1), cq + RHO * math.sin(a1))
    p3 = (cp + RHO * math.cos(a2), cq + RHO * math.sin(a2))
    p1 = (p0[0] - kk * RHO * math.sin(a1), p0[1] + kk * RHO * math.cos(a1))
    p2 = (p3[0] + kk * RHO * math.sin(a2), p3[1] - kk * RHO * math.cos(a2))
    return ("C", P(*p0), P(*p1), P(*p2), P(*p3))


def line(a, b):
    return ("L", P(*a), P(*b))


SEG = {
    "l1": arc(-C, C, 135, 90),
    "fl": line((-C, 1), (C, 1)),
    "f1": arc(C, C, 90, 45),
    "f2": arc(C, C, 45, 0),
    "fr": line((1, C), (1, -C)),
    "r1": arc(C, -C, 360, 315),
    "r2": arc(C, -C, 315, 270),
    "br": line((C, -1), (-C, -1)),
    "t1": arc(-C, -C, 270, 180),
    "bl": line((-1, -C), (-1, C)),
    "l2": arc(-C, C, 180, 135),
}
FRONT = ["l1", "fl", "f1", "f2", "fr", "r1"]
BACK = ["r2", "br", "t1", "bl", "l2"]


def f(v):
    s = f"{v:.1f}"
    if s.endswith(".0"):
        s = s[:-2]
    if s == "-0":
        s = "0"
    return s


def pt(p, dy=0.0):
    return f"{f(p[0])} {f(p[1] + dy)}"


def path(names, dy=0.0, move=True):
    out = []
    first = SEG[names[0]]
    if move:
        out.append("M" + pt(first[1], dy))
    for n in names:
        s = SEG[n]
        if s[0] == "C":
            out.append("C" + " ".join(pt(x, dy) for x in s[2:]))
        else:
            out.append("L" + pt(s[2], dy))
    return "".join(out)


def rev_path(names, dy):
    out = []
    for n in reversed(names):
        s = SEG[n]
        if s[0] == "C":
            out.append("C" + " ".join(pt(x, dy) for x in (s[3], s[2], s[1])))
        else:
            out.append("L" + pt(s[1], dy))
    return "".join(out)


face_d = path(FRONT + BACK) + "Z"
side_d = path(FRONT) + "L" + pt(SEG["r1"][4], T) + rev_path(FRONT, T) + "Z"
rim_fl = path(["l1", "fl", "f1"])
rim_fr = path(["f2", "fr", "r1"])
rim_back = path(BACK)
front_d = path(FRONT)

cy = [Y0 + B + i * STEP for i in range(3)]  # top, middle, bottom face centres


def slab(i):
    """i = 0 top, 1 middle, 2 bottom."""
    n = "tmb"[i]
    g = []
    g.append(f'<use href="#s" fill="url(#s{n})"/>')
    g.append(f'<use href="#e" y="{f(T)}" stroke="url(#e{n})" stroke-width="1.4"/>')
    g.append(f'<use href="#f" fill="url(#f{n})"/>')
    if i == 0:
        g.append('<use href="#f" fill="url(#sh)"/>')
    else:
        g.append('<use href="#f" fill="url(#sh)" opacity=".45"/>')
    # inner light along the lit front-left edge, kept inside the face
    g.append(f'<g clip-path="url(#cf)"><use href="#rl" stroke="{EDGE_LIGHT}" stroke-width="16" opacity="{[".42", ".26", ".16"][i]}" filter="url(#b3)"/></g>')
    g.append(f'<g clip-path="url(#cf)"><use href="#rr" stroke="{GLOW}" stroke-width="12" opacity="{[".22", ".18", ".1"][i]}" filter="url(#b3)"/></g>')
    g.append(f'<use href="#rl" stroke="url(#rl{n})" stroke-width="2.2" stroke-linecap="round"/>')
    g.append(f'<use href="#rr" stroke="url(#rr{n})" stroke-width="1.6" stroke-linecap="round"/>')
    g.append(f'<use href="#rb" stroke="url(#rb)" stroke-width="1.2" opacity="{[".9", ".55", ".35"][i]}"/>')
    if i == 0:
        g.append(f'<g clip-path="url(#cf)"><ellipse cx="{f(-A + 40)}" cy="8" rx="44" ry="7" transform="rotate(19.3 {f(-A + 40)} 8)" fill="url(#gl)"/></g>')
        s = f(INSET)
        g.append(
            f'<g transform="scale({s})"><use href="#f" fill="url(#iw)"/>'
            f'<g clip-path="url(#cf)"><use href="#f" y="{f(INSET_D / INSET)}" fill="url(#if)"/></g>'
            f'<use href="#rl" stroke="{SPEC}" stroke-width="{f(1 / INSET)}" opacity=".7"/></g>'
        )
    return g


def between(i):
    """shadow + glow cast by slab i onto slab i+1 (drawn in slab i+1 space)."""
    up = -STEP
    return [
        f'<g clip-path="url(#cf)"><use href="#f" x="12" y="{f(up + 30)}" fill="{SHADOW}" opacity=".85" filter="url(#b6)"/></g>',
        f'<use href="#f" y="{f(up + T + 7)}" fill="{GLOW}" opacity=".16" filter="url(#b10)"/>',
    ]


parts = []
parts.append(f'<ellipse cx="{f(CX)}" cy="256" rx="156" ry="56" fill="url(#bloom)"/>')
parts.append(f'<ellipse cx="{f(CX)}" cy="250" rx="110" ry="24" fill="url(#bloom2)"/>')
for i in (2, 1, 0):
    inner = []
    if i == 2:
        inner.append(f'<use href="#f" y="{f(T + 10)}" fill="{GLOW}" opacity=".1" filter="url(#b10)"/>')
    inner += slab(i)
    parts.append((i, inner))

# assemble with between-layers in the lower slab's frame
out = [parts[0], parts[1]]
order = parts[2:]
for idx, (i, inner) in enumerate(order):
    if i < 2:
        out.append(f'<g transform="translate({f(CX)} {f(cy[i + 1])})">' + "".join(between(i)) + "</g>")
    out.append(f'<g transform="translate({f(CX)} {f(cy[i])})">' + "".join(inner) + "</g>")


def lg(id_, stops, x1=0, y1=0, x2=1, y2=0):
    s = "".join(
        f'<stop offset="{o}" stop-color="{c}"' + (f' stop-opacity="{a}"' if a != 1 else "") + "/>"
        for o, c, a in stops
    )
    return f'<linearGradient id="{id_}" x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}">{s}</linearGradient>'


def rg(id_, stops):
    s = "".join(
        f'<stop offset="{o}" stop-color="{c}"' + (f' stop-opacity="{a}"' if a != 1 else "") + "/>"
        for o, c, a in stops
    )
    return f'<radialGradient id="{id_}">{s}</radialGradient>'


defs = [
    f'<path id="f" d="{face_d}"/>',
    f'<path id="s" d="{side_d}"/>',
    f'<path id="e" d="{front_d}" fill="none"/>',
    f'<path id="rl" d="{rim_fl}" fill="none"/>',
    f'<path id="rr" d="{rim_fr}" fill="none"/>',
    f'<path id="rb" d="{rim_back}" fill="none"/>',
    '<clipPath id="cf"><use href="#f"/></clipPath>',
    '<filter id="b3" x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="3"/></filter>',
    '<filter id="b6" x="-30%" y="-80%" width="160%" height="260%"><feGaussianBlur stdDeviation="6"/></filter>',
    '<filter id="b10" x="-30%" y="-100%" width="160%" height="300%"><feGaussianBlur stdDeviation="10"/></filter>',
    # top faces: light from the upper left (brushed platinum → silver → graphite)
    lg("ft", [(0, "#FFFFFF", 1), (0.25, "#DCE1E8", 1), (0.5, "#A8B0BB", 1), (0.72, "#616975", 1), (1, "#1E232C", 1)], 0, 0.25, 1, 0.75),
    lg("fm", [(0, "#B9C0CA", 1), (0.25, "#868E9A", 1), (0.55, "#3A414C", 1), (1, "#10141B", 1)], 0, 0.25, 1, 0.75),
    lg("fb", [(0, "#79818C", 1), (0.35, "#474E59", 1), (0.7, "#1E232B", 1), (1, "#0A0D13", 1)], 0, 0.25, 1, 0.75),
    # sheen
    lg("sh", [(0, "#FFFFFF", 0.4), (0.3, "#EEF2F7", 0.12), (0.55, "#FFFFFF", 0)], 0, 0, 0.75, 1),
    # sides: bright front-left, dark front-right, soft blend at the rounded front corner
    lg("st", [(0, "#BFC6CF", 1), (0.3, "#959DA8", 1), (0.47, "#727A85", 1), (0.53, "#2C313A", 1), (0.8, "#161A21", 1), (1, "#0E1117", 1)]),
    lg("sm", [(0, "#B3BAC4", 1), (0.3, "#8C949F", 1), (0.47, "#6C737E", 1), (0.53, "#262B33", 1), (0.85, "#13161D", 1), (1, "#525965", 1)]),
    lg("sb", [(0, "#6A717C", 1), (0.47, "#3E444E", 1), (0.53, "#1A1E26", 1), (1, "#07090E", 1)]),
    # bottom refraction edge of each slab
    lg("et", [(0, "#FFFFFF", 0.55), (0.5, GLOW, 0.35), (1, GLOW, 0)]),
    lg("em", [(0, "#FFFFFF", 0.7), (0.5, GLOW, 0.5), (1, "#9AA1AB", 0.15)]),
    lg("eb", [(0, "#DFE3E9", 0.4), (0.5, GLOW, 0.22), (1, GLOW, 0)]),
    # rims (crisp speculars on the lit edges, silver on the shaded ones)
    lg("rlt", [(0, "#FFFFFF", 1), (0.6, "#F2F5F8", 1), (1, "#DFE3E9", 1)]),
    lg("rlm", [(0, "#F7F8FA", 1), (0.6, "#DFE3E9", 1), (1, "#B8BFC9", 1)]),
    lg("rlb", [(0, "#CDD3DB", 0.8), (1, "#9AA1AB", 0.6)]),
    lg("rrt", [(0, "#EEF1F5", 0.9), (1, "#5A616C", 0.25)]),
    lg("rrm", [(0, "#DFE3E9", 0.9), (0.8, "#5A616C", 0.3), (1, "#CDD3DB", 0.9)]),
    lg("rrb", [(0, "#B8BFC9", 0.5), (1, "#8FA2B8", 0.35)]),
    lg("rb", [(0, "#FFFFFF", 0.95), (0.45, "#EEF1F5", 0.4), (1, "#F2F5F8", 0.12)]),
    # inset (silver wall + cool-white lit floor: the light core)
    lg("iw", [(0, "#4C535E", 1), (1, "#959DA8", 1)]),
    lg("if", [(0, "#FFFFFF", 1), (0.45, "#E3EAF4", 1), (1, "#BCCADD", 1)], 0, 0, 1, 1),
    rg("gl", [(0, "#FFFFFF", 0.75), (0.5, "#EEF2F8", 0.25), (1, "#DFE3E9", 0)]),
    rg("bloom", [(0, GLOW, 0.16), (0.45, GLOW, 0.06), (1, GLOW, 0)]),
    rg("bloom2", [(0, "#DCE4EF", 0.18), (1, GLOW, 0)]),
]

svg = (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 320" width="480" height="320" fill="none" aria-hidden="true">'
    "<defs>" + "".join(defs) + "</defs>" + "".join(out) + "</svg>\n"
)

dst = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "warymind-ir.svg")
dst.write_text(svg, encoding="utf-8")
print(dst, len(svg.encode()), "bytes", "cy", [round(c, 1) for c in cy], "B", round(B, 1))
