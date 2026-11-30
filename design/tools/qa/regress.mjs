// Final regression probe: reveal state, hidden content, section overlap, horizontal overflow,
// console errors. Usage: node design/tools/qa/regress.mjs [base]
import { chromium } from "../pw.mjs";

const base = process.argv[2] || "http://localhost:4321";
const widths = [320, 375, 768, 1024, 1100, 1279, 1440, 1920];
const browser = await chromium.launch();
for (const reduced of [false, true]) {
  for (const width of widths) {
    const ctx = await browser.newContext({
      viewport: { width, height: 900 },
      reducedMotion: reduced ? "reduce" : "no-preference",
      colorScheme: "dark",
    });
    const page = await ctx.newPage();
    const errors = [];
    page.on("console", (m) => {
      if (m.type() === "error" || m.type() === "warning") errors.push(`[${m.type()}] ${m.text()}`);
    });
    page.on("pageerror", (e) => errors.push(`[pageerror] ${e.message}`));
    await page.goto(base + "/", { waitUntil: "networkidle" });
    await page.evaluate(async () => {
      const step = window.innerHeight * 0.5;
      for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
        window.scrollTo({ top: y, behavior: "instant" });
        await new Promise((r) => setTimeout(r, 120));
      }
      window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" });
      await new Promise((r) => setTimeout(r, 300));
    });
    await page.waitForTimeout(1500);
    const info = await page.evaluate(() => {
      const r = (el) => el.getBoundingClientRect();
      const sy = window.scrollY;
      const reveal = [...document.querySelectorAll("[data-reveal]")];
      const notRevealed = reveal
        .filter((el) => !el.hasAttribute("data-revealed"))
        .map((el) => el.className.toString().slice(0, 40));
      const lowOpacity = reveal
        .filter((el) => Number(getComputedStyle(el).opacity) < 0.99)
        .map((el) => `${el.className.toString().slice(0, 30)}=${getComputedStyle(el).opacity}`);
      const inlineLeft = reveal.filter((el) => el.style.opacity || el.style.transform).length;
      // hero copy children (CSS keyframes, no data-reveal)
      const heroCopy = [...document.querySelectorAll(".hero-copy > *")].map(
        (el) => getComputedStyle(el).opacity,
      );
      // top-level blocks in order
      const blocks = [
        document.querySelector("#site-header"),
        ...[...document.querySelectorAll("main > *")].filter(
          (e) =>
            e.tagName !== "SCRIPT" &&
            e.tagName !== "STYLE" &&
            getComputedStyle(e).display !== "none",
        ),
        document.querySelector("#site-footer"),
      ].filter(Boolean);
      const boxes = blocks.map((el) => ({
        id: el.id || el.tagName.toLowerCase() + "." + el.className.toString().split(" ")[0],
        top: Math.round(r(el).top + sy),
        bottom: Math.round(r(el).bottom + sy),
      }));
      const overlaps = [];
      for (let i = 2; i < boxes.length; i++)
        if (boxes[i].top < boxes[i - 1].bottom - 1)
          overlaps.push(
            `${boxes[i - 1].id}(${boxes[i - 1].bottom}) > ${boxes[i].id}(${boxes[i].top})`,
          );
      const de = document.documentElement;
      // visible text elements with opacity 0 or visibility hidden (outside dialogs/menus)
      const hiddenText = [];
      for (const el of document.querySelectorAll(
        "main h1,main h2,main h3,main p,main li,main a,footer a,footer p",
      )) {
        if (el.closest("dialog,[hidden],[aria-hidden=true],.sr-only")) continue;
        let o = 1,
          n = el;
        while (n && n !== document.body) {
          o *= Number(getComputedStyle(n).opacity);
          n = n.parentElement;
        }
        const cs = getComputedStyle(el);
        if (o < 0.5 || cs.visibility === "hidden")
          hiddenText.push(`${el.tagName}:${el.textContent.trim().slice(0, 25)} o=${o.toFixed(2)}`);
      }
      const ctaTitle = document.querySelector(".cta-title");
      const ctaLines = ctaTitle
        ? Math.round(r(ctaTitle).height / parseFloat(getComputedStyle(ctaTitle).lineHeight))
        : null;
      return {
        ready: de.hasAttribute("data-reveal-ready"),
        reveal: reveal.length,
        notRevealed,
        lowOpacity,
        inlineLeft,
        heroCopy: heroCopy.join(","),
        overlaps,
        hOverflow: de.scrollWidth - de.clientWidth,
        bodyOverflowX: document.body.scrollWidth - document.body.clientWidth,
        hiddenText,
        ctaLines,
        docH: de.scrollHeight,
      };
    });
    console.log(
      `${reduced ? "reduced" : "motion "} w=${width} ${JSON.stringify(info)} errors=${errors.length ? JSON.stringify(errors) : "none"}`,
    );
    await ctx.close();
  }
}
await browser.close();
