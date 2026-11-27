"""Generator for public/images/products/warymind-ir.svg (three stacked glass slabs).

Geometry: a rounded unit square in plan space (p, q in [-1, 1], corner radius RHO)
is projected to a flat diamond: X = (p - q) * hx, Y = (p + q) * hy.
Arcs are emitted as cubic Beziers in plan space and mapped through the affine
projection, which is exact for the Bezier approximation.
"""
import math, sys, pathlib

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
    g.append(f'<g clip-path="url(#cf)"><use href="#rl" stroke="#FF8A10" stroke-width="16" opacity="{[".55", ".38", ".25"][i]}" filter="url(#b3)"/></g>')
    g.append(f'<g clip-path="url(#cf)"><use href="#rr" stroke="#FF7A00" stroke-width="12" opacity="{[".35", ".3", ".15"][i]}" filter="url(#b3)"/></g>')
    g.append(f'<use href="#rl" stroke="url(#rl{n})" stroke-width="2.2" stroke-linecap="round"/>')
    g.append(f'<use href="#rr" stroke="url(#rr{n})" stroke-width="1.6" stroke-linecap="round"/>')
    g.append(f'<use href="#rb" stroke="url(#rb)" stroke-width="1.2" opacity="{[".9", ".55", ".35"][i]}"/>')
    if i == 0:
        g.append(f'<g clip-path="url(#cf)"><ellipse cx="{f(-A + 40)}" cy="8" rx="44" ry="7" transform="rotate(19.3 {f(-A + 40)} 8)" fill="url(#gl)"/></g>')
        s = f(INSET)
        g.append(
            f'<g transform="scale({s})"><use href="#f" fill="url(#iw)"/>'
            f'<g clip-path="url(#cf)"><use href="#f" y="{f(INSET_D / INSET)}" fill="url(#if)"/></g>'
            f'<use href="#rl" stroke="#FFC870" stroke-width="{f(1 / INSET)}" opacity=".6"/></g>'
        )
    return g


def between(i):
    """shadow + glow cast by slab i onto slab i+1 (drawn in slab i+1 space)."""
    up = -STEP
    return [
        f'<g clip-path="url(#cf)"><use href="#f" x="12" y="{f(up + 30)}" fill="#120300" opacity=".85" filter="url(#b6)"/></g>',
        f'<use href="#f" y="{f(up + T + 7)}" fill="#FF6A00" opacity=".26" filter="url(#b10)"/>',
    ]


parts = []
parts.append(f'<ellipse cx="{f(CX)}" cy="256" rx="156" ry="56" fill="url(#bloom)"/>')
parts.append(f'<ellipse cx="{f(CX)}" cy="250" rx="110" ry="24" fill="url(#bloom2)"/>')
for i in (2, 1, 0):
    inner = []
    if i == 2:
        inner.append(f'<use href="#f" y="{f(T + 10)}" fill="#FF5A00" opacity=".2" filter="url(#b10)"/>')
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
    # top faces: light from the upper left
    lg("ft", [(0, "#FFC066", 1), (0.25, "#F7A052", 1), (0.5, "#E5863C", 1), (0.72, "#B45A1E", 1), (1, "#5A2408", 1)], 0, 0.25, 1, 0.75),
    lg("fm", [(0, "#FF9A3A", 1), (0.25, "#E06E10", 1), (0.55, "#8A2E04", 1), (1, "#321004", 1)], 0, 0.25, 1, 0.75),
    lg("fb", [(0, "#C05A1C", 1), (0.35, "#8E3408", 1), (0.7, "#461804", 1), (1, "#1A0A06", 1)], 0, 0.25, 1, 0.75),
    # sheen
    lg("sh", [(0, "#FFF1D6", 0.4), (0.3, "#FFE2B0", 0.12), (0.55, "#FFFFFF", 0)], 0, 0, 0.75, 1),
    # sides: bright front-left, dark front-right, soft blend at the rounded front corner
    lg("st", [(0, "#E07418", 1), (0.3, "#CC5A06", 1), (0.47, "#B84A00", 1), (0.53, "#6A2602", 1), (0.8, "#2E1206", 1), (1, "#1E0C06", 1)]),
    lg("sm", [(0, "#FF9A30", 1), (0.3, "#FF7A0A", 1), (0.47, "#EC6400", 1), (0.53, "#7A2C00", 1), (0.85, "#3A1404", 1), (1, "#A84008", 1)]),
    lg("sb", [(0, "#A8480A", 1), (0.47, "#6A2604", 1), (0.53, "#2A0E04", 1), (1, "#0C0606", 1)]),
    # bottom refraction edge of each slab
    lg("et", [(0, "#FFB050", 0.7), (0.5, "#FF8A00", 0.5), (1, "#FF8A00", 0)]),
    lg("em", [(0, "#FFB050", 0.9), (0.5, "#FF8A00", 0.7), (1, "#FF7A00", 0.2)]),
    lg("eb", [(0, "#FF9A40", 0.5), (0.5, "#FF7A00", 0.3), (1, "#FF7A00", 0)]),
    # rims
    lg("rlt", [(0, "#FFE7BC", 1), (0.6, "#FFC768", 1), (1, "#FFA526", 1)]),
    lg("rlm", [(0, "#FFD89A", 1), (0.6, "#FFB040", 1), (1, "#FF9416", 1)]),
    lg("rlb", [(0, "#F0A060", 0.8), (1, "#D06A1A", 0.6)]),
    lg("rrt", [(0, "#FFB54A", 0.9), (1, "#A84800", 0.25)]),
    lg("rrm", [(0, "#FFA43A", 0.9), (0.8, "#B84A00", 0.3), (1, "#FF8A20", 0.9)]),
    lg("rrb", [(0, "#E08A50", 0.5), (1, "#8FA2B8", 0.35)]),
    lg("rb", [(0, "#FFE6BC", 0.95), (0.45, "#FFD08A", 0.4), (1, "#FFE0A8", 0.12)]),
    # inset (wall + glowing floor)
    lg("iw", [(0, "#C2600E", 1), (1, "#EE8A1C", 1)]),
    lg("if", [(0, "#FFB238", 1), (0.5, "#FF9E16", 1), (1, "#FF8A00", 1)], 0, 0, 1, 1),
    rg("gl", [(0, "#FFF4DE", 0.75), (0.5, "#FFE0AA", 0.25), (1, "#FFD08A", 0)]),
    rg("bloom", [(0, "#FF6A00", 0.3), (0.45, "#FF5A00", 0.12), (1, "#FF5A00", 0)]),
    rg("bloom2", [(0, "#FF7A10", 0.32), (1, "#FF6A00", 0)]),
]

svg = (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 320" width="480" height="320" fill="none" aria-hidden="true">'
    "<defs>" + "".join(defs) + "</defs>" + "".join(out) + "</svg>\n"
)

dst = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "warymind-ir.svg")
dst.write_text(svg, encoding="utf-8")
print(dst, len(svg.encode()), "bytes", "cy", [round(c, 1) for c in cy], "B", round(B, 1))
