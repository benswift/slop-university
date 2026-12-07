// Dr Vigdis Emenike's record, drawn from data.json (data.py writes it from
// the outputs entries and checks it against facts.json). Five scenes:
//
// - `ground`: a bore in section, the subject words of her titles as the
//   strata round it, and a dipper finding the standing water level in gold;
// - `ledger`: every output as a page dropping off the timeline at its
//   publication time into the stack of its kind, a counter running with them;
// - `cited`: the same stacks, her citations counted, the outputs cited ten
//   times or more lit gold;
// - `titles`: her three most-cited rising out of the stacks into their covers;
// - `colleagues`: her co-authors round her, each link as thick as the outputs
//   they share.
//
// One canvas carries the pages through `ledger`, `cited` and `titles`; each
// scene records its times in R and the canvas reads them, so every frame is a
// pure function of t.

import * as M from "./kit/motion/motion.js";
import * as C from "./kit/motion/canvas.js";
import { text, figure } from "./kit/beats.js";

const R = {};
const FALL = 0.8; // s a page takes to drop into its stack

export async function load() {
  const d = await fetch("data.json").then((r) => r.json());
  return d;
}

// a token's colour as [r, g, b], for the canvas
function rgb(S, token) {
  const probe = M.el("div", { style: { color: `var(${token})` } }, S.root);
  const c = getComputedStyle(probe)
    .color.match(/[\d.]+/g)
    .map(Number);
  probe.remove();
  return c.slice(0, 3);
}
const css = ([r, g, b], a = 1) => `rgb(${r} ${g} ${b} / ${a})`;
const mixc = (p, q, u) => p.map((v, i) => Math.round(v + (q[i] - v) * u));

const MONTHS =
  "January February March April May June July August September October November December".split(
    " ",
  );
const dayLabel = (ts) => {
  const x = new Date((ts + 11 * 3600) * 1000); // Canberra summer time, as the ledger stamps it
  return `${x.getUTCDate()} ${MONTHS[x.getUTCMonth()]}`;
};

function inks(S) {
  if (R.ink) return;
  R.ink = rgb(S, "--video-text");
  R.gold = rgb(S, "--video-accent");
  R.ground = rgb(S, "--video-ground");
}

// a big figure with its label beside it, on one baseline
function figureRow(parent, { x, y, value, label, gold }) {
  const row = M.layer(parent, x, y);
  Object.assign(row.style, {
    display: "flex",
    alignItems: "baseline",
    gap: "26px",
    whiteSpace: "nowrap",
  });
  const num = M.el("div", { text: value }, row);
  Object.assign(num.style, {
    fontSize: "150px",
    fontWeight: "300",
    lineHeight: "1",
    fontVariantNumeric: "tabular-nums",
    color: gold ? "var(--video-accent)" : "var(--video-text)",
  });
  const lab = M.el("div", { text: label }, row);
  Object.assign(lab.style, { fontSize: "46px", fontWeight: "400", lineHeight: "1.15" });
  M.set(row, { opacity: 0 });
  return { row, num, lab };
}

// ---------------------------------------------------------------- ground
// The bore in section: the ground surface and the cap, the casing drawn down,
// her title words as the strata, and a dipper's tape finding the water level.
export function ground({ b, t0, tl, S, A, W, H, scene, cue }) {
  const d = A.data;
  const px = W / 2;
  const surf = 290;
  const foot = H - 120;
  const half = 20; // the casing's half width
  const svg = M.svg("svg", { width: W, height: H, viewBox: `0 0 ${W} ${H}` });
  svg.classList.add("layer");
  scene.appendChild(svg);
  const ink = "var(--video-text)";
  const gold = "var(--video-accent)";
  const line = (x1, y1, x2, y2, stroke = ink, w = 3) =>
    M.svg("line", { x1, y1, x2, y2, stroke, "stroke-width": w, "stroke-linecap": "round" }, svg);
  // the ground surface, either side of the bore, with tufts
  const ground = [line(60, surf, px - half - 6, surf), line(px + half + 6, surf, W - 60, surf)];
  const tufts = [];
  for (let k = 0; k < 14; k++) {
    const x = 90 + k * 68 + (M.hash(k) - 0.5) * 20;
    if (Math.abs(x - px) < 60) continue;
    tufts.push(line(x, surf, x - 8, surf - 18, ink, 2), line(x, surf, x + 7, surf - 20, ink, 2));
  }
  // the casing and its cap
  const casing = [
    line(px - half, surf - 40, px - half, foot),
    line(px + half, surf - 40, px + half, foot),
  ];
  const cap = M.svg(
    "rect",
    {
      x: px - half - 10,
      y: surf - 64,
      width: 2 * half + 20,
      height: 26,
      fill: "none",
      stroke: ink,
      "stroke-width": 3,
    },
    svg,
  );
  M.prepDraw([...ground, ...casing]);
  M.set([cap, ...tufts], { opacity: 0 });
  const a = t0 + 0.15;
  M.drawOn(tl, ground, a, 0.6, 0);
  tl.to([cap, ...tufts], { opacity: 1 }, a + 0.3, { dur: 0.4 });
  M.drawOn(tl, casing, a + 0.4, 1.0, 0, "in-out-cubic");

  // the strata: her title words, sized by how many titles use them, packed
  // in rows either side of the casing, the rows spread down to the foot
  const words = d.words;
  const nMax = words[0].n;
  const nMin = words.at(-1).n;
  const size = (n) => Math.round(36 + 66 * Math.sqrt((n - nMin) / (nMax - nMin)));
  const zones = [
    [60, px - half - 34],
    [px + half + 34, W - 60],
  ];
  const ROWS = 10;
  const rows = Array.from({ length: ROWS }, () => zones.map(() => []));
  const used = Array.from({ length: ROWS }, () => zones.map(() => 0));
  const gap = 30;
  const els = [];
  for (const [i, w] of words.entries()) {
    const el = text(scene, "", w.w, {
      fontSize: `${size(w.n)}px`,
      fontWeight: "300",
      lineHeight: "1",
      whiteSpace: "nowrap",
    });
    const wd = el.offsetWidth;
    // the zone with the most room that takes it; ties to the row that alternates
    let best = null;
    for (let r = 0; r < ROWS; r++)
      for (let z = 0; z < 2; z++) {
        const room = zones[z][1] - zones[z][0] - used[r][z] - (rows[r][z].length ? gap : 0);
        if (
          room >= wd &&
          (!best ||
            room > best.room + 0.5 ||
            (Math.abs(room - best.room) <= 0.5 && M.hash(i * 7 + r) > 0.5))
        )
          best = { r, z, room };
      }
    if (!best) {
      el.remove();
      continue;
    }
    rows[best.r][best.z].push({ el, wd, size: size(w.n) });
    used[best.r][best.z] += wd + (rows[best.r][best.z].length > 1 ? gap : 0);
  }
  const heights = rows.map((r) => Math.max(40, ...r.flat().map((w) => w.size)));
  const top = surf + 50;
  const spare = foot - top - heights.reduce((s, h) => s + h, 0);
  const lead = spare / ROWS;
  let y = top + lead / 2;
  const strata = [];
  rows.forEach((row, r) => {
    row.forEach((zone, z) => {
      const [x0, x1] = zones[z];
      const total = zone.reduce((s, w) => s + w.wd, 0);
      const g = zone.length > 1 ? (x1 - x0 - total) / (zone.length - 1) : 0;
      let x = zone.length > 1 ? x0 : z === 0 ? x1 - total : x0;
      for (const w of zone) {
        M.set(w.el, { x, y: y + heights[r] - w.size, opacity: 0 });
        x += w.wd + g;
        els.push({ el: w.el, r });
      }
    });
    if (r < ROWS - 1) {
      const sy = y + heights[r] + lead / 2;
      strata.push(
        line(60, sy, px - half - 6, sy, "var(--hairline)", 2),
        line(px + half + 6, sy, W - 60, sy, "var(--hairline)", 2),
      );
    }
    y += heights[r] + lead;
  });
  M.set(strata, { opacity: 0 });
  // they settle in from the surface down, a row at a time
  const level = cue(b.level);
  const w0 = a + 0.5;
  const step = (level - 0.4 - w0) / ROWS;
  for (const { el, r } of els)
    M.appear(tl, el, w0 + r * step + M.hash(r * 31 + els.indexOf(el)) * 0.12, { dur: 0.5, y: 16 });
  strata.forEach((s, k) => tl.to(s, { opacity: 1 }, w0 + (k >> 1) * step + 0.2, { dur: 0.5 }));

  // the dipper: a tape down the casing to the water, then the level in gold
  const wl = top + heights[0] + heights[1] + 2 * lead; // between the second and third rows
  const tape = line(px, surf - 40, px, wl - 14, ink, 2);
  const probe = M.svg("rect", { x: px - 5, y: wl - 16, width: 10, height: 22, fill: ink }, svg);
  M.prepDraw([tape]);
  M.set(probe, { opacity: 0, y: -(wl - surf) });
  M.drawOn(tl, [tape], level - 0.9, 0.9, 0, "in-out-quad");
  tl.to(probe, { opacity: 1 }, level - 0.9, { dur: 0.15 });
  tl.to(probe, { y: 0 }, level - 0.9, { dur: 0.9, ease: "in-out-quad" });
  const levelL = line(px - half - 4, wl + 8, 60, wl + 8, gold, 5);
  const levelR = line(px + half + 4, wl + 8, W - 60, wl + 8, gold, 5);
  const water = M.svg(
    "rect",
    { x: px - half + 3, y: wl + 8, width: 2 * half - 6, height: foot - wl - 8, fill: gold },
    svg,
  );
  M.prepDraw([levelL, levelR]);
  M.set(water, { opacity: 0 });
  M.drawOn(tl, [levelL, levelR], level, 0.6, 0);
  tl.to(water, { opacity: 1 }, level, { dur: 0.4 });
  return [svg, ...els.map((e) => e.el)];
}

// ---------------------------------------------------------------- the pages
function makeCanvas({ tl, S, W, H, A, scene }) {
  inks(S);
  const d = A.data;
  for (const k of ["tA", "tB", "tGold", "tDim", "tFade"]) R[k] ??= Infinity;
  R.top = new Map(); // mark index -> { at, rect }
  const c = C.canvas(tl, scene, (ctx, t) => draw(ctx, t, d), { x: 0, y: 0, w: W, h: H });
  R.el = c.el;
  M.set(c.el, { opacity: 0 });
  tl.set(c.el, { opacity: 1 }, R.tA - 0.1);
  // births: each page leaves the timeline at its publication time, mapped
  // linearly onto [tA, tB]
  return c.el;
}

const born = (d, m) => R.tA + ((m.ts - d.t0) / (d.t1 - d.t0)) * (R.tB - R.tA);

function draw(ctx, t, d) {
  if (t < R.tA - 0.1) return;
  const [pw, ph] = d.page;
  const eo = M.ease("out-cubic");
  const ei = M.ease("in-quad");
  const dim = C.phase(t, R.tDim, 0.6, "in-out-cubic"); // titles: the field steps back
  const ink = R.ink;
  const gold = R.gold;
  for (let i = 0; i < d.marks.length; i++) {
    const m = d.marks[i];
    const tb = born(d, m);
    if (t < tb) break; // the marks are in publication order
    const p = M.clamp((t - tb) / FALL, 0, 1);
    let x = M.lerp(m.bx - pw / 2, m.sx, eo(p));
    let y = M.lerp(d.axis.y - ph / 2, m.sy, ei(p));
    let w = pw;
    let h = ph;
    const ten = m.c >= 10;
    // gold: the outputs cited ten times or more, lit in a sweep
    const g = ten ? C.phase(t, R.tGold + M.hash(i) * 0.6, 0.35, "out-quad") : 0;
    // the rest step back as they light
    let alpha = ten ? 1 : 1 - 0.7 * C.phase(t, R.tGold, 0.6);
    alpha *= M.clamp((t - tb) / 0.12, 0, 1);
    alpha *= ten ? 1 - 0.7 * dim : 1 - 0.75 * dim;
    alpha *= 1 - C.phase(t, R.tFade, 0.6, "in-out-cubic");
    const top = R.top.get(i);
    if (top) {
      const u = C.phase(t, top.at, 0.9, "in-out-cubic");
      x = M.lerp(m.sx, top.rect.x, u);
      y = M.lerp(m.sy, top.rect.y, u);
      w = M.lerp(pw, top.rect.w, u);
      h = M.lerp(ph, top.rect.h, u);
      alpha = 1 - C.phase(t, top.at + 1.0, 0.3); // the cover takes over
      if (alpha <= 0) continue;
    }
    if (alpha <= 0.001) continue;
    if (g > 0) {
      ctx.fillStyle = css(mixc(R.ground, gold, g), alpha);
      ctx.fillRect(x, y, w, h);
    }
    ctx.strokeStyle = css(mixc(ink, gold, g), alpha);
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
    if (g < 1) {
      // a page's text lines, faint
      ctx.strokeStyle = css(ink, alpha * 0.45 * (1 - g));
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let k = 0; k < 3; k++) {
        const ly = y + h * (0.32 + k * 0.2);
        ctx.moveTo(x + w * 0.22, ly);
        ctx.lineTo(x + w * (k === 2 ? 0.6 : 0.78), ly);
      }
      ctx.stroke();
    }
  }
}

// ---------------------------------------------------------------- ledger
export function ledger({ b, t0, tl, S, A, W, H, scene, cue }) {
  const d = A.data;
  R.tA = t0 + 0.6;
  R.tB = cue(b.land) - 0.1;
  makeCanvas({ tl, S, W, H, A, scene });

  // the timeline: an axis with a tick each day and each month named
  const ax = d.axis;
  const svg = M.svg("svg", { width: W, height: 470, viewBox: `0 0 ${W} 470` });
  svg.classList.add("layer");
  scene.appendChild(svg);
  const axis = M.svg(
    "line",
    { x1: ax.x0, y1: ax.y, x2: ax.x1, y2: ax.y, stroke: "var(--video-text)", "stroke-width": 3 },
    svg,
  );
  const days = Math.round((d.t1 - d.t0) / 86400);
  const ticks = [];
  for (let k = 0; k <= days; k++) {
    const x = ax.x0 + (k / days) * (ax.x1 - ax.x0);
    ticks.push(
      M.svg(
        "line",
        { x1: x, y1: ax.y, x2: x, y2: ax.y - 10, stroke: "var(--hairline)", "stroke-width": 2 },
        svg,
      ),
    );
  }
  const months = d.months.map((mo) => {
    const tick = M.svg(
      "line",
      {
        x1: mo.x,
        y1: ax.y,
        x2: mo.x,
        y2: ax.y - 52,
        stroke: "var(--video-text)",
        "stroke-width": 2,
      },
      svg,
    );
    const lab = text(scene, "", mo.label, {
      fontSize: "36px",
      fontWeight: "400",
      color: "var(--muted)",
      whiteSpace: "nowrap",
    });
    M.set(lab, { x: mo.x + 10, y: ax.y - 58 });
    return [tick, lab];
  });
  M.prepDraw([axis]);
  const t00 = t0 - 0.35; // in as the ground scene goes
  M.drawOn(tl, [axis], t00, 0.5, 0);
  const marks = [...ticks, ...months.flat()];
  M.set(marks, { opacity: 0 });
  tl.to(marks, { opacity: 1 }, t00 + 0.2, { dur: 0.4 });

  // the playhead runs the timeline as the pages fall
  const head = M.svg(
    "line",
    {
      x1: ax.x0,
      y1: ax.y + 14,
      x2: ax.x0,
      y2: ax.y - 64,
      stroke: "var(--video-accent)",
      "stroke-width": 5,
      "stroke-linecap": "round",
    },
    svg,
  );
  M.set(head, { opacity: 0 });
  tl.to(head, { opacity: 1 }, R.tA - 0.2, { dur: 0.2 });
  tl.to(head, { x: ax.x1 - ax.x0 }, R.tA, { dur: R.tB - R.tA, ease: "linear" });

  // the count and the date the playhead has reached
  const n = figureRow(scene, { x: 60, y: 70, value: "0", label: "outputs", gold: true });
  const date = text(scene, "", dayLabel(d.t0), {
    fontSize: "44px",
    fontWeight: "400",
    color: "var(--muted)",
    whiteSpace: "nowrap",
    textAlign: "right",
    width: "420px",
  });
  M.set(date, { x: W - 60 - 420, y: 150, opacity: 0 });
  M.appear(tl, [n.row, date], t00 + 0.1, { dur: 0.5 });
  const births = d.marks.map((m) => born(d, m));
  tl.draw((t) => {
    let lo = 0;
    let hi = births.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (births[mid] <= t) lo = mid + 1;
      else hi = mid;
    }
    n.num.textContent = figure(lo);
    const u = M.clamp((t - R.tA) / (R.tB - R.tA), 0, 1);
    date.textContent = dayLabel(Math.min(d.t1 - 1, d.t0 + u * (d.t1 - d.t0)));
  });

  // the stacks' names under their feet
  const names = d.kinds.map((k) => {
    const lab = text(scene, "", k.label, {
      width: `${k.w}px`,
      fontSize: "36px",
      fontWeight: "400",
      lineHeight: "1.15",
      textAlign: "center",
      textWrap: "balance",
    });
    M.set(lab, { x: k.x, y: d.base + 22 });
    return lab;
  });
  const foot = M.svg(
    "line",
    {
      x1: 60,
      y1: d.base + 6,
      x2: W - 60,
      y2: d.base + 6,
      stroke: "var(--hairline)",
      "stroke-width": 2,
    },
    svg,
  );
  svg.setAttribute("height", H);
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  M.set([...names, foot], { opacity: 0 });
  M.appear(tl, names, t00 + 0.3, { dur: 0.5, stagger: 0.08 });
  tl.to(foot, { opacity: 1 }, t00 + 0.3, { dur: 0.5 });

  R.timeline = [svg, ...months.map((m) => m[1]), date];
  R.count = n.row;
  R.names = names;
  R.svg = svg;
  R.foot = foot;
  R.head = head;
  R.axisEls = [axis, ...ticks, ...months.map((m) => m[0]), head];
  // "since October": the whole run of the timeline, from its first day, lit
  if (b.since) {
    const ts = cue(b.since);
    tl.to([axis, months[0][0]], { stroke: css(R.gold) }, ts, { dur: 0.4 });
    tl.to(months[0][1], { color: css(R.gold) }, ts, { dur: 0.4 });
  }
  return [];
}

// ---------------------------------------------------------------- cited
export function cited({ b, t0, tl, A, W, scene, cue }) {
  const d = A.data;
  // the timeline has done its work
  tl.to([...R.axisEls, ...R.timeline.slice(1)], { opacity: 0 }, t0, { dur: 0.4 });
  const tc = cue(b.count);
  tl.to(R.count, { opacity: 0, y: "-=20" }, tc - 0.4, { dur: 0.35, ease: "in-cubic" });
  const c = figureRow(scene, { x: 60, y: 70, value: "0", label: "citations", gold: false });
  M.appear(tl, c.row, tc - 0.05, { dur: 0.45 });
  const e = M.ease("out-cubic");
  const dur = Math.max(1.2, cue("eighty-six") - tc);
  tl.draw((t) => {
    c.num.textContent = figure(d.citations * e(M.clamp((t - tc) / dur, 0, 1)));
  });
  R.tGold = cue(b.at);
  const ten = figureRow(scene, {
    x: 60,
    y: 260,
    value: String(d.i10),
    label: "cited ten times or more",
    gold: true,
  });
  M.appear(tl, ten.row, R.tGold, { dur: 0.5 });
  R.figures = [c.row, ten.row];
  return [];
}

// ---------------------------------------------------------------- titles
export function titles({ b, t0, tl, A, W, H, scene, img, cue }) {
  const d = A.data;
  R.tDim = t0;
  tl.to([...R.figures, ...R.names, R.foot], { opacity: 0 }, t0, { dur: 0.45 });
  const cardH = (H - 150) / 3;
  R.tFade = cue(b.items[1].at) + 0.8; // the rest of the field goes before the last rises
  const els = [];
  d.top.forEach((tp, k) => {
    const it = b.items[k];
    const at = cue(it.at);
    const th = 390;
    const tw = th / tp.aspect;
    const y = 75 + k * cardH + (cardH - th) / 2;
    const x = 60 + (280 - tw) / 2;
    R.top.set(tp.i, { at: at - 0.35, rect: { x, y, w: tw, h: th } });
    const cover = img({ thumb: tp.id });
    cover.classList.add("layer", "page");
    scene.appendChild(cover);
    Object.assign(cover.style, { width: `${tw}px`, height: `${th}px` });
    M.set(cover, { x, y, opacity: 0 });
    tl.to(cover, { opacity: 1 }, at + 0.55, { dur: 0.35 });
    const box = M.layer(scene, 380, 0);
    Object.assign(box.style, { width: `${W - 60 - 380}px` });
    const title = M.el("div", { text: tp.title }, box);
    Object.assign(title.style, {
      fontSize: "62px",
      fontWeight: "300",
      lineHeight: "1.1",
      color: "var(--video-accent)",
      textWrap: "balance",
    });
    const n = M.el("div", { text: `${figure(tp.citations)} citations` }, box);
    Object.assign(n.style, { marginTop: "20px", fontSize: "42px", fontWeight: "400" });
    M.set(box, { y: y + th / 2 - box.offsetHeight / 2 });
    M.appear(tl, box, at + 0.45, { dur: 0.5, y: 18 });
    els.push(cover, box);
  });
  return [R.el, R.svg, ...els];
}

// ---------------------------------------------------------------- colleagues
export function colleagues({ b, t0, tl, S, A, W, H, scene, img, cue }) {
  inks(S);
  const c = A.data.colleagues;
  const svg = M.svg("svg", { width: W, height: H, viewBox: `0 0 ${W} ${H}` });
  svg.classList.add("layer");
  scene.appendChild(svg);
  const face = (id, x, y, dd) => {
    const f = img({ file: `assets/faces/${id}.jpg` });
    f.classList.add("layer", "headshot");
    Object.assign(f.style, { width: `${dd}px`, height: `${dd}px`, borderRadius: "50%" });
    scene.appendChild(f);
    M.set(f, { x: x - dd / 2, y: y - dd / 2, opacity: 0 });
    return f;
  };
  const at = cue(b.at);
  // links first, under the faces, swept round her from the top
  const order = c.nodes
    .map((n, i) => ({
      n,
      i,
      a: (Math.atan2(n.y - c.cy, n.x - c.cx) + Math.PI * 2.5) % (Math.PI * 2),
    }))
    .sort((p, q) => (p.n.inner === q.n.inner ? p.a - q.a : p.n.inner ? -1 : 1));
  const links = [];
  const faces = [];
  const named = {};
  order.forEach(({ n }, k) => {
    const w = Math.max(1, 0.2 * n.n);
    const l = M.svg(
      "line",
      {
        x1: c.cx,
        y1: c.cy,
        x2: n.x,
        y2: n.y,
        stroke: css(R.ink, n.inner ? 0.9 : 0.75),
        "stroke-width": w,
        "stroke-linecap": n.inner ? "butt" : "round",
      },
      svg,
    );
    links.push(l);
    const tk = n.inner ? at : at + 0.25 + (k / order.length) * 1.1;
    M.prepDraw([l]);
    M.drawOn(tl, [l], tk, 0.45, 0, "out-cubic");
    const f = face(n.id, n.x, n.y, n.d);
    M.appear(tl, f, tk + (n.inner ? 0.12 : 0.3), { dur: 0.4, y: 0, scale: 0.7 });
    faces.push(f);
    if (n.inner) named[n.name.split(" ")[0]] = { n, l };
  });
  const me = face("vigdis-emenike", c.cx, c.cy, c.d);
  M.appear(tl, me, t0 - 0.05, { dur: 0.5, y: 0, scale: 0.85 }); // in as the covers go
  // the two she writes with most, in gold on their names
  const names = (b.gold ?? []).map((first) => {
    const { n, l } = named[first];
    tl.to(l, { stroke: css(R.gold) }, cue(first) - 0.05, { dur: 0.35 });
    const lab = text(scene, "", "", { width: "500px", textAlign: "center" });
    const chip = M.el("span", { text: n.name }, lab);
    Object.assign(chip.style, {
      fontSize: "42px",
      fontWeight: "400",
      whiteSpace: "nowrap",
      padding: "0 14px",
      background: "var(--video-ground)",
    });
    const above = n.y < c.cy;
    M.set(lab, { x: n.x - 250, y: above ? n.y - n.d / 2 - 66 : n.y + n.d / 2 + 16 });
    M.appear(tl, lab, cue(first), { dur: 0.4, y: 12 });
    return lab;
  });
  return [svg, ...faces, me, ...names];
}
