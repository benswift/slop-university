// The School of Continuous Improvement's own ledger, drawn: its outputs
// arriving day by day (timeline), the citations among and into them drawing
// themselves as a network that its four most-cited papers step out of
// (network), and its h-index set out the way it is defined (hindex).
// data.json is written by make-data.py beside this file; every count shown is
// facts.json's (make-data.py checks the ledger agrees with it).

import * as M from "./kit/motion/motion.js";
import * as C from "./kit/motion/canvas.js";
import { text, figure } from "./kit/beats.js";

export async function load() {
  const D = await fetch("data.json").then((r) => r.json());
  const n = D.outputs.length;
  // per output: citations received, for the node size at full count
  const total = new Uint16Array(n);
  for (const [, t] of D.cites) total[t]++;
  // the citers outside the school: when their first citation arrives
  const firstCite = new Int32Array(D.citers.length).fill(-1);
  D.cites.forEach(([s], k) => {
    if (s < 0 && firstCite[-1 - s] < 0) firstCite[-1 - s] = k;
  });
  const perDay = new Map();
  for (const [d] of D.outputs) perDay.set(d, (perDay.get(d) ?? 0) + 1);
  return { ...D, total, firstCite, perDay };
}

// the stage's inks, never hex values
const inks = (S) => {
  const cs = getComputedStyle(S.root);
  const v = (k) => cs.getPropertyValue(k).trim();
  return {
    text: v("--video-text"),
    accent: v("--video-accent"),
    rule: v("--rule"),
    muted: v("--muted"),
    hairline: v("--hairline"),
    ground: v("--video-ground"),
  };
};

// One canvas carries the outputs from the timeline into the network: the
// timeline scene makes it and the network scene fills in its half of the
// timing, so the marks never leave the screen at the cut.
const shared = { canvas: null, net: null };

const style = (el, s) => Object.assign(el.style, s);

// a big count with its label, centred, in the stat type
function counter(scene, W, y, label) {
  const box = text(scene, "stat", "", { width: `${W}px` });
  const num = M.el("div", { class: "stat-num", text: "0" }, box);
  M.el("div", { class: "stat-label", text: label }, box);
  M.set(box, { x: 0, y, opacity: 0 });
  return { box, num };
}

// ---------------------------------------------------------------- timeline
export function timeline({ b, t0, tl, S, A, P, W, H, scene, cue }) {
  const D = A.data;
  const ink = inks(S);
  const x0 = P ? 70 : 160;
  const x1 = W - x0;
  const cell = (x1 - x0) / D.days;
  const mark = cell * 0.78;
  const axisY = P ? Math.round(H * 0.72) : Math.round(H * 0.8);
  const tAxis = cue(b.at);
  const tA = tAxis + 0.25;
  const tB = cue(b.until) + 0.45;
  const DROP = 0.3;
  const n = D.outputs.length;

  // when each output lands: the sweep crosses its day, a busy day's stack in order
  const land = D.outputs.map(
    ([d, s]) => tA + ((tB - tA) * (d + (s + 0.5) / D.perDay.get(d))) / D.days,
  );
  const home = D.outputs.map(([d, s]) => [
    x0 + d * cell + (cell - mark) / 2,
    axisY - (s + 1) * cell + (cell - mark) / 2,
  ]);

  // the count above, and the school's name over it
  const head = text(scene, "kicker", "School of Continuous Improvement", {
    width: `${W}px`,
    textAlign: "center",
  });
  M.set(head, { x: 0, y: P ? 250 : 60, opacity: 0 });
  const count = counter(scene, W, P ? 320 : 120, "research outputs");
  M.appear(tl, [head, count.box], tAxis, { dur: 0.5 });
  let landed = 0;
  tl.draw((t) => {
    // binary search: land is sorted
    let lo = 0,
      hi = n;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (land[mid] + DROP <= t) lo = mid + 1;
      else hi = mid;
    }
    landed = Math.min(lo, D.facts.outputs);
    count.num.textContent = figure(landed);
  });

  // the axis, its month ticks and their names
  const svg = M.svg("svg", { width: W, height: H, class: "layer" }, scene);
  style(svg, { overflow: "visible" });
  const axis = M.svg(
    "path",
    { d: `M ${x0} ${axisY + 4} H ${x1}`, stroke: ink.rule, "stroke-width": 2, fill: "none" },
    svg,
  );
  M.prepDraw([axis]);
  M.drawOn(tl, [axis], tAxis, 0.6, 0, "out-cubic");
  const labels = D.months.map((m, k) => {
    const x = x0 + m.day * cell;
    const tick = M.svg(
      "line",
      { x1: x, x2: x, y1: axisY + 4, y2: axisY + 18, stroke: ink.rule, "stroke-width": 2 },
      svg,
    );
    M.set(tick, { opacity: 0 });
    tl.to(tick, { opacity: 1 }, tAxis + 0.1 + k * 0.06, { dur: 0.3 });
    const lab = text(scene, "label", m.label, {});
    M.set(lab, { x: x - 2, y: axisY + 24, opacity: 0 });
    tl.to(lab, { opacity: 1 }, tAxis + 0.1 + k * 0.06, { dur: 0.3 });
    return lab;
  });

  // the marks: one canvas, kept through the network scene
  const flight = (i, t) => {
    const N = shared.net;
    if (!N || t < N.tF0) return 0;
    return M.ease("in-out-cubic")(M.clamp((t - N.tF0 - N.lag[i]) / N.fly, 0, 1));
  };
  const cv = C.canvas(
    tl,
    scene,
    (ctx, t, { w, h }) => {
      if (t < tA) return;
      const N = shared.net;
      const flying = N && t >= N.tF0;
      // node positions this frame
      const px = new Float32Array(n);
      const py = new Float32Array(n);
      const fp = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        const [hx, hy] = home[i];
        const dropP = M.clamp((t - land[i]) / DROP, 0, 1);
        const f = flight(i, t);
        fp[i] = f;
        let x = hx + mark / 2;
        let y = hy + mark / 2 - (1 - M.ease("out-quad")(dropP)) * 40;
        if (flying) {
          x = M.lerp(x, N.nx[i], f);
          y = M.lerp(y, N.ny[i], f);
        }
        px[i] = x;
        py[i] = y;
      }

      // the sweep, while it crosses
      if (t <= tB + 0.2 && !flying) {
        const sx = x0 + D.days * M.clamp((t - tA) / (tB - tA), 0, 1) * cell;
        ctx.strokeStyle = ink.accent;
        ctx.lineWidth = 2;
        ctx.globalAlpha = 1 - C.phase(t, tB, 0.2);
        ctx.beginPath();
        ctx.moveTo(sx, axisY);
        ctx.lineTo(sx, axisY - 58 * cell);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      let dim = 1;
      let counts = null;
      if (N && t >= N.tE0) {
        // the citations so far, in the citing outputs' order
        const k = Math.min(D.cites.length, Math.floor(N.drawn(t)));
        dim = 1 - 0.78 * C.phase(t, N.tDim, 0.6, "in-out-quad") - 0.12 * C.phase(t, N.tCovers, 0.6);
        counts = new Uint16Array(n);
        const fresh = [];
        ctx.lineWidth = 0.7;
        ctx.strokeStyle = ink.text;
        ctx.globalAlpha = 0.1 * dim;
        ctx.beginPath();
        for (let e = 0; e < k; e++) {
          const [s, tg] = D.cites[e];
          counts[tg]++;
          const sx = s >= 0 ? px[s] : N.cx[-1 - s];
          const sy = s >= 0 ? py[s] : N.cy[-1 - s];
          if (t - N.at(e) < 0.18) fresh.push(e);
          ctx.moveTo(sx, sy);
          ctx.lineTo(px[tg], py[tg]);
        }
        ctx.stroke();
        // the newest citations in gold as they draw
        ctx.strokeStyle = ink.accent;
        ctx.lineWidth = 1.2;
        ctx.globalAlpha = 0.45;
        ctx.beginPath();
        for (const e of fresh) {
          const [s, tg] = D.cites[e];
          ctx.moveTo(s >= 0 ? px[s] : N.cx[-1 - s], s >= 0 ? py[s] : N.cy[-1 - s]);
          ctx.lineTo(px[tg], py[tg]);
        }
        ctx.stroke();
        // the top papers' citations, lit once the network dims
        const lit = C.phase(t, N.tDim, 0.6);
        if (lit > 0) {
          ctx.globalAlpha = 0.4 * lit * (1 - 0.6 * C.phase(t, N.tCovers, 0.6));
          ctx.lineWidth = 1;
          ctx.beginPath();
          for (let e = 0; e < k; e++) {
            const [s, tg] = D.cites[e];
            if (!N.isTop[tg]) continue;
            ctx.moveTo(s >= 0 ? px[s] : N.cx[-1 - s], s >= 0 ? py[s] : N.cy[-1 - s]);
            ctx.lineTo(px[tg], py[tg]);
          }
          ctx.stroke();
        }
        // the citers outside the school, each from its first citation
        ctx.fillStyle = ink.text;
        ctx.globalAlpha = 0.45 * dim;
        ctx.beginPath();
        for (let j = 0; j < D.citers.length; j++) {
          if (N.at(D.firstCite[j]) > t) continue;
          ctx.moveTo(N.cx[j] + 1.6, N.cy[j]);
          ctx.arc(N.cx[j], N.cy[j], 1.6, 0, Math.PI * 2);
        }
        ctx.fill();
      }

      // the school's outputs: squares on the timeline, round as they fly
      ctx.fillStyle = ink.text;
      ctx.globalAlpha = 0.85 * dim;
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        if (t < land[i]) continue;
        if (N && N.isTop[i] && t >= N.tDim) continue;
        const f = fp[i];
        if (f <= 0) {
          ctx.rect(px[i] - mark / 2, py[i] - mark / 2, mark, mark);
        } else {
          const r = M.lerp(mark / 2, 1.6 + (counts ? Math.sqrt(counts[i]) * 0.75 : 0), f);
          ctx.moveTo(px[i] + r, py[i]);
          ctx.arc(px[i], py[i], r, 0, Math.PI * 2);
        }
      }
      ctx.fill();
      // the four most-cited, in gold
      if (N && t >= N.tDim) {
        const p = C.phase(t, N.tDim, 0.6, "out-cubic");
        ctx.globalAlpha = 1;
        ctx.fillStyle = ink.accent;
        ctx.strokeStyle = ink.accent;
        ctx.lineWidth = 2.5;
        for (const i of N.tops) {
          const r = 1.6 + Math.sqrt(counts ? counts[i] : 0) * 0.75 + 4 * p;
          ctx.beginPath();
          ctx.arc(px[i], py[i], r, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(px[i], py[i], r + 6 + 10 * p, 0, Math.PI * 2);
          ctx.globalAlpha = p;
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
      }
    },
    { x: 0, y: 0, w: W, h: H },
  );
  M.set(cv.el, { opacity: 0 });
  tl.to(cv.el, { opacity: 1 }, tA - 0.1, { dur: 0.2 });
  shared.canvas = cv;
  return [head, count.box, svg, ...labels];
}

// ---------------------------------------------------------------- network
export function network({ b, t0, tl, S, A, P, W, H, scene, cue, img }) {
  const D = A.data;
  const n = D.outputs.length;
  const R = P ? Math.min(W / 2 - 60, H * 0.3) / 1.26 : (H / 2 - 50) / 1.26;
  const ox = P ? W / 2 : W * 0.62;
  const oy = P ? H * 0.6 : H / 2;
  const tF0 = t0 + 0.05;
  const fly = 0.85;
  const tE0 = tF0 + 0.9;
  const tE1 = cue(b.until) + 0.45;
  const tDim = cue(b.dim);
  const covers = b.covers;
  const tCovers = cue(covers[0].at);
  const N = {
    tF0,
    fly,
    tE0,
    tDim,
    tCovers,
    lag: Float32Array.from({ length: n }, (_, i) => M.hash(i) * 0.45),
    nx: Float32Array.from(D.outputs, (o) => ox + o[2] * R),
    ny: Float32Array.from(D.outputs, (o) => oy + o[3] * R),
    cx: Float32Array.from(D.citers, (c) => ox + c[0] * R),
    cy: Float32Array.from(D.citers, (c) => oy + c[1] * R),
    tops: D.top.map((x) => x.node),
    isTop: new Uint8Array(n),
    // citation e draws at at(e); drawn(t) is how many have
    at: (e) => tE0 + ((tE1 - tE0) * (e + 1)) / D.cites.length,
    drawn: (t) => D.cites.length * M.clamp((t - tE0) / (tE1 - tE0), 0, 1),
  };
  for (const i of N.tops) N.isTop[i] = 1;
  shared.net = N;

  const count = counter(scene, W, P ? 150 : 80, "citations");
  M.appear(tl, count.box, tE0 - 0.15, { dur: 0.4 });
  tl.draw((t) => {
    count.num.textContent = figure(Math.min(D.facts.citations, Math.floor(N.drawn(t))));
  });
  M.vanish(tl, count.box, tDim, { dur: 0.5 });

  // the covers fly out of their nodes into a two-by-two grid, titled
  const cw = P ? 290 : 230;
  const ch = cw * 1.414;
  const cols = P ? 2 : 4;
  const colW = P ? 520 : 400;
  const rowH = ch + 120;
  const rows = Math.ceil(covers.length / cols);
  const gx = (W - cols * colW) / 2;
  const gy = (H - rows * rowH) / 2 + 10;
  const els = [];
  covers.forEach((c, k) => {
    const node = D.top.find((x) => x.id === c.thumb).node;
    const sx = gx + (k % cols) * colW + (colW - cw) / 2;
    const sy = gy + Math.floor(k / cols) * rowH;
    const page = img({ thumb: c.thumb });
    page.classList.add("layer", "page");
    scene.appendChild(page);
    style(page, { width: `${cw}px`, height: `${ch}px`, transformOrigin: "50% 50%" });
    const at = cue(c.at);
    tl.fromTo(
      page,
      { x: N.nx[node] - cw / 2, y: N.ny[node] - ch / 2, scale: 0.04, opacity: 0 },
      { x: sx, y: sy, scale: 1, opacity: 1 },
      at,
      { dur: 0.75, ease: "out-cubic" },
    );
    const title = text(scene, "cover-title", c.title, {
      width: `${colW - 40}px`,
      textAlign: "center",
      fontSize: "32px",
      fontWeight: "400",
      lineHeight: "1.2",
      textWrap: "balance",
      color: "var(--video-text)",
    });
    M.set(title, { x: sx + cw / 2 - (colW - 40) / 2, y: sy + ch + 18, opacity: 0 });
    tl.to(title, { opacity: 1 }, at + 0.45, { dur: 0.4 });
    els.push(page, title);
  });
  return [shared.canvas.el, count.box, ...els];
}

// ---------------------------------------------------------------- hindex
export function hindex({ b, t0, t1, tl, S, A, P, W, H, scene, cue }) {
  const D = A.data;
  const ink = inks(S);
  const h = D.facts.hIndex;
  const bars = D.bars;
  const x0 = P ? 90 : 300;
  const u = Math.floor((W - x0 - (P ? 50 : 300)) / bars.length);
  const y0 = P ? Math.round(H * 0.74) : H - 140;
  const tIn = t0;
  const tGrow = cue(b.at);
  const tLand = cue(b.land) + 0.3;
  const tCmp = cue(b.compare);

  // the number: the side of the square, as it grows
  const box = text(scene, "stat", "", { width: `${W}px` });
  const num = M.el("div", { class: "stat-num", text: "0" }, box);
  M.el("div", { class: "stat-label", text: "h-index" }, box);
  M.set(box, { x: 0, y: P ? 140 : 40, opacity: 0 });
  M.appear(tl, box, tGrow - 0.15, { dur: 0.4 });

  const svg = M.svg("svg", { width: W, height: H, class: "layer" }, scene);
  style(svg, { overflow: "visible" });
  const axes = M.svg(
    "path",
    {
      d: `M ${x0} ${y0 - 45 * u} V ${y0} H ${x0 + bars.length * u + 10}`,
      stroke: ink.rule,
      "stroke-width": 2,
      fill: "none",
    },
    svg,
  );
  M.prepDraw([axes]);
  M.drawOn(tl, [axes], tIn, 0.5, 0, "out-cubic");

  // one bar per output, most cited first, a unit wide and a unit per citation
  const barEls = bars.map((c, i) => {
    const r = M.svg(
      "rect",
      { x: x0 + i * u + 1, y: y0 - c * u, width: u - 2, height: c * u, fill: ink.rule },
      svg,
    );
    style(r, { transformOrigin: "50% 100%" });
    M.set(r, { scaleY: 0, opacity: 1 });
    tl.to(r, { scaleY: 1 }, tIn + 0.15 + i * 0.008, { dur: 0.45, ease: "out-cubic" });
    return r;
  });
  const yLab = text(scene, "label", "citations", {});
  M.set(yLab, { x: x0 - 8, y: y0 - 45 * u - 52, opacity: 0 });
  const xLab = text(scene, "label", "outputs, most cited first", {});
  M.set(xLab, { x: x0, y: y0 + 16, opacity: 0 });
  tl.to([yLab, xLab], { opacity: 1 }, tIn + 0.3, { dur: 0.4 });

  // the h square grows along the diagonal and stops at the last bar that
  // still reaches it; its side is the number above
  const side = h * u;
  const sq = M.svg(
    "rect",
    {
      x: x0,
      y: y0 - side,
      width: side,
      height: side,
      fill: "none",
      stroke: ink.accent,
      "stroke-width": 4,
    },
    svg,
  );
  style(sq, { transformOrigin: "0% 100%" });
  M.set(sq, { scale: 0, opacity: 0 });
  tl.set(sq, { opacity: 1 }, tGrow);
  tl.to(sq, { scale: 1 }, tGrow, { dur: tLand - tGrow, ease: "out-quad" });
  const grown = M.ease("out-quad");
  tl.draw((t) => {
    const p = grown(M.clamp((t - tGrow) / (tLand - tGrow), 0, 1));
    num.textContent = String(Math.floor(p * h + 1e-6));
  });
  // the h-th bar lights as the square reaches it
  // and the bars past it, which fall short of h + 1, step back
  tl.to(barEls[h - 1], { fill: ink.accent }, tLand - 0.1, { dur: 0.3 });
  tl.to(barEls.slice(h), { opacity: 0.3 }, tLand, { dur: 0.4 });

  // then the bars go and the other schools' squares draw inside the school's
  tl.to(barEls, { opacity: 0 }, tCmp, { dur: 0.5, ease: "in-cubic" });
  tl.to([yLab, xLab], { opacity: 0 }, tCmp, { dur: 0.4 });
  const others = D.schools.slice(1).map((s, k) => {
    const sd = s.h * u;
    const r = M.svg(
      "path",
      {
        d: `M ${x0} ${y0 - sd} H ${x0 + sd} V ${y0}`,
        stroke: ink.rule,
        "stroke-width": 3,
        fill: "none",
      },
      svg,
    );
    M.prepDraw([r]);
    M.drawOn(tl, [r], tCmp + 0.35 + k * 0.3, 0.6, 0, "out-cubic");
    return r;
  });
  // their names and h-indices, beside the squares
  const lx = x0 + side + (P ? 40 : 80);
  const rowY = (k) => y0 - side + 10 + k * 64;
  const legend = D.schools.map((s, k) => {
    const row = text(scene, "label", "", { width: `${W - lx - 30}px`, whiteSpace: "nowrap" });
    const name = M.el("span", { text: s.name.replace("School of ", "") }, row);
    const val = M.el("span", { text: `  ${s.h}` }, row);
    style(val, { fontVariantNumeric: "tabular-nums" });
    if (k === 0) style(row, { color: "var(--video-accent)", fontWeight: "500" });
    else style(row, { color: "var(--video-text)" });
    M.set(row, { x: lx, y: rowY(k), opacity: 0 });
    tl.to(row, { opacity: 1 }, tCmp + 0.55 + k * 0.3, { dur: 0.4 });
    return row;
  });
  return [box, svg, yLab, xLab, ...legend];
}
