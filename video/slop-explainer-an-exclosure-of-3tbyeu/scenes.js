// An Exclosure of Record, explained: one painted sign panel sampled at 200
// points (a 20 x 10 lattice, one random point per cell), carried from the
// town's 203 walls to the three lease classes and back to one wall.
//
// The scenes from `district` to `coat` are one continuous picture: each ends on
// exactly the frame the next one opens on, so they return nothing for the
// engine to fade and hide themselves at the cut (`cutAt`). The marks are drawn
// on canvases as pure functions of t; the type is DOM on top.
//
// Every number on screen is the paper's: 203 walls, 52 sign walls, 200 points
// per panel, eight cover classes, 14 / 7 / 31 walls by lease status, and Table
// 1's mean cover by lease status (legible paint 17.4 / 11.9 / 38.6, overpaint
// 31.7 / 46.2 / 4.1). Each class panel holds the table's shares rounded to whole
// points of 200. Which wall is which, the sign's lettering and where each class
// sits on a panel are illustrative.

import * as M from "./kit/motion/motion.js";
import * as C from "./kit/motion/canvas.js";
import { text, figure } from "./kit/beats.js";

const OUT = 0.45; // beats.js: a beat's t1 is this long before the next one starts
const cutAt = (t1) => t1 + OUT;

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
const CLASSES = [
  "Legible paint",
  "Residual paint",
  "Overpaint",
  "Bare masonry",
  "Repointing",
  "Biological crust",
  "Efflorescence",
  "Fixture",
];
// Table 1: mean cover (% of points) by lease status, in CLASSES order
const TABLE = {
  none: [17.4, 16.8, 31.7, 21.0, 6.0, 5.2, 1.0, 0.9],
  released: [11.9, 9.6, 46.2, 18.4, 7.7, 4.1, 1.3, 0.8],
  unreleased: [38.6, 21.3, 4.1, 22.8, 3.9, 7.6, 1.2, 0.5],
};
const GROUPS = [
  { key: "none", label: "No lease of record", n: 31 },
  { key: "released", label: "Released lease", n: 7 },
  { key: "unreleased", label: "Unreleased lease of record", n: 14 },
];
const COLS = 20;
const ROWS = 10;
const NPTS = COLS * ROWS;

// shares of 200 points, by largest remainder
function toPoints(pcts) {
  const raw = pcts.map((p) => (p / 100) * NPTS);
  const out = raw.map(Math.floor);
  let left = NPTS - out.reduce((a, b) => a + b, 0);
  const order = raw.map((x, i) => [x - Math.floor(x), i]).sort((a, b) => b[0] - a[0]);
  for (const [, i] of order) if (left-- > 0) out[i]++;
  return out;
}

// ---------------------------------------------------------------- geometry
// the big panel of `quadrat` (and the end of the push-in in `district`)
const quadRect = (W, H) => {
  const w = Math.min(1120, W - 800);
  return { x: 70, y: (H - w / 2) / 2, w, h: w / 2 };
};
// the three class panels of `sort`, `cover` and `coat`
const PW = 540;
const PH = 270;
const panelRects = (W) => {
  const gap = 80;
  const x0 = (W - (3 * PW + 2 * gap)) / 2;
  return GROUPS.map((_, k) => ({ x: x0 + k * (PW + gap), y: 250, w: PW, h: PH }));
};
const lerpRect = (a, b, p) => ({
  x: M.lerp(a.x, b.x, p),
  y: M.lerp(a.y, b.y, p),
  w: M.lerp(a.w, b.w, p),
  h: M.lerp(a.h, b.h, p),
});
// a zoom between two rects, even in scale (logarithmic)
function zoomRect(a, b, p) {
  const s = Math.exp(M.lerp(0, Math.log(b.w / a.w), p));
  const w = a.w * s;
  const h = a.h * s;
  // the rect's corner travels in step with the scale, so the move reads as one
  const q = (s - 1) / (b.w / a.w - 1 || 1);
  return { x: M.lerp(a.x, b.x, q), y: M.lerp(a.y, b.y, q), w, h };
}

// ---------------------------------------------------------------- the example wall
// regions in panel fractions (u across, v down)
const ART = {
  sign: [0.05, 0.14, 0.7, 0.74],
  legibleTo: 0.44,
  coat: [0.66, 0, 1, 1],
  crust: { u: 0.1, v: 0.9, ru: 0.1, rv: 0.17 },
  repoint: [0.24, 0.84, 0.5, 1],
  efflor: [0.54, 0.8, 0.62, 0.97],
  fixture: [0.575, 0.03, 0.625, 0.12],
};
const inBox = (u, v, b) => u >= b[0] && u <= b[2] && v >= b[1] && v <= b[3];
// the class a point lands in, on the example wall
function classAt(u, v) {
  if (inBox(u, v, ART.fixture)) return 7;
  if (inBox(u, v, ART.coat)) return 2;
  const c = ART.crust;
  if (((u - c.u) / c.ru) ** 2 + ((v - c.v) / c.rv) ** 2 <= 1) return 5;
  if (inBox(u, v, ART.repoint)) return 4;
  if (inBox(u, v, ART.efflor)) return 6;
  if (inBox(u, v, ART.sign)) return u < ART.legibleTo ? 0 : 1;
  return 3;
}

function bricks(ctx, R, I, alpha, color) {
  if (alpha <= 0.01) return;
  const n = 16;
  const course = R.h / n;
  const bw = course * 2.7;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color ?? I.hair;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 1; i < n; i++) {
    ctx.moveTo(R.x, R.y + i * course);
    ctx.lineTo(R.x + R.w, R.y + i * course);
  }
  for (let i = 0; i < n; i++) {
    const off = (i % 2) * (bw / 2);
    for (let x = R.x + off + bw; x < R.x + R.w - 1; x += bw) {
      ctx.moveTo(x, R.y + i * course);
      ctx.lineTo(x, R.y + (i + 1) * course);
    }
  }
  ctx.stroke();
  ctx.restore();
}

const sub = (R, b) => ({
  x: R.x + b[0] * R.w,
  y: R.y + b[1] * R.h,
  w: (b[2] - b[0]) * R.w,
  h: (b[3] - b[1]) * R.h,
});
const clipTo = (ctx, r) => {
  ctx.beginPath();
  ctx.rect(r.x, r.y, r.w, r.h);
  ctx.clip();
};

// the brick detail fades in as a wall grows: at tile size it would be grey mush
const detail = (R) => M.clamp((R.h - 50) / 220, 0, 1);

// The example wall at rect R. opts: legibleTo (how far the lettering reads),
// coat (draw the later coat), coatTo (0..1: how far across a roller has laid
// a coat over the whole panel), outline colour.
function drawWall(ctx, R, I, opts = {}) {
  const legTo = opts.legibleTo ?? ART.legibleTo;
  ctx.save();
  ctx.fillStyle = I.ground;
  ctx.fillRect(R.x, R.y, R.w, R.h);
  bricks(ctx, R, I, detail(R));
  // repointing: newer mortar, drawn darker
  if (opts.repoint !== false) {
    ctx.save();
    clipTo(ctx, sub(R, ART.repoint));
    bricks(ctx, R, I, 0.5 * M.clamp((R.h - 40) / 120, 0, 1), I.ink);
    ctx.restore();
  }
  // the sign's painted ground and lettering
  const S = sub(R, ART.sign);
  const legW = (legTo - ART.sign[0]) * R.w;
  ctx.fillStyle = I.gold;
  ctx.globalAlpha = 0.3;
  ctx.fillRect(S.x, S.y, legW, S.h);
  ctx.globalAlpha = 0.12;
  ctx.fillRect(S.x + legW, S.y, S.w - legW, S.h);
  ctx.globalAlpha = 1;
  const big = Math.min(0.2 * R.h, 0.58 * R.w);
  ctx.font = `700 ${big}px "Public Sans"`;
  const w1 = ctx.measureText("DRY GOODS").width;
  const f1 = big * Math.min(1, (S.w * 0.86) / w1);
  const draw = (alpha, clip) => {
    ctx.save();
    clipTo(ctx, clip);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = I.text;
    ctx.textBaseline = "alphabetic";
    ctx.font = `700 ${f1}px "Public Sans"`;
    ctx.fillText("DRY GOODS", S.x + S.w * 0.06, S.y + S.h * 0.48);
    ctx.font = `600 ${f1 * 0.56}px "Public Sans"`;
    ctx.fillText("& HARDWARE", S.x + S.w * 0.06, S.y + S.h * 0.82);
    ctx.restore();
  };
  draw(0.85, { x: S.x, y: S.y, w: legW, h: S.h });
  draw(0.2, { x: S.x + legW, y: S.y, w: S.w - legW, h: S.h });
  // efflorescence: a salt bloom, stippled
  const E = sub(R, ART.efflor);
  ctx.fillStyle = I.muted;
  for (let i = 0; i < 46; i++) {
    const r = Math.max(0.6, R.h * 0.004);
    ctx.globalAlpha = 0.6;
    ctx.beginPath();
    ctx.arc(E.x + M.hash(i * 3 + 1) * E.w, E.y + M.hash(i * 3 + 2) * E.h, r, 0, 7);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // biological crust: lichen thalli, one filled path so overlaps don't darken
  const c = ART.crust;
  ctx.save();
  clipTo(ctx, R);
  ctx.beginPath();
  for (let i = 0; i < 9; i++) {
    const a = M.hash(i * 5 + 11) * Math.PI * 2;
    const d = Math.sqrt(M.hash(i * 5 + 12)) * 0.75;
    const x = R.x + (c.u + Math.cos(a) * c.ru * d) * R.w;
    const y = R.y + (c.v + Math.sin(a) * c.rv * d) * R.h;
    const r = (0.25 + 0.3 * M.hash(i * 5 + 13)) * c.ru * R.w;
    ctx.moveTo(x + r, y);
    ctx.arc(x, y, r, 0, Math.PI * 2);
  }
  ctx.globalAlpha = 0.28;
  ctx.fillStyle = I.text;
  ctx.fill();
  ctx.restore();
  ctx.globalAlpha = 1;
  // a fixture: a lamp bracket
  const F = sub(R, ART.fixture);
  ctx.fillStyle = I.ground;
  ctx.strokeStyle = I.ink;
  ctx.lineWidth = Math.max(1, R.h * 0.004);
  ctx.fillRect(F.x, F.y, F.w, F.h);
  ctx.strokeRect(F.x, F.y, F.w, F.h);
  // the later coat over the right of the panel
  if (opts.coat !== false) {
    const K = sub(R, ART.coat);
    ctx.fillStyle = I.ground;
    ctx.fillRect(K.x, K.y, K.w, K.h);
    ctx.fillStyle = I.hair;
    ctx.fillRect(K.x, K.y, K.w, K.h);
  }
  // a roller's coat over the whole panel
  if (opts.coatTo > 0) {
    const w = R.w * opts.coatTo;
    ctx.fillStyle = I.ground;
    ctx.fillRect(R.x, R.y, w, R.h);
    ctx.fillStyle = I.hair;
    ctx.fillRect(R.x, R.y, w, R.h);
  }
  ctx.strokeStyle = opts.outline ?? I.ink;
  ctx.lineWidth = opts.lineWidth ?? 2;
  ctx.strokeRect(R.x, R.y, R.w, R.h);
  ctx.restore();
}

// any other wall, at tile size: brick, and a sign if it has one
function drawTile(ctx, R, I, { sign = 0, seed = 0, alpha = 1, outline } = {}) {
  if (alpha <= 0.001) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = I.ground;
  ctx.fillRect(R.x, R.y, R.w, R.h);
  ctx.strokeStyle = I.hair;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 1; i < 4; i++) {
    ctx.moveTo(R.x, R.y + (i * R.h) / 4);
    ctx.lineTo(R.x + R.w, R.y + (i * R.h) / 4);
  }
  ctx.stroke();
  if (sign > 0) {
    const u0 = 0.06 + 0.2 * M.hash(seed * 7 + 1);
    const w = 0.45 + 0.3 * M.hash(seed * 7 + 2);
    const v0 = 0.12 + 0.2 * M.hash(seed * 7 + 3);
    const h = 0.42 + 0.2 * M.hash(seed * 7 + 4);
    const s = {
      x: R.x + u0 * R.w,
      y: R.y + v0 * R.h,
      w: Math.min(w, 0.94 - u0) * R.w,
      h: Math.min(h, 0.92 - v0) * R.h,
    };
    ctx.globalAlpha = alpha * sign * 0.32;
    ctx.fillStyle = I.gold;
    ctx.fillRect(s.x, s.y, s.w, s.h);
    ctx.globalAlpha = alpha * sign * 0.8;
    ctx.fillStyle = I.text;
    ctx.fillRect(s.x + s.w * 0.1, s.y + s.h * 0.22, s.w * 0.78, s.h * 0.22);
    ctx.fillRect(s.x + s.w * 0.1, s.y + s.h * 0.58, s.w * 0.5, s.h * 0.14);
  }
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = outline ?? I.ink;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(R.x, R.y, R.w, R.h);
  ctx.restore();
}

// ---------------------------------------------------------------- point marks
// one mark per cover class: gold for paint, ink for the wall, muted for the rest
function mark(ctx, k, x, y, r, I, alpha = 1, halo = true) {
  if (alpha <= 0.001) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  if (halo) {
    ctx.fillStyle = I.ground;
    ctx.beginPath();
    ctx.arc(x, y, r + 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  const lw = Math.max(2, r * 0.42);
  ctx.lineWidth = lw;
  const disc = (c) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  };
  const ring = (c) => {
    ctx.strokeStyle = c;
    ctx.beginPath();
    ctx.arc(x, y, r - lw / 2, 0, Math.PI * 2);
    ctx.stroke();
  };
  if (k === 0) disc(I.gold);
  else if (k === 1) ring(I.gold);
  else if (k === 2) disc(I.text);
  else if (k === 3) ring(I.text);
  else if (k === 4) {
    ctx.fillStyle = I.text;
    ctx.fillRect(x - r * 0.85, y - r * 0.85, r * 1.7, r * 1.7);
  } else if (k === 5) disc(I.muted);
  else if (k === 6) ring(I.muted);
  else if (k === 7) {
    ctx.strokeStyle = I.text;
    ctx.beginPath();
    ctx.moveTo(x - r * 0.8, y - r * 0.8);
    ctx.lineTo(x + r * 0.8, y + r * 0.8);
    ctx.moveTo(x + r * 0.8, y - r * 0.8);
    ctx.lineTo(x - r * 0.8, y + r * 0.8);
    ctx.stroke();
  } else {
    // not yet classified
    ctx.fillStyle = I.text;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.55, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// 200 points, one at random within each cell of the 20 x 10 lattice
function lattice(seed) {
  const r = C.rng(seed);
  const pts = [];
  for (let c = 0; c < COLS; c++)
    for (let w = 0; w < ROWS; w++)
      pts.push({ c, w, u: (c + 0.18 + 0.64 * r()) / COLS, v: (w + 0.18 + 0.64 * r()) / ROWS });
  return pts;
}

// a class panel: Table 1's shares as whole points; the overpaint a coat laid
// from the left (column by column), the paint gathered where the sign is
function classPanel(key, seed) {
  const counts = toPoints(TABLE[key]);
  const pts = lattice(seed);
  const nOver = counts[2];
  pts.slice(0, nOver).forEach((p) => (p.k = 2));
  const rest = pts.slice(nOver);
  const c0 = (nOver / ROWS + COLS) / 2;
  const dist = (p) =>
    Math.hypot(p.c + 0.5 - c0, (p.w + 0.5 - 4.6) * 1.9) + 1.6 * M.hash(seed + p.c * 31 + p.w);
  const byDist = [...rest].sort((a, b) => dist(a) - dist(b));
  byDist.slice(0, counts[0]).forEach((p) => (p.k = 0));
  byDist.slice(counts[0], counts[0] + counts[1]).forEach((p) => (p.k = 1));
  const others = byDist
    .slice(counts[0] + counts[1])
    .sort((a, b) => M.hash(seed * 3 + a.c * 17 + a.w) - M.hash(seed * 3 + b.c * 17 + b.w));
  let i = 0;
  for (const k of [3, 4, 5, 6, 7]) for (let n = 0; n < counts[k]; n++) others[i++].k = k;
  return { counts, pts, nOver };
}
const PANELS = GROUPS.map((g, k) => classPanel(g.key, 101 + k * 17));

// the roller that lays a coat: a sleeve the height of the wall and its handle
function roller(ctx, x, R, I, alpha = 1) {
  if (alpha <= 0.001) return;
  const sw = Math.max(12, R.w * 0.022);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = I.ground;
  ctx.strokeStyle = I.text;
  ctx.lineWidth = 2.5;
  const top = R.y - 10;
  const h = R.h + 20;
  ctx.fillRect(x - sw / 2, top, sw, h);
  ctx.strokeRect(x - sw / 2, top, sw, h);
  ctx.fillStyle = I.hair;
  ctx.fillRect(x - sw / 2, top, sw, h);
  // the frame and handle, off to the right
  const hx = x + sw / 2;
  const my = top + h / 2;
  ctx.beginPath();
  ctx.moveTo(hx, top + 6);
  ctx.lineTo(hx + sw * 1.4, top + 6);
  ctx.lineTo(hx + sw * 1.4, my);
  ctx.lineTo(hx + sw * 3.2, my);
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.lineWidth = sw * 0.9;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(hx + sw * 3.6, my);
  ctx.lineTo(hx + sw * 6.2, my);
  ctx.stroke();
  ctx.restore();
}

// ---------------------------------------------------------------- DOM helpers
const hidden = (el) => (M.set(el, { opacity: 0 }), el);
function label(scene, s, x, y, style = {}) {
  const d = text(scene, "", s, {
    fontSize: "34px",
    fontWeight: "400",
    whiteSpace: "nowrap",
    color: "var(--video-text)",
    ...style,
  });
  M.set(d, { x, y });
  return hidden(d);
}
// show at t (a hard cut when dur is 0)
const on = (tl, els, t, dur = 0) =>
  dur ? tl.to(els, { opacity: 1 }, t, { dur }) : tl.set(els, { opacity: 1 }, t);
const off = (tl, els, t, dur = 0) =>
  dur ? tl.to(els, { opacity: 0 }, t, { dur }) : tl.set(els, { opacity: 0 }, t);

// a scene-sized canvas drawn only while its scene is up
function sheet(tl, scene, W, H, from, to, draw) {
  const cv = C.canvas(
    tl,
    scene,
    (ctx, t, size) => {
      if (t < from - 0.05 || t > to + 0.05) return;
      draw(ctx, t, size);
    },
    { x: 0, y: 0, w: W, h: H },
  );
  M.set(cv.el, { opacity: 0 });
  return cv.el;
}

// the headers and gauges over and under the three class panels; `rows` names
// which gauges to build ("legible", "overpaint")
function panelType(scene, W, rows) {
  const rects = panelRects(W);
  return GROUPS.map((g, k) => {
    const R = rects[k];
    const head = label(scene, g.label, R.x, R.y - 104, { fontSize: "36px" });
    const headGold = label(scene, g.label, R.x, R.y - 104, {
      fontSize: "36px",
      color: "var(--video-accent)",
    });
    const n = label(scene, `${g.n} walls`, R.x, R.y - 56, {
      fontSize: "30px",
      color: "var(--video-text-2)",
    });
    const gauges = {};
    rows.forEach((row, j) => {
      const y = R.y + R.h + 34 + j * 112;
      const name = label(scene, row === "legible" ? "Legible paint" : "Overpaint", R.x, y + 14, {
        fontSize: "32px",
        color: "var(--video-text-2)",
      });
      const value = label(scene, "—", R.x, y - 2, {
        fontSize: "56px",
        fontWeight: "300",
        width: `${R.w}px`,
        textAlign: "right",
        fontVariantNumeric: "tabular-nums",
        color: row === "legible" ? "var(--video-accent)" : "var(--video-text)",
      });
      const track = M.el("div", { class: "layer" }, scene);
      Object.assign(track.style, {
        width: `${R.w}px`,
        height: "12px",
        background: "var(--hairline)",
      });
      M.set(track, { x: R.x, y: y + 72 });
      hidden(track);
      const fill = M.el("div", { class: "layer" }, scene);
      Object.assign(fill.style, {
        width: `${R.w}px`,
        height: "12px",
        background: row === "legible" ? "var(--video-accent)" : "var(--video-text)",
      });
      M.set(fill, { x: R.x, y: y + 72, scaleX: 0 });
      hidden(fill);
      gauges[row] = { name, value, track, fill, all: [name, value, track, fill] };
    });
    return { head, headGold, n, gauges, R };
  });
}
// a gauge reading `v` per cent: the bar grows and the number counts up from t
function readGauge(tl, g, v, t, { dur = 1.2, instant = false } = {}) {
  const e = M.ease("out-cubic");
  if (instant) {
    M.set(g.fill, { scaleX: v / 100 });
    g.value.textContent = figure(v, { format: "decimal", suffix: "%" });
    return;
  }
  tl.to(g.fill, { scaleX: v / 100 }, t, { dur, ease: "out-cubic" });
  tl.draw((now) => {
    if (now < t) {
      g.value.textContent = "\u2014";
      return;
    }
    const p = M.clamp((now - t) / dur, 0, 1);
    g.value.textContent = figure(v * e(p), { format: "decimal", suffix: "%" });
  });
}

// ---------------------------------------------------------------- the town's walls
const DIST = { cols: 15, n: 203, tw: 64, th: 32, gx: 12, gy: 14, target: 6 * 15 + 7 };
function districtTiles(H) {
  const { cols, n, tw, th, gx, gy } = DIST;
  const rows = Math.ceil(n / cols);
  const gh = rows * (th + gy) - gy;
  const y0 = (H - gh) / 2;
  const x0 = 90;
  // 52 sign walls, the target among them
  const order = Array.from({ length: n }, (_, i) => i)
    .filter((i) => i !== DIST.target)
    .sort((a, b) => M.hash(a * 13 + 5) - M.hash(b * 13 + 5));
  const signs = new Set([DIST.target, ...order.slice(0, 51)]);
  return Array.from({ length: n }, (_, i) => ({
    i,
    R: { x: x0 + (i % cols) * (tw + gx), y: y0 + Math.floor(i / cols) * (th + gy), w: tw, h: th },
    sign: signs.has(i),
  }));
}

export function district({ b, t0, t1, tl, W, H, scene, cue }) {
  const I = inks(scene);
  const tiles = districtTiles(H);
  const signs = tiles.filter((x) => x.sign);
  const tIn = cue(b.at) + 0.1;
  const tSigns = cue(b.signs);
  const tPush = cue(b.push) - 0.15;
  const cut = cutAt(t1);
  const tDim = tPush - 0.5;
  const Q = quadRect(W, H);
  const target = tiles[DIST.target];
  const signRank = new Map(
    [...signs].sort((a, b) => M.hash(a.i * 3 + 2) - M.hash(b.i * 3 + 2)).map((x, k) => [x.i, k]),
  );
  const cv = sheet(tl, scene, W, H, t0, cut, (ctx, t) => {
    const p = C.phase(t, tPush, cut - tPush, "in-out-cubic");
    // the camera: the target tile's rect, carried to the quadrat panel
    const TR = zoomRect(target.R, Q, p);
    const s = TR.w / target.R.w;
    const view = (R) => ({
      x: TR.x + (R.x - target.R.x) * s,
      y: TR.y + (R.y - target.R.y) * s,
      w: R.w * s,
      h: R.h * s,
    });
    const dim = 1 - 0.75 * C.phase(t, tDim, 0.5, "out-cubic");
    for (const x of tiles) {
      if (x === target) continue;
      const a = C.phase(t, tIn + 2.6 * (x.i / DIST.n) + 0.2 * M.hash(x.i), 0.3, "out-cubic");
      if (a <= 0) continue;
      const R = view(x.R);
      if (R.x > W || R.y > H || R.x + R.w < 0 || R.y + R.h < 0) continue;
      R.y -= (1 - a) * 12;
      const sg = x.sign ? C.phase(t, tSigns + 0.8 * (signRank.get(x.i) / 52), 0.3) : 0;
      drawTile(ctx, R, I, { sign: sg, seed: x.i, alpha: a * dim });
    }
    // the target: the example wall at whatever size the camera gives it
    const a = C.phase(t, tIn + 2.6 * (target.i / DIST.n), 0.3, "out-cubic");
    if (a > 0) {
      const sg = C.phase(t, tSigns + 0.8 * (signRank.get(target.i) / 52), 0.3);
      ctx.save();
      ctx.globalAlpha = a;
      if (sg < 1 && p === 0) drawTile(ctx, TR, I, { sign: 0, alpha: 1 });
      if (sg > 0) {
        ctx.globalAlpha = a * sg;
        drawWall(ctx, TR, I, { lineWidth: M.lerp(1.5, 2, p) });
      }
      ctx.restore();
    }
  });
  on(tl, cv, t0);
  off(tl, cv, cut);

  // the tally: walls, then sign walls
  const tx = 90 + DIST.cols * (DIST.tw + DIST.gx) + 90;
  const big = (s, y, gold) =>
    label(scene, s, tx, y, {
      fontSize: "150px",
      fontWeight: "300",
      lineHeight: "1",
      fontVariantNumeric: "tabular-nums",
      color: gold ? "var(--video-accent)" : "var(--video-text)",
    });
  const n1 = big("0", H / 2 - 290, false);
  const l1 = label(scene, "exterior walls", tx, H / 2 - 120, { color: "var(--video-text-2)" });
  const n2 = big("52", H / 2 + 10, true);
  const l2 = label(scene, "sign walls", tx, H / 2 + 180, { color: "var(--video-text-2)" });
  on(tl, [n1, l1], tIn, 0.4);
  tl.draw((t) => {
    n1.textContent = String(Math.round(203 * C.phase(t, tIn, 2.8, "out-cubic")));
  });
  M.appear(tl, [n2, l2], tSigns, { dur: 0.5 });
  off(tl, [n1, l1, n2, l2], tDim, 0.4);
  return [];
}

// ---------------------------------------------------------------- one panel, 200 points
export function quadrat({ b, t0, t1, tl, W, H, scene, cue }) {
  const I = inks(scene);
  const Q = quadRect(W, H);
  const pts = lattice(4071).map((p) => ({ ...p, k: classAt(p.u, p.v) }));
  const tLat = cue(b.lattice);
  const tEco = cue(b.ecologist);
  const tPts = cue(b.points);
  const tCls = cue(b.classes);
  const cut = cutAt(t1);
  const r = Q.w / COLS / 4.4;
  // the legend: the eight classes, beside the panel
  const lx = Q.x + Q.w + 90;
  const step = Math.min(78, (Q.h + 40) / 8);
  const ly = Q.y + Q.h / 2 - (step * 8) / 2 + step / 2;
  const legend = CLASSES.map((name, k) =>
    label(scene, name, lx + 56, ly + k * step - 22, { fontSize: "34px" }),
  );
  const legendAt = (k) => tCls + 0.15 + k * 0.14;

  const cv = sheet(tl, scene, W, H, t0, cut, (ctx, t) => {
    drawWall(ctx, Q, I);
    // the ecologist's quadrat: stakes at the corners, a string run round them
    const sq = C.phase(t, tEco, 0.9, "in-out-cubic");
    if (sq > 0) {
      const fadeQ = 1 - C.phase(t, t1, 0.4, "in-cubic");
      const g = 16;
      const box = { x: Q.x - g, y: Q.y - g, w: Q.w + 2 * g, h: Q.h + 2 * g };
      const per = 2 * (box.w + box.h);
      const along = (s) => {
        if (s < box.w) return [box.x + s, box.y];
        s -= box.w;
        if (s < box.h) return [box.x + box.w, box.y + s];
        s -= box.h;
        if (s < box.w) return [box.x + box.w - s, box.y + box.h];
        return [box.x, box.y + box.h - (s - box.w)];
      };
      ctx.save();
      ctx.globalAlpha = fadeQ;
      ctx.strokeStyle = I.gold;
      ctx.lineWidth = 3;
      ctx.beginPath();
      const L = per * sq;
      ctx.moveTo(box.x, box.y);
      for (const c of [box.w, box.w + box.h, 2 * box.w + box.h, per]) {
        const [x, y] = along(Math.min(c, L) - (Math.min(c, L) === per ? 1e-6 : 0));
        ctx.lineTo(x, y);
        if (c >= L) break;
      }
      ctx.stroke();
      ctx.fillStyle = I.gold;
      [0, box.w, box.w + box.h, 2 * box.w + box.h].forEach((c, j) => {
        const a = C.phase(t, tEco + 0.9 * (c / per), 0.2, "out-back");
        if (!a) return;
        const [x, y] = along(c);
        ctx.beginPath();
        ctx.arc(x, y, 10 * a, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    }
    const fade = 1 - C.phase(t, t1, 0.4, "in-cubic");
    // the lattice draws on, column lines then row lines
    ctx.save();
    ctx.globalAlpha = 0.9 * fade;
    ctx.strokeStyle = I.ink;
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    for (let c = 1; c < COLS; c++) {
      const p = C.phase(t, tLat + c * 0.025, 0.45, "out-cubic");
      if (!p) continue;
      const x = Q.x + (c * Q.w) / COLS;
      ctx.moveTo(x, Q.y);
      ctx.lineTo(x, Q.y + p * Q.h);
    }
    for (let w = 1; w < ROWS; w++) {
      const p = C.phase(t, tLat + 0.2 + w * 0.03, 0.5, "out-cubic");
      if (!p) continue;
      const y = Q.y + (w * Q.h) / ROWS;
      ctx.moveTo(Q.x, y);
      ctx.lineTo(Q.x + p * Q.w, y);
    }
    ctx.stroke();
    ctx.restore();
    // the points drop into their cells, then take their classes column by column
    for (const [i, p] of pts.entries()) {
      const a = C.phase(t, tPts + 0.9 * M.hash(i * 7 + 3), 0.25, "out-cubic");
      if (!a) continue;
      const x = Q.x + p.u * Q.w;
      const y = Q.y + p.v * Q.h - (1 - a) * 14;
      const ct = tCls + 1.1 * (p.c / COLS);
      const k = t >= ct ? p.k : -1;
      const pop = k >= 0 ? 1 + 0.35 * (1 - C.phase(t, ct, 0.25, "out-cubic")) : 1;
      mark(ctx, k, x, y, r * pop, I, a * fade);
    }
    // the legend's marks
    CLASSES.forEach((_, k) => {
      const a = C.phase(t, legendAt(k), 0.35, "out-cubic") * fade;
      mark(ctx, k, lx + 18, ly + k * step, 13, I, a, false);
    });
  });
  on(tl, cv, t0);
  off(tl, cv, cut);
  legend.forEach((el, k) => on(tl, el, legendAt(k), 0.35));
  off(tl, legend, t1, 0.4);
  return [];
}

// ---------------------------------------------------------------- the title search
const DEED = { cols: 13, tw: 112, th: 56, gx: 20, gy: 56, target: 1 * 13 + 6 };
function deedTiles(W) {
  const { cols, tw, th, gx, gy } = DEED;
  const x0 = (W - (cols * (tw + gx) - gx)) / 2;
  const y0 = 96;
  // 14 unreleased, 7 released, 31 none; the example wall has none
  const ids = Array.from({ length: 52 }, (_, i) => i)
    .filter((i) => i !== DEED.target)
    .sort((a, b) => M.hash(a * 29 + 7) - M.hash(b * 29 + 7));
  const status = new Map();
  ids.forEach((i, k) => status.set(i, k < 14 ? "unreleased" : k < 21 ? "released" : "none"));
  status.set(DEED.target, "none");
  return Array.from({ length: 52 }, (_, i) => ({
    i,
    R: { x: x0 + (i % cols) * (tw + gx), y: y0 + Math.floor(i / cols) * (th + gy), w: tw, h: th },
    status: status.get(i),
  }));
}
// a tag under a wall: what the title search returned for it
function tag(ctx, status, x, y, s, I, alpha = 1) {
  if (alpha <= 0.001) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  const w = s * 0.78;
  const h = s;
  const doc = (dx, fill) => {
    const x0 = x - w / 2 + dx;
    const y0 = y - h / 2;
    const f = w * 0.3;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x0 + w - f, y0);
    ctx.lineTo(x0 + w, y0 + f);
    ctx.lineTo(x0 + w, y0 + h);
    ctx.lineTo(x0, y0 + h);
    ctx.closePath();
    ctx.fillStyle = fill ?? I.ground;
    ctx.fill();
    ctx.strokeStyle = fill ? fill : I.text;
    ctx.lineWidth = 2;
    ctx.stroke();
  };
  if (status === "unreleased") doc(0, I.gold);
  else if (status === "released") {
    doc(-w * 0.18, null);
    doc(w * 0.18, null);
    ctx.strokeStyle = I.text;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - w * 0.5, y + h * 0.42);
    ctx.lineTo(x + w * 0.62, y - h * 0.42);
    ctx.stroke();
  } else {
    ctx.strokeStyle = I.muted;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - w * 0.45, y);
    ctx.lineTo(x + w * 0.45, y);
    ctx.stroke();
  }
  ctx.restore();
}
const TAG_TEXT = {
  unreleased: "Lease recorded, never released",
  released: "Lease recorded, later released",
  none: "No lease of record",
};

export function deeds({ b, t0, t1, tl, W, H, scene, cue }) {
  const I = inks(scene);
  const Q = quadRect(W, H);
  const tiles = deedTiles(W);
  const target = tiles[DEED.target];
  const cut = cutAt(t1);
  const tShrink = t0;
  const dShrink = 0.9;
  const tScan = cue(b.search) + 0.1;
  const dScan = Math.min(2.9, t1 - 0.6 - tScan);
  const scanAt = (i) => tScan + dScan * (i / 52);
  const legY = DEED.th + 96 + 4 * (DEED.th + DEED.gy) + 10;
  const legend = ["unreleased", "released", "none"].map((s, k) =>
    label(scene, TAG_TEXT[s], 220, legY + k * 74 - 22),
  );
  const legAt = (k) => tScan + 0.2 + k * 0.35;
  const cv = sheet(tl, scene, W, H, t0, cut + 0.5, (ctx, t) => {
    const p = C.phase(t, tShrink, dShrink, "in-out-cubic");
    for (const x of tiles) {
      if (x === target) continue;
      const d = Math.hypot(x.R.x - target.R.x, x.R.y - target.R.y) / 1600;
      const a = C.phase(t, tShrink + 0.45 + 0.5 * d, 0.35, "out-cubic");
      drawTile(ctx, x.R, I, { sign: 1, seed: x.i + 300, alpha: a });
    }
    drawWall(ctx, zoomRect(Q, target.R, p), I, { lineWidth: M.lerp(2, 1.5, p) });
    // the search runs along the walls; each takes its tag
    const k = Math.floor(((t - tScan) / dScan) * 52);
    if (t >= tScan && k < 52) {
      const R = tiles[M.clamp(k, 0, 51)].R;
      ctx.save();
      ctx.strokeStyle = I.gold;
      ctx.lineWidth = 4;
      ctx.strokeRect(R.x - 6, R.y - 6, R.w + 12, R.h + 12);
      ctx.restore();
    }
    for (const x of tiles) {
      const a = C.phase(t, scanAt(x.i), 0.25, "out-back");
      if (!a) continue;
      tag(ctx, x.status, x.R.x + x.R.w / 2, x.R.y + x.R.h + 30, 30 * a, I, Math.min(1, a));
    }
    // the legend's tags
    ["unreleased", "released", "none"].forEach((s, k) =>
      tag(ctx, s, 180, legY + k * 74, 34, I, C.phase(t, legAt(k), 0.3, "out-cubic")),
    );
  });
  on(tl, cv, t0);
  off(tl, cv, cut);
  legend.forEach((el, k) => on(tl, el, legAt(k), 0.3));
  off(tl, legend, cut);
  return [];
}

// ---------------------------------------------------------------- three kinds of title
export function sort({ b, t0, t1, tl, W, H, scene, cue }) {
  const I = inks(scene);
  const tiles = deedTiles(W);
  const rects = panelRects(W);
  const cut = cutAt(t1);
  const legY = DEED.th + 96 + 4 * (DEED.th + DEED.gy) + 10;
  const legend = ["unreleased", "released", "none"].map((s, k) =>
    label(scene, TAG_TEXT[s], 220, legY + k * 74 - 22),
  );
  on(tl, legend, t0);
  off(tl, legend, t0, 0.25);
  const tGo = {
    unreleased: cue(b.unreleased) + 0.3,
    released: cue(b.released),
    none: cue(b.none),
  };
  const stagger = { unreleased: 0.05, released: 0.05, none: 0.03 };
  // first the search's grid draws together at the foot of the frame, out of the
  // way of the panels the groups gather into
  const k = 0.6;
  const gx0 = (W - (DEED.cols * (DEED.tw + DEED.gx) - DEED.gx)) / 2;
  const gy0 = 96;
  const cx0 = (W - (DEED.cols * (DEED.tw + DEED.gx) - DEED.gx) * k) / 2;
  const cy0 = H - 300;
  const compact = (R) => ({
    x: cx0 + (R.x - gx0) * k,
    y: cy0 + (R.y - gy0) * k,
    w: R.w * k,
    h: R.h * k,
  });
  const tQ = cue(b.question);
  // each group's slots: a block of small walls inside its panel's rect
  const mini = { w: 56, h: 28, gx: 12, gy: 16 };
  const gcols = { none: 8, released: 4, unreleased: 5 };
  const dest = new Map();
  GROUPS.forEach((g, k) => {
    const R = rects[k];
    const mine = tiles.filter((x) => x.status === g.key);
    const cols = gcols[g.key];
    const rows = Math.ceil(mine.length / cols);
    const bw = cols * (mini.w + mini.gx) - mini.gx;
    const bh = rows * (mini.h + mini.gy) - mini.gy;
    mine.forEach((x, j) =>
      dest.set(x.i, {
        x: R.x + (R.w - bw) / 2 + (j % cols) * (mini.w + mini.gx),
        y: R.y + (R.h - bh) / 2 + Math.floor(j / cols) * (mini.h + mini.gy),
        w: mini.w,
        h: mini.h,
        order: j,
      }),
    );
  });
  const type = panelType(scene, W, ["legible"]);
  GROUPS.forEach((g, k) => {
    M.appear(tl, [type[k].head, type[k].n], tGo[g.key] + 0.5, { dur: 0.5, y: 12 });
    on(tl, type[k].gauges.legible.all, tQ + 0.4, 0.5);
  });
  const all = type.flatMap((x) => [x.head, x.n, ...x.gauges.legible.all]);
  off(tl, all, cut);

  const cv = sheet(tl, scene, W, H, t0, cut, (ctx, t) => {
    const frames = C.phase(t, tQ, 0.7, "out-cubic");
    // the panels open where the groups gathered
    rects.forEach((R) => {
      if (!frames) return;
      ctx.save();
      ctx.globalAlpha = frames;
      ctx.fillStyle = I.ground;
      ctx.fillRect(R.x, R.y, R.w, R.h);
      bricks(ctx, R, I, 1);
      ctx.strokeStyle = I.ink;
      ctx.lineWidth = 2;
      ctx.strokeRect(R.x, R.y, R.w, R.h);
      ctx.restore();
    });
    const leave = 1 - C.phase(t, tQ, 0.5, "in-cubic");
    const shrink = C.phase(t, t0, 0.6, "in-out-cubic");
    const ts = M.lerp(1, k, shrink);
    for (const x of tiles) {
      const d = dest.get(x.i);
      const go = tGo[x.status] + stagger[x.status] * d.order;
      const p = C.phase(t, go, 0.8, "in-out-cubic");
      const R = lerpRect(lerpRect(x.R, compact(x.R), shrink), d, p);
      // an arc on the way, so the flights don't cross flat
      R.y -= Math.sin(Math.PI * p) * 60;
      const a = leave;
      if (a <= 0) continue;
      if (x.i === DEED.target && p < 1) {
        ctx.save();
        ctx.globalAlpha = a;
        drawWall(ctx, R, I, { lineWidth: 1.5 });
        ctx.restore();
      } else drawTile(ctx, R, I, { sign: 1, seed: x.i + 300, alpha: a });
      tag(ctx, x.status, R.x + R.w / 2, R.y + R.h + 30 * ts * (1 - p), 30 * ts * (1 - p), I, 1 - p);
    }
    // the legend's tags go with its words
    const la = 1 - C.phase(t, t0, 0.25);
    ["unreleased", "released", "none"].forEach((s, k) =>
      tag(ctx, s, 180, legY + k * 74, 34, I, la),
    );
  });
  on(tl, cv, t0);
  off(tl, cv, cut);
  return [];
}

// ---------------------------------------------------------------- the class panels, drawn
// points per class panel at time t: `lit` the time each panel's legible points
// light; `coat` its coat's sweep { at, dur } or null
function drawPanels(ctx, t, I, W, { drop, lit, coat, gold }) {
  const rects = panelRects(W);
  const r = PW / COLS / 4;
  rects.forEach((R, k) => {
    const P = PANELS[k];
    ctx.save();
    ctx.fillStyle = I.ground;
    ctx.fillRect(R.x, R.y, R.w, R.h);
    bricks(ctx, R, I, 1);
    // the coat, as far as the roller has gone: whole columns, then part of one
    const sweep = coat?.[k];
    let edge = -1;
    if (sweep) {
      const full = Math.floor(P.nOver / ROWS);
      const part = P.nOver % ROWS;
      const span = full + (part ? part / ROWS : 0);
      edge = span * C.phase(t, sweep.at, sweep.dur, "in-out-quad");
      const cw = R.w / COLS;
      const ch = R.h / ROWS;
      const wFull = Math.min(edge, full) * cw;
      ctx.fillStyle = I.hair;
      if (wFull > 0) ctx.fillRect(R.x, R.y, wFull, R.h);
      if (part && edge > full) {
        const q = (edge - full) / (part / ROWS);
        ctx.fillRect(R.x + full * cw, R.y, cw, part * ch * Math.min(1, q));
      }
      // the roller rides the leading edge, then leaves the panel
      const rx = R.x + Math.min(edge, full) * cw + (edge > full ? cw : 0);
      const ra =
        C.phase(t, sweep.at - 0.25, 0.25) * (1 - C.phase(t, sweep.at + sweep.dur + 0.1, 0.3));
      if (edge > 0 || ra > 0) roller(ctx, rx, R, I, ra);
    }
    ctx.strokeStyle = I.ink;
    ctx.lineWidth = 2;
    ctx.strokeRect(R.x, R.y, R.w, R.h);
    if (gold?.[k] != null) {
      const g = C.phase(t, gold[k], 0.5, "out-cubic");
      if (g) {
        ctx.globalAlpha = g;
        ctx.strokeStyle = I.gold;
        ctx.lineWidth = 5;
        ctx.strokeRect(R.x - 2, R.y - 2, R.w + 4, R.h + 4);
        ctx.globalAlpha = 1;
      }
    }
    ctx.restore();
    // the points
    P.pts.forEach((p, i) => {
      const a =
        drop == null ? 1 : C.phase(t, drop + 0.7 * M.hash(i * 5 + k * 101), 0.25, "out-cubic");
      if (!a) return;
      const x = R.x + p.u * R.w;
      const y = R.y + p.v * R.h - (1 - a) * 12;
      let kind = -1;
      let rr = r;
      if (p.k === 0 && lit?.[k] != null) {
        const lt = lit[k] + 0.6 * (p.c / COLS);
        if (t >= lt) {
          kind = 0;
          rr = r * (1 + 0.4 * (1 - C.phase(t, lt, 0.3, "out-cubic")));
        }
      }
      if (p.k === 2 && sweep) {
        const full = Math.floor(P.nOver / ROWS);
        if (edge > (p.c < full ? p.c + 0.5 : full + (p.w + 0.5) / ROWS)) kind = 2;
      }
      if (kind === -1) {
        mark(ctx, -1, x, y, r * 0.9, I, a * 0.55, false);
      } else mark(ctx, kind, x, y, rr, I, a, kind === 0);
    });
  });
}

// ---------------------------------------------------------------- the reveal
export function cover({ b, t0, t1, tl, W, H, scene, cue }) {
  const I = inks(scene);
  const cut = cutAt(t1);
  const lit = GROUPS.map((g) => cue(b[g.key]));
  const type = panelType(scene, W, ["legible"]);
  GROUPS.forEach((g, k) => {
    const x = type[k];
    on(tl, [x.head, x.n, ...x.gauges.legible.all], t0);
    readGauge(tl, x.gauges.legible, TABLE[g.key][0], lit[k] + 0.1);
  });
  // the answer stays gold
  const tGold = lit[2] + 0.7;
  tl.to(type[2].headGold, { opacity: 1 }, tGold, { dur: 0.5 });
  tl.to(type[2].head, { opacity: 0 }, tGold, { dur: 0.5 });
  off(
    tl,
    type.flatMap((x) => [x.head, x.headGold, x.n, ...x.gauges.legible.all]),
    cut,
  );
  const cv = sheet(tl, scene, W, H, t0, cut, (ctx, t) =>
    drawPanels(ctx, t, I, W, { drop: t0 + 0.05, lit, gold: [null, null, tGold] }),
  );
  on(tl, cv, t0);
  off(tl, cv, cut);
  return [];
}

// ---------------------------------------------------------------- the coat
export function coat({ b, t0, t1, tl, W, H, scene, cue }) {
  const I = inks(scene);
  const sweeps = [
    { at: cue(b.at) - 0.2, dur: 1.3 },
    { at: cue(b.released) - 0.5, dur: 1.5 },
    { at: cue(b.unreleased) - 0.1, dur: 0.6 },
  ];
  const type = panelType(scene, W, ["legible", "overpaint"]);
  GROUPS.forEach((g, k) => {
    const x = type[k];
    on(tl, [k === 2 ? x.headGold : x.head, x.n, ...x.gauges.legible.all], t0);
    readGauge(tl, x.gauges.legible, TABLE[g.key][0], t0, { instant: true });
    on(tl, x.gauges.overpaint.all, sweeps[k].at - 0.2, 0.4);
    readGauge(tl, x.gauges.overpaint, TABLE[g.key][2], sweeps[k].at, { dur: sweeps[k].dur });
  });
  const cv = sheet(tl, scene, W, H, t0, t1 + 0.5, (ctx, t) =>
    drawPanels(ctx, t, I, W, {
      lit: [-1, -1, -1],
      coat: sweeps,
      gold: [null, null, -1],
    }),
  );
  on(tl, cv, t0);
  return [
    cv,
    ...type.flatMap((x) => [
      x.head,
      x.headGold,
      x.n,
      ...x.gauges.legible.all,
      ...x.gauges.overpaint.all,
    ]),
  ];
}

// ---------------------------------------------------------------- one released wall, dated
export function photos({ b, t0, t1, tl, W, H, scene, cue }) {
  const I = inks(scene);
  const big = { w: 1160, h: 580 };
  const B = { x: (W - big.w) / 2, y: 40, ...big };
  const from = panelRects(W)[1];
  const tEx = cue(b.exposed);
  const tRel = cue(b.release);
  const tPaint = cue(b.painted) - 0.1;
  const dPaint = 1.3;
  const ty = B.y + B.h + 92;
  const nodes = [B.x + 120, B.x + B.w / 2, B.x + B.w - 120];
  const nodeAt = [tEx, tRel, tPaint + dPaint * 0.6];
  const words = ["Dated photograph", "Release recorded", "Dated photograph"];
  const labels = words.map((w, k) =>
    label(scene, w, nodes[k] - 300, ty + 30, { width: "600px", textAlign: "center" }),
  );
  labels.forEach((el, k) => M.appear(tl, el, nodeAt[k], { dur: 0.45, y: 10 }));
  // the viewfinder: four corners around the wall
  const shot = (ctx, t, at) => {
    const a = C.phase(t, at, 0.3, "out-cubic");
    if (!a) return;
    const pad = 18 + 30 * (1 - a);
    const L = 70;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.strokeStyle = I.text;
    ctx.lineWidth = 4;
    const x0 = B.x - pad;
    const y0 = B.y - pad;
    const x1 = B.x + B.w + pad;
    const y1 = B.y + B.h + pad;
    ctx.beginPath();
    for (const [x, y, dx, dy] of [
      [x0, y0, 1, 1],
      [x1, y0, -1, 1],
      [x0, y1, 1, -1],
      [x1, y1, -1, -1],
    ]) {
      ctx.moveTo(x + dx * L, y);
      ctx.lineTo(x, y);
      ctx.lineTo(x, y + dy * L);
    }
    ctx.stroke();
    ctx.restore();
  };
  const cv = sheet(tl, scene, W, H, t0, t1 + 0.5, (ctx, t) => {
    const g = C.phase(t, t0, 0.8, "in-out-cubic");
    const R = lerpRect(from, B, g);
    const coatTo = C.phase(t, tPaint, dPaint, "in-out-quad");
    drawWall(ctx, R, I, { coat: false, legibleTo: 0.62, coatTo });
    if (coatTo > 0 && coatTo < 1) roller(ctx, R.x + R.w * coatTo, R, I, 1);
    else if (coatTo >= 1)
      roller(
        ctx,
        R.x + R.w + 40 * C.phase(t, tPaint + dPaint, 0.4),
        R,
        I,
        1 - C.phase(t, tPaint + dPaint, 0.4),
      );
    // the photographs that bracket the coat
    if (t < tPaint) shot(ctx, t, tEx);
    shot(ctx, t, tPaint + dPaint * 0.6);
    // the record, as a line through time
    const tl0 = C.phase(t, t0 + 0.4, 0.6, "out-cubic");
    ctx.save();
    ctx.globalAlpha = tl0;
    ctx.strokeStyle = I.ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(B.x, ty);
    ctx.lineTo(B.x + B.w * tl0, ty);
    ctx.stroke();
    nodes.forEach((x, k) => {
      const on = C.phase(t, nodeAt[k], 0.3, "out-back");
      ctx.fillStyle = I.ground;
      ctx.strokeStyle = I.ink;
      ctx.beginPath();
      ctx.arc(x, ty, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (on) {
        ctx.fillStyle = k === 1 ? I.gold : I.text;
        ctx.beginPath();
        ctx.arc(x, ty, 11 * on, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    ctx.restore();
    // the release itself: the deed of release over its node
    const ra = C.phase(t, tRel, 0.4, "out-back");
    if (ra) tag(ctx, "released", nodes[1], ty - 48, 40 * ra, I, Math.min(1, ra));
  });
  on(tl, cv, t0);
  return [cv, ...labels];
}

// ---------------------------------------------------------------- the fence
export function fence({ b, t0, t1, tl, W, H, scene, cue }) {
  const I = inks(scene);
  const F = { x: 110, y: 150, w: 940, h: 470 };
  const tLease = cue(b.lease);
  const tNone = cue(b.none);
  const tSearch = cue(b.search);
  const tFence = cue(b.fence);
  // the lease, as a title search returns it
  const card = M.el("div", { class: "layer" }, scene);
  Object.assign(card.style, {
    width: "660px",
    boxSizing: "border-box",
    padding: "34px 40px 40px",
    border: "2px solid var(--rule)",
    background: "var(--video-ground)",
    fontSize: "36px",
    lineHeight: "1.3",
    fontWeight: "400",
  });
  const row = (html, style = {}) => {
    const d = M.el("div", {}, card);
    d.innerHTML = html;
    Object.assign(d.style, { marginTop: "22px", ...style });
    return d;
  };
  const kick = M.el("div", { class: "kicker", text: "Lease of wall surface" }, card);
  kick.style.fontSize = "30px";
  const rec = row("Recorded. No release of record.");
  const cov = row(
    'Owner not to obstruct, <span class="gold">cover or deface</span> the leased surface',
    { paddingTop: "22px", borderTop: "1px solid var(--hairline)" },
  );
  const term = row("Terms of 11 of the 14 expired 1909–1951", {
    color: "var(--video-text-2)",
  });
  const ret = row("Returned by every later search of the title", {
    color: "var(--video-accent)",
  });
  M.set(card, { x: F.x + F.w + 90, y: F.y - 40 });
  hidden(card);
  [cov, term, ret].forEach(hidden);
  M.appear(tl, card, t0 + 0.1, { dur: 0.6, y: 16 });
  on(tl, cov, tLease + 0.4, 0.5);
  on(tl, term, tNone, 0.5);
  on(tl, ret, tSearch, 0.5);
  void rec;
  const ex = label(scene, "Exclosure", F.x - 40, F.y - 130, {
    fontSize: "40px",
    fontWeight: "600",
    letterSpacing: "0.08em",
    textTransform: "uppercase",
    color: "var(--video-accent-2)",
  });
  on(tl, ex, tFence + 0.3, 0.5);

  // fence posts and two wires, around the wall
  const pad = 40;
  const box = { x: F.x - pad, y: F.y - pad, w: F.w + 2 * pad, h: F.h + 2 * pad };
  const per = 2 * (box.w + box.h);
  const along = (s) => {
    s = ((s % per) + per) % per;
    if (s < box.w) return [box.x + s, box.y];
    s -= box.w;
    if (s < box.h) return [box.x + box.w, box.y + s];
    s -= box.h;
    if (s < box.w) return [box.x + box.w - s, box.y + box.h];
    s -= box.w;
    return [box.x, box.y + box.h - s];
  };
  const nPosts = 24;
  const dFence = 0.9;
  const cv = sheet(tl, scene, W, H, t0, t1 + 0.5, (ctx, t) => {
    const a = C.phase(t, t0, 0.5, "out-cubic");
    ctx.save();
    ctx.globalAlpha = a;
    drawWall(ctx, F, I, { coat: false, legibleTo: 0.7 });
    ctx.restore();
    const p = C.phase(t, tFence, dFence, "in-out-cubic");
    if (p > 0) {
      ctx.save();
      ctx.strokeStyle = I.gold;
      ctx.lineCap = "round";
      // two wires, drawn round from the top-left corner
      for (const off of [-10, 10]) {
        ctx.lineWidth = 2;
        ctx.beginPath();
        const steps = 120;
        for (let i = 0; i <= steps * p; i++) {
          const [x, y] = along((per * i) / steps);
          const ix = x < box.x + 1 || x > box.x + box.w - 1;
          const dx = ix ? off : 0;
          const dy = ix ? 0 : off;
          if (i === 0) ctx.moveTo(x + dx, y + dy);
          else ctx.lineTo(x + dx, y + dy);
        }
        ctx.stroke();
      }
      // the posts, each as the wire reaches it
      ctx.lineWidth = 7;
      for (let k = 0; k < nPosts; k++) {
        const s = (per * k) / nPosts;
        const q = C.phase(t, tFence + dFence * (k / nPosts), 0.25, "out-back");
        if (!q) continue;
        const [x, y] = along(s);
        const side = x < box.x + 1 || x > box.x + box.w - 1;
        ctx.beginPath();
        if (side && y > box.y + 1 && y < box.y + box.h - 1) {
          ctx.moveTo(x - 20 * q, y);
          ctx.lineTo(x + 20 * q, y);
        } else {
          ctx.moveTo(x, y - 20 * q);
          ctx.lineTo(x, y + 20 * q);
        }
        ctx.stroke();
      }
      ctx.restore();
    }
    // the roller comes at the wall from the left and stops at the fence
    const tr = tFence + 0.5;
    const go = C.phase(t, tr, 0.7, "out-cubic");
    if (go) {
      const stopX = box.x - 34;
      const back = 14 * Math.sin(Math.PI * C.phase(t, tr + 0.7, 0.35));
      const x = M.lerp(-80, stopX, go) - back;
      // the roller's handle trails to the left of the sleeve here
      ctx.save();
      ctx.translate(2 * x, 0);
      ctx.scale(-1, 1);
      roller(ctx, x, { x: 0, y: F.y + 30, w: 1700, h: F.h - 60 }, I, 1);
      ctx.restore();
    }
  });
  on(tl, cv, t0);
  return [cv, card, ex];
}
