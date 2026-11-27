// Shared Playwright loader for the design/QA scripts (no project dependency on Playwright).
// Resolution order:
//   1. $PLAYWRIGHT_PATH            (path to a `playwright` package directory)
//   2. `playwright` from this project's node_modules (if someone installs it)
//   3. global npm root: <npm root -g>/playwright
//   4. global npm root: <npm root -g>/@playwright/mcp/node_modules/playwright
// Browsers must already be installed for that Playwright (`npx playwright install chromium`).
import { createRequire } from "node:module";
import { execSync } from "node:child_process";
import { join } from "node:path";

const require = createRequire(import.meta.url);

function globalRoot() {
  try {
    return execSync("npm root -g", {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    return "";
  }
}

function load() {
  const candidates = [process.env.PLAYWRIGHT_PATH, "playwright"];
  const root = globalRoot();
  if (root) {
    candidates.push(
      join(root, "playwright"),
      join(root, "@playwright", "mcp", "node_modules", "playwright"),
    );
  }
  for (const c of candidates) {
    if (!c) continue;
    try {
      return { pw: require(c), from: c };
    } catch {
      /* try next */
    }
  }
  console.error(
    "Playwright not found. Set PLAYWRIGHT_PATH to a playwright package directory, or run `npm i -g playwright`.",
  );
  process.exit(1);
}

const { pw, from } = load();
export const playwright = pw;
export const chromium = pw.chromium;
export const playwrightFrom = from;
