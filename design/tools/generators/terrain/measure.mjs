#!/usr/bin/env node
// Measure the LIVE hero showcase (dev server) in each mountain layer's own image coordinates.
//
//   node design/tools/generators/terrain/measure.mjs [--url http://localhost:4321/]
//        [--widths 320,375,414,639,640,768,1024,1280,1440,1920,2560] [--out layout.json]
//
// For every width it reports, normalised to the visible front band <img> (u, v in 0..1):
//   device  projected corners of the titanium frame's OUTER box   (tl, tr, br, bl)
//   screen  projected corners of the 16:10 screen                 (tl, tr, br, bl)
//   avoid   copy boxes (eyebrow, h1, lead, both CTAs) grown by 32 px, the feature items,
//           the tour controls; the same boxes again in back-layer uv (avoidBack)
//   viewR   the viewport's right edge in front / back uv (bleed check)
// The generator's presets.json `device` / `screen` blocks come from these numbers (one quad per
// band works at every width because the pose's perspective is in cqw: it scales with the box).
// fit.mjs reads the saved layout to score a render without a browser.
//
// Reduced motion is emulated so the device's entrance translate is not in the numbers.
import { writeFileSync, existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
let root = here;
while (!existsSync(join(root, "design", "tools", "pw.mjs"))) {
  const up = dirname(root);
  if (up === root) throw new Error("design/tools/pw.mjs not found above " + here);
  root = up;
}
const { chromium } = await import(pathToFileURL(join(root, "design", "tools", "pw.mjs")).href);

const args = process.argv.slice(2);
const opt = (n, d) => {
  const i = args.indexOf(`--${n}`);
  return i === -1 ? d : args[i + 1];
};
const url = opt("url", "http://localhost:4321/");
const widths = String(opt("widths", "320,375,414,639,640,768,1024,1280,1440,1920,2560"))
  .split(",")
  .map(Number);
const out = resolve(opt("out", join(root, "design", "shots", "terrain", "layout.json")));

const browser = await chromium.launch({ args: ["--disable-lcd-text"] });
const report = {};
for (const w of widths) {
  const ctx = await browser.newContext({
    viewport: { width: w, height: 1000 },
    colorScheme: "dark",
    reducedMotion: "reduce",
  });
  const page = await ctx.newPage();
  await page.goto(url, { waitUntil: "networkidle" });
  await page.waitForTimeout(600);
  const m = await page.evaluate(() => {
    const mk = (host) => {
      const out = {};
      for (const k of ["tl", "tr", "br", "bl"]) {
        const s = document.createElement("span");
        s.style.cssText =
          "position:absolute;width:0;height:0;" +
          (k[0] === "t" ? "top:0;" : "bottom:0;") +
          (k[1] === "l" ? "left:0;" : "right:0;");
        host.appendChild(s);
        const r = s.getBoundingClientRect();
        out[k] = [r.x, r.y];
        s.remove();
      }
      return out;
    };
    const dev = document.querySelector(".sc-device");
    const scr = document.querySelector(".sc-screen");
    const front = document.querySelector(".sc-front > img");
    const back = document.querySelector(".sc-back > img");
    const box = (e) => {
      const r = e.getBoundingClientRect();
      return [r.x, r.y, r.right, r.bottom];
    };
    const fb = box(front);
    const bb = back && getComputedStyle(back.parentElement).display !== "none" ? box(back) : null;
    const uv = (b, [x, y]) => [
      +((x - b[0]) / (b[2] - b[0])).toFixed(4),
      +((y - b[1]) / (b[3] - b[1])).toFixed(4),
    ];
    const quad = (q, b) => Object.fromEntries(Object.entries(q).map(([k, p]) => [k, uv(b, p)]));
    const grow = (r, p) => [r[0] - p, r[1] - p, r[2] + p, r[3] + p];
    const named = [
      ["eyebrow", ".hero-eyebrow", 32],
      ["title", ".hero-title", 32],
      ["lead", ".hero-lead", 32],
      ["cta1", ".hero-actions .btn:nth-child(1)", 32],
      ["cta2", ".hero-actions .btn:nth-child(2)", 32],
      ...[1, 2, 3, 4].map((i) => [`feat${i}`, `.hero-feature:nth-child(${i})`, 0]),
      ["controls", ".sc-pill", 0],
    ];
    const avoid = {};
    const avoidBack = {};
    const avoidPx = {};
    for (const [k, sel, pad] of named) {
      const e = document.querySelector(sel);
      if (!e || !e.getClientRects().length) continue;
      const r = grow(box(e), pad);
      avoidPx[k] = r.map(Math.round);
      avoid[k] = [...uv(fb, [r[0], r[1]]), ...uv(fb, [r[2], r[3]])];
      if (bb) avoidBack[k] = [...uv(bb, [r[0], r[1]]), ...uv(bb, [r[2], r[3]])];
    }
    const devPx = mk(dev);
    const scrPx = mk(scr);
    const sc = box(document.querySelector(".sc-scene"));
    return {
      band: front.currentSrc.split("/").pop().split("?")[0], // URLs carry ?v=<hash> (HeroShowcase.astro)
      scene: sc.map(Math.round),
      front: fb.map(Math.round),
      back: bb && bb.map(Math.round),
      hero: box(document.querySelector("#top")).map(Math.round),
      device: quad(devPx, fb),
      screen: quad(scrPx, fb),
      deviceBack: bb && quad(devPx, bb),
      devicePx: Object.fromEntries(Object.entries(devPx).map(([k, p]) => [k, p.map(Math.round)])),
      avoid,
      avoidBack,
      avoidPx,
      viewR: { front: uv(fb, [innerWidth, 0])[0], back: bb ? uv(bb, [innerWidth, 0])[0] : null },
      pageH: document.documentElement.scrollHeight,
    };
  });
  report[w] = m;
  console.log(
    w,
    m.band,
    "scene",
    JSON.stringify(m.scene),
    "hero",
    m.hero[3],
    "device",
    JSON.stringify(m.device),
    "screen",
    JSON.stringify(m.screen),
    "viewR",
    JSON.stringify(m.viewR),
  );
  await ctx.close();
}
await browser.close();
writeFileSync(out, JSON.stringify(report, null, 1));
console.log("wrote", out);
