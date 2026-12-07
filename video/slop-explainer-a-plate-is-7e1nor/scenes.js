// A Plate Is Not a Visit, Explained: the scenes this video draws for itself
// (beats.js calls one export per `scene` beat in spec.json). One unit is
// followed: a camera entry-exit pair. A gold car makes it at one end of a
// shopping centre drawn in plan, then makes a second at the other end; the
// picture pulls back until that pair is one gold mark among the poster's
// 24,318, and the marks drain down a trunk lane into its five classes.
//
// Every number on screen is the poster's (slop-poster-the-three-hours-free-
// sign-9jx27w): 24,318 pairs, 6 centres, 11 weeks, 1,180 pairs with paired
// ground truth and 214 hours of lane observation (Materials & methods); the
// class names and shares 58.6 / 12.4 / 10.1 / 9.8 / 9.1 and the compliance
// rates 94.1 and 81.7 (Results, figure legend); 18.9 per cent of pairs and
// 61.3 per cent of notices (What it means); the pull quote and its 41.4 per
// cent. The site plan, the camera record, the car's route and stays, and
// which marks are which are schematic: the 24,318 marks are split 14,250 /
// 3,016 / 2,456 / 2,383 / 2,213 by those shares, in a seeded order.
//
// The picture is designed on a 1080 x 1620 portrait scene area and fitted to
// W x H. From the pull-back on it is one world, built once and shared by the
// scenes (`world`), which fade their own parts; the last scene returns the
// root for the engine to clear.

import * as M from "./kit/motion/motion.js";
import * as C from "./kit/motion/canvas.js";

// ---------------------------------------------------------------- the data
const N = 24318;
const CLASSES = [
  { name: "One party, one stay", share: 58.6, n: 14250 },
  { name: "Vehicle relocated on site", share: 12.4, n: 3016 },
  { name: "Read fault (double / misread)", share: 10.1, n: 2456 },
  { name: "Boundary fault (exit / merge)", share: 9.8, n: 2383 },
  { name: "Party larger than vehicle", share: 9.1, n: 2213 },
];
const SUB = 1180;
const HOURS = 214;
const PUBLISHED = 94.1;
const RECOMPUTED = 81.7;
const NOTICE_PAIRS = 18.9;
const NOTICES = 61.3;
const OUTSIDE = 41.4;

// ---------------------------------------------------------------- tokens
const ink = "var(--video-text)";
const gold = "var(--video-accent)";
const text2 = "var(--video-text-2)";
const kickerInk = "var(--video-accent-2)";
const muted = "var(--muted)";
const hairline = "var(--hairline)";
const ground = "var(--video-ground)";

// ---------------------------------------------------------------- geometry
const DW = 1080;
const DH = 1620;
// the plan: a window on one centre, the road down its left side
const PLAN = { top: 150, h: 1100 };
const ROAD = { x0: 40, x1: 160, mid: 100, lane: 130 };
const CP = { x0: 300, x1: 1040, h: 350 };
const NORTH = 170;
const SOUTH = 880;
const CENTRE = { y0: 558, y1: 842 };
const GANTRY = 230;
const BAY = 44;
const TOP_X = 344; // the first bay of a park's top row
const MID_X = 608; // and of its double row, clear of the sign
const MID_N = 9;
const lanes = (top) => ({ d0: top + 76, d1: top + 156, in: top + 96, out: top + 136 });
const bayX = (k) => TOP_X + BAY * k + BAY / 2;
const GOLD_BAY = { north: 2, south: 0 };
// the push-in on the first pair: the plan at ZOOM.s, showing from (x, y)
const ZOOM = { s: 1.8, x: 20, y: 30 };
// the camera record under the plan
const STRIP = { y: 1276, rows: [1404, 1524], x0: 250, limit: 880, pxPerS: 115 };
// the six centres, after the pull-back: the plan at a third of its size
const GLYPH = {
  s: 0.3,
  w: DW * 0.3,
  h: PLAN.h * 0.3,
  x: (g) => 30 + (g % 3) * 348,
  y: (g) => 262 + Math.floor(g / 3) * 360,
};
// unit marks: one per pair
const PITCH = 4;
const MARK = 3;
const COLS = 237;
const X0 = 96;
const X1 = X0 + COLS * PITCH; // 1044
const BLOCK_Y = 270;
const BLOCK_ROWS = Math.ceil(N / COLS); // 103
const TRUNK = 58;
const ROW_LABEL = 56;
const ROW_GAP = 28;
const ROWS = (() => {
  let y = 760;
  return CLASSES.map((c) => {
    const rows = Math.ceil(c.n / COLS);
    const r = { label: y, top: y + ROW_LABEL, h: rows * PITCH };
    y = r.top + r.h + ROW_GAP;
    return r;
  });
})();
const G = 51 * COLS + 118; // the gold mark's place in the block
const GD = 6 * COLS + 118; // and in the relocated row
const FLIGHT = 0.75; // a mark's fall from its centre into the block
const LOW = 730; // the block sits this far down while the six centres are up

// ---------------------------------------------------------------- helpers
const hidden = (els) => M.set(els, { opacity: 0 });
const fadeIn = (tl, els, t, dur = 0.4, stagger = 0) =>
  tl.to(els, { opacity: 1 }, t, { dur, stagger, ease: "out-cubic" });
const fadeOut = (tl, els, t, dur = 0.35) =>
  tl.to(els, { opacity: 0 }, t, { dur, ease: "in-cubic" });
const tok = (S, name) => getComputedStyle(S.root).getPropertyValue(name).trim();
const inOut = (p) => (p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2);
const outCubic = (p) => 1 - (1 - p) ** 3;
const pct = (v) => `${v.toFixed(1)}%`;

// a line of type at (x, y), y its top; `anchor` as in SVG. Returns the layer
// (tween that), with the text node at `.t`.
function txt(parent, s, x, y, o = {}) {
  const { size = 36, weight = 400, color = ink, anchor = "start", kicker = false } = o;
  const box = M.layer(parent, x, y);
  const e = M.el("div", { text: s }, box);
  Object.assign(e.style, {
    position: "absolute",
    top: "0px",
    whiteSpace: "nowrap",
    lineHeight: "1.1",
    fontSize: `${size}px`,
    fontWeight: kicker ? 600 : weight,
    color: kicker ? kickerInk : color,
    fontVariantNumeric: "tabular-nums",
    ...(kicker ? { letterSpacing: "0.08em", textTransform: "uppercase" } : {}),
  });
  if (anchor === "end") e.style.right = "0px";
  else {
    e.style.left = "0px";
    if (anchor === "middle") e.style.transform = "translateX(-50%)";
  }
  box.t = e;
  return box;
}
// a block: an absolutely placed div of a size, in parent coordinates
function box(parent, x, y, w, h, style = {}) {
  const d = M.layer(parent, x, y);
  Object.assign(d.style, { width: `${w}px`, height: `${h}px`, boxSizing: "border-box", ...style });
  return d;
}
function svgLayer(parent) {
  const d = M.layer(parent, 0, 0);
  const s = M.svg("svg", { width: DW, height: DH, viewBox: `0 0 ${DW} ${DH}` }, d);
  Object.assign(s.style, { overflow: "visible", display: "block" });
  s.setAttribute("data-layout-allow-overlap", "");
  return { d, s };
}
function shape(parent, tag, attrs, style = {}) {
  const e = M.svg(tag, { fill: "none", ...attrs }, parent);
  Object.assign(e.style, style);
  return e;
}
function drawable(e) {
  e.setAttribute("pathLength", 1);
  Object.assign(e.style, { strokeDasharray: "1 3", strokeDashoffset: "1.02" });
  return e;
}
const drawIn = (tl, els, t, dur = 0.6, stagger = 0) =>
  tl.to(els, { strokeDashoffset: 0 }, t, { dur, stagger, ease: "out-cubic" });

// the researcher speaking, top left: their headshot, name and school
function chip(parent, A, img, ref) {
  const who = A.people[ref.headshot];
  const b = M.layer(parent, 40, 16);
  const face = img(ref);
  face.classList.add("headshot");
  Object.assign(face.style, {
    position: "absolute",
    left: "0px",
    top: "0px",
    width: "116px",
    height: "116px",
  });
  b.appendChild(face);
  const line = (s, top, size, color) => {
    const e = M.el("div", { text: s }, b);
    Object.assign(e.style, {
      position: "absolute",
      left: "140px",
      top: `${top}px`,
      fontSize: `${size}px`,
      whiteSpace: "nowrap",
      color,
    });
  };
  line(who.name, 8, 44, ink);
  line(who.school, 66, 32, text2);
  hidden(b);
  return b;
}

// ---------------------------------------------------------------- the world
const WORLD = new WeakMap();
function world({ scene, S, W, H }) {
  if (WORLD.has(scene)) return WORLD.get(scene);
  const k = Math.min(W / DW, H / DH);
  const root = M.layer(scene, (W - DW * k) / 2, (H - DH * k) / 2);
  Object.assign(root.style, { width: `${DW}px`, height: `${DH}px` });
  M.set(root, { scale: k });
  const w = {
    root,
    c: {
      ink: tok(S, "--video-text"),
      gold: tok(S, "--video-accent"),
      ground: tok(S, "--video-ground"),
    },
  };
  WORLD.set(scene, w);
  return w;
}

// ---------------------------------------------------------------- the car's route
// A route is a dense run of points 2 px apart with the car's heading at each
// (degrees, clockwise, 0 = east), built from corner points joined by arcs.
// Headings unwrap across routes through `state.h`, so no tween spins the car.
function route(pts, radii, state, reverse = false) {
  const out = [];
  const push = (x, y) => {
    const last = out.at(-1);
    if (last && Math.hypot(x - last[0], y - last[1]) < 1e-6) return;
    out.push([x, y]);
  };
  const line = (a, b) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const n = Math.max(1, Math.ceil(L / 2));
    for (let i = 0; i <= n; i++)
      push(a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n);
  };
  let from = pts[0];
  for (let i = 1; i < pts.length; i++) {
    const B = pts[i];
    if (i === pts.length - 1) {
      line(from, B);
      break;
    }
    const r = radii[i - 1];
    const Cn = pts[i + 1];
    const u1 = [Math.sign(B[0] - from[0]), Math.sign(B[1] - from[1])];
    const u2 = [Math.sign(Cn[0] - B[0]), Math.sign(Cn[1] - B[1])];
    const p1 = [B[0] - r * u1[0], B[1] - r * u1[1]];
    const p2 = [B[0] + r * u2[0], B[1] + r * u2[1]];
    const c = [p1[0] + r * u2[0], p1[1] + r * u2[1]];
    line(from, p1);
    const a1 = Math.atan2(p1[1] - c[1], p1[0] - c[0]);
    let a2 = Math.atan2(p2[1] - c[1], p2[0] - c[0]);
    while (a2 - a1 > Math.PI) a2 -= 2 * Math.PI;
    while (a2 - a1 < -Math.PI) a2 += 2 * Math.PI;
    const n = Math.max(2, Math.ceil((Math.abs(a2 - a1) * r) / 2));
    for (let j = 1; j <= n; j++) {
      const a = a1 + ((a2 - a1) * j) / n;
      push(c[0] + r * Math.cos(a), c[1] + r * Math.sin(a));
    }
    from = p2;
  }
  // cumulative length and heading
  const s = [0];
  for (let i = 1; i < out.length; i++)
    s.push(s[i - 1] + Math.hypot(out[i][0] - out[i - 1][0], out[i][1] - out[i - 1][1]));
  const h = out.map((p, i) => {
    const a = out[Math.max(0, i - 1)];
    const b = out[Math.min(out.length - 1, i + 1)];
    let deg = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI + (reverse ? 180 : 0);
    if (state.h != null) {
      while (deg - state.h > 180) deg -= 360;
      while (deg - state.h < -180) deg += 360;
    }
    state.h = deg;
    return deg;
  });
  const L = s.at(-1);
  const at = (len) => {
    const v = M.clamp(len, 0, L);
    let lo = 0;
    let hi = s.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (s[mid] <= v) lo = mid;
      else hi = mid;
    }
    const f = (v - s[lo]) / (s[hi] - s[lo] || 1);
    return {
      x: M.lerp(out[lo][0], out[hi][0], f),
      y: M.lerp(out[lo][1], out[hi][1], f),
      rotation: M.lerp(h[lo], h[hi], f),
    };
  };
  // the length at which the route crosses x on a horizontal stretch
  const crossX = (x) => {
    for (let i = 1; i < out.length; i++)
      if ((out[i - 1][0] - x) * (out[i][0] - x) <= 0 && out[i - 1][1] === out[i][1])
        return s[i - 1] + Math.abs(x - out[i - 1][0]);
    throw new Error(`route never crosses x=${x}`);
  };
  const d = out.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  return { L, at, crossX, d };
}
// length along a route as a smooth function of time through keys [[t, s], ...]:
// a monotone cubic, at rest at both ends, so the car passes the camera on the
// word that names it without stopping there
function schedule(keys) {
  const n = keys.length;
  const d = [];
  for (let i = 0; i < n - 1; i++)
    d.push((keys[i + 1][1] - keys[i][1]) / (keys[i + 1][0] - keys[i][0]));
  const m = keys.map((_, i) =>
    i === 0 || i === n - 1 ? 0 : Math.min((d[i - 1] + d[i]) / 2, 3 * d[i - 1], 3 * d[i]),
  );
  return (t) => {
    if (t <= keys[0][0]) return keys[0][1];
    if (t >= keys[n - 1][0]) return keys[n - 1][1];
    let i = 0;
    while (t > keys[i + 1][0]) i++;
    const h = keys[i + 1][0] - keys[i][0];
    const u = (t - keys[i][0]) / h;
    const u2 = u * u;
    const u3 = u2 * u;
    return (
      (2 * u3 - 3 * u2 + 1) * keys[i][1] +
      (u3 - 2 * u2 + u) * h * m[i] +
      (-2 * u3 + 3 * u2) * keys[i + 1][1] +
      (u3 - u2) * h * m[i + 1]
    );
  };
}

// ---------------------------------------------------------------- the plan
// One shopping centre in plan: the road, a parking area at each end with its
// driveway, camera and sign, and the centre between them.
function buildPlan(w) {
  if (w.plan) return w.plan;
  const win = box(w.root, 0, PLAN.top, DW, PLAN.h, { overflow: "hidden" });
  const cam = M.layer(win, 0, -PLAN.top);
  const { s } = svgLayer(cam);
  const line = { stroke: ink, strokeWidth: "3px", strokeLinecap: "round", strokeLinejoin: "round" };
  const p = { win, cam, roads: [], parks: [], bays: [], cars: [], gantries: [], signs: [] };
  const y0 = -160;
  const y1 = PLAN.top + PLAN.h + 30;
  const tops = [NORTH, SOUTH];
  // the road: two edges, broken at the driveways, and a dashed centre line
  const edge = [`M${ROAD.x0},${y0} L${ROAD.x0},${y1}`];
  let from = y0;
  for (const top of tops) {
    const l = lanes(top);
    edge.push(`M${ROAD.x1},${from} L${ROAD.x1},${l.d0}`);
    edge.push(`M${ROAD.x1},${l.d0} L${CP.x0},${l.d0}`, `M${ROAD.x1},${l.d1} L${CP.x0},${l.d1}`);
    from = l.d1;
  }
  edge.push(`M${ROAD.x1},${from} L${ROAD.x1},${y1}`);
  p.roads = edge.map((d) => drawable(shape(s, "path", { d }, line)));
  p.dash = shape(
    s,
    "path",
    { d: `M${ROAD.mid},${y0} L${ROAD.mid},${y1}` },
    { stroke: muted, strokeWidth: "3px", strokeDasharray: "26 22" },
  );
  // the centre
  p.centre = M.svg("g", {}, s);
  shape(
    p.centre,
    "rect",
    { x: CP.x0, y: CENTRE.y0, width: CP.x1 - CP.x0, height: CENTRE.y1 - CENTRE.y0 },
    { ...line, fill: hairline },
  );
  for (const y of [CENTRE.y0, CENTRE.y1])
    shape(p.centre, "rect", { x: 640, y: y - 7, width: 60, height: 14 }, { ...line, fill: ground });
  p.centreLabel = txt(cam, "Shopping centre", (CP.x0 + CP.x1) / 2, (CENTRE.y0 + CENTRE.y1) / 2 - 20, {
    size: 34,
    kicker: true,
    anchor: "middle",
  });
  const r = C.rng(411);
  tops.forEach((top, n) => {
    const l = lanes(top);
    // the park's edge, open at its driveway
    p.parks.push(
      drawable(
        shape(
          s,
          "path",
          {
            d: `M${CP.x0},${l.d0} L${CP.x0},${top} L${CP.x1},${top} L${CP.x1},${top + CP.h} L${CP.x0},${top + CP.h} L${CP.x0},${l.d1}`,
          },
          line,
        ),
      ),
    );
    // bays: a top row, and a double row down the middle
    const g = M.svg("g", {}, s);
    const thin = { stroke: muted, strokeWidth: "2.5px" };
    for (let k = 0; k <= 10; k++)
      shape(g, "path", { d: `M${TOP_X + BAY * k},${top} L${TOP_X + BAY * k},${top + 76}` }, thin);
    shape(g, "path", { d: `M${MID_X},${top + 232} L${MID_X + MID_N * BAY},${top + 232}` }, thin);
    for (let k = 0; k <= MID_N; k++)
      shape(
        g,
        "path",
        { d: `M${MID_X + BAY * k},${top + 156} L${MID_X + BAY * k},${top + 308}` },
        thin,
      );
    p.bays.push(g);
    // parked cars, outlined
    const spots = [];
    for (let k = 0; k < 10; k++)
      if (k !== (n ? GOLD_BAY.south : GOLD_BAY.north)) spots.push([bayX(k), top + 38]);
    for (let k = 0; k < MID_N; k++)
      spots.push([MID_X + BAY * k + 22, top + 194], [MID_X + BAY * k + 22, top + 270]);
    for (const [x, y] of spots) {
      if (r() > 0.66) continue;
      p.cars.push(
        shape(
          s,
          "rect",
          { x: x - 15, y: y - 30, width: 30, height: 60, rx: 7 },
          { stroke: ink, strokeWidth: "2.5px", fill: hairline, opacity: 0 },
        ),
      );
    }
    // the camera across the driveway
    const gg = M.svg("g", {}, s);
    shape(
      gg,
      "path",
      { d: `M${GANTRY},${l.d0 - 6} L${GANTRY},${l.d1 + 6}` },
      { ...line, strokeWidth: "6px" },
    );
    shape(gg, "rect", { x: GANTRY - 14, y: l.d0 - 34, width: 28, height: 22, rx: 3 }, { fill: ink });
    shape(gg, "rect", { x: GANTRY - 6, y: l.d0 - 14, width: 12, height: 8 }, { fill: ink });
    p.gantries.push(gg);
    // the sign
    const sg = M.layer(cam, 0, 0);
    box(sg, 322, top + 205, 244, 54, {
      border: `3px solid ${ink}`,
      borderRadius: "4px",
      background: ground,
    });
    txt(sg, "3 hours free", 444, top + 215, {
      size: 30,
      weight: 600,
      anchor: "middle",
    }).t.style.cssText += "text-transform:uppercase;letter-spacing:0.04em;";
    p.signs.push(sg);
  });
  hidden([p.dash, p.centre, p.centreLabel, ...p.bays, ...p.gantries, ...p.signs]);
  w.plan = p;
  return p;
}

export function site(ctx) {
  const { b, t0, tl, T, A, img } = ctx;
  const w = world(ctx);
  const p = buildPlan(w);
  const who = chip(w.root, A, img, b.speaker);
  const a = T.start(b.line) - 0.05;
  fadeIn(tl, who, a + 0.15, 0.4);
  fadeOut(tl, who, T.end(b.line) + 0.35);
  drawIn(tl, p.roads, a, 0.8, 0.04);
  fadeIn(tl, p.dash, a + 0.4, 0.5);
  drawIn(tl, p.parks, a + 0.5, 0.9, 0.2);
  fadeIn(tl, [p.centre, p.centreLabel], a + 0.8, 0.5);
  fadeIn(tl, p.bays, a + 1.1, 0.5, 0.15);
  const order = p.cars.map((_, i) => i).sort((x, y) => M.hash(x + 3) - M.hash(y + 3));
  order.forEach((i, k) =>
    tl.to(p.cars[i], { opacity: 1 }, a + 1.3 + (k / order.length) * 1.1, { dur: 0.25 }),
  );
  const tg = T.word(b.line, "ground");
  fadeIn(tl, p.gantries, tg - 0.1, 0.4, 0.2);
  fadeIn(tl, p.signs, tg + 0.4, 0.4, 0.2);
  void t0;
  return [];
}

// ---------------------------------------------------------------- one car, two pairs
export function car(ctx) {
  const { b, tl, T } = ctx;
  const w = world(ctx);
  const p = buildPlan(w);
  const L = b.line;
  const N_ = lanes(NORTH);
  const S_ = lanes(SOUTH);
  const xN = bayX(GOLD_BAY.north);
  const xS = bayX(GOLD_BAY.south);
  const st = { h: null };
  const lane = ROAD.lane;
  const stopN = NORTH + 270; // where the car waits on the road after its first exit
  const leg = (pts, radii, reverse) => route(pts, radii, st, reverse);
  const r1a = leg([[lane, -30], [lane, NORTH + 35]], []);
  const r1b = leg([[lane, NORTH + 35], [lane, N_.in], [xN, N_.in], [xN, NORTH + 38]], [36, 30]);
  const r2a = leg([[xN, NORTH + 38], [xN, N_.out], [xN + 40, N_.out]], [30], true);
  const r2b = leg([[xN + 40, N_.out], [lane, N_.out], [lane, stopN]], [36]);
  const r3a = leg([[lane, stopN], [lane, SOUTH + 50]], []);
  const r3b = leg([[lane, SOUTH + 50], [lane, S_.in], [xS, S_.in], [xS, SOUTH + 38]], [36, 30]);
  const r4a = leg([[xS, SOUTH + 38], [xS, S_.out], [xS + 40, S_.out]], [30], true);
  const r4b = leg([[xS + 40, S_.out], [lane, S_.out], [lane, PLAN.top + PLAN.h + 60]], [36]);
  // the times: each camera crossing on its word
  const tIn = T.word(L, "in");
  const tOut = T.word(L, "out");
  const tIn2 = T.word(L, "in", 2) - 0.15;
  const tOut2 = T.word(L, "out", 2) + 0.5;
  const tCar = T.word(L, "one") + 0.05;
  const legs = [
    [r1a, [[tCar, 0], [tCar + 1.15, r1a.L]]],
    [r1b, [[tIn - 0.75, 0], [tIn, r1b.crossX(GANTRY)], [tIn + 1.05, r1b.L]]],
    [r2a, [[tOut - 1.25, 0], [tOut - 0.7, r2a.L]]],
    [r2b, [[tOut - 0.68, 0], [tOut, r2b.crossX(GANTRY)], [tOut + 0.75, r2b.L]]],
    [r3a, [[T.word(L, "moved"), 0], [tIn2 - 0.62, r3a.L]]],
    [r3b, [[tIn2 - 0.6, 0], [tIn2, r3b.crossX(GANTRY)], [tIn2 + 0.6, r3b.L]]],
    [r4a, [[tIn2 + 0.7, 0], [tIn2 + 1.05, r4a.L]]],
    [r4b, [[tIn2 + 1.07, 0], [tOut2, r4b.crossX(GANTRY)], [tOut2 + 1.1, r4b.L]]],
  ];
  // the camera pushes in on the first driveway for the first pair, and is back
  // on the whole centre before the car sets off for the other end
  const near = { x: -ZOOM.x * ZOOM.s, y: -ZOOM.y * ZOOM.s, s: ZOOM.s };
  const far = { x: 0, y: -PLAN.top, s: 1 };
  const move = (a, z, t, dur) =>
    tl.sample(
      p.cam,
      t,
      dur,
      (u) => {
        const s = Math.exp(M.lerp(Math.log(a.s), Math.log(z.s), u));
        const f = (s - a.s) / (z.s - a.s);
        return { x: M.lerp(a.x, z.x, f), y: M.lerp(a.y, z.y, f), scale: s };
      },
      { ease: "in-out-cubic" },
    );
  move(far, near, T.start(L) - 0.25, 1.1);
  move(near, far, T.word(L, "But") - 0.35, 1.2);
  // a point of the plan, in the world, under either camera
  const seen = (c, x, y) => ({ x: c.x + x * c.s, y: PLAN.top + c.y + y * c.s });

  // the trail, under the car: the route so far, drawn as the car covers it
  const trail = svgLayer(p.cam);
  const gcar = M.layer(p.cam, lane, -30);
  const body = box(gcar, -30, -15, 60, 30, {
    background: gold,
    border: `3px solid ${ink}`,
    borderRadius: "8px",
  });
  box(body, 34, 3, 7, 18, { background: ink, borderRadius: "2px" });
  M.set(gcar, { rotation: 90, opacity: 0 });
  const rings = M.layer(p.cam, 0, 0);
  const trails = [];
  for (const [r, keys] of legs) {
    const at = schedule(keys);
    const a = keys[0][0];
    const dur = keys.at(-1)[0] - a;
    tl.sample(gcar, a, dur, (q) => r.at(at(a + q * dur)), { step: 0.02 });
    const path = drawable(
      shape(
        trail.s,
        "path",
        { d: r.d },
        { stroke: gold, strokeWidth: "4px", strokeLinecap: "round", strokeLinejoin: "round" },
      ),
    );
    M.set(path, { opacity: 0.55 });
    tl.sample(path, a, dur, (q) => ({ strokeDashoffset: 1 - at(a + q * dur) / r.L }), {
      step: 0.02,
    });
    trails.push(path);
  }
  fadeIn(tl, gcar, tCar, 0.2);
  tl.to(trails, { opacity: 1 }, T.word(L, "shopping"), { dur: 0.4 });

  // ---- the camera record: each pair as an entry, a stay and an exit, against
  // the three hours
  const strip = M.layer(w.root, 0, 0);
  const rule = box(strip, 60, STRIP.y - 14, DW - 120, 0, { borderTop: `2px solid ${hairline}` });
  const head = [
    rule,
    txt(strip, "Camera record", 60, STRIP.y, { size: 34, kicker: true }),
    txt(strip, "3 hours", STRIP.limit, STRIP.y, { size: 34, kicker: true, anchor: "middle" }),
    box(strip, STRIP.limit - 2, STRIP.y + 58, 0, STRIP.rows[1] + 50 - STRIP.y - 58, {
      borderLeft: `3px dashed ${muted}`,
    }),
  ];
  hidden(head);
  fadeIn(tl, head, T.word(L - 1, "pair") - 0.1, 0.4, 0.08);
  const lay = svgLayer(strip);
  const flashes = M.layer(w.root, 0, 0);
  const pairs = [
    { y: STRIP.rows[0], tin: tIn, tout: tOut, lin: N_.in, lout: N_.out, cam: near },
    { y: STRIP.rows[1], tin: tIn2, tout: tOut2, lin: S_.in, lout: S_.out, cam: far },
  ].map((q) => {
    const x1 = STRIP.x0 + (q.tout - q.tin) * STRIP.pxPerS;
    const land = 0.4; // the read's flight from the camera to the record
    const tokEl = M.layer(strip, 0, 0);
    const dot = (x) =>
      box(tokEl, x - 16, q.y - 16, 32, 32, { background: gold, borderRadius: "50%" });
    const d0 = dot(STRIP.x0);
    const stay = box(tokEl, STRIP.x0, q.y - 4, x1 - STRIP.x0, 8, { background: gold });
    const d1 = dot(x1);
    const pill = box(tokEl, STRIP.x0 - 36, q.y - 36, x1 - STRIP.x0 + 72, 72, {
      border: `5px solid ${gold}`,
      borderRadius: "36px",
    });
    const lin = txt(strip, "Entry", STRIP.x0 - 54, q.y - 20, {
      size: 34,
      kicker: true,
      anchor: "end",
    });
    const lout = txt(strip, "Exit", x1 + 54, q.y - 20, { size: 34, kicker: true });
    lin.t.style.color = text2;
    lout.t.style.color = text2;
    const tick = drawable(
      shape(
        lay.s,
        "path",
        { d: `M952,${q.y + 2} L974,${q.y + 22} L1014,${q.y - 24}` },
        { stroke: gold, strokeWidth: "9px", strokeLinecap: "round", strokeLinejoin: "round" },
      ),
    );
    hidden([d0, d1, pill, lin, lout]);
    M.set(stay, { scaleX: 0 });
    // each crossing: a ring at the camera, and the read flying to the record
    const cross = (t, laneY, x, onLand) => {
      const ring = box(rings, GANTRY - 16, laneY - 16, 32, 32, {
        border: `5px solid ${gold}`,
        borderRadius: "50%",
        transformOrigin: "50% 50%",
      });
      hidden(ring);
      tl.fromTo(ring, { opacity: 1, scale: 0.6 }, { opacity: 0, scale: 3 }, t, {
        dur: 0.6,
        ease: "out-cubic",
        immediate: false,
      });
      const from = seen(q.cam, GANTRY, laneY);
      const blip = M.layer(flashes, from.x, from.y);
      box(blip, -12, -12, 24, 24, { background: gold, borderRadius: "50%" });
      hidden(blip);
      tl.set(blip, { opacity: 1 }, t);
      tl.to(blip, { x, y: q.y }, t, { dur: land, ease: "in-out-cubic" });
      tl.set(blip, { opacity: 0 }, t + land);
      onLand(t + land);
    };
    cross(q.tin, q.lin, STRIP.x0, (t) => {
      tl.set(d0, { opacity: 1 }, t);
      fadeIn(tl, lin, t, 0.3);
      tl.to(stay, { scaleX: 1 }, t, { dur: q.tout - q.tin, ease: "linear" });
    });
    cross(q.tout, q.lout, x1, (t) => {
      tl.set(d1, { opacity: 1 }, t);
      fadeIn(tl, lout, t, 0.3);
    });
    return { tokEl, pill, lin, lout, tick, x1, y: q.y };
  });
  // "That is one pair": the pill closes round the first; "two pairs": the second
  M.appear(tl, pairs[0].pill, T.word(L, "pair"), { dur: 0.45, y: 0 });
  M.appear(tl, pairs[1].pill, T.word(L, "two"), { dur: 0.45, y: 0 });
  // "both inside the limit": a tick against each
  drawIn(
    tl,
    pairs.map((q) => q.tick),
    T.word(L, "both"),
    0.35,
    0.25,
  );
  w.car = { gcar, trail: trail.d, strip, head, pairs, lay: lay.d, flashes };
  return [];
}

// ---------------------------------------------------------------- the marks
// One mark per pair. Each has a place in the block (where it lands from its
// centre), a class, and a place in its class's row; the sort sends it left to
// the trunk lane, down, and right into the row.
function buildMarks() {
  const r = C.rng(92718);
  const cls = new Uint8Array(N);
  let i = 0;
  CLASSES.forEach((c, k) => {
    for (let j = 0; j < c.n; j++) cls[i++] = k;
  });
  for (let a = N - 1; a > 0; a--) {
    const b = Math.floor(r() * (a + 1));
    [cls[a], cls[b]] = [cls[b], cls[a]];
  }
  if (cls[G] !== 1) {
    const j = cls.indexOf(1);
    cls[j] = cls[G];
    cls[G] = 1;
  }
  const f = () => new Float32Array(N);
  const m = {
    cls,
    bx: f(),
    by: f(),
    px: f(), // where it falls from
    py: f(),
    pdep: f(), // when, as a fraction of the pour
    sub: new Uint8Array(N),
    tsub: f(),
    sfrac: f(), // when it leaves, as a fraction of its class's window
    sdur: f(),
    tx: f(),
    dx: f(),
    dy: f(),
    j: f(),
  };
  for (i = 0; i < N; i++) {
    const col = i % COLS;
    const row = Math.floor(i / COLS);
    m.bx[i] = X0 + col * PITCH;
    m.by[i] = BLOCK_Y + row * PITCH;
    // it falls from one of the two parking areas of one of the six centres
    const g = Math.min(2, Math.floor(col / (COLS / 3))) + (r() < 0.5 ? 0 : 3);
    const park = r() < 0.5 ? NORTH : SOUTH;
    m.px[i] = GLYPH.x(g) + (CP.x0 + 40 + r() * (CP.x1 - CP.x0 - 80)) * GLYPH.s;
    m.py[i] = GLYPH.y(g) + (park + 40 + r() * (CP.h - 80) - PLAN.top) * GLYPH.s;
    m.pdep[i] = ((BLOCK_ROWS - 1 - row) / (BLOCK_ROWS - 1)) * 0.82 + r() * 0.18;
    m.tsub[i] = r();
    m.sdur[i] = 1.0 + r() * 0.35;
    m.tx[i] = TRUNK - 13 + r() * 26;
    m.j[i] = r();
  }
  // the surveyed subsample, the gold mark among it
  const ix = Array.from({ length: N }, (_, k) => k);
  for (let a = N - 1; a > 0; a--) {
    const b = Math.floor(r() * (a + 1));
    [ix[a], ix[b]] = [ix[b], ix[a]];
  }
  for (let k = 0; k < SUB; k++) m.sub[ix[k]] = 1;
  if (!m.sub[G]) {
    m.sub[ix[0]] = 0;
    m.sub[G] = 1;
  }
  // each class leaves in a sweep from the trunk side, and fills its row in order
  CLASSES.forEach((c, k) => {
    const mine = [];
    for (i = 0; i < N; i++) if (cls[i] === k && i !== G) mine.push(i);
    mine.sort((a, b) => m.bx[a] + m.j[a] * 220 - (m.bx[b] + m.j[b] * 220));
    if (k === 1) mine.push(G);
    mine.forEach((id, rank) => {
      let slot = rank;
      if (k === 1) slot = id === G ? GD : rank >= GD ? rank + 1 : rank;
      m.sfrac[id] = rank / mine.length;
      m.dx[id] = X0 + (slot % COLS) * PITCH;
      m.dy[id] = ROWS[k].top + Math.floor(slot / COLS) * PITCH;
    });
  });
  m.sdur[G] = 1.9;
  return m;
}

// every cue the marks follow, from the script's own words
function cues(T) {
  const w = (l, word, nth) => T.word(l, word, nth);
  const pour0 = w(3, "eleven") + 0.1; // the pairs come in over the eleven weeks
  const win = [
    [w(5, "Fifty-eight"), w(5, "stay") + 0.1],
    [w(5, "relocated"), w(5, "relocated") + 0.9],
    [w(5, "read"), w(5, "read") + 0.7],
    [w(5, "boundary"), w(5, "boundary") + 0.8],
    [w(5, "parties"), w(5, "parties") + 1.0],
  ];
  return {
    pullBack: T.start(3) - 0.35,
    six: w(3, "six"),
    weeks: w(3, "eleven"),
    pour0,
    pourLen: T.end(3) - 0.15 - FLIGHT - pour0,
    counted: T.end(3) - 0.1,
    marek: T.end(3) + 0.05,
    subOn: T.end(3) + 0.9,
    stat1: T.end(3) + 0.95,
    stat2: w(4, "two"),
    subOff: T.start(5) - 0.5,
    win,
    party: w(5, "party"),
    sorted: win[4][1] + 1.4,
    rate: T.start(6) - 0.25,
    notices: T.start(7) - 0.25,
    dark: w(7, "Larger"),
    whole: T.start(8) - 0.25,
    four: w(8, "Four"),
  };
}

function field(ctx, w, q) {
  const { tl } = ctx;
  const m = buildMarks();
  const base = 0.46;
  const pos = (i, t) => {
    const s0 = q.win[m.cls[i]][0] + m.sfrac[i] * (q.win[m.cls[i]][1] - q.win[m.cls[i]][0]);
    if (t >= s0) {
      const p = (t - s0) / m.sdur[i];
      if (p >= 1) return [m.dx[i], m.dy[i]];
      const l1 = m.bx[i] - m.tx[i];
      const l2 = m.dy[i] - m.by[i];
      const l3 = m.dx[i] - m.tx[i];
      const s = inOut(p) * (l1 + l2 + l3);
      if (s < l1) return [m.bx[i] - s, m.by[i]];
      if (s < l1 + l2) return [m.tx[i], m.by[i] + s - l1];
      return [m.tx[i] + s - l1 - l2, m.dy[i]];
    }
    const d = q.pour0 + m.pdep[i] * q.pourLen;
    if (t < d) return null;
    // the block sits low, under the six centres, then comes up to its place
    const low = LOW * (1 - inOut(M.clamp((t - q.marek) / 0.8, 0, 1)));
    const p = (t - d) / FLIGHT;
    if (p >= 1) return [m.bx[i], m.by[i] + low];
    return [M.lerp(m.px[i], m.bx[i], outCubic(p)), M.lerp(m.py[i], m.by[i] + low, p * p)];
  };
  const draw = (c, t) => {
    if (t < q.pullBack) return;
    const light = new Path2D();
    const dark = new Path2D();
    const au = new Path2D();
    const sub = t >= q.subOn && t < q.subOff + 0.5;
    const dk = t >= q.dark && t < q.whole + 0.6;
    const four = t >= q.four;
    for (let i = 0; i < N; i++) {
      if (i === G) continue;
      const xy = pos(i, t);
      if (!xy) continue;
      const k = m.cls[i];
      let path = light;
      if (four && k > 0 && t >= q.four + (k - 1) * 0.1 + m.j[i] * 0.45) path = au;
      else if (dk && k >= 3 && t >= q.dark + m.j[i] * 0.5 && t < q.whole + m.j[i] * 0.5)
        path = dark;
      else if (sub && m.sub[i] && t >= q.subOn + m.tsub[i] * 1.2 && t < q.subOff + m.tsub[i] * 0.4)
        path = dark;
      path.rect(xy[0], xy[1], MARK, MARK);
    }
    c.fillStyle = w.c.ink;
    c.globalAlpha = base;
    c.fill(light);
    c.globalAlpha = 0.95;
    c.fill(dark);
    c.globalAlpha = 1;
    c.fillStyle = w.c.gold;
    c.fill(au);
    // the pair we followed: a gold mark in a ring, wherever it is
    const gt = q.pullBack + 0.7;
    if (t < gt) return;
    const [gx, gy] = pos(G, Math.max(t, q.pour0 + q.pourLen + FLIGHT)) ?? [m.bx[G], m.by[G]];
    const cx = gx + MARK / 2;
    const cy = gy + MARK / 2;
    const a = C.phase(t, gt, 0.35, "out-cubic");
    const s1 = q.win[1][1] + m.sdur[G]; // when it lands in its row
    const pulse =
      Math.sin(Math.PI * C.phase(t, gt, 0.9)) + Math.sin(Math.PI * C.phase(t, s1 - 0.1, 0.9));
    c.globalAlpha = a;
    c.fillStyle = w.c.ground;
    c.beginPath();
    c.arc(cx, cy, 19 + pulse * 12, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = w.c.gold;
    c.lineWidth = 4;
    c.beginPath();
    c.arc(cx, cy, 17 + pulse * 12, 0, Math.PI * 2);
    c.stroke();
    c.fillStyle = w.c.gold;
    c.beginPath();
    c.arc(cx, cy, 7, 0, Math.PI * 2);
    c.fill();
    c.globalAlpha = 1;
  };
  const cv = C.canvas(tl, w.root, draw, { x: 0, y: 0, w: DW, h: DH });
  cv.el.style.pointerEvents = "none";
  cv.el.setAttribute("data-layout-allow-occlusion", "");
  // under everything else in the world, and hidden until the pull-back
  w.root.insertBefore(cv.el, w.root.firstChild);
  hidden(cv.el);
  tl.set(cv.el, { opacity: 1 }, q.pullBack);
  return { cv, m };
}

// one centre, small: the plan's shapes at a third of their size
function glyph(parent, g) {
  const d = M.layer(parent, GLYPH.x(g), GLYPH.y(g));
  const s = M.svg(
    "svg",
    { width: GLYPH.w, height: GLYPH.h, viewBox: `0 ${PLAN.top} ${DW} ${PLAN.h}` },
    d,
  );
  s.style.display = "block";
  const st = { stroke: ink, strokeWidth: "9px", strokeLinejoin: "round", strokeLinecap: "round" };
  const y0 = PLAN.top;
  const y1 = PLAN.top + PLAN.h;
  shape(s, "path", { d: `M${ROAD.x0},${y0} L${ROAD.x0},${y1}` }, st);
  let from = y0;
  for (const top of [NORTH, SOUTH]) {
    const l = lanes(top);
    shape(
      s,
      "path",
      {
        d: `M${ROAD.x1},${from} L${ROAD.x1},${l.d0} L${CP.x0},${l.d0} L${CP.x0},${top} L${CP.x1},${top} L${CP.x1},${top + CP.h} L${CP.x0},${top + CP.h} L${CP.x0},${l.d1} L${ROAD.x1},${l.d1}`,
      },
      st,
    );
    shape(s, "path", { d: `M${GANTRY},${l.d0 - 6} L${GANTRY},${l.d1 + 6}` }, {
      ...st,
      strokeWidth: "16px",
    });
    from = l.d1;
  }
  shape(s, "path", { d: `M${ROAD.x1},${from} L${ROAD.x1},${y1}` }, st);
  shape(
    s,
    "rect",
    { x: CP.x0, y: CENTRE.y0, width: CP.x1 - CP.x0, height: CENTRE.y1 - CENTRE.y0 },
    { ...st, fill: hairline },
  );
  hidden(d);
  return d;
}

// ---------------------------------------------------------------- the pull-back
export function cohort(ctx) {
  const { b, tl, T, A, img } = ctx;
  const w = world(ctx);
  const p = buildPlan(w);
  const q = (w.q = cues(T));
  const t = q.pullBack;
  // the plan shrinks to the first of six centres
  const s1 = GLYPH.s;
  tl.sample(
    p.win,
    t,
    0.95,
    (u) => {
      const s = Math.exp(M.lerp(0, Math.log(s1), u));
      const f = (1 - s) / (1 - s1);
      return { x: GLYPH.x(0) * f, y: M.lerp(PLAN.top, GLYPH.y(0), f), scale: s };
    },
    { ease: "in-out-cubic" },
  );
  const glyphs = Array.from({ length: 6 }, (_, g) => glyph(w.root, g));
  fadeOut(tl, p.win, t + 0.75, 0.35);
  fadeIn(tl, glyphs[0], t + 0.75, 0.35);
  M.appear(tl, glyphs.slice(1), q.six - 0.1, { dur: 0.4, y: 0, scale: 0.7, stagger: 0.09 });
  // the record goes, but for the pair we followed: it shrinks to its mark
  const c = w.car;
  fadeOut(
    tl,
    [...c.head, c.lay, c.pairs[1].tokEl, ...c.pairs.flatMap((x) => [x.lin, x.lout])],
    t,
    0.3,
  );
  const p0 = c.pairs[0];
  const mid = { x: (STRIP.x0 + p0.x1) / 2, y: p0.y };
  const to = {
    x: X0 + (G % COLS) * PITCH + 1.5,
    y: BLOCK_Y + LOW + Math.floor(G / COLS) * PITCH + 1.5,
  };
  tl.sample(
    p0.tokEl,
    t,
    0.9,
    (u) => {
      const s = Math.exp(M.lerp(0, Math.log(0.09), u));
      return {
        x: M.lerp(mid.x, to.x, u) - mid.x * s,
        y: M.lerp(mid.y, to.y, u) - mid.y * s,
        scale: s,
      };
    },
    { ease: "in-out-cubic" },
  );
  fadeOut(tl, p0.tokEl, t + 0.7, 0.25);

  // the marks
  w.field = field(ctx, w, q);

  // the header: the count, and where and how long
  const count = txt(w.root, "24,318", X0, 156, { size: 80, weight: 300 });
  const cw = count.t.offsetWidth;
  const unit = txt(w.root, "entry–exit pairs", X0 + cw + 18, 193, { size: 36 });
  const where = txt(w.root, "6 centres", X1, 164, { size: 34, color: text2, anchor: "end" });
  const when = txt(w.root, "11 weeks", X1, 206, { size: 34, color: text2, anchor: "end" });
  hidden([count, unit, where, when]);
  fadeIn(tl, where, q.six, 0.35);
  fadeIn(tl, when, q.weeks, 0.35);
  fadeIn(tl, [count, unit], q.pour0 - 0.1, 0.35);
  tl.draw((now) => {
    const u = C.phase(now, q.pour0 + 0.2, q.counted - q.pour0 - 0.2, "out-quad");
    count.t.textContent = Math.round(N * u).toLocaleString("en-AU");
  });

  // Marek: the centres go, the block comes up under the count, the surveyed
  // pairs darken in it and the two measures land below
  const who = chip(w.root, A, img, b.speaker);
  fadeOut(tl, glyphs, q.marek, 0.3);
  fadeIn(tl, who, q.marek + 0.3, 0.4);
  fadeOut(tl, who, T.end(4) + 0.3);
  const y = 800;
  const stats = [
    [
      txt(w.root, SUB.toLocaleString("en-AU"), X0 - 6, y, { size: 170, weight: 300 }),
      txt(w.root, "pairs with paired ground truth", X0, y + 196, { size: 44 }),
      txt(w.root, "exit-lane intercept: party size, within-centre moves", X0, y + 256, {
        size: 34,
        color: text2,
      }),
    ],
    [
      txt(w.root, String(HOURS), X0 - 6, y + 400, { size: 170, weight: 300 }),
      txt(w.root, "hours of lane observation", X0, y + 596, { size: 44 }),
    ],
  ];
  M.appear(tl, stats[0], q.stat1, { dur: 0.5, stagger: 0.08 });
  M.appear(tl, stats[1], q.stat2, { dur: 0.5, stagger: 0.08 });
  fadeOut(tl, stats.flat(), q.subOff, 0.35);
  w.header = [count, unit, where, when];
  return [];
}

// ---------------------------------------------------------------- the sort
export function sort(ctx) {
  const { tl } = ctx;
  const w = world(ctx);
  const q = w.q;
  const g = svgLayer(w.root);
  const st = { stroke: muted, strokeWidth: "3px", strokeLinecap: "round", strokeLinejoin: "round" };
  // the trunk lane beside the block, and a turn into each row
  const last = ROWS.at(-1);
  const trunk = drawable(
    shape(g.s, "path", { d: `M${TRUNK},${BLOCK_Y} L${TRUNK},${last.top + last.h / 2}` }, st),
  );
  const mid = (r) => r.top + r.h / 2;
  const turns = ROWS.map((r) =>
    drawable(shape(g.s, "path", { d: `M${TRUNK},${mid(r)} L${X0 - 12},${mid(r)}` }, st)),
  );
  // the same turns in gold, for the four rows outside one party, one stay
  const au = { ...st, stroke: gold, strokeWidth: "5px" };
  const goldTurns = [
    drawable(shape(g.s, "path", { d: `M${TRUNK},${mid(ROWS[1])} L${TRUNK},${mid(last)}` }, au)),
    ...ROWS.slice(1).map((r) =>
      drawable(shape(g.s, "path", { d: `M${TRUNK},${mid(r)} L${X0 - 12},${mid(r)}` }, au)),
    ),
  ];
  const t = q.win[0][0];
  drawIn(tl, trunk, t - 0.5, 0.8);
  const labels = CLASSES.map((c, k) => {
    const r = ROWS[k];
    const [a, z] = q.win[k];
    const name = txt(w.root, c.name, X0, r.label + 8, { size: 36 });
    const share = txt(w.root, pct(c.share), X1, r.label, { size: 46, weight: 300, anchor: "end" });
    hidden([name, share]);
    drawIn(tl, turns[k], a - 0.2, 0.4);
    void z;
    fadeIn(tl, share, a, 0.3);
    fadeIn(tl, name, k ? a : q.party, 0.35);
    return { name, share };
  });
  w.rows = { layer: g.d, trunk, turns, goldTurns, labels };
  return [];
}

// ---------------------------------------------------------------- the two rates
export function rate(ctx) {
  const { b, tl, T, A, img } = ctx;
  const w = world(ctx);
  const q = w.q;
  const L = b.line;
  const who = chip(w.root, A, img, b.speaker);
  fadeIn(tl, who, q.rate, 0.4);
  fadeOut(tl, who, T.end(L) + 0.3);
  const span = X1 - X0;
  const x = (v) => (span * v) / 100;
  const H_ = 64;
  const bar = (y, lines, value, color, at, atFill) => {
    const num = txt(w.root, pct(value), X0 - 4, y, { size: 112, weight: 300, color });
    const nw = num.t.offsetWidth;
    const names = lines.map((s, i) => txt(w.root, s, X0 + nw + 24, y + 20 + i * 46, { size: 38 }));
    const track = box(w.root, X0, y + 136, span, H_, { border: `3px solid ${muted}` });
    const fill = box(w.root, X0, y + 136, x(value), H_, { background: color });
    hidden([num, track, ...names]);
    M.set(fill, { scaleX: 0 });
    fadeIn(tl, [...names, track], at, 0.4);
    fadeIn(tl, num, atFill - 0.1, 0.3);
    tl.to(fill, { scaleX: 1 }, atFill, { dur: 1.0, ease: "out-cubic" });
    tl.draw((now) => {
      num.t.textContent = pct(value * C.phase(now, atFill, 1.0, "out-cubic"));
    });
    return { els: [num, track, fill, ...names], y: y + 136 };
  };
  const tA = T.word(L, "ninety-four");
  const tB = T.word(L, "eighty-one");
  const A_ = bar(
    266,
    ["Published compliance,", "per cent of pairs"],
    PUBLISHED,
    ink,
    q.rate + 0.15,
    tA,
  );
  const B_ = bar(
    496,
    ["Recomputed on", "shopping parties"],
    RECOMPUTED,
    gold,
    T.word(L, "Recomputed") - 0.1,
    tB,
  );
  // the shortfall: the published bar past the recomputed rate goes to outline
  const over = box(w.root, X0 + x(RECOMPUTED), A_.y, x(PUBLISHED - RECOMPUTED), H_, {
    background: ground,
    border: `3px solid ${ink}`,
  });
  const drop = box(w.root, X0 + x(RECOMPUTED) - 1.5, A_.y + H_, 0, B_.y - A_.y - H_, {
    borderLeft: `3px dashed ${ink}`,
  });
  hidden([over, drop]);
  fadeIn(tl, [drop, over], tB + 1.0, 0.5, 0.15);
  fadeOut(tl, [...A_.els, ...B_.els, over, drop], q.dark - 0.45, 0.35);
  return [];
}

// ---------------------------------------------------------------- the notices
export function notices(ctx) {
  const { b, tl, T } = ctx;
  const w = world(ctx);
  const q = w.q;
  const L = b.line;
  const CELL = 26;
  const STEP = 30;
  const side = 9 * STEP + CELL; // 296
  const grid = (gx, value, label, color, at) => {
    const top = 430;
    const num = txt(w.root, pct(value), gx - 4, 262, { size: 96, weight: 300, color });
    const name = txt(w.root, label, gx, 370, { size: 38 });
    const cells = [];
    const fills = [];
    for (let i = 0; i < 100; i++) {
      const cx = gx + (i % 10) * STEP;
      const cy = top + Math.floor(i / 10) * STEP;
      cells.push(box(w.root, cx, cy, CELL, CELL, { border: `2px solid ${muted}` }));
      const part = M.clamp(value - i, 0, 1);
      if (part > 0) fills.push(box(w.root, cx, cy, CELL * part, CELL, { background: color }));
    }
    hidden([num, name, ...cells, ...fills]);
    fadeIn(tl, name, q.dark - 0.1, 0.4);
    tl.to(cells, { opacity: 1 }, q.dark - 0.1, { dur: 0.2, stagger: 0.005 });
    fadeIn(tl, num, at - 0.1, 0.3);
    const dur = 0.5 + value / 60;
    tl.to(fills, { opacity: 1 }, at, { dur: 0.12, stagger: dur / fills.length });
    tl.draw((now) => {
      num.t.textContent = pct(value * C.phase(now, at, dur, "out-quad"));
    });
    return [num, name, ...cells, ...fills];
  };
  const left = X0 + 30;
  const all = [
    ...grid(left, NOTICE_PAIRS, "of pairs", ink, T.word(L, "eighteen")),
    ...grid(X1 - 30 - side, NOTICES, "of notices issued", gold, T.word(L, "sixty-one")),
  ];
  fadeOut(tl, all, q.whole - 0.2, 0.35);
  return [];
}

// ---------------------------------------------------------------- the whole picture
export function whole(ctx) {
  const { b, tl, T, A, img } = ctx;
  const w = world(ctx);
  const q = w.q;
  const L = b.line;
  const who = chip(w.root, A, img, b.speaker);
  fadeIn(tl, who, q.whole, 0.4);
  // the poster's own sentence, each word lit as it is said
  const quote = M.layer(w.root, X0, 286);
  Object.assign(quote.style, {
    width: `${X1 - X0}px`,
    fontSize: "58px",
    fontWeight: 300,
    lineHeight: 1.22,
  });
  const lines = [
    ["\u201CA", "plate", "pair", "is", "not", "a", "visit."],
    ["Four", "in", "ten", "are", "something", "else.\u201D"],
  ];
  const seen = {};
  lines.forEach((ws, n) => {
    const row = M.el("div", {}, quote);
    row.style.whiteSpace = "nowrap";
    ws.forEach((word, i) => {
      const span = M.el("span", { text: `${word} ` }, row);
      if (n === 1 && i < 3) span.style.color = gold;
      M.set(span, { opacity: 0.18 });
      const key = word.toLowerCase().replace(/[^a-z]/g, "");
      seen[key] = (seen[key] ?? 0) + 1;
      tl.to(span, { opacity: 1 }, T.word(L, word, seen[key]), { dur: 0.4, ease: "out-cubic" });
    });
  });
  hidden(quote);
  fadeIn(tl, quote, q.whole + 0.1, 0.4);
  // "Four in ten": the four rows outside one party, one stay, and their share
  const big = txt(w.root, pct(OUTSIDE), X0 - 5, 468, { size: 150, weight: 300, color: gold });
  const bw = big.t.offsetWidth;
  const l1 = txt(w.root, "of pairs fall outside the", X0 + bw + 26, 500, { size: 36 });
  const l2 = txt(w.root, "one-party, one-stay class", X0 + bw + 26, 548, { size: 36 });
  M.appear(tl, [big, l1, l2], q.four + 0.25, { dur: 0.5, stagger: 0.08 });
  drawIn(tl, w.rows.goldTurns, q.four, 0.6, 0.08);
  w.rows.labels.slice(1).forEach(({ share }, k) => {
    tl.to(share.t, { color: w.c.gold }, q.four + 0.1 + k * 0.1, { dur: 0.4 });
  });
  return [w.root];
}
