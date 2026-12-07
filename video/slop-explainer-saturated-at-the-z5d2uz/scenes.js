// The drawn scenes of "Saturated at the Tank, Explained" (spec.json names them).
//
// One set of marks carries the whole video: a disc per cored run, 31 of them,
// made by the first scene and cleared by the last. They only rearrange. The
// twelve runs cut within one circulation of a make-up addition are gold from
// the first frame.
//
// What is the poster's (slop-poster-rock-salt-core-lost-k3vz8q): each run's
// undersaturation at the bit and halite lost (RUNS, read from the vector paths
// of its figure), the fitted line (FIT, the figure's own path), and every
// number and label on screen: 31 runs, one halite interval, Ω ≥ 0.99, 0.9 to
// 6.1%, r = 0.97, about 6 cm per percent, |r| < 0.2, twelve runs, 11–36 cm.
// What is schematic, from a seeded generator: where a disc sits in the opening
// scatter, in the tank pile and within a histogram bin, and its place along the
// drilled-length and bit-hours axes, which carry no scale because the poster
// gives none; those two clouds are drawn to the poster's |r| < 0.2.

import * as M from "./kit/motion/motion.js";
import { rng } from "./kit/motion/canvas.js";

// [undersaturation at the bit (%), halite lost (cm), within one circulation of a make-up addition]
const RUNS = [
  [0.9, 1, 0],
  [1.1, 0, 0],
  [1.2, 4, 0],
  [1.3, 2, 0],
  [1.4, 6, 0],
  [1.5, 3, 0],
  [1.5, 5, 0],
  [1.6, 2, 0],
  [1.7, 7, 0],
  [1.8, 4, 0],
  [1.8, 8, 0],
  [1.9, 5, 0],
  [2.0, 9, 0],
  [2.1, 6, 0],
  [2.1, 10, 0],
  [2.2, 7, 0],
  [2.3, 11, 0],
  [2.4, 8, 0],
  [2.6, 13, 0],
  [2.7, 11, 1],
  [3.0, 16, 1],
  [3.2, 13, 1],
  [3.5, 19, 1],
  [3.8, 17, 1],
  [4.1, 23, 1],
  [4.4, 22, 1],
  [4.8, 28, 1],
  [5.1, 26, 1],
  [5.4, 32, 1],
  [5.8, 30, 1],
  [6.1, 36, 1],
];
const N = RUNS.length;
const IDS = RUNS.map((_, i) => i);
const FIT = { u0: 0.9, l0: 0.15, u1: 6.1, l1: 34.5 };
const OMEGA = "Ω"; // the face has the ohm sign, not the Greek capital
const D0 = 54; // a disc at scale 1
const R0 = D0 / 2;

// ------------------------------------------------------------------ helpers
function label(
  parent,
  s,
  {
    x = 0,
    y = 0,
    size = 34,
    weight = 400,
    color = "var(--video-text)",
    align = "left",
    width = 1200,
    wrap = false,
    upper = false,
    shown = false,
  } = {},
) {
  const d = M.el("div", { class: "layer", text: s }, parent);
  // the discs fly across the type; the layout audit need not flag each pass
  d.setAttribute("data-layout-allow-occlusion", "");
  Object.assign(d.style, {
    fontSize: `${size}px`,
    fontWeight: String(weight),
    color,
    whiteSpace: wrap ? "pre-line" : "nowrap",
    lineHeight: "1.2",
    fontVariantNumeric: "tabular-nums",
    textAlign: align,
    width: `${width}px`,
  });
  if (upper) Object.assign(d.style, { textTransform: "uppercase", letterSpacing: "0.08em" });
  const left = align === "right" ? x - width : align === "center" ? x - width / 2 : x;
  M.set(d, { x: left, y, opacity: shown ? 1 : 0 });
  return d;
}

// a hidden group with an SVG the size of the scene area for its linework
function group(parent, W, H) {
  const d = M.layer(parent, 0, 0);
  const s = M.svg("svg", { width: W, height: H, viewBox: `0 0 ${W} ${H}` }, d);
  Object.assign(s.style, { position: "absolute", left: "0", top: "0", overflow: "visible" });
  M.set(d, { opacity: 0 });
  const line = (x1, y1, x2, y2, w = 3, stroke = "var(--rule)") => {
    const l = M.svg("line", { x1, y1, x2, y2, "stroke-width": w, "stroke-linecap": "round" }, s);
    l.style.stroke = stroke;
    return l;
  };
  return { d, s, line };
}

const fadeIn = (tl, els, at, dur = 0.5) =>
  tl.to(els, { opacity: 1 }, at, { dur, ease: "out-cubic" });
const fadeOut = (tl, els, at, dur = 0.35) =>
  tl.to(els, { opacity: 0 }, at, { dur, ease: "in-cubic" });

// who is speaking: headshot and name, top right
function speaker({ scene, img, tl, W }, b, at, until) {
  const chip = M.layer(scene, 0, 34);
  const size = 104;
  const face = img(b.speaker);
  face.classList.add("headshot");
  Object.assign(face.style, {
    position: "absolute",
    left: `${W - 60 - size}px`,
    top: "0px",
    width: `${size}px`,
    height: `${size}px`,
  });
  chip.appendChild(face);
  label(chip, b.speakerName, {
    x: W - 60 - size - 26,
    y: 30,
    size: 36,
    weight: 500,
    align: "right",
    width: 640,
    shown: true,
  });
  M.set(chip, { opacity: 0 });
  M.appear(tl, chip, at, { dur: 0.5, y: 12 });
  if (until != null) fadeOut(tl, chip, until, 0.4);
  return chip;
}

// stack discs of diameter d into rows along an axis so that none overlap
function rows(xs, d, base, pitch) {
  const taken = [];
  const ys = [];
  for (const i of [...IDS].sort((a, b) => xs[a] - xs[b])) {
    let r = 0;
    while ((taken[r] ?? []).some((x) => Math.abs(x - xs[i]) < d + 2)) r++;
    (taken[r] ??= []).push(xs[i]);
    ys[i] = base - r * pitch;
  }
  return ys;
}

// a beeswarm column: each disc keeps its height and steps aside until it fits
function swarm(ids, cx, ys, d) {
  const placed = [];
  const xs = {};
  const step = (d + 4) / 2;
  for (const i of [...ids].sort((a, b) => ys[b] - ys[a])) {
    for (let k = 0; ; k++) {
      const dx = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * step;
      if (placed.every((p) => Math.hypot(p.x - dx, p.y - ys[i]) >= d + 3)) {
        placed.push({ x: dx, y: ys[i] });
        xs[i] = cx + dx;
        break;
      }
    }
  }
  return xs;
}

const pearson = (a, b) => {
  const ma = a.reduce((s, v) => s + v, 0) / a.length;
  const mb = b.reduce((s, v) => s + v, 0) / b.length;
  let ab = 0,
    aa = 0,
    bb = 0;
  a.forEach((v, i) => {
    ab += (v - ma) * (b[i] - mb);
    aa += (v - ma) ** 2;
    bb += (b[i] - mb) ** 2;
  });
  return ab / Math.sqrt(aa * bb);
};

// ------------------------------------------------------------------ shared
let SH = null;

function shared({ scene, tl, W, H, P }) {
  if (SH) return SH;
  // the plot
  const X0 = P ? 170 : 270;
  const X1 = W - (P ? 70 : 150);
  const Y0 = P ? 320 : 190;
  const Y1 = H - (P ? 240 : 150);
  const zero = Y1 - 30; // halite lost = 0 on the scatters
  const cm = (zero - Y0 - 20) / 36;
  const g = {
    X0,
    X1,
    Y0,
    Y1,
    yS: (loss) => zero - loss * cm,
    xU: (u) => X0 + 70 + (u / 6.4) * (X1 - X0 - 140),
    sS: P ? 0.5 : 0.56, // a disc's scale on the undersaturation axis, where runs crowd
    sC: P ? 0.6 : 0.74, // and on the two clouds, where they do not
  };

  const back = M.layer(scene, 0, 0); // axes, under the discs
  const field = M.layer(scene, 0, 0); // the discs
  const front = M.layer(scene, 0, 0); // type, over them

  // where the runs lie at first: scattered over the plot, none touching
  const r = rng(31);
  const pts = [];
  while (pts.length < N) {
    const p = { x: X0 + 40 + r() * (X1 - X0 - 80), y: Y0 + 30 + r() * (Y1 - Y0 - 80) };
    if (pts.every((q) => Math.hypot(q.x - p.x, q.y - p.y) > (P ? 100 : 118))) pts.push(p);
  }
  const cur = pts.map((p) => ({ x: p.x, y: p.y, s: 1 }));

  const marks = RUNS.map(([, , gold], i) => {
    const d = M.el("div", { class: "layer" });
    Object.assign(d.style, {
      width: `${D0}px`,
      height: `${D0}px`,
      borderRadius: "50%",
      boxSizing: "border-box",
      background: gold ? "var(--video-accent)" : "var(--video-ground)",
      border: gold ? "none" : "4px solid var(--video-text)",
    });
    M.set(d, {
      x: cur[i].x - R0,
      y: cur[i].y - R0,
      scale: 1,
      opacity: 0,
      transformOrigin: "50% 50%",
    });
    return d;
  });
  // gold on top wherever discs overlap
  IDS.filter((i) => !RUNS[i][2]).forEach((i) => field.appendChild(marks[i]));
  IDS.filter((i) => RUNS[i][2]).forEach((i) => field.appendChild(marks[i]));

  // the caption plate: what the discs are, and how they are arranged just now
  const plate = M.layer(front, P ? 60 : 150, P ? 150 : 40);
  const rule = M.el("div", { class: "layer" }, plate);
  Object.assign(rule.style, { width: "5px", height: "116px", background: "var(--video-accent)" });
  label(plate, "31 runs · one halite interval", {
    x: 28,
    y: 2,
    size: 30,
    weight: 600,
    color: "var(--video-accent-2)",
    upper: true,
    shown: true,
  });
  M.set(plate, { opacity: 0 });

  SH = { g, back, field, front, marks, cur, plate, view: null, W, H };
  return SH;
}

// name the arrangement on the plate
function setView(tl, name, at) {
  const el = label(SH.plate, name, { x: 28, y: 46, size: 54, weight: 300 });
  if (SH.view) tl.to(SH.view, { opacity: 0, y: "-=12" }, at, { dur: 0.25, ease: "in-cubic" });
  M.appear(tl, el, at + (SH.view ? 0.22 : 0), { dur: 0.45, y: 14 });
  SH.view = el;
}

// fly every disc to its place in `layout` ([{x, y, s}] by run), starting at
// `at`, staggered over `spread` in the order `rank` gives; `arc` bows the path
function move(
  tl,
  layout,
  at,
  { dur = 0.9, spread = 0.45, arc = 0.1, ease = "in-out-cubic", rank } = {},
) {
  const key = rank ?? ((i) => layout[i].x + M.hash(i) * 40);
  const order = [...IDS].sort((a, b) => key(a) - key(b));
  order.forEach((i, k) => {
    const a = SH.cur[i];
    const b = layout[i];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 0.5 && Math.abs(a.s - b.s) < 0.001) return;
    const nx = dist ? -dy / dist : 0;
    const ny = dist ? dx / dist : 0;
    tl.sample(
      SH.marks[i],
      at + (spread * k) / (N - 1),
      dur,
      (p) => {
        const bow = Math.sin(Math.PI * p) * arc * dist;
        return {
          x: M.lerp(a.x, b.x, p) + nx * bow - R0,
          y: M.lerp(a.y, b.y, p) + ny * bow - R0,
          scale: M.lerp(a.s, b.s, p),
        };
      },
      { ease, step: 0.02 },
    );
    SH.cur[i] = b;
  });
}

const pulse = (tl, i, at, to = 1.4) =>
  tl.to(SH.marks[i], { scale: SH.cur[i].s * to }, at, { dur: 0.24, yoyo: true, ease: "out-quad" });

// the halite-lost axis the scatters share, and the line they stand on
function axes(tl) {
  if (SH.yAxis) return;
  const { g, back, W, H } = SH;
  const y = group(back, W, H);
  y.line(g.X0, g.Y0 - 6, g.X0, g.Y1);
  for (const v of [0, 10, 20, 30]) {
    y.line(g.X0 - 12, g.yS(v), g.X0, g.yS(v));
    label(y.d, String(v), {
      x: g.X0 - 24,
      y: g.yS(v) - 21,
      align: "right",
      width: 100,
      shown: true,
    });
  }
  const t = label(y.d, "Halite lost (cm)", { size: 36, shown: true, width: 400 });
  t.style.width = "auto";
  M.set(t, { x: g.X0 - 150, y: (g.Y0 + g.Y1) / 2 + t.offsetWidth / 2, rotation: -90 });
  const x = group(back, W, H);
  x.line(g.X0, g.Y1, g.X1, g.Y1);
  SH.yAxis = y.d;
  SH.xLine = x.d;
}

// ------------------------------------------------------------------ scenes

// a seeded order for a pile, the gold runs anywhere in it: a tank reading
// does not tell them apart
const pileOrder = () => {
  const r = rng(12);
  return IDS.map((i) => [r(), i])
    .sort((p, q) => p[0] - q[0])
    .map((q) => q[1]);
};

// line 1: the 31 runs as they come, then stacked by halite lost
export function runs(ctx) {
  const { b, t0, tl, cue } = ctx;
  const sh = shared(ctx);
  const { g, back, W, H } = sh;

  fadeIn(tl, sh.plate, t0 + 0.15, 0.5);
  setView(tl, "all runs", t0 + 0.15);
  // one run after another, the last as the sentence ends
  const tDone = cue(b.cues.done);
  [...IDS]
    .sort((p, q) => M.hash(p + 3) - M.hash(q + 3))
    .forEach((i, k) => {
      const at = t0 + 0.3 + (tDone - t0 - 0.6) * (k / (N - 1));
      tl.to(sh.marks[i], { opacity: 1 }, at, { dur: 0.25 });
      tl.fromTo(sh.marks[i], { scale: 0.3 }, { scale: 1 }, at, { dur: 0.45, ease: "out-back(1.4)" });
    });

  // a histogram of halite lost, 5 cm to a bin, least at the foot of each
  const binW = (g.X1 - g.X0) / 8;
  const pitch = Math.min(60, (g.Y1 - g.Y0 - 10) / 9);
  const s = (pitch - 6) / D0;
  const heights = Array(8).fill(0);
  const hist = [];
  for (const i of [...IDS].sort((p, q) => RUNS[p][1] - RUNS[q][1] || RUNS[p][2] - RUNS[q][2])) {
    const k = Math.floor(RUNS[i][1] / 5);
    hist[i] = { x: g.X0 + (k + 0.5) * binW, y: g.Y1 - 8 - pitch / 2 - heights[k]++ * pitch, s };
  }
  const tStack = cue(b.cues.stack) - 0.5;
  move(tl, hist, tStack, { dur: 0.8, spread: 0.5, arc: 0.12, rank: (i) => hist[i].x - hist[i].y * 0.2 });
  setView(tl, "by halite lost", tStack + 0.1);

  const ax = group(back, W, H);
  ax.line(g.X0, g.Y1, g.X1, g.Y1);
  for (const v of [0, 10, 20, 30, 40]) {
    const x = g.X0 + (v / 40) * (g.X1 - g.X0);
    ax.line(x, g.Y1, x, g.Y1 + 12);
    label(ax.d, String(v), { x, y: g.Y1 + 18, align: "center", width: 120, shown: true });
  }
  label(ax.d, "Halite lost (cm)", {
    x: (g.X0 + g.X1) / 2,
    y: g.Y1 + 70,
    size: 36,
    align: "center",
    width: 600,
    shown: true,
  });
  fadeIn(tl, ax.d, tStack + 0.5, 0.6);
  sh.histAxis = ax.d; // the next scene clears it, when its own discs move

  // the least and the most, as they are said
  const least = IDS.reduce((m, i) => (RUNS[i][1] < RUNS[m][1] ? i : m), 0);
  const most = IDS.reduce((m, i) => (RUNS[i][1] > RUNS[m][1] ? i : m), 0);
  pulse(tl, least, cue(b.cues.low));
  pulse(tl, most, cue(b.cues.high));
  const top = label(sh.front, `${RUNS[most][1]} cm`, {
    x: hist[most].x,
    y: hist[most].y - pitch / 2 - 70,
    size: 48,
    weight: 300,
    align: "center",
    width: 300,
  });
  M.appear(tl, top, cue(b.cues.high) + 0.1, { dur: 0.4, y: 12 });
  sh.top = top;
  return [];
}

// line 2: every run in one pile: saturated at the tank
export function tank(ctx) {
  const { b, t0, tl, cue } = ctx;
  const sh = shared(ctx);
  const { g, back, front, W, H } = sh;
  const xA = g.X0 + 0.3 * (g.X1 - g.X0);
  const xB = g.X0 + 0.66 * (g.X1 - g.X0);
  const pitch = Math.min(66, (g.Y1 - g.Y0 - 10) / 8);
  const s = (pitch - 6) / D0;

  const pile = [];
  pileOrder().forEach((i, k) => {
    pile[i] = {
      x: xB + ((k % 4) - 1.5) * pitch,
      y: g.Y1 - 8 - pitch / 2 - Math.floor(k / 4) * pitch,
      s,
    };
  });
  // the histogram holds while Uzoma sets the scene, and breaks on "checked"
  const tFly = cue(b.cues.fly) - 0.35;
  fadeOut(tl, [sh.histAxis, sh.top], tFly - 0.15, 0.35);
  move(tl, pile, tFly, { dur: 0.9, spread: 0.6, arc: 0.14, rank: (i) => -pile[i].y + pile[i].x * 0.1 });
  setView(tl, "by tank reading", tFly);

  const ax = group(back, W, H);
  ax.line(g.X0, g.Y1, g.X1, g.Y1);
  label(ax.d, `${OMEGA} < 0.99`, { x: xA, y: g.Y1 + 16, size: 44, align: "center", width: 500, shown: true });
  label(ax.d, "undersaturated", {
    x: xA,
    y: g.Y1 + 74,
    color: "var(--muted)",
    align: "center",
    width: 500,
    shown: true,
  });
  label(ax.d, `${OMEGA} ≥ 0.99`, { x: xB, y: g.Y1 + 16, size: 44, align: "center", width: 500, shown: true });
  label(ax.d, "saturated", {
    x: xB,
    y: g.Y1 + 74,
    color: "var(--muted)",
    align: "center",
    width: 500,
    shown: true,
  });
  fadeIn(tl, ax.d, tFly + 0.4, 0.6);

  const all = label(front, "31", {
    x: xB + 2 * pitch + 50,
    y: g.Y1 - 8 - 4 * pitch - 100,
    size: 150,
    weight: 300,
    width: 300,
  });
  const allSub = label(front, "runs", {
    x: xB + 2 * pitch + 56,
    y: g.Y1 - 8 - 4 * pitch + 66,
    size: 40,
    color: "var(--muted)",
    width: 300,
  });
  const none = label(front, "0", {
    x: xA,
    y: g.Y1 - 190,
    size: 150,
    weight: 300,
    color: "var(--muted)",
    align: "center",
    width: 300,
  });
  M.appear(tl, [all, allSub], cue(b.cues.count), { dur: 0.45, y: 16, stagger: 0.08 });
  M.appear(tl, none, cue(b.cues.zero), { dur: 0.45, y: 16 });

  const chip = speaker(ctx, b, t0 + 0.1);
  return [ax.d, all, allSub, none, chip];
}

// two clouds along axes with no scale: fractions of the plot width for each
// run, seeded, kept only when they hold to the poster's |r| < 0.2 and no two
// discs overlap
function cloud(seed, sign, g) {
  const loss = RUNS.map((q) => q[1]);
  const ys = loss.map((v) => g.yS(v));
  const [lo, hi] = [g.X0 + 60, g.X1 - 90];
  const gap = D0 * g.sC + 8;
  for (let k = seed; k < seed + 4000; k++) {
    const r = rng(k);
    const xs = IDS.map(() => lo + (hi - lo) * r());
    // ease apart, sideways only, any two discs that touch
    for (let n = 0; n < 80; n++) {
      for (const i of IDS)
        for (const j of IDS) {
          if (j <= i) continue;
          const dy = ys[i] - ys[j];
          if (Math.abs(dy) >= gap) continue;
          const need = Math.sqrt(gap * gap - dy * dy) - Math.abs(xs[i] - xs[j]);
          if (need <= 0) continue;
          const dir = xs[i] < xs[j] || (xs[i] === xs[j] && i < j) ? -1 : 1;
          xs[i] = M.clamp(xs[i] + (dir * need) / 2, lo, hi);
          xs[j] = M.clamp(xs[j] - (dir * need) / 2, lo, hi);
        }
    }
    const clear = IDS.every((i) =>
      IDS.every((j) => j <= i || Math.hypot(xs[i] - xs[j], ys[i] - ys[j]) > gap - 1),
    );
    const c = pearson(xs, loss) * sign;
    if (clear && c > 0.04 && c < 0.16) return xs;
  }
  throw new Error("no cloud found");
}

// line 3: halite lost against drilled length, then against bit hours
export function length(ctx) {
  const { b, t0, tl, cue } = ctx;
  const sh = shared(ctx);
  const { g, front } = sh;
  axes(tl);
  const xsA = cloud(100, 1, g);
  const xsB = cloud(7000, -1, g);
  const at = (xs) => IDS.map((i) => ({ x: xs[i], y: g.yS(RUNS[i][1]), s: g.sC }));

  move(tl, at(xsA), t0 + 0.05, { dur: 0.9, spread: 0.5, arc: 0.12 });
  setView(tl, "against drilled length", t0 + 0.1);
  fadeIn(tl, [sh.yAxis, sh.xLine], t0 + 0.5, 0.6);

  const xy = { x: (g.X0 + g.X1) / 2, y: g.Y1 + 44, size: 40, align: "center", width: 800 };
  const tA = label(front, "Drilled length", xy);
  const tB = label(front, "Bit hours", xy);
  M.appear(tl, tA, t0 + 0.6, { dur: 0.5, y: 12 });
  const rr = label(front, "|r| < 0.2", { x: g.X1, y: g.Y0 - 96, size: 72, weight: 300, align: "right", width: 500 });
  M.appear(tl, rr, cue(b.cues.r), { dur: 0.5, y: 14 });

  // every run keeps its height; only the measure across changes
  const tSwap = cue(b.cues.swap) - 0.6;
  tl.to(tA, { opacity: 0, y: "-=12" }, tSwap, { dur: 0.25, ease: "in-cubic" });
  M.appear(tl, tB, tSwap + 0.25, { dur: 0.45, y: 12 });
  move(tl, at(xsB), tSwap, { dur: 0.85, spread: 0.35, arc: 0, rank: (i) => RUNS[i][1] + M.hash(i) * 6 });
  setView(tl, "against bit hours", tSwap + 0.05);
  return [tA, tB, rr];
}

// lines 4 and 5, the centrepiece: the same brine on one axis, its
// undersaturation: in one pile at the tank, spread out at the bit; then each
// run raised to its halite lost, and the cloud is a line
export function bit(ctx) {
  const { b, t0, tl, T, cue } = ctx;
  const sh = shared(ctx);
  const { g, back, front, W, H } = sh;
  axes(tl);
  const d = D0 * g.sS;
  const step = d + 4;
  const base = g.Y1 - 8 - d / 2;

  // the axis becomes undersaturation, 1 − Ω; at the tank every run read
  // Ω ≥ 0.99, so all 31 stand within its first per cent
  const per = 5;
  const pile = [];
  pileOrder().forEach((i, k) => {
    pile[i] = {
      x: g.xU(0.5) + ((k % per) - (per - 1) / 2) * step,
      y: base - Math.floor(k / per) * step,
      s: g.sS,
    };
  });
  move(tl, pile, t0 + 0.1, { dur: 0.95, spread: 0.6, arc: 0.1, rank: (i) => -pile[i].y + pile[i].x * 0.1 });
  setView(tl, "by undersaturation at the tank", t0 + 0.15);
  tl.to(sh.yAxis, { opacity: 0.22 }, t0 + 0.1, { dur: 0.5 });

  const ax = group(back, W, H);
  for (const v of [0, 1, 2, 3, 4, 5, 6]) {
    ax.line(g.xU(v), g.Y1, g.xU(v), g.Y1 + (v % 2 ? 8 : 14));
    if (v % 2 === 0)
      label(ax.d, String(v), { x: g.xU(v), y: g.Y1 + 18, align: "center", width: 120, shown: true });
  }
  // the axis title is the poster's once the runs stand where the bit had them
  const xt = { x: (g.X0 + g.X1) / 2, y: g.Y1 + 70, size: 36, align: "center", width: 1200 };
  const xtTank = label(ax.d, `Undersaturation of the flush, 1 − ${OMEGA} (%)`, { ...xt, shown: true });
  const xtBit = label(ax.d, `Undersaturation of the flush at the bit, 1 − ${OMEGA} (%)`, xt);
  fadeIn(tl, ax.d, t0 + 0.4, 0.6);

  const bandH = 7 * step + 26;
  const band = M.el("div", { class: "layer" }, back);
  Object.assign(band.style, {
    width: `${g.xU(1) - g.xU(0)}px`,
    height: `${bandH}px`,
    background: "var(--hairline)",
  });
  M.set(band, { x: g.xU(0), y: g.Y1 - bandH, opacity: 0 });
  const atTank = label(front, "at the tank", {
    x: g.xU(0),
    y: g.Y1 - bandH - 112,
    size: 48,
    weight: 300,
    width: 500,
  });
  const atTankSub = label(front, `${OMEGA} ≥ 0.99`, {
    x: g.xU(0),
    y: g.Y1 - bandH - 52,
    size: 36,
    color: "var(--muted)",
    width: 500,
  });
  tl.to(band, { opacity: 0.55 }, t0 + 0.5, { dur: 0.5, ease: "out-cubic" });
  M.appear(tl, [atTank, atTankSub], t0 + 0.7, { dur: 0.45, y: 12, stagger: 0.1 });

  // at the bit: they slide out along the same axis
  const tAxis = cue(b.cues.axis) - 0.35;
  const xs = RUNS.map(([u]) => g.xU(u));
  const ys = rows(xs, d, base, step);
  move(
    tl,
    IDS.map((i) => ({ x: xs[i], y: ys[i], s: g.sS })),
    tAxis,
    { dur: 1.0, spread: 0.7, arc: 0.05, rank: (i) => -xs[i] },
  );
  setView(tl, "by undersaturation at the bit", tAxis);
  fadeOut(tl, xtTank, tAxis + 0.2, 0.3);
  fadeIn(tl, xtBit, tAxis + 0.5, 0.4);
  const mx = g.xU(3.9);
  const my = base - 2 * step - 190;
  const atBit = label(front, "at the bit", { x: mx, y: my, size: 48, weight: 300, align: "center", width: 600 });
  const atBitSub = label(front, "saturation at bottom-hole temperature", {
    x: mx,
    y: my + 62,
    size: 36,
    color: "var(--muted)",
    align: "center",
    width: 900,
  });
  M.appear(tl, atBit, tAxis + 0.7, { dur: 0.45, y: 12 });
  M.appear(tl, atBitSub, cue(b.cues.warm), { dur: 0.45, y: 12 });

  // how far short: the poster's range
  const tRange = cue(b.cues.range);
  fadeOut(tl, [band, atTank, atTankSub, atBit, atBitSub], tRange - 0.9, 0.3);
  const by = base - 2 * step - 60;
  const br = group(back, W, H);
  const xa = g.xU(0.9);
  const xb = g.xU(6.1);
  const span = br.line(xa, by, xb, by, 4, "var(--video-accent)");
  const endA = br.line(xa, by, xa, by + 26, 4, "var(--video-accent)");
  const endB = br.line(xb, by, xb, by + 26, 4, "var(--video-accent)");
  M.set(br.d, { opacity: 1 });
  M.prepDraw([span, endA, endB]);
  M.drawOn(tl, [endA], tRange - 0.5, 0.2, 0);
  M.drawOn(tl, [span], tRange - 0.35, 0.7, 0, "in-out-cubic");
  M.drawOn(tl, [endB], tRange + 0.3, 0.2, 0);
  const lo = label(front, "0.9%", { x: xa - 6, y: by - 130, size: 104, weight: 300, width: 500 });
  const hi = label(front, "6.1%", { x: xb + 6, y: by - 130, size: 104, weight: 300, align: "right", width: 500 });
  const mid = label(front, "undersaturated at the bit", {
    x: (xa + xb) / 2,
    y: by - 78,
    size: 40,
    color: "var(--muted)",
    align: "center",
    width: 800,
  });
  M.appear(tl, lo, tRange - 0.5, { dur: 0.45, y: 14 });
  M.appear(tl, hi, tRange + 0.1, { dur: 0.45, y: 14 });
  M.appear(tl, mid, tRange + 1.5, { dur: 0.45, y: 10 });

  // each run rises to its halite lost
  const tRise = cue(b.cues.rise) - 0.3;
  fadeOut(tl, [br.d, lo, hi, mid], tRise - 0.35, 0.35);
  tl.to(sh.yAxis, { opacity: 1 }, tRise - 0.1, { dur: 0.5 });
  move(
    tl,
    IDS.map((i) => ({ x: xs[i], y: g.yS(RUNS[i][1]), s: g.sS })),
    tRise,
    { dur: 0.9, spread: 1.1, arc: 0, ease: "out-back(1.1)", rank: (i) => xs[i] },
  );
  setView(tl, "against undersaturation at the bit", tRise);

  // the poster's fitted line through them
  const tFit = cue(b.cues.fit) - 0.5;
  const fit = group(front, W, H);
  const l = fit.line(g.xU(FIT.u0), g.yS(FIT.l0), g.xU(FIT.u1), g.yS(FIT.l1), 4, "var(--video-text)");
  M.set(fit.d, { opacity: 1 });
  M.prepDraw([l]);
  M.drawOn(tl, [l], tFit, 1.0, 0, "in-out-cubic");
  const rr = label(front, "r = 0.97", {
    x: g.X1 - 30,
    y: g.Y1 - 290,
    size: 110,
    weight: 300,
    align: "right",
    width: 700,
  });
  M.appear(tl, rr, tFit + 0.9, { dur: 0.5, y: 16 });
  const slope = label(front, "about 6 cm per percent", {
    x: g.X1 - 30,
    y: g.Y1 - 150,
    size: 44,
    align: "right",
    width: 800,
  });
  M.appear(tl, slope, cue(b.cues.slope) - 0.3, { dur: 0.5, y: 14 });

  const chip = speaker(ctx, b, t0 + 0.1, T.end(b.line) + 0.35);
  return [chip, ax.d, band, atTank, atTankSub, atBit, atBitSub, br.d, lo, hi, mid, fit.d, rr, slope];
}

// line 6: the poster's two groups side by side, each run still at its height
export function makeup(ctx) {
  const { b, t0, tl, cue } = ctx;
  const sh = shared(ctx);
  const { g, back, front, W, H } = sh;
  axes(tl);
  const s = ctx.P ? 0.62 : 0.8;
  const d = D0 * s;
  const cA = g.X0 + 0.24 * (g.X1 - g.X0);
  const cB = g.X0 + 0.57 * (g.X1 - g.X0);
  const ys = RUNS.map((q) => g.yS(q[1]));
  const xA = swarm(
    IDS.filter((i) => !RUNS[i][2]),
    cA,
    ys,
    d,
  );
  const xB = swarm(
    IDS.filter((i) => RUNS[i][2]),
    cB,
    ys,
    d,
  );
  move(
    tl,
    IDS.map((i) => ({ x: RUNS[i][2] ? xB[i] : xA[i], y: ys[i], s })),
    t0 + 0.05,
    { dur: 0.9, spread: 0.5, arc: 0, rank: (i) => RUNS[i][0] },
  );
  setView(tl, "by make-up water", t0 + 0.1);

  const y = g.Y1 + 18;
  const la = label(front, "No make-up water\nin the prior circulation", {
    x: cA,
    y,
    size: 36,
    align: "center",
    width: 620,
    wrap: true,
  });
  const lb = label(front, "Within one circulation\nof a make-up addition", {
    x: cB,
    y,
    size: 36,
    align: "center",
    width: 620,
    wrap: true,
  });
  M.appear(tl, la, t0 + 0.9, { dur: 0.5, y: 12 });
  M.appear(tl, lb, cue(b.cues.water) - 0.2, { dur: 0.5, y: 12 });

  // what the gold group lost
  const bx = cB + Math.max(...Object.values(xB).map((x) => x - cB)) + d / 2 + 34;
  const br = group(back, W, H);
  const [lo, hi] = [g.yS(11), g.yS(36)];
  const lines = [
    br.line(bx, lo, bx, hi, 4, "var(--video-accent)"),
    br.line(bx - 22, lo, bx, lo, 4, "var(--video-accent)"),
    br.line(bx - 22, hi, bx, hi, 4, "var(--video-accent)"),
  ];
  M.set(br.d, { opacity: 1 });
  M.prepDraw(lines);
  const tMost = cue(b.cues.most);
  M.drawOn(tl, lines, tMost - 0.2, 0.6, 0, "in-out-cubic");
  const range = label(front, "11–36 cm each", { x: bx + 34, y: (lo + hi) / 2 - 6, size: 76, weight: 300, width: 700 });
  M.appear(tl, range, tMost + 0.2, { dur: 0.5, y: 14 });
  const twelve = label(front, "12 runs", {
    x: bx + 34,
    y: (lo + hi) / 2 - 104,
    size: 76,
    weight: 300,
    color: "var(--video-accent)",
    width: 600,
  });
  M.appear(tl, twelve, cue(b.cues.twelve), { dur: 0.5, y: 14 });
  return [la, lb, br.d, range, twelve, sh.yAxis, sh.xLine];
}

// lines 7 and 8: the proportion, the poster's pull quote, and its next steps
export function fix(ctx) {
  const { b, t0, tl, T, P, cue } = ctx;
  const sh = shared(ctx);
  const { front, W } = sh;

  // 31 cells, the twelve first
  const cols = 8;
  const pitch = P ? 110 : 80;
  const s = (pitch - 14) / D0;
  const gx = P ? (W - cols * pitch) / 2 : 170;
  const gy = P ? 520 : 410;
  const order = [...IDS].sort((p, q) => RUNS[q][2] - RUNS[p][2] || RUNS[q][1] - RUNS[p][1]);
  const grid = [];
  order.forEach((i, k) => {
    grid[i] = {
      x: gx + ((k % cols) + 0.5) * pitch,
      y: gy + (Math.floor(k / cols) + 0.5) * pitch,
      s,
    };
  });
  move(tl, grid, t0 + 0.05, { dur: 1.0, spread: 0.55, arc: 0.14, rank: (i) => order.indexOf(i) });
  setView(tl, "after a make-up addition", t0 + 0.1);

  const count = M.el("div", { class: "layer" }, front);
  count.setAttribute("data-layout-allow-occlusion", "");
  Object.assign(count.style, { fontSize: "104px", fontWeight: "300", whiteSpace: "nowrap", lineHeight: "1.1" });
  M.el("span", { class: "gold", text: "12" }, count);
  count.append(" of 31 runs");
  M.set(count, { x: gx + 4, y: gy - 152, opacity: 0 });
  M.appear(tl, count, t0 + 1.25, { dur: 0.5, y: 16 });
  const sub = label(front, "cut within one circulation\nof a make-up addition", {
    x: gx + 6,
    y: gy + 4 * pitch + 18,
    size: 34,
    color: "var(--muted)",
    width: 640,
    wrap: true,
  });
  M.appear(tl, sub, t0 + 1.6, { dur: 0.5, y: 12 });

  // the poster's pull quote, each word lit as Uzoma says it
  const qx = P ? 70 : gx + cols * pitch + 110;
  const qy = P ? 1010 : 262;
  const qw = W - qx - (P ? 70 : 90);
  const quote = M.el("div", { class: "layer quote" }, front);
  quote.setAttribute("data-layout-allow-occlusion", "");
  quote.style.width = `${qw - 52}px`;
  const body = M.el("div", { class: "quote-text" }, quote);
  Object.assign(body.style, { fontSize: P ? "58px" : "66px", lineHeight: "1.2" });
  const said = T.line(b.line).words;
  const norm = (w) => w.toLowerCase().replace(/[^a-z0-9']/g, "");
  let from = 0;
  `“${b.quote}”`.split(/\s+/).forEach((w) => {
    const span = M.el("span", { class: norm(w) === "temperature" ? "gold" : "", text: `${w} ` }, body);
    M.set(span, { opacity: 0.16 });
    const j = said.findIndex((x, n) => n >= from && norm(x.w) === norm(w));
    if (j >= 0) from = j + 1;
    tl.to(span, { opacity: 1 }, j >= 0 ? said[j].start : t0 + 0.4, { dur: 0.45, ease: "out-cubic" });
  });
  M.set(quote, { x: qx, y: qy, opacity: 0 });
  M.appear(tl, quote, t0 + 0.3, { dur: 0.6, y: 16 });

  // then its two next steps, in its own words
  const ny = qy + quote.offsetHeight + 70;
  const next = label(front, "Next", {
    x: qx,
    y: ny,
    size: 30,
    weight: 600,
    color: "var(--video-accent-2)",
    upper: true,
  });
  M.appear(tl, next, cue(b.cues.next), { dur: 0.45, y: 12 });
  const steps = [
    ["Saturate to bottom-hole temperature", b.cues.one],
    ["Pause coring for one circulation after each addition", b.cues.two],
  ];
  let y = ny + 62;
  const cards = steps.map(([textOf, at], k) => {
    const card = M.el("div", { class: "layer card" }, front);
    card.setAttribute("data-layout-allow-occlusion", "");
    Object.assign(card.style, { width: `${qw}px`, gap: "30px" });
    M.el("div", { class: "card-num", text: String(k + 1).padStart(2, "0") }, card);
    const t = M.el("div", { class: "card-title", text: textOf }, M.el("div", { class: "card-body" }, card));
    Object.assign(t.style, { fontSize: "42px", fontWeight: "400", lineHeight: "1.18" });
    M.set(card, { x: qx, y, opacity: 0 });
    y += card.offsetHeight + 30;
    M.appear(tl, card, cue(at) - 0.1, { dur: 0.5, y: 14 });
    return card;
  });
  // the runs a pause after each addition is aimed at
  order.slice(0, 12).forEach((i, k) => pulse(tl, i, cue(b.cues.two) + 0.5 + k * 0.07, 1.18));

  const chip = speaker(ctx, b, t0 + 0.1, T.end(b.line) + 0.4);
  return [chip, count, sub, quote, next, ...cards, sh.field, sh.plate];
}
