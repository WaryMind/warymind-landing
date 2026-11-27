# Illustration generators (dev-only)

Scripts the build agents used to author the vector art. They are not part of the site build.
Playwright-based scripts load it through `design/tools/pw.mjs`.

| Script                               | Output                                                                                                                                          |
| ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `gen_warymind_ir.py`                 | `public/images/products/warymind-ir.svg`                                                                                                        |
| `gen_supremehost.py`                 | `public/images/products/supremehost.svg`                                                                                                        |
| `gen_leakwatch.py`                   | `public/images/products/leakwatch.svg`                                                                                                          |
| `liquid-w/gen-astro.mjs <out.astro>` | `src/components/LiquidW.astro` from `glass/bloom/floor/refl.svg` + `component-head.astro` / `component-body.astro`                              |
| `liquid-w/build.mjs [out.html]`      | standalone preview page of the W layers (`hybrid.html`, gitignored)                                                                             |
| `liquid-w/export.mjs <out.png> [bg]` | raster render of the W, e.g. `design/exports/liquid-w.webp` (not used by the site; the OG image is `public/og.png` from `design/tools/og.html`) |

## Liquid W round-trip

The parts in `liquid-w/` are kept in sync with the committed component, so

```bash
node design/tools/generators/liquid-w/gen-astro.mjs /tmp/LiquidW.astro
cmp /tmp/LiquidW.astro src/components/LiquidW.astro   # identical
```

To change the W, edit the parts (`__W__` is the per-instance id prefix; the path `d` values are
swapped for the `G.*` geometry constants in `gen-astro.mjs`) and regenerate the component, or edit
`LiquidW.astro` directly and re-sync the parts.

`liquid-w/lw.css` is the minimal layer layout used only by `build.mjs` and `export.mjs`; the
component carries its own full styles. `design/exports/liquid-w.webp` was rendered before the
final floor-glow tuning, so a fresh export differs slightly.
