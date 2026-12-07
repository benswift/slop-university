// The Working Side, explained: one transect across the pipeline easement,
// drawn once in `strip` and carried through every scene. Wheat yield is
// plotted above the ground line, one column per easement position, and the
// soil below it, as the poster's own cone-resistance figure lays it out.
// Each scene schedules its own changes on the shared world; `link` and `nine`
// return it for the engine to clear.
//
// Every number on screen is the poster's: the yields (season 1: spoil 88,
// trench 71, working 76, traffic 68; trench 97% by season 3 and held, spoil
// 98, working 89, traffic 81 by season 5), the cone-resistance shading (the
// blue channel of the poster's 36 cells, its gold peak under the traffic lane
// at 30-40 cm, 0.8 to 3.1 MPa), the 25 cm rip, the bulk densities at 30-40 cm
// (1.62 under the lane, 1.44 in the control), r = -0.83, the 40 m to the
// control and the nine metres. The three guesses are dashed, faint and
// labelled as guesses. The wheat, quadrats, truck, cone and tine are
// illustrative; column widths are schematic.

import * as M from "./kit/motion/motion.js";

const INK = "var(--rule)";
const GOLD = "var(--video-accent)";
const TEXT = "var(--video-text)";
const MUTED = "var(--muted)";
const HAIR = "var(--hairline)";
const GROUND_C = "var(--video-ground)";

// ---- the transect, in scene px (landscape 1920 x 890) ----
const COLS = ["Control", "Stockpile", "Spoil", "Trench", "Working", "Traffic"];
const X0 = 300;
const CW = 246;
const GAP = 64;
const colX = (i) => (i === 0 ? X0 : X0 + CW + GAP + (i - 1) * CW);
const colC = (i) => colX(i) + CW / 2;
const XEND = colX(6);
const AXIS_X = 272;
const Y100 = 122;
const Y60 = 430;
const yv = (v) => Y60 - ((v - 60) * (Y60 - Y100)) / 40;
const GY = 474; // the ground line
const ROW = 62; // ten centimetres of soil
const dy = (cm) => GY + (cm / 10) * ROW;

// the poster's yields, by column
const S1 = { 2: 88, 3: 71, 4: 76, 5: 68 };
const S5 = { 2: 98, 3: 97, 4: 89, 5: 81 };
// the guesses: plainly guesses, never data
const GUESSES = [
  { vals: [94, 75, 94, 96], text: "Guess: lowest over the pipe" },
  { vals: [99, 99, 99, 99], text: "Guess: all back" },
  { vals: [90, 90, 90, 90], text: "Guess: short all across" },
];
// the poster's cone-resistance figure: the blue channel of each cell's fill,
// rows 0-10 to 50-60 cm, columns Control to Traffic; 10.6 is its gold peak
const SHADE = [
  [87.5, 84.7, 84.7, 90.6, 84.7, 82.4],
  [77.6, 75.7, 73.7, 82.4, 73.7, 71.8],
  [71.8, 70.2, 67.1, 77.6, 63.1, 59.6],
  [70.2, 68.6, 65.5, 75.7, 58.8, 10.6],
  [68.6, 68.6, 67.1, 73.7, 62.0, 57.6],
  [67.1, 67.1, 67.1, 71.8, 65.5, 63.1],
];
const darkness = (b) => M.clamp((90.6 - b) / (90.6 - 57.6), 0, 1);

// ---- small builders ----
function label(
  parent,
  s,
  { x, y, size = 34, weight = 400, color = TEXT, align = "left", w = 600, bg = false },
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
    d.style.padding = "2px 10px";
  }
  const width = bg ? d.offsetWidth : w;
  const left = align === "right" ? x - width : align === "center" ? x - width / 2 : x;
  M.set(d, { x: left, y, opacity: 0 });
  return d;
}
const fadeIn = (tl, els, at, dur = 0.5) =>
  tl.to(els, { opacity: 1 }, at, { dur, ease: "out-cubic" });
const fadeTo = (tl, els, v, at, dur = 0.5) =>
  tl.to(els, { opacity: v }, at, { dur, ease: "in-out-cubic" });
const fadeOut = (tl, els, at, dur = 0.4) =>
  tl.to(els, { opacity: 0 }, at, { dur, ease: "in-cubic" });
const svgLayer = (parent, W, H) => {
  const s = M.svg("svg", { width: W, height: H, viewBox: `0 0 ${W} ${H}` }, parent);
  Object.assign(s.style, { position: "absolute", left: "0", top: "0", overflow: "visible" });
  return s;
};
const path = (parent, d, style = {}) => {
  const p = M.svg("path", { d }, parent);
  Object.assign(p.style, {
    fill: "none",
    stroke: INK,
    strokeWidth: "3",
    strokeLinecap: "round",
    strokeLinejoin: "round",
    ...style,
  });
  return p;
};
const circle = (parent, cx, cy, r, style = {}) => {
  const c = M.svg("circle", { cx, cy, r }, parent);
  Object.assign(c.style, style);
  return c;
};
const rect = (parent, x, y, w, h, style = {}) => {
  const r = M.svg("rect", { x, y, width: w, height: h }, parent);
  Object.assign(r.style, style);
  return r;
};
const group = (parent) => M.svg("g", {}, parent);
const poly = (pts) =>
  pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
// a wipe from left to right: a full-frame svg revealed by its clip
const wipe = (tl, el, at, dur, ease = "in-out-cubic") =>
  tl.fromTo(el, { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)" }, at, {
    dur,
    ease,
  });

// the shared world, made by `strip`
let G = null;

function world({ tl, W, H, scene }) {
  const root = M.layer(scene, 0, 0);
  M.set(root, { opacity: 0 });
  const base = svgLayer(root, W, H); // ground, wheat, grid, profiles
  const g = {};

  // the soil grid (under everything else), hidden until `cone`
  g.grid = group(base);
  M.set(g.grid, { opacity: 0 });
  g.cells = SHADE.map((row, r) =>
    row.map((b, c) => {
      const peak = b < 20;
      const cell = rect(g.grid, colX(c) + 1, dy(r * 10) + 1, CW - 2, ROW - 2, {
        fill: peak ? GOLD : INK,
        fillOpacity: String(peak ? 1 : 0.05 + 0.42 * darkness(b)),
        stroke: "none",
      });
      M.set(cell, { opacity: 0, transformOrigin: "50% 50%" });
      return cell;
    }),
  );
  g.gridLines = group(g.grid);
  M.set(g.gridLines, { opacity: 0 });
  for (let c = 0; c <= 6; c++) {
    if (c === 1) continue;
    const x = c === 0 ? colX(0) : colX(c);
    path(g.gridLines, `M${x} ${GY} L${x} ${dy(60)}`, { stroke: HAIR, strokeWidth: "2" });
  }
  path(g.gridLines, `M${colX(0) + CW} ${GY} L${colX(0) + CW} ${dy(60)}`, {
    stroke: HAIR,
    strokeWidth: "2",
  });
  path(g.gridLines, `M${colX(1)} ${GY} L${colX(1)} ${dy(60)}`, { stroke: HAIR, strokeWidth: "2" });
  for (let r = 1; r <= 6; r++) {
    path(g.gridLines, `M${colX(0)} ${dy(r * 10)} L${colX(0) + CW} ${dy(r * 10)}`, {
      stroke: HAIR,
      strokeWidth: "2",
    });
    path(g.gridLines, `M${colX(1)} ${dy(r * 10)} L${XEND} ${dy(r * 10)}`, {
      stroke: HAIR,
      strokeWidth: "2",
    });
  }
  g.depth = [0, 1, 2, 3, 4, 5].map((r) =>
    label(root, `${r * 10}–${r * 10 + 10} cm`, {
      x: AXIS_X - 12,
      y: dy(r * 10) + 12,
      align: "right",
      w: 240,
      color: MUTED,
    }),
  );
  g.depthGold = label(root, "30–40 cm", {
    x: AXIS_X - 12,
    y: dy(30) + 12,
    align: "right",
    w: 240,
    color: GOLD,
    weight: 500,
  });

  // the trench and its pipe (illustrative), hidden until `strip` names them
  g.trench = group(base);
  M.set(g.trench, { opacity: 0 });
  const tx = colC(3);
  path(
    g.trench,
    `M${tx - 92} ${GY} L${tx - 70} ${GY + 330} L${tx + 70} ${GY + 330} L${tx + 92} ${GY}`,
    {
      stroke: MUTED,
      strokeWidth: "2.5",
      strokeDasharray: "12 10",
    },
  );
  g.pipe = layerSvg(root, W, H);
  circle(g.pipe.svg, tx, GY + 280, 40, { fill: GROUND_C, stroke: INK, strokeWidth: "4" });
  circle(g.pipe.svg, tx, GY + 280, 30, { fill: "none", stroke: INK, strokeWidth: "2" });

  // the ground line, broken between the control and the easement
  g.ground = [
    path(base, `M${colX(0) - 14} ${GY} L${colX(0) + CW + 14} ${GY}`, { strokeWidth: "4" }),
    path(base, `M${colX(1) - 14} ${GY} L${XEND + 30} ${GY}`, { strokeWidth: "4" }),
  ];
  M.prepDraw(g.ground, 2);
  g.breakMarks = group(base);
  M.set(g.breakMarks, { opacity: 0 });
  const bx = colX(0) + CW + GAP / 2;
  path(
    g.breakMarks,
    `M${bx - 16} ${GY + 16} L${bx - 4} ${GY - 16} M${bx + 4} ${GY + 16} L${bx + 16} ${GY - 16}`,
    { strokeWidth: "3" },
  );

  // wheat (illustrative): one group per column, grown from the ground
  g.wheat = COLS.map((_, c) => {
    const gw = group(base);
    M.set(gw, { opacity: 0, transformOrigin: "50% 100%", scaleY: 0.05 });
    for (let k = 0; k < 7; k++) {
      const x = colX(c) + 22 + k * ((CW - 44) / 6) + (M.hash(c * 31 + k) - 0.5) * 10;
      const h = 150 + M.hash(c * 17 + k * 3) * 40;
      const lean = (M.hash(c * 7 + k * 11) - 0.5) * 14;
      path(gw, `M${x} ${GY} Q${x + lean * 0.3} ${GY - h * 0.6} ${x + lean} ${GY - h}`, {
        strokeWidth: "2.5",
      });
      const ex = x + lean;
      const ey = GY - h - 22;
      path(
        gw,
        `M${ex} ${ey - 24} C${ex + 11} ${ey - 10} ${ex + 11} ${ey + 14} ${ex} ${ey + 24} C${ex - 11} ${ey + 14} ${ex - 11} ${ey - 10} ${ex} ${ey - 24} Z`,
        {
          strokeWidth: "2.5",
        },
      );
      path(gw, `M${ex} ${ey - 24} L${ex + lean * 0.2} ${ey - 46}`, { strokeWidth: "1.5" });
    }
    return gw;
  });

  // column dividers above the ground (the easement's positions)
  g.dividers = [1, 2, 3, 4, 5, 6].map((c) =>
    path(base, `M${colX(c)} ${GY - 400} L${colX(c)} ${GY}`, { stroke: HAIR, strokeWidth: "2" }),
  );
  M.prepDraw(g.dividers);

  // headers: the poster's own names for the positions
  g.heads = COLS.map((s, c) => label(root, s, { x: colC(c), y: 14, align: "center", w: CW }));
  g.headsGold = [3, 5].map((c) =>
    label(root, COLS[c], { x: colC(c), y: 14, align: "center", w: CW, color: GOLD, weight: 500 }),
  );
  g.out = label(root, "40 m out", {
    x: colC(0),
    y: 56,
    align: "center",
    w: CW,
    size: 30,
    color: MUTED,
  });

  // the truck on the lane, end-on (illustrative)
  g.truck = M.layer(root, 0, 0);
  M.set(g.truck, { opacity: 0 });
  const ts = svgLayer(g.truck, W, H);
  const tcx = colC(5);
  // a tip truck in side view: tray, cab, chassis, three wheels
  rect(ts, tcx - 108, GY - 118, 136, 74, { fill: GROUND_C, stroke: INK, strokeWidth: "3" });
  path(ts, `M${tcx + 36} ${GY - 44} L${tcx + 36} ${GY - 112} L${tcx + 82} ${GY - 112} L${tcx + 106} ${GY - 78} L${tcx + 106} ${GY - 44} Z`, {
    fill: GROUND_C,
    strokeWidth: "3",
  });
  path(ts, `M${tcx + 46} ${GY - 78} L${tcx + 46} ${GY - 102} L${tcx + 78} ${GY - 102} L${tcx + 94} ${GY - 78} Z`, { strokeWidth: "2" });
  rect(ts, tcx - 112, GY - 46, 220, 10, { fill: INK });
  for (const wx of [tcx - 78, tcx - 30, tcx + 72]) {
    circle(ts, wx, GY - 22, 22, { fill: INK });
    circle(ts, wx, GY - 22, 8, { fill: GROUND_C });
  }

  // the yield axis and the control's reference
  g.axis = group(base);
  M.set(g.axis, { opacity: 0 });
  path(g.axis, `M${AXIS_X} ${Y100 - 14} L${AXIS_X} ${Y60 + 8}`, { strokeWidth: "2.5" });
  g.ticks = [60, 70, 80, 90, 100].map((v) => {
    path(g.axis, `M${AXIS_X - 12} ${yv(v)} L${AXIS_X} ${yv(v)}`, { strokeWidth: "2.5" });
    return label(root, `${v}%`, {
      x: AXIS_X - 20,
      y: yv(v) - 20,
      align: "right",
      w: 160,
      color: MUTED,
    });
  });
  g.yTitle = label(root, "Yield", { x: AXIS_X - 20, y: 56, align: "right", w: 200, color: MUTED });
  g.ref = group(base);
  M.set(g.ref, { opacity: 0 });
  path(g.ref, `M${colX(1)} ${yv(100)} L${XEND} ${yv(100)}`, { stroke: HAIR, strokeWidth: "2.5" });
  circle(g.ref, colC(0), yv(100), 11, { fill: INK });

  // the guesses: dashed, faint, each its own wiped layer
  g.guesses = GUESSES.map((gs) => {
    const l = M.layer(root, 0, 0);
    Object.assign(l.style, { width: `${W}px`, height: `${H}px` });
    const s = svgLayer(l, W, H);
    const pts = gs.vals.map((v, k) => [colC(k + 2), yv(v)]);
    path(s, poly([[colX(2) + 10, pts[0][1]], ...pts, [XEND - 10, pts[3][1]]]), {
      stroke: MUTED,
      strokeWidth: "3.5",
      strokeDasharray: "14 12",
    });
    M.set(l, { opacity: 0 });
    return l;
  });
  g.guessLabels = [
    label(root, GUESSES[0].text, {
      x: colC(3),
      y: yv(75) + 20,
      align: "center",
      w: 600,
      color: MUTED,
    }),
    label(root, GUESSES[1].text, { x: colX(2) + 12, y: yv(99) - 50, w: 500, color: MUTED }),
    label(root, GUESSES[2].text, {
      x: XEND - 12,
      y: yv(90) + 14,
      align: "right",
      w: 640,
      color: MUTED,
    }),
  ];

  // the quadrats (illustrative): three frames on the ground in each sampled column
  g.quads = [0, 2, 3, 4, 5].map((c) => {
    const q = group(base);
    for (let k = 0; k < 3; k++) {
      const x = colC(c) - 66 + k * 46;
      rect(q, x, GY - 30, 30, 30, { fill: "none", stroke: INK, strokeWidth: "2.5" });
    }
    M.set(q, { opacity: 0 });
    return q;
  });

  g.seasons = [1, 2, 3, 4, 5].map((n) =>
    label(root, `Season ${n}`, { x: AXIS_X - 12, y: GY + 60, align: "right", w: 260, size: 34, weight: 500, color: TEXT }),
  );
  g.quadLabel = label(root, "1 m² quadrats", { x: AXIS_X - 12, y: GY + 14, align: "right", w: 260, size: 32, color: MUTED });

  // season 1, in ink
  g.s1 = group(base);
  M.set(g.s1, { opacity: 0 });
  const p1 = [2, 3, 4, 5].map((c) => [colC(c), yv(S1[c])]);
  g.s1Line = path(g.s1, poly(p1), { strokeWidth: "3" });
  M.prepDraw([g.s1Line]);
  g.s1Dots = [2, 3, 4, 5].map((c) => {
    const d = circle(base, colC(c), yv(S1[c]), 10, { fill: INK });
    M.set(d, { opacity: 0 });
    return d;
  });
  g.s1Labels = [2, 3, 4, 5].map((c) =>
    label(root, `${S1[c]}%`, {
      x: colC(c),
      y: yv(S1[c]) + 16,
      align: "center",
      w: 200,
      color: TEXT,
    }),
  );
  g.s1Tag = label(root, "Season 1", {
    x: colX(2) - 18,
    y: yv(S1[2]) - 20,
    align: "right",
    w: 240,
    color: TEXT,
  });

  // season 5, in gold: dots, segments and labels positioned by `recover`
  g.gold = group(base);
  g.goldSegs = [0, 1, 2].map(() => {
    const p = M.svg("line", {}, g.gold);
    Object.assign(p.style, { stroke: GOLD, strokeWidth: "5", strokeLinecap: "round" });
    return p;
  });
  g.goldDots = [2, 3, 4, 5].map(() => circle(g.gold, 0, 0, 13, { fill: GOLD }));
  g.goldLabels = [2, 3, 4, 5].map((c) =>
    label(root, `${S5[c]}%`, {
      x: colC(c),
      y: yv(S5[c]) - 70,
      align: "center",
      w: 200,
      size: 44,
      weight: 500,
      color: GOLD,
    }),
  );
  g.trenchNote = label(root, "by season 3", {
    x: colC(3),
    y: yv(97) + 20,
    align: "center",
    w: 300,
    size: 30,
    color: MUTED,
  });
  g.s5Tag = label(root, "Season 5", {
    x: colX(2) - 18,
    y: yv(S5[2]) - 20,
    align: "right",
    w: 240,
    color: GOLD,
    weight: 500,
  });
  g.ring = circle(base, colC(5), yv(81), 22, { fill: "none", stroke: GOLD, strokeWidth: "3" });
  M.set(g.ring, { opacity: 0, transformOrigin: "50% 50%" });

  // the cone (illustrative), moved between columns
  g.probe = M.layer(root, 0, 0);
  M.set(g.probe, { opacity: 0 });
  const ps = svgLayer(g.probe, 60, 300);
  ps.setAttribute("viewBox", "-30 -280 60 300");
  ps.style.left = "-30px";
  ps.style.top = "-280px";
  path(ps, "M0 -270 L0 -14", { strokeWidth: "5" });
  path(ps, "M-22 -270 L22 -270", { strokeWidth: "6" });
  const tip = M.svg("path", { d: "M-10 -16 L10 -16 L0 6 Z" }, ps);
  Object.assign(tip.style, { fill: INK });
  g.peakLabel = label(root, "3.1 MPa", {
    x: colC(5),
    y: dy(30) + 11,
    align: "center",
    w: CW,
    size: 36,
    weight: 500,
    color: GROUND_C,
  });
  g.paleLabel = label(root, "0.8 MPa", {
    x: colC(3),
    y: dy(0) + 12,
    align: "center",
    w: CW,
    size: 32,
    color: MUTED,
  });

  // the rip: a tine swept across the easement, leaving its depth dashed
  g.rowBox = group(base);
  M.set(g.rowBox, { opacity: 0 });
  rect(g.rowBox, colX(0), dy(30), CW, ROW, { fill: "none", stroke: INK, strokeWidth: "3" });
  rect(g.rowBox, colX(1), dy(30), XEND - colX(1), ROW, {
    fill: "none",
    stroke: INK,
    strokeWidth: "3",
  });
  g.bulk = [
    label(root, "1.44 Mg m⁻³", {
      x: colC(0),
      y: dy(30) + 12,
      align: "center",
      w: CW,
      size: 34,
      weight: 500,
      color: TEXT,
    }),
    label(root, "1.62 Mg m⁻³", {
      x: colC(5),
      y: dy(30) + 12,
      align: "center",
      w: CW,
      size: 34,
      weight: 500,
      color: GROUND_C,
    }),
  ];
  g.ripLine = M.layer(root, 0, 0);
  Object.assign(g.ripLine.style, { width: `${W}px`, height: `${H}px` });
  const rs = svgLayer(g.ripLine, W, H);
  path(rs, `M${colX(1)} ${dy(25)} L${XEND} ${dy(25)}`, {
    stroke: TEXT,
    strokeWidth: "4",
    strokeDasharray: "16 10",
    strokeLinecap: "butt",
  });
  M.set(g.ripLine, { opacity: 0 });
  g.ripLabel = label(root, "Rip, 25 cm", {
    x: colX(1) + 10,
    y: dy(25) - 52,
    size: 34,
    weight: 500,
    bg: true,
  });
  g.tine = M.layer(root, 0, 0);
  M.set(g.tine, { opacity: 0 });
  const tn = svgLayer(g.tine, 80, 400);
  tn.setAttribute("viewBox", "-40 -360 80 400");
  tn.style.left = "-40px";
  tn.style.top = "-360px";
  path(tn, "M0 -350 L0 -20 Q0 0 22 0 L34 0", { strokeWidth: "7" });

  // the link from the lane's buried layer to its yield
  g.linkLine = path(base, `M${colC(5)} ${dy(30)} L${colC(5)} ${yv(81) + 16}`, {
    stroke: GOLD,
    strokeWidth: "4",
  });
  M.prepDraw([g.linkLine]);
  g.r = label(root, "r = −0.83", {
    x: colC(5) - 40,
    y: yv(81) + 70,
    align: "right",
    w: 500,
    size: 60,
    weight: 300,
    color: GOLD,
  });
  g.rNote = label(root, "yield against resistance at 30–40 cm", {
    x: colC(5) - 40,
    y: yv(81) + 146,
    align: "right",
    w: 900,
    size: 32,
    color: MUTED,
  });


  // the nine metres
  const dimL = layerSvg(root, W, H);
  g.dim = dimL.el;
  const dimS = dimL.svg;
  const dyy = GY + 31;
  path(dimS, `M${colC(3)} ${dyy} L${colC(5)} ${dyy}`, { stroke: GOLD, strokeWidth: "4" });
  path(
    dimS,
    `M${colC(3)} ${dyy - 20} L${colC(3)} ${dyy + 20} M${colC(5)} ${dyy - 20} L${colC(5)} ${dyy + 20}`,
    { stroke: GOLD, strokeWidth: "4" },
  );
  path(
    dimS,
    `M${colC(3) + 22} ${dyy - 12} L${colC(3)} ${dyy} L${colC(3) + 22} ${dyy + 12} M${colC(5) - 22} ${dyy - 12} L${colC(5)} ${dyy} L${colC(5) - 22} ${dyy + 12}`,
    {
      stroke: GOLD,
      strokeWidth: "4",
    },
  );
  g.nine = label(root, "9 m", {
    x: colC(4),
    y: dyy + 44,
    align: "center",
    w: 300,
    size: 76,
    weight: 300,
    color: GOLD,
    bg: true,
  });

  return { root, ...g };
}

// a full-frame svg in its own layer, for things that fade on their own
function layerSvg(parent, W, H) {
  const l = M.layer(parent, 0, 0);
  Object.assign(l.style, { width: `${W}px`, height: `${H}px` });
  M.set(l, { opacity: 0 });
  return { el: l, svg: svgLayer(l, W, H) };
}

// ======================================================================= strip
export function strip({ b, t0, tl, T, W, H, scene, cue }) {
  G = world({ tl, W, H, scene });
  tl.set(G.root, { opacity: 1 }, t0);
  M.drawOn(tl, G.ground, t0 + 0.05, 0.9, 0.15);
  fadeIn(tl, G.breakMarks, t0 + 0.6, 0.4);
  // the paddock: wheat in every column
  G.wheat.forEach((gw, c) => {
    tl.to(gw, { opacity: 1 }, t0 + 0.3 + c * 0.08, { dur: 0.3 });
    tl.to(gw, { scaleY: 1 }, t0 + 0.3 + c * 0.08, { dur: 0.9, ease: "out-cubic" });
  });
  M.appear(tl, [G.heads[0], G.out], t0 + 0.7, { y: 12 });
  // the soil below, its columns and depths not yet measured
  tl.set(G.grid, { opacity: 1 }, t0 + 0.8);
  tl.to(G.gridLines, { opacity: 0.45 }, t0 + 0.8, { dur: 0.8 });

  // the easement's positions, on their words: its wheat cut to stubble
  const tSpoil = cue(b.spoil) - 0.15;
  M.drawOn(tl, G.dividers, tSpoil, 0.6, 0.05);
  for (let c = 1; c < 6; c++)
    tl.to(G.wheat[c], { scaleY: 0.12 }, tSpoil + 0.1 + c * 0.05, {
      dur: 0.6,
      ease: "in-out-cubic",
    });
  M.appear(tl, [G.heads[1], G.heads[2]], tSpoil + 0.1, { y: 12, stagger: 0.25 });
  const tTrench = cue(b.trench) - 0.1;
  M.appear(tl, G.heads[3], tTrench, { y: 12 });
  fadeIn(tl, G.trench, tTrench, 0.5);
  tl.fromTo(G.pipe.el, { opacity: 0, y: -60 }, { opacity: 1, y: 0 }, tTrench + 0.2, {
    dur: 0.7,
    ease: "out-cubic",
  });
  M.appear(tl, G.heads[4], cue(b.working) - 0.1, { y: 12 });
  const tTraffic = cue(b.traffic) - 0.1;
  M.appear(tl, G.heads[5], tTraffic, { y: 12 });
  tl.fromTo(G.truck, { opacity: 0, x: 160 }, { opacity: 1, x: 0 }, tTraffic, {
    dur: 0.7,
    ease: "out-cubic",
  });
  return [];
}

// ======================================================================= guess
export function guess({ b, t0, tl, cue }) {
  // the paddock clears for the chart; the truck leaves
  tl.to(G.truck, { opacity: 0, x: 160 }, t0, { dur: 0.6, ease: "in-cubic" });
  tl.to(G.wheat, { opacity: 0 }, t0 + 0.1, { dur: 0.5 });
  fadeIn(tl, G.axis, t0 + 0.4, 0.6);
  fadeIn(tl, [...G.ticks, G.yTitle], t0 + 0.6, 0.5);
  fadeIn(tl, G.ref, t0 + 1.2, 0.5);

  // the three guesses, sketched while the question is asked
  const tq = cue(b.axis);
  G.guesses.forEach((l, k) => {
    const at = tq + 0.2 + k * 0.75;
    tl.set(l, { opacity: 1 }, at);
    wipe(tl, l, at, 0.7);
    M.appear(tl, G.guessLabels[k], at + 0.35, { y: 10 });
  });
  return [];
}

// =================================================================== seasonOne
export function seasonOne({ b, t0, tl, cue }) {
  const tCut = cue(b.cut);
  G.quads.forEach((q, k) => M.appear(tl, q, tCut + k * 0.12, { y: -14, dur: 0.4 }));
  M.appear(tl, G.quadLabel, tCut + 0.5, { y: 8 });
  // cut again every season, five seasons running
  const tEvery = cue(b.every);
  G.seasons.forEach((el, k) => {
    const at = tEvery + k * 0.45;
    tl.set(el, { opacity: 1 }, at);
    if (k < 4) tl.set(el, { opacity: 0 }, at + 0.45);
    tl.to(G.quads, { opacity: 0.25 }, at, { dur: 0.12, ease: "out-quad" });
    tl.to(G.quads, { opacity: 1 }, at + 0.14, { dur: 0.2, ease: "out-quad" });
  });

  // season 1 lands: each yield rises off its quadrats
  const tFirst = cue(b.first);
  fadeOut(tl, G.guessLabels, tFirst - 0.2, 0.5);
  fadeTo(tl, G.guesses, 0.4, tFirst - 0.2, 0.5);
  G.s1Dots.forEach((d, k) => {
    const c = k + 2;
    const at = tFirst + 0.1 + k * 0.3;
    tl.fromTo(d, { opacity: 0, y: GY - 16 - yv(S1[c]) }, { opacity: 1, y: 0 }, at, {
      dur: 0.7,
      ease: "out-cubic",
    });
    M.appear(tl, G.s1Labels[k], at + 0.5, { y: 8, dur: 0.4 });
  });
  tl.set(G.s1, { opacity: 1 }, tFirst + 1.0);
  M.drawOn(tl, [G.s1Line], tFirst + 1.0, 0.9);
  M.appear(tl, G.s1Tag, tFirst + 1.4, { y: 8 });
  fadeOut(tl, G.seasons[4], tFirst - 0.2, 0.4);
  fadeOut(tl, [...G.quads, G.quadLabel], tFirst + 1.6, 0.6);
  return [];
}

// ===================================================================== recover
export function recover({ b, t0, tl, T, cue }) {
  // each position rises from season 1 to its last value on its word
  const at = { 2: cue(b.spoil), 3: cue(b.trench), 4: cue(b.working), 5: cue(b.traffic) };
  const rise = (c, t) => M.ease("in-out-cubic")(M.clamp((t - (at[c] - 0.2)) / 1.0, 0, 1));
  const shown = (c, t) => t >= at[c] - 0.2;
  const landed = (c, t) => M.clamp((t - (at[c] + 0.7)) / 0.35, 0, 1);
  const pos = (c, t) => [colC(c), yv(S1[c] + (S5[c] - S1[c]) * rise(c, t))];
  tl.draw((t) => {
    [2, 3, 4, 5].forEach((c, k) => {
      const [x, y] = pos(c, t);
      const d = G.goldDots[k];
      d.setAttribute("cx", x);
      d.setAttribute("cy", y);
      d.setAttribute("opacity", shown(c, t) ? 1 : 0);
    });
    [0, 1, 2].forEach((k) => {
      const a = k + 2;
      const z = k + 3;
      const [x1, y1] = pos(a, t);
      const [x2, y2] = pos(z, t);
      const s = G.goldSegs[k];
      s.setAttribute("x1", x1);
      s.setAttribute("y1", y1);
      s.setAttribute("x2", x2);
      s.setAttribute("y2", y2);
      s.setAttribute("opacity", Math.min(landed(a, t), landed(z, t)));
    });
  });
  [2, 3, 4, 5].forEach((c, k) => M.appear(tl, G.goldLabels[k], at[c] + 0.75, { y: 10, dur: 0.45 }));
  M.appear(tl, G.trenchNote, at[3] + 1.0, { y: 8, dur: 0.45 });
  // the lowest point lands under the lane, where no guess put it
  const tEnd = at[5] + 1.1;
  M.appear(tl, G.s5Tag, tEnd, { y: 8 });
  fadeTo(tl, G.guesses, 0.8, at[5] + 0.5, 0.5);
  tl.fromTo(G.ring, { opacity: 0, scale: 0.5 }, { opacity: 1, scale: 1 }, tEnd + 0.2, {
    dur: 0.5,
    ease: "out-back",
  });
  M.appear(tl, G.headsGold[1], tEnd + 0.2, { y: 0 });
  tl.to(G.heads[5], { opacity: 0 }, tEnd + 0.2, { dur: 0.3 });
  return [];
}

// ======================================================================== cone
export function cone({ b, t0, tl, cue }) {
  // the chart steps back; the soil opens below the ground
  fadeOut(tl, G.guesses, t0 + 0.5, 0.5);
  fadeOut(tl, [...G.s1Labels, G.s1Tag, G.trenchNote, G.pipe.el, G.trench], t0, 0.5);
  fadeTo(tl, [G.s1, ...G.s1Dots], 0.3, t0, 0.5);
  tl.to(G.headsGold[1], { opacity: 0 }, t0, { dur: 0.4 });
  tl.to(G.heads[5], { opacity: 1 }, t0, { dur: 0.4 });
  fadeOut(tl, G.ring, t0, 0.4);
  tl.to(G.gridLines, { opacity: 1 }, t0 + 0.3, { dur: 0.6 });
  G.depth.forEach((d, r) => M.appear(tl, d, t0 + 0.4 + r * 0.08, { y: 8, dur: 0.4 }));

  // one cone down each column, its cells shading as the tip passes
  const tCone = cue(b.at);
  const tPeak = cue(b.peak);
  const top = GY - 6;
  const bottom = dy(60) - 8;
  const runs = [0, 1, 2, 3, 4].map((c) => ({ c, s: tCone + 0.1 + c * 0.66, dur: 0.5 }));
  runs.push({ c: 5, s: tPeak - 0.75, dur: 1.3 });
  tl.set(G.probe, { opacity: 1 }, runs[0].s - 0.05);
  for (const { c, s, dur } of runs) {
    tl.set(G.probe, { x: colC(c), y: top }, s - 0.04);
    tl.to(G.probe, { y: bottom }, s, { dur, ease: "linear" });
    for (let r = 0; r < 6; r++) {
      const at = s + dur * ((r * ROW + 6) / (bottom - top));
      tl.to(G.cells[r][c], { opacity: 1 }, at, { dur: 0.15, ease: "out-quad" });
    }
    if (c !== 5) tl.to(G.probe, { y: top }, s + dur + 0.02, { dur: 0.1, ease: "in-quad" });
  }
  const last = runs[5];
  tl.to(G.probe, { opacity: 0 }, last.s + last.dur + 0.2, { dur: 0.4 });
  M.appear(tl, G.paleLabel, runs[3].s + 0.4, { y: 6, dur: 0.4 });
  const tGold = last.s + last.dur * ((3 * ROW + 6) / (bottom - top));
  M.appear(tl, G.peakLabel, tGold + 0.3, { y: 6, dur: 0.4 });
  M.appear(tl, G.headsGold[1], tGold + 0.1, { y: 0 });
  tl.to(G.heads[5], { opacity: 0 }, tGold + 0.1, { dur: 0.3 });
  return [];
}

// ========================================================================= rip
export function rip({ b, t0, tl, cue }) {
  // the peak's depth: thirty to forty, and its density against the control
  const tDepth = cue(b.at);
  fadeOut(tl, G.paleLabel, tDepth - 0.2, 0.3);
  fadeIn(tl, G.rowBox, tDepth, 0.5);
  fadeIn(tl, G.depthGold, tDepth, 0.4);
  fadeOut(tl, G.depth[3], tDepth, 0.3);
  fadeOut(tl, G.peakLabel, tDepth + 0.6, 0.3);
  M.appear(tl, G.bulk, tDepth + 0.9, { y: 8, stagger: 0.4 });

  // the tine sweeps the easement at 25 cm and leaves its depth dashed
  const tRip = cue(b.rip);
  const sweep = 2.4;
  tl.set(G.tine, { x: colX(1), y: dy(25) }, tRip - 0.4);
  fadeIn(tl, G.tine, tRip - 0.35, 0.3);
  tl.to(G.tine, { x: XEND }, tRip, { dur: sweep, ease: "in-out-quad" });
  tl.set(G.ripLine, { opacity: 1 }, tRip);
  wipe(tl, G.ripLine, tRip, sweep, "in-out-quad");
  fadeOut(tl, G.tine, tRip + sweep, 0.3);
  M.appear(tl, G.ripLabel, cue(b.reached) - 0.1, { y: 8 });
  return [];
}

// ======================================================================== link
export function link({ t0, t1, tl }) {
  // the buried layer and the lane's yield, joined
  fadeTo(tl, G.bulk[0], 0.35, t0 + 0.1, 0.4);
  M.drawOn(tl, [G.linkLine], t0 + 0.25, 0.7);
  tl.fromTo(G.ring, { opacity: 0, scale: 0.5 }, { opacity: 1, scale: 1 }, t0 + 0.8, {
    dur: 0.5,
    ease: "out-back",
  });
  M.appear(tl, G.r, t0 + 1.0, { y: 10 });
  M.appear(tl, G.rNote, t0 + 1.4, { y: 8 });
  // reset for `nine` while the quote holds the frame
  const quiet = t1 + 1.0;
  tl.set(
    [
      G.r,
      G.rNote,
      G.bulk[0],
      G.bulk[1],
      G.ripLabel,
      G.rowBox,
      G.depthGold,
      G.s1,
      ...G.s1Dots,
      G.ring,
    ],
    { opacity: 0 },
    quiet,
  );
  tl.set(G.depth[3], { opacity: 1 }, quiet);
  tl.set(G.ripLine, { opacity: 0.35 }, quiet);
  tl.set(G.gridLines, { opacity: 0.5 }, quiet);
  G.cells.forEach((row, r) =>
    row.forEach((cell, c) => {
      if (!(r === 3 && c === 5)) tl.set(cell, { opacity: 0.4 }, quiet);
    }),
  );
  tl.set(G.linkLine, { opacity: 0 }, quiet);
  return [G.root];
}

// ======================================================================== nine
export function nine({ b, t0, tl, cue }) {
  tl.to(G.root, { opacity: 1 }, t0, { dur: 0.6, ease: "out-cubic" });
  // the trench: its wheat standing again
  tl.to(G.wheat[3], { opacity: 1 }, t0 + 0.3, { dur: 0.3 });
  tl.to(G.wheat[3], { scaleY: 1 }, t0 + 0.3, { dur: 1.0, ease: "out-cubic" });
  M.appear(tl, G.headsGold[0], t0 + 0.5, { y: 0 });
  tl.to(G.heads[3], { opacity: 0 }, t0 + 0.5, { dur: 0.3 });
  // nine metres from it, the lane
  const tNine = cue(b.nine) - 0.1;
  tl.set(G.dim, { opacity: 1 }, tNine);
  tl.fromTo(G.dim, { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)" }, tNine, {
    dur: 0.8,
    ease: "in-out-cubic",
  });
  M.appear(tl, G.nine, tNine + 0.4, { y: 10 });
  const tLane = cue(b.lane);
  tl.fromTo(G.ring, { opacity: 0, scale: 0.5 }, { opacity: 1, scale: 1 }, tLane, {
    dur: 0.5,
    ease: "out-back",
  });
  tl.to(G.cells[3][5], { scale: 1.06 }, tLane, { dur: 0.3, ease: "out-quad" });
  tl.to(G.cells[3][5], { scale: 1 }, tLane + 0.3, { dur: 0.4, ease: "in-out-quad" });
  return [G.root];
}
