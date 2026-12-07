// The University's outputs as one set of marks, one per output, from data.json
// (data.py writes it from the outputs entries and checks it against the
// facts.json build the film quotes). One canvas carries the marks through
// three arrangements: a wall calendar filling day by day (`calendar`, with its
// busiest day ringed in `busiest`), a 24-hour clock by the hour each output
// came out (`clock`), and rows by kind of output (`kinds`). Each scene records
// its times in R; the canvas reads them all, so a frame is a pure function of t.

import * as M from "./kit/motion/motion.js";
import * as C from "./kit/motion/canvas.js";
import { text, figure } from "./kit/beats.js";

const R = {}; // the shared canvas, the layout and every scene's times
const MONTHS =
  "January February March April May June July August September October November December".split(
    " ",
  );
const WEEKDAYS = ["M", "T", "W", "T", "F", "S", "S"];
const SLOTS = 15; // a day's cell holds 15 x 15 marks

export async function load() {
  const d = await fetch("data.json").then((r) => r.json());
  const n = d.day.length;
  // when in the record each output came out, in days from the first
  const pos = Float64Array.from(d.day, (day, i) => day + d.frac[i]);
  return { ...d, n, pos };
}

// a token as [r, g, b], for the canvas
function rgb(S, token) {
  const probe = M.el("div", { style: { color: `var(${token})` } }, S.root);
  const c = getComputedStyle(probe)
    .color.match(/[\d.]+/g)
    .map(Number);
  probe.remove();
  return c.slice(0, 3);
}
const css = ([r, g, b], a = 1) => `rgb(${r} ${g} ${b} / ${a})`;

// the first index in sorted `arr` whose value exceeds v
function upper(arr, v) {
  let lo = 0;
  let hi = arr.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (arr[mid] <= v) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

// day d of the record as a UTC date (the record's calendar days, no clock)
const dayDate = (d, k) => {
  const [y, m, dd] = d.first.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, dd + k));
};
const dayName = (x, year = true) =>
  `${x.getUTCDate()} ${MONTHS[x.getUTCMonth()]}${year ? ` ${x.getUTCFullYear()}` : ""}`;
const hourName = (h) =>
  h === 0 ? "midnight" : h === 12 ? "noon" : `${h % 12} ${h < 12 ? "am" : "pm"}`;

// a styled run of type in the scene
function type(parent, s, style) {
  const e = text(parent, "scene-type", s, {});
  Object.assign(e.style, { whiteSpace: "nowrap", lineHeight: "1.1", ...style });
  return e;
}

// ---------------------------------------------------------------- the layout
function layout(d, W, H) {
  const L = {};
  // the wall calendar: the record's months, three to a row, on the right
  const first = dayDate(d, 0);
  const last = dayDate(d, d.days - 1);
  L.months = [];
  for (
    let y = first.getUTCFullYear(), m = first.getUTCMonth();
    y < last.getUTCFullYear() || (y === last.getUTCFullYear() && m <= last.getUTCMonth());
    m === 11 ? (y++, (m = 0)) : m++
  )
    L.months.push({ yr: y, m });
  L.c = 50; // a day's cell
  L.gx = 60;
  L.gy = 34;
  L.headH = 56;
  L.wdH = 40;
  L.blockW = 7 * L.c;
  L.blockH = L.headH + L.wdH + 6 * L.c;
  const cols = 3;
  const rows = Math.ceil(L.months.length / cols);
  L.calW = cols * L.blockW + (cols - 1) * L.gx;
  L.calH = rows * L.blockH + (rows - 1) * L.gy;
  L.calX = W - 100 - L.calW;
  L.calY = (H - L.calH) / 2;
  L.months.forEach((mo, k) => {
    mo.x = L.calX + (k % cols) * (L.blockW + L.gx);
    mo.y = L.calY + Math.floor(k / cols) * (L.blockH + L.gy);
    mo.offset = (new Date(Date.UTC(mo.yr, mo.m, 1)).getUTCDay() + 6) % 7; // Monday first
    mo.length = new Date(Date.UTC(mo.yr, mo.m + 1, 0)).getUTCDate();
  });
  // every calendar day's cell, and which day of the record it is (or -1)
  L.cells = [];
  L.cellOf = new Array(d.days);
  for (const mo of L.months)
    for (let dom = 1; dom <= mo.length; dom++) {
      const idx = mo.offset + dom - 1;
      const x = mo.x + (idx % 7) * L.c;
      const y = mo.y + L.headH + L.wdH + Math.floor(idx / 7) * L.c;
      const k = Math.round((Date.UTC(mo.yr, mo.m, dom) - first.getTime()) / 864e5);
      const cell = { x, y, k: k >= 0 && k < d.days ? k : -1 };
      L.cells.push(cell);
      if (cell.k >= 0) L.cellOf[k] = cell;
    }
  // a day's marks fill its cell in a scattered order, so a light day is a
  // light tone and a heavy one a dark one
  L.slot = [...Array(SLOTS * SLOTS).keys()].sort((p, q) => M.hash(p + 0.5) - M.hash(q + 0.5));
  L.pitchA = (L.c - 6) / SLOTS;

  // the clock: midnight at the top, the hours clockwise, each hour's marks
  // stacking outward in a spoke five wide
  L.ox = L.calX + L.calW / 2;
  L.oy = H / 2;
  L.r0 = 118;
  L.pitchB = 5;
  L.across = 5;
  L.rMax = L.r0 + Math.ceil(Math.max(...d.perHour) / L.across) * L.pitchB;
  L.rLabel = L.rMax + 56;

  // the rows: one per kind, most first, a column of eight marks at a time
  L.rowTop = 52;
  L.rowH = (H - 2 * L.rowTop) / d.kinds.length;
  L.lines = 8;
  L.pitchC = 5.6;
  L.barX = 690;
  L.labelR = 650;

  // the academics: a 7 x 6 grid of cells, one per academic FTE, each holding
  // its even share of the marks, ten to a row
  L.aCols = 7;
  L.aC = 132;
  L.aSlots = 10;
  L.pitchD = (L.aC - 12) / L.aSlots;
  L.aRows = Math.ceil(d.academicFte / L.aCols);
  L.aX = W - 100 - L.aCols * L.aC;
  L.aY = (H - L.aRows * L.aC) / 2;
  return L;
}

// where mark i sits in each arrangement
function places(d, L) {
  const n = d.n;
  const A = new Float32Array(2 * n);
  const B = new Float32Array(2 * n);
  const Cp = new Float32Array(2 * n);
  const D = new Float32Array(2 * n);
  const fte = d.academicFte;
  for (let i = 0; i < n; i++) {
    const cell = L.cellOf[d.day[i]];
    const s = L.slot[d.inDay[i]];
    A[2 * i] = cell.x + 3 + ((s % SLOTS) + 0.5) * L.pitchA;
    A[2 * i + 1] = cell.y + 3 + (Math.floor(s / SLOTS) + 0.5) * L.pitchA;

    const th = (-90 + (d.hour[i] + 0.5) * 15) * (Math.PI / 180);
    const j = d.inHour[i];
    const r = L.r0 + (Math.floor(j / L.across) + 0.5) * L.pitchB;
    const off = ((j % L.across) - (L.across - 1) / 2) * L.pitchB;
    B[2 * i] = L.ox + r * Math.cos(th) - off * Math.sin(th);
    B[2 * i + 1] = L.oy + r * Math.sin(th) + off * Math.cos(th);

    const k = d.kind[i];
    const q = d.inKind[i];
    const yc = L.rowTop + (k + 0.5) * L.rowH;
    Cp[2 * i] = L.barX + (Math.floor(q / L.lines) + 0.5) * L.pitchC;
    Cp[2 * i + 1] = yc + ((q % L.lines) - (L.lines - 1) / 2) * L.pitchC;

    const c = i % fte;
    const u = Math.floor(i / fte);
    D[2 * i] = L.aX + (c % L.aCols) * L.aC + 6 + ((u % L.aSlots) + 0.5) * L.pitchD;
    D[2 * i + 1] = L.aY + Math.floor(c / L.aCols) * L.aC + 6 + (Math.floor(u / L.aSlots) + 0.5) * L.pitchD;
  }
  return { A, B, C: Cp, D };
}

// ---------------------------------------------------------------- the canvas
const FRESH = 0.55; // an arriving mark is gold this long
const SIZE = { A: 2.75, B: 3.4, C: 4.1, D: 5.0 }; // a mark's diameter in each arrangement

function makeCanvas({ tl, S, W, H, A, scene }) {
  const d = A.data;
  R.ink = rgb(S, "--video-text");
  R.gold = rgb(S, "--video-accent");
  R.L = layout(d, W, H);
  R.P = places(d, R.L);
  for (const k of ["grid", "g0", "g1", "tRing", "tFly", "tLab", "tGold", "tK", "tKgone", "tA", "tEvery"])
    R[k] ??= Infinity;
  R.lights ??= [];
  const c = C.canvas(tl, scene, (ctx, t) => draw(ctx, t, d), { x: 0, y: 0, w: W, h: H });
  M.set(c.el, { opacity: 0 });
  R.el = c.el;
  return c.el;
}

// when mark i lands in the calendar
const arrive = (d, i) =>
  R.g0 + ((d.pos[i] - d.pos[0]) / (d.pos[d.n - 1] - d.pos[0])) * (R.g1 - R.g0);
// a mark's flight from one arrangement to the next: each leaves a little after
// the last, by `order` (0..1), so the move reads as a flock, not a slide
const flight = (t, t0, order, spread, dur) =>
  C.phase(t, t0 + order * spread, dur, "in-out-cubic");

function draw(ctx, t, d) {
  const L = R.L;
  const { A, B, C: Cp, D } = R.P;
  if (t < R.grid) return;

  // ---- the calendar's cells: a hairline square each, the record's days darker
  const gridA = C.phase(t, R.grid, 0.8, "out-cubic") * (1 - C.phase(t, R.tFly, 0.6, "in-cubic"));
  if (gridA > 0) {
    ctx.lineWidth = 1;
    for (const inRecord of [false, true]) {
      ctx.strokeStyle = css(R.ink, (inRecord ? 0.3 : 0.1) * gridA);
      ctx.beginPath();
      for (const cell of L.cells)
        if (cell.k >= 0 === inRecord) ctx.rect(cell.x + 1.5, cell.y + 1.5, L.c - 3, L.c - 3);
      ctx.stroke();
    }
    // the day being filled, outlined in gold
    if (t >= R.grid + 0.6 && t < R.g1 + 0.4) {
      const p = M.clamp((t - R.g0) / (R.g1 - R.g0), 0, 1);
      const day = Math.min(d.days - 1, Math.floor(d.pos[0] + p * (d.pos[d.n - 1] - d.pos[0])));
      const cell = L.cellOf[day];
      ctx.strokeStyle = css(R.gold, C.phase(t, R.grid + 0.6, 0.4) * (1 - C.phase(t, R.g1, 0.4)));
      ctx.lineWidth = 2.5;
      ctx.strokeRect(cell.x + 1.5, cell.y + 1.5, L.c - 3, L.c - 3);
    }
  }

  // ---- the busiest day's ring
  const ring = C.phase(t, R.tRing, 0.8, "in-out-cubic");
  const ringOut = 1 - C.phase(t, R.tFly, 0.4);
  if (ring > 0 && ringOut > 0) {
    const cell = L.cellOf[d.busyDay];
    ctx.strokeStyle = css(R.gold, ringOut);
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(
      cell.x + L.c / 2,
      cell.y + L.c / 2,
      L.c * 0.78,
      -Math.PI / 2,
      -Math.PI / 2 + 2 * Math.PI * ring,
    );
    ctx.stroke();
  }

  // ---- the clock's rim and hour ticks, while the marks sit on it
  const rim = C.phase(t, R.tFly + 0.9, 0.7, "out-cubic") * (1 - C.phase(t, R.tK, 0.5, "in-cubic"));
  if (rim > 0) {
    ctx.strokeStyle = css(R.ink, 0.35 * rim);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(L.ox, L.oy, L.r0 - 12, 0, 2 * Math.PI);
    ctx.stroke();
    ctx.strokeStyle = css(R.ink, 0.6 * rim);
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let h = 0; h < 24; h++) {
      const th = (-90 + h * 15) * (Math.PI / 180);
      const r1 = L.rMax + (h % 6 === 0 ? 8 : 14);
      const r2 = L.rMax + 26;
      ctx.moveTo(L.ox + r1 * Math.cos(th), L.oy + r1 * Math.sin(th));
      ctx.lineTo(L.ox + r2 * Math.cos(th), L.oy + r2 * Math.sin(th));
    }
    ctx.stroke();
  }

  // ---- the academics' cells: hairlines, and a gold wave across them on "every"
  const gridD = C.phase(t, R.tA + 0.6, 0.6, "out-cubic");
  if (gridD > 0) {
    const fte = d.academicFte;
    ctx.lineWidth = 1;
    ctx.strokeStyle = css(R.ink, 0.3 * gridD);
    ctx.beginPath();
    for (let c = 0; c < fte; c++)
      ctx.rect(
        L.aX + (c % L.aCols) * L.aC + 1.5,
        L.aY + Math.floor(c / L.aCols) * L.aC + 1.5,
        L.aC - 3,
        L.aC - 3,
      );
    ctx.stroke();
    ctx.lineWidth = 3;
    for (let c = 0; c < fte; c++) {
      const at = R.tEvery + c * 0.03;
      const w = C.phase(t, at, 0.2, "out-cubic") * (1 - C.phase(t, at + 0.35, 0.6));
      if (w <= 0) continue;
      ctx.strokeStyle = css(R.gold, w);
      ctx.strokeRect(
        L.aX + (c % L.aCols) * L.aC + 1.5,
        L.aY + Math.floor(c / L.aCols) * L.aC + 1.5,
        L.aC - 3,
        L.aC - 3,
      );
    }
  }

  // ---- the marks
  const golds = [];
  ctx.fillStyle = css(R.ink, 0.88);
  ctx.beginPath();
  const busyGold =
    C.phase(t, R.tRing + 0.3, 0.6, "out-cubic") * (1 - C.phase(t, R.tFly + 0.6, 0.8));
  const hourGold = C.phase(t, R.tGold, 0.5, "out-cubic") * (1 - C.phase(t, R.tK + 0.3, 0.8));
  for (let i = 0; i < d.n; i++) {
    const a = arrive(d, i);
    if (t < a) break; // marks arrive in order
    let x;
    let y;
    let s;
    let g = 0;
    const f1 = flight(t, R.tFly, (d.day[i] + M.hash(i) * 6) / (d.days + 6), 0.9, 1.0); // the calendar empties in order
    const f2 = flight(t, R.tK, M.hash(i * 1.37 + 0.45), 0.45, 0.95);
    const f3 = flight(t, R.tA, M.hash(i * 0.71 + 0.2), 0.5, 1.0);
    if (f3 > 0) {
      x = M.lerp(Cp[2 * i], D[2 * i], f3);
      y = M.lerp(Cp[2 * i + 1], D[2 * i + 1], f3);
      s = M.lerp(SIZE.C, SIZE.D, f3);
    } else if (f2 > 0) {
      x = M.lerp(B[2 * i], Cp[2 * i], f2);
      y = M.lerp(B[2 * i + 1], Cp[2 * i + 1], f2);
      s = M.lerp(SIZE.B, SIZE.C, f2);
    } else if (f1 > 0) {
      x = M.lerp(A[2 * i], B[2 * i], f1);
      y = M.lerp(A[2 * i + 1], B[2 * i + 1], f1);
      s = M.lerp(SIZE.A, SIZE.B, f1);
    } else {
      x = A[2 * i];
      y = A[2 * i + 1];
      const age = (t - a) / FRESH;
      s = SIZE.A * (age < 1 ? 1 + 1.2 * (1 - age) : 1);
      if (age < 1) g = 1 - age;
    }
    if (d.day[i] === d.busyDay) g = Math.max(g, busyGold);
    if (d.hour[i] === d.busyHour) g = Math.max(g, hourGold);
    g = Math.max(g, lit(t, d.kinds[d.kind[i]].preset));
    const r = s / 2;
    if (g >= 0.98) {
      golds.push(x, y, r, 1);
      continue;
    }
    ctx.moveTo(x + r, y);
    ctx.arc(x, y, r, 0, 2 * Math.PI);
    if (g > 0.02) golds.push(x, y, r, g);
  }
  ctx.fill();
  // gold over the marks in it, batched by strength
  const buckets = new Map();
  for (let j = 0; j < golds.length; j += 4) {
    const q = Math.round(golds[j + 3] * 8) / 8;
    if (q <= 0) continue;
    if (!buckets.has(q)) buckets.set(q, []);
    buckets.get(q).push(golds[j], golds[j + 1], golds[j + 2]);
  }
  for (const [q, pts] of buckets) {
    ctx.fillStyle = css(R.gold, q);
    ctx.beginPath();
    for (let j = 0; j < pts.length; j += 3) {
      ctx.moveTo(pts[j] + pts[j + 2], pts[j + 1]);
      ctx.arc(pts[j], pts[j + 1], pts[j + 2], 0, 2 * Math.PI);
    }
    ctx.fill();
  }
}

// how lit a kind is at t: from the word that names it until the next is named
function lit(t, preset) {
  let g = 0;
  for (const [k, l] of R.lights.entries()) {
    if (!l.presets.includes(preset)) continue;
    const next = R.lights[k + 1]?.t ?? R.tKgone;
    g = Math.max(g, C.phase(t, l.t, 0.3, "out-cubic") * (1 - C.phase(t, next, 0.3)));
  }
  return g;
}

// ---------------------------------------------------------------- the scenes
export function calendar({ b, t0, tl, S, T, A, W, H, scene }) {
  const d = A.data;
  const canvasEl = makeCanvas({ tl, S, W, H, A, scene });
  const L = R.L;
  R.grid = t0 + 0.35;
  R.g0 = T.word(b.fill[0][0], b.fill[0][1]);
  R.g1 = T.wordEnd(b.fill[1][0], b.fill[1][1]);
  tl.set(canvasEl, { opacity: 1 }, R.grid);

  // the calendar's own words: each month's name and its weekdays
  const words = [];
  L.months.forEach((mo, k) => {
    const name = type(scene, MONTHS[mo.m], { fontSize: "40px", fontWeight: "400" });
    M.set(name, { x: mo.x + 2, y: mo.y, opacity: 0 });
    words.push(name);
    WEEKDAYS.forEach((w, c) => {
      const e = type(scene, w, {
        fontSize: "30px",
        fontWeight: "500",
        color: "var(--muted)",
        width: `${L.c}px`,
        textAlign: "center",
      });
      M.set(e, { x: mo.x + c * L.c, y: mo.y + L.headH, opacity: 0 });
      words.push(e);
    });
  });
  M.appear(tl, words, R.grid + 0.1, { dur: 0.5, y: 10, stagger: 0.004 });
  R.calWords = words;

  // the count, and the span of days it covers
  const box = text(scene, "counter", "", { width: "520px" });
  const num = M.el("div", { text: "0" }, box);
  Object.assign(num.style, {
    fontSize: "150px",
    fontWeight: "300",
    lineHeight: "1",
    whiteSpace: "nowrap",
    fontVariantNumeric: "tabular-nums",
    color: "var(--video-text)",
  });
  const lab = M.el("div", { text: "research outputs" }, box);
  Object.assign(lab.style, { marginTop: "14px", fontSize: "40px", fontWeight: "400" });
  const span = M.el("div", { text: dayName(dayDate(d, 0)) }, box);
  Object.assign(span.style, {
    marginTop: "10px",
    fontSize: "34px",
    fontWeight: "400",
    color: "var(--video-text-2)",
    whiteSpace: "nowrap",
    fontVariantNumeric: "tabular-nums",
  });
  M.set(box, { x: 100, y: 110, opacity: 0 });
  M.appear(tl, box, R.g0 - 0.15, { dur: 0.45 });
  const arrivals = Float64Array.from({ length: d.n }, (_, i) => arrive(d, i));
  let last = null;
  tl.draw((t) => {
    const k = t < R.g0 ? 0 : upper(arrivals, t);
    const p = M.clamp((t - R.g0) / (R.g1 - R.g0), 0, 1);
    const day = Math.min(d.days - 1, Math.floor(d.pos[0] + p * (d.pos[d.n - 1] - d.pos[0])));
    const s = `${figure(k)}|${day}`;
    if (s === last) return;
    last = s;
    num.textContent = figure(k);
    span.textContent =
      day === 0
        ? dayName(dayDate(d, 0))
        : `${dayName(dayDate(d, 0), false)} to ${dayName(dayDate(d, day))}`;
  });
  tl.to(num, { color: `rgb(${R.gold.join(" ")})` }, R.g1 - 0.05, { dur: 0.4 });
  R.counter = box;
  return [];
}

// a callout on the left: what it is, when, and how many
function callout(scene, tl, { kicker, when, count, y, at, atCount }) {
  const box = text(scene, "callout", "", { width: "500px" });
  const k = M.el("div", { text: kicker }, box);
  Object.assign(k.style, {
    fontSize: "32px",
    fontWeight: "600",
    letterSpacing: "0.08em",
    textTransform: "uppercase",
    color: "var(--video-accent-2)",
    whiteSpace: "nowrap",
  });
  const w = M.el("div", { text: when }, box);
  Object.assign(w.style, {
    marginTop: "8px",
    fontSize: "56px",
    fontWeight: "300",
    whiteSpace: "nowrap",
  });
  const n = M.el("div", {}, box);
  Object.assign(n.style, { marginTop: "10px", whiteSpace: "nowrap" });
  const big = M.el("span", { text: figure(count) }, n);
  Object.assign(big.style, {
    fontSize: "110px",
    fontWeight: "300",
    lineHeight: "1",
    color: "var(--video-accent)",
    fontVariantNumeric: "tabular-nums",
  });
  const unit = M.el("span", { text: " outputs" }, n);
  Object.assign(unit.style, { fontSize: "40px", fontWeight: "400" });
  M.set(box, { x: 100, y, opacity: 0 });
  M.set(n, { opacity: 0 });
  M.appear(tl, box, at, { dur: 0.5, y: 14 });
  M.appear(tl, n, atCount, { dur: 0.45, y: 12 });
  return box;
}

export function busiest({ b, tl, A, scene, cue }) {
  const d = A.data;
  R.tRing = cue(b.ring);
  R.dayCallout = callout(scene, tl, {
    kicker: "Busiest day",
    when: dayName(dayDate(d, d.busyDay)),
    count: d.perDay[d.busyDay],
    y: 480,
    at: R.tRing + 0.2,
    atCount: cue(b.count),
  });
  return [];
}

export function clock({ b, t0, tl, T, A, scene, cue }) {
  const d = A.data;
  const L = R.L;
  R.tFly = cue(b.fly);
  R.tLab = cue(b.labels);
  R.tGold = cue(b.gold);
  // the calendar's words and the day's callout go as the marks lift off
  M.vanish(tl, [...R.calWords, R.dayCallout], R.tFly, { dur: 0.4 });
  // the four quarter hours, outside the ticks
  const labels = [0, 6, 12, 18].map((h) => {
    const e = type(scene, hourName(h), { fontSize: "36px", fontWeight: "400" });
    const th = (-90 + h * 15) * (Math.PI / 180);
    const w = e.offsetWidth;
    const hh = e.offsetHeight;
    const x = L.ox + L.rLabel * Math.cos(th) - w / 2 + Math.cos(th) * (w / 2 - 20);
    const y = L.oy + L.rLabel * Math.sin(th) - hh / 2;
    M.set(e, { x, y, opacity: 0 });
    return e;
  });
  M.appear(tl, labels, R.tLab, { dur: 0.45, y: 10, stagger: 0.1 });
  R.hourCallout = callout(scene, tl, {
    kicker: "Busiest hour",
    when: `${hourName(d.busyHour)} to ${hourName((d.busyHour + 1) % 24)}`,
    count: d.perHour[d.busyHour],
    y: 480,
    at: R.tGold + 0.1,
    atCount: cue(b.count),
  });
  // the marks leave for the rows in the pause after the line
  R.tK = T.end(b.line) + 0.2;
  return labels;
}

export function kinds({ b, t1, tl, A, scene, cue }) {
  const d = A.data;
  const L = R.L;
  R.tKgone = t1;
  M.vanish(tl, [R.counter, R.hourCallout], R.tK, { dur: 0.4 });
  R.lights = b.light.map(([w, presets]) => ({ t: cue(w), presets }));
  const els = [];
  d.kinds.forEach((k, r) => {
    const yc = L.rowTop + (r + 0.5) * L.rowH;
    const label = type(scene, k.label, {
      fontSize: "34px",
      fontWeight: "400",
      width: `${L.labelR - 60}px`,
      textAlign: "right",
    });
    M.set(label, { x: 60, y: yc - label.offsetHeight / 2, opacity: 0 });
    const cols = Math.ceil(k.count / L.lines);
    const count = type(scene, figure(k.count), {
      fontSize: "34px",
      fontWeight: "500",
      color: "var(--video-text-2)",
      fontVariantNumeric: "tabular-nums",
    });
    M.set(count, { x: L.barX + cols * L.pitchC + 18, y: yc - count.offsetHeight / 2, opacity: 0 });
    const at = R.tK + 0.5 + r * 0.04;
    M.appear(tl, label, at, { dur: 0.4, y: 0 });
    M.appear(tl, count, at + 0.7, { dur: 0.4, y: 0 });
    // gold while the voice names it
    for (const [j, l] of R.lights.entries()) {
      if (!l.presets.includes(k.preset)) continue;
      const next = R.lights[j + 1]?.t ?? Infinity;
      const gold = `rgb(${R.gold.join(" ")})`;
      tl.to([label, count], { color: gold }, l.t, { dur: 0.3 });
      if (next < Infinity) {
        tl.to(label, { color: `rgb(${R.ink.join(" ")})` }, next, { dur: 0.3 });
        tl.to(count, { color: getComputedStyle(count).color }, next, { dur: 0.3 });
      }
    }
    els.push(label, count);
  });
  return els;
}

export function academics({ b, t0, tl, A, scene, cue }) {
  const d = A.data;
  R.tA = t0 + 0.1;
  R.tEvery = cue(b.every);
  const at = cue(b.count);
  const box = text(scene, "counter", "", { width: "560px" });
  const num = M.el("div", { text: "0.00" }, box);
  Object.assign(num.style, {
    fontSize: "180px",
    fontWeight: "300",
    lineHeight: "1",
    whiteSpace: "nowrap",
    fontVariantNumeric: "tabular-nums",
    color: "var(--video-accent)",
  });
  const lab = M.el("div", { text: "research outputs per academic FTE" }, box);
  Object.assign(lab.style, { marginTop: "18px", fontSize: "44px", fontWeight: "400", lineHeight: "1.2" });
  const sub = M.el("div", { text: `${figure(d.outputs)} outputs, ${d.academicFte} academic FTE` }, box);
  Object.assign(sub.style, {
    marginTop: "18px",
    fontSize: "34px",
    fontWeight: "400",
    color: "var(--video-text-2)",
    whiteSpace: "nowrap",
  });
  M.set(box, { x: 100, y: 0, opacity: 0 });
  M.set(box, { y: (R.L.aY + (R.L.aRows * R.L.aC) / 2) - box.offsetHeight / 2 });
  M.appear(tl, box, at, { dur: 0.5 });
  const e = M.ease("out-cubic");
  let last = null;
  tl.draw((t) => {
    const s = (d.outputsPerFte * e(M.clamp((t - at) / 1.4, 0, 1))).toFixed(2);
    if (s !== last) num.textContent = last = s;
  });
  return [R.el, box];
}
