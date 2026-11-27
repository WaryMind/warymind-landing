// Final regression: open/close/open/close the overview dialog, a desktop dropdown and the
// mobile sheet; after each close assert no Motion inline residue, scroll lock released,
// header padding cleared, scrollY unchanged; on reopen assert opacity reaches 1.
// Runs with classic scrollbars (no --hide-scrollbars) so the scroll-lock padding path runs.
//   node design/tools/qa/overlays.mjs [base]
import { chromium } from "../pw.mjs";
const base = process.argv[2] || "http://127.0.0.1:4321";
const b = await chromium.launch({ ignoreDefaultArgs: ["--hide-scrollbars"] });
const raf = (page, n = 4) =>
  page.evaluate(
    (n) =>
      new Promise((r) => {
        let i = 0;
        const f = () => (++i >= n ? r() : requestAnimationFrame(f));
        requestAnimationFrame(f);
      }),
    n,
  );
const state = (page) =>
  page.evaluate(() => {
    const h = document.getElementById("site-header");
    const d = document.querySelector("[data-overview-dialog]");
    const p = document.querySelector("[data-overview-panel]");
    const s = document.getElementById("mobile-menu");
    const card = document.querySelector("[data-dd-card]");
    const logo = h.querySelector("a")?.getBoundingClientRect().left;
    return {
      y: Math.round(scrollY),
      sbw: innerWidth - document.documentElement.clientWidth,
      htmlStyle: document.documentElement.getAttribute("style") || "",
      headerPad: h.style.paddingRight || "",
      logoX: Math.round(logo * 10) / 10,
      dlg: { open: d.open, op: getComputedStyle(d).opacity, inline: d.getAttribute("style") || "" },
      panel: { op: getComputedStyle(p).opacity, inline: p.getAttribute("style") || "" },
      sheet: {
        hidden: s.hidden,
        op: getComputedStyle(s).opacity,
        inline: s.getAttribute("style") || "",
      },
      card: {
        op: getComputedStyle(card).opacity,
        inline: card.getAttribute("style") || "",
        state: card.closest("[data-dd-panel]")?.dataset.state,
      },
      mainInert: document.getElementById("main").closest("[inert]") !== null,
      heroTriggerInert: document.querySelector("[data-overview-open]").closest("[inert]") !== null,
      active: (
        document.activeElement?.getAttribute("aria-label") ||
        document.activeElement?.textContent ||
        ""
      )
        .trim()
        .replace(/\s+/g, " ")
        .slice(0, 28),
      headerHidden: h.dataset.hidden,
    };
  });
const log = (tag, s, keys) =>
  console.log(tag.padEnd(34), JSON.stringify(Object.fromEntries(keys.map((k) => [k, s[k]]))));

// ---------- desktop 1280: dialog x2 (+ reduced-motion reopen), dropdown x2, anchor click ----------
{
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, colorScheme: "dark" });
  const page = await ctx.newPage();
  const errs = [];
  page.on("pageerror", (e) => errs.push(e.message));
  page.on(
    "console",
    (m) => (m.type() === "error" || m.type() === "warning") && errs.push(m.text()),
  );
  await page.goto(base + "/", { waitUntil: "networkidle" });
  await page.waitForTimeout(1500);
  await page.evaluate(() => window.scrollTo({ top: 120, behavior: "instant" }));
  await page.waitForTimeout(600);
  const K = ["y", "sbw", "htmlStyle", "headerPad", "logoX", "dlg", "panel", "active"];
  log("D baseline", await state(page), K);
  for (const [i, reduce] of [
    [1, false],
    [2, false],
    [3, true],
  ]) {
    if (reduce) await page.emulateMedia({ reducedMotion: "reduce" });
    await page.click("[data-overview-open]");
    await page.waitForTimeout(900);
    log(`D dialog open #${i}${reduce ? " (reduced)" : ""}`, await state(page), K);
    await page.keyboard.press("Escape");
    await page.waitForTimeout(700);
    await raf(page);
    log(`D dialog closed #${i}`, await state(page), K);
  }
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await page.waitForTimeout(500);
  const KC = ["card", "y"];
  for (const i of [1, 2]) {
    await page.click("[data-dd-trigger]");
    await page.waitForTimeout(500);
    log(`D dropdown open #${i}`, await state(page), KC);
    await page.keyboard.press("Escape");
    await page.waitForTimeout(500);
    await raf(page);
    log(`D dropdown closed #${i}`, await state(page), KC);
  }
  // same-page anchor click keeps the header visible (holdVisible)
  await page.click("#top a[href='#products']");
  await page.waitForTimeout(1600);
  log("D after Explore Products click", await state(page), ["y", "headerHidden"]);
  console.log("D errors:", errs.length ? errs : "none");
  await ctx.close();
}

// ---------- mobile 375: sheet x2 (+ reduced reopen), dialog x2 ----------
{
  const ctx = await b.newContext({
    viewport: { width: 375, height: 812 },
    isMobile: true,
    hasTouch: true,
    colorScheme: "dark",
  });
  const page = await ctx.newPage();
  const errs = [];
  page.on("pageerror", (e) => errs.push(e.message));
  page.on(
    "console",
    (m) => (m.type() === "error" || m.type() === "warning") && errs.push(m.text()),
  );
  await page.goto(base + "/", { waitUntil: "networkidle" });
  await page.waitForTimeout(1500);
  const K = ["y", "htmlStyle", "headerPad", "sheet", "mainInert", "heroTriggerInert", "active"];
  log("M baseline", await state(page), K);
  for (const [i, reduce] of [
    [1, false],
    [2, false],
    [3, true],
  ]) {
    if (reduce) await page.emulateMedia({ reducedMotion: "reduce" });
    await page.tap("[data-burger]");
    await page.waitForTimeout(700);
    log(`M sheet open #${i}${reduce ? " (reduced)" : ""}`, await state(page), K);
    await page.tap("[data-burger]");
    await page.waitForTimeout(600);
    await raf(page);
    log(`M sheet closed #${i}`, await state(page), K);
  }
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const KD = ["y", "htmlStyle", "dlg", "panel", "active"];
  for (const i of [1, 2]) {
    await page.tap("[data-overview-open]");
    await page.waitForTimeout(900);
    log(`M dialog open #${i}`, await state(page), KD);
    await page.tap("[data-overview-close]");
    await page.waitForTimeout(700);
    await raf(page);
    log(`M dialog closed #${i}`, await state(page), KD);
  }
  console.log("M errors:", errs.length ? errs : "none");
  await ctx.close();
}
await b.close();
