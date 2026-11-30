// list pixels whose decoded R exceeds B: node design/tools/generators/terrain/warmpx.mjs x.webp [minDiff=1] [minAlpha=8]
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
let root = dirname(fileURLToPath(import.meta.url));
while (!existsSync(join(root, "design", "tools", "pw.mjs"))) root = dirname(root);
const { chromium } = await import(pathToFileURL(join(root, "design", "tools", "pw.mjs")).href);
const [file, md = "1", ma = "8"] = process.argv.slice(2);
const b64 = readFileSync(resolve(file)).toString("base64");
const b = await chromium.launch();
const pg = await b.newPage();
const r = await pg.evaluate(async ({ b64, md, ma }) => {
  const blob = await (await fetch("data:image/webp;base64," + b64)).blob();
  const bmp = await createImageBitmap(blob, { premultiplyAlpha: "none", colorSpaceConversion: "none" });
  const c = new OffscreenCanvas(bmp.width, bmp.height), g = c.getContext("2d");
  g.drawImage(bmp, 0, 0);
  const d = g.getImageData(0, 0, bmp.width, bmp.height).data;
  const out = []; let n = 0;
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] >= ma && d[i] - d[i + 2] >= md) { n++; if (out.length < 12) out.push({ x: (i / 4) % bmp.width, y: Math.floor(i / 4 / bmp.width), rgba: [d[i], d[i + 1], d[i + 2], d[i + 3]] }); }
  return { n, sample: out };
}, { b64, md: Number(md), ma: Number(ma) });
console.log(JSON.stringify(r));
await b.close();
