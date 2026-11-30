"""Social profile avatars (LinkedIn, GitHub, X, YouTube …) from the WaryMind master mark.

The hexagon-W mark is all straight lines, so it is rasterised directly with Pillow (no browser
needed): drawn at 4x and downsampled. Geometry and colours come from src/lib/logo-geometry.ts.

Circle-safe: platforms crop avatars to a circle or a rounded square. The mark is centred and
its outermost corners sit inside 58% of the circle's radius, so no crop touches it.

  dark   Deep Navy plate (#121B2C -> #060A13, the app-icon plate) + platinum metal mark   [primary]
  light  white plate + gunmetal mark (the light-ground logo)

Writes design/exports/social/warymind-avatar-{dark,light}-{1024,512,400}.png and a preview
sheet design/exports/social/preview.png (circle + rounded-square crops on light and dark UI).

usage: python3 design/tools/build_social_avatars.py
"""

from __future__ import annotations

import json
import re
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
GEOM = (ROOT / "src" / "lib" / "logo-geometry.ts").read_text(encoding="utf-8")
OUT = ROOT / "design" / "exports" / "social"

MARK_D = re.search(r'export const MARK_PATH = "([^"]+)"', GEOM).group(1)
MARK_W, MARK_H = 200.0, 173.21


def colours(name: str) -> list[tuple[float, str]]:
    m = re.search(rf"{name}: (\[\[.*?\]\]) as", GEOM)
    assert m, name
    return [(o, c) for o, c in json.loads(m.group(1))]


METAL = colours("metal")
GUNMETAL = colours("gunmetal")
PLATE = [(0, "#121B2C"), (1, "#060A13")]

SS = 4  # supersampling
MASTER = 1024
MARK_SCALE = 0.56  # mark width / canvas width (outer corners at ~0.56 of the circle radius)


def rgb(h: str) -> tuple[int, int, int]:
    h = h.lstrip("#")
    return tuple(int(h[i : i + 2], 16) for i in (0, 2, 4))  # type: ignore[return-value]


def gradient(size: tuple[int, int], stops, y0: float, y1: float) -> Image.Image:
    """Vertical gradient image; stops are (offset 0..1, hex) mapped onto rows y0..y1."""
    w, h = size
    col = Image.new("RGB", (1, h))
    px = col.load()
    for y in range(h):
        t = min(1.0, max(0.0, (y - y0) / max(1e-6, y1 - y0)))
        for (o1, c1), (o2, c2) in zip(stops, stops[1:]):
            if t <= o2 or (o2, c2) == stops[-1]:
                u = 0 if o2 == o1 else min(1.0, max(0.0, (t - o1) / (o2 - o1)))
                a, b = rgb(c1), rgb(c2)
                px[0, y] = tuple(round(a[i] + (b[i] - a[i]) * u) for i in range(3))
                break
    return col.resize((w, h))


def polygons(d: str) -> list[list[tuple[float, float]]]:
    polys = []
    for part in d.split("M")[1:]:
        nums = [float(v) for v in re.findall(r"-?\d+(?:\.\d+)?", part)]
        polys.append(list(zip(nums[0::2], nums[1::2])))
    return polys


def avatar(plate, mark_stops) -> Image.Image:
    n = MASTER * SS
    bg = Image.new("RGB", (n, n), plate) if isinstance(plate, tuple) else gradient((n, n), plate, 0, n)
    mw = n * MARK_SCALE
    s = mw / MARK_W
    mh = MARK_H * s
    ox, oy = (n - mw) / 2, (n - mh) / 2
    mask = Image.new("L", (n, n), 0)
    draw = ImageDraw.Draw(mask)
    for poly in polygons(MARK_D):
        draw.polygon([(ox + x * s, oy + y * s) for x, y in poly], fill=255)
    metal = gradient((n, n), mark_stops, oy, oy + mh)
    bg.paste(metal, (0, 0), mask)
    return bg.resize((MASTER, MASTER), Image.LANCZOS)


def preview(dark: Image.Image, light: Image.Image) -> Image.Image:
    """Both avatars as circles and rounded squares on a light and a dark UI strip."""
    tile, gap = 220, 36
    cols = [("circle", dark), ("rounded", dark), ("circle", light), ("rounded", light)]
    w = gap + len(cols) * (tile + gap)
    sheet = Image.new("RGB", (w, 2 * (tile + 2 * gap)), "#ffffff")
    ImageDraw.Draw(sheet).rectangle((0, tile + 2 * gap, w, sheet.height), fill="#0d1117")
    for row in range(2):
        for i, (shape, img) in enumerate(cols):
            im = img.resize((tile * SS, tile * SS), Image.LANCZOS)
            m = Image.new("L", im.size, 0)
            d = ImageDraw.Draw(m)
            if shape == "circle":
                d.ellipse((0, 0, *im.size), fill=255)
            else:
                d.rounded_rectangle((0, 0, *im.size), radius=im.size[0] // 6, fill=255)
            im = im.resize((tile, tile), Image.LANCZOS)
            m = m.resize((tile, tile), Image.LANCZOS)
            sheet.paste(im, (gap + i * (tile + gap), gap + row * (tile + 2 * gap)), m)
    return sheet


OUT.mkdir(parents=True, exist_ok=True)
variants = {"dark": avatar(PLATE, METAL), "light": avatar(rgb("#FFFFFF"), GUNMETAL)}
for name, img in variants.items():
    for size in (1024, 512, 400):
        path = OUT / f"warymind-avatar-{name}-{size}.png"
        (img if size == MASTER else img.resize((size, size), Image.LANCZOS)).save(path, optimize=True)
        print("wrote", path.relative_to(ROOT))
preview(variants["dark"], variants["light"]).save(OUT / "preview.png", optimize=True)
print("wrote", (OUT / "preview.png").relative_to(ROOT))
