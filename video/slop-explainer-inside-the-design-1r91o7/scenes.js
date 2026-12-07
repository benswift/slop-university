// Inside the Design Space, Five Years at a Glance: the scenes this video draws
// for itself (beats.js calls one export per `scene` beat in spec.json).
//
// One continuous surface: `wall` lays out the report's year at a glance as
// eight tiles and a cursor, and the four visits (`variance`, `sprint`,
// `reports`, `sealed`) each open one tile to fill the frame, play the impact
// area behind its number, and fold back into the tile with its figure in gold.
// `glance` holds the finished wall and hands everything back for the engine to
// clear. The wall and the cursor outlive their own beats, so they are shared
// through `wall` below (the build runs once, in beat order).
//
// Every number on screen is the report's (slop-impact-inside-the-design-ywvxad):
// the top row is its "By the numbers" page; the variance chart is Figure 3
// (recipe's 8 and 44 from its caption, the other points read off the figure,
// each year's six summing to 100); the report-element bars are Figure 5's
// printed values. The batch dots, the 214 graduates and the 143 sealed
// predictions are unit marks: schematic, carrying only the report's
// proportions.

import * as M from "./kit/motion/motion.js";
import { figure } from "./kit/beats.js";

// ---------------------------------------------------------------- the data
// Figure 3: share of between-batch variance (%), 2022 audit and 2025 re-audit
const SOURCES = [
  ["Bench or station", 31, 8],
  ["Operator", 18, 12],
  ["Addition rate", 17, 6],
  ["Day of preparation", 14, 13],
  ["Excipient lot", 12, 17],
  ["Recipe", 8, 44],
];
// Figure 5: share of reports carrying each element, 2021 to 2025 (n = 386)
const YEARS = [2021, 2022, 2023, 2024, 2025];
const ELEMENTS = [
  ["Held-constant list", [11, 34, 62, 85, 96]],
  ["Randomised run order", [42, 51, 66, 78, 88]],
  ["Blocking declared", [19, 28, 47, 63, 74]],
  ["Centre-point replicates", [36, 40, 49, 57, 64]],
  ["Confirmation run", [22, 27, 38, 49, 58]],
  ["Pre-registered design", [3, 6, 14, 25, 39]],
];

// One group's batches, schematic: bench (0/1) and addition rate (0/1)
// outweigh recipe (three of them), as the audit found; a metered pump takes
// out the rate's share and a single station the bench's.
const BATCHES = Array.from({ length: 24 }, (_, i) => {
  const bench = i % 2;
  const rate = Math.floor(i / 2) % 2;
  const recipe = Math.floor(i / 4) % 3;
  const noise = (M.hash(i + 7) - 0.5) * 0.24;
  return { i, bench, rate, recipe, noise, jit: M.hash(i + 31) - 0.5 };
});
const size = (b, pump, station) =>
  (1 - station) * 1.6 * b.bench + (1 - pump) * 1.1 * b.rate + 0.3 * (b.recipe - 1) + b.noise;

// ---------------------------------------------------------------- styling
const ink = "var(--video-text)";
const ink2 = "var(--video-text-2)";
const gold = "var(--video-accent)";
const muted = "var(--muted)";
const hairline = "var(--hairline)";
const ground = "var(--video-ground)";

const hidden = (els) => M.set(els, { opacity: 0 });

// a block of type at (x, y) in its parent's coordinates
function type(parent, s, x, y, o = {}) {
  const d = M.el("div", { text: s }, parent);
  // the visits' panel covers the wall on purpose
  d.dataset.layoutAllowOcclusion = "";
  Object.assign(d.style, {
    position: "absolute",
    left: `${x}px`,
    top: `${y}px`,
    fontSize: `${o.size ?? 34}px`,
    fontWeight: String(o.weight ?? 400),
    lineHeight: String(o.lh ?? 1.15),
    color: o.color ?? ink,
    whiteSpace: o.w ? "normal" : "nowrap",
    fontVariantNumeric: "tabular-nums",
    letterSpacing: o.ls ?? "normal",
    textTransform: o.upper ? "uppercase" : "none",
    textAlign: o.align ?? "left",
    ...(o.w ? { width: `${o.w}px` } : {}),
  });
  return d;
}
const kicker = (parent, s, x, y) =>
  type(parent, s, x, y, {
    size: 32,
    weight: 600,
    color: "var(--video-accent-2)",
    ls: "0.08em",
    upper: true,
  });

function svgIn(parent, w, h, x = 0, y = 0) {
  const s = M.svg("svg", { width: w, height: h, viewBox: `0 0 ${w} ${h}` }, parent);
  Object.assign(s.style, {
    position: "absolute",
    left: `${x}px`,
    top: `${y}px`,
    overflow: "visible",
  });
  return s;
}
function shape(parent, tag, attrs, style = {}) {
  const e = M.svg(tag, attrs, parent);
  Object.assign(e.style, style);
  return e;
}
// a stroke drawn on by its dash
function drawable(e) {
  e.setAttribute("pathLength", 1);
  Object.assign(e.style, { strokeDasharray: "1 2", strokeDashoffset: "1" });
  return e;
}
const drawIn = (tl, els, t, dur = 0.6, stagger = 0) =>
  tl.to(els, { strokeDashoffset: 0 }, t, { dur, stagger, ease: "out-cubic" });

// a number counting up to its value over [at, at + dur]
function count(tl, el, value, at, dur = 1.2, fmt = (v) => figure(v)) {
  const e = M.ease("out-cubic");
  el.textContent = fmt(0);
  tl.draw((t) => {
    el.textContent = fmt(value * e(M.clamp((t - at) / dur, 0, 1)));
  });
}

// ---------------------------------------------------------------- geometry
// the wall: a header, then two rows of four tiles; the panel a visit opens
function layout(W, H) {
  const G = 24;
  const GY = 104;
  const TW = (W - 120 - 3 * G) / 4;
  const TH = (H - 40 - GY - G) / 2;
  const tile = (i) => ({
    x: 60 + (i % 4) * (TW + G),
    y: GY + Math.floor(i / 4) * (TH + G),
    w: TW,
    h: TH,
  });
  return { G, GY, TW, TH, tile, P: { x: 60, y: 24, w: W - 120, h: H - 24 - 30 } };
}

// shared across the scenes of the one build: the wall's tiles and the cursor
let wall = null;

// ---------------------------------------------------------------- the cursor
function makeCursor(scene) {
  const c = M.layer(scene, 0, 0);
  c.style.zIndex = "100";
  const s = M.svg("svg", { width: 46, height: 60, viewBox: "-3 -3 46 60" }, c);
  Object.assign(s.style, { position: "absolute", left: "-3px", top: "-3px", overflow: "visible" });
  shape(
    s,
    "path",
    { d: "M0 0 L0 42 L10.5 32.5 L18 49 L25.5 45.5 L18 29.5 L31.5 29.5 Z" },
    { fill: ink, stroke: ground, strokeWidth: "3px", strokeLinejoin: "round" },
  );
  M.set(c, { transformOrigin: "0 0", opacity: 0 });
  return c;
}
function moveTo(tl, x, y, t, dur = 0.6) {
  tl.to(wall.cursor, { x, y }, t, { dur, ease: "in-out-cubic" });
}
// a press: the pointer dips and a gold ring spreads from its tip
function click(tl, scene, x, y, t) {
  tl.to(wall.cursor, { scale: 0.84 }, t - 0.08, { dur: 0.08, ease: "in-quad" });
  tl.to(wall.cursor, { scale: 1 }, t + 0.02, { dur: 0.16, ease: "out-quad" });
  const r = M.layer(scene, x - 40, y - 40);
  r.style.zIndex = "99";
  const s = svgIn(r, 80, 80);
  shape(s, "circle", { cx: 40, cy: 40, r: 34, fill: "none" }, { stroke: gold, strokeWidth: "4px" });
  M.set(r, { transformOrigin: "40px 40px", opacity: 0, scale: 0.3 });
  tl.set(r, { opacity: 0.95 }, t);
  tl.to(r, { scale: 1.3, opacity: 0 }, t, { dur: 0.55, ease: "out-cubic" });
}

// ---------------------------------------------------------------- the tiles
// Each tile: its label, its figure in ink (and a gold copy for when it has
// been visited), and a small chart drawn in ink.
function makeTile(scene, g, { label, value, fmt, sub }) {
  const t = M.layer(scene, g.x, g.y);
  t.dataset.layoutAllowOverlap = "";
  t.dataset.layoutAllowOcclusion = "";
  Object.assign(t.style, {
    width: `${g.w}px`,
    height: `${g.h}px`,
    background: ground,
    border: `2px solid ${hairline}`,
  });
  type(t, label, 26, 20, { size: 32, w: g.w - 52, color: ink2 });
  const fig = (color) => {
    const d = type(t, fmt(value), 24, 100, { size: 96, weight: 300, lh: 1, color });
    if (sub) {
      const s = M.el("span", { text: sub }, d);
      s.dataset.layoutAllowOcclusion = "";
      Object.assign(s.style, { fontSize: "44px", marginLeft: "12px" });
    }
    return d;
  };
  const inkFig = fig(ink);
  const goldFig = fig(gold);
  M.set(goldFig, { opacity: 0 });
  const chart = svgIn(t, g.w - 52, g.h - 238, 26, 216);
  return { el: t, inkFig, goldFig, chart, g, value, fmt, w: g.w - 52, h: g.h - 238 };
}

// ---------------------------------------------------------------- the panel
// A visit: the cursor presses the tile, a cream panel grows from the tile's
// rectangle to the frame (the same shape across the cut), and the visit's
// content fades in over it; `fold` runs it all back and lights the figure.
function openPanel(tl, scene, k, t) {
  const { P } = wall.L;
  const g = wall.tiles[k].g;
  const panel = M.layer(scene, 0, 0);
  Object.assign(panel.style, {
    width: `${P.w}px`,
    height: `${P.h}px`,
    background: ground,
    border: `3px solid ${hairline}`,
    zIndex: "20",
  });
  M.set(panel, {
    x: g.x,
    y: g.y,
    scaleX: g.w / P.w,
    scaleY: g.h / P.h,
    transformOrigin: "0 0",
    opacity: 0,
  });
  // the cursor comes to the tile's figure and presses it
  const cx = g.x + g.w * 0.62;
  const cy = g.y + 150;
  moveTo(tl, cx, cy, t - 0.7, 0.62);
  click(tl, scene, cx, cy, t);
  tl.to(wall.tiles[k].el, { borderColor: gold }, t, { dur: 0.15 });
  tl.set(panel, { opacity: 1 }, t + 0.08);
  tl.to(panel, { x: P.x, y: P.y, scaleX: 1, scaleY: 1 }, t + 0.08, {
    dur: 0.6,
    ease: "in-out-cubic",
  });
  const content = M.layer(scene, 0, 0);
  content.style.zIndex = "21";
  content.dataset.layoutAllowOverlap = "";
  content.dataset.layoutAllowOcclusion = "";
  M.set(content, { opacity: 0 });
  tl.to(content, { opacity: 1 }, t + 0.55, { dur: 0.35 });
  return { panel, content, k, open: t + 0.68 };
}
function fold(tl, v, t) {
  const { P } = wall.L;
  const tile = wall.tiles[v.k];
  const g = tile.g;
  tl.to(v.content, { opacity: 0 }, t, { dur: 0.3, ease: "in-cubic" });
  tl.to(v.panel, { x: g.x, y: g.y, scaleX: g.w / P.w, scaleY: g.h / P.h }, t + 0.2, {
    dur: 0.55,
    ease: "in-out-cubic",
  });
  tl.to(v.panel, { opacity: 0 }, t + 0.75, { dur: 0.15 });
  tl.to(tile.inkFig, { opacity: 0 }, t + 0.8, { dur: 0.4 });
  tl.to(tile.goldFig, { opacity: 1 }, t + 0.8, { dur: 0.4 });
  tl.to(tile.el, { borderColor: hairline }, t + 0.9, { dur: 0.4 });
  if (tile.key?.length) tl.to(tile.key, { fill: gold }, t + 0.85, { dur: 0.4 });
  tile.visited = true;
}

// the researcher speaking, top right of the panel: headshot, name and title
function speaker(parent, A, img, ref, W) {
  const who = A.people[ref.headshot];
  const box = M.layer(parent, W - 640, 50);
  const face = img(ref);
  face.classList.add("headshot");
  Object.assign(face.style, {
    position: "absolute",
    left: "0px",
    top: "0px",
    width: "116px",
    height: "116px",
  });
  box.appendChild(face);
  type(box, who.name, 140, 2, { size: 40, weight: 400 });
  type(box, who.title, 140, 56, { size: 30, w: 420, color: ink2 });
  hidden(box);
  return box;
}

// ================================================================ the scenes

// The wall: the report's year at a glance, built tile by tile.
export function wall_({ b, t0, tl, T, W, H, scene, cue }) {
  return buildWall({ b, t0, tl, T, W, H, scene, cue });
}
export { wall_ as wall };

function buildWall({ b, t0, tl, W, H, scene, cue }) {
  const L = layout(W, H);
  // the whole wall in one layer, so the close can draw it back in one move
  const box = M.layer(scene, 0, 0);
  wall = { L, tiles: [], els: [box], box };
  const head = type(box, "Inside the Design Space", 60, 34, { size: 44, weight: 300 });
  head.classList.add("layer");
  const right = type(box, "Impact Report 2021–2026", 0, 40, {
    size: 34,
    color: ink2,
    w: W - 60,
    align: "right",
  });
  right.classList.add("layer");
  for (const x of [head, right]) x.dataset.layoutAllowOcclusion = "";
  hidden([head, right]);
  M.appear(tl, [head, right], t0 + 0.05, { dur: 0.5, y: 12 });


  const pct = (v) => `${Math.round(v)}%`;
  const defs = [
    { label: "Designed experiments", value: 1146, fmt: (v) => figure(v) },
    { label: "Sprint completions", value: 2380, fmt: (v) => figure(v) },
    { label: "Collaborators", value: 52, fmt: (v) => figure(v) },
    { label: "Reports declaring held-constant factors", value: 96, fmt: pct },
    { label: "Recipe’s share of between-batch variance", value: 44, fmt: pct },
    { label: "Graduates running a further design", value: 61, fmt: pct },
    {
      label: "Written protocol in routine use",
      value: 7,
      fmt: (v) => String(Math.round(v)),
      sub: "of 11",
    },
    {
      label: "Sealed predictions within interval",
      value: 117,
      fmt: (v) => String(Math.round(v)),
      sub: "of 143",
    },
  ];
  const tiles = defs.map((d, i) => makeTile(box, L.tile(i), d));
  wall.tiles = tiles;


  // tiles arrive row by row, then every figure counts up together
  const at = t0 + 0.15;
  const order = [0, 1, 2, 3, 4, 5, 6, 7];
  order.forEach((i, n) => {
    hidden(tiles[i].el);
    M.appear(tl, tiles[i].el, at + n * 0.09, { dur: 0.5, y: 20 });
  });
  const tc = cue(b.at, at + 1); // "designed"
  tiles.forEach((x, i) => {
    if (i === 2) return;
    count(tl, x.inkFig.firstChild, x.value, tc + (i % 4) * 0.08, 1.3, x.fmt);
  });
  // ink figure: a text node is the first child, the span (if any) after it
  const tcol = cue(b.collab, tc + 1.2); // "fifty-two"
  count(tl, tiles[2].inkFig.firstChild, 52, tcol, 0.6, tiles[2].fmt);

  // ---- the small charts, in ink
  const ch = (i) => tiles[i];
  // 0: designed experiments, run on School templates since 2021
  type(ch(0).el, "on School templates since 2021", 26, 228, { size: 30, w: ch(0).w, color: ink2 });
  // 1: Sprint completions: 412 of them by formulation scientists
  {
    const x = ch(1);
    shape(x.chart, "rect", { x: 0, y: 6, width: x.w, height: 18 }, { fill: hairline });
    const part = shape(
      x.chart,
      "rect",
      { x: 0, y: 6, width: (x.w * 412) / 2380, height: 18 },
      { fill: ink },
    );
    M.set(part, { scaleX: 0, transformOrigin: "0 50%" });
    tl.to(part, { scaleX: 1 }, tc + 0.6, { dur: 0.8, ease: "out-cubic" });
    type(x.el, "412 by formulation scientists", 26, 256, { size: 30, w: x.w, color: ink2 });
  }
  // 2: collaborators, 52 dots
  {
    const x = ch(2);
    const dots = Array.from({ length: 52 }, (_, n) =>
      shape(
        x.chart,
        "circle",
        { cx: 9 + (n % 13) * ((x.w - 18) / 12), cy: 12 + Math.floor(n / 13) * 28, r: 8 },
        { fill: ink },
      ),
    );
    hidden(dots);
    tl.to(dots, { opacity: 1 }, tcol, { dur: 0.12, stagger: 0.011 });
  }
  // 3: reports declaring held-constant factors: a gauge from 0 to 100, 2021's 11 marked
  {
    const x = ch(3);
    shape(x.chart, "rect", { x: 0, y: 6, width: x.w, height: 18 }, { fill: hairline });
    const fill = shape(
      x.chart,
      "rect",
      { x: 0, y: 6, width: x.w * 0.96, height: 18 },
      { fill: ink },
    );
    M.set(fill, { scaleX: 0, transformOrigin: "0 50%" });
    tl.to(fill, { scaleX: 1 }, tc + 0.2, { dur: 1.1, ease: "out-cubic" });
    x.key = [fill];
    const tick = shape(
      x.chart,
      "line",
      { x1: x.w * 0.11, y1: 0, x2: x.w * 0.11, y2: 32 },
      { stroke: ink, strokeWidth: "3px" },
    );
    hidden(tick);
    tl.to(tick, { opacity: 1 }, tc + 0.9, { dur: 0.3 });
    const lab = type(x.el, "11% in 2021", 26, 262, { size: 30, color: ink2 });
    hidden(lab);
    tl.to(lab, { opacity: 1 }, tc + 0.9, { dur: 0.3 });
  }
  // 4: recipe's share of variance, 2022 to 2025, on Figure 3's 0-50 scale
  {
    const x = ch(4);
    const sx = (v) => 8 + (v / 50) * (x.w - 16);
    const axis = drawable(
      shape(
        x.chart,
        "path",
        { d: `M0 70 L${x.w} 70`, fill: "none" },
        { stroke: hairline, strokeWidth: "3px" },
      ),
    );
    const stem = drawable(
      shape(
        x.chart,
        "path",
        { d: `M${sx(8)} 40 L${sx(44)} 40`, fill: "none" },
        { stroke: muted, strokeWidth: "4px" },
      ),
    );
    const a = shape(x.chart, "circle", { cx: sx(8), cy: 40, r: 12 }, { fill: ink });
    const z = shape(x.chart, "circle", { cx: sx(44), cy: 40, r: 12 }, { fill: ink });
    hidden([a, z]);
    drawIn(tl, [axis], tc + 0.3, 0.6);
    tl.to(a, { opacity: 1 }, tc + 0.5, { dur: 0.3 });
    drawIn(tl, [stem], tc + 0.6, 0.7);
    tl.to(z, { opacity: 1 }, tc + 1.2, { dur: 0.3 });
    const l8 = type(x.el, "8%", 26 + sx(8) - 14, 300, { size: 30, color: ink2 });
    hidden(l8);
    tl.to(l8, { opacity: 1 }, tc + 0.6, { dur: 0.3 });
    x.key = [z];
  }
  // 5: graduates running a further design, at 12 and 24 months
  {
    const x = ch(5);
    const rows = [
      ["12 months", 61],
      ["24 months", 38],
    ];
    rows.forEach(([lab, v], n) => {
      const y = n * 52;
      type(x.el, lab, 26, 216 + y + 2, { size: 30, color: ink2 });
      const bx = 160;
      const bw = x.w - bx;
      shape(x.chart, "rect", { x: bx, y: y + 8, width: bw, height: 22 }, { fill: hairline });
      const bar = shape(
        x.chart,
        "rect",
        { x: bx, y: y + 8, width: (bw * v) / 100, height: 22 },
        { fill: ink },
      );
      M.set(bar, { scaleX: 0, transformOrigin: "0 50%" });
      tl.to(bar, { scaleX: 1 }, tc + 0.4 + n * 0.25, { dur: 0.9, ease: "out-cubic" });
      if (n === 0) x.key = [bar];
    });
  }
  // 6: written protocol in routine use, in 7 of the 11 groups
  {
    const x = ch(6);
    const dots = Array.from({ length: 11 }, (_, n) =>
      shape(
        x.chart,
        "circle",
        { cx: 15 + n * ((x.w - 30) / 10), cy: 30, r: 14 },
        n < 7 ? { fill: ink } : { fill: "none", stroke: ink, strokeWidth: "3px" },
      ),
    );
    hidden(dots);
    tl.to(dots, { opacity: 1 }, tc + 0.5, { dur: 0.2, stagger: 0.06 });
    type(x.el, "of the eleven groups", 26, 282, { size: 30, color: ink2 });
  }
  // 7: sealed predictions: one tick per prediction, the 117 within in ink
  {
    const x = ch(7);
    const step = x.w / 143;
    const ticks = Array.from({ length: 143 }, (_, n) =>
      shape(
        x.chart,
        "rect",
        { x: n * step, y: 4, width: Math.max(1.4, step * 0.62), height: 52 },
        { fill: n < 117 ? ink : hairline },
      ),
    );
    hidden(ticks);
    tl.to(ticks, { opacity: 1 }, tc + 0.4, { dur: 0.1, stagger: 0.007 });
    x.key = ticks.slice(0, 117);
  }

  // the cursor comes in on "glance"
  wall.cursor = makeCursor(scene);
  const tg = cue(b.cursor, tc + 3);
  M.set(wall.cursor, { x: W - 260, y: H - 40 });
  tl.to(wall.cursor, { opacity: 1 }, tg - 0.2, { dur: 0.3 });
  return [];
}

// ---------------------------------------------------------------- visit 1
// Finding where the variance lives: one group's batches, sorted by bench,
// addition rate and recipe; the pump and the single station; then Figure 3.
export function variance({ b, t0, tl, T, A, W, H, scene, img, cue }) {
  const { P } = wall.L;
  const v = openPanel(tl, scene, 4, cue(b.open, t0 + 0.3));
  const C = v.content;
  kicker(C, "Finding where the variance lives", P.x + 50, P.y + 40);
  const tAudit = cue(b.audit);
  const tBench = cue(b.bench);
  const tAdd = cue(b.addition);
  const tRecipe = cue(b.recipe);
  const tPump = cue(b.pump);
  const tStation = cue(b.station);
  const tGroups = cue(b.groups);
  const t8 = cue(b.from8);
  const t44 = cue(b.to44);

  // ---- the batches and their controls
  const part1 = M.layer(C, 0, 0);
  // controls, left: three ways to sort, then two changes to the bench
  const cx0 = P.x + 50;
  const btnW = 420;
  const sorts = ["Bench or station", "Addition rate", "Recipe"];
  const btnY = [P.y + 190, P.y + 290, P.y + 390];
  const btns = sorts.map((s, n) => {
    const d = M.layer(part1, cx0, btnY[n]);
    Object.assign(d.style, {
      width: `${btnW}px`,
      height: "74px",
      border: `3px solid ${ink}`,
      borderRadius: "37px",
    });
    const on = M.el("div", {}, d);
    Object.assign(on.style, {
      position: "absolute",
      inset: "0",
      borderRadius: "37px",
      background: ink,
    });
    M.set(on, { opacity: 0 });
    const tx = type(d, s, 34, 14, { size: 36 });
    const txOn = type(d, s, 34, 14, { size: 36, color: ground });
    M.set(txOn, { opacity: 0 });
    return { d, on, txOn, x: cx0, y: btnY[n] };
  });
  const switches = ["Metered pump", "Single station"].map((s, n) => {
    const y = P.y + 540 + n * 100;
    const d = M.layer(part1, cx0, y);
    const sv = svgIn(d, 100, 56);
    const track = shape(
      sv,
      "rect",
      { x: 2, y: 6, width: 92, height: 44, rx: 22 },
      { fill: "none", stroke: ink, strokeWidth: "3px" },
    );
    const trackOn = shape(
      sv,
      "rect",
      { x: 2, y: 6, width: 92, height: 44, rx: 22 },
      { fill: gold },
    );
    M.set(trackOn, { opacity: 0 });
    const knob = shape(sv, "circle", { cx: 28, cy: 28, r: 15 }, { fill: ink });
    type(d, s, 124, 7, { size: 36 });
    return { d, trackOn, knob, x: cx0, y };
  });
  const rule = shape(
    svgIn(part1, W, H),
    "line",
    { x1: cx0, y1: P.y + 500, x2: cx0 + btnW, y2: P.y + 500 },
    { stroke: hairline, strokeWidth: "3px" },
  );
  hidden([...btns.map((x) => x.d), ...switches.map((x) => x.d), rule]);
  M.appear(
    tl,
    btns.map((x) => x.d),
    v.open + 0.1,
    { dur: 0.4, y: 14, stagger: 0.08 },
  );
  M.appear(tl, [rule, ...switches.map((x) => x.d)], v.open + 0.4, {
    dur: 0.4,
    y: 14,
    stagger: 0.08,
  });

  // the plot, right: each batch a dot along particle size
  const X0 = P.x + 620;
  const X1 = P.x + P.w - 70;
  const Y0 = P.y + 200;
  const Y1 = P.y + 720;
  const sv = svgIn(part1, W, H);
  const axis = drawable(
    shape(
      sv,
      "path",
      { d: `M${X0} ${Y1 + 20} L${X1} ${Y1 + 20}`, fill: "none" },
      { stroke: ink, strokeWidth: "3px" },
    ),
  );
  const axLab = type(part1, "Particle size", X1 - 220, Y1 + 34, {
    size: 32,
    color: ink2,
    w: 220,
    align: "right",
  });
  hidden(axLab);
  drawIn(tl, [axis], v.open + 0.2, 0.6);
  tl.to(axLab, { opacity: 1 }, v.open + 0.5, { dur: 0.4 });
  const sxFor = (s) => X0 + 60 + ((s + 0.45) / 3.4) * (X1 - X0 - 120);
  // grouping: rows by a key, evenly down the plot
  const rowsY = (n) => Array.from({ length: n }, (_, k) => Y0 + ((k + 0.5) * (Y1 - Y0)) / n);
  const keyOf = {
    none: () => 0,
    bench: (d) => d.bench,
    rate: (d) => d.rate,
    recipe: (d) => d.recipe,
  };
  const nOf = { none: 1, bench: 2, rate: 2, recipe: 3 };
  // the states in time: [t, grouping, pump, station]
  const states = [
    [tAudit, "none", 0, 0],
    [tBench, "bench", 0, 0],
    [tAdd, "rate", 0, 0],
    [tRecipe, "recipe", 0, 0],
    [tPump, "recipe", 1, 0],
    [tStation, "recipe", 1, 1],
  ];
  const pos = (d, [, grp, pump, station]) => {
    const n = nOf[grp];
    const ys = rowsY(n);
    const spread = n === 1 ? 170 : n === 2 ? 46 : 34;
    return { x: sxFor(size(d, pump, station)), y: ys[keyOf[grp](d)] + d.jit * spread };
  };
  // faint rails under each row while the batches are sorted
  const rails = (n) =>
    rowsY(n).map((y) =>
      shape(sv, "line", { x1: X0, y1: y, x2: X1, y2: y }, { stroke: hairline, strokeWidth: "3px" }),
    );
  const rails2 = rails(2);
  const rails3 = rails(3);
  hidden([...rails2, ...rails3]);
  tl.to(rails2, { opacity: 1 }, tBench, { dur: 0.4 });
  tl.to(rails2, { opacity: 0 }, tRecipe, { dur: 0.3 });
  tl.to(rails3, { opacity: 1 }, tRecipe, { dur: 0.4 });
  const e = M.ease("in-out-cubic");
  const dots = BATCHES.map((d) => shape(sv, "circle", { cx: 0, cy: 0, r: 15 }, { fill: ink }));
  hidden(dots);
  dots.forEach((el, n) => {
    tl.to(el, { opacity: 1 }, tAudit + M.hash(n + 3) * 0.6, { dur: 0.3 });
  });
  tl.draw((t) => {
    let k = 0;
    while (k + 1 < states.length && t >= states[k + 1][0]) k++;
    const from = states[Math.max(0, k - 1)];
    const p = e(M.clamp((t - states[k][0]) / 0.7, 0, 1));
    BATCHES.forEach((d, n) => {
      const a = pos(d, from);
      const z = pos(d, states[k]);
      dots[n].setAttribute("cx", M.lerp(a.x, z.x, p));
      dots[n].setAttribute("cy", M.lerp(a.y, z.y, p));
    });
  });
  // the cursor presses each sort in turn, on its word
  const press = (x, y, t, then) => {
    moveTo(tl, x, y, t - 0.62, 0.5);
    click(tl, scene, x, y, t - 0.04);
    then?.(t);
  };
  btns.forEach((bt, n) => {
    const t = [tBench, tAdd, tRecipe][n];
    press(bt.x + btnW - 90, bt.y + 40, t, () => {
      tl.to([bt.on, bt.txOn], { opacity: 1 }, t, { dur: 0.15 });
      const next = [tAdd, tRecipe, null][n];
      if (next) tl.to([bt.on, bt.txOn], { opacity: 0 }, next, { dur: 0.15 });
    });
  });
  // Signy Okpara's plate, then the pump and the station
  const plate = speaker(C, A, img, b.speaker, W);
  M.appear(tl, plate, T.start(3) - 0.2, { dur: 0.5, y: 14 });
  switches.forEach((s, n) => {
    const t = [tPump, tStation][n];
    press(s.x + 60, s.y + 30, t, () => {
      tl.to(s.trackOn, { opacity: 1 }, t, { dur: 0.25 });
      tl.to(s.knob, { x: 40, fill: ground }, t, { dur: 0.3, ease: "out-cubic" });
    });
  });

  // ---- Figure 3, drawn: six sources, 2022 in ink travelling to 2025 in gold
  const tSwap = Math.min(tGroups - 0.45, T.end(3) + 0.25);
  tl.to(part1, { opacity: 0 }, tSwap, { dur: 0.35, ease: "in-cubic" });
  tl.to(plate, { opacity: 0 }, tSwap, { dur: 0.35 });
  moveTo(tl, P.x + P.w - 120, P.y + P.h - 80, tSwap, 0.7);
  const part2 = M.layer(C, 0, 0);
  const fx0 = P.x + 520;
  const fx1 = P.x + P.w - 110;
  const fx = (val) => fx0 + (val / 50) * (fx1 - fx0);
  const ry = (n) => P.y + 180 + n * 96;
  const axY = ry(5) + 60;
  const s2 = svgIn(part2, W, H);
  const grid = [0, 10, 20, 30, 40, 50].map((g) =>
    drawable(
      shape(
        s2,
        "path",
        { d: `M${fx(g)} ${ry(0) - 36} L${fx(g)} ${axY}`, fill: "none" },
        { stroke: hairline, strokeWidth: "2px" },
      ),
    ),
  );
  const ticks = [0, 10, 20, 30, 40, 50].map((g) =>
    type(part2, String(g), fx(g) - 40, axY + 12, { size: 32, color: ink2, w: 80, align: "center" }),
  );
  const axTitle = type(part2, "Share of between-batch variance (%)", fx0, axY + 58, {
    size: 32,
    color: ink2,
    w: fx1 - fx0,
    align: "center",
  });
  const legend = M.layer(part2, fx1 - 560, P.y + 34);
  const lsv = svgIn(legend, 40, 40, 0, 6);
  shape(lsv, "circle", { cx: 14, cy: 16, r: 12 }, { fill: ink });
  type(legend, "2022 audit", 36, 0, { size: 32 });
  const lsv2 = svgIn(legend, 40, 40, 250, 6);
  shape(lsv2, "circle", { cx: 14, cy: 16, r: 12 }, { fill: gold });
  type(legend, "2025 re-audit", 286, 0, { size: 32 });
  const labs = SOURCES.map(([name], n) =>
    type(part2, name, P.x + 40, ry(n) - 21, { size: 34, w: fx0 - P.x - 80, align: "right" }),
  );
  const recipeGold = type(part2, "Recipe", P.x + 40, ry(5) - 21, {
    size: 34,
    w: fx0 - P.x - 80,
    align: "right",
    color: gold,
    weight: 500,
  });
  hidden([...ticks, axTitle, legend, ...labs, recipeGold]);
  const tFig = tGroups;
  drawIn(tl, grid, tFig - 0.2, 0.5, 0.04);
  tl.to([...ticks, axTitle, legend], { opacity: 1 }, tFig - 0.1, { dur: 0.4 });
  tl.to(labs, { opacity: 1 }, tFig, { dur: 0.35, stagger: 0.06 });
  const tRec = T.word(4, "recipe");
  tl.to(labs[5], { opacity: 0 }, tRec, { dur: 0.3 });
  tl.to(recipeGold, { opacity: 1 }, tRec, { dur: 0.3 });

  const stems = SOURCES.map((_, n) =>
    shape(
      s2,
      "line",
      { x1: 0, y1: ry(n), x2: 0, y2: ry(n) },
      { stroke: muted, strokeWidth: "4px" },
    ),
  );
  const was = SOURCES.map((_, n) =>
    shape(s2, "circle", { cx: 0, cy: ry(n), r: 15 }, { fill: ink }),
  );
  const now = SOURCES.map((_, n) =>
    shape(s2, "circle", { cx: 0, cy: ry(n), r: 15 }, { fill: gold }),
  );
  hidden([...was, ...now]);
  tl.to(was, { opacity: 1 }, tFig + 0.2, { dur: 0.3, stagger: 0.07 });
  // the travel ends on "forty-four"
  const tGo = Math.max(t8 + 0.35, t44 - 1.6);
  tl.to(now, { opacity: 1 }, tGo, { dur: 0.2 });
  const eT = M.ease("in-out-cubic");
  tl.draw((t) => {
    const p = eT(M.clamp((t - tGo) / (t44 - tGo), 0, 1));
    SOURCES.forEach(([, a, z], n) => {
      const x = fx(M.lerp(a, z, p));
      was[n].setAttribute("cx", fx(a));
      now[n].setAttribute("cx", x);
      stems[n].setAttribute("x1", fx(a));
      stems[n].setAttribute("x2", x);
    });
  });
  const l8 = type(part2, "8%", fx(8) - 110, ry(5) - 54, {
    size: 36,
    color: ink,
    w: 90,
    align: "right",
  });
  const l44 = type(part2, "44%", fx(44) + 24, ry(5) - 54, { size: 44, weight: 500, color: gold });
  hidden([l8, l44]);
  tl.to(l8, { opacity: 1 }, t8, { dur: 0.3 });
  tl.to(l44, { opacity: 1 }, t44, { dur: 0.3 });

  fold(tl, v, T.end(4) + 0.4);
  return [];
}

// ---------------------------------------------------------------- visit 2
// Designs that outlast the Sprint: 214 graduates, and who had run another
// design by 12 and by 24 months.
export function sprint({ b, t0, tl, T, A, W, H, scene, img, cue }) {
  const { P } = wall.L;
  const v = openPanel(tl, scene, 5, t0 + 0.55);
  const C = v.content;
  kicker(C, "Designs that outlast the Sprint", P.x + 50, P.y + 40);
  const plate = speaker(C, A, img, b.speaker, W);
  M.appear(tl, plate, v.open + 0.1, { dur: 0.5, y: 14 });
  const tMarks = cue(b.marks);
  const t12 = cue(b.year1);
  const t24 = T.word(5, "twenty-four");
  const t38 = cue(b.year2);

  // the marks: one per graduate
  const N = 214;
  const cols = 18;
  const sp = 42;
  const gx = P.x + 70;
  const gy = P.y + 300;
  const sv = svgIn(C, W, H);
  const rank = Array.from({ length: N }, (_, i) => i).sort(
    (p, q) => M.hash(p + 101) - M.hash(q + 101),
  );
  const order = new Array(N);
  rank.forEach((i, r) => (order[i] = r));
  const marks = Array.from({ length: N }, (_, i) =>
    shape(
      sv,
      "circle",
      { cx: gx + (i % cols) * sp + 14, cy: gy + Math.floor(i / cols) * sp + 14, r: 14 },
      { fill: ink },
    ),
  );
  const goldMarks = marks.map((m, i) =>
    shape(
      sv,
      "circle",
      { cx: m.getAttribute("cx"), cy: m.getAttribute("cy"), r: 14 },
      { fill: gold },
    ),
  );
  hidden([...marks, ...goldMarks]);
  marks.forEach((m, i) => tl.to(m, { opacity: 1 }, tMarks + (i / N) * 0.9, { dur: 0.2 }));
  // at 12 months 61% are lit; at 24, 38%
  const lit12 = (i) => order[i] < Math.round(0.61 * N);
  const lit24 = (i) => order[i] < Math.round(0.38 * N);
  marks.forEach((m, i) => {
    const jitter = M.hash(i + 55) * 0.35;
    if (lit12(i)) {
      tl.to(goldMarks[i], { opacity: 1 }, t12 + jitter, { dur: 0.3 });
      tl.to(m, { opacity: 0 }, t12 + jitter, { dur: 0.3 });
    } else {
      tl.to(m, { opacity: 0.16 }, t12 + jitter, { dur: 0.4 });
    }
    if (lit12(i) && !lit24(i)) {
      tl.to(goldMarks[i], { opacity: 0 }, t38 + jitter, { dur: 0.4 });
      tl.to(m, { opacity: 0.16 }, t38 + jitter, { dur: 0.4 });
    }
  });

  // the time scrubber above the marks
  const tx0 = gx + 14;
  const tx1 = gx + (cols - 1) * sp + 14;
  const ty = P.y + 236;
  const track = drawable(
    shape(
      sv,
      "path",
      { d: `M${tx0} ${ty} L${tx1} ${ty}`, fill: "none" },
      { stroke: ink, strokeWidth: "4px" },
    ),
  );
  const mx = (m) => tx0 + (m / 24) * (tx1 - tx0);
  const tickEls = [0, 12, 24].map((m) =>
    shape(
      sv,
      "line",
      { x1: mx(m), y1: ty - 14, x2: mx(m), y2: ty + 14 },
      { stroke: ink, strokeWidth: "4px" },
    ),
  );
  const tickLabs = [
    [0, "Sprint", "left"],
    [12, "12 months", "center"],
    [24, "24 months", "right"],
  ].map(([m, s, al]) =>
    type(C, s, al === "left" ? mx(m) - 10 : al === "right" ? mx(m) - 200 : mx(m) - 100, ty - 62, {
      size: 32,
      color: ink2,
      w: 210,
      align: al,
    }),
  );
  const head2 = M.layer(C, 0, 0);
  const play = shape(sv, "circle", { cx: 0, cy: ty, r: 15 }, { fill: gold });
  hidden([...tickEls, ...tickLabs, play, head2]);
  drawIn(tl, [track], v.open + 0.2, 0.6);
  tl.to([...tickEls, ...tickLabs], { opacity: 1 }, v.open + 0.4, { dur: 0.4 });
  tl.to(play, { opacity: 1 }, tMarks + 0.6, { dur: 0.3 });
  const eP = M.ease("in-out-cubic");
  tl.draw((t) => {
    const a = eP(M.clamp((t - (t12 - 0.9)) / 0.9, 0, 1));
    const z = eP(M.clamp((t - (t24 - 0.2)) / 1.1, 0, 1));
    play.setAttribute("cx", mx(12 * a + 12 * z));
  });

  // the readout, right
  const rx = P.x + 1010;
  const when = type(C, "Within 12 months", rx, P.y + 300, { size: 36, color: ink2 });
  const when2 = type(C, "At 24 months", rx, P.y + 300, { size: 36, color: ink2 });
  const n61 = type(C, "61%", rx - 8, P.y + 350, { size: 200, weight: 300, lh: 1, color: gold });
  const n38 = type(C, "38%", rx - 8, P.y + 350, { size: 200, weight: 300, lh: 1, color: gold });
  const what = type(C, "had run at least one further designed experiment", rx, P.y + 580, {
    size: 36,
    w: 640,
    lh: 1.25,
  });
  const n214 = type(C, "214", rx - 8, P.y + 350, { size: 200, weight: 300, lh: 1 });
  const who = type(C, "formulation scientists, followed for two years after their Sprint", rx, P.y + 580, {
    size: 36,
    w: 640,
    lh: 1.25,
  });
  hidden([when, when2, n61, n38, what, n214, who]);
  tl.to([n214, who], { opacity: 1 }, tMarks - 0.1, { dur: 0.4 });
  tl.to([n214, who], { opacity: 0 }, t12 - 0.35, { dur: 0.3 });
  tl.to([when, n61], { opacity: 1 }, t12, { dur: 0.35 });
  tl.to(what, { opacity: 1 }, t12 + 0.4, { dur: 0.4 });
  tl.to(when, { opacity: 0 }, t24, { dur: 0.3 });
  tl.to(when2, { opacity: 1 }, t24 + 0.3, { dur: 0.3 });
  tl.to(n61, { opacity: 0 }, t38 - 0.1, { dur: 0.3 });
  tl.to(n38, { opacity: 1 }, t38, { dur: 0.35 });
  moveTo(tl, P.x + P.w - 120, P.y + P.h - 80, v.open + 0.2, 0.8);

  fold(tl, v, T.end(5) + 0.45);
  return [];
}

// ---------------------------------------------------------------- visit 3
// Reading the report, not only the result: 386 reports, and Figure 5's six
// elements as the cursor drags the year from 2021 to 2025.
export function reports({ b, t0, tl, T, A, W, H, scene, img, cue }) {
  const { P } = wall.L;
  const v = openPanel(tl, scene, 3, t0 + 0.55);
  const C = v.content;
  kicker(C, "Reading the report, not only the result", P.x + 50, P.y + 40);
  const plate = speaker(C, A, img, b.speaker, W);
  M.appear(tl, plate, v.open + 0.1, { dur: 0.5, y: 14 });
  const tCount = T.word(6, "three");
  const tCountEnd = T.wordEnd(6, "eighty-six");
  const tListed = cue(b.listed);
  const tLo = cue(b.lo);
  const tHi = cue(b.hi);
  const tRose = T.word(6, "rose");

  // the 386, counted in
  const n386 = type(C, "0", P.x + 50, P.y + 120, { size: 120, weight: 300, lh: 1 });
  const lab386 = type(C, "designed-experiment reports, 2021–2025", P.x + 50, P.y + 250, {
    size: 34,
    color: ink2,
  });
  hidden([n386, lab386]);
  {
    const cols = 34;
    const pw = 28;
    const phh = 34;
    const sxp = (P.w - 100 - pw) / (cols - 1);
    const ps = svgIn(C, W, H);
    const pages = Array.from({ length: 386 }, (_, i) => {
      const x = P.x + 50 + (i % cols) * sxp;
      const y = P.y + 330 + Math.floor(i / cols) * 38;
      return shape(ps, "rect", { x, y, width: pw, height: phh }, {
        fill: ground,
        stroke: ink,
        strokeWidth: "2.5px",
      });
    });
    hidden(pages);
    const dur = Math.max(0.6, T.wordEnd(6, "eighty-six") - T.word(6, "three"));
    pages.forEach((pg, i) => tl.to(pg, { opacity: 1 }, T.word(6, "three") + (i / 386) * dur, { dur: 0.15 }));
    tl.to(pages, { opacity: 0 }, T.wordEnd(6, "eighty-six") + 0.1, { dur: 0.35, stagger: 0.0008 });
  }
  tl.to([n386, lab386], { opacity: 1 }, tCount - 0.1, { dur: 0.3 });
  count(tl, n386, 386, tCount, Math.max(0.6, tCountEnd - tCount));

  // Figure 5's elements as bars
  const bx0 = P.x + 560;
  const bx1 = P.x + P.w - 200;
  const bxv = (val) => bx0 + (val / 100) * (bx1 - bx0);
  const ry = (n) => P.y + 352 + n * 64;
  const sv = svgIn(C, W, H);
  const year = { k: 0 };
  // which year's values hold at t: the slider snaps to each year in turn
  const yTimes = YEARS.map((_, k) => (k === 0 ? -Infinity : M.lerp(tRose, tHi, k / 4)));
  const yearAt = (t) => {
    let k = 0;
    while (k + 1 < yTimes.length && t >= yTimes[k + 1]) k++;
    return k;
  };
  const eB = M.ease("out-cubic");
  const valueAt = (vals, t) => {
    const k = yearAt(t);
    const p = k === 0 ? 1 : eB(M.clamp((t - yTimes[k]) / 0.3, 0, 1));
    return k === 0 ? vals[0] : M.lerp(vals[k - 1], vals[k], p);
  };
  const tBars = tCountEnd + 0.3;
  const rows = ELEMENTS.map(([name, vals], n) => {
    const isHeld = n === 0;
    const lab = type(C, name, P.x + 40, ry(n) - 21, {
      size: 34,
      w: bx0 - P.x - 70,
      align: "right",
    });
    const labG = isHeld
      ? type(C, name, P.x + 40, ry(n) - 21, {
          size: 34,
          w: bx0 - P.x - 70,
          align: "right",
          color: gold,
          weight: 500,
        })
      : null;
    const trk = shape(sv, "rect", { x: bx0, y: ry(n) - 15, width: bx1 - bx0, height: 30 }, { fill: hairline });
    const bar = shape(sv, "rect", { x: bx0, y: ry(n) - 15, width: 0, height: 30 }, { fill: ink });
    const barG = isHeld
      ? shape(sv, "rect", { x: bx0, y: ry(n) - 15, width: 0, height: 30 }, { fill: gold })
      : null;
    const val = type(C, "", 0, ry(n) - 21, { size: 34 });
    hidden([lab, val, bar, trk]);
    if (labG) hidden([labG, barG]);
    tl.to([lab, bar, val, trk], { opacity: 1 }, tBars + n * 0.07, { dur: 0.3 });
    if (labG) {
      tl.to([labG, barG], { opacity: 1 }, tListed, { dur: 0.3 });
      tl.to([lab, bar], { opacity: 0 }, tListed, { dur: 0.3 });
    }
    const grow = (t) => eB(M.clamp((t - (tBars + n * 0.07)) / 0.6, 0, 1));
    tl.draw((t) => {
      const x = valueAt(vals, t) * grow(t);
      const w = bxv(x) - bx0;
      bar.setAttribute("width", w);
      if (barG) barG.setAttribute("width", w);
      val.textContent = String(Math.round(x));
      val.style.left = `${bxv(x) + 16}px`;
      val.style.color = isHeld && t >= tListed ? gold : ink;
    });
    return { lab, bar };
  });
  // the year slider beneath
  const sy = P.y + 760;
  const sx = (k) => bx0 + (k / 4) * (bx1 - bx0);
  const strack = drawable(
    shape(
      sv,
      "path",
      { d: `M${bx0} ${sy} L${bx1} ${sy}`, fill: "none" },
      { stroke: ink, strokeWidth: "4px" },
    ),
  );
  const sticks = YEARS.map((_, k) =>
    shape(
      sv,
      "line",
      { x1: sx(k), y1: sy - 10, x2: sx(k), y2: sy + 10 },
      { stroke: ink, strokeWidth: "3px" },
    ),
  );
  const slabs = YEARS.map((y, k) =>
    type(C, String(y), sx(k) - 60, sy + 20, { size: 32, color: ink2, w: 120, align: "center" }),
  );
  const handle = shape(
    sv,
    "circle",
    { cx: sx(0), cy: sy, r: 20 },
    { fill: ground, stroke: ink, strokeWidth: "4px" },
  );
  hidden([...sticks, ...slabs, handle]);
  drawIn(tl, [strack], tBars, 0.5);
  tl.to([...sticks, ...slabs, handle], { opacity: 1 }, tBars + 0.2, { dur: 0.35 });
  tl.to(handle, { fill: gold }, tLo - 0.1, { dur: 0.2 });
  // the cursor takes the handle and drags it, snapping to each year
  moveTo(tl, P.x + P.w - 120, P.y + P.h - 80, v.open + 0.2, 0.8);
  const hy = sy + 4;
  moveTo(tl, sx(0) + 4, hy, tLo - 0.75, 0.55);
  click(tl, scene, sx(0) + 4, hy, tLo - 0.15);
  const eD = M.ease("in-out-quad");
  const dragX = (t) => {
    const p = eD(M.clamp((t - tRose) / (tHi - tRose), 0, 1));
    return sx(0) + p * (sx(4) - sx(0));
  };
  tl.draw((t) => {
    if (t < tRose) {
      handle.setAttribute("cx", sx(0));
      return;
    }
    handle.setAttribute("cx", dragX(t));
  });
  tl.sample(
    wall.cursor,
    tRose,
    tHi - tRose,
    (p) => ({ x: sx(0) + 4 + eD(p) * (sx(4) - sx(0)), y: hy }),
    { ease: "linear" },
  );
  slabs.forEach((s, k) => {
    if (k === 0) return;
    tl.to(s, { color: ink }, yTimes[k], { dur: 0.15 });
  });
  moveTo(tl, P.x + P.w - 120, P.y + P.h - 80, tHi + 0.5, 0.7);

  fold(tl, v, T.end(6) + 0.45);
  return [];
}

// ---------------------------------------------------------------- visit 4
// Predicting the confirmation run: 143 sealed predictions open, and sort into
// the 117 within their stated interval and the 26 that were not.
export function sealed({ b, t0, tl, T, W, H, scene, cue }) {
  const { P } = wall.L;
  const v = openPanel(tl, scene, 7, t0 + 0.55);
  const C = v.content;
  kicker(C, "Predicting the confirmation run", P.x + 50, P.y + 40);
  const tSeal = cue(b.seal);
  const tOpen = T.word(7, "hundred");
  const t143 = T.word(7, "forty-three");
  const tWithin = T.word(7, "within");

  const N = 143;
  const cols = 13;
  const cw = 84;
  const chh = 60;
  const gx = P.x + 60;
  const gy = P.y + 140;
  const sv = svgIn(C, W, H);
  // which 26 fell outside: seeded
  const rank = Array.from({ length: N }, (_, i) => i).sort(
    (p, q) => M.hash(p + 211) - M.hash(q + 211),
  );
  const out = new Set(rank.slice(0, 26));
  // after the sort, the within fill the grid first, the 26 after them
  let wi = 0;
  let oi = 117;
  const slot = Array.from({ length: N }, (_, i) => (out.has(i) ? oi++ : wi++));
  const cell = (k) => ({ x: gx + (k % cols) * cw, y: gy + Math.floor(k / cols) * chh });
  const tSort = t143 + 0.05;
  const env = [];
  const res = [];
  for (let i = 0; i < N; i++) {
    const c = cell(i);
    // the envelope
    const g = M.svg("g", {}, sv);
    shape(
      g,
      "rect",
      { x: c.x, y: c.y, width: 64, height: 44, rx: 3 },
      { fill: ground, stroke: ink, strokeWidth: "3px" },
    );
    shape(
      g,
      "path",
      { d: `M${c.x} ${c.y + 2} L${c.x + 32} ${c.y + 26} L${c.x + 64} ${c.y + 2}`, fill: "none" },
      { stroke: ink, strokeWidth: "3px", strokeLinejoin: "round" },
    );
    env.push(g);
    // the opened prediction: its stated interval and where the run fell
    const r = M.layer(C, c.x, c.y);
    const rs = svgIn(r, 64, 44);
    shape(
      rs,
      "path",
      { d: "M6 14 L6 34 M6 24 L58 24 M58 14 L58 34", fill: "none" },
      { stroke: muted, strokeWidth: "3px" },
    );
    const inside = !out.has(i);
    const px = inside ? 14 + M.hash(i + 9) * 36 : M.hash(i + 9) < 0.5 ? -4 : 68;
    shape(rs, "circle", { cx: px, cy: 24, r: 9 }, inside ? { fill: gold } : { fill: ink });
    res.push(r);
  }
  hidden([...env, ...res]);
  env.forEach((g, i) => tl.to(g, { opacity: 1 }, tSeal + (i / N) * 1.0, { dur: 0.2 }));
  // they open in a sweep from "One hundred and seventeen"
  const sweep = Math.max(0.8, t143 - tOpen - 0.2);
  const opened = (i) => tOpen + (i / N) * sweep;
  env.forEach((g, i) => tl.to(g, { opacity: 0 }, opened(i), { dur: 0.15 }));
  res.forEach((r, i) => tl.to(r, { opacity: 1 }, opened(i), { dur: 0.15 }));
  // then sort: the within to the front, the others to the back
  res.forEach((r, i) => {
    const c = cell(slot[i]);
    tl.to(r, { x: c.x, y: c.y }, tSort + M.hash(i + 77) * 0.25, { dur: 0.7, ease: "in-out-cubic" });
  });

  // the readout: the count of the within, as they open
  const rx = P.x + 1210;
  const n117 = type(C, "0", rx, P.y + 230, { size: 200, weight: 300, lh: 1, color: gold });
  const of143 = type(C, "of 143", rx, P.y + 440, { size: 64, weight: 300 });
  const lab = type(C, "fell within the stated interval", rx, P.y + 530, {
    size: 36,
    w: 500,
    lh: 1.25,
  });
  const n143 = type(C, "143", rx, P.y + 230, { size: 200, weight: 300, lh: 1 });
  const lab143 = type(C, "predictions sealed ahead of confirmation runs", rx, P.y + 450, { size: 36, w: 500, lh: 1.25 });
  // the key to an opened envelope
  const key = M.layer(C, rx, P.y + 640);
  const ks = svgIn(key, 64, 110);
  shape(ks, "path", { d: "M6 14 L6 34 M6 24 L58 24 M58 14 L58 34", fill: "none" }, { stroke: muted, strokeWidth: "3px" });
  shape(ks, "circle", { cx: 32, cy: 80, r: 9 }, { fill: gold });
  type(key, "stated interval", 84, 4, { size: 32, color: ink2 });
  type(key, "confirmation run", 84, 60, { size: 32, color: ink2 });
  hidden([n117, of143, lab, n143, lab143, key]);
  tl.to([n143, lab143], { opacity: 1 }, tSeal + 0.2, { dur: 0.4 });
  tl.to(key, { opacity: 1 }, T.word(7, "confirmation"), { dur: 0.4 });
  tl.to([n143, lab143], { opacity: 0 }, tOpen - 0.3, { dur: 0.3 });
  tl.to(n117, { opacity: 1 }, tOpen, { dur: 0.3 });
  const within = [...Array(N).keys()].filter((i) => !out.has(i));
  tl.draw((t) => {
    let n = 0;
    for (const i of within) if (t >= opened(i) + 0.1) n++;
    n117.textContent = String(n);
  });
  tl.to(of143, { opacity: 1 }, t143, { dur: 0.35 });
  tl.to(lab, { opacity: 1 }, tWithin, { dur: 0.35 });
  moveTo(tl, P.x + P.w - 120, P.y + P.h - 80, v.open + 0.2, 0.8);

  fold(tl, v, T.end(7) + 0.45);
  return [];
}

// ---------------------------------------------------------------- the wall, whole
// Every visited figure in gold; the cursor leaves; the engine clears the lot.
export function glance({ b, t0, tl, T, W, H, scene, cue }) {
  const t = cue(b.at, t0 + 0.4);
  tl.to(wall.cursor, { x: W + 40, y: H + 40 }, t - 0.2, { dur: 0.9, ease: "in-cubic" });
  // the wall draws back to make room for the Director's own words, each lit
  // as the narrator says it
  const tSome = T.word(8, "some");
  const s = 0.8;
  M.set(wall.box, { transformOrigin: `${W / 2}px 0px` });
  tl.to(wall.box, { scale: s, y: 4 }, tSome - 1.1, { dur: 0.9, ease: "in-out-cubic" });
  const q = M.layer(scene, 0, (H - 40) * s + 46);
  q.dataset.layoutAllowOverlap = "";
  Object.assign(q.style, { width: `${W}px`, textAlign: "center" });
  const line = M.el("div", {}, q);
  Object.assign(line.style, { fontSize: "50px", fontWeight: "300", lineHeight: "1.2", whiteSpace: "nowrap" });
  const said = T.line(8).words;
  const norm = (x) => x.toLowerCase().replace(/[^a-z']/g, "");
  let k = said.findIndex((x) => norm(x.w) === "changed");
  const spans = "we changed some of it, in some places, for some of the time.".split(" ").map((w, i) => {
    const sp = M.el("span", { text: `${w} ` }, line);
    let at = said[k].start;
    if (i > 0) {
      const j = said.findIndex((x, n) => n >= k && norm(x.w) === norm(w));
      if (j >= 0) {
        k = j + 1;
        at = said[j].start;
      }
    }
    M.set(sp, { opacity: 0.18 });
    tl.to(sp, { opacity: 1 }, at, { dur: 0.35, ease: "out-cubic" });
    return sp;
  });
  const by = M.el("div", { text: "Director, School of Continuous Improvement" }, q);
  Object.assign(by.style, {
    marginTop: "14px",
    fontSize: "30px",
    fontWeight: "600",
    letterSpacing: "0.08em",
    textTransform: "uppercase",
    color: "var(--video-accent-2)",
  });
  M.set(q, { opacity: 0 });
  tl.to(q, { opacity: 1 }, tSome - 0.4, { dur: 0.5 });
  void spans;
  return [...wall.els, wall.cursor, q];
}
