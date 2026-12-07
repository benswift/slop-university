// Dr Bram Ntuli's h-index, earned in front of the viewer. gen.py writes
// data.json from the outputs ledger (every output of his and every citation of
// one, in time order, counted as website/src/lib/citations.ts counts them) and
// checks its end state against website/dist/facts.json. One canvas carries the
// whole of it through three beats: the race (`race`: his outputs as columns
// ranked by citations, arriving and climbing on the ledger's own dates, the h
// square growing in gold), the square picked out (`square`) and the rank axis
// widened to every output (`tally`). Each scene records its times in R; the
// canvas reads them, so a frame is a pure function of t.

import * as M from "./kit/motion/motion.js";
import * as C from "./kit/motion/canvas.js";
import { text, figure } from "./kit/beats.js";

const R = {}; // the shared canvas, panel and every scene's times
const MONTHS =
  "January February March April May June July August September October November December".split(
    " ",
  );
const TAU = 0.35; // a column's moves and growth are smoothed over this long
const TAPS = 6;

export async function load() {
  const d = await fetch("data.json").then((r) => r.json());
  const n = d.papers.length;
  const ms = (s) => Date.parse(`${s}Z`);
  const evDate = Float64Array.from(d.events, (e) => ms(e[0]));
  // after event e: every paper's citations and its rank (most cited first,
  // ties to the earlier published), -1 while unpublished
  const E = d.events.length;
  const counts = new Int16Array(E * n);
  const ranks = new Int16Array(E * n).fill(-1);
  const hs = new Int16Array(E);
  const maxc = new Int16Array(E);
  const pubs = new Int16Array(E);
  const cites = new Int16Array(E);
  const c = new Int16Array(n);
  const live = new Uint8Array(n);
  let np = 0;
  let nc = 0;
  d.events.forEach(([, kind, k], e) => {
    if (kind === 0) {
      live[k] = 1;
      np++;
    } else {
      c[k]++;
      nc++;
    }
    const order = [];
    for (let i = 0; i < n; i++) if (live[i]) order.push(i);
    order.sort((a, b) => c[b] - c[a] || a - b);
    order.forEach((i, r) => (ranks[e * n + i] = r));
    counts.set(c, e * n);
    let h = 0;
    while (h < order.length && c[order[h]] >= h + 1) h++;
    hs[e] = h;
    maxc[e] = order.length ? c[order[0]] : 0;
    pubs[e] = np;
    cites[e] = nc;
  });
  const index = Object.fromEntries(d.papers.map((p, i) => [p.id, i]));
  return { ...d, n, E, evDate, counts, ranks, hs, maxc, pubs, cites, index, built: ms(d.built) };
}

// a token as a CSS colour string the canvas takes
function colour(S, token) {
  const probe = M.el("div", { style: { color: `var(${token})` } }, S.root);
  const c = getComputedStyle(probe).color;
  probe.remove();
  return c;
}

// the last index in sorted `arr` whose value is <= v, or -1
function last(arr, v) {
  let lo = 0;
  let hi = arr.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (arr[mid] <= v) lo = mid + 1;
    else hi = mid;
  }
  return lo - 1;
}

// piecewise-linear through sorted [x, y] keys, held flat beyond the ends
function through(keys, x) {
  if (x <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [x1, y1] = keys[i];
    if (x <= x1) {
      const [x0, y0] = keys[i - 1];
      return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0 || 1);
    }
  }
  return keys.at(-1)[1];
}

function type(parent, s, style) {
  const e = text(parent, "scene-type", s, {});
  Object.assign(e.style, { whiteSpace: "nowrap", lineHeight: "1.1", ...style });
  return e;
}

const dateName = (ms) => {
  const x = new Date(ms);
  return `${x.getUTCDate()} ${MONTHS[x.getUTCMonth()]} ${x.getUTCFullYear()}`;
};
const monthName = (ms) => {
  const x = new Date(ms);
  return `${MONTHS[x.getUTCMonth()]} ${x.getUTCFullYear()}`;
};

// ------------------------------------------------------------------ the race
export function race({ b, t0, tl, S, T, A, W, H, scene, cue }) {
  const d = A.data;
  const ink = colour(S, "--rule");
  const gold = colour(S, "--video-accent");
  const muted = colour(S, "--muted");
  const hair = colour(S, "--hairline");
  const text1 = colour(S, "--video-text");

  // the plot: one citation is one rank wide and one unit tall, so the h
  // square is square; the unit shrinks as his most cited output climbs, a
  // pull-back that keeps the tallest column in frame
  const L = { x0: 180, y0: 770, ph: 680, w: 1020 };
  L.right = L.x0 + L.w;
  const span = (m) => L.ph / Math.max(12, m * 1.08);
  Object.assign(R, { d, L, t0 });

  // the race clock: video time <-> ledger time, through the spec's keys
  const at = (k) => (Array.isArray(k) ? T.word(k[0], k[1], k[2] ?? 1) : cue(k));
  const when = (v) =>
    v === "first"
      ? d.evDate[0] - 6 * 3600e3
      : v === "end"
        ? d.built
        : v in d.index
          ? d.evDate[d.events.findIndex((e) => e[1] === 0 && e[2] === d.index[v])]
          : Date.parse(`${v}Z`);
  const keys = b.clock.map(([k, v]) => [at(k), when(v)]);
  R.dateAt = (t) => through(keys, t);
  const inv = keys.map(([x, y]) => [y, x]);
  R.evT = Float64Array.from(d.evDate, (ms) => through(inv, ms));
  R.tEnd = keys.at(-1)[0];
  // the papers he talks about, each gold from its cue to the next one's
  R.lit = b.lit.map((l, i) => ({ ...l, k: d.index[l.id], from: at(l.at) }));
  R.lit.forEach((l, i) => (l.to = R.lit[i + 1]?.from ?? Infinity));

  // the unit: the tallest column in frame, and the column being talked
  // about too, both smoothed over 1.2 s so the pull-back is even
  R.uAt = (t) => {
    let m = 0;
    let r = 0;
    const lit = R.lit.find((l) => t >= l.from - 0.6 && t < l.to && (!R.litOff || t < R.litOff));
    for (let j = 0; j < 8; j++) {
      const e = last(R.evT, t - (1.2 * j) / 7);
      m += e < 0 ? 0 : d.maxc[e];
      if (e >= 0 && lit) {
        // a paper not yet out arrives at the end of the line
        const rk = d.ranks[e * d.n + lit.k];
        r += rk < 0 ? d.pubs[e] : rk;
      }
    }
    return Math.min(span(m / 8), L.w / (r / 8 + 3));
  };
  L.uF = span(d.maxc[d.E - 1]);

  // ---- the canvas: axes, columns, the h square
  const cw = L.right + 40;
  const st = (e, k) => (e < 0 ? -1 : d.ranks[e * d.n + k]);
  const field = C.canvas(
    tl,
    scene,
    (ctx, t) => {
      const axes = C.phase(t, t0 + 0.1, 0.8, "out-cubic");
      const u = R.uAt(t);
      const ux = R.ux ? R.ux(t, u) : u;
      const dim = R.dim ? R.dim(t) : 0;
      // a tick every 2, 5 or 10, each kind fading in as its spacing allows
      const tickA = (v, unit) =>
        v % 100 === 0
          ? 1
          : v % 10 === 0
            ? M.clamp((10 * unit - 60) / 40, 0, 1)
            : v % 5 === 0
              ? M.clamp((5 * unit - 90) / 40, 0, 1)
              : 0;
      const yA = (c) => (c % 10 === 0 ? 1 : tickA(c, u));
      // grid and axes
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = hair;
      for (let c = 5; c * u <= L.ph; c += 5) {
        const a = yA(c) * axes;
        if (a <= 0) continue;
        ctx.globalAlpha = a;
        const y = L.y0 - c * u;
        ctx.beginPath();
        ctx.moveTo(L.x0, y);
        ctx.lineTo(L.x0 + L.w * axes, y);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.lineWidth = 3;
      ctx.strokeStyle = ink;
      ctx.beginPath();
      ctx.moveTo(L.x0, L.y0 - (L.ph + 10) * axes);
      ctx.lineTo(L.x0, L.y0);
      ctx.lineTo(L.x0 + (L.w + 10) * axes, L.y0);
      ctx.stroke();
      // tick labels: citations up the side, rank along the foot
      const tk0 = R.ticks ? R.ticks(t) : null;
      ctx.font = '400 32px "Public Sans"';
      ctx.fillStyle = muted;
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      for (let c = 0; c * u <= L.ph + 1; c += 1) {
        const a = c === 0 ? 1 : yA(c);
        if (a <= 0) continue;
        const near = tk0 && Math.abs(c - d.final.hIndex) * u < 44 ? (tk0[1] > 0.001 ? 0 : 1) : 1;
        ctx.globalAlpha = axes * a * near * (1 - 0.6 * dim);
        ctx.fillText(String(c), L.x0 - 18, L.y0 - c * u);
      }
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      for (let r = 2; r <= 400; r += 1) {
        const x = L.x0 + r * ux;
        if (x > L.right + 4) break;
        const a = tickA(r, ux);
        if (a <= 0) continue;
        const near = tk0 && Math.abs(r - d.final.hIndex) * ux < 70 ? (tk0[0] > 0.001 ? 0 : 1) : 1;
        ctx.globalAlpha = axes * a * near * (1 - 0.6 * dim);
        ctx.fillText(String(r), x, L.y0 + 16);
      }
      // the h-index marked on both axes, in gold
      const tk = R.ticks ? R.ticks(t) : null;
      if (tk) {
        ctx.font = '500 40px "Public Sans"';
        ctx.fillStyle = gold;
        const h = d.final.hIndex;
        ctx.globalAlpha = tk[0];
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        ctx.fillText(String(h), L.x0 + h * ux, L.y0 + 12);
        ctx.globalAlpha = tk[1];
        ctx.textAlign = "right";
        ctx.textBaseline = "middle";
        ctx.fillText(String(h), L.x0 - 18, L.y0 - h * u);
      }
      ctx.globalAlpha = 1;

      // the columns, smoothed over the last TAU seconds
      const es = Array.from({ length: TAPS }, (_, j) => last(R.evT, t - (TAU * j) / (TAPS - 1)));
      const eNow = es[0];
      if (eNow < 0) return;
      const lit = R.lit.find((l) => t >= l.from && t < l.to && (!R.litOff || t < R.litOff));
      const gap = Math.min(3, ux * 0.22);
      ctx.save();
      ctx.beginPath();
      ctx.rect(L.x0 + 2, 0, L.w + 30, L.y0 - 1);
      ctx.clip();
      let litBox = null;
      for (let k = 0; k < d.n; k++) {
        let rs = 0;
        let cs = 0;
        let seen = 0;
        for (const e of es) {
          const r = st(e, k);
          if (r < 0) continue;
          rs += r;
          cs += d.counts[e * d.n + k];
          seen++;
        }
        if (!seen) continue;
        const r = rs / seen;
        const c = cs / seen;
        const x = L.x0 + r * ux + gap / 2;
        if (x > L.right + 30) continue;
        const h = Math.max(4, c * u);
        const core = d.ranks[eNow * d.n + k] < d.hs[eNow];
        ctx.globalAlpha = (seen / TAPS) * (core ? 1 : 1 - 0.78 * dim);
        const isLit = lit && lit.k === k;
        ctx.fillStyle = isLit ? gold : c < 0.5 ? muted : ink;
        ctx.fillRect(x, L.y0 - h, ux - gap, h);
        if (isLit) litBox = { x: x + (ux - gap) / 2, y: L.y0 - h };
      }
      ctx.restore();
      ctx.globalAlpha = 1;
      // the lit column's marker, a gold caret above it
      if (litBox) {
        const a = C.phase(t, lit.from, 0.3);
        ctx.globalAlpha = a;
        ctx.fillStyle = gold;
        ctx.beginPath();
        ctx.moveTo(litBox.x - 13, litBox.y - 30);
        ctx.lineTo(litBox.x + 13, litBox.y - 30);
        ctx.lineTo(litBox.x, litBox.y - 10);
        ctx.closePath();
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      // the h square, its side the h-index, smoothed like the columns
      const side = es.reduce((s, e) => s + (e < 0 ? 0 : d.hs[e]), 0) / TAPS;
      const sq = R.sqAlpha ? R.sqAlpha(t) : 1;
      if (side > 0 && sq > 0) {
        ctx.globalAlpha = sq;
        const fill = R.sqFill ? R.sqFill(t) : 0;
        if (fill > 0) {
          ctx.globalAlpha = sq * fill * 0.16;
          ctx.fillStyle = gold;
          ctx.fillRect(L.x0, L.y0 - side * u, side * ux, side * u);
          ctx.globalAlpha = sq;
        }
        ctx.lineWidth = 5;
        ctx.strokeStyle = gold;
        ctx.strokeRect(L.x0, L.y0 - side * u, side * ux, side * u);
        ctx.globalAlpha = 1;
      }
    },
    { x: 0, y: 0, w: cw, h: H },
  );
  M.set(field.el, { opacity: 0 });
  tl.set(field.el, { opacity: 1 }, t0);

  // axis titles
  const yTitle = type(scene, "Citations", { fontSize: "34px", color: "var(--muted)" });
  M.set(yTitle, { x: L.x0 - 18 - 130, y: L.y0 - L.ph - 72, opacity: 0 });
  const xTitle = type(scene, "Outputs, most cited first", {
    fontSize: "34px",
    color: "var(--muted)",
  });
  M.set(xTitle, { x: L.x0, y: L.y0 + 62, opacity: 0 });
  M.appear(tl, [yTitle, xTitle], t0 + 0.5, { dur: 0.5, y: 12 });

  // ---- the panel: the month, his h-index, outputs and citations as they stand
  const px = L.right + 110;
  const pw = W - 80 - px;
  const panel = M.layer(scene, px, 0);
  M.set(panel, { opacity: 0 });
  const month = type(panel, "", { fontSize: "40px", color: "var(--video-text-2)" });
  M.set(month, { x: 0, y: 92 });
  const rule = M.el("div", { class: "layer" }, panel);
  Object.assign(rule.style, {
    width: `${pw}px`,
    height: "2px",
    background: "var(--hairline)",
  });
  M.set(rule, { x: 0, y: 156 });
  const hLabel = type(panel, "h-index", { fontSize: "36px", color: "var(--muted)" });
  M.set(hLabel, { x: 0, y: 186 });
  const hNum = type(panel, "0", {
    fontSize: "210px",
    fontWeight: "300",
    lineHeight: "1",
    color: "var(--video-accent)",
    fontVariantNumeric: "tabular-nums",
  });
  M.set(hNum, { x: -8, y: 232 });
  const col = pw / 2;
  const mk = (label, x) => {
    const num = type(panel, "0", {
      fontSize: "84px",
      fontWeight: "300",
      lineHeight: "1",
      fontVariantNumeric: "tabular-nums",
    });
    M.set(num, { x, y: 482, transformOrigin: "0 100%" });
    const lab = type(panel, label, { fontSize: "34px", color: "var(--muted)" });
    M.set(lab, { x, y: 580 });
    return num;
  };
  const outs = mk("outputs", 0);
  const cits = mk("citations", col);
  tl.to(panel, { opacity: 1 }, t0 + 0.3, { dur: 0.5 });
  tl.draw((t) => {
    const e = last(R.evT, t);
    month.textContent = monthName(R.dateAt(t));
    hNum.textContent = String(e < 0 ? 0 : d.hs[e]);
    outs.textContent = figure(e < 0 ? 0 : d.pubs[e]);
    cits.textContent = figure(e < 0 ? 0 : d.cites[e]);
  });
  R.outs = outs;
  R.cits = cits;
  R.panel = panel;
  R.px = px;

  // the paper being talked about: its title in the panel, gold rule beside it
  const cards = R.lit.map((l) => {
    const card = M.layer(panel, 0, 0);
    const bar = M.el("div", { class: "layer" }, card);
    Object.assign(bar.style, { width: "6px", height: "128px", background: "var(--video-accent)" });
    const when = type(
      card,
      `Published ${dateName(Date.parse(`${d.papers[l.k].date}T00:00:00Z`))}`,
      {
        fontSize: "32px",
        color: "var(--muted)",
      },
    );
    M.set(when, { x: 32, y: 0 });
    const title = type(card, l.label, {
      fontSize: "46px",
      fontWeight: "400",
      whiteSpace: "normal",
      width: `${pw - 40}px`,
    });
    M.set(title, { x: 32, y: 50 });
    M.set(card, { x: 0, y: 676, opacity: 0 });
    M.appear(tl, card, l.from, { dur: 0.45, y: 18 });
    if (l.to !== Infinity) M.vanish(tl, card, l.to - 0.35, { dur: 0.3 });
    return card;
  });
  R.cards = cards;
  R.all = [field.el, yTitle, xTitle, panel];
  return [];
}

// ----------------------------------------------- the square, picked out
export function square({ b, t0, tl, T, scene, cue }) {
  const { L } = R;
  R.litOff = t0;
  M.vanish(tl, R.cards.at(-1), t0, { dur: 0.35 });
  const on = t0;
  R.dim = (t) => C.phase(t, on, 0.6, "in-out-cubic") * (1 - C.phase(t, R.undim ?? Infinity, 0.5));
  R.sqFill = (t) => C.phase(t, on + 0.2, 0.6) * (1 - C.phase(t, R.undim ?? Infinity, 0.5));
  const ya = cue(b.at);
  R.ticks = (t) => {
    const off = 1 - C.phase(t, R.undim ?? Infinity, 0.4);
    return [C.phase(t, T.start(b.line), 0.4) * off, C.phase(t, ya, 0.4) * off];
  };
  return [];
}

// ------------------------------------- every output, and the totals lit
export function tally({ b, t0, tl, cue }) {
  const { L, d } = R;
  R.undim = t0;
  const go = cue(b.at);
  R.sqAlpha = (t) => 1 - C.phase(t, t0, 0.5);
  const u1 = L.w / d.final.outputs;
  const e = M.ease("in-out-cubic");
  R.ux = (t, u) => {
    const p = e(M.clamp((t - go) / 1.6, 0, 1));
    return Math.exp(Math.log(u) + (Math.log(u1) - Math.log(u)) * p);
  };
  // the totals, lit in turn
  for (const [el, w] of [
    [R.outs, b.outputs],
    [R.cits, b.citations],
  ]) {
    const t = cue(w);
    tl.to(el, { color: "var(--video-accent)", scale: 1.12 }, t - 0.15, {
      dur: 0.45,
      ease: "out-back(1.4)",
    });
  }
  return R.all;
}
