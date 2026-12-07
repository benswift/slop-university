// The drawn scenes of "Reached, and Unmoved, Explained" (spec.json names them).
// Every number and label on screen is the poster's
// (slop-poster-the-kilojoule-number-puo2j3). The fortnightly points of the
// board are read off the poster's own chart (mean kJ per transaction, 18 newly
// labelled against 16 comparison outlets, signage after fortnight six); their
// difference-in-differences is the poster's -7 kJ. The food-court plan, the
// guessed fall, the unit marks of the survey and the indicator's steps are
// schematic. Hand-drawn strokes boil; type never does.

import * as M from "./kit/motion/motion.js";

// the poster's chart, fortnights 1 to 14
const LABELLED = [
  2364, 2341, 2388, 2356, 2372, 2349, 2361, 2334, 2377, 2352, 2368, 2340, 2359, 2346,
];
const COMPARISON = [
  2331, 2352, 2352, 2329, 2340, 2331, 2334, 2345, 2352, 2331, 2355, 2319, 2352, 2325,
];

export async function load() {
  // the lecturer's hand: Public Sans italic, which the stage serves but the
  // engine's font list doesn't preload
  await document.fonts.load('italic 400 40px "Public Sans"');
  return null;
}

// ------------------------------------------------------------------ shared
const tok = (S, name) => getComputedStyle(S.root).getPropertyValue(name).trim();
const inks = (S) => ({
  ink: tok(S, "--video-text"),
  gold: tok(S, "--video-accent"),
  rule: tok(S, "--rule"),
  muted: tok(S, "--muted"),
  hair: tok(S, "--hairline"),
  ground: tok(S, "--video-ground"),
});

function svgLayer(parent, W, H) {
  const d = M.layer(parent, 0, 0);
  const s = M.svg("svg", { width: W, height: H, viewBox: `0 0 ${W} ${H}` }, d);
  Object.assign(s.style, { display: "block", overflow: "visible" });
  return { d, s };
}

// a line of type, hidden, at (x, y); align "right" or "center" aligns it to x
function label(
  parent,
  s,
  {
    x = 0,
    y = 0,
    size = 36,
    weight = 400,
    color = "var(--video-text)",
    align = "left",
    width = 900,
    italic = false,
    upper = false,
  } = {},
) {
  const d = M.el("div", { class: "layer", text: s }, parent);
  Object.assign(d.style, {
    fontSize: `${size}px`,
    fontWeight: String(weight),
    fontStyle: italic ? "italic" : "normal",
    color,
    whiteSpace: "nowrap",
    lineHeight: "1.15",
    fontVariantNumeric: "tabular-nums",
    textAlign: align,
    width: `${width}px`,
    ...(upper ? { textTransform: "uppercase", letterSpacing: "0.08em" } : {}),
  });
  const x0 = align === "right" ? x - width : align === "center" ? x - width / 2 : x;
  M.set(d, { x: x0, y, opacity: 0 });
  return d;
}
// the lecturer's handwriting: light italic
const note = (parent, s, o = {}) => label(parent, s, { size: 40, italic: true, ...o });

// who is speaking: their headshot and name
function speaker(scene, img, b, tl, at, x = 60, y = 34) {
  if (!b.speaker) return null;
  const chip = M.layer(scene, x, y);
  const face = img(b.speaker);
  face.classList.add("headshot");
  Object.assign(face.style, {
    position: "absolute",
    left: "0px",
    top: "0px",
    width: "110px",
    height: "110px",
  });
  chip.appendChild(face);
  const name = M.el("div", { class: "layer", text: b.speakerName }, chip);
  Object.assign(name.style, { fontSize: "36px", fontWeight: "500", whiteSpace: "nowrap" });
  M.set(name, { x: 136, y: 32 });
  M.set(chip, { opacity: 0 });
  M.appear(tl, chip, at, { dur: 0.5, y: 12 });
  return chip;
}

// A pencil line through pts: resampled every `step` px and pushed sideways by
// a smooth seeded wobble, so it reads as drawn by hand and boils point by point.
function hand(pts, { seed = 1, amp = 1.8, step = 18, close = false } = {}) {
  const P = close ? [...pts, pts[0]] : pts;
  const ph = [0, 1, 2].map((k) => M.hash(seed * 7 + k) * 6.283);
  const out = [];
  let s = 0;
  for (let i = 0; i < P.length - 1; i++) {
    const [x0, y0] = P[i];
    const [x1, y1] = P[i + 1];
    const L = Math.hypot(x1 - x0, y1 - y0) || 1;
    const n = Math.max(1, Math.round(L / step));
    const nx = -(y1 - y0) / L;
    const ny = (x1 - x0) / L;
    const last = i === P.length - 2;
    for (let k = 0; k < n + (last ? 1 : 0); k++) {
      const p = k / n;
      const d = s + L * p;
      // ends of the stroke stay put, so a line still meets what it joins
      const fade = Math.min(1, d / 30, (totalLen(P) - d) / 30);
      const w =
        amp *
        fade *
        (0.6 * Math.sin(d / 61 + ph[0]) +
          0.3 * Math.sin(d / 23 + ph[1]) +
          0.1 * Math.sin(d / 9 + ph[2]));
      out.push([x0 + (x1 - x0) * p + nx * w, y0 + (y1 - y0) * p + ny * w]);
    }
    s += L;
  }
  return "M" + out.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(" L ");
}
function totalLen(P) {
  let s = 0;
  for (let i = 0; i < P.length - 1; i++)
    s += Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]);
  return s;
}
const straight = (pts) => "M" + pts.map(([x, y]) => `${x} ${y}`).join(" L ");

function stroke(s, d, color, width = 3, extra = {}) {
  return M.svg(
    "path",
    {
      d,
      fill: "none",
      stroke: color,
      "stroke-width": width,
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      ...extra,
    },
    s,
  );
}
// draw a path on over [t, t + dur]; it starts hidden
function drawIn(tl, paths, t, dur = 0.5, stagger = 0) {
  const ps = [paths].flat();
  M.prepDraw(ps, 24);
  M.drawOn(tl, ps, t, dur, stagger, "out-cubic");
}
// a rounded box, as corner points
const boxPts = (x, y, w, h, r = 10) => {
  const pts = [];
  const arc = (cx, cy, a0) => {
    for (let k = 0; k <= 3; k++) {
      const a = a0 + (k / 3) * (Math.PI / 2);
      pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
    }
  };
  arc(x + w - r, y + r, -Math.PI / 2);
  arc(x + w - r, y + h - r, 0);
  arc(x + r, y + h - r, Math.PI / 2);
  arc(x + r, y + r, Math.PI);
  return pts;
};
const circlePts = (cx, cy, r, n = 16) =>
  Array.from({ length: n }, (_, k) => [
    cx + r * Math.cos((k / n) * 6.283),
    cy + r * Math.sin((k / n) * 6.283),
  ]);

// ------------------------------------------------------------------ courts
// Nine food courts draw on as a plan, their 34 counters with them; 18 take a
// kilojoule board, 16 are the matched comparison; then the margin of
// indifference is pinned over the plan, stamped as lodged before data access.
export function courts({ b, t0, t1, tl, S, T, W, H, scene, img }) {
  const K = inks(S);
  const L1 = b.line;
  const L2 = b.line + 1;
  const out = [];
  const plan = M.layer(scene, 0, 0);
  const { d: g, s } = svgLayer(plan, W, H);
  out.push(plan);

  const PX = 70;
  const PY = 40;
  const PW = 1110;
  const PH = 810;
  const gap = 30;
  const cw = (PW - 2 * gap) / 3;
  const ch = (PH - 2 * gap) / 3;
  const per = [4, 4, 4, 4, 3, 4, 4, 3, 4]; // 34 counters
  const outlines = [];
  const tables = [];
  const counters = []; // { x, y, w, h, labelled, path }
  per.forEach((n, c) => {
    const x = PX + (c % 3) * (cw + gap);
    const y = PY + Math.floor(c / 3) * (ch + gap);
    outlines.push(
      stroke(s, hand(boxPts(x, y, cw, ch, 18), { seed: c + 1, amp: 2.2, close: true }), K.rule, 3),
    );
    const w = 68;
    const h = 56;
    const gp = 14;
    const rowW = n * w + (n - 1) * gp;
    const cx0 = x + (cw - rowW) / 2;
    // two counters in every court take the labels
    const order = Array.from({ length: n }, (_, k) => k).sort(
      (p, q) => M.hash(c * 11 + p) - M.hash(c * 11 + q),
    );
    const lab = new Set(order.slice(0, 2));
    for (let k = 0; k < n; k++) {
      const bx = cx0 + k * (w + gp);
      const by = y + 26;
      const path = stroke(
        s,
        hand(boxPts(bx, by, w, h, 4), { seed: 100 + c * 7 + k, amp: 1.2, step: 12, close: true }),
        K.rule,
        2.5,
      );
      counters.push({ x: bx, y: by, w, h, labelled: lab.has(k), path, c, k });
    }
    // three tables in the seating area
    for (let k = 0; k < 3; k++) {
      const tx = x + cw * (0.25 + 0.25 * k) + (M.hash(c * 5 + k) - 0.5) * 30;
      const ty = y + ch * 0.66 + (M.hash(c * 9 + k) - 0.5) * 34;
      tables.push(
        stroke(
          s,
          hand(circlePts(tx, ty, 22), { seed: 300 + c * 3 + k, amp: 1, step: 8, close: true }),
          K.muted,
          2,
        ),
      );
    }
  });

  const wNine = T.word(L1, "nine");
  drawIn(tl, outlines, wNine - 0.1, 0.6, 0.07);
  drawIn(
    tl,
    counters.map((q) => q.path),
    wNine + 0.25,
    0.3,
    0.012,
  );
  drawIn(tl, tables, wNine + 0.4, 0.3, 0.01);
  tl.boil([...outlines, ...counters.map((q) => q.path), ...tables], {
    amp: 0.9,
    from: wNine - 0.1,
    to: t1 + 0.5,
  });

  // the labelled counters: a gold menu board each, with its kJ
  const lab = counters.filter((q) => q.labelled);
  const cmp = counters.filter((q) => !q.labelled);
  const w18 = T.word(L2, "Eighteen");
  const w16 = T.word(L2, "Sixteen");
  const boards = lab.map((q, i) => {
    const r = M.svg(
      "rect",
      { x: q.x + 3, y: q.y + 3, width: q.w - 6, height: q.h - 6, rx: 3, fill: K.gold },
      s,
    );
    const t = M.svg(
      "text",
      {
        x: q.x + q.w / 2,
        y: q.y + q.h / 2 + 11,
        "text-anchor": "middle",
        "font-size": 30,
        "font-weight": 600,
        fill: K.ink,
        text: "kJ",
      },
      s,
    );
    M.set([r, t], { opacity: 0 });
    const at = w18 - 0.05 + 1.2 * M.hash(i + 40);
    tl.to([r, t], { opacity: 1 }, at, { dur: 0.25 });
    return r;
  });
  const shades = cmp.map((q, i) => {
    const r = M.svg(
      "rect",
      { x: q.x + 3, y: q.y + 3, width: q.w - 6, height: q.h - 6, rx: 3, fill: K.hair },
      s,
    );
    M.set(r, { opacity: 0 });
    tl.to(r, { opacity: 1 }, w16 - 0.05 + 1.0 * M.hash(i + 70), { dur: 0.25 });
    return r;
  });
  void boards;
  void shades;

  // the right-hand panel: the count, the courts, the two groups
  const RX = 1250;
  // the count opens large in the middle of the empty board, then moves aside
  // for the plan as the nine courts draw on
  const countBox = M.layer(scene, 0, 0);
  const num = label(countBox, "0.00 M", { x: 0, y: 0, size: 120, weight: 300 });
  const unit = label(countBox, "itemised transactions", {
    x: 0,
    y: 145,
    size: 38,
    color: "var(--video-text-2)",
  });
  const where = label(scene, "9 food courts · 34 outlets", {
    x: RX,
    y: 400,
    size: 38,
    color: "var(--video-text-2)",
  });
  out.push(countBox, where);
  M.set(countBox, { x: 560, y: 250, scale: 1.7 });
  tl.to(countBox, { x: RX, y: 200, scale: 1 }, wNine - 0.45, { dur: 0.75, ease: "in-out-cubic" });
  const tCount = T.word(L1, "counted");
  M.appear(tl, num, t0 + 0.6, { dur: 0.5 });
  const e = M.ease("out-cubic");
  const tMil = T.word(L1, "million");
  tl.draw((t) => {
    const p = e(M.clamp((t - tCount) / (tMil + 0.3 - tCount), 0, 1));
    num.textContent = `${(1.84 * p).toFixed(2)} M`;
  });
  M.appear(tl, unit, T.word(L1, "itemised") - 0.1, { dur: 0.4 });
  M.appear(tl, where, wNine + 0.4, { dur: 0.4 });

  const swatch = (y, fill, text, at) => {
    const row = M.layer(scene, RX, y);
    const sw = M.el("div", { class: "layer" }, row);
    Object.assign(sw.style, {
      width: "60px",
      height: "48px",
      background: fill,
      borderRadius: "4px",
      boxShadow: `0 0 0 2px ${K.rule}`,
    });
    M.set(sw, { y: 4 });
    const tx = M.el("div", { class: "layer", text }, row);
    Object.assign(tx.style, { fontSize: "40px", fontWeight: "400", whiteSpace: "nowrap" });
    M.set(tx, { x: 84 });
    M.set(row, { opacity: 0 });
    M.appear(tl, row, at, { dur: 0.4, y: 12 });
    return row;
  };
  out.push(swatch(540, K.gold, "18 newly labelled", w18 - 0.1));
  out.push(swatch(620, K.hair, "16 matched comparison", w16 - 0.1));

  const chip = speaker(scene, img, b, tl, T.start(L2) - 0.2, RX, 40);
  if (chip) out.push(chip);

  // the margin, pinned over the plan before anyone sees the data
  const wBefore = T.word(L2, "Before");
  const wLodged = T.word(L2, "lodged");
  const wHundred = T.word(L2, "hundred");
  const dimmed = out.filter((x) => x !== chip);
  tl.to(dimmed, { opacity: 0.14 }, wBefore - 0.1, { dur: 0.5, ease: "in-out-cubic" });
  const CW = 980;
  const CH = 470;
  const card = M.layer(scene, (W - CW) / 2 - 60, (H - CH) / 2 + 20);
  Object.assign(card.style, {
    width: `${CW}px`,
    height: `${CH}px`,
    background: "var(--video-ground)",
    boxShadow: `0 0 0 2px ${K.rule}`,
  });
  const head = label(card, "Margin of indifference", {
    x: CW / 2,
    y: 60,
    size: 38,
    weight: 600,
    align: "center",
    upper: true,
    color: "var(--video-text-2)",
  });
  const value = label(card, "±100 kJ", {
    x: CW / 2,
    y: 140,
    size: 160,
    weight: 300,
    align: "center",
  });
  const { d: lg, s: ls } = svgLayer(card, CW, CH);
  const blank = stroke(
    ls,
    hand(
      [
        [260, 315],
        [720, 315],
      ],
      { seed: 77, amp: 1.5 },
    ),
    K.muted,
    2.5,
  );
  M.set(head, { opacity: 1 });
  drawIn(tl, blank, wBefore + 0.5, 0.5);
  tl.boil(blank, { amp: 0.8, from: wBefore + 0.5, to: t1 + 0.5 });
  M.set(lg, { opacity: 1 });
  M.appear(tl, value, wHundred - 0.1, { dur: 0.45, y: 14 });
  const stamp = label(card, "Lodged before data access", {
    x: CW / 2,
    y: 370,
    size: 40,
    weight: 600,
    align: "center",
    upper: true,
    color: "var(--video-accent)",
    width: 760,
  });
  Object.assign(stamp.style, { boxShadow: `0 0 0 3px ${K.gold}`, padding: "10px 0" });
  M.set(stamp, { rotation: -3, transformOrigin: "50% 50%", scale: 1 });
  tl.fromTo(stamp, { opacity: 0, scale: 1.35 }, { opacity: 1, scale: 1 }, wLodged - 0.05, {
    dur: 0.22,
    ease: "in-quad",
  });
  M.set(card, { opacity: 0, rotation: -1.2, transformOrigin: "50% 50%" });
  M.appear(tl, card, wBefore + 0.1, { dur: 0.5, y: 30 });
  out.push(card);
  void g;
  return out;
}

// ------------------------------------------------------------------- board
// The centrepiece: the poster's chart, drawn the way a lecturer draws it.
// Axes go on in pencil; the comparison counters' fortnights are placed, then
// the labelled outlets' first six; the changeover; a guess sketched in ink
// (the labelled line falling away); then the poster's own eight fortnights
// after the changeover drawn over it in gold, with no step; and the sketch
// tidied into the clean figure.
export function board({ b, t0, t1, tl, S, T, W, H, scene }) {
  const K = inks(S);
  const L = b.line;
  const L2 = b.line + 1;
  const out = [];
  const root = M.layer(scene, 0, 0);
  out.push(root);
  const { s } = svgLayer(root, W, H);

  const X0 = 300;
  const X1 = 1420;
  const Y0 = 780; // 2240 kJ
  const Y1 = 120; // 2400 kJ
  const X = (f) => X0 + ((f - 1) * (X1 - X0)) / 13;
  const Y = (v) => Y0 - ((v - 2240) * (Y0 - Y1)) / 160;
  const AX = 250; // the y axis
  const AY = Y0; // the x axis

  // times
  const wBoard = T.word(L, "board.");
  const wMean = T.word(L, "Mean");
  const wFort = T.word(L, "fortnight");
  const wCmp = T.word(L, "comparison");
  const wLab = T.word(L, "labelled");
  const wSigns = T.word(L, "signs");
  const wFall = T.word(L2, "fall");
  const wNot = T.word(L2, "doesn't.");
  const wMoves = T.word(L2, "moves");
  const wCmp2 = T.word(L2, "comparison");
  const tTidy = wCmp2 - 0.1;

  // pencil axes, and their ruled twins for the tidy figure
  const roughAxes = [
    stroke(
      s,
      hand(
        [
          [AX, Y1 - 30],
          [AX, AY],
        ],
        { seed: 1, amp: 2.4 },
      ),
      K.rule,
      3.5,
    ),
    stroke(
      s,
      hand(
        [
          [AX, AY],
          [X1 + 70, AY],
        ],
        { seed: 2, amp: 2.4 },
      ),
      K.rule,
      3.5,
    ),
  ];
  drawIn(tl, roughAxes[0], T.start(L) - 0.15, 0.6);
  drawIn(tl, roughAxes[1], T.start(L) + 0.3, 0.7);
  const cleanAxes = [
    stroke(
      s,
      straight([
        [AX, Y1 - 30],
        [AX, AY],
        [X1 + 70, AY],
      ]),
      K.rule,
      2.5,
    ),
  ];
  M.set(cleanAxes, { opacity: 0 });

  // y ticks and labels, x ticks and labels
  const yTicks = [2240, 2280, 2320, 2360, 2400];
  const roughTicks = [];
  const grid = [];
  const yLabels = yTicks.map((v, i) => {
    roughTicks.push(
      stroke(
        s,
        hand(
          [
            [AX - 16, Y(v)],
            [AX, Y(v)],
          ],
          { seed: 10 + i, amp: 0.8, step: 8 },
        ),
        K.rule,
        3,
      ),
    );
    if (v > 2240)
      grid.push(
        stroke(
          s,
          straight([
            [AX, Y(v)],
            [X1 + 70, Y(v)],
          ]),
          K.hair,
          1.5,
        ),
      );
    return label(root, String(v), {
      x: AX - 26,
      y: Y(v) - 21,
      size: 36,
      align: "right",
      width: 140,
      color: "var(--video-text-2)",
    });
  });
  const xLabels = [];
  for (let f = 1; f <= 14; f++) {
    roughTicks.push(
      stroke(
        s,
        hand(
          [
            [X(f), AY],
            [X(f), AY + 14],
          ],
          { seed: 30 + f, amp: 0.8, step: 8 },
        ),
        K.rule,
        3,
      ),
    );
    if (f % 2 === 0)
      xLabels.push(
        label(root, String(f), {
          x: X(f),
          y: AY + 22,
          size: 36,
          align: "center",
          width: 80,
          color: "var(--video-text-2)",
        }),
      );
  }
  const yTitle = label(root, "Mean kJ per transaction", {
    x: AX - 10,
    y: 34,
    size: 36,
    color: "var(--video-text-2)",
  });
  const xTitle = label(root, "Fortnight", {
    x: X1 + 80,
    y: AY - 52,
    size: 36,
    color: "var(--video-text-2)",
  });
  M.set(grid, { opacity: 0 });
  drawIn(tl, roughTicks.slice(0, 5), wMean - 0.1, 0.2, 0.06);
  M.appear(tl, [yTitle], wMean - 0.1, { dur: 0.4, y: 10 });
  M.appear(tl, yLabels, wMean + 0.05, { dur: 0.35, y: 10, stagger: 0.06 });
  drawIn(tl, roughTicks.slice(5), wFort - 0.1, 0.15, 0.04);
  M.appear(tl, xLabels, wFort - 0.05, { dur: 0.3, y: 10, stagger: 0.07 });
  M.appear(tl, xTitle, wFort + 0.4, { dur: 0.4, y: 10 });
  // the lecturer says what a point will be, then clears it for the points
  const perPoint = note(root, "one point: one fortnight's mean", {
    x: (X0 + X1) / 2,
    y: Y(2290),
    align: "center",
    width: 900,
    color: "var(--video-text-2)",
  });
  M.appear(tl, perPoint, wFort + 0.2, { dur: 0.4, y: 8 });
  tl.to(perPoint, { opacity: 0 }, wCmp - 0.2, { dur: 0.3 });

  // a series: dots placed one by one, each joined to the last in pencil, with
  // a ruled twin of every segment for the tidy figure
  const series = (vals, color, from, to, t, span, seed) => {
    const dots = [];
    const rough = [];
    const clean = [];
    for (let f = from; f <= to; f++) {
      const at = t + ((f - from) * span) / Math.max(1, to - from);
      const dot = M.svg("circle", { cx: X(f), cy: Y(vals[f - 1]), r: 11, fill: color }, s);
      M.set(dot, { opacity: 0, transformOrigin: "50% 50%" });
      tl.fromTo(dot, { opacity: 0, scale: 1.8 }, { opacity: 1, scale: 1 }, at, {
        dur: 0.25,
        ease: "out-quad",
      });
      dots.push(dot);
      if (f > from) {
        const a = [X(f - 1), Y(vals[f - 2])];
        const z = [X(f), Y(vals[f - 1])];
        const r = stroke(s, hand([a, z], { seed: seed + f, amp: 1.6, step: 14 }), color, 4);
        drawIn(tl, r, at - 0.12, 0.16);
        rough.push(r);
        const c = stroke(s, straight([a, z]), color, 4);
        M.set(c, { opacity: 0 });
        clean.push(c);
      }
    }
    return { dots, rough, clean };
  };
  const cmp = series(COMPARISON, K.ink, 1, 14, wCmp - 0.05, 1.05, 200);
  const before = series(LABELLED, K.gold, 1, 6, wLab - 0.05, 0.45, 400);

  const tagC = label(root, "16 comparison", {
    x: X(14) + 26,
    y: Y(COMPARISON[13]) - 8,
    size: 36,
    color: "var(--video-text)",
    width: 300,
  });
  const tagL = label(root, "18 newly labelled", {
    x: X(14) + 26,
    y: Y(LABELLED[13]) - 52,
    size: 36,
    color: "var(--video-accent)",
    width: 340,
  });
  M.appear(tl, tagC, wCmp + 1.05, { dur: 0.4, y: 0 });

  // the changeover, after fortnight six
  const XC = (X(6) + X(7)) / 2;
  const dashes = [];
  for (let y = Y1 - 10; y < AY - 10; y += 34)
    dashes.push([
      [XC, y],
      [XC, Math.min(AY - 6, y + 18)],
    ]);
  const roughDash = dashes.map((d, i) =>
    stroke(s, hand(d, { seed: 600 + i, amp: 0.7, step: 6 }), K.rule, 3),
  );
  drawIn(tl, roughDash, wSigns - 0.05, 0.08, 0.03);
  const cleanDash = stroke(
    s,
    straight([
      [XC, Y1 - 10],
      [XC, AY],
    ]),
    K.muted,
    2.5,
    { "stroke-dasharray": "14 12" },
  );
  M.set(cleanDash, { opacity: 0 });
  const signage = note(root, "signage installed", {
    x: XC + 18,
    y: Y1 - 40,
    color: "var(--video-text)",
  });
  M.appear(tl, signage, wSigns + 0.45, { dur: 0.4, y: 8 });

  // the guess, in ink: the labelled line falls away after the changeover
  const g0 = [X(6), Y(LABELLED[5])];
  const gy = Y(2262);
  const guessPts = [g0, [X(6) + 40, Y(2320)], [X(7), gy + 6]];
  for (let f = 8; f <= 14; f++) guessPts.push([X(f), gy + (M.hash(f + 5) - 0.5) * 22]);
  const guess = stroke(s, hand(guessPts, { seed: 900, amp: 2.2, step: 16 }), K.rule, 3.5, {
    "stroke-dasharray": "none",
  });
  drawIn(tl, guess, wFall - 0.15, 1.0);
  const guessNote = note(root, "a guess", { x: X(11), y: gy + 26, color: "var(--video-text)" });
  M.appear(tl, guessNote, wFall + 0.5, { dur: 0.4, y: 8 });

  // the poster's own eight fortnights, in gold, over the guess
  const after = series(LABELLED, K.gold, 6, 14, wNot - 0.2, 0.8, 400);
  after.dots[0].remove(); // fortnight six is already placed
  after.dots.shift();
  M.appear(tl, tagL, wNot + 0.7, { dur: 0.4, y: 0 });
  // the guess gives way to the poster's line
  const strike = stroke(
    s,
    hand(
      [
        [X(9) - 20, gy + 40],
        [X(13) + 20, gy - 44],
      ],
      { seed: 950, amp: 1.5 },
    ),
    K.gold,
    4,
  );
  M.set(strike, { opacity: 0 });
  tl.to([guess, guessNote], { opacity: 0.3 }, wNot + 0.35, { dur: 0.4 });
  const noStep = note(root, "no step at the changeover", {
    x: XC + 18,
    y: Y1 + 10,
    color: "var(--video-accent)",
  });
  M.appear(tl, noStep, wNot + 0.2, { dur: 0.4, y: 8 });

  // the pencil boils until the tidy
  const pencil = [
    ...roughAxes,
    ...roughTicks,
    ...roughDash,
    guess,
    strike,
    ...cmp.rough,
    ...before.rough,
    ...after.rough,
  ];
  tl.boil(pencil, { amp: 1.0, from: T.start(L) - 0.15, to: tTidy });

  // the tidy: the lecturer's marks go, the ruled figure stays
  const roughAll = [...pencil];
  const cleanAll = [...cleanAxes, cleanDash, ...cmp.clean, ...before.clean, ...after.clean];
  tl.to([guess, strike, guessNote, signage, noStep], { opacity: 0 }, tTidy, { dur: 0.35 });
  tl.to(
    roughAll.filter((p) => p !== guess && p !== strike),
    { opacity: 0 },
    tTidy + 0.05,
    { dur: 0.3 },
  );
  tl.to(cleanAll, { opacity: 1 }, tTidy + 0.05, { dur: 0.3 });
  tl.to(grid, { opacity: 1 }, tTidy + 0.15, { dur: 0.4 });
  // the band between the two lines: they move together throughout
  const band = [];
  for (let f = 1; f <= 14; f++) band.push([X(f), Y(LABELLED[f - 1])]);
  for (let f = 14; f >= 1; f--) band.push([X(f), Y(COMPARISON[f - 1])]);
  const fill = M.svg("path", { d: straight(band) + " Z", fill: K.gold, stroke: "none" }, s);
  s.insertBefore(fill, s.firstChild);
  M.set(fill, { opacity: 0 });
  tl.to(fill, { opacity: 0.16 }, wCmp2 + 0.2, { dur: 0.5 });
  const legend = label(root, "signage after fortnight six", {
    x: XC + 18,
    y: Y1 - 40,
    size: 36,
    color: "var(--video-text-2)",
  });
  M.appear(tl, legend, tTidy + 0.3, { dur: 0.4, y: 0 });
  void t0;
  void t1;
  void W;
  void H;
  return out;
}

// ------------------------------------------------------------------ margin
// The estimate against the margin lodged in advance: a number line in kJ per
// transaction, the ±100 band, the -7 landing in gold and its 90% interval
// opening to -41 and +27, inside the band.
export function margin({ b, t0, t1, tl, S, T, W, H, scene, img }) {
  const K = inks(S);
  const L = b.line;
  const out = [];
  const root = M.layer(scene, 0, 0);
  out.push(root);
  const { s } = svgLayer(root, W, H);
  const X = (v) => W / 2 + v * 5.4;
  const AY = 700;
  const BY0 = 230;
  const RY = 450; // the estimate's row

  const wAgainst = T.start(L);
  const wSeven = T.word(L, "seven");
  const wLower = T.word(L, "lower");
  const wInterval = T.word(L, "interval");
  const w41 = T.word(L, "forty-one");
  const w27 = T.word(L, "twenty-seven");
  const wInside = T.word(L, "inside");

  // the axis, in pencil, and its ticks
  const axis = stroke(
    s,
    hand(
      [
        [X(-150), AY],
        [X(150), AY],
      ],
      { seed: 11, amp: 2.2 },
    ),
    K.rule,
    3.5,
  );
  drawIn(tl, axis, wAgainst, 0.7);
  const ticks = [-150, -100, -50, 0, 50, 100, 150];
  const tickPaths = ticks.map((v, i) =>
    stroke(
      s,
      hand(
        [
          [X(v), AY],
          [X(v), AY + 16],
        ],
        { seed: 20 + i, amp: 0.8, step: 8 },
      ),
      K.rule,
      3,
    ),
  );
  drawIn(tl, tickPaths, wAgainst + 0.4, 0.15, 0.05);
  const tickLabels = ticks.map((v) =>
    label(root, v > 0 ? `+${v}` : v < 0 ? `−${-v}` : "0", {
      x: X(v),
      y: AY + 26,
      size: 36,
      align: "center",
      width: 140,
      color: "var(--video-text-2)",
    }),
  );
  M.appear(tl, tickLabels, wAgainst + 0.5, { dur: 0.35, y: 8, stagger: 0.05 });
  const unit = label(root, "kJ per transaction", {
    x: X(150) + 10,
    y: AY + 82,
    size: 36,
    align: "right",
    width: 400,
    color: "var(--video-text-2)",
  });
  M.appear(tl, unit, wAgainst + 0.9, { dur: 0.4, y: 0 });

  // the band lodged in advance
  const bandFill = M.svg(
    "rect",
    { x: X(-100), y: BY0, width: X(100) - X(-100), height: AY - BY0, fill: K.hair },
    s,
  );
  s.insertBefore(bandFill, s.firstChild);
  M.set(bandFill, { opacity: 0 });
  tl.to(bandFill, { opacity: 0.5 }, wAgainst + 0.6, { dur: 0.6 });
  const edges = [-100, 100].map((v, i) =>
    stroke(
      s,
      hand(
        [
          [X(v), BY0],
          [X(v), AY],
        ],
        { seed: 40 + i, amp: 1.6 },
      ),
      K.rule,
      3,
    ),
  );
  drawIn(tl, edges, wAgainst + 0.6, 0.6, 0.1);
  const zero = stroke(
    s,
    hand(
      [
        [X(0), BY0 + 40],
        [X(0), AY],
      ],
      { seed: 50, amp: 1.2 },
    ),
    K.muted,
    2.5,
  );
  drawIn(tl, zero, wAgainst + 0.9, 0.5);
  const cap = label(root, "margin of indifference, ±100 kJ", {
    x: W / 2,
    y: BY0 - 62,
    size: 38,
    align: "center",
    width: 900,
    color: "var(--video-text)",
  });
  M.appear(tl, cap, wAgainst + 0.8, { dur: 0.45, y: 8 });
  tl.boil([axis, ...tickPaths, ...edges, zero], { amp: 0.9, from: wAgainst, to: t1 + 0.5 });

  // the estimate, in gold
  const whisker = M.svg(
    "path",
    {
      d: straight([
        [X(-41), RY],
        [X(27), RY],
      ]),
      stroke: K.gold,
      "stroke-width": 6,
      "stroke-linecap": "round",
      fill: "none",
    },
    s,
  );
  const capsL = M.svg(
    "path",
    {
      d: straight([
        [X(-41), RY - 24],
        [X(-41), RY + 24],
      ]),
      stroke: K.gold,
      "stroke-width": 6,
      "stroke-linecap": "round",
    },
    s,
  );
  const capsR = M.svg(
    "path",
    {
      d: straight([
        [X(27), RY - 24],
        [X(27), RY + 24],
      ]),
      stroke: K.gold,
      "stroke-width": 6,
      "stroke-linecap": "round",
    },
    s,
  );
  M.set(whisker, { scaleX: 0, transformOrigin: `${((-7 + 41) / 68) * 100}% 50%`, opacity: 0 });
  M.set([capsL, capsR], { opacity: 0 });
  tl.set(whisker, { opacity: 1 }, wInterval - 0.1);
  tl.to(whisker, { scaleX: 1 }, wInterval - 0.1, { dur: 0.6, ease: "out-cubic" });
  tl.to(capsL, { opacity: 1 }, w41 - 0.15, { dur: 0.2 });
  tl.to(capsR, { opacity: 1 }, w27 - 0.15, { dur: 0.2 });
  const dot = M.svg("circle", { cx: X(-7), cy: RY, r: 20, fill: K.gold }, s);
  M.set(dot, { opacity: 0, transformOrigin: "50% 50%" });
  tl.fromTo(dot, { opacity: 0, y: -90 }, { opacity: 1, y: 0 }, wSeven - 0.1, {
    dur: 0.45,
    ease: "out-back(1.2)",
  });
  const est = label(root, "−7 kJ", {
    x: X(-7),
    y: RY + 42,
    size: 84,
    weight: 300,
    align: "center",
    width: 360,
    color: "var(--video-accent)",
  });
  M.appear(tl, est, wLower - 0.1, { dur: 0.4, y: 10 });
  const ci = label(root, "90% CI", {
    x: X(-7),
    y: RY - 84,
    size: 36,
    align: "center",
    width: 300,
    color: "var(--video-text-2)",
  });
  M.appear(tl, ci, wInterval + 0.1, { dur: 0.4, y: 8 });
  const lo = label(root, "−41", {
    x: X(-41) - 26,
    y: RY - 22,
    size: 40,
    align: "right",
    width: 160,
  });
  const hi = label(root, "+27", { x: X(27) + 26, y: RY - 22, size: 40, width: 160 });
  M.appear(tl, lo, w41 - 0.1, { dur: 0.35, y: 0 });
  M.appear(tl, hi, w27 - 0.1, { dur: 0.35, y: 0 });

  // inside: the band's edges light, and the poster's verdict
  const goldEdges = [-100, 100].map((v) =>
    M.svg(
      "path",
      {
        d: straight([
          [X(v), BY0],
          [X(v), AY],
        ]),
        stroke: K.gold,
        "stroke-width": 5,
        fill: "none",
      },
      s,
    ),
  );
  M.set(goldEdges, { opacity: 0 });
  tl.to(goldEdges, { opacity: 1 }, wInside - 0.1, { dur: 0.35 });
  const verdict = label(root, "equivalence holds", {
    x: W / 2,
    y: RY + 150,
    size: 44,
    weight: 500,
    align: "center",
    width: 700,
    color: "var(--video-accent)",
  });
  M.appear(tl, verdict, wInside + 0.15, { dur: 0.4, y: 8 });

  const chip = speaker(scene, img, b, tl, t0 + 0.2);
  if (chip) out.push(chip);
  void H;
  return out;
}

// ------------------------------------------------------------------ survey
// 412 diners at the same counters, one mark each: 61.4 per cent recall the
// figures (ink), 7.5 per cent report they changed the order (gold).
export function survey({ b, t0, t1, tl, S, T, W, H, scene, img }) {
  const K = inks(S);
  const L = b.line;
  const out = [];
  const root = M.layer(scene, 0, 0);
  out.push(root);
  const { s } = svgLayer(root, W, H);
  const N = 412;
  const ROWS = 14;
  const COLS = Math.ceil(N / ROWS); // 30
  const GX = 110;
  const GY = 190;
  const PITCH = 37;
  const recall = Math.round(N * 0.614); // the marks are a proportion, not a count
  const changed = Math.round(N * 0.075);
  const pos = (i) => [GX + Math.floor(i / ROWS) * PITCH, GY + (i % ROWS) * (PITCH + 10)];

  const tIn = t0 + 0.25;
  const w61 = T.word(L, "Sixty-one");
  const wRec = T.word(L, "recalled");
  const w7 = T.word(L, "Seven");
  const wCh = T.word(L, "changed");

  const rings = [];
  const inkFill = [];
  const goldFill = [];
  for (let i = 0; i < N; i++) {
    const [x, y] = pos(i);
    const r = M.svg(
      "circle",
      { cx: x, cy: y, r: 13, fill: "none", stroke: K.muted, "stroke-width": 2 },
      s,
    );
    rings.push(r);
    if (i < recall) {
      const f = M.svg("circle", { cx: x, cy: y, r: 14, fill: K.ink }, s);
      inkFill.push(f);
    }
    if (i < changed) {
      const f = M.svg("circle", { cx: x, cy: y, r: 14, fill: K.gold }, s);
      goldFill.push(f);
    }
  }
  M.set([...rings, ...inkFill, ...goldFill], { opacity: 0 });
  rings.forEach((r, i) =>
    tl.to(r, { opacity: 1 }, tIn + (Math.floor(i / ROWS) / COLS) * 0.6, { dur: 0.2 }),
  );
  inkFill.forEach((f, i) =>
    tl.to(f, { opacity: 1 }, w61 + (i / recall) * (wRec - w61 + 0.2), { dur: 0.15 }),
  );
  goldFill.forEach((f, i) => tl.to(f, { opacity: 1 }, w7 + (i / changed) * 0.6, { dur: 0.15 }));

  const RX = 1290;
  const n412 = label(root, "412 diners surveyed", {
    x: RX,
    y: 190,
    size: 40,
    color: "var(--video-text)",
  });
  M.appear(tl, n412, tIn + 0.2, { dur: 0.4, y: 10 });
  const big = (y, v, text, color, at) => {
    const n = label(root, v, { x: RX, y, size: 110, weight: 300, color });
    const t = label(root, text, { x: RX, y: y + 128, size: 38, color: "var(--video-text-2)" });
    M.appear(tl, [n, t], at, { dur: 0.45, y: 10 });
    return [n, t];
  };
  big(290, "61.4%", "recall the figures", "var(--video-text)", w61 - 0.05);
  big(530, "7.5%", "report a changed order", "var(--video-accent)", w7 - 0.05);
  const stated = label(root, "a stated shift of −180 kJ", {
    x: RX,
    y: 712,
    size: 38,
    italic: false,
    color: "var(--video-text-2)",
  });
  M.appear(tl, stated, wCh - 0.2, { dur: 0.4, y: 8 });

  const chip = speaker(scene, img, b, tl, t0 + 0.2);
  if (chip) out.push(chip);
  void t1;
  void W;
  void H;
  return out;
}

// --------------------------------------------------------------- indicator
// The healthy-choices indicator counts consumers reached: the labelled
// counters switch on one by one and the indicator climbs a step with each,
// while what leaves the counter, the poster's -7 kJ, runs flat beside it.
export function indicator({ b, t0, t1, tl, S, T, W, H, scene }) {
  const K = inks(S);
  const L = b.line;
  const out = [];
  const root = M.layer(scene, 0, 0);
  out.push(root);
  const { s } = svgLayer(root, W, H);

  const wInd = T.word(L, "indicator");
  const wCounts = T.word(L, "counts");
  const wCannot = T.word(L, "cannot");
  const wRises = T.word(L, "rises.");
  const tOn0 = wCounts;
  const tOn1 = wRises + 0.2;
  const on = (k) => tOn0 + (k * (tOn1 - tOn0)) / 17;

  // eighteen counters, 6 by 3
  const CX0 = 110;
  const CY0 = 210;
  const cw = 100;
  const chh = 80;
  const gx = 24;
  const gy = 34;
  const outlines = [];
  for (let k = 0; k < 18; k++) {
    const x = CX0 + (k % 6) * (cw + gx);
    const y = CY0 + Math.floor(k / 6) * (chh + gy);
    outlines.push(
      stroke(
        s,
        hand(boxPts(x, y, cw, chh, 5), { seed: 70 + k, amp: 1.2, step: 12, close: true }),
        K.rule,
        2.5,
      ),
    );
    const r = M.svg(
      "rect",
      { x: x + 4, y: y + 4, width: cw - 8, height: chh - 8, rx: 3, fill: K.gold },
      s,
    );
    const t = M.svg(
      "text",
      {
        x: x + cw / 2,
        y: y + chh / 2 + 12,
        "text-anchor": "middle",
        "font-size": 34,
        "font-weight": 600,
        fill: K.ink,
        text: "kJ",
      },
      s,
    );
    M.set([r, t], { opacity: 0 });
    tl.to([r, t], { opacity: 1 }, on(k), { dur: 0.15 });
  }
  drawIn(tl, outlines, t0 + 0.3, 0.3, 0.025);
  const cLabel = label(root, "18 newly labelled outlets", {
    x: CX0,
    y: CY0 + 3 * (chh + gy) + 10,
    size: 38,
    color: "var(--video-text-2)",
  });
  M.appear(tl, cLabel, t0 + 0.6, { dur: 0.4, y: 8 });

  // the indicator: a column that only climbs
  const BX = 960;
  const BW = 170;
  const BT = 150;
  const BB = 720;
  const frame = stroke(
    s,
    hand(
      [
        [BX, BT],
        [BX, BB],
        [BX + BW, BB],
        [BX + BW, BT],
      ],
      { seed: 90, amp: 1.6 },
    ),
    K.rule,
    3,
  );
  drawIn(tl, frame, t0 + 0.4, 0.6);
  const col = M.svg(
    "rect",
    { x: BX + 6, y: BT, width: BW - 12, height: BB - BT - 3, fill: K.gold },
    s,
  );
  M.set(col, { scaleY: 0, transformOrigin: "50% 100%" });
  for (let k = 0; k < 18; k++)
    tl.to(col, { scaleY: (k + 1) / 18 }, on(k), { dur: 0.18, ease: "out-quad" });
  const bLabel = label(root, "consumers reached", {
    x: BX + BW / 2,
    y: BB + 20,
    size: 38,
    align: "center",
    width: 420,
    color: "var(--video-text)",
  });
  M.appear(tl, bLabel, wInd - 0.1, { dur: 0.4, y: 8 });
  const bKick = label(root, "healthy-choices indicator", {
    x: BX + BW / 2,
    y: BB + 72,
    size: 36,
    align: "center",
    width: 700,
    color: "var(--video-text-2)",
  });
  M.appear(tl, bKick, wInd - 0.1, { dur: 0.4, y: 8 });
  const ratchet = note(root, "cannot fall", {
    x: BX + BW + 30,
    y: BT + 20,
    color: "var(--video-text)",
    width: 320,
  });
  M.appear(tl, ratchet, wCannot - 0.1, { dur: 0.4, y: 8 });

  // what leaves the counter: the poster's difference, flat
  const PX = 1420;
  const PW = 420;
  const PY0 = 300;
  const PY1 = 620;
  const box = stroke(
    s,
    hand(
      [
        [PX, PY0],
        [PX, PY1],
        [PX + PW, PY1],
      ],
      { seed: 95, amp: 1.6 },
    ),
    K.rule,
    3,
  );
  drawIn(tl, box, t0 + 0.5, 0.5);
  const flatY = (PY0 + PY1) / 2;
  const flat = M.svg(
    "path",
    {
      d: straight([
        [PX + 10, flatY],
        [PX + PW - 10, flatY],
      ]),
      stroke: K.rule,
      "stroke-width": 6,
      "stroke-linecap": "round",
      fill: "none",
    },
    s,
  );
  M.set(flat, { scaleX: 0, transformOrigin: "0% 50%" });
  for (let k = 0; k < 18; k++)
    tl.to(flat, { scaleX: (k + 1) / 18 }, on(k), { dur: 0.18, ease: "out-quad" });
  const pKick = label(root, "what leaves the counter", {
    x: PX + PW / 2,
    y: PY1 + 72,
    size: 36,
    align: "center",
    width: 600,
    color: "var(--video-text-2)",
  });
  const pVal = label(root, "−7 kJ", {
    x: PX + PW / 2,
    y: PY0 - 120,
    size: 84,
    weight: 300,
    align: "center",
    width: 400,
    color: "var(--video-text)",
  });
  const pUnit = label(root, "per transaction", {
    x: PX + PW / 2,
    y: PY1 + 20,
    size: 38,
    align: "center",
    width: 420,
    color: "var(--video-text)",
  });
  M.appear(tl, [pKick, pUnit], wCounts + 0.3, { dur: 0.4, y: 8 });
  M.appear(tl, pVal, wCounts + 0.6, { dur: 0.4, y: 8 });

  tl.boil([...outlines, frame, box], { amp: 0.9, from: t0 + 0.3, to: t1 + 0.5 });
  void W;
  void H;
  return out;
}
