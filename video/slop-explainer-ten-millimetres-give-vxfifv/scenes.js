// Ten Millimetres, Give or Take Twelve, Explained: the scenes this video draws
// for itself (beats.js calls one export per `scene` beat in spec.json).
//
// The whole video is one desk seen from above, and the six scenes share its
// objects: a millimetre ruler (24 px to the millimetre in every scene), a
// reading card, a complaint form, a sheet of paper and a clear strip cut to
// the limits of agreement. They are built once, by the first scene, and each
// scene slides them on and off; only a scene's own notes are returned for the
// engine to clear.
//
// Every number is the paper's (slop-paper-backyard-rain-gauges-b36m76): the
// 10 mm R4 threshold and the 11 mm example from its Introduction and
// Discussion; 74 sites, 26 pairs, eighteen weeks and 1,304 paired daily totals
// from its Method; r = 0.97, the limits at -13.5 and +10.5 mm (a span of
// 24.0 mm) and the +34.8 mm day from its Results; 31.4%, 22.1%, 53.5% and
// 0.32 mm from its digit-preference results; and Table 1's 171, 46, 29 and 72
// of 318 complaints (243 the same, 75 different, 23.6%). FIG1 is the 104
// paired days its Figure 1 plots, as differences in mm, read from the PDF's
// own vector marks. The paper gives no share for the eight digits other than
// 0 and 5, so each is drawn at an eighth of the remaining 46.5%.
//
// Pencil strokes boil; type and printed objects never do.

import * as M from "./kit/motion/motion.js";
import * as C from "./kit/motion/canvas.js";

// ---------------------------------------------------------------- the data
const FIG1 = [
  1.2, -1.1, -0.7, -0.7, -7.2, 1.2, -2.6, -1.9, -1.5, 3.5, -2.5, -1.0, -0.5, -2.8, 0.3, -4.5, -6.4,
  -4.0, 0.6, -1.2, -4.5, 3.6, -2.0, 2.4, -3.8, -1.9, -5.0, 4.8, 1.8, -1.2, -1.0, 1.3, -8.0, -7.1,
  -4.8, -0.4, -4.1, -0.4, 5.8, -5.2, -0.6, 4.9, -1.4, 7.4, 1.3, -5.0, 3.8, -2.9, -8.2, -1.7, -0.4,
  -6.8, -5.5, -4.8, -6.3, -0.8, -5.4, 2.0, -1.8, -1.0, 0.0, -1.4, -4.6, -4.5, -0.1, -6.6, -12.4,
  -5.6, 8.5, -1.6, -2.2, -2.6, -6.2, -4.5, -9.4, -0.7, -15.0, 0.8, -12.3, 13.1, 0.5, -13.3, 2.4,
  -6.2, 1.1, -10.9, -1.3, -3.7, -12.0, 3.1, 3.9, -5.4, 2.3, -7.4, 2.3, -9.8, -1.2, 5.4, 1.8, 5.1,
  -4.3, 11.6, 5.8, 34.8,
];
// the same days' means of the paired totals, mm (Figure 1's x axis)
const MEANS = [
  1.2, 1.3, 2.2, 2.2, 2.3, 2.3, 2.6, 2.8, 2.8, 2.8, 3.2, 3.3, 3.4, 3.5, 3.7, 3.8, 4.1, 4.1, 4.2, 4.4, 4.5, 4.7, 4.8, 4.8, 4.9, 4.9, 5.0, 5.0, 5.2, 5.3, 5.3, 5.4, 5.5, 5.5, 5.5, 5.9, 6.0, 6.0, 6.0, 6.2, 6.4, 6.9, 7.2, 7.4, 7.6, 7.9, 7.9, 8.0, 8.1, 8.1, 8.1, 8.3, 8.3, 8.5, 8.7, 8.9, 9.1, 9.2, 9.4, 9.8, 9.9, 10.3, 10.4, 10.7, 12.1, 12.2, 12.5, 12.9, 12.9, 13.2, 13.3, 14.7, 15.4, 15.6, 15.8, 15.9, 16.1, 16.3, 16.8, 17.3, 17.5, 19.0, 20.8, 20.9, 22.0, 22.3, 22.3, 23.5, 23.9, 25.3, 27.5, 27.6, 28.1, 29.5, 31.6, 32.5, 37.9, 37.9, 39.3, 39.8, 48.5, 53.6, 64.1, 65.7,
];
const LIMITS = [-13.5, 10.5]; // 95% limits of agreement, mm
const SITES = 74;
const PAIRS = 26;
const SHARE = { 0: 31.4, 5: 22.1 }; // readings ending in 0 and in 5, per cent
const OTHER = (100 - 31.4 - 22.1) / 8; // the paper reports no split of the rest
const TABLE = [171, 46, 29, 72]; // both >=10; volunteer only; reference only; both <10
const N = TABLE.reduce((a, b) => a + b, 0); // 318

// ---------------------------------------------------------------- geometry
const MM = 24; // px per millimetre, everywhere
const RULER = { w: 1500, h: 100, pad: 30, x: 190, y: 600, off: 930 };
const SHEET = { x: 190, y: 40, w: 1540, h: 510, off: -620 };
const AXIS = { y: 410, zero: 492 }; // on the sheet: the difference axis
const RULER_SPREAD_X = SHEET.x + AXIS.zero + LIMITS[0] * MM - RULER.pad; // zero on the lower limit
const CARD = { x: RULER.x + RULER.pad + 11 * MM, y: 398, w: 364, h: 180, off: -280 };
const FORM = { x: 1240, y: 40, w: 500, h: 530, off: 1980 };
const GAUGE = { x: 200, y: 150, off: -720 };
const PENCIL = { x: 1800, y: 96, off: 1990 };
const STRIP = { w: (LIMITS[1] - LIMITS[0]) * MM, h: 110, zero: -LIMITS[0] * MM };
const STRIP_PARK = { x: 660, y: 24 };
const STRIP_ON_RULER_Y = RULER.y - 5;
// forms: 30 x 36 px at a 36 x 42 pitch
const FW = 30;
const FH = 36;
const FPX = 36;
const FPY = 42;
const UNSORTED = { x: 420, y: 214, cols: 30 };
const LEFT_X = 420;
const RIGHT_X = 1390;
const TOP_Y = 124;
const BOT_Y = 504;
const ROWS = 7;

// ---------------------------------------------------------------- helpers
const ink = "var(--video-text)";
const ink2 = "var(--video-text-2)";
const gold = "var(--video-accent)";
const bronze = "var(--video-accent-2)";
const rule = "var(--rule)";
const muted = "var(--muted)";
const hairline = "var(--hairline)";
const ground = "var(--video-ground)";
const hidden = (els) => M.set(els, { opacity: 0 });

function label(parent, s, o = {}) {
  const { x = 0, y = 0, size = 34, weight = 400, color = ink, align = "left", italic = false } = o;
  const d = M.el("div", { class: "layer", text: s }, parent);
  Object.assign(d.style, {
    fontSize: `${size}px`,
    fontWeight: String(weight),
    fontStyle: italic ? "italic" : "normal",
    color,
    whiteSpace: "nowrap",
    lineHeight: "1.15",
    fontVariantNumeric: "tabular-nums",
  });
  const w = d.offsetWidth;
  const x0 = align === "right" ? x - w : align === "center" ? x - w / 2 : x;
  M.set(d, { x: x0, y, opacity: 0 });
  d.w = w;
  return d;
}
// a pencilled note: italic, steady (its strokes boil, its letters don't)
const note = (parent, s, o = {}) => label(parent, s, { size: 36, italic: true, ...o });

function box(parent, x, y, w, h, style = {}) {
  const d = M.layer(parent, x, y);
  Object.assign(d.style, { width: `${w}px`, height: `${h}px`, boxSizing: "border-box" }, style);
  return d;
}
// a sheet of paper, as printed: white on the cream, with an ink edge
function paper(parent, x, y, w, h, edge = rule) {
  const d = box(parent, x, y, w, h, { border: `2.5px solid ${edge}` });
  d.classList.add("page");
  d.style.boxShadow = "none";
  return d;
}
function overlaySvg(parent, w, h) {
  const s = M.svg("svg", { width: w, height: h, viewBox: `0 0 ${w} ${h}`, class: "layer" }, parent);
  s.style.overflow = "visible";
  return s;
}
function shape(parent, tag, attrs, style = {}) {
  const e = M.svg(tag, attrs, parent);
  Object.assign(e.style, style);
  return e;
}

// A pencil line through pts: resampled every `step` px and pushed sideways by
// a smooth seeded wobble, so it reads as drawn by hand and boils point by point.
function hand(pts, { seed = 1, amp = 1.6, step = 16 } = {}) {
  const ph = [0, 1, 2].map((k) => M.hash(seed * 7 + k) * 6.283);
  let total = 0;
  for (let i = 0; i < pts.length - 1; i++)
    total += Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
  const out = [];
  let s = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[i + 1];
    const L = Math.hypot(x1 - x0, y1 - y0) || 1;
    const n = Math.max(1, Math.round(L / step));
    const nx = -(y1 - y0) / L;
    const ny = (x1 - x0) / L;
    const last = i === pts.length - 2;
    for (let k = 0; k < n + (last ? 1 : 0); k++) {
      const p = k / n;
      const d = s + L * p;
      const fade = Math.min(1, d / 24, (total - d) / 24);
      const w =
        amp *
        fade *
        (0.6 * Math.sin(d / 57 + ph[0]) +
          0.3 * Math.sin(d / 21 + ph[1]) +
          0.1 * Math.sin(d / 9 + ph[2]));
      out.push([x0 + (x1 - x0) * p + nx * w, y0 + (y1 - y0) * p + ny * w]);
    }
    s += L;
  }
  return "M" + out.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(" L ");
}
// a pencil stroke, ready to draw on (hidden until then)
function pencil(svg, pts, { color = rule, width = 3.5, seed = 1, amp = 1.6 } = {}) {
  const p = shape(
    svg,
    "path",
    { d: hand(pts, { seed, amp }) },
    {
      fill: "none",
      stroke: color,
      strokeWidth: `${width}px`,
      strokeLinecap: "round",
      strokeLinejoin: "round",
    },
  );
  M.prepDraw([p], 16);
  return p;
}
const drawIn = (tl, paths, t, dur = 0.5, stagger = 0) =>
  tl.to([paths].flat(), { strokeDashoffset: 0 }, t, { dur, stagger, ease: "out-cubic" });
// an arrow: its shaft and two short strokes for the head
function arrow(svg, pts, o = {}) {
  const [x1, y1] = pts.at(-1);
  const [x0, y0] = pts.at(-2);
  const a = Math.atan2(y1 - y0, x1 - x0);
  const head = (da) => [
    [x1, y1],
    [x1 - 22 * Math.cos(a + da), y1 - 22 * Math.sin(a + da)],
  ];
  return [
    pencil(svg, pts, o),
    pencil(svg, head(0.45), { ...o, seed: (o.seed ?? 1) + 31, amp: 0.4 }),
    pencil(svg, head(-0.45), { ...o, seed: (o.seed ?? 1) + 32, amp: 0.4 }),
  ];
}
// a closed loop round a box, drawn in one go, its ends overlapping a little
function loopPts(x, y, w, h, r) {
  const pts = [];
  const arc = (cx, cy, a0) => {
    for (let k = 0; k <= 6; k++) {
      const a = a0 + (k / 6) * (Math.PI / 2);
      pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
    }
  };
  pts.push([x + w * 0.45, y - 4]);
  arc(x + w - r, y + r, -Math.PI / 2);
  arc(x + w - r, y + h - r, 0);
  arc(x + r, y + h - r, Math.PI / 2);
  arc(x + r, y + r, Math.PI);
  pts.push([x + w * 0.62, y + 5]);
  return pts;
}
function ellipsePts(cx, cy, rx, ry) {
  const pts = [];
  for (let k = 0; k <= 26; k++) {
    const a = -1.9 + (k / 24) * 6.283;
    const grow = 1 + 0.06 * (k / 26);
    pts.push([cx + rx * grow * Math.cos(a), cy + ry * grow * Math.sin(a)]);
  }
  return pts;
}

function tokens(S) {
  const cs = getComputedStyle(S.root);
  const v = (k) => cs.getPropertyValue(k).trim();
  const probe = M.el("div", { class: "page" }, S.root);
  const white = getComputedStyle(probe).backgroundColor;
  probe.remove();
  return { ink: v("--video-text"), gold: v("--video-accent"), muted: v("--muted"), white };
}

// the researcher speaking: headshot, name and school
function speaker(scene, A, img, ref, x, y) {
  const who = A.people[ref.headshot];
  const chip = M.layer(scene, x, y);
  const face = img(ref);
  face.classList.add("headshot");
  Object.assign(face.style, {
    position: "absolute",
    left: "0px",
    top: "0px",
    width: "96px",
    height: "96px",
  });
  chip.appendChild(face);
  const line = (s, top, size, color) => {
    const d = M.el("div", { text: s }, chip);
    Object.assign(d.style, {
      position: "absolute",
      left: "118px",
      top: `${top}px`,
      fontSize: `${size}px`,
      whiteSpace: "nowrap",
      color,
    });
  };
  line(who.name, 2, 40, ink);
  line(who.school, 54, 30, ink2);
  hidden(chip);
  return chip;
}

// ---------------------------------------------------------------- the desk
// Everything two scenes share, built once in stacking order and left off the
// desk (and hidden) until a scene slides it on.
let D = null;
function desk({ scene }) {
  if (D) return D;
  D = {};

  // --- the sheet of paper the counters and the dot plot sit on
  D.sheet = paper(scene, SHEET.x, SHEET.off, SHEET.w, SHEET.h, muted);
  hidden(D.sheet);

  // --- the ruler: 0 to 60 mm, a tick per millimetre, with a gold rider at 10
  const ruler = M.layer(scene, RULER.x, RULER.off);
  const rs = overlaySvg(ruler, RULER.w, RULER.h);
  shape(
    rs,
    "rect",
    { x: 0, y: 0, width: RULER.w, height: RULER.h, rx: 8 },
    { fill: ground, stroke: rule, strokeWidth: "2.5px" },
  );
  for (let mm = 0; mm <= 60; mm++) {
    const x = RULER.pad + mm * MM;
    const len = mm % 10 === 0 ? 36 : mm % 5 === 0 ? 26 : 15;
    shape(
      rs,
      "line",
      { x1: x, y1: 1, x2: x, y2: len },
      { stroke: rule, strokeWidth: mm % 10 === 0 ? "3px" : "2px" },
    );
    if (mm % 10 === 0) {
      const t = M.svg(
        "text",
        { x, y: 78, "text-anchor": "middle", text: String(mm), fill: ink },
        rs,
      );
      Object.assign(t.style, { fontSize: "34px", fontWeight: "400" });
    }
  }
  D.rider = box(ruler, RULER.pad + 10 * MM - 8, -22, 16, 62, {
    background: gold,
    borderRadius: "3px",
  });
  hidden(D.rider);
  D.riderLabel = label(ruler, "R4 threshold: 10 mm", {
    x: RULER.pad + 10 * MM,
    y: RULER.h + 12,
    size: 34,
    align: "center",
  });
  hidden(ruler);
  D.ruler = ruler;

  // --- the wedge gauge, lying on the desk: its water stands at the reading
  const gauge = M.layer(scene, GAUGE.off, GAUGE.y);
  const gs = overlaySvg(gauge, 640, 150);
  const top = (x) => 52 - (x / 600) * 36; // the wedge widens to the right
  const bot = (x) => 98 + (x / 600) * 36;
  const level = 250;
  shape(
    gs,
    "path",
    { d: `M0 ${top(0)} L${level} ${top(level)} L${level} ${bot(level)} L0 ${bot(0)} Z` },
    { fill: `color-mix(in srgb, ${gold} 30%, transparent)`, stroke: "none" },
  );
  shape(
    gs,
    "path",
    { d: `M0 ${top(0)} L600 ${top(600)} L600 ${bot(600)} L0 ${bot(0)} Z` },
    { fill: "none", stroke: rule, strokeWidth: "2.5px", strokeLinejoin: "round" },
  );
  shape(
    gs,
    "path",
    {
      d: `M600 ${top(600) + 14} L632 ${top(600) + 14} L632 ${bot(600) - 14} L600 ${bot(600) - 14}`,
    },
    { fill: "none", stroke: rule, strokeWidth: "2.5px", strokeLinejoin: "round" },
  );
  for (let k = 1; k <= 22; k++) {
    const x = k * 26;
    const len = k % 5 === 0 ? 22 : 12;
    shape(
      gs,
      "line",
      { x1: x, y1: bot(x), x2: x, y2: bot(x) - len },
      { stroke: rule, strokeWidth: "2px" },
    );
  }
  shape(
    gs,
    "line",
    { x1: level, y1: top(level), x2: level, y2: bot(level) },
    { stroke: gold, strokeWidth: "4px" },
  );
  hidden(gauge);
  D.gauge = gauge;

  // --- the complaint form, with its stamp
  const form = paper(scene, FORM.off, FORM.y, FORM.w, FORM.h);
  const ftext = (s, x, y, size, o = {}) => {
    const d = label(form, s, { x, y, size, ...o });
    M.set(d, { opacity: 1 });
    return d;
  };
  ftext("Blocked-drain complaint", 28, 24, 34, { weight: 600 });
  box(form, 28, 80, FORM.w - 60, 2, { background: hairline });
  box(form, 28, 104, 380, 10, { background: hairline });
  box(form, 28, 130, 260, 10, { background: hairline });
  ftext("Nearest reading", 28, 168, 30, { color: ink2 });
  D.formReading = note(form, "11 mm", { x: 28, y: 204, size: 56 });
  D.formSvg = overlaySvg(form, FORM.w, FORM.h);
  box(form, 28, 290, FORM.w - 60, 2, { background: hairline });
  ftext("Service code", 28, 306, 30, { color: ink2 });
  const stamp = box(form, 22, 358, 478, 142, { border: `5px solid ${gold}`, color: gold });
  const st = (s, top, size, weight) => {
    const d = M.el("div", { text: s }, stamp);
    Object.assign(d.style, {
      position: "absolute",
      left: "18px",
      top: `${top}px`,
      fontSize: `${size}px`,
      fontWeight: String(weight),
      whiteSpace: "nowrap",
      lineHeight: "1",
    });
  };
  st("R4", 12, 70, 600);
  st("CONSISTENT WITH RAINFALL", 92, 30, 600);
  M.set(stamp, { transformOrigin: "50% 50%", rotation: -3, opacity: 0 });
  D.stamp = stamp;
  hidden(form);
  D.form = form;

  // --- the volunteer's reading, on a card whose left edge is its index line
  const card = paper(scene, CARD.x, CARD.off, CARD.w, CARD.h);
  const ct = (s, x, y, size, o = {}) => M.set(label(card, s, { x, y, size, ...o }), { opacity: 1 });
  ct("Volunteer reading", 24, 18, 32, { color: ink2 });
  ct("11 mm", 22, 62, 96, { weight: 300 });
  box(card, -2.5, CARD.h - 4, 3.5, RULER.y - CARD.y - CARD.h + 4, { background: rule });
  D.cardSvg = overlaySvg(card, CARD.w, CARD.h);
  hidden(card);
  D.card = card;

  // --- a pencil, lying at the desk's right edge
  const pen = M.layer(scene, PENCIL.off, PENCIL.y);
  const ps = overlaySvg(pen, 40, 440);
  const pst = { fill: ground, stroke: rule, strokeWidth: "2.5px", strokeLinejoin: "round" };
  shape(ps, "rect", { x: 4, y: 0, width: 32, height: 36, rx: 7 }, { ...pst, fill: hairline });
  shape(ps, "rect", { x: 4, y: 36, width: 32, height: 24 }, pst);
  shape(ps, "rect", { x: 4, y: 60, width: 32, height: 306 }, pst);
  shape(ps, "line", { x1: 15, y1: 60, x2: 15, y2: 366 }, { stroke: muted, strokeWidth: "2px" });
  shape(ps, "line", { x1: 25, y1: 60, x2: 25, y2: 366 }, { stroke: muted, strokeWidth: "2px" });
  shape(ps, "path", { d: "M4 366 L20 428 L36 366 Z" }, pst);
  shape(ps, "path", { d: "M15.4 410 L20 428 L24.6 410 Z" }, { fill: ink, stroke: "none" });
  M.set(pen, { rotation: 3, opacity: 0 });
  D.pencil = pen;

  // --- the clear strip, cut to the limits of agreement: 24.0 mm, zero marked
  const strip = M.layer(scene, STRIP_PARK.x, STRIP_PARK.y);
  box(strip, 0, 0, STRIP.w, STRIP.h, {
    border: `3.5px solid ${gold}`,
    background: `color-mix(in srgb, ${gold} 16%, transparent)`,
  });
  box(strip, STRIP.zero - 1.5, 0, 3, STRIP.h, { background: gold });
  D.sliver = box(strip, STRIP.w - 0.32 * MM, 0, 0.32 * MM, STRIP.h, { background: gold });
  hidden(D.sliver);
  hidden(strip);
  D.strip = strip;

  // each of these waits off the desk between scenes, by design
  for (const e of [D.sheet, D.ruler, D.gauge, D.form, D.card, D.pencil, D.strip])
    e.setAttribute("data-layout-allow-overflow", "");
  return D;
}

// ================================================================ the rule
// One reading, one form: the card sits at 11 mm on the ruler, the rider marks
// the 10 mm threshold, and the form is stamped R4.
export function rule$({ t0, t1, tl, T, scene, W, H, b }) {
  const L = b.line;
  const d = desk({ scene });
  const a = t0 + 0.35; // the hero's backdrop is still clearing before this

  // the ruler slides up from the desk's near edge; the pencil is already there
  tl.set(d.ruler, { opacity: 1 }, a);
  tl.to(d.ruler, { y: RULER.y }, a, { dur: 0.7, ease: "out-cubic" });
  tl.set(d.pencil, { opacity: 1 }, a);
  tl.to(d.pencil, { x: PENCIL.x }, a, { dur: 0.7, ease: "out-cubic" });
  tl.set(d.gauge, { opacity: 1 }, a + 0.15);
  tl.to(d.gauge, { x: GAUGE.x }, a + 0.15, { dur: 0.7, ease: "out-cubic" });
  // the morning's reading, set against the ruler at 11
  tl.set(d.card, { opacity: 1 }, a + 0.45);
  tl.to(d.card, { y: CARD.y }, a + 0.45, { dur: 0.7, ease: "out-cubic" });

  const svg = overlaySvg(scene, W, H);
  // from the gauge's water line to the card
  const g2c = arrow(
    svg,
    [
      [GAUGE.x + 262, GAUGE.y + 148],
      [GAUGE.x + 300, GAUGE.y + 196],
      [CARD.x + 60, CARD.y - 14],
    ],
    { seed: 3 },
  );
  drawIn(tl, g2c, a + 1.15, 0.45, 0.12);

  // the complaint arrives
  const tForm = T.word(L, "blocked") - 0.2;
  tl.set(d.form, { opacity: 1 }, tForm);
  tl.to(d.form, { x: FORM.x }, tForm, { dur: 0.75, ease: "out-cubic" });

  // the nearest reading is pencilled onto it
  const tNear = T.word(L, "nearest");
  const c2f = arrow(
    svg,
    [
      [CARD.x + CARD.w + 16, CARD.y + 70],
      [1020, 330],
      [FORM.x - 16, FORM.y + 240],
    ],
    { seed: 5 },
  );
  drawIn(tl, c2f, tNear - 0.1, 0.5, 0.12);
  tl.to(d.formReading, { opacity: 1 }, tNear + 0.35, { dur: 0.3 });
  const under = pencil(
    d.formSvg,
    [
      [28, 272],
      [190, 270],
    ],
    { seed: 7 },
  );
  drawIn(tl, under, tNear + 0.5, 0.35);

  // the threshold: a gold rider at 10 mm
  const tTen = T.word(L, "ten") - 0.1;
  tl.fromTo(d.rider, { opacity: 0, y: "-=46" }, { opacity: 1, y: "+=46" }, tTen, {
    dur: 0.4,
    ease: "out-back(1.4)",
    immediate: false,
  });
  tl.to(d.riderLabel, { opacity: 1 }, tTen + 0.25, { dur: 0.4 });

  // closed: the stamp comes down
  const tStamp = T.word(L, "closed");
  tl.fromTo(
    d.stamp,
    { opacity: 0, scaleX: 1.5, scaleY: 1.5 },
    { opacity: 1, scaleX: 1, scaleY: 1 },
    tStamp,
    { dur: 0.22, ease: "in-quad", immediate: false },
  );

  // and nobody is sent
  const tNo = T.word(L, "No") - 0.05;
  const n1 = note(scene, "closed without", { x: 1190, y: 448, size: 40, align: "right" });
  const n2 = note(scene, "inspection", { x: 1190, y: 496, size: 40, align: "right" });
  M.appear(tl, [n1, n2], tNo, { dur: 0.4, y: 10, stagger: 0.1 });
  const nUnder = pencil(
    svg,
    [
      [1190 - n2.w, 548],
      [1192, 546],
    ],
    { seed: 9 },
  );
  drawIn(tl, nUnder, tNo + 0.4, 0.35);

  tl.boil([...g2c, ...c2f, nUnder], { amp: 0.9, from: a + 1, to: t1 + 0.5 });
  // the form's own pencil mark keeps boiling for as long as the form is about
  tl.boil(under, { amp: 0.9, from: tNear, to: T.start(6) + 1 });

  // the reading and the form leave; the ruler and the pencil stay
  tl.to(d.card, { y: CARD.off }, t1 - 0.05, { dur: 0.5, ease: "in-cubic" });
  tl.to(d.form, { x: FORM.off }, t1 - 0.05, { dur: 0.5, ease: "in-cubic" });
  tl.to(d.gauge, { x: GAUGE.off }, t1 - 0.05, { dur: 0.5, ease: "in-cubic" });
  return [svg, n1, n2];
}
export { rule$ as rule };

// ================================================================ the pairs
// 74 counters, one per volunteer site, dealt onto a sheet of paper; 26 of them
// slide out and get a reference counter beside them.
const slotSite = (i) => ({ x: 70 + (i % 10) * 44, y: 122 + Math.floor(i / 10) * 44 });
const slotPair = (k) => ({ x: 640 + (k % 7) * 120, y: 150 + Math.floor(k / 7) * 78 });
const PAIRED = Array.from({ length: SITES }, (_, i) => i)
  .sort((p, q) => M.hash(p + 3) - M.hash(q + 3))
  .slice(0, PAIRS)
  .sort((p, q) => p - q);

export function pairs({ b, t0, t1, tl, T, A, scene, img }) {
  const L = b.line;
  const d = desk({ scene });
  const sheet = d.sheet;

  tl.set(sheet, { opacity: 1 }, t0);
  tl.to(sheet, { y: SHEET.y }, t0, { dur: 0.7, ease: "out-cubic" });

  // the counters ride on the sheet
  const disc = (x, y, fill, square = false) => {
    const c = box(sheet, x, y, 30, 30, {
      border: `2.5px solid ${rule}`,
      background: fill,
      borderRadius: square ? "3px" : "50%",
    });
    hidden(c);
    return c;
  };
  const sites = Array.from({ length: SITES }, (_, i) => {
    const s = slotSite(i);
    return disc(s.x, s.y, ground);
  });
  sites.forEach((c, i) =>
    tl.fromTo(c, { opacity: 0, y: "-=14" }, { opacity: 1, y: "+=14" }, t0 + 0.55 + i * 0.011, {
      dur: 0.25,
      ease: "out-quad",
    }),
  );
  const n74 = note(sheet, "74 volunteer sites", { x: 66, y: 52 });
  M.appear(tl, n74, t0 + 1.0, { dur: 0.4, y: 10 });

  // 26 of them have a council gauge within a kilometre
  const tOut = T.word(L, "gauges") - 0.15;
  const refs = PAIRED.map((i, k) => {
    const p = slotPair(k);
    tl.to(sites[i], { x: p.x, y: p.y }, tOut + k * 0.022, { dur: 0.7, ease: "in-out-cubic" });
    return disc(p.x + 38, p.y, ink, true);
  });
  const n26 = note(sheet, "26 within 1 km of a council gauge", { x: 636, y: 52 });
  M.appear(tl, n26, tOut + 0.7, { dur: 0.4, y: 10 });
  const tRef = T.word(L, "calibrated") - 0.05;
  refs.forEach((r, k) =>
    tl.fromTo(
      r,
      { opacity: 0, scaleX: 0.4, scaleY: 0.4 },
      { opacity: 1, scaleX: 1, scaleY: 1 },
      tRef + k * 0.03,
      { dur: 0.3, ease: "out-back(1.4)" },
    ),
  );
  refs.forEach((r) => M.set(r, { transformOrigin: "50% 50%" }));

  const nWeeks = note(sheet, "18 weeks: 1,304 paired daily totals", { x: 636, y: 444, size: 40 });
  M.appear(tl, nWeeks, T.word(L, "eighteen") - 0.1, { dur: 0.4, y: 10 });
  const sv = overlaySvg(sheet, SHEET.w, SHEET.h);
  const under = pencil(
    sv,
    [
      [636, 496],
      [636 + nWeeks.w, 494],
    ],
    { seed: 11 },
  );
  drawIn(tl, under, T.word(L, "eighteen") + 0.3, 0.5);
  tl.boil(under, { amp: 0.9, from: T.word(L, "eighteen"), to: t1 + 0.6 });

  // the notes clear with the scene; the counters wait for the next one
  tl.to([n74, n26, nWeeks, under], { opacity: 0 }, t1, { dur: 0.4, ease: "in-cubic" });
  D.sites = sites;
  D.refs = refs;

  const chip = speaker(scene, A, img, b.speaker, 1240, 752);
  M.appear(tl, chip, t0 + 0.2, { dur: 0.5, y: 12 });
  return [chip];
}

// ================================================================ the spread
// The pairs become the 104 paired days of the paper's Figure 1, stacked along
// a pencilled axis of volunteer minus reference; the limits draw on, and the
// ruler measures the span between them.
export function spread({ b, t0, t1, tl, T, scene, W, H }) {
  const L = b.line;
  const d = desk({ scene });
  const sheet = d.sheet;
  const paired = new Set(PAIRED);

  // the 48 sites with no reference gauge slide off the desk
  D.sites.forEach((c, i) => {
    if (paired.has(i)) return;
    const at = t0 + M.hash(i + 40) * 0.25;
    tl.to(c, { x: "-=760" }, at, { dur: 0.6, ease: "in-cubic" });
    tl.set(c, { opacity: 0 }, at + 0.62);
  });

  const sv = overlaySvg(sheet, SHEET.w, SHEET.h);

  // the two records against each other: each of Figure 1's paired days at
  // (reference, volunteer), which is what the correlation describes
  // (the reference axis is stretched to use the sheet; the pencil line is equality)
  const SC = { x: 90, y: 446, kx: 12, ky: 4.4 };
  const tSc = t0 + 0.45;
  const scAxes = [
    pencil(
      sv,
      [
        [SC.x, SC.y - 386],
        [SC.x, SC.y],
        [SC.x + 70 * SC.kx, SC.y],
      ],
      { seed: 12, amp: 1.2 },
    ),
    pencil(
      sv,
      [
        [SC.x, SC.y],
        [SC.x + 70 * SC.kx, SC.y - 70 * SC.ky],
      ],
      { seed: 14, amp: 1.2, color: muted, width: 3 },
    ),
  ];
  drawIn(tl, scAxes, tSc - 0.1, 0.6, 0.35);
  const scV = note(sheet, "volunteer", { x: SC.x + 14, y: 38, size: 34 });
  const scR = note(sheet, "reference", {
    x: SC.x + 70 * SC.kx,
    y: SC.y + 6,
    size: 34,
    align: "right",
  });
  tl.to([scV, scR], { opacity: 1 }, tSc + 0.3, { dur: 0.4 });
  const tR = T.word(L, "rise");
  const nR = note(sheet, "r = 0.97", { x: 210, y: 96, size: 72 });
  M.appear(tl, nR, tR, { dur: 0.4, y: 10 });
  const rUnder = pencil(
    sv,
    [
      [210, 188],
      [210 + nR.w, 186],
    ],
    { seed: 13 },
  );
  drawIn(tl, rUnder, tR + 0.35, 0.4);
  const nN = [
    note(sheet, "104 paired days,", { x: 990, y: 300, size: 40 }),
    note(sheet, "one per site-month", { x: 990, y: 350, size: 40 }),
  ];
  M.appear(tl, nN, tR + 0.6, { dur: 0.4, y: 10, stagger: 0.12 });
  // it is set aside when the differences are lined up
  const tBut = T.word(L, "But") - 0.1;
  tl.to([...scAxes, scV, scR, nR, rUnder, ...nN], { opacity: 0 }, tBut, { dur: 0.35, ease: "in-cubic" });

  // the axis, in pencil
  const tAxis = T.word(L, "line") - 0.1;
  const ax = (mm) => AXIS.zero + mm * MM;
  const axis = pencil(
    sv,
    [
      [ax(-18) - 12, AXIS.y],
      [ax(38) + 12, AXIS.y],
    ],
    { seed: 15, amp: 1.2 },
  );
  drawIn(tl, axis, tAxis, 0.7);
  const ticks = [-10, 0, 10, 20, 30].map((mm, k) => {
    const tk = pencil(
      sv,
      [
        [ax(mm), AXIS.y],
        [ax(mm), AXIS.y + 14],
      ],
      { seed: 17 + k, amp: 0.3 },
    );
    const s = mm > 0 ? `+${mm}` : mm < 0 ? `−${-mm}` : "0";
    const lab = note(sheet, s, { x: ax(mm), y: AXIS.y + 18, size: 34, align: "center" });
    drawIn(tl, tk, tAxis + 0.3 + k * 0.08, 0.2);
    tl.to(lab, { opacity: 1 }, tAxis + 0.4 + k * 0.08, { dur: 0.3 });
    return tk;
  });
  const title = label(sheet, "Volunteer minus reference (mm)", {
    x: SHEET.w - 30,
    y: 22,
    size: 34,
    color: ink2,
    align: "right",
  });
  tl.to(title, { opacity: 1 }, tAxis + 0.5, { dur: 0.4 });

  // the dots: each paired day leaves its pair for the scatter, then drops to
  // its whole millimetre of difference, stacked
  const tFly = T.word(L, "differences") - 0.25;
  const order = FIG1.map((v, i) => ({ v, i, col: Math.round(v) })).sort(
    (p, q) => p.col - q.col || p.i - q.i,
  );
  const height = new Map();
  order.forEach((o, rank) => {
    const n = height.get(o.col) ?? 0;
    height.set(o.col, n + 1);
    const from = slotPair(o.i % PAIRS);
    const dot = box(sheet, from.x + 24, from.y + 5, 20, 20, {
      background: ink,
      borderRadius: "50%",
    });
    M.set(dot, { transformOrigin: "50% 50%", opacity: 0 });
    const vol = MEANS[o.i] + o.v / 2;
    const ref = MEANS[o.i] - o.v / 2;
    const at1 = tSc + M.hash(o.i + 70) * 0.45;
    tl.set(dot, { opacity: 1 }, at1);
    tl.to(
      dot,
      { x: SC.x + ref * SC.kx - 10, y: SC.y - vol * SC.ky - 10, scaleX: 0.7, scaleY: 0.7 },
      at1,
      { dur: 0.7, ease: "in-out-cubic" },
    );
    const at2 = tFly + (rank / FIG1.length) * 1.15;
    tl.to(
      dot,
      { x: ax(o.col) - 10, y: AXIS.y - 12 - n * 22 - 10, scaleX: 1, scaleY: 1 },
      at2,
      { dur: 0.75, ease: "in-out-cubic" },
    );
  });
  // the pairs are spent
  const pairEls = [...PAIRED.map((i) => D.sites[i]), ...D.refs];
  tl.to(pairEls, { opacity: 0 }, tSc, { dur: 0.6, ease: "in-quad" });

  // the largest difference in the series, as the paper reports it
  const xo = ax(35);
  const tOut = T.word(L, "spread") - 0.1;
  const o1 = note(sheet, "+34.8 mm", { x: xo, y: 252, align: "center" });
  const o2 = note(sheet, "on a 65.7 mm day", { x: xo, y: 296, align: "center" });
  M.appear(tl, [o1, o2], tOut, { dur: 0.4, y: 10, stagger: 0.08 });
  const oTick = pencil(
    sv,
    [
      [xo, 346],
      [xo + 1, 378],
    ],
    { seed: 23, amp: 0.4 },
  );
  drawIn(tl, oTick, tOut + 0.3, 0.25);

  // the 95% limits of agreement, down to the ruler
  const tLim = T.word(L, "Ninety-five") - 0.05;
  const lims = LIMITS.map((mm, k) =>
    pencil(
      sv,
      [
        [ax(mm), 70],
        [ax(mm) + (k ? -1 : 1), RULER.y - SHEET.y - 2],
      ],
      { color: gold, width: 4.5, seed: 25 + k, amp: 1.3 },
    ),
  );
  drawIn(tl, lims, tLim, 0.55, 0.3);
  const l1 = note(sheet, "−13.5 mm", { x: ax(LIMITS[0]), y: 20, color: bronze, align: "center" });
  const l2 = note(sheet, "+10.5 mm", { x: ax(LIMITS[1]), y: 20, color: bronze, align: "center" });
  M.appear(tl, l1, tLim + 0.3, { dur: 0.35, y: 8 });
  M.appear(tl, l2, tLim + 0.6, { dur: 0.35, y: 8 });

  tl.boil([...scAxes, rUnder, axis, ...ticks, oTick, ...lims], { amp: 0.9, from: t0, to: t1 + 0.7 });

  // the ruler measures the span: its zero to the lower limit
  const tSpan = T.word(L, "span");
  tl.to(d.ruler, { x: RULER_SPREAD_X }, tSpan - 0.85, { dur: 0.75, ease: "in-out-cubic" });
  // and a clear strip is cut to it
  const sx = SHEET.x + ax(LIMITS[0]);
  tl.set(d.strip, { x: sx, y: STRIP_ON_RULER_Y - 26 }, tSpan - 0.2);
  tl.to(d.strip, { opacity: 1, y: STRIP_ON_RULER_Y }, tSpan - 0.05, {
    dur: 0.4,
    ease: "out-cubic",
  });

  const t24 = T.word(L, "twenty-four");
  const big = label(scene, "24.0 mm", {
    x: sx + STRIP.w - 30,
    y: RULER.y + RULER.h + 8,
    size: 104,
    weight: 300,
    color: gold,
  });
  const sub = label(scene, "95% limits of agreement", {
    x: sx + STRIP.w - 30 + big.w + 28,
    y: RULER.y + RULER.h + 66,
    size: 36,
  });
  M.appear(tl, big, t24 - 0.05, { dur: 0.45, y: 14 });
  M.appear(tl, sub, t24 + 0.35, { dur: 0.4, y: 10 });
  // the threshold sits inside it
  tl.to(d.rider, { scaleY: 1.25 }, t24 + 1.0, { dur: 0.25, ease: "out-quad", yoyo: true });
  M.set(d.rider, { transformOrigin: "50% 100%" });

  // the sheet goes back off the top of the desk, the ruler off the bottom, and
  // the strip is kept, up out of the way
  tl.to(sheet, { y: SHEET.off }, t1, { dur: 0.6, ease: "in-cubic" });
  tl.set(sheet, { opacity: 0 }, t1 + 0.62);
  tl.to(d.strip, { x: STRIP_PARK.x, y: STRIP_PARK.y }, t1, { dur: 0.8, ease: "in-out-cubic" });
  tl.to(d.ruler, { y: RULER.off }, t1, { dur: 0.5, ease: "in-cubic" });
  return [big, sub];
}

// ================================================================ the digits
// Reading slips stacked by their final digit, a slip to the per cent: the 0 and
// 5 stacks climb to the paper's 31.4% and 22.1%.
export function digits({ b, t0, t1, tl, T, A, scene, img, W, H }) {
  const L = b.line;
  const d = desk({ scene });
  const BASE = 770;
  const PCT = 18;
  const colX = (g) => 215 + g * 150;
  const SW = 110;
  const els = [];
  const svg = overlaySvg(scene, W, H);
  els.push(svg);

  const base = pencil(
    svg,
    [
      [180, BASE + 3],
      [1716, BASE + 2],
    ],
    { seed: 31, amp: 1.2 },
  );
  drawIn(tl, base, t0 + 0.4, 0.6);

  const tClimb = { 0: T.word(L, "Thirty-one") - 0.1, 5: T.word(L, "twenty-two") - 0.1 };
  const stacks = {};
  const digitLabels = [];
  for (let g = 0; g < 10; g++) {
    const share = SHARE[g] ?? OTHER;
    const lit = g in SHARE;
    const col = M.layer(scene, 0, 0);
    els.push(col);
    stacks[g] = col;
    for (let k = 0; k < share; k++) {
      const frac = Math.min(1, share - k);
      const h = Math.max(3, Math.round((PCT - 2) * frac));
      const slip = box(
        col,
        colX(g),
        BASE - k * PCT - h,
        SW,
        h,
        lit ? { background: gold } : { border: `1.5px solid ${rule}` },
      );
      if (!lit) {
        slip.classList.add("page");
        slip.style.boxShadow = "none";
      }
      const at = k < OTHER ? t0 + 0.55 + k * 0.09 + g * 0.025 : tClimb[g] + (k - 6) * 0.058;
      tl.fromTo(slip, { opacity: 0, y: "-=12" }, { opacity: 1, y: "+=12" }, at, {
        dur: 0.2,
        ease: "out-quad",
      });
    }
    const dl = label(scene, String(g), {
      x: colX(g) + SW / 2,
      y: BASE + 14,
      size: 48,
      weight: lit ? 600 : 400,
      color: lit ? bronze : ink,
      align: "center",
    });
    tl.to(dl, { opacity: 1 }, t0 + 0.5 + g * 0.03, { dur: 0.3 });
    digitLabels.push(dl);
    els.push(dl);
  }

  // what no preference would look like
  const tRound = T.word(L, "round") - 0.1;
  const y10 = BASE - 10 * PCT;
  const dashes = [];
  for (let x = 184; x < 1700; x += 44)
    dashes.push(
      pencil(
        svg,
        [
          [x, y10],
          [x + 24, y10],
        ],
        { seed: 33 + x, amp: 0.5, width: 3 },
      ),
    );
  drawIn(tl, dashes, tRound, 0.12, 0.018);
  const n10 = note(scene, "10% each under no preference", { x: 1716, y: y10 - 52, align: "right" });
  M.appear(tl, n10, tRound + 0.5, { dur: 0.4, y: 10 });
  els.push(n10);

  // the two heaps, named when they stand
  const top = (g) => BASE - SHARE[g] * PCT;
  const big0 = label(scene, "31.4%", {
    x: colX(0) + SW + 20,
    y: top(0) - 6,
    size: 72,
    weight: 300,
    color: gold,
  });
  const big5 = label(scene, "22.1%", {
    x: colX(5) + SW + 20,
    y: top(5) - 6,
    size: 72,
    weight: 300,
    color: gold,
  });
  M.appear(tl, big0, tClimb[0] + 1.35, { dur: 0.4, y: 12 });
  M.appear(tl, big5, tClimb[5] + 0.85, { dur: 0.4, y: 12 });
  els.push(big0, big5);
  const ring = (g, word, seed) => {
    const r = pencil(svg, ellipsePts(colX(g) + SW / 2, BASE + 42, 38, 34), {
      color: gold,
      width: 4.5,
      seed,
      amp: 1,
    });
    drawIn(tl, r, T.word(L, word) - 0.05, 0.45);
    return r;
  };
  const rings = [ring(0, "zero", 41), ring(5, "five", 43)];

  // the strip, parked, and what setting the heaps aside does to it
  const n24 = note(scene, "24.0 mm", { x: STRIP_PARK.x, y: STRIP_PARK.y + STRIP.h + 14, size: 40 });
  M.appear(tl, n24, t0 + 0.9, { dur: 0.4, y: 10 });
  els.push(n24);
  const tAside = T.word(L, "aside") - 0.1;
  tl.to([stacks[0], stacks[5], big0, big5], { opacity: 0.22 }, tAside, {
    dur: 0.5,
    ease: "out-quad",
  });
  const n53 = note(scene, "53.5% of the series set aside", { x: 400, y: 330 });
  M.appear(tl, n53, tAside + 0.3, { dur: 0.4, y: 10 });
  els.push(n53);
  const tNarrow = T.word(L, "narrows");
  tl.set(d.sliver, { opacity: 1 }, tNarrow);
  tl.to(d.sliver, { x: "+=30" }, tNarrow + 0.1, { dur: 0.5, ease: "out-cubic" });
  const tThird = T.word(L, "third") - 0.1;
  const nNar = note(scene, "narrower by 0.32 mm", {
    x: STRIP_PARK.x + STRIP.w + 84,
    y: STRIP_PARK.y + 30,
    size: 40,
  });
  M.appear(tl, nNar, tThird, { dur: 0.4, y: 10 });
  els.push(nNar);
  const nArrow = arrow(
    svg,
    [
      [STRIP_PARK.x + STRIP.w + 78, STRIP_PARK.y + 56],
      [STRIP_PARK.x + STRIP.w + 62, STRIP_PARK.y + 58],
      [STRIP_PARK.x + STRIP.w + 46, STRIP_PARK.y + 57],
    ],
    { seed: 45, amp: 0.8 },
  );
  drawIn(tl, nArrow, tThird + 0.3, 0.35, 0.1);
  // the sliver goes back before the strip is used again
  tl.to(d.sliver, { opacity: 0 }, t1, { dur: 0.3 });
  tl.set(d.sliver, { x: STRIP.w - 0.32 * MM }, t1 + 0.35);

  tl.boil([base, ...dashes, ...rings, ...nArrow], { amp: 0.9, from: t0, to: t1 + 0.5 });

  const chip = speaker(scene, A, img, b.speaker, 40, 24);
  M.appear(tl, chip, t0 + 0.2, { dur: 0.5, y: 12 });
  els.push(chip);
  return els;
}

// ================================================================ the overlay
// Back to the one reading: the strip is laid on the ruler with its zero mark
// on 11 mm, and the 10 mm rider is inside it.
export function overlay({ b, t0, t1, tl, T, scene, W, H }) {
  const L = b.line;
  const d = desk({ scene });

  tl.set(d.ruler, { x: RULER.x }, t0 - 0.05);
  tl.to(d.ruler, { y: RULER.y }, t0, { dur: 0.7, ease: "out-cubic" });
  tl.set(d.card, { x: -CARD.w - 40, y: CARD.y }, t0 - 0.05);
  tl.to(d.card, { x: CARD.x }, t0 + 0.2, { dur: 0.7, ease: "out-cubic" });
  tl.to(d.form, { x: FORM.x }, t0 + 0.2, { dur: 0.7, ease: "out-cubic" });
  tl.to(d.gauge, { x: GAUGE.x }, t0 + 0.2, { dur: 0.7, ease: "out-cubic" });

  const svg = overlaySvg(scene, W, H);
  // this reading
  const tEleven = T.word(L, "eleven");
  const cu = pencil(
    d.cardSvg,
    [
      [24, 166],
      [268, 163],
    ],
    { color: gold, width: 4.5, seed: 51 },
  );
  drawIn(tl, cu, tEleven, 0.4);

  // the strip comes down onto it: zero mark on 11 mm
  const tAny = T.word(L, "anywhere");
  const sx = CARD.x - STRIP.zero;
  tl.to(d.strip, { x: sx, y: STRIP_ON_RULER_Y }, tAny - 0.75, { dur: 0.95, ease: "in-out-cubic" });

  // its ends, as the paper gives them
  const yN = RULER.y + RULER.h + 76;
  const tLow = T.word(L, "below") - 0.05;
  const tHigh = T.word(L, "twenty-two") - 0.05;
  const lo = pencil(
    svg,
    [
      [sx, STRIP_ON_RULER_Y + STRIP.h + 8],
      [sx - 1, yN - 6],
    ],
    { seed: 53, amp: 0.5 },
  );
  const hi = pencil(
    svg,
    [
      [sx + STRIP.w, STRIP_ON_RULER_Y + STRIP.h + 8],
      [sx + STRIP.w + 1, yN - 6],
    ],
    { seed: 55, amp: 0.5 },
  );
  const nLo = note(scene, "roughly −3 mm", { x: sx - 62, y: yN, size: 40 });
  const nHi = note(scene, "22 mm", { x: sx + STRIP.w, y: yN, size: 40, align: "center" });
  drawIn(tl, lo, tLow, 0.3);
  M.appear(tl, nLo, tLow + 0.15, { dur: 0.4, y: 10 });
  drawIn(tl, hi, tHigh, 0.3);
  M.appear(tl, nHi, tHigh + 0.15, { dur: 0.4, y: 10 });

  // the threshold, inside
  const tThr = T.word(L, "threshold");
  const rx = RULER.x + RULER.pad + 10 * MM;
  const ring = pencil(svg, ellipsePts(rx, RULER.y + 16, 40, 62), {
    color: gold,
    width: 5,
    seed: 57,
    amp: 1.2,
  });
  drawIn(tl, ring, tThr - 0.05, 0.6);
  const lu = pencil(
    svg,
    [
      [rx - D.riderLabel.w / 2, RULER.y + RULER.h + 58],
      [rx + D.riderLabel.w / 2, RULER.y + RULER.h + 56],
    ],
    { color: gold, width: 4.5, seed: 59 },
  );
  drawIn(tl, lu, tThr + 0.45, 0.4);

  tl.boil([cu, lo, hi, ring, lu], { amp: 0.9, from: t0, to: t1 + 0.6 });
  tl.to(cu, { opacity: 0 }, t1, { dur: 0.3 });

  // everything but the form leaves the desk
  tl.to(d.card, { x: -CARD.w - 40 }, t1, { dur: 0.5, ease: "in-cubic" });
  tl.to(d.gauge, { x: GAUGE.off }, t1, { dur: 0.5, ease: "in-cubic" });
  tl.to(d.pencil, { x: PENCIL.off }, t1, { dur: 0.5, ease: "in-cubic" });
  tl.to([d.ruler, d.strip], { y: `+=${RULER.off - RULER.y}` }, t1, { dur: 0.55, ease: "in-cubic" });
  tl.set([d.card, d.gauge, d.pencil, d.ruler, d.strip], { opacity: 0 }, t1 + 0.6);
  return [svg, nLo, nHi];
}

// ================================================================ the forms
// The stamped form becomes one of 318, dealt across the desk; they sort by the
// volunteer reading, then by the reference, into the paper's Table 1.
const FORMS = (() => {
  const r = C.rng(318);
  const slots = Array.from({ length: N }, (_, k) => k);
  for (let i = N - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [slots[i], slots[j]] = [slots[j], slots[i]];
  }
  const block = (x0, y0, n) => ({ x: x0 + Math.floor(n / ROWS) * FPX, y: y0 + (n % ROWS) * FPY });
  const out = [];
  TABLE.forEach((count, cat) => {
    for (let k = 0; k < count; k++) {
      const m = out.length;
      const u = slots[m];
      const top = cat < 2;
      const n1 = top ? (cat === 0 ? k : TABLE[0] + k) : cat === 2 ? k : TABLE[2] + k;
      const s1 = block(LEFT_X, top ? TOP_Y : BOT_Y, n1);
      const s2 = cat === 1 || cat === 3 ? block(RIGHT_X, top ? TOP_Y : BOT_Y, k) : s1;
      out.push({
        cat,
        slot: u,
        u: {
          x: UNSORTED.x + (u % UNSORTED.cols) * FPX,
          y: UNSORTED.y + Math.floor(u / UNSORTED.cols) * FPY,
        },
        s1,
        s2,
        h1: M.hash(m + 7),
        h2: M.hash(m + 19),
      });
    }
  });
  return out;
})();

export function forms({ b, t0, t1, tl, T, S, A, scene, img, W, H }) {
  const L = b.line;
  const L2 = L + 1;
  const d = desk({ scene });
  const K = tokens(S);
  const els = [];

  // the form we followed shrinks to its place among the rest
  const tDeal = t0 + 0.75;
  tl.to(d.form, { x: UNSORTED.x, y: UNSORTED.y, scaleX: FW / FORM.w, scaleY: FH / FORM.h }, t0, {
    dur: 0.75,
    ease: "in-out-cubic",
  });
  tl.set(d.form, { opacity: 0 }, tDeal + 0.05);

  const tS1 = T.word(L, "once") - 0.1; // by the volunteer reading
  const tS2 = T.start(L2) - 0.15; // then by the reference
  const tGold = T.word(L2, "seventy-five");
  const tFocus = T.word(L2, "Forty-six");
  const dealAt = (f) => (f.slot === 0 ? tDeal : tDeal - 0.35 + (f.slot / N) * 1.7);

  const field = C.canvas(
    tl,
    scene,
    (ctx, t) => {
      if (t < tDeal - 0.4) return;
      const gAll = C.phase(t, tGold, 0.35, "out-quad");
      const focus = C.phase(t, tFocus, 0.5, "in-out-quad");
      const stampA = C.phase(t, tS1 + 1.3, 0.4);
      for (const f of FORMS) {
        const a = f.slot === 0 ? (t >= tDeal ? 1 : 0) : C.phase(t, dealAt(f), 0.16);
        if (a <= 0) continue;
        const p1 = C.phase(t, tS1 + f.h1 * 0.5, 1.0, "in-out-cubic");
        const p2 = C.phase(t, tS2 + f.h2 * 0.4, 0.9, "in-out-cubic");
        const x = M.lerp(M.lerp(f.u.x, f.s1.x, p1), f.s2.x, p2);
        const y = M.lerp(M.lerp(f.u.y, f.s1.y, p1), f.s2.y, p2) - (1 - a) * 10;
        const g = f.cat === 1 ? gAll : f.cat === 2 ? gAll * (1 - focus) : 0;
        const dim = f.cat === 1 ? 1 : 1 - 0.55 * focus;
        ctx.globalAlpha = a * dim;
        ctx.fillStyle = K.white;
        ctx.fillRect(x, y, FW, FH);
        if (g > 0) {
          ctx.globalAlpha = a * dim * g;
          ctx.fillStyle = K.gold;
          ctx.fillRect(x, y, FW, FH);
          ctx.globalAlpha = a * dim;
        }
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = K.ink;
        ctx.strokeRect(x + 0.8, y + 0.8, FW - 1.6, FH - 1.6);
        ctx.fillStyle = K.ink;
        ctx.fillRect(x + 5, y + 6, 20, 3);
        ctx.fillRect(x + 5, y + 13, 12, 2);
        if (f.cat < 2 && stampA > 0) {
          // closed under R4: the stamp
          ctx.globalAlpha = a * dim * stampA;
          ctx.lineWidth = 2;
          ctx.strokeRect(x + 6, y + 21, 18, 9);
        }
      }
      ctx.globalAlpha = 1;
    },
    { x: 0, y: 0, w: W, h: H },
  );
  field.el.setAttribute("data-layout-allow-occlusion", "");
  field.el.style.pointerEvents = "none";
  hidden(field.el); // off until the deal, so it never sits over the earlier scenes
  tl.set(field.el, { opacity: 1 }, tDeal - 0.45);
  els.push(field.el);

  const n318 = note(scene, "318 blocked-drain complaints", { x: UNSORTED.x, y: 150, size: 42 });
  M.appear(tl, n318, T.word(L, "eighteen") + 0.25, { dur: 0.4, y: 10 });
  tl.to(n318, { opacity: 0 }, tS1 - 0.1, { dur: 0.3 });
  els.push(n318);

  const chip = speaker(scene, A, img, b.speaker, 60, 16);
  M.appear(tl, chip, t0 + 0.2, { dur: 0.5, y: 12 });
  tl.to(chip, { opacity: 0 }, T.end(L) - 0.1, { dur: 0.4 });
  els.push(chip);

  // the rows: what the rule did with the volunteer's reading
  const rowHead = (s, sub, y) => {
    const a = label(scene, s, { x: 84, y, size: 36, weight: 500 });
    const c = label(scene, sub, { x: 84, y: y + 50, size: 32, color: ink2 });
    M.appear(tl, [a, c], tS1 + 0.7, { dur: 0.4, y: 10, stagger: 0.08 });
    els.push(a, c);
    return [a, c];
  };
  rowHead("Volunteer ≥10 mm", "closed under R4", TOP_Y + 96);
  rowHead("Volunteer <10 mm", "sent to inspection", BOT_Y + 96);
  // the columns: what it would have done with the reference
  const colHead = (s, x) => {
    const a = label(scene, s, { x, y: 46, size: 36, weight: 500 });
    M.appear(tl, a, tS2 + 0.5, { dur: 0.4, y: 10 });
    els.push(a);
    return a;
  };
  colHead("Reference ≥10 mm", LEFT_X);
  const hRef = colHead("Reference <10 mm", RIGHT_X);

  // the counts under each pile
  const count = (n, x, y, at, color = ink) => {
    const c = label(scene, String(n), { x, y, size: 52, weight: 300, color });
    M.appear(tl, c, at, { dur: 0.4, y: 10 });
    els.push(c);
    return c;
  };
  const tSame = T.word(L2, "forty-three");
  const yTop = TOP_Y + ROWS * FPY + 2;
  const yBot = BOT_Y + ROWS * FPY + 2;
  const c171 = count(TABLE[0], LEFT_X, yTop, tSame + 0.5);
  const c72 = count(TABLE[3], RIGHT_X, yBot, tSame + 0.75);
  const c46 = count(TABLE[1], RIGHT_X, yTop, tGold + 0.1, bronze);
  const c29 = count(TABLE[2], LEFT_X, yBot, tGold + 0.3, bronze);

  // the tally, in the space beside the smallest pile
  const TX = 690;
  const TR = 1300;
  const line = (s, n, y, at, color) => {
    const a = label(scene, s, { x: TX, y: y + 22, size: 36, color: ink2 });
    const v = label(scene, String(n), { x: TR, y, size: 72, weight: 300, color, align: "right" });
    M.appear(tl, [a, v], at, { dur: 0.4, y: 10 });
    els.push(a, v);
    return [a, v];
  };
  const same = line("same decision", 243, BOT_Y - 4, tSame, ink);
  line("different decisions", 75, BOT_Y + 88, tGold, gold);
  const pct = label(scene, "23.6%", { x: TX, y: BOT_Y + 178, size: 104, weight: 300, color: gold });
  const pctSub = label(scene, "of complaint days", {
    x: TX + pct.w + 24,
    y: BOT_Y + 232,
    size: 36,
  });
  M.appear(tl, pct, T.word(L2, "they") - 0.05, { dur: 0.45, y: 14 });
  M.appear(tl, pctSub, T.word(L2, "they") + 0.3, { dur: 0.4, y: 10 });
  els.push(pct, pctSub);

  // the finding: the pile of 46, circled, its count pulled out beside it
  tl.to([c171, c72, c29, ...same], { opacity: 0.45 }, tFocus, { dur: 0.5 });
  const bx = RIGHT_X + 7 * FPX + 56;
  tl.to(c46, { x: bx, y: TOP_Y + 6, scaleX: 2.4, scaleY: 2.4 }, tFocus, {
    dur: 0.6,
    ease: "in-out-cubic",
  });
  const svg = overlaySvg(scene, W, H);
  els.push(svg);
  const loop = pencil(svg, loopPts(RIGHT_X - 26, TOP_Y - 22, 7 * FPX + 46, ROWS * FPY + 40, 50), {
    color: gold,
    width: 6,
    seed: 61,
    amp: 2.2,
  });
  drawIn(tl, loop, tFocus + 0.15, 1.0);
  // what the rule did with them, in the paper's words
  const tClosed = T.word(L2, "closed") - 0.1;
  const words = ["closed", "without", "inspection"].map((w, k) => {
    const n = note(scene, w, { x: bx + 4, y: TOP_Y + 150 + k * 46, size: 38 });
    M.appear(tl, n, tClosed + k * 0.18, { dur: 0.35, y: 8 });
    els.push(n);
    return n;
  });
  const wu = pencil(
    svg,
    [
      [bx + 4, TOP_Y + 150 + 3 * 46 + 4],
      [bx + 4 + words[2].w, TOP_Y + 150 + 3 * 46 + 2],
    ],
    { color: gold, width: 4.5, seed: 65 },
  );
  drawIn(tl, wu, tClosed + 0.7, 0.4);
  const hu = pencil(
    svg,
    [
      [RIGHT_X, 96],
      [RIGHT_X + hRef.w, 94],
    ],
    { color: gold, width: 4.5, seed: 63 },
  );
  drawIn(tl, hu, T.word(L2, "calibrated"), 0.45);
  tl.boil([loop, hu, wu], { amp: 1.0, from: tFocus, to: t1 + 0.5 });
  return els;
}
