#!/usr/bin/env node
// Score a rendered band against the live layout, without a browser page of the site:
//
//   node design/tools/generators/terrain/fit.mjs <band.webp> [--layout design/shots/terrain/layout.json]
//        [--kind desktop|mobile|back] [--bg #060a13]
//
// (1) screen occlusion: the 16:10 screen quad (layout.json, measured by measure.mjs) is sampled in
//     screen uv; every band pixel there with alpha >= 16 is rock IN FRONT of the screen (whatever
//     lies behind the device is cut to alpha 0 by the generator). Prints the covered %, the part
//     outside the allowed corners (u >= 0.88 & v >= 0.80, u <= 0.10 & v >= 0.88), and a grid.
// (2) clearance: for every width in layout.json that uses this band, the max visible delta
//     a * max|c - bg| (0..255) inside each copy box (+32 px), feature item and the controls,
//     plus the pixel count with delta >= 8. Acceptance: copy + features max < 8.
// kind defaults from the size (desktop 3120/1560 wide, mobile 2:1, else back); or pass --kind.
import { readFileSync, existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
let root = here;
while (!existsSync(join(root, "design", "tools", "pw.mjs"))) root = dirname(root);
const { chromium } = await import(pathToFileURL(join(root, "design", "tools", "pw.mjs")).href);

const args = process.argv.slice(2);
const opt = (n, d) => {
  const i = args.indexOf(`--${n}`);
  return i === -1 ? d : args[i + 1];
};
const file = resolve(args[0]);
const layout = JSON.parse(readFileSync(resolve(opt("layout", join(root, "design/shots/terrain/layout.json"))), "utf8"));
const bgHex = opt("bg", "#060a13");
const bg = [1, 3, 5].map((i) => parseInt(bgHex.slice(i, i + 2), 16));

const browser = await chromium.launch();
const page = await browser.newPage();
const img = await page.evaluate(async (b64) => {
  const blob = await (await fetch("data:image/webp;base64," + b64)).blob();
  const bmp = await createImageBitmap(blob, { premultiplyAlpha: "none", colorSpaceConversion: "none" });
  const c = new OffscreenCanvas(bmp.width, bmp.height);
  const g = c.getContext("2d");
  g.drawImage(bmp, 0, 0);
  return { W: bmp.width, H: bmp.height, d: Array.from(g.getImageData(0, 0, bmp.width, bmp.height).data) };
}, readFileSync(file).toString("base64"));
await browser.close();
const { W, H, d } = img;
const aspect = W / H;
// desktop band 3120x900 (previews 1560x450), back layer 2400x692 (1200x346), mobile 2:1
const kind = opt("kind", Math.abs(aspect - 2) < 0.02 ? "mobile" : W % 1560 === 0 ? "desktop" : "back");
const widths = Object.entries(layout).filter(([, m]) =>
  kind === "mobile" ? m.band.includes("mobile") : !m.band.includes("mobile"),
);
console.log(`${file} ${W}x${H} kind=${kind}`);

// unit square -> quad homography (Heckbert); q = [tl, tr, br, bl]
const homography = ([[x0, y0], [x1, y1], [x2, y2], [x3, y3]]) => {
  const sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3;
  const dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2, den = dx1 * dy2 - dx2 * dy1;
  const g = (sx * dy2 - dx2 * sy) / den, h = (dx1 * sy - sx * dy1) / den;
  const a = x1 - x0 + g * x1, b = x3 - x0 + h * x3, c = x0, dd = y1 - y0 + g * y1, e = y3 - y0 + h * y3, f = y0;
  return (u, v) => {
    const w = g * u + h * v + 1;
    return [(a * u + b * v + c) / w, (dd * u + e * v + f) / w];
  };
};
const px = (u, v) => {
  const x = Math.min(W - 1, Math.max(0, Math.floor(u * W)));
  const y = Math.min(H - 1, Math.max(0, Math.floor(v * H)));
  return (y * W + x) * 4;
};
const delta = (i) => (d[i + 3] / 255) * Math.max(Math.abs(d[i] - bg[0]), Math.abs(d[i + 1] - bg[1]), Math.abs(d[i + 2] - bg[2]));

if (kind !== "back") {
  const s = widths[0][1].screen;
  const map = homography([s.tl, s.tr, s.br, s.bl]);
  const N = 200, M = 125;
  let cov = 0, covW = 0, outside = 0;
  const grid = Array.from({ length: 10 }, () => new Array(10).fill(0));
  const gridN = Array.from({ length: 10 }, () => new Array(10).fill(0));
  let minU = 1, maxU = 0, minV = 1;
  for (let j = 0; j < M; j++)
    for (let i = 0; i < N; i++) {
      const u = (i + 0.5) / N, v = (j + 0.5) / M;
      const [bu, bv] = map(u, v);
      const k = px(bu, bv);
      const gi = Math.floor(v * 10), gj = Math.floor(u * 10);
      gridN[gi][gj]++;
      if (bv < 0 || bv > 1 || bu < 0 || bu > 1) continue;
      const a = d[k + 3];
      covW += a / 255;
      if (a >= 16) {
        cov++;
        grid[gi][gj]++;
        const allowed = (u >= 0.88 && v >= 0.8) || (u <= 0.1 && v >= 0.88);
        if (!allowed) {
          outside++;
          if (u > 0.5) minU = Math.min(minU, u);
          else maxU = Math.max(maxU, u);
          minV = Math.min(minV, v);
        }
      }
    }
  const tot = N * M;
  console.log(
    `screen occlusion: ${((100 * cov) / tot).toFixed(2)}% (alpha>=16), alpha-weighted ${((100 * covW) / tot).toFixed(2)}%,` +
      ` outside allowed corners ${((100 * outside) / tot).toFixed(2)}%` +
      (outside ? ` (right side from u ${minU.toFixed(3)}, left side to u ${maxU.toFixed(3)}, from v ${minV.toFixed(3)})` : ""),
  );
  for (let gi = 5; gi < 10; gi++)
    console.log(`  v ${(gi / 10).toFixed(1)}-${((gi + 1) / 10).toFixed(1)}: ` + grid[gi].map((n, gj) => String(Math.round((100 * n) / gridN[gi][gj])).padStart(3)).join(" "));
}

let worst = 0;
for (const [w, m] of widths) {
  const boxes = kind === "back" ? m.avoidBack : m.avoid;
  const row = [];
  for (const [k, b] of Object.entries(boxes)) {
    const [u0, v0, u1, v1] = b;
    const x0 = Math.max(0, Math.floor(u0 * W)), x1 = Math.min(W, Math.ceil(u1 * W));
    const y0 = Math.max(0, Math.floor(v0 * H)), y1 = Math.min(H, Math.ceil(v1 * H));
    let max = 0, n8 = 0;
    for (let y = y0; y < y1; y++)
      for (let x = x0; x < x1; x++) {
        const t = delta((y * W + x) * 4);
        if (t > max) max = t;
        if (t >= 8) n8++;
      }
    if (k !== "controls") worst = Math.max(worst, max);
    row.push(`${k}=${max.toFixed(0)}${n8 ? `(${n8}px)` : ""}`);
  }
  if (kind === "back" || m.viewR) row.push(`viewR=${(kind === "back" ? m.viewR.back : m.viewR.front)?.toFixed(3)}`);
  console.log(`  ${String(w).padStart(4)}: ${row.join(" ")}`);
}
console.log(`clearance worst (copy + features): ${worst.toFixed(1)} ${worst < 8 ? "PASS" : "FAIL"} (< 8)`);
