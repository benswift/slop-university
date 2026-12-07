// Which Leaf the Hole Was In, explained: one dip section of the coalfield and
// one mark per cored hole (146), carried through the whole video. The section
// and the marks persist from `section` to `support`; each scene schedules its
// own changes to them and returns only what it alone made, and `support`
// returns the section for the engine to clear.
//
// Every count and position labelled on screen is the paper's: the six split-line
// revisions (Figure 1: R1 3.75, R2 6.05, R3 4.95, R4 5.55, R5 and R6 5.50 km),
// the campaigns' hole counts read off Figure 1's x-axis (14, 31, 58, 79, 112,
// 146), the parting's taper (nothing south of 4.6 km, 2.1 m by 5.7 km, 14 m at
// the northern limit), 146 holes = 118 determinable + 28 indeterminate,
// 47 before settlement (15 disagreeing) and 71 after (6), four of the six in
// the strip between the tonstein line (5.15 km) and the settled line (5.55 km),
// the other two within 0.6 km north of it. Where each hole sits along the
// section is illustrative, near the previous revision's line as the paper says
// the campaigns drilled.

import * as M from "./kit/motion/motion.js";
import * as C from "./kit/motion/canvas.js";

const INK = "var(--rule)";
const GOLD = "var(--video-accent)";
const TEXT = "var(--video-text)";
const MUTED = "var(--muted)";
const HAIR = "var(--hairline)";
const GROUND_C = "var(--video-ground)";

// ---- the section's geometry, in scene px (landscape 1920 x 890) ----
const K0 = 1.5;
const K1 = 9.0;
const X0 = 140;
const X1 = 1780;
const PX = (X1 - X0) / (K1 - K0); // px per km
const kx = (km) => X0 + (km - K0) * PX;
const GROUND = 330; // the surface; collars stack above it
const YS = 560; // the roof of the seam (top of the upper leaf)
const LT = 18; // a leaf's thickness
const MPX = 10; // px per metre of parting
// the parting's thickness in metres along the section (the paper's taper)
const parting = (km) =>
  km <= 4.6 ? 0 : km <= 5.7 ? ((km - 4.6) / 1.1) * 2.1 : 2.1 + ((km - 5.7) / 3.3) * 11.9;
const lowerTop = (km) => YS + LT + parting(km) * MPX;
const floorY = (km) => lowerTop(km) + LT;
const AXIS = 780;

const TON = 5.15; // the tonstein split line
const SET = 5.55; // the settled line (R4)
const R = [3.75, 6.05, 4.95, 5.55, 5.5, 5.5];
const DOT = 14;
const FIELD_SCALE = 2.2;

// ---- the holes, seeded ----
function holes() {
  const r = C.rng(8054);
  const gauss = () => {
    const u = Math.max(1e-9, r());
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r());
  };
  const camps = [
    { n: 14, c: null },
    { n: 17, c: R[0], sd: 0.9 },
    { n: 27, c: R[1], sd: 0.8 },
    { n: 21, c: R[2], sd: 0.75 },
    { n: 33, c: R[3], sd: 0.85 },
    { n: 34, c: R[4], sd: 0.9 },
  ];
  // the six later disagreements: four in the strip, two just north of the
  // settled line; the third is the hole the video follows
  const fixed = {
    4: [
      { km: 5.2, strip: true },
      { km: 5.37, strip: true, gold: true },
      { km: 5.78, north: true, kindA: true },
    ],
    5: [
      { km: 5.28, strip: true },
      { km: 5.48, strip: true },
      { km: 6.02, north: true },
    ],
  };
  const list = [];
  camps.forEach((cp, ci) => {
    const fx = fixed[ci] ?? [];
    for (let i = 0; i < cp.n; i++) {
      let km;
      if (i < fx.length) km = fx[i].km;
      else if (cp.c == null) km = 2.0 + (6.5 * (i + 0.5 + (r() - 0.5) * 0.8)) / cp.n;
      else {
        do km = cp.c + gauss() * cp.sd;
        while (km < 1.75 || km > 8.8 || (ci >= 4 && km > 5.08 && km < 5.62));
      }
      list.push({ km, camp: ci, ...(fx[i] ?? {}), order: list.length });
    }
  });
  // drilling order within a campaign: shuffled, so the strip holes don't go first
  for (const ci of [4, 5]) {
    const idx = list.filter((h) => h.camp === ci);
    idx.forEach((h) => (h.sub = M.hash(h.order * 7 + 3)));
  }
  list.forEach((h) => (h.sub ??= M.hash(h.order * 7 + 3)));

  // collars stack above the surface where they fall (a dot plot of the drilling)
  const placed = [];
  const byDrill = [...list].sort((a, b) => a.camp - b.camp || a.sub - b.sub);
  for (const h of byDrill) {
    const x = kx(h.km);
    let level = 0;
    while (placed.some((p) => p.level === level && Math.abs(p.x - x) < DOT + 2)) level++;
    h.cx = x;
    h.cy = GROUND - DOT / 2 - 3 - level * (DOT + 3);
    h.level = level;
    placed.push({ x, level });
  }

  // groups: 28 indeterminate (early campaigns, the south), 47 before, 71 after
  const early = list.filter((h) => h.camp <= 3);
  const late = list.filter((h) => h.camp >= 4);
  const indet = [...early]
    .sort((a, b) => (a.camp <= 1 ? 0 : 1) - (b.camp <= 1 ? 0 : 1) || a.km - b.km)
    .slice(0, 28);
  indet.forEach((h) => (h.group = "indet"));
  const rest = early.filter((h) => !h.group);
  // four of the early holes count as logged after settlement (47 + 71 = 118)
  const lateLogged = [...rest].sort((a, b) => b.camp - a.camp || b.sub - a.sub).slice(0, 4);
  lateLogged.forEach((h) => (h.group = "after"));
  rest.filter((h) => !h.group).forEach((h) => (h.group = "before"));
  late.forEach((h) => (h.group = "after"));
  // disagreements: before, the 12 nearest the tonstein line and 3 further off
  const before = list.filter((h) => h.group === "before");
  const near = [...before].sort((a, b) => Math.abs(a.km - TON) - Math.abs(b.km - TON));
  const far = near.filter((h) => Math.abs(h.km - TON) > 1.5 && Math.abs(h.km - TON) < 3.5);
  [...near.slice(0, 12), ...far.slice(0, 3)].forEach((h) => (h.dis = true));
  list.filter((h) => h.strip || h.north).forEach((h) => (h.dis = true));
  // where each hole stops: in the parting (logged as the whole seam) or past the floor
  for (const h of list) {
    const p = parting(h.km);
    h.stop =
      (h.strip || h.kindA || (h.dis && h.group === "before" && h.km > TON && h.km < 6.4)) && p > 0.8
        ? YS + LT + p * MPX * 0.55
        : floorY(h.km) + 14;
  }
  return list;
}

// ---- small builders ----
const box = (parent, style = {}) => {
  const d = M.el("div", { class: "layer" }, parent);
  Object.assign(d.style, style);
  return d;
};
// a text label; `align` places x at its left edge, centre or right edge
function label(
  parent,
  s,
  { x, y, size = 32, weight = 400, color = TEXT, align = "left", bg = false, w = 900 },
) {
  const d = M.el("div", { class: "layer", text: s }, parent);
  Object.assign(d.style, {
    fontSize: `${size}px`,
    fontWeight: String(weight),
    color,
    whiteSpace: "nowrap",
    lineHeight: "1.15",
    width: `${w}px`,
    textAlign: align,
  });
  if (bg) {
    d.style.width = "auto";
    d.style.background = GROUND_C;
    d.style.padding = "2px 8px";
  }
  const left = bg
    ? align === "right"
      ? x - d.offsetWidth
      : align === "center"
        ? x - d.offsetWidth / 2
        : x
    : align === "right"
      ? x - w
      : align === "center"
        ? x - w / 2
        : x;
  M.set(d, { x: left, y, opacity: 0 });
  return d;
}
const fadeIn = (tl, els, at, dur = 0.5) =>
  tl.to(els, { opacity: 1 }, at, { dur, ease: "out-cubic" });
const fadeOut = (tl, els, at, dur = 0.4) =>
  tl.to(els, { opacity: 0 }, at, { dur, ease: "in-cubic" });
const svgPath = (svg, d, style) => {
  const p = M.svg("path", { d }, svg);
  Object.assign(p.style, style);
  return p;
};
const along = (f, a = K0 - 0.1, b = K1 + 0.1, step = 0.05) => {
  const pts = [];
  for (let k = a; k <= b + 1e-9; k += step) pts.push([kx(k), f(k)]);
  return pts;
};
const poly = (pts) =>
  pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");

// the shared world, made by `section`
let G = null;

// ===================================================================== section
export function section({ b, t0, t1, tl, T, W, H, scene, cue }) {
  const list = holes();
  const sec = M.layer(scene, 0, 0);
  const ground = M.layer(sec, 0, 0); // everything but the marks
  const marksL = M.layer(sec, 0, 0);
  // nothing of the section shows before its beat (the hero's title block sits here)
  M.set(ground, { opacity: 0 });
  tl.set(ground, { opacity: 1 }, t0);
  const svg = M.svg("svg", { width: W, height: H, viewBox: `0 0 ${W} ${H}` }, ground);
  svg.style.position = "absolute";
  svg.style.overflow = "visible";

  // the seam: one band in the south, two leaves round a wedge to the north
  const upper = [...along(() => YS), ...along(() => YS + LT).reverse()];
  const lower = [...along(lowerTop), ...along(floorY).reverse()];
  svgPath(svg, poly(upper) + "Z", { fill: INK });
  svgPath(svg, poly(lower) + "Z", { fill: INK });
  const mask = box(ground, {
    width: `${X1 + 80}px`,
    height: `${AXIS - YS + 30}px`,
    background: GROUND_C,
  });
  M.set(mask, { x: 0, y: YS - 15 });
  tl.to(mask, { x: X1 + 60 }, t0 + 0.2, { dur: 1.6, ease: "in-out-cubic" });
  tl.set(mask, { opacity: 0 }, t0 + 1.9);

  const surface = box(ground, { width: `${X1 - X0 + 40}px`, height: "2px", background: INK });
  M.set(surface, { x: X0 - 20, y: GROUND, scaleX: 0 });
  tl.to(surface, { scaleX: 1 }, t0, { dur: 0.9, ease: "out-cubic" });

  // the axis: km north of the datum
  const axis = box(ground, { width: `${X1 - X0}px`, height: "2px", background: HAIR });
  M.set(axis, { x: X0, y: AXIS, opacity: 0 });
  const ticks = [axis];
  for (let k = 2; k <= 9; k++) {
    const tk = box(ground, { width: "2px", height: "12px", background: MUTED });
    M.set(tk, { x: kx(k) - 1, y: AXIS, opacity: 0 });
    ticks.push(
      tk,
      label(ground, String(k), {
        x: kx(k),
        y: AXIS + 14,
        size: 30,
        color: MUTED,
        align: "center",
        w: 80,
      }),
    );
  }
  ticks.push(
    label(ground, "South", { x: X0 - 20, y: AXIS + 56, size: 30, color: MUTED }),
    label(ground, "km north of datum", {
      x: (X0 + X1) / 2,
      y: AXIS + 56,
      size: 30,
      color: MUTED,
      align: "center",
    }),
    label(ground, "North", { x: X1 + 20, y: AXIS + 56, size: 30, color: MUTED, align: "right" }),
  );
  fadeIn(tl, ticks, t0 + 0.4, 0.6);

  const seamLabels = [
    label(ground, "Main seam", { x: kx(1.75), y: YS + 2 * LT + 12, size: 32 }),
    label(ground, "Upper leaf", { x: kx(8.75), y: YS - 46, size: 32, align: "right" }),
    label(ground, "Lower leaf", { x: kx(8.75), y: floorY(8.75) + 10, size: 32, align: "right" }),
    label(ground, "parting", {
      x: kx(8.1),
      y: (YS + LT + lowerTop(8.1)) / 2 - 18,
      size: 30,
      color: MUTED,
      align: "center",
      w: 200,
    }),
  ];
  fadeIn(tl, seamLabels[0], t0 + 0.7);
  fadeIn(tl, seamLabels.slice(1), t0 + 1.7);

  // the marks (one per hole) and their traces in the ground
  for (const h of list) {
    const tr = box(ground, {
      width: "2px",
      height: `${h.stop - GROUND}px`,
      background: h.gold ? GOLD : INK,
    });
    M.set(tr, { x: h.cx - 1, y: GROUND, scaleY: 0 });
    h.trace = tr;
    const m = box(marksL, { width: `${DOT}px`, height: `${DOT}px` });
    M.set(m, { x: h.cx - DOT / 2, y: h.cy - DOT / 2, transformOrigin: "50% 50%" });
    const solid = box(m, {
      width: "100%",
      height: "100%",
      borderRadius: "50%",
      background: h.gold ? GOLD : INK,
    });
    const ring = box(m, {
      width: "100%",
      height: "100%",
      borderRadius: "50%",
      border: `2.5px solid ${h.gold ? GOLD : INK}`,
      boxSizing: "border-box",
      background: GROUND_C,
    });
    M.set(ring, { opacity: 0 });
    Object.assign(h, { m, solid, ring });
  }

  // a hole drilled: the collar drops onto its stack, the trace runs down
  const drill = (h, at) => {
    tl.fromTo(h.m, { opacity: 0, y: h.cy - DOT / 2 - 26 }, { opacity: 1, y: h.cy - DOT / 2 }, at, {
      dur: 0.35,
      ease: "out-quad",
    });
    tl.to(h.trace, { scaleY: 1 }, at + 0.1, { dur: 0.45, ease: "out-cubic" });
    if (!h.gold) tl.to(h.trace, { opacity: 0.28 }, at + 0.9, { dur: 0.6 });
  };
  const campaign = (ci, a, z) => {
    const hs = list.filter((h) => h.camp === ci).sort((p, q) => p.sub - q.sub);
    hs.forEach((h, i) => drill(h, a + ((z - a) * i) / Math.max(1, hs.length - 1)));
    return hs;
  };

  // the revision line, with its labels, moves as one layer
  const rev = M.layer(ground, kx(R[0]), 0);
  const lineInk = box(rev, {
    width: "0px",
    height: `${AXIS - GROUND - 24}px`,
    borderLeft: `3px dashed ${INK}`,
  });
  const lineGold = box(rev, {
    width: "0px",
    height: `${AXIS - GROUND - 24}px`,
    borderLeft: `4px dashed ${GOLD}`,
  });
  M.set(lineInk, { x: -1.5, y: GROUND + 12 });
  M.set(lineGold, { x: -1.5, y: GROUND + 12, opacity: 0 });
  const revNames = R.map((_, i) =>
    label(rev, `R${i + 1}`, { x: 12, y: GROUND + 16, size: 36, weight: 500, bg: true }),
  );
  M.set(rev, { opacity: 0 });

  const camp1 = campaign(0, cue(b.at), cue(b.at) + 1.3);
  const tMap = cue(b.map);
  tl.fromTo(rev, { opacity: 0, y: -30 }, { opacity: 1, y: 0 }, tMap, {
    dur: 0.5,
    ease: "out-cubic",
  });
  tl.set(lineInk, { opacity: 1 }, tMap);
  fadeIn(tl, revNames[0], tMap + 0.2, 0.4);

  // the names the current map predicted, on two of the first campaign's holes
  const south = [...camp1].filter((h) => h.km < R[0] - 0.4).sort((p, q) => q.km - p.km)[0];
  const north = [...camp1].filter((h) => h.km > R[0] + 1.6).sort((p, q) => p.km - q.km)[0];
  const tTag = cue(b.tags) - 1.1;
  const tags = [
    label(ground, "Main seam", { x: south.cx - 12, y: 440, size: 32, align: "right", bg: true }),
    label(ground, "Upper leaf", { x: north.cx + 12, y: 420, size: 32, bg: true }),
    label(ground, "Lower leaf", { x: north.cx + 12, y: 462, size: 32, bg: true }),
  ];
  fadeIn(tl, tags[0], tTag, 0.4);
  fadeIn(tl, tags.slice(1), tTag + 0.5, 0.4);
  for (const h of [south, north]) tl.to(h.trace, { opacity: 1 }, tTag, { dur: 0.3 });
  for (const h of [south, north]) tl.to(h.trace, { opacity: 0.28 }, t1, { dur: 0.4 });

  G = {
    list,
    sec,
    ground,
    marksL,
    svg,
    rev,
    lineInk,
    lineGold,
    revNames,
    campaign,
    seamLabels,
    mask,
  };
  return tags;
}

// ====================================================================== settle
export function settle({ b, t0, t1, tl, T, cue }) {
  const { rev, lineInk, lineGold, revNames, campaign } = G;
  const moves = b.moves.map(([w, n]) => T.word(b.line, w, n));
  // each campaign drills near the last line, then the line moves on its word
  let a = t0 + 0.05;
  moves.forEach((tm, i) => {
    campaign(i + 1, a, tm - 0.1);
    tl.to(rev, { x: kx(R[i + 1]) }, tm, { dur: 0.6, ease: "in-out-cubic" });
    fadeOut(tl, revNames[i], tm, 0.2);
    fadeIn(tl, revNames[i + 1], tm + 0.35, 0.3);
    a = tm + 0.1;
  });
  // settled after 79 holes: the line turns gold
  const t79 = cue(b.settled);
  tl.to(lineInk, { opacity: 0 }, t79, { dur: 0.4 });
  tl.to(lineGold, { opacity: 1 }, t79, { dur: 0.4 });
  const settled = label(rev, "settled after 79 holes", {
    x: 12,
    y: GROUND + 64,
    size: 32,
    color: GOLD,
    weight: 500,
    bg: true,
  });
  fadeIn(tl, settled, t79, 0.4);
  // the next 67 barely move it
  const tn = cue(b.rest);
  const end = T.end(b.line);
  campaign(4, tn - 0.1, tn + (end - tn) * 0.45);
  tl.to(rev, { x: kx(R[4]) }, tn + (end - tn) * 0.5, { dur: 0.4, ease: "in-out-cubic" });
  fadeOut(tl, revNames[3], tn + (end - tn) * 0.5, 0.2);
  fadeIn(tl, revNames[4], tn + (end - tn) * 0.5 + 0.2, 0.3);
  campaign(5, tn + (end - tn) * 0.55, end - 0.05);
  fadeOut(tl, revNames[4], end, 0.2);
  fadeIn(tl, revNames[5], end + 0.2, 0.3);
  G.settled = settled;
  return [];
}

// ======================================================================= bands
export function bands({ b, t0, t1, tl, S, W, H, scene, cue }) {
  const { sec, svg, list, seamLabels, rev } = G;
  const gold = list.find((h) => h.gold);
  const cam = M.camera(sec, S);
  G.cam = cam;
  const s = 4;
  const px = kx(5.4);
  const py = 600;
  const sx = 960;
  const sy = 430;
  cam.to(tl, { px, py, s, sx, sy }, t0, 1.1);
  fadeOut(tl, [...seamLabels, rev], t0, 0.3);
  // after the last campaign's traces have settled to their resting ink
  fadeOut(tl, list.map((h) => h.trace), t0 + 0.8, 0.4);
  const scr = (x, y) => [sx + (x - px) * s, sy + (y - py) * s];

  // the three tonsteins, drawn along the seam
  const bandsY = {
    T3: () => YS + 3,
    T2: () => YS + LT - 3.5,
    T1: (k) => floorY(k) - 4,
  };
  const paths = Object.entries(bandsY).map(([, f]) =>
    svgPath(svg, poly(along(f)), { fill: "none", stroke: GOLD, strokeWidth: "1.4px" }),
  );
  M.prepDraw(paths);
  const tA = cue(b.at);
  M.drawOn(tl, paths, tA + 0.2, 1.4, 0.25, "in-out-cubic");

  const ov = M.layer(scene, 0, 0);
  const lx = 1700;
  const kl = 5.4 + (lx - sx) / (s * PX); // the km at the labels' x
  const [, y3] = scr(0, bandsY.T3(kl));
  const [, y2] = scr(0, bandsY.T2(kl));
  const [, y1] = scr(0, bandsY.T1(kl));
  const names = [
    label(ov, "T3", { x: lx, y: y3 - 62, size: 40, weight: 500, color: GOLD }),
    label(ov, "T2", { x: lx, y: y2 + 16, size: 40, weight: 500, color: GOLD }),
    label(ov, "T1", { x: lx, y: y1 + 22, size: 40, weight: 500, color: GOLD }),
  ];
  names.forEach((n, i) => fadeIn(tl, n, tA + 0.9 + i * 0.25, 0.4));
  const leafNames = [
    label(ov, "Upper leaf", { x: lx - 30, y: y3 - 60, size: 36, align: "right" }),
    label(ov, "Lower leaf", { x: lx - 30, y: y1 + 24, size: 36, align: "right" }),
    label(ov, "Main seam", { x: 80, y: scr(0, YS + 2 * LT)[1] + 20, size: 36 }),
  ];
  fadeIn(tl, leafNames, t0 + 0.9, 0.5);

  // the followed hole, drilled again: it cuts T3 and T2 and stops in the parting
  const tW = cue(b.hole);
  const top = YS - 120;
  const stop = gold.stop;
  const bit = box(G.ground, { width: "1.5px", height: `${stop - top}px`, background: GOLD });
  M.set(bit, { x: gold.cx - 0.75, y: top, scaleY: 0 });
  const dur = 1.3;
  tl.to(bit, { scaleY: 1 }, tW, { dur, ease: "linear" });
  const hits = [bandsY.T3(gold.km), bandsY.T2(gold.km)].map((y) => {
    const c = box(G.ground, {
      width: "6px",
      height: "6px",
      borderRadius: "50%",
      border: `1px solid ${GOLD}`,
      boxSizing: "border-box",
      background: GROUND_C,
    });
    M.set(c, { x: gold.cx - 3, y: y - 3, opacity: 0, transformOrigin: "50% 50%" });
    const at = tW + (dur * (y - top)) / (stop - top);
    tl.fromTo(c, { opacity: 0, scale: 0.3 }, { opacity: 1, scale: 1 }, at, {
      dur: 0.3,
      ease: "out-back",
    });
    return c;
  });
  const [gx] = scr(gold.cx, stop);
  const reached = label(ov, "Upper leaf", {
    x: gx - 30,
    y: y3 - 120,
    size: 48,
    weight: 400,
    color: GOLD,
    align: "right",
  });
  fadeIn(tl, reached, cue("leaf") - 0.15, 0.4);
  G.bit = bit;
  G.hits = hits;
  G.bandPaths = paths;
  return [ov];
}

// ======================================================================= field
// the field grid, the indeterminate block and the two bars, as slot positions
const FIELD = { cols: 15, pitch: 44, cx: 960, top: 150 };
const BAR = { cols: 10, pitch: 40, base: 740 };
const BEFORE_X = 620;
const AFTER_X = 1300;
const INDET = { cols: 7, pitch: 40, cx: 1690 };
const fieldAt = (i) => {
  const w = (FIELD.cols - 1) * FIELD.pitch;
  return [
    FIELD.cx - w / 2 + (i % FIELD.cols) * FIELD.pitch,
    FIELD.top + Math.floor(i / FIELD.cols) * FIELD.pitch,
  ];
};
const barAt = (cx, i, cols = BAR.cols) => {
  const w = (cols - 1) * BAR.pitch;
  return [cx - w / 2 + (i % cols) * BAR.pitch, BAR.base - Math.floor(i / cols) * BAR.pitch];
};
const moveMark = (tl, h, [x, y], at, { dur = 0.8, scale, ease = "in-out-cubic" } = {}) =>
  tl.to(h.m, { x: x - DOT / 2, y: y - DOT / 2, ...(scale ? { scale } : {}) }, at, { dur, ease });

export function field({ b, t0, t1, tl, T, scene, cue }) {
  const { list, ground, cam } = G;
  cam.reset(tl, t0, 0.8);
  fadeOut(tl, ground, t0 + 0.5, 0.5);

  // up from the section into a field of 146
  const order = [...list].sort((p, q) => M.hash(p.order + 11) - M.hash(q.order + 11));
  const tUp = t0 + 0.7;
  order.forEach((h, i) => {
    h.field = i;
    moveMark(tl, h, fieldAt(i), tUp + 0.6 * M.hash(i + 5), { dur: 0.9, scale: FIELD_SCALE });
  });
  const ov = M.layer(scene, 0, 0);
  const head146 = label(ov, "146 cored holes", {
    x: FIELD.cx,
    y: 52,
    size: 48,
    weight: 300,
    align: "center",
  });
  fadeIn(tl, head146, cue(b.all) - 0.1, 0.4);

  // 28 indeterminate go faint to one side
  const tRead = cue(b.read);
  const indet = order.filter((h) => h.group === "indet");
  indet.forEach((h, i) => {
    moveMark(tl, h, barAt(INDET.cx, i, INDET.cols), tRead + 0.02 * i, { dur: 0.8 });
    tl.to(h.m, { opacity: 0.3 }, tRead, { dur: 0.6 });
  });
  const iLab = [
    label(ov, "28", {
      x: INDET.cx,
      y: BAR.base - 4 * BAR.pitch - 70,
      size: 56,
      weight: 300,
      color: MUTED,
      align: "center",
      w: 300,
    }),
    label(ov, "indeterminate", {
      x: INDET.cx,
      y: BAR.base + 30,
      size: 32,
      color: MUTED,
      align: "center",
      w: 300,
    }),
  ];
  fadeIn(tl, iLab, tRead + 0.6, 0.4);
  fadeOut(tl, head146, tRead + 0.1, 0.3);
  const head118 = label(ov, "118 determinable", {
    x: FIELD.cx,
    y: 52,
    size: 48,
    weight: 300,
    align: "center",
  });
  fadeIn(tl, head118, tRead + 0.45, 0.4);

  // and the 118 into two bars: before settlement, after
  const bars = {};
  for (const [g, cx, word] of [
    ["before", BEFORE_X, b.before],
    ["after", AFTER_X, b.after],
  ]) {
    const hs = order
      .filter((h) => h.group === g)
      .sort((p, q) => M.hash(p.order + 29) - M.hash(q.order + 29));
    const at = cue(word);
    hs.forEach((h, i) => {
      h.slot = i;
      moveMark(tl, h, barAt(cx, i), at + 0.4 * M.hash(i + 41), { dur: 0.8 });
    });
    const rows = Math.ceil(hs.length / BAR.cols);
    const n = label(ov, String(hs.length), {
      x: cx,
      y: BAR.base - (rows - 1) * BAR.pitch - 96,
      size: 64,
      weight: 300,
      align: "center",
      w: 300,
    });
    const name = label(ov, g === "before" ? "Before settlement" : "After settlement", {
      x: cx,
      y: BAR.base + 30,
      size: 34,
      align: "center",
      w: 400,
    });
    fadeIn(tl, [n, name], at + 0.5, 0.4);
    bars[g] = { hs, cx, n, name };
  }
  fadeOut(tl, head118, cue(b.after) - 0.3, 0.3);
  G.bars = bars;
  G.fieldOv = ov;
  G.indet = indet;
  G.indetLab = iLab;
  return [];
}

// ======================================================================== sort
export function sort({ b, t0, t1, tl, T, scene, cue }) {
  const { bars, indet, indetLab } = G;
  fadeOut(tl, [...indet.map((h) => h.m), ...indetLab], t0 + 0.1, 0.5);
  const ov = M.layer(scene, 0, 0);
  const marks = {};
  for (const [g, word, rateWord, side] of [
    ["before", b.before, b.beforeRate, -1],
    ["after", b.after, b.afterRate, 1],
  ]) {
    const { hs, cx } = bars[g];
    const dis = hs.filter((h) => h.dis);
    const at = cue(word);
    // the disagreeing holes open into rings where they stand
    dis.forEach((h, i) => {
      const t = at + 0.04 * i;
      tl.to(h.ring, { opacity: 1 }, t, { dur: 0.25 });
      tl.to(h.solid, { opacity: 0 }, t, { dur: 0.25 });
    });
    // then gather at the foot of their bar
    const ts = g === "before" ? cue(rateWord) - 0.9 : at + 0.5;
    const sorted = [
      ...dis.sort((p, q) => p.slot - q.slot),
      ...hs.filter((h) => !h.dis).sort((p, q) => p.slot - q.slot),
    ];
    sorted.forEach((h, i) => {
      if (h.slot !== i) moveMark(tl, h, barAt(cx, i), ts + 0.15 * M.hash(i + 61), { dur: 0.75 });
      h.slot = i;
    });
    const rows = Math.ceil(dis.length / BAR.cols);
    const yTop = BAR.base - (rows - 1) * BAR.pitch - 15;
    const yBot = BAR.base + 15;
    const edge = cx + side * ((BAR.cols * BAR.pitch) / 2 + 14);
    const bracket = box(ov, {
      width: "14px",
      height: `${yBot - yTop}px`,
      [side < 0 ? "borderLeft" : "borderRight"]: `3px solid ${INK}`,
      borderTop: `3px solid ${INK}`,
      borderBottom: `3px solid ${INK}`,
      boxSizing: "border-box",
    });
    M.set(bracket, { x: side < 0 ? edge - 14 : edge, y: yTop, opacity: 0 });
    const tx = side < 0 ? edge - 30 : edge + 30;
    const align = side < 0 ? "right" : "left";
    const count = label(ov, `${dis.length} of ${hs.length}`, {
      x: tx,
      y: yTop - 56,
      size: 40,
      align,
      w: 400,
    });
    const pct = label(ov, g === "before" ? "32%" : "8%", {
      x: tx,
      y: yTop - 8,
      size: 64,
      weight: 300,
      align,
      w: 400,
    });
    fadeIn(tl, [bracket, count], ts + 0.7, 0.4);
    fadeIn(tl, pct, cue(rateWord) - 0.1, 0.4);
    marks[g] = { dis, labels: [bracket, count, pct] };
  }
  G.sortOv = ov;
  G.sortMarks = marks;
  return [];
}

// ======================================================================= strip
export function strip({ b, t0, t1, tl, T, scene, cue }) {
  const {
    list,
    ground,
    bars,
    fieldOv,
    sortOv,
    sortMarks,
    rev,
    revNames,
    lineGold,
    settled,
    svg,
    seamLabels,
  } = G;
  const six = sortMarks.after.dis;
  const others = list.filter((h) => h.group !== "indet" && !six.includes(h));
  // the bars clear, leaving the six later disagreements, which rise to wait
  fadeOut(tl, [...others.map((h) => h.m), fieldOv, sortOv], t0 + 0.5, 0.5);
  const hold = [...six].sort((p, q) => p.km - q.km);
  hold.forEach((h, i) =>
    moveMark(tl, h, [1180 + (i - 2.5) * 56, 140], t0 + 0.6, { dur: 0.8, scale: 1.6 }),
  );

  // the section again, without the stacks; the settled line where it settled
  tl.set(rev, { x: kx(SET) }, t0 + 0.4);
  tl.set([...revNames, settled], { opacity: 0 }, t0 + 0.4);
  tl.set(rev, { opacity: 1 }, t0 + 0.4);
  tl.set([...seamLabels, ...G.bandPaths, ...G.hits, G.bit], { opacity: 0 }, t0 + 0.4);
  tl.to(ground, { opacity: 1 }, t0 + 0.8, { dur: 0.6 });

  // the tonstein line, and the strip between the two
  const tz = cue(b.at);
  const ton = box(ground, { width: "3px", height: `${AXIS - GROUND - 24}px`, background: INK });
  M.set(ton, { x: kx(TON) - 1.5, y: GROUND + 12, scaleY: 0 });
  tl.to(ton, { scaleY: 1 }, tz - 0.2, { dur: 0.7, ease: "out-cubic" });
  const band = box(ground, {
    width: `${kx(SET) - kx(TON)}px`,
    height: `${AXIS - GROUND - 24}px`,
    background: GOLD,
  });
  M.set(band, { x: kx(TON), y: GROUND + 12, opacity: 0 });
  // under everything else in the ground
  ground.insertBefore(band, ground.firstChild.nextSibling);
  const tS = T.word(b.line, "south");
  tl.to(band, { opacity: 0.16 }, tS, { dur: 0.6 });
  const labs = [
    label(ground, "Tonstein line", {
      x: kx(TON) - 14,
      y: GROUND + 24,
      size: 30,
      color: MUTED,
      align: "right",
    }),
    label(ground, "5.15 km", {
      x: kx(TON) - 14,
      y: GROUND + 60,
      size: 40,
      weight: 400,
      align: "right",
    }),
    label(ground, "Settled line", { x: kx(SET) + 14, y: GROUND + 24, size: 30, color: MUTED }),
    label(ground, "5.55 km", {
      x: kx(SET) + 14,
      y: GROUND + 60,
      size: 40,
      weight: 400,
      color: GOLD,
    }),
  ];
  fadeIn(tl, labs.slice(2), t0 + 1.0, 0.5);
  fadeIn(tl, labs.slice(0, 2), tz + 0.2, 0.5);
  const gap = label(ground, "0.40 km", {
    x: (kx(TON) + kx(SET)) / 2,
    y: GROUND - 110,
    size: 40,
    weight: 500,
    align: "center",
    w: 300,
  });
  fadeIn(tl, gap, tS + 0.3, 0.4);

  // the six land where they were drilled: four in the strip
  const t4 = cue(b.four);
  const landed = [...hold.filter((h) => h.strip), ...hold.filter((h) => !h.strip)];
  landed.forEach((h, i) => {
    const at = i < 4 ? t4 + 0.15 * i : T.word(b.line, "six") + 0.15 * (i - 4);
    moveMark(tl, h, [h.cx, GROUND - (DOT * 1.3) / 2 - 3], at, { dur: 0.7, scale: 1.3 });
    const tr = box(ground, {
      width: "2px",
      height: `${h.stop - GROUND}px`,
      background: h.gold ? GOLD : INK,
    });
    M.set(tr, { x: h.cx - 1, y: GROUND, scaleY: 0 });
    tl.to(tr, { scaleY: 1 }, at + 0.6, { dur: 0.5, ease: "out-cubic" });
    h.trace2 = tr;
  });
  fadeOut(tl, gap, cue("strip") - 0.6, 0.3);
  tl.to(band, { opacity: 0.3 }, cue("strip"), { dur: 0.4 });
  G.strip = { ton, band, labs, six: landed };
  return [];
}

// ===================================================================== support
export function support({ b, t0, t1, tl, T, scene, cue }) {
  const { sec, cam, strip: st, rev } = G;
  const four = st.six.slice(0, 4);
  const gold = four.find((h) => h.gold);
  const s = 2.0;
  const px = kx(5.38);
  const py = 470;
  const sx = 960;
  const sy = 530;
  cam.to(tl, { px, py, s, sx, sy }, t0, 0.9);
  fadeOut(tl, st.labs, t0, 0.3);
  const scr = (x, y) => [sx + (x - px) * s, sy + (y - py) * s];
  const ov = M.layer(scene, 0, 0);

  const [tx] = scr(kx(TON), 0);
  const [sxl] = scr(kx(SET), 0);
  const yl = scr(0, GROUND)[1] + 40;
  const tonL = [
    label(ov, "Tonstein line", { x: tx - 16, y: yl, size: 30, color: MUTED, align: "right" }),
    label(ov, "5.15 km", { x: tx - 16, y: yl + 38, size: 40, align: "right" }),
  ];
  const setL = [
    label(ov, "Settled line", { x: sxl + 16, y: yl, size: 30, color: MUTED, bg: true }),
    label(ov, "5.55 km", { x: sxl + 16, y: yl + 38, size: 40, color: GOLD, bg: true }),
  ];
  // after the move the line sits just north of the tonstein line: its labels go left
  const movedL = [
    label(ov, "Settled line", { x: tx - 16, y: yl, size: 30, color: MUTED, align: "right" }),
    label(ov, "5.20 km", { x: tx - 16, y: yl + 38, size: 40, color: GOLD, align: "right" }),
  ];
  fadeIn(tl, [...tonL, setL[0], setL[1]], t0 + 0.8, 0.4);

  // the followed hole: what its log says, and what its tonsteins say
  const [gx, gy] = scr(gold.cx, GROUND);
  const logged = [
    label(ov, "Logged as", { x: gx - 16, y: 64, size: 30, color: MUTED, align: "right" }),
    label(ov, "Main seam", { x: gx + 16, y: 58, size: 40 }),
  ];
  const rock = [
    label(ov, "Tonsteins", { x: gx - 16, y: 116, size: 30, color: MUTED, align: "right" }),
    label(ov, "Upper leaf", { x: gx + 16, y: 110, size: 40, color: GOLD }),
  ];
  const tick = box(ov, { width: "2px", height: `${gy - 52 - 168}px`, background: HAIR });
  M.set(tick, { x: gx - 1, y: 168, opacity: 0 });
  fadeIn(tl, [...logged, tick], cue(b.logged), 0.4);

  // counted as the line's support: the four fill in as unsplit, south of it
  const tSup = cue(b.support);
  const counted = label(ov, "counted as unsplit", {
    x: sxl + 16,
    y: yl + 96,
    size: 32,
    color: TEXT,
    bg: true,
  });
  fadeIn(tl, counted, tSup - 0.1, 0.4);
  four.forEach((h, i) => {
    tl.to(h.solid, { opacity: 1 }, tSup + 0.08 * i, { dur: 0.3 });
    tl.to(h.ring, { opacity: 0 }, tSup + 0.08 * i, { dur: 0.3 });
  });

  // reassigned on their tonsteins: rings again, and the line moves to 5.20 km
  const tR = cue(b.reassigned);
  fadeOut(tl, counted, tR, 0.3);
  fadeIn(tl, rock, tR, 0.4);
  four.forEach((h, i) => {
    tl.to(h.solid, { opacity: 0 }, tR + 0.1 + 0.08 * i, { dur: 0.3 });
    tl.to(h.ring, { opacity: 1 }, tR + 0.1 + 0.08 * i, { dur: 0.3 });
  });
  const tM = T.word(b.line, "move");
  tl.to(rev, { x: kx(5.2) }, tM, { dur: 1.2, ease: "in-out-cubic" });
  tl.to(st.band, { scaleX: (5.2 - TON) / (SET - TON) }, tM, { dur: 1.2, ease: "in-out-cubic" });
  fadeOut(tl, [...tonL, ...setL], tM, 0.3);
  fadeIn(tl, movedL[0], tM + 0.9, 0.4);
  fadeIn(tl, movedL[1], T.word(b.line, "two") - 0.05, 0.3);

  // the section leaves with this beat
  return [sec, ov];
}

// ====================================================================== column
// the archive's record, with the two columns the paper proposes keeping
export function column({ b, t0, t1, tl, T, W, scene, cue }) {
  const ov = M.layer(scene, 0, 0);
  const cols = [
    { x: 250, w: 120, head: "Hole" },
    { x: 400, w: 470, head: "Logged seam name" },
    { x: 900, w: 300, head: "Revision" },
    { x: 1230, w: 470, head: "Tonstein leaf" },
  ];
  const rowY = [370, 500, 630];
  const rows = [
    { mark: "solid", cells: ["Main seam", "R2", "Main seam"] },
    { mark: "gold", cells: ["Main seam", "R4", "Upper leaf"] },
    { mark: "ring", cells: ["Upper leaf", "R3", "Lower leaf"] },
  ];
  const headY = 240;
  const left = cols[0].x;
  const right = cols[3].x + cols[3].w;
  const rules = [headY + 70, ...rowY.map((y) => y + 92)].map((y) => {
    const r = box(ov, { width: `${right - left}px`, height: "2px", background: HAIR });
    M.set(r, { x: left, y, opacity: 0 });
    return r;
  });
  const colEls = cols.map(() => []);
  cols.forEach((c, j) =>
    colEls[j].push(label(ov, c.head, { x: c.x, y: headY, size: 30, weight: 600, color: MUTED })),
  );
  rows.forEach((r, i) => {
    const y = rowY[i];
    const m = box(ov, {
      width: "34px",
      height: "34px",
      borderRadius: "50%",
      boxSizing: "border-box",
      ...(r.mark === "solid"
        ? { background: INK }
        : { border: `4px solid ${r.mark === "gold" ? GOLD : INK}` }),
    });
    M.set(m, { x: cols[0].x + 10, y: y + 14, opacity: 0 });
    colEls[0].push(m);
    r.cells.forEach((s, j) => {
      const gold = r.mark === "gold" && j === 2;
      colEls[j + 1].push(
        label(ov, s, {
          x: cols[j + 1].x,
          y: y + 6,
          size: 46,
          weight: 300,
          color: gold ? GOLD : TEXT,
        }),
      );
    });
  });
  // the archive as it stands: hole and logged name
  fadeIn(tl, [...colEls[0], ...colEls[1], ...rules], t0 + 0.2, 0.5);
  M.set(rules, { scaleX: 1 });
  // the revision column, then the tonstein reading beside it
  const slide = (els, at) => {
    els.forEach((e, i) =>
      tl.fromTo(
        e,
        { opacity: 0, x: M.get(e, "x") + 40 },
        { opacity: 1, x: M.get(e, "x") },
        at + 0.07 * i,
        { dur: 0.5, ease: "out-cubic" },
      ),
    );
  };
  slide(colEls[2], cue(b.revision) - 0.1);
  slide(colEls[3], cue(b.tonstein) - 0.1);
  // one column per hole
  const c = cols[2];
  const frame = box(ov, {
    width: `${c.w - 20}px`,
    height: `${rowY[2] + 92 - headY + 20}px`,
    border: `3px solid ${GOLD}`,
    boxSizing: "border-box",
  });
  M.set(frame, { x: c.x - 24, y: headY - 20, opacity: 0, transformOrigin: "50% 50%" });
  tl.fromTo(frame, { opacity: 0, scale: 1.04 }, { opacity: 1, scale: 1 }, cue(b.column) - 0.1, {
    dur: 0.45,
    ease: "out-cubic",
  });
  return [ov];
}
