#!/usr/bin/env node
// Tiny static server for dist/ that mimics the parts of Cloudflare Pages that matter for
// review: _headers (incl. CSP), _redirects (static rules), pretty URLs and the 404 page.
// Dev/review tool only — not part of the site build.
//
//   node design/tools/serve-dist.mjs [--port 4400] [--dir dist] [--gzip] [--quiet]
//        [--headers <file>]   (use this _headers file instead of <dir>/_headers, e.g. to try a stricter CSP)
//
// Cloudflare behaviour emulated (https://developers.cloudflare.com/pages/configuration/):
//   - _headers: unindented line = URL pattern (`*` splat, `:name` placeholder); indented
//     `Name: value` lines below it. All matching rules apply; a header set by several rules
//     is joined with ", ". `! Name` detaches a header set by an earlier rule.
//   - _redirects: `from to [status]` static rules (splat `*` -> :splat supported).
//   - Pretty URLs ("file" build format): /about -> about.html, /about/ -> about/index.html,
//     /about.html -> 308 /about, /index.html -> 308 /, /x/index -> 308 /x/.
//   - Missing asset -> nearest 404.html with status 404 (top-level only here).
import { createServer } from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import { join, resolve, extname, normalize, sep } from "node:path";
import { gzipSync } from "node:zlib";

const args = process.argv.slice(2);
const opt = (n, d) => {
  const i = args.indexOf(`--${n}`);
  if (i === -1) return d;
  const v = args[i + 1];
  return v === undefined || v.startsWith("--") ? true : v;
};
const port = Number(opt("port", 4400));
const root = resolve(opt("dir", "dist"));
const useGzip = Boolean(opt("gzip", false));
const quiet = Boolean(opt("quiet", false));

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".webmanifest": "application/manifest+json",
  ".xml": "application/xml",
  ".txt": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".mp4": "video/mp4",
};
const COMPRESSIBLE = /^(text\/|application\/(json|xml|manifest\+json)|image\/svg)/;

// ---------- _headers ----------
function patternToRegex(pat) {
  // strip scheme/host patterns (we only serve one host)
  let p = pat.replace(/^https?:\/\/[^/]+/, "");
  let re = "";
  for (let i = 0; i < p.length; i++) {
    const c = p[i];
    if (c === "*") re += "(?<splat>.*)";
    else if (c === ":" && /[A-Za-z]/.test(p[i + 1] ?? "")) {
      let name = "";
      while (/[A-Za-z0-9_]/.test(p[i + 1] ?? "")) name += p[++i];
      re += `(?<${name}>[^/]+)`;
    } else re += c.replace(/[.+?^${}()|[\]\\]/g, "\\$&");
  }
  return new RegExp(`^${re}$`);
}

function parseHeaders(file) {
  const rules = [];
  if (!existsSync(file)) return rules;
  let cur = null;
  for (const raw of readFileSync(file, "utf8").split(/\r?\n/)) {
    if (!raw.trim() || raw.trim().startsWith("#")) continue;
    if (!/^\s/.test(raw)) {
      cur = { pattern: raw.trim(), re: patternToRegex(raw.trim()), set: [], detach: [] };
      rules.push(cur);
      continue;
    }
    if (!cur) continue;
    const line = raw.trim();
    if (line.startsWith("!")) {
      cur.detach.push(line.slice(1).trim().toLowerCase());
      continue;
    }
    const idx = line.indexOf(":");
    if (idx < 1) {
      console.warn(`[serve-dist] _headers: ignored malformed line: ${line}`);
      continue;
    }
    cur.set.push([line.slice(0, idx).trim(), line.slice(idx + 1).trim()]);
  }
  return rules;
}

function headersFor(pathname, rules) {
  const out = new Map(); // lower-name -> [Name, value]
  for (const r of rules) {
    const m = r.re.exec(pathname);
    if (!m) continue;
    for (const d of r.detach) out.delete(d);
    for (const [name, value] of r.set) {
      const v = value.replace(/:([A-Za-z_]\w*)/g, (s, n) =>
        m.groups && n in m.groups ? m.groups[n] : s,
      );
      const k = name.toLowerCase();
      if (out.has(k)) out.set(k, [name, `${out.get(k)[1]}, ${v}`]);
      else out.set(k, [name, v]);
    }
  }
  return [...out.values()];
}

// ---------- _redirects ----------
function parseRedirects(file) {
  const rules = [];
  if (!existsSync(file)) return rules;
  for (const raw of readFileSync(file, "utf8").split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const [from, to, status = "302"] = line.split(/\s+/);
    rules.push({ from, to, status: Number(status), re: patternToRegex(from) });
  }
  return rules;
}

const headersFile = opt("headers", null);
const headerRules = parseHeaders(
  typeof headersFile === "string" ? resolve(headersFile) : join(root, "_headers"),
);
const redirectRules = parseRedirects(join(root, "_redirects"));

// ---------- file resolution (Cloudflare "pretty URLs") ----------
function safeJoin(p) {
  const full = normalize(join(root, p));
  if (full !== root && !full.startsWith(root + sep)) return null;
  return full;
}
const isFile = (p) => p && existsSync(p) && statSync(p).isFile();

/** @returns {{file?: string, redirect?: string, status?: number}} */
function resolvePath(pathname) {
  // Hidden config files are never served by Cloudflare Pages.
  if (/^\/_(headers|redirects|routes\.json|worker\.js)$/.test(pathname)) return {};
  if (pathname.endsWith("/index.html"))
    return { redirect: pathname.slice(0, -"index.html".length) };
  if (pathname.endsWith("/index")) return { redirect: pathname.slice(0, -"index".length) };
  if (pathname.endsWith(".html")) {
    const f = safeJoin(pathname);
    if (isFile(f)) return { redirect: pathname.slice(0, -".html".length) };
  }
  if (pathname.endsWith("/")) {
    const idx = safeJoin(pathname + "index.html");
    if (isFile(idx)) return { file: idx };
    const asFile = safeJoin(pathname.slice(0, -1) + ".html");
    if (pathname !== "/" && isFile(asFile)) return { redirect: pathname.slice(0, -1) };
    return {};
  }
  const direct = safeJoin(pathname);
  if (isFile(direct)) return { file: direct };
  const html = safeJoin(pathname + ".html");
  if (isFile(html)) return { file: html };
  const dirIdx = safeJoin(pathname + "/index.html");
  if (isFile(dirIdx)) return { redirect: pathname + "/" };
  return {};
}

const server = createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  let pathname;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch {
    res.writeHead(400).end("bad request");
    return;
  }
  const send = (status, headers, body) => {
    const extra = headersFor(url.pathname, headerRules);
    for (const [k, v] of extra) headers[k] = v;
    res.writeHead(status, headers);
    res.end(req.method === "HEAD" ? undefined : body);
    if (!quiet) console.log(`${status} ${req.method} ${url.pathname}${url.search}`);
  };

  for (const r of redirectRules) {
    const m = r.re.exec(url.pathname);
    if (!m) continue;
    const to = r.to.replace(":splat", m.groups?.splat ?? "");
    if (r.status === 200) {
      pathname = to;
      break;
    }
    return send(r.status, { Location: to + url.search }, "");
  }

  const hit = resolvePath(pathname);
  if (hit.redirect) return send(308, { Location: hit.redirect + url.search }, "");
  let status = 200;
  let file = hit.file;
  if (!file) {
    status = 404;
    file = isFile(join(root, "404.html")) ? join(root, "404.html") : null;
    if (!file) return send(404, { "Content-Type": "text/plain" }, "Not found");
  }
  const type = TYPES[extname(file).toLowerCase()] || "application/octet-stream";
  let body = readFileSync(file);
  const headers = { "Content-Type": type, "Cache-Control": "public, max-age=0, must-revalidate" };
  if (useGzip && COMPRESSIBLE.test(type) && /\bgzip\b/.test(req.headers["accept-encoding"] || "")) {
    body = gzipSync(body);
    headers["Content-Encoding"] = "gzip";
    headers["Vary"] = "Accept-Encoding";
  }
  headers["Content-Length"] = body.length;
  send(status, headers, body);
});

server.listen(port, "127.0.0.1", () => {
  console.log(
    `[serve-dist] ${root} on http://127.0.0.1:${port}/ (${headerRules.length} header rules, ${redirectRules.length} redirects)`,
  );
});
