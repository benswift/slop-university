// Where the Catalyst Went, Explained: the scenes this video draws for itself
// (beats.js calls one export per `scene` beat in spec.json). The picture is
// the paper's Table 1 (slop-paper-thirty-recycles-of-efb68v), redrawn as a
// plain ruled table that then moves: its numbers swell into bars inside their
// cells, two of its columns lift off and become the axes of a plot, its last
// column becomes dots on a shared scale, its rows re-sort, and at the end it
// folds back as it started with one cell in gold.
//
// Every value on screen is a cell of the paper's Table 1 or Table 2, or a
// number its text gives: the mean rate constant per gram (0.549), the line
// k_obs = k_m m from its kinetics, and campaign B's conversions (70.6% in the
// first cycle, 68.2% in the thirtieth, between 67.6% and 71.8% throughout).
// The paper gives no other cycle of campaign B, so B is drawn as that band
// and those two points.
//
// The table is one persistent world (TB), built by `table` and moved by the
// scenes after it, so nothing fades between them; `fold` hands it back to the
// engine to clear. `papers` and `figure` draw the paper's Table 2 and Figure 1
// in its place while it is hidden.

import * as M from "./kit/motion/motion.js";

// ---------------------------------------------------------------- the data
// Table 1: campaign A (filtration work-up), every fifth cycle
const T1 = [
  { c: 1, m: 50.0, X: 71.0, k: 27.5, km: 0.55 },
  { c: 5, m: 44.1, X: 67.1, k: 24.7, km: 0.561 },
  { c: 10, m: 37.0, X: 59.5, k: 20.1, km: 0.543 },
  { c: 15, m: 31.9, X: 55.0, k: 17.7, km: 0.556 },
  { c: 20, m: 26.6, X: 47.5, k: 14.3, km: 0.538 },
  { c: 25, m: 23.1, X: 43.7, k: 12.8, km: 0.552 },
  { c: 30, m: 19.6, X: 38.3, k: 10.7, km: 0.547 },
];
const SUB = (s) => `<sub style="font-size:0.66em;line-height:0">${s}</sub>`;
const SUP = (s) => `<sup style="font-size:0.72em;line-height:0">${s}</sup>`;
const K_OBS = `<i>k</i>${SUB("obs")}`;
const K_M = `<i>k</i>${SUB("<i>m</i>")}`;
const COLS = [
  { key: "c", sym: "Cycle", desc: "", f: (v) => String(v) },
  { key: "m", sym: "<i>m</i> (mg)", desc: "catalyst", f: (v) => v.toFixed(1) },
  { key: "X", sym: "<i>X</i> (%)", desc: "conversion", f: (v) => v.toFixed(1) },
  { key: "k", sym: K_OBS, desc: "rate", f: (v) => v.toFixed(1) },
  { key: "km", sym: K_M, desc: "per gram", f: (v) => v.toFixed(3) },
];
const KM_MEAN = 0.549; // min-1 g-1, over the thirty cycles
const KM_SCALE = 0.6; // the shared scale's far end
// the rows top to bottom when the table is sorted by k_m, largest first
const BY_KM = T1.map((_, i) => i).sort((a, b) => T1[b].km - T1[a].km);
// Table 2: the mass balance over campaign A (destination, mg, % of the charge)
const T2 = [
  ["Recovered, cycle 30", 19.0, 38.0],
  ["Filter papers (30)", 22.7, 45.4],
  ["Spatula rinsings", 3.4, 6.8],
  ["Flask wall, stir bar", 2.1, 4.2],
  ["Kinetic samples", 1.9, 3.8],
  ["Not located", 0.9, 1.8],
  ["Charged", 50.0, 100.0],
];
const PAPERS = 1; // the filter papers' row of T2
// campaign B (centrifuge): conversion at 45 min
const CAMP_B = { first: 70.6, last: 68.2, lo: 67.6, hi: 71.8 };

const TB = {}; // the table world
const FIG = {}; // what `figure` leaves for `fold`

// ---------------------------------------------------------------- helpers
const tok = (S, name) => getComputedStyle(S.root).getPropertyValue(name).trim();
const inks = (S) => ({
  ink: tok(S, "--video-text"),
  text2: tok(S, "--video-text-2"),
  gold: tok(S, "--video-accent"),
  bronze: tok(S, "--video-accent-2"),
  ground: tok(S, "--video-ground"),
  rule: tok(S, "--rule"),
  muted: tok(S, "--muted"),
  hair: tok(S, "--hairline"),
});

function box(parent, x, y, w, h, style = {}) {
  const d = M.layer(parent, x, y);
  Object.assign(d.style, { width: `${w}px`, height: `${h}px`, boxSizing: "border-box", ...style });
  return d;
}
function txt(parent, html, x, y, style = {}) {
  const d = M.el("div", { class: "layer" }, parent);
  d.innerHTML = html;
  Object.assign(d.style, { whiteSpace: "nowrap", lineHeight: "1", ...style });
  M.set(d, { x, y });
  return d;
}
// right-aligned: its right edge at x
function txtR(parent, html, x, y, style = {}) {
  const d = txt(parent, html, 0, y, style);
  M.set(d, { x: x - d.offsetWidth });
  return d;
}
// centred on x
function txtC(parent, html, x, y, style = {}) {
  const d = txt(parent, html, 0, y, style);
  M.set(d, { x: x - d.offsetWidth / 2 });
  return d;
}
const kickerStyle = (K) => ({
  fontSize: "30px",
  fontWeight: "600",
  letterSpacing: "0.08em",
  textTransform: "uppercase",
  color: K.bronze,
});
// a round mark centred on (x, y)
function disc(parent, x, y, r, style = {}) {
  const d = box(parent, x - r, y - r, 2 * r, 2 * r, { borderRadius: "50%", ...style });
  M.set(d, { transformOrigin: "50% 50%" });
  return d;
}
const hidden = (els) => M.set(els, { opacity: 0 });
// the layout check reads a copy over its cell, rows passing each other and
// cells converging on a point as collisions: they are the motion
const allowOverlap = (el) => el.setAttribute("data-layout-allow-overlap", "");
const fadeIn = (tl, els, t, dur = 0.4, stagger = 0) =>
  tl.to(els, { opacity: 1 }, t, { dur, stagger, ease: "out-cubic" });
const fadeOut = (tl, els, t, dur = 0.35) =>
  tl.to(els, { opacity: 0 }, t, { dur, ease: "in-cubic" });
// a rule that draws on along its length
const growable = (el, origin = "0 50%", axis = "scaleX") =>
  M.set(el, { [axis]: 0, transformOrigin: origin });
const grow = (tl, el, t, dur = 0.6, axis = "scaleX") =>
  tl.to(el, { [axis]: 1 }, t, { dur, ease: "out-cubic" });

// the researcher speaking, across the top: headshot, name and school
function speaker(scene, A, img, ref, x = 50, y = 28) {
  const who = A.people[ref.headshot];
  const b = M.layer(scene, x, y);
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
  txt(b, who.name, 142, 14, { fontSize: "44px", fontWeight: "400" });
  txt(b, who.school, 142, 70, { fontSize: "32px", color: "var(--video-text-2)" });
  hidden(b);
  return b;
}

// a drawn pointer, its tip at the layer's origin
function cursorEl(scene) {
  const c = M.layer(scene, 0, 0);
  c.innerHTML =
    '<svg width="60" height="72" viewBox="-3 -3 60 72" style="position:absolute;left:-3px;top:-3px;overflow:visible">' +
    '<path d="M0 0 L0 50 L12.5 38.5 L21.5 59 L30.5 55 L21.5 35 L38 35 Z" ' +
    'style="fill: var(--video-text); stroke: var(--video-ground); stroke-width: 3; stroke-linejoin: round"/></svg>';
  c.style.zIndex = "100";
  M.set(c, { opacity: 0, transformOrigin: "0 0" });
  return c;
}
// its moves: a jump while hidden, travel on a slight arc, a press with a gold ring
function driver(tl, scene, cursor) {
  let at = { x: 0, y: 0 };
  return {
    show(pt, t) {
      tl.set(cursor, { x: pt.x, y: pt.y }, t - 0.02);
      tl.to(cursor, { opacity: 1 }, t, { dur: 0.25 });
      at = { ...pt };
    },
    hide(t) {
      tl.to(cursor, { opacity: 0 }, t, { dur: 0.3 });
    },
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
    press(t) {
      tl.to(cursor, { scale: 0.84 }, t - 0.08, { dur: 0.08, ease: "in-quad" });
      tl.to(cursor, { scale: 1 }, t + 0.02, { dur: 0.16, ease: "out-quad" });
      const ring = M.layer(scene, at.x - 40, at.y - 40);
      Object.assign(ring.style, {
        width: "80px",
        height: "80px",
        borderRadius: "50%",
        border: "3px solid var(--video-accent)",
        zIndex: "99",
      });
      M.set(ring, { opacity: 0, scale: 0.3, transformOrigin: "50% 50%" });
      tl.to(ring, { opacity: 0.9 }, t, { dur: 0.05 });
      tl.to(ring, { scale: 1.1 }, t, { dur: 0.5, ease: "out-cubic" });
      tl.to(ring, { opacity: 0 }, t + 0.1, { dur: 0.45, ease: "out-quad" });
    },
  };
}

// ------------------------------------------------------------ the table world
function buildWorld({ S, W, H, scene, tl }) {
  const K = inks(S);
  const x0 = 50;
  const TW = W - 2 * x0;
  const cw = [142, 194, 194, 194, 256].map((w) => Math.round((w / 980) * TW));
  cw[4] += TW - cw.reduce((a, c) => a + c, 0);
  const cx = cw.map((_, j) => cw.slice(0, j).reduce((a, c) => a + c, 0));
  const top = 232;
  const hh = 130;
  const rh = Math.floor((H - top - hh - 96) / T1.length);
  const bottom = top + hh + T1.length * rh;
  const pad = 14;
  const NUM = 60;
  const BAR = 34;
  const DOT = 13;
  const g = {
    x0,
    TW,
    cw,
    cx,
    top,
    hh,
    rh,
    bottom,
    pad,
    NUM,
    BAR,
    DOT,
    numY: Math.round((rh - NUM) / 2), // a number alone in its cell
    numUp: 22, // and with a mark under it
    markY: rh - 62,
    slotY: (s) => top + hh + s * rh,
    barW: cw.map((w) => w - 2 * pad - 4),
  };
  g.kmX = (v) => (v / KM_SCALE) * g.barW[4];
  g.cell = (j, slot) => ({ x: x0 + cx[j] + 3, y: g.slotY(slot) + 8, w: cw[j] - 6, h: rh - 16 });
  const numStyle = {
    fontSize: `${NUM}px`,
    fontWeight: "300",
    fontVariantNumeric: "tabular-nums",
    color: K.ink,
  };
  const headStyle = { fontSize: "46px", fontWeight: "400", color: K.ink };

  // the caption, the top rule and the column heads
  const head = M.layer(scene, 0, 0);
  const cap = txt(head, "Table 1 · Campaign A, filtration work-up", x0, top - 58, kickerStyle(K));
  hidden(cap);
  const topRule = box(head, x0, top - 1.5, TW, 3, { background: K.rule });
  growable(topRule);
  const heads = COLS.map((c, j) => {
    const cell = M.layer(head, x0 + cx[j] + pad, top);
    const sym = txt(cell, c.sym, 0, 26, headStyle);
    const desc = txt(cell, c.desc, 0, 84, { fontSize: "30px", color: K.text2 });
    hidden(cell);
    return { cell, sym, desc };
  });

  // the rows: each a strip on the ground, so one slides over another
  const rows = T1.map((r, i) => {
    const el = box(scene, x0, g.slotY(i), TW, rh, { background: K.ground });
    allowOverlap(el);
    box(el, 0, rh - 1.5, TW, 1.5, { background: K.hair });
    const nums = COLS.map((c, j) => {
      const n = txt(el, c.f(r[c.key]), cx[j] + pad, g.numY, numStyle);
      hidden(n);
      return n;
    });
    const bars = {};
    for (const j of [1, 2, 3]) {
      const bar = box(el, cx[j] + pad, g.markY, g.barW[j], BAR, { background: K.ink });
      M.set(bar, { scaleX: 0, opacity: 0, transformOrigin: "0 50%" });
      bars[j] = bar;
    }
    // the mean's rule, a length of it in every row, under the row's dot
    const mean = box(el, cx[4] + pad + g.kmX(KM_MEAN) - 1.5, 0, 3, rh, { background: K.gold });
    growable(mean, "50% 0", "scaleY");
    const dot = disc(el, cx[4] + pad + g.kmX(r.km), g.markY + BAR / 2, DOT, { background: K.ink });
    hidden(dot);
    const outline = box(el, 0, 0, TW, rh, { border: `3px solid ${K.ink}` });
    hidden(outline);
    hidden(el);
    return { el, nums, bars, mean, dot, outline };
  });
  const headRule = box(scene, x0, top + hh - 1, TW, 2, { background: K.rule, zIndex: "2" });
  growable(headRule);
  const botRule = box(scene, x0, bottom - 1.5, TW, 3, { background: K.rule, zIndex: "2" });
  growable(botRule);

  // what sits on top of the rows: frames, plots, brackets
  const over = M.layer(scene, 0, 0);
  over.style.zIndex = "10";
  allowOverlap(over);
  allowOverlap(head);
  const cursor = cursorEl(scene);
  const drive = driver(tl, scene, cursor);

  const allNums = rows.flatMap((r) => r.nums);
  const maxOf = (j) => T1[0][COLS[j].key];
  Object.assign(TB, {
    K,
    g,
    numStyle,
    headStyle,
    head,
    cap,
    topRule,
    heads,
    rows,
    headRule,
    botRule,
    over,
    cursor,
    drive,
    allNums,
    // the point a cursor presses to pick column j
    headPt: (j) => ({ x: x0 + cx[j] + pad + 70, y: top + 62 }),
    // numbers up to make room for a mark, or back to the middle of the cell
    raise: (t, up, dur = 0.45) =>
      tl.to(allNums, { y: up ? g.numUp : g.numY }, t, { dur, ease: "in-out-cubic" }),
    // column j's numbers swell into bars, each a share of the first cycle's
    swell: (j, t, dur = 0.7) =>
      rows.forEach((r, i) => {
        tl.set(r.bars[j], { opacity: 1 }, t + i * 0.05);
        tl.to(r.bars[j], { scaleX: T1[i][COLS[j].key] / maxOf(j) }, t + i * 0.05, {
          dur,
          ease: "out-cubic",
        });
      }),
    retract: (j, t, dur = 0.35) =>
      rows.forEach((r) => {
        tl.to(r.bars[j], { scaleX: 0 }, t, { dur, ease: "in-cubic" });
        tl.set(r.bars[j], { opacity: 0 }, t + dur);
      }),
    dim: (idx, t, o, dur = 0.35) =>
      tl.to(
        idx.map((i) => rows[i].el),
        { opacity: o },
        t,
        { dur },
      ),
    // a gold outline on one cell, for as long as it is being talked about
    light(j, slot, t, dur) {
      const c = g.cell(j, slot);
      const b = box(over, c.x, c.y, c.w, c.h, {
        border: `4px solid ${K.gold}`,
        borderRadius: "6px",
      });
      M.set(b, { opacity: 0, transformOrigin: "50% 50%" });
      tl.fromTo(b, { opacity: 0, scale: 1.08 }, { opacity: 1, scale: 1 }, t, {
        dur: 0.3,
        ease: "out-cubic",
      });
      if (dur != null) fadeOut(tl, b, t + dur, 0.3);
      return b;
    },
  });
  return TB;
}

// ---------------------------------------------------------------- the scenes

// Line 1: the table arrives, a column at a time, and sits there.
export function table(ctx) {
  const { b, tl, T, A, img, scene } = ctx;
  const w = buildWorld(ctx);
  const L = b.line;
  const tA = T.start(L) + 0.2; // the hero's backdrop has cleared
  const tag = speaker(scene, A, img, b.speaker);
  fadeIn(tl, tag, tA, 0.5);
  fadeIn(tl, w.cap, tA + 0.1, 0.5);
  grow(tl, w.topRule, tA + 0.1, 0.7);
  grow(tl, w.headRule, tA + 0.2, 0.7);
  grow(tl, w.botRule, tA + 0.3, 0.7);
  w.heads.forEach((h, j) => M.appear(tl, h.cell, tA + 0.4 + j * 0.08, { dur: 0.45, y: 14 }));
  w.rows.forEach((r, i) => fadeIn(tl, r.el, tA + 0.45 + i * 0.05, 0.4));
  const rate = T.word(L, "rate");
  const cues = [
    T.word(L, "thirty") - 0.15,
    T.word(L, "weighed") - 0.1,
    T.word(L, "conversion") - 0.1,
    rate - 0.25,
    rate + 0.2,
  ];
  cues.forEach((t, j) =>
    w.rows.forEach((r, i) => M.appear(tl, r.nums[j], t + i * 0.07, { dur: 0.4, y: 14 })),
  );
  return [tag];
}

// Line 2: the two conversions light, the column swells into bars, and the
// cycle 30 row is picked up and held under cycle 1's, the missing length of
// its bar bracketed.
export function bars({ b, tl, T }) {
  const w = TB;
  const { g, K } = w;
  const L = b.line;
  w.light(2, 0, T.word(L, "seventy-one") - 0.1, 1.7);
  w.light(2, 6, T.word(L, "thirty-eight") - 0.1, 1.7);

  const tClick = T.word(L, "bars") - 0.3;
  w.drive.show({ x: g.x0 + g.TW - 150, y: g.slotY(2) + 40 }, tClick - 1.35);
  w.drive.move(w.headPt(2), tClick - 1.05, 0.9);
  w.drive.press(tClick);
  tl.to(w.heads[2].sym, { color: K.gold }, tClick, { dur: 0.15 });
  tl.to(w.heads[2].sym, { color: K.ink }, tClick + 0.5, { dur: 0.4 });
  w.raise(tClick + 0.02, true);
  w.swell(2, tClick + 0.08);
  w.drive.hide(tClick + 0.9);

  // pick up row 30 and hold it under row 1
  const tPick = T.word(L, "catalyst") - 0.1;
  const last = w.rows[6];
  w.dim([1, 2, 3, 4, 5], tPick, 0.16);
  tl.set(last.el, { zIndex: 5 }, tPick);
  fadeIn(tl, last.outline, tPick, 0.2);
  tl.to(last.el, { y: g.slotY(1) }, tPick + 0.05, { dur: 0.7, ease: "in-out-cubic" });
  // the length its bar is short of the first cycle's
  const from = T1[6].X / T1[0].X;
  const bx = g.x0 + g.cx[2] + g.pad;
  const gap = box(
    w.over,
    bx + g.barW[2] * from,
    g.slotY(1) + g.markY,
    g.barW[2] * (1 - from),
    g.BAR,
    {
      border: `4px solid ${K.gold}`,
    },
  );
  M.set(gap, { opacity: 0, scaleX: 0, transformOrigin: "0 50%" });
  const tGap = T.word(L, "lost") - 0.05;
  tl.set(gap, { opacity: 1 }, tGap);
  tl.to(gap, { scaleX: 1 }, tGap, { dur: 0.5, ease: "out-cubic" });
  tl.to([w.rows[0].nums[2], last.nums[2]], { color: K.gold }, tGap, { dur: 0.3 });
  TB.gap = gap;
  return [];
}

// Line 3: the row goes back, and the mass column swells into bars beside it.
export function mass({ b, t0, tl, T, A, img, scene }) {
  const w = TB;
  const { g, K } = w;
  const L = b.line;
  const tag = speaker(scene, A, img, b.speaker);
  fadeIn(tl, tag, t0 + 0.1, 0.4);

  const tR = t0 + 0.05;
  const last = w.rows[6];
  fadeOut(tl, w.gap, tR, 0.25);
  tl.to([w.rows[0].nums[2], last.nums[2]], { color: K.ink }, tR, { dur: 0.3 });
  tl.to(last.el, { y: g.slotY(6) }, tR + 0.05, { dur: 0.6, ease: "in-out-cubic" });
  fadeOut(tl, last.outline, tR + 0.5, 0.2);
  tl.set(last.el, { zIndex: 0 }, tR + 0.7);
  w.dim([1, 2, 3, 4, 5], tR + 0.15, 1, 0.45);

  const tClick = T.word(L, "less") - 0.2;
  const p = w.headPt(2);
  w.drive.show({ x: p.x + 40, y: p.y + 150 }, tClick - 0.95);
  w.drive.move(w.headPt(1), tClick - 0.7, 0.6);
  w.drive.press(tClick);
  tl.to(w.heads[1].sym, { color: K.gold }, tClick, { dur: 0.15 });
  tl.to(w.heads[1].sym, { color: K.ink }, tClick + 0.5, { dur: 0.4 });
  w.swell(1, tClick + 0.08);
  w.drive.hide(tClick + 0.9);

  w.light(1, 0, T.word(L, "Fifty") - 0.1, 1.5);
  w.light(1, 6, T.word(L, "twenty") - 0.1, 1.2);
  return [tag];
}

// Line 4, the centrepiece: the rate and mass columns lift off the table and
// become the axes of a plot, each row's two cells fly to its point, and the
// paper's line draws from zero through all seven.
export function scatter({ b, t0, tl, T, W, H }) {
  const w = TB;
  const { g, K, over } = w;
  const L = b.line;
  const FH = g.hh + T1.length * g.rh;

  // the table comes to rest
  const tS = t0 + 0.05;
  w.retract(1, tS);
  w.retract(2, tS);
  w.raise(tS + 0.1, false);

  // the plot's geometry
  const ox = g.x0 + g.cx[1] - 2;
  const xLen = W - 70 - ox;
  const oy = g.bottom - 112;
  const yT = g.top + g.hh + 112;
  const sx = xLen / 55;
  const sy = (oy - yT) / 30;
  const pt = (r) => ({ x: ox + r.m * sx, y: oy - r.k * sy });

  // the two columns light, in the order they are said
  const frames = [3, 1].map((j) => {
    const f = box(over, g.x0 + g.cx[j], g.top, g.cw[j], FH, { border: `3px solid ${K.gold}` });
    box(f, 0, 0, g.cw[j], FH, { background: K.gold, opacity: "0.13" });
    M.set(f, { opacity: 0, transformOrigin: "50% 50%" });
    return f;
  });
  const [fk, fm] = frames;
  const cRate = T.word(L, "rate") - 0.1;
  const cMass = T.word(L, "mass") - 0.1;
  fadeIn(tl, fk, cRate, 0.3);
  tl.to(w.heads[3].sym, { color: K.gold }, cRate, { dur: 0.3 });
  fadeIn(tl, fm, cMass, 0.3);
  tl.to(w.heads[1].sym, { color: K.gold }, cMass, { dur: 0.3 });

  // they lift off: the mass column turns through ninety degrees to lie along
  // the bottom, the rate column slides down the left, each narrowing to a line
  const tLift = cMass + 0.55;
  const dur = 1.05;
  tl.to(
    fm,
    {
      x: ox + xLen / 2 - g.cw[1] / 2,
      y: oy - FH / 2,
      rotation: 90,
      scaleX: 4 / g.cw[1],
      scaleY: xLen / FH,
    },
    tLift,
    { dur, ease: "in-out-cubic" },
  );
  tl.to(
    fk,
    {
      x: ox - g.cw[3] / 2,
      y: (yT + oy) / 2 - FH / 2,
      scaleX: 4 / g.cw[3],
      scaleY: (oy - yT) / FH,
    },
    tLift,
    { dur, ease: "in-out-cubic" },
  );
  const xAxis = box(over, ox, oy - 1.5, xLen, 3, { background: K.ink });
  const yAxis = box(over, ox - 1.5, yT, 3, oy - yT, { background: K.ink });
  hidden([xAxis, yAxis]);
  fadeIn(tl, [xAxis, yAxis], tLift + dur - 0.2, 0.25);
  fadeOut(tl, frames, tLift + dur - 0.1, 0.25);

  // each cell left behind stays where it was: a copy over the table, which clears
  const ghosts = T1.map((r, i) =>
    [1, 3].map((j) => {
      const n = txt(over, COLS[j].f(r[COLS[j].key]), g.x0 + g.cx[j] + g.pad, g.slotY(i) + g.numY, {
        ...w.numStyle,
      });
      M.set(n, { opacity: 0, transformOrigin: "50% 50%" });
      tl.set(n, { opacity: 1 }, tLift - 0.02);
      return n;
    }),
  );
  fadeOut(
    tl,
    w.rows.map((r) => r.el),
    tLift,
    0.35,
  );
  fadeOut(tl, w.botRule, tLift, 0.35);
  tl.to(
    [0, 2, 4].map((j) => w.heads[j].cell),
    { opacity: 0.3 },
    tLift,
    { dur: 0.35 },
  );

  // the heads go with their columns, to name the axes
  const titleM = txt(over, COLS[1].sym, g.x0 + g.cx[1] + g.pad, g.top + 26, { ...w.headStyle });
  const titleK = txt(over, COLS[3].sym, g.x0 + g.cx[3] + g.pad, g.top + 26, { ...w.headStyle });
  hidden([titleM, titleK]);
  tl.set([titleM, titleK], { opacity: 1 }, tLift);
  tl.to(titleM, { x: ox + xLen - titleM.offsetWidth, y: oy + 70 }, tLift, {
    dur,
    ease: "in-out-cubic",
  });
  tl.to(titleK, { x: g.x0 + 14, y: yT - 82 }, tLift, { dur, ease: "in-out-cubic" });
  const unitK = txt(
    over,
    `(10${SUP("−3")} min${SUP("−1")})`,
    g.x0 + 14 + titleK.offsetWidth + 16,
    yT - 78,
    { fontSize: "42px", color: K.text2 },
  );
  hidden(unitK);
  fadeIn(tl, unitK, tLift + dur, 0.4);

  // ticks
  const ticks = M.layer(over, 0, 0);
  const tickStyle = { fontSize: "34px", color: K.text2, fontVariantNumeric: "tabular-nums" };
  for (let m = 0; m <= 50; m += 10) {
    box(ticks, ox + m * sx - 1.5, oy, 3, 12, { background: K.ink });
    txtC(ticks, String(m), ox + m * sx, oy + 20, tickStyle);
  }
  for (let k = 10; k <= 30; k += 10) {
    box(ticks, ox - 12, oy - k * sy - 1.5, 12, 3, { background: K.ink });
    txtR(ticks, String(k), ox - 22, oy - k * sy - 17, tickStyle);
  }
  hidden(ticks);

  // the line, under the points: k_obs = k_m m at the paper's mean k_m
  const sv = M.svg("svg", { width: W, height: H, viewBox: `0 0 ${W} ${H}` }, over);
  Object.assign(sv.style, { position: "absolute", left: "0", top: "0", overflow: "visible" });
  const mEnd = 54;
  const line = M.svg(
    "path",
    {
      d: `M${ox} ${oy} L${ox + mEnd * sx} ${oy - KM_MEAN * mEnd * sy}`,
      fill: "none",
      stroke: K.gold,
      "stroke-width": 5,
      pathLength: 1,
    },
    sv,
  );
  Object.assign(line.style, { strokeDasharray: "1 2", strokeDashoffset: "1" });

  // each row's two cells fly to its point
  const tFly = Math.max(T.word(L, "cycles") - 0.15, tLift + dur - 0.25);
  const dots = [];
  const labels = [];
  T1.forEach((r, i) => {
    const t = tFly + i * 0.13;
    const p = pt(r);
    for (const n of ghosts[i]) {
      tl.to(n, { x: p.x - n.offsetWidth / 2, y: p.y - g.NUM / 2, scale: 0.3 }, t, {
        dur: 0.7,
        ease: "in-out-cubic",
      });
      tl.to(n, { opacity: 0 }, t + 0.5, { dur: 0.2 });
    }
    const d = disc(over, p.x, p.y, g.DOT, { background: K.ink });
    M.set(d, { opacity: 0, scale: 0.2 });
    tl.set(d, { opacity: 1 }, t + 0.52);
    tl.to(d, { scale: 1 }, t + 0.52, { dur: 0.35, ease: "out-back" });
    dots.push(d);
    const lab = txtR(over, i === 0 || i === 6 ? `cycle ${r.c}` : String(r.c), p.x - 22, p.y - 50, {
      fontSize: "34px",
      color: K.text2,
    });
    hidden(lab);
    fadeIn(tl, lab, t + 0.75, 0.3);
    labels.push(lab);
  });

  // the ticks wait until the last cell has left the table
  fadeIn(tl, ticks, tFly + 6 * 0.13 + 0.45, 0.4);

  const cLine = T.word(L, "line") - 0.1;
  tl.to(line, { strokeDashoffset: 0 }, cLine, { dur: 0.8, ease: "in-out-cubic" });
  // zero
  const zero = disc(over, ox, oy, 20, { border: `5px solid ${K.gold}` });
  M.set(zero, { opacity: 0, scale: 0.4 });
  const cZero = T.word(L, "zero") - 0.05;
  tl.set(zero, { opacity: 1 }, cZero);
  tl.to(zero, { scale: 1 }, cZero, { dur: 0.4, ease: "out-back" });
  // the paper's equation, and its constant
  const eq = M.layer(over, ox + 46, yT + 70);
  txt(eq, `${K_OBS} = ${K_M} × <i>m</i>`, 0, 0, {
    fontSize: "52px",
    fontWeight: "300",
    color: K.ink,
  });
  txt(eq, `${K_M} = ${KM_MEAN} min${SUP("−1")} g${SUP("−1")}`, 0, 78, {
    fontSize: "42px",
    color: K.bronze,
  });
  hidden(eq);
  M.appear(tl, eq, cZero + 0.45, { dur: 0.5, y: 14 });

  // a marker runs down the line from cycle 1 to cycle 30, as the campaign did
  const ring = disc(over, 0, 0, 24, { border: `5px solid ${K.gold}` });
  const pts = T1.map(pt);
  M.set(ring, { x: pts[0].x - 24, y: pts[0].y - 24, opacity: 0 });
  const cAcc = T.word(L, "accounted") - 0.35;
  fadeOut(tl, zero, cAcc, 0.3);
  fadeIn(tl, ring, cAcc, 0.25);
  const seg = pts.slice(1).map((p, i) => Math.hypot(p.x - pts[i].x, p.y - pts[i].y));
  const total = seg.reduce((a, s) => a + s, 0);
  tl.sample(
    ring,
    cAcc + 0.3,
    1.9,
    (p) => {
      let d = p * total;
      let i = 0;
      while (i < seg.length - 1 && d > seg[i]) d -= seg[i++];
      const f = Math.min(1, d / seg[i]);
      return {
        x: M.lerp(pts[i].x, pts[i + 1].x, f) - 24,
        y: M.lerp(pts[i].y, pts[i + 1].y, f) - 24,
      };
    },
    { ease: "in-out-quad", step: 0.02 },
  );

  TB.plot = {
    dots,
    clear: [xAxis, yAxis, ticks, sv, eq, ring, zero, titleM, titleK, unitK, ...labels],
  };
  return [];
}

// Line 5: the points fly back into the last column as dots on one shared
// scale, the rows re-sort by it, and cycles 1 and 30 land side by side.
export function pergram({ b, t0, tl, T, A, img, scene }) {
  const w = TB;
  const { g, K, over } = w;
  const L = b.line;
  const tag = speaker(scene, A, img, b.speaker);
  fadeIn(tl, tag, t0 + 0.1, 0.4);

  // the plot folds back into the table
  const tD = t0 + 0.05;
  fadeOut(tl, w.plot.clear, tD, 0.35);
  tl.set(w.allNums, { y: g.numUp }, tD);
  fadeIn(
    tl,
    w.rows.map((r) => r.el),
    tD + 0.25,
    0.45,
  );
  fadeIn(tl, w.botRule, tD + 0.25, 0.45);
  tl.to(
    w.heads.map((h) => h.cell),
    { opacity: 1 },
    tD + 0.1,
    { dur: 0.4 },
  );
  tl.to([w.heads[1].sym, w.heads[3].sym], { color: K.ink }, tD + 0.1, { dur: 0.4 });
  T1.forEach((r, i) => {
    const t = tD + 0.1 + i * 0.04;
    const x = g.x0 + g.cx[4] + g.pad + g.kmX(r.km);
    const y = g.slotY(i) + g.markY + g.BAR / 2;
    tl.to(w.plot.dots[i], { x: x - g.DOT, y: y - g.DOT }, t, { dur: 0.85, ease: "in-out-cubic" });
    // each lands as its row's own dot, to travel with the row
    tl.set(w.plot.dots[i], { opacity: 0 }, t + 0.86);
    tl.set(w.rows[i].dot, { opacity: 1 }, t + 0.86);
  });
  for (const j of [1, 2, 3]) w.swell(j, tD + 0.6, 0.6);

  // the shared scale grows out of the header rule
  const sx0 = g.x0 + g.cx[4] + g.pad;
  const ry = g.top + g.hh;
  const scale = M.layer(over, 0, 0);
  const bar = box(scale, sx0, ry - 3, g.barW[4], 6, { background: K.ink });
  growable(bar);
  const ends = [
    box(scale, sx0 - 1.5, ry - 3, 3, 18, { background: K.ink }),
    box(scale, sx0 + g.barW[4] - 1.5, ry - 3, 3, 18, { background: K.ink }),
    txt(scale, "0", sx0 - 2, ry - 46, { fontSize: "32px", color: K.text2 }),
    txtR(scale, String(KM_SCALE), sx0 + g.barW[4] + 4, ry - 46, {
      fontSize: "32px",
      color: K.text2,
    }),
  ];
  hidden(ends);
  const tScale = tD + 0.35;
  fadeOut(tl, w.heads[4].desc, tScale, 0.25);
  grow(tl, bar, tScale, 0.6);
  fadeIn(tl, ends[0], tScale, 0.2);
  fadeIn(tl, ends[2], tScale + 0.1, 0.3);
  fadeIn(tl, [ends[1], ends[3]], tScale + 0.5, 0.3);

  // the mean's rule draws down through every dot
  const cTrend = T.word(L, "trend") - 0.1;
  w.rows.forEach((r, i) =>
    tl.to(r.mean, { scaleY: 1 }, cTrend + i * 0.09, { dur: 0.09, ease: "linear" }),
  );
  const mean = txtR(
    over,
    `mean ${KM_MEAN} min${SUP("−1")} g${SUP("−1")}`,
    g.x0 + g.TW,
    g.bottom + 22,
    { fontSize: "42px", color: K.bronze },
  );
  hidden(mean);
  fadeIn(tl, mean, cTrend + 0.65, 0.4);

  // a click on the head sorts the rows by it
  const tSort = T.word(L, "gone") + 0.5;
  w.drive.show({ x: g.x0 + g.cx[3] + 40, y: g.slotY(1) + 70 }, tSort - 1.2);
  w.drive.move(w.headPt(4), tSort - 0.9, 0.75);
  w.drive.press(tSort);
  tl.to(w.heads[4].sym, { color: K.gold }, tSort, { dur: 0.15 });
  const caret = box(
    over,
    g.x0 + g.cx[4] + g.pad + w.heads[4].sym.offsetWidth + 18,
    g.top + 46,
    0,
    0,
    {
      borderLeft: "12px solid transparent",
      borderRight: "12px solid transparent",
      borderTop: `17px solid ${K.gold}`,
    },
  );
  hidden(caret);
  fadeIn(tl, caret, tSort, 0.2);
  const slotOf = [];
  BY_KM.forEach((idx, s) => (slotOf[idx] = s));
  w.rows.forEach((r, i) =>
    tl.to(r.el, { y: g.slotY(slotOf[i]) }, tSort + 0.1, { dur: 0.9, ease: "in-out-cubic" }),
  );
  w.drive.hide(tSort + 1.0);

  // cycles 1 and 30 are now neighbours: their two cells, bracketed
  const a = slotOf[0];
  const z = slotOf[6];
  const others = T1.map((_, i) => i).filter((i) => i !== 0 && i !== 6);
  w.dim(others, T.word(L, "Gram") - 0.1, 0.3, 0.5);
  tl.to(w.rows[6].nums[4], { color: K.gold }, T.word(L, "thirty") - 0.05, { dur: 0.3 });
  tl.to(w.rows[0].nums[4], { color: K.gold }, T.word(L, "one") - 0.05, { dur: 0.3 });
  const top = Math.min(a, z);
  const c = g.cell(4, top);
  const bracket = box(over, c.x, c.y, c.w, (Math.abs(a - z) + 1) * g.rh - 16, {
    border: `4px solid ${K.gold}`,
    borderRadius: "6px",
  });
  M.set(bracket, { opacity: 0, transformOrigin: "50% 50%" });
  tl.fromTo(
    bracket,
    { opacity: 0, scale: 1.06 },
    { opacity: 1, scale: 1 },
    T.word(L, "active") - 0.1,
    {
      dur: 0.35,
      ease: "out-cubic",
    },
  );
  TB.sorted = slotOf;
  TB.extras = [scale, mean, caret, bracket];
  return [tag];
}

// Line 6: the paper's Table 2, the mass balance, in the first table's place;
// each mass swells into a bar across its row, and the filter papers' is gold.
export function papers({ b, t0, tl, T, A, img, scene, W }) {
  const w = TB;
  const { g, K } = w;
  const L = b.line;
  const tag = speaker(scene, A, img, b.speaker);
  fadeIn(tl, tag, t0 + 0.1, 0.4);

  // the first table clears, all but the 50.0 mg it started with
  const from = { x: g.x0 + g.cx[1] + g.pad, y: g.slotY(w.sorted[0]) + g.numUp };
  const charged = txt(scene, T1[0].m.toFixed(1), from.x, from.y, { ...w.numStyle });
  charged.style.zIndex = "20";
  allowOverlap(charged);
  hidden(charged);
  tl.set(charged, { opacity: 1 }, t0);
  fadeOut(tl, [w.head, w.headRule, w.botRule, w.over, ...w.rows.map((r) => r.el)], t0, 0.4);
  w.drive.hide(t0);

  const t2 = M.layer(scene, 0, 0);
  allowOverlap(t2);
  const c2 = [0, 560, 770];
  const cap = txt(t2, "Table 2 · Mass balance over campaign A", g.x0, g.top - 58, kickerStyle(K));
  const rules = [
    box(t2, g.x0, g.top - 1.5, g.TW, 3, { background: K.rule }),
    box(t2, g.x0, g.top + g.hh - 1, g.TW, 2, { background: K.rule }),
    box(t2, g.x0, g.slotY(6) - 1, g.TW, 2, { background: K.rule }),
    box(t2, g.x0, g.bottom - 1.5, g.TW, 3, { background: K.rule }),
  ];
  rules.forEach((r) => growable(r));
  const heads = ["Destination", "mg", "%"].map((s, j) =>
    txt(t2, s, g.x0 + c2[j] + g.pad, g.top + 44, { ...w.headStyle }),
  );
  hidden([cap, ...heads]);
  const tB = t0 + 0.3;
  fadeIn(tl, cap, tB, 0.4);
  rules.forEach((r, i) => grow(tl, r, tB + i * 0.08, 0.6));
  fadeIn(tl, heads, tB + 0.2, 0.4, 0.06);

  const cRest = Math.min(T.word(L, "rest") - 0.5, tB + 0.5);
  const cGone = T.word(L, "gone") - 0.1;
  const rows = T2.map(([name, mg, pct], i) => {
    const el = box(t2, g.x0, g.slotY(i), g.TW, g.rh);
    if (i < T2.length - 1) box(el, 0, g.rh - 1.5, g.TW, 1.5, { background: K.hair });
    const label = txt(el, name, g.pad, g.numUp + 11, {
      fontSize: "46px",
      fontWeight: "300",
      color: K.ink,
    });
    const last = i === T2.length - 1;
    const n = last ? null : txt(el, mg.toFixed(1), c2[1] + g.pad, g.numUp, { ...w.numStyle });
    const p = txt(el, pct.toFixed(1), c2[2] + g.pad, g.numUp, { ...w.numStyle, color: K.text2 });
    const bar = box(el, 0, g.markY, g.TW, g.BAR, { background: K.ink });
    M.set(bar, { scaleX: 0, opacity: 0, transformOrigin: "0 50%" });
    hidden(el);
    M.appear(tl, el, cRest + i * 0.09, { dur: 0.4, y: 14 });
    tl.set(bar, { opacity: 1 }, cGone + i * 0.06);
    tl.to(bar, { scaleX: mg / T2.at(-1)[1] }, cGone + i * 0.06, { dur: 0.7, ease: "out-cubic" });
    return { el, label, n, p, bar };
  });
  // the 50.0 mg travels to the last row, the charge
  tl.to(charged, { x: g.x0 + c2[1] + g.pad, y: g.slotY(6) + g.numUp }, t0 + 0.15, {
    dur: 0.9,
    ease: "in-out-cubic",
  });

  // the filter papers
  const cF = T.word(L, "filter") - 0.1;
  const f = rows[PAPERS];
  tl.to([f.label, f.n, f.p], { color: K.gold }, cF, { dur: 0.3 });
  tl.to(f.bar, { backgroundColor: K.gold }, cF, { dur: 0.3 });
  tl.to(
    rows.filter((_, i) => i !== PAPERS && i !== T2.length - 1).map((r) => r.el),
    { opacity: 0.35 },
    cF,
    { dur: 0.4 },
  );
  const c = { x: g.x0 + c2[1] + 3, y: g.slotY(PAPERS) + 8, w: 204, h: g.rh - 16 };
  const ringed = box(t2, c.x, c.y, c.w, c.h, {
    border: `4px solid ${K.gold}`,
    borderRadius: "6px",
  });
  M.set(ringed, { opacity: 0, transformOrigin: "50% 50%" });
  tl.fromTo(
    ringed,
    { opacity: 0, scale: 1.08 },
    { opacity: 1, scale: 1 },
    T.word(L, "twenty-two") - 0.1,
    { dur: 0.3, ease: "out-cubic" },
  );
  TB.t2 = [t2, charged];
  return [tag];
}

// Line 7: the paper's Figure 1. Campaign A's conversions fall away; campaign
// B's band runs flat across the top.
export function figure({ b, t0, tl, T, S, scene, W, H }) {
  const w = TB;
  const { g, K } = w;
  const L = b.line;
  const f = M.layer(scene, 0, 0);
  const ox = g.x0 + 140;
  const x1 = W - 150;
  const oy = g.bottom - 104;
  const yT = 330;
  const fx = (c) => ox + 30 + ((c - 1) * (x1 - ox - 30)) / 29;
  const fy = (v) => oy - ((v - 30) * (oy - yT)) / 50;

  const cap = txt(f, "Figure 1 · Thirty cycles, two work-ups", g.x0, g.top - 58, kickerStyle(K));
  const yTitle = txt(f, "Conversion at 45 min (%)", g.x0 + 10, yT - 76, {
    ...w.headStyle,
    fontSize: "42px",
  });
  const xTitle = txtR(f, "Cycle", x1, oy + 70, { ...w.headStyle, fontSize: "42px" });
  const xAxis = box(f, ox, oy - 1.5, x1 - ox + 20, 3, { background: K.ink });
  const yAxis = box(f, ox - 1.5, yT, 3, oy - yT, { background: K.ink });
  growable(xAxis);
  growable(yAxis, "50% 100%", "scaleY");
  const ticks = M.layer(f, 0, 0);
  const tickStyle = { fontSize: "34px", color: K.text2, fontVariantNumeric: "tabular-nums" };
  for (const r of T1) {
    box(ticks, fx(r.c) - 1.5, oy, 3, 12, { background: K.ink });
    txtC(ticks, String(r.c), fx(r.c), oy + 20, tickStyle);
  }
  for (let v = 30; v <= 80; v += 10) {
    box(ticks, ox - 12, fy(v) - 1.5, 12, 3, { background: K.ink });
    txtR(ticks, String(v), ox - 22, fy(v) - 17, tickStyle);
  }
  hidden([cap, yTitle, xTitle, ticks]);
  const tB = t0 + 0.3;
  fadeOut(tl, w.t2, t0, 0.3); // Table 2 gives way as the axes draw
  fadeIn(tl, cap, tB, 0.4);
  grow(tl, xAxis, tB, 0.6);
  grow(tl, yAxis, tB, 0.6, "scaleY");
  fadeIn(tl, [ticks, yTitle, xTitle], tB + 0.35, 0.4);

  // campaign B: the band between its lowest and highest conversions, under A
  const band = box(f, fx(1), fy(CAMP_B.hi), fx(30) - fx(1), fy(CAMP_B.lo) - fy(CAMP_B.hi));
  box(band, 0, 0, fx(30) - fx(1), fy(CAMP_B.lo) - fy(CAMP_B.hi), {
    background: K.gold,
    opacity: "0.22",
  });
  box(band, 0, -1.5, fx(30) - fx(1), 3, { background: K.gold });
  box(band, 0, fy(CAMP_B.lo) - fy(CAMP_B.hi) - 1.5, fx(30) - fx(1), 3, { background: K.gold });
  M.set(band, { scaleX: 0, opacity: 0, transformOrigin: "0 50%" });

  // campaign A: the seven cycles of Table 1
  const sv = M.svg("svg", { width: W, height: H, viewBox: `0 0 ${W} ${H}` }, f);
  Object.assign(sv.style, { position: "absolute", left: "0", top: "0", overflow: "visible" });
  const pts = T1.map((r) => ({ x: fx(r.c), y: fy(r.X) }));
  const path = M.svg(
    "path",
    {
      d: pts.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" "),
      fill: "none",
      stroke: K.ink,
      "stroke-width": 3,
      pathLength: 1,
    },
    sv,
  );
  Object.assign(path.style, { strokeDasharray: "1 2", strokeDashoffset: "1" });
  const seg = pts.slice(1).map((p, i) => Math.hypot(p.x - pts[i].x, p.y - pts[i].y));
  const total = seg.reduce((a, s) => a + s, 0);
  const tA = tB + 0.4;
  const run = 1.0;
  tl.to(path, { strokeDashoffset: 0 }, tA, { dur: run, ease: "linear" });
  let acc = 0;
  // the dots are the scene's own, not the figure's: `fold` flies them home
  const dots = pts.map((p, i) => {
    const d = disc(scene, p.x, p.y, g.DOT, { background: K.ink });
    M.set(d, { opacity: 0, scale: 0.2 });
    const t = tA + (acc / total) * run;
    if (i < seg.length) acc += seg[i];
    tl.set(d, { opacity: 1 }, t);
    tl.to(d, { scale: 1 }, t, { dur: 0.3, ease: "out-back" });
    return d;
  });
  const valStyle = { fontSize: "38px", color: K.ink, fontVariantNumeric: "tabular-nums" };
  const aFirst = txt(f, T1[0].X.toFixed(1), pts[0].x - 26, fy(CAMP_B.hi) - 56, valStyle);
  const aLast = txt(f, T1[6].X.toFixed(1), pts[6].x + 24, pts[6].y - 19, valStyle);
  const aName = txt(f, "A, filtration", fx(17) + 30, fy(57) - 20, {
    fontSize: "40px",
    color: K.ink,
  });
  hidden([aFirst, aLast, aName]);
  fadeIn(tl, aFirst, tA + 0.1, 0.3);
  fadeIn(tl, [aLast, aName], tA + run, 0.35);

  // B: its first cycle, its band, its thirtieth
  const ringStyle = { border: `5px solid ${K.gold}` };
  const bFirst = disc(f, fx(1), fy(CAMP_B.first), 19, ringStyle);
  const bLast = disc(f, fx(30), fy(CAMP_B.last), 15, { background: K.gold });
  const bName = txtR(f, "B, centrifuge", x1, fy(CAMP_B.hi) - 60, {
    fontSize: "40px",
    color: K.bronze,
  });
  const goldVal = { ...valStyle, color: K.bronze };
  const lo = txt(f, CAMP_B.lo.toFixed(1), fx(30) + 24, fy(CAMP_B.lo) - 14, goldVal);
  const hi = txt(f, CAMP_B.hi.toFixed(1), fx(30) + 24, fy(CAMP_B.hi) - 24, goldVal);
  M.set([bFirst, bLast], { opacity: 0, scale: 0.3 });
  hidden([bName, lo, hi]);
  // its first cycle as the solid is named, then the band runs out across the
  // thirty cycles while the centrifuge is, reaching the far side on its low
  const cSolid = T.word(L, "solid") - 0.1;
  tl.set(bFirst, { opacity: 1 }, cSolid);
  tl.to(bFirst, { scale: 1 }, cSolid, { dur: 0.4, ease: "out-back" });
  fadeIn(tl, bName, cSolid + 0.25, 0.4);
  const cSpun = T.word(L, "Spun") - 0.05;
  const cLo = T.word(L, "sixty-seven");
  tl.set(band, { opacity: 1 }, cSpun);
  tl.to(band, { scaleX: 1 }, cSpun, { dur: Math.max(0.6, cLo - cSpun), ease: "in-out-quad" });
  fadeIn(tl, lo, cLo, 0.3);
  fadeIn(tl, hi, T.word(L, "seventy-one") - 0.05, 0.3);
  const cAll = T.word(L, "all") - 0.05;
  tl.set(bLast, { opacity: 1 }, cAll);
  tl.to(bLast, { scale: 1 }, cAll, { dur: 0.4, ease: "out-back" });

  FIG.dots = dots;
  FIG.f = f;
  return [];
}

// Line 8: the figure's points fly home and the table sits exactly as it
// started, except one cell.
export function fold({ b, t0, tl, T }) {
  const w = TB;
  const { g, K } = w;
  const L = b.line;

  // while it is still hidden, put the table back as it first stood
  const tR = t0 - 0.1;
  w.rows.forEach((r, i) => {
    tl.set(r.el, { y: g.slotY(i) }, tR);
    tl.set(r.nums, { y: g.numY, color: K.ink }, tR);
    tl.set(Object.values(r.bars), { scaleX: 0, opacity: 0 }, tR);
    tl.set(r.dot, { opacity: 0 }, tR);
    tl.set(r.mean, { scaleY: 0 }, tR);
    tl.set(r.nums[2], { opacity: 0 }, tR);
  });
  tl.set(w.heads[4].sym, { color: K.ink }, tR);
  tl.set(w.heads[4].desc, { opacity: 1 }, tR);
  tl.set(w.extras, { opacity: 0 }, tR);
  tl.set(w.over, { opacity: 1 }, tR + 0.02);
  fadeIn(tl, [w.head, w.headRule, w.botRule, ...w.rows.map((r) => r.el)], t0, 0.5);

  fadeOut(tl, FIG.f, t0, 0.35);
  // each point of the figure flies back to its own cell
  T1.forEach((r, i) => {
    const t = t0 + 0.1 + i * 0.04;
    const n = w.rows[i].nums[2];
    const x = g.x0 + g.cx[2] + g.pad + n.offsetWidth / 2;
    const y = g.slotY(i) + g.numY + g.NUM / 2;
    const d = FIG.dots[i];
    tl.to(d, { x: x - g.DOT, y: y - g.DOT }, t, { dur: 0.75, ease: "in-out-cubic" });
    tl.to(d, { opacity: 0, scale: 2.2 }, t + 0.7, { dur: 0.25, ease: "out-cubic" });
    tl.to(n, { opacity: 1 }, t + 0.68, { dur: 0.25, ease: "out-cubic" });
  });

  // the one cell that carries the finding
  const cGold = T.word(L, "deactivate") - 0.05;
  const cell = w.light(4, 6, cGold, null);
  tl.to(w.rows[6].nums[4], { color: K.gold }, cGold, { dur: 0.3 });
  return [
    w.head,
    w.headRule,
    w.botRule,
    w.over,
    w.cursor,
    cell,
    ...w.rows.map((r) => r.el),
    ...FIG.dots,
  ];
}
