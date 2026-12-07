// What the Wheel Spends at Night, Explained: the scenes this video draws for
// itself (beats.js calls one export per `scene` beat in spec.json). Every
// number on screen is the paper's (slop-paper-whether-slowing-an-u9d4xf): the
// speeds from its trial design, the wheel draw (13.8 W, 4.4 W, 68%) from Wheel
// draw, the floor oxygen from Night biomass loss, the band balances from
// Table 1, the break-even temperatures from The balance by temperature, and the
// gate's counts from An operating rule.
//
// The raceway, the channel sections and the night marks are schematic. Each of
// the 48 nights is a mark in its Table 1 band; the paper gives no night's own
// temperature, so the marks sit in rows by band, split at 16 °C only as the
// gate's counts require (9 below 14 °C and 7 of the 14--17 °C band make the
// gate's 16). The 18 paying nights are the gate's 15 and 3 above it; which
// marks carry them is illustrative.

import * as M from "./kit/motion/motion.js";
import * as C from "./kit/motion/canvas.js";

// ---------------------------------------------------------------- the data
const DAY = 0.25; // m/s, the control speed
const SLOW = 0.1; // m/s, the night setting
const DRAW = { day: 13.8, slow: 4.4 }; // W per wheel
// Table 1, coolest first: nights, net balance at eps = 1 and eps = 2.5 (kJ/m2)
const BANDS = [
  { lo: 11, hi: 14, n: 9, net: [6.0, 17.8] },
  { lo: 14, hi: 17, n: 14, net: [0.4, 12.2] },
  { lo: 17, hi: 20, n: 15, net: [-6.5, 5.2] },
  { lo: 20, hi: 23, n: 10, net: [-21.0, -9.2] },
];
const BREAK = [16.2, 19.4]; // break-even, delivered and primary (°C)
const GATE = 16; // the operating rule's gate (°C)

// ---------------------------------------------------------------- helpers
const INK = "var(--video-text)";
const GOLD = "var(--video-accent)";
const BRONZE = "var(--video-accent-2)";
const TEXT2 = "var(--video-text-2)";
const MUTED = "var(--muted)";
const HAIR = "var(--hairline)";
const GROUND = "var(--video-ground)";
const tok = (S, name) => getComputedStyle(S.root).getPropertyValue(name).trim();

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
function label(parent, s, x, y, { size = 36, weight = 400, color = INK, anchor = "start" } = {}) {
  const e = M.svg("text", { x, y, "text-anchor": anchor, text: s }, parent);
  Object.assign(e.style, { fontSize: `${size}px`, fontWeight: weight, fill: color });
  return e;
}
function div(parent, s, x, y, style = {}) {
  const e = M.el("div", { class: "layer", text: s }, parent);
  Object.assign(e.style, { whiteSpace: "nowrap", ...style });
  M.set(e, { x, y });
  return e;
}
function kicker(parent, s, x, y) {
  return div(parent, s, x, y, {
    fontSize: "30px",
    fontWeight: "600",
    letterSpacing: "0.08em",
    textTransform: "uppercase",
    color: BRONZE,
  });
}
// a path drawn on by its dash
function drawable(e) {
  e.setAttribute("pathLength", 1);
  Object.assign(e.style, { strokeDasharray: "1 2", strokeDashoffset: "1" });
  return e;
}
const drawIn = (tl, els, t, dur = 0.6, stagger = 0) =>
  tl.to(els, { strokeDashoffset: 0 }, t, { dur, stagger, ease: "out-cubic" });
const hidden = (els) => M.set(els, { opacity: 0 });
const fadeIn = (tl, els, t, dur = 0.4, stagger = 0) =>
  tl.to(els, { opacity: 1 }, t, { dur, stagger, ease: "out-cubic" });
const fadeOut = (tl, els, t, dur = 0.35) =>
  tl.to(els, { opacity: 0 }, t, { dur, ease: "in-cubic" });
const ph = (t, t0, dur, e = "in-out-cubic") => C.phase(t, t0, dur, e);
const signed = (v) => `${v < 0 ? "−" : "+"}${Math.abs(v).toFixed(1)}`;

// the researcher speaking, across the top: headshot, name and school
function speaker(scene, A, img, ref, x = 60, y = 34) {
  const who = A.people[ref.headshot];
  const box = M.layer(scene, x, y);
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
    left: "148px",
    top: "8px",
    fontSize: "44px",
    fontWeight: "400",
    whiteSpace: "nowrap",
  });
  const school = M.el("div", { text: who.school }, box);
  Object.assign(school.style, {
    position: "absolute",
    left: "148px",
    top: "66px",
    fontSize: "32px",
    whiteSpace: "nowrap",
    color: TEXT2,
  });
  hidden(box);
  return box;
}

// a drawn pointer, its tip at the layer's origin
function cursorEl(scene) {
  const c = M.layer(scene, 0, 0);
  c.innerHTML =
    '<svg width="60" height="72" viewBox="-3 -3 60 72" style="position:absolute;left:-3px;top:-3px;overflow:visible">' +
    '<path d="M0 0 L0 50 L12.5 38.5 L21.5 59 L30.5 55 L21.5 35 L38 35 Z" ' +
    'style="fill: var(--video-text); stroke: var(--video-ground); stroke-width: 3; stroke-linejoin: round"/></svg>';
  M.set(c, { opacity: 0, transformOrigin: "0 0" });
  return c;
}
// its moves: travel on a slight arc, eased; a press with a gold ring
function driver(tl, scene, cursor, start) {
  let at = { ...start };
  M.set(cursor, { x: start.x, y: start.y });
  const rings = [];
  return {
    rings,
    move(to, t, dur = 0.8) {
      const from = { ...at };
      const bow = Math.min(60, Math.hypot(to.x - from.x, to.y - from.y) * 0.12);
      tl.sample(
        cursor,
        t,
        dur,
        (p) => ({
          x: M.lerp(from.x, to.x, p),
          y: M.lerp(from.y, to.y, p) - bow * Math.sin(Math.PI * p),
        }),
        { ease: "in-out-cubic", step: 0.02 },
      );
      at = { ...to };
    },
    // a straight drag, the cursor pressed throughout
    drag(to, t, dur) {
      tl.to(cursor, { x: to.x, y: to.y }, t, { dur, ease: "in-out-cubic" });
      at = { ...to };
    },
    press(t, { hold = 0 } = {}) {
      tl.to(cursor, { scale: 0.84 }, t - 0.08, { dur: 0.08, ease: "in-quad" });
      tl.to(cursor, { scale: 1 }, t + 0.02 + hold, { dur: 0.16, ease: "out-quad" });
      const ring = M.layer(scene, at.x - 40, at.y - 40);
      Object.assign(ring.style, {
        width: "80px",
        height: "80px",
        borderRadius: "50%",
        border: "3px solid var(--video-accent)",
      });
      M.set(ring, { opacity: 0, scale: 0.3, transformOrigin: "50% 50%" });
      tl.to(ring, { opacity: 0.9 }, t, { dur: 0.05 });
      tl.to(ring, { scale: 1.1 }, t, { dur: 0.5, ease: "out-cubic" });
      tl.to(ring, { opacity: 0 }, t + 0.1, { dur: 0.45, ease: "out-quad" });
      rings.push(ring);
    },
  };
}

// Distance a flow has travelled by t (m/s x s), its speed stepping between
// values with a linear ramp: precomputed at build time, looked up by t.
function odometer(keys, from, to, ramp = 0.7) {
  const speed = (t) => {
    let v = keys[0][1];
    for (let i = 1; i < keys.length; i++) {
      const [tk, vk] = keys[i];
      if (t <= tk) break;
      v += (vk - v) * Math.min(1, (t - tk) / ramp);
    }
    return v;
  };
  const dt = 0.01;
  const n = Math.ceil((to - from) / dt) + 1;
  const cum = new Float64Array(n);
  for (let i = 1; i < n; i++) cum[i] = cum[i - 1] + speed(from + (i - 0.5) * dt) * dt;
  const odo = (t) => {
    const x = (t - from) / dt;
    if (x <= 0) return speed(from) * (t - from);
    if (x >= n - 1) return cum[n - 1] + speed(to) * (t - from - (n - 1) * dt);
    const i = Math.floor(x);
    return cum[i] + (cum[i + 1] - cum[i]) * (x - i);
  };
  odo.speed = speed;
  return odo;
}

// A point at distance u along a stadium's centreline: down the left straight,
// round the bottom bend, up the right, round the top (y down).
function stadiumPoint(cx, cy, r, hs, u) {
  const s1 = 2 * hs;
  const a = Math.PI * r;
  const L = 2 * s1 + 2 * a;
  u = ((u % L) + L) % L;
  if (u < s1) return [cx - r, cy - hs + u];
  u -= s1;
  if (u < a) {
    const th = Math.PI - u / r;
    return [cx + r * Math.cos(th), cy + hs + r * Math.sin(th)];
  }
  u -= a;
  if (u < s1) return [cx + r, cy + hs - u];
  u -= s1;
  const th = -u / r;
  return [cx + r * Math.cos(th), cy - hs + r * Math.sin(th)];
}

// One raceway from above: the stadium wall, the centre baffle, the wheel across
// the left channel with its motor, and flow marks round the channel's
// centreline, moved by odo(t) at k px per metre. slow(t) lights the wheel gold.
function raceway(tl, parent, { cx, cy, ro, hs, odo, k, marks = 14, r = 8, slow = () => false }) {
  const g = M.svg("g", {}, parent);
  const stadium = (rr) =>
    `M${cx - rr},${cy - hs} L${cx - rr},${cy + hs} A${rr},${rr} 0 0 0 ${cx + rr},${cy + hs} ` +
    `L${cx + rr},${cy - hs} A${rr},${rr} 0 0 0 ${cx - rr},${cy - hs} Z`;
  const wall = drawable(
    shape(g, "path", { d: stadium(ro), fill: "none" }, { stroke: INK, strokeWidth: "5px" }),
  );
  const baffle = drawable(
    shape(
      g,
      "path",
      { d: `M${cx},${cy - hs} L${cx},${cy + hs}`, fill: "none" },
      { stroke: INK, strokeWidth: "8px", strokeLinecap: "round" },
    ),
  );
  const rc = ro / 2;
  const L = 4 * hs + 2 * Math.PI * rc;
  const flow = M.svg("g", {}, g);
  const dots = Array.from({ length: marks }, () =>
    shape(flow, "circle", { r, cx: 0, cy: 0 }, { fill: INK }),
  );
  // the wheel: a housing across the left channel, blades sweeping through it
  const wy = cy - hs * 0.35;
  const wx0 = cx - ro + 8;
  const wx1 = cx - 10;
  const wh = Math.max(36, ro * 0.22);
  const wheel = M.svg("g", {}, g);
  const housing = shape(
    wheel,
    "rect",
    { x: wx0, y: wy - wh / 2, width: wx1 - wx0, height: wh },
    { fill: GROUND, stroke: INK, strokeWidth: "4px" },
  );
  const blades = [0, 1, 2].map(() =>
    shape(
      wheel,
      "line",
      { x1: wx0 + 4, x2: wx1 - 4, y1: wy, y2: wy },
      { stroke: INK, strokeWidth: "4px" },
    ),
  );
  const mw = Math.max(26, ro * 0.16);
  const shaft = shape(
    wheel,
    "line",
    { x1: wx0 - 8 - mw * 0.6, x2: wx0, y1: wy, y2: wy },
    { stroke: INK, strokeWidth: "5px" },
  );
  const motor = shape(
    wheel,
    "rect",
    { x: cx - ro - 14 - mw * 1.4, y: wy - mw / 2, width: mw, height: mw },
    { fill: INK },
  );
  hidden([flow, wheel]);
  tl.draw((t) => {
    const d = odo(t) * k;
    dots.forEach((dot, i) => {
      const [x, y] = stadiumPoint(cx, cy, rc, hs, (i * L) / marks + d);
      dot.setAttribute("cx", x.toFixed(1));
      dot.setAttribute("cy", y.toFixed(1));
    });
    blades.forEach((b, j) => {
      const y = wy - wh / 2 + ((((d * 0.5 + (j * wh) / 3) % wh) + wh) % wh);
      b.setAttribute("y1", y.toFixed(1));
      b.setAttribute("y2", y.toFixed(1));
    });
    const c = slow(t) ? GOLD : INK;
    housing.style.stroke = c;
    for (const b of blades) b.style.stroke = c;
    shaft.style.stroke = c;
    motor.style.fill = c;
  });
  return { g, wall, baffle, flow, wheel };
}

// ---------------------------------------------------------------- 1. pond
// One raceway from above, a cursor turning its wheel down from day speed to
// the night setting; the two sides of the question come up below.
export function pond({ b, t0, t1, tl, W, H, scene, A, img, cue }) {
  const { d, s } = svgLayer(scene, W, H);
  hidden(d);
  fadeIn(tl, d, t0, 0.3);
  const els = [d];
  const who = speaker(scene, A, img, b.speaker);
  fadeIn(tl, who, t0 + 0.15, 0.5);
  els.push(who);

  // the slider's geometry: speed to x
  const TX0 = 140;
  const TX1 = 940;
  const TY = 1350;
  const vx = (v) => TX0 + ((v - 0.05) / 0.25) * (TX1 - TX0);
  const tPress = cue(b.slow) - 0.15;
  const tDrag = cue(b.slow);
  const dragDur = 0.8;

  const odo = odometer(
    [
      [t0, DAY],
      [tDrag, SLOW],
    ],
    t0 - 1,
    t1 + 1,
    dragDur,
  );
  const slowed = (t) => t >= tDrag + 0.1;
  const pondEls = raceway(tl, s, {
    cx: 570,
    cy: 680,
    ro: 290,
    hs: 200,
    odo,
    k: 1100,
    marks: 16,
    r: 9,
    slow: slowed,
  });
  drawIn(tl, [pondEls.wall, pondEls.baffle], t0 + 0.2, 0.9, 0.15);
  fadeIn(tl, [pondEls.flow, pondEls.wheel], t0 + 0.6, 0.5);

  // the speed control
  const ctl = M.svg("g", {}, s);
  hidden(ctl);
  label(ctl, "Wheel speed", 60, 1268, { size: 40, weight: 400 });
  const readout = label(ctl, "0.25 m/s", 1020, 1268, { size: 52, weight: 300, anchor: "end" });
  shape(
    ctl,
    "line",
    { x1: TX0, x2: TX1, y1: TY, y2: TY },
    { stroke: HAIR, strokeWidth: "8px", strokeLinecap: "round" },
  );
  for (const v of [SLOW, DAY]) {
    shape(
      ctl,
      "line",
      { x1: vx(v), x2: vx(v), y1: TY + 22, y2: TY + 40 },
      { stroke: MUTED, strokeWidth: "3px" },
    );
    label(ctl, v.toFixed(2), vx(v), TY + 82, { size: 34, color: TEXT2, anchor: "middle" });
  }
  const fill = shape(
    ctl,
    "line",
    { x1: TX0, x2: vx(DAY), y1: TY, y2: TY },
    { stroke: INK, strokeWidth: "8px", strokeLinecap: "round" },
  );
  const knob = shape(
    ctl,
    "circle",
    { cx: vx(DAY), cy: TY, r: 24 },
    { fill: GROUND, stroke: INK, strokeWidth: "5px" },
  );
  fadeIn(tl, ctl, cue(b.at) - 0.3, 0.5);
  tl.draw((t) => {
    const p = ph(t, tDrag, dragDur);
    const v = M.lerp(DAY, SLOW, p);
    const x = vx(v);
    knob.setAttribute("cx", x.toFixed(1));
    fill.setAttribute("x2", x.toFixed(1));
    readout.textContent = `${v.toFixed(2)} m/s`;
    const c = p > 0 ? GOLD : INK;
    readout.style.fill = c;
    knob.style.stroke = c;
    fill.style.stroke = c;
  });

  // the cursor turns it down
  const cur = cursorEl(scene);
  const drv = driver(tl, scene, cur, { x: 1120, y: 1560 });
  els.push(cur);
  fadeIn(tl, cur, tPress - 1.0, 0.2);
  drv.move({ x: vx(DAY), y: TY }, tPress - 0.95, 0.8);
  drv.press(tPress, { hold: dragDur + 0.15 });
  drv.drag({ x: vx(SLOW), y: TY }, tDrag, dragDur);
  drv.move({ x: 1140, y: 1250 }, tDrag + dragDur + 0.3, 0.7);
  els.push(...drv.rings);

  // the two sides of the question, on a level beam
  const bal = M.svg("g", {}, s);
  const beamY = 1530;
  const beam = shape(
    bal,
    "line",
    { x1: 170, x2: 910, y1: beamY, y2: beamY },
    { stroke: INK, strokeWidth: "5px", strokeLinecap: "round" },
  );
  const post = shape(
    bal,
    "path",
    { d: `M540,${beamY} L512,${beamY + 46} L568,${beamY + 46} Z` },
    { fill: INK },
  );
  const saved = label(bal, "Electricity saved", 250, beamY - 30, { size: 42, anchor: "middle" });
  const lost = label(bal, "Biomass lost", 830, beamY - 30, {
    size: 42,
    anchor: "middle",
    color: GOLD,
    weight: 500,
  });
  hidden([beam, post, saved, lost]);
  fadeIn(tl, [beam, post], cue(b.saved) - 0.3, 0.4);
  tl.fromTo(saved, { opacity: 0, y: 14 }, { opacity: 1, y: 0 }, cue(b.saved), {
    dur: 0.45,
    ease: "out-cubic",
  });
  tl.fromTo(lost, { opacity: 0, y: 14 }, { opacity: 1, y: 0 }, cue(b.lost), {
    dur: 0.45,
    ease: "out-cubic",
  });
  return els;
}

// ---------------------------------------------------------------- 2. trial
// Four ponds and a night counter: two wheels slow each night, the pairs change
// over at night 25.
export function trial({ b, t0, t1, tl, W, H, scene, cue }) {
  const { d, s } = svgLayer(scene, W, H);
  hidden(d);
  fadeIn(tl, d, t0, 0.3);
  const els = [d];
  const tSlow = cue(b.slowed ?? [b.line, "slowed"]);
  const tSwap = cue(b.swap) - 0.15;
  const tRun0 = tSlow;
  const tRun1 = cue([b.line, "Halfway"]);
  const tRun2 = tSwap + 0.35;
  const tRun3 = Math.min(t1 - 0.15, tRun2 + 0.75);
  const night = (t) => {
    if (t < tRun0) return 1;
    if (t < tRun1) return 1 + Math.floor(23 * ph(t, tRun0, tRun1 - tRun0, "linear") + 1e-6);
    if (t < tSwap) return 24;
    if (t < tRun2) return 25;
    return 25 + Math.floor(23 * ph(t, tRun2, tRun3 - tRun2, "linear") + 1e-6);
  };

  // the counter
  const head = M.layer(scene, 0, 70);
  const k = kicker(head, "Night", 0, 0, {});
  Object.assign(k.style, { width: `${W}px`, textAlign: "center" });
  const numRow = M.el("div", { class: "layer" }, head);
  Object.assign(numRow.style, { width: `${W}px`, textAlign: "center", whiteSpace: "nowrap" });
  M.set(numRow, { x: 0, y: 44 });
  const num = M.el("span", { text: "1" }, numRow);
  Object.assign(num.style, {
    fontSize: "150px",
    fontWeight: "300",
    fontVariantNumeric: "tabular-nums",
    lineHeight: "1",
  });
  const of = M.el("span", { text: " of 48" }, numRow);
  Object.assign(of.style, { fontSize: "56px", fontWeight: "300", color: TEXT2 });
  hidden(head);
  fadeIn(tl, head, cue(b.nights) - 0.2, 0.4);
  els.push(head);
  tl.draw((t) => {
    num.textContent = String(night(t));
  });

  // four ponds, 2 x 2; the top pair slows first
  const cells = [
    [290, 590],
    [780, 590],
    [290, 1190],
    [780, 1190],
  ];
  const isSlow = (i, t) => (i < 2 ? t >= tSlow && t < tSwap : t >= tSwap);
  cells.forEach(([cx, cy], i) => {
    const keys =
      i < 2
        ? [
            [t0, DAY],
            [tSlow, SLOW],
            [tSwap, DAY],
          ]
        : [
            [t0, DAY],
            [tSwap, SLOW],
          ];
    const odo = odometer(keys, t0 - 1, t1 + 1, 0.5);
    const p = raceway(tl, s, {
      cx: cx + 20,
      cy,
      ro: 140,
      hs: 120,
      odo,
      k: 700,
      marks: 10,
      r: 6,
      slow: (t) => isSlow(i, t),
    });
    const at = t0 + 0.05 + i * 0.12;
    drawIn(tl, [p.wall, p.baffle], at, 0.7, 0.1);
    fadeIn(tl, [p.flow, p.wheel], at + 0.3, 0.4);
    const speed = label(s, "0.25 m/s", cx + 20, cy + 120 + 140 + 62, {
      size: 40,
      anchor: "middle",
      weight: 400,
    });
    hidden(speed);
    fadeIn(tl, speed, at + 0.4, 0.4);
    tl.draw((t) => {
      const sl = isSlow(i, t);
      speed.textContent = sl ? "0.10 m/s" : "0.25 m/s";
      speed.style.fill = sl ? GOLD : INK;
      speed.style.fontWeight = sl ? "500" : "400";
    });
  });
  return els;
}

// ---------------------------------------------------------------- 3. meter
// The metered draw per wheel at each speed: the slowed column falls from
// 13.8 W to 4.4 W, and the 68% lands in the gap it leaves.
export function meter({ b, t0, t1, tl, W, H, scene, cue }) {
  const { d, s } = svgLayer(scene, W, H);
  hidden(d);
  fadeIn(tl, d, t0, 0.3);
  const head = kicker(scene, "Wheel draw at night", 0, 120);
  Object.assign(head.style, { width: `${W}px`, textAlign: "center" });
  hidden(head);
  fadeIn(tl, head, t0, 0.4);
  const BASE = 1390;
  const PX = 60; // px per W
  const cols = [
    { x: 170, v: DRAW.day, speed: "0.25 m/s", name: "Day speed", gold: false },
    { x: 650, v: DRAW.slow, speed: "0.10 m/s", name: "Slowed", gold: true },
  ];
  const BW = 260;
  const tGrow = t0 + 0.05;
  const tFall = cue(b.at) + 0.35;
  const tPct = cue(b.pct);
  shape(s, "line", { x1: 100, x2: 980, y1: BASE, y2: BASE }, { stroke: INK, strokeWidth: "4px" });
  const ghost = shape(
    s,
    "rect",
    { x: cols[1].x, y: BASE - DRAW.day * PX, width: BW, height: DRAW.day * PX },
    { fill: "none", stroke: MUTED, strokeWidth: "3px", strokeDasharray: "12 10" },
  );
  hidden(ghost);
  fadeIn(tl, ghost, tFall, 0.3);
  cols.forEach((c, i) => {
    const bar = shape(
      s,
      "rect",
      { x: c.x, width: BW, y: BASE, height: 0 },
      { fill: i ? GOLD : INK },
    );
    const val = label(s, "", c.x + BW / 2, BASE, {
      size: 64,
      weight: 300,
      anchor: "middle",
      color: i ? GOLD : INK,
    });
    const sp = label(s, c.speed, c.x + BW / 2, BASE + 62, { size: 40, anchor: "middle" });
    const nm = label(s, c.name, c.x + BW / 2, BASE + 110, {
      size: 34,
      anchor: "middle",
      color: TEXT2,
    });
    hidden([sp, nm]);
    fadeIn(tl, [sp, nm], tGrow + 0.2, 0.4);
    tl.draw((t) => {
      const g = ph(t, tGrow + i * 0.1, 0.6, "out-cubic");
      const v = i ? M.lerp(DRAW.day, DRAW.slow, ph(t, tFall, 0.8)) : DRAW.day;
      const h = v * PX * g;
      bar.setAttribute("y", (BASE - h).toFixed(1));
      bar.setAttribute("height", h.toFixed(1));
      val.setAttribute("y", (BASE - h - 26).toFixed(1));
      val.textContent = g > 0 ? `${v.toFixed(1)} W` : "";
    });
  });
  const pct = label(s, "−68%", cols[1].x + BW / 2, BASE - DRAW.day * PX + 260, {
    size: 150,
    weight: 300,
    anchor: "middle",
    color: GOLD,
  });
  M.set(pct, { transformOrigin: "50% 50%" });
  hidden(pct);
  M.appear(tl, pct, tPct - 0.1, { dur: 0.5, scale: 0.9, y: 16 });
  return [d, head];
}

// ---------------------------------------------------------------- 4. settle
// Two channel sections: at day speed the cells stay up; slowed, they sink
// into a layer on the floor. Then the bend floors' oxygen on the ten nights
// above 20 °C: below 1 mg/L before dawn on seven, in the slowed ponds only.
export function settle({ b, t0, t1, tl, S, W, H, scene, A, img, cue }) {
  const els = [];
  const who = speaker(scene, A, img, b.speaker);
  fadeIn(tl, who, t0 + 0.1, 0.5);
  els.push(who);
  const { d, s } = svgLayer(scene, W, H);
  hidden(d);
  fadeIn(tl, d, t0, 0.3);
  els.push(d);

  const X0 = 60;
  const X1 = 1020;
  const secs = [
    { top: 290, bot: 540, v: DAY, name: "Day speed · 0.25 m/s", gold: false },
    { top: 680, bot: 930, v: SLOW, name: "Slowed · 0.10 m/s", gold: true },
  ];
  const tSettle = cue(b.settle);
  const tLayer = cue([b.line, "layer"]);
  const tFloor = cue([b.line, "floor"]);
  const tOxy = cue(b.oxygen);
  const tWarm = cue([b.line, "warm"]);
  secs.forEach((c, i) => {
    const nm = div(scene, c.name, X0, c.top - 66, {
      fontSize: "38px",
      fontWeight: c.gold ? "500" : "400",
      color: c.gold ? BRONZE : INK,
    });
    hidden(nm);
    fadeIn(tl, nm, t0 + 0.25 + i * 0.2, 0.4);
    els.push(nm);
    const surf = drawable(
      shape(
        s,
        "path",
        { d: `M${X0},${c.top} L${X1},${c.top}`, fill: "none" },
        { stroke: MUTED, strokeWidth: "3px", strokeDasharray: "1 2" },
      ),
    );
    const floor = drawable(
      shape(
        s,
        "path",
        { d: `M${X0},${c.bot} L${X1},${c.bot}`, fill: "none" },
        { stroke: INK, strokeWidth: "6px" },
      ),
    );
    drawIn(tl, [surf, floor], t0 + 0.2 + i * 0.2, 0.7);
    // the surface line is dashed: draw it on as a fade rather than a dash
    surf.style.strokeDasharray = "16 12";
    surf.style.strokeDashoffset = "0";
    hidden(surf);
    fadeIn(tl, surf, t0 + 0.3 + i * 0.2, 0.5);
  });
  // the settled layer, lit
  const layerBand = shape(
    s,
    "rect",
    { x: X0, y: secs[1].bot - 30, width: X1 - X0, height: 30 },
    { fill: GOLD, opacity: 0 },
  );
  tl.to(layerBand, { opacity: 0.28 }, tLayer, { dur: 0.5 });

  // the cells, seeded; the slowed section's sink to the floor after "settle"
  const r = C.rng(11);
  const cells = secs.flatMap((c, i) =>
    Array.from({ length: 95 }, () => ({
      sec: i,
      x0: r() * (X1 - X0),
      y0: c.top + 14 + r() * (c.bot - c.top - 28),
      ph: r() * Math.PI * 2,
      ts: tSettle + r() * 1.6,
      dur: 1.2 + r() * 1.2,
      rest: c.bot - 8 - r() * 20,
    })),
  );
  const INKC = tok(S, "--video-text");
  const GOLDC = tok(S, "--video-accent");
  const field = C.canvas(
    tl,
    d,
    (ctx, t) => {
      for (const c of cells) {
        const sec = secs[c.sec];
        const v = (c.sec ? 90 : 220) * (sec.v === SLOW ? 1 : 1); // px/s along the channel
        let x = c.x0 + v * (t - t0);
        let y = c.y0 + 5 * Math.sin(1.3 * t + c.ph);
        let lit = false;
        if (c.sec === 1) {
          // sinking: p from 0 to 1 over [ts, ts + dur]; settled cells all but stop
          const p = M.clamp((t - c.ts) / c.dur, 0, 1);
          const e = M.ease("in-out-quad")(p);
          y = M.lerp(c.y0 + 5 * Math.sin(1.3 * t + c.ph), c.rest, e);
          const ip =
            t < c.ts
              ? 0
              : t < c.ts + c.dur
                ? (t - c.ts) ** 2 / (2 * c.dur)
                : c.dur / 2 + (t - c.ts - c.dur);
          x = c.x0 + v * (t - t0) - v * 0.92 * ip;
          lit = p >= 1 && t >= tOxy + (c.x0 / (X1 - X0)) * 0.6;
        }
        const w = X1 - X0;
        x = X0 + (((x % w) + w) % w);
        ctx.fillStyle = lit ? GOLDC : INKC;
        ctx.beginPath();
        ctx.arc(x, y, 6, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    { x: 0, y: 0, w: W, h: 960 },
  );
  M.set(field.el, { opacity: 0 });
  fadeIn(tl, field.el, t0 + 0.5, 0.5);

  // the bend floors on the ten nights above 20 °C
  const PY = 1010;
  const k = kicker(scene, "Bend floor oxygen · nights above 20 °C", X0, PY);
  hidden(k);
  fadeIn(tl, k, tWarm + 0.2, 0.4);
  els.push(k);
  const rows = [
    { y: PY + 150, name: "Slowed", note: "below 1 mg/L on 7 of 10", gold: 7 },
    { y: PY + 400, name: "Control", note: "never below 3 mg/L", gold: 0 },
  ];
  const pitch = 92;
  rows.forEach((row, ri) => {
    const nm = div(scene, row.name, X0, row.y - 100, { fontSize: "38px", fontWeight: "500" });
    hidden(nm);
    fadeIn(tl, nm, tWarm + 0.35 + ri * 0.2, 0.4);
    els.push(nm);
    const rings = [];
    for (let i = 0; i < 10; i++) {
      const cx = X0 + 30 + i * pitch;
      const ring = shape(
        s,
        "circle",
        { cx, cy: row.y, r: 30 },
        { fill: "none", stroke: INK, strokeWidth: "4px" },
      );
      hidden(ring);
      rings.push(ring);
      if (i < row.gold) {
        const dot = shape(
          s,
          "circle",
          { cx, cy: row.y, r: 30 },
          { fill: GOLD, stroke: GOLD, strokeWidth: "4px" },
        );
        hidden(dot);
        fadeIn(tl, dot, tOxy + 0.05 + i * 0.09, 0.3);
      }
    }
    fadeIn(tl, rings, tFloor - 0.2 + ri * 0.15, 0.3, 0.03);
    const note = div(scene, row.note, X0 + 10 * pitch + 10, row.y - 26, {
      fontSize: "36px",
      fontWeight: row.gold ? "500" : "400",
      color: row.gold ? BRONZE : TEXT2,
    });
    // the note sits under the row where it would run past the frame
    M.set(note, { x: X0, y: row.y + 46 });
    hidden(note);
    fadeIn(tl, note, ri ? tOxy + 0.9 : tOxy + 0.5, 0.4);
    els.push(note);
  });
  return els;
}

// ---------------------------------------------------------------- 5. hinge
// The centrepiece, over three lines. A temperature scale up the left, warm at
// the top; the 48 nights fall into their Table 1 bands; the gate draws across
// at the delivered break-even and the bands' net balances grow either side of
// zero. A cursor switches the count to primary energy: the balances shift and
// the gate rises to 19.4 °C. Back at a 16 °C gate, the sixteen nights under it
// are slowed and the eighteen nights on which slowing paid fill gold.
export function hinge({ b, t0, t1, tl, W, H, scene, A, img, cue }) {
  const { d, s } = svgLayer(scene, W, H);
  hidden(d);
  fadeIn(tl, d, t0, 0.3);
  const els = [d];
  const yT = (T) => 1560 - (T - 11) * 100; // 11 °C at the foot, 23 °C at the top
  const AX = 160;
  const RX = 1040;
  const X0 = 780; // zero balance
  const KX = 8.5; // px per kJ/m2
  const BH = 54;

  const tSort = cue(b.at);
  const tGate = cue(b.gate);
  const tPaid = cue(b.paid);
  const tLost = cue(b.lost);
  const tPrim = cue(b.primary);
  const tMoves = cue(b.moves);
  const tBack = cue([7, "sixteen"]);
  const tSlowed = cue(b.slowed);
  const tCaught = cue(b.caught);
  const tLine6 = cue([6, "Count"]);

  // ---- the scale
  const axis = drawable(
    shape(
      s,
      "path",
      { d: `M${AX},${yT(11)} L${AX},${yT(23)}`, fill: "none" },
      { stroke: INK, strokeWidth: "4px" },
    ),
  );
  drawIn(tl, axis, t0 + 0.1, 0.6);
  const ticks = M.svg("g", {}, s);
  for (const T of [14, 17, 20]) {
    shape(
      ticks,
      "line",
      { x1: AX, x2: RX, y1: yT(T), y2: yT(T) },
      { stroke: HAIR, strokeWidth: "2px" },
    );
    shape(
      ticks,
      "line",
      { x1: AX - 14, x2: AX, y1: yT(T), y2: yT(T) },
      { stroke: INK, strokeWidth: "4px" },
    );
    label(ticks, `${T} °C`, AX - 22, yT(T) + 12, { size: 34, anchor: "end", color: TEXT2 });
  }
  hidden(ticks);
  fadeIn(tl, ticks, t0 + 0.3, 0.5);
  const axHead = div(scene, "Water temperature", 40, 296, { fontSize: "32px", color: TEXT2 });
  hidden(axHead);
  fadeIn(tl, axHead, t0 + 0.3, 0.4);
  els.push(axHead);

  // ---- the nights: rows by band, coolest at the foot
  const ROWS = [
    { y: 1450, n: 5, band: 0 },
    { y: 1370, n: 4, band: 0 },
    { y: 1160, n: 7, band: 1, under: true },
    { y: 995, n: 7, band: 1 },
    { y: 890, n: 8, band: 2 },
    { y: 810, n: 7, band: 2 },
    { y: 590, n: 5, band: 3 },
    { y: 510, n: 5, band: 3 },
  ];
  const nights = [];
  ROWS.forEach((row, ri) => {
    for (let i = 0; i < row.n; i++) {
      const under = row.band === 0 || row.under;
      nights.push({ x: 212 + i * 46, y: row.y, ri, i, under });
    }
  });
  // which nights paid on the delivered count: every gated night but one, and
  // three just above the gate (15 + 3 = 18)
  nights.forEach((n) => {
    n.paid = n.under ? !(n.ri === 2 && n.i === 6) : n.ri === 3 && n.i < 3;
  });
  const marks = nights.map((n, k) => {
    const g = M.svg("g", {}, s);
    const ring = shape(
      g,
      "circle",
      { cx: n.x, cy: n.y, r: 21 },
      { fill: "none", stroke: GOLD, strokeWidth: "4px" },
    );
    const dot = shape(g, "circle", { cx: n.x, cy: n.y, r: 15 }, { fill: INK });
    const gold = shape(g, "circle", { cx: n.x, cy: n.y, r: 15 }, { fill: GOLD });
    hidden([ring, gold]);
    // fall in from above the chart, in a seeded order
    const at = tSort + 0.1 + M.hash(k) * 1.9;
    const drop = n.y - 360 + 80;
    tl.fromTo(g, { opacity: 0, y: -drop }, { opacity: 1, y: 0 }, at, {
      dur: 0.7,
      ease: "out-quart",
    });
    return { ...n, g, ring, gold };
  });

  // ---- the gate: gold, across the frame; its value tracks its height
  const gateT = (t) => {
    let T = BREAK[0];
    T = M.lerp(T, BREAK[1], ph(t, tMoves - 0.05, 1.0));
    T = M.lerp(T, GATE, ph(t, tBack - 0.1, 0.8));
    return T;
  };
  const gate = shape(
    s,
    "line",
    { x1: AX, x2: RX, y1: yT(BREAK[0]), y2: yT(BREAK[0]) },
    { stroke: GOLD, strokeWidth: "6px", strokeLinecap: "round" },
  );
  gate.setAttribute("pathLength", 1);
  Object.assign(gate.style, { strokeDasharray: "1 2", strokeDashoffset: "1" });
  drawIn(tl, gate, tGate - 0.05, 0.7);
  // the gate's value reads off the scale, on a plate over the tick labels
  const plate = shape(s, "rect", { x: 0, y: 0, width: AX - 4, height: 56 }, { fill: GROUND });
  const gateLab = label(s, "16.2 °C", AX - 18, yT(BREAK[0]) + 13, {
    size: 38,
    weight: 600,
    anchor: "end",
    color: GOLD,
  });
  hidden([plate, gateLab]);
  fadeIn(tl, [plate, gateLab], tGate + 0.35, 0.35);
  tl.draw((t) => {
    const T = gateT(t);
    const y = yT(T).toFixed(1);
    gate.setAttribute("y1", y);
    gate.setAttribute("y2", y);
    gateLab.setAttribute("y", (yT(T) + 13).toFixed(1));
    plate.setAttribute("y", (yT(T) - 28).toFixed(1));
    gateLab.textContent = t >= tBack + 0.3 ? `${GATE} °C` : `${T.toFixed(1)} °C`;
  });

  // ---- the balances: net kJ/m2 a night per band, either side of zero
  const bars = M.svg("g", {}, s);
  const zero = shape(
    bars,
    "line",
    { x1: X0, x2: X0, y1: yT(23) + 10, y2: yT(11) },
    { stroke: INK, strokeWidth: "3px" },
  );
  const barHead = div(scene, "Net, kJ/m² a night", 0, 296, { fontSize: "32px", color: TEXT2 });
  Object.assign(barHead.style, { width: `${RX}px`, textAlign: "right" });
  hidden([zero, barHead]);
  els.push(barHead);
  fadeIn(tl, [zero, barHead], tPaid - 0.6, 0.4);
  const bandY = (bd) => yT((bd.lo + bd.hi) / 2);
  const BAR_Y = [1410, 1100, 810, 510];
  const balEls = BANDS.map((bd, i) => {
    const rect = shape(
      bars,
      "rect",
      { x: X0, y: BAR_Y[i] - BH / 2, width: 0, height: BH },
      { fill: GOLD },
    );
    const val = label(bars, "", X0, BAR_Y[i] + 14, { size: 40, weight: 500 });
    return { rect, val, bd, i };
  });
  // a band's value at t: grows in on its word, re-balances on "primary",
  // and the bars clear on the return to the delivered count
  const tGrow = (i) => (BANDS[i].net[0] >= 0 ? tPaid + i * 0.25 : tLost + (i - 2) * 0.3);
  const tShift = tPrim + 0.25;
  tl.draw((t) => {
    for (const { rect, val, bd, i } of balEls) {
      const g = ph(t, tGrow(i), 0.6, "out-cubic");
      const v = M.lerp(bd.net[0], bd.net[1], ph(t, tShift + i * 0.08, 0.9)) * g;
      const w = Math.abs(v) * KX;
      const x = v >= 0 ? X0 : X0 - w;
      rect.setAttribute("x", x.toFixed(1));
      rect.setAttribute("width", w.toFixed(1));
      const c = v >= 0 ? GOLD : INK;
      rect.style.fill = c;
      val.style.fill = v >= 0 ? BRONZE : INK;
      val.textContent = g > 0.02 ? signed(v) : "";
      val.setAttribute("text-anchor", v >= 0 ? "start" : "end");
      val.setAttribute("x", (v >= 0 ? X0 + w + 14 : X0 - w - 14).toFixed(1));
    }
  });
  M.set(bars, { opacity: 1 });
  fadeOut(tl, [bars, barHead], tBack + 0.2, 0.5);

  // ---- the count: a toggle at the top, worked by Vigdis's cursor
  const tog = M.svg("g", {}, s);
  const TY = 200;
  const TW = 250;
  const TH = 84;
  const TX = 520;
  label(tog, "Electricity counted as", 60, TY + TH / 2 + 12, { size: 36 });
  const segs = ["Delivered", "Primary"].map((name, i) => {
    const x = TX + i * TW;
    const box = shape(
      tog,
      "rect",
      { x, y: TY, width: TW, height: TH },
      { fill: "none", stroke: INK, strokeWidth: "3px" },
    );
    const txt = label(tog, name, x + TW / 2, TY + TH / 2 + 13, { size: 38, anchor: "middle" });
    return { box, txt, cx: x + TW / 2 };
  });
  hidden(tog);
  fadeIn(tl, tog, tPaid - 0.6, 0.4);
  const primaryOn = (t) => t >= tPrim && t < tBack - 0.15;
  tl.draw((t) => {
    const on = primaryOn(t) ? 1 : 0;
    segs.forEach((sg, i) => {
      const sel = i === on;
      sg.box.style.fill = sel ? INK : "none";
      sg.txt.style.fill = sel ? GROUND : INK;
      sg.txt.style.fontWeight = sel ? "500" : "400";
    });
  });

  const who = speaker(scene, A, img, b.speaker);
  els.push(who);
  fadeIn(tl, who, tLine6 - 0.2, 0.5);
  fadeOut(tl, who, tBack - 0.4, 0.4);
  // the nights step back while the balances move, and return for the gate
  const gs = marks.map((m) => m.g);
  tl.to(gs, { opacity: 0.3 }, tLine6, { dur: 0.5 });
  tl.to(gs, { opacity: 1 }, tBack + 0.3, { dur: 0.5 });

  const cur = cursorEl(scene);
  els.push(cur);
  const drv = driver(tl, scene, cur, { x: 1120, y: 620 });
  fadeIn(tl, cur, tPrim - 1.0, 0.2);
  drv.move({ x: segs[1].cx, y: TY + TH / 2 }, tPrim - 0.95, 0.8);
  drv.press(tPrim);
  drv.move({ x: segs[0].cx, y: TY + TH / 2 }, tBack - 1.0, 0.75);
  drv.press(tBack - 0.15);
  drv.move({ x: 1140, y: 520 }, tBack + 0.4, 0.7);
  els.push(...drv.rings);

  // ---- the rule at 16 °C: slowed nights ringed, paying nights gold
  const under = marks.filter((m) => m.under);
  const paid = marks.filter((m) => m.paid);
  const order = (arr) => [...arr].sort((p, q) => q.y - p.y || p.x - q.x);
  order(under).forEach((m, k) => {
    tl.fromTo(m.ring, { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1 }, tSlowed + k * 0.05, {
      dur: 0.35,
      ease: "out-back",
    });
  });
  order(paid).forEach((m, k) => {
    fadeIn(tl, m.gold, tCaught + k * 0.06, 0.3);
  });
  for (const m of marks) M.set(m.ring, { transformOrigin: "50% 50%" });

  const block = (big, small, y, at, at2) => {
    const n = div(scene, big, 640, y, {
      fontSize: "130px",
      fontWeight: "300",
      color: GOLD,
      lineHeight: "1",
      fontVariantNumeric: "tabular-nums",
    });
    const l = div(scene, small, 640, y + 146, {
      fontSize: "38px",
      lineHeight: "1.2",
      whiteSpace: "normal",
      width: "400px",
    });
    hidden([n, l]);
    M.appear(tl, n, at, { dur: 0.45, y: 16 });
    M.appear(tl, l, at2, { dur: 0.45, y: 12 });
    els.push(n, l);
  };
  block("16", "of the 48 nights slowed", 390, cue([7, "sixteen", 2]), cue([7, "forty-eight"]));
  block(
    "15",
    "of the 18 nights on which slowing paid",
    700,
    cue([7, "fifteen"]),
    cue([7, "eighteen"]),
  );
  return els;
}
