// The University's citation record, drawn from data.json (data.py writes it
// from the outputs entries and checks it against facts.json). One canvas runs
// through four scenes: the graph growing in publication order (`network`), its
// most-cited outputs lit (`topcited`), the most-cited eighty flown down into
// ranked bars with the h square (`hindex`), and every output ranked, with the
// rule at ten citations (`tenplus`). Each scene records its times in R; the
// canvas reads them all, so a frame is a pure function of t.

import * as M from "./kit/motion/motion.js";
import * as C from "./kit/motion/canvas.js";
import { text, figure } from "./kit/beats.js";

const R = {}; // the shared canvas and every scene's times, filled at build
const MONTHS =
  "January February March April May June July August September October November December".split(
    " ",
  );
const DAY = 86400;

export async function load() {
  const d = await fetch("data.json").then((r) => r.json());
  const n = d.x.length;
  const edges = Int32Array.from(d.edges);
  const m = edges.length / 2;
  // edges come sorted by citing output, and outputs by arrival: the edges
  // that have arrived once k outputs have are the first before[k]
  const before = new Int32Array(n + 1);
  for (let e = 0; e < m; e++) before[edges[2 * e] + 1]++;
  for (let k = 0; k < n; k++) before[k + 1] += before[k];
  // each output's citers' arrivals, in order, for its count at any moment
  const inStart = new Int32Array(n + 1);
  for (let e = 0; e < m; e++) inStart[edges[2 * e + 1] + 1]++;
  for (let k = 0; k < n; k++) inStart[k + 1] += inStart[k];
  const fill = inStart.slice(0, n);
  const inA = new Float32Array(m);
  for (let e = 0; e < m; e++) inA[fill[edges[2 * e + 1]]++] = d.a[edges[2 * e]];
  // the ranking the h-index reads: most cited first, earliest first on a tie
  const ranked = [...Array(n).keys()].sort((p, q) => d.c[q] - d.c[p] || p - q);
  return { ...d, n, m, edges, before, inStart, inA, ranked, a: Float32Array.from(d.a) };
}

// the first index in sorted `arr` (from lo to hi) whose value exceeds v
function upper(arr, v, lo = 0, hi = arr.length) {
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (arr[mid] <= v) lo = mid + 1;
    else hi = mid;
  }
  return lo;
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
const mix = (p, q, u) => p.map((v, i) => Math.round(v + (q[i] - v) * u));

const date = (d, at) => {
  const x = new Date((at + 10 * 3600) * 1000); // the University keeps Canberra's calendar
  return `${x.getUTCDate()} ${MONTHS[x.getUTCMonth()]} ${x.getUTCFullYear()}`;
};

// ---------------------------------------------------------------- the canvas
function makeCanvas({ tl, S, W, H, A, scene }) {
  const d = A.data;
  R.ink = rgb(S, "--video-text");
  R.gold = rgb(S, "--video-accent");
  R.bronze = rgb(S, "--video-accent-2");
  R.ground = rgb(S, "--video-ground");
  // the graph's resting placement: one scale, centred under the counters
  R.hx = d.aspect >= 1 ? 1 : d.aspect;
  R.hy = d.aspect >= 1 ? 1 / d.aspect : 1;
  R.s = Math.min((W - 300) / 2 / R.hx, 300 / R.hy);
  R.cx = W / 2;
  R.cy = 535;
  // the bar chart: equal units on both axes, so the h square is square
  R.u = 15;
  R.X0 = 170;
  R.BASE = 812;
  R.bars = 80;
  R.chartW = R.bars * R.u;
  for (const k of [
    "g0",
    "g1",
    "tCite",
    "tRing",
    "tc",
    "tc1",
    "th",
    "tSqA",
    "tSqB",
    "t5",
    "tGold",
    "tRule",
  ])
    R[k] ??= Infinity;
  const c = C.canvas(tl, scene, (ctx, t) => draw(ctx, t, d), { x: 0, y: 0, w: W, h: H });
  M.set(c.el, { opacity: 0 });
  R.el = c.el;
  return c.el;
}

// where output i sits on screen at t: its place in the graph, under the
// camera that pushes in on the most-cited
function camera(t) {
  const u = C.phase(t, R.tc, 1.1, "in-out-cubic");
  const z = Math.exp(Math.log(R.zoom ?? 1) * u);
  const fx = M.lerp(R.cx, R.fx ?? R.cx, u);
  const fy = M.lerp(R.cy, R.fy ?? R.cy, u);
  const tx = M.lerp(R.cx, R.tx ?? R.cx, u);
  const ty = M.lerp(R.cy, R.ty ?? R.cy, u);
  return { z, fx, fy, tx, ty };
}
const place = (d, i, cam) => [
  cam.tx + (R.cx + d.x[i] * R.s - cam.fx) * cam.z,
  cam.ty + (R.cy + d.y[i] * R.s - cam.fy) * cam.z,
];

const GROW_EDGE = 0.35; // an edge draws back to what it cites in this long
const FRESH = 0.6; // an arriving output is gold this long

function draw(ctx, t, d) {
  if (t < R.g0) return;
  const span = R.g1 - R.g0;
  const p = (t - R.g0) / span; // how much of the record has arrived
  const k = upper(d.a, p); // outputs arrived
  const arrive = (i) => R.g0 + d.a[i] * span;
  const cam = camera(t);
  const zw = 1 / Math.sqrt(cam.z); // marks thicken less than the zoom
  // the graph's ink: dims while the most-cited are lit, gone once the bars come
  const dim = 1 - 0.72 * C.phase(t, R.tc + 0.2, 0.8, "in-out-cubic");
  const graph = 1 - C.phase(t, R.th, 0.7, "in-cubic");
  const top = new Set(d.top.map((x) => x.i));
  const flying = new Set(d.ranked.slice(0, R.bars));

  if (graph > 0) {
    // ---- citations: one hairline each, batched so overlaps still add ink
    const ne = d.before[k];
    ctx.lineWidth = 0.7 * Math.max(zw, 0.75);
    ctx.lineCap = "round";
    ctx.strokeStyle = css(R.ink, 0.06 * dim * graph);
    const fresh = [];
    for (let e0 = 0; e0 < ne; e0 += 24) {
      ctx.beginPath();
      for (let e = e0; e < Math.min(ne, e0 + 24); e++) {
        const s = d.edges[2 * e];
        const q = (t - arrive(s)) / GROW_EDGE;
        if (q < 1) {
          fresh.push(e, q);
          continue;
        }
        const [x1, y1] = place(d, s, cam);
        const [x2, y2] = place(d, d.edges[2 * e + 1], cam);
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
      }
      ctx.stroke();
    }
    // the ones still drawing back, in gold
    ctx.strokeStyle = css(R.gold, 0.55 * graph);
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    for (let j = 0; j < fresh.length; j += 2) {
      const e = fresh[j];
      const q = M.ease("out-cubic")(fresh[j + 1]);
      const [x1, y1] = place(d, d.edges[2 * e], cam);
      const [x2, y2] = place(d, d.edges[2 * e + 1], cam);
      ctx.moveTo(x1, y1);
      ctx.lineTo(M.lerp(x1, x2, q), M.lerp(y1, y2, q));
    }
    ctx.stroke();

    // ---- outputs: a point each, its area growing with its citations so far
    const lit = C.phase(t, R.tc + 0.3, 0.8, "out-cubic");
    ctx.fillStyle = css(R.ink, 0.72 * dim * graph);
    ctx.beginPath();
    const golds = [];
    for (let i = 0; i < k; i++) {
      if (flying.has(i) && t >= R.th) continue;
      const cites =
        p >= 1 ? d.c[i] : upper(d.inA, p, d.inStart[i], d.inStart[i + 1]) - d.inStart[i];
      const r = (0.7 + 0.4 * Math.sqrt(cites)) * Math.max(zw * 1.4, 1);
      const [x, y] = place(d, i, cam);
      const age = (t - arrive(i)) / FRESH;
      if (top.has(i) && lit > 0) {
        golds.push([x, y, r * (1 + 1.4 * lit), lit]);
        continue;
      }
      if (age < 1) golds.push([x, y, r * (1 + 1.5 * (1 - age)), 1 - age]);
      ctx.moveTo(x + r, y);
      ctx.arc(x, y, r, 0, 2 * Math.PI);
    }
    ctx.fill();
    for (const [x, y, r, a] of golds) {
      ctx.fillStyle = css(R.gold, a * graph);
      ctx.beginPath();
      ctx.arc(x, y, r, 0, 2 * Math.PI);
      ctx.fill();
    }

    // ---- the ring that closes round the whole record
    const ring = C.phase(t, R.tRing, 1.0, "in-out-cubic");
    const ringOut = 1 - C.phase(t, R.tc, 0.5);
    if (ring > 0 && ringOut > 0) {
      ctx.strokeStyle = css(R.gold, ringOut);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(
        R.cx,
        R.cy,
        R.hx * R.s + 30,
        R.hy * R.s + 30,
        0,
        -Math.PI / 2,
        -Math.PI / 2 + 2 * Math.PI * ring,
      );
      ctx.stroke();
    }

    // ---- leaders from the most-cited to their titles
    for (const [n, L] of (R.leaders ?? []).entries()) {
      const a = C.phase(t, L.at, 0.5, "out-cubic") * (1 - C.phase(t, R.tc1, 0.4));
      if (a <= 0) continue;
      const [x, y] = place(d, d.top[n].i, cam);
      ctx.strokeStyle = css(R.ink, 0.55 * a);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(L.x, L.y);
      ctx.lineTo(M.lerp(L.x, x, a), M.lerp(L.y, y, a));
      ctx.stroke();
    }
  }

  if (t < R.th) return;

  // ---------------------------------------------------------------- the bars
  // horizontal unit: 15 px per output, pulled back to every output for tenplus
  const pull = C.phase(t, R.t5 + 0.05, 1.4, "in-out-cubic");
  const all = d.n;
  const uxEnd = R.chartW / all;
  const ux = Math.exp(M.lerp(Math.log(R.u), Math.log(uxEnd), pull));
  // until the pull-back starts, only the eighty that flew down
  const shown = pull > 0 ? Math.min(all, Math.ceil(R.chartW / ux) + 1) : R.bars;
  const gap = M.clamp((ux - 1.5) / 6, 0, 1) * 0.3;
  const rise = (r) => M.ease("out-cubic")(C.phase(t, R.th + 1.0 + r * 0.004, 0.7));
  const gold = C.phase(t, R.tGold, 0.6, "out-cubic");

  // the axis
  const axis = C.phase(t, R.th + 0.9, 0.5);
  ctx.strokeStyle = css(R.ink, 0.85 * axis);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(R.X0 - 10, R.BASE + 0.75);
  ctx.lineTo(R.X0 + R.chartW + 10, R.BASE + 0.75);
  ctx.stroke();

  ctx.fillStyle = css(R.ink, 0.82);
  ctx.beginPath();
  const flyGold = [];
  for (let r = 0; r < shown; r++) {
    const i = d.ranked[r];
    const c = d.c[i];
    const bx = R.X0 + r * ux + (ux * gap) / 2;
    const bw = ux * (1 - gap);
    if (r < R.bars) {
      const f = C.phase(t, R.th + 0.1 + r * 0.006, 0.9, "in-out-cubic");
      if (f < 1) {
        // still flying down from the graph, as a point
        const [x0, y0] = place(d, i, camera(R.th));
        const x = M.lerp(x0, bx + bw / 2, f);
        const y = M.lerp(y0, R.BASE - 3, f);
        const rr = M.lerp(0.9 + 0.42 * Math.sqrt(c), bw / 2, f);
        if (r < d.top.length) flyGold.push([x, y, rr, 1 - f]);
        ctx.moveTo(x + rr, y);
        ctx.arc(x, y, rr, 0, 2 * Math.PI);
        continue;
      }
    }
    const h = c * R.u * (r < R.bars ? rise(r) : 1);
    const hh = Math.max(h, r < R.bars ? bw * 0.5 : 0);
    if (hh > 0) ctx.rect(bx, R.BASE - hh, bw, hh);
  }
  ctx.fill();
  // the gold of the most-cited, fading as they land
  for (const [x, y, rr, a] of flyGold) {
    ctx.fillStyle = css(R.gold, a);
    ctx.beginPath();
    ctx.arc(x, y, rr, 0, 2 * Math.PI);
    ctx.fill();
  }
  // gold over the outputs cited ten times or more
  if (gold > 0) {
    ctx.fillStyle = css(R.gold, gold);
    ctx.beginPath();
    for (let r = 0; r < Math.min(d.i10Index, shown); r++) {
      const c = d.c[d.ranked[r]];
      const bx = R.X0 + r * ux + (ux * gap) / 2;
      ctx.rect(bx, R.BASE - c * R.u, ux * (1 - gap), c * R.u);
    }
    ctx.fill();
  }

  // the h square: along the bottom, then up, across and down, the bars it
  // holds turning gold as it rises
  const sqA = C.phase(t, R.tSqA, 0.7, "in-out-cubic");
  const sqB = C.phase(t, R.tSqB, 0.9, "in-out-cubic");
  const sqOut = 1 - C.phase(t, R.t5, 0.4);
  if (sqB > 0 && sqOut > 0) {
    const fillH = d.hIndex * R.u * Math.min(1, sqB * 3);
    ctx.fillStyle = css(R.gold, 0.9 * sqOut);
    ctx.beginPath();
    for (let r = 0; r < d.hIndex; r++) {
      const bx = R.X0 + r * ux + (ux * gap) / 2;
      ctx.rect(bx, R.BASE - fillH, ux * (1 - gap), fillH);
    }
    ctx.fill();
  }
  if (sqA > 0 && sqOut > 0) {
    const s = d.hIndex * R.u;
    ctx.strokeStyle = css(R.gold, sqOut);
    ctx.lineWidth = 4;
    ctx.lineJoin = "miter";
    ctx.beginPath();
    ctx.moveTo(R.X0, R.BASE);
    ctx.lineTo(R.X0 + s * sqA, R.BASE);
    if (sqB > 0) {
      // up the left side, across the top, down the right: 3s of perimeter
      const run = sqB * 3 * s;
      ctx.moveTo(R.X0, R.BASE);
      ctx.lineTo(R.X0, R.BASE - Math.min(run, s));
      if (run > s) ctx.lineTo(R.X0 + Math.min(run - s, s), R.BASE - s);
      if (run > 2 * s) ctx.lineTo(R.X0 + s, R.BASE - s + (run - 2 * s));
    }
    ctx.stroke();
  }

  // the rule at ten citations
  const rule = C.phase(t, R.tRule, 0.7, "in-out-cubic");
  if (rule > 0) {
    ctx.strokeStyle = css(R.bronze, 1);
    ctx.lineWidth = 3;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.moveTo(R.X0, R.BASE - 10 * R.u);
    ctx.lineTo(R.X0 + R.chartW * rule, R.BASE - 10 * R.u);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

// ---------------------------------------------------------------- the scenes
// a counter: a number over its label, the number counting with `value(t)`
function counter(scene, tl, { x, y, size, label, value, fmt, align = "left", w = 520 }) {
  const box = text(scene, "counter", "", { width: `${w}px`, textAlign: align });
  const num = M.el("div", { text: fmt(0) }, box);
  Object.assign(num.style, {
    fontSize: `${size}px`,
    fontWeight: "300",
    lineHeight: "1",
    whiteSpace: "nowrap",
    fontVariantNumeric: "tabular-nums",
    color: "var(--video-text)",
  });
  const lab = M.el("div", { text: label }, box);
  Object.assign(lab.style, {
    marginTop: "12px",
    fontSize: "32px",
    fontWeight: "400",
    color: "var(--video-text-2)",
    whiteSpace: "nowrap",
  });
  M.set(box, { x, y, opacity: 0 });
  let last = null;
  tl.draw((t) => {
    const s = fmt(value(t));
    if (s !== last) num.textContent = last = s;
  });
  return { box, num };
}

export function network({ b, t0, t1, tl, S, T, A, W, H, scene, cue }) {
  const d = A.data;
  const canvasEl = makeCanvas({ tl, S, W, H, A, scene });
  R.g0 = cue(b.grow[0]);
  R.g1 = T.wordEnd(b.grow[1][0], b.grow[1][1]);
  R.tCite = cue(b.cite);
  R.tRing = cue(b.ring);
  tl.to(canvasEl, { opacity: 1 }, t0, { dur: 0.4 });

  const p = (t) => M.clamp((t - R.g0) / (R.g1 - R.g0), 0, 1);
  const k = (t) => (t < R.g0 ? 0 : upper(d.a, p(t)));
  const when = counter(scene, tl, {
    x: 110,
    y: 36,
    size: 64,
    label: "published",
    fmt: (v) => date(d, v),
    value: (t) => d.firstAt + p(t) * (d.lastAt - d.firstAt),
  });
  const outs = counter(scene, tl, {
    x: 860,
    y: 36,
    size: 64,
    label: "research outputs",
    fmt: (v) => figure(v),
    value: (t) => k(t),
  });
  const cites = counter(scene, tl, {
    x: 1270,
    y: 36,
    size: 64,
    label: "citations",
    fmt: (v) => figure(v),
    value: (t) => (t < R.g0 ? 0 : d.before[k(t)]),
  });
  const boxes = [when.box, outs.box, cites.box];
  M.appear(tl, boxes, t0 + 0.2, { dur: 0.5, stagger: 0.12 });
  const gold = `rgb(${R.gold.join(" ")})`;
  tl.to(outs.num, { color: gold }, R.g1 - 0.1, { dur: 0.4 });
  tl.to(cites.num, { color: gold }, R.tCite, { dur: 0.4 });
  return boxes;
}

export function topcited({ b, t0, t1, tl, S, A, W, scene }) {
  const d = A.data;
  R.tc = t0;
  R.tc1 = t1;
  // push in on the most-cited: their centre to the right half of the frame
  const pts = d.top.map(({ i }) => [R.cx + d.x[i] * R.s, R.cy + d.y[i] * R.s]);
  const xs = pts.map((q) => q[0]);
  const ys = pts.map((q) => q[1]);
  R.fx = (Math.min(...xs) + Math.max(...xs)) / 2;
  R.fy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const spread = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
  R.zoom = M.clamp(420 / spread, 1.4, 3.2);
  R.tx = 1380;
  R.ty = 440;
  // the titles down the left, ordered by where their points sit
  const order = d.top.map((_, n) => n).sort((p, q) => pts[p][1] - pts[q][1]);
  const rowH = 128;
  const y0 = 440 - (rowH * d.top.length) / 2;
  R.leaders = [];
  const els = order.map((n, row) => {
    const it = d.top[n];
    const box = text(scene, "toplabel", "", { width: "780px" });
    const title = M.el("div", { text: it.title }, box);
    Object.assign(title.style, {
      fontSize: "40px",
      fontWeight: "400",
      lineHeight: "1.15",
      whiteSpace: "nowrap",
    });
    const count = M.el("div", { text: `${figure(it.citations)} citations` }, box);
    Object.assign(count.style, {
      marginTop: "6px",
      fontSize: "32px",
      fontWeight: "500",
      color: "var(--video-accent-2)",
      fontVariantNumeric: "tabular-nums",
    });
    const y = y0 + row * rowH;
    M.set(box, { x: 110, y, opacity: 0 });
    const at = t0 + 1.0 + row * 0.22;
    M.appear(tl, box, at, { dur: 0.45, y: 16 });
    R.leaders[n] = { x: 110 + title.offsetWidth + 28, y: y + 26, at: at + 0.15 };
    return box;
  });
  return els;
}

export function hindex({ b, t0, tl, T, A, scene, cue }) {
  const d = A.data;
  R.th = t0;
  R.tSqA = cue(b.square[0]);
  R.tSqB = cue(b.square[1]);
  const at = cue(b.count);
  const n = counter(scene, tl, {
    x: 1440,
    y: 250,
    size: 150,
    label: "h-index",
    w: 420,
    align: "center",
    fmt: (v) => figure(v),
    value: (t) => d.hIndex * M.ease("out-cubic")(M.clamp((t - at) / 1.2, 0, 1)),
  });
  n.num.style.color = "var(--video-accent)";
  M.appear(tl, n.box, at, { dur: 0.5 });
  // the axes' own words, which tenplus keeps
  const yCap = text(scene, "axislabel", "citations", {});
  const xCap = text(scene, "axislabel", "outputs, most cited first", {});
  for (const c of [yCap, xCap])
    Object.assign(c.style, {
      fontSize: "30px",
      color: "var(--video-text-2)",
      whiteSpace: "nowrap",
    });
  M.set(yCap, { x: R.X0, y: R.BASE - 42 * R.u - 62, opacity: 0 });
  M.set(xCap, { x: R.X0 + R.chartW - xCap.offsetWidth, y: R.BASE + 14, opacity: 0 });
  M.appear(tl, [yCap, xCap], t0 + 1.2, { dur: 0.5 });
  R.axisCaps = [yCap, xCap];
  // the square's two sides, numbered
  const tick = (s) => {
    const e = text(scene, "axislabel", s, {});
    Object.assign(e.style, { fontSize: "32px", fontWeight: "500", color: "var(--video-accent-2)" });
    return e;
  };
  const side = tick(String(d.hIndex));
  const up = tick(String(d.hIndex));
  M.set(side, { x: R.X0 + d.hIndex * R.u - side.offsetWidth / 2, y: R.BASE + 14, opacity: 0 });
  M.set(up, { x: R.X0 - up.offsetWidth - 16, y: R.BASE - d.hIndex * R.u - 20, opacity: 0 });
  M.appear(tl, side, R.tSqA + 0.5, { dur: 0.4, y: 10 });
  M.appear(tl, up, R.tSqB + 0.3, { dur: 0.4, y: 10 });
  return [n.box, side, up];
}

export function tenplus({ b, t0, tl, A, scene, cue }) {
  const d = A.data;
  R.t5 = t0;
  R.tGold = cue(b.gold);
  R.tRule = cue(b.rule);
  const n = counter(scene, tl, {
    x: 1440,
    y: 250,
    size: 150,
    label: "i10-index",
    w: 420,
    align: "center",
    fmt: (v) => figure(v),
    value: (t) => d.i10Index * M.ease("out-cubic")(M.clamp((t - R.tGold) / 1.2, 0, 1)),
  });
  n.num.style.color = "var(--video-accent)";
  M.appear(tl, n.box, R.tGold, { dur: 0.5 });
  const ten = text(scene, "axislabel", "10 citations", {});
  Object.assign(ten.style, {
    fontSize: "32px",
    fontWeight: "500",
    color: "var(--video-accent-2)",
    whiteSpace: "nowrap",
  });
  M.set(ten, { x: R.X0 + R.chartW - ten.offsetWidth, y: R.BASE - 10 * R.u - 52, opacity: 0 });
  M.appear(tl, ten, R.tRule + 0.5, { dur: 0.4, y: 10 });
  return [R.el, n.box, ten, ...(R.axisCaps ?? [])];
}
