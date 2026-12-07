// The drawn scenes of "Flagged, Not Retired, Explained" (spec.json names them).
// Every number and label on screen is the paper's
// (slop-paper-cataloguing-which-indicators-03ley4): the registry of 214, the
// score's three terms and weights, the 138 flagged and their four
// dispositions (Figure 2), the month-two uptime tile and the retirements
// either side of it, the deferred windows and the minutes' words, and the
// month-nine ablation (Figure 3). The grid, each tile's score, which tile goes
// where, the one indicator followed through and the placing of marks within a
// month are schematic, drawn from seeded noise.

import * as M from "./kit/motion/motion.js";
import * as C from "./kit/motion/canvas.js";

// ------------------------------------------------------------------ shared
const tok = (S, name) => getComputedStyle(S.root).getPropertyValue(name).trim();
const inks = (S) => ({
  ink: tok(S, "--video-text"),
  gold: tok(S, "--video-accent"),
  ground: tok(S, "--video-ground"),
});

// a line of type, hidden, at (x, y); `align` right or center anchors it at x
function label(
  parent,
  s,
  {
    x = 0,
    y = 0,
    size = 34,
    weight = 400,
    color = "var(--video-text)",
    align = "left",
    width = 900,
    wrap = false,
    lh = 1.15,
  } = {},
) {
  const d = M.el("div", { class: "layer", text: s }, parent);
  Object.assign(d.style, {
    fontSize: `${size}px`,
    fontWeight: String(weight),
    color,
    whiteSpace: wrap ? "normal" : "nowrap",
    lineHeight: String(lh),
    fontVariantNumeric: "tabular-nums",
    textAlign: align,
    width: `${width}px`,
    textWrap: wrap ? "balance" : "nowrap",
  });
  const left = align === "right" ? x - width : align === "center" ? x - width / 2 : x;
  M.set(d, { x: left, y, opacity: 0 });
  return d;
}

function svgLayer(parent, W, H) {
  const d = M.layer(parent, 0, 0);
  const s = M.svg("svg", { width: W, height: H, viewBox: `0 0 ${W} ${H}` }, d);
  Object.assign(s.style, { display: "block", overflow: "visible" });
  M.set(d, { opacity: 0 });
  return { d, s };
}

// who is speaking: their headshot and name
function speaker(scene, img, b, tl, at, { x = 60, y = 34, size = 104 } = {}) {
  if (!b.speaker) return null;
  const chip = M.layer(scene, x, y);
  const face = img(b.speaker);
  face.classList.add("headshot");
  Object.assign(face.style, {
    position: "absolute",
    left: "0px",
    top: "0px",
    width: `${size}px`,
    height: `${size}px`,
  });
  chip.appendChild(face);
  const name = M.el("div", { class: "layer", text: b.speakerName }, chip);
  Object.assign(name.style, { fontSize: "36px", fontWeight: "500", whiteSpace: "nowrap" });
  M.set(name, { x: size + 26, y: size / 2 - 23 });
  M.set(chip, { opacity: 0 });
  M.appear(tl, chip, at, { dur: 0.5, y: 12 });
  return chip;
}

// a number counting from `from` to `to` over [at, at + dur]
function counter(tl, el, from, to, at, dur) {
  const e = M.ease("out-cubic");
  el.textContent = String(from);
  tl.draw((t) => {
    el.textContent = String(Math.round(from + (to - from) * e(M.clamp((t - at) / dur, 0, 1))));
  });
}

const ph = C.phase;
const io = (p) => M.ease("in-out-cubic")(p);

// ---------------------------------------------------------------- the data
// The paper's counts: 214 in the registry, 138 ever flagged, and at month
// twelve 4 retired, 40 re-baselined, 51 retained with a justification and 43
// pending review. The not-flagged rest is drawn, never numbered.
const N = 214;
const OUTS = [
  { name: "Retired", n: 4, share: "2.9%" },
  { name: "Re-baselined", n: 40 },
  { name: "Retained, with justification", n: 51 },
  { name: "Pending review", n: 43 },
];
const FLAGGED = 138;
const NOTF = N - FLAGGED;

// the registry grid: 18 columns, 214 tiles
const COLS = 18;
const PITCH = 54;
const TILE = 44;
const GX = 100;
const GY = 170;
const tileXY = (i) => ({ x: GX + (i % COLS) * PITCH, y: GY + Math.floor(i / COLS) * PITCH });

// each tile's disposition (0-3 an outcome, 4 not flagged) and a score: flagged
// tiles score higher, so a month's top decile is always among them
const REG = (() => {
  const r = C.rng(214);
  const idx = Array.from({ length: N }, (_, i) => i);
  for (let i = N - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  const dest = new Array(N);
  let k = 0;
  [...OUTS.map((o) => o.n), NOTF].forEach((n, d) => {
    for (let c = 0; c < n; c++) dest[idx[k++]] = d;
  });
  const score = dest.map((d) => (d < 4 ? 0.4 + 0.58 * r() : 0.04 + 0.5 * r()));
  const ranked = idx.slice().sort((a, b) => score[b] - score[a]);
  const top = new Set(ranked.slice(0, 21)); // a cycle's flags, the paper's mean of 21
  let follow = ranked.slice(0, 21).find((i) => dest[i] === 1);
  if (follow == null) throw new Error("no re-baselined tile in the top decile");
  // column order: by disposition, then grid order
  const order = idx.slice().sort((a, b) => dest[a] - dest[b] || a - b);
  const slot = new Array(N);
  order.forEach((i, s) => (slot[i] = s));
  // the retired, for the last scene's holes
  return { dest, score, top, follow, slot };
})();

// ------------------------------------------------------------- the Sankey
// 2.5 px per indicator; nodes are bars, links are ribbons whose widths are counts
const K = 2.5;
const NODE = {
  reg: { x: 100, w: 36, y: 246 },
  gate: { x: 560, w: 30, y: 222 },
  comm: { x: 1000, w: 30, y: 222 },
  out: { x: 1240, w: 30, y: 180, gap: 28 },
};
const FL_H = FLAGGED * K; // 345
const NF_H = NOTF * K;
const GATE_NF_Y = NODE.gate.y + FL_H + 48;
const outTops = (() => {
  let y = NODE.out.y;
  return OUTS.map((o) => {
    const top = y;
    y += o.n * K + NODE.out.gap;
    return top;
  });
})();
const TERM_Y = outTops[3] + OUTS[3].n * K + 56; // the not-flagged terminal
const commTops = (() => {
  let y = NODE.comm.y;
  return OUTS.map((o) => {
    const top = y;
    y += o.n * K;
    return top;
  });
})();

// a ribbon from (x0, a0..b0) to (x1, a1..b1), clipped at x <= front
function ribbon(ctx, x0, a0, b0, x1, a1, b1, front) {
  if (front <= x0) return;
  const xm = (x0 + x1) / 2;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x0 - 1, 0, front - x0 + 1, 2000);
  ctx.clip();
  ctx.beginPath();
  ctx.moveTo(x0, a0);
  ctx.bezierCurveTo(xm, a0, xm, a1, x1, a1);
  ctx.lineTo(x1, b1);
  ctx.bezierCurveTo(xm, b1, xm, b0, x0, b0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// a point along the same curve as a ribbon's centreline
function curve(x0, y0, x1, y1, p) {
  const xm = (x0 + x1) / 2;
  const u = 1 - p;
  const bx = u * u * u * x0 + 3 * u * u * p * xm + 3 * u * p * p * xm + p * p * p * x1;
  const by = u * u * u * y0 + 3 * u * u * p * y0 + 3 * u * p * p * y1 + p * p * p * y1;
  return { x: bx, y: by };
}

// ---------------------------------------------------------------- registry
// 214 tiles fill the grid on the count; on Sabel's line the scorer's three
// terms light on their words, every tile takes its score, and the top decile
// lights gold
export function registry({ b, t0, t1, tl, T, S, W, H, scene, img }) {
  const L1 = b.line;
  const L2 = b.line + 1;
  const ink = inks(S);
  const tFill = T.start(L1) + 0.1;
  const tCount = T.word(L1, "fourteen") + 0.3; // the count lands on its word
  const tScore = T.word(L2, "scores");
  const tTop = T.word(L2, "stale") + 0.15;
  const appearAt = Array.from({ length: N }, (_, i) => {
    const row = Math.floor(i / COLS);
    const col = i % COLS;
    return tFill + (tCount - tFill - 0.35) * ((row + col) / (COLS + 12)) + 0.08 * M.hash(i);
  });
  const scoreAt = Array.from(
    { length: N },
    (_, i) => tScore + 0.9 * ((i % COLS) / COLS) + 0.1 * M.hash(i + 7),
  );

  const cv = C.canvas(
    tl,
    scene,
    (ctx, t) => {
      if (t < t0 - 0.1 || t > t1 + 0.6) return;
      for (let i = 0; i < N; i++) {
        const a = ph(t, appearAt[i], 0.3, "out-cubic");
        if (a <= 0) continue;
        const { x, y } = tileXY(i);
        const s = ph(t, scoreAt[i], 0.5, "in-out-cubic");
        const alpha = 0.5 + (0.1 + 0.8 * REG.score[i] - 0.5) * s;
        ctx.globalAlpha = a * alpha;
        ctx.fillStyle = ink.ink;
        ctx.fillRect(x, y, TILE, TILE);
        if (REG.top.has(i)) {
          const g = ph(t, tTop + 0.03 * (i % 7), 0.4, "out-cubic");
          if (g > 0) {
            ctx.globalAlpha = g;
            ctx.fillStyle = ink.ground;
            ctx.fillRect(x, y, TILE, TILE);
            ctx.fillStyle = ink.gold;
            ctx.fillRect(x, y, TILE, TILE);
          }
        }
      }
      ctx.globalAlpha = 1;
    },
    { x: 0, y: 0, w: W, h: H },
  );
  // the grid stands centred until the scorer's panel needs the right half
  const SHIFT = (W - (COLS * PITCH - (PITCH - TILE))) / 2 - GX;
  const tSlide = T.start(L2) - 0.7;
  M.set(cv.el, { x: SHIFT });
  tl.to(cv.el, { x: 0 }, tSlide, { dur: 0.9, ease: "in-out-cubic" });
  M.set(cv.el, { opacity: 0 });
  tl.set(cv.el, { opacity: 1 }, t0);

  // the count: 214 active indicators
  const head = M.layer(scene, GX + SHIFT, 44);
  Object.assign(head.style, {
    display: "flex",
    alignItems: "baseline",
    gap: "20px",
    whiteSpace: "nowrap",
  });
  const num = M.el("span", {}, head);
  Object.assign(num.style, {
    fontSize: "84px",
    fontWeight: "300",
    fontVariantNumeric: "tabular-nums",
  });
  const what = M.el("span", { text: "active indicators" }, head);
  Object.assign(what.style, { fontSize: "38px", fontWeight: "400" });
  M.set(head, { opacity: 0 });
  M.appear(tl, head, tFill - 0.1, { dur: 0.4, y: 12 });
  counter(tl, num, 0, N, tFill, tCount - tFill);
  // and none of them formally retired
  const none = M.layer(scene, GX + SHIFT, 44);
  Object.assign(none.style, {
    display: "flex",
    alignItems: "baseline",
    justifyContent: "flex-end",
    gap: "20px",
    whiteSpace: "nowrap",
    width: `${COLS * PITCH - (PITCH - TILE)}px`,
  });
  const zero = M.el("span", { text: "0" }, none);
  Object.assign(zero.style, { fontSize: "84px", fontWeight: "300", fontVariantNumeric: "tabular-nums" });
  const zl = M.el("span", { text: "formally retired" }, none);
  Object.assign(zl.style, { fontSize: "38px", fontWeight: "400" });
  M.set(none, { opacity: 0 });
  M.appear(tl, none, T.word(L1, "retired") - 0.1, { dur: 0.4, y: 12 });
  tl.to(none, { x: GX }, tSlide, { dur: 0.9, ease: "in-out-cubic" });
  tl.to(head, { x: GX }, tSlide, { dur: 0.9, ease: "in-out-cubic" });

  // the scorer's panel, on Sabel's line
  const PX = 1200;
  const chip = speaker(scene, img, b, tl, T.start(L2) - 0.1, { x: PX, y: 40 });
  const title = label(scene, "Sunset scorer", { x: PX, y: 186, size: 52, weight: 300 });
  M.appear(tl, title, T.word(L2, "sunset"), { dur: 0.5 });
  // twelve monthly cycles
  const months = Array.from({ length: 12 }, (_, m) => {
    const sq = M.layer(scene, PX + m * 40, 268);
    Object.assign(sq.style, { width: "28px", height: "28px", background: "var(--video-text)" });
    M.set(sq, { opacity: 0 });
    return sq;
  });
  tl.to(months, { opacity: 0.85 }, T.word(L2, "twelve"), { dur: 0.25, stagger: 0.05 });

  const terms = [
    ["Query frequency", 0.4, "rarely"],
    ["Redundancy", 0.35, "redundant"],
    ["Staleness", 0.25, "stale"],
  ];
  const rows = terms.flatMap(([name, wgt, word], k) => {
    const y = 342 + k * 112;
    const at = T.word(L2, word);
    const l = label(scene, name, { x: PX, y, size: 40 });
    const bar = M.layer(scene, PX, y + 56);
    Object.assign(bar.style, {
      width: `${wgt * 1100}px`,
      height: "18px",
      background: "var(--video-text)",
      transformOrigin: "0 50%",
    });
    M.set(bar, { opacity: 0, scaleX: 0 });
    const v = label(scene, wgt.toFixed(2).replace(/0$/, ""), {
      x: PX + wgt * 1100 + 20,
      y: y + 44,
      size: 40,
      weight: 500,
    });
    M.appear(tl, l, at - 0.15, { dur: 0.4, y: 10 });
    tl.set(bar, { opacity: 1 }, at);
    tl.to(bar, { scaleX: 1 }, at, { dur: 0.5, ease: "out-cubic" });
    M.appear(tl, v, at + 0.35, { dur: 0.35, y: 0 });
    return [l, bar, v];
  });

  const sw = M.layer(scene, PX, 700);
  Object.assign(sw.style, { width: "40px", height: "40px", background: "var(--video-accent)" });
  M.set(sw, { opacity: 0 });
  const topL = label(scene, "Top decile: flagged", {
    x: PX + 62,
    y: 698,
    size: 40,
    color: "var(--video-accent)",
  });
  M.appear(tl, [sw, topL], tTop, { dur: 0.4, y: 8 });

  return [cv.el, head, none, chip, title, ...months, ...rows, sw, topL].filter(Boolean);
}

// -------------------------------------------------------------------- path
// The procedure as a flow, and one indicator sent down it, then all of them.
// The grid of the last scene stands at the cut, collapses into the registry
// bar, and one gold tile walks the gates; then the ribbons pour, each band on
// its word, and the thin one that ends at "Retired" is gold.
export function path({ b, t0, t1, tl, T, S, W, H, scene, img }) {
  const L3 = b.line;
  const L4 = b.line + 1;
  const L5 = b.line + 2;
  const ink = inks(S);
  const tShow = t0 - 0.45; // the match cut: up under the last scene as it fades
  const tOne = T.word(L3, "one");
  const tCol = tOne + 0.35; // the collapse
  const tSkel = tCol + 0.6;
  const tClear = T.word(L3, "clears");
  const tComm = T.word(L3, "committee");
  const tRedef = T.word(L3, "redefines");
  const tReset = T.word(L3, "resets");
  const tPour = T.word(L4, "flagged");
  const tOut = [
    T.word(L4, "Four"),
    T.word(L4, "Forty"),
    T.word(L4, "Fifty-one"),
    T.word(L4, "Forty-three"),
  ];
  const tDim = T.start(L5);
  const tRare = T.word(L5, "rarest");

  const R = NODE.reg;
  const G = NODE.gate;
  const Cm = NODE.comm;
  const O = NODE.out;
  const regH = N * K;
  const fi = REG.follow;
  const fSlot = REG.slot[fi];
  const fInRebased = fSlot - OUTS[0].n; // its place among the re-baselined
  // the followed indicator's height on each node
  const fy = {
    reg: R.y + (fSlot + 0.5) * K,
    gate: G.y + (fSlot + 0.5) * K,
    comm: Cm.y + (fSlot + 0.5) * K,
    out: outTops[1] + (fInRebased + 0.5) * K,
  };
  const fx = {
    reg: R.x + R.w / 2,
    gate: G.x + G.w / 2,
    comm: Cm.x + Cm.w / 2,
    out: O.x + O.w / 2,
  };
  const legs = [
    { a: "reg", z: "gate", t: tClear, d: 0.75 },
    { a: "gate", z: "comm", t: tComm - 0.6, d: 0.6 },
    { a: "comm", z: "out", t: tRedef, d: 0.75 },
  ];
  const dotAt = (t) => {
    let p = { x: fx.reg, y: fy.reg };
    for (const g of legs) {
      if (t >= g.t) {
        const q = io(M.clamp((t - g.t) / g.d, 0, 1));
        p = curve(fx[g.a], fy[g.a], fx[g.z], fy[g.z], q);
      }
    }
    return p;
  };

  const collapseAt = Array.from({ length: N }, (_, i) => tCol + 0.55 * M.hash(i + 31));
  const colDone = tCol + 0.55 + 0.75;
  const pourDur = 0.9;
  // when each ribbon starts pouring
  const tR = {
    regF: tPour,
    regN: tPour + 0.1,
    gateF: tPour + 0.75,
    gateN: tPour + 0.85,
    out: tOut,
  };

  const cv = C.canvas(
    tl,
    scene,
    (ctx, t) => {
      if (t < tShow - 0.1 || t > t1 + 1.0) return;
      const dim = 1 - 0.55 * ph(t, tDim, 0.6, "in-out-cubic");
      // ---- the grid, then its collapse into the registry bar
      if (t < colDone) {
        for (let i = 0; i < N; i++) {
          const g = tileXY(i);
          const isF = i === fi;
          const p = ph(t, collapseAt[i], 0.75, "in-out-cubic");
          const shade = 0.1 + 0.8 * REG.score[i];
          let gold = REG.top.has(i) ? 1 : 0;
          if (gold && !isF) gold = 1 - ph(t, tOne, 0.4);
          if (isF) {
            if (p >= 1) continue; // it is the dot now
            const x = M.lerp(g.x + TILE / 2, fx.reg, p);
            const y = M.lerp(g.y + TILE / 2, fy.reg, p);
            const s = M.lerp(TILE, 24, p);
            ctx.globalAlpha = 1;
            ctx.fillStyle = ink.gold;
            ctx.beginPath();
            ctx.roundRect(x - s / 2, y - s / 2, s, s, (s / 2) * p);
            ctx.fill();
            continue;
          }
          const x = M.lerp(g.x, R.x, p);
          const y = M.lerp(g.y, R.y + REG.slot[i] * K, p);
          const w = M.lerp(TILE, R.w, p);
          const h = M.lerp(TILE, K, p);
          ctx.globalAlpha = M.lerp(shade, 0.9, p);
          ctx.fillStyle = ink.ink;
          ctx.fillRect(x, y, w, h);
          if (gold > 0 && p < 1) {
            ctx.globalAlpha = gold * (1 - p);
            ctx.fillStyle = ink.ground;
            ctx.fillRect(x, y, w, h);
            ctx.fillStyle = ink.gold;
            ctx.fillRect(x, y, w, h);
          }
        }
      } else {
        ctx.globalAlpha = 0.9;
        ctx.fillStyle = ink.ink;
        ctx.fillRect(R.x, R.y, R.w, regH);
      }

      // ---- the nodes, outlined until their ribbon arrives
      const sk = ph(t, tSkel, 0.5);
      const node = (x, y, w, h, filled, lit, gold = false, d = 1) => {
        if (filled > 0) {
          ctx.globalAlpha = filled * d * 0.9;
          ctx.fillStyle = gold ? ink.gold : ink.ink;
          ctx.fillRect(x, y, w, h);
        }
        if (sk > 0 && filled < 1) {
          ctx.globalAlpha = sk * (1 - filled) * (lit > 0 ? 1 : 0.4);
          ctx.strokeStyle = lit > 0 ? ink.gold : ink.ink;
          ctx.lineWidth = lit > 0 ? 4 : 2;
          ctx.strokeRect(x + 1, y + 1, w - 2, Math.max(2, h - 2));
        }
      };
      const lit = (a, z) => (t >= a && t < z ? 1 : 0);
      const arrive = (k) => legs[k].t + legs[k].d;
      // the gate: flagged part and not-flagged part
      node(G.x, G.y, G.w, FL_H, ph(t, tR.regF + pourDur - 0.1, 0.3), lit(arrive(0), tPour));
      node(G.x, GATE_NF_Y, G.w, NF_H, ph(t, tR.regN + pourDur - 0.1, 0.3), 0);
      node(Cm.x, Cm.y, Cm.w, FL_H, ph(t, tR.gateF + pourDur - 0.1, 0.3), lit(arrive(1), tPour));
      OUTS.forEach((o, k) => {
        const f = ph(t, tR.out[k] + pourDur - 0.1, 0.3);
        node(
          O.x,
          outTops[k],
          O.w,
          o.n * K,
          f,
          k === 1 ? lit(arrive(2), tPour) : 0,
          k === 0,
          k === 0 ? 1 : dim,
        );
      });
      node(O.x, TERM_Y, O.w, NF_H, ph(t, tR.gateN + 1.3 - 0.1, 0.3), 0, false, dim);

      // ---- the ribbons
      const pour = (t0r, x0, x1, dur = pourDur) => M.lerp(x0, x1, ph(t, t0r, dur, "in-out-quad"));
      ctx.fillStyle = ink.ink;
      ctx.globalAlpha = 0.17;
      const rx = R.x + R.w;
      ribbon(ctx, rx, R.y, R.y + FL_H, G.x, G.y, G.y + FL_H, pour(tR.regF, rx, G.x));
      ribbon(
        ctx,
        rx,
        R.y + FL_H,
        R.y + regH,
        G.x,
        GATE_NF_Y,
        GATE_NF_Y + NF_H,
        pour(tR.regN, rx, G.x),
      );
      const gx = G.x + G.w;
      ribbon(ctx, gx, G.y, G.y + FL_H, Cm.x, Cm.y, Cm.y + FL_H, pour(tR.gateF, gx, Cm.x));
      ctx.globalAlpha = 0.17 * dim;
      ribbon(
        ctx,
        gx,
        GATE_NF_Y,
        GATE_NF_Y + NF_H,
        O.x,
        TERM_Y,
        TERM_Y + NF_H,
        pour(tR.gateN, gx, O.x, 1.3),
      );
      const cx = Cm.x + Cm.w;
      OUTS.forEach((o, k) => {
        const gold = k === 0;
        ctx.globalAlpha = gold ? 1 : 0.17 * dim;
        ctx.fillStyle = gold ? ink.gold : ink.ink;
        ribbon(
          ctx,
          cx,
          commTops[k],
          commTops[k] + o.n * K,
          O.x,
          outTops[k],
          outTops[k] + o.n * K,
          pour(tR.out[k], cx, O.x),
        );
      });

      // ---- the one indicator, as a gold dot, until its band arrives
      if (ph(t, collapseAt[fi], 0.75) >= 1) {
        const gone = ph(t, tR.out[1] + pourDur - 0.2, 0.4);
        if (gone < 1) {
          const p = dotAt(t);
          ctx.globalAlpha = 1 - gone;
          ctx.fillStyle = ink.gold;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 12, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    },
    { x: 0, y: 0, w: W, h: H },
  );
  M.set(cv.el, { opacity: 0 });
  tl.set(cv.el, { opacity: 1 }, tShow);

  // ---- the labels: the procedure's own terms
  const els = [cv.el];
  const hdr = (s, x, align) =>
    label(scene, s, { x, y: 120, size: 40, weight: 500, align, width: 420 });
  const hReg = hdr("Registry", R.x, "left");
  const nReg = label(scene, "214", { x: R.x, y: 172, size: 44, weight: 300 });
  const hGate = hdr("Sunset scorer", G.x + G.w / 2, "center");
  const sGate = label(scene, "top-decile threshold", {
    x: G.x + G.w / 2,
    y: 170,
    size: 34,
    color: "var(--muted)",
    align: "center",
    width: 420,
  });
  const hComm = hdr("Review committee", Cm.x + Cm.w / 2, "center");
  M.appear(tl, [hReg, nReg, hGate, sGate, hComm], tSkel, { dur: 0.45, y: 10, stagger: 0.08 });
  els.push(hReg, nReg, hGate, sGate, hComm);

  // the gate's two exits
  const midF = G.y + FL_H / 2;
  const fl = label(scene, "Flagged", {
    x: (G.x + G.w + Cm.x) / 2,
    y: midF - 52,
    size: 40,
    align: "center",
    width: 360,
  });
  const flN = label(scene, "138", {
    x: (G.x + G.w + Cm.x) / 2,
    y: midF + 2,
    size: 64,
    weight: 300,
    align: "center",
    width: 360,
  });
  const nf = label(scene, "Not flagged", {
    x: 900,
    y: (GATE_NF_Y + TERM_Y + NF_H) / 2 - 22,
    size: 38,
    align: "center",
    width: 420,
    color: "var(--muted)",
  });
  M.set(fl, { opacity: 0 });
  tl.to(fl, { opacity: 0.5 }, tSkel + 0.2, { dur: 0.4 });
  tl.to(fl, { opacity: 1 }, legs[0].t + legs[0].d - 0.1, { dur: 0.3 });
  tl.to(nf, { opacity: 1 }, tSkel + 0.3, { dur: 0.4 });
  M.appear(tl, flN, T.word(L4, "thirty-eight"), { dur: 0.4, y: 10 });
  els.push(fl, flN, nf);

  // the four dispositions: name from the start, count on its word
  OUTS.forEach((o, k) => {
    const cy = outTops[k] + (o.n * K) / 2;
    const gold = k === 0;
    const n = label(scene, String(o.n), {
      x: O.x + O.w + 84,
      y: cy - 27,
      size: 48,
      weight: 400,
      align: "right",
      width: 100,
      color: gold ? "var(--video-accent)" : "var(--video-text)",
    });
    const name = label(scene, o.name, { x: O.x + O.w + 106, y: cy - 21, size: 36, width: 520 });
    M.set(name, { opacity: 0 });
    tl.to(name, { opacity: 0.45 }, tSkel + 0.15 + 0.08 * k, { dur: 0.4 });
    const on = tR.out[k];
    if (k === 1) tl.to(name, { opacity: 1 }, legs[2].t + legs[2].d - 0.1, { dur: 0.3 });
    tl.to(name, { opacity: 1 }, on, { dur: 0.3 });
    M.appear(tl, n, on + 0.15, { dur: 0.4, y: 0, scale: 0.9 });
    els.push(n, name);
    if (gold) {
      const gname = label(scene, o.name, {
        x: O.x + O.w + 106,
        y: cy - 21,
        size: 36,
        width: 520,
        color: "var(--video-accent)",
      });
      tl.to(gname, { opacity: 1 }, on + 0.3, { dur: 0.4 });
      tl.to(name, { opacity: 0 }, on + 0.3, { dur: 0.4 });
      const share = label(scene, o.share, {
        x: O.x + O.w + 270,
        y: cy - 30,
        size: 52,
        weight: 400,
        color: "var(--video-accent)",
      });
      M.appear(tl, share, tRare, { dur: 0.45, y: 0, scale: 0.9 });
      els.push(gname, share);
    } else {
      tl.to([n, name], { opacity: 0.4 }, tDim, { dur: 0.6 });
    }
  });
  tl.to(nf, { opacity: 0.4 }, tDim, { dur: 0.6 });

  // the staleness clock, reset on its word
  const clock = M.layer(scene, fx.out - 128, fy.out - 34);
  const cs = M.svg("svg", { width: 68, height: 68, viewBox: "0 0 68 68" }, clock);
  cs.style.display = "block";
  M.svg("circle", { cx: 34, cy: 34, r: 30, fill: "none", stroke: ink.ink, "stroke-width": 3 }, cs);
  const hand = M.el("div", {}, clock);
  Object.assign(hand.style, {
    position: "absolute",
    left: "32px",
    top: "10px",
    width: "4px",
    height: "24px",
    background: "var(--video-text)",
    transformOrigin: "50% 100%",
  });
  M.set(hand, { rotation: 250 });
  M.set(clock, { opacity: 0 });
  M.appear(tl, clock, legs[2].t + legs[2].d, { dur: 0.4, y: 0 });
  tl.to(hand, { rotation: 360 }, tReset, { dur: 0.7, ease: "in-out-cubic" });
  M.vanish(tl, clock, tPour, { dur: 0.4 });
  els.push(clock);

  const chip = speaker(scene, img, b, tl, T.start(L5) - 0.1, { x: 60, y: 14, size: 92 });
  if (chip) els.push(chip);
  // held a little past the engine's clear, so it crossfades into the next scene
  M.vanish(tl, els, t1 + 0.3, { dur: 0.45 });
  return [];
}

// ------------------------------------------------------------------ uptime
// Twelve months in a strip: the scorer's uptime tile joins the dashboard in
// month two; three retirements sit before it and one in month eleven; after
// it, the deferred windows and the minutes' own words
export function uptime({ b, t0, t1, tl, T, S, W, H, scene }) {
  const L = b.line;
  const AX0 = 470;
  const MW = 112;
  const mx = (m) => AX0 + (m - 1) * MW; // month m's left edge
  const AXY = 712;
  const tTwo = T.word(L, "two");
  const tUp = T.word(L, "uptime");
  const tThree = T.word(L, "Three");
  const tFour = T.word(L, "four");
  const tBefore = T.word(L, "before");
  const tAfter = T.word(L, "After");
  const tDef = T.word(L, "deferred");
  const els = [];

  // lanes and the month axis
  const lanes = [
    ["Living Dashboard", 150],
    ["Retirements", 300],
    ["Committee minutes", 452],
  ].map(([s, y]) => label(scene, s, { x: 60, y, size: 36, weight: 500 }));
  M.appear(tl, lanes, t0 + 0.1, { dur: 0.45, y: 10, stagger: 0.1 });
  els.push(...lanes);

  const ax = svgLayer(scene, W, H);
  const axis = M.svg(
    "path",
    {
      d: `M${mx(1)} ${AXY} H${mx(13)}`,
      stroke: "var(--video-text)",
      "stroke-width": 2,
      fill: "none",
    },
    ax.s,
  );
  const ticks = Array.from({ length: 13 }, (_, m) =>
    M.svg(
      "path",
      {
        d: `M${mx(m + 1)} ${AXY} v14`,
        stroke: "var(--video-text)",
        "stroke-width": 2,
        fill: "none",
      },
      ax.s,
    ),
  );
  const seps = [250, 400].map((y) =>
    M.svg(
      "path",
      { d: `M60 ${y} H${mx(13)}`, stroke: "var(--hairline)", "stroke-width": 2, fill: "none" },
      ax.s,
    ),
  );
  tl.set(ax.d, { opacity: 1 }, t0);
  M.prepDraw([axis, ...seps]);
  M.drawOn(tl, [axis, ...seps], t0 + 0.1, 0.8, 0.1);
  M.set(ticks, { opacity: 0 });
  tl.to(ticks, { opacity: 1 }, t0 + 0.4, { dur: 0.2, stagger: 0.03 });
  els.push(ax.d);
  const nums = Array.from({ length: 12 }, (_, m) =>
    label(scene, String(m + 1), {
      x: mx(m + 1) + MW / 2,
      y: AXY + 22,
      size: 34,
      align: "center",
      width: 80,
    }),
  );
  tl.to(nums, { opacity: 1 }, t0 + 0.4, { dur: 0.25, stagger: 0.03 });
  const axT = label(scene, "Month of deployment", {
    x: (mx(1) + mx(13)) / 2,
    y: AXY + 76,
    size: 34,
    color: "var(--muted)",
    align: "center",
  });
  tl.to(axT, { opacity: 1 }, t0 + 0.7, { dur: 0.4 });
  els.push(...nums, axT);

  // the uptime tile, from month two to the end
  const bandX = mx(2) + MW / 2;
  const band = M.layer(scene, bandX, 138);
  Object.assign(band.style, {
    width: `${mx(13) - bandX}px`,
    height: "70px",
    background: "var(--video-accent)",
    transformOrigin: "0 50%",
  });
  M.set(band, { opacity: 0, scaleX: 0 });
  tl.set(band, { opacity: 1 }, tTwo);
  tl.to(band, { scaleX: 1 }, tTwo, { dur: 1.3, ease: "in-out-cubic" });
  const bandL = label(scene, "Scorer uptime", {
    x: bandX + 26,
    y: 150,
    size: 40,
    weight: 500,
    color: "var(--video-ground)",
  });
  M.appear(tl, bandL, tUp, { dur: 0.4, y: 0 });
  els.push(band, bandL);

  // the retirements: three before the tile, the fourth in month eleven
  const sq = (x) => {
    const d = M.layer(scene, x - 20, 300);
    Object.assign(d.style, { width: "40px", height: "40px", background: "var(--video-text)" });
    M.set(d, { opacity: 0 });
    return d;
  };
  const early = [mx(1) + 24, mx(1) + 76, mx(2) + 14].map(sq);
  M.appear(tl, early, tThree, { dur: 0.35, y: -16, stagger: 0.15 });
  const late = sq(mx(11) + MW / 2);
  M.appear(tl, late, tFour, { dur: 0.35, y: -16 });
  const lateL = label(scene, "scheduled infrastructure window", {
    x: mx(13),
    y: 352,
    size: 30,
    color: "var(--muted)",
    align: "right",
  });
  tl.to(lateL, { opacity: 1 }, tFour + 0.3, { dur: 0.4 });
  els.push(...early, late, lateL);

  // the line the tile drew: everything left of it came before
  const rule = M.svg(
    "path",
    {
      d: `M${bandX} 128 V${AXY}`,
      stroke: "var(--video-accent)",
      "stroke-width": 3,
      "stroke-dasharray": "10 8",
      fill: "none",
    },
    ax.s,
  );
  M.set(rule, { opacity: 0 });
  tl.to(rule, { opacity: 1 }, tBefore, { dur: 0.4 });
  // and the three before it light up, then settle
  const lift = M.layer(scene, mx(1) - 6, 286);
  Object.assign(lift.style, {
    width: `${bandX - mx(1)}px`,
    height: "68px",
    border: "3px solid var(--video-accent)",
  });
  M.set(lift, { opacity: 0 });
  tl.to(lift, { opacity: 1 }, tBefore, { dur: 0.35 });
  els.push(lift);

  // from month three: the deferred windows, in the minutes' words
  const bx0 = mx(3) + 8;
  const bx1 = mx(13) - 8;
  const br = M.svg(
    "path",
    {
      d: `M${bx0} 470 v-18 H${bx1} v18`,
      stroke: "var(--video-text)",
      "stroke-width": 2,
      fill: "none",
    },
    ax.s,
  );
  M.prepDraw([br]);
  M.drawOn(tl, [br], tAfter, 0.7, 0);
  const brL = label(scene, "from month 3", { x: bx0, y: 400, size: 30, color: "var(--muted)" });
  tl.to(brL, { opacity: 1 }, tAfter + 0.2, { dur: 0.35 });
  const cardW = 500;
  const cards = [0, 1].map((k) => {
    const c = M.layer(scene, bx0 + 30 + k * (cardW + 54), 488);
    Object.assign(c.style, {
      width: `${cardW}px`,
      padding: "12px 20px",
      border: "2px solid var(--video-text)",
      fontSize: "32px",
      lineHeight: "1.2",
      whiteSpace: "nowrap",
    });
    c.textContent = "Maintenance window deferred";
    M.set(c, { opacity: 0 });
    return c;
  });
  M.appear(tl, cards, tDef, { dur: 0.4, y: 12, stagger: 0.25 });
  els.push(brL, ...cards);

  // the minutes' words, each lit as it is said
  const q = M.layer(scene, bx0 + 40, 580);
  Object.assign(q.style, {
    width: `${bx1 - bx0 - 40}px`,
    fontSize: "38px",
    fontWeight: "300",
    lineHeight: "1.25",
    color: "var(--video-text)",
  });
  const said = T.line(L).words;
  const words = "“pending confirmation the change would not affect uptime reporting”".split(" ");
  const k0 = said.findIndex((w) => w.w.toLowerCase().startsWith("pending"));
  const spans = words.map((w, i) => {
    const s = M.el("span", { text: `${w} ` }, q);
    M.set(s, { opacity: 0.15 });
    tl.to(s, { opacity: 1 }, said[k0 + i].start, { dur: 0.3, ease: "out-cubic" });
    return s;
  });
  M.set(q, { opacity: 0 });
  tl.to(q, { opacity: 1 }, said[k0].start - 0.3, { dur: 0.3 });
  els.push(q);
  void spans;
  return els;
}

// --------------------------------------------------------------- threshold
// The month-nine ablation as a control: a cursor drags the threshold from
// decile:90 to decile:80; flags per cycle grow from 21 to 39 on their words,
// and retirements per cycle hold at 2, in gold
export function threshold({ b, t0, t1, tl, T, S, W, H, scene, img }) {
  const L = b.line;
  const ink = inks(S);
  const tStrict = T.word(L, "stricter");
  const tDoubled = T.word(L, "doubled");
  const t21 = T.word(L, "twenty-one");
  const t39 = T.word(L, "thirty-nine");
  const tStayed = T.word(L, "stayed");
  const els = [];

  const chip = speaker(scene, img, b, tl, t0 + 0.1);
  els.push(chip);
  const kick = label(scene, "One-cycle ablation, month 9", {
    x: 100,
    y: 218,
    size: 34,
    weight: 600,
    color: "var(--video-accent-2)",
  });
  M.appear(tl, kick, t0 + 0.3, { dur: 0.4, y: 10 });
  els.push(kick);

  // the panel
  const PX = 100;
  const PY = 290;
  const PW = 740;
  const PH = 520;
  const panel = M.layer(scene, PX, PY);
  Object.assign(panel.style, {
    width: `${PW}px`,
    height: `${PH}px`,
    border: "2px solid var(--video-text)",
  });
  M.set(panel, { opacity: 0 });
  M.appear(tl, panel, t0 + 0.35, { dur: 0.45, y: 12 });
  const pl = label(panel, "--threshold", { x: 40, y: 34, size: 36, color: "var(--muted)" });
  const val90 = label(panel, "decile:90", { x: 40, y: 86, size: 64, weight: 300 });
  const val80 = label(panel, "decile:80", {
    x: 40,
    y: 86,
    size: 64,
    weight: 300,
    color: "var(--video-accent)",
  });
  tl.to([pl, val90], { opacity: 1 }, t0 + 0.5, { dur: 0.3 });
  const TX0 = 100;
  const TX1 = 640;
  const TY = 340;
  const track = M.layer(panel, TX0, TY - 3);
  Object.assign(track.style, {
    width: `${TX1 - TX0}px`,
    height: "6px",
    background: "var(--video-text)",
  });
  const ends = [
    ["decile:80", TX0],
    ["decile:90", TX1],
  ].map(([s, x]) =>
    label(panel, s, {
      x,
      y: TY + 40,
      size: 34,
      color: "var(--muted)",
      align: "center",
      width: 220,
    }),
  );
  tl.to(ends, { opacity: 1 }, t0 + 0.5, { dur: 0.3 });
  const knob = M.layer(panel, TX1 - 26, TY - 26);
  Object.assign(knob.style, {
    width: "52px",
    height: "52px",
    borderRadius: "50%",
    background: "var(--video-ground)",
    border: "4px solid var(--video-text)",
    boxSizing: "border-box",
  });
  M.set(knob, { opacity: 0 });
  tl.to(knob, { opacity: 1 }, t0 + 0.5, { dur: 0.3 });

  // the cursor: in, press, drag, release
  const cur = M.layer(scene, 0, 0);
  const cs = M.svg("svg", { width: 44, height: 62, viewBox: "0 0 44 62" }, cur);
  cs.style.display = "block";
  M.svg(
    "path",
    {
      d: "M2 2 L2 50 L14 39 L23 59 L32 55 L23 36 L40 36 Z",
      fill: ink.ink,
      stroke: ink.ground,
      "stroke-width": 3,
      "stroke-linejoin": "round",
    },
    cs,
  );
  const kx = (x) => PX + x - 4; // the cursor's tip on the knob's centre
  const ky = PY + TY - 2;
  M.set(cur, { x: 980, y: 820, opacity: 0, transformOrigin: "0 0" });
  const tIn = tStrict - 0.95;
  tl.to(cur, { opacity: 1 }, tIn, { dur: 0.25 });
  tl.to(cur, { x: kx(TX1), y: ky }, tIn, { dur: 0.8, ease: "in-out-cubic" });
  const tPress = tStrict;
  tl.to(cur, { scale: 0.88 }, tPress, { dur: 0.12 });
  tl.to(knob, { scale: 1.15 }, tPress, { dur: 0.12 });
  const tDrag = tPress + 0.15;
  const dragDur = 1.1;
  tl.to(cur, { x: kx(TX0) }, tDrag, { dur: dragDur, ease: "in-out-cubic" });
  tl.to(knob, { x: TX0 - 26 }, tDrag, { dur: dragDur, ease: "in-out-cubic" });
  tl.to(knob, { scale: 1 }, tDrag + dragDur, { dur: 0.12 });
  tl.to(cur, { scale: 1 }, tDrag + dragDur, { dur: 0.12 });
  tl.to(val90, { opacity: 0 }, tDrag + dragDur * 0.6, { dur: 0.15 });
  tl.to(val80, { opacity: 1 }, tDrag + dragDur * 0.6, { dur: 0.15 });
  tl.to(cur, { x: kx(TX0) + 120, y: ky + 150, opacity: 0 }, tDrag + dragDur + 0.5, { dur: 0.6 });
  els.push(panel, cur);

  // the display: mean count per monthly cycle
  const DX = 980;
  const U = 18; // px per indicator
  const dT = label(scene, "Mean count per monthly cycle", {
    x: DX,
    y: 218,
    size: 34,
    color: "var(--muted)",
  });
  M.appear(tl, dT, t0 + 0.5, { dur: 0.4, y: 10 });
  const fL = label(scene, "Flags per cycle", { x: DX, y: 300, size: 40 });
  const rL = label(scene, "Retirements per cycle", { x: DX, y: 560, size: 40 });
  M.appear(tl, [fL, rL], t0 + 0.6, { dur: 0.4, y: 10, stagger: 0.15 });
  const bar = (y, v, color) => {
    const d = M.layer(scene, DX, y);
    Object.assign(d.style, {
      width: `${v * U}px`,
      height: "96px",
      background: color,
      transformOrigin: "0 50%",
    });
    M.set(d, { opacity: 0 });
    return d;
  };
  const f21 = bar(360, 21, "var(--video-text)");
  const f39 = bar(360, 39, "var(--video-text)");
  M.set(f39, { scaleX: 21 / 39 });
  tl.to(f21, { opacity: 1 }, t0 + 0.8, { dur: 0.4 });
  // the grown bar takes over from the standard one, which stays as an outline
  tl.set(f39, { opacity: 1 }, tDoubled);
  tl.to(f39, { scaleX: 1 }, tDoubled, { dur: 0.9, ease: "in-out-cubic" });
  const ghost = M.layer(scene, DX, 360);
  Object.assign(ghost.style, {
    width: `${21 * U}px`,
    height: "96px",
    border: "3px dashed var(--video-ground)",
    boxSizing: "border-box",
  });
  M.set(ghost, { opacity: 0 });
  tl.to(ghost, { opacity: 1 }, tDoubled + 0.9, { dur: 0.3 });
  const n21 = label(scene, "21", {
    x: DX + 21 * U - 18,
    y: 383,
    size: 46,
    weight: 500,
    color: "var(--video-ground)",
    align: "right",
    width: 120,
  });
  const n39 = label(scene, "39", { x: DX + 39 * U + 22, y: 372, size: 64, weight: 300 });
  tl.to(n21, { opacity: 1 }, t21 - 0.05, { dur: 0.3 });
  M.appear(tl, n39, t39 - 0.05, { dur: 0.35, y: 0, scale: 0.85 });
  // the standard value, shown first at the bar's end
  const n21a = label(scene, "21", { x: DX + 21 * U + 22, y: 372, size: 64, weight: 300 });
  tl.to(n21a, { opacity: 1 }, t0 + 1.0, { dur: 0.3 });
  tl.to(n21a, { opacity: 0 }, tDoubled - 0.1, { dur: 0.2 });

  const r2 = bar(620, 2, "var(--video-text)");
  const r2g = bar(620, 2, "var(--video-accent)");
  tl.to(r2, { opacity: 1 }, t0 + 0.8, { dur: 0.4 });
  const n2 = label(scene, "2", { x: DX + 2 * U + 22, y: 632, size: 64, weight: 300 });
  const n2g = label(scene, "2", {
    x: DX + 2 * U + 22,
    y: 632,
    size: 64,
    weight: 400,
    color: "var(--video-accent)",
  });
  tl.to(n2, { opacity: 1 }, t0 + 1.0, { dur: 0.3 });
  tl.to([r2g, n2g], { opacity: 1 }, tStayed, { dur: 0.4 });
  tl.to(n2, { opacity: 0 }, tStayed, { dur: 0.4 });
  const both = label(scene, "vs. 2 in the preceding cycle", {
    x: DX + 2 * U + 74,
    y: 652,
    size: 34,
    color: "var(--video-accent-2)",
  });
  tl.to(both, { opacity: 1 }, tStayed + 0.35, { dur: 0.4 });
  const fisher = label(scene, "Fisher’s exact test, p = 0.61", {
    x: DX,
    y: 790,
    size: 34,
    color: "var(--muted)",
  });
  tl.to(fisher, { opacity: 1 }, tStayed + 0.7, { dur: 0.4 });
  els.push(dT, fL, rL, f21, f39, ghost, n21, n39, n21a, r2, r2g, n2, n2g, both, fisher);
  return els;
}

// ----------------------------------------------------------------- onemore
// The registry again: the 138 flagged darken, the four retired leave holes,
// and one more tile drops in, the scorer's own uptime, in gold
export function onemore({ b, t0, t1, tl, T, S, W, H, scene, img }) {
  const L = b.line;
  const ink = inks(S);
  const tJob = T.word(L, "did");
  const tGone = T.word(L, "job") + 0.2;
  const tGain = T.word(L, "gained");
  const tLand = tGain + 0.55;
  const NEW = N; // its slot: the next in the last row
  const nx = tileXY(NEW);

  const cv = C.canvas(
    tl,
    scene,
    (ctx, t) => {
      if (t < t0 - 0.1 || t > t1 + 0.6) return;
      for (let i = 0; i < N; i++) {
        const { x, y } = tileXY(i);
        const d = REG.dest[i];
        const dark = d < 4 ? ph(t, tJob + 0.5 * M.hash(i + 5), 0.4) : 0;
        const gone = d === 0 ? ph(t, tGone + 0.12 * M.hash(i), 0.5) : 0;
        ctx.globalAlpha = (0.32 + 0.6 * dark) * (1 - gone);
        ctx.fillStyle = ink.ink;
        ctx.fillRect(x, y, TILE, TILE);
        if (gone > 0) {
          ctx.globalAlpha = 0.5 * gone;
          ctx.strokeStyle = ink.ink;
          ctx.lineWidth = 2;
          ctx.setLineDash([6, 5]);
          ctx.strokeRect(x + 1, y + 1, TILE - 2, TILE - 2);
          ctx.setLineDash([]);
        }
      }
      // the new tile, dropping in
      const p = ph(t, tGain, 0.55, "out-cubic");
      if (p > 0) {
        ctx.globalAlpha = Math.min(1, p * 3);
        ctx.fillStyle = ink.gold;
        ctx.fillRect(nx.x, M.lerp(nx.y - 220, nx.y, p), TILE, TILE);
      }
      ctx.globalAlpha = 1;
    },
    { x: 0, y: 0, w: W, h: H },
  );
  M.set(cv.el, { opacity: 0 });
  M.appear(tl, cv.el, t0, { dur: 0.5, y: 0 });

  const head = label(scene, "Indicator Commons", { x: GX, y: 66, size: 52, weight: 300 });
  M.appear(tl, head, t0 + 0.1, { dur: 0.4, y: 10 });
  const chip = speaker(scene, img, b, tl, t0 + 0.1, { x: 1200, y: 40 });

  // the leader and the tile's name
  const lead = M.layer(scene, nx.x + TILE + 16, nx.y + TILE / 2 - 1);
  Object.assign(lead.style, {
    width: "150px",
    height: "3px",
    background: "var(--video-accent)",
    transformOrigin: "0 50%",
  });
  M.set(lead, { opacity: 0, scaleX: 0 });
  tl.set(lead, { opacity: 1 }, tLand);
  tl.to(lead, { scaleX: 1 }, tLand, { dur: 0.4, ease: "out-cubic" });
  const name = label(scene, "Scorer uptime", {
    x: nx.x + TILE + 186,
    y: nx.y - 8,
    size: 52,
    weight: 400,
    color: "var(--video-accent)",
  });
  M.appear(tl, name, tLand + 0.25, { dur: 0.4, y: 0 });

  // a key to the grid's two inks and its holes
  const key = [
    ["Flagged", 0.92, false],
    ["Retired", 0, true],
  ].flatMap(([s, a, hole], k) => {
    const y = 300 + k * 72;
    const sw = M.layer(scene, 1200, y);
    Object.assign(sw.style, {
      width: `${TILE}px`,
      height: `${TILE}px`,
      boxSizing: "border-box",
      ...(hole
        ? { border: "2px dashed var(--muted)" }
        : { background: "var(--video-text)", opacity: String(a) }),
    });
    M.set(sw, { opacity: 0 });
    const l = label(scene, s, { x: 1266, y: y + 2, size: 38 });
    const at = hole ? tGone : tJob + 0.2;
    tl.to(sw, { opacity: hole ? 1 : a }, at, { dur: 0.4 });
    tl.to(l, { opacity: 1 }, at, { dur: 0.4 });
    return [sw, l];
  });
  return [cv.el, head, chip, lead, name, ...key].filter(Boolean);
}
