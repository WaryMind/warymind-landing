# WaryMind brand kit

Logos, colours and the font, ready for posters, banners, decks and print. The rules for using them
are in [../DESIGN.md](../DESIGN.md). [brand-sheet.png](brand-sheet.png) is the one-page overview.

| Folder | What |
| --- | --- |
| `logos/warymind/` | WARYMIND lockup (horizontal, stacked), mark, 16/24 px small cuts, app icon; PNGs in `png/` |
| `logos/warymind-ir/`, `logos/supremehost/`, `logos/leakwatch/` | Product logos, SVG + `png/` |
| `logos/byline/` | "BY ⬢ WARYMIND" endorsement for SupremeHost and LeakWatch |
| `colors/` | `palette.ase` (Adobe), `palette.gpl` (GIMP/Inkscape/Krita), `palette.css`, `palette.json` |
| `fonts/` | Plus Jakarta Sans, Latin: variable + static weights, `OFL.txt` licence |

File name suffixes say which background a logo is for: `-on-dark`, `-on-light`, `-mono-navy`,
`-mono-white`. Prefer SVG. The PNGs are transparent and cropped to the artwork, so add the
clear space (0.3 × mark height) yourself.

Everything here is generated. Don't edit it by hand: change the sources and run
`.venv/bin/python design/tools/build_brand_kit.py` (setup in DESIGN.md §9).
