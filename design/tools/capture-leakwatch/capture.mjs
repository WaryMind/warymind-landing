// Capture the local LeakWatch dashboard at 960x600 @2x = 1920x1200, English, dark (THEME=light for
// the light theme). Drives headless Google Chrome over the DevTools protocol (Node's built-in
// WebSocket) with a throwaway profile next to OUT_DIR, so nothing is installed and the user's own
// Chrome profile is untouched. Called by run.sh; signs in as "admin" with the password in PW_FILE.
// usage: node capture.mjs OUT_DIR PW_FILE [hash ...]     (e.g. "#/runs", "#/overview")
import { readFileSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { join, dirname } from "node:path";
import { spawn } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";

const [out, pwFile, ...hashes] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const pw = readFileSync(pwFile, "utf8").trim();
const BASE = `http://127.0.0.1:${process.env.LW_PORT || 18080}/`;
const PORT = 9333; // Chrome DevTools
const CHROME = process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const THEME = process.env.THEME || "dark";
const profile = join(dirname(out), "chrome-profile");
rmSync(profile, { recursive: true, force: true });

const chrome = spawn(CHROME, [
  "--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  "--no-first-run", "--no-default-browser-check", "--hide-scrollbars", "--window-size=960,600",
  "about:blank",
], { stdio: "ignore" });

let target;
for (let i = 0; i < 50 && !target; i++) {
  await sleep(200);
  try {
    const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
    target = list.find((t) => t.type === "page");
  } catch {}
}
if (!target) throw new Error("Chrome did not start");

const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener("open", r, { once: true }));
let id = 0;
const pending = new Map();
const errors = [];
ws.addEventListener("message", (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) {
    const { res, rej } = pending.get(m.id);
    pending.delete(m.id);
    m.error ? rej(new Error(m.error.message)) : res(m.result);
  } else if (m.method === "Runtime.exceptionThrown") {
    errors.push(m.params.exceptionDetails.text);
  } else if (m.method === "Log.entryAdded" && m.params.entry.level === "error") {
    errors.push(m.params.entry.text + " " + (m.params.entry.url || ""));
  }
});
const send = (method, params = {}) =>
  new Promise((res, rej) => {
    pending.set(++id, { res, rej });
    ws.send(JSON.stringify({ id, method, params }));
  });
const evaluate = async (expression) =>
  (await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true })).result.value;

await send("Page.enable");
await send("Runtime.enable");
await send("Log.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 960, height: 600, deviceScaleFactor: 2, mobile: false });
await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: "dark" }] });
// the app's own saved preferences (theme toggle, language menu)
await send("Page.addScriptToEvaluateOnNewDocument", {
  source: `try{localStorage.setItem('lw-theme','${THEME}');localStorage.setItem('lw-lang','en')}catch(e){}`,
});

const waitFor = async (expr, ms = 10000) => {
  for (let t = 0; t < ms; t += 150) {
    if (await evaluate(expr)) return true;
    await sleep(150);
  }
  throw new Error("timeout: " + expr);
};

await send("Page.navigate", { url: BASE });
await waitFor("!!document.getElementById('username')");
await sleep(1200);
writeFileSync(join(out, `login-${THEME}.png`), Buffer.from((await send("Page.captureScreenshot", { format: "png" })).data, "base64"));
await evaluate(`(() => {
  const set = (el, v) => { el.value = v; el.dispatchEvent(new Event('input', {bubbles: true})); };
  set(document.getElementById('username'), 'admin');
  set(document.getElementById('password'), ${JSON.stringify(pw)});
  document.getElementById('loginform').requestSubmit();
})()`);
await waitFor("!document.getElementById('shell').hidden");

for (const h of hashes.length ? hashes : ["#/overview"]) {
  await send("Page.navigate", { url: BASE + h });
  await sleep(2200);
  const name = (h.replace(/^#\/?/, "").replace(/[^A-Za-z0-9-]+/g, "_") || "home") + "-" + THEME;
  const shot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
  writeFileSync(join(out, `${name}.png`), Buffer.from(shot.data, "base64"));
  console.log("shot", name);
}
console.log("console errors:", errors.length, errors.slice(0, 6).join(" | "));
ws.close();
chrome.kill();
