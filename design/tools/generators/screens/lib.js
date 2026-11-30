/* WaryMind mock-dashboard helpers (classic script, offline render only — never shipped).
 *
 *   <script src="lib.js"></script>
 *   <script> WM.ready(() => { WM.lineChart("#events", {...}); }); </script>
 *
 * Boot order: DOMContentLoaded -> icons -> document.fonts.ready -> WM.ready() callbacks
 * (containers are measured AFTER fonts load) -> icons again (for markup the callbacks made)
 * -> window.__screenReady = true. render.mjs waits for that flag.
 *
 * Icons: <i class="ic" data-i="server"></i> becomes an inline lucide SVG. The icon data is
 * injected by render.mjs as window.__ICONS (read from node_modules/@lucide/astro), so any
 * lucide name (or legacy alias) works; unknown names are reported and fail the render.
 *
 * Deterministic: use WM.rng(seed) / WM.series(...); never Math.random() or Date.now().
 */
(function () {
  "use strict";
  const NS = "http://www.w3.org/2000/svg";
  const WM = (window.WM = {});
  const readyFns = [];
  const missing = new Set();
  let uid = 0;

  const r2 = (n) => Math.round(n * 100) / 100;
  const $ = (t) => (typeof t === "string" ? document.querySelector(t) : t);

  function svgEl(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    if (attrs) for (const k in attrs) if (attrs[k] != null) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  WM.svgEl = svgEl;

  /* ---------------- deterministic randomness ---------------- */
  // mulberry32
  WM.rng = function (seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  /**
   * WM.series(n, base, opts) -> number[]
   *   base(i, t) gives the underlying shape (t = i / (n-1)); noise is added on top.
   *   opts: { seed=1, noise=0.12 (relative), smooth=0.35 (0..1 EMA), spikes:[[i, factor],..],
   *           min=0, round=true }
   */
  WM.series = function (n, base, opts) {
    const o = Object.assign({ seed: 1, noise: 0.12, smooth: 0.35, spikes: [], min: 0, round: true }, opts);
    const rnd = WM.rng(o.seed);
    const out = [];
    let ema = 0;
    for (let i = 0; i < n; i++) {
      const b = base(i, n > 1 ? i / (n - 1) : 0);
      const z = rnd() - 0.5 + (rnd() - 0.5) * 0.6;
      ema = i === 0 ? z : ema * o.smooth + z * (1 - o.smooth);
      let v = b * (1 + ema * o.noise * 2);
      for (const [si, f] of o.spikes) if (si === i) v *= f;
      v = Math.max(o.min, v);
      out.push(o.round ? Math.round(v) : v);
    }
    return out;
  };

  /** Smooth bell bump, handy for base shapes: WM.bump(t, centre, width) in 0..1 */
  WM.bump = (t, c, w) => Math.exp(-((t - c) * (t - c)) / (2 * w * w));

  /** Monotone cubic (Fritsch–Carlson) path through [[x,y],...] — no overshoot. */
  WM.smooth = function (pts) {
    const n = pts.length;
    if (n === 0) return "";
    if (n === 1) return `M${r2(pts[0][0])},${r2(pts[0][1])}`;
    const dx = [],
      m = [],
      t = [];
    for (let i = 0; i < n - 1; i++) {
      dx[i] = pts[i + 1][0] - pts[i][0];
      m[i] = (pts[i + 1][1] - pts[i][1]) / dx[i];
    }
    t[0] = m[0];
    t[n - 1] = m[n - 2];
    for (let i = 1; i < n - 1; i++) {
      if (m[i - 1] * m[i] <= 0) t[i] = 0;
      else {
        const w1 = 2 * dx[i] + dx[i - 1],
          w2 = dx[i] + 2 * dx[i - 1];
        t[i] = (w1 + w2) / (w1 / m[i - 1] + w2 / m[i]);
      }
    }
    let d = `M${r2(pts[0][0])},${r2(pts[0][1])}`;
    for (let i = 0; i < n - 1; i++) {
      const h = dx[i] / 3;
      d +=
        `C${r2(pts[i][0] + h)},${r2(pts[i][1] + t[i] * h)} ` +
        `${r2(pts[i + 1][0] - h)},${r2(pts[i + 1][1] - t[i + 1] * h)} ` +
        `${r2(pts[i + 1][0])},${r2(pts[i + 1][1])}`;
    }
    return d;
  };

  /* ---------------- icons ---------------- */
  WM.iconSvg = function (name, cls) {
    const data = (window.__ICONS || {})[name];
    const s = svgEl("svg", {
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
      class: cls || "ic",
      "data-icon": name,
    });
    if (!data) {
      missing.add(name);
      return s;
    }
    for (const [tag, attrs] of data) svgEl(tag, attrs, s);
    return s;
  };
  WM.hydrateIcons = function (root) {
    (root || document).querySelectorAll("i[data-i]").forEach((el) => {
      const s = WM.iconSvg(el.getAttribute("data-i"), el.className || "ic");
      if (el.getAttribute("style")) s.setAttribute("style", el.getAttribute("style"));
      el.replaceWith(s);
    });
  };

  /* ---------------- charts ---------------- */
  function measure(el) {
    const r = el.getBoundingClientRect();
    return { W: Math.round(r.width), H: Math.round(r.height) };
  }
  function freshSvg(el, W, H) {
    el.querySelectorAll(":scope > svg, :scope > .ch-tip").forEach((n) => n.remove());
    return svgEl("svg", { viewBox: `0 0 ${W} ${H}`, width: W, height: H, class: "wm-chart" }, el);
  }
  function gradient(defs, color, top, bottom) {
    const id = `wmg${++uid}`;
    const g = svgEl("linearGradient", { id, x1: "0", y1: "0", x2: "0", y2: "1" }, defs);
    svgEl("stop", { offset: "0", style: `stop-color:${color};stop-opacity:${top}` }, g);
    svgEl("stop", { offset: "1", style: `stop-color:${color};stop-opacity:${bottom}` }, g);
    return `url(#${id})`;
  }

  /**
   * WM.lineChart(target, opts) — area/line chart with gridlines, axes, legend-free.
   *  target: selector or element with a size (e.g. <div class="chart">).
   *  opts: {
   *    labels: string[]           x label per point (length = values length)
   *    xTicks: number[]           point indices that get an x label
   *    yMax: number, yTicks: number[], yFormat: v => string (default: 1.2k style)
   *    series: [{ values, color = "var(--acc)", area = false, areaTop = .30, width = 1.75,
   *               dash = null ("3 3"), opacity = 1, glow = false }]
   *    marker: { index, title, rows: [[label, value, color?], ...], series = 0,
   *              side = "right" | "left" (tooltip side; flips if it would leave the plot) }
   *    band: { from, to, color }  shaded x range (e.g. an incident window), optional
   *    pad: { l = 34, r = 6, t = 6, b = 20 }
   *  }
   */
  WM.lineChart = function (target, o) {
    const el = $(target);
    const { W, H } = measure(el);
    const pad = Object.assign({ l: 34, r: 6, t: 6, b: 20 }, o.pad);
    const svg = freshSvg(el, W, H);
    const defs = svgEl("defs", null, svg);
    const n = o.series[0].values.length;
    const yMax = o.yMax;
    const fmt = o.yFormat || ((v) => (v >= 1000 ? `${r2(v / 1000)}k` : `${v}`));
    const X = (i) => pad.l + (i * (W - pad.l - pad.r)) / (n - 1);
    const Y = (v) => pad.t + (1 - v / yMax) * (H - pad.t - pad.b);
    const base = H - pad.b;

    if (o.band) {
      svgEl(
        "rect",
        {
          x: r2(X(o.band.from)),
          y: pad.t,
          width: r2(X(o.band.to) - X(o.band.from)),
          height: base - pad.t,
          rx: 3,
          style: `fill:${o.band.color || "rgb(var(--glow-rgb) / .045)"}`,
        },
        svg,
      );
    }
    // grid + y ticks
    for (const v of o.yTicks || []) {
      const y = Math.round(Y(v)) + 0.5;
      svgEl("line", { x1: pad.l, x2: W - pad.r, y1: y, y2: y, class: v === 0 ? "ch-base" : "ch-grid" }, svg);
      const t = svgEl("text", { x: pad.l - 8, y: y + 3.4, "text-anchor": "end", class: "ch-tick" }, svg);
      t.textContent = fmt(v);
    }
    // x ticks
    for (const i of o.xTicks || []) {
      const anchor = i === 0 && pad.l < 14 ? "start" : i === n - 1 ? "end" : "middle";
      const t = svgEl("text", { x: r2(X(i)), y: H - 4, "text-anchor": anchor, class: "ch-tick" }, svg);
      t.textContent = o.labels[i];
    }
    // series (draw in reverse so series[0] is on top)
    [...o.series].reverse().forEach((s) => {
      const color = s.color || "var(--acc)";
      const pts = s.values.map((v, i) => [X(i), Y(v)]);
      const d = WM.smooth(pts);
      if (s.area) {
        const fill = gradient(defs, color, s.areaTop ?? 0.3, s.areaBottom ?? 0);
        svgEl("path", { d: `${d}L${r2(X(n - 1))},${base}L${r2(X(0))},${base}Z`, style: `fill:${fill}` }, svg);
      }
      const p = svgEl(
        "path",
        {
          d,
          class: "ch-line",
          style:
            `stroke:${color};stroke-width:${s.width || 1.75};opacity:${s.opacity ?? 1};` +
            (s.dash ? `stroke-dasharray:${s.dash};` : "") +
            (s.glow ? `filter:drop-shadow(0 0 4px ${s.glowColor || "rgb(var(--acc-rgb) / .55)"});` : ""),
        },
        svg,
      );
      return p;
    });
    // hover marker + tooltip
    if (o.marker) {
      const m = o.marker;
      const s = o.series[m.series || 0];
      const x = Math.round(X(m.index)) + 0.5;
      const y = Y(s.values[m.index]);
      svgEl("line", { x1: x, x2: x, y1: pad.t, y2: base, class: "ch-cross" }, svg);
      o.series.forEach((ss, k) => {
        if (k === (m.series || 0)) return;
        svgEl("circle", { cx: x, cy: r2(Y(ss.values[m.index])), r: 2.6, style: `fill:${ss.color};stroke:var(--card);stroke-width:1.5` }, svg);
      });
      svgEl("circle", { cx: x, cy: r2(y), r: 7.5, style: `fill:${s.color || "var(--acc)"};opacity:.18` }, svg);
      svgEl("circle", { cx: x, cy: r2(y), r: 3.6, style: `fill:var(--page);stroke:${s.color || "var(--acc)"};stroke-width:2` }, svg);
      const tip = document.createElement("div");
      tip.className = "ch-tip";
      tip.innerHTML =
        `<div class="ch-tip-title">${m.title}</div>` +
        m.rows.map((r) => `<div class="ch-tip-row" style="--c:${r[2] || "var(--acc)"}">${r[0]}<b>${r[1]}</b></div>`).join("");
      el.appendChild(tip);
      const tw = tip.offsetWidth,
        th = tip.offsetHeight;
      let left = m.side === "left" ? x - 12 - tw : x + 12;
      if (left + tw > W - 2) left = x - 12 - tw;
      if (left < pad.l + 2) left = x + 12;
      let top = Math.min(Math.max(pad.t, y - th / 2 - 14), base - th - 4);
      tip.style.left = `${Math.round(left)}px`;
      tip.style.top = `${Math.round(top)}px`;
    }
    return svg;
  };

  /**
   * WM.spark(target, values, opts) — tiny line(+area) with an end dot, no axes.
   *  opts: { color = "var(--acc)", area = true, areaTop = .28, width = 1.5, dot = true, min, max }
   */
  WM.spark = function (target, values, o) {
    o = Object.assign({ color: "var(--acc)", area: true, areaTop: 0.28, width: 1.5, dot: true }, o);
    const el = $(target);
    const { W, H } = measure(el);
    const svg = freshSvg(el, W, H);
    const defs = svgEl("defs", null, svg);
    const lo = o.min ?? Math.min(...values),
      hi = o.max ?? Math.max(...values);
    const padY = 3;
    const X = (i) => 1 + (i * (W - 5)) / (values.length - 1);
    const Y = (v) => padY + (1 - (v - lo) / (hi - lo || 1)) * (H - padY * 2);
    const pts = values.map((v, i) => [X(i), Y(v)]);
    const d = WM.smooth(pts);
    if (o.area) {
      const fill = gradient(defs, o.color, o.areaTop, 0);
      svgEl("path", { d: `${d}L${r2(X(values.length - 1))},${H}L${r2(X(0))},${H}Z`, style: `fill:${fill}` }, svg);
    }
    svgEl("path", { d, class: "ch-line", style: `stroke:${o.color};stroke-width:${o.width}` }, svg);
    if (o.dot) {
      const [lx, ly] = pts[pts.length - 1];
      svgEl("circle", { cx: r2(lx), cy: r2(ly), r: 4.5, style: `fill:${o.color};opacity:.2` }, svg);
      svgEl("circle", { cx: r2(lx), cy: r2(ly), r: 2, style: `fill:${o.color}` }, svg);
    }
    return svg;
  };

  /**
   * WM.bars(target, values, opts) — vertical mini bars (histogram / per-day counts).
   *  opts: { color = "rgb(var(--plat-rgb) / .28)", hiColor = "var(--acc)", highlight = [indices],
   *          gap = 2, radius = 1.5, max, labels: string[] (drawn under bars), labelEvery = 1, padB }
   */
  WM.bars = function (target, values, o) {
    o = Object.assign({ color: "rgb(var(--plat-rgb) / .26)", hiColor: "var(--acc)", highlight: [], gap: 2, radius: 1.5 }, o);
    const el = $(target);
    const { W, H } = measure(el);
    const svg = freshSvg(el, W, H);
    const padB = o.labels ? (o.padB ?? 14) : 0;
    const max = o.max ?? Math.max(...values);
    const n = values.length;
    const bw = (W - o.gap * (n - 1)) / n;
    values.forEach((v, i) => {
      const h = Math.max(1.5, (v / max) * (H - padB));
      const x = i * (bw + o.gap);
      svgEl(
        "rect",
        {
          x: r2(x),
          y: r2(H - padB - h),
          width: r2(bw),
          height: r2(h),
          rx: o.radius,
          style: `fill:${o.highlight.includes(i) ? o.hiColor : o.color}`,
        },
        svg,
      );
      if (o.labels && i % (o.labelEvery || 1) === 0) {
        const t = svgEl("text", { x: r2(x + bw / 2), y: H - 2, "text-anchor": "middle", class: "ch-tick" }, svg);
        t.textContent = o.labels[i];
      }
    });
    return svg;
  };

  /**
   * WM.ring(target, segments, opts) — ring gauge / donut.
   *  segments: [{ v: 0..1 share, color }]  (one segment = gauge)
   *  opts: { width = 8, track = "rgb(255 255 255 / .06)", gapDeg = 0, start = -90 (deg),
   *          glow = false }
   *  Put a .ring-center overlay inside the target for the label.
   */
  WM.ring = function (target, segs, o) {
    o = Object.assign({ width: 8, track: "rgb(255 255 255 / .06)", gapDeg: 0, start: -90, glow: false }, o);
    const el = $(target);
    const { W, H } = measure(el);
    el.querySelectorAll(":scope > svg").forEach((n) => n.remove());
    const svg = svgEl("svg", { viewBox: `0 0 ${W} ${H}`, width: W, height: H, class: "wm-chart" });
    el.prepend(svg);
    const cx = W / 2,
      cy = H / 2,
      R = Math.min(W, H) / 2 - o.width / 2 - 1;
    const C = 2 * Math.PI * R;
    svgEl("circle", { cx, cy, r: R, style: `fill:none;stroke:${o.track};stroke-width:${o.width}` }, svg);
    let acc = 0;
    for (const s of segs) {
      const gap = (o.gapDeg / 360) * C;
      const len = Math.max(0, s.v * C - (segs.length > 1 ? gap : 0));
      svgEl(
        "circle",
        {
          cx,
          cy,
          r: R,
          transform: `rotate(${o.start + acc * 360} ${cx} ${cy})`,
          style:
            `fill:none;stroke:${s.color};stroke-width:${o.width};stroke-linecap:${segs.length > 1 ? "butt" : "round"};` +
            `stroke-dasharray:${r2(len)} ${r2(C)};` +
            (o.glow ? `filter:drop-shadow(0 0 5px ${o.glowColor || "rgb(var(--acc-rgb) / .5)"});` : ""),
        },
        svg,
      );
      acc += s.v;
    }
    return svg;
  };

  /* ---------------- boot ---------------- */
  WM.ready = (fn) => readyFns.push(fn);

  async function boot() {
    try {
      WM.hydrateIcons();
      await document.fonts.ready;
      for (const fn of readyFns) await fn();
      WM.hydrateIcons();
    } catch (e) {
      window.__screenError = String((e && e.stack) || e);
      console.error(e);
    }
    window.__missingIcons = [...missing];
    window.__screenReady = true;
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
