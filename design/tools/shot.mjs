#!/usr/bin/env node
// Screenshot helper (dev-only, not part of the site build).
// Loads Playwright via ./pw.mjs (PLAYWRIGHT_PATH, local or global npm install);
// every caller gets its own isolated headless Chromium.
//
//   node design/tools/shot.mjs --url http://localhost:4321/ --out shot.png
//        [--width 1024] [--height 900] [--full] [--selector "#products"]
//        [--scale 2] [--wait 1200] [--reduced-motion] [--bg "#000"]
//        [--console]   (print browser console errors / page errors)
//
// --url may also be a local file path (e.g. public/logo.svg).
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

import { chromium } from "./pw.mjs";
const args = process.argv.slice(2);
const opt = (name, def) => {
  const i = args.indexOf(`--${name}`);
  if (i === -1) return def;
  const v = args[i + 1];
  return v === undefined || v.startsWith("--") ? true : v;
};

let url = opt("url");
const out = opt("out", "shot.png");
if (!url) {
  console.error("--url required");
  process.exit(2);
}
if (!/^https?:|^file:/.test(url) && existsSync(url)) url = pathToFileURL(resolve(url)).href;

const width = Number(opt("width", 1024));
const height = Number(opt("height", 900));
const scale = Number(opt("scale", 1));
const wait = Number(opt("wait", 900));

// greyscale text AA: LCD subpixel fringes would read as warm/cool colour in pixel audits
const browser = await chromium.launch({ args: ["--disable-lcd-text"] });
const ctx = await browser.newContext({
  viewport: { width, height },
  deviceScaleFactor: scale,
  reducedMotion: opt("reduced-motion") ? "reduce" : "no-preference",
  colorScheme: "dark",
});
const page = await ctx.newPage();
const errors = [];
page.on("console", (m) => {
  if (m.type() === "error" || m.type() === "warning") errors.push(`[${m.type()}] ${m.text()}`);
});
page.on("pageerror", (e) => errors.push(`[pageerror] ${e.message}`));

await page.goto(url, { waitUntil: "networkidle" });
const bg = opt("bg");
if (bg) {
  // bare SVG documents have no <head>/<body>: paint the root element instead
  await page.evaluate((c) => {
    const root = document.documentElement;
    if (root instanceof SVGElement) root.style.background = c;
    else {
      const st = document.createElement("style");
      st.textContent = `html,body{background:${c} !important}`;
      (document.head || root).appendChild(st);
    }
  }, bg);
}

if (opt("full")) {
  // scroll through the page so in-view animations fire, then return to top
  await page.evaluate(async () => {
    const step = window.innerHeight * 0.6;
    for (let y = 0; y < document.body.scrollHeight; y += step) {
      // "instant": the site uses scroll-behavior:smooth, which would never reach the bottom
      window.scrollTo({ top: y, behavior: "instant" });
      await new Promise((r) => setTimeout(r, 160));
    }
    window.scrollTo({ top: document.body.scrollHeight, behavior: "instant" });
    await new Promise((r) => setTimeout(r, 300));
    window.scrollTo({ top: 0, behavior: "instant" });
  });
}
await page.waitForTimeout(wait);

const sel = opt("selector");
if (sel) {
  const el = page.locator(sel).first();
  await el.scrollIntoViewIfNeeded();
  await page.waitForTimeout(Math.min(wait, 900));
  await el.screenshot({ path: out });
} else {
  await page.screenshot({ path: out, fullPage: Boolean(opt("full")) });
}
if (opt("console")) console.log(errors.length ? errors.join("\n") : "no console errors");
console.log(`saved ${out}`);
await browser.close();
