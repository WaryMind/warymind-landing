"""One-page WaryMind brand overview: logo, colours, type, products. Pillow only.

Reads the files design/tools/build_brand_kit.py writes (logo PNGs, palette), so run that first;
build_brand_kit.py also calls this at the end.

usage:  .venv/bin/python design/tools/build_brand_sheet.py
writes: design/brand-kit/brand-sheet.png (2400 x 3200)
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import brand_raster as br  # noqa: E402
from PIL import Image, ImageDraw  # noqa: E402

KIT = br.ROOT / "design" / "brand-kit"
W, H, M = 2400, 3200, 120  # size, outer margin
CLOUD, SOFT, MUTED, SUBTLE = "#F3F4F6", "#D5DAE1", "#A1AAB6", "#6C7683"
INK800, INK950, NAVY, SIGNAL, LINE = "#121B2C", "#060A13", "#0B1220", "#33D9CF", (255, 255, 255, 22)


def png(rel: str) -> Image.Image:
    return Image.open(KIT / rel).convert("RGBA")


def fit(img: Image.Image, h: int) -> Image.Image:
    w = round(img.width * h / img.height)
    return img.convert("RGBa").resize((w, h), Image.LANCZOS).convert("RGBA")


def eyebrow(d: ImageDraw.ImageDraw, x: int, y: int, text: str) -> None:
    """Signal dash + uppercase label, the site's .eyebrow; y is the text baseline."""
    d.rectangle((x, y - 10, x + 30, y - 7), fill=SIGNAL)  # centred on the 16 px caps
    br.tracked(d, (x + 46, y), text.upper(), br.font(22, 700), MUTED, 0.12, anchor="ls")


def tile(img: Image.Image, box, fill, outline=LINE, radius: int = 28) -> None:
    layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
    ImageDraw.Draw(layer).rounded_rectangle(box, radius, fill=fill, outline=outline, width=2)
    img.alpha_composite(layer)


def place(img: Image.Image, art: Image.Image, box) -> None:
    """Centre art in box."""
    x0, y0, x1, y1 = box
    img.alpha_composite(art, (round((x0 + x1 - art.width) / 2), round((y0 + y1 - art.height) / 2)))


def main() -> None:
    img = br.vgradient((W, H), [(0, INK800), (0.35, NAVY), (1, INK950)]).convert("RGBA")
    d = ImageDraw.Draw(img)
    cw = W - 2 * M  # content width

    # header ----------------------------------------------------------------------------------
    img.alpha_composite(fit(png("logos/warymind/png/warymind-lockup-on-dark-4096.png"), 64), (M, M))
    f = br.font(24, 600)
    d.text((W - M, M + 32), "Brand kit  ·  warymind.com", font=f, fill=MUTED, anchor="rm")
    y = 330
    eyebrow(d, M, y, "AI-Native Cybersecurity Company")
    hf = br.font(76, 750)
    br.tracked(d, (M, y + 110), "Security intelligence", hf, CLOUD, -0.03, anchor="ls")
    br.tracked(d, (M, y + 196), "for modern infrastructure.", hf, MUTED, -0.03, anchor="ls")

    # logo ------------------------------------------------------------------------------------
    y = 680
    eyebrow(d, M, y, "Logo")
    half = (cw - 32) // 2
    top = y + 40
    tile(img, (M, top, M + half, top + 400), INK950)
    place(img, fit(png("logos/warymind/png/warymind-lockup-on-dark-4096.png"), 104), (M, top, M + half, top + 400))
    tile(img, (M + half + 32, top, W - M, top + 400), "#FFFFFF", outline=None)
    place(img, fit(png("logos/warymind/png/warymind-lockup-on-light-4096.png"), 104), (M + half + 32, top, W - M, top + 400))
    sf = br.font(22, 500)
    d.text((M, top + 440), "On dark: platinum metal mark + Cloud name", font=sf, fill=MUTED, anchor="ls")
    d.text((M + half + 32, top + 440), "On light: gunmetal mark + Deep Navy name", font=sf, fill=MUTED, anchor="ls")
    rules = "Always uppercase WARYMIND  ·  clear space 0.3 × height  ·  min. 140 px / 35 mm wide  ·  never retype it in a font"
    d.text((M, top + 486), rules, font=br.font(22, 600), fill=SOFT, anchor="ls")

    # colour ----------------------------------------------------------------------------------
    y = 1300
    eyebrow(d, M, y, "Colour")
    pal = json.loads((KIT / "colors" / "palette.json").read_text(encoding="utf-8"))
    col = {c["name"]: c["hex"] for g in pal["groups"] for c in g["colors"]}
    grads = {k: v["stops"] for k, v in pal["gradients"].items()}
    rows = [
        [("navy", "Deep Navy"), ("ink-950", "Ink 950"), ("ink-800", "Ink 800"), ("cloud", "Cloud"), ("fg-soft", "Soft"), ("fg-muted", "Muted")],
        [("platinum-metal", "Platinum metal"), ("gunmetal", "Gunmetal"), ("platinum", "Platinum flat"), ("brand-500", "Platinum core")],
        [("signal-400", "Signal"), ("signal-text-on-white", "Signal on white"), ("supremehost-blue", "SupremeHost"), ("leakwatch-violet", "LeakWatch")],
    ]
    nf, hf2 = br.font(24, 650), br.font(21, 500)
    ry = y + 40
    for row in rows:
        n = 6 if len(row) == 6 else 4
        chip_w = (cw - (n - 1) * 24) // n
        for i, (key, label) in enumerate(row):
            x = M + i * (chip_w + 24)
            box = (x, ry, x + chip_w, ry + 150)
            if key in grads:
                g = br.vgradient((chip_w, 150), [(o, c) for o, c in grads[key]]).convert("RGBA")
                mask = Image.new("L", (chip_w, 150), 0)
                ImageDraw.Draw(mask).rounded_rectangle((0, 0, chip_w - 1, 149), 20, fill=255)
                img.paste(g, (x, ry), mask)
                hexes = "  ·  ".join(c for _, c in grads[key])
            else:
                tile(img, box, col[key], outline=LINE, radius=20)
                hexes = col[key]
            d.text((x, ry + 190), label, font=nf, fill=CLOUD, anchor="ls")
            d.text((x, ry + 224), hexes, font=hf2, fill=MUTED, anchor="ls")
        ry += 290
    d.text((M, ry - 20), "Signal aqua is a spice: small marks only, never large fills, buttons or the logo. Product colours only on that product's material.",
           font=sf, fill=SOFT, anchor="ls")

    # type ------------------------------------------------------------------------------------
    y = 2300
    eyebrow(d, M, y, "Typography")
    d.text((M - 8, y + 300), "Aa", font=br.font(300, 750), fill=CLOUD, anchor="ls")
    d.text((M, y + 380), "Plus Jakarta Sans", font=br.font(44, 700), fill=CLOUD, anchor="ls")
    d.text((M, y + 424), "SIL Open Font License · variable 200–800", font=sf, fill=MUTED, anchor="ls")
    wx = M + 760
    for i, (wt, name) in enumerate([(400, "Regular"), (500, "Medium"), (600, "SemiBold"), (700, "Bold"), (800, "ExtraBold")]):
        yy = y + 100 + i * 72
        d.text((wx, yy), f"{name} {wt}", font=br.font(24, 600), fill=MUTED, anchor="ls")
        d.text((wx + 300, yy), "Security intelligence", font=br.font(44, wt), fill=CLOUD, anchor="ls")
    d.text((wx, y + 470), "Headlines: sentence case, tight tracking (−0.03 em), no coloured period.", font=sf, fill=SOFT, anchor="ls")

    # products --------------------------------------------------------------------------------
    y = 2850
    eyebrow(d, M, y, "Products")
    pw = (cw - 2 * 32) // 3
    by = fit(png("logos/byline/png/by-warymind-on-dark-2048.png"), 22)
    products = [
        # WaryMind IR: the full logo is the name (never the compact logo next to "WaryMind IR")
        ("logos/warymind-ir/png/warymind-ir-lockup-on-dark-2048.png", None, False, 52),
        ("logos/supremehost/png/supremehost-logo-512.png", "SupremeHost", True, 120),
        ("logos/leakwatch/png/leakwatch-logo-512.png", "LeakWatch", True, 120),
    ]
    for i, (rel, name, endorsed, lh) in enumerate(products):
        x = M + i * (pw + 32)
        box = (x, y + 40, x + pw, y + 240)
        tile(img, box, INK800)
        if name is None:
            place(img, fit(png(rel), lh), box)
            continue
        place(img, fit(png(rel), lh), (x + 30, y + 40, x + 210, y + 240))
        d.text((x + 230, y + 138 if endorsed else y + 152), name, font=br.font(38, 700), fill=CLOUD, anchor="ls")
        if endorsed:
            img.alpha_composite(by, (x + 232, y + 162))

    d.text((W - M, H - 50), "design/DESIGN.md  ·  design/brand-kit/", font=br.font(20, 500), fill=SUBTLE, anchor="rs")
    out = KIT / "brand-sheet.png"
    img.convert("RGB").save(out, optimize=True)
    print("wrote", out.relative_to(br.ROOT), f"{W}x{H}")


if __name__ == "__main__":
    main()
