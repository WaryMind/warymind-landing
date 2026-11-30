"""LinkedIn company-page cover (1128 x 191, rendered at 2x = 2256 x 382) in the site's look.

  navy gradient + cool light pool, the hero's front mountain band on the right (from
  public/images/hero/mountains-3120.webp), and on the left the site's eyebrow (Signal dash +
  tracked caps), the tagline in the hero's two-tone (platinum line + white accent line) and the
  product line. Text in Plus Jakarta Sans (the site face, read straight from its woff2).

Safe zones: LinkedIn puts the company logo over the cover's bottom-left corner on desktop and
crops the sides on mobile, so the text starts at 24 % of the width, sits in the vertical middle,
and the mountains (decoration only) take the right edge.

Writes design/exports/social/warymind-linkedin-cover.png (2256 x 382, upload this one),
warymind-linkedin-cover-1128.png (1x) and linkedin-cover-preview.png (safe-zone overlay; not for
upload).

usage: python3 design/tools/build_linkedin_cover.py
"""

from __future__ import annotations

from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "design" / "exports" / "social"
FONT = ROOT / "node_modules/@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2"

W, H = 2256, 382  # 2x of LinkedIn's 1128 x 191

INK_TOP, INK_BOTTOM = (11, 18, 32), (6, 10, 19)  # navy #0B1220 -> ink-950 #060A13
PLATINUM = (223, 227, 233)  # brand-300: plain words of the tagline
WHITE = (255, 255, 255)  # accent line
SOFT = (213, 218, 225)  # fg-soft: eyebrow text
MUTED = (161, 170, 182)  # fg-muted: product line
SIGNAL = [(166, 244, 238), (23, 189, 180)]  # signal-200 -> signal-500 (eyebrow dash)


def font(size: int, weight: int) -> ImageFont.FreeTypeFont:
    f = ImageFont.truetype(str(FONT), size)
    f.set_variation_by_axes([weight])
    return f


def vgradient(w: int, h: int, top, bottom) -> Image.Image:
    col = Image.new("RGB", (1, h))
    for y in range(h):
        t = y / max(1, h - 1)
        col.putpixel((0, y), tuple(round(top[i] + (bottom[i] - top[i]) * t) for i in range(3)))
    return col.resize((w, h))


def tracked(draw: ImageDraw.ImageDraw, xy, text: str, f, fill, tracking: float) -> float:
    """Draw text with letter-spacing (em); returns the end x."""
    x, y = xy
    for ch in text:
        draw.text((x, y), ch, font=f, fill=fill)
        x += f.getlength(ch) + tracking * f.size
    return x


# ---- background ------------------------------------------------------------------------------
img = vgradient(W, H, INK_TOP, INK_BOTTOM).convert("RGBA")
glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
ImageDraw.Draw(glow).ellipse((int(W * 0.12), -int(H * 0.6), int(W * 0.62), int(H * 1.1)), fill=(198, 210, 228, 22))
img.alpha_composite(glow.filter(ImageFilter.GaussianBlur(120)))

# ---- mountains (hero front band), right side, fading in from the left -------------------------
band = Image.open(ROOT / "public/images/hero/mountains-3120.webp").convert("RGBA")
crop = band.crop((1660, 330, 3120, 900))  # big mountain + its reflection, the small one dropped
scale = (H * 1.18) / crop.height
crop = crop.resize((round(crop.width * scale), round(crop.height * scale)), Image.LANCZOS)
fade = Image.new("L", crop.size, 255)
fd = ImageDraw.Draw(fade)
ramp = int(crop.width * 0.28)
for x in range(ramp):
    fd.line([(x, 0), (x, crop.height)], fill=round(255 * (x / ramp) ** 1.6))
alpha = Image.composite(crop.getchannel("A"), Image.new("L", crop.size, 0), fade)
crop.putalpha(alpha)
img.alpha_composite(crop, (W - crop.width + int(W * 0.03), H - crop.height + int(H * 0.16)))

# ---- text block ------------------------------------------------------------------------------
d = ImageDraw.Draw(img)
x0 = int(W * 0.24)

f_eyebrow = font(19, 700)
f_head = font(54, 760)
f_sub = font(21, 560)

y_eye = 92
dash_w, dash_h = 36, 4
dash = Image.new("RGB", (dash_w, dash_h))
for x in range(dash_w):
    t = x / (dash_w - 1)
    for y in range(dash_h):
        dash.putpixel((x, y), tuple(round(SIGNAL[0][i] + (SIGNAL[1][i] - SIGNAL[0][i]) * t) for i in range(3)))
eye_mid = y_eye + f_eyebrow.getbbox("A")[1] + (f_eyebrow.getbbox("A")[3] - f_eyebrow.getbbox("A")[1]) / 2
img.paste(dash, (x0, round(eye_mid - dash_h / 2)))
tracked(d, (x0 + dash_w + 16, y_eye), "AI-NATIVE CYBERSECURITY COMPANY", f_eyebrow, SOFT, 0.12)

y1 = 138
d.text((x0, y1), "Security intelligence for modern", font=f_head, fill=PLATINUM)
# the full stop is drawn on its own and pulled in (Pillow applies no GPOS kerning; the site does
# the same with .hero-title-dot { margin-left: -0.035em })
d.text((x0, y1 + 62), "infrastructure", font=f_head, fill=WHITE)
d.text((x0 + f_head.getlength("infrastructure") - 0.06 * f_head.size, y1 + 62), ".", font=f_head, fill=WHITE)

tracked(d, (x0, y1 + 62 + 84), "WaryMind IR   ·   SupremeHost   ·   LeakWatch   ·   warymind.com", f_sub, MUTED, 0.01)

final = img.convert("RGB")
OUT.mkdir(parents=True, exist_ok=True)
final.save(OUT / "warymind-linkedin-cover.png", optimize=True)
final.resize((W // 2, H // 2), Image.LANCZOS).save(OUT / "warymind-linkedin-cover-1128.png", optimize=True)

# ---- review sheet: where LinkedIn's logo and the mobile crop land ------------------------------
prev = final.copy().convert("RGBA")
ov = Image.new("RGBA", prev.size, (0, 0, 0, 0))
od = ImageDraw.Draw(ov)
od.rounded_rectangle((32, H - 120, 32 + 300, H + 180), radius=24, fill=(255, 80, 80, 70), outline=(255, 120, 120, 200), width=3)
mob = int(W * 0.12)
od.rectangle((0, 0, mob, H), fill=(255, 200, 0, 40))
od.rectangle((W - mob, 0, W, H), fill=(255, 200, 0, 40))
prev.alpha_composite(ov)
prev.convert("RGB").save(OUT / "linkedin-cover-preview.png", optimize=True)

for p in ("warymind-linkedin-cover.png", "warymind-linkedin-cover-1128.png", "linkedin-cover-preview.png"):
    print("wrote", (OUT / p).relative_to(ROOT))
print("text right edge:", round(max(d.textlength("Security intelligence for modern", font=f_head), 0) + x0), "of", W)
