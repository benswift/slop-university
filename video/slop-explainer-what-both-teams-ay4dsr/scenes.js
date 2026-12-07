// The scenes of "What Both Teams Missed, Explained": one field notebook, seen
// flat from above, that fills in as the study proceeds. Three spreads, two page
// turns. Everything on the pages is drawn in ink line by the same hand; pencil
// notes boil, ink never does. The racking plate, the bin of twelve parts and
// the hundred marks of the last spread are schematic; every number, label and
// proportion on the pages is the poster's (slop-poster-capture-recapture-
// estimation-7s096v), and the plot's points are read from its chart.
//
// The notebook outlives its beats: `plate` builds it, each later scene draws on
// it, and `missed` hands it back to the engine to clear.

import * as M from "./kit/motion/motion.js";
import { text } from "./kit/beats.js";

const INK = "var(--video-text)";
const GOLD = "var(--video-accent)";
const GROUND = "var(--video-ground)";
const PENCIL = "var(--muted)";
const HAIR = "var(--hairline)";
const RULE = "var(--rule)";

// ------------------------------------------------------------ the poster's
// The shelf tiers and their bounds (m), as the poster's chart labels them.
const TIERS = [
  { name: "Top", lo: 2.4, hi: 3.0 },
  { name: "Overhead", lo: 1.8, hi: 2.4 },
  { name: "Shoulder", lo: 1.2, hi: 1.8 },
  { name: "Waist", lo: 0.5, hi: 1.2 },
  { name: "Floor", lo: 0, hi: 0.5 },
];
// Estimate as % of the strip-down audit count, by tier, read from the chart:
// the two-sample (Chapman) estimate and the covariate (Huggins) model.
const ESTIMATE = {
  Top: [86.2, 97.1],
  Overhead: [93.9, 98.7],
  Shoulder: [98.6, 99.5],
  Waist: [99.7, 100.1],
  Floor: [99.4, 99.9],
};

export async function load() {
  await document.fonts.load('italic 400 32px "Public Sans"');
  return {};
}

// --------------------------------------------------------------- the hand
const f1 = (v) => String(Math.round(v * 10) / 10);

// a ruled line by hand: a slight bow and a wobble, as points
function seg(x1, y1, x2, y2, seed = 1, wobble = 1) {
  const L = Math.hypot(x2 - x1, y2 - y1) || 1;
  const n = Math.max(2, Math.round(L / 46));
  const nx = -(y2 - y1) / L;
  const ny = (x2 - x1) / L;
  const bow = (M.hash(seed * 7.31) - 0.5) * Math.min(5, L * 0.012);
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const p = i / n;
    const o =
      (i === 0 || i === n ? 0 : (M.hash(seed * 13.7 + i) - 0.5) * 2 * wobble) +
      bow * Math.sin(Math.PI * p);
    pts.push([x1 + (x2 - x1) * p + nx * o, y1 + (y2 - y1) * p + ny * o]);
  }
  return pts;
}
const D = (pts, close = false) =>
  pts.map(([x, y], i) => `${i ? "L" : "M"}${f1(x)} ${f1(y)}`).join(" ") + (close ? " Z" : "");
const line = (x1, y1, x2, y2, seed, wobble) => D(seg(x1, y1, x2, y2, seed, wobble));
// a polyline through corners, each side ruled by hand
function poly(corners, seed, { close = false, wobble = 1 } = {}) {
  let pts = [];
  const m = close ? corners.length : corners.length - 1;
  for (let i = 0; i < m; i++) {
    const a = corners[i];
    const b = corners[(i + 1) % corners.length];
    const s = seg(a[0], a[1], b[0], b[1], seed + i * 3.3, wobble);
    pts = pts.concat(i ? s.slice(1) : s);
  }
  return D(close ? pts.slice(0, -1) : pts, close);
}
const rect = (x, y, w, h, seed, wobble = 0.8) =>
  poly(
    [
      [x, y],
      [x + w, y],
      [x + w, y + h],
      [x, y + h],
    ],
    seed,
    { close: true, wobble },
  );
// a smooth curve through points (quadratics through the midpoints)
function smooth(pts) {
  let d = `M${f1(pts[0][0])} ${f1(pts[0][1])}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i][0] + pts[i + 1][0]) / 2;
    const my = (pts[i][1] + pts[i + 1][1]) / 2;
    d += ` Q${f1(pts[i][0])} ${f1(pts[i][1])} ${f1(mx)} ${f1(my)}`;
  }
  const e = pts.at(-1);
  return `${d} L${f1(e[0])} ${f1(e[1])}`;
}
// a ring drawn round something by hand: a little more than one turn
function ring(cx, cy, rx, ry, seed, { turns = 1.08, a0 = -2.5, wobble = 0.03, n = 26 } = {}) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const a = a0 + (i / n) * turns * 2 * Math.PI;
    const k = 1 + (M.hash(seed * 5.1 + i) - 0.5) * 2 * wobble + 0.035 * (i / n);
    pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
  }
  return smooth(pts);
}
// an arrowhead at (x, y) for a stroke arriving along `angle` (radians)
const head = (x, y, angle, size = 18) =>
  `M${f1(x - size * Math.cos(angle - 0.45))} ${f1(y - size * Math.sin(angle - 0.45))} L${f1(x)} ${f1(y)} L${f1(x - size * Math.cos(angle + 0.45))} ${f1(y - size * Math.sin(angle + 0.45))}`;

// a stroke on a page's SVG, hidden until it is drawn
function stroke(svg, d, { w = 3, color = INK, pad = 0 } = {}) {
  const p = M.svg("path", { d, fill: "none" }, svg);
  Object.assign(p.style, {
    stroke: color,
    strokeWidth: `${w}px`,
    strokeLinecap: "round",
    strokeLinejoin: "round",
  });
  M.prepDraw([p], pad);
  return p;
}
const draw = (tl, p, t, dur = 0.4, ease = "in-out-quad") =>
  tl.to(p, { strokeDashoffset: 0 }, t, { dur, ease });
const pencil = (svg, d, w = 2.6) => stroke(svg, d, { w, color: PENCIL, pad: 24 });

// a short label or figure in the notebook's hand: the house type, slanted
function hand(parent, s, x, y, { size = 36, color = INK, w = null, align = "left" } = {}) {
  const d = text(parent, "", s, {
    fontSize: `${size}px`,
    fontStyle: "italic",
    fontWeight: 400,
    lineHeight: 1.2,
    color,
    whiteSpace: w ? "pre-line" : "nowrap",
    textAlign: align,
    fontVariantNumeric: "tabular-nums",
    ...(w ? { width: `${w}px` } : {}),
  });
  M.set(d, { x, y, clipPath: "inset(-12% 102% -12% -3%)" });
  return d;
}
// written from left to right
const write = (tl, el, t, dur = 0.5) =>
  tl.to(el, { clipPath: "inset(-12% -3% -12% -3%)" }, t, { dur, ease: "linear" });

// ------------------------------------------------------------ the notebook
let NB = null;

function page(book, x, PW, PH) {
  const el = M.layer(book, x, 0);
  Object.assign(el.style, {
    width: `${PW}px`,
    height: `${PH}px`,
    background: GROUND,
    boxShadow: `inset 0 0 0 2px ${RULE}`,
    overflow: "hidden",
  });
  const svg = M.svg("svg", { width: PW, height: PH, viewBox: `0 0 ${PW} ${PH}` }, el);
  Object.assign(svg.style, { position: "absolute", left: "0", top: "0", overflow: "visible" });
  for (let y = 104; y < PH - 24; y += 44) {
    const r = M.svg("path", { d: `M30 ${y} L${PW - 30} ${y}`, fill: "none" }, svg);
    Object.assign(r.style, { stroke: HAIR, strokeWidth: "1.5px" });
  }
  return { el, svg };
}

function notebook({ tl, W, H, scene, t0 }) {
  const PW = Math.min(880, (W - 120) / 2);
  const PH = H - 92;
  const x0 = (W - 2 * PW) / 2;
  const y0 = 30;
  const desk = M.layer(scene, 0, 0);
  Object.assign(desk.style, { width: `${W}px`, height: `${H}px`, background: HAIR });
  M.set(desk, { opacity: 0 });
  const book = M.layer(scene, x0, y0 + H);
  M.set(book, { opacity: 0 });

  // the cover, and the block of pages under the open spread
  const cover = M.layer(book, -18, -16);
  Object.assign(cover.style, {
    width: `${2 * PW + 36}px`,
    height: `${PH + 32}px`,
    background: INK,
    borderRadius: "10px",
  });
  for (const k of [2, 1]) {
    const block = M.layer(book, -5 * k, -3 * k);
    Object.assign(block.style, {
      width: `${2 * PW + 10 * k}px`,
      height: `${PH + 7 * k}px`,
      background: GROUND,
      boxShadow: `inset 0 0 0 1.5px ${RULE}`,
    });
  }
  // right pages from the last spread up, then left pages from the first up
  const F = page(book, PW, PW, PH);
  const Dp = page(book, PW, PW, PH);
  const B = page(book, PW, PW, PH);
  const Ap = page(book, 0, PW, PH);
  const C = page(book, 0, PW, PH);
  const E = page(book, 0, PW, PH);
  for (const p of [B, Dp]) M.set(p.el, { transformOrigin: "0% 50%" });
  for (const p of [C, E]) M.set(p.el, { scaleX: 0, transformOrigin: "100% 50%" });

  // what crosses the gutter (an arrow from one page to the other)
  const over = M.svg("svg", { width: 2 * PW, height: PH, viewBox: `0 0 ${2 * PW} ${PH}` }, book);
  Object.assign(over.style, { position: "absolute", left: "0", top: "0", overflow: "visible" });

  // the ribbon: gold, down the gutter and out past the foot of the book
  const rb = M.svg("svg", { width: 40, height: PH + 80, viewBox: `0 0 40 ${PH + 80}` }, book);
  Object.assign(rb.style, { position: "absolute", left: `${PW - 3}px`, top: "-16px" });
  const rl = PH + 62;
  M.svg(
    "path",
    { d: `M6 0 L20 0 L27 ${rl} L19.5 ${rl - 14} L12 ${rl} Z`, stroke: "none" },
    rb,
  ).style.fill = GOLD;

  const cards = M.layer(book, 0, 0);

  const tIn = t0 - 0.15;
  tl.to(desk, { opacity: 1 }, tIn - 0.1, { dur: 0.5 });
  tl.to(book, { opacity: 1 }, tIn, { dur: 0.2 });
  tl.to(book, { y: y0 }, tIn, { dur: 0.75, ease: "out-cubic" });

  NB = { desk, book, PW, PH, A: Ap, B, C, D: Dp, E, F, over, cards, tl, tLanded: tIn + 0.75 };
  return NB;
}

// the leaf sweeps across: the right page folds to the gutter, its back opens
// over the left page, and the next spread is underneath
function turn(tl, front, back, t) {
  tl.to(front.el, { scaleX: 0 }, t, { dur: 0.36, ease: "in-quad" });
  tl.to(front.el, { scaleY: 1.035 }, t, { dur: 0.36, ease: "in-quad" });
  tl.to(back.el, { scaleX: 1 }, t + 0.36, { dur: 0.46, ease: "out-quad" });
  tl.fromTo(back.el, { scaleY: 1.035 }, { scaleY: 1 }, t + 0.36, { dur: 0.46, ease: "out-quad" });
}

// a researcher's staff card, slid onto a page while they speak and off again
function card({ A, img }, who, x, y, side, tIn, tOut) {
  const { cards, PW, tl } = NB;
  const id = who.headshot;
  const p = A.people[id] ?? { name: id, title: "", school: "" };
  const w = 800;
  const h = 236;
  const el = M.layer(cards, 0, 0);
  Object.assign(el.style, {
    width: `${w}px`,
    height: `${h}px`,
    background: GROUND,
    boxShadow: `inset 0 0 0 2.5px ${RULE}`,
  });
  const face = img({ headshot: id });
  Object.assign(face.style, {
    position: "absolute",
    left: "20px",
    top: "20px",
    width: `${h - 40}px`,
    height: `${h - 40}px`,
    objectFit: "cover",
    boxShadow: `0 0 0 1.5px ${RULE}`,
  });
  el.appendChild(face);
  const tx = h + 8;
  const tw = w - tx - 24;
  const box = M.el("div", {}, el);
  Object.assign(box.style, {
    position: "absolute",
    left: `${tx}px`,
    top: "0",
    width: `${tw}px`,
    height: `${h}px`,
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
  });
  const row = (s, style) => Object.assign(M.el("div", { text: s }, box).style, style);
  row(p.name, { fontSize: "46px", fontWeight: 500, lineHeight: 1.15, color: INK });
  row(p.title, {
    fontSize: "32px",
    fontWeight: 400,
    lineHeight: 1.2,
    marginTop: "8px",
    color: INK,
    textWrap: "balance",
  });
  row(p.school, {
    fontSize: "32px",
    fontWeight: 400,
    lineHeight: 1.2,
    marginTop: "6px",
    color: PENCIL,
  });
  const off = side === "left" ? -w - 320 : 2 * PW + 320;
  const tilt = side === "left" ? -1.6 : 1.4;
  M.set(el, { x: off, y, rotation: tilt, opacity: 0 });
  tl.set(el, { opacity: 1 }, tIn - 0.05);
  tl.to(el, { x }, tIn, { dur: 0.6, ease: "out-cubic" });
  tl.to(el, { x: off }, tOut, { dur: 0.5, ease: "in-cubic" });
  tl.set(el, { opacity: 0 }, tOut + 0.55);
  return el;
}

// the racking in elevation, on a page's SVG: returns its strokes in drawing
// order, and where things are
function racking(svg, { floorY, S, ups, floorTo, seed = 1, bins = true }) {
  const yOf = (m) => floorY - m * S;
  const x0 = ups[0];
  const x1 = ups.at(-1);
  const out = { yOf, floor: null, uprights: [], beams: [], bins: [] };
  out.floor = stroke(svg, line(x0 - 26, floorY, floorTo, floorY, seed + 1, 0.8), { w: 3.5 });
  for (const [i, x] of ups.entries()) {
    out.uprights.push(
      stroke(svg, line(x - 5, floorY, x - 5, yOf(3.05), seed + 10 + i, 0.7)),
      stroke(svg, line(x + 5, floorY, x + 5, yOf(3.05), seed + 20 + i, 0.7)),
      stroke(svg, line(x - 9, yOf(3.05), x + 9, yOf(3.05), seed + 30 + i, 0.3)),
    );
  }
  for (const [i, m] of [0.5, 1.2, 1.8, 2.4].entries()) {
    out.beams.push([
      stroke(svg, line(x0 + 5, yOf(m), x1 - 5, yOf(m), seed + 40 + i, 0.9)),
      stroke(svg, line(x0 + 5, yOf(m) + 9, x1 - 5, yOf(m) + 9, seed + 50 + i, 0.9), { w: 2.2 }),
    ]);
  }
  if (bins) {
    const per = { Floor: 3, Waist: 4, Shoulder: 4, Overhead: 5, Top: 5 };
    for (const tier of [...TIERS].reverse()) {
      const base = yOf(tier.lo) - (tier.lo ? 1.5 : 2);
      const room = (tier.hi - tier.lo) * S - (tier.name === "Top" ? 6 : 22);
      for (let bay = 0; bay < ups.length - 1; bay++) {
        const a = ups[bay] + 11;
        const b = ups[bay + 1] - 11;
        const n = per[tier.name];
        const bw = (b - a - (n - 1) * 7) / n;
        for (let k = 0; k < n; k++) {
          const s = seed + 100 + bay * 31 + k * 7 + tier.lo * 53;
          const tall = tier.name === "Top" ? 0.7 + 0.3 * M.hash(s) : 0.74 + 0.2 * M.hash(s);
          const bh = room * tall;
          const x = a + k * (bw + 7);
          const lip = base - bh * (0.36 + 0.1 * M.hash(s + 2));
          const d = `${rect(x, base - bh, bw, bh, s, 0.6)} ${line(x + 1, lip, x + bw - 1, lip, s + 3, 0.5)}`;
          out.bins.push(stroke(svg, d, { w: 2.2 }));
        }
      }
    }
  }
  return out;
}

// a figure for scale, 1.7 m tall, feet at (cx, floorY): a head and an outline
function person(svg, cx, floorY, h, seed) {
  const side = [
    [0.03, 0.865],
    [0.125, 0.825],
    [0.15, 0.62],
    [0.158, 0.455],
    [0.118, 0.45],
    [0.1, 0.7],
    [0.088, 0.55],
    [0.102, 0.47],
    [0.08, 0.04],
    [0.118, 0.0],
    [0.02, 0.0],
    [0.012, 0.44],
  ];
  const left = side.map(([x, y]) => [cx - x * h, floorY - y * h]);
  const right = side.map(([x, y]) => [cx + x * h, floorY - y * h]).reverse();
  return [
    stroke(svg, ring(cx, floorY - 0.93 * h, 0.06 * h, 0.066 * h, seed, { n: 16 }), { w: 2.6 }),
    stroke(svg, poly([...left, ...right], seed + 1, { close: true, wobble: 0.5 }), { w: 2.6 }),
  ];
}

// ------------------------------------------------------------- the scenes

// Spread 1, left page: the plate. The notebook is set down, Okoro's card with
// it; the racking is drawn stroke by stroke, then its tiers and their heights.
export function plate(ctx) {
  const { b, tl, T } = ctx;
  const nb = notebook(ctx);
  const { A: pg, PW } = nb;
  const L = b.line;
  const land = nb.tLanded;

  card(ctx, b.who, PW + 40, 140, "right", land - 0.1, T.start(L + 1) - 0.75);

  const floorY = 748;
  const S = 200;
  const ups = [248, 466, 684];
  const r = racking(pg.svg, { floorY, S, ups, floorTo: 862, seed: 3 });
  const tStore = T.word(L, "store");
  const title = hand(pg.el, "Depot spare-parts store", 40, 24, { size: 44 });
  write(tl, title, tStore - 0.1, 0.7);

  // the frame, while she says where
  let t = land + 0.05;
  draw(tl, r.floor, t, 0.5);
  r.uprights.forEach((p, i) =>
    draw(tl, p, t + 0.35 + Math.floor(i / 3) * 0.22 + (i % 3) * 0.1, 0.5),
  );
  t = Math.max(t + 1.35, tStore - 0.3);
  r.beams.forEach(([top, under], i) => {
    draw(tl, top, t + i * 0.24, 0.45);
    draw(tl, under, t + i * 0.24 + 0.12, 0.45);
  });
  // a counter for scale
  const who = person(pg.svg, 790, floorY - 2, 1.7 * S, 9);
  const tWho = T.word(L, "depot") + 0.25;
  draw(tl, who[1], tWho, 0.9);
  draw(tl, who[0], tWho + 0.75, 0.3);

  // the bins, shelf by shelf from the floor, as the count is said
  const tBins = T.word(L, "holds");
  const tForty = T.word(L, b.cues.bins);
  const span = T.word(L, "bins") - tBins - 0.1;
  r.bins.forEach((p, i) => draw(tl, p, tBins + (span * i) / r.bins.length, 0.34));
  const count = hand(pg.el, "1,140 bins", 622, 24, { size: 44 });
  write(tl, count, tForty - 0.05, 0.5);
  const under = stroke(pg.svg, line(620, 86, 842, 84, 61, 0.8), { w: 3 });
  draw(tl, under, T.word(L, "bins") + 0.15, 0.35);

  // the dimension line: tiers and their heights, from the floor up
  const dx = 212;
  const tDim = T.word(L, b.cues.heights) - 0.25;
  const tTop = T.word(L, "two");
  const dim = stroke(pg.svg, line(dx, floorY, dx, r.yOf(2.84), 71, 0.7), { w: 2.4 });
  const total = tTop - tDim + 0.2;
  draw(tl, dim, tDim, total, "linear");
  const arrow = stroke(pg.svg, head(dx, r.yOf(2.84), -Math.PI / 2, 14), { w: 2.4 });
  draw(tl, arrow, tTop + 0.2, 0.2);
  [0, 0.5, 1.2, 1.8, 2.4].forEach((m, i) => {
    const at = tDim + (total * m) / 2.84;
    const tick = stroke(pg.svg, line(dx - 9, r.yOf(m), dx + 9, r.yOf(m), 80 + i, 0.3), { w: 2.4 });
    draw(tl, tick, at, 0.15);
    if (m) {
      const lab = hand(pg.el, `${m} m`, 14, r.yOf(m) - 20, {
        size: 32,
        color: PENCIL,
        w: 182,
        align: "right",
      });
      write(tl, lab, m === 2.4 ? tTop : at + 0.05, 0.3);
    }
  });
  [...TIERS].reverse().forEach((tier) => {
    const mid = tier.name === "Top" ? 2.7 : (tier.lo + tier.hi) / 2;
    const lab = hand(pg.el, tier.name, 14, r.yOf(mid) - 22, { size: 36, w: 182, align: "right" });
    write(tl, lab, tDim + (total * mid) / 2.84 - 0.05, 0.35);
  });
  return [];
}

// Spread 1, right page: one bin of twelve parts, counted twice.
export function marks(ctx) {
  const { b, tl, T } = ctx;
  const { B: pg } = NB;
  const L = b.line;
  const t0 = T.start(L) - 0.3;
  const bx = 60;
  const by = 92;
  const bw = 760;
  const bh = 290;
  const tray = [
    stroke(pg.svg, rect(bx, by, bw, bh, 201, 1), { w: 3.2 }),
    stroke(pg.svg, rect(bx + 11, by + 11, bw - 22, bh - 22, 205, 0.8), { w: 2.2 }),
  ];
  draw(tl, tray[0], t0, 0.6);
  draw(tl, tray[1], t0 + 0.2, 0.55);
  const head1 = hand(pg.el, "One bin", bx, 24, { size: 44 });
  write(tl, head1, t0 + 0.1, 0.4);

  // twelve parts: nuts and washers, in plan
  const R = 36;
  const parts = Array.from({ length: 12 }, (_, i) => {
    const c = i % 6;
    const r = Math.floor(i / 6);
    const cx = bx + (c + 0.5) * (bw / 6) + (M.hash(i * 3.1) - 0.5) * 10;
    const cy = by + (r + 0.5) * (bh / 2) + (M.hash(i * 4.7) - 0.5) * 8;
    const nut = M.hash(i * 9.3 + 1) > 0.45;
    const a0 = M.hash(i * 2.2) * 1.0;
    const outer = nut
      ? poly(
          Array.from({ length: 6 }, (_, k) => [
            cx + R * Math.cos(a0 + (k * Math.PI) / 3),
            cy + R * Math.sin(a0 + (k * Math.PI) / 3),
          ]),
          300 + i,
          { close: true, wobble: 0.4 },
        )
      : ring(cx, cy, R - 1, R - 1, 320 + i, { n: 16, turns: 1.03, wobble: 0.015 });
    const p = stroke(
      pg.svg,
      `${outer} ${ring(cx, cy, 15, 15, 340 + i, { n: 12, turns: 1.02, wobble: 0.02 })}`,
      { w: 2.8 },
    );
    draw(tl, p, t0 + 0.45 + i * 0.045, 0.35);
    return { cx, cy };
  });

  // Team 1 marks what it counts (the UV ink, shown in gold)
  const one = [0, 1, 2, 4, 5, 6, 7, 9, 10];
  const two = [0, 2, 3, 4, 5, 7, 8, 9, 10];
  const neither = 11;
  const tPen = T.word(L, b.cues.pen);
  const ly = 398;
  const key1 = stroke(pg.svg, line(bx + 6, ly + 34, bx + 24, ly + 12, 400, 0), {
    w: 10,
    color: GOLD,
  });
  const lab1 = hand(pg.el, "Team 1: UV pen", bx + 42, ly, { size: 36 });
  draw(tl, key1, tPen - 0.15, 0.2);
  write(tl, lab1, tPen - 0.1, 0.5);
  const tCounted = T.word(L, "counted,");
  one.forEach((i, k) => {
    const { cx, cy } = parts[i];
    const dab = stroke(pg.svg, line(cx - 23, cy - 3, cx - 4, cy - 24, 410 + i, 0), {
      w: 10,
      color: GOLD,
    });
    draw(tl, dab, tPen + 0.25 + (k * (tCounted + 0.5 - tPen - 0.25)) / one.length, 0.16);
  });

  // Team 2 counts again by torch: a ring round each part it counts
  const tTorch = T.word(L, b.cues.torch);
  const key2 = stroke(pg.svg, ring(406, ly + 22, 16, 16, 430, { n: 12 }), { w: 3 });
  const lab2 = hand(pg.el, "Team 2: UV torch", 434, ly, { size: 36 });
  draw(tl, key2, tTorch - 0.1, 0.25);
  write(tl, lab2, tTorch, 0.5);
  const tAgain = T.word(L, "counted", 2);
  const tTorchEnd = T.word(L, "torch,") + 0.5;
  two.forEach((i, k) => {
    const { cx, cy } = parts[i];
    const r = stroke(pg.svg, ring(cx, cy, 52, 52, 440 + i, { n: 20 }), { w: 3.2 });
    draw(tl, r, tAgain + (k * (tTorchEnd - tAgain)) / two.length, 0.28);
  });

  // and one part has neither: pencil finds it
  const tRead = T.word(L, b.cues.neither);
  const { cx, cy } = parts[neither];
  const note = hand(pg.el, "seen by neither", 524, 452, { size: 36, color: PENCIL });
  const ax = cx + 40;
  const ay = cy + 40;
  const found = pencil(pg.svg, ring(cx, cy, 50, 50, 465, { n: 20, a0: 0.8 }), 3);
  const arrowLine = pencil(
    pg.svg,
    smooth([
      [806, 458],
      [836, 424],
      [826, 384],
      [ax + 10, ay + 10],
      [ax, ay],
    ]),
    3,
  );
  const arrowHead = pencil(pg.svg, head(ax, ay, -2.4, 17), 3);
  const ul = pencil(pg.svg, line(524, 500, 790, 498, 470, 1), 2.6);
  draw(tl, found, tRead - 0.1, 0.4);
  write(tl, note, tRead + 0.15, 0.5);
  draw(tl, arrowLine, tRead + 0.45, 0.4);
  draw(tl, arrowHead, tRead + 0.82, 0.15);
  draw(tl, ul, tRead + 0.9, 0.3);
  const tTurn = T.start(L + 2) - 1.0;
  tl.boil([found, arrowLine, arrowHead, ul], { amp: 0.9, from: tRead - 0.1, to: tTurn });
  return [];
}

// Spread 1, right page, below the bin: the strip-down audit, tallied in fives.
export function audit(ctx) {
  const { b, tl, T } = ctx;
  const { B: pg } = NB;
  const L = b.line;
  const x = 60;
  const title = hand(pg.el, "Strip-down audit", x, 518, { size: 40 });
  write(tl, title, T.start(L) - 0.1, 0.55);
  const tA = T.word(L, b.cues.tally) - 0.15;
  const tB = T.word(L, b.cues.units) - 0.1;
  const groups = 24; // 24 gates of five: the audit's 120 bins
  const step = (tB - tA) / groups;
  for (let g = 0; g < groups; g++) {
    const gx = x + 6 + (g % 12) * 63;
    const gy = 582 + Math.floor(g / 12) * 68;
    const at = tA + g * step;
    for (let i = 0; i < 4; i++) {
      const sx = gx + i * 11 + (M.hash(g * 5 + i) - 0.5) * 3;
      const s = stroke(
        pg.svg,
        line(sx + 2, gy + (M.hash(g * 7 + i) - 0.5) * 5, sx - 1, gy + 50, 500 + g * 5 + i, 0.5),
        { w: 3 },
      );
      draw(tl, s, at + i * step * 0.16, Math.max(0.08, step * 0.4), "out-quad");
    }
    const slash = stroke(pg.svg, line(gx - 7, gy + 41, gx + 41, gy + 8, 700 + g, 0.6), { w: 3 });
    draw(tl, slash, at + step * 0.66, Math.max(0.08, step * 0.4), "out-quad");
  }
  const bins = hand(pg.el, "120 random bins", x, 722, { size: 44 });
  write(tl, bins, tB - 0.25, 0.5);
  const units = hand(pg.el, "3,286 units", 474, 722, { size: 44 });
  const tU = T.word(L, "last") - 0.1;
  write(tl, units, tU, 0.5);
  const ul = stroke(pg.svg, line(474, 779, 712, 777, 760, 0.9), { w: 3 });
  draw(tl, ul, tU + 0.5, 0.3);
  return [];
}

// where the plot sits on its page
const plotGeom = () => {
  const xOf = (v) => 262 + (v - 75) * 21.6;
  const rows = Object.fromEntries(TIERS.map((t, i) => [t.name, 184 + i * 96]));
  return { xOf, rows, axisY: 636, top: 124 };
};
const triangle = (cx, cy, r, seed) =>
  poly(
    [
      [cx, cy - r * 1.1],
      [cx + r, cy + r * 0.75],
      [cx - r, cy + r * 0.75],
    ],
    seed,
    { close: true, wobble: 0.3 },
  );

// Spread 2, right page: the plot. The page turns; the poster's axis is ruled
// and the two-sample estimates are plotted tier by tier from the floor up.
export function plot(ctx) {
  const { b, tl, T } = ctx;
  const { B, C, D: pg } = NB;
  const L = b.line;
  const tTurn = T.start(L) - 1.0;
  turn(tl, B, C, tTurn);
  const t0 = tTurn + 0.85;

  card(ctx, b.who, 40, 520, "left", t0, T.start(L + 1) - 0.8);

  const { xOf, rows, axisY, top } = plotGeom();
  const title = hand(pg.el, "Estimate as % of strip-down audit count", 40, 20, { size: 40 });
  write(tl, title, t0, 0.8);
  const axis = stroke(pg.svg, line(xOf(75) - 12, axisY, xOf(100) + 26, axisY, 801, 0.8));
  draw(tl, axis, t0 + 0.1, 0.6);
  [75, 80, 85, 90, 95, 100].forEach((v, i) => {
    const tick = stroke(pg.svg, line(xOf(v), axisY, xOf(v), axisY + 11, 810 + i, 0.2), { w: 2.6 });
    draw(tl, tick, t0 + 0.2 + i * 0.07, 0.12);
    const lab = hand(pg.el, String(v), xOf(v) - 45, axisY + 12, {
      size: 34,
      w: 90,
      align: "center",
    });
    write(tl, lab, t0 + 0.25 + i * 0.07, 0.2);
  });
  // the audit line: 100%
  const audit = stroke(pg.svg, line(xOf(100), axisY, xOf(100), top, 820, 0.9), { w: 3.2 });
  draw(tl, audit, t0 + 0.55, 0.55);
  const auditLab = hand(pg.el, "audit", xOf(100) - 56, top - 47, {
    size: 34,
    w: 120,
    align: "center",
  });
  write(tl, auditLab, t0 + 0.95, 0.3);
  // a row per tier, in shelf order
  TIERS.forEach((tier, i) => {
    const y = rows[tier.name];
    const guide = stroke(pg.svg, line(xOf(75), y, xOf(100), y, 830 + i, 0.6), {
      w: 1.6,
      color: HAIR,
    });
    draw(tl, guide, t0 + 0.5 + (4 - i) * 0.08, 0.5);
    const lab = hand(pg.el, tier.name, 26, y - 23, { size: 38, w: 212, align: "right" });
    write(tl, lab, t0 + 0.45 + (4 - i) * 0.08, 0.3);
  });

  // the two-sample estimate, from the floor up
  const tStd = T.word(L, "standard");
  const key = stroke(pg.svg, triangle(276, 718, 13, 840), { w: 2.8 });
  const keyLab = hand(pg.el, "Two-sample (Chapman)", 304, 695, { size: 34 });
  draw(tl, key, tStd - 0.1, 0.3);
  write(tl, keyLab, tStd, 0.6);
  const cues = {
    Floor: T.word(L, "two"),
    Waist: T.word(L, "counts"),
    Shoulder: T.word(L, "came"),
    Overhead: T.word(L, "On") - 0.05,
    Top: T.word(L, b.cues.top),
  };
  for (const tier of TIERS) {
    const y = rows[tier.name];
    const p = stroke(pg.svg, triangle(xOf(ESTIMATE[tier.name][0]), y, 16, 850 + y), { w: 3.2 });
    draw(tl, p, cues[tier.name], 0.3);
  }
  // within 1.5% of the audit, below shoulder height
  const tWithin = T.word(L, "one");
  const bxp = xOf(97.2);
  const brace = pencil(
    pg.svg,
    smooth([
      [bxp + 12, rows.Shoulder - 22],
      [bxp, rows.Shoulder - 8],
      [bxp + 2, rows.Waist - 14],
      [bxp - 10, rows.Waist],
      [bxp + 2, rows.Waist + 14],
      [bxp, rows.Floor + 8],
      [bxp + 12, rows.Floor + 22],
    ]),
  );
  const within = hand(pg.el, "within 1.5%", bxp - 258, rows.Waist - 21, {
    size: 34,
    color: PENCIL,
    w: 240,
    align: "right",
  });
  draw(tl, brace, tWithin - 0.25, 0.4);
  write(tl, within, tWithin, 0.5);

  // the top tier: 14% short of the line
  const tShort = T.word(L, b.cues.short);
  const yT = rows.Top;
  const xa = xOf(ESTIMATE.Top[0]);
  const xb = xOf(100);
  const by = yT - 38;
  const gap = [
    stroke(pg.svg, line(xa, by + 10, xa, by - 6, 870, 0), { w: 2.8 }),
    stroke(pg.svg, line(xa, by, xb - 4, by, 871, 0.9), { w: 2.8 }),
    stroke(pg.svg, line(xb - 4, by + 10, xb - 4, by - 6, 872, 0), { w: 2.8 }),
  ];
  draw(tl, gap[0], tShort - 0.2, 0.12);
  draw(tl, gap[1], tShort - 0.1, 0.45);
  draw(tl, gap[2], tShort + 0.32, 0.12);
  const mid = (xa + xb) / 2 - 26;
  const short = hand(pg.el, "14% short", mid - 120, by - 68, { size: 48, w: 240, align: "center" });
  write(tl, short, tShort + 0.05, 0.55);
  const ul = stroke(pg.svg, line(mid - 104, by - 9, mid + 104, by - 11, 873, 0.8), {
    w: 4.5,
    color: GOLD,
  });
  draw(tl, ul, T.word(L, "short.") + 0.05, 0.3);

  const tEnd = T.start(L + 3) - 1.4;
  tl.boil([brace], { amp: 0.8, from: tWithin - 0.2, to: tEnd });
  NB.plot = { xOf, rows, by, xa, xb };
  return [];
}

// Spread 2, left page: per-team detection, a small table ruled by hand, and a
// pencil arrow across the gutter to the gap it explains.
export function detection(ctx) {
  const { b, tl, T } = ctx;
  const { C: pg, over, PW } = NB;
  const L = b.line;
  const t0 = T.start(L) - 0.15;
  const title = hand(pg.el, "Per-team detection", 56, 24, { size: 44 });
  write(tl, title, t0, 0.6);
  const x = 56;
  const y = 100;
  const w = 768;
  const rh = 112;
  const split = x + 500;
  const rules = [
    line(x, y, x + w, y, 901, 1),
    line(x, y + rh, x + w, y + rh, 902, 1),
    line(x, y + 2 * rh, x + w, y + 2 * rh, 903, 1),
    line(x, y - 4, x, y + 2 * rh + 4, 904, 0.8),
    line(split, y - 4, split, y + 2 * rh + 4, 905, 0.8),
    line(x + w, y - 4, x + w, y + 2 * rh + 4, 906, 0.8),
  ].map((d) => stroke(pg.svg, d, { w: 2.8 }));
  rules.forEach((p, i) => draw(tl, p, t0 + 0.3 + i * 0.13, 0.4));
  const rowsT = [
    ["Waist", "0.5–1.2 m", "0.91", T.word(L, "zero")],
    ["Top", "above 2.4 m", "0.62", T.word(L, "zero", 2)],
  ];
  rowsT.forEach(([name, range, p, tNum], i) => {
    const ry = y + i * rh;
    const n = hand(pg.el, name, x + 24, ry + 28, { size: 46 });
    const r = hand(pg.el, range, x + 200, ry + 38, { size: 34, color: PENCIL });
    const v = hand(pg.el, p, split, ry + 6, { size: 84, w: x + w - split, align: "center" });
    write(tl, n, t0 + 1.05 + i * 0.3, 0.3);
    write(tl, r, t0 + 1.2 + i * 0.3, 0.35);
    write(tl, v, tNum, 0.5);
  });

  // the same bins defeat both teams: pencil, across to the top tier's gap
  const tSame = T.word(L, b.cues.same);
  const note = hand(pg.el, "the same high, crowded bins\ndefeat both teams", x, 346, {
    size: 36,
    color: PENCIL,
    w: 560,
  });
  note.style.lineHeight = "1.25";
  write(tl, note, tSame - 0.35, 0.9);
  const { rows, xa, xb } = NB.plot;
  const tx = PW + (xa + xb) / 2 - 40;
  const ty = rows.Top + 30;
  const cy = y + 1.5 * rh;
  const curve = pencil(
    over,
    smooth([
      [x + w + 14, cy],
      [PW - 10, cy - 8],
      [PW + 130, ty + 20],
      [PW + 430, ty + 22],
      [tx - 60, ty + 16],
      [tx, ty],
    ]),
    3,
  );
  const tip = pencil(over, head(tx, ty, -0.5, 18), 3);
  draw(tl, curve, tSame + 0.2, 0.7);
  draw(tl, tip, tSame + 0.85, 0.15);
  const tEnd = T.start(L + 2) - 1.4;
  tl.boil([curve, tip], { amp: 0.9, from: tSame + 0.1, to: tEnd });
  tl.to([curve, tip], { opacity: 0 }, tEnd, { dur: 0.3 });
  return [];
}

// Spread 2: the covariate model. Its three covariates are written under the
// table, its estimates are plotted, and on the top tier the gap closes.
export function model(ctx) {
  const { b, tl, T } = ctx;
  const { C: left, D: pg } = NB;
  const L = b.line;
  card(ctx, b.who, 40, 540, "left", T.start(L) - 0.1, T.start(L + 1) - 1.8);

  const y = 462;
  const items = [
    ["shelf height", 56, T.word(L, b.cues.height)],
    ["bin fill", 356, T.word(L, b.cues.fill)],
    ["unit volume", 576, T.word(L, "unit")],
  ];
  for (const [s, x, at] of items) {
    const plus = hand(left.el, "+", x, y, { size: 40 });
    const lab = hand(left.el, s, x + 34, y, { size: 40 });
    write(tl, plus, at - 0.1, 0.15);
    write(tl, lab, at, 0.4);
  }

  const { xOf, rows } = NB.plot;
  const tKey = T.word(L, "estimate");
  const key = stroke(pg.svg, ring(276, 763, 12, 12, 940, { n: 12 }), { w: 2.8 });
  const keyLab = hand(pg.el, "Covariate model (Huggins)", 304, 741, { size: 34 });
  draw(tl, key, tKey - 0.1, 0.3);
  write(tl, keyLab, tKey, 0.6);
  // plotted from the floor up while he says the store already records them
  const tA = T.word(L, "which");
  const tB = T.word(L, "records.") + 0.2;
  const low = ["Floor", "Waist", "Shoulder", "Overhead"];
  low.forEach((name, i) => {
    const c = stroke(pg.svg, ring(xOf(ESTIMATE[name][1]), rows[name], 15, 15, 950 + i, { n: 14 }), {
      w: 3.2,
    });
    draw(tl, c, tA + (i * (tB - tA)) / low.length, 0.3);
  });
  // the top tier: the gap closes
  const tClosed = T.word(L, b.cues.closed);
  const [chap, hug] = ESTIMATE.Top;
  const yT = rows.Top;
  const arrow = stroke(pg.svg, line(xOf(chap) + 26, yT, xOf(hug) - 28, yT, 960, 0.7), {
    w: 5,
    color: GOLD,
  });
  const tip = stroke(pg.svg, head(xOf(hug) - 26, yT, 0, 22), { w: 5, color: GOLD });
  draw(tl, arrow, tClosed - 0.45, 0.5, "in-out-cubic");
  draw(tl, tip, tClosed + 0.02, 0.15);
  const top = stroke(pg.svg, ring(xOf(hug), yT, 15, 15, 955, { n: 14 }), { w: 3.2 });
  draw(tl, top, tClosed + 0.1, 0.3);
  return [];
}

// Spread 3: the page turns again. On the right page the two totals are entered
// side by side; on the left the racking is ruled up again, bare, for what
// comes next.
export function totals(ctx) {
  const { b, tl, T } = ctx;
  const { D: front, E: left, F: pg } = NB;
  const L = b.line;
  const tTurn = T.start(L) - 1.0;
  turn(tl, front, left, tTurn);
  const t0 = tTurn + 0.85;
  const cols = [
    ["Seen by either team", "21,904", 50, t0, T.word(L, b.cues.found)],
    ["Covariate model", "22,316", 486, T.word(L, "model") - 0.3, T.word(L, b.cues.model)],
  ];
  cols.forEach(([label, value, x, tLab, tNum], i) => {
    const lab = hand(pg.el, label, x, 26, { size: 36 });
    const num = hand(pg.el, value, x, 70, { size: 94 });
    write(tl, lab, tLab, 0.55);
    write(tl, num, tNum - 0.05, 0.9);
    const rule = stroke(pg.svg, line(x, 194, x + 330, 192, 1001 + i, 1), { w: 3 });
    draw(tl, rule, tNum + 1.1, 0.4);
  });
  const tCI = T.end(L) + 0.1;
  const ci = hand(pg.el, "95% CI 22,190–22,470", 486, 204, { size: 30, color: PENCIL });
  write(tl, ci, tCI - 0.5, 0.6);
  const note = hand(pg.el, "no third count needed", 486, 246, { size: 30, color: PENCIL });
  write(tl, note, tCI + 0.3, 0.6);
  const divide = stroke(pg.svg, line(436, 30, 434, 250, 1003, 0.8), { w: 2.4 });
  draw(tl, divide, T.word(L, "model") - 0.45, 0.4);

  // the racking again, bare, ruled up while the totals are read
  const floorY = 748;
  const S = 200;
  const ups = [214, 444, 674];
  const r = racking(left.svg, { floorY, S, ups, floorTo: 720, seed: 41, bins: false });
  draw(tl, r.floor, t0 + 0.2, 0.7);
  r.uprights.forEach((p, i) => draw(tl, p, t0 + 0.9 + Math.floor(i / 3) * 0.55 + (i % 3) * 0.12, 0.8));
  const tBeams = T.word(L, "units.") + 0.2;
  const perBeam = (T.word(L, "store") - tBeams) / 4;
  r.beams.forEach(([top, under], i) => {
    draw(tl, top, tBeams + i * perBeam, 0.6);
    draw(tl, under, tBeams + i * perBeam + 0.2, 0.6);
  });
  NB.rack = { r, ups, floorY, S };
  return [];
}

// Spread 3: a hundred marks on the racking for what neither team found, the
// line at 1.8 m, and on the facing page the figure, ringed in gold.
export function missed(ctx) {
  const { b, tl, T, t1 } = ctx;
  const { E: left, F: pg, desk, book } = NB;
  const { r, ups } = NB.rack;
  const L = b.line;

  // a hundred marks, one per hundredth of the units neither team found:
  // 71 above the 1.8 m line, 29 below, at an even density on each side
  const y18 = r.yOf(1.8);
  const pts = [];
  const cols = 6;
  const rowsAbove = [2.85, 2.68, 2.51, 2.22, 2.06, 1.9];
  rowsAbove.forEach((m, ri) => {
    for (let bay = 0; bay < 2; bay++) {
      for (let c = 0; c < cols; c++) {
        if (ri === 0 && bay === 1 && c === 5) continue; // 71, not 72
        const a = ups[bay] + 26;
        const w = ups[bay + 1] - ups[bay] - 52;
        const k = pts.length;
        pts.push({
          x: a + (c * w) / (cols - 1) + (M.hash(k * 3.3) - 0.5) * 7,
          y: r.yOf(m) + (M.hash(k * 5.9) - 0.5) * 7,
          above: true,
        });
      }
    }
  });
  // below: 29 at random (seeded), clear of the beams and of each other
  let k = 0;
  while (pts.filter((p) => !p.above).length < 29) {
    k++;
    const bay = M.hash(k * 1.7) < 0.5 ? 0 : 1;
    const x = ups[bay] + 28 + M.hash(k * 2.9 + 1) * (ups[bay + 1] - ups[bay] - 56);
    const m = 0.07 + M.hash(k * 4.3 + 2) * 1.62;
    if ([0.5, 1.2].some((beam) => m > beam - 0.11 && m < beam + 0.06)) continue;
    const y = r.yOf(m);
    if (pts.some((p) => Math.hypot(p.x - x, p.y - y) < 36)) continue;
    pts.push({ x, y, above: false });
  }
  const tMarks = T.word(L, b.cues.marks) - 0.1;
  const tFig = T.word(L, b.cues.figure);
  const order = pts.map((_, i) => i).sort((p, q) => M.hash(p * 7.7) - M.hash(q * 7.7));
  const crosses = pts.map((p) => {
    const s = 8.5;
    const c = M.svg(
      "path",
      {
        d: `M${f1(p.x - s)} ${f1(p.y - s)} L${f1(p.x + s)} ${f1(p.y + s)} M${f1(p.x + s)} ${f1(p.y - s)} L${f1(p.x - s)} ${f1(p.y + s)}`,
        fill: "none",
      },
      left.svg,
    );
    Object.assign(c.style, { stroke: INK, strokeWidth: "3.4px", strokeLinecap: "round" });
    M.set(c, { opacity: 0 });
    return c;
  });
  order.forEach((i, n) => {
    tl.to(crosses[i], { opacity: 1 }, tMarks + (n / pts.length) * (tFig - tMarks - 0.15), {
      dur: 0.12,
    });
  });
  const head1 = hand(left.el, "Neither team found", 40, 24, { size: 44 });
  write(tl, head1, T.start(L) - 0.1, 0.6);

  // the figure, written and ringed in gold
  const cxF = 440;
  const cyF = 468;
  const fig = hand(pg.el, "71%", cxF - 260, cyF - 114, { size: 190, w: 520, align: "center" });
  write(tl, fig, tFig - 0.05, 0.5);
  const loop = stroke(
    pg.svg,
    ring(cxF, cyF, 262, 128, 1100, { n: 34, turns: 1.1, a0: -2.9, wobble: 0.018 }),
    { w: 7, color: GOLD },
  );
  draw(tl, loop, tFig + 0.55, 0.7, "in-out-cubic");
  const words = hand(
    pg.el,
    "of the units neither team found,\nstored more than 1.8 m above the floor",
    40,
    632,
    { size: 36, w: 800, align: "center" },
  );
  words.style.lineHeight = "1.3";
  write(tl, words, tFig + 1.2, 0.8);

  // the line at 1.8 m; what sat below it fades to pencil
  const tLine = Math.max(T.word(L, b.cues.line) - 0.2, tFig + 1.7);
  const dashes = [];
  for (let x = ups[0] - 22; x < ups[2] + 40; x += 28) {
    dashes.push(pencil(left.svg, line(x, y18 + 4.5, x + 16, y18 + 4.5, 1200 + x, 0.3), 3.4));
  }
  dashes.forEach((p, i) => draw(tl, p, tLine + i * 0.03, 0.1));
  const lab = hand(left.el, "1.8 m", 60, y18 - 17, { size: 34, color: PENCIL, w: 124, align: "right" });
  write(tl, lab, tLine + 0.1, 0.3);
  tl.to(
    crosses.filter((_, i) => !pts[i].above),
    { opacity: 0.3 },
    tLine + 0.6,
    { dur: 0.5 },
  );
  tl.boil(dashes, { amp: 0.7, from: tLine, to: t1 + 0.5 });
  return [desk, book];
}
