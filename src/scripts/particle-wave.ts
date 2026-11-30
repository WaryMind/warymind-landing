/**
 * ParticleWave — dotted perspective heightfield on a plain 2D canvas.
 *
 *   <canvas data-particle-wave="hero | why | footer">
 *
 * Every such canvas on the page gets one renderer; a single shared rAF loop
 * drives the ones that are on screen.
 *
 * Model
 *   - A regular world-space grid on the XZ plane (rows at constant depth Z,
 *     spaced geometrically), displaced by a heightfield: static features
 *     (ridges, rings, bumps) plus 2–3 travelling sines.
 *   - Pinhole camera looking along +Z with no pitch, so a point's screen x is
 *     static and only its y moves; a final 2D roll tilts the whole scene.
 *     Per frame a point costs a handful of multiply-adds — the sines use angle
 *     addition on precomputed sin/cos, so there is no trig in the hot loop.
 *   - Features can be "emissive": a static glow band along their crest, which
 *     is what draws the bright platinum ridge lines. Everything else is lit by
 *     height and by a floating-horizon "graze" term (points sitting on the
 *     current silhouette light up, back faces are hidden).
 *   - Dots are drawn additively ("lighter"), batched by colour bucket: one
 *     fillStyle + one path + one fill() per bucket (two palettes × N levels);
 *     the brightest points get a soft sprite halo. The footer variant strokes
 *     every row as a fine fibre instead.
 *
 * Motion is a seamless loop (every frequency is an integer number of cycles per
 * LOOP seconds). Pauses offscreen (IntersectionObserver) and in hidden tabs;
 * prefers-reduced-motion renders one static frame and never animates.
 *
 * Drawing is capped at ~60 fps (~30 on coarse pointers): the surface moves well
 * under 1 px per frame, so faster panels only burned CPU.
 *
 * Debug (dev server or `astro build --mode perf` builds only — folded away in a
 * normal production build): `?pwdebug` exposes timings on `window.__pw`;
 * `?pwdebug&pwt=<s>` freezes time for screenshot comparisons.
 */

type Variant = "hero" | "why" | "footer";
type RGB = readonly [number, number, number];

/** travelling sine: a·sin(kx·X + kz·Z + p − 2π·n·t/LOOP) */
interface Wave {
  a: number;
  kx: number;
  kz: number;
  n: number;
  p: number;
}

/** emissive glow band carried by a feature (static, follows its crest) */
interface Emissive {
  /** strength 0..1 */
  e?: number;
  /** band width as a multiple of the feature's cross-section width */
  ew?: number;
}

/** gaussian ridge along a line through (x, z) at angle `ang` (rad, in XZ) */
interface Ridge extends Emissive {
  x: number;
  z: number;
  ang: number;
  /** cross-section half-width in front of (nearer than) the crest line */
  w: number;
  /** cross-section half-width behind the crest line */
  wb: number;
  a: number;
  /** amplitude ramps 0→1 over s0..s1 and 1→0 over s2..s3 (along-line coordinate) */
  s0: number;
  s1: number;
  s2: number;
  s3: number;
  /** fraction of the crest height kept behind it (0 = ridge, 1 = escarpment) */
  plateau?: number;
  /** amplitude grows as exp(grow·along): a crest that swells towards one end */
  grow?: number;
}

/** circular ridge (a ripple) around (x, z), limited to an arc around `dir` */
interface Ring extends Emissive {
  x: number;
  z: number;
  r: number;
  /** cross-section half-width inside / outside the circle */
  w: number;
  wb: number;
  a: number;
  /** arc centre (rad; π/2 = straight away from the camera) and gaussian half-span */
  dir: number;
  span: number;
  /** centre and half-span of the emissive band along the arc (default `dir` / `span`) */
  edir?: number;
  espan?: number;
  /** wide, faint spill of the glow onto the surface behind the crest: [strength, width] */
  spill?: readonly [number, number];
}

/** gaussian bump, optionally rotated by `ang` (rad) in XZ */
interface Bump extends Emissive {
  x: number;
  z: number;
  rx: number;
  rz: number;
  a: number;
  ang?: number;
}

/** soft additive glow ellipse, in design-box px */
interface Glow {
  x: number;
  y: number;
  rx: number;
  ry: number;
  rot: number;
  a: number;
  rgb: RGB;
  /** slow alpha breathing amplitude (fraction) */
  pulse?: number;
}

/** [t (0..1), r, g, b, alpha] */
type Stop = readonly [number, number, number, number, number];

interface Preset {
  /** design box (CSS px) the scene is authored in, mapped into the canvas */
  box: readonly [number, number];
  /** where the design box sits when its aspect differs from the canvas (0..1, 0..1) */
  anchor: readonly [number, number];
  fit: "contain" | "cover";
  /** never scale the design box below this fraction of the canvas height */
  minHeightFill: number;
  /** camera: focal length & principal point in box px, eye height in world units */
  F: number;
  cx: number;
  cy: number;
  camY: number;
  /** screen roll around the principal point (rad; negative lifts the right side) */
  roll: number;
  zNear: number;
  zFar: number;
  /** world grid spacing across; rows are spaced geometrically: z(r+1) = z(r)·(1 + dzq) */
  dx: number;
  dzq: number;
  maxPoints: number;
  /** dot size (box px at Z = 1), clamped to [sizeMin, sizeMax] CSS px */
  size: number;
  sizeMin: number;
  sizeMax: number;
  ridges: readonly Ridge[];
  rings: readonly Ring[];
  bumps: readonly Bump[];
  waves: readonly Wave[];
  /** slow "breathing" of the static relief (fraction) */
  breathe: number;
  occlude: boolean;
  /** intensity = fog · fades · (base + heightGain·h/heightRef + graze·g² + emis·e) */
  base: number;
  heightGain: number;
  heightRef: number;
  graze: number;
  /** thickness of the lit crest band, in flat-row spacings */
  grazeW: number;
  emis: number;
  /** dots on an emissive band grow by up to this fraction */
  emisSize: number;
  /** points whose emissive weight exceeds this use `palette`, the rest `surface` */
  litAt: number;
  /** depth fog exponent (bigger → far rows fade faster) */
  fogPow: number;
  /** dimming of the nearest rows: strength and depth range (0..1 of zNear..zFar) */
  nearDim: number;
  nearDepth: number;
  /** edge fades as fractions of the canvas: [left start, left end, right, top, bottom] */
  fade: readonly [number, number, number, number, number];
  /** fraction of points that twinkle, their extra intensity and size multiplier */
  sparkle: number;
  sparkleAmp: number;
  sparkleSize: number;
  /** points brighter than this get a soft round halo sprite (> 1 disables) */
  halo: number;
  haloScale: number;
  haloAlpha: number;
  /** glow stroked along the silhouette (or the farthest row): [lineWidth, alpha] per pass */
  rim: readonly (readonly [number, number])[];
  /** horizontal alpha ramp for the rim: [t, alpha] */
  rimRamp: readonly (readonly [number, number])[];
  rimRgb: RGB;
  /** glow / crest dots palette, and the palette for plain surface dots */
  palette: readonly Stop[];
  surface: readonly Stop[];
  /** global dot alpha multiplier (0 hides the dots, e.g. line-only meshes) */
  dotAlpha: number;
  /** stroke every row as a fine polyline: overall alpha (0 = off) */
  lines: number;
  /** row alpha = lines · (lineBase + (1 − lineBase)·depth^linePow) */
  lineBase: number;
  linePow: number;
  lineWidth: number;
  lineRgb: RGB;
  /** horizontal alpha ramp for the row lines: [t, alpha] */
  lineRamp: readonly (readonly [number, number])[];
  glows: readonly Glow[];
  /** pointer parallax in CSS px for the nearest row (0 = off) */
  parallax: number;
  /** time offset (s) so each variant starts on a good-looking phase */
  t0: number;
  /** occluded rim: ignore rows whose depth fog is below this (keeps the rim off
   *  fully fogged far rows that show no dots; default 0) */
  rimFogMin?: number;
}

const LOOP = 16; // seconds for one seamless motion loop
const TAU = Math.PI * 2;
const NB = 24; // intensity levels per palette
const MAX_HALOS = 420;
const HALO_LEVELS = 8; // halo alpha steps (one globalAlpha change per step)
const HORIZON_BIN = 2; // CSS px per floating-horizon bin

// Brand PLATINUM (no hue): lit crests are brushed metal, graphite → silver
// #9AA1AB → platinum #DFE3E9 → white specular. The dots are drawn additively,
// so these sit darker than a flat swatch and only the very top reaches white.
const PLATINUM: readonly Stop[] = [
  [0.0, 58, 66, 80, 0.0],
  [0.12, 78, 86, 100, 0.36],
  [0.3, 116, 124, 138, 0.62],
  [0.5, 160, 168, 180, 0.8],
  [0.7, 200, 207, 217, 0.9],
  [0.86, 226, 230, 236, 0.95],
  [1.0, 255, 255, 255, 1],
];

// emissive steel for the why arch: cool glow #C6D2E4 running up to white, so the
// arch separates from the neutral surface by tint and brightness
const STEEL: readonly Stop[] = [
  [0.0, 52, 62, 80, 0.0],
  [0.15, 84, 98, 122, 0.5],
  [0.4, 140, 156, 182, 0.82],
  [0.65, 190, 204, 226, 0.95],
  [0.85, 222, 230, 242, 1],
  [1.0, 250, 252, 255, 1],
];

// plain surface dots: dim graphite → cool slate → soft silver
const SURFACE: readonly Stop[] = [
  [0.0, 40, 46, 58, 0.0],
  [0.15, 58, 65, 78, 0.38],
  [0.35, 86, 94, 108, 0.58],
  [0.6, 124, 132, 146, 0.78],
  [0.8, 164, 172, 184, 0.92],
  [1.0, 208, 214, 224, 1],
];

// neutral graphite → silver surface (why card: the hill's fine dots), kept below
// the steel arch in brightness
const PALE: readonly Stop[] = [
  [0.0, 50, 54, 62, 0.0],
  [0.15, 72, 77, 86, 0.34],
  [0.35, 104, 110, 120, 0.52],
  [0.6, 146, 152, 162, 0.7],
  [0.8, 182, 188, 196, 0.82],
  [1.0, 218, 222, 228, 0.9],
];

const HALF_PI = Math.PI / 2;

const PRESETS: Record<Variant, Preset> = {
  hero: {
    box: [1024, 420],
    anchor: [1, 1],
    fit: "contain",
    // scale with the canvas height: 1:1 at the 1024 layout, and narrow (phone)
    // canvases crop the scene from the left instead of shrinking it
    minHeightFill: 1,
    F: 520,
    cx: 512,
    cy: 322,
    camY: 0.4,
    roll: -0.12,
    zNear: 1.05,
    zFar: 6.5,
    dx: 0.014,
    dzq: 0.02,
    maxPoints: 9000,
    size: 4.2,
    sizeMin: 0.75,
    sizeMax: 2.5,
    ridges: [
      // escarpment crest near eye level: rows compress into a dense, bright band;
      // `grow` swells it towards the right so the rise is concave like the mockup
      {
        x: 2.9,
        z: 3.0,
        ang: 0,
        w: 0.6,
        wb: 0.3,
        a: 0.3,
        plateau: 0.75,
        grow: 0.5,
        s0: -3.5,
        s1: -1.8,
        s2: 9,
        s3: 10,
        e: 1,
        ew: 1,
      },
    ],
    rings: [],
    bumps: [],
    waves: [
      { a: 0.035, kx: 2.1, kz: 1.3, n: 1, p: 0.4 },
      { a: 0.025, kx: -1.2, kz: 2.6, n: 2, p: 1.9 },
      { a: 0.018, kx: 3.6, kz: -0.9, n: -1, p: 4.1 },
    ],
    breathe: 0.05,
    occlude: true,
    base: 0.12,
    heightGain: 0.22,
    heightRef: 0.3,
    graze: 1,
    grazeW: 4,
    emis: 1.1,
    emisSize: 0.35,
    litAt: 0.12,
    fogPow: 0.9,
    nearDim: 0.6,
    nearDepth: 0.25,
    // the host (Hero.astro) masks the left ~45% and the top; only cull/soften here
    fade: [0.42, 0.6, 0, 0.25, 0.26],
    sparkle: 0.006,
    sparkleAmp: 0.45,
    sparkleSize: 1.8,
    halo: 0.74,
    haloScale: 4,
    haloAlpha: 0.42,
    rim: [
      [26, 0.025],
      [9, 0.04],
    ],
    rimRamp: [
      [0.4, 0],
      [0.62, 0.35],
      [1, 1],
    ],
    rimRgb: [198, 210, 228],
    palette: PLATINUM,
    surface: SURFACE,
    dotAlpha: 1,
    lines: 0,
    lineBase: 0,
    linePow: 1,
    lineWidth: 0.5,
    lineRgb: [184, 191, 201],
    lineRamp: [],
    // cool haze hugging the crest on the right
    glows: [
      { x: 905, y: 285, rx: 230, ry: 42, rot: -0.36, a: 0.05, rgb: [198, 210, 228], pulse: 0.12 },
    ],
    parallax: 10,
    t0: 2.5,
  },
  why: {
    box: [490, 200],
    // when the pane is narrower than the scene (stacked layout), keep the arch centred
    anchor: [0.3, 0.5],
    fit: "cover",
    minHeightFill: 1,
    F: 330,
    cx: 245,
    cy: 60,
    camY: 0.62,
    roll: 0,
    zNear: 1.25,
    zFar: 7,
    dx: 0.05,
    dzq: 0.022,
    maxPoints: 6400,
    size: 3.2,
    sizeMin: 0.65,
    sizeMax: 2.9,
    ridges: [],
    // the bright arch: the far half of a ripple centred just in front of the camera;
    // its glow is biased to the left leg and spills onto the swell behind it
    rings: [
      {
        x: 0.02,
        z: 1.3,
        r: 0.95,
        w: 0.12,
        wb: 0.16,
        a: 0.3,
        dir: HALF_PI,
        span: 0.45,
        edir: 2.0,
        espan: 1.7,
        e: 1,
        ew: 0.3,
        spill: [0.32, 0.45],
      },
    ],
    bumps: [
      // the big swell, stretched from far-right towards near-left
      { x: -0.7, z: 3.3, rx: 1.5, rz: 0.75, a: 0.88, ang: 0.6 },
      // far swell on the right (rises ~16-20px after the junction with the big swell)
      { x: 2.2, z: 5.5, rx: 1.6, rz: 0.9, a: 0.55 },
    ],
    waves: [
      { a: 0.022, kx: 2.4, kz: 1.1, n: 1, p: 0.3 },
      { a: 0.016, kx: -1.4, kz: 2.9, n: 2, p: 2.2 },
    ],
    breathe: 0.05,
    occlude: true,
    base: 0.5,
    heightGain: 0.25,
    heightRef: 0.8,
    graze: 0.35,
    grazeW: 2,
    emis: 0.55,
    emisSize: 1.2,
    litAt: 0.1,
    fogPow: 1.2,
    nearDim: 0.35,
    nearDepth: 0.15,
    fade: [0, 0.04, 0.22, 0.08, 0.05],
    sparkle: 0.01,
    sparkleAmp: 0.4,
    sparkleSize: 1.6,
    halo: 0.55,
    haloScale: 6,
    haloAlpha: 0.68,
    rim: [
      [14, 0.03],
      [4, 0.07],
      [1.2, 0.35],
    ],
    rimRamp: [
      [0, 0.55],
      [0.3, 0.9],
      [0.55, 0.45],
      [0.8, 0.1],
      [1, 0],
    ],
    rimRgb: [223, 227, 233],
    palette: STEEL,
    surface: PALE,
    dotAlpha: 1,
    lines: 0,
    lineBase: 0,
    linePow: 1,
    lineWidth: 0.5,
    lineRgb: [184, 191, 201],
    lineRamp: [],
    glows: [
      // soft cool plume behind the swell (upper left)
      { x: 112, y: 40, rx: 70, ry: 11, rot: -0.42, a: 0.2, rgb: [198, 210, 228], pulse: 0.12 },
      { x: 150, y: 30, rx: 40, ry: 7, rot: -0.2, a: 0.13, rgb: [223, 227, 233] },
      // faint streak on the far swell's crest (right)
      { x: 356, y: 64, rx: 46, ry: 6, rot: -0.12, a: 0.12, rgb: [198, 210, 228], pulse: 0.15 },
      // cool bloom under the arch crest
      { x: 250, y: 112, rx: 80, ry: 16, rot: 0.05, a: 0.07, rgb: [198, 210, 228] },
    ],
    parallax: 0,
    t0: 5,
    rimFogMin: 0.1,
  },
  footer: {
    box: [520, 220],
    anchor: [1, 1],
    fit: "contain",
    minHeightFill: 0.7,
    // near-orthographic ribbon: rows stack into fine, almost parallel fibres
    F: 1000,
    cx: 500,
    cy: -352.6,
    camY: 3,
    roll: 0,
    zNear: 4.1667,
    zFar: 5,
    dx: 0.04,
    dzq: 0.0024,
    maxPoints: 5000,
    size: 4,
    sizeMin: 0.5,
    sizeMax: 0.9,
    ridges: [
      // escarpment rising to the right, flattening into the crest near the edge
      {
        x: 0.1,
        z: 4.6,
        ang: -HALF_PI,
        w: 1.32,
        wb: 1,
        a: 0.533,
        plateau: 1,
        s0: -9,
        s1: -8,
        s2: 8,
        s3: 9,
      },
    ],
    rings: [],
    bumps: [],
    waves: [
      { a: 0.03, kx: 2.2, kz: 0.25, n: 1, p: 0.8 },
      { a: 0.018, kx: -3.4, kz: 0.4, n: 2, p: 3.0 },
    ],
    breathe: 0.04,
    occlude: false,
    base: 0.5,
    heightGain: 0.5,
    heightRef: 0.6,
    graze: 0,
    grazeW: 1,
    emis: 0,
    emisSize: 0,
    litAt: 2,
    fogPow: -0.6,
    nearDim: 0,
    nearDepth: 0,
    fade: [0.25, 0.5, 0, 0, 0],
    sparkle: 0,
    sparkleAmp: 0,
    sparkleSize: 1,
    halo: 2,
    haloScale: 0,
    haloAlpha: 0,
    // dimmer than before: mockup crest ≈ 40–80 lum, fibre body ≈ 15–30
    rim: [
      [16, 0.03],
      [6, 0.05],
      [2.2, 0.09],
      [1.1, 0.2],
    ],
    rimRamp: [
      [0, 0],
      [0.3, 0.35],
      [0.58, 1],
      [0.82, 0.75],
      [1, 0.45],
    ],
    rimRgb: [198, 210, 228],
    palette: PLATINUM,
    surface: PLATINUM,
    dotAlpha: 0,
    lines: 0.6,
    lineBase: 0.32,
    linePow: 1.4,
    lineWidth: 0.55,
    lineRgb: [140, 150, 166],
    lineRamp: [
      [0, 0],
      [0.25, 0.18],
      [0.5, 0.65],
      [0.75, 0.95],
      [1, 0.8],
    ],
    glows: [
      { x: 430, y: 168, rx: 140, ry: 34, rot: -0.28, a: 0.05, rgb: [198, 210, 228], pulse: 0.1 },
    ],
    parallax: 0,
    t0: 0,
  },
};

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (e0: number, e1: number, v: number) => {
  if (e1 === e0) return v < e0 ? 0 : 1;
  const t = clamp01((v - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};
const smoothQuick = (t: number) => {
  const v = t < 0 ? 0 : t > 1 ? 1 : t;
  return v * v * (3 - 2 * v);
};
const rgba = (c: RGB, a: number) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

function rampAt(stops: readonly Stop[], t: number): [number, number, number, number] {
  let lo = stops[0]!;
  let hi = stops[stops.length - 1]!;
  for (let i = 1; i < stops.length; i++) {
    const s = stops[i]!;
    if (t <= s[0]) {
      hi = s;
      lo = stops[i - 1]!;
      break;
    }
  }
  const k = hi[0] === lo[0] ? 0 : clamp01((t - lo[0]) / (hi[0] - lo[0]));
  return [
    lo[1] + (hi[1] - lo[1]) * k,
    lo[2] + (hi[2] - lo[2]) * k,
    lo[3] + (hi[3] - lo[3]) * k,
    lo[4] + (hi[4] - lo[4]) * k,
  ];
}

/** deterministic per-point hash in [0, 1) */
function hash2(i: number, j: number): number {
  let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** static relief at (x, z) → [height, emissive weight 0..1] */
function staticField(p: Preset, x: number, z: number): [number, number] {
  let h = 0;
  let e = 0;
  for (const r of p.ridges) {
    const ca = Math.cos(r.ang);
    const sa = Math.sin(r.ang);
    const rx = x - r.x;
    const rz = z - r.z;
    const along = rx * ca + rz * sa;
    const across = -rx * sa + rz * ca; // > 0 → behind the crest line
    let env = smooth(r.s0, r.s1, along) * (1 - smooth(r.s2, r.s3, along));
    if (r.grow) env *= Math.exp(r.grow * along);
    const wq = across > 0 ? r.wb : r.w;
    const g = Math.exp(-(across * across) / (wq * wq));
    if (across > 0) {
      const pl = r.plateau ?? 0;
      h += r.a * env * (pl + (1 - pl) * g);
    } else h += r.a * env * g;
    if (r.e) {
      const ew = wq * (r.ew ?? 1);
      e = Math.max(e, r.e * Math.min(1, env) * Math.exp(-(across * across) / (ew * ew)));
    }
  }
  for (const r of p.rings) {
    const dx = x - r.x;
    const dz = z - r.z;
    const d = Math.sqrt(dx * dx + dz * dz);
    let dth = Math.atan2(dz, dx) - r.dir;
    if (dth > Math.PI) dth -= TAU;
    else if (dth < -Math.PI) dth += TAU;
    const across = d - r.r;
    const wq = across > 0 ? r.wb : r.w;
    const env = Math.exp(-((dth / r.span) ** 2));
    h += r.a * env * Math.exp(-(across * across) / (wq * wq));
    if (r.e) {
      const ew = wq * (r.ew ?? 1);
      let dte = dth + r.dir - (r.edir ?? r.dir);
      if (dte > Math.PI) dte -= TAU;
      else if (dte < -Math.PI) dte += TAU;
      const envE = Math.exp(-((dte / (r.espan ?? r.span)) ** 2));
      let er = Math.exp(-(across * across) / (ew * ew));
      if (r.spill && across > 0)
        er = Math.max(er, r.spill[0] * Math.exp(-((across / r.spill[1]) ** 2)));
      e = Math.max(e, r.e * envE * er);
    }
  }
  for (const b of p.bumps) {
    const ca = Math.cos(b.ang ?? 0);
    const sa = Math.sin(b.ang ?? 0);
    const bx = x - b.x;
    const bz = z - b.z;
    const u = (bx * ca + bz * sa) / b.rx;
    const v = (-bx * sa + bz * ca) / b.rz;
    const g = Math.exp(-(u * u + v * v));
    h += b.a * g;
    if (b.e) {
      const k = 1 / (b.ew ?? 1);
      e = Math.max(e, b.e * Math.exp(-(u * u + v * v) * k * k));
    }
  }
  return [h, e];
}

function maxHeight(p: Preset): number {
  let hm = 0;
  for (const r of p.ridges) {
    let em = 1;
    if (r.grow) {
      em = 0;
      for (let j = 0; j <= 64; j++) {
        const al = r.s0 + ((r.s3 - r.s0) * j) / 64;
        em = Math.max(
          em,
          smooth(r.s0, r.s1, al) * (1 - smooth(r.s2, r.s3, al)) * Math.exp(r.grow * al),
        );
      }
    }
    hm += r.a * em;
  }
  for (const r of p.rings) hm += r.a;
  for (const b of p.bumps) hm += b.a;
  for (const w of p.waves) hm += Math.abs(w.a);
  return hm * (1 + p.breathe);
}

// ---------------------------------------------------------------------------
// debug / perf hooks (?pwdebug, ?pwt=<seconds> freezes time) — off in normal use
// ---------------------------------------------------------------------------
interface DebugStats {
  frames: Record<string, number>;
  ms: Record<string, number[]>;
  info: Record<string, unknown>;
  /** silhouette / top row, sampled every ~16 CSS px: [x, y] in canvas CSS px */
  sil: Record<string, [number, number][]>;
  freeze: number | null;
}
const DEBUG =
  (import.meta.env.DEV || import.meta.env.MODE === "perf") && /[?&]pwdebug\b/.test(location.search);
const debug: DebugStats | null = DEBUG
  ? { frames: {}, ms: {}, info: {}, sil: {}, freeze: null }
  : null;
if (debug) {
  const m = /[?&]pwt=([\d.]+)/.exec(location.search);
  const v = m ? Number(m[1]) : NaN;
  if (Number.isFinite(v)) debug.freeze = v; // "pwt=." etc. must not blank the canvas
  (window as unknown as { __pw: DebugStats }).__pw = debug;
}

// ---------------------------------------------------------------------------
// renderer
// ---------------------------------------------------------------------------
let haloSprite: HTMLCanvasElement | null = null;
function getHaloSprite(): HTMLCanvasElement {
  if (haloSprite) return haloSprite;
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d");
  if (g) {
    const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    // cool white bloom (platinum glow #C6D2E4); additive, so kept well below 1
    grd.addColorStop(0, "rgba(214,224,240,0.55)");
    grd.addColorStop(0.22, "rgba(198,210,228,0.24)");
    grd.addColorStop(0.55, "rgba(198,210,228,0.05)");
    grd.addColorStop(1, "rgba(198,210,228,0)");
    g.fillStyle = grd;
    g.fillRect(0, 0, 64, 64);
  }
  haloSprite = c;
  return c;
}

interface Layout {
  s: number;
  /** design box origin in canvas CSS px */
  bx: number;
  by: number;
  /** principal point / roll pivot in canvas px */
  pvx: number;
  pvy: number;
  cr: number;
  sr: number;
  /** canvas bounds expressed in pre-roll coordinates */
  xMin: number;
  xMax: number;
  yMax: number;
  /** left fade start in pre-roll coordinates (conservative) */
  leftX: number;
}

class WaveRenderer {
  readonly canvas: HTMLCanvasElement;
  readonly variant: Variant;
  readonly p: Preset;
  private ctx: CanvasRenderingContext2D;
  visible = false;
  /** a frame has been drawn since the last resize */
  painted = false;
  private dirty = true;
  private w = 0;
  private h = 0;
  private dpr = 1;
  private L: Layout = {
    s: 1,
    bx: 0,
    by: 0,
    pvx: 0,
    pvy: 0,
    cr: 1,
    sr: 0,
    xMin: 0,
    xMax: 0,
    yMax: 0,
    leftX: 0,
  };

  // grid (rebuilt on resize)
  private n = 0;
  private rows = 0;
  private rowStart = new Int32Array(0);
  private rowK = new Float32Array(0);
  private rowSy0 = new Float32Array(0);
  private rowFog = new Float32Array(0);
  private rowDelta = new Float32Array(0);
  private rowPar = new Float32Array(0);
  private rowLine = new Float32Array(0);
  private px = new Float32Array(0);
  private hs = new Float32Array(0);
  private em = new Float32Array(0);
  private pal = new Uint8Array(0);
  private hash = new Float32Array(0);
  private size = new Float32Array(0);
  private ws: Float32Array[] = [];
  private wc: Float32Array[] = [];

  // per-frame scratch
  private py = new Float32Array(0);
  private ox = new Float32Array(0);
  private oy = new Float32Array(0);
  private oi = new Float32Array(0);
  private ob = new Uint8Array(0);
  private order = new Int32Array(0);
  private counts = new Int32Array(2 * NB);
  private horizon = new Float32Array(0);
  /** silhouette for the rim only (rows with fog ≥ rimFogMin) */
  private rimHorizon = new Float32Array(0);
  private hx0 = 0;
  private halos = new Int32Array(MAX_HALOS);
  private haloLevel = new Uint8Array(MAX_HALOS);
  private haloOrder = new Int32Array(MAX_HALOS);
  private haloCounts = new Int32Array(HALO_LEVELS);
  private styles: string[];
  private rimGrad: CanvasGradient | null = null;
  private lineGrad: CanvasGradient | null = null;
  private glowGrads: CanvasGradient[] = [];
  private pointer = { x: 0, y: 0, tx: 0, ty: 0 };

  constructor(canvas: HTMLCanvasElement, variant: Variant, ctx: CanvasRenderingContext2D) {
    this.canvas = canvas;
    this.variant = variant;
    // dev-only: ?pwdebug lets a test harness override preset fields (window.__pwOverride)
    const ov = debug
      ? (window as unknown as { __pwOverride?: Partial<Record<Variant, Partial<Preset>>> })
          .__pwOverride
      : undefined;
    this.p = ov?.[variant] ? { ...PRESETS[variant], ...ov[variant] } : PRESETS[variant];
    this.ctx = ctx;
    // styles[0..NB) = surface palette, styles[NB..2NB) = glow palette
    const mk = (stops: readonly Stop[]) =>
      Array.from({ length: NB }, (_, b) => {
        const [r, g, bl, a] = rampAt(stops, (b + 0.5) / NB);
        return `rgba(${r | 0},${g | 0},${bl | 0},${(a * this.p.dotAlpha).toFixed(3)})`;
      });
    this.styles = [...mk(this.p.surface), ...mk(this.p.palette)];
  }

  markDirty() {
    this.dirty = true;
    this.painted = false;
  }

  setPointer(nx: number, ny: number) {
    this.pointer.tx = nx;
    this.pointer.ty = ny;
  }

  private layout(w: number, h: number): Layout {
    const p = this.p;
    const [bw, bh] = p.box;
    let s = p.fit === "cover" ? Math.max(w / bw, h / bh) : Math.min(w / bw, h / bh);
    s = Math.max(s, (h * p.minHeightFill) / bh);
    const bx = (w - bw * s) * p.anchor[0];
    const by = (h - bh * s) * p.anchor[1];
    const pvx = bx + s * p.cx;
    const pvy = by + s * p.cy;
    const cr = Math.cos(p.roll);
    const sr = Math.sin(p.roll);
    // inverse-roll the canvas corners to get the region the grid must cover
    const inv = (x: number, y: number) => {
      const dx = x - pvx;
      const dy = y - pvy;
      return [pvx + dx * cr + dy * sr, pvy - dx * sr + dy * cr] as const;
    };
    const c = [inv(0, 0), inv(w, 0), inv(0, h), inv(w, h)];
    const lf = p.fade[0] * w;
    const l0 = inv(lf, 0);
    const l1 = inv(lf, h);
    return {
      s,
      bx,
      by,
      pvx,
      pvy,
      cr,
      sr,
      xMin: Math.min(...c.map((q) => q[0])),
      xMax: Math.max(...c.map((q) => q[0])),
      yMax: Math.max(...c.map((q) => q[1])),
      leftX: p.fade[0] > 0 ? Math.min(l0[0], l1[0]) - 2 : -Infinity,
    };
  }

  /** rows near → far that can reach the canvas */
  private rowDepths(L: Layout, dzq: number, margin: number): number[] {
    const p = this.p;
    const hMax = maxHeight(p);
    const out: number[] = [];
    for (let z = p.zNear; z <= p.zFar * (1 + 1e-6); z *= 1 + dzq) {
      const k = (L.s * p.F) / z;
      const sy0 = L.pvy + k * p.camY;
      if (sy0 - hMax * k > L.yMax + margin) continue; // even the highest crest stays below the canvas
      out.push(z);
    }
    return out;
  }

  private columnRange(L: Layout, k: number, dx: number, margin: number): [number, number] {
    const left = Math.max(L.xMin - margin, L.leftX);
    return [Math.ceil((left - L.pvx) / k / dx), Math.floor((L.xMax + margin - L.pvx) / k / dx)];
  }

  /** (re)size the backing store and rebuild the grid for the current box */
  private rebuild() {
    this.dirty = false;
    // layout size (ignores CSS transforms such as a reveal's scale(0.96))
    const w = Math.max(1, this.canvas.clientWidth);
    const h = Math.max(1, this.canvas.clientHeight);
    // DPR capped at 2, and lower for very large canvases (fill-rate)
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    while (dpr > 1 && w * h * dpr * dpr > 4_200_000) dpr -= 0.25;
    this.w = w;
    this.h = h;
    this.dpr = dpr;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);

    const p = this.p;
    const L = this.layout(w, h);
    this.L = L;
    const margin = 16;

    // point budget: widen the spacing when the canvas would need too many points
    let dx = p.dx;
    let dzq = p.dzq;
    const budget = p.maxPoints * (window.innerWidth < 640 ? 0.6 : 1);
    for (let pass = 0; pass < 4; pass++) {
      let total = 0;
      for (const z of this.rowDepths(L, dzq, margin)) {
        const [i0, i1] = this.columnRange(L, (L.s * p.F) / z, dx, margin);
        total += Math.max(0, i1 - i0 + 1);
      }
      if (total <= budget) break;
      const f = Math.sqrt(total / budget) * 1.02;
      dx *= f;
      dzq *= f;
    }

    const rowZ = this.rowDepths(L, dzq, margin);
    const R = rowZ.length;
    const rowStart = new Int32Array(R + 1);
    const rowSy0 = new Float32Array(R);
    const rowK = new Float32Array(R);
    const rowFog = new Float32Array(R);
    const rowSize = new Float32Array(R);
    const rowDelta = new Float32Array(R);
    const rowPar = new Float32Array(R);
    const rowLine = new Float32Array(R);
    const sizeScale = Math.pow(L.s, 0.6);
    let n = 0;
    const ranges: [number, number][] = [];
    for (let r = 0; r < R; r++) {
      const z = rowZ[r]!;
      const k = (L.s * p.F) / z;
      rowK[r] = k;
      rowSy0[r] = L.pvy + k * p.camY;
      const depth = clamp01((z - p.zNear) / (p.zFar - p.zNear));
      // fogPow < 0 inverts the fog: far rows brighter (footer fibres)
      let fog = p.fogPow >= 0 ? Math.pow(1 - depth, p.fogPow) : Math.pow(depth, -p.fogPow);
      if (p.nearDim > 0) fog *= 1 - p.nearDim * (1 - smooth(0, p.nearDepth, depth));
      rowFog[r] = fog;
      rowLine[r] = p.lines * (p.lineBase + (1 - p.lineBase) * Math.pow(depth, p.linePow));
      rowSize[r] = Math.min(p.sizeMax, Math.max(p.sizeMin, (p.size * sizeScale) / z));
      rowDelta[r] = r > 0 ? Math.max(0.35, rowSy0[r - 1]! - rowSy0[r]!) : 1e9;
      rowPar[r] = p.zNear / z;
      rowStart[r] = n;
      const range = this.columnRange(L, k, dx, margin);
      ranges.push(range);
      n += Math.max(0, range[1] - range[0] + 1);
    }
    rowStart[R] = n;

    this.n = n;
    this.rows = R;
    this.rowStart = rowStart;
    this.rowK = rowK;
    this.rowSy0 = rowSy0;
    this.rowFog = rowFog;
    this.rowDelta = rowDelta;
    this.rowPar = rowPar;
    this.rowLine = rowLine;
    this.px = new Float32Array(n);
    this.hs = new Float32Array(n);
    this.em = new Float32Array(n);
    this.pal = new Uint8Array(n);
    this.hash = new Float32Array(n);
    this.size = new Float32Array(n);
    this.ws = p.waves.map(() => new Float32Array(n));
    this.wc = p.waves.map(() => new Float32Array(n));
    for (let r = 0; r < R; r++) {
      const z = rowZ[r]!;
      const k = rowK[r]!;
      const [c0] = ranges[r]!;
      for (let i = rowStart[r]!, c = c0; i < rowStart[r + 1]!; i++, c++) {
        const X = c * dx;
        const [hh, e] = staticField(p, X, z);
        this.px[i] = L.pvx + k * X;
        this.hs[i] = hh;
        this.em[i] = e;
        this.pal[i] = e > p.litAt ? NB : 0;
        this.hash[i] = hash2(c + 4096, r);
        this.size[i] = rowSize[r]! * (1 + p.emisSize * e);
        for (let wi = 0; wi < p.waves.length; wi++) {
          const wv = p.waves[wi]!;
          const ph = wv.kx * X + wv.kz * z + wv.p;
          this.ws[wi]![i] = Math.sin(ph);
          this.wc[wi]![i] = Math.cos(ph);
        }
      }
    }
    this.py = new Float32Array(n);
    this.ox = new Float32Array(n);
    this.oy = new Float32Array(n);
    this.oi = new Float32Array(n);
    this.ob = new Uint8Array(n);
    this.order = new Int32Array(n);
    this.hx0 = Math.max(L.xMin, L.leftX) - margin;
    this.horizon = new Float32Array(Math.ceil((L.xMax + margin - this.hx0) / HORIZON_BIN) + 2);
    this.rimHorizon = new Float32Array(this.horizon.length);
    if (debug) debug.info[this.key()] = { n, rows: R, dx, dzq, w, h, s: L.s, dpr };

    const ctx = this.ctx;
    // resizing the canvas reset the context state
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = "lighter";
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    const hRamp = (stops: readonly (readonly [number, number])[], c: RGB) => {
      const g = ctx.createLinearGradient(0, 0, w, 0);
      for (const [t, a] of stops) g.addColorStop(t, rgba(c, a));
      return g;
    };
    this.lineGrad = p.lines > 0 && p.lineRamp.length ? hRamp(p.lineRamp, p.lineRgb) : null;
    this.rimGrad = p.rim.length && p.rimRamp.length ? hRamp(p.rimRamp, p.rimRgb) : null;
    // unit-radius radial gradients, scaled into ellipses at draw time
    this.glowGrads = p.glows.map((g) => {
      const grd = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      grd.addColorStop(0, rgba(g.rgb, 1));
      grd.addColorStop(0.35, rgba(g.rgb, 0.45));
      grd.addColorStop(0.7, rgba(g.rgb, 0.1));
      grd.addColorStop(1, rgba(g.rgb, 0));
      return grd;
    });
  }

  private key() {
    return this.variant + (this.canvas.dataset.pwId ?? "");
  }

  /** draw one frame at time `time` (seconds); `dtMs` = time since the last drawn frame */
  draw(time: number, dtMs = 1000 / 60) {
    if (this.dirty) this.rebuild();
    this.painted = true;
    const t0 = debug ? performance.now() : 0;
    const p = this.p;
    const t = (debug && debug.freeze !== null ? debug.freeze : time) + p.t0;
    const { ctx, w, h, L } = this;
    const NB2 = 2 * NB;

    // per-frame wave coefficients: sin(ph − ωt) = sin(ph)·cos(ωt) − cos(ph)·sin(ωt)
    const wv = p.waves;
    const nw = wv.length;
    const om = (i: number) => (i < nw ? (TAU * wv[i]!.n * t) / LOOP : 0);
    const amp = (i: number) => (i < nw ? wv[i]!.a : 0);
    const c0 = Math.cos(om(0)) * amp(0);
    const s0 = Math.sin(om(0)) * amp(0);
    const c1 = Math.cos(om(1)) * amp(1);
    const s1 = Math.sin(om(1)) * amp(1);
    const c2 = Math.cos(om(2)) * amp(2);
    const s2 = Math.sin(om(2)) * amp(2);
    const S0 = this.ws[0] ?? this.hs;
    const C0 = this.wc[0] ?? this.hs;
    const S1 = this.ws[1] ?? this.hs;
    const C1 = this.wc[1] ?? this.hs;
    const S2 = this.ws[2] ?? this.hs;
    const C2 = this.wc[2] ?? this.hs;
    const breathe = 1 + p.breathe * Math.sin((TAU * t) / LOOP);

    // pointer parallax (eased; frame-rate independent: 0.045 per 60 Hz frame)
    const pt = this.pointer;
    const ease = 1 - Math.pow(1 - 0.045, dtMs / (1000 / 60));
    pt.x += (pt.tx - pt.x) * ease;
    pt.y += (pt.ty - pt.y) * ease;
    const parX = pt.x * p.parallax;
    const parY = pt.y * p.parallax * 0.5;

    const { pvx, pvy, cr, sr } = L;
    const hor = this.horizon;
    hor.fill(1e9);
    const rimHor = this.rimHorizon;
    rimHor.fill(1e9);
    const rimFogMin = p.rimFogMin ?? 0;
    const nb = hor.length;
    const hx0 = this.hx0;
    const invBin = 1 / HORIZON_BIN;
    const soft = 1.2;
    const fL0 = p.fade[0] * w;
    const fLw = (p.fade[1] - p.fade[0]) * w;
    const fRw = p.fade[2] * w;
    const fTop = p.fade[3] * h;
    const fBot = p.fade[4] * h;
    const base = p.base;
    const hg = p.heightGain / p.heightRef;
    const gz = p.graze;
    const eg = p.emis;
    const occlude = p.occlude;
    const drawDots = p.dotAlpha > 0;
    const sparkThr = 1 - p.sparkle;
    const sparkAmp = p.sparkleAmp;
    const twinkle = (TAU * 3 * t) / LOOP;
    const { px, hs, em, pal, hash, py, ox, oy, oi, ob } = this;
    const counts = this.counts;
    counts.fill(0);
    let haloCount = 0;
    const haloThr = p.halo;
    const halos = this.halos;

    for (let r = 0; r < this.rows; r++) {
      const i0 = this.rowStart[r]!;
      const i1 = this.rowStart[r + 1]!;
      const k = this.rowK[r]!;
      const fog = this.rowFog[r]!;
      const gBand = this.rowDelta[r]! * p.grazeW;
      const par = this.rowPar[r]!;
      const offX = parX * par;
      const offY = this.rowSy0[r]! + parY * par;

      // pass 1: displace, test against the horizon, light, bucket
      for (let i = i0; i < i1; i++) {
        let hh = hs[i]! * breathe;
        if (nw > 0) hh += S0[i]! * c0 - C0[i]! * s0;
        if (nw > 1) hh += S1[i]! * c1 - C1[i]! * s1;
        if (nw > 2) hh += S2[i]! * c2 - C2[i]! * s2;
        const x = px[i]! + offX; // pre-roll screen position
        const y = offY - hh * k;
        py[i] = y;
        const ddx = x - pvx;
        const ddy = y - pvy;
        const X = pvx + ddx * cr - ddy * sr; // rolled = final
        const Y = pvy + ddx * sr + ddy * cr;
        ox[i] = X;
        oy[i] = Y;
        if (!drawDots || X < -4 || X > w + 4 || Y < -4 || Y > h + 4) {
          ob[i] = 255;
          continue;
        }
        let vis = 1;
        let g = 0;
        if (occlude) {
          let bi = ((x - hx0) * invBin) | 0;
          if (bi < 0) bi = 0;
          else if (bi >= nb) bi = nb - 1;
          const d = hor[bi]! - y;
          if (d <= -soft) {
            ob[i] = 255;
            continue;
          }
          if (d < soft) vis = (d + soft) / (2 * soft);
          if (d < gBand) {
            g = 1 - (d > 0 ? d : 0) / gBand;
            g *= g;
          }
        }
        let f = fog * vis;
        if (fLw > 0 && X < fL0 + fLw) f *= smoothQuick((X - fL0) / fLw);
        if (fRw > 0 && X > w - fRw) f *= smoothQuick((w - X) / fRw);
        if (fTop > 0 && Y < fTop) f *= smoothQuick(Y / fTop);
        if (fBot > 0 && Y > h - fBot) f *= smoothQuick((h - Y) / fBot);
        let I = f * (base + hg * (hh > 0 ? hh : 0) + gz * g + eg * em[i]!);
        const hv = hash[i]!;
        if (hv > sparkThr) I += sparkAmp * f * (0.5 + 0.5 * Math.sin(twinkle + hv * 6283));
        if (I <= 0.025) {
          ob[i] = 255;
          continue;
        }
        if (I > 1) I = 1;
        oi[i] = I;
        const b = (I * NB) | 0;
        const bb = (b >= NB ? NB - 1 : b) + pal[i]!;
        ob[i] = bb;
        counts[bb]!++;
        if (I > haloThr && haloCount < MAX_HALOS) halos[haloCount++] = i;
      }

      // pass 2: raise the horizon with this row (pre-roll space, linear between neighbours)
      if (occlude && i1 - i0 > 1) {
        let prevX = px[i0]! + offX - hx0;
        let prevY = py[i0]!;
        for (let i = i0 + 1; i < i1; i++) {
          const x = px[i]! + offX - hx0;
          const y = py[i]!;
          let b0 = Math.ceil(prevX * invBin);
          let b1 = Math.floor(x * invBin);
          if (b0 < 0) b0 = 0;
          if (b1 >= nb) b1 = nb - 1;
          if (b1 >= b0) {
            const slope = (y - prevY) / (x - prevX);
            for (let b = b0; b <= b1; b++) {
              const yy = prevY + (b * HORIZON_BIN - prevX) * slope;
              if (yy < hor[b]!) hor[b] = yy;
              if (fog >= rimFogMin && yy < rimHor[b]!) rimHor[b] = yy;
            }
          }
          prevX = x;
          prevY = y;
        }
      }
    }

    ctx.clearRect(0, 0, w, h);

    // soft ambient glows (behind everything)
    if (this.glowGrads.length) {
      const breath = Math.sin((TAU * t) / LOOP);
      for (let gi = 0; gi < p.glows.length; gi++) {
        const g = p.glows[gi]!;
        ctx.save();
        ctx.translate(L.bx + L.s * g.x, L.by + L.s * g.y);
        ctx.rotate(g.rot);
        ctx.scale(L.s * g.rx, L.s * g.ry);
        ctx.globalAlpha = g.a * (1 + (g.pulse ?? 0) * breath);
        ctx.fillStyle = this.glowGrads[gi]!;
        ctx.fillRect(-1, -1, 2, 2);
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    }

    // soft glow along the silhouette (occluded scenes) or the farthest row (meshes)
    const sil: [number, number][] | null = debug ? [] : null;
    if (this.rimGrad) {
      ctx.strokeStyle = this.rimGrad;
      ctx.beginPath();
      if (occlude) {
        let started = false;
        for (let b = 0; b < nb; b += 3) {
          const y = rimHor[b]!;
          if (y > 1e8) {
            started = false;
            continue;
          }
          const ddx = hx0 + b * HORIZON_BIN - pvx;
          const ddy = y - pvy;
          const X = pvx + ddx * cr - ddy * sr;
          const Y = pvy + ddx * sr + ddy * cr;
          if (!started) {
            ctx.moveTo(X, Y);
            started = true;
          } else ctx.lineTo(X, Y);
          if (sil && b % 8 === 0) sil.push([Math.round(X), Math.round(Y)]);
        }
      } else if (this.rows > 0) {
        const i0 = this.rowStart[this.rows - 1]!;
        const i1 = this.rowStart[this.rows]!;
        for (let i = i0; i < i1; i++) {
          if (i === i0) ctx.moveTo(ox[i]!, oy[i]!);
          else ctx.lineTo(ox[i]!, oy[i]!);
          if (sil) sil.push([Math.round(ox[i]!), Math.round(oy[i]!)]);
        }
      }
      for (const [lw, a] of p.rim) {
        ctx.globalAlpha = a;
        ctx.lineWidth = lw;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    // fine row lines (footer fibres)
    if (this.lineGrad) {
      ctx.strokeStyle = this.lineGrad;
      ctx.lineWidth = p.lineWidth;
      const rs = this.rowStart;
      for (let r = 0; r < this.rows; r++) {
        const i0 = rs[r]!;
        const i1 = rs[r + 1]!;
        if (i1 - i0 < 2) continue;
        const a = this.rowLine[r]!;
        if (a < 0.01) continue;
        ctx.globalAlpha = a > 1 ? 1 : a;
        ctx.beginPath();
        ctx.moveTo(ox[i0]!, oy[i0]!);
        for (let i = i0 + 1; i < i1; i++) ctx.lineTo(ox[i]!, oy[i]!);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    if (drawDots) {
      // counting sort by bucket → one path per colour
      const order = this.order;
      let acc = 0;
      for (let b = 0; b < NB2; b++) {
        const c = counts[b]!;
        counts[b] = acc;
        acc += c;
      }
      const n = this.n;
      for (let i = 0; i < n; i++) {
        const b = ob[i]!;
        if (b !== 255) order[counts[b]!++] = i;
      }

      const size = this.size;
      const roundMin = 1.4 / this.dpr + 0.5;
      const sparkSize = p.sparkleSize;
      let start = 0;
      for (let b = 0; b < NB2; b++) {
        const end = counts[b]!;
        const from = start;
        start = end;
        if (end <= from) continue;
        ctx.fillStyle = this.styles[b]!;
        ctx.beginPath();
        for (let j = from; j < end; j++) {
          const i = order[j]!;
          let sz = size[i]! * (0.8 + 0.45 * oi[i]!);
          if (hash[i]! > sparkThr) sz *= sparkSize;
          const hsz = sz * 0.5;
          const x = ox[i]!;
          const y = oy[i]!;
          if (sz > roundMin) {
            // big (near) dots are real circles; small ones are rects (identical at that size, cheaper)
            ctx.moveTo(x + hsz, y);
            ctx.arc(x, y, hsz, 0, TAU);
          } else ctx.rect(x - hsz, y - hsz, sz, sz);
        }
        ctx.fill();
      }

      // soft halos on the brightest points, batched into HALO_LEVELS alpha steps
      // (one globalAlpha change per level, not per sprite)
      if (haloCount > 0) {
        const spr = getHaloSprite();
        const span = 1 - haloThr;
        const hc = this.haloCounts;
        hc.fill(0);
        const lv = this.haloLevel;
        for (let j = 0; j < haloCount; j++) {
          const t = (oi[halos[j]!]! - haloThr) / span;
          const l = t >= 1 ? HALO_LEVELS - 1 : (t * HALO_LEVELS) | 0;
          lv[j] = l;
          hc[l]!++;
        }
        let acc = 0;
        for (let l = 0; l < HALO_LEVELS; l++) {
          const c = hc[l]!;
          hc[l] = acc;
          acc += c;
        }
        const ho = this.haloOrder;
        for (let j = 0; j < haloCount; j++) ho[hc[lv[j]!]!++] = halos[j]!;
        let from = 0;
        for (let l = 0; l < HALO_LEVELS; l++) {
          const to = hc[l]!;
          if (to > from) {
            const a = ((l + 0.5) / HALO_LEVELS) * p.haloAlpha;
            if (a > 0.01) {
              ctx.globalAlpha = a;
              for (let j = from; j < to; j++) {
                const i = ho[j]!;
                const rad = size[i]! * p.haloScale;
                ctx.drawImage(spr, ox[i]! - rad, oy[i]! - rad, rad * 2, rad * 2);
              }
            }
          }
          from = to;
        }
        ctx.globalAlpha = 1;
      }
    }

    if (debug) {
      const key = this.key();
      debug.frames[key] = (debug.frames[key] ?? 0) + 1;
      const arr = (debug.ms[key] ??= []);
      arr.push(performance.now() - t0);
      if (arr.length > 600) arr.shift();
      if (sil) debug.sil[key] = sil;
    }
  }
}

// ---------------------------------------------------------------------------
// page wiring: one loop for every canvas
// ---------------------------------------------------------------------------
const reducedQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
let reduced = reducedQuery.matches;
const renderers: WaveRenderer[] = [];
let raf = 0;
let last = 0;
let lastDraw = 0;
let clock = 0;
// ~60 fps cap (60 Hz panels draw every frame, 120 Hz → 60, 144 Hz → 48);
// ~30 fps on coarse pointers (phones / tablets) — the motion is sub-pixel per frame
const MIN_DRAW_MS = 1000 / 60 - 1;
const MIN_DRAW_MS_COARSE = 1000 / 30 - 1;
const coarseQuery = window.matchMedia("(pointer: coarse)");

function tick(now: number) {
  raf = 0;
  const dt = last ? Math.min(now - last, 50) : 16;
  last = now;
  clock += dt / 1000; // the clock advances on skipped ticks too
  if (document.hidden || reduced || !renderers.some((r) => r.visible)) {
    last = 0;
    lastDraw = 0;
    return;
  }
  raf = requestAnimationFrame(tick); // keep the loop alive whether or not this tick draws
  const minMs = coarseQuery.matches ? MIN_DRAW_MS_COARSE : MIN_DRAW_MS;
  if (lastDraw && now - lastDraw < minMs) return; // the canvas keeps its last bitmap
  const drawDt = lastDraw ? Math.min(now - lastDraw, 100) : 1000 / 60;
  lastDraw = now;
  for (const r of renderers) if (r.visible) r.draw(clock, drawDt);
}

function kick() {
  if (raf || reduced || document.hidden || !renderers.some((r) => r.visible)) return;
  raf = requestAnimationFrame(tick);
}

function stop() {
  if (raf) cancelAnimationFrame(raf);
  raf = 0;
  last = 0;
  lastDraw = 0;
}

/** static frames: paint visible canvases that have nothing on them yet */
function paintStale() {
  for (const r of renderers) if (r.visible && !r.painted) r.draw(clock);
}

function init() {
  const canvases = document.querySelectorAll<HTMLCanvasElement>("canvas[data-particle-wave]");
  if (!canvases.length) return;

  const byCanvas = new Map<Element, WaveRenderer>();

  const io =
    "IntersectionObserver" in window
      ? new IntersectionObserver(
          (entries) => {
            for (const e of entries) {
              const r = byCanvas.get(e.target);
              if (r) r.visible = e.isIntersecting;
            }
            // reduced motion: one static frame, painted when first seen
            if (reduced || document.hidden) paintStale();
            else kick();
          },
          { rootMargin: "120px 0px" },
        )
      : null;

  const ro =
    "ResizeObserver" in window
      ? new ResizeObserver((entries) => {
          for (const e of entries) {
            const r = byCanvas.get(e.target);
            if (!r) continue;
            r.markDirty();
            // resizing clears the bitmap: repaint now unless the loop will on its next frame
            if (r.visible && !raf) r.draw(clock);
          }
        })
      : null;

  canvases.forEach((canvas, idx) => {
    if (canvas.dataset.pwReady !== undefined) return;
    const v = canvas.dataset.particleWave as Variant | undefined;
    if (!v || !(v in PRESETS)) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    canvas.dataset.pwReady = "";
    if (debug) canvas.dataset.pwId = String(idx);
    const r = new WaveRenderer(canvas, v, ctx);
    renderers.push(r);
    byCanvas.set(canvas, r);
    ro?.observe(canvas);
    if (io) io.observe(canvas);
    else {
      r.visible = true;
      r.draw(clock);
    }
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
    else if (reduced) paintStale();
    else kick();
  });

  reducedQuery.addEventListener("change", (e) => {
    reduced = e.matches;
    if (reduced) stop();
    else kick();
  });

  // calm pointer parallax (hero only) on fine pointers
  if (window.matchMedia("(pointer: fine)").matches && renderers.some((r) => r.p.parallax > 0)) {
    window.addEventListener(
      "pointermove",
      (e) => {
        if (reduced) return;
        const nx = (e.clientX / window.innerWidth) * 2 - 1;
        const ny = (e.clientY / window.innerHeight) * 2 - 1;
        for (const r of renderers) if (r.p.parallax > 0) r.setPointer(nx, ny);
      },
      { passive: true },
    );
  }

  kick();
}

if (document.readyState === "loading")
  document.addEventListener("DOMContentLoaded", init, { once: true });
else init();
