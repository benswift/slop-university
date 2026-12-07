// The drawn scenes of "One Call Per Cycle, Explained" (spec.json names them).
// Every number and label on screen is the paper's
// (slop-paper-the-push-button-x58j8t): its method, under its own headings,
// as a row of four boxes that open in turn into the mechanism each stands
// for, the hand-offs between them carrying the paper's counts. The crossing,
// the unit marks, which mark lands in which category and the order of the
// sites in the ranking are schematic; the counts, shares, factors and moves
// are the paper's (Figure 1 for the shares, Figure 2 and its caption for the
// arrivals per call, the Results for the ranking).
//
// The row of boxes and the panel they open into are built once (recipe and
// sites) and carried across the scenes that follow; `run` returns them.

import * as M from "./kit/motion/motion.js";
import * as C from "./kit/motion/canvas.js";
import { figure } from "./kit/beats.js";

// ------------------------------------------------------------------ shared
const tok = (S, name) => getComputedStyle(S.root).getPropertyValue(name).trim();
const inks = (S) => ({
  ink: tok(S, "--video-text"),
  gold: tok(S, "--video-accent"),
  rule: tok(S, "--rule"),
  muted: tok(S, "--muted"),
  hair: tok(S, "--hairline"),
  ground: tok(S, "--video-ground"),
});

function svgLayer(parent, W, H) {
  const d = M.layer(parent, 0, 0);
  const s = M.svg("svg", { width: W, height: H, viewBox: `0 0 ${W} ${H}` }, d);
  Object.assign(s.style, { display: "block", overflow: "visible" });
  return { d, s };
}

// a line (or lines) of type, hidden, at (x, y); align "right" or "center"
// aligns it to x
function label(
  parent,
  s,
  {
    x = 0,
    y = 0,
    size = 36,
    weight = 400,
    color = "var(--video-text)",
    align = "left",
    width = 900,
    lh = 1.15,
  } = {},
) {
  const d = M.el("div", { class: "layer", text: s }, parent);
  Object.assign(d.style, {
    fontSize: `${size}px`,
    fontWeight: String(weight),
    color,
    whiteSpace: "pre",
    lineHeight: String(lh),
    fontVariantNumeric: "tabular-nums",
    textAlign: align,
    width: `${width}px`,
  });
  const x0 = align === "right" ? x - width : align === "center" ? x - width / 2 : x;
  M.set(d, { x: x0, y, opacity: 0 });
  return d;
}

// who is speaking: a small headshot and name, top left
function speaker(scene, img, b, tl, at) {
  if (!b.speaker) return [];
  const chip = M.layer(scene, 34, 30);
  const face = img(b.speaker);
  face.classList.add("headshot");
  Object.assign(face.style, {
    position: "absolute",
    left: "0px",
    top: "0px",
    width: "96px",
    height: "96px",
  });
  chip.appendChild(face);
  const name = M.el("div", { class: "layer", text: b.speakerName }, chip);
  Object.assign(name.style, { fontSize: "32px", fontWeight: "500", whiteSpace: "nowrap" });
  M.set(name, { x: 116, y: 28 });
  M.set(chip, { opacity: 0 });
  M.appear(tl, chip, at, { dur: 0.5, y: 12 });
  return [chip];
}

function line(s, x1, y1, x2, y2, color, width = 3, extra = {}) {
  return M.svg(
    "path",
    {
      d: `M${x1} ${y1} L${x2} ${y2}`,
      fill: "none",
      stroke: color,
      "stroke-width": width,
      "stroke-linecap": "round",
      ...extra,
    },
    s,
  );
}
function drawIn(tl, paths, t, dur = 0.5, stagger = 0) {
  const ps = [paths].flat();
  M.prepDraw(ps);
  M.drawOn(tl, ps, t, dur, stagger, "out-cubic");
}
const rectPath = (x, y, w, h) => `M${x} ${y} L${x + w} ${y} L${x + w} ${y + h} L${x} ${y + h} Z`;

// a number counting up from 0 to v over [t, t + dur], as figure() writes it
function countUp(tl, el, v, t, dur, fmt = (x) => figure(x), ease = "out-cubic") {
  const e = M.ease(ease);
  tl.draw((now) => {
    const p = M.clamp((now - t) / dur, 0, 1);
    el.textContent = fmt(p >= 1 ? v : v * e(p));
  });
}

// ------------------------------------------------------- the pipeline row
// Four boxes under the paper's method headings, joined by a conveyor belt.
// Built at full size in `recipe`, lifted to a strip along the top while each
// box is open below it, and brought back down in `run`.
const BW = 360;
const BH = 200;
const GAP = 100;
const PITCH = BW + GAP;
const RW = 4 * BW + 3 * GAP;
const HEADS = ["Sites", "Observation", "Coding and\nagreement", "Quantities"];
const SS = 0.58; // the strip's scale
const BELT = 16; // half the belt's width
const PIPE = {}; // what the scenes share

// a box's rectangle on screen while the row is the strip
const stripBox = (k) => ({
  x: PIPE.strip.x + k * PITCH * SS,
  y: PIPE.strip.y,
  w: BW * SS,
  h: BH * SS,
});

// light box k (gold outline and heading), the others in ink, and move the
// pipe that joins the open box to the panel
function focus(tl, k, t) {
  PIPE.boxes.forEach((bx, i) => {
    const on = i === k;
    tl.to(bx.path, { stroke: on ? PIPE.K.gold : PIPE.K.rule }, t, { dur: 0.3 });
    tl.to(bx.head, { color: on ? PIPE.K.gold : PIPE.K.ink }, t, { dur: 0.3 });
  });
  if (k == null) {
    tl.to(PIPE.pipe, { opacity: 0 }, t, { dur: 0.25 });
    return;
  }
  const r = stripBox(k);
  tl.to(PIPE.pipe, { x: r.x + r.w / 2 - 1.5 }, t, { dur: 0.45, ease: "in-out-cubic" });
}

// the panel a box opens into: four edges, so it can grow out of the box
// without its line scaling
function makePanel(scene) {
  const edge = (w, h) => {
    const d = M.el("div", { class: "layer" }, scene);
    Object.assign(d.style, { width: `${w}px`, height: `${h}px`, background: "var(--rule)" });
    M.set(d, { opacity: 0 });
    return d;
  };
  return { top: edge(1, 2.5), bot: edge(1, 2.5), left: edge(2.5, 1), right: edge(2.5, 1) };
}
function panelTo(tl, from, to, t, dur) {
  const P = PIPE.panel;
  const R = (p) => ({
    x: M.lerp(from.x, to.x, p),
    y: M.lerp(from.y, to.y, p),
    w: M.lerp(from.w, to.w, p),
    h: M.lerp(from.h, to.h, p),
  });
  const o = { ease: "in-out-cubic", step: 0.02 };
  tl.sample(P.top, t, dur, (p) => ({ x: R(p).x, y: R(p).y, scaleX: R(p).w }), o);
  tl.sample(P.bot, t, dur, (p) => ({ x: R(p).x, y: R(p).y + R(p).h - 2.5, scaleX: R(p).w }), o);
  tl.sample(P.left, t, dur, (p) => ({ x: R(p).x, y: R(p).y, scaleY: R(p).h }), o);
  tl.sample(P.right, t, dur, (p) => ({ x: R(p).x + R(p).w - 2.5, y: R(p).y, scaleY: R(p).h }), o);
}
const panelEls = () => Object.values(PIPE.panel);

// the hand-off under the gap after box k: its count, and (in the full-size
// row) what it counts
function tagOf(k) {
  return PIPE.tags[k];
}

// ------------------------------------------------------------------ cycle
// A crossing in plan beside its controller. One person presses and the call
// latches; the record takes one tick. More gather and press again; nothing
// changes. The walk comes up, the call clears, and they all cross on it.
export function cycle({ b, t0, t1, tl, S, T, W, H, scene }) {
  const K = inks(S);
  const L = b.line;
  const root = M.layer(scene, 0, 0);
  const { s } = svgLayer(root, W, H);

  // the crossing, left
  const X0 = 70;
  const X1 = 1010;
  const KN = 470; // near kerb
  const KF = 760; // far kerb
  const CX0 = 450;
  const CX1 = 640;
  const kerbs = [line(s, X0, KN, X1, KN, K.rule, 4), line(s, X0, KF, X1, KF, K.rule, 4)];
  const dash = { "stroke-dasharray": "26 22", "stroke-linecap": "butt" };
  const lane = [
    line(s, X0, (KN + KF) / 2, CX0 - 40, (KN + KF) / 2, K.muted, 3, dash),
    line(s, CX1 + 40, (KN + KF) / 2, X1, (KN + KF) / 2, K.muted, 3, dash),
  ];
  const stud = { "stroke-dasharray": "18 14", "stroke-linecap": "butt" };
  const marks = [
    line(s, CX0, KN + 12, CX0, KF - 12, K.rule, 6, stud),
    line(s, CX1, KN + 12, CX1, KF - 12, K.rule, 6, stud),
  ];
  // the pole and its push button
  const PX = 700;
  const post = line(s, PX, KN - 6, PX, 300, K.rule, 5);
  const housing = M.svg(
    "rect",
    { x: PX - 28, y: 312, width: 56, height: 82, rx: 8, fill: K.ground, stroke: K.rule, "stroke-width": 3 },
    s,
  );
  const button = M.svg(
    "circle",
    { cx: PX, cy: 352, r: 14, fill: K.ground, stroke: K.rule, "stroke-width": 3 },
    s,
  );
  const btnLab = label(root, "Push button", { x: PX + 50, y: 330, size: 34, color: "var(--muted)" });

  // the controller, right
  const DX = 1300;
  const DY = 420;
  const DR = 215;
  const ctlLab = label(root, "Controller", { x: 1085, y: 40, size: 40, weight: 500 });
  const ring = M.svg(
    "circle",
    { cx: DX, cy: DY, r: DR, fill: "none", stroke: K.rule, "stroke-width": 3 },
    s,
  );
  // the walk segment, at the top of the dial
  const a0 = (-112 * Math.PI) / 180;
  const a1 = (-68 * Math.PI) / 180;
  const walkArc = M.svg(
    "path",
    {
      d: `M${DX + DR * Math.cos(a0)} ${DY + DR * Math.sin(a0)} A${DR} ${DR} 0 0 1 ${DX + DR * Math.cos(a1)} ${DY + DR * Math.sin(a1)}`,
      fill: "none",
      stroke: K.rule,
      "stroke-width": 18,
    },
    s,
  );
  const walkLab = label(root, "Walk", { x: DX, y: DY - DR - 66, size: 36, align: "center", width: 200 });
  const cycLab = label(root, "One cycle", {
    x: DX,
    y: DY + DR + 24,
    size: 36,
    align: "center",
    width: 300,
    color: "var(--muted)",
  });

  // the latch
  const LX = 1610;
  const LY = 280;
  const lamp = M.svg(
    "circle",
    { cx: LX, cy: LY, r: 34, fill: K.ground, stroke: K.rule, "stroke-width": 3 },
    s,
  );
  const latchLab = label(root, "Call latched", { x: LX - 34, y: LY + 52, size: 36 });

  // the call record: a tape of ticks
  const RX = 1576;
  const RY = 560;
  const RWd = 290;
  const tapeLab = label(root, "Call record", { x: RX, y: RY - 56, size: 36 });
  const tape = M.svg(
    "path",
    { d: rectPath(RX, RY, RWd, 100), fill: "none", stroke: K.rule, "stroke-width": 3 },
    s,
  );
  const tx = (k) => RX + 34 + k * 46;
  const old = [0, 1, 2, 3].map((k) => line(s, tx(k), RY + 22, tx(k), RY + 78, K.rule, 5));
  const tick = line(s, tx(4), RY + 22, tx(4), RY + 78, K.gold, 8);

  const tIn = t0 + 0.1;
  drawIn(tl, [...kerbs, post], tIn, 0.6, 0.06);
  drawIn(tl, [ring, tape], tIn + 0.2, 0.6, 0.1);
  M.set([...lane, ...marks, walkArc, housing, button, lamp, ...old, tick], { opacity: 0 });
  tl.to([...lane, ...marks], { opacity: 1 }, tIn + 0.3, { dur: 0.4 });
  tl.to([walkArc, housing, button, lamp], { opacity: 1 }, tIn + 0.4, { dur: 0.4 });
  M.appear(tl, [ctlLab, walkLab, cycLab, latchLab, tapeLab, btnLab], tIn + 0.5, {
    dur: 0.5,
    stagger: 0.05,
  });
  tl.to(old, { opacity: 1 }, tIn + 0.8, { dur: 0.3, stagger: 0.08 });

  // the dial's hand, on a canvas: it sweeps round to the walk segment
  const tWalk = T.word(L, "waiting") + 0.05;
  const hand = C.canvas(
    tl,
    root,
    (ctx, t) => {
      const p = M.clamp((t - tIn) / (tWalk - tIn), 0, 1.15);
      const ang = (-90 + 290 * (p - 1)) * (Math.PI / 180); // at the top at tWalk
      ctx.strokeStyle = K.ink;
      ctx.lineWidth = 7;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(DR, DR);
      ctx.lineTo(DR + (DR - 34) * Math.cos(ang), DR + (DR - 34) * Math.sin(ang));
      ctx.stroke();
      ctx.fillStyle = K.ink;
      ctx.beginPath();
      ctx.arc(DR, DR, 11, 0, 6.283);
      ctx.fill();
    },
    { x: DX - DR, y: DY - DR, w: 2 * DR, h: 2 * DR },
  );
  M.set(hand.el, { opacity: 0 });
  tl.to(hand.el, { opacity: 1 }, tIn + 0.5, { dur: 0.4 });

  // the people: heads from above, arriving along the near footpath
  const spots = [
    [590, 425],
    [520, 380],
    [612, 330],
    [455, 430],
    [530, 300],
    [660, 432],
  ];
  const tFirst = T.word(L, "calls") - 0.6;
  const tMany = T.word(L, "most") - 0.3;
  const arrive = [tFirst, tMany, tMany + 0.3, tMany + 0.6, tMany + 0.9, tMany + 1.2];
  const people = spots.map(([x, y], i) => {
    const c = M.svg("circle", { cx: x, cy: y, r: 20, fill: K.ink }, s);
    M.set(c, { opacity: 0, x: i % 2 ? 420 : -460 });
    tl.to(c, { opacity: 1 }, arrive[i], { dur: 0.2 });
    tl.to(c, { x: 0 }, arrive[i], { dur: 0.6, ease: "out-cubic" });
    return c;
  });
  // presses: the first latches the call; two later presses change nothing
  const presses = [arrive[0] + 0.65, arrive[2] + 0.55, arrive[4] + 0.55];
  presses.forEach((t) => {
    tl.to(button, { fill: K.gold }, t, { dur: 0.08 });
    tl.to(button, { fill: K.ground }, t + 0.3, { dur: 0.2 });
  });
  tl.to(lamp, { fill: K.gold, stroke: K.gold }, presses[0] + 0.05, { dur: 0.15 });
  tl.to(tick, { opacity: 1 }, presses[0] + 0.12, { dur: 0.2 });
  // the walk: the segment lights, the call clears, the group crosses
  tl.to(walkArc, { stroke: K.gold }, tWalk, { dur: 0.2 });
  tl.to(walkLab, { color: K.gold }, tWalk, { dur: 0.2 });
  tl.to(lamp, { fill: K.ground, stroke: K.rule }, tWalk + 0.15, { dur: 0.2 });
  people.forEach((c, i) => {
    const to = 805 + (i % 3) * 26 - spots[i][1];
    tl.to(c, { y: to }, tWalk + 0.15 + i * 0.04, { dur: 0.8, ease: "in-out-cubic" });
  });

  return [root];
}

// ------------------------------------------------------------------ recipe
// The method as a recipe: four plain boxes under the paper's headings, joined
// by a conveyor; then the row lifts to a strip along the top.
export function recipe({ b, t0, t1, tl, S, T, W, H, scene, img }) {
  const K = inks(S);
  PIPE.K = K;
  const L = b.line;
  const row = M.layer(scene, 0, 0);
  PIPE.row = row;
  PIPE.home = { x: (W - RW) / 2, y: (H - BH) / 2 - 30 };
  PIPE.strip = { x: (W - RW * SS) / 2, y: 24 };
  M.set(row, { x: PIPE.home.x, y: PIPE.home.y });

  const s = M.svg("svg", { width: RW, height: BH, viewBox: `0 0 ${RW} ${BH}` }, row);
  Object.assign(s.style, { display: "block", overflow: "visible", position: "absolute" });
  PIPE.svg = s;

  // the belt: a lead-in from the left and a run in each gap, with a chevron
  const mid = BH / 2;
  const runs = [[-PIPE.home.x - 10, 0], ...[0, 1, 2].map((k) => [k * PITCH + BW, (k + 1) * PITCH])];
  PIPE.runs = runs;
  const belts = runs.flatMap(([x0, x1]) => [
    line(s, x0, mid - BELT, x1, mid - BELT, K.rule, 3, { "stroke-linecap": "butt" }),
    line(s, x0, mid + BELT, x1, mid + BELT, K.rule, 3, { "stroke-linecap": "butt" }),
  ]);
  // the conveyor's marks ride under the boxes, on a canvas built by `run`
  PIPE.beltLayer = M.layer(row, 0, 0);
  row.insertBefore(PIPE.beltLayer, s);

  PIPE.boxes = HEADS.map((h, k) => {
    const x = k * PITCH;
    const fill = M.svg("rect", { x, y: 0, width: BW, height: BH, fill: K.ground }, s);
    const path = M.svg(
      "path",
      { d: rectPath(x, 0, BW, BH), fill: "none", stroke: K.rule, "stroke-width": 3.5 },
      s,
    );
    M.set(path, { stroke: K.rule });
    const n = h.split("\n").length;
    const head = label(row, h, {
      x: x + BW / 2,
      y: BH / 2 - (n * 56 * 1.1) / 2,
      size: 56,
      weight: 300,
      align: "center",
      width: BW,
      lh: 1.1,
    });
    M.set(head, { color: K.ink });
    M.set(fill, { opacity: 0 });
    return { fill, path, head };
  });

  // the hand-off tags under the gaps: a count, and (full size only) its unit
  PIPE.tags = [0, 1, 2].map((k) => {
    const x = k * PITCH + BW + GAP / 2;
    const num = label(row, "", {
      x,
      y: BH + 22,
      size: 52,
      weight: 400,
      align: "center",
      width: 360,
    });
    const unit = label(row, "", {
      x,
      y: BH + 86,
      size: 34,
      align: "center",
      width: 360,
      color: "var(--video-text-2)",
    });
    return { num, unit };
  });

  const tIn = t0 + 0.1;
  PIPE.boxes.forEach((bx, k) => {
    tl.to(bx.fill, { opacity: 1 }, tIn + k * 0.3, { dur: 0.2 });
    drawIn(tl, bx.path, tIn + k * 0.3, 0.5);
    M.appear(tl, bx.head, tIn + k * 0.3 + 0.25, { dur: 0.4, y: 12 });
  });
  drawIn(tl, belts, tIn + 0.4, 0.4, 0.12);

  // up to the strip, ready for the first box to open
  const tLift = T.word(L, "steps") + 0.05;
  tl.to(row, { x: PIPE.strip.x, y: PIPE.strip.y, scale: SS }, tLift, {
    dur: 0.65,
    ease: "in-out-cubic",
  });

  // the panel and the pipe that joins it to the open box
  PIPE.panel = makePanel(scene);
  PIPE.rect = { x: 60, y: 215, w: W - 120, h: H - 215 - 20 };
  const pipeTop = PIPE.strip.y + BH * SS;
  PIPE.pipe = M.el("div", { class: "layer" }, scene);
  Object.assign(PIPE.pipe.style, {
    width: "3px",
    height: `${PIPE.rect.y - pipeTop}px`,
    background: "var(--video-accent)",
  });
  M.set(PIPE.pipe, { x: stripBox(0).x + stripBox(0).w / 2 - 1.5, y: pipeTop, opacity: 0 });

  return speaker(scene, img, b, tl, t0 + 0.1);
}

// ------------------------------------------------------------------ sites
// Sites opens: 38 crossings, scattered, then sorted into the paper's three
// site classes.
export function sites({ b, t0, t1, tl, S, T, W, H, scene }) {
  const K = inks(S);
  const L = b.line;
  focus(tl, 0, t0);
  const R = PIPE.rect;
  panelTo(tl, stripBox(0), R, t0 + 0.1, 0.6);
  tl.to(panelEls(), { opacity: 1 }, t0 + 0.1, { dur: 0.1 });
  tl.to(PIPE.pipe, { opacity: 1 }, t0 + 0.45, { dur: 0.25 });

  const root = M.layer(scene, 0, 0);
  const { s } = svgLayer(root, W, H);
  const head = label(root, "38 signalised pedestrian crossings", { x: 110, y: 240, size: 40 });
  const classes = [
    ["Mid-block", 16],
    ["Intersection", 14],
    ["School-zone", 8],
  ];
  const RY = [390, 545, 700];
  const IX = 560;
  const IP = 64;
  const icons = [];
  classes.forEach(([, n], c) => {
    for (let i = 0; i < n; i++) icons.push({ c, i });
  });
  // scattered: a jittered 10 x 4 grid over the panel
  const cells = icons.map((_, k) => k).sort((p, q) => M.hash(p + 500) - M.hash(q + 500));
  const els = icons.map((ic, k) => {
    const cell = cells[k];
    const sx = 200 + (cell % 10) * 160 + (M.hash(k * 3 + 1) - 0.5) * 70;
    const sy = 330 + Math.floor(cell / 10) * 130 + (M.hash(k * 3 + 2) - 0.5) * 50;
    const tx = IX + ic.i * IP;
    const ty = RY[ic.c];
    const g = M.svg("g", {}, s);
    M.svg(
      "rect",
      {
        x: -16,
        y: -24,
        width: 32,
        height: 48,
        rx: 6,
        fill: K.ground,
        stroke: K.rule,
        "stroke-width": 3,
      },
      g,
    );
    M.svg("circle", { cx: 0, cy: -3, r: 7, fill: K.ink }, g);
    M.set(g, { x: sx, y: sy, opacity: 0 });
    return { g, tx, ty, k };
  });
  const tShow = T.word(L, "Thirty-eight") + 0.05;
  const order = els.map((_, k) => k).sort((p, q) => M.hash(p + 90) - M.hash(q + 90));
  order.forEach((k, j) => {
    tl.fromTo(els[k].g, { opacity: 0 }, { opacity: 1 }, tShow + j * 0.018, { dur: 0.2 });
  });
  M.appear(tl, head, tShow, { dur: 0.4 });
  const tSort = T.word(L, "classes") - 0.15;
  els.forEach((e, k) =>
    tl.to(e.g, { x: e.tx, y: e.ty }, tSort + M.hash(k + 7) * 0.25, {
      dur: 0.6,
      ease: "in-out-cubic",
    }),
  );
  const labs = classes.flatMap(([name, n], c) => [
    label(root, name, { x: 110, y: RY[c] - 24, size: 40 }),
    label(root, String(n), { x: IX + n * IP - 6, y: RY[c] - 28, size: 48, weight: 400 }),
  ]);
  M.appear(tl, labs, tSort + 0.5, { dur: 0.4, stagger: 0.05, y: 10 });

  // the hand-off: 38 sites go on to Observation
  const tag = tagOf(0);
  tag.num.textContent = "38";
  tag.unit.textContent = "crossings";
  M.appear(tl, tag.num, t1 - 0.2, { dur: 0.4, y: 10 });
  return [root];
}

// ------------------------------------------------------------------ observe
// Observation opens: the hours run to 214 and one mark per kerb arrival fills
// a block, to 11,482.
const OBS = { cols: 170, rows: 68, x: 640, y: 305, p: 6.8, d: 4.4, n: 11482 };
const obsPos = (i) => [OBS.x + Math.floor(i / OBS.rows) * OBS.p, OBS.y + (i % OBS.rows) * OBS.p];

function arrivalsHead(root, T, L) {
  const num = label(root, "11,482", { x: OBS.x, y: 232, size: 52, weight: 400 });
  const unit = label(root, "kerb arrivals", {
    x: OBS.x + 215,
    y: 244,
    size: 38,
    color: "var(--video-text-2)",
  });
  return [num, unit];
}

export function observe({ b, t0, t1, tl, S, T, W, H, scene }) {
  const K = inks(S);
  const L = b.line;
  focus(tl, 1, t0);
  const R = PIPE.rect;
  const root = M.layer(scene, 0, 0);

  // the hours
  const hrs = label(root, "0", { x: 110, y: 290, size: 150, weight: 300 });
  const hrsLab = label(root, "hours of structured\nobservation", {
    x: 114,
    y: 470,
    size: 38,
    color: "var(--video-text-2)",
  });
  const bands = label(root, "06–09  09–11  11–15\n15–18  18–21", {
    x: 114,
    y: 600,
    size: 34,
    color: "var(--muted)",
  });
  const tHrs = T.word(L, "two", 2) - 0.1;
  M.appear(tl, [hrs, hrsLab], t0 + 0.4, { dur: 0.4, stagger: 0.1 });
  M.appear(tl, bands, T.word(L, "hours") + 0.2, { dur: 0.4 });
  countUp(tl, hrs, 214, tHrs, T.word(L, "hours") - tHrs + 0.1);

    // where the arrivals will go, then one mark each, filling column by column
  const { s } = svgLayer(root, W, H);
  const slot = M.svg(
    "path",
    {
      d: rectPath(OBS.x - 8, OBS.y - 8, OBS.cols * OBS.p + 10, OBS.rows * OBS.p + 10),
      fill: "none",
      stroke: K.muted,
      "stroke-width": 2,
      "stroke-dasharray": "10 8",
    },
    s,
  );
  M.set(slot, { opacity: 0 });
  tl.to(slot, { opacity: 1 }, t0 + 0.6, { dur: 0.4 });
  tl.to(slot, { opacity: 0 }, T.word(L, "eighty-two"), { dur: 0.4 });
  const tA = T.word(L, "logged");
  const tZ = T.word(L, "eighty-two") + 0.1;
  const [num, unit] = arrivalsHead(root, T, L);
  M.appear(tl, [num, unit], tA - 0.3, { dur: 0.4 });
  countUp(tl, num, OBS.n, tA, tZ - tA, (x) => figure(x), "in-out-quad");
  const cv = C.canvas(
    tl,
    root,
    (ctx, t) => {
      const p = M.clamp((t - tA) / (tZ - tA), 0, 1);
      const n = Math.round(OBS.n * M.ease("in-out-quad")(p));
      ctx.fillStyle = K.ink;
      for (let i = 0; i < n; i++) {
        const [x, y] = obsPos(i);
        ctx.fillRect(x - R.x, y - R.y, OBS.d, OBS.d);
      }
    },
    { x: R.x, y: R.y, w: R.w, h: R.h },
  );
  void cv;

  const tag = tagOf(1);
  tag.num.textContent = "11,482";
  tag.unit.textContent = "kerb arrivals";
  M.appear(tl, tag.num, t1 - 0.25, { dur: 0.4, y: 10 });
  return [root];
}

// ------------------------------------------------------------------ code
// Coding and agreement opens: the 11,482 marks fly from the block into the
// paper's categories, as bars of unit marks. The originating press turns gold
// at 31.9 per cent; the others take their shares.
const CATS = [
  { name: "Originating press", share: 0.319, value: "31.9%" },
  { name: "Delegated arrival", share: 0.176, value: "17.6%" },
  { name: "Redundant and\nreassurance presses", share: 0.24, value: "24.0%" },
  {
    name: "Inherited, fixed-cycle,\nabandoned, non-registering",
    share: null,
    value: null,
    small: true,
  },
  { name: "Post-hoc press", share: 0.031, value: "3.1%" },
];
const BAR = { x: 650, y: 298, rows: 19, p: 5, d: 3.6, gap: 22 };
const barY = (k) => BAR.y + k * (BAR.rows * BAR.p + BAR.gap);
// which category each arrival falls in (a seeded shuffle), and where it sits
// in its bar
function coded() {
  const counts = CATS.map((c) => (c.share ? Math.round(c.share * OBS.n) : 0));
  counts[3] = OBS.n - counts.reduce((a, v) => a + v, 0);
  const cat = counts.flatMap((n, k) => Array(n).fill(k));
  const r = C.rng(58);
  for (let i = cat.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [cat[i], cat[j]] = [cat[j], cat[i]];
  }
  const seen = CATS.map(() => 0);
  const dots = cat.map((k, i) => {
    const j = seen[k]++;
    const [sx, sy] = obsPos(i);
    return {
      k,
      sx,
      sy,
      tx: BAR.x + Math.floor(j / BAR.rows) * BAR.p,
      ty: barY(k) + (j % BAR.rows) * BAR.p,
      u: r(),
    };
  });
  return { dots, counts };
}
let CODED = null;

export function code({ b, t0, t1, tl, S, T, W, H, scene, img }) {
  const K = inks(S);
  const L = b.line;
  focus(tl, 2, t0);
  const R = PIPE.rect;
  CODED ??= coded();
  const { dots, counts } = CODED;
  const root = M.layer(scene, 0, 0);
  // carried over from Observation: the header and the full block are shown
  // from the moment the last scene starts to clear
  const head = arrivalsHead(root, T, L);
  tl.set(head, { opacity: 1 }, t0 - 0.45);

  const tFly = T.word(L, "sorted") - 0.05;
  const tOnly = T.word(L, "Only");
  const tGold = T.word(L, "originating");
  const tRest = T.word(L, "rest");
  const fly = M.ease("in-out-cubic");
  const cv = C.canvas(
    tl,
    root,
    (ctx, t) => {
      const dim = C.phase(t, tOnly, 0.4) * (1 - C.phase(t, tRest, 0.4));
      const g = C.phase(t, tGold, 0.4);
      // batch by style: ink for the others, ink then gold for the originating
      for (const pass of [0, 1, 2]) {
        if (pass === 0) {
          ctx.globalAlpha = 1 - 0.7 * dim;
          ctx.fillStyle = K.ink;
        } else if (pass === 1) {
          ctx.globalAlpha = 1 - g;
          ctx.fillStyle = K.ink;
        } else {
          ctx.globalAlpha = g;
          ctx.fillStyle = K.gold;
        }
        for (const d of dots) {
          if ((pass === 0) !== (d.k !== 0)) continue;
          const p = fly(M.clamp((t - (tFly + d.u * 1.7)) / 0.8, 0, 1));
          const x = M.lerp(d.sx, d.tx, p);
          const y = M.lerp(d.sy, d.ty, p);
          const sz = M.lerp(OBS.d, BAR.d, p);
          ctx.fillRect(x - R.x, y - R.y, sz, sz);
        }
      }
    },
    { x: R.x, y: R.y, w: R.w, h: R.h },
  );
  tl.set(cv.el, { opacity: 1 }, t0 - 0.45);
  M.set(cv.el, { opacity: 0 });
  tl.set(cv.el, { opacity: 1 }, t0 - 0.45);

  // the categories' names, right-aligned to the bars, and their shares
  const names = CATS.map((c, k) => {
    const n = c.name.split("\n").length;
    const size = c.small ? 31 : 36;
    return label(root, c.name, {
      x: BAR.x - 30,
      y: barY(k) + (BAR.rows * BAR.p) / 2 - (n * size * 1.15) / 2,
      size,
      align: "right",
      width: 560,
    });
  });
  const tNames = T.word(L, "nine") - 0.1;
  M.appear(tl, names, tNames, { dur: 0.4, stagger: 0.08, y: 10 });
  const others = names.slice(1);
  tl.to(others, { opacity: 0.35 }, tOnly, { dur: 0.4 });
  tl.to(others, { opacity: 1 }, tRest, { dur: 0.4 });
  tl.to(names[0], { color: K.gold }, tGold, { dur: 0.4 });

  const cueOf = [
    T.word(L, "thirty-one"),
    T.word(L, "delegate"),
    T.word(L, "again"),
    null,
    T.word(L, "press", 3),
  ];
  CATS.forEach((c, k) => {
    if (!c.value) return;
    const cols = Math.ceil(counts[k] / BAR.rows);
    const v = label(root, c.value, {
      x: BAR.x + cols * BAR.p + 26,
      y: barY(k) + (BAR.rows * BAR.p) / 2 - 30,
      size: 50,
      weight: k === 0 ? 400 : 300,
      color: k === 0 ? "var(--video-accent)" : "var(--video-text)",
    });
    M.appear(tl, v, cueOf[k] - 0.05, { dur: 0.4, y: 10 });
  });

  // the agreement on the double-coded tenth
  const stamp = M.layer(root, 1150, 772);
  const stampBox = M.el("div", { class: "layer" }, stamp);
  Object.assign(stampBox.style, {
    width: "650px",
    height: "78px",
    border: "2.5px solid var(--rule)",
  });
  label(stamp, "1,148 double-coded · Cohen’s κ = 0.83", { x: 24, y: 18, size: 34 });
  stamp.querySelectorAll(".layer").forEach((e) => M.set(e, { opacity: 1 }));
  M.set(stamp, { opacity: 0 });
  M.appear(tl, stamp, T.word(L, "categories") + 0.6, { dur: 0.4, scale: 1.04, y: 0 });

  const tag = tagOf(2);
  tag.num.textContent = "31.9%";
  tag.unit.textContent = "originating";
  M.set(tag.num, { color: K.gold });
  M.appear(tl, tag.num, t1 - 0.25, { dur: 0.4, y: 10 });
  return [root, ...speaker(scene, img, b, tl, t0 + 0.1)];
}

// ------------------------------------------------------------------ collapse
// Quantities opens: the arrivals are pressed down into a gold block of
// registered calls, and the paper's collapse factor fills in.
const AB = { x: 110, y: 290, cols: 150, p: 5, d: 3.6 };
const KB = { x: 110, y: 712, n: 4061 };
const aPos = (i) => [AB.x + (i % AB.cols) * AB.p, AB.y + Math.floor(i / AB.cols) * AB.p];
const kPos = (j) => [KB.x + (j % AB.cols) * AB.p, KB.y + Math.floor(j / AB.cols) * AB.p];

export function collapse({ b, t0, t1, tl, S, T, W, H, scene }) {
  const K = inks(S);
  const L = b.line;
  focus(tl, 3, t0);
  const R = PIPE.rect;
  const { dots } = CODED;
  const root = M.layer(scene, 0, 0);

  // the coded bars gather back into one block of arrivals
  const tGather = t0 + 0.1;
  const tPress = T.word(L, "held") - 0.1;
  const tCalls = T.word(L, "calls") + 0.1;
  const fly = M.ease("in-out-cubic");
  const ratio = KB.n / OBS.n;
  const cv = C.canvas(
    tl,
    root,
    (ctx, t) => {
      const gold0 = 1 - C.phase(t, tGather, 0.5);
      // the arrivals: from the bars into the block, then pale once pressed
      const press = C.phase(t, tPress, tCalls - tPress);
      for (const pass of [0, 1]) {
        ctx.fillStyle = pass ? K.gold : K.ink;
        for (let i = 0; i < dots.length; i++) {
          const d = dots[i];
          const isGold = d.k === 0;
          if (pass === 1 && !isGold) continue;
          ctx.globalAlpha = pass ? gold0 : isGold ? 1 - gold0 : 1;
          ctx.globalAlpha *= 1 - 0.78 * press;
          const p = fly(M.clamp((t - (tGather + d.u * 0.5)) / 0.7, 0, 1));
          const [ax, ay] = aPos(i);
          ctx.fillRect(M.lerp(d.tx, ax, p) - R.x, M.lerp(d.ty, ay, p) - R.y, AB.d, AB.d);
        }
      }
      // the press: each arrival travels down to the call it falls under; a
      // call shows gold once its first arrival lands
      ctx.globalAlpha = 1;
      if (t > tPress) {
        ctx.fillStyle = K.ink;
        let landed = 0;
        for (let i = 0; i < OBS.n; i++) {
          const delay = (Math.floor(i / AB.cols) / 77) * (tCalls - tPress - 0.6);
          const p = fly(M.clamp((t - tPress - delay) / 0.6, 0, 1));
          if (p <= 0 || p >= 1) {
            if (p >= 1) landed = Math.max(landed, Math.floor(i * ratio) + 1);
            continue;
          }
          const [ax, ay] = aPos(i);
          const [kx, ky] = kPos(Math.floor(i * ratio));
          ctx.fillRect(M.lerp(ax, kx, p) - R.x, M.lerp(ay, ky, p) - R.y, AB.d, AB.d);
        }
        ctx.fillStyle = K.gold;
        for (let j = 0; j < landed; j++) {
          const [kx, ky] = kPos(j);
          ctx.fillRect(kx - R.x, ky - R.y, AB.d, AB.d);
        }
      }
    },
    { x: R.x, y: R.y, w: R.w, h: R.h },
  );
  M.set(cv.el, { opacity: 0 });
  tl.set(cv.el, { opacity: 1 }, t0 - 0.45);

  const aLab = label(root, "11,482 kerb arrivals", { x: AB.x, y: 228, size: 40 });
  M.appear(tl, aLab, tGather + 0.4, { dur: 0.4 });
  // the call record, empty, then filling
  const kw = AB.cols * AB.p;
  const kh = Math.ceil(KB.n / AB.cols) * AB.p;
  const { s } = svgLayer(root, W, H);
  const slot = M.svg(
    "path",
    {
      d: rectPath(KB.x - 8, KB.y - 8, kw + 12, kh + 12),
      fill: "none",
      stroke: K.muted,
      "stroke-width": 2,
      "stroke-dasharray": "10 8",
    },
    s,
  );
  const tLog = T.word(L, "log");
  M.set(slot, { opacity: 0 });
  tl.to(slot, { opacity: 1 }, tLog - 0.1, { dur: 0.4 });
  const kLab = label(root, "Controller call records", {
    x: KB.x + kw + 34,
    y: KB.y - 4,
    size: 34,
    color: "var(--video-text-2)",
  });
  const kNum = label(root, "0", {
    x: KB.x + kw + 34,
    y: KB.y + 40,
    size: 56,
    weight: 400,
    color: "var(--video-accent)",
  });
  const kUnit = label(root, "calls", {
    x: KB.x + kw + 34 + 180,
    y: KB.y + 56,
    size: 38,
    color: "var(--video-accent)",
  });
  M.appear(tl, kLab, tLog - 0.1, { dur: 0.4 });
  M.appear(tl, [kNum, kUnit], tPress + 0.3, { dur: 0.3 });
  countUp(tl, kNum, KB.n, tPress + 0.3, tCalls - tPress - 0.3);

  // the collapse factor, as the paper defines it
  const FX = 1180;
  const lam = label(root, "λ =", { x: FX, y: 405, size: 96, weight: 300 });
  const numr = label(root, "11,482", {
    x: FX + 420,
    y: 330,
    size: 72,
    weight: 300,
    align: "center",
    width: 360,
  });
  const rule = M.el("div", { class: "layer" }, root);
  Object.assign(rule.style, { width: "300px", height: "3px", background: "var(--rule)" });
  M.set(rule, { x: FX + 270, y: 432, opacity: 0 });
  const den = label(root, "4,061", {
    x: FX + 420,
    y: 450,
    size: 72,
    weight: 300,
    align: "center",
    width: 360,
    color: "var(--video-accent)",
  });
  const eq = label(root, "=", { x: FX + 160, y: 600, size: 96, weight: 300 });
  const val = label(root, "2.83", {
    x: FX + 260,
    y: 572,
    size: 150,
    weight: 300,
    color: "var(--video-accent)",
  });
  const fLab = label(root, "collapse factor", { x: FX + 262, y: 760,
    size: 40,
    color: "var(--video-text-2)",
  });
  // built alongside the blocks: the arrivals over an empty slot for the calls,
  // which the count fills
  M.appear(tl, [lam, numr], tGather + 0.6, { dur: 0.4, stagger: 0.12 });
  tl.to(rule, { opacity: 1 }, tGather + 0.8, { dur: 0.3 });
  const denSlot = M.svg(
    "path",
    {
      d: rectPath(FX + 320, 455, 200, 80),
      fill: "none",
      stroke: K.muted,
      "stroke-width": 2,
      "stroke-dasharray": "10 8",
    },
    s,
  );
  M.set(denSlot, { opacity: 0 });
  tl.to(denSlot, { opacity: 1 }, tLog - 0.1, { dur: 0.4 });
  tl.to(denSlot, { opacity: 0 }, tCalls - 0.1, { dur: 0.3 });
  M.appear(tl, den, tCalls - 0.1, { dur: 0.4 });
  M.appear(tl, [eq, val], T.word(L, "two") - 0.05, { dur: 0.45, stagger: 0.1 });
  M.appear(tl, fLab, T.word(L, "collapse") - 0.05, { dur: 0.4 });
  return [root];
}

// ------------------------------------------------------------------ school
// Arrivals per call: one call mark per row, the people it stands for behind
// it, for the cells Figure 2's caption gives.
export function school({ b, t0, t1, tl, S, T, W, H, scene, img }) {
  const K = inks(S);
  const L = b.line;
  const root = M.layer(scene, 0, 0);
  const { s } = svgLayer(root, W, H);
  const head = label(root, "Arrivals per call", { x: 110, y: 240, size: 40 });
  const rows = [
    { cls: "Mid-block", band: "18–21", v: 1.2 },
    { cls: "School-zone", band: "06–09", v: 5.8 },
    { cls: "School-zone", band: "15–18", v: 6.4, gold: true },
  ];
  const RY = [390, 580, 770];
  const SQ = 650; // the call square's x
  const X0 = 740; // the first arrival cell's left edge
  const CP = 100; // cell pitch
  const CR = 38;
  const tGold = T.word(L, "one") - 0.05;
  const tSix = T.word(L, "six");
  const starts = [t0 + 0.4, t0 + 1.2, tGold];
  M.appear(tl, head, t0 + 0.2, { dur: 0.4 });

  const dimmable = [];
  rows.forEach((r, k) => {
    const g = M.svg("g", {}, s);
    const y = RY[k];
    const t = starts[k];
    const col = r.gold ? K.gold : K.ink;
    const name = label(root, r.cls, {
      x: 110,
      y: y - 46,
      size: 40,
      color: r.gold ? "var(--video-accent)" : "var(--video-text)",
    });
    const band = label(root, r.band, { x: 110, y: y + 4, size: 34, color: "var(--video-text-2)" });
    M.appear(tl, [name, band], t, { dur: 0.35, stagger: 0.05, y: 8 });
    const sq = M.svg("rect", { x: SQ - 34, y: y - 34, width: 68, height: 68, fill: K.ink }, g);
    M.set(sq, { opacity: 0 });
    tl.to(sq, { opacity: 1 }, t + 0.1, { dur: 0.25 });
    const eq = M.svg(
      "path",
      {
        d: `M${SQ + 48} ${y - 8} L${SQ + 70} ${y - 8} M${SQ + 48} ${y + 8} L${SQ + 70} ${y + 8}`,
        stroke: K.rule,
        "stroke-width": 4,
        fill: "none",
      }, g);
    M.set(eq, { opacity: 0 });
    tl.to(eq, { opacity: 1 }, t + 0.2, { dur: 0.25 });
    // whole people, then the fraction of one, clipped
    const whole = Math.floor(r.v);
    const frac = r.v - whole;
    const dt = r.gold ? (tSix - t - 0.3) / (whole + 1) : 0.09;
    for (let i = 0; i <= whole; i++) {
      if (i === whole && frac < 0.01) break;
      const cx = X0 + i * CP + CP / 2;
      const ring = M.svg(
        "circle",
        { cx, cy: y, r: CR, fill: "none", stroke: col, "stroke-width": 3 }, g);
      let fill;
      if (i < whole) {
        fill = M.svg("circle", { cx, cy: y, r: CR - 7, fill: col }, g);
      } else {
        const id = `frac-${k}`;
        const cp = M.svg("clipPath", { id }, s);
        M.svg("rect", { x: cx - CR, y: y - CR, width: 2 * CR * frac, height: 2 * CR }, cp);
        fill = M.svg("circle", { cx, cy: y, r: CR - 7, fill: col, "clip-path": `url(#${id})` }, g);
      }
      M.set([ring, fill], { opacity: 0 });
      tl.to([ring, fill], { opacity: 1 }, t + 0.3 + i * dt, { dur: 0.2 });
    }
    const vx = X0 + Math.ceil(r.v) * CP + 30;
    const val = label(root, r.v.toFixed(1), {
      x: vx,
      y: y - 44,
      size: 76,
      weight: 300,
      color: r.gold ? "var(--video-accent)" : "var(--video-text)",
    });
    M.appear(tl, val, r.gold ? tSix : t + 0.4 + whole * dt, { dur: 0.35, y: 8 });
      if (!r.gold) dimmable.push(g, name, band, val);
  });

  // the cell the renewal program looks at stays lit
  const tComp = T.word(L, "compressed");
  tl.to(dimmable, { opacity: 0.3 }, tComp - 0.05, { dur: 0.5 });
  return [root, ...speaker(scene, img, b, tl, t0 + 0.1)];
}

// ------------------------------------------------------------------ rank
// The renewal ranking, on calls and on observed arrivals: fourteen sites
// change decile, and the site with the highest collapse factor runs from 31
// to 4. The other sites' places are schematic; the counts are the paper's.
// ARR lists the sites (by their rank on calls) in their order on arrivals.
const ARR = [
  1, 2, 3, 31, 4, 5, 6, 7, 8, 9, 11, 10, 12, 13, 14, 17, 16, 20, 15, 21, 18, 19, 22, 23, 24, 25, 26,
  27, 28, 29, 30, 32, 33, 38, 35, 36, 34, 37,
];
export function rank({ b, t0, t1, tl, S, T, W, H, scene }) {
  const K = inks(S);
  const L = b.line;
  const N = 38;
  const dec = (r) => Math.floor(((r - 1) * 10) / N);
  const onArr = new Map(ARR.map((site, k) => [site, k + 1]));
  const movers = [...onArr].filter(([site, r]) => dec(site) !== dec(r)).map(([site]) => site);
  if (movers.length !== 14 || onArr.get(31) !== 4) throw new Error("rank: the paper's moves");

  const root = M.layer(scene, 0, 0);
  const { s } = svgLayer(root, W, H);
  const LX = 640;
  const RX = 1280;
  const Y0 = 305;
  const DY = 14.4;
  const y = (r) => Y0 + (r - 1) * DY;
  const hL = label(root, "Ranked on calls per hour", {
    x: LX,
    y: 232,
    size: 38,
    align: "center",
    width: 560,
  });
  const hR = label(root, "Ranked on observed arrivals", {
    x: RX,
    y: 232,
    size: 38,
    align: "center",
    width: 560,
  });
  const ends = [
    label(root, "1", {
      x: LX - 40,
      y: y(1) - 20,
      size: 32,
      align: "right",
      width: 80,
      color: "var(--muted)",
    }),
    label(root, "38", {
      x: LX - 40,
      y: y(38) - 20,
      size: 32,
      align: "right",
      width: 80,
      color: "var(--muted)",
    }),
    
    
  ];
  const dotsL = [];
  const dotsR = [];
  for (let r = 1; r <= N; r++) {
    dotsL.push(M.svg("circle", { cx: LX, cy: y(r), r: 5, fill: K.ink }, s));
    dotsR.push(M.svg("circle", { cx: RX, cy: y(r), r: 5, fill: K.ink }, s));
  }
  const links = new Map();
  for (let site = 1; site <= N; site++) {
    if (site === 31) continue;
    links.set(site, line(s, LX + 10, y(site), RX - 10, y(onArr.get(site)), K.hair, 2.5));
  }
  const gold = line(s, LX + 10, y(31), RX - 10, y(4), K.gold, 6);
  M.set([...dotsL, ...dotsR], { opacity: 0 });

  const tL = t0 + 0.15;
  M.appear(tl, [hL, ends[0], ends[1]], tL, { dur: 0.4 });
  tl.to(dotsL, { opacity: 1 }, tL + 0.1, { dur: 0.15, stagger: 0.012 });
  const tR = T.word(L, "arrivals") - 0.1;
  M.appear(tl, hR, tR, { dur: 0.4 });
  tl.to(dotsR, { opacity: 1 }, tR + 0.1, { dur: 0.15, stagger: 0.012 });
  drawIn(tl, [...links.values()], tR + 0.5, 0.6, 0.008);
  const t14 = T.word(L, "fourteen");
  movers
    .filter((m) => m !== 31)
    .forEach((m, i) =>
      tl.to(links.get(m), { stroke: K.rule, strokeWidth: 4 }, t14 + i * 0.05, { dur: 0.3 }),
    );
  // the fourteenth mover: the site with the highest collapse factor
  const tFrom = T.word(L, "from") - 0.05;
  drawIn(tl, gold, tFrom, 0.9);
  tl.to([dotsL[30], dotsR[3]], { fill: K.gold }, tFrom, { dur: 0.3 });
  const l31 = label(root, "31", {
    x: LX - 26,
    y: y(31) - 30,
    size: 48,
    align: "right",
    width: 120,
    color: "var(--video-accent)",
  });
  const l4 = label(root, "4", {
    x: RX + 26,
    y: y(4) - 30,
    size: 48,
    width: 80,
    color: "var(--video-accent)",
  });
  const lam = label(root, "Highest collapse\nfactor: 7.3", {
    x: RX + 120,
    y: y(4) - 30,
    size: 36,
    color: "var(--video-accent)",
  });
  M.appear(tl, l31, T.word(L, "thirty-one") - 0.05, { dur: 0.35, y: 8 });
  M.appear(tl, [l4, lam], T.word(L, "four") - 0.05, { dur: 0.35, y: 8, stagger: 0.15 });
  return [root];
}

// ------------------------------------------------------------------ run
// The panel folds back into its box and the row comes down to full size as a
// running pipeline: marks travel the conveyor, each hand-off carries its
// count, and the last box prints the result in gold.
export function run({ b, t0, t1, tl, S, T, W, H, scene, img }) {
  const K = inks(S);
  const L = b.line;
  const R = PIPE.rect;
  const row = PIPE.row;
  // fold the panel back into Quantities
  panelTo(tl, R, stripBox(3), t0 + 0.05, 0.45);
  tl.to(panelEls(), { opacity: 0 }, t0 + 0.45, { dur: 0.15 });
  focus(tl, null, t0 + 0.4);
  const tDown = t0 + 0.5;
  const fullY = 170;
  tl.to(row, { x: PIPE.home.x, y: fullY, scale: 1 }, tDown, { dur: 0.75, ease: "in-out-cubic" });
  const tUp = tDown + 0.75;
  PIPE.tags.forEach((g, k) => M.appear(tl, g.unit, tUp + 0.1 + k * 0.15, { dur: 0.4, y: 8 }));

  // the conveyor's marks, under the boxes: arrivals on the first runs, the
  // originating presses (gold) between Coding and Quantities
  const mid = BH / 2;
  const x0 = -PIPE.home.x - 10;
  const belt = C.canvas(
    tl,
    PIPE.beltLayer,
    (ctx, t) => {
      const v = 140; // px per second
      const tt = Math.max(0, t - tUp);
      PIPE.runs.forEach(([a, z], k) => {
        const gold = k === 3;
        const step = gold ? 46 : 26;
        ctx.fillStyle = gold ? K.gold : K.ink;
        const off = (tt * v) % step;
        for (let x = a - step + off; x < z; x += step) {
          if (x < a) continue;
          ctx.beginPath();
          ctx.arc(x - x0, mid, gold ? 8 : 6, 0, 6.283);
          ctx.fill();
        }
      });
    },
    { x: x0, y: 0, w: RW - x0, h: BH },
  );
  M.set(belt.el, { opacity: 0 });
  tl.to(belt.el, { opacity: 1 }, tUp, { dur: 0.4 });

  // the ticket Quantities prints: the paper's result
  const TW = 760;
  const tk = M.layer(row, 3 * PITCH + BW - TW, BH + 150);
  const tkBox = M.el("div", { class: "layer" }, tk);
  Object.assign(tkBox.style, {
    width: `${TW}px`,
    height: "340px",
    border: "3px solid var(--video-accent)",
    background: "var(--video-ground)",
  });
  const k1 = label(tk, "Ranked on observed arrivals", {
    x: 34,
    y: 26,
    size: 36,
    color: "var(--video-text-2)",
  });
  const k2 = label(tk, "31 → 4", {
    x: 34,
    y: 68,
    size: 130,
    weight: 300,
    color: "var(--video-accent)",
  });
  const k3 = label(tk, "14 of 38 sites move\nat least one decile", { x: 34, y: 240, size: 34 });
  [k1, k2, k3].forEach((e) => M.set(e, { opacity: 1 }));
  // printed: it slides out from under the box
  M.set(tk, { opacity: 0 });
  const tPrint = T.word(L, "Read") - 0.1;
  tl.fromTo(tk, { opacity: 0, y: BH - 190 }, { opacity: 1, y: BH + 150 }, tPrint, {
    dur: 0.8,
    ease: "out-cubic",
  });
  // then to the middle, under the whole row
  tl.to(tk, { x: (RW - TW) / 2 }, tPrint + 1.1, { dur: 0.7, ease: "in-out-cubic" });
  row.insertBefore(tk, PIPE.svg);

  return [row, belt.el, ...speaker(scene, img, b, tl, t0 + 0.1)];
}
