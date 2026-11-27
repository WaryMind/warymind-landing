"""Fit the WaryMind "W" mark geometry from design/reference/logo.webp.

The mark is four slanted ribbons:
  stroke 1 (down-right, back)   stroke 2 (up-right, front)
  stroke 3 (down-right, back)   stroke 4 (up-right, front)

Each ribbon edge is a straight line x = a + b*y. We fit all 8 edges from the
alpha mask with least squares, build the union silhouette (with rounded
corners) plus one quad per ribbon, normalise into a viewBox with height 100,
and print JSON consumed by the SVG builders. Also reports IoU of the sharp
silhouette vs. the source alpha mask so the fit can be verified.

Usage:  python -I design/tools/logo_geometry.py [--json out.json]
"""

from __future__ import annotations

import json
import math
import sys
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "design" / "reference" / "logo.webp"


def runs_for_row(px, w, y, thr=128):
    out, start = [], None
    for x in range(w):
        on = px[x, y] > thr
        if on and start is None:
            start = x
        elif not on and start is not None:
            out.append((start, x - 1))
            start = None
    if start is not None:
        out.append((start, w - 1))
    return out


def fit(points):
    """Least squares x = a + b*y."""
    n = len(points)
    sy = sum(p[0] for p in points)
    sx = sum(p[1] for p in points)
    syy = sum(p[0] ** 2 for p in points)
    sxy = sum(p[0] * p[1] for p in points)
    b = (n * sxy - sy * sx) / (n * syy - sy**2)
    a = (sx - b * sy) / n
    return a, b


def main() -> None:
    im = Image.open(SRC)
    alpha = im.split()[3]
    w, h = im.size
    px = alpha.load()

    bbox = alpha.point(lambda v: 255 if v > 128 else 0).getbbox()
    top, bot = bbox[1], bbox[3] - 1

    edges: dict[str, list[tuple[int, float]]] = {k: [] for k in
        ["L1", "R1", "L2", "R2", "L3", "R3", "L4", "R4"]}

    # Top band: three runs = [L1,R1] [L2,R3] [L4,R4]
    for y in range(top + 30, top + 120):
        r = runs_for_row(px, w, y)
        if len(r) == 3:
            edges["L1"].append((y, r[0][0]))
            edges["R1"].append((y, r[0][1]))
            edges["L2"].append((y, r[1][0]))
            edges["R3"].append((y, r[1][1]))
            edges["L4"].append((y, r[2][0]))
            edges["R4"].append((y, r[2][1]))
    # Bottom band: two runs = [L1,R2] [L3,R4]
    for y in range(bot - 130, bot - 20):
        r = runs_for_row(px, w, y)
        if len(r) == 2:
            edges["L1"].append((y, r[0][0]))
            edges["R2"].append((y, r[0][1]))
            edges["L3"].append((y, r[1][0]))
            edges["R4"].append((y, r[1][1]))

    lines = {k: fit(v) for k, v in edges.items()}

    def X(name, y):
        a, b = lines[name]
        return a + b * y

    def cross(n1, n2):
        a1, b1 = lines[n1]
        a2, b2 = lines[n2]
        y = (a2 - a1) / (b1 - b2)
        return (a1 + b1 * y, y)

    # Union silhouette, clockwise from top-left.
    sil = [
        ("L1top", (X("L1", top), top), "outer"),
        ("R1top", (X("R1", top), top), "outer"),
        ("nR1L2", cross("R1", "L2"), "notch"),
        ("L2top", (X("L2", top), top), "outer"),
        ("R3top", (X("R3", top), top), "outer"),
        ("nR3L4", cross("R3", "L4"), "notch"),
        ("L4top", (X("L4", top), top), "outer"),
        ("R4top", (X("R4", top), top), "outer"),
        ("R4bot", (X("R4", bot), bot), "outer"),
        ("L3bot", (X("L3", bot), bot), "outer"),
        ("nL3R2", cross("L3", "R2"), "notch"),
        ("R2bot", (X("R2", bot), bot), "outer"),
        ("L1bot", (X("L1", bot), bot), "outer"),
    ]

    # IoU of sharp polygon vs alpha mask
    mask = Image.new("L", (w, h), 0)
    ImageDraw.Draw(mask).polygon([p for _, p, _ in sil], fill=255)
    a_bin = alpha.point(lambda v: 1 if v > 128 else 0)
    m_bin = mask.point(lambda v: 1 if v > 128 else 0)
    inter = union = 0
    ad, md = a_bin.load(), m_bin.load()
    for y in range(bbox[1], bbox[3]):
        for x in range(bbox[0], bbox[2]):
            a, m = ad[x, y], md[x, y]
            inter += a & m
            union += a | m

    # Normalise: viewBox height 100, x offset so min x = 0.
    ext = 40  # ribbon quads extend beyond top/bottom for clean clipping
    xs = [p[0] for _, p, _ in sil]
    x0 = min(xs)
    s = 100.0 / (bot - top)

    def N(p):
        return [round((p[0] - x0) * s, 2), round((p[1] - top) * s, 2)]

    quads = {}
    for i in "1234":
        L, R = f"L{i}", f"R{i}"
        quads[f"s{i}"] = [N((X(L, top - ext), top - ext)), N((X(R, top - ext), top - ext)),
                          N((X(R, bot + ext), bot + ext)), N((X(L, bot + ext), bot + ext))]

    out = {
        "source": str(SRC.relative_to(ROOT)).replace("\\", "/"),
        "iou_sharp_vs_alpha": round(inter / union, 4),
        "viewBox": [0, 0, round((max(xs) - x0) * s, 2), 100],
        "lines_px": {k: [round(v[0], 3), round(v[1], 5)] for k, v in lines.items()},
        "px_to_norm": {"x0": round(x0, 4), "top": top, "scale": round(s, 8)},
        "silhouette": [{"id": n, "p": N(p), "kind": k} for n, p, k in sil],
        "quads": quads,
    }
    text = json.dumps(out, indent=2)
    if "--json" in sys.argv:
        Path(sys.argv[sys.argv.index("--json") + 1]).write_text(text)
    print(text)


if __name__ == "__main__":
    main()
