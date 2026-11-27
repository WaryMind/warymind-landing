// Dev probe: load a URL, optionally scroll to a selector, print computed info as JSON.
//   node design/tools/probe.mjs <url> <width> "<js expression evaluated in page>" [scrollSelector]
import { chromium } from "./pw.mjs";
const [url, width = "1024", expr = "document.title", sel] = process.argv.slice(2);
const b = await chromium.launch();
const p = await (await b.newContext({ viewport: { width: +width, height: 900 } })).newPage();
const errs = [];
p.on("pageerror", (e) => errs.push(e.message));
p.on("console", (m) => m.type() === "error" && errs.push(m.text()));
await p.goto(url, { waitUntil: "networkidle" });
if (sel) {
  await p.locator(sel).first().scrollIntoViewIfNeeded();
  await p.waitForTimeout(1500);
}
console.log(JSON.stringify(await p.evaluate(expr), null, 1));
if (errs.length) console.log("ERRORS:", errs);
await b.close();
