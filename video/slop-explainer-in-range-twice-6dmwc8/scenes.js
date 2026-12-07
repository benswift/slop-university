// The drawn scenes of "In Range, Twice a Day, Explained" (spec.json names them).
// Every count, proportion and label on screen is the poster's
// (slop-poster-the-handwritten-temperature-0iyy8f): 2.13 M logger readings,
// 12,914 written entries, 2,417 excursions, 39, 71.6%, a fifth of sheets,
// r = 0.24, 88 of 88. The sheet, the one fridge's day, where the warm spells
// fall across the wall, the written values other than 3 and 4 and the scatter
// of premises means are schematic, drawn from seeded noise.

import * as M from "./kit/motion/motion.js";
import * as C from "./kit/motion/canvas.js";
import { figure } from "./kit/beats.js";

// ------------------------------------------------------------------ shared
const tok = (S, name) => getComputedStyle(S.root).getPropertyValue(name).trim();
const inks = (S) => ({
  ink: tok(S, "--video-text"),
  gold: tok(S, "--video-accent"),
  bronze: tok(S, "--video-accent-2"),
  rule: tok(S, "--rule"),
  muted: tok(S, "--muted"),
  hair: tok(S, "--hairline"),
  ground: tok(S, "--video-ground"),
});
const FONT = '"Public Sans", sans-serif';

// a line of type, hidden, at (x, y); align "right" or "center" about x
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
    width = 1000,
    spacing = null,
    upper = false,
  } = {},
) {
  const d = M.el("div", { class: "layer", text: s }, parent);
  // the scenes draw on full-frame canvases above their type, transparent where
  // they draw nothing; the layout audit counts a canvas as opaque
  d.setAttribute("data-layout-allow-occlusion", "");
  Object.assign(d.style, {
    fontSize: `${size}px`,
    fontWeight: String(weight),
    color,
    whiteSpace: "nowrap",
    lineHeight: "1.15",
    fontVariantNumeric: "tabular-nums",
    textAlign: align,
    width: `${width}px`,
  });
  if (spacing) d.style.letterSpacing = spacing;
  if (upper) d.style.textTransform = "uppercase";
  const left = align === "right" ? x - width : align === "center" ? x - width / 2 : x;
  M.set(d, { x: left, y, opacity: 0 });
  return d;
}

function svgLayer(parent, w, h, x = 0, y = 0) {
  const d = M.layer(parent, x, y);
  const s = M.svg("svg", { width: w, height: h, viewBox: `0 0 ${w} ${h}` }, d);
  Object.assign(s.style, { display: "block", overflow: "visible" });
  return { d, s };
}

// who is speaking: their headshot and name, top left
function speaker(scene, img, ref, name, tl, at) {
  const chip = M.layer(scene, 60, 34);
  const face = img(ref);
  face.classList.add("headshot");
  Object.assign(face.style, {
    position: "absolute",
    left: "0px",
    top: "0px",
    width: "110px",
    height: "110px",
  });
  chip.appendChild(face);
  const n = M.el("div", { class: "layer", text: name }, chip);
  n.setAttribute("data-layout-allow-occlusion", "");
  Object.assign(n.style, { fontSize: "36px", fontWeight: "500", whiteSpace: "nowrap" });
  M.set(n, { x: 136, y: 32 });
  M.set(chip, { opacity: 0 });
  M.appear(tl, chip, at, { dur: 0.5, y: 12 });
  return chip;
}

// a number that counts from `from` to `to` over [at, at + dur]
function counter(tl, el, from, to, at, dur, fmt = (v) => figure(v)) {
  el.textContent = fmt(to);
  const e = M.ease("out-cubic");
  tl.draw((t) => {
    el.textContent = fmt(from + (to - from) * e(M.clamp((t - at) / dur, 0, 1)));
  });
}

// ---- handwriting: single-stroke digits in a 40 x 60 box, slanted ----
const GLYPH = {
  0: "M20 4 C9 4 4 18 4 31 C4 47 10 58 20 58 C30 58 36 46 36 31 C36 16 30 4 20 4 Z",
  1: "M11 14 L24 3 L24 58",
  2: "M6 16 C8 7 15 3 22 3 C30 3 35 9 34 17 C33 27 20 38 5 57 L37 57",
  3: "M7 9 C12 4 18 3 23 3 C31 3 35 9 34 15 C33 23 25 27 16 28 C27 28 37 33 36 44 C35 54 26 58 18 58 C12 58 7 56 4 52",
  4: "M27 57 L27 3 L4 40 L38 40",
  5: "M34 4 L11 4 L8 27 C14 23 20 22 25 23 C33 25 37 32 36 41 C35 52 26 58 17 58 C11 58 7 55 4 52",
  6: "M31 5 C27 3 22 3 18 5 C9 10 5 22 5 36 C5 50 11 58 20 58 C30 58 35 50 35 42 C35 33 29 28 21 28 C13 28 7 33 5 40",
  7: "M4 4 L36 4 C28 18 20 36 15 58",
  8: "M20 29 C9 26 7 20 7 15 C7 8 13 3 20 3 C27 3 33 8 33 15 C33 20 31 26 20 29 C9 32 5 38 5 45 C5 53 12 58 20 58 C28 58 35 53 35 45 C35 38 31 32 20 29 Z",
  9: "M34 22 C33 10 27 4 20 4 C12 4 6 10 6 18 C6 26 12 31 20 31 C27 31 32 27 34 22 C35 34 33 48 26 58",
  ".": "M17 54 C17 51 22 51 22 54 C22 57 17 57 17 54 Z",
  tick: "M4 32 L16 50 L40 6",
};
const ADV = (ch) => (ch === "." ? 18 : 38); // advance in glyph units
const SKEW = Math.tan((-9 * Math.PI) / 180);
const chars = (s) => (s.length > 1 && s in GLYPH ? [s] : [...s]);
const glyphWidth = (s) => chars(s).reduce((a, ch) => a + ADV(ch), 0) - 4;

// one string of handwriting as SVG paths, centred on (cx, cy), h px tall
function handSVG(parent, s, cx, cy, h, color, width = 3.2) {
  const k = h / 60;
  let gx = cx - (glyphWidth(s) * k) / 2 + 4 * k;
  return chars(s).map((ch) => {
    const g = M.svg(
      "g",
      {
        transform: `translate(${gx} ${cy - h / 2}) scale(${k}) matrix(1 0 ${SKEW} 1 ${-SKEW * 30} 0)`,
      },
      parent,
    );
    gx += ADV(ch) * k;
    return M.svg(
      "path",
      {
        d: GLYPH[ch],
        fill: "none",
        stroke: color,
        "stroke-width": width / k,
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
      },
      g,
    );
  });
}

// the same in a canvas: Path2D per glyph, and each glyph's length for draw-on
let GLEN = null;
let GPATH = null;
function glyphs(scene) {
  if (GLEN) return;
  const s = M.svg("svg", { width: 1, height: 1 }, scene);
  GLEN = {};
  GPATH = {};
  for (const [ch, d] of Object.entries(GLYPH)) {
    const p = M.svg("path", { d }, s);
    GLEN[ch] = p.getTotalLength();
    GPATH[ch] = new Path2D(d);
  }
  s.remove();
}
// draw string s centred on (cx, cy), h px tall; p in [0, 1] writes it on
function handCanvas(ctx, s, cx, cy, h, color, width, p = 1) {
  if (p <= 0) return;
  const k = h / 60;
  let gx = cx - (glyphWidth(s) * k) / 2 + 4 * k;
  const cs = chars(s);
  const n = cs.length;
  ctx.strokeStyle = color;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  cs.forEach((ch, i) => {
    const q = M.clamp(p * n - i, 0, 1);
    if (q > 0) {
      ctx.save();
      ctx.translate(gx, cy - h / 2);
      ctx.scale(k, k);
      ctx.transform(1, 0, SKEW, 1, -SKEW * 30, 0);
      ctx.lineWidth = width / k;
      if (q < 1) ctx.setLineDash([GLEN[ch] * q, GLEN[ch] + 10]);
      ctx.stroke(GPATH[ch]);
      ctx.restore();
    }
    gx += ADV(ch) * k;
  });
}

// ---- one fridge's day, every five minutes ----
// a compressor that cycles every 27 minutes, sampled every 5 (so the trace saws
// irregularly), with a warm spell over lunch; the two sheet times read 3 and 4
const AM = 107 / 12; // 08:55
const PM = 209 / 12; // 17:25
const SPELL = 13.1; // the middle of the warm spell, hours
function dayTrace() {
  const r = C.rng(88);
  const smooth = (x) => x * x * (3 - 2 * x);
  const v = [];
  for (let i = 0; i <= 288; i++) {
    const m = i * 5;
    const u = ((m + 11) / 27) % 1;
    let x = u < 0.7 ? 2.6 + 1.7 * (u / 0.7) : 4.3 - 1.7 * ((u - 0.7) / 0.3);
    x += (r() - 0.5) * 0.3;
    const rise = smooth(M.clamp((m - 742) / 28, 0, 1));
    const fall = smooth(M.clamp((m - 815) / 34, 0, 1));
    x += 3.5 * rise * (1 - fall);
    v.push(x);
  }
  v[107] = 3.1;
  v[209] = 3.9;
  return v;
}
const TRACE = dayTrace();

// the plot of the day in rect R (v from 0 to 10 degrees up its height), the
// hours [a, b] across its width; `n` points revealed (fractional), `warm` the
// gold of the warm spell, `hours` and `axes` the alpha of the frame
function drawDay(
  ctx,
  K,
  R,
  { a = 0, b = 24, n = 288, warm = 0, axes = 1, dot = 3, line = 1.6 } = {},
) {
  const X = (h) => R.x + (R.w * (h - a)) / (b - a);
  const Y = (v) => R.y + R.h - (v / 10) * R.h;
  if (axes > 0) {
    ctx.globalAlpha = axes;
    ctx.strokeStyle = K.rule;
    ctx.lineWidth = 2;
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(R.x, R.y - 10);
    ctx.lineTo(R.x, R.y + R.h);
    ctx.lineTo(R.x + R.w, R.y + R.h);
    ctx.stroke();
    ctx.font = `400 30px ${FONT}`;
    ctx.fillStyle = K.muted;
    ctx.textBaseline = "middle";
    ctx.textAlign = "right";
    for (const v of [0, 10]) ctx.fillText(`${v} °C`, R.x - 16, Y(v));
    // hour labels: as many as fit, on whole hours
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    const span = b - a;
    const step = [1, 2, 3, 6].find((s) => (R.w * s) / span >= 150) ?? 6;
    for (let h = Math.ceil(a / step) * step; h <= b + 1e-6; h += step) {
      const x = X(h);
      ctx.beginPath();
      ctx.moveTo(x, R.y + R.h);
      ctx.lineTo(x, R.y + R.h + 10);
      ctx.stroke();
      ctx.fillText(`${String(Math.round(h)).padStart(2, "0")}:00`, x, R.y + R.h + 18);
    }
  }
  // the 5 degree line, gold once the warm spell is named
  ctx.globalAlpha = Math.max(axes, warm);
  ctx.lineWidth = 2;
  ctx.setLineDash([12, 9]);
  ctx.strokeStyle = warm > 0.5 ? K.gold : K.muted;
  ctx.beginPath();
  ctx.moveTo(R.x, Y(5));
  ctx.lineTo(R.x + R.w, Y(5));
  ctx.stroke();
  ctx.setLineDash([]);
  if (axes > 0) {
    ctx.globalAlpha = axes;
    ctx.font = `400 30px ${FONT}`;
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    ctx.fillStyle = warm > 0.5 ? K.bronze : K.muted;
    ctx.fillText("5 °C", R.x - 16, Y(5));
  }
  ctx.globalAlpha = 1;
  if (n <= 0) return;
  ctx.save();
  ctx.beginPath();
  ctx.rect(R.x - 6, R.y - 20, R.w + 12, R.h + 26);
  ctx.clip();
  const i0 = Math.max(0, Math.floor(a * 12) - 1);
  const i1 = Math.min(Math.floor(n), Math.ceil(b * 12) + 1);
  const pt = (i) => {
    const j = Math.min(i, 288);
    const lo = Math.floor(j);
    const f = j - lo;
    const v = f > 0 ? M.lerp(TRACE[lo], TRACE[lo + 1], f) : TRACE[lo];
    return [X(j / 12), Y(v)];
  };
  // the warm spell, filled gold above the line
  if (warm > 0) {
    ctx.globalAlpha = warm * 0.55;
    ctx.fillStyle = K.gold;
    ctx.beginPath();
    let open = false;
    for (let i = i0; i <= i1; i++) {
      const [x, y] = pt(i);
      if (TRACE[i] >= 5) {
        if (!open) {
          const [xp, yp] = pt(i - 1);
          const f = (5 - TRACE[i - 1]) / (TRACE[i] - TRACE[i - 1]);
          ctx.moveTo(M.lerp(xp, x, f), Y(5));
          open = true;
        }
        ctx.lineTo(x, y);
      } else if (open) {
        const [xp] = pt(i - 1);
        const f = (TRACE[i - 1] - 5) / (TRACE[i - 1] - TRACE[i]);
        ctx.lineTo(M.lerp(xp, x, f), Y(5));
        ctx.closePath();
        open = false;
      }
    }
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.strokeStyle = K.rule;
  ctx.lineWidth = line;
  ctx.beginPath();
  for (let i = i0; i <= i1; i++) {
    const [x, y] = pt(i);
    i === i0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  }
  if (n < i1 + 1 && n > i0) ctx.lineTo(...pt(n));
  ctx.stroke();
  if (dot > 0) {
    for (let i = i0; i <= i1; i++) {
      const [x, y] = pt(i);
      const hot = TRACE[i] >= 5;
      ctx.fillStyle = K.ink;
      ctx.beginPath();
      ctx.arc(x, y, dot, 0, Math.PI * 2);
      ctx.fill();
      if (hot && warm > 0) {
        ctx.globalAlpha = warm;
        ctx.fillStyle = K.gold;
        ctx.beginPath();
        ctx.arc(x, y, dot + 0.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }
  }
  ctx.restore();
}

// the logger plot's place in the fridge scene, and the sheet's once it moves down
const PLOT = { x: 140, y: 290, w: 860, h: 500 };
const SHEET_X = 120;
const SHEET_YA = 190;
const SHEET_YB = 940;
const ROW0 = 190; // first row's top, sheet coordinates
const ROW_H = 120;
const COL_AM = 339.5; // the entries, under the two reading times (sheet coordinates)
const COL_PM = 644;
const xOf = (h) => PLOT.x + (PLOT.w * h) / 24;

// ---------------------------------------------------------------- fridge
// Line 1: the sheet, a week of threes and fours, and the council's two ticks.
// Line 2: the sheet slides down, the logger's plot opens above it and one day
// streams in, every five minutes. Line 3: the sheet's two readings of that day
// drop out of the trace into its row; between them, the warm spell lights.
export function fridge({ b, t0, tl, S, T, W, H, scene, img }) {
  const K = inks(S);
  const L = b.line;
  const els = [];

  // ---- the clipboard ----
  const sheet = M.layer(scene, SHEET_X, SHEET_YA);
  const { s: sv } = svgLayer(sheet, 840, 1200);
  M.svg(
    "rect",
    {
      x: -40,
      y: -50,
      width: 920,
      height: 1290,
      rx: 24,
      fill: K.hair,
      stroke: K.rule,
      "stroke-width": 2,
    },
    sv,
  );
  M.svg(
    "rect",
    { x: 0, y: 0, width: 840, height: 1180, fill: K.ground, stroke: K.rule, "stroke-width": 1.5 },
    sv,
  );
  M.svg("rect", { x: 300, y: -78, width: 240, height: 64, rx: 14, fill: K.ink }, sv);
  M.svg("rect", { x: 370, y: -60, width: 100, height: 22, rx: 11, fill: K.hair }, sv);
  // the header keeps clear of the two columns the readings drop down
  const head = label(sheet, "Temperature\nrecord", {
    x: 40,
    y: 26,
    size: 30,
    weight: 600,
    spacing: "0.08em",
    upper: true,
  });
  head.style.whiteSpace = "pre";
  const sub = label(sheet, "Keep at 5 °C\nor below", {
    x: 372,
    y: 26,
    size: 30,
    color: "var(--video-text-2)",
  });
  sub.style.whiteSpace = "pre";
  const colHead = [
    label(sheet, "Day", {
      x: 115,
      y: 146,
      size: 30,
      weight: 600,
      color: "var(--video-text-2)",
      align: "center",
      width: 180,
    }),
    label(sheet, "AM", {
      x: COL_AM,
      y: 146,
      size: 30,
      weight: 600,
      color: "var(--video-text-2)",
      align: "center",
      width: 200,
    }),
    label(sheet, "PM", {
      x: COL_PM,
      y: 146,
      size: 30,
      weight: 600,
      color: "var(--video-text-2)",
      align: "center",
      width: 200,
    }),
  ];
  M.set([head, sub, ...colHead], { opacity: 1 });
  for (let k = 0; k <= 7; k++)
    M.svg(
      "line",
      {
        x1: 0,
        y1: ROW0 + k * ROW_H,
        x2: 840,
        y2: ROW0 + k * ROW_H,
        stroke: k ? K.hair : K.rule,
        "stroke-width": k ? 2 : 2,
      },
      sv,
    );
  for (const x of [230, 455])
    M.svg(
      "line",
      { x1: x, y1: 140, x2: x, y2: ROW0 + 7 * ROW_H, stroke: K.hair, "stroke-width": 2 },
      sv,
    );
  const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const VALS = ["34", "43", "34", "44", "33", "43", "34"];
  const days = DAYS.map((d, k) => {
    const l = label(sheet, d, { x: 40, y: ROW0 + k * ROW_H + 40, size: 34 });
    M.set(l, { opacity: 1 });
    return l;
  });
  const entries = [];
  VALS.forEach((v, k) => {
    const cy = ROW0 + k * ROW_H + ROW_H / 2;
    entries.push(handSVG(sv, v[0], COL_AM, cy, 64, K.ink, 3.4));
    entries.push(handSVG(sv, v[1], COL_PM, cy, 64, K.ink, 3.4));
  });
  const allPaths = entries.flat();
  M.prepDraw(allPaths);
  // the council's reading of it, at the foot
  const footY = ROW0 + 7 * ROW_H;
  M.svg(
    "line",
    { x1: 0, y1: footY + 1, x2: 840, y2: footY + 1, stroke: K.rule, "stroke-width": 2 },
    sv,
  );
  const ticks = [40, 440].map((x) => handSVG(sv, "tick", x + 30, footY + 75, 54, K.gold, 5)).flat();
  M.prepDraw(ticks);
  const okA = label(sheet, "Complete", { x: 100, y: footY + 54, size: 38 });
  const okB = label(sheet, "In range", { x: 500, y: footY + 54, size: 38 });

  M.set(sheet, { opacity: 0 });
  M.appear(tl, sheet, t0, { dur: 0.5, y: 30 });
  M.drawOn(tl, allPaths, t0 + 0.15, 0.22, 0.045);
  const wComplete = T.word(L, "complete");
  const wRange = T.word(L, "in-range");
  M.drawOn(tl, [ticks[0]], wComplete, 0.35);
  M.appear(tl, okA, wComplete + 0.1, { dur: 0.4, y: 0 });
  M.drawOn(tl, [ticks[1]], wRange, 0.35);
  M.appear(tl, okB, wRange + 0.1, { dur: 0.4, y: 0 });

  // ---- the sheet goes down, the logger opens above it ----
  const tDown = T.word(L, "describe");
  tl.to(sheet, { y: SHEET_YB }, tDown, { dur: 0.85, ease: "in-out-cubic" });
  const tPlot = T.word(L, "fridge") + 0.15;

  const L2 = L + 1;
  const L3 = L + 2;
  const chip = speaker(scene, img, b.speaker, b.speakerName, tl, T.start(L2) - 0.25);
  M.vanish(tl, chip, T.start(L3) - 0.35, { dur: 0.35 });

  const kick = label(scene, "Logger · top shelf", {
    x: 60,
    y: 186,
    size: 30,
    weight: 600,
    spacing: "0.08em",
    upper: true,
    color: "var(--video-accent-2)",
  });
  M.appear(tl, kick, tPlot, { dur: 0.5, y: 10 });
  const tStream = T.word(L2, "loggers") + 0.2;
  const streamDur = T.word(L2, "minutes") + 0.45 - tStream;

  // the tallies of the two records, on "twelve weeks"
  const tTally = T.word(L2, "twelve");
  const tallyA = M.layer(scene, 0, 0);
  const nA = label(tallyA, "", {
    x: 1020,
    y: 0,
    size: 60,
    weight: 300,
    color: "var(--video-accent)",
    align: "right",
    width: 400,
  });
  const lA = label(tallyA, "logger readings", {
    x: 1020,
    y: 66,
    size: 30,
    color: "var(--video-text-2)",
    align: "right",
    width: 400,
  });
  M.set([nA, lA], { opacity: 1 });
  M.set(tallyA, { y: 150, opacity: 0 });
  M.appear(tl, tallyA, tTally, { dur: 0.5, y: 12 });
  counter(tl, nA, 0, 2.13, tTally, 1.3, (v) => `${v.toFixed(2)} M`);
  const tallyB = M.layer(sheet, 0, 0);
  const nB = label(tallyB, "", {
    x: 800,
    y: 0,
    size: 52,
    weight: 300,
    color: "var(--video-accent)",
    align: "right",
    width: 400,
  });
  const lB = label(tallyB, "entries", {
    x: 800,
    y: 60,
    size: 30,
    color: "var(--video-text-2)",
    align: "right",
    width: 400,
  });
  M.set([nB, lB], { opacity: 1 });
  M.set(tallyB, { y: 10, opacity: 0 });
  M.appear(tl, tallyB, tTally + 0.3, { dur: 0.5, y: 12 });
  counter(tl, nB, 0, 12914, tTally + 0.3, 1.3);

  // ---- line 3: the two readings, the cycle, the warm spell ----
  const tRow = T.start(L3) - 0.1;
  const rowBox = M.svg(
    "rect",
    {
      x: 4,
      y: ROW0 + 4,
      width: 832,
      height: ROW_H - 8,
      fill: "none",
      stroke: K.gold,
      "stroke-width": 4,
    },
    sv,
  );
  M.set(rowBox, { opacity: 0 });
  tl.to(rowBox, { opacity: 1 }, tRow, { dur: 0.35 });
  const tA = T.word(L3, "readings");
  const tB = T.word(L3, "day");
  const monAM = entries[0];
  const monPM = entries[1];
  tl.to([...monAM], { stroke: K.gold }, tA + 0.35, { dur: 0.3 });
  tl.to([...monPM], { stroke: K.gold }, tB + 0.35, { dur: 0.3 });
  tl.to(colHead[1], { color: K.bronze }, tA + 0.3, { dur: 0.3 });
  tl.to(colHead[2], { color: K.bronze }, tB + 0.3, { dur: 0.3 });
  const tZoom = T.word(L3, "sample") + 0.25;
  const tUnzoom = T.word(L3, "minutes") + 0.45;
  const tWarm = T.word(L3, "warm");
  const spell = label(scene, "Excursion", {
    x: xOf(SPELL),
    y: PLOT.y + PLOT.h - (7.4 / 10) * PLOT.h - 58,
    size: 36,
    weight: 500,
    color: "var(--video-accent-2)",
    align: "center",
    width: 300,
  });
  M.appear(tl, spell, tWarm + 0.35, { dur: 0.45, y: 10 });
  // the row still reads in range
  const rowTick = handSVG(sv, "tick", 770, ROW0 + ROW_H / 2, 56, K.ink, 4);
  M.prepDraw(rowTick);
  M.drawOn(tl, rowTick, T.word(L3, "never"), 0.35);

  const cv = C.canvas(
    tl,
    scene,
    (ctx, t) => {
      const show = C.phase(t, tPlot, 0.5);
      if (show <= 0) return;
      const z =
        C.phase(t, tZoom, 0.75, "in-out-cubic") * (1 - C.phase(t, tUnzoom, 0.65, "in-out-cubic"));
      const span = 24 * Math.pow(3 / 24, z);
      const c = M.lerp(12, AM + 0.25, z);
      const a = c - span / 2;
      const bb = c + span / 2;
      const n = 288 * C.phase(t, tStream, streamDur, "in-out-sine");
      const warm = C.phase(t, tWarm, 0.6);
      ctx.globalAlpha = show;
      drawDay(ctx, K, PLOT, { a, b: bb, n, warm, axes: show, dot: 3 + 1.5 * z });
      // the "now" of the logger, while it streams
      const live = n > 0 && n < 288 ? 1 : 0;
      if (live) {
        const x = PLOT.x + (PLOT.w * (n / 12 - a)) / (bb - a);
        ctx.strokeStyle = K.gold;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x, PLOT.y - 10);
        ctx.lineTo(x, PLOT.y + PLOT.h);
        ctx.stroke();
      }
      // the sheet's two readings, dropping into its Mon row
      const fade = 1 - z;
      [
        [AM, tA, COL_AM],
        [PM, tB, COL_PM],
      ].forEach(([h, at, col]) => {
        const p = C.phase(t, at, 0.5, "out-cubic");
        if (p <= 0) return;
        const x = PLOT.x + (PLOT.w * (h - a)) / (bb - a);
        const y = PLOT.y + PLOT.h - (TRACE[Math.round(h * 12)] / 10) * PLOT.h;
        if (x < PLOT.x - 20 || x > PLOT.x + PLOT.w + 20) return;
        ctx.globalAlpha = 1;
        ctx.strokeStyle = K.gold;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(x, y, 12 * p, 0, Math.PI * 2);
        ctx.stroke();
        if (fade <= 0) return;
        ctx.globalAlpha = fade;
        const xe = SHEET_X + col;
        const ye = SHEET_YB + 136;
        ctx.setLineDash([10, 8]);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x, y + 14);
        ctx.lineTo(M.lerp(x, xe, p), M.lerp(y + 14, ye, p));
        ctx.stroke();
        ctx.setLineDash([]);
      });
      ctx.globalAlpha = 1;
    },
    { x: 0, y: 0, w: W, h: H },
  );
  cv.el.setAttribute("data-layout-allow-occlusion", "");
  M.set(cv.el, { opacity: 0 });
  tl.set(cv.el, { opacity: 1 }, tPlot);
  els.push(sheet, kick, tallyA, spell, cv.el);
  return els;
}

// ---------------------------------------------------------------- spells
// The day folds into one cell of a wall, 88 premises by 84 days; a sweep runs
// across the twelve weeks and the 2,417 logged excursions land as gold ticks,
// the count running with them; then all but 39 drop away, and those are ringed.
const WALL = { x: 150, y: 250, w: 870, h: 1100, rows: 88, cols: 84 };
const CW = WALL.w / WALL.cols;
const RH = WALL.h / WALL.rows;
const HOME = { r: 29, c: 40 }; // the one fridge's day: premises 30, day 41

function spellsData() {
  const r = C.rng(2417);
  // a skewed rate per premises: a few fridges carry many of the warm spells
  const w = Array.from({ length: 88 }, () =>
    Math.exp(1.25 * Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(2 * Math.PI * r())),
  );
  const tot = w.reduce((a, b) => a + b, 0);
  const per = w.map((x) => Math.floor((2416 * x) / tot));
  let left = 2416 - per.reduce((a, b) => a + b, 0);
  for (let i = 0; left > 0; i = (i + 7) % 88, left--) per[i]++;
  const ticks = [{ row: HOME.r, x: HOME.c + SPELL / 24, home: true }];
  per.forEach((k, row) => {
    for (let j = 0; j < k; j++) {
      let d = Math.floor(r() * 84);
      if (row === HOME.r && d === HOME.c) d = (d + 1) % 84;
      ticks.push({ row, x: d + 0.15 + 0.7 * r() });
    }
  });
  // the 39 that coincide with an out-of-range entry, never the home day's
  const order = ticks.map((_, i) => i).filter((i) => !ticks[i].home);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const caught = order.slice(0, 39).sort((p, q) => ticks[p].x - ticks[q].x);
  caught.forEach((i, k) => {
    ticks[i].caught = k;
  });
  return ticks;
}

export function spells({ b, t0, t1, tl, S, T, W, H, scene }) {
  const K = inks(S);
  const L = b.line;
  const ticks = spellsData();
  const tIn = t0 - 0.45; // the fridge scene's last frame, before its fade
  const zs = t0 + 0.15;
  const zd = 1.25;
  const tSweep = T.word(L, "caught");
  const tSweepEnd = T.word(L, "spells") + 0.05;
  const t39 = T.word(L, "thirty-nine");
  const cell = {
    x: WALL.x + HOME.c * CW,
    y: WALL.y + HOME.r * RH + 1.5,
    w: CW,
    h: RH - 3,
  };
  const sweepX = (t) => WALL.x + WALL.w * C.phase(t, tSweep, tSweepEnd - tSweep, "linear");
  const shown = (tk, t) => tk.home || WALL.x + tk.x * CW <= sweepX(t);

  const cv = C.canvas(
    tl,
    scene,
    (ctx, t) => {
      const p = C.phase(t, zs, zd, "in-out-cubic");
      // the day's rect, from the plot to its cell: sizes logarithmic, centre eased
      const R = {
        w: PLOT.w * Math.pow(cell.w / PLOT.w, p),
        h: PLOT.h * Math.pow(cell.h / PLOT.h, p),
      };
      const cx = M.lerp(PLOT.x + PLOT.w / 2, cell.x + cell.w / 2, p);
      const cy = M.lerp(PLOT.y + PLOT.h / 2, cell.y + cell.h / 2, p);
      R.x = cx - R.w / 2;
      R.y = cy - R.h / 2;
      const wall = C.phase(t, zs + 0.55, 0.7);
      // the rows and the weeks
      if (wall > 0) {
        ctx.globalAlpha = wall;
        ctx.strokeStyle = K.hair;
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let k = 0; k <= WALL.rows; k++) {
          const y = WALL.y + k * RH;
          ctx.moveTo(WALL.x, y);
          ctx.lineTo(WALL.x + WALL.w, y);
        }
        ctx.stroke();
        ctx.strokeStyle = K.muted;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let k = 0; k <= 12; k++) {
          const x = WALL.x + k * 7 * CW;
          ctx.moveTo(x, WALL.y - 8);
          ctx.lineTo(x, WALL.y + WALL.h);
        }
        ctx.stroke();
      }
      // the day itself until it is a cell
      const dayA = 1 - C.phase(t, zs + zd - 0.3, 0.3);
      if (dayA > 0) {
        ctx.globalAlpha = dayA;
        drawDay(ctx, K, R, {
          warm: 1,
          axes: 1 - C.phase(t, zs, 0.35),
          dot: 3 * (1 - p),
          line: M.lerp(1.6, 1, p),
        });
      }
      // the ticks: gold, then all but the 39 fall back
      const dim = C.phase(t, t39, 0.5);
      for (const tk of ticks) {
        const a = tk.home ? C.phase(t, zs + zd - 0.35, 0.3) : shown(tk, t) ? 1 : 0;
        if (a <= 0) continue;
        const x = WALL.x + tk.x * CW;
        const y = WALL.y + tk.row * RH + RH / 2;
        const keep = tk.caught != null;
        ctx.globalAlpha = a * (keep ? 1 : 1 - 0.75 * dim);
        ctx.fillStyle = keep || dim < 0.5 ? K.gold : K.ink;
        ctx.fillRect(x - 1.6, y - 4.5, 3.2, 9);
      }
      // the 39, ringed in turn
      ctx.strokeStyle = K.ink;
      ctx.lineWidth = 2.5;
      for (const tk of ticks) {
        if (tk.caught == null) continue;
        const q = C.phase(t, t39 + 0.15 + tk.caught * 0.025, 0.35, "out-cubic");
        if (q <= 0) continue;
        ctx.globalAlpha = 1;
        const x = WALL.x + tk.x * CW;
        const y = WALL.y + tk.row * RH + RH / 2;
        ctx.beginPath();
        ctx.arc(x, y, 11, -Math.PI / 2, -Math.PI / 2 + q * Math.PI * 2);
        ctx.stroke();
      }
      // the one fridge's day, boxed until the sweep has run past it
      const hb = C.phase(t, zs + zd - 0.3, 0.3) * (1 - C.phase(t, tSweep + 1.2, 0.5));
      if (hb > 0) {
        ctx.globalAlpha = hb;
        ctx.strokeStyle = K.gold;
        ctx.lineWidth = 3;
        ctx.strokeRect(cell.x - 9, cell.y - 9, cell.w + 18, cell.h + 18);
      }
      // the sweep
      const sw = C.phase(t, tSweep - 0.1, 0.2) * (1 - C.phase(t, tSweepEnd, 0.3));
      if (sw > 0) {
        ctx.globalAlpha = sw;
        ctx.strokeStyle = K.gold;
        ctx.lineWidth = 2.5;
        const x = sweepX(t);
        ctx.beginPath();
        ctx.moveTo(x, WALL.y - 14);
        ctx.lineTo(x, WALL.y + WALL.h + 6);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    },
    { x: 0, y: 0, w: W, h: H },
  );
  cv.el.setAttribute("data-layout-allow-occlusion", "");
  M.set(cv.el, { opacity: 0 });
  tl.set(cv.el, { opacity: 1 }, tIn);

  // the wall's labels
  const tLab = zs + 0.9;
  const wk = label(scene, "Week", {
    x: 60,
    y: WALL.y - 52,
    size: 30,
    weight: 600,
    color: "var(--video-text-2)",
  });
  const nums = Array.from({ length: 12 }, (_, k) =>
    label(scene, String(k + 1), {
      x: WALL.x + (k + 0.5) * 7 * CW,
      y: WALL.y - 52,
      size: 30,
      color: "var(--video-text-2)",
      align: "center",
      width: 70,
    }),
  );
  const prem = label(scene, "88 premises", {
    x: 0,
    y: 0,
    size: 34,
    weight: 500,
    align: "center",
    width: 600,
  });
  M.set(prem, {
    x: 98 - 300,
    y: WALL.y + WALL.h / 2 - 20,
    rotation: -90,
    transformOrigin: "50% 50%",
  });
  M.appear(tl, [wk, ...nums], tLab, { dur: 0.5, y: 8, stagger: 0.02 });
  tl.to(prem, { opacity: 1 }, tLab, { dur: 0.5 });

  // the count, running with the sweep; then the 39
  const foot = WALL.y + WALL.h + 36;
  const g1 = M.layer(scene, 0, foot);
  const n1 = label(g1, "0", {
    x: W / 2,
    y: 0,
    size: 128,
    weight: 300,
    color: "var(--video-accent)",
    align: "center",
    width: W,
  });
  const l1 = label(g1, "logged excursions, ≥ 5 °C for 30 min or more", {
    x: W / 2,
    y: 148,
    size: 34,
    align: "center",
    width: W,
  });
  M.set(n1, { opacity: 1 });
  M.set(g1, { opacity: 0 });
  M.appear(tl, g1, tSweep - 0.1, { dur: 0.4, y: 12 });
  M.appear(tl, l1, T.word(L, "five"), { dur: 0.45, y: 8 });
  tl.draw((t) => {
    let k = 0;
    for (const tk of ticks) if (shown(tk, t)) k++;
    n1.textContent = figure(k);
  });
  M.vanish(tl, g1, t39 - 0.25, { dur: 0.3 });

  const g2 = M.layer(scene, 0, foot);
  const n2 = M.el("div", { class: "layer" }, g2);
  Object.assign(n2.style, {
    width: `${W}px`,
    textAlign: "center",
    whiteSpace: "nowrap",
    lineHeight: "1.15",
  });
  const big = M.el("span", { text: "39" }, n2);
  Object.assign(big.style, { fontSize: "128px", fontWeight: "300", color: "var(--video-accent)" });
  const of = M.el("span", { text: " of 2,417" }, n2);
  Object.assign(of.style, { fontSize: "64px", fontWeight: "300" });
  const l2 = label(g2, "with an out-of-range entry on the sheet", {
    x: W / 2,
    y: 148,
    size: 34,
    align: "center",
    width: W,
  });
  M.set(l2, { opacity: 1 });
  M.set(g2, { opacity: 0 });
  M.appear(tl, g2, t39 + 0.05, { dur: 0.45, y: 12 });

  return [cv.el, wk, ...nums, prem, g2];
}

// ------------------------------------------------------------------ heap
// 500 handwritten entries; the threes and fours turn gold and gather at the
// top, 358 of 500 (71.6%); then the entries go back onto five sheets, and one
// sheet carries a week bracketed in gold.
const GRID = { cols: 20, rows: 25, pitch: 46, x: 80, y: 196 };
const SHEETS = { n: 5, w: 176, gap: 30, x: 40, y: 230, head: 30, rowH: 19.4 };

function heapData() {
  const r = C.rng(716);
  const vals = [];
  for (let i = 0; i < 358; i++) vals.push(r() < 0.5 ? "3" : "4");
  const half = [
    ["2", 30],
    ["5", 24],
    ["3.5", 20],
    ["2.5", 15],
    ["4.5", 14],
    ["1", 6],
    ["6", 6],
    ["1.5", 4],
    ["7", 4],
  ];
  for (const [v, k] of half) for (let i = 0; i < k; i++) vals.push(v);
  const odd = [
    "3.2",
    "4.8",
    "2.7",
    "3.6",
    "4.1",
    "3.4",
    "2.8",
    "4.3",
    "3.8",
    "2.2",
    "4.6",
    "3.1",
    "5.2",
    "3.7",
    "2.4",
    "4.2",
    "3.3",
    "1.8",
    "4.7",
  ];
  vals.push(...odd);
  const cells = vals.map((v, i) => ({ v, gold: i < 358 }));
  const shuffle = (a) => {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  // A: the grid, shuffled; B: sorted, gold first
  const posA = shuffle(cells.map((_, i) => i));
  cells.forEach((c, i) => {
    c.a = posA[i];
  });
  let g = 0;
  let k = 358;
  [...cells]
    .sort((p, q) => p.a - q.a)
    .forEach((c) => {
      c.b = c.gold ? g++ : k++;
    });
  // C: five sheets of 50 rows by AM and PM; sheet 2's rows 14 to 20 are the
  // week written in one sitting, and hold threes and fours
  const WEEK = { sheet: 2, r0: 14 };
  const weekSlots = [];
  for (let rr = 0; rr < 7; rr++)
    for (let cc = 0; cc < 2; cc++) weekSlots.push(WEEK.sheet * 100 + (WEEK.r0 + rr) * 2 + cc);
  const isWeek = new Set(weekSlots);
  const others = shuffle([...Array(500).keys()].filter((s) => !isWeek.has(s)));
  const golds = shuffle(cells.filter((c) => c.gold));
  golds.slice(0, 14).forEach((c, i) => {
    c.c = weekSlots[i];
    c.week = true;
  });
  let o = 0;
  cells.forEach((c) => {
    if (c.c == null) c.c = others[o++];
  });
  return { cells, WEEK };
}

export function heap({ b, t0, tl, S, T, W, H, scene, img }) {
  const K = inks(S);
  const L = b.line;
  glyphs(scene);
  const { cells, WEEK } = heapData();
  const chip = speaker(scene, img, b.speaker, b.speakerName, tl, t0 + 0.2);
  const tWrite = t0 + 0.1;
  const tGold = T.word(L, "seventy-one");
  const tSort = tGold + 0.85;
  const tThree = T.word(L, "three");
  const tAnd = T.word(L, "and");
  const tFifth = T.word(L, "fifth");
  const tWeek = T.word(L, "week");
  const posA = (i) => [
    GRID.x + GRID.pitch * ((i % GRID.cols) + 0.5),
    GRID.y + GRID.pitch * (Math.floor(i / GRID.cols) + 0.5),
  ];
  const sheetX = (k) => SHEETS.x + k * (SHEETS.w + SHEETS.gap);
  const posC = (s) => {
    const k = Math.floor(s / 100);
    const row = Math.floor((s % 100) / 2);
    const col = s % 2;
    return [sheetX(k) + 78 + col * 62, SHEETS.y + SHEETS.head + SHEETS.rowH * (row + 0.5)];
  };
  const sheetH = SHEETS.head + SHEETS.rowH * 50;

  const cv = C.canvas(
    tl,
    scene,
    (ctx, t) => {
      const toC = C.phase(t, tAnd - 0.2, 0.9, "in-out-cubic");
      // the five sheets, ruled, under the entries
      const sh = C.phase(t, tAnd + 0.2, 0.5);
      if (sh > 0) {
        ctx.globalAlpha = sh;
        for (let k = 0; k < 5; k++) {
          const x = sheetX(k);
          ctx.fillStyle = K.hair;
          ctx.fillRect(x - 8, SHEETS.y - 10, SHEETS.w + 16, sheetH + 20);
          ctx.fillStyle = K.ground;
          ctx.fillRect(x, SHEETS.y, SHEETS.w, sheetH);
          ctx.strokeStyle = K.rule;
          ctx.lineWidth = 1.5;
          ctx.strokeRect(x, SHEETS.y, SHEETS.w, sheetH);
          ctx.strokeStyle = K.hair;
          ctx.lineWidth = 1;
          ctx.beginPath();
          for (let r = 0; r <= 50; r++) {
            const y = SHEETS.y + SHEETS.head + r * SHEETS.rowH;
            ctx.moveTo(x, y);
            ctx.lineTo(x + SHEETS.w, y);
          }
          ctx.moveTo(x + 46, SHEETS.y + SHEETS.head);
          ctx.lineTo(x + 46, SHEETS.y + sheetH);
          ctx.moveTo(x + 109, SHEETS.y + SHEETS.head);
          ctx.lineTo(x + 109, SHEETS.y + sheetH);
          ctx.stroke();
          ctx.fillStyle = K.ink;
          ctx.fillRect(x + SHEETS.w / 2 - 34, SHEETS.y - 18, 68, 18);
        }
        // the sheet in five that carries a week written at one sitting
        const hl = C.phase(t, tFifth, 0.4);
        if (hl > 0) {
          const x = sheetX(WEEK.sheet);
          ctx.globalAlpha = hl;
          ctx.strokeStyle = K.gold;
          ctx.lineWidth = 5;
          ctx.strokeRect(x - 8, SHEETS.y - 10, SHEETS.w + 16, sheetH + 20);
        }
        const br = C.phase(t, tWeek, 0.4, "out-cubic");
        if (br > 0) {
          const x = sheetX(WEEK.sheet);
          const y0 = SHEETS.y + SHEETS.head + WEEK.r0 * SHEETS.rowH;
          const y1 = y0 + 7 * SHEETS.rowH;
          ctx.globalAlpha = 0.35 * br;
          ctx.fillStyle = K.gold;
          ctx.fillRect(x + 2, y0, SHEETS.w - 4, y1 - y0);
          ctx.globalAlpha = br;
          ctx.strokeStyle = K.gold;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(x - 20, y0);
          ctx.lineTo(x - 28, y0);
          ctx.lineTo(x - 28, M.lerp(y0, y1, br));
          if (br >= 1) ctx.lineTo(x - 20, y1);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
      // the entries
      const gold = C.phase(t, tGold, 0.5) * (1 - C.phase(t, tAnd - 0.35, 0.3));
      const weekGold = C.phase(t, tWeek + 0.15, 0.35);
      const sz = M.lerp(30, 14, toC);
      const wd = M.lerp(2.6, 1.6, toC);
      cells.forEach((c, i) => {
        const w = C.phase(t, tWrite + 0.0028 * c.a + 0.25 * M.hash(i), 0.25);
        if (w <= 0) return;
        // the sort runs on each cell's own beat, gold ones first
        const ds = c.gold ? 0.3 * M.hash(i + 7) : 0.3 + 0.3 * M.hash(i + 7);
        const pb = C.phase(t, tSort + ds, 0.55, "in-out-cubic");
        const dc = 0.25 * M.hash(i + 11);
        const pc = C.phase(t, tAnd - 0.2 + dc, 0.65, "in-out-cubic");
        const [ax, ay] = posA(c.a);
        const [bx, by] = posA(c.b);
        const [cx2, cy2] = posC(c.c);
        let x = M.lerp(ax, bx, pb);
        let y = M.lerp(ay, by, pb);
        x = M.lerp(x, cx2, pc);
        y = M.lerp(y, cy2, pc);
        const g = c.gold ? gold : 0;
        const col = c.week && weekGold > 0.5 ? K.bronze : g > 0.5 ? K.gold : K.ink;
        handCanvas(ctx, c.v, x, y, c.v.length > 1 ? sz * 0.78 : sz, col, wd, w);
      });
    },
    { x: 0, y: 0, w: W, h: H },
  );
  cv.el.setAttribute("data-layout-allow-occlusion", "");
  M.set(cv.el, { opacity: 0 });
  tl.set(cv.el, { opacity: 1 }, t0);

  // 71.6%, and then the sheet in five
  const foot = 1380;
  const pct = label(scene, "71.6%", {
    x: W / 2,
    y: foot,
    size: 128,
    weight: 300,
    color: "var(--video-accent)",
    align: "center",
    width: W,
  });
  const pctL = label(scene, "of entries are exactly 3 or 4 °C", {
    x: W / 2,
    y: foot + 150,
    size: 36,
    align: "center",
    width: W,
  });
  M.appear(tl, pct, tGold + 0.3, { dur: 0.5, y: 14 });
  M.appear(tl, pctL, tThree, { dur: 0.45, y: 8 });
  M.vanish(tl, [pct, pctL], tAnd - 0.45, { dur: 0.35 });
  const one = label(scene, "1 sheet in 5", {
    x: W / 2,
    y: foot,
    size: 96,
    weight: 300,
    color: "var(--video-accent)",
    align: "center",
    width: W,
  });
  const oneL = label(scene, "carries a week completed in one sitting", {
    x: W / 2,
    y: foot + 120,
    size: 36,
    align: "center",
    width: W,
  });
  M.appear(tl, one, tFifth + 0.1, { dur: 0.5, y: 14 });
  M.appear(tl, oneL, tWeek + 0.2, { dur: 0.45, y: 8 });
  return [cv.el, chip, one, oneL];
}

// -------------------------------------------------------------- criterion
// 88 premises as dots, mean logged across and mean written up, a loose cloud
// (r = 0.24, the poster's); then the dots fly into 88 boxes, every one ticked.
function scatterData() {
  const r = C.rng(24);
  const g = () => Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(2 * Math.PI * r());
  const n = 88;
  const z = (a) => {
    const m = a.reduce((s, v) => s + v, 0) / n;
    const sd = Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / n);
    return a.map((v) => (v - m) / sd);
  };
  const x = z(Array.from({ length: n }, g));
  let e = z(Array.from({ length: n }, g));
  // make e exactly uncorrelated with x, so y below has r = 0.24 exactly
  const rxe = x.reduce((s, v, i) => s + v * e[i], 0) / n;
  e = z(e.map((v, i) => v - rxe * x[i]));
  const rho = 0.24;
  const y = x.map((v, i) => rho * v + Math.sqrt(1 - rho * rho) * e[i]);
  return x.map((v, i) => ({ x: v, y: y[i] }));
}

export function criterion({ b, t0, tl, S, T, W, H, scene, img }) {
  const K = inks(S);
  const L = b.line;
  const pts = scatterData();
  const chip = speaker(scene, img, b.speaker, b.speakerName, tl, t0 + 0.2);
  const P = { x: 190, y: 230, w: 820, h: 1060 };
  const X = (v) => P.x + P.w / 2 + (v / 3.2) * (P.w / 2);
  const Y = (v) => P.y + P.h / 2 - (v / 3.2) * (P.h / 2);
  const tAxes = t0 + 0.05;
  const tWritten = T.word(L, "written");
  const tLogged = T.word(L, "logged");
  const tWeak = T.word(L, "weakly");
  const tAll = T.word(L, "all");
  const tMet = T.word(L, "met");
  const tCrit = T.word(L, "criterion");

  const { d: lay, s: sv } = svgLayer(scene, W, H);
  const axes = M.svg(
    "path",
    {
      d: `M${P.x} ${P.y} L${P.x} ${P.y + P.h} L${P.x + P.w} ${P.y + P.h}`,
      fill: "none",
      stroke: K.rule,
      "stroke-width": 2.5,
    },
    sv,
  );
  M.prepDraw([axes]);
  M.drawOn(tl, [axes], tAxes, 0.6);
  const xl = label(scene, "Mean logged temperature", {
    x: P.x + P.w / 2,
    y: P.y + P.h + 22,
    size: 34,
    align: "center",
    width: 800,
  });
  const yl = label(scene, "Mean written temperature", {
    x: 0,
    y: 0,
    size: 34,
    align: "center",
    width: 800,
  });
  M.set(yl, {
    x: P.x - 44 - 400,
    y: P.y + P.h / 2 - 20,
    rotation: -90,
    transformOrigin: "50% 50%",
  });
  M.appear(tl, xl, tLogged, { dur: 0.45, y: 8 });
  tl.to(yl, { opacity: 1 }, tWritten, { dur: 0.45 });
  // the fitted line, slope 0.24 in standard units
  const fit = M.svg(
    "line",
    {
      x1: X(-3),
      y1: Y(-0.72),
      x2: X(3),
      y2: Y(0.72),
      stroke: K.gold,
      "stroke-width": 4,
      "stroke-linecap": "round",
    },
    sv,
  );
  M.prepDraw([fit]);
  M.drawOn(tl, [fit], tWeak, 0.6, 0, "in-out-cubic");
  const rl = label(scene, "r = 0.24", {
    x: 1020,
    y: 150,
    size: 64,
    weight: 300,
    color: "var(--video-accent)",
    align: "right",
    width: 400,
  });
  M.appear(tl, rl, tWeak + 0.2, { dur: 0.45, y: 10 });
  const faded = [axes, fit, xl, yl, rl];
  M.vanish(tl, faded, tAll - 0.05, { dur: 0.4 });

  // the 88: dots, then boxes with ticks
  const G = { cols: 8, rows: 11, box: 76, pitch: 112 };
  const gx = (W - (G.cols * G.pitch - (G.pitch - G.box))) / 2;
  const gy = 190;
  const ord = pts.map((_, i) => i).sort((p, q) => M.hash(p + 3) - M.hash(q + 3));
  const slot = new Map(ord.map((i, k) => [i, k]));
  const boxes = [];
  const tickPaths = [];
  pts.forEach((p, i) => {
    const k = slot.get(i);
    const bx = gx + (k % G.cols) * G.pitch + G.box / 2;
    const by = gy + Math.floor(k / G.cols) * G.pitch + G.box / 2;
    const dot = M.svg("circle", { cx: 0, cy: 0, r: 10, fill: K.ink }, sv);
    M.set(dot, { x: X(p.x), y: Y(p.y), opacity: 0 });
    tl.to(dot, { opacity: 1 }, t0 + 0.3 + (tWritten - t0 - 0.4) * M.hash(i), { dur: 0.3 });
    const at = tAll + 0.04 * (k % 11) + 0.2 * M.hash(i + 5);
    tl.to(dot, { x: bx, y: by }, at, { dur: 0.7, ease: "in-out-cubic" });
    tl.to(dot, { opacity: 0 }, tMet + 0.012 * k + 0.25, { dur: 0.2 });
    const box = M.svg(
      "rect",
      {
        x: bx - G.box / 2,
        y: by - G.box / 2,
        width: G.box,
        height: G.box,
        fill: "none",
        stroke: K.rule,
        "stroke-width": 2.5,
      },
      sv,
    );
    M.set(box, { opacity: 0 });
    tl.to(box, { opacity: 1 }, at + 0.55, { dur: 0.3 });
    boxes.push(box);
    const tk = handSVG(sv, "tick", bx + 2, by - 2, 58, K.gold, 5.5);
    M.prepDraw(tk);
    M.drawOn(tl, tk, tMet + 0.012 * k, 0.3);
    tickPaths.push(...tk);
  });
  const foot = gy + G.rows * G.pitch + 10;
  const n = label(scene, "88 of 88", {
    x: W / 2,
    y: foot,
    size: 110,
    weight: 300,
    color: "var(--video-accent)",
    align: "center",
    width: W,
  });
  const nl = label(scene, "met the records criterion", {
    x: W / 2,
    y: foot + 132,
    size: 36,
    align: "center",
    width: W,
  });
  M.appear(tl, n, tMet + 0.2, { dur: 0.5, y: 12 });
  M.appear(tl, nl, tCrit, { dur: 0.45, y: 8 });
  return [lay, chip, n, nl];
}

// ------------------------------------------------------------------ trial
// The close rhymes with the opening: the same sheet on its clipboard, and the
// logger's day laid on the board above it, the two clipped together.
export function trial({ b, t0, tl, S, T, W, H, scene }) {
  const K = inks(S);
  const L = b.line;
  const tPaired = T.word(L, "paired");
  const tBacked = T.word(L, "logger-backed");
  const kick = label(scene, "Next · at reclassification", {
    x: W / 2,
    y: 110,
    size: 30,
    weight: 600,
    spacing: "0.08em",
    upper: true,
    color: "var(--video-accent-2)",
    align: "center",
    width: W,
  });
  M.appear(tl, kick, t0 + 0.2, { dur: 0.45, y: 8 });

  const { d: lay, s: sv } = svgLayer(scene, W, H);
  M.svg("rect", { x: 90, y: 210, width: 900, height: 1380, rx: 24, fill: K.hair, stroke: K.rule, "stroke-width": 2 }, sv);
  const clipInk = M.svg("rect", { x: 420, y: 178, width: 240, height: 64, rx: 14, fill: K.ink }, sv);
  const clipGold = M.svg("rect", { x: 420, y: 178, width: 240, height: 64, rx: 14, fill: K.gold }, sv);
  M.set(clipGold, { opacity: 0 });
  tl.to(clipGold, { opacity: 1 }, tBacked + 0.1, { dur: 0.3 });
  tl.to(clipInk, { opacity: 0 }, tBacked + 0.1, { dur: 0.3 });
  M.set(lay, { opacity: 0 });
  M.appear(tl, lay, t0, { dur: 0.5, y: 20 });

  // the sheet, as it was
  const sheet = M.layer(scene, 130, 800);
  const { s: ss } = svgLayer(sheet, 820, 760);
  M.svg("rect", { x: 0, y: 0, width: 820, height: 760, fill: K.ground, stroke: K.rule, "stroke-width": 1.5 }, ss);
  const head = label(sheet, "Temperature record", { x: 36, y: 30, size: 30, weight: 600, spacing: "0.08em", upper: true });
  const sub = label(sheet, "Keep at 5 °C or below", { x: 784, y: 32, size: 30, color: "var(--video-text-2)", align: "right", width: 400 });
  M.set([head, sub], { opacity: 1 });
  ["Mon", "Tue", "Wed", "Thu", "Fri"].forEach((d, k) => {
    const y = 100 + k * 128;
    M.svg("line", { x1: 0, y1: y, x2: 820, y2: y, stroke: k ? K.hair : K.rule, "stroke-width": 2 }, ss);
    const l = label(sheet, d, { x: 36, y: y + 44, size: 34 });
    M.set(l, { opacity: 1 });
    const v = ["34", "43", "34", "44", "33"][k];
    handSVG(ss, v[0], 360, y + 64, 64, K.ink, 3.4);
    handSVG(ss, v[1], 640, y + 64, 64, K.ink, 3.4);
  });
  for (const x of [220, 500]) M.svg("line", { x1: x, y1: 100, x2: x, y2: 740, stroke: K.hair, "stroke-width": 2 }, ss);
  M.set(sheet, { opacity: 0 });
  M.appear(tl, sheet, t0 + 0.15, { dur: 0.5, y: 20 });

  // the logger's day, laid on above it on "paired"
  const strip = M.layer(scene, 130, 270);
  const { s: ps } = svgLayer(strip, 820, 500);
  M.svg("rect", { x: 0, y: 0, width: 820, height: 500, fill: K.ground, stroke: K.rule, "stroke-width": 1.5 }, ps);
  const cv = C.canvas(
    tl,
    strip,
    (ctx) => drawDay(ctx, K, { x: 110, y: 50, w: 680, h: 370 }, { warm: 1, dot: 2.6, line: 1.4 }),
    { x: 0, y: 0, w: 820, h: 500 },
  );
  cv.el.setAttribute("data-layout-allow-occlusion", "");
  M.set(strip, { opacity: 0 });
  M.appear(tl, strip, tPaired - 0.1, { dur: 0.55, y: -40 });

  // the two records joined down the board's edge
  const join = M.svg("path", { d: "M112 300 L112 1520", fill: "none", stroke: K.gold, "stroke-width": 6, "stroke-linecap": "round" }, sv);
  M.prepDraw([join]);
  M.drawOn(tl, [join], tBacked, 0.6, 0, "in-out-cubic");
  // held past the beat's own clear, into the people who follow on "study"
  M.vanish(tl, [kick, lay, sheet, strip], T.word(L, "study") - 0.1, { dur: 0.4 });
  return [];
}
