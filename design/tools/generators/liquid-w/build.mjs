// Standalone preview page of the liquid W layers: writes hybrid.html next to this file
// (gitignored) or to the path given as the first argument.
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
const dir = new URL(".", import.meta.url);
const rd = (n) => readFileSync(new URL(n, dir), "utf8").trim();
const P = "lwh-";
const svg = (cls, body) => `<svg class="lw-layer ${cls}" viewBox="0 0 237.57 100" overflow="visible" focusable="false" aria-hidden="true">${body.replaceAll("__W__", P)}</svg>`;
export const parts = { glass: rd("glass.svg"), bloom: rd("bloom.svg"), floor: rd("floor.svg"), refl: rd("refl.svg") };
const css = rd("lw.css");
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Liquid W hybrid</title>
<style>:root{color-scheme:dark}html,body{margin:0;height:100%;background:#05080c}body{display:grid;place-items:center;overflow:hidden}.stage{width:min(620px,86vw)}
${css}</style></head><body><div class="stage"><div class="lw" aria-hidden="true">
${svg("lw-floor", parts.floor)}${svg("lw-refl", parts.refl)}<div class="lw-float"><div class="lw-bloomwrap">${svg("lw-bloom", parts.bloom)}</div><div class="lw-tilt">${svg("lw-glass", parts.glass)}</div></div></div></div></body></html>`;
writeFileSync(process.argv[2] ? resolve(process.argv[2]) : new URL("hybrid.html", dir), html);
console.log("built", html.length);
