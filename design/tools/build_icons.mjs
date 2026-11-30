#!/usr/bin/env node
// Render the raster icons and the OG card from the SVG masters (run after build_logo.py).
//
//   node design/tools/build_icons.mjs
//
// public/apple-touch-icon.png  180  full-bleed square (iOS applies its own mask)
// public/icon-192.png          192  \ PWA manifest, full-bleed square; the mark sits inside
// public/icon-512.png          512  / the 80% maskable safe zone
// public/favicon.ico           16 (pixel-fitted 16-px cut) + 32 + 48 (favicon.svg), PNG-in-ICO
// public/og.png                1200x630 from design/tools/og.html
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "./pw.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const rd = (p) => readFileSync(resolve(root, p), "utf8");
const sized = (svg, size) =>
  svg.replace(/<svg([^>]*?)\swidth="[^"]*"\s+height="[^"]*"/, `<svg$1 width="${size}" height="${size}"`);

const browser = await chromium.launch({ args: ["--disable-lcd-text"] }); // greyscale AA: no coloured subpixel fringes in og.png

async function renderSvg(svg, size, out) {
  const page = await browser.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
  await page.setContent(
    `<!doctype html><html><body style="margin:0;background:transparent">${sized(svg, size)}</body></html>`,
  );
  const png = await page.screenshot({ clip: { x: 0, y: 0, width: size, height: size }, omitBackground: true });
  await page.close();
  if (out) {
    writeFileSync(resolve(root, out), png);
    console.log("wrote", out);
  }
  return png;
}

function ico(images) {
  // ICONDIR + ICONDIRENTRY[] + PNG payloads (PNG-compressed entries, Vista+)
  const head = Buffer.alloc(6 + 16 * images.length);
  head.writeUInt16LE(0, 0);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(images.length, 4);
  let offset = head.length;
  images.forEach(({ size, png }, i) => {
    const e = 6 + 16 * i;
    head.writeUInt8(size >= 256 ? 0 : size, e);
    head.writeUInt8(size >= 256 ? 0 : size, e + 1);
    head.writeUInt8(0, e + 2);
    head.writeUInt8(0, e + 3);
    head.writeUInt16LE(1, e + 4);
    head.writeUInt16LE(32, e + 6);
    head.writeUInt32LE(png.length, e + 8);
    head.writeUInt32LE(offset, e + 12);
    offset += png.length;
  });
  return Buffer.concat([head, ...images.map((i) => i.png)]);
}

const appIcon = rd("design/tools/icons/app-icon-square.svg");
await renderSvg(appIcon, 180, "public/apple-touch-icon.png");
await renderSvg(appIcon, 192, "public/icon-192.png");
await renderSvg(appIcon, 512, "public/icon-512.png");

const fav32 = rd("public/favicon.svg");
const fav16 = rd("design/tools/icons/favicon-16.svg");
const icoImages = [
  { size: 16, png: await renderSvg(fav16, 16) },
  { size: 32, png: await renderSvg(fav32, 32) },
  { size: 48, png: await renderSvg(fav32, 48) },
];
writeFileSync(resolve(root, "public/favicon.ico"), ico(icoImages));
console.log("wrote public/favicon.ico (16, 32, 48)");

const og = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
await og.goto(pathToFileURL(resolve(root, "design/tools/og.html")).href);
await og.evaluate(() => document.fonts.ready);
await og.waitForTimeout(400);
await og.screenshot({ path: resolve(root, "public/og.png") });
console.log("wrote public/og.png");

await browser.close();
