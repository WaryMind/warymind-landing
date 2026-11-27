#!/usr/bin/env node
// Navbar verification (dev-only). Captures the header in its states and logs
// element geometry at 1024 so it can be diffed against the mockup crop.
//
//   node design/tools/navbar-shots.mjs [--url http://127.0.0.1:4321/] [--prefix navbar-r2]
//        [--only top,scrolled,products,company,wide,mobile,mobile-open,narrow,reduced]
//
// Shots land in design/shots/<prefix>-*.png. Console errors are printed per state.

import { chromium } from "./pw.mjs";
const args = process.argv.slice(2);
const opt = (name, def) => {
  const i = args.indexOf(`--${name}`);
  return i === -1 ? def : args[i + 1];
};
const URL = opt("url", "http://127.0.0.1:4321/");
const PREFIX = opt("prefix", "navbar");
const ONLY = opt("only", "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);
const want = (k) => !ONLY.length || ONLY.includes(k);
const out = (name) => `design/shots/${PREFIX}-${name}.png`;

const browser = await chromium.launch();

async function session(width, height, { scale = 1, reduced = false, touch = false } = {}) {
  const ctx = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: scale,
    reducedMotion: reduced ? "reduce" : "no-preference",
    colorScheme: "dark",
    hasTouch: touch,
    isMobile: touch,
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on("console", (m) => {
    if (m.type() === "error" || m.type() === "warning") errors.push(`[${m.type()}] ${m.text()}`);
  });
  page.on("pageerror", (e) => errors.push(`[pageerror] ${e.message}`));
  await page.goto(URL, { waitUntil: "networkidle" });
  // other sections may still be placeholders: guarantee enough scroll room (script-only)
  await page.addStyleTag({
    content: "main{min-height:300vh} astro-dev-toolbar{display:none!important}",
  });
  await page.waitForTimeout(500);
  const done = async (label) => {
    console.log(`${label}: ${errors.length ? errors.join(" | ") : "no console errors"}`);
    await ctx.close();
  };
  return { page, done };
}

const rect = (page, sel) =>
  page.evaluate((s) => {
    const el = document.querySelector(s);
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return [r.left, r.top, r.right, r.bottom].map((n) => Math.round(n * 10) / 10);
  }, sel);

// tight text box of an element's text node(s) (ignores padding)
const textRect = (page, sel, nth = 0) =>
  page.evaluate(
    ({ s, n }) => {
      const el = document.querySelectorAll(s)[n];
      if (!el) return null;
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      const range = document.createRange();
      let first = null,
        last = null;
      while (walker.nextNode()) {
        const t = walker.currentNode;
        if (t.textContent.trim()) {
          first ??= t;
          last = t;
        }
      }
      if (!first) return null;
      range.setStart(first, first.textContent.search(/\S/));
      range.setEnd(last, last.textContent.trimEnd().length);
      const r = range.getBoundingClientRect();
      return [r.left, r.top, r.right, r.bottom].map((x) => Math.round(x * 10) / 10);
    },
    { s: sel, n: nth },
  );

// ---------------------------------------------------------------- 1024 top
if (want("top")) {
  const { page, done } = await session(1024, 700, { scale: 2 });
  await page.screenshot({
    path: out("1024-top@2x"),
    clip: { x: 0, y: 0, width: 1024, height: 60 },
  });
  await page.screenshot({ path: out("1024-top"), clip: { x: 0, y: 0, width: 1024, height: 400 } });
  const m = {
    header: await rect(page, "#site-header"),
    logoSvg: await rect(page, "#site-header .nav-logo svg"),
    wordmark: await rect(page, "#site-header .nav-logo span span"),
    products: await textRect(page, "#site-header nav .nav-item", 0),
    solutions: await textRect(page, "#site-header nav .nav-item", 1),
    research: await textRect(page, "#site-header nav .nav-item", 2),
    company: await textRect(page, "#site-header nav .nav-item", 3),
    chevron: await rect(page, "#site-header nav .nav-item svg"),
    contact: await textRect(page, "#site-header > div > div .nav-item", 0),
    cta: await rect(page, "#site-header .nav-cta"),
    ctaText: await textRect(page, "#site-header .nav-cta", 0),
    navFont: await page.evaluate(() => {
      const cs = getComputedStyle(document.querySelector("#site-header nav .nav-item"));
      return `${cs.fontSize} ${cs.fontWeight} ${cs.color}`;
    }),
  };
  console.log(
    "geometry@1024 (expected mockup: mark 59-102 y18.5-38, wordmark 113.5-206, Products 334-380.5,",
  );
  console.log(
    "  Solutions 429, Research 525.5, Company 608, Contact 789-830, CTA 859-970 y11-43.5, line y56)",
  );
  for (const [k, v] of Object.entries(m)) console.log(`  ${k.padEnd(10)} ${JSON.stringify(v)}`);
  await done("top");
}

// ---------------------------------------------------------------- scrolled
if (want("scrolled")) {
  const { page, done } = await session(1024, 700);
  await page.evaluate(() => window.scrollTo(0, 220));
  await page.waitForTimeout(700);
  const state = await page.evaluate(() => ({ ...document.getElementById("site-header").dataset }));
  await page.screenshot({
    path: out("1024-scrolled"),
    clip: { x: 0, y: 0, width: 1024, height: 160 },
  });
  // fast scroll down → hides; small scroll up → shows
  for (let i = 0; i < 6; i++) {
    await page.mouse.wheel(0, 160);
    await page.waitForTimeout(40);
  }
  await page.waitForTimeout(700);
  const afterDown = await page.evaluate(
    () => document.getElementById("site-header").dataset.hidden,
  );
  await page.mouse.wheel(0, -60);
  await page.waitForTimeout(700);
  const afterUp = await page.evaluate(() => document.getElementById("site-header").dataset.hidden);
  // slow reading scroll (3px per frame for ~150 frames) must NOT hide
  const slow = await page.evaluate(async () => {
    window.scrollTo({ top: 900, behavior: "instant" });
    await new Promise((r) => setTimeout(r, 300));
    const h = document.getElementById("site-header");
    let everHidden = false;
    for (let i = 0; i < 150; i++) {
      window.scrollBy({ top: 3, behavior: "instant" });
      await new Promise((r) => requestAnimationFrame(r));
      if (h.dataset.hidden === "true") everHidden = true;
    }
    return { everHidden, y: Math.round(scrollY) };
  });
  console.log(
    `scroll: at220=${JSON.stringify(state)} hiddenAfterFastDown=${afterDown} hiddenAfterUp=${afterUp} slowScroll=${JSON.stringify(slow)}`,
  );
  await done("scrolled");
}

// ---------------------------------------------------------------- hover Products
if (want("products")) {
  const { page, done } = await session(1024, 700, { scale: 2 });
  const btn = page.locator("#site-header [data-dd-trigger]").first();
  await btn.hover();
  await page.waitForTimeout(450);
  const expanded = await btn.getAttribute("aria-expanded");
  await page.screenshot({
    path: out("1024-products"),
    clip: { x: 0, y: 0, width: 1024, height: 360 },
  });
  // hover a link inside the panel
  await page.locator("#nav-panel-products a").nth(1).hover();
  await page.waitForTimeout(400);
  await page.screenshot({
    path: out("1024-products-linkhover"),
    clip: { x: 0, y: 0, width: 1024, height: 360 },
  });
  // move to Solutions: should switch
  await page.locator("#site-header [data-dd-trigger]").nth(1).hover();
  await page.waitForTimeout(450);
  const sw = await page.evaluate(() =>
    [...document.querySelectorAll("#site-header [data-dd-trigger]")].map((b) =>
      b.getAttribute("aria-expanded"),
    ),
  );
  await page.screenshot({
    path: out("1024-solutions"),
    clip: { x: 0, y: 0, width: 1024, height: 360 },
  });
  // leave → closes after delay
  await page.mouse.move(900, 500);
  await page.waitForTimeout(600);
  const after = await page.evaluate(() =>
    [...document.querySelectorAll("#site-header [data-dd-panel]")].map((p) => p.dataset.state),
  );
  console.log(
    `hover: productsExpanded=${expanded} switch=${JSON.stringify(sw)} afterLeave=${JSON.stringify(after)}`,
  );
  await done("products");
}

// ---------------------------------------------------------------- keyboard Company
if (want("company")) {
  const { page, done } = await session(1024, 700, { scale: 2 });
  // Tab from the start of the document to the Company trigger
  let found = false;
  for (let i = 0; i < 20 && !found; i++) {
    await page.keyboard.press("Tab");
    found = await page.evaluate(() => document.activeElement?.textContent?.trim() === "Company");
  }
  await page.keyboard.press("Enter");
  await page.waitForTimeout(400);
  const exp = await page.evaluate(() => document.activeElement?.getAttribute("aria-expanded"));
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await page.waitForTimeout(350);
  const focused = await page.evaluate(() =>
    document.activeElement?.textContent?.trim().slice(0, 40),
  );
  await page.screenshot({
    path: out("1024-company-kbd"),
    clip: { x: 0, y: 0, width: 1024, height: 340 },
  });
  await page.keyboard.press("Escape");
  await page.waitForTimeout(300);
  const back = await page.evaluate(() => ({
    focus: document.activeElement?.textContent?.trim(),
    expanded: document.activeElement?.getAttribute("aria-expanded"),
    state: document.getElementById("nav-panel-company")?.dataset.state,
  }));
  // Enter again, then Tab through all links → focus leaves → closes
  await page.keyboard.press("Enter");
  for (let i = 0; i < 4; i++) await page.keyboard.press("Tab");
  await page.waitForTimeout(350);
  const leave = await page.evaluate(() => ({
    focus: document.activeElement?.textContent?.trim(),
    state: document.getElementById("nav-panel-company")?.dataset.state,
  }));
  console.log(
    `keyboard: tabFound=${found} expanded=${exp} arrowFocus="${focused}" esc=${JSON.stringify(back)} tabOut=${JSON.stringify(leave)}`,
  );
  await done("company");
}

// ---------------------------------------------------------------- hover bridge: real mouse path
if (want("bridge")) {
  const { page, done } = await session(1024, 700);
  const t = await page.locator("#site-header [data-dd-trigger]").first().boundingBox();
  await page.mouse.move(t.x + t.width / 2, t.y + t.height / 2);
  await page.waitForTimeout(350);
  const link = await page.locator("#nav-panel-products a").nth(1).boundingBox();
  const samples = [];
  const steps = 12;
  const x0 = t.x + t.width / 2,
    y0 = t.y + t.height / 2;
  const x1 = link.x + 40,
    y1 = link.y + link.height / 2;
  for (let i = 1; i <= steps; i++) {
    await page.mouse.move(x0 + ((x1 - x0) * i) / steps, y0 + ((y1 - y0) * i) / steps);
    await page.waitForTimeout(30);
    samples.push(
      await page.locator("#site-header [data-dd-trigger]").first().getAttribute("aria-expanded"),
    );
  }
  await page.waitForTimeout(300);
  const state = await page.evaluate(
    () => document.getElementById("nav-panel-products").dataset.state,
  );
  console.log(`bridge: path=${samples.join(",")} final=${state}`);
  await done("bridge");
}

// ---------------------------------------------------------------- scroll lock from mid-page
if (want("lock")) {
  const { page, done } = await session(375, 812, { touch: true });
  await page.evaluate(() => window.scrollTo({ top: 1200, behavior: "instant" }));
  await page.waitForTimeout(400);
  const before = await page.evaluate(() => Math.round(scrollY));
  await page.locator("#site-header [data-burger]").tap();
  await page.waitForTimeout(600);
  // wheel over the sheet's empty lower area and over the page edge, plus a programmatic touch swipe
  await page.mouse.move(180, 700);
  await page.mouse.wheel(0, 400);
  await page.waitForTimeout(300);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Input.synthesizeScrollGesture", {
    x: 180,
    y: 600,
    yDistance: -400,
    speed: 1200,
    gestureSourceType: "touch",
  });
  await page.waitForTimeout(400);
  const during = await page.evaluate(() => Math.round(scrollY));
  await page.keyboard.press("Escape");
  await page.waitForTimeout(500);
  const after = await page.evaluate(() => Math.round(scrollY));
  console.log(`lock: before=${before} duringOpen=${during} afterClose=${after}`);
  await done("lock");
}

// ---------------------------------------------------------------- 1440
if (want("wide")) {
  const { page, done } = await session(1440, 800);
  await page.screenshot({ path: out("1440-top"), clip: { x: 0, y: 0, width: 1440, height: 120 } });
  await page.locator("#site-header [data-dd-trigger]").first().hover();
  await page.waitForTimeout(450);
  await page.screenshot({
    path: out("1440-products"),
    clip: { x: 0, y: 0, width: 1440, height: 380 },
  });
  await done("wide");
}

// ---------------------------------------------------------------- mobile 375
if (want("mobile")) {
  const { page, done } = await session(375, 812, { scale: 2, touch: true });
  await page.screenshot({ path: out("375-closed"), clip: { x: 0, y: 0, width: 375, height: 200 } });
  console.log(
    `375: vw=${await page.evaluate(() => [innerWidth, document.documentElement.clientWidth, document.documentElement.scrollWidth, visualViewport.width])} cta=${JSON.stringify(await rect(page, "#site-header .nav-cta"))} burger=${JSON.stringify(await rect(page, "#site-header [data-burger]"))} logo=${JSON.stringify(await rect(page, "#site-header .nav-logo"))}`,
  );
  await done("mobile");
}

if (want("mobile-open")) {
  const { page, done } = await session(375, 812, { scale: 2, touch: true });
  await page.locator("#site-header [data-burger]").tap();
  await page.waitForTimeout(800);
  const st = await page.evaluate(() => ({
    expanded: document.querySelector("[data-burger]").getAttribute("aria-expanded"),
    sheetHidden: document.getElementById("mobile-menu").hidden,
    focus: document.activeElement?.textContent?.trim(),
    htmlOverflow: document.documentElement.style.overflow,
    mainInert: document.getElementById("main")?.inert,
  }));
  await page.screenshot({ path: out("375-open") });
  await page.locator("#mobile-menu [data-acc-trigger]").first().tap();
  await page.waitForTimeout(700);
  await page.screenshot({ path: out("375-open-products") });
  await page.keyboard.press("Escape");
  await page.waitForTimeout(500);
  const closed = await page.evaluate(() => ({
    expanded: document.querySelector("[data-burger]").getAttribute("aria-expanded"),
    sheetHidden: document.getElementById("mobile-menu").hidden,
    focus: document.activeElement?.getAttribute("aria-label"),
    htmlOverflow: document.documentElement.style.overflow,
    mainInert: document.getElementById("main")?.inert,
  }));
  // reopen and click a link → closes + unlocks
  await page.locator("#site-header [data-burger]").tap();
  await page.waitForTimeout(500);
  await page.locator('#mobile-menu a.m-row[href="/#approach"]').tap();
  await page.waitForTimeout(600);
  const linkClose = await page.evaluate(() => ({
    sheetHidden: document.getElementById("mobile-menu").hidden,
    htmlOverflow: document.documentElement.style.overflow,
    hash: location.hash,
  }));
  console.log(
    `mobile-open: open=${JSON.stringify(st)} esc=${JSON.stringify(closed)} link=${JSON.stringify(linkClose)}`,
  );
  await done("mobile-open");
}

if (want("narrow")) {
  const { page, done } = await session(320, 640, { scale: 2, touch: true });
  await page.screenshot({ path: out("320-closed"), clip: { x: 0, y: 0, width: 320, height: 120 } });
  const ow = await page.evaluate(() => document.documentElement.scrollWidth);
  console.log(`320: scrollWidth=${ow}`);
  await done("narrow");
}

if (want("reduced")) {
  const { page, done } = await session(1024, 700, { reduced: true });
  await page.locator("#site-header [data-dd-trigger]").first().hover();
  await page.waitForTimeout(100);
  const st = await page.evaluate(() => ({
    state: document.getElementById("nav-panel-products").dataset.state,
    style: document.querySelector("#nav-panel-products [data-dd-card]").getAttribute("style"),
  }));
  console.log(`reduced: ${JSON.stringify(st)}`);
  await done("reduced");
}

// ---------------------------------------------------------------- no JS: CSS hover fallback
if (want("nojs")) {
  const ctx = await browser.newContext({
    viewport: { width: 1024, height: 700 },
    javaScriptEnabled: false,
  });
  const page = await ctx.newPage();
  await page.goto(URL, { waitUntil: "networkidle" });
  await page.locator("#site-header [data-dd-trigger]").first().hover();
  await page.waitForTimeout(200);
  const disp = await page.evaluate(
    () => getComputedStyle(document.getElementById("nav-panel-products")).display,
  );
  await page.screenshot({
    path: out("1024-nojs-hover"),
    clip: { x: 0, y: 0, width: 1024, height: 340 },
  });
  console.log(`nojs: products panel display on hover = ${disp}`);
  await ctx.close();
}

// ---------------------------------------------------------------- touch tablet at lg width
if (want("touch")) {
  const { page, done } = await session(1024, 768, { touch: true });
  const trig = page.locator("#site-header [data-dd-trigger]").nth(2);
  await trig.tap();
  await page.waitForTimeout(350);
  const opened = await trig.getAttribute("aria-expanded");
  await trig.tap();
  await page.waitForTimeout(350);
  const toggled = await trig.getAttribute("aria-expanded");
  await trig.tap();
  await page.waitForTimeout(350);
  await page.touchscreen.tap(900, 600);
  await page.waitForTimeout(400);
  const outside = await page.evaluate(
    () => document.getElementById("nav-panel-company").dataset.state,
  );
  console.log(`touch@1024: tapOpen=${opened} tapAgain=${toggled} afterOutsideTap=${outside}`);
  await done("touch");
}

await browser.close();
