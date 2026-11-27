// Render the LiquidW (rest state, incl. bloom/floor/reflection) to a PNG ~1600px wide.
//   node design/tools/generators/liquid-w/export.mjs <out.png> [background, default "transparent"]
import { readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "../../pw.mjs";
const dir = new URL(".", import.meta.url);
const rd = (n) => readFileSync(new URL(n, dir), "utf8").trim();
const P = "og-";
const svg = (cls, body) => `<svg class="lw-layer ${cls}" viewBox="0 0 237.57 100" overflow="visible">${body.replaceAll("__W__", P)}</svg>`;
const OUT_W = 1600, M = 34, UNITS_W = 237.57 + 2 * M, S = OUT_W / UNITS_W; // px per unit
const top = M, bottom = 134; // mark units: bloom above, reflection + bloom below
const OUT_H = Math.round((top + bottom) * S);
const bg = process.argv[3] || "transparent";
const html = `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;background:${bg}}
.stage{position:absolute;left:${(M * S).toFixed(2)}px;top:${(top * S).toFixed(2)}px;width:${(237.57 * S).toFixed(2)}px}
${rd("lw.css")}</style></head><body><div class="stage"><div class="lw">
${svg("lw-floor", rd("floor.svg"))}${svg("lw-refl", rd("refl.svg"))}<div class="lw-float"><div class="lw-bloomwrap">${svg("lw-bloom", rd("bloom.svg"))}</div><div class="lw-tilt">${svg("lw-glass", rd("glass.svg"))}</div></div></div></div></body></html>`;
const htmlPath = join(tmpdir(), "warymind-liquid-w-export.html"); // scratch page, not committed
writeFileSync(htmlPath, html);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: OUT_W, height: OUT_H }, deviceScaleFactor: 1 });
await page.goto(pathToFileURL(htmlPath).href);
await page.waitForTimeout(400);
await page.screenshot({ path: process.argv[2], omitBackground: bg === "transparent" });
await browser.close();
console.log("saved", process.argv[2], OUT_W, OUT_H, "W px", (237.57 * S).toFixed(1));
