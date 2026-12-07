// Replan Fast, Commit Slowly, Explained: the scenes this video draws for itself
// (beats.js calls one export per `scene` beat in spec.json). Every number on
// screen is the paper's (slop-paper-how-often-a-jw8dzm): the simulated means
// are Figure 1's points (the endpoints and the rule's 0.06--0.13 range are in
// Section 6.1's text; the four middle ink points are read off the figure's
// vector geometry), the hardware values Table 1's. The corridor, the cost trace
// and the control panel are schematic: the trace is a seeded AR(1) sequence
// with the paper's lag-one correlation at 5 Hz (Equation 1, tau_c = 0.18 s),
// precomputed here, and stands for no measured run.

import * as M from "./kit/motion/motion.js";
import * as C from "./kit/motion/canvas.js";
import { figure } from "./kit/beats.js";

// ---------------------------------------------------------------- the data
const RATES = ["0.5 Hz", "1 Hz", "2 Hz", "5 Hz", "10 Hz", "20 Hz"];
const CHEAPER = [0.21, 0.38, 0.71, 1.46, 2.31, 3.12]; // Figure 1, black
const RULE = [0.06, 0.08, 0.09, 0.11, 0.12, 0.13]; // Figure 1, gold
// Table 1: hesitation (s, median per pass) and clearance (m, fifth percentile)
const HESITATION = { "5 Hz": [3.9, 1.2], "20 Hz": [6.1, 1.1] };
const CLEARANCE = { "5 Hz": [0.47, 0.44], "20 Hz": [0.49, 0.45] };
// the schematic cost difference (left cheaper > 0), one value per replan:
// mu + e_k, e an AR(1) sequence with rho = exp(-1 / (5 Hz * 0.18 s)), seed 25
const TRACE = [
  0.78, 0.42, 1.54, -0.47, 0.04, 1.72, 1.27, 0.47, -0.92, 0.93, 0.93, 1.04, 1.86, -0.57, 0.58, 1.11,
  0.38, -0.17, -0.88, 0.11,
];
const BAND = 1.08; // the rule's threshold on the same scale: no sample reaches -BAND

// ---------------------------------------------------------------- geometry
// the corridor scenes share one layout, so a cut between them is a match cut
const CX0 = 140; // corridor, left to right
const CX1 = 1240;
const WT = 70; // walls
const WB = 390;
const MID = 230; // centre line
const DISC = 73; // the walker's inflated disc, 0.55 m at 2.4 m to 320 px
const SIDE = DISC + 28; // the path's offset from the walker
const TR = { x0: 420, x1: 1240, zero: 650, k: 70 }; // the trace: px per unit
const PANEL = { x: 1320, y: 210, w: 540, h: 620 };
const tickX = (k) => TR.x0 + (k * (TR.x1 - TR.x0)) / (TRACE.length - 1);
const traceY = (v) => TR.zero - v * TR.k;

// the chart scenes: six rows, one per replanning rate
const rowY = (k) => 130 + k * 110;
const AX0 = 300; // x of zero reversals
const PER = 455; // px per reversal
const AXY = 750; // the x axis
const vx = (v) => AX0 + v * PER;

// ---------------------------------------------------------------- helpers
const ink = "var(--video-text)";
const gold = "var(--video-accent)";
const muted = "var(--muted)";
const hairline = "var(--hairline)";

function svgLayer(scene, W, H) {
  const d = M.layer(scene, 0, 0);
  const s = M.svg("svg", { width: W, height: H, viewBox: `0 0 ${W} ${H}` }, d);
  Object.assign(s.style, { overflow: "visible", display: "block" });
  return { d, s };
}
function shape(parent, tag, attrs, style = {}) {
  const e = M.svg(tag, attrs, parent);
  Object.assign(e.style, style);
  return e;
}
function label(parent, s, x, y, { size = 36, weight = 400, color = ink, anchor = "start" } = {}) {
  const e = M.svg("text", { x, y, "text-anchor": anchor, text: s }, parent);
  Object.assign(e.style, { fontSize: `${size}px`, fontWeight: weight, fill: color });
  return e;
}
// a path drawn on by its dash, whatever its d later becomes
function drawable(e) {
  e.setAttribute("pathLength", 1);
  Object.assign(e.style, { strokeDasharray: "1 2", strokeDashoffset: "1" });
  return e;
}
const drawIn = (tl, els, t, dur = 0.6, stagger = 0) =>
  tl.to(els, { strokeDashoffset: 0 }, t, { dur, stagger, ease: "out-cubic" });
const hidden = (els) => M.set(els, { opacity: 0 });
const ph = (t, t0, dur, e = "in-out-cubic") => C.phase(t, t0, dur, e);

// the researcher speaking, top right: their headshot, name and school
function speaker(scene, A, img, ref) {
  const who = A.people[ref.headshot];
  const box = M.layer(scene, PANEL.x, 34);
  const face = img(ref);
  face.classList.add("headshot");
  Object.assign(face.style, {
    position: "absolute",
    left: "0px",
    top: "0px",
    width: "120px",
    height: "120px",
  });
  box.appendChild(face);
  const name = M.el("div", { text: who.name }, box);
  Object.assign(name.style, {
    position: "absolute",
    left: "146px",
    top: "4px",
    fontSize: "42px",
    fontWeight: "400",
    whiteSpace: "nowrap",
  });
  const school = M.el("div", { text: who.school }, box);
  Object.assign(school.style, {
    position: "absolute",
    left: "146px",
    top: "58px",
    width: "390px",
    fontSize: "34px",
    lineHeight: "1.2",
    color: "var(--video-text-2)",
  });
  hidden(box);
  return box;
}

// side(t): +1 passing left (above the walker), -1 right, eased between, from a
// starting side and a list of [time, side] switches
function sideFn(start, switches, dur = 0.16) {
  const e = M.ease("in-out-cubic");
  return (t) => {
    let s = start;
    for (const [at, to] of switches) {
      if (t <= at) break;
      s = M.lerp(s, to, e(M.clamp((t - at) / dur, 0, 1)));
    }
    return s;
  };
}

// ---------------------------------------------------------------- the rig
// The corridor seen from above, its replan ticks and the cost trace below, and
// the planner's control panel at the right. `motion(t)` gives the robot's and
// the walker's positions and the passing side at t; tl.draw keeps the path,
// the robot and its trail on them.
function rig(tl, scene, W, H, motion, { trace = null, trail = false } = {}) {
  const { d, s } = svgLayer(scene, W, H);
  const parts = {};

  // corridor
  parts.walls = [WT, WB].map((y) =>
    drawable(
      shape(
        s,
        "path",
        { d: `M${CX0},${y} L${CX1},${y}`, fill: "none" },
        {
          stroke: ink,
          strokeWidth: "4px",
        },
      ),
    ),
  );
  parts.centre = shape(
    s,
    "line",
    { x1: CX0, y1: MID, x2: CX1, y2: MID },
    {
      stroke: hairline,
      strokeWidth: "2px",
      strokeDasharray: "14 12",
    },
  );
  const dim = M.svg("g", {}, s);
  shape(dim, "line", { x1: 108, y1: WT, x2: 108, y2: WB }, { stroke: muted, strokeWidth: "2px" });
  for (const y of [WT, WB])
    shape(dim, "line", { x1: 96, y1: y, x2: 120, y2: y }, { stroke: muted, strokeWidth: "2px" });
  label(dim, "2.4 m", 96, MID + 12, { anchor: "end", size: 34, color: "var(--video-text-2)" });
  parts.dim = dim;

  // the path, the walker and its disc, the robot and its trail
  parts.trail = shape(
    s,
    "path",
    { fill: "none" },
    {
      stroke: muted,
      strokeWidth: "3px",
      strokeLinecap: "round",
    },
  );
  parts.path = shape(
    s,
    "path",
    { fill: "none" },
    {
      stroke: ink,
      strokeWidth: "4px",
      strokeLinecap: "round",
    },
  );
  drawable(parts.path);
  parts.walker = M.svg("g", {}, s);
  const disc = shape(
    parts.walker,
    "circle",
    { r: DISC, fill: "none" },
    {
      stroke: muted,
      strokeWidth: "2.5px",
      strokeDasharray: "10 9",
    },
  );
  const body = shape(parts.walker, "circle", { r: 16 }, { fill: ink });
  parts.robot = M.svg("g", {}, s);
  const hull = shape(
    parts.robot,
    "circle",
    { r: 27 },
    {
      fill: "var(--video-ground)",
      stroke: ink,
      strokeWidth: "4px",
    },
  );
  const nose = shape(
    parts.robot,
    "line",
    {},
    { stroke: ink, strokeWidth: "4px", strokeLinecap: "round" },
  );

  // replan ticks along the trace's zero line, and the trace's own marks
  parts.ticksLabel = label(s, "Replans", CX0, TR.zero + 10, { color: "var(--video-text-2)" });
  parts.ticks = TRACE.map((_, k) =>
    shape(
      s,
      "line",
      { x1: tickX(k), y1: TR.zero - 13, x2: tickX(k), y2: TR.zero + 13 },
      {
        stroke: ink,
        strokeWidth: "3px",
      },
    ),
  );
  parts.zero = drawable(
    shape(
      s,
      "path",
      { d: `M${TR.x0},${TR.zero} L${TR.x1},${TR.zero}`, fill: "none" },
      {
        stroke: hairline,
        strokeWidth: "3px",
      },
    ),
  );
  parts.axisLabels = [
    label(s, "Left cheaper", CX0, traceY(1.6) + 10, { color: "var(--video-text-2)" }),
    label(s, "Right cheaper", CX0, traceY(-1.6) + 10, { color: "var(--video-text-2)" }),
  ];
  parts.band = shape(
    s,
    "rect",
    {
      x: TR.x0,
      y: traceY(BAND),
      width: TR.x1 - TR.x0,
      height: 2 * BAND * TR.k,
    },
    { fill: gold, fillOpacity: "0.16" },
  );
  parts.bandEdges = [BAND, -BAND].map((v) =>
    shape(
      s,
      "line",
      { x1: TR.x0, y1: traceY(v), x2: TR.x1, y2: traceY(v) },
      {
        stroke: gold,
        strokeWidth: "3px",
        strokeDasharray: "12 10",
      },
    ),
  );
  parts.trace = shape(
    s,
    "path",
    { fill: "none" },
    {
      stroke: ink,
      strokeWidth: "3.5px",
      strokeLinejoin: "round",
    },
  );
  parts.head = shape(s, "circle", { r: 9 }, { fill: ink });

  // the panel
  const P = M.svg("g", {}, s);
  shape(
    P,
    "rect",
    { x: PANEL.x, y: PANEL.y, width: PANEL.w, height: PANEL.h, rx: 6, fill: "none" },
    {
      stroke: hairline,
      strokeWidth: "3px",
    },
  );
  const px = PANEL.x + 36;
  const pr = PANEL.x + PANEL.w - 36;
  const slider = (y, at, active) => {
    const track = shape(
      P,
      "rect",
      { x: px, y: y - 3, width: pr - px, height: 6, rx: 3 },
      {
        fill: hairline,
      },
    );
    const fill = shape(
      P,
      "rect",
      { x: px, y: y - 3, width: pr - px, height: 6, rx: 3 },
      {
        fill: active ? ink : gold,
      },
    );
    M.set(fill, { scaleX: at, transformOrigin: "0% 50%" });
    const knob = shape(P, "circle", { cx: px, cy: y, r: 15 }, { fill: active ? ink : gold });
    M.set(knob, { x: at * (pr - px) });
    return { track, fill, knob, len: pr - px, x: px, y };
  };
  const rows = [PANEL.y + 70, PANEL.y + 220, PANEL.y + 370, PANEL.y + 520];
  label(P, "Replanning rate", px, rows[0]);
  label(P, "5 Hz", pr, rows[0], { anchor: "end", size: 44, weight: 300 });
  // 5 Hz on a log scale from 0.5 to 20 Hz
  parts.rate = slider(rows[0] + 52, Math.log(10) / Math.log(40), true);
  label(P, "Commitment rule", px, rows[1]);
  const sw = { x: px, y: rows[1] + 26, w: 100, h: 52 };
  shape(
    P,
    "rect",
    { x: sw.x, y: sw.y, width: sw.w, height: sw.h, rx: 26, fill: "none" },
    {
      stroke: ink,
      strokeWidth: "3px",
    },
  );
  parts.on = shape(
    P,
    "rect",
    { x: sw.x, y: sw.y, width: sw.w, height: sw.h, rx: 26 },
    { fill: gold },
  );
  parts.knob = shape(P, "circle", { cx: sw.x + 26, cy: sw.y + 26, r: 17 }, { fill: ink });
  parts.offText = label(P, "Off", pr, rows[1], {
    anchor: "end",
    size: 44,
    weight: 300,
    color: "var(--video-text-2)",
  });
  parts.onText = label(P, "On", pr, rows[1], {
    anchor: "end",
    size: 44,
    weight: 300,
    color: "var(--video-accent-2)",
  });
  parts.switch = { x: sw.x + sw.w / 2, y: sw.y + sw.h / 2, travel: sw.w - 52 };
  parts.ruleRows = [M.svg("g", {}, P), M.svg("g", {}, P)];
  label(parts.ruleRows[0], "Threshold", px, rows[2]);
  parts.thresholdValue = label(parts.ruleRows[0], "12%", pr, rows[2], {
    anchor: "end",
    size: 44,
    weight: 300,
  });
  label(parts.ruleRows[1], "Minimum dwell", px, rows[3]);
  parts.dwellValue = label(parts.ruleRows[1], "1.0 s", pr, rows[3], {
    anchor: "end",
    size: 44,
    weight: 300,
  });
  // threshold on 0--30% and dwell on 0--2 s, the ranges the paper's Section 6.3 varies
  const g0 = M.svg("g", {}, parts.ruleRows[0]);
  const g1 = M.svg("g", {}, parts.ruleRows[1]);
  const mk = (g, y) => {
    const r = slider(y, 0, false);
    for (const e of [r.track, r.fill, r.knob]) g.appendChild(e);
    return r;
  };
  parts.threshold = mk(g0, rows[2] + 52);
  parts.dwell = mk(g1, rows[3] + 52);
  parts.panel = P;

  // state that follows t
  tl.draw((t) => {
    const m = motion(t);
    const ys = m.wy - m.side * SIDE;
    const a = (m.wx - m.rx) * 0.45;
    parts.path.setAttribute(
      "d",
      `M${m.rx + 30},${m.ry} C${m.rx + 30 + a},${m.ry} ${m.wx - 200},${ys} ${m.wx},${ys} S${CX1 - 130},${MID} ${CX1},${MID}`,
    );
    hull.setAttribute("cx", m.rx);
    hull.setAttribute("cy", m.ry);
    nose.setAttribute("x1", m.rx);
    nose.setAttribute("y1", m.ry);
    nose.setAttribute("x2", m.rx + 22);
    nose.setAttribute("y2", m.ry + (m.heading ?? 0) * 22);
    body.setAttribute("cx", m.wx);
    body.setAttribute("cy", m.wy);
    disc.setAttribute("cx", m.wx);
    disc.setAttribute("cy", m.wy);
    if (trail && m.trail) parts.trail.setAttribute("d", m.trail);
    if (trace) {
      const { d: td, hx, hy } = trace(t);
      parts.trace.setAttribute("d", td);
      parts.head.setAttribute("cx", hx);
      parts.head.setAttribute("cy", hy);
    }
  });
  return { d, s, parts };
}

// the trace drawn up to t, sample k at times[k]: its path and its head
function traceAt(times) {
  return (t) => {
    const pts = [];
    for (let k = 0; k < TRACE.length; k++) {
      if (t < times[k]) {
        if (k > 0) {
          const p = M.clamp((t - times[k - 1]) / (times[k] - times[k - 1]), 0, 1);
          pts.push([
            M.lerp(tickX(k - 1), tickX(k), p),
            M.lerp(traceY(TRACE[k - 1]), traceY(TRACE[k]), p),
          ]);
        }
        break;
      }
      pts.push([tickX(k), traceY(TRACE[k])]);
    }
    if (!pts.length) return { d: "", hx: -50, hy: -50 };
    const [hx, hy] = pts.at(-1);
    return { d: `M${pts.map((p) => p.join(",")).join(" L")}`, hx, hy };
  };
}

// a pass: the robot moving from x 220 to 520 and the walker from 1000 to 880
// over [a, b], with the robot's weave following the passing side
function pass(a, b, side, { wy = () => MID } = {}) {
  const e = M.ease("in-out-quad");
  const at = (t) => {
    const p = e(M.clamp((t - a) / (b - a), 0, 1));
    const s = side(t);
    return {
      rx: M.lerp(220, 520, p),
      ry: MID - ((side(t) + side(t - 0.1) + side(t - 0.2) + side(t - 0.3)) / 4) * 24,
      wx: M.lerp(1000, 880, p),
      wy: wy(t),
      side: s,
    };
  };
  return (t) => {
    const m = at(t);
    // the heading leans the way the robot is moving sideways
    m.heading = M.clamp((at(t - 0.05).ry - m.ry) / -6, -0.8, 0.8) * -1;
    if (t > a) {
      const pts = [];
      for (let u = a; u < t; u += 0.04) {
        const q = at(u);
        pts.push(`${q.rx.toFixed(1)},${q.ry.toFixed(1)}`);
      }
      pts.push(`${m.rx},${m.ry}`);
      m.trail = `M${pts.join(" L")}`;
    }
    return m;
  };
}

// --------------------------------------------------------------- the scenes

// line 1: the corridor, the robot and the walker, the path drawn on, a replan
// tick at every redraw, and one switch of side on "decides"
export function corridor({ b, t0, t1, tl, T, W, H, scene, cue }) {
  const tPath = cue(b.at);
  const tFlip = cue(b.flip);
  const tTicks = T.word(b.line, "many");
  const side = sideFn(-1, [[tFlip, 1]], 0.35);
  const R = rig(tl, scene, W, H, (t) => ({
    rx: 220,
    ry: MID,
    wx: 1000,
    wy: MID - 30,
    side: side(t),
  }));
  const p = R.parts;
  const next = t1 + 0.45; // the flip scene's first frame: the rig hands over there
  hidden([p.centre, p.dim, p.walker, p.robot, p.panel, p.ticksLabel, ...p.ticks]);
  hidden([
    p.zero,
    ...p.axisLabels,
    p.band,
    ...p.bandEdges,
    p.trace,
    p.head,
    p.trail,
    p.on,
    p.onText,
  ]);
  M.set(p.ruleRows, { opacity: 0.35 });
  drawIn(tl, p.walls, t0 + 0.1, 0.8, 0.1);
  M.appear(tl, [p.centre, p.dim], t0 + 0.6, { dur: 0.5, y: 0 });
  M.appear(tl, p.panel, t0 + 0.8, { dur: 0.6, y: 16 });
  M.appear(tl, p.robot, T.word(b.line, "planner") - 0.1, { dur: 0.4, y: 0, scale: 0.6 });
  M.appear(tl, p.walker, T.word(b.line, "planner") + 0.25, { dur: 0.4, y: 0, scale: 0.6 });
  drawIn(tl, p.path, tPath, 0.7);
  M.appear(tl, p.ticksLabel, tTicks - 0.2, { dur: 0.4, y: 0 });
  p.ticks.forEach((k, i) =>
    tl.fromTo(k, { opacity: 0 }, { opacity: 1 }, tTicks + i * 0.17, { dur: 0.08 }),
  );
  tl.set(R.d, { opacity: 0 }, next);
  return [];
}

// line 2: the same corridor; the walker steps to the centre line, the cost
// difference traces out over the replan ticks, and every sign change swaps the
// passing side, so the robot weaves
export function flip({ b, t0, t1, tl, T, W, H, A, scene, img, cue }) {
  const tCentre = cue(b.at);
  const tNoise = cue(b.noise);
  const tEnd = T.word(b.line, b.weave) + 0.1;
  const times = TRACE.map((_, k) => M.lerp(tNoise, tEnd, k / (TRACE.length - 1)));
  const switches = [];
  for (let k = 1; k < TRACE.length; k++)
    if (Math.sign(TRACE[k]) !== Math.sign(TRACE[k - 1]))
      switches.push([times[k], Math.sign(TRACE[k])]);
  const side = sideFn(1, switches, 0.14);
  const e = M.ease("in-out-cubic");
  const wy = (t) => M.lerp(MID - 30, MID, e(M.clamp((t - tCentre) / 0.7, 0, 1)));
  const R = rig(tl, scene, W, H, pass(tNoise, tEnd + 0.2, side, { wy }), {
    trace: traceAt(times),
    trail: true,
  });
  const p = R.parts;
  hidden(R.d);
  tl.set(R.d, { opacity: 1 }, t0); // the corridor scene's last frame, continued
  hidden([...p.axisLabels, p.band, ...p.bandEdges, p.on, p.onText, p.head]);
  M.set(p.ruleRows, { opacity: 0.35 });
  M.set(p.walls, { strokeDashoffset: 0 });
  M.set(p.path, { strokeDashoffset: 0 });
  hidden(p.ticksLabel);
  const who = speaker(scene, A, img, b.speaker);
  M.appear(tl, who, t0 + 0.15, { dur: 0.5, y: 12 });
  // the ticks' label gives way to the trace's
  tl.set(p.ticksLabel, { opacity: 1 }, t0);
  M.vanish(tl, p.ticksLabel, T.word(b.line, "both") - 0.2, { dur: 0.3 });
  drawIn(tl, p.zero, T.word(b.line, "both"), 0.6);
  M.appear(tl, p.axisLabels, T.word(b.line, "cost"), { dur: 0.5, y: 0, stagger: 0.15 });
  tl.set(p.head, { opacity: 1 }, tNoise);
  // each switch of side lights its replan tick
  switches.forEach(([at], n) => {
    const k = times.indexOf(at);
    const m = shape(
      R.s,
      "line",
      { x1: tickX(k), y1: TR.zero - 22, x2: tickX(k), y2: TR.zero + 22 },
      {
        stroke: gold,
        strokeWidth: "6px",
        strokeLinecap: "round",
      },
    );
    hidden(m);
    tl.to(m, { opacity: 1 }, at, { dur: 0.1 });
    return m;
  });
  return [R.d, who];
}

// lines 3 and 4, the centrepiece: 24,000 simulated passes as dots in twelve
// blocks of 2,000 (six rates by two rules), the counts beside them; then the
// ink blocks collapse into Figure 1's points along a drawn axis, 0.5 Hz on
// "half" to 20 Hz on "twenty", and the ends are labelled as they are said
export function chart({ b, t0, t1, tl, T, S, W, H, scene }) {
  const L3 = b.line;
  const L4 = b.line + 1;
  const style = getComputedStyle(S.root);
  const INK = style.getPropertyValue("--video-text").trim();
  const GOLD = style.getPropertyValue("--video-accent").trim();
  const COLS = [300, 660];
  const PITCH = 3;
  const tFill = T.word(L3, "counted");
  const tCollapse = T.start(L4);
  const lands = RATES.map((_, k) => M.lerp(T.word(L4, "half"), T.word(L4, "twenty"), k / 5));

  // each block's dots in a seeded order, so they arrive scattered
  const blocks = [];
  for (let k = 0; k < 6; k++)
    for (let c = 0; c < 2; c++) {
      const r = C.rng(101 + k * 2 + c);
      const order = Array.from({ length: 2000 }, (_, i) => i);
      for (let i = order.length - 1; i > 0; i--) {
        const j = Math.floor(r() * (i + 1));
        [order[i], order[j]] = [order[j], order[i]];
      }
      const j = blocks.length;
      blocks.push({
        k,
        c,
        order,
        start: tFill + j * 0.17,
        jitter: order.map((i) => M.hash(i + j * 7919)),
      });
    }
  const target = (k) => [vx(CHEAPER[k]), rowY(k)];

  const cv = C.canvas(
    tl,
    scene,
    (ctx, t) => {
      for (const bl of blocks) {
        const bx = COLS[bl.c];
        const by = rowY(bl.k) - 30;
        const n = Math.floor(2000 * ph(t, bl.start, 1.4, "out-quad"));
        if (!n) continue;
        if (bl.c === 1) {
          const alpha = 1 - ph(t, tCollapse, 0.5, "in-quad");
          if (alpha <= 0) continue;
          ctx.globalAlpha = alpha;
          ctx.fillStyle = GOLD;
          for (let q = 0; q < n; q++) {
            const i = bl.order[q];
            ctx.fillRect(bx + (i % 100) * PITCH, by + Math.floor(i / 100) * PITCH, 2, 2);
          }
          ctx.globalAlpha = 1;
          continue;
        }
        const land = lands[bl.k];
        const [tx, ty] = target(bl.k);
        ctx.fillStyle = INK;
        if (t >= land) {
          const r = 13 * M.ease("out-back")(M.clamp((t - land) / 0.3, 0, 1));
          ctx.beginPath();
          ctx.arc(tx, ty, Math.max(r, 4), 0, Math.PI * 2);
          ctx.fill();
          continue;
        }
        for (let q = 0; q < n; q++) {
          const i = bl.order[q];
          const gx = bx + (i % 100) * PITCH;
          const gy = by + Math.floor(i / 100) * PITCH;
          const p = ph(t, land - 1.0 + bl.jitter[q] * 0.3, 0.7, "in-out-cubic");
          ctx.fillRect(M.lerp(gx, tx - 1, p), M.lerp(gy, ty - 1, p), 2, 2);
        }
      }
    },
    { x: 0, y: 0, w: W, h: H },
  );

  const { d, s } = svgLayer(scene, W, H);
  const rows = RATES.map((r, k) => label(s, r, 250, rowY(k) + 10, { anchor: "end" }));
  const heads = [
    label(s, "Cheaper class", COLS[0] + 150, 76, {
      anchor: "middle",
      color: "var(--video-text-2)",
    }),
    label(s, "Commitment rule", COLS[1] + 150, 76, {
      anchor: "middle",
      color: "var(--video-accent-2)",
    }),
  ];
  const each = label(s, "2,000 passes each", 630, AXY - 4, {
    anchor: "middle",
    color: "var(--video-text-2)",
  });
  // the counts, beside the blocks
  const n1 = label(s, "0", 1100, 320, { size: 160, weight: 300, color: gold });
  const l1 = label(s, "simulated passes", 1104, 384, { size: 40 });
  const n2 = label(s, "0", 1100, 600, { size: 160, weight: 300, color: gold });
  const l2 = label(s, "passes on four robots", 1104, 664, { size: 40 });
  const counts = [
    [n1, l1, 24000, T.word(L3, "twenty-four")],
    [n2, l2, 412, T.word(L3, "four")],
  ];
  for (const [n, l, v, at] of counts) {
    hidden([n, l]);
    M.appear(tl, [n, l], at - 0.1, { dur: 0.4, y: 14 });
    const e = M.ease("out-cubic");
    tl.draw((t) => {
      n.textContent = figure(v * e(M.clamp((t - at) / 1.1, 0, 1)));
    });
  }
  hidden([...rows, ...heads, each]);
  M.appear(tl, heads, t0 + 0.15, { dur: 0.5, y: 10, stagger: 0.15 });
  M.appear(tl, rows, tFill, { dur: 0.4, y: 0, stagger: 0.17 });
  M.appear(tl, each, T.word(L3, "simulated"), { dur: 0.5, y: 0 });
  M.vanish(tl, [n1, l1, n2, l2, ...heads, each], tCollapse - 0.1, { dur: 0.4 });

  // the axis
  const axis = drawable(
    shape(
      s,
      "path",
      { d: `M${AX0},${AXY} L${vx(3.25)},${AXY}`, fill: "none" },
      {
        stroke: ink,
        strokeWidth: "3px",
      },
    ),
  );
  const yaxis = drawable(
    shape(
      s,
      "path",
      { d: `M${AX0},${AXY} L${AX0},${rowY(0) - 30}`, fill: "none" },
      {
        stroke: ink,
        strokeWidth: "3px",
      },
    ),
  );
  const grid = [1, 2, 3].map((v) =>
    shape(
      s,
      "line",
      { x1: vx(v), y1: AXY, x2: vx(v), y2: rowY(0) - 30 },
      {
        stroke: hairline,
        strokeWidth: "2px",
      },
    ),
  );
  const ticks = [0, 1, 2, 3].map((v) => label(s, String(v), vx(v), AXY + 42, { anchor: "middle" }));
  const title = label(s, "Class reversals per pass", vx(1.6), AXY + 92, {
    anchor: "middle",
    color: "var(--video-text-2)",
  });
  const legend = M.svg("g", {}, s);
  shape(legend, "circle", { cx: 1430, cy: 30, r: 13 }, { fill: ink });
  label(legend, "Cheaper class", 1456, 42);
  hidden([...grid, ...ticks, title, legend]);
  const tAxis = T.word(L4, "replanning");
  drawIn(tl, [axis, yaxis], tAxis, 0.7);
  M.appear(tl, [...grid, ...ticks], tAxis + 0.4, { dur: 0.4, y: 0, stagger: 0.06 });
  M.appear(tl, title, tAxis + 0.6, { dur: 0.4, y: 0 });
  M.appear(tl, legend, lands[5] + 0.3, { dur: 0.4, y: 0 });

  // the two ends, as they are said
  const lo = label(s, "0.21", vx(CHEAPER[0]) + 28, rowY(0) + 16, { size: 48, weight: 400 });
  const hi = label(s, "3.12", vx(CHEAPER[5]) + 28, rowY(5) + 16, { size: 48, weight: 400 });
  hidden([lo, hi]);
  M.appear(tl, lo, T.word(L4, "zero"), { dur: 0.4, y: 0 });
  M.appear(tl, hi, T.word(L4, "three"), { dur: 0.4, y: 0 });
  return [cv.el, d];
}

// line 5: the corridor again, a fresh pass with the same noise. A cursor turns
// the commitment rule on, sets the threshold to 12% and the dwell to 1.0 s; a
// gold band opens round zero, and the trace crosses zero without moving the path
export function rule({ b, t0, t1, tl, T, W, H, A, scene, img, cue }) {
  const tOn = cue(b.at);
  const tThr = cue(b.threshold);
  const tDwell = cue(b.dwell);
  const tRun = tThr;
  const tEnd = Math.min(t1 - 0.3, tDwell + 0.2);
  const times = TRACE.map((_, k) => M.lerp(tRun, tEnd, k / (TRACE.length - 1)));
  const R = rig(
    tl,
    scene,
    W,
    H,
    pass(tRun, tEnd + 0.2, () => 1),
    { trace: traceAt(times), trail: true },
  );
  const p = R.parts;
  hidden(R.d);
  M.appear(tl, R.d, t0, { dur: 0.5, y: 0 });
  M.set(p.walls, { strokeDashoffset: 0 });
  M.set(p.path, { strokeDashoffset: 0 });
  M.set(p.zero, { strokeDashoffset: 0 });
  hidden([p.ticksLabel, p.on, p.onText, p.head]);
  M.set(p.ruleRows, { opacity: 0.35 });
  M.set(p.band, { scaleY: 0, transformOrigin: "50% 50%" });
  hidden([...p.bandEdges, p.thresholdValue, p.dwellValue]);
  const who = speaker(scene, A, img, b.speaker);
  M.appear(tl, who, t0 + 0.15, { dur: 0.5, y: 12 });
  tl.set(p.head, { opacity: 1 }, tRun);

  // the cursor: an arrow, its tip at its origin
  const cur = M.svg("g", {}, R.s);
  shape(
    cur,
    "path",
    { d: "M0 0 L0 44 L12 33 L21 52 L29 48 L20 30 L36 30 Z" },
    {
      fill: ink,
      stroke: "var(--video-ground)",
      strokeWidth: "3px",
      strokeLinejoin: "round",
    },
  );
  M.set(cur, { x: 1640, y: 900, opacity: 0, transformOrigin: "0% 0%" });
  const press = (at) => {
    tl.to(cur, { scale: 0.86 }, at, { dur: 0.08 });
    tl.to(cur, { scale: 1 }, at + 0.12, { dur: 0.12 });
  };
  tl.to(cur, { opacity: 1 }, t0 + 0.5, { dur: 0.3 });
  // to the switch, and on
  const sw = p.switch;
  tl.to(cur, { x: sw.x, y: sw.y }, tOn - 0.75, { dur: 0.65 });
  press(tOn - 0.05);
  tl.to(p.knob, { x: sw.travel }, tOn, { dur: 0.25 });
  tl.to(p.on, { opacity: 1 }, tOn, { dur: 0.25 });
  tl.to(p.offText, { opacity: 0 }, tOn, { dur: 0.15 });
  tl.to(p.onText, { opacity: 1 }, tOn + 0.1, { dur: 0.2 });
  tl.to(p.ruleRows, { opacity: 1 }, tOn + 0.15, { dur: 0.35 });
  // the threshold: grab the knob, drag to 12% of the 0--30% range
  const drag = (sl, value, tAt, tGrab) => {
    const kx = sl.x;
    const ky = sl.y;
    tl.to(cur, { x: kx, y: ky }, tGrab - 0.7, { dur: 0.6 });
    press(tGrab);
    tl.to(cur, { x: kx + value * sl.len }, tGrab + 0.15, {
      dur: tAt - tGrab - 0.15,
      ease: "in-out-quad",
    });
    tl.to(sl.knob, { x: value * sl.len }, tGrab + 0.15, {
      dur: tAt - tGrab - 0.15,
      ease: "in-out-quad",
    });
    tl.to(sl.fill, { scaleX: value }, tGrab + 0.15, {
      dur: tAt - tGrab - 0.15,
      ease: "in-out-quad",
    });
  };
  drag(p.threshold, 0.12 / 0.3, tThr, tThr - 0.55);
  tl.to(p.band, { scaleY: 1 }, tThr - 0.4, { dur: 0.4 + 0.15, ease: "in-out-quad" });
  tl.to(p.bandEdges, { opacity: 1 }, tThr - 0.3, { dur: 0.3 });
  tl.to(p.thresholdValue, { opacity: 1 }, tThr, { dur: 0.25 });
  const tGrab2 = T.word(b.line, "held") - 0.1;
  drag(p.dwell, 0.5, tDwell, tGrab2);
  tl.to(p.dwellValue, { opacity: 1 }, tDwell, { dur: 0.25 });
  tl.to(cur, { x: "+=60", y: "+=70", opacity: 0 }, tDwell + 0.2, { dur: 0.5 });
  return [R.d, who, cur];
}

// line 6: back to the chart, as line 4 left it; the rule's gold points drop in
// beside the ink, their stems draw, and the 20 Hz pair lights with 0.13
export function ruled({ b, t0, tl, T, W, H, scene, cue }) {
  const { d, s } = svgLayer(scene, W, H);
  RATES.forEach((r, k) => label(s, r, 250, rowY(k) + 10, { anchor: "end" }));
  shape(
    s,
    "line",
    { x1: AX0, y1: AXY, x2: vx(3.25), y2: AXY },
    { stroke: ink, strokeWidth: "3px" },
  );
  shape(
    s,
    "line",
    { x1: AX0, y1: AXY, x2: AX0, y2: rowY(0) - 30 },
    { stroke: ink, strokeWidth: "3px" },
  );
  for (const v of [1, 2, 3])
    shape(
      s,
      "line",
      { x1: vx(v), y1: AXY, x2: vx(v), y2: rowY(0) - 30 },
      { stroke: hairline, strokeWidth: "2px" },
    );
  [0, 1, 2, 3].forEach((v) => label(s, String(v), vx(v), AXY + 42, { anchor: "middle" }));
  label(s, "Class reversals per pass", vx(1.6), AXY + 92, {
    anchor: "middle",
    color: "var(--video-text-2)",
  });
  shape(s, "circle", { cx: 1430, cy: 30, r: 13 }, { fill: ink });
  label(s, "Cheaper class", 1456, 42);
  label(s, "0.21", vx(CHEAPER[0]) + 28, rowY(0) + 16, { size: 48 });
  label(s, "3.12", vx(CHEAPER[5]) + 28, rowY(5) + 16, { size: 48 });
  const stems = RATES.map((_, k) =>
    drawable(
      shape(
        s,
        "path",
        { d: `M${vx(CHEAPER[k]) - 14},${rowY(k)} L${vx(RULE[k])},${rowY(k)}`, fill: "none" },
        {
          stroke: muted,
          strokeWidth: "4px",
        },
      ),
    ),
  );
  const lit = drawable(
    shape(
      s,
      "path",
      { d: `M${vx(CHEAPER[5]) - 14},${rowY(5)} L${vx(RULE[5])},${rowY(5)}`, fill: "none" },
      {
        stroke: gold,
        strokeWidth: "6px",
      },
    ),
  );
  RATES.forEach((_, k) =>
    shape(s, "circle", { cx: vx(CHEAPER[k]), cy: rowY(k), r: 13 }, { fill: ink }),
  );
  const golds = RATES.map((_, k) =>
    shape(s, "circle", { cx: vx(RULE[k]), cy: rowY(k), r: 13 }, { fill: gold }),
  );
  const key = M.svg("g", {}, s);
  shape(key, "circle", { cx: 1430, cy: 76, r: 13 }, { fill: gold });
  label(key, "Commitment rule", 1456, 88, { color: "var(--video-accent-2)" });
  const value = label(s, "0.13", vx(RULE[5]) + 22, rowY(5) - 26, {
    size: 56,
    weight: 400,
    color: gold,
  });
  hidden([d]);
  tl.set(d, { opacity: 1 }, t0); // the cut back to the chart
  hidden([...golds, key, value]);
  const tDrop = cue(b.at);
  golds.forEach((g, k) =>
    tl.fromTo(g, { opacity: 0, y: -40 }, { opacity: 1, y: 0 }, tDrop + k * 0.1, {
      dur: 0.4,
      ease: "out-back",
    }),
  );
  M.appear(tl, key, tDrop, { dur: 0.4, y: 0 });
  RATES.forEach((_, k) => drawIn(tl, stems[k], T.word(b.line, "reversals") + k * 0.08, 0.6));
  const tVal = cue(b.label);
  drawIn(tl, lit, tVal - 0.2, 0.6);
  M.appear(tl, value, tVal, { dur: 0.4, y: 8 });
  const tEvery = T.word(b.line, b.every) - 0.3;
  golds.forEach((g, k) => {
    tl.to(g, { scale: 1.45 }, tEvery + k * 0.07, { dur: 0.18 });
    tl.to(g, { scale: 1 }, tEvery + k * 0.07 + 0.18, { dur: 0.3 });
  });
  M.set(golds, { transformOrigin: "50% 50%" });
  return [d];
}

// line 7: Table 1 as bars. Hesitation at 5 Hz (muted) and 20 Hz with and
// without the rule, the 20 Hz pair on its words; then clearance, all four, and
// the paper's own account of the difference
export function hardware({ b, t0, tl, T, W, H, A, scene, img, cue }) {
  const { d, s } = svgLayer(scene, W, H);
  const who = speaker(scene, A, img, b.speaker);
  M.appear(tl, who, t0 + 0.15, { dur: 0.5, y: 12 });
  const groups = ["5 Hz", "20 Hz"];
  const gy = [300, 490]; // each group's first bar
  const panel = (x0, title, data, max, unit, digits) => {
    const bx = x0 + 130;
    const len = unit === "s" ? 600 : 540;
    const head = label(s, title, x0, 230, { color: "var(--video-text-2)" });
    const els = { head, names: [], bars: [], values: [] };
    groups.forEach((g, i) => {
      els.names.push(label(s, g, x0, gy[i] + 80, {}));
      data[g].forEach((v, j) => {
        const y = gy[i] + j * 72;
        const bar = shape(
          s,
          "rect",
          { x: bx, y, width: (v / max) * len, height: 60 },
          { fill: j ? gold : ink },
        );
        M.set(bar, { scaleX: 0, transformOrigin: "0% 50%" });
        const val = label(s, `${v.toFixed(digits)} ${unit}`, bx + (v / max) * len + 14, y + 43, {
          color: j ? "var(--video-accent-2)" : ink,
        });
        hidden(val);
        els.bars.push({ bar, val, g, j });
      });
    });
    hidden([head, ...els.names]);
    return els;
  };
  const hes = panel(140, "Hesitation, median per pass", HESITATION, 7, "s", 1);
  const clr = panel(1000, "Clearance, fifth percentile", CLEARANCE, 0.5, "m", 2);
  const grow = (it, at) => {
    tl.to(it.bar, { scaleX: 1 }, at, { dur: 0.6, ease: "out-cubic" });
    tl.to(it.val, { opacity: 1 }, at + 0.45, { dur: 0.3 });
  };
  // hesitation: the panel with the robots, 5 Hz on "hesitation", 20 Hz said
  M.appear(tl, [hes.head, ...hes.names], T.word(b.line, "robots"), {
    dur: 0.4,
    y: 0,
    stagger: 0.1,
  });
  const tHes = cue(b.at);
  const five = hes.bars.filter((x) => x.g === "5 Hz");
  five.forEach((it, j) => grow(it, tHes + j * 0.15));
  tl.to([hes.names[0], ...five.map((x) => x.bar)], { opacity: 0.4 }, tHes + 0.9, { dur: 0.4 });
  tl.to(
    five.map((x) => x.val),
    { opacity: 0.4 },
    tHes + 1.0,
    { dur: 0.3 },
  );
  const twenty = hes.bars.filter((x) => x.g === "20 Hz");
  grow(twenty[0], T.word(b.line, "six"));
  grow(twenty[1], T.word(b.line, "one", 2));
  // clearance on "cost": all four together
  const tCost = cue(b.cost);
  M.appear(tl, [clr.head, ...clr.names], tCost - 0.2, { dur: 0.4, y: 0, stagger: 0.1 });
  clr.bars.forEach((it, k) => grow(it, tCost + k * 0.12));
  const note = label(s, "3 cm lower at 5 Hz, 4 cm lower at 20 Hz", 1000, 710, {
    color: "var(--video-accent-2)",
  });
  hidden(note);
  M.appear(tl, note, T.word(b.line, "three"), { dur: 0.4, y: 8 });
  // the key
  const key = M.svg("g", {}, s);
  shape(key, "rect", { x: 140, y: 770, width: 34, height: 34 }, { fill: ink });
  label(key, "Cheaper class", 188, 800);
  shape(key, "rect", { x: 500, y: 770, width: 34, height: 34 }, { fill: gold });
  label(key, "Commitment rule", 548, 800);
  hidden(key);
  M.appear(tl, key, tHes, { dur: 0.4, y: 0 });
  return [d, who];
}
