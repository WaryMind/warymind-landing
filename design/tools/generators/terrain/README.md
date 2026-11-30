# Hero mountains (offline terrain renders)

The rock + lake layers around the hero's titanium device (`src/components/HeroShowcase.astro`)
are WebPs with alpha, rendered offline by a seeded, deterministic WebGL2 ray-marcher
(`terrain.html`) in headless Chromium. Nothing here runs on the site.

| file (public/images/hero/) | size | used |
| --- | --- | --- |
| `mountains-3120.webp` / `mountains-1560.webp` | 3120×900 / 1560×450 | front band ≥ 40rem (260% of the device box, left −86%, top 3.4%) |
| `mountains-mobile.webp` | 1200×600 | front band < 40rem (124%, left −12%, top 46%; lighter pose) |
| `mountains-back.webp` | 2400×692 | far ranges behind the device ≥ 40rem (260%, left −20%, top 3.4%) |

The front bands are cut out exactly where the device stands (what lies behind it is transparent),
so they belong to ONE pose and placement. Changing the pose, the frame geometry or a band's
width/left/top means: measure → update `presets.json` → re-render, and then re-measure the
dashboards' keep-out zone (`KEEP_OUT` in `../screens/render.mjs`, see `../screens/README.md`).

```sh
node design/tools/generators/terrain/measure.mjs          # live corners + copy boxes -> design/shots/terrain/layout.json
node design/tools/generators/terrain/render.mjs --preset preview        # fast look (also mobile-preview, back-preview)
node design/tools/generators/terrain/fit.mjs design/shots/terrain/preview.webp   # occlusion + clearance, no browser page
node design/tools/generators/terrain/render.mjs --preset desktop --final   # ~3 min (SwiftShader, ss=3; measured 192 s)
node design/tools/generators/terrain/render.mjs --preset mobile  --final   # ~1-1.5 min (61-92 s)
node design/tools/generators/terrain/render.mjs --preset back    --final   # ~2 min (104 s)
node design/tools/generators/terrain/render.mjs --preset desktop --verify  # fresh process, sha256 vs shipped (also mobile, back)
node design/tools/generators/terrain/probe.mjs            # live acceptance: occlusion, copy/feature clearance, right bleed
node design/tools/generators/terrain/warmpx.mjs public/images/hero/mountains-mobile.webp 1 8   # any R > B pixels
```

Every `--final` run records sizes, qualities, sha256 and the decoded audit in `renders.json`.
Encoding picks the highest quality ≤ `qMax` that fits `budget` (binary search); the 1x desktop
file is a downsample of the decoded 2x master. Colour: the shader clamps to
R ≤ B·(1−coolK) − cool and G ≤ B·(1−coolK/2) before encoding, so decoded pixels stay cool.
Byte-identical output is proven on this machine's headless Chromium/SwiftShader; another
GPU/driver may round differently.
