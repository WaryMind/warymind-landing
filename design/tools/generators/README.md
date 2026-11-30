# Art generators (dev-only)

Scripts that author the site's art. They are not part of the site build: their outputs are
committed under `public/` and served as static files.

| Path                      | Output                                                     |
| ------------------------- | ---------------------------------------------------------- |
| `gen_warymind_ir.py`      | `public/images/products/warymind-ir.svg` (product card)    |
| `gen_supremehost.py`      | `public/images/products/supremehost.svg` (product card)    |
| `gen_leakwatch.py`        | `public/images/products/leakwatch.svg` (product card)      |
| `screens/` (`render.mjs`) | `public/images/screens/<id>.webp` + `<id>-960.webp` (hero) |
| `terrain/` (`render.mjs`) | `public/images/hero/mountains-*.webp` (hero)               |

## Product card illustrations (`gen_*.py`)

Standalone Python scripts (no Playwright, no third-party packages). Each writes to its first
argument (default `./<name>.svg` in the current folder), so pass the output path:

```sh
python design/tools/generators/gen_warymind_ir.py public/images/products/warymind-ir.svg
python design/tools/generators/gen_supremehost.py public/images/products/supremehost.svg
python design/tools/generators/gen_leakwatch.py   public/images/products/leakwatch.svg
```

## Hero dashboards (`screens/`)

Mock "main window" screenshots of the three products, shown rotating in the hero's device
frame (`src/components/HeroShowcase.astro`). Real screenshots replace them later by
overwriting both files per product (any 16:10 WebP; see the README in the repo root).
Rules, components and the chart API are in [`screens/README.md`](screens/README.md).

```sh
node design/tools/generators/screens/render.mjs <warymind-ir|supremehost|leakwatch|all> [--dry-run] [--no-preview] [--force]
```

- It opens `screens/<id>.html` at 960 × 600 with deviceScaleFactor 2, encodes WebP in the
  browser and writes `<id>.webp` (1920 × 1200, target ≤ 170 kB) and `<id>-960.webp`
  (960 × 600, target ≤ 70 kB).
- It fails on page errors, unknown icons, an unloaded font, chrome-geometry drift, glyphs
  outside the font subset, text / chips / buttons / icons inside the hero rock's keep-out zone
  (`KEEP_OUT`, see `screens/README.md`), missed size targets, and warm pixels in the decoded
  WebP.
- `--dry-run` runs every check and writes the previews, but never touches
  `public/images/screens/`. Use it while editing a mock.
- Exit codes:
  - 0: pass;
  - 1: a check failed, and the public files are NOT written unless `--force` is passed;
  - 2: usage error.
- `all` skips pages that do not exist yet. Decoded previews go to
  `design/shots/screens/<id>.png` (gitignored); `--no-preview` skips them.
- **It overwrites the shipped files.** Once a real screenshot is in place, do not render
  that id again, and do not run `all`.
- Needs `node_modules` (Lucide icons and the Plus Jakarta Sans woff2 come from there).

## Hero mountains (`terrain/`)

The rock and lake layers around the device. They are WebPs with alpha, rendered offline by a
seeded, deterministic WebGL2 ray-marcher (`terrain.html`) in headless Chromium. Nothing here
runs on the site. Presets, placement, the colour clamp and the full tool list are in
[`terrain/README.md`](terrain/README.md). Every `--final` run records its output in
`terrain/renders.json`.

```sh
node design/tools/generators/terrain/render.mjs --preset desktop --final   # mountains-3120.webp + mountains-1560.webp
node design/tools/generators/terrain/render.mjs --preset mobile  --final   # mountains-mobile.webp
node design/tools/generators/terrain/render.mjs --preset back    --final   # mountains-back.webp
node design/tools/generators/terrain/render.mjs --preset mobile  --verify  # re-render, compare sha256 with the shipped file
node design/tools/generators/terrain/render.mjs --preset preview           # quick look (also mobile-preview, back-preview), scratch only
```

- **Run each preset in its own process.** Under SwiftShader at `ss=3`, a run takes minutes.
- **Other flags:**
  - `--set key.path=value` overrides a parameter;
  - `--name x` names the scratch output;
  - `--repeat N` checks in-process determinism.
- **Scratch output** goes to `design/shots/terrain/` (gitignored). Only `--final` writes to
  `public/images/hero/` and `renders.json`.
- **The bands are cut out for one device pose and placement.** If `HeroShowcase.astro`'s
  pose, frame geometry or band width/left/top changes, run these steps in order:

  ```sh
  node design/tools/generators/terrain/measure.mjs           # live corners -> design/shots/terrain/layout.json (dev server)
  # update the device / overlay / screen blocks in terrain/presets.json (field meanings: its "_doc";
  # desktop inherits them from "base", mobile and back have their own; device.quad is the outer corners grown slightly)
  node design/tools/generators/terrain/render.mjs --preset preview                       # scratch render
  node design/tools/generators/terrain/fit.mjs design/shots/terrain/preview.webp         # occlusion + clearance from layout.json
  # then the three --final renders above, and:
  node design/tools/generators/terrain/probe.mjs             # live acceptance on the dev server
  ```

  `fit.mjs` reads `design/shots/terrain/layout.json`. It is scratch, so run `measure.mjs`
  first on a fresh checkout. `measure.mjs` overwrites that file unless you pass `--out`.

## `LiquidW` (unused)

`src/components/LiquidW.astro` was the hero mark until the product showcase replaced it. It is
unmounted but kept for reuse, so do not delete it. It has no generator: its frontmatter embeds
the master hexagon-W polygons verbatim from `design/reference/brand-kit/svg/mark.svg` and
computes the brushed-platinum slab at build time (2-tier miter-inset bevels on the 60°
lattice, facet shading, filleted clip, face gradients). To change the look, edit the
parameters and gradient stops in that file. Its build-time guard throws if a bevel facet
collapses (for example if `B1`/`B2`/`B2C` grow too large for the 20-unit crown corner edges).

The old orange "liquid ribbon W" generator (`liquid-w/`) and its raster export
(`design/exports/liquid-w.webp`) were removed with the switch to the PLATINUM palette. The lab
prototype the component was ported from (`design/lab/plat-brushed.gen.mjs`) is gitignored
scratch and is not needed to rebuild anything.
