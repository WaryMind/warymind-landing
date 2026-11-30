// Hero showcase QA: carousel behaviour + a11y state, HiDPI raster sharpness, deterministic shots, LCP.
//
//   node design/tools/qa/hero.mjs [base] [--shots] [--only-shots] [--prefix impl] [--dpr 2] [--lcp]
//
// Behaviour (1440, motion + reduced motion): autoplay state, auto-advance after ~6 s, hover hold
// (progress bar paused, then resumes), tab pick = stop, play resumes, arrow / Home / End keys,
// keyboard entry stops the tour (APG) and Tab inside after Play does not, offscreen hold + resume,
// controls never inside an aria-hidden subtree, inactive slides aria-hidden + inert, slides are
// plain tabpanels labelled by their tabs, aria-live off/polite.
//
// Sharpness: the tilted screen at 1440@2 and 430@3 must raster about as sharp as the same screen
// flat (--pose:none). An outset box-shadow on .sc-device drops Chrome's raster scale for that 3D
// layer on HiDPI screens; DPR-1 shots never show it.
//
// Deterministic shots (--shots / --only-shots): a product is picked by clicking its tab (that STOPS
// the tour), the crossfade / settle / sheen are waited out, and the ambient loops (halo, mist, glint) are
// pinned to t = 0 (the glint is then still in its delay, so invisible).
// Shots are taken at --dpr (default 2, so HiDPI raster bugs show up):
//   design/shots/<prefix>-full-<w>.png     full page, WaryMind IR slide (375 / 1024 / 1440 / 1920)
//   design/shots/<prefix>-<id>-1440.png    viewport, one per product
//   design/shots/<prefix>-phone-430@3.png  viewport, 430 x 932 at DPR 3
// --lcp prints the LargestContentfulPaint entries (PerformanceObserver) at 1440 and 375@3x.
import { chromium } from "../pw.mjs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const argv = process.argv.slice(2);
const opt = (name, def) => {
  const i = argv.indexOf(name);
  return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[i + 1] : def;
};
const PREFIX = opt("--prefix", "impl");
const DPR = Number(opt("--dpr", "2"));
const base = argv.find((a, i) => !a.startsWith("--") && !["--prefix", "--dpr"].includes(argv[i - 1])) || "http://localhost:4321";
const SHOTS = argv.includes("--shots") || argv.includes("--only-shots");
const LCP = argv.includes("--lcp");
const BEHAVIOUR = !argv.includes("--only-shots");
const IDS = ["warymind-ir", "supremehost", "leakwatch"];

const browser = await chromium.launch({ args: ["--disable-lcd-text"] });
let failures = 0;
const check = (label, ok, extra = "") => {
  if (!ok) failures++;
  console.log(`${ok ? "ok  " : "FAIL"} ${label}${extra ? "  " + extra : ""}`);
};

const state = (page) =>
  page.evaluate(() => {
    const sc = document.querySelector("[data-showcase]");
    const slides = [...sc.querySelectorAll('[role="tabpanel"]')];
    const tabs = [...sc.querySelectorAll('[role="tab"]')];
    const toggle = sc.querySelector("[data-sc-toggle]");
    const fill = sc.querySelector('.sc-tab[aria-selected="true"] [data-sc-fill]');
    return {
      ready: sc.hasAttribute("data-ready"),
      auto: sc.dataset.auto,
      hold: sc.hasAttribute("data-hold"),
      offscreen: sc.hasAttribute("data-offscreen"),
      live: sc.querySelector("[data-sc-live]").getAttribute("aria-live"),
      label: toggle.getAttribute("aria-label"),
      active: slides.findIndex((s) => s.classList.contains("is-active")),
      selected: tabs.findIndex((t) => t.getAttribute("aria-selected") === "true"),
      tabindex: tabs.map((t) => t.tabIndex).join(","),
      inactiveHidden: slides.every((s) => s.classList.contains("is-active") || (s.inert && s.getAttribute("aria-hidden") === "true")),
      activeExposed: slides.every((s) => !s.classList.contains("is-active") || (!s.inert && !s.hasAttribute("aria-hidden"))),
      controlsExposed: !sc.querySelector(".sc-controls").closest('[aria-hidden="true"]') && !sc.closest('[aria-hidden="true"]'),
      focused: document.activeElement?.id || document.activeElement?.className || null,
      alt: slides.map((s) => s.querySelector("img").alt),
      region: [sc.getAttribute("role"), sc.getAttribute("aria-roledescription"), sc.getAttribute("aria-label")].join("|"),
      slideRoledesc: slides.some((s) => s.hasAttribute("aria-roledescription")),
      slideLabelledby: slides.map((s) => s.getAttribute("aria-labelledby")).join(),
      fillPlayState: fill ? getComputedStyle(fill).animationPlayState : null,
    };
  });

if (BEHAVIOUR) {
  for (const reduced of [false, true]) {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: "dark", reducedMotion: reduced ? "reduce" : "no-preference" });
    const page = await ctx.newPage();
    const errs = [];
    page.on("console", (m) => (m.type() === "error" || m.type() === "warning") && errs.push(m.text()));
    page.on("pageerror", (e) => errs.push(e.message));
    await page.goto(base + "/", { waitUntil: "networkidle" });
    await page.mouse.move(5, 890);
    await page.waitForTimeout(400);
    const tag = reduced ? "[reduced]" : "[motion] ";
    let s = await state(page);
    check(`${tag} ready, region ${s.region}`, s.ready && s.region === "region|carousel|WaryMind product screens");
    check(
      `${tag} slides are plain tabpanels labelled by their tabs`,
      !s.slideRoledesc && s.slideLabelledby === "sc-tab-warymind-ir,sc-tab-supremehost,sc-tab-leakwatch",
      s.slideLabelledby,
    );
    check(`${tag} controls not inside aria-hidden`, s.controlsExposed);
    // byline: SupremeHost / LeakWatch carry "by WaryMind"; WaryMind IR does not (owner's call)
    check(
      `${tag} alt bylines (IR none, others "by WaryMind")`,
      s.alt.every((a) => (/^WaryMind IR /.test(a) ? !/ by WaryMind /.test(a) : / by WaryMind dashboard: /.test(a))),
      s.alt.map((a) => a.split(":")[0]).join(" | "),
    );
    check(`${tag} inactive slides aria-hidden + inert, active exposed`, s.inactiveHidden && s.activeExposed);
    check(
      `${tag} initial state`,
      reduced ? s.auto === "off" && s.label === "Play product tour" && s.live === "polite" : s.auto === "on" && s.label === "Pause product tour" && s.live === "off",
      JSON.stringify({ auto: s.auto, label: s.label, live: s.live }),
    );
    if (!reduced) {
      await page.waitForTimeout(6400);
      s = await state(page);
      check(`${tag} auto-advanced after ~6 s`, s.active === 1 && s.selected === 1 && s.tabindex === "-1,0,-1", `active=${s.active}`);
      await page.hover(".sc-device");
      await page.waitForTimeout(400);
      s = await state(page);
      check(`${tag} hover holds (aria-live polite while held)`, s.hold && s.live === "polite");
      check(`${tag} hover pauses the progress bar`, s.fillPlayState === "paused", `animationPlayState=${s.fillPlayState}`);
      await page.waitForTimeout(6500);
      s = await state(page);
      check(`${tag} no advance while hovered`, s.active === 1, `active=${s.active}`);
      await page.mouse.move(5, 890);
      await page.waitForTimeout(300);
      s = await state(page);
      check(`${tag} hover released`, !s.hold && s.live === "off");
      await page.waitForTimeout(6000);
      s = await state(page);
      check(`${tag} rotation resumes after the hover`, s.active === 2, `active=${s.active}`);

      // APG: keyboard focus entering the carousel stops the tour; after Play, Tab inside does not
      await page.mouse.move(5, 890);
      await page.focus("[data-overview-open]");
      await page.keyboard.press("Tab");
      s = await state(page);
      check(`${tag} keyboard entry stops the tour`, s.auto === "off" && s.label === "Play product tour" && s.live === "polite", JSON.stringify({ auto: s.auto, label: s.label, focus: s.focused }));
      await page.keyboard.press("Enter");
      s = await state(page);
      check(`${tag} Enter on the toggle plays`, s.auto === "on" && !s.hold && s.live === "off", JSON.stringify({ auto: s.auto, hold: s.hold }));
      await page.keyboard.press("Tab");
      s = await state(page);
      check(`${tag} Tab to a tab keeps playing (no hold)`, s.auto === "on" && !s.hold, `focus=${s.focused}`);
      await page.keyboard.press("Tab");
      s = await state(page);
      check(`${tag} Tab out leaves the tour playing`, s.auto === "on" && !s.hold, `focus=${s.focused}`);
    } else {
      await page.waitForTimeout(6800);
      s = await state(page);
      check(`${tag} no autoplay`, s.active === 0);
    }
    await page.click(".sc-tab >> nth=2");
    await page.mouse.move(5, 890);
    await page.waitForTimeout(100);
    s = await state(page);
    check(`${tag} tab pick shows slide 3 and stops the tour`, s.active === 2 && s.auto === "off" && s.label === "Play product tour" && s.live === "polite", JSON.stringify({ a: s.active, auto: s.auto }));
    await page.keyboard.press("ArrowRight");
    s = await state(page);
    check(`${tag} ArrowRight wraps to slide 1 and moves focus`, s.active === 0 && s.focused === "sc-tab-warymind-ir", `focus=${s.focused}`);
    await page.keyboard.press("Alt+ArrowRight");
    await page.keyboard.press("Control+End");
    s = await state(page);
    check(`${tag} modifier chords (Alt+Arrow, Ctrl+End) are left to the browser`, s.active === 0, `active=${s.active}`);
    await page.keyboard.press("End");
    s = await state(page);
    check(`${tag} End -> last`, s.active === 2);
    await page.keyboard.press("Home");
    s = await state(page);
    check(`${tag} Home -> first`, s.active === 0);
    await page.click("[data-sc-toggle]");
    await page.mouse.move(5, 890);
    await page.waitForTimeout(100);
    s = await state(page);
    check(`${tag} play resumes`, s.auto === "on" && s.label === "Pause product tour", JSON.stringify({ auto: s.auto, hold: s.hold }));
    await page.evaluate(() => window.scrollTo({ top: 2000, behavior: "instant" }));
    await page.waitForTimeout(500);
    s = await state(page);
    check(`${tag} offscreen hold`, s.hold && s.offscreen);
    if (!reduced) {
      const before = s.active;
      await page.waitForTimeout(7000);
      s = await state(page);
      check(`${tag} no advance while offscreen (bar paused)`, s.active === before && s.fillPlayState === "paused", `active=${s.active} play=${s.fillPlayState}`);
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
      await page.waitForTimeout(7000);
      s = await state(page);
      check(`${tag} rotation resumes back on screen`, !s.hold && s.active !== before, `active ${before} -> ${s.active}`);
    }
    check(`${tag} console clean`, errs.length === 0, errs.join(" | "));
    await ctx.close();
  }

  // ---- HiDPI raster sharpness: tilted screen vs the same screen flat (mean |Laplacian| of luma)
  // idx > 0: measured after switching to that product (its settle + sheen must end transform-free)
  const sharp = async (w, h, dpr, flat, idx = 0) => {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, colorScheme: "dark", reducedMotion: "no-preference" });
    const page = await ctx.newPage();
    await page.goto(base + "/", { waitUntil: "networkidle" });
    await page.mouse.move(1, h - 2);
    if (flat) await page.addStyleTag({ content: ".sc{--pose:none !important}" });
    await page.evaluate(() => {
      const t = document.querySelector("[data-sc-toggle]");
      if (t && t.dataset.state === "playing") t.click();
      document.activeElement?.blur?.();
    });
    await page.waitForTimeout(2200); // entrance rise (1.1 s) finished
    if (idx > 0) {
      await page.click(`.sc-tab >> nth=${idx}`);
      await page.mouse.move(1, h - 2);
      await page.evaluate(() => document.activeElement?.blur?.());
      await page.waitForTimeout(2400); // settle (1.1 s) and sheen (0.2 + 1.5 s) finished
    }
    const scr = await page.locator(".sc-screen").boundingBox();
    const clip = { x: Math.round(scr.x + scr.width * 0.35), y: Math.round(scr.y + scr.height * 0.22), width: Math.round(scr.width * 0.3), height: Math.round(scr.height * 0.3) };
    const b64 = (await page.screenshot({ clip })).toString("base64");
    const lap = await page.evaluate(async (s) => {
      const i = new Image();
      i.src = "data:image/png;base64," + s;
      await i.decode();
      const c = new OffscreenCanvas(i.width, i.height);
      const x = c.getContext("2d");
      x.drawImage(i, 0, 0);
      const d = x.getImageData(0, 0, i.width, i.height).data;
      const W = i.width;
      const L = (k) => 0.299 * d[k] + 0.587 * d[k + 1] + 0.114 * d[k + 2];
      let sum = 0, n = 0;
      for (let y = 1; y < i.height - 1; y++)
        for (let xx = 1; xx < W - 1; xx++) {
          const k = (y * W + xx) * 4;
          sum += Math.abs(4 * L(k) - L(k - 4) - L(k + 4) - L(k - W * 4) - L(k + W * 4));
          n++;
        }
      return sum / n;
    }, b64);
    await ctx.close();
    return lap;
  };
  for (const [w, h, dpr, idx] of [[1440, 900, 2, 0], [430, 932, 3, 0], [1440, 900, 2, 1], [430, 932, 3, 2]]) {
    const tilt = await sharp(w, h, dpr, false, idx);
    const flat = await sharp(w, h, dpr, true, idx);
    const ratio = tilt / flat;
    const when = idx ? ` after switching to product ${idx + 1}` : "";
    check(`[raster]  ${w}@${dpr} tilted screen as sharp as flat${when} (ratio >= 0.65)`, ratio >= 0.65, `tilted ${tilt.toFixed(2)} / flat ${flat.toFixed(2)} = ${ratio.toFixed(2)}`);
  }
}

async function stable(page, idx) {
  await page.click(`.sc-tab >> nth=${idx}`);
  await page.mouse.move(2, 2);
  await page.evaluate(() => document.activeElement?.blur());
  await page.waitForTimeout(2000); // crossfade, settle (1.1 s) and sheen (0.2 + 1.5 s) finished
  // ambient loops pinned at fixed times: halo at rest, mist at its start, glint before its sweep
  await page.evaluate(() => {
    const AMBIENT = new Set(["sc-breathe", "sc-drift", "sc-glint"]);
    for (const a of document.getAnimations())
      if (AMBIENT.has(a.animationName)) {
        a.pause();
        a.currentTime = 0;
      }
  });
}

if (SHOTS) {
  for (const w of [375, 1024, 1440, 1920]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: 900 }, deviceScaleFactor: DPR, colorScheme: "dark" });
    const page = await ctx.newPage();
    await page.goto(base + "/", { waitUntil: "networkidle" });
    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += innerHeight * 0.6) {
        window.scrollTo({ top: y, behavior: "instant" });
        await new Promise((r) => setTimeout(r, 140));
      }
      window.scrollTo({ top: 0, behavior: "instant" });
      await new Promise((r) => setTimeout(r, 400));
    });
    await stable(page, 0);
    const out = resolve(root, `design/shots/${PREFIX}-full-${w}.png`);
    await page.screenshot({ path: out, fullPage: true });
    console.log("saved", out);
    await ctx.close();
  }
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: DPR, colorScheme: "dark" });
  const page = await ctx.newPage();
  await page.goto(base + "/", { waitUntil: "networkidle" });
  await page.waitForTimeout(1200);
  for (const [i, id] of IDS.entries()) {
    await stable(page, i);
    const out = resolve(root, `design/shots/${PREFIX}-${id}-1440.png`);
    await page.screenshot({ path: out });
    console.log("saved", out);
  }
  await ctx.close();
  // phone at DPR 3: the 48 px / 14 px glow layers alone blurred the screen here
  const pctx = await browser.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 3, colorScheme: "dark" });
  const ppage = await pctx.newPage();
  await ppage.goto(base + "/", { waitUntil: "networkidle" });
  await ppage.waitForTimeout(1200);
  await stable(ppage, 0);
  await ppage.evaluate(() => document.querySelector("[data-showcase]").scrollIntoView({ block: "center", behavior: "instant" }));
  await ppage.waitForTimeout(300);
  const pout = resolve(root, `design/shots/${PREFIX}-phone-430@3.png`);
  await ppage.screenshot({ path: pout });
  console.log("saved", pout);
  await pctx.close();
}

if (LCP) {
  for (const [w, dpr] of [[1440, 1], [375, 3]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: w < 640 ? 812 : 900 }, deviceScaleFactor: dpr, colorScheme: "dark" });
    const page = await ctx.newPage();
    await page.addInitScript(() => {
      window.__lcp = [];
      new PerformanceObserver((l) => {
        for (const e of l.getEntries())
          window.__lcp.push(`${Math.round(e.startTime)}ms ${e.element ? e.element.tagName + "." + String(e.element.className).split(" ")[0] : ""} ${(e.url || "").split("/").pop()} size=${e.size}`);
      }).observe({ type: "largest-contentful-paint", buffered: true });
    });
    await page.goto(base + "/", { waitUntil: "load" });
    await page.waitForTimeout(3000);
    console.log(`LCP ${w}@${dpr}x:`, (await page.evaluate(() => window.__lcp)).join(" -> "));
    await ctx.close();
  }
}

await browser.close();
if (BEHAVIOUR) console.log(failures ? `${failures} check(s) FAILED` : "all behaviour checks passed");
process.exit(failures ? 1 : 0);
