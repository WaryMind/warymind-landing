"""Generator for public/images/products/supremehost.svg (two server cabinets).

Each box is described by its near-top corner N (screen), right-face vector R,
left-face vector L (from N toward the far-left corner) and height H. Every face
gets one affine matrix so details are drawn as plain rects/lines in local space.
"""
import sys

OUT = sys.argv[1] if len(sys.argv) > 1 else "supremehost.svg"


def f(v):
    s = f"{v:.2f}".rstrip("0").rstrip(".")
    return "0" if s in ("-0", "") else s


def mtx(a, b, c, d, e, g):
    return "matrix(" + " ".join(f(x) for x in (a, b, c, d, e, g)) + ")"


class Box:
    def __init__(s, N, R, L, H):
        s.N, s.R, s.L, s.H = N, R, L, H
        s.W = R[0]
        s.D = -L[0]
        s.lc = (N[0] + L[0], N[1] + L[1])          # left corner (top)
        s.rc = (N[0] + R[0], N[1] + R[1])          # right corner (top)
        s.bk = (N[0] + L[0] + R[0], N[1] + L[1] + R[1])

    def m_right(s):
        return mtx(1, s.R[1] / s.R[0], 0, 1, *s.N)

    def m_left(s):
        return mtx(1, s.L[1] / s.L[0], 0, 1, *s.lc)

    def m_top(s):
        # local x: left corner -> back (along R); local y: left corner -> front (along -L)
        return mtx(1, s.R[1] / s.R[0], 1, s.L[1] / s.L[0], *s.lc)

    def down(s, p, k=1.0):
        return (p[0], p[1] + s.H * k)


def P(*pts):
    return "M" + "L".join(f"{f(x)} {f(y)}" for x, y in pts)


# ---- geometry (viewBox units), measured from the mockup crop ------------------
A = Box(N=(356, 50), R=(116, -10), L=(-87, -19), H=222)   # tall, right
B = Box(N=(235, 112), R=(85, -9), L=(-85, -18), H=166)    # short, left, in front of A

o = []
w = o.append
w('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 320" fill="none" aria-hidden="true">')
w("<defs>")
# faces (objectBoundingBox in each face's local space)
w('<linearGradient id="fa" x2="0" y2="1"><stop stop-color="#1C2E45"/><stop offset=".12" stop-color="#0E1A2B"/><stop offset="1" stop-color="#03070e"/></linearGradient>')
w('<linearGradient id="fd" x2=".5" y2="1"><stop stop-color="#12223a"/><stop offset="1" stop-color="#03080f"/></linearGradient>')
w('<linearGradient id="fe" x2=".4" y2="1"><stop stop-color="#1a3150"/><stop offset=".6" stop-color="#0c1829"/><stop offset="1" stop-color="#050b14"/></linearGradient>')
w('<linearGradient id="fb" x2=".25" y2="1"><stop stop-color="#1C2E45"/><stop offset="1" stop-color="#0b1524"/></linearGradient>')
w('<linearGradient id="ft" y1="1" x2="1" y2="0"><stop stop-color="#6fbde9"/><stop offset=".5" stop-color="#4a90c2"/><stop offset="1" stop-color="#2a5f8c"/></linearGradient>')
w('<linearGradient id="by" x2="0" y2="1"><stop stop-color="#0a1626"/><stop offset="1" stop-color="#020509"/></linearGradient>')
w('<linearGradient id="tr" x2="0" y2="1"><stop stop-color="#20395a"/><stop offset="1" stop-color="#0f1d30"/></linearGradient>')
# rim light (vertical) -- userSpaceOnUse because a vertical line has a zero-width bbox
w('<linearGradient id="ra" x1="0" y1="30" x2="0" y2="275" gradientUnits="userSpaceOnUse"><stop stop-color="#bfe9ff"/><stop offset=".5" stop-color="#4FC0FF" stop-opacity=".6"/><stop offset="1" stop-color="#1F9EFF" stop-opacity=".15"/></linearGradient>')
# haze + floor pools + contact shadow
w('<radialGradient id="hz"><stop stop-color="#1F9EFF" stop-opacity=".5"/><stop offset=".5" stop-color="#1673d6" stop-opacity=".18"/><stop offset="1" stop-color="#1673d6" stop-opacity="0"/></radialGradient>')
w('<radialGradient id="pl"><stop stop-color="#4FC0FF" stop-opacity=".8"/><stop offset=".4" stop-color="#1F9EFF" stop-opacity=".3"/><stop offset="1" stop-color="#1F9EFF" stop-opacity="0"/></radialGradient>')
w('<radialGradient id="sh"><stop stop-opacity=".75"/><stop offset="1" stop-opacity="0"/></radialGradient>')
# glow: wide halo + tight bloom + crisp source
w('<filter id="gl" filterUnits="userSpaceOnUse" x="-60" y="-60" width="600" height="440" color-interpolation-filters="sRGB">'
  '<feGaussianBlur in="SourceGraphic" stdDeviation="5" result="h"/><feGaussianBlur in="SourceGraphic" stdDeviation="1.8" result="c"/>'
  '<feMerge><feMergeNode in="h"/><feMergeNode in="h"/><feMergeNode in="c"/><feMergeNode in="SourceGraphic"/></feMerge></filter>')
w('<filter id="bl" filterUnits="userSpaceOnUse" x="-60" y="-60" width="600" height="440"><feGaussianBlur stdDeviation="3.5"/></filter>')
w("</defs>")


# ---- background haze & floor --------------------------------------------------
w('<ellipse cx="380" cy="132" rx="96" ry="120" fill="url(#hz)"/>')
w('<ellipse cx="300" cy="96" rx="125" ry="88" fill="url(#hz)" opacity=".75"/>')
w('<ellipse cx="312" cy="273" rx="158" ry="11" fill="url(#sh)"/>')
w('<ellipse cx="330" cy="280" rx="165" ry="16" fill="url(#pl)" opacity=".45"/>')
w('<ellipse cx="410" cy="274" rx="66" ry="13" fill="url(#pl)"/><ellipse cx="420" cy="268" rx="52" ry="7" fill="url(#pl)"/>')
w('<ellipse cx="190" cy="281" rx="60" ry="9" fill="url(#pl)" opacity=".3"/>')

# ================= Box A (tall, right, behind) =================
w(f'<g transform="{A.m_left()}">')
w(f'<rect width="{A.D}" height="{A.H}" fill="url(#fe)"/><rect width="{A.D}" height="4" fill="#1d3553"/>')
w('<rect x="9" y="13" width="66" height="16" rx="3" fill="#081220" stroke="#2c4d70" stroke-width=".9"/>')
w('<path d="M16 21h20" stroke="#5b9bd0" stroke-width="2.6" stroke-linecap="round"/>')
w('<path d="M41 21h26" stroke="#2c4d70" stroke-width="1.6" stroke-linecap="round" stroke-dasharray="3 3"/>')
w('<path d="M6 44h75M6 90h75M6 136h75M6 182h75" stroke="#02060b" stroke-width="1.4"/>')
w('<path d="M6 45.5h75M6 91.5h75M6 137.5h75M6 183.5h75" stroke="#16273c" stroke-width=".7"/>')
w("</g>")
w(f'<g transform="{A.m_right()}">')
w(f'<rect width="{A.W}" height="{A.H}" fill="url(#fa)"/>')
w(f'<rect width="2.4" height="{A.H}" fill="#3d6a95" opacity=".55"/><rect width="{A.W}" height="4" fill="#2b4d72"/>')
w(f'<rect x="6" y="8" width="{A.W-12}" height="{A.H-14}" rx="2" fill="#01040a"/>')
w(f'<rect y="{A.H-4}" width="{A.W}" height="4" fill="#010308"/><path d="M0 {A.H-.5}h{A.W}" stroke="#4FC0FF" stroke-opacity=".55"/>')
bays_a = [11, 62, 113, 164]
for y in bays_a:
    w(f'<rect x="9" y="{y}" width="{A.W-18}" height="46" rx="1.5" fill="url(#by)"/>')
    w(f'<path d="M9 {y}h{A.W-18}" stroke="#2a4b70" stroke-width=".9" stroke-opacity=".7"/>')
w("</g>")
w(f'<g transform="{A.m_top()}"><rect width="{A.W}" height="{A.D}" fill="url(#ft)"/></g>')

# light spill (blue haze inside bays)
w(f'<g filter="url(#bl)" fill="#1F9EFF"><g transform="{A.m_right()}" opacity=".42">')
for y in bays_a:
    w(f'<rect x="12" y="{y+7}" width="{A.W-24}" height="14" rx="7"/>')
w(f'</g><g transform="{B.m_right()}" opacity=".3"><rect x="{B.W-25}" y="8" width="14" height="150" rx="7"/></g></g>')
# LEDs A
w('<g filter="url(#gl)" stroke-linecap="round">')
w(f'<g transform="{A.m_right()}">')
rows = [
    ("M16 {y}h80", "0 6", "#4FC0FF", "M16 {y}h7M44 {y}h9M74 {y}h5"),
    ("M16 {y}h80", "0 7", "#4FC0FF", "M16 {y}h4M58 {y}h12"),
    ("M16 {y}h80", "0 10", "#1F9EFF", "M16 {y}h3"),
    ("M16 {y}h80", "6 3.5", "#4FC0FF", "M30 {y}h14M66 {y}h16"),
]
for (d, da, col, acc), y in zip(rows, bays_a):
    yy = y + 14
    w(f'<path d="{d.format(y=yy)}" stroke="{col}" stroke-width="3.2" stroke-dasharray="{da}"/>')
    w(f'<path d="{acc.format(y=yy)}" stroke="#8fd8ff" stroke-width="3.4"/>')
    w(f'<path d="M99 {yy-4.5}l4.5 4.5-4.5 4.5" stroke="#9fe0ff" stroke-width="2.2"/>')
    w(f'<path d="M16 {yy+15}h58" stroke="#1F9EFF" stroke-opacity=".4" stroke-width="2" stroke-dasharray="0 5"/>')
w("</g></g>")

# rims A (drawn before B so B occludes them)
w(f'<path d="{P(A.N, A.down(A.N))}M{f(A.rc[0])} {f(A.rc[1])}V{f(A.rc[1]+A.H)}" stroke="url(#ra)" stroke-width="1.7"/>')
w(f'<path d="{P(A.lc, A.down(A.lc, .6))}" stroke="url(#ra)" stroke-width="1" opacity=".5"/>')
w(f'<path d="{P(A.lc, A.N, A.rc)}" stroke="#b5e6ff" stroke-opacity=".85" stroke-width="1.3" stroke-linejoin="round"/>')
w(f'<path d="{P(A.lc, A.bk, A.rc)}" stroke="#4FC0FF" stroke-opacity=".35" stroke-width=".9" stroke-linejoin="round"/>')

# ================= Box B (short, left, in front) =================
w(f'<g transform="{B.m_left()}">')
w(f'<rect width="{B.D}" height="{B.H}" fill="url(#fb)"/><rect width="{B.D}" height="3.5" fill="#36618c"/>')
w(f'<rect y="{B.H-4}" width="{B.D}" height="4" fill="#02050b"/><path d="M0 {B.H-.5}h{B.D}" stroke="#1F9EFF" stroke-opacity=".5"/>')
bays_b = [8, 47, 86, 125]
for y in bays_b:
    w(f'<rect x="5" y="{y}" width="{B.D-10}" height="35" rx="2" fill="url(#tr)"/>')
    w(f'<path d="M5 {y+.5}h{B.D-10}" stroke="#4573a0" stroke-width=".9"/>')
    w(f'<rect x="10" y="{y+9}" width="{B.D-34}" height="18" rx="1.5" fill="#0a1525"/>')
    w(f'<path d="M12 {y+4.5}h10" stroke="#5d8fbe" stroke-width="1.6" stroke-linecap="round"/>')
w("</g>")
w(f'<g transform="{B.m_right()}">')
w(f'<rect width="{B.W}" height="{B.H}" fill="url(#fd)"/>')
w(f'<rect width="2.2" height="{B.H}" fill="#3d6a95" opacity=".5"/><rect width="{B.W}" height="3.5" fill="#1d3553"/>')
w('<path d="M5 45.5h75M5 84.5h75M5 123.5h75" stroke="#02060b" stroke-width="1.4"/>')
w('<path d="M5 47h75M5 86h75M5 125h75" stroke="#16273c" stroke-width=".7"/>')
w("</g>")
w(f'<g transform="{B.m_top()}"><rect width="{B.W}" height="{B.D}" fill="url(#ft)"/></g>')

# LEDs B
w('<g filter="url(#gl)" fill="#4FC0FF">')
w(f'<g transform="{B.m_left()}">')
for y in bays_b:
    w(f'<circle cx="{B.D-14}" cy="{y+18}" r="2.8"/>')
w(f'<rect x="13" y="{bays_b[3]+15}" width="6" height="6" rx="1" fill="#1F9EFF"/>')
w("</g>")
w(f'<path transform="{B.m_right()}" d="M{B.W-18} 12v142" stroke="#4FC0FF" stroke-width="3" stroke-linecap="round" stroke-dasharray="2 6"/>')
w("</g>")

# rims B
w(f'<path d="{P(B.N, B.down(B.N))}" stroke="url(#ra)" stroke-width="1.7"/>')
w(f'<path d="{P(B.lc, B.down(B.lc))}" stroke="#4FC0FF" stroke-opacity=".3" stroke-width="1"/>')
w(f'<path d="{P(B.lc, B.N, B.rc)}" stroke="#b5e6ff" stroke-opacity=".85" stroke-width="1.3" stroke-linejoin="round"/>')
w(f'<path d="{P(B.lc, B.bk, B.rc)}" stroke="#4FC0FF" stroke-opacity=".3" stroke-width=".9" stroke-linejoin="round"/>')

# ---- light spill on the floor along the bases ----------------------------------
w('<g filter="url(#bl)" stroke-width="3">')
w(f'<path d="{P((A.N[0] + 8, A.N[1] + A.H + 5), (A.rc[0] - 6, A.rc[1] + A.H + 5))}" stroke="#4FC0FF" stroke-opacity=".6"/>')
w(f'<path d="{P((B.lc[0] + 8, B.lc[1] + B.H + 5), (B.N[0] - 4, B.N[1] + B.H + 5))}" stroke="#1F9EFF" stroke-opacity=".45"/>')
w("</g>")
w(f'<path transform="{A.m_right()}" d="M14 {A.H+9}h86" stroke="#4FC0FF" stroke-width="2.4" stroke-dasharray="6 3.5" stroke-linecap="round" opacity=".35" filter="url(#bl)"/>')
w("</svg>")

svg = "".join(o)
open(OUT, "w", encoding="utf-8").write(svg)
print(len(svg.encode()), "bytes ->", OUT)
