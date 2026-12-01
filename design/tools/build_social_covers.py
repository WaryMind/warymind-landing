"""Social covers in the site's look, rendered with Pillow (no browser):

  LinkedIn company cover   1128 x 191, made at 2x (2256 x 382)
      eyebrow + two-tone tagline + product line on the left, the hero's mountain on the right.
      Text clear of LinkedIn's logo overlap (bottom-left) and the mobile side crops.
  GitHub org banner        1280 x 320, made at 2x (2560 x 640)
      for the top of the organisation profile README (WaryMind/.github → profile/README.md):
      WARYMIND lockup, tagline and product line on the left, the mountains on the right.
  LinkedIn launch post     1200 x 627 image post, made at 2x (2400 x 1254)
      lockup, eyebrow, two-tone tagline, the mountains top-right, and the three products as
      cards (logo, name, "BY WARYMIND" byline for SupremeHost / LeakWatch, one-line summary).
      Product logos and the byline come from design/brand-kit/ (run build_brand_kit.py first).
  YouTube channel banner   2560 x 1440 (YouTube's recommended upload; minimum 2048 x 1152)
      TV shows all of it, desktop the middle 2560 x 423 strip, phones only the centred
      1546 x 423 safe area. Logo, tagline and product line sit inside that safe area; the
      mountains run from inside it to the right edge of the strip.

Shared look: navy gradient (#0B1220 -> #060A13) with a cool light pool, the hero's front band
(public/images/hero/mountains-3120.webp), Plus Jakarta Sans read from the site's woff2, the
logo from src/lib/logo-geometry.ts (mark in the platinum metal, wordmark in Cloud).

Writes design/exports/social/:
  warymind-linkedin-cover.png (upload), warymind-linkedin-cover-1128.png, linkedin-cover-preview.png
  warymind-github-banner.png (use in the README), warymind-github-banner-1280.png
  warymind-linkedin-launch.png (upload), warymind-linkedin-launch-1200.png
  warymind-youtube-banner.png (upload), youtube-banner-preview.png (device crops marked)

usage: .venv/bin/python design/tools/build_social_covers.py
"""

from __future__ import annotations

import json
import re
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "design" / "exports" / "social"
FONT = ROOT / "node_modules/@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2"
GEOM = (ROOT / "src" / "lib" / "logo-geometry.ts").read_text(encoding="utf-8")

INK_TOP, INK_BOTTOM = (11, 18, 32), (6, 10, 19)  # navy #0B1220 -> ink-950 #060A13
PLATINUM = (223, 227, 233)  # brand-300: plain words of the tagline
WHITE = (255, 255, 255)  # accent line
SOFT = (213, 218, 225)  # fg-soft: eyebrow text
MUTED = (161, 170, 182)  # fg-muted: product line
CLOUD = (243, 244, 246)  # wordmark on dark
SIGNAL = [(166, 244, 238), (23, 189, 180)]  # signal-200 -> signal-500 (eyebrow dash)
PRODUCTS = "WaryMind IR   ·   SupremeHost   ·   LeakWatch   ·   warymind.com"


def const(name: str) -> str:
    return re.search(rf'export const {name} = "([^"]+)"', GEOM).group(1)


METAL = [(o, c) for o, c in json.loads(re.search(r"metal: (\[\[.*?\]\]) as", GEOM).group(1))]
LOCK_VB = [float(v) for v in const("LOCKUP_VIEWBOX").split()]
LOCK_MARK = const("LOCKUP_MARK_PATH")
LOCK_WORD = const("LOCKUP_WORDMARK_PATH")


# ---- helpers ---------------------------------------------------------------------------------
def font(size: int, weight: int) -> ImageFont.FreeTypeFont:
    f = ImageFont.truetype(str(FONT), size)
    f.set_variation_by_axes([weight])
    return f


def rgb(h: str) -> tuple[int, int, int]:
    h = h.lstrip("#")
    return tuple(int(h[i : i + 2], 16) for i in (0, 2, 4))  # type: ignore[return-value]


def vgradient(w: int, h: int, stops, y0: float = 0, y1: float | None = None) -> Image.Image:
    """Vertical gradient; stops = [(offset, (r,g,b)), …] mapped onto rows y0..y1."""
    y1 = h - 1 if y1 is None else y1
    col = Image.new("RGB", (1, h))
    for y in range(h):
        t = min(1.0, max(0.0, (y - y0) / max(1e-6, y1 - y0)))
        for (o1, c1), (o2, c2) in zip(stops, stops[1:]):
            if t <= o2 or (o2, c2) == stops[-1]:
                u = 0 if o2 == o1 else min(1.0, max(0.0, (t - o1) / (o2 - o1)))
                col.putpixel((0, y), tuple(round(c1[i] + (c2[i] - c1[i]) * u) for i in range(3)))
                break
    return col.resize((w, h))


def tracked(draw: ImageDraw.ImageDraw, xy, text: str, f, fill, tracking: float) -> float:
    """Draw text with letter-spacing (em); returns the end x."""
    x, y = xy
    for ch in text:
        draw.text((x, y), ch, font=f, fill=fill)
        x += f.getlength(ch) + tracking * f.size
    return x


def subpaths(d: str, steps: int = 24) -> list[list[tuple[float, float]]]:
    """Absolute M/L/C/Z path (implicit repeats allowed) -> flattened polygons."""
    toks = re.findall(r"[MLCZ]|-?\d+(?:\.\d+)?", d)
    polys, cur, cmd, i, pos = [], [], "M", 0, (0.0, 0.0)
    while i < len(toks):
        t = toks[i]
        if t in "MLCZ":
            cmd = t
            i += 1
            if t == "Z":
                if cur:
                    polys.append(cur)
                cur = []
            continue
        if cmd == "M":
            if cur:
                polys.append(cur)
            pos = (float(toks[i]), float(toks[i + 1]))
            cur, cmd = [pos], "L"  # further pairs after M are linetos
            i += 2
        elif cmd == "L":
            pos = (float(toks[i]), float(toks[i + 1]))
            cur.append(pos)
            i += 2
        elif cmd == "C":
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


def fill_mask(size, polys, map_xy) -> Image.Image:
    """Even-odd fill: XOR every subpath, so counters (A, R, D) stay open."""
    mask = Image.new("L", size, 0)
    for poly in polys:
        sub = Image.new("L", size, 0)
        ImageDraw.Draw(sub).polygon([map_xy(x, y) for x, y in poly], fill=255)
        mask = ImageChops.difference(mask, sub)
    return mask


def lockup(height: int) -> Image.Image:
    """WARYMIND lockup (mark in platinum metal, wordmark in Cloud), RGBA, `height` px tall."""
    ss = 4
    vx, vy, vw, vh = LOCK_VB
    s = height * ss / vh
    size = (round(vw * s), round(vh * s))
    to = lambda x, y: ((x - vx) * s, (y - vy) * s)  # noqa: E731
    layer = Image.new("RGBA", size, (0, 0, 0, 0))
    metal = vgradient(*size, [(o, rgb(c)) for o, c in METAL]).convert("RGBA")
    layer.paste(metal, (0, 0), fill_mask(size, subpaths(LOCK_MARK), to))
    layer.paste(Image.new("RGBA", size, CLOUD + (255,)), (0, 0), fill_mask(size, subpaths(LOCK_WORD), to))
    return layer.resize((size[0] // ss, size[1] // ss), Image.LANCZOS)


def background(w: int, h: int, glow_box, blur: float) -> Image.Image:
    img = vgradient(w, h, [(0, INK_TOP), (1, INK_BOTTOM)]).convert("RGBA")
    glow = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    ImageDraw.Draw(glow).ellipse(glow_box, fill=(198, 210, 228, 22))
    img.alpha_composite(glow.filter(ImageFilter.GaussianBlur(blur)))
    return img


def mountains(img: Image.Image, crop_box, height: float, right_shift: float, drop: float, ramp: float = 0.28):
    """The hero's front band, cropped and scaled to `height`, fading in from its left edge."""
    band = Image.open(ROOT / "public/images/hero/mountains-3120.webp").convert("RGBA").crop(crop_box)
    s = height / band.height
    band = band.resize((round(band.width * s), round(band.height * s)), Image.LANCZOS)
    fade = Image.new("L", band.size, 255)
    fd = ImageDraw.Draw(fade)
    r = int(band.width * ramp)
    for x in range(r):
        fd.line([(x, 0), (x, band.height)], fill=round(255 * (x / r) ** 1.6))
    band.putalpha(Image.composite(band.getchannel("A"), Image.new("L", band.size, 0), fade))
    W, H = img.size
    img.alpha_composite(band, (W - band.width + int(W * right_shift), H - band.height + int(H * drop)))


def eyebrow(img: Image.Image, x0: int, y: int, size: int):
    f = font(size, 700)
    d = ImageDraw.Draw(img)
    dash_w, dash_h = round(size * 1.9), max(2, round(size * 0.21))
    dash = Image.new("RGB", (dash_w, dash_h))
    for x in range(dash_w):
        t = x / (dash_w - 1)
        for yy in range(dash_h):
            dash.putpixel((x, yy), tuple(round(SIGNAL[0][i] + (SIGNAL[1][i] - SIGNAL[0][i]) * t) for i in range(3)))
    top, bottom = f.getbbox("A")[1], f.getbbox("A")[3]
    img.paste(dash, (x0, round(y + (top + bottom) / 2 - dash_h / 2)))
    tracked(d, (x0 + dash_w + round(size * 0.84), y), "AI-NATIVE CYBERSECURITY COMPANY", f, SOFT, 0.12)


def tagline(img: Image.Image, x0: int, y: int, size: int, line_gap: int, one_line: bool = False) -> int:
    """'Security intelligence for modern' (platinum) + 'infrastructure.' (white); returns bottom y.
    The full stop is pulled in (Pillow applies no GPOS kerning; the site uses -0.035em)."""
    f = font(size, 760)
    d = ImageDraw.Draw(img)
    if one_line:
        lead = "Security intelligence for modern "
        d.text((x0, y), lead, font=f, fill=PLATINUM)
        x2, y2 = x0 + f.getlength(lead), y
    else:
        d.text((x0, y), "Security intelligence for modern", font=f, fill=PLATINUM)
        x2, y2 = x0, y + line_gap
    d.text((x2, y2), "infrastructure", font=f, fill=WHITE)
    d.text((x2 + f.getlength("infrastructure") - 0.06 * size, y2), ".", font=f, fill=WHITE)
    return y2 + size


def save(img: Image.Image, name: str, half: str):
    rgb_img = img.convert("RGB")
    rgb_img.save(OUT / name, optimize=True)
    rgb_img.resize((img.width // 2, img.height // 2), Image.LANCZOS).save(OUT / half, optimize=True)
    for p in (name, half):
        print("wrote", (OUT / p).relative_to(ROOT))


OUT.mkdir(parents=True, exist_ok=True)

# ---- LinkedIn cover (2256 x 382) -------------------------------------------------------------
W, H = 2256, 382
li = background(W, H, (int(W * 0.12), -int(H * 0.6), int(W * 0.62), int(H * 1.1)), 120)
mountains(li, (1660, 330, 3120, 900), H * 1.18, 0.03, 0.16)
x0 = int(W * 0.24)
eyebrow(li, x0, 92, 19)
tagline(li, x0, 138, 54, 62)
tracked(ImageDraw.Draw(li), (x0, 138 + 62 + 84), PRODUCTS, font(21, 560), MUTED, 0.01)
save(li, "warymind-linkedin-cover.png", "warymind-linkedin-cover-1128.png")

prev = li.copy()
ov = Image.new("RGBA", prev.size, (0, 0, 0, 0))
od = ImageDraw.Draw(ov)
od.rounded_rectangle((32, H - 120, 32 + 300, H + 180), radius=24, fill=(255, 80, 80, 70), outline=(255, 120, 120, 200), width=3)
mob = int(W * 0.12)
od.rectangle((0, 0, mob, H), fill=(255, 200, 0, 40))
od.rectangle((W - mob, 0, W, H), fill=(255, 200, 0, 40))
prev.alpha_composite(ov)
prev.convert("RGB").save(OUT / "linkedin-cover-preview.png", optimize=True)
print("wrote", (OUT / "linkedin-cover-preview.png").relative_to(ROOT))

# ---- GitHub org banner (2560 x 640) ----------------------------------------------------------
W, H = 2560, 640
gh = background(W, H, (-int(W * 0.05), -int(H * 0.55), int(W * 0.55), int(H * 1.05)), 200)
mountains(gh, (1500, 300, 3120, 900), H * 1.06, 0.02, 0.12, ramp=0.32)
x0 = int(W * 0.07)
logo = lockup(96)
gh.alpha_composite(logo, (x0, 136))
bottom = tagline(gh, x0, 136 + 96 + 70, 66, 78)
tracked(ImageDraw.Draw(gh), (x0, bottom + 58), PRODUCTS, font(27, 560), MUTED, 0.01)
save(gh, "warymind-github-banner.png", "warymind-github-banner-1280.png")

# ---- LinkedIn launch post (2400 x 1254) ------------------------------------------------------
KIT = ROOT / "design" / "brand-kit" / "logos"


def kit_png(rel: str, h: int, max_w: int | None = None) -> Image.Image:
    """A brand-kit PNG cropped to its artwork and fitted into h tall (and max_w wide)."""
    art = Image.open(KIT / rel).convert("RGBA")
    art = art.crop(art.getchannel("A").getbbox())
    s = min(h / art.height, (max_w or 10**9) / art.width)
    return art.convert("RGBa").resize((round(art.width * s), round(art.height * s)), Image.LANCZOS).convert("RGBA")


W, H = 2400, 1254
lp = background(W, H, (-int(W * 0.05), -int(H * 0.45), int(W * 0.6), int(H * 0.95)), 220)
mountains(lp, (1500, 300, 3120, 900), 640, 0.06, -0.362, ramp=0.34)  # peaks top-right, water ~y 770
x0 = 120
lp.alpha_composite(lockup(64), (x0, 110))
eyebrow(lp, x0, 322, 24)
tagline(lp, x0, 388, 92, 108)
cards = [
    # WaryMind IR: the full logo WARYMIND IR is the name (a compact logo + "WaryMind IR" read twice)
    ("warymind-ir/png/warymind-ir-lockup-on-dark-2048.png", 58, None, False, "Incident investigation and response"),
    ("supremehost/png/supremehost-logo-512.png", 132, "SupremeHost", True, "Kernel-level threat detection"),
    ("leakwatch/png/leakwatch-logo-512.png", 132, "LeakWatch", True, "Data leakage testing for hardware"),
]
by = kit_png("byline/png/by-warymind-on-dark-2048.png", 22)
gap, top, ch = 40, 900, 236
cw = (W - 2 * x0 - 2 * gap) // 3
d = ImageDraw.Draw(lp)
for i, (rel, lh, name, endorsed, summary) in enumerate(cards):
    x = x0 + i * (cw + gap)
    tile = Image.new("RGBA", lp.size, (0, 0, 0, 0))
    ImageDraw.Draw(tile).rounded_rectangle((x, top, x + cw, top + ch), 28, fill=(18, 27, 44, 225), outline=(255, 255, 255, 24), width=2)
    lp.alpha_composite(tile)
    if name is None:  # full logo, centred on the other cards' name line; summary under it
        lp.alpha_composite(kit_png(rel, lh), (x + 44, top + 41))
        tx = x + 44
    else:
        art = kit_png(rel, lh, 128)
        lp.alpha_composite(art, (x + 40 + (150 - art.width) // 2, top + (ch - art.height) // 2))
        tx = x + 214
        d.text((tx, top + 84), name, font=font(40, 700), fill=CLOUD, anchor="ls")
    if endorsed:
        lp.alpha_composite(by, (tx + 2, top + 106))
    d.text((tx, top + 182), summary, font=font(25, 520), fill=MUTED, anchor="ls")
save(lp, "warymind-linkedin-launch.png", "warymind-linkedin-launch-1200.png")

# ---- YouTube channel banner (2560 x 1440) ----------------------------------------------------
W, H = 2560, 1440
SAFE = (507, 508, 2053, 931)  # 1546 x 423: visible on every device
STRIP = (0, 508, W, 931)  # 2560 x 423: desktop
yt = background(W, H, (int(W * 0.05), int(H * 0.08), int(W * 0.62), int(H * 0.78)), 260)
mountains(yt, (1500, 300, 3120, 900), 500, 0.02, -0.323, ramp=0.32)  # peaks ~y 560, base ~y 960
x0 = SAFE[0] + 53
yt.alpha_composite(lockup(72), (x0, 556))
bottom = tagline(yt, x0, 556 + 72 + 52, 60, 72)
tracked(ImageDraw.Draw(yt), (x0, bottom + 46), PRODUCTS, font(25, 560), MUTED, 0.01)
yt.convert("RGB").save(OUT / "warymind-youtube-banner.png", optimize=True)
print("wrote", (OUT / "warymind-youtube-banner.png").relative_to(ROOT))

prev = yt.copy()
ov = Image.new("RGBA", prev.size, (0, 0, 0, 0))
od = ImageDraw.Draw(ov)
od.rectangle((0, 0, W, STRIP[1]), fill=(0, 0, 0, 120))  # TV only
od.rectangle((0, STRIP[3], W, H), fill=(0, 0, 0, 120))
od.rectangle(STRIP, outline=(255, 200, 0, 220), width=4)  # desktop
od.rectangle(SAFE, outline=(255, 90, 90, 230), width=4)  # every device (phone)
lab = font(28, 600)
od.text((24, STRIP[1] - 44), "desktop 2560 x 423", font=lab, fill=(255, 200, 0, 255))
od.text((SAFE[0] + 12, SAFE[3] + 14), "safe area 1546 x 423 (phone)", font=lab, fill=(255, 120, 120, 255))
od.text((24, 24), "TV: full 2560 x 1440", font=lab, fill=(220, 220, 220, 255))
prev.alpha_composite(ov)
prev.convert("RGB").resize((W // 2, H // 2), Image.LANCZOS).save(OUT / "youtube-banner-preview.png", optimize=True)
print("wrote", (OUT / "youtube-banner-preview.png").relative_to(ROOT))
