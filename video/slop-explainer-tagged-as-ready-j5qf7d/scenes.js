// Tagged as Ready, Explained: the scenes this video draws for itself (beats.js
// calls one export per `scene` beat in spec.json). The video is a bench
// demonstration of one instrument, Facilities' AED Fleet Readiness Ledger:
// its Readiness gauge, the per-cabinet scorecard behind it and a strip chart
// that logs each reading as it is taken.
//
// Every number on screen is the paper's (slop-paper-the-scan-tag-compliance-
// wfyo68): 42 cabinets, alpha 0.9 and tau 45 days (Method and its parameter
// table), median 19 days since scan (IQR 9--34), six cabinets (14%) past the
// window and four of them with lapsed-or-unknown pads (Results), and the three
// Readiness means with their 95% intervals (Results, Figure 2). The bench
// scores 100, 90 and 10 are the Method's formula applied to the three cases
// it names. The gauge, cabinets, cursor and strip charts are schematic, and
// which six cabinets light in the grid is illustrative.
//
// The gauge, the bench cabinet and its scorecard carry across scenes, so they
// are built once (in `shared`) and faded by the scenes themselves.

import * as M from "./kit/motion/motion.js";

// ---------------------------------------------------------------- the data
const N = 42;
const ALPHA = 0.9;
const TAU = 45;
const MEDIAN = 19;
const IQR = [9, 34];
const LAPSED_SCAN = 6;
const ALSO_PADS = 4;
// Figure 2: mean Readiness (%) and its bootstrap 95% interval, per weighting
const VARIANTS = [
  { name: "Current", alpha: 0.9, mean: 96.2, ci: [95.7, 96.7] },
  { name: "Scan-only", alpha: 1.0, mean: 96.8, ci: [96.3, 97.3] },
  { name: "Expiry-weighted", alpha: 0.5, mean: 95.4, ci: [94.8, 95.9] },
];

// ---------------------------------------------------------------- tokens
const ink = "var(--video-text)";
const gold = "var(--video-accent)";
const kickerInk = "var(--video-accent-2)";
const text2 = "var(--video-text-2)";
const muted = "var(--muted)";
const hairline = "var(--hairline)";
const ground = "var(--video-ground)";

// ---------------------------------------------------------------- layout
// the regions every scene places into: the gauge on top, the bench under it,
// the strip chart at the foot (portrait); gauge left, bench and strip right
// (landscape)
function layout(W, H, P) {
  if (P)
    return {
      chip: { x: 40, y: 24 },
      g: { cx: W / 2, cy: 600, R: 390 },
      bench: { x0: 50, x1: W - 50, y0: 880, y1: 1250 },
      strip: { x0: 50, x1: W - 50, y0: 1290, y1: H - 20 },
    };
  return {
    chip: { x: 40, y: 24 },
    g: { cx: 470, cy: 560, R: 350 },
    bench: { x0: 960, x1: W - 50, y0: 50, y1: 420 },
    strip: { x0: 960, x1: W - 50, y0: 460, y1: H - 20 },
  };
}

// ---------------------------------------------------------------- helpers
function svgLayer(scene, W, H) {
  const d = M.layer(scene, 0, 0);
  const s = M.svg("svg", { width: W, height: H, viewBox: `0 0 ${W} ${H}` }, d);
  Object.assign(s.style, { overflow: "visible", display: "block" });
  // states that swap in place (In date / Lapsed) share a spot by design
  s.setAttribute("data-layout-allow-overlap", "");
  return { d, s };
}
function shape(parent, tag, attrs, style = {}) {
  const e = M.svg(tag, attrs, parent);
  Object.assign(e.style, style);
  return e;
}
function label(parent, s, x, y, o = {}) {
  const { size = 36, weight = 400, color = ink, anchor = "start", kicker = false } = o;
  const e = M.svg("text", { x, y, "text-anchor": anchor, text: s }, parent);
  Object.assign(e.style, {
    fontSize: `${size}px`,
    fontWeight: kicker ? 600 : weight,
    fill: kicker ? kickerInk : color,
    fontVariantNumeric: "tabular-nums",
    ...(kicker ? { letterSpacing: "0.08em" } : {}),
  });
  return e;
}
function drawable(e) {
  e.setAttribute("pathLength", 1);
  Object.assign(e.style, { strokeDasharray: "1 2", strokeDashoffset: "1" });
  return e;
}
const drawIn = (tl, els, t, dur = 0.6, stagger = 0) =>
  tl.to(els, { strokeDashoffset: 0 }, t, { dur, stagger, ease: "out-cubic" });
// a token's computed value, for a colour that tweens
const tok = (S, name) => getComputedStyle(S.root).getPropertyValue(name).trim();
const hidden = (els) => M.set(els, { opacity: 0 });
const fadeIn = (tl, els, t, dur = 0.4) => tl.to(els, { opacity: 1 }, t, { dur, ease: "out-cubic" });
const fadeOut = (tl, els, t, dur = 0.35) =>
  tl.to(els, { opacity: 0 }, t, { dur, ease: "in-cubic" });
// the value of a step function at t: keys [[t, v], ...] in time order
const stepAt = (keys, t, v0) => {
  let v = v0;
  for (const [k, x] of keys) if (t >= k) v = x;
  return v;
};

const SHARED = new WeakMap();
const shared = (scene) => {
  if (!SHARED.has(scene)) SHARED.set(scene, {});
  return SHARED.get(scene);
};

// the researcher speaking, top left: their headshot, name and school
function speaker(scene, A, img, ref, at) {
  const who = A.people[ref.headshot];
  const box = M.layer(scene, at.x, at.y);
  const face = img(ref);
  face.classList.add("headshot");
  Object.assign(face.style, {
    position: "absolute",
    left: "0px",
    top: "0px",
    width: "112px",
    height: "112px",
  });
  box.appendChild(face);
  const name = M.el("div", { text: who.name }, box);
  Object.assign(name.style, {
    position: "absolute",
    left: "136px",
    top: "6px",
    fontSize: "42px",
    fontWeight: "400",
    whiteSpace: "nowrap",
  });
  const school = M.el("div", { text: who.school }, box);
  Object.assign(school.style, {
    position: "absolute",
    left: "136px",
    top: "62px",
    fontSize: "32px",
    whiteSpace: "nowrap",
    color: "var(--video-text-2)",
  });
  hidden(box);
  return box;
}

// a pointer, its tip at the layer's origin
function pointer(scene) {
  const d = M.layer(scene, 0, 0);
  const s = M.svg("svg", { width: 60, height: 84, viewBox: "0 0 40 56" }, d);
  s.style.overflow = "visible";
  shape(
    s,
    "path",
    { d: "M2,2 L2,44 L12,35 L20,53 L27,50 L19,32 L33,32 Z" },
    { fill: ground, stroke: ink, strokeWidth: "3px", strokeLinejoin: "round" },
  );
  hidden(d);
  return d;
}
const press = (tl, cur, t) => {
  tl.to(cur, { scale: 0.82 }, t, { dur: 0.1, ease: "out-quad" });
  tl.to(cur, { scale: 1 }, t + 0.12, { dur: 0.18, ease: "out-quad" });
};

// a wall cabinet, small (no type): body, heart, the pad window, the scan tag
function cabinet(parent, x, y, w, h) {
  const outer = M.svg("g", {}, parent);
  const g = M.svg("g", { transform: `translate(${x},${y})` }, outer);
  const body = shape(
    g,
    "rect",
    { x: 0, y: 0, width: w, height: h, rx: w * 0.07 },
    { fill: ground, stroke: ink, strokeWidth: "3px" },
  );
  heart(g, w / 2, h * 0.17, w * 0.3);
  const win = { x: w * 0.14, y: h * 0.36, w: w * 0.72, h: h * 0.3 };
  const winFill = shape(
    g,
    "rect",
    { x: win.x, y: win.y, width: win.w, height: win.h },
    { fill: gold, opacity: 0 },
  );
  shape(
    g,
    "rect",
    { x: win.x, y: win.y, width: win.w, height: win.h },
    { fill: "none", stroke: ink, strokeWidth: "2.5px" },
  );
  const ts = w * 0.24;
  const tx = w - ts - w * 0.12;
  const ty = h - ts - h * 0.08;
  const tagFill = shape(
    g,
    "rect",
    { x: tx, y: ty, width: ts, height: ts },
    { fill: gold, opacity: 0 },
  );
  qr(g, tx, ty, ts);
  return { outer, g, body, winFill, tagFill, cx: x + w / 2, cy: y + h / 2 };
}
function heart(g, cx, cy, s) {
  const k = s / 2;
  return shape(
    g,
    "path",
    {
      d:
        `M${cx},${cy + k * 0.9} C${cx - k * 1.1},${cy + k * 0.1} ${cx - k},${cy - k * 0.9} ${cx},${cy - k * 0.35} ` +
        `C${cx + k},${cy - k * 0.9} ${cx + k * 1.1},${cy + k * 0.1} ${cx},${cy + k * 0.9} Z`,
    },
    { fill: "none", stroke: ink, strokeWidth: "2.5px", strokeLinejoin: "round" },
  );
}
// a scan tag: a square with a QR code's three finder squares
function qr(g, x, y, s) {
  shape(
    g,
    "rect",
    { x, y, width: s, height: s },
    { fill: "none", stroke: ink, strokeWidth: "2.5px" },
  );
  const f = s * 0.3;
  for (const [fx, fy] of [
    [0.12, 0.12],
    [0.58, 0.12],
    [0.12, 0.58],
  ])
    shape(g, "rect", { x: x + fx * s, y: y + fy * s, width: f, height: f }, { fill: ink });
  shape(
    g,
    "rect",
    { x: x + 0.62 * s, y: y + 0.62 * s, width: f * 0.6, height: f * 0.6 },
    { fill: ink },
  );
}

// ---------------------------------------------------------------- the gauge
// The Readiness gauge: a 0--100 dial, its needle, the readout and the kickers.
// Built once; its needle follows `keys` ({t, v, dur, dp, blank}) which every
// scene appends to, so the reading carries from one scene to the next.
function gauge(ctx) {
  const st = shared(ctx.scene);
  if (st.gauge) return st.gauge;
  const { tl, scene, W, H, P } = ctx;
  const { cx, cy, R } = layout(W, H, P).g;
  const { d, s } = svgLayer(scene, W, H);
  hidden(d);
  const ang = (v) => Math.PI * (1 - v / 100);
  const pt = (v, r) => [cx + r * Math.cos(ang(v)), cy - r * Math.sin(ang(v))];

  const arc = drawable(
    shape(
      s,
      "path",
      { d: `M${cx - R},${cy} A${R},${R} 0 0 1 ${cx + R},${cy}`, fill: "none" },
      { stroke: ink, strokeWidth: "5px", strokeLinecap: "round" },
    ),
  );
  const ticks = M.svg("g", {}, s);
  for (let v = 0; v <= 100; v += 5) {
    const major = v % 25 === 0;
    const [x1, y1] = pt(v, R - (major ? 40 : 20));
    const [x2, y2] = pt(v, R);
    shape(ticks, "line", { x1, y1, x2, y2 }, { stroke: ink, strokeWidth: major ? "4px" : "2.5px" });
  }
  for (const v of [0, 25, 50, 75, 100]) {
    const [x, y] = pt(v, R + 46);
    label(ticks, String(v), x, y + 12, { size: 34, color: text2, anchor: "middle" });
  }
  hidden(ticks);
  const kFleet = label(s, "AED FLEET READINESS", cx, cy - 150, {
    size: 32,
    kicker: true,
    anchor: "middle",
  });
  const kCab = label(s, "CABINET SCORE", cx, cy - 150, {
    size: 32,
    kicker: true,
    anchor: "middle",
  });
  hidden([kFleet, kCab]);

  const needle = M.svg("g", {}, s);
  shape(
    needle,
    "line",
    { x1: cx - 46, y1: cy, x2: cx + R - 62, y2: cy },
    { stroke: gold, strokeWidth: "8px", strokeLinecap: "round" },
  );
  shape(needle, "circle", { cx, cy, r: 22 }, { fill: ink });
  hidden(needle);

  const readout = label(s, "", cx, cy + 172, {
    size: 150,
    weight: 300,
    color: gold,
    anchor: "middle",
  });
  const ready = label(s, "Ready", cx, cy + 242, { size: 50, weight: 400, anchor: "middle" });
  hidden([readout, ready]);

  const keys = [{ t: 0, v: 0, dur: 0, dp: 1 }];
  const value = (t) => {
    const ks = [...keys].sort((a, b) => a.t - b.t);
    let v = ks[0].v;
    let dp = ks[0].dp;
    let blank = false;
    for (const k of ks.slice(1)) {
      if (t < k.t) break;
      const p = k.dur ? M.ease(k.ease ?? "in-out-cubic")(M.clamp((t - k.t) / k.dur, 0, 1)) : 1;
      v = M.lerp(v, k.v, p);
      dp = k.dp ?? dp;
      blank = !!k.blank;
    }
    return { v, dp, blank };
  };
  tl.draw((t) => {
    const { v, dp, blank } = value(t);
    needle.setAttribute("transform", `rotate(${-180 * (1 - v / 100)} ${cx} ${cy})`);
    readout.textContent = blank ? "—" : `${v.toFixed(dp)}%`;
  });
  st.gauge = { d, s, arc, ticks, kFleet, kCab, needle, readout, ready, keys, cx, cy, R };
  return st.gauge;
}

// the gauge drawing on: arc, then ticks, needle and readout
function gaugeOn(tl, G, t) {
  tl.set(G.d, { opacity: 1 }, t);
  drawIn(tl, G.arc, t, 0.8);
  fadeIn(tl, [G.ticks, G.kFleet], t + 0.35, 0.5);
  fadeIn(tl, [G.needle, G.readout], t + 0.6, 0.4);
}

// ---------------------------------------------------------------- the bench
// The cabinet on the bench (with type: AED, the pad packet, the tag's state)
// and the scorecard beside it. Built once, by `formula`; `bench` drives it.
function benchRig(ctx) {
  const st = shared(ctx.scene);
  if (st.bench) return st.bench;
  const { scene, W, H, P } = ctx;
  const Lb = layout(W, H, P).bench;
  const { d, s } = svgLayer(scene, W, H);

  // the cabinet
  const cw = 270;
  const ch = 360;
  const cab = M.svg("g", { transform: `translate(${Lb.x0 + 10},${Lb.y0 + 5})` }, s);
  shape(
    cab,
    "rect",
    { x: 0, y: 0, width: cw, height: ch, rx: 16 },
    { fill: ground, stroke: ink, strokeWidth: "4px" },
  );
  heart(cab, 62, 54, 52);
  label(cab, "AED", 104, 72, { size: 48, weight: 500 });
  const packet = shape(
    cab,
    "rect",
    { x: 26, y: 102, width: cw - 52, height: 150, rx: 8 },
    { fill: "none", stroke: ink, strokeWidth: "3px" },
  );
  label(cab, "Pads", cw / 2, 162, { size: 34, anchor: "middle", color: text2 });
  const inDate = label(cab, "In date", cw / 2, 218, { size: 38, anchor: "middle", weight: 500 });
  const lapsed = label(cab, "Lapsed", cw / 2, 218, {
    size: 38,
    anchor: "middle",
    weight: 600,
    color: gold,
  });
  hidden(lapsed);
  const ts = 66;
  const tx = cw - ts - 22;
  const ty = ch - ts - 22;
  const tagFill = shape(
    cab,
    "rect",
    { x: tx, y: ty, width: ts, height: ts },
    { fill: gold, opacity: 0 },
  );
  qr(cab, tx, ty, ts);
  const scanned = label(cab, "Scanned", 24, ch - 40, { size: 32, weight: 500 });
  const late = label(cab, "Late scan", 24, ch - 40, { size: 32, weight: 600, color: gold });
  hidden([scanned, late]);
  const tagAt = { x: Lb.x0 + 10 + tx + ts / 2, y: Lb.y0 + 5 + ty + ts / 2 };
  const padAt = { x: Lb.x0 + 10 + cw / 2, y: Lb.y0 + 5 + 177 };

  // the scorecard
  const x0 = Lb.x0 + 330;
  const x1 = Lb.x1;
  const card = M.svg("g", {}, s);
  const head = label(card, "PER CABINET", x0, Lb.y0 + 32, { size: 30, kicker: true });
  const row = (y, title, sub) => {
    const g = M.svg("g", {}, card);
    const box = shape(
      g,
      "rect",
      { x: x0, y: y - 32, width: 36, height: 36, rx: 4 },
      { fill: "none", stroke: ink, strokeWidth: "3px" },
    );
    const tick = shape(
      g,
      "path",
      { d: `M${x0 + 7},${y - 14} L${x0 + 15},${y - 5} L${x0 + 30},${y - 25}`, fill: "none" },
      { stroke: ink, strokeWidth: "4px", strokeLinecap: "round", strokeLinejoin: "round" },
    );
    const cross = shape(
      g,
      "path",
      {
        d: `M${x0 + 8},${y - 25} L${x0 + 28},${y - 5} M${x0 + 28},${y - 25} L${x0 + 8},${y - 5}`,
        fill: "none",
      },
      { stroke: gold, strokeWidth: "4px", strokeLinecap: "round" },
    );
    hidden([tick, cross]);
    label(g, title, x0 + 56, y, { size: 38 });
    const subT = label(g, sub, x0 + 56, y + 42, { size: 30, color: text2 });
    const weight = label(g, "", x1, y, { size: 46, weight: 300, anchor: "end" });
    const score = label(g, "", x1, y, { size: 50, weight: 400, anchor: "end" });
    hidden([g, subT, score]);
    return { g, box, tick, cross, subT, weight, score };
  };
  const r1 = row(Lb.y0 + 102, `Scanned within ${TAU} days`, "Monthly tag scan");
  const r2 = row(Lb.y0 + 212, "Pads in date", "Procurement table, refreshed annually");
  r1.weight.textContent = `× ${ALPHA.toFixed(1)}`;
  r2.weight.textContent = `× ${(1 - ALPHA).toFixed(1)}`;
  const totalG = M.svg("g", {}, card);
  shape(
    totalG,
    "line",
    { x1: x0, y1: Lb.y0 + 290, x2: x1, y2: Lb.y0 + 290 },
    { stroke: ink, strokeWidth: "3px" },
  );
  label(totalG, "Score", x0, Lb.y0 + 350, { size: 40, weight: 500 });
  const total = label(totalG, "", x1, Lb.y0 + 352, {
    size: 64,
    weight: 300,
    color: gold,
    anchor: "end",
  });
  hidden([totalG, head]);

  hidden(d);
  st.bench = {
    d,
    s,
    cab,
    inDate,
    lapsed,
    tagFill,
    scanned,
    late,
    tagAt,
    padAt,
    head,
    r1,
    r2,
    totalG,
    total,
    packet,
  };
  return st.bench;
}

// the weight bar at the foot: ninety per cent ink (scan recency), ten per
// cent gold (pad expiry), each filling on its cue
function weightBar(ctx, { tIn, tInk, tGold, tTable = null }) {
  const { tl, W, H, P, scene } = ctx;
  const Lo = layout(W, H, P);
  // the weight bar: ninety per cent ink, ten per cent gold
  const S0 = Lo.strip;
  const { d, s } = svgLayer(scene, W, H);
  const bx0 = S0.x0 + 10;
  const bx1 = S0.x1 - 10;
  const bw = bx1 - bx0;
  const by = S0.y0 + 70;
  const bh = 96;
  const kick = label(s, "WEIGHT IN THE READINESS FORMULA", bx0, S0.y0 + 36, {
    size: 30,
    kicker: true,
  });
  const frame = shape(
    s,
    "rect",
    { x: bx0, y: by, width: bw, height: bh },
    { fill: "none", stroke: ink, strokeWidth: "3px" },
  );
  const inkBar = shape(s, "rect", { x: bx0, y: by, width: 0, height: bh }, { fill: ink });
  const goldBar = shape(s, "rect", { x: bx1, y: by, width: 0, height: bh }, { fill: gold });
  const lScan = label(s, `Scan recency ${ALPHA.toFixed(1)}`, bx0, by + bh + 58, { size: 38 });
  const lPad = label(s, `Pad expiry ${(1 - ALPHA).toFixed(1)}`, bx1, by + bh + 58, {
    size: 38,
    anchor: "end",
    color: gold,
    weight: 500,
  });
  const lTable = label(s, "procurement_table_v3", bx1, by + bh + 112, {
    size: 32,
    anchor: "end",
    color: text2,
  });
  hidden([kick, frame, lScan, lPad, lTable]);
  fadeIn(tl, [kick, frame], tIn, 0.5);
  const e = M.ease("out-cubic");
  tl.draw((t) => {
    const p1 = e(M.clamp((t - tInk) / 0.9, 0, 1));
    const p2 = e(M.clamp((t - tGold) / 0.6, 0, 1));
    inkBar.setAttribute("width", bw * ALPHA * p1);
    goldBar.setAttribute("width", bw * (1 - ALPHA) * p2);
    goldBar.setAttribute("x", bx1 - bw * (1 - ALPHA) * p2);
  });
  fadeIn(tl, lScan, tInk + 0.3, 0.4);
  fadeIn(tl, lPad, tGold + 0.2, 0.4);
  if (tTable != null) fadeIn(tl, lTable, tTable, 0.4);
  return d;
}

// ================================================================ the scenes

// line 1: forty-two cabinets scanned, rolled into the one figure
export function fleet(ctx) {
  const { b, t0, tl, W, H, P, scene, cue } = ctx;
  const Lo = layout(W, H, P);
  const G = gauge(ctx);
  const [cols, rows] = P ? [6, 7] : [14, 3];
  const cellW = (W - 120) / cols;
  const cellH = Math.min(P ? 200 : 260, (H - 160) / rows);
  const gw = cellW * cols;
  const gh = cellH * rows;
  const gx = (W - gw) / 2;
  const gy = (H - gh) / 2;
  const grid = M.layer(scene, gx, gy);
  const gs = M.svg("svg", { width: gw, height: gh, viewBox: `0 0 ${gw} ${gh}` }, grid);
  gs.style.overflow = "visible";
  const cw = cellW * 0.7;
  const chh = cellH * 0.72;
  const cabs = Array.from({ length: N }, (_, i) => {
    const c = i % cols;
    const r = Math.floor(i / cols);
    return {
      ...cabinet(gs, c * cellW + (cellW - cw) / 2, r * cellH + (cellH - chh) / 2, cw, chh),
      r,
    };
  });
  hidden(cabs.map((c) => c.outer));
  // the cabinets go up, a stagger across the grid
  cabs.forEach((c, i) =>
    tl.fromTo(c.outer, { opacity: 0 }, { opacity: 1 }, t0 + 0.05 + 0.9 * M.hash(i + 3), {
      dur: 0.35,
      ease: "out-quad",
    }),
  );

  // the monthly walk: a scan line sweeps down, each tag lights as it passes
  const tScan = cue(b.at);
  const sweep = 1.8;
  const beam = shape(
    gs,
    "line",
    { x1: -20, y1: 0, x2: gw + 20, y2: 0 },
    { stroke: gold, strokeWidth: "5px" },
  );
  M.set(beam, { opacity: 0 });
  tl.set(beam, { opacity: 1 }, tScan);
  tl.to(beam, { y: gh }, tScan, { dur: sweep, ease: "linear" });
  tl.to(beam, { opacity: 0 }, tScan + sweep, { dur: 0.2 });
  cabs.forEach((c) => {
    const at = tScan + (sweep * (c.r * cellH + cellH * 0.75)) / gh;
    tl.to(c.tagFill, { opacity: 1 }, at, { dur: 0.15 });
  });

  // the ledger rolls them up: the grid sinks to the foot, the gauge draws on
  const tRoll = cue(b.roll);
  const target = {
    y0: Lo.bench.y0 + 10,
    y1: Lo.strip.y1,
    x0: P ? Lo.bench.x0 : Lo.bench.x0,
    x1: Lo.bench.x1,
  };
  const sc = Math.min((target.y1 - target.y0) / gh, (target.x1 - target.x0) / gw);
  const nx = (target.x0 + target.x1) / 2 - (gw * sc) / 2;
  const ny = target.y0;
  tl.to(grid, { x: nx, y: ny, scale: sc }, tRoll, { dur: 0.9, ease: "in-out-cubic" });
  gaugeOn(tl, G, tRoll + 0.1);

  // each cabinet's score flows into the pivot
  const { s: ds, d: dd } = svgLayer(scene, W, H);
  cabs.forEach((c, i) => {
    const px = nx + sc * c.cx;
    const py = ny + sc * c.cy;
    const dot = shape(ds, "circle", { cx: 0, cy: 0, r: 9 }, { fill: gold });
    M.set(dot, { x: px, y: py, opacity: 0 });
    const at = tRoll + 1.0 + 0.55 * M.hash(i + 11);
    tl.set(dot, { opacity: 1 }, at);
    tl.to(dot, { x: G.cx, y: G.cy }, at, { dur: 0.6, ease: "in-cubic" });
    tl.set(dot, { opacity: 0 }, at + 0.6);
  });

  // the figure: the needle sweeps to the published reading
  const tFig = cue(b.fig);
  G.keys.push({ t: tFig - 0.5, v: VARIANTS[0].mean, dur: 1.2, dp: 1, ease: "out-cubic" });
  fadeIn(tl, G.ready, tFig + 0.5, 0.4);
  // the grid dims under the figure
  tl.to(grid, { opacity: 0.45 }, tFig, { dur: 0.6 });
  return [grid, dd];
}

// line 2: how a cabinet's score is built
export function formula(ctx) {
  const { b, t0, t1, tl, T, W, H, P, scene, img, A, cue } = ctx;
  const Lo = layout(W, H, P);
  const G = gauge(ctx);
  const Bn = benchRig(ctx);
  const chip = speaker(scene, A, img, b.speaker, Lo.chip);
  fadeIn(tl, chip, t0 + 0.1, 0.5);

  // the cabinet rises from the fleet; the gauge steps back
  const tBuilt = cue(b.at);
  tl.set(Bn.d, { opacity: 1 }, t0);
  M.appear(tl, Bn.cab, t0 + 0.25, { dur: 0.6, y: 30 });
  tl.to(G.d, { opacity: 0.35 }, tBuilt - 0.3, { dur: 0.6 });

  // the scorecard: the scan row, then the pad row, each with its weight
  const tScan = T.word(b.line, "scan");
  const tNinety = cue(b.scan);
  const tPads = T.word(b.line, "Pads");
  const tTen = cue(b.pads);
  const tTable = cue(b.table);
  fadeIn(tl, Bn.head, tBuilt, 0.4);
  M.appear(tl, Bn.r1.g, tScan, { dur: 0.5, y: 16 });
  fadeIn(tl, Bn.r1.subT, tScan + 0.4, 0.4);
  tl.fromTo(Bn.tagFill, { opacity: 0 }, { opacity: 1 }, tScan, { dur: 0.3 });
  tl.to(Bn.tagFill, { opacity: 0 }, tScan + 1.4, { dur: 0.5 });
  M.appear(tl, Bn.r2.g, tPads, { dur: 0.5, y: 16 });
  fadeIn(tl, Bn.r2.subT, tTable - 0.1, 0.5);
  tl.to(Bn.packet, { stroke: tok(ctx.S, "--video-accent") }, tPads, { dur: 0.3 });
  tl.to(Bn.packet, { stroke: tok(ctx.S, "--video-text") }, tPads + 1.6, { dur: 0.5 });

  const d = weightBar(ctx, { tIn: tBuilt + 0.2, tInk: tNinety, tGold: tTen, tTable });
  fadeIn(tl, Bn.r1.weight, tNinety, 0.4);
  fadeIn(tl, Bn.r2.weight, tTen, 0.4);
  void t1;
  return [chip, d];
}

// line 3: three cabinets on the bench, three readings
export function bench(ctx) {
  const { b, t0, tl, T, W, H, P, scene, cue } = ctx;
  const Lo = layout(W, H, P);
  const G = gauge(ctx);
  const Bn = benchRig(ctx);

  // the gauge comes forward and reads one cabinet
  tl.to(G.d, { opacity: 1 }, t0, { dur: 0.5 });
  fadeOut(tl, [G.kFleet, G.ready], t0, 0.3);
  fadeIn(tl, G.kCab, t0 + 0.3, 0.4);
  G.keys.push({ t: t0 + 0.1, v: 0, dur: 0.7, dp: 0, blank: true });

  // the scorecard trades its weights for scores
  fadeOut(tl, [Bn.r1.weight, Bn.r2.weight, Bn.r1.subT, Bn.r2.subT], t0, 0.3);
  fadeIn(tl, [Bn.r1.score, Bn.r2.score], t0 + 0.3, 0.3);
  M.appear(tl, Bn.totalG, t0 + 0.4, { dur: 0.5, y: 12 });

  const tScan = T.word(b.line, "Scanned");
  const tDate = T.word(b.line, "date");
  const tHund = cue(b.full);
  const tLapsed = cue(b.lapsed);
  const tFresh = T.word(b.line, "Fresh");
  const tScanned2 = T.word(b.line, "scanned", 2);
  const tLate = cue(b.late);

  // states, as step functions of t
  const s1 = [
    [tScan, 1],
    [tScanned2, 0],
  ];
  const s2 = [
    [tDate, 1],
    [tLapsed, 0],
    [tFresh, 1],
  ];
  const sTot = [
    [tHund - 0.4, 100],
    [tLapsed + 0.3, 90],
    [tLate, 10],
  ];
  tl.draw((t) => {
    const a = stepAt(s1, t, null);
    const p = stepAt(s2, t, null);
    Bn.r1.score.textContent = a == null ? "" : String(Math.round(100 * ALPHA * a));
    Bn.r2.score.textContent = p == null ? "" : String(Math.round(100 * (1 - ALPHA) * p));
    const tot = stepAt(sTot, t, null);
    Bn.total.textContent = tot == null ? "—" : String(tot);
  });
  // ticks and crosses
  tl.set(Bn.r1.tick, { opacity: 1 }, tScan);
  tl.set(Bn.r1.tick, { opacity: 0 }, tScanned2);
  tl.set(Bn.r1.cross, { opacity: 1 }, tScanned2);
  tl.set(Bn.r2.tick, { opacity: 1 }, tDate);
  tl.set(Bn.r2.tick, { opacity: 0 }, tLapsed);
  tl.set(Bn.r2.cross, { opacity: 1 }, tLapsed);
  tl.set(Bn.r2.cross, { opacity: 0 }, tFresh);
  tl.set(Bn.r2.tick, { opacity: 1 }, tFresh);
  // the cabinet's own state: the tag, the pad packet
  tl.fromTo(Bn.tagFill, { opacity: 0 }, { opacity: 1 }, tScan, { dur: 0.2, immediate: false });
  tl.to(Bn.tagFill, { opacity: 0 }, tScan + 0.9, { dur: 0.4 });
  tl.set(Bn.scanned, { opacity: 1 }, tScan + 0.1);
  tl.set(Bn.scanned, { opacity: 0 }, tScanned2);
  tl.set(Bn.late, { opacity: 1 }, tScanned2);
  tl.set(Bn.inDate, { opacity: 0 }, tLapsed);
  tl.set(Bn.lapsed, { opacity: 1 }, tLapsed);
  tl.set(Bn.lapsed, { opacity: 0 }, tFresh);
  tl.set(Bn.inDate, { opacity: 1 }, tFresh);
  tl.to(Bn.packet, { stroke: tok(ctx.S, "--video-accent") }, tLapsed, { dur: 0.2 });
  tl.to(Bn.packet, { stroke: tok(ctx.S, "--video-text") }, tFresh, { dur: 0.2 });

  // the needle
  G.keys.push({ t: tHund - 0.4, v: 100, dur: 0.7, dp: 0, ease: "out-cubic" });
  G.keys.push({ t: tLapsed + 0.3, v: 90, dur: 0.6, dp: 0, ease: "out-cubic" });
  G.keys.push({ t: tLate, v: 10, dur: 0.8, dp: 0, ease: "in-out-cubic" });

  // the cursor: to the tag, scan; to the pads, swap; and back
  const cur = pointer(scene);
  const off = { x: W - 120, y: Lo.bench.y1 - 20 };
  M.set(cur, { x: off.x, y: off.y });
  fadeIn(tl, cur, t0 + 0.4, 0.3);
  const go = (to, t, dur = 0.5) =>
    tl.to(cur, { x: to.x, y: to.y }, t, { dur, ease: "in-out-cubic" });
  go({ x: Bn.tagAt.x + 6, y: Bn.tagAt.y + 4 }, tScan - 0.7, 0.6);
  press(tl, cur, tScan - 0.05);
  go({ x: Bn.padAt.x + 88, y: Bn.padAt.y - 52 }, tLapsed - 0.6, 0.5);
  press(tl, cur, tLapsed - 0.05);
  press(tl, cur, tFresh - 0.05);
  go({ x: Bn.tagAt.x + 6, y: Bn.tagAt.y + 4 }, tScanned2 - 0.55, 0.5);
  fadeOut(tl, cur, tLate + 0.2, 0.4);
  // a scan's ring off the tag
  const { s: rs, d: rd } = svgLayer(scene, W, H);
  const ring = shape(
    rs,
    "circle",
    { cx: Bn.tagAt.x, cy: Bn.tagAt.y, r: 30 },
    { fill: "none", stroke: gold, strokeWidth: "4px" },
  );
  M.set(ring, { opacity: 0, transformOrigin: "50% 50%" });
  tl.fromTo(ring, { opacity: 1, scale: 1 }, { opacity: 0, scale: 2.6 }, tScan, {
    dur: 0.7,
    ease: "out-cubic",
    immediate: false,
  });

  // the strip chart: each settled reading logged
  const S0 = Lo.strip;
  const { s, d } = svgLayer(scene, W, H);
  const px0 = S0.x0 + 120;
  const px1 = S0.x1 - 20;
  const yTop = S0.y0 + 50;
  const yBot = S0.y1 - 70;
  const yv = (v) => yBot - ((yBot - yTop) * v) / 100;
  const axes = M.svg("g", {}, s);
  label(axes, "SCORE LOG", S0.x0, S0.y0 + 8, { size: 30, kicker: true });
  for (const v of [0, 50, 100]) {
    shape(
      axes,
      "line",
      { x1: px0, y1: yv(v), x2: px1, y2: yv(v) },
      { stroke: hairline, strokeWidth: "2px" },
    );
    label(axes, String(v), px0 - 20, yv(v) + 11, { size: 30, color: text2, anchor: "end" });
  }
  hidden(axes);
  fadeIn(tl, axes, t0 + 0.5, 0.5);
  const cases = [
    { v: 100, at: tHund + 0.35, name: "In date", hot: false },
    { v: 90, at: tLapsed + 0.95, name: "Lapsed", hot: true },
    { v: 10, at: tLate + 0.85, name: "Late scan", hot: true },
  ];
  const cx = (i) => px0 + ((px1 - px0) * (i + 0.5)) / cases.length;
  cases.forEach((c, i) => {
    if (i > 0) {
      const seg = drawable(
        shape(
          s,
          "path",
          { d: `M${cx(i - 1)},${yv(cases[i - 1].v)} L${cx(i)},${yv(c.v)}`, fill: "none" },
          { stroke: ink, strokeWidth: "3px" },
        ),
      );
      drawIn(tl, seg, c.at - 0.3, 0.3);
    }
    const dot = shape(s, "circle", { cx: cx(i), cy: yv(c.v), r: 14 }, { fill: c.hot ? gold : ink });
    const val = label(s, String(c.v), cx(i) + 28, yv(c.v) + (c.v > 50 ? -16 : -18), {
      size: 40,
      color: c.hot ? gold : ink,
      weight: c.hot ? 500 : 400,
    });
    const nm = label(s, c.name, cx(i), S0.y1 - 14, { size: 32, anchor: "middle", color: text2 });
    hidden([dot, val, nm]);
    M.set(dot, { transformOrigin: "50% 50%" });
    tl.fromTo(dot, { opacity: 0, scale: 0.3 }, { opacity: 1, scale: 1 }, c.at, {
      dur: 0.35,
      ease: "out-back",
    });
    fadeIn(tl, [val, nm], c.at + 0.1, 0.3);
  });

  // this scene holds its last reading a moment into the next line
  const tOut = T.start(b.line + 1) - 0.25;
  fadeOut(tl, [Bn.d, d, rd, cur], tOut, 0.4);
  return [];
}

// line 4: a semester of the scan log
export function semester(ctx) {
  const { b, t0, tl, T, W, H, P, scene, cue } = ctx;
  const G = gauge(ctx);
  fadeOut(tl, G.d, t0, 0.4);
  G.keys.push({ t: t0 + 0.5, v: 0, dur: 0, dp: 1, blank: true });
  tl.set([G.kCab], { opacity: 0 }, t0 + 0.5);
  tl.set([G.kFleet], { opacity: 1 }, t0 + 0.5);

  const { d, s } = svgLayer(scene, W, H);
  // the ruler: days since last scan, 0--60
  const rx0 = P ? 90 : 160;
  const rx1 = P ? W - 90 : W / 2 - 40;
  const ay = P ? 330 : 360;
  const xd = (v) => rx0 + ((rx1 - rx0) * v) / 60;
  const ruler = M.svg("g", {}, s);
  const kick = label(ruler, "DAYS SINCE LAST SCAN", rx0, ay - 220, { size: 32, kicker: true });
  void kick;
  const axis = drawable(
    shape(
      ruler,
      "path",
      { d: `M${rx0},${ay} L${rx1},${ay}`, fill: "none" },
      { stroke: ink, strokeWidth: "4px" },
    ),
  );
  const tickG = M.svg("g", {}, ruler);
  for (let v = 0; v <= 60; v += 5) {
    const major = v % 15 === 0;
    shape(
      tickG,
      "line",
      { x1: xd(v), y1: ay, x2: xd(v), y2: ay + (major ? 22 : 12) },
      { stroke: ink, strokeWidth: major ? "3px" : "2px" },
    );
    if (major)
      label(tickG, String(v), xd(v), ay + 64, { size: 34, anchor: "middle", color: text2 });
  }
  // the window
  const winG = M.svg("g", {}, s);
  shape(
    winG,
    "rect",
    { x: xd(TAU), y: ay - 170, width: xd(60) - xd(TAU), height: 170 },
    { fill: hairline },
  );
  shape(
    winG,
    "line",
    { x1: xd(TAU), y1: ay - 175, x2: xd(TAU), y2: ay },
    { stroke: gold, strokeWidth: "4px", strokeDasharray: "12 9" },
  );
  label(winG, `${TAU}-day window`, xd(TAU) - 14, ay - 186, {
    size: 34,
    color: gold,
    anchor: "middle",
    weight: 500,
  });
  // the median and the middle half
  const boxG = M.svg("g", {}, s);
  shape(
    boxG,
    "rect",
    { x: xd(IQR[0]), y: ay - 92, width: xd(IQR[1]) - xd(IQR[0]), height: 64 },
    { fill: ground, stroke: ink, strokeWidth: "3px" },
  );
  label(boxG, String(IQR[0]), xd(IQR[0]), ay - 110, { size: 34, anchor: "middle", color: text2 });
  label(boxG, String(IQR[1]), xd(IQR[1]), ay - 110, { size: 34, anchor: "middle", color: text2 });
  const medG = M.svg("g", {}, s);
  shape(
    medG,
    "line",
    { x1: xd(MEDIAN), y1: ay - 104, x2: xd(MEDIAN), y2: ay - 16 },
    { stroke: gold, strokeWidth: "7px" },
  );
  label(medG, String(MEDIAN), xd(MEDIAN), ay - 116, {
    size: 50,
    anchor: "middle",
    color: gold,
    weight: 500,
  });
  hidden([tickG, winG, boxG, medG, ruler]);
  const tStart = t0 + 0.35;
  tl.set(ruler, { opacity: 1 }, tStart);
  drawIn(tl, axis, tStart, 0.7);
  fadeIn(tl, tickG, tStart + 0.3, 0.5);
  fadeIn(tl, winG, tStart + 0.8, 0.5);
  M.appear(tl, boxG, cue(b.at), { dur: 0.5, y: 0, scale: 0.9 });
  M.appear(tl, medG, cue(b.nineteen) - 0.1, { dur: 0.5, y: 12 });

  // the forty-two cabinets: six past the window, four of them with pads flagged
  const [cols, rows] = P ? [6, 7] : [7, 6];
  const gx0 = P ? 60 : W / 2 + 40;
  const gx1 = P ? W - 60 : W - 60;
  const gy0 = P ? 590 : 60;
  const gy1 = P ? H - 30 : H - 40;
  const cellW = (gx1 - gx0) / cols;
  const cellH = (gy1 - gy0) / rows;
  const cw = Math.min(cellW * 0.66, cellH * 0.62);
  const chh = cw * 1.25;
  const cabs = Array.from({ length: N }, (_, i) =>
    cabinet(
      s,
      gx0 + (i % cols) * cellW + (cellW - cw) / 2,
      gy0 + Math.floor(i / cols) * cellH + (cellH - chh) / 2,
      cw,
      chh,
    ),
  );
  hidden(cabs.map((c) => c.outer));
  cabs.forEach((c, i) =>
    tl.fromTo(c.outer, { opacity: 0 }, { opacity: 1 }, tStart + 0.2 + 1.0 * M.hash(i + 5), {
      dur: 0.35,
    }),
  );
  const order = cabs.map((_, i) => i).sort((p, q) => M.hash(p + 29) - M.hash(q + 29));
  const six = order.slice(0, LAPSED_SCAN);
  const four = six.slice(0, ALSO_PADS);
  const tSix = cue(b.six);
  const tFour = cue(b.four);
  six.forEach((i, k) => {
    const c = cabs[i];
    tl.to(c.body, { stroke: tok(ctx.S, "--video-accent"), strokeWidth: "6px" }, tSix + 0.12 * k, { dur: 0.3 });
    tl.to(c.outer, { y: -10 }, tSix + 0.12 * k, { dur: 0.3, ease: "out-quad" });
  });
  cabs.forEach((c, i) => {
    if (!six.includes(i)) tl.to(c.outer, { opacity: 0.4 }, tSix + 0.3, { dur: 0.5 });
  });
  four.forEach((i, k) => tl.to(cabs[i].winFill, { opacity: 1 }, tFour + 0.15 * k, { dur: 0.3 }));

  // the tallies
  const ty0 = P ? 470 : 520;
  const t1Lab = label(s, `Past ${TAU} days at least once: ${LAPSED_SCAN} of ${N} (14%)`, rx0, ty0, {
    size: 36,
  });
  const t2Lab = label(s, `Also pads lapsed or unknown: ${ALSO_PADS}`, rx0, ty0 + 56, {
    size: 36,
    color: gold,
    weight: 500,
  });
  hidden([t1Lab, t2Lab]);
  M.appear(tl, t1Lab, tSix + 0.3, { dur: 0.4, y: 10 });
  M.appear(tl, t2Lab, tFour + 0.4, { dur: 0.4, y: 10 });
  void T;
  return [d];
}

// lines 5--6: turning the weight; the strip chart assembles Figure 2
export function dial(ctx) {
  const { b, t0, t1, tl, T, W, H, P, scene, img, A, cue } = ctx;
  const Lo = layout(W, H, P);
  const G = gauge(ctx);

  const chip = speaker(scene, A, img, b.speaker, Lo.chip);
  const chip2 = speaker(scene, A, img, b.second, Lo.chip);
  const tSecond = T.start(b.line + 1);
  fadeIn(tl, chip, t0 + 0.1, 0.5);
  fadeOut(tl, chip, tSecond - 0.4, 0.3);
  fadeIn(tl, chip2, tSecond - 0.1, 0.4);

  // the gauge returns, empty, then reads the current formula
  fadeIn(tl, G.d, t0 + 0.05, 0.5);
  const tCur = cue(b.current);
  const tDrop = cue(b.drop);
  const tDouble = cue(b.double);
  const tGap = cue(b.gap);
  const tRead = [tCur + 0.1, tDrop + 0.2, tDouble + 0.2];
  const settle = [1.1, 0.9, 1.0];
  G.keys.push({ t: tRead[0], v: VARIANTS[0].mean, dur: settle[0], dp: 1, ease: "out-cubic" });
  fadeIn(tl, G.ready, tRead[0] + settle[0] - 0.2, 0.4);
  G.keys.push({ t: tRead[1], v: VARIANTS[1].mean, dur: settle[1], dp: 1 });
  G.keys.push({ t: tRead[2], v: VARIANTS[2].mean, dur: settle[2], dp: 1 });

  // the control: the scan-recency weight, 0.5 to 1.0
  const Bb = Lo.bench;
  const { d: pd, s: ps } = svgLayer(scene, W, H);
  const sx0 = Bb.x0 + 90;
  const sx1 = Bb.x1 - 90;
  const sy = Bb.y0 + 205;
  const xa = (a) => sx0 + ((sx1 - sx0) * (a - 0.5)) / 0.5;
  const panel = M.svg("g", {}, ps);
  label(panel, "SCAN-RECENCY WEIGHT α", Bb.x0, Bb.y0 + 36, { size: 30, kicker: true });
  shape(
    panel,
    "line",
    { x1: sx0, y1: sy, x2: sx1, y2: sy },
    { stroke: hairline, strokeWidth: "12px", strokeLinecap: "round" },
  );
  for (const v of VARIANTS) {
    shape(
      panel,
      "line",
      { x1: xa(v.alpha), y1: sy + 22, x2: xa(v.alpha), y2: sy + 40 },
      { stroke: ink, strokeWidth: "3px" },
    );
    label(panel, v.alpha.toFixed(1), xa(v.alpha), sy - 46, { size: 38, anchor: "middle" });
    label(panel, v.name, xa(v.alpha), sy - 96, { size: 32, anchor: "middle", color: text2 });
  }
  const fill = shape(
    ps,
    "line",
    { x1: sx0, y1: sy, x2: sx0, y2: sy },
    { stroke: ink, strokeWidth: "12px", strokeLinecap: "round" },
  );
  const knob = shape(
    ps,
    "circle",
    { cx: 0, cy: sy, r: 26 },
    { fill: gold, stroke: ink, strokeWidth: "4px" },
  );
  const padW = label(ps, "", Bb.x1, Bb.y0 + 36, { size: 34, anchor: "end" });
  const alphaKeys = [
    { t: tRead[1] - 0.15, a: 1.0, dur: 0.8 },
    { t: tRead[2] - 0.15, a: 0.5, dur: 1.0 },
  ];
  const alphaAt = (t) => {
    let a = ALPHA;
    for (const k of alphaKeys) {
      if (t < k.t) break;
      a = M.lerp(a, k.a, M.ease("in-out-cubic")(M.clamp((t - k.t) / k.dur, 0, 1)));
    }
    return a;
  };
  // the pad weight reads at the stops only: 0.1, then 0, then 0.5
  const padKeys = alphaKeys.map((k) => [k.t + k.dur, k.a === 1 ? "0" : (1 - k.a).toFixed(1)]);
  tl.draw((t) => {
    const a = alphaAt(t);
    knob.setAttribute("cx", xa(a));
    fill.setAttribute("x2", xa(a));
    padW.textContent = `Pad-expiry weight ${stepAt(padKeys, t, "0.1")}`;
  });
  const tPanel = cue(b.at) - 0.5;
  hidden(pd);
  fadeIn(tl, pd, tPanel, 0.5);

  // the cursor takes the knob and drags it
  const cur = pointer(scene);
  M.set(cur, { x: W - 140, y: Bb.y1 + 10 });
  fadeIn(tl, cur, tPanel + 0.3, 0.3);
  tl.to(cur, { x: xa(ALPHA) + 4, y: sy + 6 }, tPanel + 0.4, { dur: 0.7, ease: "in-out-cubic" });
  press(tl, cur, tCur - 0.2);
  for (const k of alphaKeys) {
    press(tl, cur, k.t - 0.2);
    tl.to(cur, { x: xa(k.a) + 4 }, k.t, { dur: k.dur, ease: "in-out-cubic" });
  }
  fadeOut(tl, [cur], tSecond - 0.6, 0.3);

  // the strip chart, on Figure 2's scale; on the second line it grows up into
  // the control's place and the gap between current and scan-only lights
  const S0 = Lo.strip;
  const { d: sd, s: ss } = svgLayer(scene, W, H);
  const lo = 94.5;
  const hi = 97.5;
  const yb = S0.y1 - 70;
  const topA = S0.y0 + 40;
  const topB = Bb.y0 + 30;
  const tGrow = tSecond + 0.1;
  const grow = (t) => M.ease("in-out-cubic")(M.clamp((t - tGrow) / 1.0, 0, 1));
  const yv = (v, t) => {
    const top = M.lerp(topA, topB, grow(t));
    return yb - ((yb - top) * (v - lo)) / (hi - lo);
  };
  const px0 = S0.x0 + 110;
  const px1 = S0.x1;
  const colX = [px0 + (px1 - px0) * 0.2, px0 + (px1 - px0) * 0.5, px0 + (px1 - px0) * 0.82];
  const grid = [95, 96, 97].map((v) => ({
    v,
    line: shape(ss, "line", { x1: px0, x2: px1 }, { stroke: hairline, strokeWidth: "2px" }),
    lab: label(ss, `${v}%`, px0 - 16, 0, { size: 30, color: text2, anchor: "end" }),
  }));
  const kick = label(ss, "READINESS, 95% INTERVAL", S0.x0, 0, { size: 30, kicker: true });
  const names = VARIANTS.map((v, i) =>
    label(ss, v.name, colX[i], S0.y1 - 14, { size: 32, anchor: "middle", color: text2 }),
  );
  const marks = VARIANTS.map((v, i) => {
    const g = M.svg("g", {}, ss);
    const whisk = shape(
      g,
      "line",
      { x1: colX[i], x2: colX[i] },
      { stroke: ink, strokeWidth: "4px" },
    );
    const capT = shape(
      g,
      "line",
      { x1: colX[i] - 18, x2: colX[i] + 18 },
      { stroke: ink, strokeWidth: "4px" },
    );
    const capB = shape(
      g,
      "line",
      { x1: colX[i] - 18, x2: colX[i] + 18 },
      { stroke: ink, strokeWidth: "4px" },
    );
    const dot = shape(g, "circle", { cx: colX[i], r: 15 }, { fill: i === 0 ? gold : ink });
    const val = label(g, v.mean.toFixed(1), colX[i] + 32, 0, {
      size: 42,
      weight: i === 0 ? 500 : 400,
      color: i === 0 ? gold : ink,
    });
    hidden(g);
    return { g, whisk, capT, capB, dot, val, v };
  });
  // the gap: current against scan-only
  const gapG = M.svg("g", {}, ss);
  const bx = colX[1] + 150;
  const refA = shape(
    gapG,
    "line",
    { x1: colX[0] + 20, x2: bx },
    { stroke: gold, strokeWidth: "3px", strokeDasharray: "10 8" },
  );
  const refB = shape(
    gapG,
    "line",
    { x1: colX[1] + 20, x2: bx },
    { stroke: gold, strokeWidth: "3px", strokeDasharray: "10 8" },
  );
  const brace = shape(gapG, "path", { fill: "none" }, { stroke: gold, strokeWidth: "5px" });
  const gapL = label(gapG, "0.6 points", bx + 24, 0, { size: 44, color: gold, weight: 500 });
  hidden(gapG);
  tl.draw((t) => {
    for (const g of grid) {
      const y = yv(g.v, t);
      g.line.setAttribute("y1", y);
      g.line.setAttribute("y2", y);
      g.lab.setAttribute("y", y + 10);
    }
    kick.setAttribute("y", yv(hi, t) - 6);
    for (const m of marks) {
      const yT = yv(m.v.ci[1], t);
      const yB = yv(m.v.ci[0], t);
      const yM = yv(m.v.mean, t);
      m.whisk.setAttribute("y1", yT);
      m.whisk.setAttribute("y2", yB);
      m.capT.setAttribute("y1", yT);
      m.capT.setAttribute("y2", yT);
      m.capB.setAttribute("y1", yB);
      m.capB.setAttribute("y2", yB);
      m.dot.setAttribute("cy", yM);
      m.val.setAttribute("y", yM + 14);
    }
    const ya = yv(VARIANTS[0].mean, t);
    const yb2 = yv(VARIANTS[1].mean, t);
    refA.setAttribute("y1", ya);
    refA.setAttribute("y2", ya);
    refB.setAttribute("y1", yb2);
    refB.setAttribute("y2", yb2);
    brace.setAttribute("d", `M${bx - 10},${ya} L${bx},${ya} L${bx},${yb2} L${bx - 10},${yb2}`);
    gapL.setAttribute("y", (ya + yb2) / 2 + 15);
  });
  const axes = [...grid.flatMap((g) => [g.line, g.lab]), kick, ...names];
  hidden(axes);
  fadeIn(tl, axes, tPanel + 0.2, 0.5);
  marks.forEach((m, i) => {
    const at = tRead[i] + settle[i] - 0.1;
    M.set(m.g, { transformOrigin: "50% 50%" });
    tl.fromTo(m.g, { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1 }, at, {
      dur: 0.4,
      ease: "out-back(1.4)",
    });
  });
  fadeOut(tl, pd, tSecond - 0.2, 0.5);
  fadeIn(tl, gapG, tGap - 0.2, 0.5);
  void t1;
  return [chip, chip2, sd];
}

// line 7: the verdict. The figure back at its published reading, over the
// bench cabinet with its pads lapsed and its tag scanned; the weights again
export function verdict(ctx) {
  const { b, t0, tl, W, H, P, scene, cue } = ctx;
  const Lo = layout(W, H, P);
  const G = gauge(ctx);
  const Bn = benchRig(ctx);
  G.keys.push({ t: t0 + 0.2, v: VARIANTS[0].mean, dur: 0.9, dp: 1, ease: "in-out-cubic" });

  // the cabinet as the bench left it at its worst: scanned, pads lapsed
  hidden([Bn.head, Bn.r1.g, Bn.r2.g, Bn.totalG]);
  tl.set([Bn.head, Bn.r1.g, Bn.r2.g, Bn.totalG, Bn.inDate, Bn.late], { opacity: 0 }, t0 - 0.05);
  tl.set([Bn.lapsed, Bn.scanned], { opacity: 1 }, t0 - 0.05);
  tl.set(Bn.packet, { stroke: tok(ctx.S, "--video-accent") }, t0 - 0.05);
  tl.to(Bn.d, { opacity: 1 }, t0 + 0.1, { dur: 0.5 });
  M.appear(tl, Bn.cab, t0 + 0.1, { dur: 0.5, y: 20 });

  // what the figure certifies
  const Lb = Lo.bench;
  const x0 = Lb.x0 + 330;
  const { d, s } = svgLayer(scene, W, H);
  const head = label(s, "THE FIGURE CERTIFIES", x0, Lb.y0 + 32, { size: 30, kicker: true });
  const rowAt = (y, text, on) => {
    const g = M.svg("g", {}, s);
    shape(
      g,
      "rect",
      { x: x0, y: y - 34, width: 40, height: 40, rx: 4 },
      on
        ? { fill: "none", stroke: ink, strokeWidth: "3px" }
        : { fill: "none", stroke: gold, strokeWidth: "3px", strokeDasharray: "7 6" },
    );
    if (on)
      shape(
        g,
        "path",
        { d: `M${x0 + 8},${y - 15} L${x0 + 17},${y - 5} L${x0 + 33},${y - 27}`, fill: "none" },
        { stroke: ink, strokeWidth: "4px", strokeLinecap: "round", strokeLinejoin: "round" },
      );
    label(g, text, x0 + 62, y, { size: 40, color: on ? ink : gold, weight: on ? 400 : 500 });
    hidden(g);
    return g;
  };
  const rA = rowAt(Lb.y0 + 130, "The monthly walk occurred", true);
  const rB = rowAt(Lb.y0 + 250, "The cabinet works if opened", false);
  hidden(head);
  fadeIn(tl, head, cue(b.at), 0.4);
  M.appear(tl, rA, cue(b.walk) - 0.1, { dur: 0.5, y: 14 });
  M.appear(tl, rB, cue(b.work) - 0.3, { dur: 0.5, y: 14 });

  // why: the weights, again
  const tC = cue(b.at);
  const wb = weightBar(ctx, { tIn: t0 + 0.4, tInk: tC + 0.3, tGold: tC + 0.9 });
  return [G.d, Bn.d, d, wb];
}
