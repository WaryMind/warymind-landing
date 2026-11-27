#!/usr/bin/env node
// ParticleWave frame-cost probe (dev-only, not part of the site build).
// Loads the page with ?pwdebug, then samples 4 s of draw() wall time per canvas
// (performance.now() around each draw, rebuild excluded), rAF intervals and long tasks:
// first at the top (hero), then with #why and #site-footer in view.
//
//   node design/tools/particle-wave-perf.mjs [width=1440] [height=900] [dpr=1] [url=http://127.0.0.1:4321/]
import { chromium } from "./pw.mjs";
const width = Number(process.argv[2] ?? 1440),
  height = Number(process.argv[3] ?? 900),
  dpr = Number(process.argv[4] ?? 1);
const url = process.argv[5] ?? "http://127.0.0.1:4321/";
const browser = await chromium.launch({
  args: ["--enable-gpu-rasterization", "--ignore-gpu-blocklist"],
});
const ctx = await browser.newContext({
  viewport: { width, height },
  deviceScaleFactor: dpr,
  colorScheme: "dark",
});
const page = await ctx.newPage();
const errs = [];
page.on("console", (m) => {
  if (m.type() === "error" || m.type() === "warning") errs.push(m.text());
});
page.on("pageerror", (e) => errs.push("pageerror " + e.message));
await page.goto(url + (url.includes("?") ? "&" : "?") + "pwdebug", { waitUntil: "networkidle" });
await page.waitForTimeout(1000);
const report = async (label) => {
  // reset, then sample 4 s of frames + long tasks + rAF intervals
  const r = await page.evaluate(async () => {
    const pw = window.__pw;
    for (const k in pw.ms) pw.ms[k] = [];
    const longs = [];
    const po = new PerformanceObserver((l) => {
      for (const e of l.getEntries()) longs.push(e.duration);
    });
    po.observe({ entryTypes: ["longtask"] });
    const gaps = [];
    let last = performance.now();
    let run = true;
    const f = (t) => {
      gaps.push(t - last);
      last = t;
      if (run) requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
    await new Promise((r) => setTimeout(r, 4000));
    run = false;
    po.disconnect();
    const stat = (a) => {
      const s = [...a].sort((x, y) => x - y);
      const q = (p) => s[Math.min(s.length - 1, Math.floor(p * s.length))];
      return s.length
        ? {
            n: s.length,
            mean: +(s.reduce((x, y) => x + y, 0) / s.length).toFixed(3),
            p50: +q(0.5).toFixed(3),
            p95: +q(0.95).toFixed(3),
            max: +s[s.length - 1].toFixed(3),
          }
        : null;
    };
    const out = {};
    for (const k in pw.ms) out[k] = stat(pw.ms[k]);
    return { draw: out, info: pw.info, rafInterval: stat(gaps.slice(2)), longTasks: longs.length };
  });
  console.log(label, JSON.stringify(r, null, 1));
};
await report(`top @${width}x${height} dpr${dpr}`);
const hasWhy = await page.locator("#why").count();
if (hasWhy) {
  await page.locator("#why").scrollIntoViewIfNeeded();
  await page.waitForTimeout(800);
  await report("why in view");
}
const hasF = await page.locator("#site-footer").count();
if (hasF) {
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(800);
  await report("footer in view");
}
console.log(errs.length ? errs.join("\n") : "no console errors");
await browser.close();
