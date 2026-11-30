#!/usr/bin/env node
// Live acceptance probe for the shipped mountain layers (dev server), after the judge's probe2:
//
//   node design/tools/generators/terrain/probe.mjs [--url http://localhost:4321/]
//        [--widths 375,768,1024,1280,1440,1920,2560]
//
// Per width it shoots the hero twice (reduced motion, the screen painted plain white): once as
// shipped, once with the front band + back layer hidden, and diffs the two.
//   occlusion  % of the 16:10 screen where the rock in front changes the pixel by >= 32
//              (grid of the lower half in screen uv, 10 x 10 cells, % covered)
//   clearance  max delta (0..255) and px >= 8 within 32 px of the eyebrow, h1, lead, both CTAs,
//              and inside each feature item. Acceptance: every max < 8.
//   rightEdge  max delta in the last 8 px columns of the hero band rows (bleed check: > 0 means
//              terrain / haze reaches the viewport's right edge)
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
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
const url = opt("url", "http://localhost:4321/");
const widths = String(opt("widths", "375,768,1024,1280,1440,1920,2560")).split(",").map(Number);
const CSS = `.sc-slide{opacity:0 !important}.sc-screen{background:#fff !important}.sc-screen::after{display:none !important}
.sc-halo{animation:none !important}`;

const browser = await chromium.launch({ args: ["--disable-lcd-text"] });
let fails = 0;
for (const w of widths) {
  const ctx = await browser.newContext({ viewport: { width: w, height: 1100 }, colorScheme: "dark", reducedMotion: "reduce" });
  const page = await ctx.newPage();
  await page.goto(url, { waitUntil: "networkidle" });
  await page.addStyleTag({ content: CSS });
  await page.waitForTimeout(500);
  const g = await page.evaluate(() => {
    const pt = (host, k) => {
      const s = document.createElement("span");
      s.style.cssText = "position:absolute;width:0;height:0;" + (k[0] === "t" ? "top:0;" : "bottom:0;") + (k[1] === "l" ? "left:0;" : "right:0;");
      host.appendChild(s);
      const r = s.getBoundingClientRect();
      s.remove();
      return [r.x, r.y];
    };
    const scr = document.querySelector(".sc-screen");
    const q = (e) => {
      const r = e.getBoundingClientRect();
      return [Math.round(r.x), Math.round(r.y), Math.round(r.right), Math.round(r.bottom)];
    };
    const one = (s) => document.querySelector(s);
    const front = one(".sc-front > img");
    return {
      scr: ["tl", "tr", "br", "bl"].map((k) => pt(scr, k)),
      hero: q(one("#top")),
      band: q(front),
      boxes: [one(".hero-eyebrow"), one(".hero-title"), one(".hero-lead"), ...document.querySelectorAll(".hero-actions .btn")].map(q),
      feats: [...document.querySelectorAll(".hero-feature")].map(q),
    };
  });
  const clip = { x: 0, y: 0, width: w, height: Math.min(1100, g.hero[3]) };
  const on = await page.screenshot({ clip });
  await page.addStyleTag({ content: ".sc-front,.sc-back{visibility:hidden !important}" });
  await page.waitForTimeout(150);
  const off = await page.screenshot({ clip });
  const res = await page.evaluate(
    async ({ A, B, g }) => {
      const load = async (u) => createImageBitmap(await (await fetch(u)).blob());
      const [ia, ib] = await Promise.all([load(A), load(B)]);
      const W = ia.width, H = ia.height;
      const c = new OffscreenCanvas(W, H).getContext("2d", { willReadFrequently: true });
      c.drawImage(ia, 0, 0);
      const da = c.getImageData(0, 0, W, H).data;
      c.clearRect(0, 0, W, H);
      c.drawImage(ib, 0, 0);
      const db = c.getImageData(0, 0, W, H).data;
      const dl = (x, y) => {
        const i = (y * W + x) * 4;
        return Math.max(Math.abs(da[i] - db[i]), Math.abs(da[i + 1] - db[i + 1]), Math.abs(da[i + 2] - db[i + 2]));
      };
      // screen-quad homography (unit square -> quad), inverted per pixel
      const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = g.scr;
      const sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3;
      const dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2, den = dx1 * dy2 - dx2 * dy1;
      const gg = (sx * dy2 - dx2 * sy) / den, h = (dx1 * sy - sx * dy1) / den;
      const M = [x1 - x0 + gg * x1, x3 - x0 + h * x3, x0, y1 - y0 + gg * y1, y3 - y0 + h * y3, y0, gg, h, 1];
      const det = M[0] * (M[4] * M[8] - M[5] * M[7]) - M[1] * (M[3] * M[8] - M[5] * M[6]) + M[2] * (M[3] * M[7] - M[4] * M[6]);
      const I = [
        (M[4] * M[8] - M[5] * M[7]) / det, (M[2] * M[7] - M[1] * M[8]) / det, (M[1] * M[5] - M[2] * M[4]) / det,
        (M[5] * M[6] - M[3] * M[8]) / det, (M[0] * M[8] - M[2] * M[6]) / det, (M[2] * M[3] - M[0] * M[5]) / det,
        (M[3] * M[7] - M[4] * M[6]) / det, (M[1] * M[6] - M[0] * M[7]) / det, (M[0] * M[4] - M[1] * M[3]) / det,
      ];
      const toUV = (x, y) => {
        const ww = I[6] * x + I[7] * y + I[8];
        return [(I[0] * x + I[1] * y + I[2]) / ww, (I[3] * x + I[4] * y + I[5]) / ww];
      };
      const xs = g.scr.map((p) => p[0]), ys = g.scr.map((p) => p[1]);
      let tot = 0, cov = 0;
      const grid = Array.from({ length: 10 }, () => new Array(10).fill(0));
      const gridN = Array.from({ length: 10 }, () => new Array(10).fill(0));
      for (let y = Math.max(0, Math.floor(Math.min(...ys))); y < Math.min(H, Math.ceil(Math.max(...ys))); y++)
        for (let x = Math.max(0, Math.floor(Math.min(...xs))); x < Math.min(W, Math.ceil(Math.max(...xs))); x++) {
          const [u, v] = toUV(x + 0.5, y + 0.5);
          if (u < 0 || u > 1 || v < 0 || v > 1) continue;
          tot++;
          const gi = Math.min(9, Math.floor(v * 10)), gj = Math.min(9, Math.floor(u * 10));
          gridN[gi][gj]++;
          if (dl(x, y) >= 32) {
            cov++;
            grid[gi][gj]++;
          }
        }
      const stat = (bx, pad) => {
        let max = 0, n8 = 0;
        for (let y = Math.max(0, bx[1] - pad); y < Math.min(H, bx[3] + pad); y++)
          for (let x = Math.max(0, bx[0] - pad); x < Math.min(W, bx[2] + pad); x++) {
            const t = dl(x, y);
            if (t > max) max = t;
            if (t >= 8) n8++;
          }
        return [max, n8];
      };
      let edge = 0;
      for (let y = Math.max(0, g.band[1]); y < Math.min(H, g.band[3]); y++) for (let x = W - 8; x < W; x++) edge = Math.max(edge, dl(x, y));
      return {
        occlusion: +((100 * cov) / Math.max(tot, 1)).toFixed(2),
        grid: grid.slice(5).map((r, i) => r.map((n, j) => (gridN[i + 5][j] ? Math.round((100 * n) / gridN[i + 5][j]) : 0)).join(" ")),
        copy: g.boxes.map((b) => stat(b, 32)),
        feats: g.feats.map((b) => stat(b, 0)),
        rightEdge: edge,
      };
    },
    { A: "data:image/png;base64," + on.toString("base64"), B: "data:image/png;base64," + off.toString("base64"), g },
  );
  const worst = Math.max(...res.copy.map((s) => s[0]), ...res.feats.map((s) => s[0]));
  if (worst >= 8) fails++;
  console.log(
    `${w}: occlusion ${res.occlusion}% | copy+32 [max,px>=8] ${JSON.stringify(res.copy)} | features ${JSON.stringify(res.feats)} | rightEdge ${res.rightEdge} | ${worst < 8 ? "PASS" : "FAIL"}`,
  );
  for (const [i, r] of res.grid.entries()) console.log(`   v ${(0.5 + i / 10).toFixed(1)}: ${r}`);
  await ctx.close();
}
await browser.close();
process.exit(fails ? 1 : 0);
