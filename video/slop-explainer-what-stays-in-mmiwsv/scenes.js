// The scenes of "What Stays in the Ghost, Explained": one object carried
// through, the tablet seen face-on, cored into five shells of equal radial
// width (S1 core to S5 rim), gold for the tracer still in it. The release
// curve flattens short of the label; the batch of 96 is laid out as six rows
// of sixteen, one row per pull time; one 24-hour tablet is worked through the
// poster's account (bath, glassware, ghost, sum); then all 96 are cored into
// 480 shells and gathered into six mean tablets, the poster's shell-by-time
// figure redrawn as cross-sections. Every number on screen is the poster's.
// The curve's shape, the shell shades (bar the stated ones) and which tablets
// lost shells are schematic, as the script's header says.

import * as M from "./kit/motion/motion.js";
import { text } from "./kit/beats.js";

const INK = "var(--video-text)";
const INK2 = "var(--video-text-2)";
const GOLD = "var(--video-accent)";
const GROUND = "var(--video-ground)";
const RULE = "var(--rule)";
const MUTED = "var(--muted)";
const HAIR = "var(--hairline)";

const TIMES = ["1 h", "2 h", "4 h", "8 h", "12 h", "24 h"];
// tracer left in each shell (S1 core .. S5 rim), as a fraction of its initial
// load, at each pull time: schematic, but holding the poster's stated values
// (rim a third gone at 1 h, S4 76% at 2 h and 18% at 8 h, core untouched to
// 2 h and 46% at 24 h) and its 24 h sums (7.2% of the tablet's load in the
// ghost, 61% of it in S1 and S2, which are 16% of the cross-section)
const SHELLS = [
  [1.0, 1.0, 0.97, 0.92, 0.67],
  [1.0, 0.97, 0.9, 0.76, 0.45],
  [0.95, 0.86, 0.7, 0.5, 0.22],
  [0.8, 0.6, 0.38, 0.18, 0.06],
  [0.66, 0.4, 0.22, 0.09, 0.03],
  [0.46, 0.21, 0.085, 0.03, 0.008],
];
const AT24 = SHELLS[5];
// gold's opacity for a fraction remaining: a perceptual scale (as the poster's
// own palest-to-darkest key), so a half-full shell reads as half-full on cream
const shade = (v) => Math.pow(v, 0.6);

// ------------------------------------------------------------------ helpers
const type = (
  parent,
  s,
  x,
  y,
  w,
  { size = 36, weight = 400, align = "left", color = INK, ...rest } = {},
) => {
  const d = text(parent, "", s, {
    width: `${w}px`,
    fontSize: `${size}px`,
    fontWeight: weight,
    textAlign: align,
    color,
    lineHeight: 1.15,
    whiteSpace: "pre-line",
    ...rest,
  });
  M.set(d, { x, y, opacity: 0 });
  return d;
};

const box = (parent, x, y, w, h, style = {}) => {
  const d = M.el("div", { class: "layer" }, parent);
  Object.assign(d.style, { width: `${w}px`, height: `${h}px`, boxSizing: "border-box", ...style });
  M.set(d, { x, y });
  return d;
};

// a full-scene SVG layer to draw lines on
const sheet = (scene, W, H) => {
  const L = M.layer(scene, 0, 0);
  const s = M.svg("svg", { width: W, height: H, viewBox: `0 0 ${W} ${H}` }, L);
  Object.assign(s.style, { position: "absolute", left: "0", top: "0", overflow: "visible" });
  return { el: L, svg: s };
};

const line = (svg, x1, y1, x2, y2, attrs = {}) =>
  M.svg(
    "path",
    {
      d: `M${x1} ${y1} L${x2} ${y2}`,
      fill: "none",
      stroke: RULE,
      "stroke-width": 3,
      "stroke-linecap": "round",
      ...attrs,
    },
    svg,
  );

const layered = (els) => {
  for (const e of els) {
    e.setAttribute("data-layout-allow-occlusion", "");
    for (const d of e.querySelectorAll("*")) d.setAttribute("data-layout-allow-occlusion", "");
  }
  return els;
};

// a number counting up to its value on the timeline
const countUp = (tl, el, value, at, { dur = 1.2, digits = 1, suffix = "%" } = {}) => {
  const e = M.ease("out-cubic");
  tl.draw((t) => {
    const p = M.clamp((t - at) / dur, 0, 1);
    el.textContent = t < at ? "" : `${(value * e(p)).toFixed(digits)}${suffix}`;
  });
};

// a speaker's tag: headshot, name and school, up at `at`
function tag(scene, tl, A, img, who, x, y, at) {
  const p = A.people[who.id] ?? { name: who.id, school: "" };
  const L = M.layer(scene, x, y);
  const face = img(who.image);
  Object.assign(face.style, {
    position: "absolute",
    left: "0",
    top: "0",
    width: "112px",
    height: "112px",
    borderRadius: "50%",
    objectFit: "cover",
    boxShadow: `0 0 0 2px ${INK}`,
  });
  L.appendChild(face);
  const name = type(L, p.name, 136, 14, 560, { size: 40 });
  const school = type(L, p.school, 136, 64, 560, { size: 30, color: INK2 });
  M.set([name, school], { opacity: 1 });
  M.set(L, { opacity: 0 });
  M.appear(tl, L, at, { dur: 0.5, y: 12 });
  return L;
}

// a circle as a path (so annuli can use evenodd)
const ring = (cx, cy, r) =>
  `M${cx - r} ${cy} a${r} ${r} 0 1 0 ${2 * r} 0 a${r} ${r} 0 1 0 ${-2 * r} 0 Z`;

// The tablet face-on, cored into five shells of equal radial width. A layer
// whose centre is (cx, cy), radius R; `fills[k]` is shell k's gold annulus
// (k = 0 the core), `edges[k]` its outer circle.
function tablet(parent, cx, cy, R, { edge = 3, inner = 1.5, rings = true } = {}) {
  const pad = 12;
  const L = M.layer(parent, cx - R - pad, cy - R - pad);
  const S = 2 * (R + pad);
  const s = M.svg("svg", { width: S, height: S, viewBox: `${-R - pad} ${-R - pad} ${S} ${S}` }, L);
  Object.assign(s.style, { position: "absolute", left: "0", top: "0", overflow: "visible" });
  M.set(L, { transformOrigin: "50% 50%" });
  M.svg("circle", { cx: 0, cy: 0, r: R, fill: GROUND }, s);
  const fills = [];
  for (let k = 0; k < 5; k++) {
    const ro = (R * (k + 1)) / 5;
    const ri = (R * k) / 5;
    const d = k === 0 ? ring(0, 0, ro) : `${ring(0, 0, ro)} ${ring(0, 0, ri)}`;
    fills.push(M.svg("path", { d, fill: GOLD, "fill-rule": "evenodd" }, s));
  }
  const edges = [];
  for (let k = 0; k < 5; k++) {
    const outer = k === 4;
    const c = M.svg(
      "circle",
      {
        cx: 0,
        cy: 0,
        r: (R * (k + 1)) / 5,
        fill: "none",
        stroke: outer ? INK : RULE,
        "stroke-width": outer ? edge : inner,
      },
      s,
    );
    if (!outer && !rings) M.set(c, { opacity: 0 });
    edges.push(c);
  }
  return { el: L, svg: s, fills, edges, R, cx, cy };
}

// ------------------------------------------------------------ the curve
// The bath curve: schematic shape, plateau at the poster's 91.3% of label
// from about 20 h. Returns its parts, all hidden.
const release = (h) => 91.3 * (1 - Math.exp(-Math.pow(h / 4.2, 0.95)));

function chart(scene, svg, { x0, x1, top, bot }) {
  const X = (h) => x0 + ((x1 - x0) * h) / 24;
  const Y = (p) => bot - ((bot - top) * p) / 100;
  const axes = [line(svg, x0, top - 20, x0, bot), line(svg, x0, bot, x1 + 20, bot)];
  const ticks = [];
  for (const h of [0, 4, 8, 12, 16, 20, 24]) {
    ticks.push(line(svg, X(h), bot, X(h), bot + 12, { "stroke-width": 2 }));
    ticks.push(
      type(scene, `${h}`, X(h) - 40, bot + 18, 80, { size: 32, align: "center", color: MUTED }),
    );
  }
  for (const p of [0, 50]) {
    ticks.push(line(svg, x0 - 12, Y(p), x0, Y(p), { "stroke-width": 2 }));
    ticks.push(
      type(scene, `${p}`, x0 - 110, Y(p) - 19, 86, { size: 32, align: "right", color: MUTED }),
    );
  }
  const xTitle = type(scene, "Hours in the bath", x1 - 380, bot + 62, 400, {
    size: 32,
    align: "right",
    color: MUTED,
  });
  const yTitle = type(scene, "% of label released", x0, top - 78, 520, { size: 32, color: MUTED });
  const label = line(svg, x0, Y(100), x1 + 20, Y(100), {
    stroke: INK,
    "stroke-width": 2.5,
    "stroke-dasharray": "14 10",
  });
  const labelTxt = type(scene, "100% of label", x1 - 280, Y(100) - 48, 300, {
    size: 34,
    align: "right",
  });
  const pts = [];
  for (let h = 0; h <= 24.001; h += 0.2) pts.push(`${X(h).toFixed(1)} ${Y(release(h)).toFixed(1)}`);
  const curve = M.svg(
    "path",
    {
      d: `M${pts.join(" L")}`,
      fill: "none",
      stroke: INK,
      "stroke-width": 5,
      "stroke-linejoin": "round",
      "stroke-linecap": "round",
    },
    svg,
  );
  // the shortfall: a gold bracket between the plateau and the label
  const bx = x1 + 34;
  const gap = M.svg(
    "path",
    {
      d: `M${bx - 12} ${Y(100)} L${bx} ${Y(100)} L${bx} ${Y(91.3)} L${bx - 12} ${Y(91.3)}`,
      fill: "none",
      stroke: GOLD,
      "stroke-width": 5,
      "stroke-linejoin": "round",
    },
    svg,
  );
  M.set([...axes, ...ticks.filter((t) => t.tagName !== "DIV"), label, gap], { opacity: 0 });
  M.prepDraw([curve]);
  return { X, Y, axes, ticks, xTitle, yTitle, label, labelTxt, curve, gap, bx };
}

// ------------------------------------------------------------ 1. plateau
// The release curve climbs, bends and flattens short of the label; the spent
// tablet is lifted from the vessel and thrown away.
export function plateau({ b, t0, tl, T, W, H, scene }) {
  const L = b.line;
  const { el: sh, svg } = sheet(scene, W, H);
  const c = chart(scene, svg, { x0: 180, x1: 1160, top: 190, bot: 680 });
  const tAx = t0 + 0.15;
  tl.to(c.axes, { opacity: 1 }, tAx, { dur: 0.4 });
  tl.to(c.ticks, { opacity: 1 }, tAx + 0.2, { dur: 0.4, stagger: 0.03 });
  M.appear(tl, [c.xTitle, c.yTitle], tAx + 0.3, { dur: 0.5, y: 10 });
  tl.to(c.label, { opacity: 1 }, T.word(L, "bath,") - 0.1, { dur: 0.5 });
  M.appear(tl, c.labelTxt, T.word(L, "bath,"), { dur: 0.5, y: 10 });
  M.drawOn(tl, [c.curve], T.word(L, "climbs,") - 0.1, 2.4, 0, "out-quad");
  tl.to(c.gap, { opacity: 1 }, T.word(L, "short"), { dur: 0.4 });
  const gapTxt = type(scene, "incomplete\nrelease", c.bx + 24, c.Y(100) - 6, 260, {
    size: 34,
    color: GOLD,
  });
  M.appear(tl, gapTxt, T.word(L, "short") + 0.15, { dur: 0.5, y: 10 });

  // the vessel, its paddle, and the swollen tablet at the bottom
  const vx = 1530;
  const vw = 290;
  const vTop = 330;
  const vBot = 660;
  const vessel = M.svg(
    "path",
    {
      d: `M${vx} ${vTop} L${vx} ${vBot - 60} Q${vx} ${vBot} ${vx + 60} ${vBot} L${vx + vw - 60} ${vBot} Q${vx + vw} ${vBot} ${vx + vw} ${vBot - 60} L${vx + vw} ${vTop}`,
      fill: "none",
      stroke: INK,
      "stroke-width": 4,
      "stroke-linejoin": "round",
    },
    svg,
  );
  const buffer = line(svg, vx + 14, vTop + 50, vx + vw - 14, vTop + 50, {
    stroke: MUTED,
    "stroke-width": 2.5,
    "stroke-dasharray": "10 8",
  });
  const shaft = line(svg, vx + vw / 2, vTop - 90, vx + vw / 2, vBot - 140, { "stroke-width": 4 });
  const blade = M.svg(
    "rect",
    { x: vx + vw / 2 - 60, y: vBot - 150, width: 120, height: 26, rx: 6, fill: INK },
    svg,
  );
  const parts = [vessel, buffer, shaft, blade];
  M.set(parts, { opacity: 0 });
  tl.to(parts, { opacity: 1 }, T.word(L, "bath,") + 0.1, { dur: 0.5, stagger: 0.08 });

  // the ghost: a swollen tablet, side-on, lifted out and dropped
  const g = box(scene, vx + vw / 2 - 52, vBot - 54, 104, 44, {
    border: `4px solid ${INK}`,
    borderRadius: "22px",
    background: GOLD,
  });
  M.set(g, { opacity: 0, transformOrigin: "50% 50%" });
  tl.to(g, { opacity: 1 }, T.word(L, "bath,") + 0.3, { dur: 0.5 });
  // its tracer goes into the bath as the curve climbs
  const drain = M.el("div", {}, g);
  Object.assign(drain.style, {
    position: "absolute",
    inset: "0",
    borderRadius: "18px",
    background: GROUND,
  });
  M.set(drain, { opacity: 0 });
  tl.to(drain, { opacity: 0.85 }, T.word(L, "climbs,"), { dur: 2.4, ease: "out-quad" });
  const ghostTxt = type(scene, "the ghost", vx + vw / 2 - 150, 92, 300, {
    size: 36,
    align: "center",
  });
  tl.to(g, { y: 150 }, T.word(L, "spent") - 0.1, {
    dur: 0.8,
    ease: "in-out-cubic",
  });
  M.appear(tl, ghostTxt, T.word(L, "ghost,"), { dur: 0.4, y: 8 });
  const thrown = T.word(L, "thrown");
  tl.to(g, { x: "+=300", y: "+=260", rotation: 50, opacity: 0 }, thrown, {
    dur: 0.75,
    ease: "in-quad",
  });
  tl.to(ghostTxt, { opacity: 0 }, thrown + 0.2, { dur: 0.4 });

  return layered([
    sh,
    ...c.ticks.filter((t) => t.tagName === "DIV"),
    c.xTitle,
    c.yTitle,
    c.labelTxt,
    gapTxt,
    g,
  ]);
}

// ------------------------------------------------------------ 2. batch
// Ninety-six tablets from one batch, laid out as six rows of sixteen (the six
// pull times, said later), the tracer gold in every one. The grid stays up
// into `worked`, which lifts one tablet out of it.
const GRID = { cols: 16, rows: 6, d: 64, pitch: 86, x: 272, y: 196 };
const PICK = { row: 5, col: 9 };
const state = {};

export function batch({ b, tl, T, A, W, scene, img, cue }) {
  const L = b.line;
  const els = [];
  els.push(tag(scene, tl, A, img, b.speaker, 60, 30, cue(b.speaker.at)));
  const tabs = [];
  const golds = [];
  for (let r = 0; r < GRID.rows; r++)
    for (let c = 0; c < GRID.cols; c++) {
      const t = box(scene, GRID.x + c * GRID.pitch, GRID.y + r * GRID.pitch, GRID.d, GRID.d, {
        border: `3px solid ${INK}`,
        borderRadius: "50%",
        background: GROUND,
        overflow: "hidden",
      });
      const fill = M.el("div", {}, t);
      Object.assign(fill.style, { position: "absolute", inset: "0", background: GOLD });
      M.set(fill, { opacity: 0 });
      M.set(t, { opacity: 0 });
      tabs.push(t);
      golds.push(fill);
    }
  const a = T.word(L, "kept") - 0.1;
  const a96 = T.word(L, "Ninety-six") - 0.1;
  const order = tabs.map((_, i) => i).sort((p, q) => M.hash(p + 11) - M.hash(q + 11));
  order.forEach((i, k) => {
    tl.fromTo(
      tabs[i],
      { opacity: 0, y: "-=22" },
      { opacity: 1, y: "+=22" },
      a + (a96 - a + 0.3) * Math.sqrt(k / 96),
      {
        dur: 0.3,
        ease: "out-quad",
      },
    );
  });
  const n = type(scene, "n = 96 tablets", W - 560, 52, 500, {
    size: 56,
    weight: 300,
    align: "right",
  });
  M.appear(tl, n, a96, { dur: 0.5 });
  const one = type(scene, "One blend, one press setting, one batch", GRID.x, 736, 800, {
    size: 36,
  });
  M.appear(tl, one, T.word(L, "batch,") - 0.1, { dur: 0.5, y: 10 });
  // the tracer: gold through every tablet, row by row
  const tr = T.word(L, "tracer") - 0.15;
  golds.forEach((g, i) => {
    const r = Math.floor(i / GRID.cols);
    const c = i % GRID.cols;
    tl.to(g, { opacity: 1 }, tr + c * 0.035 + r * 0.05, { dur: 0.35 });
  });
  const right = GRID.x + (GRID.cols - 1) * GRID.pitch + GRID.d;
  const tracer = type(scene, "20% w/w model tracer", right - 640, 736, 640, {
    size: 36,
    align: "right",
    color: GOLD,
    fontWeight: 600,
  });
  M.appear(tl, tracer, tr + 0.2, { dur: 0.5, y: 10 });
  const none = type(scene, "No active ingredient", right - 640, 792, 640, {
    size: 36,
    align: "right",
  });
  M.appear(tl, none, T.word(L, "no") - 0.05, { dur: 0.5, y: 10 });
  els.push(n, one, tracer, none);
  state.tabs = tabs;
  state.golds = golds;
  return els;
}

// ------------------------------------------------------------ 3. worked
// One 24-hour tablet through the account: the bath, the glassware, the
// ghost cored into five shells, the sum; then where the remainder sits.
export function worked({ b, t0, tl, T, A, W, H, scene, img, cue }) {
  const els = [];
  const cx = 400;
  const cy = 470;
  const R = 230;
  // the batch clears, but for the one tablet that is lifted
  const pick = PICK.row * GRID.cols + PICK.col;
  const others = state.tabs.filter((_, i) => i !== pick);
  tl.to(others, { opacity: 0 }, t0 + 0.05, { dur: 0.35 });
  const lifted = state.tabs[pick];
  const s = (2 * R) / GRID.d;
  const tFly = T.word(2, "lifted") - 0.5;
  tl.to(lifted, { x: cx - R, y: cy - R, scale: s }, tFly, { dur: 0.9, ease: "in-out-cubic" });
  
  tl.to(lifted, { opacity: 0 }, tFly + 0.85, { dur: 0.25 });
  els.push(...state.tabs);

  // the ghost, drawn: a pale disc until it is cored
  const tab = tablet(scene, cx, cy, R, { edge: 4, inner: 2.5 });
  M.set(tab.el, { opacity: 0 });
  tl.to(tab.el, { opacity: 1 }, tFly + 0.75, { dur: 0.3 });
  M.set(tab.fills, { opacity: 0 });
  M.set(tab.edges.slice(0, 4), { opacity: 0 });
  const pale = M.svg("circle", { cx: 0, cy: 0, r: R - 2, fill: GOLD }, tab.svg);
  tab.svg.insertBefore(pale, tab.fills[0]);
  M.set(pale, { opacity: 1 });
  els.push(tab.el);

  // the caption under the tablet, in the poster's words, changing with the steps
  const capAt = (s1, at) => {
    const d = type(scene, s1, cx - 300, cy + R + 34, 600, { size: 36, align: "center" });
    M.appear(tl, d, at, { dur: 0.4, y: 10 });
    return d;
  };
  const cap1 = capAt("Pulled whole at 24 h", T.word(2, "lifted"));
  const cap2 = capAt("Blotted, frozen flat, freeze-dried", T.word(4, "freeze"));
  tl.to(cap1, { opacity: 0 }, T.word(4, "freeze") - 0.3, { dur: 0.25 });
  const cap3 = capAt("Five nested punches, rim to core", T.word(4, "core"));
  tl.to(cap2, { opacity: 0 }, T.word(4, "core") - 0.3, { dur: 0.25 });
  els.push(cap1, cap2, cap3);

  // ---- the ledger: % of label, the whole bar and its last ten points ----
  const lx = 770;
  const lw = 1030;
  const P = (p) => (lw * p) / 100;
  const Z = (p) => (lw * (p - 90)) / 10;
  const led = M.layer(scene, 0, 0);
  M.set(led, { opacity: 0 });
  const { svg } = sheet(led, W, H);
  const barY = 150;
  const zY = 360;
  const bh = 64;
  const kick = type(led, "% of label", lx, barY - 56, 400, { size: 32, color: MUTED });
  M.set(kick, { opacity: 1 });
  const frame = (y) =>
    M.svg(
      "rect",
      { x: lx, y, width: lw, height: bh, fill: "none", stroke: RULE, "stroke-width": 2.5 },
      svg,
    );
  frame(barY);
  frame(zY);
  // the magnifier: 90..100 of the whole bar opens into the lower bar
  line(svg, lx + P(90), barY + bh, lx, zY, {
    stroke: MUTED,
    "stroke-width": 2,
    "stroke-dasharray": "8 8",
  });
  line(svg, lx + lw, barY + bh, lx + lw, zY, {
    stroke: MUTED,
    "stroke-width": 2,
    "stroke-dasharray": "8 8",
  });
  [
    [lx - 70, barY + bh / 2 - 19, "0"],
    [lx + lw + 10, barY + bh / 2 - 19, "100"],
    [lx - 70, zY + bh / 2 - 19, "90"],
    [lx + lw + 10, zY + bh / 2 - 19, "100"],
  ].forEach(([x, y, s1]) => {
    const d = type(led, s1, x, y, 60, { size: 30, color: MUTED, align: x < lx ? "right" : "left" });
    M.set(d, { opacity: 1 });
  });
  const zKick = type(led, "the last ten points", lx + lw / 2 - 250, zY + bh + 10, 500, {
    size: 32,
    color: MUTED,
    align: "center",
  });
  M.set(zKick, { opacity: 0 });
  // a bar segment from a to b (in %), in both bars where it shows
  const seg = (a, b2, color) => {
    const out = [];
    const mk = (x, w, y) => {
      const d = box(led, x, y + 4, Math.max(w, 0.5), bh - 8, { background: color });
      M.set(d, { scaleX: 0, transformOrigin: "0 50%" });
      out.push(d);
    };
    mk(lx + P(a), P(b2) - P(a), barY);
    if (b2 > 90) mk(lx + Z(Math.max(a, 90)), Z(b2) - Z(Math.max(a, 90)), zY);
    return out;
  };
  const sBath = seg(0, 91.3, RULE);
  const sGlass = seg(91.3, 92.3, MUTED);
  const sGhost = seg(92.3, 99.5, GOLD);
  const grow = (parts, at, dur) => {
    parts.forEach((p, i) =>
      tl.to(p, { scaleX: 1 }, at + i * (i ? 0.25 : 0), { dur, ease: "out-cubic" }),
    );
  };
  // the rows of the ledger
  const rowY = [500, 566, 632];
  const row = (k, name, color = INK) => {
    const n = type(led, name, lx, rowY[k], 700, { size: 38 });
    const v = type(led, "", lx + lw - 260, rowY[k], 260, {
      size: 38,
      align: "right",
      color,
      fontVariantNumeric: "tabular-nums",
    });
    const sw = box(led, lx - 44, rowY[k] + 10, 26, 26, {
      background: k === 0 ? RULE : k === 1 ? MUTED : GOLD,
    });
    M.set(sw, { opacity: 0 });
    return [n, v, sw];
  };
  const r1 = row(0, "Bath");
  const r2 = row(1, "Vessel, paddle and filter");
  const r3 = row(2, "Ghost, five shells", GOLD);
  const sum = line(svg, lx, 708, lx + lw, 708, { "stroke-width": 2.5 });
  M.set(sum, { opacity: 0 });
  const totN = type(led, "Closure", lx, 722, 500, { size: 46, weight: 300 });
  const totV = type(led, "", lx + lw - 320, 714, 320, {
    size: 60,
    weight: 300,
    align: "right",
    color: GOLD,
    fontVariantNumeric: "tabular-nums",
  });

  // step one: the bath
  const s1 = T.word(2, "Step");
  tl.to(led, { opacity: 1 }, s1 - 0.2, { dur: 0.5 });
  M.appear(tl, r1, T.word(2, "sample"), { dur: 0.4, y: 10, stagger: 0 });
  grow(sBath, T.word(2, "sample") + 0.2, 1.4);
  // what is in the bath has left the tablet
  tl.to(pale, { opacity: shade(0.087) }, T.word(2, "sample") + 0.2, { dur: 1.6, ease: "out-cubic" });
  countUp(tl, r1[1], 91.3, T.word(2, "Ninety-one") - 0.1);
  // step two: the glassware; the lower bar comes up to show it
  M.appear(tl, zKick, T.word(3, "Step") - 0.1, { dur: 0.4, y: 8 });
  // the row names each piece of glassware as it is said
  r2[0].textContent = "";
  [
    ["Vessel,", "vessel,"],
    [" paddle", "paddle"],
    [" and filter", "filter."],
  ].forEach(([w, said]) => {
    const sp = M.el("span", { text: w }, r2[0]);
    M.set(sp, { opacity: 0 });
    tl.to(sp, { opacity: 1 }, T.word(3, said) - 0.1, { dur: 0.3 });
  });
  M.set(r2[0], { opacity: 1 });
  M.appear(tl, r2.slice(1), T.word(3, "vessel,") - 0.1, { dur: 0.4, y: 10, stagger: 0 });
  grow(sGlass, T.word(3, "One"), 0.7);
  tl.to(pale, { opacity: shade(0.072) }, T.word(3, "One"), { dur: 0.6 });
  countUp(tl, r2[1], 1.0, T.word(3, "One"), { dur: 0.6 });

  // step three: Brynjar; the ghost cored and assayed
  const by = tag(scene, tl, A, img, b.speaker, 60, 30, cue(b.speaker.at));
  tl.to(by, { opacity: 0 }, T.end(4) + 0.4, { dur: 0.4 });
  els.push(by);
  const tPunch = T.word(4, "five");
  tl.to(tab.edges.slice(0, 4).reverse(), { opacity: 1 }, tPunch, { dur: 0.3, stagger: 0.18 });
  const sLab = [0, 1, 2, 3, 4].map((k) => {
    const yc = k === 0 ? cy : cy - ((k + 0.5) * R) / 5;
    const d = type(scene, `S${k + 1}`, cx - 30, yc - 19, 60, {
      size: 30,
      weight: 600,
      align: "center",
    });
    return d;
  });
  M.appear(tl, sLab[4], T.word(4, "rim"), { dur: 0.3, y: 6 });
  M.appear(tl, sLab.slice(1, 4).reverse(), T.word(4, "rim") + 0.15, {
    dur: 0.3,
    y: 6,
    stagger: 0.08,
  });
  M.appear(tl, sLab[0], T.word(4, "core."), { dur: 0.3, y: 6 });
  els.push(...sLab);
  const rimTxt = type(scene, "rim", cx + R * 0.72 + 10, cy - R * 0.72 - 50, 120, {
    size: 34,
    color: INK2,
  });
  M.appear(tl, rimTxt, T.word(4, "rim"), { dur: 0.3, y: 6 });
  els.push(rimTxt);
  // the five shells assayed: gold where tracer remains
  const tShells = T.word(4, "shells");
  tl.to(pale, { opacity: 0 }, tShells, { dur: 0.5 });
  tab.fills.forEach((f, k) =>
    tl.to(f, { opacity: shade(AT24[k]) }, tShells + (4 - k) * 0.12, { dur: 0.6 }),
  );
  M.appear(tl, r3, T.word(4, "seven") - 0.1, { dur: 0.4, y: 10, stagger: 0 });
  grow(sGhost, T.word(4, "seven"), 0.9);
  countUp(tl, r3[1], 7.2, T.word(4, "seven"));

  // the sum
  const tAdd = T.word(5, "Add");
  tl.to(sum, { opacity: 1 }, tAdd, { dur: 0.4 });
  M.appear(tl, totN, T.word(5, "closes"), { dur: 0.4, y: 10 });
  M.appear(tl, totV, T.word(5, "ninety-nine") - 0.1, { dur: 0.4, y: 10 });
  countUp(tl, totV, 99.5, T.word(5, "ninety-nine") - 0.1, { dur: 1.0 });

  // where the remainder sits: the ledger gives way to the two inner shells
  const tLoc = T.word(5, "location.");
  tl.to(led, { opacity: 0 }, tLoc - 0.35, { dur: 0.4 });
  const inner = M.svg(
    "circle",
    { cx: 0, cy: 0, r: (2 * R) / 5, fill: "none", stroke: INK, "stroke-width": 6 },
    tab.svg,
  );
  M.set(inner, { opacity: 0 });
  tl.to(inner, { opacity: 1 }, tLoc, { dur: 0.4 });
  const fx = 900;
  const f16 = type(scene, "16%", fx, 150, 400, { size: 150, weight: 300, lineHeight: 1 });
  const f16t = type(scene, "of the tablet’s cross-section\nis S1 and S2", fx, 320, 900, {
    size: 40,
  });
  M.appear(tl, [f16, f16t], tLoc + 0.1, { dur: 0.5, stagger: 0.1 });
  const f61 = type(scene, "61%", fx, 460, 400, {
    size: 150,
    weight: 300,
    lineHeight: 1,
    color: GOLD,
  });
  const f61t = type(scene, "of what remains at 24 h\nsits in S1 and S2", fx, 630, 900, {
    size: 40,
  });
  M.appear(tl, [f61, f61t], T.word(5, "Sixty-one") - 0.1, { dur: 0.5, stagger: 0.1 });
  els.push(led, f16, f16t, f61, f61t);
  return layered(els);
}

// ------------------------------------------------------------ 4. pour
// The centrepiece. All 96 again, six rows of sixteen, one row per pull time;
// cored into 480 shells, nine of them lost; each row gathered into its mean
// tablet, the six side by side, the release front working inward.
export function pour({ b, t0, tl, T, W, H, scene }) {
  const L = b.line;
  const els = [];
  const { el: gl } = sheet(scene, W, H);
  els.push(gl);
  const d = GRID.d;
  const r0 = d / 2 - 1.5;
  // which tablets lost which shells: seven tablets, nine shells (schematic)
  const lost = new Map();
  {
    const tabsLost = [];
    for (let i = 0; tabsLost.length < 7; i++) {
      const j = Math.floor(M.hash(i * 7 + 3) * 96);
      if (!tabsLost.includes(j)) tabsLost.push(j);
    }
    // two tablets lost two shells each, five lost one: nine in seven tablets
    tabsLost.forEach((j, n) =>
      lost.set(j, n === 0 ? [4, 2] : n === 1 ? [3, 1] : [Math.floor(M.hash(j + 50) * 5)]),
    );
  }
  const tabs = [];
  const innerRings = [];
  const lostMarks = [];
  for (let r = 0; r < GRID.rows; r++)
    for (let c = 0; c < GRID.cols; c++) {
      const i = r * GRID.cols + c;
      const t = tablet(
        scene,
        GRID.x + c * GRID.pitch + d / 2,
        GRID.y + r * GRID.pitch + d / 2,
        r0,
        {
          edge: 3,
          inner: 1.6,
        },
      );
      M.set(t.fills, { opacity: 0 });
      M.set(t.edges.slice(0, 4), { opacity: 0 });
      innerRings.push(...t.edges.slice(0, 4));
      for (const k of lost.get(i) ?? []) {
        M.set(t.fills[k], { opacity: 0 });
        lostMarks.push(t.fills[k]);
      }
      M.set(t.el, { opacity: 0 });
      tabs.push(t);
    }
  // the 96 come back, row by row
  const a = T.start(L) - 0.15;
  tabs.forEach((t, i) => {
    const r = Math.floor(i / GRID.cols);
    const c = i % GRID.cols;
    tl.fromTo(t.el, { opacity: 0, y: "-=18" }, { opacity: 1, y: "+=18" }, a + r * 0.1 + c * 0.02, {
      dur: 0.3,
      ease: "out-quad",
    });
  });
  // the six pull times label the rows
  const rowLab = TIMES.map((s, r) =>
    type(scene, s, GRID.x - 190, GRID.y + r * GRID.pitch + d / 2 - 22, 160, {
      size: 38,
      align: "right",
    }),
  );
  const tRows = T.word(L, "sixteen");
  rowLab.forEach((lab, r) => M.appear(tl, lab, tRows + r * 0.22, { dur: 0.35, y: 8 }));
  const pulls = type(scene, "Sixteen pulled at each time", GRID.x - 190, GRID.y - 74, 800, {
    size: 34,
    color: INK2,
  });
  M.appear(tl, pulls, tRows, { dur: 0.4, y: 8 });
  // the counters along the foot
  const cy0 = 736;
  const c96 = type(scene, "96 tablets", 272, cy0, 400, { size: 44, weight: 300 });
  const c480 = type(scene, "480 shells", W / 2 - 200, cy0, 400, {
    size: 44,
    weight: 300,
    align: "center",
  });
  const c9 = type(scene, "9 lost at the punch", W - 272 - 520, cy0, 520, {
    size: 44,
    weight: 300,
    align: "right",
    color: GOLD,
  });
  M.appear(tl, c96, a + 0.3, { dur: 0.4, y: 8 });
  // cored: five shells in every tablet
  const tCore = T.word(L, "Four") - 0.1;
  const ord = innerRings.map((_, i) => i).sort((p, q) => M.hash(p + 5) - M.hash(q + 5));
  ord.forEach((i, k) =>
    tl.to(innerRings[i], { opacity: 1 }, tCore + (0.9 * k) / ord.length, { dur: 0.2 }),
  );
  M.appear(tl, c480, tCore + 0.3, { dur: 0.4, y: 8 });
  // nine lost: each shell a gold ring flagged, at the punch
  const tLost = T.word(L, "Nine");
  lostMarks.forEach((m, k) => tl.to(m, { opacity: 1 }, tLost + k * 0.13, { dur: 0.25 }));
  M.appear(tl, c9, tLost, { dur: 0.4, y: 8 });
  els.push(...rowLab, pulls, c96, c480, c9);

  // ---- the gather: each row becomes its mean tablet ----
  const R = 122;
  const dx = 300;
  const x0 = W / 2 - (dx * 5) / 2;
  const dy = 470;
  const tG = T.end(L) + 0.2;
  tl.to([...rowLab, pulls, c96, c480, c9], { opacity: 0 }, tG - 0.2, { dur: 0.35 });
  tabs.forEach((t, i) => {
    const r = Math.floor(i / GRID.cols);
    const c = i % GRID.cols;
    const tx = x0 + r * dx - (t.cx - 0);
    const ty = dy - t.cy;
    tl.to(t.el, { x: `+=${tx}`, y: `+=${ty}`, scale: 0.6 }, tG + c * 0.006, {
      dur: 0.6,
      ease: "in-cubic",
    });
    tl.to(t.el, { opacity: 0 }, tG + 0.45 + c * 0.015, { dur: 0.2 });
  });
  els.push(...tabs.map((t) => t.el));
  const discs = TIMES.map((s, r) => {
    const t = tablet(scene, x0 + r * dx, dy, R, { edge: 3.5, inner: 2 });
    M.set(t.el, { opacity: 0, scale: 0.4 });
    tl.to(t.el, { opacity: 1, scale: 1 }, tG + 0.55, { dur: 0.45, ease: "out-back(1.4)" });
    return t;
  });
  const dLab = TIMES.map((s, r) => {
    const lab = type(scene, s, x0 + r * dx - 100, dy + R + 22, 200, { size: 40, align: "center" });
    M.appear(tl, lab, tG + 0.7 + r * 0.05, { dur: 0.35, y: 8 });
    return lab;
  });
  const xT = type(
    scene,
    "Time in the bath at pull · mean of 16 tablets each",
    W / 2 - 600,
    dy + R + 84,
    1200,
    {
      size: 32,
      align: "center",
      color: MUTED,
    },
  );
  M.appear(tl, xT, tG + 0.9, { dur: 0.4, y: 8 });
  // the key: gold is tracer remaining in the shell
  const kx = W / 2 - 430;
  const ky = 70;
  const key = M.layer(scene, kx, ky);
  M.set(key, { opacity: 0 });
  const kt = type(key, "Tracer remaining in each shell", 0, 0, 560, { size: 32, color: INK2 });
  M.set(kt, { opacity: 1 });
  [0, 0.25, 0.5, 0.75, 1].forEach((v, k) => {
    const sw = box(key, 560 + k * 46, 4, 40, 34, {
      border: `1.5px solid ${HAIR}`,
      background: GROUND,
    });
    const f = M.el("div", {}, sw);
    Object.assign(f.style, { position: "absolute", inset: "0", background: GOLD });
    M.set(f, { opacity: shade(v) });
  });
  const k0 = type(key, "0%", 560, 46, 80, { size: 30, color: MUTED });
  const k1 = type(key, "100%", 560 + 4 * 46 - 50, 46, 100, {
    size: 30,
    color: MUTED,
    align: "right",
  });
  M.set([k0, k1], { opacity: 1 });
  tl.to(key, { opacity: 1 }, tG + 0.8, { dur: 0.4 });
  els.push(...discs.map((t) => t.el), ...dLab, xT, key);

  // the release front works inward: every disc starts full and drains to its
  // pull time, rim first
  const L7 = L + 1;
  const tFront = T.word(L7, "front") - 0.2;
  discs.forEach((t, r) =>
    t.fills.forEach((f, k) =>
      tl.to(f, { opacity: shade(SHELLS[r][k]) }, tFront + r * 0.16 + (4 - k) * 0.12, {
        dur: 0.7,
        ease: "in-out-quad",
      }),
    ),
  );
  // the rim at 1 h
  const hi = (t, k, at, color = INK, w = 6) => {
    const c = M.svg(
      "circle",
      { cx: 0, cy: 0, r: (t.R * (k + 1)) / 5, fill: "none", stroke: color, "stroke-width": w },
      t.svg,
    );
    M.set(c, { opacity: 0 });
    tl.to(c, { opacity: 1 }, at, { dur: 0.35 });
    return c;
  };
  const tRim = T.word(L7, "rim");
  const rimLine = hi(discs[0], 4, tRim);
  const rimLab = type(scene, "S5 rim", x0 - 100, dy - R - 76, 200, { size: 38, align: "center" });
  M.appear(tl, rimLab, tRim, { dur: 0.35, y: 8 });
  const tCoreW = T.word(L7, "core");
  tl.to([rimLine, rimLab], { opacity: 0 }, tCoreW - 0.3, { dur: 0.3 });
  // the core: untouched at 1 and 2 h, starting by 4 h
  const cores = [0, 1].map((r) => hi(discs[r], 0, tCoreW + r * 0.15));
  const core4 = hi(discs[2], 0, T.word(L7, "four"));
  const coreLab = type(scene, "S1 core", x0 + dx / 2 - 160, dy - R - 76, 320, {
    size: 38,
    align: "center",
  });
  M.appear(tl, coreLab, tCoreW, { dur: 0.35, y: 8 });
  // at 24 h it still holds 46%
  const t24 = T.word(L7, "twenty-four");
  tl.to([...cores, core4, coreLab], { opacity: 0 }, t24 - 0.2, { dur: 0.3 });
  tl.to(
    discs.slice(0, 5).map((t) => t.el),
    { opacity: 0.3 },
    t24,
    { dur: 0.5 },
  );
  tl.to(dLab.slice(0, 5), { opacity: 0.3 }, t24, { dur: 0.5 });
  hi(discs[5], 0, t24 + 0.3);
  const f46 = type(scene, "46%", x0 + 5 * dx - 200, dy - R - 172, 400, {
    size: 110,
    weight: 300,
    align: "center",
    color: GOLD,
    lineHeight: 1,
  });
  const f46t = type(scene, "left in S1 core at 24 h", x0 + 5 * dx - 300, dy - R - 46, 400, {
    size: 32,
    align: "right",
    color: INK2,
  });
  M.appear(tl, [f46, f46t], T.word(L7, "forty-six") - 0.1, { dur: 0.45, y: 12, stagger: 0.15 });
  els.push(rimLab, coreLab, f46, f46t);
  return layered(els);
}

// ------------------------------------------------------------ 5. report
// The curve again, and the ghost beside it: the plateau's remainder, reported.
export function report({ b, t0, tl, T, A, W, H, scene, img, cue }) {
  const L = b.line;
  const els = [];
  els.push(tag(scene, tl, A, img, b.speaker, 60, 30, cue(b.speaker.at)));
  const { el: sh, svg } = sheet(scene, W, H);
  els.push(sh);
  const c = chart(scene, svg, { x0: 180, x1: 1060, top: 260, bot: 690 });
  const ta = t0 + 0.1;
  tl.to([...c.axes, c.label], { opacity: 1 }, ta, { dur: 0.4 });
  tl.to(c.ticks, { opacity: 1 }, ta + 0.1, { dur: 0.4, stagger: 0.02 });
  M.appear(tl, [c.xTitle, c.yTitle, c.labelTxt], ta + 0.15, { dur: 0.4, y: 8 });
  M.drawOn(tl, [c.curve], ta + 0.2, 1.0, 0, "out-quad");
  els.push(...c.ticks.filter((t) => t.tagName === "DIV"), c.xTitle, c.yTitle, c.labelTxt);
  const plat = type(scene, "Bath plateau 91.3%", c.X(12), c.Y(72), 420, { size: 34 });
  M.appear(tl, plat, ta + 1.0, { dur: 0.4, y: 8 });
  els.push(plat);

  // the ghost at 24 h, beside the curve
  const gx = 1530;
  const gy = 430;
  const R = 170;
  const g = tablet(scene, gx, gy, R, { edge: 4, inner: 2.2 });
  M.set(g.fills, { opacity: 0 });
  M.set(g.el, { opacity: 0, scale: 0.6 });
  const tTr = T.word(L, "tracer");
  tl.to(g.el, { opacity: 1, scale: 1 }, tTr - 0.1, { dur: 0.5, ease: "out-back(1.4)" });
  g.fills.forEach((f, k) =>
    tl.to(f, { opacity: shade(AT24[k]) }, tTr + 0.3 + (4 - k) * 0.1, { dur: 0.5 }),
  );
  els.push(g.el);
  // the plateau's remainder joined to it
  tl.to(c.gap, { opacity: 1 }, T.word(L, "further") - 0.1, { dur: 0.3 });
  const join = M.svg(
    "path",
    {
      d: `M${c.bx + 8} ${(c.Y(100) + c.Y(91.3)) / 2} C${c.bx + 160} ${(c.Y(100) + c.Y(91.3)) / 2} ${gx - R - 140} ${gy} ${gx - R - 16} ${gy}`,
      fill: "none",
      stroke: GOLD,
      "stroke-width": 4,
      "stroke-dasharray": "12 10",
    },
    svg,
  );
  M.set(join, { opacity: 0 });
  tl.to(join, { opacity: 1 }, T.word(L, "further"), { dur: 0.6 });
  const g1 = type(scene, "Still in the ghost at 24 h", gx - 260, gy + R + 30, 520, {
    size: 34,
    align: "center",
  });
  const g2 = type(scene, "7.2%", gx - 200, gy + R + 78, 400, {
    size: 76,
    weight: 300,
    align: "center",
    color: GOLD,
    lineHeight: 1,
  });
  M.appear(tl, [g1, g2], T.word(L, "ghost,") - 0.1, { dur: 0.45, y: 10, stagger: 0.1 });
  els.push(g1, g2);
  // reported beside the curve: the closure under the two
  const rep = type(scene, "Closure 99.5% of label", gx - 260, 160, 520, {
    size: 40,
    align: "center",
  });
  M.appear(tl, rep, T.word(L, "beside") - 0.2, { dur: 0.45, y: 10 });
  els.push(rep);
  return layered(els);
}
