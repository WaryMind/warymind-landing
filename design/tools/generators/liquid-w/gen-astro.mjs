// Compose src/components/LiquidW.astro from the parts in this folder:
//   glass/bloom/floor/refl.svg (__W__ = per-instance id prefix) + component-head.astro / component-body.astro.
//   node design/tools/generators/liquid-w/gen-astro.mjs src/components/LiquidW.astro
import { readFileSync, writeFileSync } from "node:fs";
const dir = new URL(".", import.meta.url);
const rd = (n) => readFileSync(new URL(n, dir), "utf8").trim();
const GEO = {
  sil: "M4.83 9.46A6.5 6.5 0 0 1 10.62 0L50.53 0A12 12 0 0 1 61.22 6.54L75.51 34.51A2.6 2.6 0 0 0 80.11 34.57L94.66 7.83A15 15 0 0 1 107.83 0L138.29 0A14 14 0 0 1 150.86 7.84L162.94 32.5A2.6 2.6 0 0 0 167.61 32.48L179.47 7.92A14 14 0 0 1 192.08 0L226.76 0A6.5 6.5 0 0 1 232.5 9.55L188.68 92.04A15 15 0 0 1 175.43 100L149.28 100A17 17 0 0 1 134.23 90.89L121.73 67.06A3.6 3.6 0 0 0 115.33 67.09L102.68 91.83A15 15 0 0 1 89.32 100L61.46 100A17 17 0 0 1 46.32 90.73Z",
  b1: "M4.83 9.46A6.5 6.5 0 0 1 10.61 0L50.54 0A12 12 0 0 1 61.22 6.54L108.96 100L61.45 100A17 17 0 0 1 46.31 90.73Z",
  b3: "M86.59 0L138.28 0A14 14 0 0 1 150.86 7.84L196.01 100L149.28 100A17 17 0 0 1 134.22 90.89Z",
  f2: "M94.65 7.83A15 15 0 0 1 107.83 0L142.3 0A4.5 4.5 0 0 1 146.31 6.55L102.68 91.83A15 15 0 0 1 89.33 100L69.75 100A15 15 0 0 1 56.58 77.83Z",
  f4: "M179.47 7.92A14 14 0 0 1 192.08 0L226.75 0A6.5 6.5 0 0 1 232.49 9.55L188.69 92.04A15 15 0 0 1 175.44 100L158.93 100A15 15 0 0 1 145.42 78.48Z",
  b1i: "M7.26 8.95A4.5 4.5 0 0 1 11.27 2.4L50.54 2.4A9.6 9.6 0 0 1 59.09 7.63L105.04 97.6L61.45 97.6A14.6 14.6 0 0 1 48.45 89.64Z",
  f2i: "M96.76 8.98A12.6 12.6 0 0 1 107.83 2.4L141.65 2.4A2.5 2.5 0 0 1 143.87 6.04L100.54 90.74A12.6 12.6 0 0 1 89.33 97.6L69.75 97.6A12.6 12.6 0 0 1 58.68 78.98Z",
  f4i: "M181.63 8.96A11.6 11.6 0 0 1 192.08 2.4L226.09 2.4A4.5 4.5 0 0 1 230.06 9.01L186.57 90.91A12.6 12.6 0 0 1 175.44 97.6L158.93 97.6A12.6 12.6 0 0 1 147.59 79.52Z",
};
const tpl = (s) => {
  let out = s.replaceAll("__W__", "${P}");
  for (const [k, d] of Object.entries(GEO)) out = out.replaceAll(`d="${d}"`, `d="\${G.${k}}"`);
  if (/d="M4\.83 9\.46A6\.5/.test(out)) throw new Error("unreplaced geometry");
  if (out.includes("`")) throw new Error("backtick");
  return out.replace(/\r?\n/g, "");
};
const parts = { glass: tpl(rd("glass.svg")), bloom: tpl(rd("bloom.svg")), floor: tpl(rd("floor.svg")), refl: tpl(rd("refl.svg")) };
const head = rd("component-head.astro");
const body = rd("component-body.astro");
const out = head
  .replace("/*__PARTS__*/", Object.entries(parts).map(([k, v]) => `const ${k}Svg = \`${v}\`;`).join("\n"))
  + "\n" + body + "\n";
writeFileSync(process.argv[2], out);
console.log("wrote", process.argv[2], out.length);
