// The scenes of "Counting From the Last Crossing, Explained": the paper's
// eleven-year log as a timeline, one disc's ageing trace swept by a playhead,
// the three clocks re-timing the readings, the near-transition bands, and the
// three discs whose clocks a stores-ledger entry restarts.
//
// Every number and label is the paper's. The marks are drawn to its counts and
// its law, not transcribed from its log: the lanes hold 1,174 heatings and
// 3,206 readings (none of the heatings in 2020, three lanes stopping early as
// three discs did), the one disc has 18 crossings (the median), the 150 plotted
// readings are seeded so that, timed by each clock, they fit the law about as
// well as the paper's sample did (R^2 0.06, 0.83, 0.94), and discs 7, 19 and 33
// carry their table's reading counts and mean residuals.

import * as M from "./kit/motion/motion.js";
import * as C from "./kit/motion/canvas.js";
import { text } from "./kit/beats.js";

const INK = "var(--video-text)";
const GOLD = "var(--video-accent)";
const GROUND = "var(--video-ground)";
const MUTED = "var(--muted)";
const HAIR = "var(--hairline)";
const RULE = "var(--rule)";

// the tokens as values, for the canvases
const tokens = (S) => {
  const cs = getComputedStyle(S.root);
  const v = (k) => cs.getPropertyValue(k).trim();
  return {
    ink: v("--video-text"),
    gold: v("--video-accent"),
    ground: v("--video-ground"),
    muted: v("--muted"),
    hair: v("--hairline"),
    rule: v("--rule"),
  };
};

// ---------------------------------------------------------------- helpers
const box = (parent, x, y, w, h, style = {}) => {
  const d = M.el("div", { class: "layer" }, parent);
  Object.assign(d.style, { width: `${w}px`, height: `${h}px`, boxSizing: "border-box", ...style });
  M.set(d, { x, y });
  return d;
};

const type = (
  parent,
  s,
  x,
  y,
  w,
  { size = 34, weight = 400, align = "left", color = INK, ...rest } = {},
) => {
  const d = text(parent, "", s, {
    width: `${w}px`,
    fontSize: `${size}px`,
    fontWeight: weight,
    textAlign: align,
    color,
    lineHeight: 1.15,
    whiteSpace: "pre-line",
    fontVariantNumeric: "tabular-nums",
    ...rest,
  });
  M.set(d, { x, y });
  return d;
};

const kicker = (parent, s, x, y, w, align = "left") =>
  type(parent, s, x, y, w, {
    size: 34,
    weight: 600,
    align,
    color: "var(--video-accent-2)",
    letterSpacing: "0.06em",
    textTransform: "uppercase",
  });

// an SVG line in scene px
const line = (parent, x1, y1, x2, y2, { stroke = RULE, width = 3, dash = null } = {}) => {
  const w = Math.abs(x2 - x1) + 8;
  const h = Math.abs(y2 - y1) + 8;
  const s = M.svg("svg", { width: w, height: h, viewBox: `0 0 ${w} ${h}` }, parent);
  Object.assign(s.style, { position: "absolute", left: "0", top: "0", overflow: "visible" });
  const p = M.svg(
    "path",
    {
      d: `M${x1 - Math.min(x1, x2) + 4} ${y1 - Math.min(y1, y2) + 4} L${x2 - Math.min(x1, x2) + 4} ${y2 - Math.min(y1, y2) + 4}`,
      fill: "none",
      "stroke-width": width,
      "stroke-linecap": "butt",
    },
    s,
  );
  p.style.stroke = stroke;
  if (dash) p.style.strokeDasharray = dash;
  M.set(s, { x: Math.min(x1, x2) - 4, y: Math.min(y1, y2) - 4 });
  return { el: s, path: p };
};

const gauss = (r) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
const fmt = (n) => Math.round(n).toLocaleString("en-AU");
const signed = (v) => `${v < 0 ? "−" : "+"}${Math.abs(v).toFixed(1)}`;

// the ageing law, as the change from the one-hour value (%), at A % per decade
const law = (hours, A = 2.9) => -A * Math.log10(Math.max(1, hours));
const HOURS = 8766; // in a year

// ------------------------------------------------------------- the cursor
function finger(scene, tl) {
  const cur = M.layer(scene, 0, 0);
  const s = M.svg("svg", { width: 60, height: 76, viewBox: "-3 -3 46 58" }, cur);
  const p = M.svg(
    "path",
    {
      d: "M0 0 L0 44 L11 34 L19 52 L27 48 L19 31 L33 31 Z",
      "stroke-width": 2.6,
      "stroke-linejoin": "round",
    },
    s,
  );
  p.style.fill = GROUND;
  p.style.stroke = INK;
  Object.assign(s.style, { position: "absolute", left: "-2px", top: "-2px", overflow: "visible" });
  M.set(cur, { opacity: 0 });
  const rings = [];
  return {
    el: cur,
    rings,
    move(x, y, t, dur = 0.6) {
      tl.to(cur, { x, y }, t - dur, { dur, ease: "in-out-cubic" });
    },
    enter(x, y, t) {
      tl.set(cur, { x: x + 140, y: y + 110 }, 0);
      tl.to(cur, { x, y, opacity: 1 }, t, { dur: 0.6, ease: "out-cubic" });
    },
    press(x, y, t) {
      const r = M.layer(scene, x - 40, y - 40);
      M.el("div", {}, r).style.cssText =
        `width:80px;height:80px;border-radius:50%;border:3px solid ${INK};box-sizing:border-box`;
      M.set(r, { opacity: 0, scale: 0.3, transformOrigin: "50% 50%" });
      tl.to(r, { opacity: 0.8, scale: 0.5 }, t, { dur: 0.05 });
      tl.to(r, { opacity: 0, scale: 1.4 }, t + 0.05, { dur: 0.5, ease: "out-cubic" });
      tl.to(cur, { scale: 0.86 }, t - 0.05, { dur: 0.08 });
      tl.to(cur, { scale: 1 }, t + 0.12, { dur: 0.15 });
      rings.push(r);
    },
  };
}

// ------------------------------------------------------------------ data
// The stock's log: 48 lanes, 1,174 heatings in two teaching periods a year
// (none in 2020), 3,206 readings between them, three lanes stopping early.
const SINTERED = 2015.2; // March 2015
const LOG_END = 2026.88;
const HERO_LANE = 23; // the one disc followed through, with the median 18 crossings
const ENDS = { 10: 2017.55, 27: 2022.4, 40: 2021.3 }; // broke 2017, 2022; missing since 2021

const windows = (until) => {
  const w = [];
  for (let y = 2015; y <= 2026; y++) {
    if (y === 2020) continue;
    for (const [a, b] of [
      [0.19, 0.38],
      [0.58, 0.79],
    ]) {
      const s = Math.max(y + a, SINTERED + 0.06);
      const e = Math.min(y + b, until);
      if (e > s) w.push([s, e]);
    }
  }
  return w;
};

// split `total` across lanes in proportion to weights, exactly
const share = (total, weights, fixed = {}) => {
  const free = weights.map((w, i) => (i in fixed ? 0 : w));
  const left = total - Object.values(fixed).reduce((a, b) => a + b, 0);
  const sum = free.reduce((a, b) => a + b, 0);
  const raw = free.map((w) => (w / sum) * left);
  const n = raw.map(Math.floor);
  let rest = left - n.reduce((a, b) => a + b, 0);
  raw
    .map((v, i) => [v - Math.floor(v), i])
    .sort((a, b) => b[0] - a[0])
    .forEach(([, i]) => {
      if (rest > 0 && !(i in fixed)) {
        n[i]++;
        rest--;
      }
    });
  for (const [i, v] of Object.entries(fixed)) n[i] = v;
  return n;
};

function stockLog() {
  const r = C.rng(2015);
  const ends = Array.from({ length: 48 }, (_, i) => ENDS[i] ?? LOG_END);
  const wins = ends.map((e) => windows(e));
  const wlen = wins.map((w) => w.reduce((a, [s, e]) => a + e - s, 0));
  const nh = share(1174, wlen, { [HERO_LANE]: 18 });
  const nr = share(
    3206,
    ends.map((e) => e - SINTERED),
  );
  const lanes = ends.map((end, i) => {
    const w = wins[i];
    const total = wlen[i];
    const heat = Array.from({ length: nh[i] }, () => {
      let u = r() * total;
      for (const [s, e] of w) {
        if (u <= e - s) return s + u;
        u -= e - s;
      }
      return w.at(-1)[1];
    }).sort((a, b) => a - b);
    const span = end - SINTERED;
    const reads = Array.from(
      { length: nr[i] },
      (_, k) => SINTERED + 0.05 + ((k + 0.2 + 0.6 * r()) / nr[i]) * (span - 0.05),
    );
    return { end, heat, reads };
  });
  return lanes;
}

// One disc: its crossings (the hero lane's heatings) and readings on the law
function oneDisc(lanes) {
  const lane = lanes[HERO_LANE];
  const cross = [SINTERED, ...lane.heat];
  const r = C.rng(7);
  const since = (t) => {
    let c = SINTERED;
    for (const x of cross) if (x <= t) c = x;
    return c;
  };
  const reads = lane.reads.map((t) => {
    const c = since(t);
    const h = (t - c) * HOURS;
    return { t, c, h, y: law(h) + 0.5 * gauss(r) };
  });
  return { cross, reads, since };
}

// The 150 plotted readings, as the paper's Figure 1 samples them: one log10
// age under each clock (sintering, logged set-point, own curve) and one
// change in permittivity. Seed 118 gives R^2 0.06, 0.83 and 0.94.
function sample() {
  const r = C.rng(118);
  return Array.from({ length: 150 }, () => {
    const c = 0.25 + 4.45 * Math.pow(r(), 0.85);
    const y = -2.9 * c + 0.95 * gauss(r);
    let l = c;
    const u = r();
    if (u < 0.14 * 0.6) l = Math.min(4.95, c + 0.8 + 1.6 * r());
    else if (u < 0.14) l = Math.max(0.15, c - 0.8 - 1.6 * r());
    const s = Math.max(c, Math.log10((0.15 + 11.5 * r()) * HOURS));
    return { s, l, c, y };
  });
}

// --------------------------------------------------------------- scenes

// line 1: the log's eleven years as 48 lanes, swept by a playhead
export function log({ b, t0, tl, S, T, W, scene, cue }) {
  const K = tokens(S);
  const lanes = stockLog();
  const x0 = 150;
  const x1 = W - 150;
  const X = (y) => x0 + ((y - 2015) / 12) * (x1 - x0);
  const top = 150;
  const pitch = 12.5;
  const yb = top + 48 * pitch;
  const root = M.layer(scene, 0, 0);

  const head = kicker(root, "Measurement log, 48 discs", x0, 52, 900);
  const years = Array.from({ length: 12 }, (_, k) =>
    type(root, String(2015 + k), X(2015 + k), yb + 26, X(2016) - X(2015), {
      size: 34,
      align: "center",
      color: MUTED,
    }),
  );
  const axis = box(root, x0, yb + 10, x1 - x0, 3, { background: RULE });
  const ticks = Array.from({ length: 13 }, (_, k) =>
    box(root, X(2015 + k) - 1.5, yb + 4, 3, 16, { background: RULE }),
  );

  // the counters: they run as the playhead passes the marks
  const hBox = type(root, "", x1 - 900, 34, 420, { size: 34, align: "right" });
  const hNum = M.el("span", { text: "0" }, hBox);
  Object.assign(hNum.style, { fontSize: "60px", fontWeight: 300, color: GOLD });
  hBox.append(" heatings");
  const rBox = type(root, "", x1 - 450, 34, 450, { size: 34, align: "right" });
  const rNum = M.el("span", { text: "0" }, rBox);
  Object.assign(rNum.style, { fontSize: "60px", fontWeight: 300 });
  rBox.append(" readings");

  const statics = [head, axis, ...years, ...ticks, hBox, rBox];
  M.set(statics, { opacity: 0 });
  M.appear(tl, statics, t0 + 0.35, { dur: 0.6, y: 10, stagger: 0.01 });

  const a = cue(b.at) - 0.5; // the playhead starts as "a year" is said
  const z = Math.max(a + 5, T.end(b.line) - 1.4); // the totals hold a beat
  const e = M.ease("in-out-quad");
  const head_ = (t) => SINTERED + (LOG_END - SINTERED) * e(M.clamp((t - a) / (z - a), 0, 1));
  const fade = 0.25; // years behind the playhead over which a mark comes up

  const cv = C.canvas(
    tl,
    root,
    (ctx, t) => {
      if (t < a - 0.1 || t > z + 4) return;
      const p = head_(t);
      let nh = 0;
      let nr = 0;
      lanes.forEach((ln, i) => {
        const yc = top + i * pitch + pitch / 2 - top + 8;
        ctx.fillStyle = K.ink;
        for (const x of ln.reads) {
          if (x > p) break;
          nr++;
          ctx.globalAlpha = 0.75 * M.clamp((p - x) / fade, 0, 1);
          ctx.beginPath();
          ctx.arc(X(x) - x0 + 10, yc, 2.3, 0, 2 * Math.PI);
          ctx.fill();
        }
        ctx.fillStyle = K.gold;
        for (const x of ln.heat) {
          if (x > p) break;
          nh++;
          ctx.globalAlpha = M.clamp((p - x) / fade, 0, 1);
          ctx.fillRect(X(x) - x0 + 10 - 1.5, yc - 5, 3, 10);
        }
      });
      ctx.globalAlpha = 1;
      hNum.textContent = fmt(nh);
      rNum.textContent = fmt(nr);
      // the playhead
      if (t < z + 0.2) {
        ctx.fillStyle = K.ink;
        ctx.fillRect(X(p) - x0 + 10 - 1.5, 0, 3, 48 * pitch + 16);
      }
    },
    { x: x0 - 10, y: top - 8, w: x1 - x0 + 20, h: 48 * pitch + 16 },
  );
  M.set(cv.el, { opacity: 0 });
  cv.el.setAttribute("data-layout-allow-occlusion", "");
  tl.to(cv.el, { opacity: 1 }, a - 0.1, { dur: 0.2 });
  return [root];
}

// line 3: one disc's permittivity across the eleven years, the playhead
// drawing the trace; each crossing (gold) resets it
export function sawtooth({ b, t0, tl, S, T, W, scene, cue }) {
  const K = tokens(S);
  const disc = oneDisc(stockLog());
  const G = discPlot(W);
  const root = M.layer(scene, 0, 0);
  const frame = discFrame(root, G, "years");
  M.set(frame.all, { opacity: 0 });
  M.appear(tl, frame.all, t0 + 0.1, { dur: 0.4, y: 8, stagger: 0.01 });

  // legend
  const lg = M.layer(root, G.x1 - 760, 40);
  box(lg, 0, 20, 4, 26, { background: GOLD });
  type(lg, "crossing", 18, 12, 200, { size: 34 });
  box(lg, 240, 30, 70, 6, { background: RULE });
  type(lg, "time since the last crossing", 324, 12, 460, { size: 34 });
  M.set(lg, { opacity: 0 });
  M.appear(tl, lg, t0 + 0.5, { dur: 0.5, y: 8 });

  const a = t0 + 0.5; // the sweep runs under the whole first sentence
  const z = T.word(b.line, "Each") - 0.15;
  const pulse = T.word(b.line, "Each");
  const e = M.ease("in-out-sine");
  const head = (t) => SINTERED + (LOG_END - SINTERED) * e(M.clamp((t - a) / (z - a), 0, 1));

  const cv = C.canvas(
    tl,
    root,
    (ctx, t) => {
      if (t < t0) return;
      const p = t < a ? SINTERED : head(t);
      drawDisc(ctx, G, K, disc, { upto: p, t, pulse, bar: t >= a && t < z + 0.3 });
      if (t >= a && t < z + 0.25) {
        ctx.fillStyle = K.ink;
        ctx.globalAlpha = t > z ? 1 - (t - z) / 0.25 : 1;
        ctx.fillRect(G.X(p) - 1.5, G.top - 10, 3, G.axis - G.top + 10);
        ctx.globalAlpha = 1;
      }
    },
    { x: 0, y: 0, w: W, h: G.axis + 30 },
  );
  M.set(cv.el, { opacity: 0 });
  cv.el.setAttribute("data-layout-allow-occlusion", "");
  tl.to(cv.el, { opacity: 1 }, t0 + 0.2, { dur: 0.4 });
  return [root];
}

// the disc plot's geometry: years along x, the change in permittivity up y
function discPlot(W) {
  const x0 = 220;
  const x1 = W - 150;
  const top = 150;
  const axis = 690;
  const lo = -15.5;
  const Y = (v) => top + ((0.5 - v) / (0.5 - lo)) * (axis - 24 - top);
  const X = (y) => x0 + ((y - 2015) / 12) * (x1 - x0);
  const L = (lg) => x0 + (lg / 5) * (x1 - x0);
  return { x0, x1, top, axis, Y, X, L };
}

function discFrame(root, G, xs) {
  const yl = type(root, "Δε′ (%)", G.x0 - 200, 70, 300, {
    size: 34,
    color: MUTED,
  });
  const yt = [0, -5, -10, -15].map((v) =>
    type(root, v === 0 ? "0" : `−${-v}`, G.x0 - 130, G.Y(v) - 20, 100, {
      size: 34,
      align: "right",
      color: MUTED,
    }),
  );
  const grid = [0, -5, -10, -15].map((v) =>
    box(root, G.x0, G.Y(v) - 1, G.x1 - G.x0, 2, { background: HAIR }),
  );
  const axis = box(root, G.x0, G.axis, G.x1 - G.x0, 3, { background: RULE });
  const years = Array.from({ length: 12 }, (_, k) =>
    type(root, String(2015 + k), G.X(2015 + k), G.axis + 18, G.X(2016) - G.X(2015), {
      size: 34,
      align: "center",
      color: MUTED,
    }),
  );
  const logs = Array.from({ length: 6 }, (_, k) =>
    type(root, String(k), G.L(k) - 50, G.axis + 18, 100, {
      size: 34,
      align: "center",
      color: MUTED,
    }),
  );
  const logTitle = type(
    root,
    "log₁₀ hours since the last crossing",
    G.x0,
    G.axis + 70,
    G.x1 - G.x0,
    { size: 34, align: "center", color: MUTED },
  );
  M.set([...logs, logTitle], { opacity: 0 });
  const all = [yl, ...yt, ...grid, axis, ...(xs === "years" ? years : [])];
  return { all, years, logs, logTitle };
}

// the one disc's trace and readings, up to time `upto` (a calendar year), or
// carried from calendar time to log hours since each stretch's crossing by
// `stackP(i)` (0 calendar, 1 stacked)
function drawDisc(
  ctx,
  G,
  K,
  disc,
  { upto, t, pulse = Infinity, bar = false, stackP = null, warp = 0 },
) {
  const { cross } = disc;
  // slide each stretch back to the start of the axis, then warp the axis to log hours
  const pos = (i, h) => {
    const xa = G.X(cross[i] + h / HOURS);
    if (!stackP) return xa;
    const xs = M.lerp(xa, G.X(2015 + h / HOURS), stackP(i));
    return M.lerp(xs, G.L(Math.log10(Math.max(1, h))), warp);
  };
  // the trace, stretch by stretch
  ctx.lineWidth = 3;
  ctx.lineJoin = "round";
  for (let i = 0; i < cross.length; i++) {
    const c = cross[i];
    if (c > upto) break;
    const end = Math.min(cross[i + 1] ?? LOG_END, upto);
    const span = (end - c) * HOURS;
    ctx.strokeStyle = K.ink;
    ctx.globalAlpha = stackP ? 0.55 + 0.45 * (1 - stackP(i)) : 1;
    ctx.beginPath();
    const n = 90;
    for (let k = 0; k <= n; k++) {
      // dense near the crossing, where the log falls fastest
      const h = Math.min(span, Math.pow(10, (k / n) * Math.log10(Math.max(1.0001, span))));
      const x = pos(i, h);
      const y = G.Y(law(h));
      if (k === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    // the reset: a gold rise from where the last stretch ended
    const rise = stackP ? 1 - Math.min(1, stackP(i) * 3) : 1;
    if (i > 0 && rise > 0) {
      const prev = (c - cross[i - 1]) * HOURS;
      ctx.strokeStyle = K.gold;
      ctx.globalAlpha = rise;
      ctx.beginPath();
      ctx.moveTo(G.X(c), G.Y(law(prev)));
      ctx.lineTo(G.X(c), G.Y(0));
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
  // the readings
  ctx.fillStyle = K.ink;
  for (const r of disc.reads) {
    if (r.t > upto) break;
    const i = cross.indexOf(r.c);
    const k = M.clamp((upto - r.t) / 0.25, 0, 1);
    ctx.globalAlpha = 0.85 * k;
    ctx.beginPath();
    ctx.arc(pos(i, r.h), G.Y(r.y), 5, 0, 2 * Math.PI);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // the crossings on the axis, and the clock since the last one
  const fadeTicks = stackP ? 1 - M.clamp(stackP(0) * 3, 0, 1) : 1;
  if (fadeTicks > 0) {
    const grow = 1 + 0.8 * Math.max(0, 1 - Math.abs(t - pulse - 0.3) / 0.3);
    ctx.fillStyle = K.gold;
    ctx.globalAlpha = fadeTicks;
    for (const c of cross.slice(1)) {
      if (c > upto) break;
      ctx.fillRect(G.X(c) - 2.5, G.axis - 26 * grow, 5, 26 * grow);
    }
    ctx.globalAlpha = 1;
  }
  if (bar) {
    let last = cross[0];
    for (const c of cross) if (c <= upto) last = c;
    ctx.fillStyle = K.rule;
    ctx.fillRect(G.X(last), G.axis - 40, G.X(upto) - G.X(last), 6);
  }
}

// line 4, the centrepiece: a Clock selector re-times 150 readings three ways
export function clocks({ b, t0, tl, S, T, W, H, scene, cue }) {
  const K = tokens(S);
  const pts = sample();
  const root = M.layer(scene, 0, 0);

  // the plot
  const px0 = 760;
  const px1 = W - 80;
  const py0 = 60;
  const py1 = 700;
  const lo = -16;
  const hi = 2;
  const PX = (lg) => px0 + (lg / 5) * (px1 - px0);
  const PY = (v) => py0 + ((hi - v) / (hi - lo)) * (py1 - py0);
  const plot = M.layer(root, 0, 0);
  box(plot, px0, py1, px1 - px0, 3, { background: RULE });
  box(plot, px0, py0, 3, py1 - py0, { background: RULE });
  box(plot, px0, PY(0) - 1, px1 - px0, 2, { background: HAIR });
  for (let k = 0; k <= 5; k++) {
    box(plot, PX(k) - 1.5, py1, 3, 14, { background: RULE });
    type(plot, String(k), PX(k) - 40, py1 + 20, 80, { align: "center", color: MUTED });
  }
  for (const v of [0, -5, -10, -15]) {
    type(plot, v === 0 ? "0" : `−${-v}`, px0 - 110, PY(v) - 20, 90, {
      align: "right",
      color: MUTED,
    });
  }
  type(plot, "log₁₀ hours since the clock started", px0, py1 + 70, px1 - px0, {
    align: "center",
    color: MUTED,
  });
  type(plot, "Δε′ (%)", px0 + 24, py0 - 6, 300, { color: MUTED });
  M.set(plot, { opacity: 0 });

  // the selector
  const cx = 60;
  const cw = 560;
  const opts = [
    "Since sintering",
    "Since the last heating\nlogged at ≥ 125 °C",
    "Since the last curve with\na capacitance maximum",
  ];
  const oy = [130, 285, 440];
  const oh = 130;
  const panel = M.layer(root, 0, 0);
  kicker(panel, "Clock", cx, 60, cw);
  const sel = box(root, cx, oy[0], cw, oh, { border: `4px solid ${INK}`, background: HAIR });
  M.set(sel, { opacity: 0 });
  const optEls = opts.map((s, i) => {
    box(panel, cx, oy[i], cw, oh, { border: `2px solid ${MUTED}` });
    const two = s.includes("\n");
    return type(panel, s, cx + 30, oy[i] + (two ? 24 : 44), cw - 60, { size: 36 });
  });
  M.set(panel, { opacity: 0 });

  // the readouts: R^2 and the ageing rate under each clock
  const ry = 610;
  const r2label = type(root, "R²", cx, ry + 26, 100, { size: 44, color: MUTED });
  M.set(r2label, { opacity: 0 });
  const vals = [
    ["0.06", "ageing rate 0.8 % per decade"],
    ["0.83", "ageing rate 2.6 ± 0.1 % per decade"],
    ["0.94", "ageing rate 2.9 ± 0.1 % per decade"],
  ];
  const readouts = vals.map(([r2, rate], i) => {
    const gold = i === 2;
    const n = type(root, r2, cx + 90, ry, 400, {
      size: 110,
      weight: 300,
      color: gold ? GOLD : INK,
      lineHeight: 1,
    });
    const a = type(root, rate, cx, ry + 130, 660, { size: 34, color: gold ? GOLD : INK });
    M.set([n, a], { opacity: 0 });
    return [n, a];
  });

  M.appear(tl, [plot, panel], t0 + 0.15, { dur: 0.5, y: 0, scale: 0.985 });

  // when each clock is picked, and when its R^2 lands
  const picks = [cue("sintering"), cue("heating"), cue("own")];
  const lands = [cue("six"), cue("most"), cue("ninety-four")];
  const slopes = [-0.8, -2.6, -2.9];
  const keys = ["s", "l", "c"];
  const F = finger(root, tl);
  const at = (i) => ({ x: cx + cw - 110, y: oy[i] + oh / 2 + 6 });
  F.enter(at(0).x, at(0).y, picks[0] - 0.75);
  picks.forEach((p, i) => {
    if (i) F.move(at(i).x, at(i).y, p - 0.05, 0.55);
    F.press(at(i).x, at(i).y, p);
    if (i === 0) tl.to(sel, { opacity: 1 }, p, { dur: 0.15 });
    else tl.to(sel, { y: oy[i] }, p, { dur: 0.35, ease: "out-cubic" });
    const [n, a] = readouts[i];
    M.appear(tl, n, lands[i], { dur: 0.4, y: 14 });
    M.appear(tl, a, lands[i] + 0.25, { dur: 0.4, y: 10 });
    if (i < 2) M.vanish(tl, [n, a], picks[i + 1], { dur: 0.25 });
    if (i === 0) M.appear(tl, r2label, lands[0], { dur: 0.4, y: 14 });
  });
  tl.to(F.el, { opacity: 0 }, picks[2] + 0.6, { dur: 0.4 });

  // the readings slide along the time axis when the clock changes; y is fixed
  const move = 0.9;
  const xOf = (p, t) => {
    let x = p[keys[0]];
    for (let i = 1; i < 3; i++) {
      const s = picks[i] + 0.15;
      if (t > s)
        x = M.lerp(
          p[keys[i - 1]],
          p[keys[i]],
          M.ease("in-out-cubic")(M.clamp((t - s) / move, 0, 1)),
        );
    }
    return x;
  };
  const mean = (k) => pts.reduce((a, p) => a + p[k], 0) / pts.length;
  const centre = keys.map((k) => [mean(k), mean("y")]);
  const lineFrom = (i) => picks[i] + 0.15 + move + 0.15;
  const cox = px0 - 10;
  const coy = py0 - 10;
  const cv = C.canvas(
    tl,
    root,
    (ctx, t) => {
      if (t < picks[0]) return;
      // the fitted line for the clock in force, drawn on once the dots settle
      for (let i = 2; i >= 0; i--) {
        if (t < picks[i]) continue;
        const gone = i < 2 ? M.clamp((t - picks[i + 1]) / 0.25, 0, 1) : 0;
        const p = C.phase(t, lineFrom(i), 0.5, "out-cubic");
        if (p > 0 && gone < 1) {
          const [mx, my] = centre[i];
          const ya = (lg) => my + slopes[i] * (lg - mx);
          const lgA = 0;
          const lgB = 5;
          const lgE = lgA + (lgB - lgA) * p;
          ctx.strokeStyle = i === 2 ? K.gold : K.ink;
          ctx.globalAlpha = (1 - gone) * (i === 2 ? 1 : 0.8);
          ctx.lineWidth = i === 2 ? 6 : 4;
          ctx.beginPath();
          ctx.moveTo(PX(lgA) - cox, PY(ya(lgA)) - coy);
          ctx.lineTo(PX(lgE) - cox, PY(ya(lgE)) - coy);
          ctx.stroke();
        }
        break;
      }
      ctx.globalAlpha = 1;
      // the readings the set-point clock put on the wrong side of a reset
      // show gold while the disc's own curve moves them
      const flash = (p) =>
        p.l !== p.c && t > picks[2] && t < lineFrom(2) + 1.3;
      pts.forEach((p, k) => {
        const show = C.phase(t, picks[0] + 0.15 + (k / pts.length) * 0.7, 0.25);
        if (!show) return;
        ctx.fillStyle = flash(p) ? K.gold : K.ink;
        ctx.globalAlpha = (flash(p) ? 1 : 0.7) * show;
        ctx.beginPath();
        ctx.arc(PX(xOf(p, t)) - cox, PY(p.y) - coy, flash(p) ? 9 : 7, 0, 2 * Math.PI);
        ctx.fill();
      });
      ctx.globalAlpha = 1;
    },
    { x: cox, y: coy, w: px1 - px0 + 20, h: py1 - py0 + 20 },
  );
  cv.el.setAttribute("data-layout-allow-occlusion", "");
  return [root, F.el, ...F.rings];
}

// line 5: the one disc again; each stretch slides back to its own crossing
// and onto log hours, and all of them land on one line
export function stack({ b, t0, t1, tl, S, T, W, scene, cue }) {
  const K = tokens(S);
  const disc = oneDisc(stockLog());
  const G = discPlot(W);
  const root = M.layer(scene, 0, 0);
  const frame = discFrame(root, G, "years");
  M.set(frame.all, { opacity: 0 });
  M.appear(tl, frame.all, t0 + 0.1, { dur: 0.4, y: 0, stagger: 0 });

  const a = cue(b.at) + 0.3; // just after "On"
  const n = disc.cross.length;
  const step = 0.04;
  const dur = 0.6;
  const e = M.ease("in-out-cubic");
  const stackP = (t) => (i) => e(M.clamp((t - a - i * step) / dur, 0, 1));
  const done = a + (n - 1) * step + dur;
  // then the axis turns from years to log hours, and the pile becomes a line
  const w0 = done - 0.1;
  const wDur = 0.9;
  tl.to(frame.years, { opacity: 0 }, w0, { dur: 0.35 });
  M.appear(tl, [...frame.logs, frame.logTitle], w0 + 0.4, { dur: 0.5, y: 8, stagger: 0.03 });

  const lawAt = w0 + wDur - 0.1;
  const cv = C.canvas(
    tl,
    root,
    (ctx, t) => {
      if (t < t0) return;
      const warp = e(M.clamp((t - w0) / wDur, 0, 1));
      drawDisc(ctx, G, K, disc, { upto: LOG_END, t, stackP: stackP(t), warp });
      const p = C.phase(t, lawAt, 0.6, "out-cubic");
      if (p > 0) {
        ctx.strokeStyle = K.gold;
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(G.L(0), G.Y(law(1)));
        ctx.lineTo(G.L(5 * p), G.Y(law(Math.pow(10, 5 * p))));
        ctx.stroke();
      }
    },
    { x: 0, y: 0, w: W, h: G.axis + 30 },
  );
  M.set(cv.el, { opacity: 0 });
  cv.el.setAttribute("data-layout-allow-occlusion", "");
  tl.to(cv.el, { opacity: 1 }, t0 + 0.1, { dur: 0.4 });

  // the rate and the count, upper right, clear of the line's start
  const rate = type(root, "", G.x1 - 620, 60, 620, { size: 34, align: "right" });
  const rn = M.el("span", { text: "2.9 % " }, rate);
  Object.assign(rn.style, { fontSize: "72px", fontWeight: 300, color: GOLD });
  rate.append("per decade");
  const count = type(root, "", G.x1 - 620, 170, 620, { size: 34, align: "right" });
  const cn = M.el("span", { text: "18 " }, count);
  Object.assign(cn.style, { fontSize: "72px", fontWeight: 300, color: GOLD });
  count.append("crossings");
  M.set([rate, count], { opacity: 0 });
  M.appear(tl, rate, Math.max(cue("rate"), lawAt + 0.25), { dur: 0.45, y: 12 });
  M.appear(tl, count, cue("eighteen"), { dur: 0.45, y: 12 });
  return [root];
}

// line 6: the 211 heatings logged between 110 and 130 degrees, by set-point
// band, stacked up from a baseline; those that reset their disc light gold
// and sink to the bottom of their column
export function band({ b, t0, tl, W, scene, cue }) {
  const bands = [
    ["110–115 °C", 38, 0],
    ["115–120 °C", 52, 6],
    ["120–125 °C", 71, 39],
    ["125–130 °C", 50, 45],
  ];
  const root = M.layer(scene, 0, 0);
  const head = kicker(root, "Logged peak temperature", 0, 40, W, "center");
  M.set(head, { opacity: 0 });
  M.appear(tl, head, t0 + 0.2, { dur: 0.5, y: 8 });
  const cols = 8;
  const pitch = 44;
  const r = 15;
  const gw = cols * pitch;
  const colX = (j) => W / 2 + (j - 1.5) * 440 - gw / 2;
  const gy = 596; // the baseline: each column stacks up from it
  const at = cue(b.at);
  const goldAt = cue("resets");
  const sortAt = cue("higher") - 0.3;
  const countAt = [cue("higher"), cue("set-point"), cue("more"), cue("often")];
  const els = [head];
  bands.forEach(([label, n, k], j) => {
    const x = colX(j);
    const lab = type(root, label, x - 40, 105, gw + 80, { size: 40, align: "center" });
    M.set(lab, { opacity: 0 });
    M.appear(tl, lab, at + j * 0.2, { dur: 0.45, y: 8 });
    els.push(lab);
    // which dots reset: scattered through the column, then sorted to its foot
    const order = Array.from({ length: n }, (_, i) => i).sort(
      (p, q) => M.hash(p * 7 + j * 131) - M.hash(q * 7 + j * 131),
    );
    const resets = new Set(order.slice(0, k));
    let ri = 0;
    let ni = k;
    for (let i = 0; i < n; i++) {
      const home = resets.has(i) ? ri++ : ni++; // gold first, row by row
      const g = (s) => ({
        x: x + (s % cols) * pitch + pitch / 2 - r,
        y: gy - (Math.floor(s / cols) + 1) * pitch + pitch / 2 - r,
      });
      const p0 = g(i);
      const p1 = g(home);
      const d = M.layer(root, p0.x, p0.y);
      const ring = M.el("div", {}, d);
      ring.style.cssText = `width:${2 * r}px;height:${2 * r}px;border-radius:50%;border:3px solid ${INK};box-sizing:border-box`;
      if (resets.has(i)) {
        const fill = M.el("div", {}, d);
        fill.style.cssText = `position:absolute;left:0;top:0;width:${2 * r}px;height:${2 * r}px;border-radius:50%;background:${GOLD}`;
        M.set(fill, { opacity: 0 });
        tl.to(fill, { opacity: 1 }, goldAt + 0.05 * Math.floor(i / cols) + j * 0.12, { dur: 0.3 });
      }
      M.set(d, { opacity: 0 });
      tl.to(d, { opacity: 1 }, at + j * 0.2 + 0.012 * i, { dur: 0.25 });
      if (p0.x !== p1.x || p0.y !== p1.y)
        tl.to(d, { x: p1.x, y: p1.y }, sortAt + j * 0.08, { dur: 0.7, ease: "in-out-cubic" });
      els.push(d);
    }
    const cnt = type(root, "", x - 60, 612, gw + 120, { size: 34, align: "center" });
    const big = M.el("span", { text: `${k} of ${n}` }, cnt);
    Object.assign(big.style, {
      fontSize: "72px",
      fontWeight: 300,
      color: k ? GOLD : INK,
      display: "block",
    });
    M.el("span", { text: "reset their disc" }, cnt);
    M.set(cnt, { opacity: 0 });
    M.appear(tl, cnt, countAt[j], { dur: 0.45, y: 12 });
    els.push(cnt);
  });
  return [root];
}

// lines 7-8: discs 7, 19 and 33 above the line from June 2019; the stores
// ledger's re-silvering, the playhead rewinding to it, and the readings back
// on the line
export function ledger({ b, t0, tl, S, T, W, scene, cue }) {
  const discs = [
    { id: 7, n: 14, before: 3.6, after: -0.2 },
    { id: 19, n: 11, before: 4.1, after: 0.4 },
    { id: 33, n: 13, before: 3.2, after: 0.1 },
  ];
  const t0y = 2019.0;
  const t1y = 2021.5;
  const x0 = 270;
  const x1 = 1480;
  const X = (y) => x0 + ((y - t0y) / (t1y - t0y)) * (x1 - x0);
  const JUNE = 2019 + 162 / 365; // 12 June 2019
  const MAY31 = 2019 + 150 / 365;
  const JUNE21 = 2019 + 171 / 365;
  const FEB = 2021.11; // their next crossings
  const base = [270, 455, 640];
  const per = 30; // px per % of residual
  const axisY = 690;
  const root = M.layer(scene, 0, 0);

  // the frame
  const yr = [
    ["2019", 2019.0],
    ["2020 · no practical", 2020.0],
    ["2021", 2021.0],
  ].map(([s, y]) =>
    type(root, s, X(y), axisY + 16, Math.min(X(y + 1), x1) - X(y), {
      align: "center",
      color: MUTED,
    }),
  );
  const yTicks = [2019, 2020, 2021].map((y) =>
    box(root, X(y) - 1.5, axisY - 6, 3, 18, { background: RULE }),
  );
  const axis = box(root, x0, axisY, x1 - x0, 3, { background: RULE });
  const band2020 = box(root, X(2020), 60, X(2021) - X(2020), axisY - 60, { background: HAIR });
  band2020.style.opacity = "0.55";
  const rows = discs.map((d, i) => {
    const lab = type(root, `Disc ${d.id}`, 50, base[i] - 22, 200, { size: 38 });
    const zero = box(root, x0, base[i] - 1.5, x1 - x0, 3, { background: RULE });
    return [lab, zero];
  });
  const rhead = type(root, "Mean residual\nfrom the line, %", 1560, 40, 360, {
    size: 34,
    color: MUTED,
  });
  const statics = [...yr, ...yTicks, axis, ...rows.flat(), rhead];
  M.set(statics, { opacity: 0 });
  M.set(band2020, { opacity: 0 });
  M.appear(tl, statics, t0 + 0.15, { dur: 0.5, y: 8, stagger: 0.01 });
  tl.to(band2020, { opacity: 0.55 }, t0 + 0.3, { dur: 0.5 });

  // the readings: three on the line before June, the table's count above it
  // until February 2021, two on the line after
  const r = C.rng(33);
  const reads = discs.map((d, i) => {
    const pts = [];
    for (const t of [2019.08, 2019.2, 2019.33]) pts.push({ t, y: 0.35 * gauss(r), shift: 0 });
    const mid = Array.from({ length: d.n }, (_, k) => ({
      t: JUNE + 0.03 + ((k + 0.5) / d.n) * (FEB - JUNE - 0.06) + 0.02 * (r() - 0.5),
      y: 0.3 * gauss(r),
    }));
    const m = mid.reduce((a, p) => a + p.y, 0) / mid.length;
    for (const p of mid) {
      p.y += d.before - m; // the table's mean residual, exactly
      p.shift = d.after - d.before;
      pts.push(p);
    }
    for (const t of [2021.25, 2021.4]) pts.push({ t, y: 0.35 * gauss(r), shift: 0 });
    return pts;
  });

  // the sweep, the rewind and the replay
  const L8 = b.line + 1;
  const sweepA = cue("Three") + 0.35;
  const sweepZ = cue("twenty") - 0.1;
  const rew = T.word(L8, "Restart");
  const rewZ = rew + 0.6;
  const replayZ = T.word(L8, "line") - 0.2;
  const e = M.ease("in-out-sine");
  const head_ = (t) => {
    if (t < rew)
      return t0y + (t1y - 0.02 - t0y) * e(M.clamp((t - sweepA) / (sweepZ - sweepA), 0, 1));
    if (t < rewZ) return M.lerp(t1y - 0.02, JUNE, M.ease("in-out-cubic")((t - rew) / (rewZ - rew)));
    return M.lerp(JUNE, t1y - 0.02, M.clamp((t - rewZ) / (replayZ - rewZ), 0, 1));
  };
  const K = tokens(S);
  const cv = C.canvas(
    tl,
    root,
    (ctx, t) => {
      if (t < sweepA - 0.1) return;
      const p = head_(t);
      const replaying = t >= rewZ;
      // the next crossings, February 2021
      ctx.fillStyle = K.gold;
      if (p >= FEB || t >= rew) base.forEach((y) => ctx.fillRect(X(FEB) - 2.5, y - 32, 5, 64));
      // the readings
      reads.forEach((pts, i) => {
        for (const q of pts) {
          if (q.t > p && !(t >= rew)) continue;
          const k = t >= rew ? 1 : M.clamp((p - q.t) / 0.06, 0, 1);
          // on the replay, a reading the playhead has passed drops to its new residual
          const drop = replaying && q.shift ? M.clamp((p - q.t) / 0.08, 0, 1) : 0;
          const y = q.y + q.shift * M.ease("out-cubic")(drop);
          const gold = q.shift && drop > 0.5;
          ctx.fillStyle = gold ? K.gold : K.ink;
          ctx.globalAlpha = 0.85 * k;
          ctx.beginPath();
          ctx.arc(X(q.t), base[i] - y * per, 8, 0, 2 * Math.PI);
          ctx.fill();
        }
      });
      ctx.globalAlpha = 1;
      // the playhead
      if (t < sweepZ + 0.3 || (t >= rew - 0.05 && t < replayZ + 0.4)) {
        ctx.fillStyle = K.ink;
        ctx.fillRect(X(p) - 1.5, 70, 3, axisY - 70);
      }
    },
    { x: 0, y: 0, w: W, h: axisY + 10 },
  );
  M.set(cv.el, { opacity: 0 });
  cv.el.setAttribute("data-layout-allow-occlusion", "");
  tl.to(cv.el, { opacity: 1 }, sweepA - 0.1, { dur: 0.2 });

  // the twenty months, bracketed over the rows
  const brY = 82;
  const br = line(root, X(JUNE), brY, X(FEB), brY, { stroke: GOLD, width: 4 });
  const brL = line(root, X(JUNE), brY - 12, X(JUNE), brY + 14, { stroke: GOLD, width: 4 });
  const brR = line(root, X(FEB), brY - 12, X(FEB), brY + 14, { stroke: GOLD, width: 4 });
  const brT = type(root, "20 months", (X(JUNE) + X(FEB)) / 2 - 150, brY - 56, 300, {
    size: 36,
    align: "center",
    color: GOLD,
  });
  const brAll = [br.el, brL.el, brR.el, brT];
  M.set(brAll, { opacity: 0 });
  M.appear(tl, brAll, cue("twenty"), { dur: 0.45, y: 0 });

  // the means, before
  const means = discs.map((d, i) => {
    const m0 = type(root, signed(d.before), 1560, base[i] - 40, 300, {
      size: 64,
      weight: 300,
      color: INK,
      lineHeight: 1,
    });
    const m1 = type(root, signed(d.after), 1560, base[i] - 40, 300, {
      size: 64,
      weight: 300,
      color: GOLD,
      lineHeight: 1,
    });
    M.set([m0, m1], { opacity: 0 });
    M.appear(tl, m0, cue("above") + i * 0.15, { dur: 0.4, y: 10 });
    tl.to(m0, { opacity: 0 }, replayZ - 0.35, { dur: 0.25 });
    M.appear(tl, m1, replayZ - 0.15 + i * 0.12, { dur: 0.4, y: -10 });
    return [m0, m1];
  });

  // June 2019, and the gap in the log around it
  const june = line(root, X(JUNE), 100, X(JUNE), axisY, { stroke: GOLD, width: 3, dash: "10 8" });
  M.set(june.el, { opacity: 0 });
  tl.to(june.el, { opacity: 1 }, cue("June"), { dur: 0.35 });
  const gap = box(root, X(MAY31), 100, X(JUNE21) - X(MAY31), axisY - 100, {
    border: `4px solid ${GOLD}`,
  });
  const gapT = type(root, "no log entry\n31 May \u2013 21 June", X(MAY31) - 440, 104, 420, {
    size: 36,
    align: "right",
    color: GOLD,
  });
  M.set([gap, gapT], { opacity: 0 });
  M.appear(tl, [gap, gapT], T.word(L8, "entry"), { dur: 0.4, y: 0 });
  tl.to([gap, gapT], { opacity: 0 }, T.word(L8, "Restart"), { dur: 0.3 });

  // the stores ledger's entry, under the axis, pinned to 12 June
  const card = M.layer(root, X(JUNE) - 40, axisY + 60);
  box(card, 0, 0, 1060, 126, { border: `3px solid ${INK}`, background: GROUND });
  kicker(card, "Stores ledger, 12 June 2019", 32, 14, 1000);
  const what = type(card, "Discs 7, 19 and 33: ", 32, 66, 1000, { size: 38 });
  const rs = M.el("span", { text: "re-silvered" }, what);
  M.set(card, { opacity: 0 });
  M.appear(tl, card, T.word(L8, "ledger"), { dur: 0.5, y: 16 });
  tl.set(rs, { color: GOLD }, T.word(L8, "re-silvered"));

  return [root, ...means.flat()];
}
