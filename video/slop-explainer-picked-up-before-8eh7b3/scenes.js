// The drawn scenes of "Picked Up Before the Peak, Explained" (spec.json names them).
//
// One drawing carries the whole video: the house in plan, eight pens, each a
// nest strip over a litter floor ruled in one-metre cells. It is made by the
// first scene, never moves, and is cleared by the last. Under it sits a layer
// panel, as a mapping tool has one: five named layers with tick boxes, worked
// by a drawn cursor. Every layer is something the poster measured.
//
// What is the poster's (slop-poster-floor-eggs-in-cg22p0): each pen's round
// and its floor-egg share in weeks 19-20 and 31-32 (PENS, read from the vector
// paths of its figure), and every number and label on screen: 8 pens, 4:4,
// 08:00 and 13:00, weeks 19-32, 784 pen-days, about 7% (pens 5.9-8.4%), 0.7%
// and 3.0%, 61%, the six cells used most in week 19, "floor eggs collected".
// An egg mark is 0.1% of a pen's eggs laid, so every count is the poster's.
// What is schematic, from a seeded generator: which cell a mark sits in, held
// to the poster's one spatial result (in the 13:00 pens 72 of 118 late marks,
// 61%, sit in that pen's six most-used cells); which six cells those are; and
// the plan itself, twelve cells by four, which carries no dimensions because
// the poster gives none. The six-cell layer is drawn for the 13:00 pens only:
// the poster reports it for no others.

import * as M from "./kit/motion/motion.js";
import * as C from "./kit/motion/canvas.js";

// pen, round (hour), floor eggs as % of eggs laid: weeks 19-20, weeks 31-32
const PENS = [
  { n: 1, round: 8, early: 6.8, late: 0.6 },
  { n: 2, round: 13, early: 7.2, late: 3.1 },
  { n: 3, round: 8, early: 8.1, late: 0.9 },
  { n: 4, round: 13, early: 6.5, late: 2.4 },
  { n: 5, round: 13, early: 8.4, late: 3.6 },
  { n: 6, round: 8, early: 5.9, late: 0.4 },
  { n: 7, round: 13, early: 6.1, late: 2.7 },
  { n: 8, round: 8, early: 7.4, late: 0.8 },
];
// late marks inside the six most-used cells, 13:00 pens: 72 of 118, the poster's 61%
const INSIDE = { 2: 19, 4: 15, 5: 22, 7: 16 };
// the six cells each pen used most at the start, [column, row]: corners and walls
const HOT = {
  1: [
    [0, 3],
    [1, 3],
    [0, 2],
    [11, 3],
    [11, 2],
    [10, 3],
  ],
  2: [
    [0, 0],
    [1, 0],
    [0, 1],
    [6, 3],
    [7, 3],
    [11, 3],
  ],
  3: [
    [11, 0],
    [10, 0],
    [11, 1],
    [0, 3],
    [1, 3],
    [5, 3],
  ],
  4: [
    [0, 3],
    [0, 2],
    [1, 3],
    [2, 3],
    [11, 0],
    [11, 1],
  ],
  5: [
    [11, 3],
    [10, 3],
    [11, 2],
    [0, 0],
    [0, 1],
    [4, 3],
  ],
  6: [
    [0, 0],
    [1, 0],
    [11, 3],
    [10, 3],
    [9, 3],
    [11, 2],
  ],
  7: [
    [0, 3],
    [1, 3],
    [0, 2],
    [11, 3],
    [10, 3],
    [6, 0],
  ],
  8: [
    [11, 0],
    [11, 1],
    [10, 0],
    [0, 3],
    [1, 3],
    [0, 2],
  ],
};
const COLS = 12;
const ROWS = 4;
const pct = (v) => `${v.toFixed(1)}%`;
const hhmm = (h) => `${String(h).padStart(2, "0")}:00`;

// ------------------------------------------------------------------ the marks
// Where each egg mark sits: counts are the poster's, cells are seeded.
function marks(pen) {
  const r = C.rng(4100 + pen.n * 17);
  const key = (c, w) => c * ROWS + w;
  const hot = HOT[pen.n];
  const isHot = new Set(hot.map(([c, w]) => key(c, w)));
  const cells = [];
  for (let c = 0; c < COLS; c++) for (let w = 0; w < ROWS; w++) cells.push([c, w]);
  const cold = cells.filter(([c, w]) => !isHot.has(key(c, w)));
  const edge = ([c, w]) => (c === 0 || c === COLS - 1 || w === 0 || w === ROWS - 1 ? 1.7 : 1);
  const pick = (pool, weight) => {
    const total = pool.reduce((s, x) => s + weight(x), 0);
    let at = r() * total;
    for (const x of pool) {
      at -= weight(x);
      if (at <= 0) return x;
    }
    return pool.at(-1);
  };
  const shuffle = (a) => {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  // weeks 19-20: the six cells hold the most, every other cell fewer than any of them
  const nEarly = Math.round(pen.early * 10);
  const hotTotal = Math.round(nEarly * 0.46);
  const base = Math.floor(hotTotal / 6);
  const early = new Map();
  shuffle(hot.slice()).forEach(([c, w], i) =>
    early.set(key(c, w), base + (i < hotTotal - base * 6 ? 1 : 0)),
  );
  const cap = Math.min(3, base - 1);
  for (let k = 0; k < nEarly - hotTotal; k++) {
    const open = cold.filter(([c, w]) => (early.get(key(c, w)) ?? 0) < cap);
    const [c, w] = pick(open, edge);
    early.set(key(c, w), (early.get(key(c, w)) ?? 0) + 1);
  }

  // weeks 31-32
  const nLate = Math.round(pen.late * 10);
  const late = new Map();
  if (pen.round === 13) {
    hot.forEach(([c, w]) => late.set(key(c, w), 2));
    for (let k = 0; k < INSIDE[pen.n] - 12; k++) {
      const open = hot.filter(([c, w]) => late.get(key(c, w)) < 4);
      const [c, w] = pick(open, () => 1);
      late.set(key(c, w), late.get(key(c, w)) + 1);
    }
    for (let k = 0; k < nLate - INSIDE[pen.n]; k++) {
      const open = cold.filter(([c, w]) => !late.has(key(c, w)));
      const [c, w] = pick(open, edge);
      late.set(key(c, w), 1);
    }
  } else {
    for (let k = 0; k < nLate; k++) {
      const open = cells.filter(([c, w]) => !late.has(key(c, w)));
      const [c, w] = pick(open, () => 1);
      late.set(key(c, w), 1);
    }
  }

  // n points in a cell (in cell widths, about its centre), none closer than `gap`
  const scatter = (n, half, gap) => {
    const pts = [];
    let tries = 0;
    let g = gap;
    while (pts.length < n) {
      const p = [(r() * 2 - 1) * half, (r() * 2 - 1) * half];
      if (pts.every((o) => Math.hypot(o[0] - p[0], o[1] - p[1]) >= g)) pts.push(p);
      else if (++tries > 80) {
        g *= 0.92;
        tries = 0;
      }
    }
    return pts;
  };

  const out = { early: [], late: [] };
  for (const [c, w] of cells) {
    const k = key(c, w);
    const nEarlyHere = early.get(k) ?? 0;
    scatter(nEarlyHere, 0.36, 0.25).forEach(([dx, dy]) =>
      out.early.push({ c, w, dx, dy, rot: (r() - 0.5) * 1.4, d: r() }),
    );
    const n = late.get(k) ?? 0;
    scatter(n, 0.29, 0.35).forEach(([dx, dy]) =>
      out.late.push({
        c,
        w,
        dx,
        dy,
        rot: (r() - 0.5) * 1.4,
        d: r(),
        hot: pen.round === 13 && isHot.has(k),
      }),
    );
  }
  return out;
}

// ------------------------------------------------------------------ helpers
function label(parent, s, o = {}) {
  const {
    x = 0,
    y = 0,
    size = 34,
    weight = 400,
    color = "var(--video-text)",
    align = "left",
    width = 900,
    wrap = false,
    upper = false,
    shown = false,
  } = o;
  const d = M.el("div", { class: "layer", text: s }, parent);
  // marks and the cursor pass over the type: the layout audit need not flag each
  d.setAttribute("data-layout-allow-occlusion", "");
  Object.assign(d.style, {
    fontSize: `${size}px`,
    fontWeight: String(weight),
    color,
    whiteSpace: wrap ? "pre-line" : "nowrap",
    lineHeight: "1.25",
    fontVariantNumeric: "tabular-nums",
    textAlign: align,
    width: `${width}px`,
  });
  if (upper) Object.assign(d.style, { textTransform: "uppercase", letterSpacing: "0.08em" });
  const left = align === "right" ? x - width : align === "center" ? x - width / 2 : x;
  M.set(d, { x: left, y, opacity: shown ? 1 : 0 });
  return d;
}

function svgIn(parent, w, h) {
  const s = M.svg("svg", { width: w, height: h, viewBox: `0 0 ${w} ${h}` }, parent);
  Object.assign(s.style, { position: "absolute", left: "0", top: "0", overflow: "visible" });
  return s;
}
const stroke = (el, color, w, extra = {}) => {
  Object.assign(el.style, {
    stroke: color,
    strokeWidth: `${w}px`,
    fill: "none",
    strokeLinecap: "round",
    strokeLinejoin: "round",
    ...extra,
  });
  return el;
};

const fadeIn = (tl, els, at, dur = 0.4) =>
  tl.to(els, { opacity: 1 }, at, { dur, ease: "out-cubic" });
const fadeOut = (tl, els, at, dur = 0.3) =>
  tl.to(els, { opacity: 0 }, at, { dur, ease: "in-cubic" });

// a layer's level at t from its on and off events: 0 before the first
function level(events, t, d = 0, rise = 0.3, fall = 0.2) {
  let e = null;
  for (const x of events) if (x.t <= t) e = x;
  if (!e) return 0;
  if (e.on) return M.clamp((t - e.t - d * (e.spread ?? 0.4)) / rise, 0, 1);
  return 1 - M.clamp((t - e.t - d * 0.12) / fall, 0, 1);
}

// a number that counts to its value from `at`
function countUp(tl, el, value, at, dur, show) {
  const e = M.ease("out-cubic");
  tl.draw((t) => {
    el.textContent = show(value * e(M.clamp((t - at) / dur, 0, 1)));
  });
}

// who is speaking: headshot and name, top right
function speaker({ scene, img, tl, W }, ref, name, at, until) {
  const chip = M.layer(scene, 0, 20);
  const size = 92;
  const face = img(ref);
  face.classList.add("headshot");
  Object.assign(face.style, {
    position: "absolute",
    left: `${W - 40 - size}px`,
    top: "0px",
    width: `${size}px`,
    height: `${size}px`,
  });
  chip.appendChild(face);
  label(chip, name, {
    x: W - 40 - size - 20,
    y: 26,
    size: 32,
    weight: 500,
    align: "right",
    width: 420,
    shown: true,
  });
  M.set(chip, { opacity: 0 });
  M.appear(tl, chip, at, { dur: 0.45, y: 10 });
  fadeOut(tl, chip, until, 0.35);
  return chip;
}

// a drawn pointer, its tip at the layer's origin, and its moves
function pointer(tl, scene) {
  const c = M.layer(scene, 0, 0);
  c.setAttribute("data-layout-allow-occlusion", "");
  const s = M.svg("svg", { width: 60, height: 72, viewBox: "-3 -3 60 72" }, c);
  Object.assign(s.style, { position: "absolute", left: "-3px", top: "-3px", overflow: "visible" });
  const p = M.svg("path", { d: "M0 0 L0 50 L12.5 38.5 L21.5 59 L30.5 55 L21.5 35 L38 35 Z" }, s);
  Object.assign(p.style, {
    fill: "var(--video-text)",
    stroke: "var(--video-ground)",
    strokeWidth: "3px",
    strokeLinejoin: "round",
  });
  c.style.zIndex = "100";
  M.set(c, { opacity: 0, transformOrigin: "0 0" });
  let at = { x: 0, y: 0 };
  return {
    el: c,
    show(pt, t) {
      tl.set(c, { x: pt.x, y: pt.y }, t - 0.02);
      tl.to(c, { opacity: 1 }, t, { dur: 0.25 });
      at = { ...pt };
    },
    move(to, t, dur = 0.4) {
      const from = { ...at };
      const bow = Math.min(36, Math.hypot(to.x - from.x, to.y - from.y) * 0.1);
      tl.sample(
        c,
        t,
        dur,
        (q) => ({
          x: M.lerp(from.x, to.x, q),
          y: M.lerp(from.y, to.y, q) - bow * Math.sin(Math.PI * q),
        }),
        { ease: "in-out-cubic", step: 0.02 },
      );
      at = { ...to };
    },
    press(t) {
      tl.to(c, { scale: 0.82 }, t - 0.08, { dur: 0.08, ease: "in-quad" });
      tl.to(c, { scale: 1 }, t + 0.03, { dur: 0.16, ease: "out-quad" });
      const ring = M.layer(scene, at.x - 34, at.y - 34);
      Object.assign(ring.style, {
        width: "68px",
        height: "68px",
        borderRadius: "50%",
        border: "3px solid var(--video-accent)",
        zIndex: "99",
        boxSizing: "border-box",
      });
      ring.setAttribute("data-layout-allow-occlusion", "");
      M.set(ring, { opacity: 0, scale: 0.3, transformOrigin: "50% 50%" });
      tl.to(ring, { opacity: 0.9 }, t, { dur: 0.05 });
      tl.to(ring, { scale: 1 }, t, { dur: 0.4, ease: "out-cubic" });
      tl.to(ring, { opacity: 0 }, t + 0.12, { dur: 0.3 });
    },
    get at() {
      return { ...at };
    },
    set at(p) {
      at = { ...p };
    },
  };
}

// ------------------------------------------------------------------ shared
let SH = null;

function shared(ctx) {
  if (SH) return SH;
  const { scene, tl, S, W, H } = ctx;
  const cs = getComputedStyle(S.root);
  const INK = cs.getPropertyValue("--video-text").trim();
  const GOLD = cs.getPropertyValue("--video-accent").trim();
  const GROUND = cs.getPropertyValue("--video-ground").trim();

  // ---- the plan: two pens across, four down ----
  const mX = 40;
  const gapX = 40;
  const CELL = Math.floor((W - 2 * mX - gapX) / (2 * COLS));
  const penW = CELL * COLS;
  const LAB = 46; // a pen's name, round and figures, over its box
  const NEST = 24;
  const boxH = NEST + ROWS * CELL;
  const HOUSE_Y = 128;
  const pitch = LAB + boxH + 12;
  const houseH = 4 * pitch - 12;
  const PANEL_Y = HOUSE_Y + houseH + 18;
  const ROW_H = 62;
  const READ_Y = PANEL_Y + 5 * ROW_H + 22;

  const all = [];
  const top = (el) => {
    all.push(el);
    return el;
  };

  // the heading and its key
  const head = top(M.layer(scene, 0, 0));
  const title = label(head, "Aviary house · 8 pens", {
    x: mX,
    y: 26,
    size: 30,
    weight: 600,
    upper: true,
    color: "var(--video-accent-2)",
  });
  const key = M.layer(head, mX, 76);
  const ks = svgIn(key, 420, 40);
  const kn = M.svg("path", { d: "M2 8 H46 V30 H2 Z M24 8 V30" }, ks);
  stroke(kn, "var(--rule)", 2.5);
  label(key, "nests", { x: 58, y: 0, size: 30, shown: true, color: "var(--video-text-2)" });
  const kl = M.svg("path", { d: "M176 5 H206 V35 H176 Z" }, ks);
  stroke(kl, "var(--muted)", 2);
  label(key, "litter floor", {
    x: 218,
    y: 0,
    size: 30,
    shown: true,
    color: "var(--video-text-2)",
  });
  M.set(key, { opacity: 0 });

  // the pens
  const pens = PENS.map((pen, i) => {
    const px = mX + (i % 2) * (penW + gapX);
    const py = HOUSE_Y + Math.floor(i / 2) * pitch;
    const el = top(M.layer(scene, px, py));
    const s = svgIn(el, penW, LAB + boxH);
    const box = M.svg("rect", { x: 0, y: LAB, width: penW, height: boxH }, s);
    stroke(box, "var(--rule)", 3, { strokeLinecap: "square" });
    let nd = `M0 ${LAB + NEST} H${penW}`;
    for (let k = 1; k < COLS; k++) nd += ` M${k * CELL} ${LAB} V${LAB + NEST}`;
    const nests = M.svg("path", { d: nd }, s);
    stroke(nests, "var(--rule)", 2);
    let gd = "";
    for (let k = 1; k < COLS; k++) gd += `M${k * CELL} ${LAB + NEST} V${LAB + boxH} `;
    for (let k = 1; k < ROWS; k++) gd += `M0 ${LAB + NEST + k * CELL} H${penW} `;
    const grid = M.svg("path", { d: gd.trim() }, s);
    stroke(grid, "var(--hairline)", 1.5);
    M.prepDraw([box, nests, grid]);
    M.set(el, { opacity: 0 });

    // the six cells this pen used most in week 19, hatched (13:00 pens)
    const hatch =
      pen.round === 13
        ? HOT[pen.n].map(([c, w]) => {
            const g = M.svg("g", {}, s);
            const x0 = c * CELL;
            const y0 = LAB + NEST + w * CELL;
            let d = "";
            for (let k = -CELL + 8; k < CELL; k += 8) {
              const a = Math.max(0, k);
              const b = Math.min(CELL, CELL + k);
              d += `M${x0 + a} ${y0 + a - k} L${x0 + b} ${y0 + b - k} `;
            }
            stroke(M.svg("path", { d: d.trim() }, g), "var(--muted)", 1.6, {
              strokeLinecap: "butt",
            });
            const r = M.svg(
              "rect",
              { x: x0 + 1.5, y: y0 + 1.5, width: CELL - 3, height: CELL - 3 },
              g,
            );
            stroke(r, "var(--video-text)", 3, { strokeLinejoin: "miter" });
            M.set(g, { opacity: 0, transformOrigin: "50% 50%" });
            return g;
          })
        : [];

    const name = label(el, `Pen ${pen.n}`, { x: 0, y: 0, size: 34, weight: 500 });
    const flag = label(el, hhmm(pen.round), { x: 104, y: 3, size: 30, weight: 500, width: 100 });
    Object.assign(flag.style, {
      textAlign: "center",
      lineHeight: "34px",
      border: "2px solid var(--video-text)",
      boxSizing: "border-box",
      width: "100px",
      ...(pen.round === 13
        ? { background: "var(--video-text)", color: "var(--video-ground)" }
        : { background: "var(--video-ground)" }),
    });
    M.set(flag, { transformOrigin: "50% 50%" });
    // the daily sheet's tick
    const ts = svgIn(el, penW, LAB);
    const tick = M.svg("path", { d: "M222 22 L232 32 L250 9" }, ts);
    stroke(tick, "var(--video-text)", 5);
    M.set(tick, { opacity: 0, transformOrigin: "50% 50%" });
    const figEarly = label(el, pct(pen.early), {
      x: 374,
      y: 2,
      size: 32,
      align: "right",
      width: 110,
      color: "var(--video-text-2)",
    });
    const figLate = label(el, pct(pen.late), {
      x: penW,
      y: 2,
      size: 32,
      weight: 600,
      align: "right",
      width: 100,
    });
    return {
      ...pen,
      i,
      el,
      px,
      py,
      box,
      nests,
      grid,
      hatch,
      name,
      flag,
      tick,
      figEarly,
      figLate,
      marks: marks(pen),
    };
  });
  const am = pens.filter((p) => p.round === 8);
  const pm = pens.filter((p) => p.round === 13);

  // ---- the egg marks: two canvases over the plan ----
  const ev = { early: [], late: [], hatch: [], dim: [] };
  const dimmed = (t) => {
    let v = 0;
    for (const e of ev.dim)
      if (e.t <= t) {
        const p = C.phase(t, e.t, 0.5, "out-cubic");
        v = e.on ? p : 1 - p;
      }
    return v;
  };
  const back = M.ease("out-back(1.4)");
  const at = (pen, m) => [
    pen.px + (m.c + 0.5 + m.dx) * CELL,
    pen.py + LAB + NEST + (m.w + 0.5 + m.dy) * CELL,
  ];
  const cw = W;
  const ch = PANEL_Y - 8;
  const early = C.canvas(
    tl,
    scene,
    (c, t) => {
      if (level(ev.early, t, 1, 0.3, 0.2) <= 0 && level(ev.early, t, 0, 0.3, 0.2) <= 0) return;
      const dim = 1 - 0.65 * dimmed(t);
      c.strokeStyle = INK;
      c.lineWidth = 1.7;
      for (const pen of pens) {
        c.globalAlpha = 0.85 * (pen.round === 8 ? dim : 1);
        for (const m of pen.marks.early) {
          const v = level(ev.early, t, (pen.i / 7) * 0.7 + m.d * 0.3);
          if (v <= 0) continue;
          const k = back(v);
          const [x, y] = at(pen, m);
          c.beginPath();
          c.ellipse(x, y, 4.3 * k, 5.4 * k, m.rot, 0, Math.PI * 2);
          c.stroke();
        }
      }
    },
    { x: 0, y: 0, w: cw, h: ch },
  );
  const late = C.canvas(
    tl,
    scene,
    (c, t) => {
      const gold = level(ev.hatch, t, 0, 0.4, 0.35);
      const dim = 1 - 0.65 * dimmed(t);
      for (const pen of pens) {
        const a = pen.round === 8 ? dim : 1;
        for (const m of pen.marks.late) {
          const v = level(ev.late, t, m.d);
          if (v <= 0) continue;
          const g = m.hot ? gold : 0;
          const k = back(v) * (1 + 0.14 * g);
          const [x, y] = at(pen, m);
          c.beginPath();
          c.ellipse(x, y, 5.1 * k, 6.4 * k, m.rot, 0, Math.PI * 2);
          c.globalAlpha = a;
          if (g > 0) {
            c.lineWidth = 2.4;
            c.strokeStyle = GROUND;
            c.globalAlpha = a * g;
            c.stroke();
          }
          if (g < 1) {
            c.globalAlpha = a * (1 - g);
            c.fillStyle = INK;
            c.fill();
          }
          if (g > 0) {
            c.globalAlpha = a * g;
            c.fillStyle = GOLD;
            c.fill();
          }
        }
      }
    },
    { x: 0, y: 0, w: cw, h: ch },
  );
  top(early.el);
  top(late.el);
  early.el.setAttribute("data-layout-allow-occlusion", "");
  late.el.setAttribute("data-layout-allow-occlusion", "");

  // ---- the layer panel ----
  const panel = top(M.layer(scene, 0, PANEL_Y));
  const pw = W - 2 * mX;
  const BOX_X = 752;
  const SLIDE_X = 826;
  const SLIDE_W = 130;
  const ps = svgIn(panel, W, 5 * ROW_H + 4);
  let rules = "";
  for (let k = 0; k <= 5; k++) rules += `M${mX} ${k * ROW_H} H${mX + pw} `;
  stroke(M.svg("path", { d: rules.trim() }, ps), "var(--hairline)", 2);
  const NAMES = [
    "Round · 08:00 or 13:00",
    "Floor eggs · weeks 19–20",
    "Floor eggs · weeks 31–32",
    "Six cells used most · week 19",
    "Daily sheet · floor eggs collected",
  ];
  const rows = NAMES.map((name, k) => {
    const y = k * ROW_H;
    const g = M.svg("g", {}, ps);
    const cy = y + ROW_H / 2;
    // the layer's mark, as the plan draws it
    if (k === 0) {
      const f = M.svg("rect", { x: mX + 14, y: cy - 13, width: 46, height: 26 }, g);
      stroke(f, "var(--video-text)", 2.5);
      const h = M.svg("rect", { x: mX + 37, y: cy - 13, width: 23, height: 26 }, g);
      h.style.fill = "var(--video-text)";
    } else if (k === 1 || k === 2) {
      [-13, 13].forEach((dx, j) => {
        const e = M.svg(
          "ellipse",
          {
            cx: mX + 37 + dx,
            cy: cy + (j ? -3 : 3),
            rx: 8.5,
            ry: 10.6,
            transform: `rotate(${j ? 24 : -18} ${mX + 37 + dx} ${cy})`,
          },
          g,
        );
        if (k === 1) stroke(e, "var(--video-text)", 2.5);
        else e.style.fill = "var(--video-text)";
      });
    } else if (k === 3) {
      let d = "";
      const x0 = mX + 20;
      const y0 = cy - 17;
      for (let q = -34 + 8; q < 34; q += 8) {
        const a = Math.max(0, q);
        const b2 = Math.min(34, 34 + q);
        d += `M${x0 + a} ${y0 + a - q} L${x0 + b2} ${y0 + b2 - q} `;
      }
      stroke(M.svg("path", { d: d.trim() }, g), "var(--muted)", 1.6, { strokeLinecap: "butt" });
      stroke(M.svg("rect", { x: x0, y: y0, width: 34, height: 34 }, g), "var(--video-text)", 3, {
        strokeLinejoin: "miter",
      });
    } else {
      stroke(
        M.svg(
          "path",
          { d: `M${mX + 22} ${cy + 2} L${mX + 33} ${cy + 13} L${mX + 54} ${cy - 13}` },
          g,
        ),
        "var(--video-text)",
        5,
      );
    }
    const text = label(panel, name, { x: mX + 82, y: y + 9, size: 34, shown: true });
    const boxG = M.svg("g", {}, ps);
    stroke(
      M.svg("rect", { x: BOX_X, y: cy - 20, width: 40, height: 40 }, boxG),
      "var(--video-text)",
      3,
      { strokeLinejoin: "miter" },
    );
    const check = M.svg(
      "path",
      { d: `M${BOX_X + 9} ${cy + 1} L${BOX_X + 17} ${cy + 9} L${BOX_X + 31} ${cy - 9}` },
      boxG,
    );
    stroke(check, "var(--video-accent)", 5.5);
    M.set(check, { opacity: 0 });
    M.set([g, text], { opacity: 0.45 });
    return { g, text, check, y, cy, pt: { x: BOX_X + 22, y: PANEL_Y + cy + 4 } };
  });
  M.set(panel, { opacity: 0 });

  // the opacity control on the weeks 19-20 row
  const slider = M.layer(panel, SLIDE_X, rows[1].cy);
  const ss = svgIn(slider, SLIDE_W, 4);
  stroke(M.svg("path", { d: `M0 0 H${SLIDE_W}` }, ss), "var(--hairline)", 6);
  const fill = M.el("div", { class: "layer" }, slider);
  Object.assign(fill.style, {
    width: `${SLIDE_W}px`,
    height: "6px",
    top: "-3px",
    background: "var(--video-text)",
    borderRadius: "3px",
  });
  M.set(fill, { transformOrigin: "0 50%" });
  const knob = M.el("div", { class: "layer" }, slider);
  Object.assign(knob.style, {
    width: "30px",
    height: "30px",
    left: "-15px",
    top: "-15px",
    borderRadius: "50%",
    background: "var(--video-ground)",
    border: `4px solid ${INK}`,
    boxSizing: "border-box",
  });
  M.set(knob, { x: SLIDE_W });
  const pctText = label(slider, "100%", {
    x: SLIDE_W + 22,
    y: -19,
    size: 30,
    width: 100,
    shown: true,
  });
  M.set(slider, { opacity: 0 });
  // what the daily sheet counted, on its row
  const sheetCount = label(panel, "784 pen-days", {
    x: W - mX,
    y: rows[4].y + 12,
    size: 30,
    weight: 500,
    align: "right",
    width: 240,
  });

  // ---- the readout under the panel ----
  const read = top(M.layer(scene, 0, READ_Y));
  const r1a = label(read, "Pens randomised 4:4 to an 08:00 or a 13:00 round", {
    x: mX,
    y: 8,
    size: 32,
    color: "var(--video-text-2)",
  });
  const r1b = label(read, "Every floor egg logged by grid cell,\nweeks 19–32: 784 pen-days", {
    x: mX,
    y: 62,
    size: 32,
    wrap: true,
    color: "var(--video-text-2)",
  });
  const big = (s, x, o = {}) =>
    label(read, s, {
      x,
      y: 6,
      size: 124,
      weight: 300,
      color: "var(--video-accent)",
      width: 420,
      ...o,
    });
  const r2 = M.layer(read, 0, 0);
  const r2about = label(r2, "about", {
    x: mX,
    y: 76,
    size: 34,
    shown: true,
    color: "var(--video-text-2)",
  });
  const r2num = big("7%", mX + 108, { shown: true });
  r2.appendChild(r2num);
  const r2text = label(r2, "of eggs laid on the floor,\nweeks 19–20 (pens 5.9–8.4%)", {
    x: mX + 340,
    y: 40,
    size: 34,
    wrap: true,
    shown: true,
  });
  M.set(r2, { opacity: 0 });
  const r3a = M.layer(read, 0, 0);
  const r3aNum = big("0.7%", mX, { shown: true, size: 104, y: 20 });
  r3a.appendChild(r3aNum);
  const r3aLab = label(r3a, "08:00\nround", { x: mX + 276, y: 40, size: 34, wrap: true, shown: true });
  M.set(r3a, { opacity: 0 });
  const r3b = M.layer(read, 0, 0);
  const r3bNum = big("3.0%", W / 2 + 20, { shown: true, size: 104, y: 20 });
  r3b.appendChild(r3bNum);
  const r3bLab = label(r3b, "13:00\nround", {
    x: W / 2 + 296,
    y: 40,
    size: 34,
    wrap: true,
    shown: true,
  });
  M.set(r3b, { opacity: 0 });
  // the inset chart: the 13:00 pens' late floor eggs, and the share in the six cells
  const r4 = M.layer(read, 0, 0);
  const r4num = big("61%", mX, { shown: true });
  r4.appendChild(r4num);
  const BAR_X = mX + 290;
  const BAR_W = W - mX - BAR_X;
  const bar = M.layer(r4, BAR_X, 22);
  Object.assign(bar.style, {
    width: `${BAR_W}px`,
    height: "40px",
    border: "3px solid var(--video-text)",
    boxSizing: "border-box",
  });
  const share = M.el("div", { class: "layer" }, bar);
  Object.assign(share.style, {
    width: `${BAR_W - 6}px`,
    height: "34px",
    background: "var(--video-accent)",
  });
  M.set(share, { scaleX: 0, transformOrigin: "0 50%" });
  const r4text = label(r4, "13:00 pens: late floor eggs in the\nsix cells used most in week 19", {
    x: BAR_X,
    y: 74,
    size: 32,
    wrap: true,
    shown: true,
  });
  M.set(r4num, { opacity: 0 });
  M.set(r4, { opacity: 0 });

  const cursor = pointer(tl, scene);
  top(cursor.el);

  // tick or untick layer k at t: the cursor is on its box by then
  const press = (k, t, on, { travel = 0.36, park = true } = {}) => {
    cursor.move(rows[k].pt, t - travel - 0.06, travel);
    cursor.press(t);
    if (park) cursor.move({ x: rows[k].pt.x + 30, y: rows[k].pt.y + 12 }, t + 0.24, 0.25);
    tl.to(rows[k].check, { opacity: on ? 1 : 0 }, t, { dur: 0.12 });
    tl.to([rows[k].g, rows[k].text], { opacity: on ? 1 : 0.45 }, t, { dur: 0.2 });
  };
  const pulse = (els, t) => {
    tl.to(els, { scale: 1.16 }, t, { dur: 0.18, ease: "out-quad", stagger: 0.05 });
    tl.to(els, { scale: 1 }, t + 0.2, { dur: 0.35, ease: "in-out-quad", stagger: 0.05 });
  };

  SH = {
    INK,
    GOLD,
    W,
    H,
    mX,
    CELL,
    LAB,
    NEST,
    penW,
    PANEL_Y,
    READ_Y,
    SLIDE_X,
    SLIDE_W,
    all,
    title,
    key,
    pens,
    am,
    pm,
    ev,
    early,
    late,
    panel,
    rows,
    slider,
    fill,
    knob,
    pctText,
    sheetCount,
    read,
    r1a,
    r1b,
    r2,
    r2num,
    r3a,
    r3aNum,
    r3aLab,
    r3b,
    r3bNum,
    r3bLab,
    r4,
    r4num,
    share,
    r4text,
    cursor,
    press,
    pulse,
  };
  return SH;
}

const q = (ctx, name) => ctx.cue(ctx.b.cues[name]);

// ------------------------------------------------------------------ scenes
// lines 1 and 2: the house, the panel, the rounds, the one-metre grid
export function house(ctx) {
  const { tl, t0, T, b } = ctx;
  const s = shared(ctx);
  const tA = t0 + 0.45; // once the hero's backdrop has cleared
  M.appear(tl, s.title, tA, { dur: 0.5, y: 10 });
  // the pens draw on in turn, each landing its name
  s.pens.forEach((p, i) => {
    const at = tA + 0.15 + i * 0.3;
    tl.set(p.el, { opacity: 1 }, at);
    M.drawOn(tl, [p.box], at, 0.8, 0);
    M.drawOn(tl, [p.nests], at + 0.45, 0.6, 0);
  });
  fadeIn(tl, s.key, tA + 1.2, 0.5);
  const tPens = q(ctx, "pens");
  s.pens.forEach((p, i) => M.appear(tl, p.name, tPens + i * 0.09, { dur: 0.35, y: 8 }));

  // the panel, all five layers off
  M.appear(tl, s.panel, q(ctx, "panel"), { dur: 0.5, y: 16 });
  const tTick = q(ctx, "tick");
  s.cursor.show({ x: s.rows[0].pt.x + 150, y: s.rows[0].pt.y + 130 }, tTick - 0.9);
  s.press(0, tTick, true, { travel: 0.5 });
  const flags = (ps, at) =>
    ps.forEach((p, i) => {
      M.appear(tl, p.flag, at + i * 0.1, { dur: 0.35, y: 8, scale: 0.8, ease: "out-back(1.4)" });
    });
  flags(s.am, q(ctx, "am"));
  flags(s.pm, q(ctx, "pm"));
  fadeIn(tl, s.r1a, tTick + 0.35, 0.5);

  // line 2: the grid, and one cell of it
  const who = speaker(ctx, b.speaker, b.speakerName, T.start(2) - 0.15, T.end(2) + 0.35);
  s.all.push(who);
  const tGrid = q(ctx, "grid");
  s.pens.forEach((p, i) => M.drawOn(tl, [p.grid], tGrid + i * 0.07, 0.9, 0, "out-quad"));
  fadeIn(tl, s.r1b, tGrid + 0.3, 0.5);
  const tCell = q(ctx, "cell");
  const p1 = s.pens[0];
  const call = M.layer(p1.el, 0, 0);
  const cs = svgIn(call, s.penW, 240);
  const cx0 = 2 * s.CELL;
  const cy0 = s.LAB + s.NEST + 1 * s.CELL;
  const cell = M.svg("rect", { x: cx0, y: cy0, width: s.CELL, height: s.CELL }, cs);
  stroke(cell, "var(--video-accent)", 5, { strokeLinejoin: "miter" });
  cell.style.fill = "var(--video-ground)";
  const plate = label(call, "one-metre grid cell", {
    x: cx0 + s.CELL + 14,
    y: cy0 - 4,
    size: 32,
    weight: 500,
    shown: true,
    width: 310,
  });
  Object.assign(plate.style, {
    background: "var(--video-ground)",
    padding: "2px 12px 4px",
    width: "auto",
    boxShadow: "0 0 0 2px var(--video-accent)",
  });
  M.set(call, { opacity: 0 });
  fadeIn(tl, call, tCell, 0.3);
  M.set(cell, { transformOrigin: "50% 50%" });
  tl.fromTo(cell, { scale: 1.8 }, { scale: 1 }, tCell, { dur: 0.45, ease: "out-cubic" });
  fadeOut(tl, call, T.end(2) + 0.35, 0.35);
  return [];
}

// line 3: the first fortnight, alike in every pen
export function early(ctx) {
  const { tl } = ctx;
  const s = shared(ctx);
  const tTick = q(ctx, "tick");
  fadeOut(tl, [s.r1a, s.r1b], tTick - 0.2, 0.3);
  s.press(1, tTick, true);
  s.ev.early.push({ t: tTick + 0.05, on: true, spread: 1.3 });
  const tFig = q(ctx, "figures");
  s.pens.forEach((p, i) => M.appear(tl, p.figEarly, tFig + i * 0.07, { dur: 0.35, y: 8 }));
  const tSeven = q(ctx, "seven");
  fadeIn(tl, s.r2, tSeven - 0.35, 0.4);
  countUp(tl, s.r2num, 7, tSeven - 0.25, 0.8, (v) => `${Math.round(v)}%`);
  s.tEarlyOn = tTick;
  return [];
}

// line 4: the last fortnight, by round
export function late(ctx) {
  const { tl, T, b } = ctx;
  const s = shared(ctx);
  const tTick = q(ctx, "tick");
  // weeks 19-20 off, weeks 31-32 on
  s.press(1, tTick - 0.3, false, { park: false });
  s.ev.early.push({ t: tTick - 0.3, on: false });
  fadeOut(
    tl,
    s.pens.map((p) => p.figEarly),
    tTick - 0.3,
    0.25,
  );
  fadeOut(tl, s.r2, tTick - 0.3, 0.3);
  s.press(2, tTick + 0.25, true);
  s.ev.late.push({ t: tTick + 0.3, on: true, spread: 0.6 });
  const tAm = q(ctx, "am");
  s.am.forEach((p, i) => M.appear(tl, p.figLate, tAm + i * 0.08, { dur: 0.35, y: 8 }));
  s.pulse(
    s.am.map((p) => p.flag),
    tAm,
  );
  // each round's name lands on its word, its figure on the number's
  M.set([s.r3aNum, s.r3bNum], { opacity: 0 });
  M.appear(tl, s.r3a, tAm + 0.05, { dur: 0.4, y: 8 });
  const tLow = q(ctx, "low");
  fadeIn(tl, s.r3aNum, tLow - 0.2, 0.3);
  countUp(tl, s.r3aNum, 0.7, tLow - 0.1, 0.9, pct);
  const tPm = q(ctx, "pm");
  s.pm.forEach((p, i) => M.appear(tl, p.figLate, tPm + i * 0.08, { dur: 0.35, y: 8 }));
  s.pulse(
    s.pm.map((p) => p.flag),
    tPm,
  );
  M.appear(tl, s.r3b, tPm + 0.05, { dur: 0.4, y: 8 });
  const tHigh = q(ctx, "high");
  fadeIn(tl, s.r3bNum, tHigh - 0.45, 0.3);
  countUp(tl, s.r3bNum, 3.0, tHigh - 0.4, 0.7, pct);

  // in the pause after the line, back to the first fortnight
  const tSwap = T.end(b.line) + 0.3;
  s.press(2, tSwap, false, { park: false });
  s.ev.late.push({ t: tSwap, on: false });
  fadeOut(
    tl,
    s.pens.map((p) => p.figLate),
    tSwap,
    0.25,
  );
  fadeOut(tl, [s.r3a, s.r3b], tSwap, 0.35);
  s.press(1, tSwap + 0.5, true);
  s.ev.early.push({ t: tSwap + 0.52, on: true, spread: 0.45 });
  fadeIn(
    tl,
    s.pens.map((p) => p.figEarly),
    tSwap + 0.6,
    0.3,
  );
  return [];
}

// lines 5 to 7, the centrepiece: the late eggs over the six cells used most
export function overlap(ctx) {
  const { tl, T, b } = ctx;
  const s = shared(ctx);
  const who = speaker(ctx, b.speaker, b.speakerName, T.start(5) - 0.15, T.end(5) + 0.4);
  s.all.push(who);
  const hatches = s.pm.flatMap((p) => p.hatch);
  const hatchOn = (t, stagger) => {
    tl.fromTo(hatches, { scale: 0.5 }, { scale: 1 }, t, {
      dur: 0.35,
      ease: "out-back(1.4)",
      stagger,
      immediate: false,
    });
    tl.to(hatches, { opacity: 1 }, t, { dur: 0.25, stagger });
  };

  // the six cells land on the densest cells of each 13:00 pen
  const tCells = q(ctx, "cells");
  s.press(3, tCells, true);
  hatchOn(tCells + 0.05, 0.045);
  s.ev.hatch.push({ t: tCells + 0.05, on: true });
  s.ev.dim.push({ t: tCells, on: true });
  fadeIn(tl, s.r4, tCells + 0.15, 0.5);
  tl.to(
    s.am.map((p) => p.el),
    { opacity: 0.35 },
    tCells,
    { dur: 0.5, ease: "out-cubic" },
  );

  // early eggs off, late eggs back on: the ones in a hatched cell land gold
  const tSwap = q(ctx, "swap");
  s.press(1, tSwap - 0.12, false, { park: false });
  s.ev.early.push({ t: tSwap - 0.12, on: false });
  fadeOut(
    tl,
    s.pens.map((p) => p.figEarly),
    tSwap - 0.12,
    0.25,
  );
  const tGold = q(ctx, "gold");
  s.press(2, Math.max(tGold, tSwap + 0.36), true);
  const tLate = Math.max(tGold, tSwap + 0.36) + 0.04;
  s.ev.late.push({ t: tLate, on: true, spread: 0.55 });
  fadeIn(
    tl,
    s.pens.map((p) => p.figLate),
    tLate + 0.2,
    0.3,
  );

  // line 6: the share, as the inset chart
  const tShare = q(ctx, "share");
  fadeIn(tl, s.r4num, tShare - 0.25, 0.4);
  countUp(tl, s.r4num, 61, tShare - 0.15, 0.9, (v) => `${Math.round(v)}%`);
  const tBar = q(ctx, "bar");
  tl.to(s.share, { scaleX: 0.61 }, tBar - 0.5, { dur: 1.0, ease: "out-cubic" });

  // take the first week away, and put it back
  const tAway = q(ctx, "away");
  s.press(3, tAway, false);
  s.ev.hatch.push({ t: tAway, on: false });
  tl.to(hatches, { opacity: 0 }, tAway, { dur: 0.3 });
  const tBack = q(ctx, "back");
  s.press(3, tBack, true);
  s.ev.hatch.push({ t: tBack, on: true });
  hatchOn(tBack, 0.02);

  // line 7: the first fortnight back on over everything, then seen through
  const who2 = speaker(ctx, b.speaker2, b.speaker2Name, T.start(7) - 0.15, T.end(7) + 0.4);
  s.all.push(who2);
  const tRings = q(ctx, "rings");
  s.press(1, tRings, true);
  s.ev.early.push({ t: tRings + 0.03, on: true, spread: 0.7 });
  const figs = s.pens.map((p) => p.figEarly);
  fadeIn(tl, figs, tRings + 0.3, 0.3);
  M.appear(tl, s.slider, tRings + 0.25, { dur: 0.4, y: 0, scale: 0.9 });
  s.pulse(
    s.pm.map((p) => p.flag),
    q(ctx, "flags"),
  );
  // the cursor takes the control's knob and scrubs it: down to see through the
  // early eggs, up for week 19, down again for week 32
  const knobAt = (v) => ({ x: s.SLIDE_X + s.SLIDE_W * v, y: s.PANEL_Y + s.rows[1].cy + 2 });
  const LOW = 0.3;
  const drags = [
    [q(ctx, "see"), 1.0, 1, LOW],
    [q(ctx, "sites") - 0.1, 0.8, LOW, 1],
    [q(ctx, "drag"), 1.1, 1, LOW],
  ];
  const tGrab = drags[0][0];
  const tDrop = drags.at(-1)[0] + drags.at(-1)[1];
  s.cursor.move(knobAt(1), tGrab - 0.8, 0.55);
  tl.to(s.cursor.el, { scale: 0.86 }, tGrab - 0.14, { dur: 0.1, ease: "in-quad" });
  tl.to(s.knob, { borderColor: s.GOLD }, tGrab - 0.14, { dur: 0.1 });
  const opts = { ease: "in-out-cubic", step: 0.02 };
  for (const [at, dur, from, to] of drags) {
    const val = (p) => M.lerp(from, to, p);
    tl.sample(s.knob, at, dur, (p) => ({ x: s.SLIDE_W * val(p) }), opts);
    tl.sample(s.fill, at, dur, (p) => ({ scaleX: val(p) }), opts);
    tl.sample(s.cursor.el, at, dur, (p) => ({ x: knobAt(val(p)).x }), opts);
    tl.sample([s.early.el, ...figs], at, dur, (p) => ({ opacity: val(p) }), opts);
  }
  const e = M.ease("in-out-cubic");
  tl.draw((t) => {
    let v = 1;
    for (const [at, dur, from, to] of drags)
      if (t >= at) v = M.lerp(from, to, e(M.clamp((t - at) / dur, 0, 1)));
    s.pctText.textContent = `${Math.round(v * 100)}%`;
  });
  s.cursor.at = knobAt(LOW);
  tl.to(s.cursor.el, { scale: 1 }, tDrop + 0.05, { dur: 0.16, ease: "out-quad" });
  tl.to(s.knob, { borderColor: s.INK }, tDrop + 0.05, { dur: 0.2 });
  return [];
}

// line 8: the last layer, the same on every pen
export function sheet(ctx) {
  const { tl, t0, t1 } = ctx;
  const s = shared(ctx);
  // both rounds: the 08:00 pens come back up
  s.ev.dim.push({ t: t0 + 0.25, on: false });
  tl.to(
    s.am.map((p) => p.el),
    { opacity: 1 },
    t0 + 0.25,
    { dur: 0.5, ease: "out-cubic" },
  );
  s.pulse(
    s.pens.map((p) => p.flag),
    t0 + 0.5,
  );
  const tTick = q(ctx, "tick");
  s.press(4, tTick, true, { travel: 0.5 });
  s.pens.forEach((p, i) => {
    const at = tTick + 0.1 + i * 0.09;
    tl.fromTo(p.tick, { scale: 0.4 }, { scale: 1 }, at, {
      dur: 0.3,
      ease: "out-back(1.4)",
      immediate: false,
    });
    tl.to(p.tick, { opacity: 1 }, at, { dur: 0.15 });
  });
  const tCount = q(ctx, "count");
  fadeIn(tl, s.sheetCount, tCount - 0.1, 0.3);
  countUp(tl, s.sheetCount, 784, tCount, 1.1, (v) => `${Math.round(v)} pen-days`);
  s.pulse(
    s.pens.map((p) => p.tick),
    q(ctx, "both"),
  );
  // the cursor leaves the panel to the result
  s.cursor.move({ x: s.rows[3].pt.x + 150, y: s.rows[3].pt.y - 14 }, tTick + 0.6, 0.5);
  // the pens are cleared by the engine with everything else, at the scene's end
  void t1;
  return s.all;
}
