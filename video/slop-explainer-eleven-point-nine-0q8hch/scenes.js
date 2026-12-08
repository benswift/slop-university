// The scenes of "Eleven Point Nine Points, Traced to the Roadside": one long
// drawing, travelled right to left and then, fast, back again. Five stations
// stand on one ruled line of provenance: the published figure on its results
// sheet, the chart it was read off, the site-week printout behind the chart,
// the score card behind each cell, and the lane closure with its camera rig
// behind the card. `figure` builds the world and the line; every later scene
// builds its own station on it and moves the frame; `back` hands the world to
// the engine to clear.
//
// Every number, label and proportion is the paper's
// (slop-paper-whether-a-zipper-merge-x7p1ah). The two series are read from its
// Figure 1, the six sites from its Figure 2. The cars, the cells' marks and
// the one merge beside the score card are schematic.

import * as M from "./kit/motion/motion.js";
import { text, figure as fmt } from "./kit/beats.js";

const INK = "var(--video-text)";
const INK2 = "var(--video-text-2)";
const GOLD = "var(--video-accent)";
const BRONZE = "var(--video-accent-2)";
const GROUND = "var(--video-ground)";
const MUTED = "var(--muted)";
const HAIR = "var(--hairline)";
const RULE = "var(--rule)";

const GAP = 240; // between stations
const TY = 400; // the height the line runs at
const ROAD = 0;
const CARD = 1;
const SHEET = 2;
const CHART = 3;
const FIGURE = 4;

// ------------------------------------------------------------- the paper's
// Mean Merge Legitimacy Score by trial week, weeks 1 to 8 (Figure 1)
const T1 = [52.1, 55.8, 58.9, 61.2, 62.8, 64.0, 64.9, 65.6];
const T2 = [51.0, 51.6, 50.8, 52.1, 51.3, 52.9, 51.6, 52.6];
// the six shrouded sites at week 12 and week 15 (Figure 2), in its order
const SHROUDED = [
  ["Site 5", 69.0, 58.4],
  ["Site 3", 67.8, 57.0],
  ["Site 1", 68.4, 55.9],
  ["Site 6", 66.2, 54.6],
  ["Site 2", 65.1, 53.2],
  ["Site 4", 64.5, 52.1],
];
// the score's four terms and their weights
const TERMS = [
  ["o", "lane occupancy to the taper", 0.35],
  ["e", "early-merge penalty", 0.3],
  ["d", "indicator use", 0.15],
  ["g", "gap fit", 0.2],
];
const MERGES = 238406;

export async function load() {
  await document.fonts.load('italic 400 32px "Public Sans"');
  return {};
}

// ---------------------------------------------------------------- helpers
const px = (n) => `${n}px`;
const f1 = (v) => String(Math.round(v * 10) / 10);
const hid = (el) => M.set(el, { opacity: 0 });
const on = (tl, els, t, dur = 0.4) => tl.to(els, { opacity: 1 }, t, { dur, ease: "out-quad" });
const off = (tl, els, t, dur = 0.35) => tl.to(els, { opacity: 0 }, t, { dur, ease: "in-quad" });

// a label in the house type at (x, y); `align` anchors it there
function lab(parent, s, x, y, o = {}) {
  const {
    size = 34,
    weight = 400,
    color = INK,
    align = "left",
    w = null,
    italic = false,
    track = 0,
    upper = false,
    lh = 1.2,
    show = false,
    html = false,
  } = o;
  const d = text(parent, "", html ? "" : s, {
    fontSize: px(size),
    fontWeight: weight,
    color,
    lineHeight: lh,
    whiteSpace: w ? "normal" : "nowrap",
    fontVariantNumeric: "tabular-nums",
    ...(italic ? { fontStyle: "italic" } : {}),
    ...(track ? { letterSpacing: `${track}em` } : {}),
    ...(upper ? { textTransform: "uppercase" } : {}),
    ...(w ? { width: px(w), textAlign: align } : {}),
  });
  if (html) d.innerHTML = s;
  let ax = x;
  if (!w && align !== "left") ax = align === "right" ? x - d.offsetWidth : x - d.offsetWidth / 2;
  M.set(d, { x: ax, y });
  if (!show) hid(d);
  return d;
}

// a flat sheet: ground fill, an ink edge
function box(parent, x, y, w, h, { border = 3, radius = 0, color = RULE, bg = GROUND } = {}) {
  const d = M.layer(parent, x, y);
  Object.assign(d.style, {
    width: px(w),
    height: px(h),
    background: bg,
    borderRadius: px(radius),
    boxShadow: border ? `inset 0 0 0 ${border}px ${color}` : "none",
  });
  return d;
}

function svgIn(parent, w, h) {
  const s = M.svg("svg", { width: w, height: h, viewBox: `0 0 ${w} ${h}` }, parent);
  Object.assign(s.style, { position: "absolute", left: "0", top: "0", overflow: "visible" });
  return s;
}

function pth(svg, d, { w = 3.5, color = INK, fill = "none", dash = null, cap = "round" } = {}) {
  const p = M.svg("path", { d, fill: "none" }, svg);
  Object.assign(p.style, {
    stroke: color,
    strokeWidth: px(w),
    strokeLinecap: cap,
    strokeLinejoin: "round",
    fill,
  });
  if (dash) p.style.strokeDasharray = dash;
  return p;
}
function dot(svg, cx, cy, r, { fill = INK, stroke = "none", w = 0 } = {}) {
  const c = M.svg("circle", { cx, cy, r }, svg);
  Object.assign(c.style, { fill, stroke, strokeWidth: px(w) });
  return c;
}
// a stroke that draws on
const pen = (svg, d, o) => M.prepDraw([pth(svg, d, o)])[0];
const draw = (tl, p, t, dur = 0.5, ease = "in-out-quad") =>
  tl.to(p, { strokeDashoffset: 0 }, t, { dur, ease });
// a mark that pops in about its own centre
function popper(el) {
  M.set(el, { opacity: 0, scale: 0.4, transformOrigin: "50% 50%" });
  return el;
}
const pop = (tl, el, t, dur = 0.3) =>
  tl.to(el, { opacity: 1, scale: 1 }, t, { dur, ease: "out-back(1.4)" });

// a car in plan, nose to the right
function carEl(parent, w, h) {
  const c = M.el("div", { class: "layer" }, parent);
  Object.assign(c.style, {
    width: px(w),
    height: px(h),
    background: GROUND,
    boxShadow: `inset 0 0 0 3px ${INK}`,
    borderRadius: px(Math.round(h * 0.26)),
  });
  for (const [l, ww] of [
    [0.6, 0.15],
    [0.14, 0.09],
  ]) {
    const g = M.el("div", {}, c);
    Object.assign(g.style, {
      position: "absolute",
      left: px(w * l),
      top: px(h * 0.17),
      width: px(w * ww),
      height: px(h * 0.66),
      boxShadow: `inset 0 0 0 2.5px ${INK}`,
      borderRadius: px(4),
    });
  }
  return c;
}

// a researcher's staff card, up from the foot of the frame while they speak
function staff({ A, img, tl }, parent, id, x, y, tIn, tOut) {
  const p = A.people[id] ?? { name: id, title: "" };
  const el = box(parent, x, y, 860, 150);
  const face = img({ headshot: id });
  Object.assign(face.style, {
    position: "absolute",
    left: "16px",
    top: "16px",
    width: "118px",
    height: "118px",
    objectFit: "cover",
    boxShadow: `0 0 0 1.5px ${RULE}`,
  });
  el.appendChild(face);
  lab(el, p.name, 156, 14, { size: 38, weight: 500, show: true });
  lab(el, p.title, 156, 64, { size: 30, color: INK2, w: 686, lh: 1.22, show: true });
  hid(el);
  M.appear(tl, el, tIn, { dur: 0.5, y: 30 });
  M.vanish(tl, el, tOut, { dur: 0.35, y: 20 });
  return el;
}

// ---------------------------------------------------------------- the world
let X = null;

function world(ctx) {
  if (X) return X;
  const { tl, W, H, scene } = ctx;
  const PITCH = W + GAP;
  const o = (k) => k * PITCH;
  const el = M.layer(scene, 0, 0);
  M.set(el, { opacity: 0, x: -(o(FIGURE) + 450) });

  // the line of provenance, each stretch drawn from its downstream end
  const line = svgIn(el, 5 * PITCH, H);
  const runs = {
    3: [[o(4) + 960, o(3) + 1760, TY]],
    2: [[o(3) + 200, o(2) + 1850, TY]],
    1: [[o(2) + 230, o(1) + 1860, TY]],
    0: [
      [o(1) + 1060, o(1) + 40, 690],
      [o(1) + 40, o(0) + 1584, TY],
    ],
  };
  const paths = {
    3: `M${o(4) + 960} ${TY} L${o(3) + 1760} ${TY}`,
    2: `M${o(3) + 200} ${TY} L${o(2) + 1850} ${TY}`,
    1: `M${o(2) + 230} ${TY} L${o(1) + 1860} ${TY}`,
    0: `M${o(1) + 1100} ${TY} L${o(1) + 1060} ${TY} L${o(1) + 1060} 690 L${o(1) + 40} 690 L${o(1) + 40} ${TY} L${o(0) + 1584} ${TY}`,
  };
  const thread = {};
  const chev = {};
  for (const k of [3, 2, 1, 0]) {
    thread[k] = pen(line, paths[k], { w: 3.5, color: RULE });
    // chevrons point downstream, towards the figure
    let d = "";
    for (const [xa, xb, y] of runs[k])
      for (let x = xa - 110; x > xb + 60; x -= 190)
        d += `M${x - 9} ${y - 11} L${x + 5} ${y} L${x - 9} ${y + 11} `;
    chev[k] = hid(pth(line, d, { w: 3, color: RULE }));
  }
  const st = [0, 1, 2, 3, 4].map((k) => M.layer(el, o(k), 0));
  const cam = (t, x, dur = 1.15, ease = "in-out-cubic") => tl.to(el, { x: -x }, t, { dur, ease });
  const trace = (k, t, dur = 1.0) => {
    draw(tl, thread[k], t, dur, "in-out-quad");
    on(tl, chev[k], t + dur * 0.6, 0.4);
  };
  X = { el, st, o, PITCH, cam, trace };
  return X;
}

// ------------------------------------------------------- 4: the figure
export function figure(ctx) {
  const { t0, tl, cue, b } = ctx;
  X = null;
  const Wd = world(ctx);
  const s = Wd.st[FIGURE];
  const SX = 960;
  const SY = 50;
  const SW = 900;
  const SH = 700;
  const sheet = box(s, SX, SY, SW, SH);
  const sv = svgIn(sheet, SW, SH);
  pth(sv, `M40 100 L${SW - 40} 100`, { w: 2, color: RULE });
  pth(sv, `M40 540 L${SW - 40} 540`, { w: 2, color: RULE });
  lab(sheet, "Difference-in-differences estimate", 0, 42, {
    size: 30,
    weight: 600,
    track: 0.08,
    upper: true,
    w: SW,
    align: "center",
    show: true,
  });
  const num = lab(sheet, "+11.9", 0, 132, { size: 270, weight: 300, w: SW, align: "center", lh: 1 });
  M.set(num, { transformOrigin: "50% 55%" });
  const pts = lab(sheet, "points", 0, 410, { size: 64, weight: 300, w: SW, align: "center" });
  const l1 = lab(sheet, "Merge Legitimacy Score", 0, 562, {
    size: 40,
    weight: 500,
    w: SW,
    align: "center",
  });
  const l2 = lab(sheet, "tranche 1 against tranche 2, weeks 1 to 8", 0, 622, {
    size: 30,
    color: MUTED,
    w: SW,
    align: "center",
  });
  // where the line leaves the sheet
  const node = popper(dot(svgIn(s, 10, 10), SX, TY, 10, { fill: GROUND, stroke: INK, w: 3.5 }));

  hid(sheet);
  on(tl, Wd.el, t0 + 0.05, 0.3);
  M.appear(tl, sheet, t0 + 0.1, { dur: 0.6, y: 36 });
  const tNum = cue(b.cues.one);
  on(tl, num, tNum, 0.5);
  on(tl, pts, tNum + 0.25, 0.4);
  on(tl, l1, cue(b.cues.score), 0.4);
  on(tl, l2, cue(b.cues.score) + 0.7, 0.4);
  tl.to(num, { scale: 1.04 }, cue(b.cues.number), { dur: 0.28, ease: "out-quad", yoyo: true });
  const tLine = cue(b.cues.number) + 0.75;
  pop(tl, node, tLine - 0.1);
  Wd.trace(3, tLine, 1.1);
  Wd.fig = { sheet, num };
  return [];
}

// --------------------------------------------------------- 3: the chart
export function chart(ctx) {
  const { tl, T, cue, b } = ctx;
  const s = X.st[CHART];
  const tGo = cue(b.cues.travel) - 0.35;
  X.cam(tGo, X.o(CHART));
  const tArr = tGo + 1.15;

  box(s, 200, 30, 1560, 670);
  const sv = svgIn(s, 1920, 890);
  let grid = "";
  for (let x = 240; x < 1760; x += 40) grid += `M${x} 33 L${x} 697 `;
  for (let y = 70; y < 700; y += 40) grid += `M203 ${y} L1757 ${y} `;
  pth(sv, grid, { w: 1.5, color: HAIR, cap: "butt" });
  const yv = (v) => 610 - (v - 46) * (500 / 22);
  const xw = (w) => 600 + (w - 1) * (820 / 7);
  let axes = "M330 96 L330 610 L1500 610 ";
  for (const v of [50, 55, 60, 65]) axes += `M320 ${f1(yv(v))} L330 ${f1(yv(v))} `;
  for (let w = 1; w <= 8; w++) axes += `M${f1(xw(w))} 610 L${f1(xw(w))} 621 `;
  pth(sv, axes, { w: 3.5 });
  for (const v of [50, 55, 60, 65])
    lab(s, String(v), 308, yv(v) - 21, { size: 34, color: MUTED, align: "right", show: true });
  for (let w = 1; w <= 8; w++)
    lab(s, String(w), xw(w), 626, { size: 34, color: MUTED, align: "center", show: true });
  lab(s, "Trial week", 1500, 626, { size: 34, color: MUTED, show: true });
  lab(s, "Mean Merge Legitimacy Score", 330, 44, { size: 34, color: MUTED, show: true });

  const P1 = T1.map((v, i) => [xw(i + 1), yv(v)]);
  const P2 = T2.map((v, i) => [xw(i + 1), yv(v)]);
  const D = (pts) => pts.map(([x, y], i) => `${i ? "L" : "M"}${f1(x)} ${f1(y)}`).join(" ");
  const gap = hid(
    pth(sv, `${D(P1)} ${[...P2].reverse().map(([x, y]) => `L${f1(x)} ${f1(y)}`).join(" ")} Z`, {
      w: 0,
      color: "none",
      fill: HAIR,
    }),
  );
  // tranche 2 is dashed, so it is wiped on; tranche 1 is drawn on
  const wipe = M.layer(s, 580, 0);
  Object.assign(wipe.style, { width: "860px", height: "700px" });
  M.set(wipe, { clipPath: "inset(0 100% 0 0)" });
  const sv2 = svgIn(wipe, 860, 700);
  pth(sv2, D(P2.map(([x, y]) => [x - 580, y])), { w: 4, dash: "13 11", cap: "butt" });
  const l1 = pen(sv, D(P1), { w: 4.5 });
  const d1 = P1.map(([x, y]) => popper(dot(sv, x, y, 10)));
  const d2 = P2.map(([x, y]) => popper(dot(sv, x, y, 9, { fill: GROUND, stroke: INK, w: 3.5 })));

  const n1 = lab(s, "Tranche 1 · campaign from week 1", 1000, 268, { size: 32 });
  const n2 = lab(s, "Tranche 2 · campaign from week 9", 770, 520, { size: 32 });
  const a1 = lab(s, "52.1", 572, yv(52.1) - 58, { size: 40, align: "right" });
  const a2 = lab(s, "51.0", 572, yv(51.0) + 12, { size: 40, align: "right" });
  const z1 = lab(s, "65.6", 1444, yv(65.6) - 26, { size: 40 });
  const z2 = lab(s, "52.6", 1444, yv(52.6) - 26, { size: 40 });
  // the gap at week 8, and at week 1
  const g8 = pen(
    sv,
    `M1588 ${f1(yv(65.6))} L1604 ${f1(yv(65.6))} L1604 ${f1(yv(52.6))} L1588 ${f1(yv(52.6))}`,
    { w: 3.5 },
  );
  const g8n = lab(s, "13.0", 1622, (yv(65.6) + yv(52.6)) / 2 - 30, { size: 50, weight: 600 });
  const g1 = pen(
    sv,
    `M460 ${f1(yv(52.1))} L446 ${f1(yv(52.1))} L446 ${f1(yv(51.0))} L460 ${f1(yv(51.0))}`,
    { w: 3.5 },
  );
  const g1n = lab(s, "1.1", 432, (yv(52.1) + yv(51.0)) / 2 - 30, {
    size: 50,
    weight: 600,
    align: "right",
  });
  const sum = lab(
    s,
    `13.0 − 1.1 = <span style="font-weight:500;color:${GOLD}">11.9</span> points`,
    372,
    112,
    { size: 60, weight: 300, html: true },
  );
  const node = popper(dot(sv, 200, TY, 10, { fill: GROUND, stroke: INK, w: 3.5 }));

  // both lines, then each tranche in turn, then the two gaps
  draw(tl, l1, tArr - 0.1, 0.9);
  tl.to(wipe, { clipPath: "inset(0 0% 0 0)" }, tArr - 0.1, { dur: 0.9, ease: "in-out-quad" });
  tl.to(gap, { opacity: 0.62 }, tArr + 0.5, { dur: 0.6 });
  const ta = cue(b.cues.t1);
  const tz = cue(b.cues.to);
  d1.forEach((c, i) => pop(tl, c, ta + ((tz - ta) * i) / 7, 0.28));
  on(tl, n1, ta + 0.5);
  on(tl, a1, cue(b.cues.from), 0.35);
  on(tl, z1, tz, 0.35);
  const tb = cue(b.cues.t2);
  d2.forEach((c, i) => pop(tl, c, tb + i * 0.1, 0.28));
  on(tl, n2, tb + 0.3);
  const tf = cue(b.cues.flat);
  on(tl, [a2, z2], T.word(2, "waiting"), 0.35);
  draw(tl, g8, tf - 0.15, 0.4);
  on(tl, g8n, tf + 0.1, 0.3);
  draw(tl, g1, tf + 0.35, 0.3);
  on(tl, g1n, tf + 0.5, 0.3);
  on(tl, sum, tf + 0.8, 0.45);
  // "each point on a line": the points answer
  const tp = T.word(3, "point");
  tl.to(d1, { scale: 1.5 }, tp, { dur: 0.16, stagger: 0.05, yoyo: true, ease: "out-quad" });
  tl.to(d2, { scale: 1.5 }, tp + 0.2, { dur: 0.16, stagger: 0.05, yoyo: true, ease: "out-quad" });
  const tLine = T.word(3, "average") - 0.75;
  pop(tl, node, tLine - 0.1);
  X.trace(2, tLine, 1.1);
  return [];
}

// ----------------------------------------------------- 2: the printout
export function sheet(ctx) {
  const { tl, T, cue, b } = ctx;
  const s = X.st[SHEET];
  const tGo = T.word(3, "average") - 0.1;
  X.cam(tGo, X.o(SHEET));
  const tArr = tGo + 1.15;

  box(s, 230, 30, 1620, 670);
  const sv = svgIn(s, 1920, 890);
  // the fanfold's sprocket strips
  pth(sv, "M278 33 L278 697 M1802 33 L1802 697", { w: 2, color: MUTED, dash: "3 9", cap: "butt" });
  for (let y = 58; y < 690; y += 47)
    for (const x of [254, 1826]) dot(sv, x, y, 8, { fill: "none", stroke: RULE, w: 2.5 });
  const LX = 304;
  lab(s, "Site-week Merge Legitimacy Score", LX, 46, { size: 36, weight: 500, show: true });
  const GX = 590;
  const CW = 75;
  const RH = 28;
  const Y1 = 150;
  const Y2 = 418;
  const GW = 16 * CW;
  const wk = lab(s, "Trial week", LX, 104, { size: 30, color: MUTED });
  const nums = Array.from({ length: 16 }, (_, c) =>
    lab(s, String(c + 1), GX + c * CW + CW / 2, 104, { size: 30, color: MUTED, align: "center" }),
  );
  // campaign weeks, shaded
  const sh1 = hid(box(s, GX, Y1, GW, 9 * RH, { border: 0, bg: HAIR }));
  const sh2 = hid(box(s, GX + 8 * CW, Y2, 8 * CW, 9 * RH, { border: 0, bg: HAIR }));
  const key = hid(M.layer(s, 0, 0));
  box(key, 1420, 50, 46, 28, { border: 2, bg: HAIR });
  lab(key, "campaign signage live", 1480, 44, { size: 30, show: true });
  const sv3 = svgIn(s, 1920, 890);
  const rows = [];
  for (const y0 of [Y1, Y2])
    for (let i = 0; i <= 9; i++)
      rows.push(pen(sv3, `M${GX} ${y0 + i * RH} L${GX + GW} ${y0 + i * RH}`, { w: 2, color: RULE }));
  const cols = [];
  for (let c = 0; c <= 16; c++) {
    const x = GX + c * CW;
    cols.push(
      pen(sv3, `M${x} ${Y1} L${x} ${Y1 + 9 * RH} M${x} ${Y2} L${x} ${Y2 + 9 * RH}`, {
        w: 2,
        color: RULE,
      }),
    );
  }
  const tr1 = hid(M.layer(s, 0, 0));
  lab(tr1, "Tranche 1", LX, Y1 + 30, { size: 36, weight: 500, show: true });
  lab(tr1, "nine sites", LX, Y1 + 82, { size: 30, show: true });
  lab(tr1, "campaign from week 1", LX, Y1 + 124, { size: 30, w: 220, show: true });
  const tr2 = hid(M.layer(s, 0, 0));
  lab(tr2, "Tranche 2", LX, Y2 + 30, { size: 36, weight: 500, show: true });
  lab(tr2, "nine sites", LX, Y2 + 82, { size: 30, show: true });
  lab(tr2, "campaign from week 9", LX, Y2 + 124, { size: 30, w: 220, show: true });
  // one mark a cell, a week at a time
  const marks = Array.from({ length: 16 }, (_, c) => {
    let d = "";
    for (const y0 of [Y1, Y2])
      for (let i = 0; i < 9; i++) {
        const x = GX + c * CW;
        const y = y0 + i * RH + RH / 2;
        d += `M${x + 23} ${y} L${x + CW - 23} ${y} `;
      }
    return hid(pth(sv3, d, { w: 5, color: RULE }));
  });
  // one cell, and what is in it
  const cx = GX + 7 * CW;
  const cy = Y1 + 3 * RH;
  const ring = pen(sv3, `M${cx} ${cy} h${CW} v${RH} h${-CW} Z`, { w: 5.5 });
  const lead = pen(sv3, `M${cx + CW / 2} ${cy + RH} L${cx + CW / 2} 426`, { w: 3.5 });
  const call = box(s, 600, 424, 580, 248);
  lab(call, "Site-week MLS", 30, 26, { size: 30, weight: 600, track: 0.08, upper: true, show: true });
  lab(call, "the mean of all scored merges recorded at that site in that week", 30, 78, {
    size: 38,
    w: 524,
    lh: 1.22,
    show: true,
  });
  hid(call);
  const node = popper(dot(sv3, 230, TY, 10, { fill: GROUND, stroke: INK, w: 3.5 }));

  const tr = cue(b.cues.rows);
  rows.forEach((p, i) => draw(tl, p, tr - 0.1 + i * 0.035, 0.45));
  on(tl, tr1, tr, 0.4);
  on(tl, tr2, tr + 0.4, 0.4);
  const tc = cue(b.cues.cols);
  cols.forEach((p, i) => draw(tl, p, tc - 0.1 + i * 0.035, 0.4));
  on(tl, wk, tc - 0.1, 0.3);
  nums.forEach((n, i) => on(tl, n, tc + i * 0.035, 0.25));
  on(tl, [sh1, sh2, key], tc + 0.75, 0.5);
  const tm = cue(b.cues.fill);
  marks.forEach((m, c) => on(tl, m, tm + c * 0.055, 0.25));
  draw(tl, ring, cue(b.cues.cell), 0.45);
  const tk = cue(b.cues.mean);
  draw(tl, lead, tk - 0.3, 0.35);
  M.appear(tl, call, tk, { dur: 0.45, y: 16 });
  staff(ctx, s, b.who.headshot, 60, 722, tArr + 0.1, T.end(3) + 0.25);
  const tLine = T.start(4) - 0.75;
  pop(tl, node, tLine - 0.1);
  X.trace(1, tLine, 1.1);
  return [];
}

// ---------------------------------------------------- 1: the score card
export function card(ctx) {
  const { tl, T, cue, b } = ctx;
  const s = X.st[CARD];
  const tGo = cue(b.cues.travel) - 0.45;
  X.cam(tGo, X.o(CARD));
  const tArr = tGo + 1.15;

  // one merge, in plan
  const sv = svgIn(s, 1920, 890);
  const LA = 190; // the open lane's centre, and the closing lane's
  const LB = 350;
  pth(sv, "M60 110 L1020 110 M60 430 L1020 430", { w: 4 });
  pth(sv, "M60 270 L690 270", { w: 3, color: MUTED, dash: "30 24", cap: "butt" });
  for (let i = 0; i < 7; i++) dot(sv, 720 + (220 * i) / 6, 420 - (142 * i) / 6, 10);
  for (const x of [980, 1020]) dot(sv, x, 278, 10);
  let hatch = "";
  for (let x = 770; x < 1020; x += 30) {
    const top = Math.max(278, 420 - ((x - 720) * 142) / 220) + 16;
    if (top < 420) hatch += `M${x} 424 L${x} ${f1(top)} `;
  }
  pth(sv, hatch, { w: 2, color: HAIR, cap: "butt" });
  const CWd = 170;
  const CH = 84;
  const v = 53;
  const xAt = (t) => 190 + v * (t - tArr); // the merging car's centre
  const tM = cue(b.cues.gap) + 0.3;
  const tEnd = T.start(5) + 1.2;
  const platoon = M.layer(s, 0, 0);
  tl.fromTo(platoon, { x: xAt(tGo) }, { x: xAt(tEnd) }, tGo, { dur: tEnd - tGo, ease: "linear" });
  const cB = carEl(platoon, CWd, CH);
  M.set(cB, { x: 215 - CWd / 2, y: LA - CH / 2 });
  const cC = carEl(platoon, CWd, CH);
  M.set(cC, { x: -215 - CWd / 2, y: LA - CH / 2 });
  const cM = carEl(platoon, CWd, CH);
  M.set(cM, { x: -CWd / 2, y: LB - CH / 2, transformOrigin: "50% 50%" });
  // its indicator, on the side of the open lane
  const blink = svgIn(cM, CWd, CH);
  const rays = hid(pth(blink, "M134 -9 L128 -29 M150 -7 L157 -27 M165 2 L181 -11", { w: 4.5 }));
  // the gap it takes
  const gsv = svgIn(platoon, 10, 10);
  const gapB = pen(gsv, "M-128 92 L-128 70 L128 70 L128 92", { w: 3.5 });
  const gapN = lab(platoon, "g · gap", 0, 18, { size: 34, align: "center" });
  tl.to(cM, { y: LA - CH / 2 }, tM, { dur: 0.85, ease: "in-out-cubic" });
  tl.to(cM, { rotation: -10 }, tM, { dur: 0.42, ease: "out-quad", yoyo: true });

  // how much of the closing lane it used, and how much it left
  const x0 = 60;
  const xT = 940;
  pth(sv, `M${x0} 490 L${xT} 490`, { w: 3, color: MUTED, dash: "10 10", cap: "butt" });
  const unused = hid(pth(sv, `M${x0} 490 L${xT} 490`, { w: 3.5, dash: "10 10", cap: "butt" }));
  pth(sv, `M${x0} 474 L${x0} 506 M${xT} 474 L${xT} 506`, { w: 3.5 });
  const used = box(s, x0, 485, xT - x0, 10, { border: 0, bg: INK });
  M.set(used, { transformOrigin: "0% 50%", opacity: 0 });
  const frac = (t) => (xAt(t) + CWd / 2 - x0) / (xT - x0);
  tl.fromTo(used, { scaleX: frac(tGo) }, { scaleX: frac(tM) }, tGo, { dur: tM - tGo, ease: "linear" });
  const oN = lab(s, "o · lane occupancy", x0, 518, { size: 36 });
  const eN = lab(s, "e · closing lane left unused", xT, 518, { size: 36, align: "right" });

  // the card, on its clipboard
  box(s, 1100, 30, 760, 670, { border: 3.5, radius: 18 });
  box(s, 1126, 80, 708, 598, { border: 2 });
  box(s, 1396, 10, 168, 78, { border: 0, bg: INK, radius: 12 });
  box(s, 1456, 24, 48, 22, { border: 0, bg: GROUND, radius: 11 });
  const xL = 1156;
  const xR = 1806;
  lab(s, "Merge Legitimacy Score", xL, 104, { size: 40, weight: 500, show: true });
  lab(s, "each approaching vehicle’s merge is scored", xL, 156, { size: 30, color: MUTED, show: true });
  lab(
    s,
    "MLS = 100(w<sub>1</sub>·o + w<sub>2</sub>·(1 − e) + w<sub>3</sub>·d + w<sub>4</sub>·g)",
    xL,
    204,
    { size: 32, show: true, html: true },
  );
  const svc = svgIn(s, 1920, 890);
  pth(svc, `M${xL} 262 L${xR} 262`, { w: 2, color: RULE });
  const rows = TERMS.map(([sym, name, wgt], i) => {
    const y = 278 + i * 100;
    const g = M.layer(s, 0, 0);
    lab(g, sym, xL, y - 4, { size: 46, italic: true, show: true });
    lab(g, name, xL + 58, y + 2, { size: 34, show: true });
    lab(g, wgt.toFixed(2), xR, y - 2, { size: 40, weight: 500, align: "right", show: true });
    box(g, xL + 58, y + 58, 440, 14, { border: 2, color: MUTED, bg: "none" });
    const bar = box(s, xL + 58, y + 58, (wgt / 0.35) * 440, 14, { border: 0, bg: INK });
    M.set(bar, { transformOrigin: "0% 50%", scaleX: 0 });
    hid(g);
    return { g, bar };
  });

  const t4 = cue(b.cues.four);
  rows.forEach(({ g }, i) => tl.to(g, { opacity: 0.38 }, t4 + i * 0.12, { dur: 0.35 }));
  const light = (i, t) => {
    tl.to(rows[i].g, { opacity: 1 }, t, { dur: 0.3 });
    tl.to(rows[i].bar, { scaleX: 1 }, t + 0.1, { dur: 0.6, ease: "out-cubic" });
  };
  const ts = cue(b.cues.stays);
  light(0, ts);
  on(tl, [used, oN], ts, 0.35);
  const te = cue(b.cues.early);
  light(1, te);
  on(tl, [unused, eN], te, 0.35);
  const td = cue(b.cues.indicate);
  light(2, td);
  for (let k = 0; k < 5; k++) {
    tl.set(rays, { opacity: 1 }, td + k * 0.5);
    tl.set(rays, { opacity: 0 }, td + k * 0.5 + 0.27);
  }
  const tg = cue(b.cues.gap);
  light(3, tg);
  draw(tl, gapB, tg - 0.1, 0.4);
  on(tl, gapN, tg, 0.3);
  off(tl, [gapB, gapN], tM + 0.6, 0.3);
  staff(ctx, s, b.who.headshot, 60, 722, tArr + 0.1, T.end(4) + 0.25);
  const node = popper(dot(svc, 1100, TY, 10, { fill: GROUND, stroke: INK, w: 3.5 }));
  const tLine = T.start(5) - 0.85;
  pop(tl, node, tLine - 0.1);
  X.trace(0, tLine, 1.3);
  return [];
}

// ------------------------------------------------- 0: the lane closure
const YA = 202; // the open lane's centre
const YB = 307; // the closing lane's
const smooth = (u) => {
  const p = M.clamp(u, 0, 1);
  return p * p * (3 - 2 * p);
};

export function road(ctx) {
  const { tl, T, cue, b } = ctx;
  const s = X.st[ROAD];
  const tGo = cue(b.cues.travel) - 0.4;
  X.cam(tGo, X.o(ROAD));

  const sv = svgIn(s, 1920, 890);
  // the carriageway: two lanes, the lower one closed by a taper of cones
  pth(sv, "M-300 150 L1900 150 M-300 360 L1900 360", { w: 4 });
  pth(sv, "M-300 255 L1170 255", { w: 3, color: MUTED, dash: "34 26", cap: "butt" });
  let hatch = "";
  for (let x = 1210; x < 1900; x += 30) {
    const top = Math.max(262, 350 - (x - 1180) * (88 / 300)) + 14;
    if (top < 352) hatch += `M${x} 356 L${x} ${f1(top)} `;
  }
  pth(sv, hatch, { w: 2, color: HAIR, cap: "butt" });
  // the camera's view of the merge point
  const view = hid(M.svg("g", {}, sv));
  pth(view, "M1560 380 L1090 152 L1500 152 Z", { w: 0, color: "none", fill: HAIR });
  pth(view, "M1560 380 L1090 152 M1560 380 L1500 152", { w: 2.5, color: MUTED, dash: "10 9", cap: "butt" });

  // the traffic: a pure function of t (see `traffic`)
  const lane = M.layer(s, 0, 0);
  const POOL = 22;
  const pool = Array.from({ length: POOL }, () => {
    const c = carEl(lane, 84, 46);
    c.style.transformOrigin = "50% 50%";
    c.style.visibility = "hidden";
    return c;
  });
  const sv2 = svgIn(s, 1920, 890);
  for (let i = 0; i < 9; i++) dot(sv2, 1180 + (300 * i) / 8, 350 - (88 * i) / 8, 8);
  for (let x = 1540; x < 1900; x += 60) dot(sv2, x, 262, 8);

  // the campaign's sign, face on, upstream of the taper
  pth(sv2, "M530 116 L530 150", { w: 6 });
  const sign = box(s, 330, 16, 400, 102, { border: 4, radius: 8, color: INK });
  lab(sign, "Use both lanes", 0, 12, { size: 34, weight: 700, upper: true, w: 400, align: "center", show: true });
  lab(sign, "to merge point", 0, 52, { size: 34, weight: 700, upper: true, w: 400, align: "center", show: true });

  // the rig in plan, where the line begins
  pth(sv2, "M1538 378 h44 v44 h-44 Z", { w: 3.5, fill: GROUND });
  dot(sv2, 1560, 400, 7);
  const proj = hid(pth(sv2, "M1560 426 L1560 476", { w: 2.5, color: MUTED, dash: "3 8" }));

  // the rig in elevation: pole, arm, and the camera in its housing
  const det = svgIn(s, 1920, 890);
  const ground = pen(det, "M1400 856 L1872 856", { w: 3.5 });
  const pole = pen(det, "M1738 856 L1738 844 L1760 844 L1760 478 L1784 478 L1784 844 L1806 844 L1806 856", { w: 3.5 });
  const arm = pen(det, "M1760 492 L1540 492 L1540 506 L1760 506 M1556 506 L1556 528 M1568 506 L1568 528", { w: 3.5 });
  const HOUSING = [
    "M-104 0 L80 0 Q88 0 88 8 L88 88 Q88 96 80 96 L-104 96 Q-112 96 -112 88 L-112 8 Q-112 0 -104 0 Z",
    "M-158 -9 L94 -9 M-158 -9 L-158 6",
    "M-112 24 L-142 24 L-142 72 L-112 72",
  ];
  const hg = M.svg("g", { transform: "translate(1562 528) rotate(-10)" }, det);
  const housing = HOUSING.map((d, i) => pen(hg, d, { w: i === 1 ? 5 : 3.5 }));
  const fit = hid(M.svg("g", { transform: "translate(1562 528) rotate(-10)" }, det));
  dot(fit, 62, 20, 4);
  dot(fit, 62, 76, 4);
  pth(fit, "M-40 3 L-40 93", { w: 2, color: MUTED });
  pth(fit, "M-142 34 L-142 62", { w: 7 });
  const sight = hid(pth(det, "M1414 590 L1322 578 M1420 612 L1338 668", { w: 2.5, color: MUTED, dash: "10 9", cap: "butt" }));
  const hName = lab(s, "camera housing", 1556, 680, { size: 34, align: "center" });
  const rName = lab(s, "dashcam-vision rig", 1404, 806, { size: 30, color: MUTED });

  // the shroud, and under it the housing as a hidden line, then in gold
  const shroud = M.layer(s, 0, 0);
  const shv = svgIn(shroud, 1920, 890);
  pth(
    shv,
    "M1392 480 L1702 480 L1718 640 Q1692 668 1664 646 Q1636 672 1608 648 Q1580 674 1552 650 Q1524 676 1496 652 Q1468 678 1440 654 Q1410 676 1380 644 Z",
    { w: 3.5, fill: GROUND },
  );
  pth(shv, "M1470 484 L1456 646 M1560 484 L1556 644 M1640 484 L1654 640", { w: 2, color: MUTED });
  pth(shv, "M1389 520 Q1550 538 1707 520", { w: 3 });
  M.set(shroud, { opacity: 0, y: -230 });
  const over = svgIn(s, 1920, 890);
  const ghost = hid(M.svg("g", { transform: "translate(1562 528) rotate(-10)" }, over));
  pth(ghost, HOUSING[0], { w: 2.5, color: MUTED, dash: "9 8", cap: "butt" });
  pth(ghost, HOUSING[2], { w: 2.5, color: MUTED, dash: "9 8", cap: "butt" });
  const gold = hid(M.svg("g", { transform: "translate(1562 528) rotate(-10)" }, over));
  pth(gold, HOUSING[0], { w: 5, color: GOLD });
  pth(gold, HOUSING[2], { w: 5, color: GOLD });
  const halo = pen(
    over,
    "M1552 400 C1710 396 1766 480 1760 586 C1754 716 1664 778 1548 774 C1424 770 1344 690 1348 574 C1352 468 1420 404 1560 400",
    { w: 5, color: GOLD },
  );
  const planGold = hid(pth(over, "M1538 378 h44 v44 h-44 Z", { w: 5, color: GOLD, fill: GROUND }));
  const planCover = hid(pth(sv2, "M1532 372 h56 v56 h-56 Z M1532 372 L1588 428 M1588 372 L1532 428", { w: 3.5, fill: GROUND }));
  const sName = lab(s, "shroud, week 13", 1376, 434, { size: 34, align: "right" });
  const hGold = lab(s, "camera housing", 1556, 680, { size: 34, color: BRONZE, weight: 500, align: "center" });
  hGold.setAttribute("data-layout-allow-overlap", "");
  hName.setAttribute("data-layout-allow-overlap", "");

  // the counter
  const count = M.layer(s, 0, 0);
  lab(count, "Merges scored", 78, 452, { size: 32, weight: 600, track: 0.08, upper: true, show: true });
  const cNum = lab(count, "0", 66, 496, { size: 176, weight: 300, lh: 1, show: true });
  const cSub = lab(count, "18 sites · 16 weeks", 78, 690, { size: 36, color: MUTED });

  const tc = cue(b.cues.camera);
  draw(tl, ground, tc - 0.25, 0.4);
  draw(tl, pole, tc - 0.1, 0.55);
  draw(tl, arm, tc + 0.3, 0.45);
  on(tl, proj, tc + 0.3, 0.3);
  on(tl, rName, tc + 0.45, 0.35);
  const th = cue(b.cues.housing);
  housing.forEach((p, i) => draw(tl, p, th - 0.15 + i * 0.12, 0.45));
  on(tl, fit, th + 0.35, 0.3);
  on(tl, hName, th + 0.1, 0.35);
  on(tl, [view, sight], T.word(5, "beside"), 0.5);
  on(tl, cSub, T.word(5, "Over"), 0.4);
  // one for each car past the merge point, until the trial's total is said
  const tArr = tGo + 1.15;
  const tA = tGo - 0.5;
  const passed = (t) => {
    const lo = (1340 - 150 * (t - tA)) / 150;
    const hi = (1340 - 150 * (tArr - tA)) / 150;
    return Math.max(0, Math.floor(hi) - Math.ceil(lo) + 1);
  };
  const tn = cue(b.cues.count);
  const tn1 = T.word(5, "them") + 0.1;
  const e = M.ease("in-out-cubic");
  tl.draw((t) => {
    const c0 = passed(Math.min(t, tn));
    const p = M.clamp((t - tn) / (tn1 - tn), 0, 1);
    cNum.textContent = fmt(c0 + (MERGES - c0) * e(p));
  });

  X.road = {
    s, pool, lane, sign, sv2, shroud, ghost, gold, halo, planGold, planCover, sName, hName, hGold, count,
    tA,
    tB: Infinity,
    tShroud: Infinity,
  };
  tl.draw((t) => traffic(t));
  return [];
}

// Cars every D px at v px/s; odd ones start in the closing lane and merge at
// the taper, taking turns. Once the housing is shrouded, most of them leave
// the closing lane early instead. Every frame is a function of t alone.
function traffic(t) {
  const R = X.road;
  const D = 150;
  const v = 150;
  const used = new Set();
  if (t >= R.tA && t <= R.tB) {
    const base = v * (t - R.tA);
    const n0 = Math.ceil((-360 - base) / D);
    const n1 = Math.floor((1960 - base) / D);
    for (let n = n0; n <= n1; n++) {
      const x = n * D + base;
      let y = YA;
      let rot = 0;
      if (n % 2 !== 0) {
        const tEnter = R.tA + (300 - n * D) / v;
        const h = M.hash(n * 1.7 + 3.1);
        const early = tEnter > R.tShroud + 0.2 ? h < 0.8 : h < 0.1;
        const xm = early ? 400 + 430 * M.hash(n * 3.3 + 1.9) : 1150;
        const len = 300;
        const u = (x - xm) / len;
        y = YB - (YB - YA) * smooth(u);
        const p = M.clamp(u, 0, 1);
        rot = -Math.atan(((YB - YA) / len) * 6 * p * (1 - p)) * (180 / Math.PI) * 0.75;
      }
      const k = ((n % R.pool.length) + R.pool.length) % R.pool.length;
      const c = R.pool[k];
      used.add(k);
      c.style.visibility = "visible";
      c.style.transform = `translate(${f1(x - 42)}px, ${f1(y - 23)}px) rotate(${f1(rot)}deg)`;
    }
  }
  R.pool.forEach((c, k) => {
    if (!used.has(k)) c.style.visibility = "hidden";
  });
}

const xv = (v) => 372 + (v - 50) * 44;

export function shroud(ctx) {
  const { tl, T, cue, b, t0 } = ctx;
  const R = X.road;
  const s = R.s;
  off(tl, R.count, t0 + 0.05, 0.4);
  const ts = cue(b.cues.cover);
  R.tShroud = ts;
  tl.to(R.shroud, { opacity: 1 }, ts - 0.05, { dur: 0.15 });
  tl.to(R.shroud, { y: 0 }, ts - 0.05, { dur: 0.6, ease: "out-cubic" });
  on(tl, R.ghost, ts + 0.5, 0.3);
  on(tl, R.planCover, ts + 0.3, 0.3);
  on(tl, R.sName, ts + 0.45, 0.35);
  // all eighteen housings, in their two tranches; six are covered, three in each
  const fleet = M.layer(s, 0, 0);
  const fv = svgIn(fleet, 1920, 890);
  const YB = 640;
  const gx = (i) => 86 + i * 62 + (i >= 9 ? 56 : 0);
  let rigs = "";
  for (let i = 0; i < 18; i++) {
    const x = gx(i);
    rigs += `M${x + 42} ${YB} L${x + 42} ${YB - 96} M${x + 42} ${YB - 88} L${x + 14} ${YB - 88} M${x + 14} ${YB - 88} L${x + 14} ${YB - 78} `;
    rigs += `M${x} ${YB - 78} h32 v22 h-32 Z M${x} ${YB - 72} h-8 v10 h8 `;
  }
  const fleetRigs = hid(pth(fv, rigs, { w: 3 }));
  const fleetBase = hid(pth(fv, `M70 ${YB} L${gx(8) + 58} ${YB} M${gx(9) - 16} ${YB} L${gx(17) + 58} ${YB}`, { w: 3 }));
  const covers = [1, 4, 7, 10, 13, 16].map((i) => {
    const x = gx(i);
    const c = pth(fv, `M${x - 14} ${YB - 86} L${x + 38} ${YB - 86} L${x + 42} ${YB - 48} L${x - 18} ${YB - 48} Z`, { w: 3, fill: INK });
    M.set(c, { opacity: 0, y: -26 });
    return c;
  });
  const fl1 = lab(fleet, "Tranche 1", (gx(0) + gx(8) + 44) / 2, YB + 14, { size: 32, color: MUTED, align: "center" });
  const fl2 = lab(fleet, "Tranche 2", (gx(9) + gx(17) + 44) / 2, YB + 14, { size: 32, color: MUTED, align: "center" });
  const fk = lab(fleet, "six camera housings shrouded, three per tranche", 78, 456, { size: 36 });
  const tw = T.start(6);
  on(tl, [fleetRigs, fleetBase, fl1, fl2], tw + 0.15, 0.45);
  covers.forEach((c, i) => {
    const t = cue(b.cues.six) - 0.1 + i * 0.09;
    tl.to(c, { opacity: 1 }, t, { dur: 0.12 });
    tl.to(c, { y: 0 }, t, { dur: 0.3, ease: "out-cubic" });
  });
  on(tl, fk, cue(b.cues.six) + 0.5, 0.4);
  off(tl, fleet, cue(b.cues.plot) - 0.5, 0.35);

  // the signs stayed up
  const tg = cue(b.cues.signs);
  const note = lab(s, "signage in place, unchanged", 762, 26, { size: 34 });
  const sv = svgIn(s, 1920, 890);
  const tick = pen(sv, "M764 86 L1206 86", { w: 3.5 });
  on(tl, note, tg, 0.35);
  draw(tl, tick, tg + 0.15, 0.45);
  R.note = [note, tick];

  // the six shrouded sites, week 12 to week 15
  const plot = M.layer(s, 0, 0);
  const pv = svgIn(plot, 1920, 890);
  const head = lab(plot, "Six shrouded sites · Merge Legitimacy Score, week 12 to week 15", 66, 430, {
    size: 32,
    color: MUTED,
  });
  let ticks = "";
  for (const v of [55, 60, 65]) ticks += `M${xv(v)} 536 L${xv(v)} 826 `;
  const grid = hid(pth(pv, ticks, { w: 2, color: HAIR, cap: "butt" }));
  const tn = [55, 60, 65].map((v) => lab(plot, String(v), xv(v), 832, { size: 30, color: MUTED, align: "center" }));
  const rows = SHROUDED.map(([name, a, z], i) => {
    const y = 558 + i * 40;
    const nm = lab(plot, name, 350, y - 20, { size: 32, align: "right" });
    const bar = pen(pv, `M${f1(xv(a))} ${y} L${f1(xv(z))} ${y}`, { w: 4, color: RULE });
    const was = hid(dot(pv, xv(a), y, 9.5, { fill: GROUND, stroke: INK, w: 3 }));
    const d = popper(dot(pv, xv(a), y, 11));
    return { nm, bar, was, d, dx: xv(z) - xv(a) };
  });
  const m12 = pen(pv, `M${f1(xv(66.8))} 534 L${f1(xv(66.8))} 778`, { w: 3 });
  const m15 = pen(pv, `M${f1(xv(55.2))} 534 L${f1(xv(55.2))} 778`, { w: 3 });
  const v12 = lab(plot, "66.8", xv(66.8), 478, { size: 44, weight: 500, align: "center" });
  const w12 = lab(plot, "week 12", xv(66.8) + 58, 490, { size: 30, color: MUTED });
  const v15 = lab(plot, "55.2", xv(55.2), 478, { size: 44, weight: 500, align: "center" });
  const w15 = lab(plot, "week 15", xv(55.2) - 58, 490, { size: 30, color: MUTED, align: "right" });
  const arrow = pen(
    pv,
    `M${f1(xv(66.8) - 62)} 505 L${f1(xv(55.2) + 64)} 505 M${f1(xv(55.2) + 82)} 493 L${f1(xv(55.2) + 64)} 505 L${f1(xv(55.2) + 82)} 517`,
    { w: 3.5 },
  );
  const fall = lab(plot, "−11.6 points", (xv(66.8) + xv(55.2)) / 2, 482, {
    size: 36,
    weight: 600,
    align: "center",
  });
  Object.assign(fall.style, { background: GROUND, padding: "0 16px", marginLeft: "-16px" });

  const tp = cue(b.cues.plot);
  on(tl, [head, grid, ...tn], tp, 0.4);
  rows.forEach((r, i) => {
    on(tl, r.nm, tp + 0.1 + i * 0.06, 0.3);
    pop(tl, r.d, tp + 0.2 + i * 0.06, 0.28);
  });
  const ta = cue(b.cues.from);
  draw(tl, m12, ta - 0.1, 0.35);
  on(tl, [v12, w12], ta, 0.3);
  const tz = cue(b.cues.to);
  const tSlide = tz - 0.75;
  rows.forEach((r, i) => {
    const t = tSlide + i * 0.04;
    on(tl, r.was, t, 0.15);
    tl.to(r.d, { x: r.dx }, t, { dur: 0.7, ease: "in-out-cubic" });
    draw(tl, r.bar, t, 0.7, "in-out-cubic");
  });
  draw(tl, m15, tz, 0.35);
  on(tl, [v15, w15], tz + 0.1, 0.3);
  draw(tl, arrow, tz + 0.6, 0.45);
  on(tl, fall, tz + 0.75, 0.35);
  // the hand-off, in gold
  const tGold = T.end(6) - 0.2;
  on(tl, [R.gold, R.planGold, R.hGold], tGold, 0.5);
  off(tl, [R.ghost, R.hName], tGold, 0.4);
  draw(tl, R.halo, tGold + 0.1, 0.8);
  R.plot = plot;
  R.pv = pv;
  return [];
}

export function held(ctx) {
  const { tl, cue, b } = ctx;
  const R = X.road;
  const y = 806;
  const sep = hid(pth(R.pv, `M40 782 L${xv(70) + 30} 782`, { w: 2, color: MUTED, cap: "butt" }));
  const nm = lab(R.plot, "12 unshrouded sites", 350, y - 20, { size: 32, align: "right" });
  const was = hid(dot(R.pv, xv(65.9), y, 9.5, { fill: GROUND, stroke: INK, w: 3 }));
  const d = popper(dot(R.pv, xv(65.9), y, 11));
  const a = lab(R.plot, "65.9", xv(66.4) + 28, y - 23, { size: 38, weight: 500 });
  const z = lab(R.plot, "to 66.4", xv(66.4) + 28 + a.offsetWidth + 12, y - 23, { size: 38, weight: 500 });
  const tt = cue(b.cues.twelve);
  on(tl, [sep, nm], tt - 0.1, 0.3);
  pop(tl, d, tt + 0.1, 0.28);
  on(tl, a, tt + 0.3, 0.3);
  const tv = cue(b.cues.stayed);
  on(tl, was, tv, 0.15);
  tl.to(d, { x: xv(66.4) - xv(65.9) }, tv, { dur: 0.5, ease: "in-out-cubic" });
  on(tl, z, tv + 0.3, 0.3);
  tl.to(d, { scale: 1.45 }, cue(b.cues.held), { dur: 0.2, ease: "out-quad", yoyo: true });
  return [];
}

export function watched(ctx) {
  const { tl, T, cue, b, t0 } = ctx;
  const R = X.road;
  const s = R.s;
  off(tl, [R.plot, R.sName], t0 + 0.1, 0.4);
  // the campaign, and the housing
  tl.to(R.sign, { scale: 1.06 }, cue(b.cues.campaign), { dur: 0.25, ease: "out-quad", yoyo: true });
  M.set(R.sign, { transformOrigin: "50% 50%" });
  M.set(R.halo, { transformOrigin: "50% 50%" });
  tl.to(R.halo, { scale: 1.07 }, cue(b.cues.housing), { dur: 0.25, ease: "out-quad", yoyo: true });
  const why = lab(s, "every site that ever carried signage also carried a rig", 70, 500, {
    size: 48,
    weight: 300,
    w: 1180,
    lh: 1.22,
  });
  M.appear(tl, why, T.word(8, "cannot"), { dur: 0.45, y: 16 });
  off(tl, why, cue(b.cues.quote) - 0.6, 0.3);
  // the paper's sentence
  const q = M.layer(s, 70, 470);
  Object.assign(q.style, { width: "1230px", borderLeft: `5px solid ${INK}`, paddingLeft: "40px" });
  const words = ["“the mechanism supporting it may be closer to ", "being watched", " than to being taught.”"];
  const body = `${words[0]}<span>${words[1]}</span>${words[2]}`;
  const style = { fontSize: "58px", fontWeight: 300, lineHeight: 1.22, textWrap: "balance" };
  const ink = M.el("div", {}, q);
  Object.assign(ink.style, style);
  ink.innerHTML = body;
  const gl = M.el("div", {}, q);
  Object.assign(gl.style, { ...style, position: "absolute", left: "45px", top: "0", width: "1185px" });
  gl.innerHTML = `<i>${words[0]}</i><span>${words[1]}</span><i>${words[2]}</i>`;
  for (const i of gl.querySelectorAll("i")) Object.assign(i.style, { visibility: "hidden", fontStyle: "normal" });
  Object.assign(gl.querySelector("span").style, {
    color: GOLD,
    background: GROUND,
    boxShadow: `0 0 0 4px ${GROUND}`,
  });
  gl.querySelector("span").setAttribute("data-layout-allow-overlap", "");
  ink.querySelector("span").setAttribute("data-layout-allow-overlap", "");
  gl.setAttribute("data-layout-allow-overlap", "");
  hid(gl);
  hid(q);
  const tq = cue(b.cues.quote);
  M.appear(tl, q, tq - 0.15, { dur: 0.5, y: 20 });
  on(tl, gl, cue(b.cues.watched), 0.4);
  staff(ctx, s, b.who.headshot, 70, 722, t0 + 0.5, T.end(8) + 0.2);
  off(tl, q, T.end(8) + 0.2, 0.35);
  return [];
}

// ---------------------------------------------- back down the line, fast
export function back(ctx) {
  const { tl, T, cue, b } = ctx;
  const s = X.st[FIGURE];
  const tGo = cue(b.cues.travel) - 0.15;
  X.cam(tGo, X.o(FIGURE), 1.25, "in-out-cubic");
  const tArr = tGo + 1.25;
  X.road.tB = tArr;
  tl.to(X.fig.num, { scale: 1.04 }, cue(b.cues.number), { dur: 0.28, ease: "out-quad", yoyo: true });

  // the line's four stages in miniature, the housing in gold
  const sv = svgIn(s, 1920, 890);
  const icon = () => hid(M.svg("g", {}, sv));
  const iChart = icon();
  pth(iChart, "M765 342 h150 v116 h-150 Z", { w: 3.5, fill: GROUND });
  pth(iChart, "M783 358 L783 440 L900 440", { w: 3 });
  pth(iChart, "M791 430 Q812 378 894 366", { w: 3.5 });
  pth(iChart, "M791 434 L894 428", { w: 3, dash: "7 6", cap: "butt" });
  const iSheet = icon();
  pth(iSheet, "M530 342 h160 v116 h-160 Z", { w: 3.5, fill: GROUND });
  pth(iSheet, "M548 342 v116 M672 342 v116", { w: 2, color: MUTED, dash: "3 6", cap: "butt" });
  pth(iSheet, "M560 372 h100 M560 400 h100 M560 428 h100 M585 358 v84 M610 358 v84 M635 358 v84", { w: 2.5 });
  const iCard = icon();
  pth(iCard, "M328 336 h104 a8 8 0 0 1 8 8 v124 a8 8 0 0 1 -8 8 h-104 a8 8 0 0 1 -8 -8 v-124 a8 8 0 0 1 8 -8 Z", { w: 3.5, fill: GROUND });
  pth(iCard, "M358 326 h44 v20 h-44 Z", { w: 3, fill: INK });
  pth(iCard, "M342 374 h76 M342 400 h76 M342 426 h76 M342 452 h76", { w: 3 });
  const iRig = icon();
  pth(iRig, "M70 476 L232 476", { w: 3.5 });
  pth(iRig, "M204 476 L204 328 M204 340 L130 340 M130 340 L130 352", { w: 4.5 });
  pth(iRig, "M88 352 h84 v44 h-84 Z M88 362 h-18 v24 h18", { w: 5, color: GOLD, fill: GROUND });
  const name = lab(s, "camera housing", 150, 490, { size: 32, color: BRONZE, weight: 500, align: "center" });
  // all eighteen
  const row = Array.from({ length: 18 }, (_, i) => {
    const x = 70 + i * 48;
    const g = hid(M.svg("g", {}, sv));
    pth(g, `M${x + 30} 652 L${x + 30} 586 M${x + 30} 592 L${x + 10} 592`, { w: 3 });
    pth(g, `M${x} 598 h24 v16 h-24 Z`, { w: 3, color: GOLD, fill: GOLD });
    return g;
  });
  const base = hid(pth(sv, "M60 654 L940 654", { w: 2.5, color: RULE }));
  const rec = lab(
    s,
    "recommended: retain the monitoring rig at all eighteen sites, regardless of future campaign status",
    64,
    672,
    { size: 38, color: INK, w: 880, lh: 1.25 },
  );
  rec.style.textWrap = "balance";
  const ti = tArr + 0.35;
  [iChart, iSheet, iCard, iRig].forEach((g, i) => on(tl, g, ti + i * 0.22, 0.3));
  on(tl, name, ti + 0.95, 0.35);
  const tr = cue(b.cues.strip);
  on(tl, [rec, base], tr, 0.4);
  const te = cue(b.cues.rigs) - 0.35;
  row.forEach((g, i) => on(tl, g, te + i * 0.035, 0.2));
  return [X.el];
}
