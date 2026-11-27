// Failsafe check on the built site (serve-dist, real CSP): Motion chunk blocked, all JS
// chunks blocked, JS disabled. Records hero copy + [data-reveal] visibility at ~1s and ~3.2s.
//   node design/tools/qa/jsfail.mjs [base]
import { chromium } from "../pw.mjs";
const base = process.argv[2] || "http://127.0.0.1:4400";
const b = await chromium.launch();
const probe = () => {
  const rev = [...document.querySelectorAll("[data-reveal]")];
  const op = (e) => Number(getComputedStyle(e).opacity);
  return {
    ready: document.documentElement.hasAttribute("data-reveal-ready"),
    heroCopy: [...document.querySelectorAll(".hero-copy > *")]
      .map((e) => op(e).toFixed(2))
      .join(","),
    reveal: rev.length,
    revealVisible: rev.filter((e) => op(e) > 0.99).length,
    revealHidden: rev
      .filter((e) => op(e) < 0.99)
      .map((e) => `${String(e.className).split(" ")[0]}=${op(e).toFixed(2)}`)
      .slice(0, 6),
  };
};
for (const mode of ["motion-chunk-blocked", "all-js-blocked", "js-disabled", "normal"]) {
  for (const width of [1440, 375]) {
    const ctx = await b.newContext({
      viewport: { width, height: 900 },
      javaScriptEnabled: mode !== "js-disabled",
      colorScheme: "dark",
    });
    const page = await ctx.newPage();
    const errs = [];
    page.on("pageerror", (e) => errs.push(e.message));
    page.on(
      "console",
      (m) => (m.type() === "error" || m.type() === "warning") && errs.push(m.text().slice(0, 140)),
    );
    if (mode === "motion-chunk-blocked")
      await page.route("**/_astro/animate.*.js", (r) => r.abort());
    if (mode === "all-js-blocked") await page.route("**/_astro/*.js", (r) => r.abort());
    const t0 = Date.now();
    await page.goto(base + "/", { waitUntil: "load" });
    await page.waitForTimeout(Math.max(0, 1000 - (Date.now() - t0)));
    const at1 = await page.evaluate(probe);
    await page.waitForTimeout(Math.max(0, 3200 - (Date.now() - t0)));
    const at3 = await page.evaluate(probe);
    console.log(
      `${mode.padEnd(21)} w=${width} t1s=${JSON.stringify(at1)}\n${" ".repeat(29)}t3.2s=${JSON.stringify(at3)} errors=${errs.length ? JSON.stringify(errs) : "none"}`,
    );
    if (width === 1440)
      await page.screenshot({ path: `design/shots/final-jsfail-${mode}-1440.png` });
    await ctx.close();
  }
}
await b.close();
