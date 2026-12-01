"""Raster helpers for brand graphics made with Pillow (no browser): fonts, gradients, the WaryMind
lockup / mark from src/lib/logo-geometry.ts, and SVG -> transparent PNG through macOS QuickLook.

Import it from your own scripts with design/tools on sys.path (see design/DESIGN.md §9):

    import sys; sys.path.insert(0, "design/tools")
    from brand_raster import lockup, mark, font, tracked, vgradient

Grounds ("on") for lockup() / mark():
    "dark"   platinum metal mark + Cloud wordmark      (navy / dark backgrounds, primary)
    "light"  gunmetal mark + Deep Navy wordmark        (white / light backgrounds)
    "navy"   one colour, Deep Navy                      (one-colour print on light stock)
    "white"  one colour, white                          (one-colour print on dark stock)
"""

from __future__ import annotations

import json
import re
import subprocess
import tempfile
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
KIT_FONT = ROOT / "design" / "brand-kit" / "fonts" / "PlusJakartaSans-VariableFont_wght.ttf"
NPM_FONT = ROOT / "node_modules/@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2"
FONT = KIT_FONT if KIT_FONT.exists() else NPM_FONT
GEOM = (ROOT / "src" / "lib" / "logo-geometry.ts").read_text(encoding="utf-8")


def const(name: str, src: str = GEOM) -> str:
    return re.search(rf'export const {name} = "([^"]+)"', src).group(1)


def colours(name: str) -> list[tuple[float, str]]:
    return [(o, c) for o, c in json.loads(re.search(rf"{name}: (\[\[.*?\]\]) as", GEOM).group(1))]


METAL, GUNMETAL = colours("metal"), colours("gunmetal")
CLOUD, NAVY, WHITE = "#F3F4F6", "#0B1220", "#FFFFFF"

# (mark paint, wordmark paint) per ground; a paint is a hex colour or gradient stops (top -> bottom)
PAINTS = {
    "dark": (METAL, CLOUD),
    "light": (GUNMETAL, NAVY),
    "navy": (NAVY, NAVY),
    "white": (WHITE, WHITE),
}


def rgb(h: str) -> tuple[int, int, int]:
    h = h.lstrip("#")
    return tuple(int(h[i : i + 2], 16) for i in (0, 2, 4))  # type: ignore[return-value]


def font(size: int, weight: int) -> ImageFont.FreeTypeFont:
    """Plus Jakarta Sans at any weight 200-800 (variable font)."""
    f = ImageFont.truetype(str(FONT), size)
    f.set_variation_by_axes([weight])
    return f


def tracked(draw: ImageDraw.ImageDraw, xy, text: str, f, fill, tracking: float, anchor: str = "la") -> float:
    """Draw text with letter-spacing (tracking in em: 0.12 for small caps, -0.03 for headlines).
    anchor as in Pillow ("la" = top-left, "ls" = left on the baseline). Returns the x after the text."""
    x, y = xy
    for ch in text:
        draw.text((x, y), ch, font=f, fill=fill, anchor=anchor)
        x += f.getlength(ch) + tracking * f.size
    return x


def vgradient(size, stops, y0: float = 0, y1: float | None = None) -> Image.Image:
    """Vertical gradient image; stops = [(offset 0..1, "#hex"), ...] mapped onto rows y0..y1."""
    w, h = size
    y1 = h - 1 if y1 is None else y1
    col = Image.new("RGB", (1, h))
    st = [(o, rgb(c) if isinstance(c, str) else c) for o, c in stops]
    for y in range(h):
        t = min(1.0, max(0.0, (y - y0) / max(1e-6, y1 - y0)))
        for (o1, c1), (o2, c2) in zip(st, st[1:]):
            if t <= o2 or (o2, c2) == st[-1]:
                u = 0 if o2 == o1 else min(1.0, max(0.0, (t - o1) / (o2 - o1)))
                col.putpixel((0, y), tuple(round(c1[i] + (c2[i] - c1[i]) * u) for i in range(3)))
                break
    return col.resize((w, h))


def subpaths(d: str, steps: int = 24):
    """Absolute M/L/C/Z path data -> list of polygons (cubics flattened)."""
    toks = re.findall(r"[MLCZ]|-?\d+(?:\.\d+)?", d)
    polys, cur, cmd, i, pos = [], [], "M", 0, (0.0, 0.0)
    while i < len(toks):
        t = toks[i]
        if t in "MLCZ":
            cmd = t
            i += 1
            if t == "Z" and cur:
                polys.append(cur)
                cur = []
            continue
        if cmd == "M":
            if cur:
                polys.append(cur)
            pos = (float(toks[i]), float(toks[i + 1]))
            cur, cmd = [pos], "L"
            i += 2
        elif cmd == "L":
            pos = (float(toks[i]), float(toks[i + 1]))
            cur.append(pos)
            i += 2
        else:
            x1, y1, x2, y2, x3, y3 = map(float, toks[i : i + 6])
            x0, y0 = pos
            for k in range(1, steps + 1):
                s = k / steps
                a, b, c, e = (1 - s) ** 3, 3 * (1 - s) ** 2 * s, 3 * (1 - s) * s**2, s**3
                cur.append((a * x0 + b * x1 + c * x2 + e * x3, a * y0 + b * y1 + c * y2 + e * y3))
            pos = (x3, y3)
            i += 6
    if cur:
        polys.append(cur)
    return polys


def fill_mask(size, polys, to) -> Image.Image:
    """Even-odd fill (XOR of subpaths) so letter counters stay open."""
    m = Image.new("L", size, 0)
    for p in polys:
        sub = Image.new("L", size, 0)
        ImageDraw.Draw(sub).polygon([to(x, y) for x, y in p], fill=255)
        m = ImageChops.difference(m, sub)
    return m


def paths_layer(viewbox, height: int, layers, ss: int | None = None) -> Image.Image:
    """Rasterise [(path d, paint)] in a viewBox to a transparent RGBA image `height` px tall.
    A gradient spans its own path's height, like SVG's default objectBoundingBox gradients."""
    vx, vy, vw, vh = viewbox
    ss = ss or max(2, min(6, 3000 // max(1, height)))  # supersampling; lighter for big outputs
    s = height * ss / vh
    size = (round(vw * s), round(vh * s))
    to = lambda x, y: ((x - vx) * s, (y - vy) * s)  # noqa: E731
    out = Image.new("RGBA", size, (0, 0, 0, 0))
    for d, paint in layers:
        polys = subpaths(d)
        if isinstance(paint, list):
            ys = [to(x, y)[1] for p in polys for x, y in p]
            src = vgradient(size, paint, min(ys), max(ys)).convert("RGBA")
        else:
            src = Image.new("RGBA", size, rgb(paint) + (255,))
        out.paste(src, (0, 0), fill_mask(size, polys, to))
    return out.convert("RGBa").resize((round(size[0] / ss), round(size[1] / ss)), Image.LANCZOS).convert("RGBA")


def lockup(height: int, on: str = "dark") -> Image.Image:
    """WARYMIND horizontal lockup, cropped to the artwork (keep 0.3 x height clear space around it)."""
    vb = [float(v) for v in const("LOCKUP_VIEWBOX").split()]
    m, w = PAINTS[on]
    return paths_layer(vb, height, [(const("LOCKUP_MARK_PATH"), m), (const("LOCKUP_WORDMARK_PATH"), w)])


def mark(height: int, on: str = "dark") -> Image.Image:
    """Hexagon W mark alone (use the small cuts below 32 px)."""
    vb = [float(v) for v in const("MARK_VIEWBOX").split()]
    return paths_layer(vb, height, [(const("MARK_PATH"), PAINTS[on][0])])


def ir_compact(height: int) -> Image.Image:
    """WaryMind IR compact logo for dark grounds: mark + the wordmark's own I and R."""
    ir = (ROOT / "src" / "lib" / "ir-logo-geometry.ts").read_text(encoding="utf-8")
    vb = [float(v) for v in const("IR_COMPACT_VIEWBOX", ir).split()]
    return paths_layer(vb, height, [(const("MARK_PATH"), METAL), (const("IR_COMPACT_LETTERS_PATH", ir), CLOUD)])


def svg_png(svg: Path | str, size: int) -> Image.Image:
    """Render an SVG file (or SVG text) to a transparent PNG whose longer side is `size` px.
    macOS only (QuickLook). QuickLook always paints a white ground, so the SVG is rendered on white
    and on black and alpha + colour are recovered from the difference."""
    src = svg if isinstance(svg, str) and svg.lstrip().startswith("<") else Path(svg).read_text(encoding="utf-8")
    # QuickLook pads non-square drawings with opaque white, so square the viewBox around the
    # artwork first and crop back to it afterwards
    root = re.search(r"<svg\b[^>]*>", src).group(0)
    vx, vy, vw, vh = (float(v) for v in re.search(r'viewBox="([^"]+)"', root).group(1).replace(",", " ").split())
    side = max(vw, vh)
    sq = (vx - (side - vw) / 2, vy - (side - vh) / 2, side, side)
    new_root = re.sub(r'\s(width|height|viewBox)="[^"]*"', "", root)
    new_root = new_root[:-1] + f' viewBox="{" ".join(f"{v:g}" for v in sq)}" width="{size}" height="{size}">'
    src = src.replace(root, new_root, 1)
    crop = (round((vx - sq[0]) / side * size), round((vy - sq[1]) / side * size),
            round((vx - sq[0] + vw) / side * size), round((vy - sq[1] + vh) / side * size))
    with tempfile.TemporaryDirectory() as tmp:
        t = Path(tmp)
        (t / "w.svg").write_text(src, encoding="utf-8")
        black = re.sub(r"(<svg[^>]*>)", r'\1<rect x="-5000" y="-5000" width="10000" height="10000" fill="#000"/>', src, count=1)
        (t / "b.svg").write_text(black, encoding="utf-8")
        for n in ("w", "b"):
            subprocess.run(["qlmanage", "-t", "-s", str(size), "-o", tmp, str(t / f"{n}.svg")], check=True, capture_output=True)
        w = Image.open(t / "w.svg.png").convert("RGB")
        b = Image.open(t / "b.svg.png").convert("RGB")
    wb, bb = w.tobytes(), b.tobytes()
    out = bytearray(w.width * w.height * 4)
    for i in range(w.width * w.height):
        j = i * 3
        cb = bb[j : j + 3]
        a = 1 - ((wb[j] - cb[0]) + (wb[j + 1] - cb[1]) + (wb[j + 2] - cb[2])) / 765
        if a >= 1 / 255:
            a = min(1.0, a)
            k = i * 4
            out[k : k + 4] = bytes((min(255, round(cb[0] / a)), min(255, round(cb[1] / a)), min(255, round(cb[2] / a)), round(a * 255)))
    return Image.frombytes("RGBA", w.size, bytes(out)).crop(crop)
