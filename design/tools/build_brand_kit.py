"""Build the designer brand kit, design/brand-kit/, from the same sources as the website.

Everything is generated, so the kit never drifts from the site:
  logos      src/lib/logo-geometry.ts (+ the kit masters for the stacked lockup), the product logo SVGs
  colours    src/styles/global.css tokens, design/BRIEF.md (Signal on white), the dashboard mocks (status)
  font       Plus Jakarta Sans from node_modules/@fontsource-variable/plus-jakarta-sans (Latin subset)

Writes design/brand-kit/:
  fonts/      PlusJakartaSans-VariableFont_wght.ttf, static Regular/Medium/SemiBold/Bold/ExtraBold, OFL.txt
  logos/warymind/      lockup (horizontal + stacked), mark, small cuts, app icon: SVG + transparent PNG
  logos/warymind-ir/   compact + full lockup: SVG + PNG
  logos/supremehost/, logos/leakwatch/   SVG + PNG
  logos/byline/        "BY ⬢ WARYMIND" endorsement, outlined (no font needed): SVG + PNG
  colors/     palette.json, palette.css, palette.ase (Adobe), palette.gpl (GIMP / Inkscape / Krita)
  brand-sheet.png      one-page overview (design/tools/build_brand_sheet.py)

File names say the ground the logo is for: *-on-dark (navy / dark backgrounds), *-on-light (white /
light backgrounds), *-mono-navy and *-mono-white (one colour).

usage:  .venv/bin/python design/tools/build_brand_kit.py      (setup: see design/DESIGN.md §9)
needs:  Pillow, fonttools, brotli (design/tools/requirements.txt), `npm install` (font source);
        macOS for the PNGs of the product logos and the byline (rendered with QuickLook)
"""

from __future__ import annotations

import json
import re
import shutil
import struct
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import brand_raster as br  # noqa: E402
from fontTools.pens.basePen import BasePen  # noqa: E402
from fontTools.ttLib import TTFont  # noqa: E402
from fontTools.varLib import instancer  # noqa: E402
from PIL import Image  # noqa: E402

ROOT = br.ROOT
KIT = ROOT / "design" / "brand-kit"
FONT_PKG = ROOT / "node_modules" / "@fontsource-variable" / "plus-jakarta-sans"
VF_NAME = "PlusJakartaSans-VariableFont_wght.ttf"
STATICS = [(400, "Regular"), (500, "Medium"), (600, "SemiBold"), (700, "Bold"), (800, "ExtraBold")]
GROUNDS = {"dark": "on-dark", "light": "on-light", "navy": "mono-navy", "white": "mono-white"}
G = br.GEOM


def write(path: Path, data: str | bytes) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    if isinstance(data, bytes):
        path.write_bytes(data)
    else:
        path.write_text(data, encoding="utf-8", newline="\n")
    print("wrote", path.relative_to(ROOT))


def save_png(img: Image.Image, path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    img.save(path, optimize=True)
    print("wrote", path.relative_to(ROOT), f"{img.width}x{img.height}")


def bbox(ds: list[str]) -> list[float]:
    pts = [pt for d in ds for p in br.subpaths(d) for pt in p]
    xs, ys = [p[0] for p in pts], [p[1] for p in pts]
    return [min(xs), min(ys), max(xs) - min(xs), max(ys) - min(ys)]


# ---------------------------------------------------------------- SVG

def svg_doc(vb, layers, title: str = "WaryMind") -> str:
    """layers = [(path d, paint)]; paint = "#hex" or gradient stops. Gradients span each path's own
    box (objectBoundingBox), the same as public/logo*.svg."""
    defs, body = [], []
    for i, (d, paint) in enumerate(layers):
        if isinstance(paint, list):
            gid = f"wm-g{i}"
            stops = "".join(f'<stop offset="{o:g}" stop-color="{c}"/>' for o, c in paint)
            defs.append(f'<linearGradient id="{gid}" x1="0" y1="0" x2="0" y2="1">{stops}</linearGradient>')
            fill = f"url(#{gid})"
        else:
            fill = paint
        body.append(f'<path fill="{fill}" d="{d}"/>')
    vbs = " ".join(f"{round(v, 2):g}" for v in vb)
    head = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vbs}" width="{round(vb[2], 2):g}" '
            f'height="{round(vb[3], 2):g}" role="img"><title>{title}</title>')
    return head + (f"<defs>{''.join(defs)}</defs>" if defs else "") + "".join(body) + "</svg>\n"


# ---------------------------------------------------------------- fonts

def build_fonts() -> Path:
    out = KIT / "fonts"
    out.mkdir(parents=True, exist_ok=True)
    vf = TTFont(FONT_PKG / "files" / "plus-jakarta-sans-latin-wght-normal.woff2", recalcTimestamp=False)
    vf.flavor = None
    vf.save(out / VF_NAME)
    print("wrote", (out / VF_NAME).relative_to(ROOT))
    for weight, style in STATICS:
        f = instancer.instantiateVariableFont(TTFont(out / VF_NAME, recalcTimestamp=False), {"wght": weight}, updateFontNames=True)
        f["OS/2"].usWeightClass = weight
        f.save(out / f"PlusJakartaSans-{style}.ttf")
        print("wrote", (out / f"PlusJakartaSans-{style}.ttf").relative_to(ROOT))
    shutil.copyfile(FONT_PKG / "LICENSE", out / "OFL.txt")
    br.FONT = out / VF_NAME
    return out / VF_NAME


# ---------------------------------------------------------------- WaryMind logos

def build_warymind() -> None:
    out = KIT / "logos" / "warymind"
    lockup_vb = [float(v) for v in br.const("LOCKUP_VIEWBOX").split()]
    mark_vb = [float(v) for v in br.const("MARK_VIEWBOX").split()]
    lm, lw, mk = br.const("LOCKUP_MARK_PATH"), br.const("LOCKUP_WORDMARK_PATH"), br.const("MARK_PATH")
    # stacked lockup: geometry from the kit master, cropped to the artwork like the horizontal one
    stacked = re.findall(r' d="([^"]+)"', (ROOT / "design/reference/brand-kit/svg/lockup-stacked.svg").read_text())
    st_vb = bbox(stacked)
    ratio = lockup_vb[2] / lockup_vb[3]

    for on, tag in GROUNDS.items():
        m, w = br.PAINTS[on]
        write(out / f"warymind-lockup-{tag}.svg", svg_doc(lockup_vb, [(lm, m), (lw, w)]))
        write(out / f"warymind-lockup-stacked-{tag}.svg", svg_doc(st_vb, [(stacked[0], m)] + [(d, w) for d in stacked[1:]]))
        write(out / f"warymind-mark-{tag}.svg", svg_doc(mark_vb, [(mk, m)]))
        for width in (1024, 4096):
            img = br.lockup(round(width / ratio), on)  # whole-pixel height -> width off by ~1 px; snap it
            img = img.convert("RGBa").resize((width, img.height), Image.LANCZOS).convert("RGBA")
            save_png(img, out / "png" / f"warymind-lockup-{tag}-{width}.png")
        for width in (512, 2048):
            save_png(br.mark(round(width * mark_vb[3] / mark_vb[2]), on), out / "png" / f"warymind-mark-{tag}-{width}.png")
        stacked_h = 1024
        save_png(br.paths_layer(st_vb, stacked_h, [(stacked[0], m)] + [(d, w) for d in stacked[1:]]),
                 out / "png" / f"warymind-lockup-stacked-{tag}-{stacked_h}h.png")

    # small cuts (pixel-fitted, for 16 / 24 px only): flat Platinum on dark, Deep Navy on light
    for n in (16, 24):
        vb, d = re.search(rf'MARK_SMALL_{n} = \{{ viewBox: "([^"]+)", size: \d+, d: "([^"]+)"', G).groups()
        vbf = [float(v) for v in vb.split()]
        write(out / "small" / f"warymind-mark-{n}px-on-dark.svg", svg_doc(vbf, [(d, "#DFE3E9")]))
        write(out / "small" / f"warymind-mark-{n}px-on-light.svg", svg_doc(vbf, [(d, br.NAVY)]))

    # app icon (navy plate + platinum mark), same master as the site's PNG icons
    shutil.copyfile(ROOT / "design/tools/icons/app-icon-square.svg", out / "warymind-app-icon.svg")
    shutil.copyfile(ROOT / "public/icon-512.png", out / "png" / "warymind-app-icon-512.png")
    print("wrote", (out / "warymind-app-icon.svg").relative_to(ROOT), "+ png/warymind-app-icon-512.png")


# ---------------------------------------------------------------- product logos

def build_products() -> None:
    ir_src = ROOT / "design" / "exports" / "warymind-ir"
    out = KIT / "logos" / "warymind-ir"
    for kind in ("compact", "lockup"):
        for src_tag, tag in (("dark", "on-dark"), ("light", "on-light")):
            svg = (ir_src / f"warymind-ir-{kind}-{src_tag}.svg").read_text(encoding="utf-8")
            write(out / f"warymind-ir-{kind}-{tag}.svg", svg)
            save_png(br.svg_png(svg, 2048), out / "png" / f"warymind-ir-{kind}-{tag}-2048.png")
        mono = (ir_src / f"warymind-ir-{kind}-mono.svg").read_text(encoding="utf-8")
        write(out / f"warymind-ir-{kind}-mono-navy.svg", mono.replace("currentColor", br.NAVY))
        write(out / f"warymind-ir-{kind}-mono-white.svg", mono.replace("currentColor", br.WHITE))

    for name in ("supremehost", "leakwatch"):
        src = ROOT / "public" / "images" / "products" / f"{name}-logo.svg"
        out = KIT / "logos" / name
        write(out / f"{name}-logo.svg", src.read_text(encoding="utf-8"))
        big = br.svg_png(src, 2048)
        save_png(big, out / "png" / f"{name}-logo-2048.png")
        save_png(big.convert("RGBa").resize((512, 512), Image.LANCZOS).convert("RGBA"), out / "png" / f"{name}-logo-512.png")


# ---------------------------------------------------------------- byline "BY ⬢ WARYMIND"

class CubicPathPen(BasePen):
    """Glyph outline -> absolute M/L/C/Z path data (quadratics turned into exact cubics)."""

    def __init__(self, glyph_set, xform):
        super().__init__(glyph_set)
        self.parts: list[str] = []
        self.xform = xform

    def _pt(self, p) -> str:
        x, y = self.xform(p)
        return f"{x:.2f} {y:.2f}"

    def _moveTo(self, p):
        self.parts.append("M" + self._pt(p))

    def _lineTo(self, p):
        self.parts.append("L" + self._pt(p))

    def _curveToOne(self, p1, p2, p3):
        self.parts.append(f"C{self._pt(p1)} {self._pt(p2)} {self._pt(p3)}")

    def _qCurveToOne(self, p1, p2):
        p0 = self._getCurrentPoint()
        c1 = (p0[0] + 2 / 3 * (p1[0] - p0[0]), p0[1] + 2 / 3 * (p1[1] - p0[1]))
        c2 = (p2[0] + 2 / 3 * (p1[0] - p2[0]), p2[1] + 2 / 3 * (p1[1] - p2[1]))
        self._curveToOne(c1, c2, p2)

    def _closePath(self):
        self.parts.append("Z")


def build_byline(vf_path: Path) -> None:
    """BY in Plus Jakarta Sans SemiBold (600), uppercase, tracking 0.22 em, cap height = the
    wordmark's cap height (0.4 x lockup height), on the wordmark's baseline; then the lockup.
    Gap BY -> mark = 0.22 em tracking + 0.5 em, as on the site (ProductCard .pc-by)."""
    vf = TTFont(vf_path)
    gs = vf.getGlyphSet(location={"wght": 600})
    cmap = vf.getBestCmap()
    upm, cap = vf["head"].unitsPerEm, vf["OS/2"].sCapHeight
    vb = [float(v) for v in br.const("LOCKUP_VIEWBOX").split()]
    word_box = bbox([br.const("LOCKUP_WORDMARK_PATH")])
    baseline, cap_h = word_box[1] + word_box[3], word_box[3]
    size = cap_h * upm / cap  # font size in lockup units
    s, track = size / upm, 0.22 * size
    names = [cmap[ord(c)] for c in "BY"]
    run = sum(gs[n].width * s + track for n in names)
    x = vb[0] - 0.5 * size - run  # BY ends 0.5 em (+ tracking) before the mark
    parts = []
    for n in names:
        x0 = x
        pen = CubicPathPen(gs, lambda p, x0=x0: (x0 + p[0] * s, baseline - p[1] * s))
        gs[n].draw(pen)
        parts.append("".join(pen.parts))
        x += gs[n].width * s + track
    by = "".join(parts)
    ink = bbox([by])
    full_vb = [ink[0], vb[1], vb[0] + vb[2] - ink[0], vb[3]]
    lm, lw = br.const("LOCKUP_MARK_PATH"), br.const("LOCKUP_WORDMARK_PATH")
    out = KIT / "logos" / "byline"
    for on, tag, by_colour in (("dark", "on-dark", "#A1AAB6"), ("light", "on-light", "#5A616C")):
        m, w = br.PAINTS[on]
        svg = svg_doc(full_vb, [(by, by_colour), (lm, m), (lw, w)], title="by WaryMind")
        write(out / f"by-warymind-{tag}.svg", svg)
        save_png(br.svg_png(svg, 2048), out / "png" / f"by-warymind-{tag}-2048.png")


# ---------------------------------------------------------------- colours

def palette() -> tuple[list, dict]:
    css = (ROOT / "src" / "styles" / "global.css").read_text(encoding="utf-8")
    brief = (ROOT / "design" / "BRIEF.md").read_text(encoding="utf-8")
    mocks = "".join(p.read_text(encoding="utf-8") for p in sorted((ROOT / "design/tools/generators/screens").rglob("*.css")))

    def tok(name: str) -> str:
        return re.search(rf"--color-{name}:\s*(#[0-9a-fA-F]{{6}})", css).group(1).upper()

    def status(name: str) -> str:
        return re.search(rf"--{name}:\s*(#[0-9a-fA-F]{{6}})", mocks).group(1).upper()

    signal_text = re.search(r"`(#[0-9A-Fa-f]{6})` for text", brief).group(1).upper()
    metal = [(f"metal-{k}", c.upper(), f"platinum gradient stop {round(o * 100)}%") for (o, c), k in zip(br.METAL, ("top", "mid", "bottom"))]
    gun = [(f"gunmetal-{k}", c.upper(), f"gunmetal gradient stop {round(o * 100)}%") for (o, c), k in zip(br.GUNMETAL, ("top", "mid", "bottom"))]
    groups = [
        ("Grounds", [("ink-950", tok("ink-950"), "deepest background, gradient end"),
                     ("navy", tok("navy"), "main background (Deep Navy)"),
                     ("ink-800", tok("ink-800"), "cards and panels, gradient start")]),
        ("Text on dark", [("cloud", tok("cloud"), "headlines, the wordmark"),
                          ("fg-soft", tok("fg-soft"), "body copy"),
                          ("fg-muted", tok("fg-muted"), "captions, bylines, small print")]),
        ("Platinum metal (mark on dark)", metal + [("platinum", tok("platinum"), "flat platinum: small mark cuts"),
                                                   ("brand-500", tok("brand-500"), "hairlines, icons, dashes")]),
        ("Gunmetal (mark on light)", gun),
        ("Signal accent (small marks only)", [("signal-400", tok("signal-400"), "eyebrow dash, focus, one highlight"),
                                              ("signal-text-on-white", signal_text, "Signal text/links on light grounds"),
                                              ("signal-icon-on-white", tok("signal-600"), "Signal icons on light grounds")]),
        ("Products", [("supremehost-blue", tok("host-500"), "SupremeHost material only"),
                      ("leakwatch-violet", tok("leak-500"), "LeakWatch material only")]),
        ("Status (dashboards only)", [(n, status(n), f"severity: {label}") for n, label in
                                     (("ok", "ok / resolved"), ("crit", "critical"), ("high", "high"), ("med", "medium"), ("low", "low"))]),
    ]
    gradients = {
        "platinum-metal": [[o, c.upper()] for o, c in br.METAL],
        "gunmetal": [[o, c.upper()] for o, c in br.GUNMETAL],
        "navy-ground": [[0, tok("ink-800")], [1, tok("ink-950")]],
    }
    return groups, gradients


def build_colours() -> None:
    groups, gradients = palette()
    out = KIT / "colors"
    data = {
        "name": "WaryMind",
        "source": "src/styles/global.css (generated by design/tools/build_brand_kit.py)",
        "groups": [{"name": g, "colors": [{"name": n, "hex": h, "rgb": list(br.rgb(h)), "use": u} for n, h, u in items]}
                   for g, items in groups],
        "gradients": {k: {"direction": "top to bottom", "stops": v} for k, v in gradients.items()},
    }
    write(out / "palette.json", json.dumps(data, indent=2) + "\n")

    css = ["/* WaryMind colours, generated by design/tools/build_brand_kit.py */", ":root {"]
    for g, items in groups:
        css.append(f"  /* {g} */")
        css += [f"  --wm-{n}: {h}; /* {u} */" for n, h, u in items]
    for k, v in gradients.items():
        css.append(f"  --wm-{k}: linear-gradient(180deg, " + ", ".join(f"{c} {round(o * 100)}%" for o, c in v) + ");")
    write(out / "palette.css", "\n".join(css + ["}"]) + "\n")

    gpl = ["GIMP Palette", "Name: WaryMind", "Columns: 3", "#"]
    for _, items in groups:
        gpl += ["{:3d} {:3d} {:3d}\t{}".format(*br.rgb(h), n) for n, h, _ in items]
    write(out / "palette.gpl", "\n".join(gpl) + "\n")

    def ase_name(n: str) -> bytes:
        return struct.pack(">H", len(n) + 1) + (n + "\0").encode("utf-16-be")

    blocks = []
    for g, items in groups:
        body = ase_name(g)
        blocks.append(struct.pack(">HI", 0xC001, len(body)) + body)
        for n, h, _ in items:
            r, gr, b = (c / 255 for c in br.rgb(h))
            body = ase_name(f"{n} {h}") + b"RGB " + struct.pack(">fffH", r, gr, b, 2)
            blocks.append(struct.pack(">HI", 0x0001, len(body)) + body)
        blocks.append(struct.pack(">HI", 0xC002, 0))
    write(out / "palette.ase", b"ASEF" + struct.pack(">HHI", 1, 0, len(blocks)) + b"".join(blocks))


if __name__ == "__main__":
    vf = build_fonts()
    build_colours()
    build_warymind()
    build_products()
    build_byline(vf)
    if (Path(__file__).parent / "build_brand_sheet.py").exists():
        import build_brand_sheet

        build_brand_sheet.main()
