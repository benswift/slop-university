// The Width of the Line, explained: one stained brain section drawn as a
// plate, traced at once by the paper's two most divergent tracers (T1 solid,
// T6 dashed), carried to a sheet of the 389 animals, the paper's Figure 1, the
// coefficient that calls it excellent, and a close-up of the margin on the
// photograph's own pixel grid.
//
// Every scene is one canvas drawn as a pure function of t. `plate` and `sheet`
// are one continuous picture: `plate` returns nothing for the engine to fade
// and stops drawing at the cut, where `sheet` opens on the same frame.
//
// The paper's numbers: 11 studies, 412 animals, 2,388 usable sections; Table 1
// (each tracer's stated rule and offset); T6 larger than T1 in 347 of 389
// animals, mean difference 24.4 mm3, SD of differences 19.9, limits of
// agreement -14.6 to 63.4 (Figure 1); ICC(2,1) 0.93 and ICC(3,1) 0.95, with
// animals 93.3%, tracers 1.8% and the remainder 4.9% of the variance in a
// single tracing; photographs at 23 pixels per millimetre; a disputed margin
// 0.38 mm (8.7 pixels) wide; a median reported treatment difference of 31.0
// mm3, a displacement of 0.21 mm (4.9 pixels); aliasing coefficients 0.62,
// 0.35 and 1.00 for Studies C, F and H, and 0 for a study traced by one person.
//
// Illustrative: the section's anatomy and its lesion, the path of each
// tracer's line, the lesion drawn for each animal, where each point sits in
// the cloud (drawn to the reported mean, SD and count above zero), and Study
// H's timetable (eight days of three animals; the paper gives only that the
// days were blocked by arm and that each person traced one arm).

import * as M from "./kit/motion/motion.js";
import * as C from "./kit/motion/canvas.js";
import { text } from "./kit/beats.js";

const OUT = 0.45; // beats.js: a beat's t1 is this long before the next one starts
const ph = C.phase;
const lerp = M.lerp;
const clamp = M.clamp;
const sm = (a, b, x) => {
  const p = clamp((x - a) / (b - a), 0, 1);
  return p * p * (3 - 2 * p);
};
const TAU = Math.PI * 2;

// ---------------------------------------------------------------- colours
let INK;
function inks(scene) {
  if (INK) return INK;
  const cs = getComputedStyle(scene);
  const v = (n) => cs.getPropertyValue(n).trim();
  INK = {
    ink: v("--rule"),
    text: v("--video-text"),
    gold: v("--video-accent"),
    bronze: v("--video-accent-2"),
    muted: v("--muted"),
    hair: v("--hairline"),
    ground: v("--video-ground"),
  };
  return INK;
}

// ---------------------------------------------------------------- the paper's numbers
const TRACERS = [
  { id: "T1", rule: "White only", off: -11.3 },
  { id: "T2", rule: "White only", off: -6.1 },
  { id: "T3", rule: "Split the pink", off: -1.4 },
  { id: "T4", rule: "None stated", off: 2.2 },
  { id: "T5", rule: "Split the pink", off: 3.5 },
  { id: "T6", rule: "Any pallor", off: 13.1 },
];
const SPAN = 24.4; // T6 - T1, mm3
const FRAC = TRACERS.map((t) => (t.off - TRACERS[0].off) / SPAN);
const N_ANIMALS = 389;
const N_LARGER = 347;
const DIFF_MEAN = 24.4;
const DIFF_SD = 19.9;
const LOA = [-14.6, 63.4];
const VOL_MEAN = 148.2;
const VOL_SD = 61.4;
const PPMM = 23; // pixels per millimetre
const BAND_MM = 0.38;
const BAND_PX = 8.7;
const EFFECT_MM = 0.21;
const EFFECT_PX = 4.9;
const STAIN = 0.26; // ink alpha of stained tissue
const PINK = 0.1; // and of the margin

// ---------------------------------------------------------------- drawing helpers
function txt(ctx, s, x, y, o = {}) {
  const a = o.alpha ?? 1;
  if (a <= 0.004) return 0;
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.font = `${o.weight ?? 400} ${o.size ?? 34}px "Public Sans"`;
  ctx.textAlign = o.align ?? "left";
  ctx.textBaseline = o.base ?? "alphabetic";
  ctx.letterSpacing = o.track ? `${o.track}px` : "0px";
  ctx.fillStyle = o.color;
  ctx.fillText(s, x, y);
  const w = ctx.measureText(s).width;
  ctx.restore();
  return w;
}
const kicker = (ctx, I, s, x, y, o = {}) =>
  txt(ctx, s.toUpperCase(), x, y, { size: 30, weight: 600, track: 2.4, color: I.bronze, ...o });

function line(ctx, x0, y0, x1, y1, color, w = 2, alpha = 1, dash = null) {
  if (alpha <= 0.004) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  if (dash) ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  ctx.restore();
}

// a Catmull-Rom spline through pts, as a polyline
function spline(pts, closed, per = 10) {
  const n = pts.length;
  const P = (i) => (closed ? pts[((i % n) + n) % n] : pts[clamp(i, 0, n - 1)]);
  const out = [];
  const segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) {
    const [p0, p1, p2, p3] = [P(i - 1), P(i), P(i + 1), P(i + 2)];
    for (let j = 0; j < per; j++) {
      const t = j / per;
      const t2 = t * t;
      const t3 = t2 * t;
      const f = (k) =>
        0.5 *
        (2 * p1[k] +
          (-p0[k] + p2[k]) * t +
          (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 +
          (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3);
      out.push([f(0), f(1)]);
    }
  }
  if (!closed) out.push(pts[n - 1]);
  return out;
}
function cumLen(poly) {
  const cum = [0];
  for (let i = 1; i < poly.length; i++)
    cum.push(cum[i - 1] + Math.hypot(poly[i][0] - poly[i - 1][0], poly[i][1] - poly[i - 1][1]));
  return cum;
}
function pointAt(poly, cum, d) {
  if (d <= 0) return poly[0];
  if (d >= cum.at(-1)) return poly.at(-1);
  let lo = 0;
  let hi = cum.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (cum[mid] <= d) lo = mid;
    else hi = mid;
  }
  const p = (d - cum[lo]) / (cum[hi] - cum[lo] || 1);
  return [lerp(poly[lo][0], poly[hi][0], p), lerp(poly[lo][1], poly[hi][1], p)];
}
function inPoly([x, y], poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
const pathOf = (poly, close = true) => {
  const p = new Path2D();
  poly.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
  if (close) p.closePath();
  return p;
};
// stroke the first `to` (and skip the first `from`) of a polyline's length
function strokePart(ctx, poly, cum, from, to) {
  if (to <= from) return;
  ctx.beginPath();
  const a = pointAt(poly, cum, from);
  ctx.moveTo(a[0], a[1]);
  for (let i = 0; i < poly.length; i++) {
    if (cum[i] <= from) continue;
    if (cum[i] >= to) break;
    ctx.lineTo(poly[i][0], poly[i][1]);
  }
  const b = pointAt(poly, cum, to);
  ctx.lineTo(b[0], b[1]);
  ctx.stroke();
}

// ---------------------------------------------------------------- the section (millimetres)
// A coronal section, 15 mm across: x to the lesioned side, y down.
const HALF = [
  [0, -4.1],
  [1.2, -4.55],
  [3.2, -4.45],
  [5.2, -3.7],
  [6.7, -2.3],
  [7.4, -0.5],
  [7.35, 1.3],
  [6.8, 2.8],
  [5.6, 3.9],
  [3.9, 4.45],
  [2.0, 4.5],
  [0.7, 4.2],
  [0, 3.9],
];
// the lesion's internal boundary, from the dorsal surface to the ventral
const BOUND = [
  [3.1, -5.0],
  [3.05, -4.4],
  [3.0, -3.6],
  [2.95, -2.9],
  [2.55, -2.1],
  [2.1, -1.1],
  [1.95, 0.1],
  [2.1, 1.3],
  [2.6, 2.4],
  [3.2, 3.3],
  [3.65, 4.1],
  [3.9, 5.0],
];
// the close-up: 25 x 23 pixels of the dorsal cortex (rows 0-14 the first
// panel, 15-22 the second), aligned to the photograph's pixel grid
const WIN = { cols: 25, rowsA: 15, rowsB: 8, yc: -3.62 };

let GEO;
function geo() {
  if (GEO) return GEO;
  const ctrl = [
    ...HALF,
    ...HALF.slice(1, -1)
      .reverse()
      .map(([x, y]) => [-x, y]),
  ];
  const brain = spline(ctrl, true, 10);
  // the boundary at even steps of arc length, with its normal towards the midline
  const raw = spline(BOUND, false, 24);
  const rc = cumLen(raw);
  const L = rc.at(-1);
  const STEP = 0.02;
  const n = Math.floor(L / STEP);
  const base = Array.from({ length: n + 1 }, (_, i) => pointAt(raw, rc, i * STEP));
  const norm = base.map((_, i) => {
    const a = base[Math.max(0, i - 3)];
    const b = base[Math.min(n, i + 3)];
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [-(b[1] - a[1]) / d, (b[0] - a[0]) / d];
  });
  // how far apart the rules put the line: wide in cortex, narrow at the striatum
  const widthAt = (u, dorsal) => lerp(lerp(dorsal, 0.15, sm(0.2, 0.36, u)), 0.44, sm(0.6, 0.78, u));
  const wob = (k, d) =>
    0.02 * Math.sin((TAU * d) / 0.83 + TAU * M.hash(k * 7 + 1)) +
    0.014 * Math.sin((TAU * d) / 0.37 + TAU * M.hash(k * 7 + 2)) +
    0.008 * Math.sin((TAU * d) / 0.19 + TAU * M.hash(k * 7 + 3));
  let dorsal = BAND_MM;
  // tracer k's line; E widens the gap between the rules (for the small sections)
  const curve = (k, E = 1) =>
    base.map(([x, y], i) => {
      const off = FRAC[k] * widthAt(i / n, dorsal) * E + wob(k, i * STEP);
      // the first tracer's line is the base; later rules sit further towards the midline
      return [x + norm[i][0] * off, y + norm[i][1] * off];
    });
  // x of a near-vertical line at height y (the dorsal cortex only)
  const xAt = (pts, y) => {
    for (let i = 1; i < pts.length; i++)
      if (pts[i][1] >= y) {
        const p = (y - pts[i - 1][1]) / (pts[i][1] - pts[i - 1][1] || 1);
        return lerp(pts[i - 1][0], pts[i][0], p);
      }
    return pts.at(-1)[0];
  };
  // the close-up window, on the pixel grid
  const v0 = Math.round(WIN.yc * PPMM - WIN.rowsA / 2);
  const rowsY = Array.from({ length: WIN.rowsA }, (_, j) => (v0 + j + 0.5) / PPMM);
  // set the dorsal width so the band the six lines span averages 8.7 pixels there
  let env;
  for (let pass = 0; pass < 4; pass++) {
    const cs = FRAC.map((_, k) => curve(k));
    env = rowsY.map((y) => {
      const xs = cs.map((c) => xAt(c, y));
      return [Math.min(...xs), Math.max(...xs)];
    });
    const mean = env.reduce((a, [lo, hi]) => a + hi - lo, 0) / env.length;
    dorsal += BAND_PX / PPMM - mean;
  }
  const lines = FRAC.map((_, k) => curve(k));
  const envMean = [
    env.reduce((a, e) => a + e[0], 0) / env.length,
    env.reduce((a, e) => a + e[1], 0) / env.length,
  ];
  const u0 = Math.round(((envMean[0] + envMean[1]) / 2) * PPMM - WIN.cols / 2);
  // a line cut to the brain, closed along the brain's own edge
  const closed = (pts) => {
    let i0 = 0;
    while (i0 < pts.length && !inPoly(pts[i0], brain)) i0++;
    let i1 = pts.length - 1;
    while (i1 > i0 && !inPoly(pts[i1], brain)) i1--;
    const near = (p) => {
      let best = 0;
      let bd = Infinity;
      for (let j = 0; j < brain.length / 2 + 4; j++) {
        const d = (brain[j][0] - p[0]) ** 2 + (brain[j][1] - p[1]) ** 2;
        if (d < bd) [bd, best] = [d, j];
      }
      return best;
    };
    const ja = near(pts[i0]);
    const jb = near(pts[i1]);
    const inner = pts.slice(i0, i1 + 1);
    const edge = [];
    for (let j = jb; j >= ja; j--) edge.push(brain[j]);
    return { inner, edge, poly: [...inner, ...edge, inner[0]] };
  };
  // the region on the lesion's side of a line, for filling under a brain clip
  const side = (pts) => pathOf([...pts, [10, 6], [10, -6]]);
  const anatomy = buildAnatomy();
  GEO = {
    brain,
    brainPath: pathOf(brain),
    base,
    norm,
    n,
    STEP,
    widthAt: (u) => widthAt(u, dorsal),
    curve,
    lines,
    closed,
    side,
    xAt,
    env,
    envMean,
    u0,
    v0,
    anatomy,
    outlines: lines.map((l) => {
      const c = closed(l);
      return { ...c, cum: cumLen(c.poly) };
    }),
    brainCum: cumLen([...brain, brain[0]]),
    brainLoop: [...brain, brain[0]],
  };
  return GEO;
}

function buildAnatomy() {
  const cc = spline(
    [
      [-5.75, 1.1],
      [-5.5, -0.7],
      [-4.4, -2.1],
      [-2.4, -2.7],
      [0, -2.55],
      [2.4, -2.7],
      [4.4, -2.1],
      [5.5, -0.7],
      [5.75, 1.1],
    ],
    false,
    12,
  );
  const r = C.rng(11);
  const stria = [];
  for (const sx of [-1, 1])
    for (let i = 0; i < 9; i++) {
      const a = r() * TAU;
      const d = Math.sqrt(r()) * 0.8;
      const x = sx * 3.45 + Math.cos(a) * d * 1.5;
      const y = 0.1 + Math.sin(a) * d * 1.8;
      stria.push([x, y, x + sx * 0.28, y + 0.22]);
    }
  return { cc, stria };
}

// A camera: screen = o + mm * s
const cam = (s, ox, oy) => ({ s, ox, oy });
const camMix = (a, b, p) => {
  // even in scale; the origin travels in step with it
  const s = Math.exp(lerp(Math.log(a.s), Math.log(b.s), p));
  const q = Math.abs(b.s - a.s) < 1e-6 ? p : (s - a.s) / (b.s - a.s);
  return { s, ox: lerp(a.ox, b.ox, q), oy: lerp(a.oy, b.oy, q) };
};

// The section through a camera. o: alpha, outline (draw-on, 0..1), stain,
// detail (anatomy, hatch), frame, scale (the millimetre scale), t1 and t6 (how
// far each tracer has drawn), band (the gold between them), bandInk, E.
function drawPlate(ctx, I, G, cm, o = {}) {
  const A = o.alpha ?? 1;
  if (A <= 0.004) return;
  const { s, ox, oy } = cm;
  const detail = (o.detail ?? 1) * sm(7, 26, s);
  const E = o.E ?? 1;
  const l1 = E === 1 ? G.lines[0] : G.lines[0];
  const l6 = E === 1 ? G.lines[5] : G.curve(5, E);
  ctx.save();
  ctx.globalAlpha *= A;
  // the photograph's frame
  if ((o.frame ?? 0) > 0.004) {
    ctx.save();
    ctx.globalAlpha *= o.frame * detail;
    ctx.strokeStyle = I.hair;
    ctx.lineWidth = 2;
    ctx.strokeRect(ox - 8.3 * s, oy - 5.35 * s, 16.6 * s, 11.9 * s);
    ctx.restore();
  }
  ctx.translate(ox, oy);
  ctx.scale(s, s);
  const px = 1 / s;
  const stain = o.stain ?? 1;
  if (stain > 0.004) {
    ctx.save();
    ctx.clip(G.brainPath);
    ctx.fillStyle = I.ground;
    ctx.fill(G.brainPath);
    ctx.globalAlpha *= stain;
    ctx.fillStyle = I.text;
    ctx.save();
    ctx.globalAlpha *= STAIN;
    ctx.fill(G.brainPath);
    ctx.restore();
    // a fine hatch over the stained tissue, as an engraved plate has
    if (detail > 0.02 && s < 240) {
      ctx.save();
      ctx.globalAlpha *= 0.16 * detail;
      ctx.strokeStyle = I.text;
      ctx.lineWidth = 1.2 * px;
      ctx.beginPath();
      for (let c = -13; c < 13; c += 0.17) {
        ctx.moveTo(c - 5, 5);
        ctx.lineTo(c + 5, -5);
      }
      ctx.stroke();
      ctx.restore();
    }
    // everything pale, then the white core inside it
    const pale = G.side(l6);
    ctx.fillStyle = I.ground;
    ctx.globalAlpha = A;
    ctx.fill(pale);
    ctx.globalAlpha = A * stain * PINK + A * (1 - stain) * 0;
    ctx.fillStyle = I.text;
    ctx.fill(pale);
    ctx.globalAlpha = A;
    ctx.fillStyle = I.ground;
    ctx.fill(G.side(l1));
    // the gap between the two rules
    const band = o.band ?? 0;
    const bandInk = o.bandInk ?? 0;
    if (band > 0.004 || bandInk > 0.004) {
      ctx.save();
      const both = new Path2D();
      both.addPath(pale);
      ctx.clip(both);
      // pale minus core: paint the pale region, then put the core back
      ctx.globalAlpha = A * Math.max(band, bandInk);
      ctx.fillStyle = I.ground;
      ctx.fill(pale);
      ctx.globalAlpha = A * band * 0.8;
      ctx.fillStyle = I.gold;
      ctx.fill(pale);
      ctx.globalAlpha = A * bandInk * 0.42;
      ctx.fillStyle = I.text;
      ctx.fill(pale);
      ctx.globalAlpha = A;
      ctx.fillStyle = I.ground;
      ctx.fill(G.side(l1));
      ctx.restore();
    }
    ctx.restore();
  }
  // anatomy, in hairline
  if (detail > 0.02 && stain > 0.004) {
    ctx.save();
    ctx.clip(G.brainPath);
    ctx.globalAlpha *= detail * stain * 0.5;
    ctx.strokeStyle = I.text;
    ctx.lineWidth = 1.6 * px;
    ctx.stroke(pathOf(G.anatomy.cc, false));
    ctx.beginPath();
    ctx.moveTo(0, -4.2);
    ctx.lineTo(0, -2.6);
    for (const [x0, y0, x1, y1] of G.anatomy.stria) {
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
    }
    ctx.stroke();
    ctx.fillStyle = I.ground;
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(sx * 1.75, -2.02, 0.62, 0.17, sx * 0.3, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(sx * 1.35, 2.0, 0.36, 0.17, -sx * 0.2, 0, TAU);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.ellipse(0, 0.75, 0.09, 0.62, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  // the brain's outline
  const outline = o.outline ?? 1;
  if (outline > 0.004) {
    ctx.strokeStyle = I.text;
    ctx.lineWidth = clamp(0.045 * s, 1, 3.2) * px;
    ctx.lineJoin = "round";
    if (outline >= 1) ctx.stroke(G.brainPath);
    else strokePart(ctx, G.brainLoop, G.brainCum, 0, G.brainCum.at(-1) * outline);
  }
  // the two tracers' lines
  const lw = clamp(0.06 * s, 0.9, 4.5) * px;
  const dashOn = sm(5, 16, s);
  for (const [k, p, pts] of [
    [0, o.t1 ?? 0, l1],
    [5, o.t6 ?? 0, l6],
  ]) {
    if (p <= 0.004 || (o.lines ?? 1) <= 0.004) continue;
    const c = E === 1 || k === 0 ? G.outlines[k] : (() => {
      const cl = G.closed(pts);
      return { ...cl, cum: cumLen(cl.poly) };
    })();
    ctx.save();
    ctx.globalAlpha *= o.lines ?? 1;
    ctx.strokeStyle = I.text;
    ctx.lineWidth = lw;
    ctx.lineJoin = "round";
    ctx.lineCap = "butt";
    if (k === 5 && dashOn > 0.5) ctx.setLineDash([0.2, 0.13]);
    strokePart(ctx, c.poly, c.cum, 0, c.cum.at(-1) * p);
    ctx.restore();
  }
  ctx.restore();
  // the millimetre scale the section was photographed beside
  const sc = (o.scale ?? 0) * detail * A;
  if (sc > 0.004) {
    ctx.save();
    ctx.globalAlpha *= sc;
    ctx.strokeStyle = I.text;
    ctx.lineWidth = 2;
    const y = oy + 5.25 * s;
    ctx.beginPath();
    ctx.moveTo(ox - 7.5 * s, y);
    ctx.lineTo(ox + 7.5 * s, y);
    for (let m = 0; m <= 15; m++) {
      const x = ox + (m - 7.5) * s;
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + (m % 5 === 0 ? 22 : 12));
    }
    ctx.stroke();
    for (const m of [0, 5, 10, 15])
      txt(ctx, String(m), ox + (m - 7.5) * s, y + 56, { size: 30, color: I.muted, align: "center" });
    txt(ctx, "mm", ox + 7.5 * s + 14, y + 12, { size: 30, color: I.muted });
    ctx.restore();
  }
}

// the image-analysis cursor a tracer draws with, and its tag
function cursor(ctx, I, x, y, tag, side, alpha, dashed) {
  if (alpha <= 0.004) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.strokeStyle = I.text;
  ctx.lineWidth = 2.5;
  ctx.fillStyle = I.ground;
  ctx.beginPath();
  ctx.arc(x, y, 15, 0, TAU);
  ctx.fill();
  if (dashed) ctx.setLineDash([7, 5]);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  for (const [dx, dy] of [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ]) {
    ctx.moveTo(x + dx * 6, y + dy * 6);
    ctx.lineTo(x + dx * 27, y + dy * 27);
  }
  ctx.stroke();
  ctx.font = '600 34px "Public Sans"';
  const w = ctx.measureText(tag).width + 26;
  // the tag sits outside its line; at the frame's edge it drops below the other's
  const fits = x + 38 + w < ctx.canvas.clientWidth - 16;
  const bx = side > 0 && fits ? x + 38 : x - 38 - w;
  const by = side > 0 && !fits ? y + 16 : y - 62;
  ctx.fillStyle = I.ground;
  ctx.fillRect(bx, by, w, 48);
  ctx.strokeRect(bx, by, w, 48);
  txt(ctx, tag, bx + 13, by + 36, { size: 34, weight: 600, color: I.text });
  ctx.restore();
}

// a tracer's line style, as a swatch
function swatch(ctx, I, k, x0, x1, y, alpha) {
  const heavy = k === 0 || k === 5;
  line(ctx, x0, y, x1, y, I.text, heavy ? 5 : 2.5, alpha * (heavy ? 1 : 0.75), k === 5 ? [16, 10] : null);
}

// ---------------------------------------------------------------- layouts
const plateCams = (W) => {
  const base = cam((W - 150) / 15, W / 2, 620);
  const push = cam(88, W / 2 + 10 - 3.3 * 88, 600 + 0.2 * 88);
  return { base, push };
};

// ---------------------------------------------------------------- 1. the plate, and two tracers
export function plate({ b, t0, t1, tl, W, H, scene, cue }) {
  const I = inks(scene);
  const G = geo();
  const cut = t1 + OUT;
  const { base, push } = plateCams(W);
  const c = Object.fromEntries(
    ["at", "stain", "count", "six", "blind", "watch", "trace", "white", "pale", "between", "band", "damaged", "intact"].map(
      (k) => [k, cue(b[k])],
    ),
  );
  const traceEnd = c.pale + 0.8;
  const o1 = G.outlines[0];
  const o6 = G.outlines[5];
  const rowY = (k) => 1132 + 76 * k;
  const cv = C.canvas(
    tl,
    scene,
    (ctx, t) => {
      if (t < c.at - 0.2 || t >= cut) return;
      const pushP = ph(t, c.between - 0.15, 1.2, "in-out-cubic");
      const cm = camMix(base, push, pushP);
      const leave = 1 - ph(t, t1 - 0.05, 0.4, "in-cubic"); // the furniture, at the end
      drawPlate(ctx, I, G, cm, {
        alpha: ph(t, c.at, 0.5),
        outline: ph(t, c.at, 1.1, "in-out-cubic"),
        stain: ph(t, c.stain - 0.1, 0.9, "out-cubic"),
        frame: ph(t, c.at, 0.6) * (1 - ph(t, c.between - 0.45, 0.3)),
        scale: ph(t, c.stain + 0.3, 0.6) * (1 - ph(t, c.between - 0.45, 0.3)),
        t1: ph(t, c.trace, traceEnd - c.trace, "in-out-quad"),
        t6: ph(t, c.trace, traceEnd - c.trace, "in-out-quad"),
        band: ph(t, c.band - 0.1, 0.6, "out-cubic"),
      });
      // the archive's counts
      const head = (1 - ph(t, c.between - 0.4, 0.4)) * leave;
      if (head > 0.004) {
        kicker(ctx, I, "The archive", 70, 98, { alpha: ph(t, c.stain, 0.5) * head });
        const n = Math.round(2388 * M.ease("out-cubic")(ph(t, c.count, 1.9)));
        const a = ph(t, c.count - 0.1, 0.4) * head;
        const w = 430;
        txt(ctx, n.toLocaleString("en-AU"), 66, 232, { size: 132, weight: 300, color: I.text, alpha: a });
        txt(ctx, "usable sections", 66 + w, 178, { size: 46, color: I.text, alpha: a });
        txt(ctx, "11 studies, 412 animals", 66 + w, 232, {
          size: 36,
          color: I.muted,
          alpha: ph(t, c.count + 0.9, 0.5) * head,
        });
      }
      // one mark for each usable section, filling as they are counted
      const marks = ph(t, c.count - 0.1, 0.3) * (1 - ph(t, c.six - 0.7, 0.45));
      if (marks > 0.004) {
        const cols = 60;
        const cw = (W - 140) / cols;
        const chh = 12.6;
        const shown = Math.round(2388 * M.ease("out-cubic")(ph(t, c.count, 1.9)));
        ctx.save();
        ctx.fillStyle = I.text;
        ctx.globalAlpha = marks * 0.42;
        for (let i = 0; i < shown; i++)
          ctx.fillRect(70 + (i % cols) * cw, 1062 + Math.floor(i / cols) * chh, cw - 4.5, chh - 4.5);
        ctx.restore();
      }
      // the disputed margin, named
      const dm = ph(t, c.band + 0.15, 0.5) * leave;
      if (dm > 0.004) {
        const tip = [cm.ox + 2.78 * cm.s, cm.oy - 3.9 * cm.s];
        kicker(ctx, I, "The disputed margin", 70, 120, { alpha: dm });
        line(ctx, 250, 142, tip[0], tip[1], I.bronze, 2.5, dm);
      }
      // the six tracers, each with the rule it wrote down
      const two = ph(t, c.watch, 0.5);
      kicker(ctx, I, "Six tracers", 70, 1072, { alpha: ph(t, c.six - 0.1, 0.4) * leave });
      txt(ctx, "blind to study, arm and one another", W - 70, 1072, {
        size: 32,
        color: I.muted,
        align: "right",
        alpha: ph(t, c.blind - 0.1, 0.5) * (1 - two) * leave,
      });
      TRACERS.forEach((tr, k) => {
        const main = k === 0 || k === 5;
        const a = ph(t, c.six + k * 0.16, 0.4) * (main ? 1 : lerp(1, 0.28, two)) * leave;
        const y = rowY(k);
        swatch(ctx, I, k, 70, 230, y - 13, a);
        txt(ctx, tr.id, 268, y, { size: 40, weight: 500, color: I.text, alpha: a });
        const ruleAt = k === 0 ? c.white : k === 5 ? c.pale : c.pale + 0.5 + k * 0.08;
        txt(ctx, tr.rule, 380, y, {
          size: 40,
          color: main ? I.text : I.muted,
          alpha: a * ph(t, ruleAt - 0.1, 0.45),
        });
      });
      txt(ctx, "calls it infarcted", W - 70, rowY(5), {
        size: 36,
        color: I.bronze,
        weight: 500,
        align: "right",
        alpha: ph(t, c.damaged - 0.1, 0.45) * leave,
      });
      txt(ctx, "calls it intact", W - 70, rowY(0), {
        size: 36,
        color: I.bronze,
        weight: 500,
        align: "right",
        alpha: ph(t, c.intact - 0.1, 0.45) * leave,
      });
      // the two cursors: from their rows to the section, then round it together
      const fly = ph(t, c.watch + 0.05, c.trace - c.watch - 0.1, "in-out-cubic");
      const tp = ph(t, c.trace, traceEnd - c.trace, "in-out-quad");
      const gone = 1 - ph(t, traceEnd + 0.15, 0.4);
      for (const [k, o, sgn] of [
        [0, o1, 1],
        [5, o6, -1],
      ]) {
        const p = pointAt(o.poly, o.cum, o.cum.at(-1) * tp);
        const on = [cm.ox + p[0] * cm.s, cm.oy + p[1] * cm.s];
        const from = [230, rowY(k) - 13];
        cursor(
          ctx,
          I,
          lerp(from[0], on[0], fly),
          lerp(from[1], on[1], fly),
          TRACERS[k].id,
          sgn,
          ph(t, c.watch, 0.3) * gone,
          k === 5,
        );
      }
    },
    { x: 0, y: 0, w: W, h: H },
  );
  M.set(cv.el, { opacity: 0 });
  tl.set(cv.el, { opacity: 1 }, Math.max(0, c.at - 0.2));
  tl.set(cv.el, { opacity: 0 }, cut);
  return [];
}

// ---------------------------------------------------------------- 2. the sheet of animals, and Figure 1
const SHEET = { cols: 14, rows: 28, px: 72, py: 48, y0: 190, s: 62 / 15, hero: 13 * 14 + 6, EM: 6 };
const cellAt = (i, W) => [
  (W - SHEET.cols * SHEET.px) / 2 + ((i % SHEET.cols) + 0.5) * SHEET.px,
  SHEET.y0 + (Math.floor(i / SHEET.cols) + 0.5) * SHEET.py,
];

// one difference (T6 - T1) and one mean per animal, drawn to the reported
// mean, standard deviation and count above zero; and each animal's section
let ANIMALS;
function animals(G) {
  if (ANIMALS) return ANIMALS;
  const gauss = (r) => () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(TAU * r());
  let d = null;
  for (let seed = 1; seed < 4000 && !d; seed++) {
    const g = gauss(C.rng(seed));
    const raw = Array.from({ length: N_ANIMALS }, g);
    const mean = raw.reduce((a, x) => a + x, 0) / raw.length;
    const sd = Math.sqrt(raw.reduce((a, x) => a + (x - mean) ** 2, 0) / (raw.length - 1));
    const z = raw.map((x) => DIFF_MEAN + ((x - mean) / sd) * DIFF_SD);
    if (z.filter((x) => x > 0).length === N_LARGER && Math.max(...z) < 90 && Math.min(...z) > -40) d = z;
  }
  if (!d) throw new Error("no cloud matches the reported figures");
  const g = gauss(C.rng(77));
  const m = d.map(() => {
    let v = VOL_MEAN + g() * VOL_SD;
    while (v < 38 || v > 325) v = VOL_MEAN + g() * VOL_SD;
    return v;
  });
  // the section the film has been watching sits in the middle of the sheet
  let h = 0;
  d.forEach((x, i) => {
    const score = (j) => Math.abs(d[j] - DIFF_MEAN) + Math.abs(m[j] - VOL_MEAN) / 3;
    if (score(i) < score(h)) h = i;
  });
  [d[h], d[SHEET.hero]] = [d[SHEET.hero], d[h]];
  [m[h], m[SHEET.hero]] = [m[SHEET.hero], m[h]];
  const DEC = 6;
  ANIMALS = d.map((di, i) => {
    const shift = i === SHEET.hero ? 0 : clamp((-(m[i] - VOL_MEAN) / VOL_SD) * 0.75, -1.6, 2.1);
    const inner = [];
    const outer = [];
    for (let j = 0; j <= G.n; j += DEC) {
      const [x, y] = G.base[j];
      // wide enough to be seen at this size, whatever the animal's difference
      const off = SHEET.EM * G.widthAt(j / G.n) * Math.max(Math.abs(di) / SPAN, 0.45);
      inner.push([x + shift, y]);
      outer.push([Math.max(0.12, x + shift + G.norm[j][0] * off), y + G.norm[j][1] * off]);
    }
    const ci = G.closed(inner);
    const co = G.closed(outer);
    return {
      d: di,
      m: m[i],
      larger: di > 0,
      mirror: M.hash(i * 3 + 1) < 0.5 && i !== SHEET.hero ? -1 : 1,
      size: i === SHEET.hero ? 1 : 0.9 + 0.16 * M.hash(i * 5 + 2),
      core: pathOf(ci.poly),
      band: pathOf([...ci.inner, ...co.inner.slice().reverse()]),
      lit: M.hash(i * 11 + 4),
      fly: M.hash(i * 13 + 6),
    };
  });
  return ANIMALS;
}

export function sheet({ b, t0, t1, tl, W, H, scene, cue }) {
  const I = inks(scene);
  const G = geo();
  const AN = animals(G);
  const { push } = plateCams(W);
  const hc = cellAt(SHEET.hero, W);
  const mini = cam(SHEET.s, hc[0], hc[1]);
  const c = {
    zoomEnd: cue(b.sheet) + 0.35,
    animals: cue(b.sheet),
    larger: cue(b.larger),
    counted: cue(b.counted),
    fly: cue(b.fly),
    mean: cue(b.mean),
  };
  // Figure 1's axes
  const PX = [170, 930];
  const PY = [250, 1290];
  const X = (m) => PX[0] + (m / 350) * (PX[1] - PX[0]);
  const Y = (d) => PY[1] - ((d + 45) / 140) * (PY[1] - PY[0]);
  const cells = AN.map((_, i) => cellAt(i, W));
  const litAt = (a) => c.larger - 0.3 + a.lit * (c.counted + 0.3 - c.larger);
  const litTimes = AN.filter((a) => a.larger)
    .map(litAt)
    .sort((p, q) => p - q);
  const cv = C.canvas(
    tl,
    scene,
    (ctx, t) => {
      if (t < t0 || t > t1 + 0.5) return;
      const p = ph(t, t0 + 0.05, c.zoomEnd - t0 - 0.05, "in-out-quad");
      const cm = camMix(push, mini, p);
      const k = cm.s / SHEET.s;
      const nb = sm(0.1, 0.45, p);
      const flyAll = ph(t, c.fly, 1.5);
      // the small sections
      if (nb > 0.004 && flyAll < 1) {
        for (let i = 0; i < AN.length; i++) {
          const a = AN[i];
          const f = ph(t, c.fly + a.fly * 0.55, 0.9, "in-out-cubic");
          if (i === SHEET.hero && p < 1) continue;
          let x = cm.ox + (cells[i][0] - hc[0]) * k;
          let y = cm.oy + (cells[i][1] - hc[1]) * k;
          const s = cm.s * a.size * lerp(1, 0.25, f);
          if (f > 0) {
            x = lerp(x, X(a.m), f);
            y = lerp(y, Y(a.d), f);
          }
          if (x < -8 * s || x > W + 8 * s || y < -5 * s || y > H + 5 * s) continue;
          const alpha = nb * (1 - sm(0.45, 1, f));
          if (alpha <= 0.004) continue;
          const lit = i === SHEET.hero ? 1 : ph(t, litAt(a), 0.35);
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.translate(x, y);
          ctx.scale(s * a.mirror, s);
          ctx.fillStyle = I.ground;
          ctx.fill(G.brainPath);
          ctx.fillStyle = I.text;
          ctx.globalAlpha = alpha * STAIN;
          ctx.fill(G.brainPath);
          ctx.globalAlpha = alpha;
          ctx.fillStyle = I.ground;
          ctx.fill(a.core);
          ctx.fill(a.band);
          if (a.larger) {
            ctx.globalAlpha = alpha * PINK * (1 - lit);
            ctx.fillStyle = I.text;
            ctx.fill(a.band);
            ctx.globalAlpha = alpha * lit;
            ctx.fillStyle = I.gold;
            ctx.fill(a.band);
          } else {
            ctx.globalAlpha = alpha * lerp(PINK, 0.55, lit);
            ctx.fillStyle = I.text;
            ctx.fill(a.band);
          }
          ctx.globalAlpha = alpha * 0.9;
          ctx.strokeStyle = I.text;
          ctx.lineWidth = 1.1 / s;
          ctx.stroke(G.brainPath);
          ctx.restore();
        }
      }
      // the section itself, until it is one of them
      if (p < 1)
        drawPlate(ctx, I, G, cm, {
          t1: 1,
          t6: 1,
          band: 1,
          E: lerp(1, SHEET.EM * Math.max(AN[SHEET.hero].d / SPAN, 0.45), sm(0.35, 1, p)),
          lines: 1 - sm(0.8, 1, p),
        });
      // the count
      const head = ph(t, c.zoomEnd - 0.15, 0.45);
      const w = txt(ctx, "389", 66, 132, { size: 84, weight: 300, color: I.text, alpha: head });
      txt(ctx, "animals", 66 + (w || 150) + 16, 132, { size: 40, color: I.text, alpha: head });
      const la = ph(t, c.larger - 0.35, 0.45);
      const n = litTimes.filter((x) => x + 0.2 <= t).length;
      const wn = txt(ctx, String(n), W - 66, 132, {
        size: 84,
        weight: 300,
        color: I.gold,
        align: "right",
        alpha: la,
      });
      txt(ctx, "T6 drew the larger infarct in", W - 66 - (wn || 150) - 18, 132, {
        size: 34,
        color: I.muted,
        align: "right",
        alpha: la,
      });
      // Figure 1: difference against mean
      const ax = ph(t, c.fly - 0.25, 0.6);
      if (ax > 0.004) {
        line(ctx, PX[0], PY[0], PX[0], PY[1], I.text, 2, ax);
        line(ctx, PX[0], PY[1], PX[1], PY[1], I.text, 2, ax);
        for (const d of [-25, 0, 25, 50, 75]) {
          line(ctx, PX[0] - 12, Y(d), PX[0], Y(d), I.text, 2, ax);
          txt(ctx, String(d).replace("-", "−"), PX[0] - 24, Y(d) + 12, {
            size: 34,
            color: I.muted,
            align: "right",
            alpha: ax,
          });
        }
        for (const m of [100, 200, 300]) {
          line(ctx, X(m), PY[1], X(m), PY[1] + 12, I.text, 2, ax);
          txt(ctx, String(m), X(m), PY[1] + 52, { size: 34, color: I.muted, align: "center", alpha: ax });
        }
        txt(ctx, "T6 − T1 (mm³)", PX[0] - 100, PY[0] - 30, { size: 34, color: I.muted, alpha: ax });
        txt(ctx, "Mean of T1 and T6 (mm³)", (PX[0] + PX[1]) / 2, PY[1] + 104, {
          size: 34,
          color: I.muted,
          align: "center",
          alpha: ax,
        });
        line(ctx, PX[0], Y(0), PX[1], Y(0), I.text, 2, ax * 0.55);
        // one point per animal
        ctx.save();
        ctx.fillStyle = I.text;
        for (const a of AN) {
          const f = ph(t, c.fly + a.fly * 0.55, 0.9, "in-out-cubic");
          const da = sm(0.4, 1, f);
          if (da <= 0.004) continue;
          ctx.globalAlpha = da * 0.5;
          ctx.beginPath();
          ctx.arc(X(a.m), Y(a.d), 6, 0, TAU);
          ctx.fill();
        }
        ctx.restore();
        // the limits of agreement, dashed, and the mean difference
        const lim = ph(t, c.mean + 1.1, 0.5);
        for (const v of LOA) {
          line(ctx, PX[0], Y(v), PX[1], Y(v), I.text, 2.5, lim * 0.8, [14, 10]);
          txt(ctx, String(v).replace("-", "−"), PX[1] + 18, Y(v) + 12, { size: 34, color: I.muted, alpha: lim });
        }
        const mp = ph(t, c.mean - 0.15, 0.6, "out-cubic");
        line(ctx, PX[0], Y(DIFF_MEAN), lerp(PX[0], PX[1], mp), Y(DIFF_MEAN), I.gold, 5, mp > 0 ? 1 : 0);
        txt(ctx, "24.4", PX[1] + 18, Y(DIFF_MEAN) + 15, {
          size: 44,
          weight: 600,
          color: I.gold,
          alpha: ph(t, c.mean + 0.3, 0.4),
        });
        const big = ph(t, c.mean, 0.5);
        const bw = txt(ctx, "24.4 mm³", 66, 1528, { size: 112, weight: 300, color: I.gold, alpha: big });
        txt(ctx, "mean difference", 66 + (bw || 470) + 28, 1482, { size: 40, color: I.text, alpha: big });
        txt(ctx, "between T1 and T6", 66 + (bw || 470) + 28, 1528, { size: 34, color: I.muted, alpha: big });
        txt(ctx, "95% limits of agreement, −14.6 to 63.4", 66, 1588, {
          size: 32,
          color: I.muted,
          alpha: lim,
        });
      }
    },
    { x: 0, y: 0, w: W, h: H },
  );
  M.set(cv.el, { opacity: 0 });
  tl.set(cv.el, { opacity: 1 }, t0);
  return [cv.el];
}

// ---------------------------------------------------------------- 3. the usual test
export function verdict({ b, t0, t1, tl, W, H, scene, cue }) {
  const I = inks(scene);
  const c = { excellent: cue(b.excellent), rise: cue(b.rise), land: cue(b.land) };
  const BX = [150, 430];
  const BY = [1470, 250]; // 0 and 1
  const Yv = (v) => lerp(BY[0], BY[1], v);
  const parts = [
    { label: "Animals", pct: "93.3%", from: 0, to: 0.933 },
    { label: "Tracers", pct: "1.8%", from: 0.933, to: 0.951 },
    { label: "Remainder", pct: "4.9%", from: 0.951, to: 1 },
  ];
  const cv = C.canvas(
    tl,
    scene,
    (ctx, t) => {
      if (t < t0 - 0.1 || t > t1 + 0.5) return;
      const on = ph(t, t0 + 0.05, 0.5);
      kicker(ctx, I, "Variance in a single tracing", 70, 110, { alpha: on });
      // the scale, 0 to 1
      ctx.save();
      ctx.globalAlpha = on;
      ctx.strokeStyle = I.text;
      ctx.lineWidth = 2.5;
      ctx.strokeRect(BX[0], BY[1], BX[1] - BX[0], BY[0] - BY[1]);
      ctx.restore();
      for (const v of [0, 0.25, 0.5, 0.75, 1]) {
        line(ctx, BX[0] - 14, Yv(v), BX[0], Yv(v), I.text, 2, on);
        txt(ctx, v === 0 ? "0" : v.toFixed(2), BX[0] - 26, Yv(v) + 12, {
          size: 34,
          color: I.muted,
          align: "right",
          alpha: on,
        });
      }
      // the customary band
      const ex = ph(t, c.excellent - 0.1, 0.5);
      line(ctx, BX[0] - 14, Yv(0.9), W - 70, Yv(0.9), I.text, 2.5, ex, [14, 10]);
      txt(ctx, "0.90", BX[0] - 26, Yv(0.9) + 12, { size: 34, color: I.text, align: "right", alpha: ex });
      kicker(ctx, I, "Excellent: above 0.90", W - 70, Yv(0.9) + 50, { alpha: ex, align: "right" });
      // the animals' share rises to the coefficient
      const rise = M.ease("in-out-quad")(ph(t, c.excellent - 0.5, c.land + 0.6 - (c.excellent - 0.5))) * 0.933;
      if (rise > 0) {
        ctx.save();
        ctx.fillStyle = I.text;
        ctx.globalAlpha = STAIN;
        ctx.fillRect(BX[0], Yv(rise), BX[1] - BX[0], BY[0] - Yv(rise));
        ctx.restore();
        line(ctx, BX[0], Yv(rise), BX[1], Yv(rise), I.gold, 5, 1);
      }
      const top = ph(t, c.land + 0.7, 0.4);
      if (top > 0.004) {
        ctx.save();
        ctx.globalAlpha = top;
        ctx.fillStyle = I.text;
        ctx.fillRect(BX[0], Yv(0.951), BX[1] - BX[0], Yv(0.933) - Yv(0.951));
        ctx.restore();
      }
      parts.forEach((part, k) => {
        const a = k === 0 ? ph(t, c.rise + 0.3, 0.5) : ph(t, c.land + 0.7 + (k - 1) * 0.25, 0.4);
        const y = k === 0 ? Yv(0.25) : k === 1 ? Yv(0.9) - 24 : Yv(0.975) + 12;
        const x = BX[1] + 40;
        if (k > 0) line(ctx, BX[1], Yv((part.from + part.to) / 2), x - 8, y - 12, I.text, 2, a * 0.7);
        const w = txt(ctx, part.pct, x, y, { size: 44, weight: 500, color: I.text, alpha: a });
        txt(ctx, part.label, x + (w || 120) + 16, y, { size: 38, color: I.muted, alpha: a });
      });
      // the coefficient
      const na = ph(t, c.excellent - 0.5, 0.4);
      const x = BX[1] + 40;
      const yn = Yv(0.6);
      kicker(ctx, I, "Intraclass correlation", x, yn - 170, { alpha: na });
      txt(ctx, rise.toFixed(2), x - 8, yn, { size: 200, weight: 300, color: I.gold, alpha: na });
      txt(ctx, "ICC(2,1), absolute agreement", x, yn + 58, { size: 34, color: I.muted, alpha: na });
      txt(ctx, "0.95  ICC(3,1), consistency", x, yn + 114, {
        size: 34,
        color: I.muted,
        alpha: ph(t, c.land + 0.9, 0.4),
      });
    },
    { x: 0, y: 0, w: W, h: H },
  );
  M.set(cv.el, { opacity: 0 });
  tl.set(cv.el, { opacity: 1 }, Math.max(0, t0 - 0.1));
  return [cv.el];
}

// ---------------------------------------------------------------- 4. the same ruler (the centrepiece)
export function ruler({ b, t0, t1, tl, W, H, scene, cue }) {
  const I = inks(scene);
  const G = geo();
  const { base } = plateCams(W);
  const c = Object.fromEntries(
    ["zoom", "six", "disputed", "mm", "px", "effect", "moves", "five"].map((k) => [k, cue(b[k])]),
  );
  const PXS = 40; // screen px to one pixel of the photograph
  const A = { x: (W - WIN.cols * PXS) / 2, y: 300, w: WIN.cols * PXS, h: WIN.rowsA * PXS };
  const ROWS_B = 7;
  const B = { x: A.x, y: 1250, w: A.w, h: ROWS_B * PXS };
  const close = cam(PPMM * PXS, A.x - G.u0 * PXS, A.y - G.v0 * PXS);
  const closeB = cam(PPMM * PXS, B.x - G.u0 * PXS, B.y - (G.v0 + WIN.rowsA) * PXS);
  const zoomEnd = c.zoom + 1.75;
  // each pixel's tone: stained, white, or graded across the margin
  const tone = [];
  for (let j = 0; j < WIN.rowsA + ROWS_B; j++) {
    const y = (G.v0 + j + 0.5) / PPMM;
    const x1 = G.xAt(G.lines[0], y);
    const x6 = G.xAt(G.lines[5], y);
    tone.push(
      Array.from({ length: WIN.cols }, (_, i) => {
        const x = (G.u0 + i + 0.5) / PPMM;
        const f = clamp((x - x6) / (x1 - x6), 0, 1);
        const noise = M.hash(j * 131 + i * 17 + 5) - 0.5;
        return clamp(STAIN * (1 - f * f * (3 - 2 * f)) * (1 + 0.22 * noise) + 0.012 * (noise + 0.5), 0, 1);
      }),
    );
  }
  const raster = (ctx, cm, j0, j1, alpha, grid) => {
    if (alpha <= 0.004) return;
    const px = cm.s / PPMM;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = I.ground;
    ctx.fillRect(cm.ox + G.u0 * px, cm.oy + (G.v0 + j0) * px, WIN.cols * px, (j1 - j0) * px);
    ctx.fillStyle = I.text;
    for (let j = j0; j < j1; j++)
      for (let i = 0; i < WIN.cols; i++) {
        ctx.globalAlpha = alpha * tone[j][i];
        ctx.fillRect(cm.ox + (G.u0 + i) * px, cm.oy + (G.v0 + j) * px, px + 0.4, px + 0.4);
      }
    if (grid > 0.004) {
      ctx.globalAlpha = alpha * grid;
      ctx.strokeStyle = I.hair;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = 0; i <= WIN.cols; i++) {
        ctx.moveTo(cm.ox + (G.u0 + i) * px, cm.oy + (G.v0 + j0) * px);
        ctx.lineTo(cm.ox + (G.u0 + i) * px, cm.oy + (G.v0 + j1) * px);
      }
      for (let j = j0; j <= j1; j++) {
        ctx.moveTo(cm.ox + G.u0 * px, cm.oy + (G.v0 + j) * px);
        ctx.lineTo(cm.ox + (G.u0 + WIN.cols) * px, cm.oy + (G.v0 + j) * px);
      }
      ctx.stroke();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = I.text;
      ctx.lineWidth = 2;
      ctx.strokeRect(cm.ox + G.u0 * px, cm.oy + (G.v0 + j0) * px, WIN.cols * px, (j1 - j0) * px);
    }
    ctx.restore();
  };
  // a tracer's line through a panel
  const through = (ctx, cm, R, pts, o) => {
    if ((o.alpha ?? 1) <= 0.004) return;
    ctx.save();
    ctx.beginPath();
    ctx.rect(R.x, R.y, R.w, R.h * (o.wipe ?? 1));
    ctx.clip();
    ctx.globalAlpha = o.alpha ?? 1;
    ctx.strokeStyle = o.color ?? I.text;
    ctx.lineWidth = o.w ?? 5;
    ctx.lineJoin = "round";
    if (o.dash) ctx.setLineDash(o.dash);
    ctx.beginPath();
    let first = true;
    for (const [x, y] of pts) {
      const sy = cm.oy + y * cm.s;
      if (sy < R.y - 60 || sy > R.y + R.h + 60) continue;
      const sx = cm.ox + x * cm.s + (o.dx ?? 0);
      if (first) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
      first = false;
    }
    ctx.stroke();
    ctx.restore();
  };
  // a dimension: a line between two ticks, with a small tick at every pixel
  const dimension = (ctx, x0, x1, y, color, alpha, ticks) => {
    if (alpha <= 0.004 || x1 - x0 < 1) return;
    line(ctx, x0, y, x1, y, color, 5, alpha);
    line(ctx, x0, y - 18, x0, y + 18, color, 5, alpha);
    line(ctx, x1, y - 18, x1, y + 18, color, 5, alpha);
    for (let k = 1; x0 + k * PXS < x1 - 4; k++)
      line(ctx, x0 + k * PXS, y, x0 + k * PXS, y + 14, color, 3, alpha * clamp(ticks - k + 1, 0, 1));
  };
  const SX = (xmm) => close.ox + xmm * close.s;
  const bandX = [SX(G.envMean[0]), SX(G.envMean[1])];
  const bandPoly = (() => {
    const ys = G.env.map((_, j) => A.y + (j + 0.5) * PXS);
    const left = G.env.map((e, j) => [SX(e[0]), ys[j]]);
    const right = G.env.map((e, j) => [SX(e[1]), ys[j]]);
    return pathOf([
      [left[0][0], A.y],
      ...left,
      [left.at(-1)[0], A.y + A.h],
      [right.at(-1)[0], A.y + A.h],
      ...right.reverse(),
      [right.at(-1)[0], A.y],
    ]);
  })();
  // the one line that moves, in the second panel: where T3 drew it
  const yB = (G.v0 + WIN.rowsA + ROWS_B / 2) / PPMM;
  const lineX = SX(G.xAt(G.lines[2], yB));
  const tagTop = (ctx, k, alpha) => {
    const x = SX(G.xAt(G.lines[k], (G.v0 + 0.9) / PPMM));
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = '600 34px "Public Sans"';
    const w = ctx.measureText(TRACERS[k].id).width + 24;
    const bx = k === 5 ? x - w - 14 : x + 14;
    ctx.fillStyle = I.ground;
    ctx.fillRect(bx, A.y + 14, w, 48);
    ctx.strokeStyle = I.text;
    ctx.lineWidth = 2;
    ctx.strokeRect(bx, A.y + 14, w, 48);
    txt(ctx, TRACERS[k].id, bx + 12, A.y + 50, { size: 34, weight: 600, color: I.text });
    ctx.restore();
  };
  const cv = C.canvas(
    tl,
    scene,
    (ctx, t) => {
      if (t < t0 - 0.1 || t > t1 + 0.5) return;
      const p = ph(t, c.zoom - 0.05, zoomEnd - c.zoom, "in-out-quad");
      const cm = camMix(base, close, p);
      const pixel = cm.s / PPMM;
      const rA = sm(5, 16, pixel);
      // the section, pushed in on its dorsal margin until the pixels show
      drawPlate(ctx, I, G, cm, {
        alpha: ph(t, t0, 0.45) * (1 - sm(9, 30, pixel)),
        t1: 1,
        t6: 1,
        scale: 1 - p * 4,
        frame: 1 - p * 4,
      });
      raster(ctx, cm, 0, WIN.rowsA, rA, sm(12, 30, pixel));
      const done = p >= 1;
      const toInk = ph(t, c.effect - 0.3, 0.5);
      // what the six disputed, between the outermost lines
      const band = ph(t, c.disputed - 0.1, 0.5);
      if (done && band > 0.004) {
        ctx.save();
        ctx.globalAlpha = band * lerp(0.4, 0, toInk);
        ctx.fillStyle = I.gold;
        ctx.fill(bandPoly);
        ctx.globalAlpha = band * toInk * 0.1;
        ctx.fillStyle = I.text;
        ctx.fill(bandPoly);
        ctx.restore();
      }
      // the lines: T1 and T6 from the section, the other four on "six"
      if (rA > 0.004) {
        for (let k = 1; k < 5; k++)
          through(ctx, cm, A, G.lines[k], {
            w: 3,
            alpha: done ? 0.85 : 0,
            wipe: ph(t, c.six - 0.2 + (k - 1) * 0.14, 0.7, "in-out-cubic"),
          });
        const lw = lerp(clamp(0.06 * cm.s, 0.9, 4.5), 5, sm(0.6, 1, p));
        const dash = [0.2 * cm.s * lerp(1, 0.09, sm(0.3, 1, p)), 0.13 * cm.s * lerp(1, 0.09, sm(0.3, 1, p))];
        const panel = {
          x: cm.ox + (G.u0 / PPMM) * cm.s,
          y: cm.oy + (G.v0 / PPMM) * cm.s,
          w: (WIN.cols / PPMM) * cm.s,
          h: (WIN.rowsA / PPMM) * cm.s,
        };
        const beyond = rA * (1 - sm(0.55, 0.95, p));
        if (beyond > 0.004) {
          const all = { x: 0, y: 0, w: W, h: H };
          through(ctx, cm, all, G.lines[0], { w: lw, alpha: beyond });
          through(ctx, cm, all, G.lines[5], { w: lw, alpha: beyond, dash });
        }
        through(ctx, cm, panel, G.lines[0], { w: lw, alpha: rA });
        through(ctx, cm, panel, G.lines[5], { w: lw, alpha: rA, dash });
      }
      const settled = ph(t, zoomEnd, 0.45);
      if (settled > 0.004) {
        tagTop(ctx, 0, settled);
        tagTop(ctx, 5, settled);
        // the photograph's own scale
        const y = A.y + A.h + 40;
        const x0 = (W - PPMM * PXS) / 2;
        line(ctx, x0, y, x0 + PPMM * PXS, y, I.text, 2.5, settled);
        for (let k = 0; k <= PPMM; k++)
          line(ctx, x0 + k * PXS, y, x0 + k * PXS, y + (k % PPMM === 0 ? 22 : 10), I.text, 2, settled);
        txt(ctx, "1 mm = 23 pixels", W / 2, y + 62, { size: 34, color: I.muted, align: "center", alpha: settled });
        kicker(ctx, I, "The disputed margin", 70, 98, { alpha: settled });
      }
      // Table 1 under the panel, until the effect takes its place
      const tab = settled * (1 - ph(t, c.effect - 0.65, 0.4));
      if (tab > 0.004) {
        txt(ctx, "Stated rule", 380, 1122, { size: 32, color: I.muted, alpha: tab });
        txt(ctx, "Offset, mm\u00b3", W - 70, 1122, { size: 32, color: I.muted, align: "right", alpha: tab });
        line(ctx, 70, 1142, W - 70, 1142, I.text, 2, tab * 0.6);
        TRACERS.forEach((tr, k) => {
          const main = k === 0 || k === 5;
          const a = tab * (main ? 1 : ph(t, c.six - 0.2 + (k - 1) * 0.14, 0.5));
          const y = 1206 + 72 * k;
          swatch(ctx, I, k, 70, 230, y - 13, a);
          txt(ctx, tr.id, 268, y, { size: 40, weight: 500, color: I.text, alpha: a });
          txt(ctx, tr.rule, 380, y, { size: 40, color: I.text, alpha: a });
          txt(ctx, (tr.off > 0 ? "+" : "\u2212") + Math.abs(tr.off).toFixed(1), W - 70, y, {
            size: 40,
            color: I.text,
            align: "right",
            alpha: a,
          });
        });
      }
      // its width, in millimetres and then in pixels
      const mm = ph(t, c.mm - 0.1, 0.45);
      const pxA = ph(t, c.px - 0.1, 0.45);
      const goldOr = (a, o) => {
        // gold while it is the thing to look at, ink once the effect arrives
        if (toInk < 1) a({ ...o, color: I.gold, alpha: o.alpha * (1 - toInk) });
        if (toInk > 0) a({ ...o, color: I.text, alpha: o.alpha * toInk });
      };
      goldOr((o) => txt(ctx, "0.38 mm", 64, 216, o), { size: 124, weight: 300, alpha: mm });
      goldOr((o) => txt(ctx, "8.7 pixels", W - 68, 216, o), { size: 64, weight: 300, align: "right", alpha: pxA });
      goldOr((o) => dimension(ctx, bandX[0], bandX[1], A.y - 30, o.color, o.alpha, (t - c.px) / 0.09 + 1), {
        alpha: mm,
      });
      // the median reported effect, on the same grid
      const eff = ph(t, c.effect - 0.2, 0.5);
      if (eff > 0.004) {
        kicker(ctx, I, "Median reported treatment difference", 70, 1052, { alpha: eff });
        raster(ctx, closeB, WIN.rowsA, WIN.rowsA + ROWS_B, eff, 1);
        through(ctx, closeB, B, G.lines[2], { w: 5, alpha: eff });
        const mv = ph(t, c.moves - 0.05, 0.8, "in-out-cubic");
        const dx = EFFECT_PX * PXS * mv;
        if (mv > 0) through(ctx, closeB, B, G.lines[2], { w: 6, alpha: 1, color: I.gold, dx });
        dimension(ctx, lineX, lineX + dx, B.y - 30, I.gold, mv > 0 ? 1 : 0, (t - c.five) / 0.1 + 1);
        txt(ctx, "0.21 mm", 64, 1170, { size: 124, weight: 300, color: I.gold, alpha: ph(t, c.moves, 0.45) });
        txt(ctx, "4.9 pixels", W - 68, 1170, {
          size: 64,
          weight: 300,
          color: I.gold,
          align: "right",
          alpha: ph(t, c.five - 0.1, 0.45),
        });
        txt(ctx, "A difference of 31.0 mm³, as a movement of the boundary", 70, B.y + B.h + 50, {
          size: 32,
          color: I.muted,
          alpha: ph(t, c.effect + 0.5, 0.5),
        });
        // and set inside the band it was measured in
        const up = ph(t, c.five + 1.0, 0.9, "in-out-cubic");
        if (up > 0) {
          const y = lerp(B.y - 30, A.y + A.h * 0.5, up);
          ctx.save();
          ctx.globalAlpha = sm(0, 0.15, up);
          ctx.fillStyle = I.gold;
          ctx.fillRect(lineX, y - 9, EFFECT_PX * PXS, 18);
          ctx.fillRect(lineX - 3, y - 26, 6, 52);
          ctx.fillRect(lineX + EFFECT_PX * PXS - 3, y - 26, 6, 52);
          ctx.restore();
        }
      }
    },
    { x: 0, y: 0, w: W, h: H },
  );
  M.set(cv.el, { opacity: 0 });
  tl.set(cv.el, { opacity: 1 }, Math.max(0, t0 - 0.1));
  return [cv.el];
}

// ---------------------------------------------------------------- 5. the rota
// Study H, as the paper describes it: surgery in blocks by arm, tracing shared
// by day of sacrifice, so each person traced one arm. The days and the three
// animals a day are illustrative.
const DAYS = [0, 0, 1, 1, 0, 0, 1, 1]; // 0 treated, 1 vehicle; also who traced
const ALIAS = [
  { label: "One tracer", a: 0, text: "0" },
  { label: "Study C", a: 0.62, text: "0.62" },
  { label: "Study F", a: 0.35, text: "0.35" },
  { label: "Study H", a: 1, text: "1.00" },
];

export function rota({ b, t0, t1, tl, W, H, scene, cue }) {
  const I = inks(scene);
  const G = geo();
  const c = Object.fromEntries(
    ["one", "habit", "three", "two", "day", "surgery", "treatment", "single"].map((k) => [k, cue(b[k])]),
  );
  const rowY = (k) => 252 + 100 * k;
  const gs = 6.6; // px per mm for the small sections
  const o1 = G.outlines[0];
  const core = pathOf(o1.poly);
  const inner = pathOf(o1.inner, false);
  const glyph = (ctx, x, y, alpha, dashed, jit) => {
    if (alpha <= 0.004) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.scale(gs * (jit < 0.5 ? 1 : -1), gs);
    ctx.fillStyle = I.ground;
    ctx.fill(G.brainPath);
    ctx.fillStyle = I.text;
    ctx.globalAlpha = alpha * STAIN;
    ctx.fill(G.brainPath);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = I.ground;
    ctx.fill(core);
    ctx.strokeStyle = I.text;
    ctx.lineWidth = 1.6 / gs;
    ctx.stroke(G.brainPath);
    // the line somebody drew on it: solid in one hand, dashed in the other
    ctx.lineWidth = 3.4 / gs;
    if (dashed > 0.5) ctx.setLineDash([7 / gs, 5 / gs]);
    ctx.stroke(inner);
    ctx.restore();
  };
  const cv = C.canvas(
    tl,
    scene,
    (ctx, t) => {
      if (t < t0 - 0.1 || t > t1 + 0.5) return;
      const on = ph(t, t0 + 0.05, 0.5);
      const shared = ph(t, c.three - 0.2, 0.4);
      kicker(ctx, I, "The original tracing rota", 70, 98, { alpha: on });
      txt(ctx, "Traced by one person", W - 70, 98, {
        size: 34,
        color: I.muted,
        align: "right",
        alpha: on * (1 - shared),
      });
      txt(ctx, "Study H", W - 70, 98, { size: 40, weight: 500, color: I.text, align: "right", alpha: shared });
      const arms = ph(t, c.surgery - 0.15, 0.4);
      const heads = [
        ["Day", 70, on],
        ["Sections", 200, on],
        ["Arm", 620, arms],
        ["Traced by", 836, on],
      ];
      for (const [s, x, a] of heads) txt(ctx, s, x, 176, { size: 32, color: I.muted, alpha: a });
      const pair = ph(t, c.single - 0.5, 0.5);
      line(ctx, 620, 190, 760, 190, I.gold, 4, pair);
      line(ctx, 836, 190, 1010, 190, I.gold, 4, pair);
      line(ctx, 70, 198, W - 70, 198, I.text, 2, on * 0.6);
      DAYS.forEach((arm, k) => {
        const y = rowY(k);
        const a = ph(t, t0 + 0.1 + k * 0.07, 0.45);
        // the second person's days, from "two people shared the tracing by day"
        const dashed = arm ? ph(t, lerp(c.two, c.day, k / 7) - 0.1, 0.3) : 0;
        const armA = ph(t, lerp(c.surgery, c.treatment, k / 7) - 0.1, 0.35);
        if (arm) {
          ctx.save();
          ctx.globalAlpha = armA * 0.07;
          ctx.fillStyle = I.text;
          ctx.fillRect(50, y - 50, W - 100, 100);
          ctx.restore();
        }
        txt(ctx, String(k + 1), 84, y + 16, { size: 46, weight: 300, color: I.text, alpha: a });
        for (let g = 0; g < 3; g++) glyph(ctx, 258 + g * 124, y, a, dashed, M.hash(k * 9 + g));
        txt(ctx, arm ? "Vehicle" : "Treated", 620, y + 13, { size: 38, color: I.text, alpha: armA });
        line(ctx, 836, y, 1010, y, I.text, 5, a * (1 - dashed));
        line(ctx, 836, y, 1010, y, I.text, 5, a * dashed, [16, 10]);
        line(ctx, 70, y + 50, W - 70, y + 50, I.hair, 1.5, a);
      });
      // the aliasing coefficient: how far the rota follows the arm
      const al = ph(t, c.one + 0.3, 0.45);
      kicker(ctx, I, "Aliasing coefficient", 70, 1128, { alpha: al });
      ALIAS.forEach((r, k) => {
        const y = 1216 + k * 104;
        const a = k === 0 ? al : ph(t, c.three - 0.1 + (k - 1) * 0.12, 0.4);
        const grow =
          k === 0 ? 0 : M.ease("out-cubic")(ph(t, c.treatment - 0.2 + (k - 1) * 0.15, 0.8)) * r.a;
        const gold = k === 3 ? ph(t, c.single - 0.5, 0.5) : 0;
        txt(ctx, r.label, 70, y + 14, { size: 40, color: I.text, alpha: a });
        line(ctx, 330, y - 26, 330, y + 26, I.text, 2.5, a);
        const x1 = 330 + grow * 540;
        ctx.save();
        ctx.globalAlpha = a * (1 - gold);
        ctx.fillStyle = I.text;
        ctx.fillRect(330, y - 20, x1 - 330, 40);
        ctx.globalAlpha = a * gold;
        ctx.fillStyle = I.gold;
        ctx.fillRect(330, y - 20, x1 - 330, 40);
        ctx.restore();
        const shown = k === 0 ? "0" : grow >= r.a - 0.004 ? r.text : grow.toFixed(2);
        const va = k === 0 ? al : ph(t, c.treatment - 0.2 + (k - 1) * 0.15, 0.3);
        if (gold < 1) txt(ctx, shown, x1 + 22, y + 17, { size: 50, weight: 300, color: I.text, alpha: va * (1 - gold) });
        if (gold > 0) txt(ctx, shown, x1 + 22, y + 17, { size: 50, weight: 300, color: I.gold, alpha: va * gold });
      });
    },
    { x: 0, y: 0, w: W, h: H },
  );
  M.set(cv.el, { opacity: 0 });
  tl.set(cv.el, { opacity: 1 }, Math.max(0, t0 - 0.1));
  return [cv.el];
}

// ---------------------------------------------------------------- 6. the authors, and their last sentence
export function credits({ b, t0, tl, A, W, scene, img, cue }) {
  const size = 250;
  const els = [];
  const school = text(scene, "kicker", A.people[b.people[0]].school, {});
  M.set(school, { x: 70, y: 96, opacity: 0 });
  M.appear(tl, school, t0 + 0.1, { dur: 0.5 });
  els.push(school);
  b.people.forEach((id, i) => {
    const who = A.people[id];
    const row = M.layer(scene, 70, 170 + i * 296);
    const face = img({ headshot: id });
    face.classList.add("headshot");
    Object.assign(face.style, { position: "absolute", left: "0", top: "0", width: `${size}px`, height: `${size}px` });
    row.appendChild(face);
    const w = W - 140 - size - 44;
    text(row, "person-name big", who.name, { left: `${size + 44}px`, top: "44px", width: `${w}px`, textAlign: "left" });
    text(row, "person-title", who.title, {
      left: `${size + 44}px`,
      top: "122px",
      width: `${w}px`,
      textAlign: "left",
      fontSize: "32px",
    });
    M.set(row, { opacity: 0 });
    M.appear(tl, row, cue(b.names[i]) - 0.1, { dur: 0.5 });
    els.push(row);
  });
  const box = text(scene, "statement", "", { width: `${W - 140}px` });
  const body = M.el("div", { class: "statement-text" }, box);
  Object.assign(body.style, { fontSize: "84px", textWrap: "nowrap" });
  b.lines.forEach((l, i) => {
    const span = M.el("div", { text: l }, body);
    if (i === b.lines.length - 1) span.classList.add("gold");
  });
  M.set(box, { x: 70, y: 1110, opacity: 0 });
  M.appear(tl, box, cue(b.conclude), { dur: 0.6 });
  els.push(box);
  return els;
}
