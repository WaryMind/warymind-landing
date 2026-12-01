# Product console screens (hero showcase)

Mock "main window" screenshots of the three products, shown rotating in the hero device frame.
Real screenshots replace them later by **overwriting the two output files per product**.

**Real captures on the site now:**
- `supremehost`: the owner's fleet view.
- `leakwatch`: the real dashboard, captured in English and dark theme at 960 x 600 @2x. It runs on
  synthetic, vendor-neutral runs from the repo's `tests/make_*fixture.py`.

`render.mjs all` skips both. Render one by name only to bring its mock back on purpose.

To re-capture LeakWatch after its dashboard changes, run one command:

```bash
design/tools/capture-leakwatch/run.sh /path/to/leakwatch-checkout
```

It takes about 10 s on macOS and needs no Docker. Add `--dry-run` to only preview the result in
`design/shots/screens/`. See the script's header for the steps.

## Output contract

| file                                   | size        | notes                    |
| -------------------------------------- | ----------- | ------------------------ |
| `public/images/screens/<id>.webp`      | 1920 x 1200 | 2x, target <= 170 kB     |
| `public/images/screens/<id>-960.webp`  | 960 x 600   | 1x, target <= 70 kB      |

`<id>` = `warymind-ir` | `supremehost` | `leakwatch`. Any 16:10 image works as a replacement,
as long as it respects the keep-out zone below. The site appends `?v=<content hash>` to these
URLs at build time, so a swapped file is not stuck behind the 7-day `/images/*` cache.

### Keep-out zone

In the hero the front rock stands in front of the device's lower corners. Measured by mapping
the live band back into this 960 x 600 space (pose A at 640, 1024, 1440 and 1920 px, pose B
at 375), unioned, plus an 8 px margin. Covered, in mock px:

| rows (y) | right corner: covered from x | left corner: covered up to x |
| -------- | ---------------------------- | ---------------------------- |
| 480-489  | 950                          | -                            |
| 490-499  | 929                          | -                            |
| 500-509  | 919                          | -                            |
| 510-519  | 908                          | -                            |
| 520-529  | 901                          | -                            |
| 530-539  | 880                          | -                            |
| 540-549  | 869                          | -                            |
| 550-559  | 862                          | 16                           |
| 560-569  | 856                          | 27                           |
| 570-579  | 844                          | 43                           |
| 580-589  | 834                          | 57                           |
| 590-599  | 816                          | 74                           |

Nothing above y 480 is ever covered. A simpler, conservative version for real screenshots:
x >= 900 from y 480, x >= 840 from y 530, x >= 815 from y 580, and x <= 74 from y 550.

- The mocks keep every text line, chip, button and icon out of it; `render.mjs` fails
  otherwise (table = `KEEP_OUT` in `render.mjs`). Accepted: the shared sidebar footer
  (`.side-foot`), whose avatar is about half covered at >= 640 px.
- A real screenshot dropped over `<id>.webp` / `<id>-960.webp` loses the same corners and is
  not checked: pad or crop it so nothing important lands there.
- If the hero pose, the bezel or a band's placement changes, re-measure (map the band into
  mock space as above) and update both `KEEP_OUT` and this table.

## Render

```sh
node design/tools/generators/screens/render.mjs <id|all> [--dry-run] [--no-preview] [--force]
```

Opens `<id>.html` at 960 x 600 (deviceScaleFactor 2), waits for fonts, icons and charts,
encodes WebP in the browser (quality from 0.86 down until the size target is met), then
decodes the result and fails on: page errors, unknown icons, font not loaded, shared chrome
geometry drift (sidebar 180, topbar 52, rows 84/220/188, padding 16, gap 12), characters
outside the latin font subset, text / chips / buttons / icons inside the keep-out zone,
size target missed, warm (amber/orange) pixels. A failing render never writes the public
files (`--force` does). `--dry-run` runs every check and writes the previews but never
touches `public/images/screens/`. Decoded previews: `design/shots/screens/<id>.png`
(gitignored). `all` skips pages that do not exist yet.

## Files

- `shell.css` — shared chrome and components (sidebar, topbar, 12-col content grid with
  fixed rows, cards, KPI tiles, ranked lists, rows, chips, legends, meters, chart styles).
  Fixed geometry, so the three images line up when they crossfade. Accent comes from
  `<body data-accent="brand|host|leak">`.
- `lib.js` — icons (`<i class="ic" data-i="lucide-name">`, injected by render.mjs from
  `node_modules/@lucide/astro`), seeded data (`WM.rng`, `WM.series`, `WM.bump`) and charts
  (`WM.lineChart`, `WM.spark`, `WM.bars`, `WM.ring`). Call them inside `WM.ready(() => …)`.
- `supremehost.html`, `warymind-ir.html`, `leakwatch.html` — one page per product
  (`supremehost.html` is the simplest; copy its structure for a new one).

Data is fictional: IPs from documentation ranges, `example.*` domains, no real names or CVE IDs.
The three pages share one story: internal hosts are in `192.0.2.0/24` (build-03 is
`192.0.2.40`), and `198.51.100.0/24` / `203.0.113.0/24` are external. US spelling in visible
text.
