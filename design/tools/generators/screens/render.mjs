#!/usr/bin/env node
/**
 * Mock product-console screenshots for the hero showcase.
 *
 *   node design/tools/generators/screens/render.mjs <id|all> [--no-preview] [--force] [--dry-run]
 *     id: warymind-ir | supremehost | leakwatch   ("all" renders the pages that exist)
 *     --dry-run  run every check and write the previews, but never touch public/images/screens
 *
 * For each id it opens design/tools/generators/screens/<id>.html (file://) at a
 * 960 x 600 viewport, deviceScaleFactor 2, waits for lib.js to finish (fonts, icons,
 * charts), screenshots, encodes WebP inside the browser and writes
 *   public/images/screens/<id>.webp      1920 x 1200  (target <= 170 KB)
 *   public/images/screens/<id>-960.webp   960 x  600  (2x downsampled, target <= 70 KB)
 * Quality starts at 0.86 and steps down until the size target is met.
 *
 * Checks (non-zero exit on failure; the public files are then NOT written unless --force):
 * page errors, unknown icon names, font not loaded, shared chrome geometry drift (sidebar 180,
 * topbar 52, content rows 84/220/188, padding 16, gap 12), characters outside the latin font
 * subset (e.g. arrows: use a lucide icon), text / chips / buttons / icons inside the hero's
 * rock keep-out corners (KEEP_OUT below; the avatar is exempt), size target missed, warm pixels
 * in the DECODED WebP (R>=G>=B, R-B>18, visibly saturated).
 * Layout overflow (text clipped by its card / ellipsis) is reported as a warning.
 * Decoded previews go to design/shots/screens/<id>.png and <id>-960.png (gitignored).
 */
import { chromium } from "../../pw.mjs";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, "../../../..");
const OUT_DIR = join(ROOT, "public/images/screens");
const PREVIEW_DIR = join(ROOT, "design/shots/screens");
const IDS = ["warymind-ir", "supremehost", "leakwatch"];
// These ids now ship real product captures in public/images/screens/ (SupremeHost: the owner's fleet
// view; LeakWatch: the dashboard on synthetic runs). "all" leaves them alone; name one to overwrite it
// with its mock on purpose.
const REAL = new Set(["supremehost", "leakwatch"]);
const W = 960,
  H = 600;
const TARGET = { full: 170_000, small: 70_000 };
const QUALITIES = [0.86, 0.83, 0.8, 0.77, 0.74, 0.71, 0.68, 0.65, 0.62];

const args = process.argv.slice(2);
const which = args.find((a) => !a.startsWith("--"));
const preview = !args.includes("--no-preview");
const force = args.includes("--force");
const dry = args.includes("--dry-run");
if (!which || (which !== "all" && !IDS.includes(which))) {
  console.error(`usage: node design/tools/generators/screens/render.mjs <${IDS.join("|")}|all> [--no-preview] [--force] [--dry-run]`);
  process.exit(2);
}

/* ---------- lucide icon data (all icons + legacy aliases) ---------- */
function loadIcons() {
  const base = join(ROOT, "node_modules/@lucide/astro/src");
  const map = {};
  for (const f of readdirSync(join(base, "icons"))) {
    if (!f.endsWith(".ts")) continue;
    const src = readFileSync(join(base, "icons", f), "utf8");
    const line = src.split("\n").find((l) => l.startsWith("const iconData"));
    if (!line) continue;
    const json = line.slice(line.indexOf("=") + 1, line.lastIndexOf(";")).trim();
    map[f.slice(0, -3)] = JSON.parse(json).node;
  }
  const aliasSrc = readFileSync(join(base, "aliases/aliases.ts"), "utf8");
  const re = /default as (\w+)\s*\}\s*from\s*'\.\.\/icons\/([a-z0-9-]+)'/g;
  for (let m; (m = re.exec(aliasSrc)); ) {
    const [, pascal, target] = m;
    if (!map[target]) continue;
    const k1 = pascal.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
    const k2 = k1.replace(/([a-z])(\d)/g, "$1-$2");
    for (const k of [k1, k2]) if (!map[k]) map[k] = map[target];
  }
  return map;
}

/* ---------- fs helpers (Bitdefender may hold fresh files briefly) ---------- */
async function writeRetry(file, buf) {
  for (let i = 0; ; i++) {
    try {
      writeFileSync(file, buf);
      return;
    } catch (e) {
      if (i >= 8 || !["EACCES", "EPERM", "EBUSY"].includes(e.code)) throw e;
      await new Promise((r) => setTimeout(r, 250 * (i + 1)));
    }
  }
}

/* ---------- in-browser encoder + decoded-pixel audit ---------- */
async function encode(encPage, pngB64) {
  return encPage.evaluate(
    async ({ pngB64, W, H, TARGET, QUALITIES }) => {
      const img = new Image();
      img.src = `data:image/png;base64,${pngB64}`;
      await img.decode();
      const mk = (w, h) => {
        const c = document.createElement("canvas");
        c.width = w;
        c.height = h;
        return c;
      };
      const full = mk(W * 2, H * 2);
      full.getContext("2d").drawImage(img, 0, 0);
      const small = mk(W, H);
      const sx = small.getContext("2d");
      sx.imageSmoothingEnabled = true;
      sx.imageSmoothingQuality = "high";
      sx.drawImage(img, 0, 0, W, H);

      const toB64 = async (blob) => {
        const u8 = new Uint8Array(await blob.arrayBuffer());
        let s = "";
        for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
        return btoa(s);
      };
      async function pick(canvas, target) {
        let blob, q;
        for (q of QUALITIES) {
          blob = await new Promise((r) => canvas.toBlob(r, "image/webp", q));
          if (blob.size <= target) break;
        }
        // decode what ships and audit those pixels
        const bmp = await createImageBitmap(blob);
        const c = mk(bmp.width, bmp.height);
        const x = c.getContext("2d");
        x.drawImage(bmp, 0, 0);
        const d = x.getImageData(0, 0, c.width, c.height).data;
        let warm = 0,
          minX = 1e9,
          minY = 1e9,
          maxX = -1,
          maxY = -1;
        for (let i = 0, p = 0; i < d.length; i += 4, p++) {
          const r = d[i],
            g = d[i + 1],
            b = d[i + 2];
          if (r >= g && g >= b && r - b > 18) {
            const mx = r,
              mn = b;
            if (mx >= 40 && (mx - mn) / mx >= 0.12) {
              warm++;
              const px = p % c.width,
                py = (p / c.width) | 0;
              if (px < minX) minX = px;
              if (py < minY) minY = py;
              if (px > maxX) maxX = px;
              if (py > maxY) maxY = py;
            }
          }
        }
        const png = await new Promise((r) => c.toBlob(r, "image/png"));
        return {
          q,
          size: blob.size,
          ok: blob.size <= target,
          w: bmp.width,
          h: bmp.height,
          warm,
          warmBox: warm ? [minX, minY, maxX, maxY] : null,
          webp: await toB64(blob),
          png: await toB64(png),
        };
      }
      return { full: await pick(full, TARGET.full), small: await pick(small, TARGET.small) };
    },
    { pngB64, W, H, TARGET, QUALITIES },
  );
}

/* ---------- layout audit (runs in the dashboard page) ---------- */
function layoutAudit() {
  const issues = [];
  const label = (el) =>
    `${el.tagName.toLowerCase()}${el.className && typeof el.className === "string" ? "." + el.className.trim().split(/\s+/).join(".") : ""} "${(el.textContent || "").trim().slice(0, 40)}"`;
  // 1. anything that pokes out of the 960x600 frame
  // 2. elements extending past their card's padding box
  // 3. clipped text (ellipsis / overflow hidden)
  for (const card of document.querySelectorAll(".card, .side, .topbar")) {
    const cr = card.getBoundingClientRect();
    for (const el of card.querySelectorAll("*")) {
      if (el.closest(".ch-tip") && !el.classList.contains("ch-tip")) continue;
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      if (r.right > cr.right + 0.5 || r.bottom > cr.bottom + 0.5 || r.left < cr.left - 0.5 || r.top < cr.top - 0.5) {
        if (el.tagName === "svg" || el.closest("svg")) {
          // chart overdraw (glow, end dots) is fine unless far outside
          if (r.right <= cr.right + 6 && r.bottom <= cr.bottom + 6) continue;
        }
        issues.push(`outside ${card.className.split(" ")[0]}: ${label(el)}`);
      }
    }
  }
  for (const el of document.querySelectorAll("body *")) {
    const cs = getComputedStyle(el);
    if ((cs.overflow === "hidden" || cs.textOverflow === "ellipsis") && el.scrollWidth > el.clientWidth + 1 && el.children.length === 0)
      issues.push(`clipped text: ${label(el)}`);
  }
  return issues;
}

/* ---------- hard checks: shared chrome geometry + glyph coverage (runs in the page) ----------
   The three screens crossfade in one frame, so the chrome must be pixel-identical; and every
   character must exist in the loaded latin woff2 subset, or a system font draws it. */
function hardAudit() {
  const out = [];
  const rect = (sel) => document.querySelector(sel)?.getBoundingClientRect();
  const want = (name, got, exp) => {
    if (got !== exp) out.push(`chrome: ${name} = ${got}, expected ${exp}`);
  };
  const side = rect(".side"),
    brand = rect(".side-brand"),
    top = rect(".topbar"),
    content = document.querySelector(".content");
  if (!side || !brand || !top || !content) out.push("chrome: missing .side / .side-brand / .topbar / .content");
  else {
    want(".side width", Math.round(side.width), 180);
    want(".side-brand height", Math.round(brand.height), 52);
    want(".topbar height", Math.round(top.height), 52);
    const cs = getComputedStyle(content);
    want(".content grid-template-rows", cs.gridTemplateRows, "84px 220px 188px");
    want(".content padding", cs.padding, "16px");
    want(".content gap", `${cs.rowGap} ${cs.columnGap}`, "12px 12px");
    want(".content columns", cs.gridTemplateColumns.split(" ").length, 12);
  }
  // latin subset of @fontsource-variable/plus-jakarta-sans (wght.css)
  const ok = (c) =>
    c <= 0xff ||
    [0x131, 0x152, 0x153, 0x2bb, 0x2bc, 0x2c6, 0x2da, 0x2dc, 0x304, 0x308, 0x329, 0x20ac, 0x2122, 0x2191, 0x2193, 0x2212, 0x2215, 0xfeff, 0xfffd].includes(c) ||
    (c >= 0x2000 && c <= 0x206f);
  const bad = new Set();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n; (n = walker.nextNode()); ) {
    if (n.parentElement?.closest("script, style")) continue;
    for (const ch of n.data) if (!ok(ch.codePointAt(0))) bad.add(`${ch} (U+${ch.codePointAt(0).toString(16).toUpperCase().padStart(4, "0")})`);
  }
  if (bad.size) out.push(`glyphs outside the font subset (use an icon instead): ${[...bad].join(", ")}`);
  return out;
}

/* ---------- keep-out: where the hero's front rock covers the screen (mock px) ----------
   The front mountain band stands in front of the device's lower corners. Mapped back into
   960x600 mock space through the screen's projection (pose A at 640-1920 px, pose B at 375),
   unioned, plus an 8 px margin. One entry per 10-row band starting at y0:
     right: covered where x >= right      left: covered where x <= left (-1 = nothing)
   Nothing above y 480 is ever covered. Re-measure if the pose, bezel or band placement changes
   (README.md "Keep-out zone"). */
const KEEP_OUT = [
  [480, 950, -1],
  [490, 929, -1],
  [500, 919, -1],
  [510, 908, -1],
  [520, 901, -1],
  [530, 880, -1],
  [540, 869, -1],
  [550, 862, 16],
  [560, 856, 27],
  [570, 844, 43],
  [580, 834, 57],
  [590, 816, 74],
];

/* runs in the page: every text line box and every chip / button / icon must stay out of KEEP_OUT.
   Accepted: the shared sidebar footer (.side-foot, shell.css). Its avatar is ~50% behind the rock
   at >= 640 px; the user / org lines are clear of the measured rock and only touch the 8 px margin. */
function keepOutAudit(KO) {
  const hits = [];
  const hit = (r) => {
    if (!r.width || !r.height) return false;
    for (const [y0, xr, xl] of KO) {
      if (r.bottom <= y0 || r.top >= y0 + 10) continue;
      if (r.right > xr || (xl >= 0 && r.left < xl)) return true;
    }
    return false;
  };
  const box = (r) => `[${Math.round(r.left)},${Math.round(r.top)} - ${Math.round(r.right)},${Math.round(r.bottom)}]`;
  const range = document.createRange();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n; (n = walker.nextNode()); ) {
    if (!n.data.trim() || n.parentElement?.closest("script, style, .side-foot")) continue;
    range.selectNodeContents(n);
    for (const r of range.getClientRects())
      if (hit(r)) {
        hits.push(`keep-out: text "${n.data.trim().slice(0, 32)}" ${box(r)}`);
        break;
      }
  }
  for (const el of document.querySelectorAll(".btn, .chip, .ic")) {
    if (el.closest(".side-foot")) continue;
    const r = el.getBoundingClientRect();
    if (hit(r)) hits.push(`keep-out: ${el.tagName.toLowerCase()}.${[...el.classList].join(".")} "${(el.textContent || el.dataset.i || "").trim().slice(0, 24)}" ${box(r)}`);
  }
  return hits;
}

/* ---------- main ---------- */
const ids = which === "all" ? IDS.filter((id) => !REAL.has(id)) : [which];
if (which === "all") for (const id of REAL) console.warn(`${id}: skipped (real screenshot; render it by name to replace it)`);
const icons = loadIcons();
mkdirSync(OUT_DIR, { recursive: true });
if (preview) mkdirSync(PREVIEW_DIR, { recursive: true });

const browser = await chromium.launch({ args: ["--disable-lcd-text", "--force-color-profile=srgb", "--font-render-hinting=none"] });
const encCtx = await browser.newContext({ viewport: { width: 400, height: 300 }, deviceScaleFactor: 1 });
const encPage = await encCtx.newPage();
let failed = false;

for (const id of ids) {
  const html = join(HERE, `${id}.html`);
  if (!existsSync(html)) {
    console.warn(`${id}: skipped (no ${id}.html yet)`);
    if (which !== "all") failed = true;
    continue;
  }
  const ctx = await browser.newContext({
    viewport: { width: W, height: H },
    deviceScaleFactor: 2,
    colorScheme: "dark",
    reducedMotion: "reduce",
  });
  await ctx.addInitScript(`window.__ICONS = ${JSON.stringify(icons)};`);
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("console", (m) => m.type() === "error" && errors.push(`console: ${m.text()}`));
  page.on("requestfailed", (r) => errors.push(`requestfailed: ${r.url()} ${r.failure()?.errorText}`));

  await page.goto(pathToFileURL(html).href, { waitUntil: "load" });
  await page.waitForFunction(() => window.__screenReady === true, null, { timeout: 20_000 });
  const state = await page.evaluate(() => ({
    missing: window.__missingIcons || [],
    error: window.__screenError || null,
    font: document.fonts.check('600 12px "Plus Jakarta Sans Variable"'),
    fontsLoaded: [...document.fonts].filter((f) => f.status === "loaded").length,
    size: [document.documentElement.scrollWidth, document.documentElement.scrollHeight],
  }));
  const issues = await page.evaluate(layoutAudit);
  const hard = [...(await page.evaluate(hardAudit)), ...(await page.evaluate(keepOutAudit, KEEP_OUT))];
  const shot = await page.screenshot({
    type: "png",
    animations: "disabled",
    caret: "hide",
    clip: { x: 0, y: 0, width: W, height: H },
  });
  await ctx.close();

  const enc = await encode(encPage, shot.toString("base64"));
  const bad =
    hard.length ||
    errors.length ||
    state.error ||
    state.missing.length ||
    !state.font ||
    !enc.full.ok ||
    !enc.small.ok ||
    enc.full.warm ||
    enc.small.warm ||
    state.size[0] > W ||
    state.size[1] > H;
  // a failing render never overwrites the shipped files (previews are still written)
  if (dry) console.log(`  --dry-run: public/images/screens/${id}*.webp left untouched`);
  else if (!bad || force) {
    await writeRetry(join(OUT_DIR, `${id}.webp`), Buffer.from(enc.full.webp, "base64"));
    await writeRetry(join(OUT_DIR, `${id}-960.webp`), Buffer.from(enc.small.webp, "base64"));
  } else console.log(`  public/images/screens/${id}*.webp NOT written (checks failed; --force writes anyway)`);
  if (preview) {
    await writeRetry(join(PREVIEW_DIR, `${id}.png`), Buffer.from(enc.full.png, "base64"));
    await writeRetry(join(PREVIEW_DIR, `${id}-960.png`), Buffer.from(enc.small.png, "base64"));
  }

  const kb = (n) => `${(n / 1000).toFixed(1)} kB`;
  console.log(
    `${id}: ${id}.webp ${enc.full.w}x${enc.full.h} q=${enc.full.q} ${enc.full.size} B (${kb(enc.full.size)}, target ${kb(TARGET.full)})` +
      ` | ${id}-960.webp ${enc.small.w}x${enc.small.h} q=${enc.small.q} ${enc.small.size} B (${kb(enc.small.size)}, target ${kb(TARGET.small)})`,
  );
  console.log(
    `  font: ${state.font ? "ok" : "NOT LOADED"} | icons: ${state.missing.length ? "MISSING " + state.missing.join(", ") : "ok"}` +
      ` | warm px (decoded): 2x=${enc.full.warm}${enc.full.warmBox ? " box " + enc.full.warmBox : ""}, 960=${enc.small.warm}${enc.small.warmBox ? " box " + enc.small.warmBox : ""}` +
      ` | doc ${state.size.join("x")}`,
  );
  if (hard.length) console.log(`  CHECKS FAILED:\n    ` + hard.join("\n    "));
  if (issues.length) console.log(`  layout warnings (${issues.length}):\n    ` + issues.slice(0, 25).join("\n    "));
  if (errors.length || state.error) console.log(`  ERRORS:\n    ` + [...errors, state.error].filter(Boolean).join("\n    "));

  if (bad) failed = true;
}

await browser.close();
if (failed) {
  console.error("render: FAILED (see above)");
  process.exit(1);
}
