#!/usr/bin/env node
// Offline renderer for the hero mountains: seeded, deterministic WebGL2 (headless Chromium) ->
// WebP with alpha. Ported from the twin lab variant; the scene is described in presets.json.
//
//   node design/tools/generators/terrain/render.mjs --preset desktop|mobile|back|<other>
//        [--final]            write the shipped file(s) to public/images/hero/ (preset.file,
//                             preset.down.file) and record them in renders.json
//        [--verify]           render again and compare sha256 with the shipped file (no writes)
//        [--set key.path=v]   override any param (JSON value or bare string), repeatable
//        [--name x]           scratch name (default: preset); scratch goes to design/shots/terrain/
//        [--repeat 2]         render N times in one process and compare the bytes
//
// Shipped set (run each in its own process; measured ~3 / ~1 / ~2 min under SwiftShader at ss=3):
//   node design/tools/generators/terrain/render.mjs --preset desktop --final   (3120x900 + 1560x450 -> mountains-3120.webp / mountains-1560.webp)
//   node design/tools/generators/terrain/render.mjs --preset mobile  --final   (1200x600)
//   node design/tools/generators/terrain/render.mjs --preset back    --final   (2400x692)
// then prove cross-process determinism with the same commands and --verify instead of --final.
//
// Encoding: the highest WebP quality <= preset.qMax whose size fits preset.budget (binary search);
// the 1x desktop file is a premultiplied high-quality downsample of the decoded 2x master. Every
// file is decoded again and audited (alpha >= 8: pixels with R > B, max R-B, max G-B; edge rows).
//
// The scene is device-relative. `device` / `screen` quads are the LIVE frame's projected corners
// in each band's own uv (node design/tools/generators/terrain/measure.mjs). If HeroShowcase's
// pose, frame geometry or band placement changes: measure, update presets.json, re-render.
// Quick look / fit loop: --preset preview (or mobile-preview, back-preview), then fit.mjs.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { resolve, dirname, join, relative } from "node:path";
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
  if (i === -1) return d;
  const v = args[i + 1];
  return v === undefined || v.startsWith("--") ? true : v;
};
const all = (n) => args.flatMap((a, i) => (a === `--${n}` ? [args[i + 1]] : []));
const FINAL = args.includes("--final");
const VERIFY = args.includes("--verify");

const isObj = (o) => o && typeof o === "object" && !Array.isArray(o);
const merge = (a, b) => {
  const out = { ...a };
  for (const [k, v] of Object.entries(b ?? {})) out[k] = isObj(v) && isObj(a?.[k]) ? merge(a[k], v) : v;
  return out;
};
const presets = JSON.parse(readFileSync(resolve(here, "presets.json"), "utf8"));
const resolvePreset = (name) => {
  const p = presets[name];
  if (!p) throw new Error(`unknown preset ${name}`);
  return p.extends ? merge(resolvePreset(p.extends), p) : merge(presets.base, p);
};
const preset = opt("preset", "desktop");
let P = resolvePreset(preset);
for (const s of all("set")) {
  const eq = s.indexOf("=");
  const path = s.slice(0, eq).split(".");
  let val = s.slice(eq + 1);
  try {
    val = JSON.parse(val);
  } catch {
    /* bare string */
  }
  let o = P;
  for (const k of path.slice(0, -1)) o = o[k] = Array.isArray(o[k]) ? [...o[k]] : { ...(o[k] ?? {}) };
  o[path.at(-1)] = val;
}
delete P.extends;
if ((FINAL || VERIFY) && !P.file) throw new Error(`preset ${preset} has no "file" (not a shipped preset)`);

const scratch = resolve(root, "design", "shots", "terrain");
mkdirSync(scratch, { recursive: true });
const name = opt("name", preset);
const repeat = Number(opt("repeat", 1));
const publicDir = resolve(root, "public", "images", "hero");
const sha = (b) => createHash("sha256").update(b).digest("hex");

const browser = await chromium.launch({
  args: ["--disable-lcd-text", "--disable-gpu-watchdog", "--disable-renderer-backgrounding"],
});
const page = await browser.newPage();
page.setDefaultTimeout(0);
const logs = [];
page.on("console", (m) => logs.push(`[${m.type()}] ${m.text()}`));
page.on("pageerror", (e) => logs.push(`[pageerror] ${e.message}`));
await page.goto(pathToFileURL(resolve(here, "terrain.html")).href);
await page.waitForFunction(() => window.ready === true);
const fail = (msg) => {
  console.error(msg, logs.join("\n"));
  process.exit(1);
};

// highest quality <= qMax whose encoded size fits the budget (sizes are monotone enough in q)
async function fitQuality(fn, budget, qMax, qMin = 0.3) {
  const trail = [];
  let best = await page.evaluate(fn, qMax);
  trail.push([qMax, best.bytes]);
  if (best.bytes <= budget) return { pick: best, trail };
  let lo = qMin, hi = qMax;
  best = null;
  for (let i = 0; i < 9; i++) {
    const q = Math.round(((lo + hi) / 2) * 1000) / 1000;
    const r = await page.evaluate(fn, q);
    trail.push([q, r.bytes]);
    if (r.bytes <= budget) {
      best = r;
      lo = q;
    } else hi = q;
  }
  if (!best) {
    best = await page.evaluate(fn, qMin);
    trail.push([qMin, best.bytes]);
  }
  return { pick: best, trail };
}

const runs = [];
let res, enc;
for (let r = 0; r < repeat; r++) {
  const t0 = Date.now();
  res = await page.evaluate((p) => window.renderTerrain(p), P).catch((e) => fail("render failed: " + e.message));
  if (P.crop) break;
  enc = await fitQuality((q) => window.encode(q), P.budget ?? 1e12, P.qMax ?? 0.9);
  runs.push({ wallMs: Date.now() - t0, renderMs: Math.round(res.renderMs), q: enc.pick.q, sha256: sha(Buffer.from(enc.pick.b64, "base64")) });
}
if (P.crop) {
  writeFileSync(resolve(scratch, `${name}.crop.png`), Buffer.from(res.cropPng, "base64"));
  console.log(JSON.stringify({ crop: P.crop, renderMs: Math.round(res.renderMs) }));
  await browser.close();
  process.exit(0);
}

const audit = async (b64) => {
  const a = await page.evaluate(
    ([b, bg, fade, ov]) => window.auditWebp(b, bg, fade, ov),
    [b64, P.bg, P.fade, P.overlay ?? null],
  );
  return a;
};

const outputs = [];
const master = Buffer.from(enc.pick.b64, "base64");
const masterAudit = await audit(enc.pick.b64);
outputs.push({ role: "master", size: `${P.width}x${P.height}`, q: enc.pick.q, bytes: master.length, sha256: sha(master), trail: enc.trail, buf: masterAudit, data: master, file: P.file });

if (P.down) {
  const d = await page.evaluate(([b, W, H, c, k]) => window.prepDown(b, W, H, c, k), [enc.pick.b64, P.down.width, P.down.height, P.cool ?? 2, P.coolK ?? 0]);
  const e2 = await fitQuality((q) => window.encodeDown(q), P.down.budget ?? 1e12, P.down.qMax ?? P.qMax ?? 0.9);
  const buf = Buffer.from(e2.pick.b64, "base64");
  outputs.push({ role: "1x", size: `${d.W}x${d.H}`, q: e2.pick.q, bytes: buf.length, sha256: sha(buf), trail: e2.trail, buf: await audit(e2.pick.b64), data: buf, file: P.down.file, clampedOnDownsample: d.clamped });
}

let verifyOk = true;
for (const o of outputs) {
  const a = o.buf;
  // scratch previews for every run
  const tag = o.role === "master" ? name : `${name}-1x`;
  writeFileSync(resolve(scratch, `${tag}.webp`), o.data);
  writeFileSync(resolve(scratch, `${tag}.preview.png`), Buffer.from(a.png, "base64"));
  if (a.overlayPng) writeFileSync(resolve(scratch, `${tag}.overlay.png`), Buffer.from(a.overlayPng, "base64"));
  delete a.png;
  delete a.overlayPng;
  o.audit = a;
  delete o.buf;
  if (FINAL && o.file) writeFileSync(resolve(publicDir, o.file), o.data);
  if (VERIFY && o.file) {
    const shipped = resolve(publicDir, o.file);
    const same = existsSync(shipped) && sha(readFileSync(shipped)) === o.sha256;
    o.verify = same ? "IDENTICAL to shipped file" : "DIFFERS from shipped file";
    verifyOk &&= same;
  }
}
const summary = {
  preset,
  name,
  seed: P.seed,
  ss: P.ss,
  deterministicInProcess: runs.length > 1 ? runs.every((r) => r.sha256 === runs[0].sha256) : null,
  runs,
  outputs: outputs.map(({ data, ...o }) => ({ ...o, path: o.file ? relative(root, resolve(publicDir, o.file)).replaceAll("\\", "/") : null })),
  scene: res.scene,
};
writeFileSync(resolve(scratch, `${name}.json`), JSON.stringify({ params: P, summary }, null, 1));
if (FINAL) {
  const recPath = resolve(here, "renders.json");
  const rec = existsSync(recPath) ? JSON.parse(readFileSync(recPath, "utf8")) : {};
  rec[preset] = {
    renderedWith: `node design/tools/generators/terrain/render.mjs --preset ${preset} --final`,
    seed: P.seed,
    ss: P.ss,
    files: summary.outputs.map((o) => ({ path: o.path, size: o.size, q: o.q, bytes: o.bytes, sha256: o.sha256, audit: { alpha8: o.audit.alpha8, topRowMax: o.audit.topRowMax, leftColMax: o.audit.leftColMax, botRowMax: o.audit.botRowMax, rightColMax: o.audit.rightColMax } })),
  };
  writeFileSync(recPath, JSON.stringify(rec, null, 1) + "\n");
}
console.log(JSON.stringify(summary.outputs.map(({ trail, ...o }) => ({ ...o, trail: trail.map(([q, b]) => `q${q}=${b}`).join(" ") })), null, 1));
console.log(JSON.stringify({ runs, deterministicInProcess: summary.deterministicInProcess }));
if (logs.length) console.log(logs.join("\n"));
await browser.close();
if (VERIFY && !verifyOk) process.exit(1);
