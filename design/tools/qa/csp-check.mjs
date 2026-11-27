// Review helper: load built pages from serve-dist (port 4400) with the real _headers CSP,
// exercise the UI, and record CSP violations, console errors, page errors, failed requests
// and HTTP >= 400 responses.  Usage: node design/tools/qa/csp-check.mjs [base]
import { chromium } from "../pw.mjs";
const base = process.argv[2] || "http://127.0.0.1:4400";
const pages = [
  "/",
  "/privacy",
  "/terms",
  "/this-page-does-not-exist",
  "/privacy.html",
  "/index.html",
];
const viewports = [
  { name: "desktop", width: 1440, height: 900, isMobile: false, hasTouch: false },
  { name: "mobile", width: 375, height: 812, isMobile: true, hasTouch: true },
];

const INIT = () => {
  window.__csp = [];
  document.addEventListener(
    "securitypolicyviolation",
    (e) => {
      const v = {
        directive: e.violatedDirective,
        effective: e.effectiveDirective,
        blocked: e.blockedURI,
        source: e.sourceFile,
        line: e.lineNumber,
        sample: e.sample,
        disposition: e.disposition,
      };
      window.__csp.push(v);
      console.warn("[CSP-VIOLATION]", JSON.stringify(v));
    },
    true,
  );
};

const results = [];
const browser = await chromium.launch();
for (const vp of viewports) {
  for (const path of pages) {
    const ctx = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      isMobile: vp.isMobile,
      hasTouch: vp.hasTouch,
      deviceScaleFactor: vp.isMobile ? 2 : 1,
    });
    await ctx.addInitScript(INIT);
    const page = await ctx.newPage();
    const rec = {
      vp: vp.name,
      path,
      console: [],
      pageerrors: [],
      failed: [],
      bad: [],
      csp: [],
      redirects: [],
      status: null,
      finalUrl: null,
    };
    page.on("console", (m) => {
      if (m.type() === "error" || m.text().startsWith("[CSP-VIOLATION]"))
        rec.console.push(`${m.type()}: ${m.text()}`);
    });
    page.on("pageerror", (e) => rec.pageerrors.push(e.message));
    page.on("requestfailed", (r) =>
      rec.failed.push(`${r.method()} ${r.url()} -> ${r.failure()?.errorText}`),
    );
    page.on("response", (r) => {
      const s = r.status();
      if (s >= 300 && s < 400) rec.redirects.push(`${s} ${r.url()} -> ${r.headers()["location"]}`);
      else if (s >= 400 && !(path === "/this-page-does-not-exist" && r.url().endsWith(path)))
        rec.bad.push(`${s} ${r.url()}`);
    });
    const resp = await page.goto(base + path, { waitUntil: "networkidle" });
    rec.status = resp?.status();
    rec.finalUrl = page.url();
    rec.cspHeader = (await resp?.allHeaders())?.["content-security-policy"] ? "present" : "MISSING";

    // scroll through the whole page (instant) so reveals / lazy images / canvases run
    const h = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y <= h; y += Math.round(vp.height * 0.6)) {
      await page.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), y);
      await page.waitForTimeout(120);
    }
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await page.waitForTimeout(300);

    // interactions
    const acts = [];
    try {
      if (vp.name === "desktop") {
        for (const t of await page.locator("[data-dd-trigger]").all()) {
          await t.hover();
          await page.waitForTimeout(250);
          await t.click();
          await page.waitForTimeout(250);
          await page.keyboard.press("Escape");
        }
        acts.push("desktop dropdowns");
        const card = page.locator("[data-product-card]").first();
        if (await card.count()) {
          await card.scrollIntoViewIfNeeded();
          await card.hover({ position: { x: 40, y: 40 } });
          await page.mouse.move(300, 300, { steps: 5 });
          acts.push("card hover");
        }
        const why = page.locator("[data-why-card]");
        if (await why.count()) {
          await why.scrollIntoViewIfNeeded();
          await why.hover();
          await page.mouse.move(500, 400, { steps: 5 });
          acts.push("why hover");
        }
        await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
      } else {
        const burger = page.locator(".nav-burger");
        if (await burger.count()) {
          await burger.click();
          await page.waitForTimeout(400);
          for (const a of await page.locator("[data-acc-trigger]").all()) {
            if (await a.isVisible()) {
              await a.click();
              await page.waitForTimeout(200);
            }
          }
          await page.keyboard.press("Escape");
          await page.waitForTimeout(300);
          acts.push("mobile sheet + accordions");
        }
      }
      const ov = page.locator("[data-overview-open]");
      if (await ov.count()) {
        await ov.scrollIntoViewIfNeeded();
        await ov.click();
        await page.waitForTimeout(500);
        rec.dialogOpen = await page.evaluate(() => document.querySelector("dialog")?.open ?? null);
        await page.keyboard.press("Escape");
        await page.waitForTimeout(500);
        acts.push("overview dialog");
      }
      await page.keyboard.press("Tab");
      await page.keyboard.press("Enter"); // skip link
      await page.waitForTimeout(200);
      acts.push("skip link");
    } catch (e) {
      acts.push(`interaction error: ${e.message.split("\n")[0]}`);
    }
    rec.actions = acts;
    rec.csp = await page.evaluate(() => window.__csp);
    results.push(rec);
    await ctx.close();
  }
}
await browser.close();

let total = 0;
for (const r of results) {
  const n = r.csp.length + r.console.length + r.pageerrors.length + r.failed.length + r.bad.length;
  total += r.csp.length;
  console.log(
    `[${r.vp}] ${r.path} -> ${r.status} ${r.finalUrl} csp-header=${r.cspHeader} csp=${r.csp.length} console=${r.console.length} pageerr=${r.pageerrors.length} failed=${r.failed.length} http>=400=${r.bad.length}` +
      (r.dialogOpen !== undefined ? ` dialogOpened=${r.dialogOpen}` : "") +
      ` actions=[${r.actions.join("; ")}]`,
  );
  if (r.redirects.length) console.log("   redirects:", r.redirects);
  if (n)
    console.log(
      JSON.stringify(
        { csp: r.csp, console: r.console, pageerrors: r.pageerrors, failed: r.failed, bad: r.bad },
        null,
        1,
      ),
    );
}
console.log(`TOTAL CSP VIOLATIONS: ${total}`);
