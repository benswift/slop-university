// You Know the One, explained: one canvas of four panels, each a frame of the
// scene area, drawn chapter by chapter and joined by a gold thread. The camera
// sits on one panel at a time and follows the thread between them; at the end
// it pulls back to the whole canvas.
//
//   A (Chapter 1)   cheese, the definition    B (Chapters 8-10)  the census, the dock
//   D (Chapter 12)  the trial                  C (Chapter 11)     the inequality
//
// Every number is the thesis's: H41's cheese (Chapter 1: 5 s written, 95 s at
// the shelf, a 125 s call), the census by kind (Table 8.2), the median note and
// reading (Tables 9.1 and 10.1), the three accounts on 3,912 notes (Table
// 11.1), the trial (Table 12.2) and the Parity Rule (section 1.6). The
// staircase in panel C is schematic and carries no values.
import * as M from "./kit/motion/motion.js";
import * as C from "./kit/motion/canvas.js";
import { text } from "./kit/beats.js";

const KINDS = [
  ["Instruction", 3804],
  ["Label", 2588],
  ["Shopping list", 2216],
  ["Whereabouts note", 2107],
  ["Standing notice", 713],
  ["Handover document", 54],
];
const CENSUS = 11482;
const JOINED = 3912;
const ACCOUNTS = [
  ["First reading", 567, "14.5%"],
  ["Audience", 1494, "38.2%"],
  ["Cumulative", 2701, "69.0%"],
];
const TRIAL = [
  ["Usual", 68.6, 645],
  ["Match", 51.1, 877],
  ["Withdraw", 6.2, 665],
];

const fmt = (n) => Math.round(n).toLocaleString("en-AU");
const ST = {
  ink: "fill: var(--video-text)",
  gold: "fill: var(--video-accent)",
  line: "fill: none; stroke: var(--rule); stroke-width: 3",
  hair: "fill: none; stroke: var(--hairline); stroke-width: 3; stroke-linecap: round",
  card: "fill: var(--video-ground); stroke: var(--rule); stroke-width: 3",
};

// the world, built once by the first scene and grown by the rest
let world = null;

function build(ctx) {
  const { tl, S, W, H, scene } = ctx;
  const css = getComputedStyle(S.root);
  const tok = (k) => css.getPropertyValue(k).trim();
  const root = M.layer(scene, 0, 0);
  M.set(root, { opacity: 0 });
  const cam = M.layer(root, 0, 0);
  // the thread runs under the panels, so a bar or a card covers it
  const threadSvg = M.svg("svg", { width: 2 * W, height: 2 * H }, cam);
  Object.assign(threadSvg.style, {
    position: "absolute",
    left: "0",
    top: "0",
    overflow: "visible",
  });
  const origin = { A: [0, 0], B: [W, 0], C: [W, H], D: [0, H] };
  const panels = {};
  for (const [k, [ox, oy]] of Object.entries(origin)) {
    const el = M.layer(cam, ox, oy);
    const svg = M.svg("svg", { width: W, height: H, viewBox: `0 0 ${W} ${H}` }, el);
    Object.assign(svg.style, { position: "absolute", left: "0", top: "0", overflow: "visible" });
    panels[k] = { el, svg, ox, oy };
  }
  const dotLayer = M.svg("svg", { width: 2 * W, height: 2 * H }, cam);
  Object.assign(dotLayer.style, { position: "absolute", left: "0", top: "0", overflow: "visible" });
  world = {
    root,
    cam,
    panels,
    threadSvg,
    dotLayer,
    minor: [],
    tok,
    at: (k) => {
      const [ox, oy] = origin[k];
      return { x: -ox, y: -oy, scale: 1 };
    },
  };
  return world;
}

// ---------------------------------------------------------------- helpers
function stext(
  panel,
  x,
  y,
  s,
  { size = 34, weight = 400, style = ST.ink, anchor = "start", minor = false } = {},
) {
  const t = M.svg(
    "text",
    { x, y, "font-size": size, "font-weight": weight, "text-anchor": anchor, style },
    panel.svg,
  );
  t.textContent = s;
  // the panels off the frame are the rest of the canvas, by design
  t.setAttribute("data-layout-allow-overflow", "");
  if (minor) world.minor.push(t);
  return t;
}

function kicker(panel, s, y = 70) {
  const t = stext(panel, 70, y, s.toUpperCase(), {
    size: 32,
    weight: 600,
    style: "fill: var(--video-accent-2); letter-spacing: 0.08em",
    minor: true,
  });
  return t;
}

const rect = (parent, x, y, w, h, style, rx = 0) =>
  M.svg("rect", { x, y, width: w, height: h, rx, style }, parent);

// the thread between two world points: drawn on behind the dot that carries
// one thing from a panel to the next, with the camera following
function thread(tl, d, t, dur) {
  const path = M.svg(
    "path",
    { d, style: "fill: none; stroke: var(--video-accent); stroke-width: 6; stroke-linecap: round" },
    world.threadSvg,
  );
  M.prepDraw([path]);
  tl.to(path, { strokeDashoffset: 0 }, t, { dur, ease: "in-out-cubic" });
  const L = path.getTotalLength();
  const dot = M.svg("circle", { cx: 0, cy: 0, r: 14, style: ST.gold }, world.dotLayer);
  const p0 = path.getPointAtLength(0);
  M.set(dot, { x: p0.x, y: p0.y, opacity: 0 });
  tl.set(dot, { opacity: 1 }, t);
  tl.sample(
    dot,
    t,
    dur,
    (p) => {
      const q = path.getPointAtLength(L * p);
      return { x: q.x, y: q.y };
    },
    { ease: "in-out-cubic", step: 0.02 },
  );
  return { path, dot };
}

function pan(tl, to, t, dur = 1.1) {
  tl.to(world.cam, world.at(to), t, { dur, ease: "in-out-cubic" });
}

// the world shows from a scene's start, and hides at its end when the next
// beat is not one of its scenes (a speaker, a quote)
function showHide({ b, tl, t0, t1, A }) {
  tl.to(world.root, { opacity: 1 }, t0, { dur: 0.4 });
  const beats = A.spec.beats;
  const next = beats[beats.indexOf(b) + 1];
  if (next && next.type !== "scene")
    tl.to(world.root, { opacity: 0 }, t1, { dur: 0.4, ease: "in-cubic" });
}

// ------------------------------------------------- A: the cheese (Chapter 1)
export function cheese(ctx) {
  const { tl, T, t0, W } = ctx;
  build(ctx);
  showHide(ctx);
  const P = world.panels.A;
  M.set(world.cam, world.at("A"));
  const L = 1;
  const w = (s, n) => T.word(L, s, n);
  const parts = [];

  parts.push(kicker(P, "Chapter 1 · Introduction"));
  // the list and its two bars sit centred in the frame while they are all
  // there is; the definition's room opens under them while the world is
  // hidden behind the speaker
  const G = { svg: M.svg("g", {}, P.svg) };
  M.set(G.svg, { y: 240 });
  tl.set(G.svg, { y: 0 }, ctx.t1 + 1.0);
  // the list, pinned up: its one item, the presupposing expression in gold
  const card = M.svg("g", {}, G.svg);
  rect(card, 130, 130, 820, 380, ST.card, 4);
  M.svg("circle", { cx: 540, cy: 130, r: 18, style: ST.ink }, card);
  for (const [y, x1] of [
    [205, 520],
    [255, 430],
    [470, 400],
  ])
    M.svg("line", { x1: 190, y1: y, x2: x1, y2: y, style: ST.hair }, card);
  const item = (y, a, g, z) => {
    const t = M.svg("text", { x: 190, y, "font-size": 60, "font-weight": 300 }, card);
    for (const [s, st] of [
      [a, ST.ink],
      [g, ST.gold],
      [z, ST.ink],
    ]) {
      if (!s) continue;
      const sp = M.svg("tspan", { style: st }, t);
      sp.textContent = s;
    }
    return t;
  };
  item(340, "cheese (", "the good one,", "");
  world.itemEnd = item(415, "", "you know the one", ")");
  M.set(card, { opacity: 0 });
  M.appear(tl, card, t0 + 0.15, { dur: 0.6 });

  // the two sides, in seconds on one scale
  const x0 = 110;
  const k = 860 / 220;
  const wLab = stext(G, x0, 610, "Written", { size: 40 });
  const aLab = stext(G, x0, 780, "Asked", { size: 40 });
  world.labWritten = wLab;
  world.labAsked = aLab;
  const wBar = rect(G.svg, x0, 635, 5 * k, 56, ST.gold);
  const wVal = stext(G, x0 + 5 * k + 20, 680, "5 s", { size: 48, weight: 300 });
  const shelf = rect(G.svg, x0, 805, 95 * k, 56, "fill: var(--rule)");
  const call = rect(
    G.svg,
    x0 + 95 * k,
    805,
    125 * k,
    56,
    "fill: var(--video-ground); stroke: var(--rule); stroke-width: 3",
  );
  const shelfLab = stext(G, x0, 910, "at the shelf, 95 s", {
    size: 34,
    style: "fill: var(--video-text-2)",
    minor: true,
  });
  const callLab = stext(G, x0 + 95 * k + 16, 910, "on the phone, 125 s", {
    size: 34,
    style: "fill: var(--video-text-2)",
    minor: true,
  });
  const aVal = stext(G, x0 + 860, 780, "220 s", { size: 48, weight: 300, anchor: "end" });
  for (const el of [wLab, aLab, wBar, wVal, shelf, call, shelfLab, callLab, aVal])
    M.set(el, { opacity: 0 });
  world.minor.push(wLab, aLab, wVal, aVal);
  M.set(wBar, { scaleX: 0, transformOrigin: "0 50%" });
  M.set(shelf, { scaleX: 0, transformOrigin: "0 50%" });
  M.set(call, { scaleX: 0, transformOrigin: "0 50%" });

  const tw = w("five");
  M.appear(tl, wLab, tw - 0.3, { dur: 0.4 });
  tl.to(wBar, { opacity: 1 }, tw, { dur: 0.2 });
  tl.to(wBar, { scaleX: 1 }, tw, { dur: 0.5, ease: "out-cubic" });
  M.appear(tl, wVal, tw + 0.3, { dur: 0.4 });
  const ts = w("ninetyfive");
  M.appear(tl, aLab, w("shopper"), { dur: 0.4 });
  tl.to(shelf, { opacity: 1 }, ts, { dur: 0.2 });
  tl.to(shelf, { scaleX: 1 }, ts, { dur: 1.0, ease: "out-cubic" });
  M.appear(tl, shelfLab, ts + 0.5, { dur: 0.4 });
  const tc = w("hundred");
  tl.to(call, { opacity: 1 }, tc, { dur: 0.2 });
  tl.to(call, { scaleX: 1 }, tc, { dur: 1.1, ease: "out-cubic" });
  M.appear(tl, callLab, tc + 0.5, { dur: 0.4 });
  M.appear(tl, aVal, tc + 0.9, { dur: 0.4 });

  // what came home
  const chk = stext(G, x0, 1000, "Unpacking check: ", {
    size: 40,
    style: "fill: var(--video-text-2)",
  });
  const sub = M.svg("tspan", { style: ST.ink, "font-weight": 600 }, chk);
  sub.textContent = "substituted";
  world.minor.push(chk);
  M.set(chk, { opacity: 0 });
  M.appear(tl, chk, w("wrong"), { dur: 0.45 });

  // the thread starts at the item
  world.p = { x0, k };
  return [];
}

// ------------------------------------- A, continued: the definition taken literally
export function definition(ctx) {
  const { tl, T, t0, b } = ctx;
  showHide(ctx);
  const P = world.panels.A;
  const L = b.line;
  const w = (s) => T.word(L, s);
  // the definition, set between the list and its two bars
  const box = text(P.el, "", "", {
    width: "860px",
    fontSize: "50px",
    fontWeight: "300",
    lineHeight: "1.3",
  });
  const parts = [
    ["Slop is whatever ", null],
    ["cost its maker", "p"],
    [" less effort than it ", null],
    ["asks of the person who must understand it", "a"],
    [".", null],
  ];
  const spans = {};
  for (const [s, key] of parts) {
    const sp = M.el("span", { text: s }, box);
    if (key) spans[key] = sp;
  }
  M.set(box, { x: 110, y: 1080, opacity: 0 });
  world.minor.push(box);
  M.appear(tl, box, t0 + 0.2, { dur: 0.6 });
  // underline each half on the word that names it, from the measured lines
  const bx = box.getBoundingClientRect();
  const under = (sp, style) =>
    [...sp.getClientRects()].map((r) => {
      const y = r.bottom - bx.top + 1080 + 2;
      const l = M.svg(
        "line",
        { x1: r.left - bx.left + 110, y1: y, x2: r.right - bx.left + 110, y2: y, style },
        P.svg,
      );
      return l;
    });
  const uP = under(spans.p, "stroke: var(--rule); stroke-width: 4");
  const uA = under(spans.a, "stroke: var(--rule); stroke-width: 4");
  M.prepDraw([...uP, ...uA]);
  M.drawOn(tl, uP, w("maker") - 0.1, 0.4, 0.1);
  M.drawOn(tl, uA, w("asks"), 0.5, 0.25);
  // the bars take the definition's names
  const relabel = (old, s, at) => {
    const n = stext(P, 110, Number(old.getAttribute("y")), s, { size: 40 });
    n.textContent = "";
    const [a, rest] = [s.slice(0, 1), s.slice(1)];
    M.svg("tspan", { style: ST.gold, "font-weight": 600 }, n).textContent = a;
    M.svg("tspan", {}, n).textContent = rest;
    M.set(n, { opacity: 0 });
    world.minor.push(n);
    tl.to(old, { opacity: 0 }, at, { dur: 0.3 });
    tl.to(n, { opacity: 1 }, at + 0.2, { dur: 0.4 });
  };
  relabel(world.labWritten, "P, production effort", w("maker"));
  relabel(world.labAsked, "A, asked effort", w("asks") + 0.2);
  // the inequality itself
  const ineq = stext(P, 540, 1500, "5 s < 220 s", {
    size: 120,
    weight: 300,
    style: ST.gold,
    anchor: "middle",
  });
  M.set(ineq, { opacity: 0 });
  M.appear(tl, ineq, w("understand"), { dur: 0.5 });
  return [];
}

// ---------------------------------------------- B: the census (Chapter 8)
export function stock(ctx) {
  const { tl, T, t0, b, W } = ctx;
  showHide(ctx);
  const P = world.panels.B;
  const L = b.line;
  const w = (s) => T.word(L, s);

  // the rows of the six kinds, largest first; each a band of unit marks
  const pitch = 5;
  const cols = 188; // 940 px
  const bx0 = 70;
  let y = 250;
  const rows = KINDS.map(([name, n]) => {
    const lab = stext(P, bx0, y + 34, name, { size: 34 });
    const cnt = stext(P, bx0 + cols * pitch, y + 34, fmt(n), {
      size: 34,
      anchor: "end",
      style: "fill: var(--video-text-2)",
    });
    M.set([lab, cnt], { opacity: 0 });
    world.minor.push(lab, cnt);
    const top = y + 46;
    const lines = Math.ceil(n / cols);
    y = top + lines * pitch + 22;
    return { name, n, lab, cnt, top };
  });
  // the cheese's list: one shopping list, carried in along the thread
  const listRow = rows[2];
  const goldJ = 47;
  const gx = bx0 + (goldJ % cols) * pitch;
  const gy = listRow.top + Math.floor(goldJ / cols) * pitch;

  // the marks: out of the notepad, up into a cloud, then sorted by kind
  const r = C.rng(41);
  const pad = { x: 260, y: 1100 };
  const cloud = { x: 70, y: 250, w: 940, h: 650 };
  const tArrive = t0 + 1.4;
  const tSort = w("eleven");
  const marks = [];
  let i = 0;
  rows.forEach((row) => {
    for (let j = 0; j < row.n; j++, i++) {
      const fx = bx0 + (j % cols) * pitch;
      const fy = row.top + Math.floor(j / cols) * pitch;
      marks.push({
        sx: pad.x + (r() - 0.5) * 220,
        sy: pad.y + (r() - 0.5) * 40,
        cx: cloud.x + r() * cloud.w,
        cy: cloud.y + r() * cloud.h,
        fx,
        fy,
        a: tArrive + (tSort - 0.6 - tArrive) * Math.pow(i / CENSUS, 0.85) + r() * 0.15,
        s: tSort + r() * 0.5,
        gold: row === listRow && j === goldJ,
      });
    }
  });
  const ink = world.tok("--video-text");
  const muted = world.tok("--muted");
  const eo = M.ease("out-cubic");
  const eio = M.ease("in-out-cubic");
  const cv = C.canvas(
    tl,
    P.el,
    (g, t) => {
      g.fillStyle = muted;
      for (const m of marks) {
        if (t < m.a || m.gold) continue;
        let x, y2;
        if (t < m.s) {
          const p = eo(M.clamp((t - m.a) / 0.7, 0, 1));
          x = M.lerp(m.sx, m.cx, p);
          y2 = M.lerp(m.sy, m.cy, p);
        } else {
          const p = eio(M.clamp((t - m.s) / 0.8, 0, 1));
          x = M.lerp(m.cx, m.fx, p);
          y2 = M.lerp(m.cy, m.fy, p);
          if (p >= 1) g.fillStyle = ink;
          else g.fillStyle = muted;
        }
        g.fillRect(x, y2, 4, 4);
      }
    },
    { x: 0, y: 0, w: W, h: 1000 },
  );
  void cv;

  // the census's count, rising as the notes come in
  const total = stext(P, 70, 200, "0", { size: 110, weight: 300 });
  const unit = stext(P, 0, 200, "notes", { size: 44, style: "fill: var(--video-text-2)" });
  M.set([total, unit], { opacity: 0 });
  world.minor.push(unit);
  M.appear(tl, [total, unit], tArrive - 0.2, { dur: 0.4 });
  const tEnd = w("eightytwo");
  tl.draw((t) => {
    const p = M.ease("out-quad")(M.clamp((t - tArrive) / (tEnd - tArrive), 0, 1));
    total.textContent = fmt(CENSUS * p);
    unit.setAttribute("x", 70 + total.getComputedTextLength() + 24);
  });

  rows.forEach((row, n) => M.appear(tl, [row.lab, row.cnt], tSort + 0.5 + n * 0.12, { dur: 0.4 }));

  const kB = kicker(P, "Chapter 8 · The Stock");
  M.set(kB, { opacity: 0 });
  M.appear(tl, kB, t0 + 0.6, { dur: 0.4 });

  // the dock, drawn under the census: the notepad, its holder and pen
  const dock = M.svg("g", {}, P.svg);
  rect(dock, 110, 1070, 300, 400, ST.card, 4);
  for (let n = 0; n < 6; n++)
    M.svg(
      "line",
      {
        x1: 140,
        y1: 1130 + n * 52,
        x2: 380,
        y2: 1130 + n * 52,
        style: "stroke: var(--hairline); stroke-width: 3",
      },
      dock,
    );
  rect(dock, 450, 1300, 56, 170, ST.card, 4);
  M.set(dock, { opacity: 0 });
  M.appear(tl, dock, t0 + 0.8, { dur: 0.5 });
  world.dock = dock;
  // the pen and its tether: the pen moves; the tether follows it
  const pen = M.svg("g", {}, P.svg);
  rect(pen, 466, 1150, 24, 290, ST.ink, 8);
  M.svg("path", { d: "M 466 1440 L 478 1470 L 490 1440 Z", style: ST.ink }, pen);
  const cord = M.svg(
    "path",
    { d: "", style: "fill: none; stroke: var(--rule); stroke-width: 3" },
    P.svg,
  );
  M.set([pen, cord], { opacity: 0 });
  M.appear(tl, [pen, cord], t0 + 0.8, { dur: 0.5 });
  world.pen = pen;
  world.cord = cord;

  // the thread carries the cheese's list from the card into the census
  const A0 = { x: 940, y: 400 };
  const B1 = { x: W + gx + 2, y: gy + 2 };
  const tt = t0 + 0.15;
  pan(tl, "B", tt, 1.2);
  const th = thread(
    tl,
    `M ${A0.x} ${A0.y} C ${A0.x + 200} ${A0.y} ${B1.x - 300} ${B1.y} ${B1.x} ${B1.y}`,
    tt,
    1.2,
  );
  tl.to(th.dot, { scale: 0.75 }, tt + 1.2, { dur: 0.3 });
  world.goldMark = th.dot;
  return [];
}

// ------------------------------------- B, continued: the dock (Chapters 9 and 10)
export function dock(ctx) {
  const { tl, T, t0, b } = ctx;
  showHide(ctx);
  const P = world.panels.B;
  const L = b.line;
  const w = (s, n) => T.word(L, s, n);
  const kD = kicker(P, "Chapters 9–10 · Both sides measured", 1030);
  M.set(kD, { opacity: 0 });
  M.appear(tl, kD, t0 + 0.2, { dur: 0.4 });

  // the pen leaves its holder on "timed", writes on the pad, and goes back
  const tOut = w("timed");
  const tBack = w("eight") + 0.1;
  const e = M.ease("in-out-cubic");
  const penAt = (t) => {
    if (t <= tOut || t >= tBack + 0.5) return { x: 0, y: 0, r: 0 };
    if (t < tOut + 0.5) {
      const p = e((t - tOut) / 0.5);
      return { x: -200 * p, y: -110 * p, r: -28 * p };
    }
    if (t < tBack) {
      const q = (t - tOut - 0.5) / (tBack - tOut - 0.5);
      return { x: -200 + 90 * q, y: -110 + 18 * Math.sin(q * Math.PI * 6), r: -28 };
    }
    const p = e((t - tBack) / 0.5);
    return { x: -110 * (1 - p), y: -110 * (1 - p), r: -28 * (1 - p) };
  };
  tl.sample(world.pen, tOut, tBack + 0.5 - tOut, (p) => {
    const s = penAt(tOut + p * (tBack + 0.5 - tOut));
    return { x: s.x, y: s.y, rotation: s.r };
  });
  // the tether: from the pen's cap (it turns about the pen's centre) to the holder
  tl.draw((t) => {
    const s = penAt(t);
    const a = (s.r * Math.PI) / 180;
    const cx = 478 + s.x;
    const cy = 1295 + s.y;
    const fx = cx + Math.sin(a) * 145;
    const fy = cy - Math.cos(a) * 145;
    world.cord.setAttribute(
      "d",
      `M ${fx.toFixed(1)} ${fy.toFixed(1)} C ${(fx + 90).toFixed(1)} ${(fy - 20).toFixed(1)} 590 1400 506 1440`,
    );
  });

  // the two medians
  const x = 600;
  const wl = stext(P, x, 1130, "Written", { size: 40 });
  const wv = stext(P, x, 1265, "0 s", { size: 140, weight: 300, style: ST.gold });
  const ws = stext(P, x, 1315, "median note, 9,604 timed", {
    size: 34,
    style: "fill: var(--video-text-2)",
    minor: true,
  });
  const rl = stext(P, x, 1390, "Read", { size: 40 });
  const rv = stext(P, x, 1525, "3 s", { size: 140, weight: 300 });
  const rs = stext(P, x, 1575, "median reading, 2,950 timed", {
    size: 34,
    style: "fill: var(--video-text-2)",
    minor: true,
  });
  world.minor.push(wl, rl);
  M.set([wl, wv, ws, rl, rv, rs], { opacity: 0 });
  M.appear(tl, [wl, wv], tOut, { dur: 0.4 });
  const tE = w("eight");
  tl.draw((t) => {
    const p = M.clamp((t - tOut) / (tE - tOut), 0, 1);
    wv.textContent = `${Math.floor(8 * p + 1e-9)} s`;
  });
  M.appear(tl, ws, tE + 0.3, { dur: 0.4 });
  const tR = w("reading");
  M.appear(tl, [rl, rv], tR, { dur: 0.45 });
  M.appear(tl, rs, tR + 0.4, { dur: 0.4 });
  world.eight = { x: x + 200, y: 1215 };
  return [];
}

// ---------------------------------------------- C: the inequality (Chapter 11)
export function crossover(ctx) {
  const { tl, T, t0, b, W, H } = ctx;
  showHide(ctx);
  const P = world.panels.C;
  const L = b.line;
  const w = (s, n) => T.word(L, s, n);
  const w6 = (s, n) => T.word(L + 1, s, n);

  // the thread carries the eight seconds down into the fixed P
  const u = 26; // px a unit of the schematic
  const base = 700;
  const yP = base - 8 * u;
  const ax = 130;
  const tt = t0 + 0.1;
  pan(tl, "C", tt, 1.2);
  thread(
    tl,
    `M ${W + world.eight.x} ${world.eight.y} C ${W + 1045} ${world.eight.y} ${W + 1045} ${H + 250} ${W + 1000} ${H + yP}`,
    tt,
    1.2,
  );

  const kC = kicker(P, "Chapter 11 · The Inequality");
  M.set(kC, { opacity: 0 });
  M.appear(tl, kC, tt + 0.8, { dur: 0.4 });

  // axes
  const axes = M.svg("path", { d: `M ${ax} 170 V ${base} H 1000`, style: ST.line }, P.svg);
  M.prepDraw([axes]);
  M.drawOn(tl, [axes], tt + 0.9, 0.6, 0);
  const yl = stext(P, ax, 150, "seconds", {
    size: 34,
    style: "fill: var(--video-text-2)",
    minor: true,
  });
  const xl = stext(P, 1000, 750, "readings", {
    size: 34,
    style: "fill: var(--video-text-2)",
    anchor: "end",
    minor: true,
  });
  M.set([yl, xl], { opacity: 0 });
  M.appear(tl, [yl, xl], tt + 1.2, { dur: 0.4 });

  // P: fixed when the pen goes back
  const pLine = M.svg(
    "line",
    { x1: 1000, y1: yP, x2: ax, y2: yP, style: "stroke: var(--video-accent); stroke-width: 6" },
    P.svg,
  );
  M.prepDraw([pLine]);
  M.drawOn(tl, [pLine], w("fixed"), 0.7, 0);
  const pLab = stext(P, ax + 12, yP + 44, "P, production effort", {
    size: 32,
    style: "fill: var(--video-accent-2)",
    minor: true,
  });
  M.set(pLab, { opacity: 0 });
  M.appear(tl, pLab, w("pen"), { dur: 0.4 });

  // A: a step at every reading, ticked on the strip below
  const cost = [3.2, 2.1, 4.1, 2.6, 3.4, 1.9, 2.8];
  const xs = cost.map((_, k) => ax + 115 * (k + 1));
  const tFirst = w("reading");
  const tick = cost.map((_, k) => tFirst + 0.45 * k);
  const aPath = M.svg(
    "path",
    {
      d: "",
      style: "fill: none; stroke: var(--video-text); stroke-width: 5; stroke-linejoin: round",
    },
    P.svg,
  );
  const eo = M.ease("out-cubic");
  const tA = w("Its");
  tl.draw((t) => {
    if (t < tA) return aPath.setAttribute("d", "");
    const lead = eo(M.clamp((t - tA) / 0.4, 0, 1));
    let d = `M ${ax} ${base} H ${ax + (xs[0] - ax) * lead}`;
    let acc = 0;
    for (let k = 0; k < cost.length; k++) {
      if (t < tick[k]) break;
      const p = eo(M.clamp((t - tick[k]) / 0.3, 0, 1));
      acc += cost[k] * p;
      d += ` V ${(base - acc * u).toFixed(1)}`;
      const nx = k + 1 < xs.length ? xs[k + 1] : 1000;
      d += ` H ${(xs[k] + (nx - xs[k]) * eo(M.clamp((t - tick[k] - 0.15) / 0.3, 0, 1))).toFixed(1)}`;
      if (p < 1) break;
    }
    aPath.setAttribute("d", d);
  });
  const aLab = stext(P, 1000, base - 20.1 * u - 18, "A, every reading to date", {
    size: 36,
    anchor: "end",
    minor: true,
  });
  M.set(aLab, { opacity: 0 });
  M.appear(tl, aLab, tick[6] + 0.2, { dur: 0.4 });

  // the tally strip, a box a reading
  const strip = M.svg("g", {}, P.svg);
  xs.forEach((x) => rect(strip, x - 40, 780, 80, 70, ST.card));
  M.set(strip, { opacity: 0 });
  M.appear(tl, strip, tA - 0.3, { dur: 0.4 });
  const sLab = stext(P, ax, 900, "Tally strip, ticked at each reading", {
    size: 34,
    style: "fill: var(--video-text-2)",
    minor: true,
  });
  M.set(sLab, { opacity: 0 });
  M.appear(tl, sLab, tA, { dur: 0.4 });
  const ticks = xs.map((x) =>
    M.svg(
      "path",
      {
        d: `M ${x - 18} ${828} L ${x + 18} ${800}`,
        style: "fill: none; stroke: var(--video-text); stroke-width: 5; stroke-linecap: round",
      },
      P.svg,
    ),
  );
  M.prepDraw(ticks);
  ticks.forEach((tk, k) => M.drawOn(tl, [tk], tick[k] - 0.05, 0.2, 0));

  // the crossover, at the third reading
  const cx = xs[2];
  const cdot = M.svg("circle", { cx, cy: yP, r: 16, style: ST.gold }, P.svg);
  const cLab = stext(P, cx + 26, yP + 56, "crossover", {
    size: 40,
    weight: 500,
    style: "fill: var(--video-accent-2)",
    minor: true,
  });
  M.set([cdot, cLab], { opacity: 0 });
  M.appear(tl, cdot, tick[2] + 0.2, { dur: 0.3, scale: 0.3, y: 0 });
  M.appear(tl, cLab, tick[2] + 0.3, { dur: 0.4 });

  // the joined sample: one mark a note, gold once it has cost its readers more
  const accY = 980;
  const accs = ACCOUNTS.map(([name, n, pct], k) => {
    const x = [70, 540, 810][k];
    const lab = stext(P, x, accY, name, {
      size: 34,
      style: "fill: var(--video-text-2)",
      minor: true,
    });
    const fig = stext(P, x, accY + 82, pct, {
      size: 70,
      weight: 300,
      style: k === 2 ? ST.gold : ST.ink,
    });
    M.set([lab, fig], { opacity: 0 });
    return { lab, fig, n };
  });
  const cols = 94;
  const pitch = 10;
  const gx0 = 70;
  const gy0 = 1110;
  const gold = world.tok("--video-accent");
  const muted = world.tok("--hairline");
  const ink = world.tok("--muted");
  const tAcc = [w6("seven"), w6("writer") + 0.4, w6("sixtynine")];
  const tGrid = t0 + 1.6;
  const fillTo = (t) => {
    let n = 0;
    ACCOUNTS.forEach(([, c], k) => {
      const p = M.ease("in-out-quad")(M.clamp((t - tAcc[k]) / 0.9, 0, 1));
      if (p > 0) n = M.lerp(k ? ACCOUNTS[k - 1][1] : 0, c, p);
    });
    return Math.round(n);
  };
  C.canvas(
    tl,
    P.el,
    (g, t) => {
      if (t < tGrid) return;
      const shown = Math.round(JOINED * eo(M.clamp((t - tGrid) / 0.8, 0, 1)));
      const gold_n = fillTo(t);
      for (let i = 0; i < shown; i++) {
        g.fillStyle = i < gold_n ? gold : i < JOINED ? ink : muted;
        g.fillRect(gx0 + (i % cols) * pitch, gy0 - 1100 + Math.floor(i / cols) * pitch, 7, 7);
      }
    },
    { x: 0, y: 1100, w: W, h: 440 },
  );
  const gLab = stext(P, 70, 1590, "3,912 notes, every reading tallied, in 24 households", {
    size: 34,
    style: "fill: var(--video-text-2)",
    minor: true,
  });
  M.set(gLab, { opacity: 0 });
  M.appear(tl, gLab, tGrid + 0.3, { dur: 0.4 });
  const tDrop = w6("One") - 0.6;
  // the crossover drops into the grid's first mark
  thread(
    tl,
    `M ${W + cx} ${H + yP} L ${W + cx} ${H + gy0 + 4}`,
    tDrop,
    0.8,
  );
  accs.forEach((a, k) => {
    M.appear(tl, [a.lab, a.fig], tAcc[k], { dur: 0.45 });
  });
  world.sixtyNine = { x: W + 810, y: H + accY + 50 };
  return [];
}

// ----------------------------------------------- D: the trial (Chapter 12)
export function trial(ctx) {
  const { tl, T, t0, b } = ctx;
  showHide(ctx);
  const P = world.panels.D;
  const L = b.line;
  const w = (s, n) => T.word(L, s, n);
  const tt = t0 + 0.1;
  pan(tl, "D", tt, 1.2);
  const kDk = kicker(P, "Chapter 12 · Parity in the House");
  M.set(kDk, { opacity: 0 });
  M.appear(tl, kDk, tt + 0.8, { dur: 0.4 });

  // the bars: slop by retirement under each condition
  const base = 1390;
  const k = 7;
  const xs = [230, 540, 850];
  const bw = 200;
  // the thread brings the cumulative share across to the usual condition
  const top0 = base - TRIAL[0][1] * k;
  thread(
    tl,
    `M ${world.sixtyNine.x} ${world.sixtyNine.y} C ${world.sixtyNine.x - 500} ${world.sixtyNine.y - 200} ${xs[0] + 600} ${ctx.H + top0} ${xs[0]} ${ctx.H + top0}`,
    tt,
    1.2,
  );

  // Withdraw: a strip of boxes; whoever fills the last takes the note down
  const note = M.svg("g", {}, P.svg);
  rect(note, 300, 150, 480, 300, ST.card, 4);
  M.svg("circle", { cx: 540, cy: 150, r: 16, style: ST.ink }, note);
  for (const [y, x2] of [
    [230, 700],
    [290, 640],
    [350, 560],
  ])
    M.svg("line", { x1: 360, y1: y, x2, y2: y, style: ST.hair }, note);
  const boxes = [0, 1, 2, 3].map((n) => rect(note, 340 + n * 100, 470, 100, 80, ST.card));
  const fills = boxes.map((_, n) =>
    M.svg(
      "path",
      {
        d: `M ${370 + n * 100} ${520} L ${410 + n * 100} ${495}`,
        style: "fill: none; stroke: var(--video-text); stroke-width: 5; stroke-linecap: round",
      },
      note,
    ),
  );
  const last = rect(note, 643, 473, 94, 74, ST.gold);
  M.set(last, { opacity: 0 });
  const wLab = stext(P, 540, 620, "Withdraw: one box for every three seconds of dock time", {
    size: 34,
    anchor: "middle",
    style: "fill: var(--video-text-2)",
    minor: true,
  });
  M.set([note, wLab], { opacity: 0 });
  M.appear(tl, note, tt + 1.0, { dur: 0.5 });
  M.appear(tl, wLab, tt + 1.3, { dur: 0.4 });
  M.prepDraw(fills);
  const tks = [w("readers"), w("had"), w("spent")];
  tks.forEach((t, n) => M.drawOn(tl, [fills[n]], t, 0.2, 0));
  const tLast = w("writer");
  tl.to(last, { opacity: 1 }, tLast, { dur: 0.25 });
  const tDown = w("spent", 2) + 0.15;
  tl.to(note, { y: 30, opacity: 0.18 }, tDown, { dur: 0.7, ease: "in-cubic" });
  const dLab = stext(P, 540, 700, "Withdrawn at a full strip", {
    size: 40,
    weight: 500,
    anchor: "middle",
    style: "fill: var(--video-accent-2)",
  });
  M.set(dLab, { opacity: 0 });
  world.minor.push(dLab);
  M.appear(tl, dLab, tDown + 0.45, { dur: 0.4 });

  const cap = stext(P, 70, 800, "Slop by retirement, share of notes", {
    size: 34,
    style: "fill: var(--video-text-2)",
    minor: true,
  });
  M.set(cap, { opacity: 0 });
  M.appear(tl, cap, tt + 1.3, { dur: 0.4 });
  M.svg("line", { x1: 70, y1: base, x2: 1010, y2: base, style: ST.line }, P.svg);
  const tBar = [w("sixtyeight"), w("point") + 0.15, w("six", 2)];
  TRIAL.forEach(([name, pct, lapses], n) => {
    const h = pct * k;
    const bar = rect(
      P.svg,
      xs[n] - bw / 2,
      base - h,
      bw,
      h,
      n === 2 ? ST.gold : "fill: var(--rule)",
    );
    M.set(bar, { scaleY: 0, transformOrigin: "50% 100%", opacity: 0 });
    tl.to(bar, { opacity: 1 }, tBar[n], { dur: 0.15 });
    tl.to(bar, { scaleY: 1 }, tBar[n], { dur: 0.6, ease: "out-cubic" });
    const val = stext(P, xs[n], base - h - 22, `${pct.toFixed(1)}%`, {
      size: 64,
      weight: 300,
      anchor: "middle",
      style: n === 2 ? ST.gold : ST.ink,
    });
    const lab = stext(P, xs[n], base + 60, name, { size: 44, anchor: "middle" });
    const lap = stext(P, xs[n], base + 112, `${lapses} lapses`, {
      size: 34,
      anchor: "middle",
      style: "fill: var(--video-text-2)",
      minor: true,
    });
    world.minor.push(lab);
    M.set([val, lab, lap], { opacity: 0 });
    M.appear(tl, lab, tt + 1.5 + n * 0.15, { dur: 0.4 });
    M.appear(tl, lap, tt + 1.8 + n * 0.15, { dur: 0.4 });
    M.appear(tl, val, tBar[n] + 0.35, { dur: 0.4 });
  });
  return [];
}

// ------------------------------------------- the whole canvas, and the Rule
export function parity(ctx) {
  const { tl, T, t0, t1, b, scene, W, H } = ctx;
  showHide(ctx);
  const L = b.line;
  const w = (s, n) => T.word(L, s, n);
  // the small type goes, and the camera pulls back to all four panels
  tl.to(world.minor, { opacity: 0 }, t0, { dur: 0.4 });
  tl.sample(
    world.cam,
    t0 + 0.05,
    1.6,
    (p) => {
      const s = Math.exp(M.lerp(Math.log(1), Math.log(0.5), p));
      // the world point at the frame's centre runs from panel D's centre to
      // the canvas's, while the scale falls logarithmically
      const fx = M.lerp(W / 2, W, p);
      const fy = M.lerp(1.5 * H, H, p);
      return { x: W / 2 - fx * s, y: H / 2 - fy * s, scale: s };
    },
    { ease: "in-out-cubic", step: 0.02 },
  );
  // the Rule, over the canvas held back
  const tRule = w("state") - 0.5;
  tl.to(world.cam, { opacity: 0.07 }, tRule, { dur: 0.5 });
  const els = [];
  const k1 = text(scene, "kicker", "The Parity Rule", { fontSize: "32px", width: `${W - 140}px` });
  const k2 = text(scene, "", "Commences 1 January 2027", {
    fontSize: "44px",
    fontWeight: "300",
    width: `${W - 140}px`,
  });
  M.set(k1, { x: 70, y: 190, opacity: 0 });
  M.set(k2, { x: 70, y: 240, opacity: 0 });
  M.appear(tl, [k1, k2], tRule + 0.2, { dur: 0.5 });
  els.push(k1, k2);
  const rules = [
    ["Declared effort", "the time spent producing it, on its first page", w("state")],
    ["Reading register", "each reader enters the time spent at every reading", w("producing")],
    [
      "Withdrawn",
      "when the register exceeds the declared effort, and issued again only by being written again",
      w("withdrawn"),
    ],
  ];
  let y = 380;
  rules.forEach(([title, body, at], n) => {
    const card = text(scene, "card", "", { width: `${W - 140}px` });
    M.el("div", { class: "card-num", text: String(n + 1).padStart(2, "0") }, card);
    const bd = M.el("div", { class: "card-body" }, card);
    M.el("div", { class: "card-title", text: title }, bd);
    M.el("div", { class: "card-text", text: body }, bd);
    Object.assign(bd.querySelector(".card-text").style, { fontSize: "36px", textWrap: "balance" });
    M.set(card, { x: 70, y, opacity: 0 });
    y += card.offsetHeight + 50;
    M.appear(tl, card, at, { dur: 0.5 });
    els.push(card);
  });
  const own = text(scene, "", "", { width: `${W - 140}px` });
  M.el("div", { class: "kicker", text: "This thesis", style: { fontSize: "32px" } }, own);
  M.el(
    "div",
    {
      text: "Declared effort: 1,460 hours",
      style: {
        fontSize: "64px",
        fontWeight: "300",
        color: "var(--video-accent)",
        marginTop: "12px",
      },
    },
    own,
  );
  M.set(own, { x: 70, y: Math.max(y + 30, 1250), opacity: 0 });
  M.appear(tl, own, w("once"), { dur: 0.5 });
  els.push(own);
  void t1;
  return [world.root, ...els];
}
