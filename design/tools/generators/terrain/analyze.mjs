#!/usr/bin/env node
// Tone audit of a rendered twin WebP (decoded exactly as a browser decodes it).
//   node design/tools/generators/terrain/analyze.mjs out/x.webp [--horizon 0.716] [--rect x0,y0,x1,y1 (normalised)]...
// Prints, for opaque pixels (alpha >= 250): percentiles of sRGB max(R,G,B) above the horizon
// (rock) and below it (water + rock feet), the warm-pixel count (R > B), plus per-rect stats.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
let root = dirname(fileURLToPath(import.meta.url));
while (!existsSync(join(root, "design", "tools", "pw.mjs"))) root = dirname(root);
const { chromium } = await import(pathToFileURL(join(root, "design", "tools", "pw.mjs")).href);

const args = process.argv.slice(2);
const file = resolve(args[0]);
const opt = (n, d) => {
  const i = args.indexOf(`--${n}`);
  return i === -1 ? d : args[i + 1];
};
const horizon = Number(opt("horizon", 0.716));
const rects = args.flatMap((a, i) => (a === "--rect" ? [args[i + 1].split(",").map(Number)] : []));
const b64 = readFileSync(file).toString("base64");
const browser = await chromium.launch();
const page = await browser.newPage();
const res = await page.evaluate(
  async ({ b64, horizon, rects }) => {
    const blob = await (await fetch("data:image/webp;base64," + b64)).blob();
    const bmp = await createImageBitmap(blob, { premultiplyAlpha: "none", colorSpaceConversion: "none" });
    const W = bmp.width, H = bmp.height;
    const c = new OffscreenCanvas(W, H);
    const g = c.getContext("2d");
    g.drawImage(bmp, 0, 0);
    const d = g.getImageData(0, 0, W, H).data;
    const pct = (arr) => {
      if (!arr.length) return null;
      arr.sort((a, b) => a - b);
      const p = (q) => arr[Math.min(arr.length - 1, Math.floor(q * arr.length))];
      return { n: arr.length, p10: p(0.1), p25: p(0.25), p50: p(0.5), p75: p(0.75), p90: p(0.9), p99: p(0.99), max: arr[arr.length - 1] };
    };
    const above = [], below = [];
    let warm = 0, maxRB = -999;
    const hy = Math.round(horizon * H);
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4;
        const a = d[i + 3];
        if (a < 250) continue;
        const m = Math.max(d[i], d[i + 1], d[i + 2]);
        (y < hy ? above : below).push(m);
        if (d[i] > d[i + 2]) warm++;
        maxRB = Math.max(maxRB, d[i] - d[i + 2]);
      }
    const rs = rects.map(([x0, y0, x1, y1]) => {
      const v = [], col = [0, 0, 0];
      let n = 0, aSum = 0, cnt = 0;
      for (let y = Math.floor(y0 * H); y < Math.floor(y1 * H); y++)
        for (let x = Math.floor(x0 * W); x < Math.floor(x1 * W); x++) {
          const i = (y * W + x) * 4;
          aSum += d[i + 3];
          cnt++;
          if (d[i + 3] < 250) continue;
          v.push(Math.max(d[i], d[i + 1], d[i + 2]));
          col[0] += d[i]; col[1] += d[i + 1]; col[2] += d[i + 2]; n++;
        }
      return { rect: [x0, y0, x1, y1], meanAlpha: +(aSum / Math.max(cnt, 1)).toFixed(1), meanRGB: col.map((x) => +(x / Math.max(n, 1)).toFixed(1)), stats: pct(v) };
    });
    return { W, H, rockAbove: pct(above), belowHorizon: pct(below), warmPx: warm, maxRB, rects: rs };
  },
  { b64, horizon, rects },
);
console.log(JSON.stringify(res, null, 1));
await browser.close();
