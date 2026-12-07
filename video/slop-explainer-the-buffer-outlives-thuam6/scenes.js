// The Buffer Outlives the Tank, explained: three scenes on one plan of the
// Works. Distances are the paper's, to scale (k px per metre): the drum store
// at the origin, the hypochlorite fill point 560 m east, the 650 m line of
// 1983, and the footprints of Table 1. The lots are schematic, placed to honour
// the paper's distances: the three burdened lots S1 reaches sit 106--146 m
// from the fill point (the paper: 99--154 m), the nearest of the other 38 at
// 508 m (the paper: 502 m), and the four eastern lots 154--183 m (147--190 m).
import * as M from "./kit/motion/motion.js";
import { text } from "./kit/beats.js";

const DEG = Math.PI / 180;
const FILL_X = 560; // m east of the drum store
const LINE_R = 650; // the 1983 separation line
const BAR_MAX = 700; // the readout bar's full scale, m

// the 41 burdened lots of the 1986 subdivision: long, narrow and radial,
// straddling the line; [centre angle, half-width] in degrees from east
const BURDENED = [
  ...[5.5, 8, 10.5].map((a) => [a, 1.1, true]),
  ...Array.from({ length: 38 }, (_, i) => [48.5 + 4.2 * i, 1.8, false]),
];
// the nine lots of the 1998 eastern subdivision: [x, y] centres in m, 60 x 62 m
const EASTERN = [
  [710, -105, true],
  [710, -35, true],
  [710, 35, true],
  [710, 105, true],
  [800, -140, false],
  [800, -70, false],
  [800, 0, false],
  [800, 70, false],
  [800, 140, false],
];

// a value that tweens between keyed states: keys [[t, v], ...], each an eased
// move of `dur` from wherever the last one left it
function track(keys, dur = 0.6, e = "out-cubic") {
  const f = M.ease(e);
  return (t) => {
    let v = keys[0][1];
    for (let i = 1; i < keys.length; i++) {
      const [ti, vi] = keys[i];
      if (t < ti) break;
      v = M.lerp(v, vi, f(M.clamp((t - ti) / dur, 0, 1)));
    }
    return v;
  };
}

// ------------------------------------------------------------------ the plan
function plan(parent, W, H, { k, sx, sy, id, store = true, eastern = true }) {
  const box = M.layer(parent, 0, 0);
  const svg = M.svg("svg", { width: W, height: H, viewBox: `0 0 ${W} ${H}` }, box);
  Object.assign(svg.style, { position: "absolute", left: "0", top: "0", overflow: "visible" });
  const X = (m) => sx + m * k;
  const Y = (m) => sy - m * k;
  const g = (parent2 = svg) => M.svg("g", {}, parent2);
  const P = {};
  P.box = box;
  P.svg = svg;
  P.X = X;
  P.Y = Y;
  P.k = k;

  const defs = M.svg("defs", {}, svg);
  const mask = M.svg("mask", { id }, defs);
  M.svg("rect", { x: 0, y: 0, width: W, height: H, fill: "white" }, mask);
  M.svg("circle", { cx: X(0), cy: Y(0), r: LINE_R * k, fill: "black" }, mask);
  P.maskUrl = `url(#${id})`;

  // the Works: a 14 ha site, the store at its west end, the compound at its east
  P.works = M.svg(
    "rect",
    {
      x: X(-70),
      y: Y(30),
      width: 690 * k,
      height: 180 * k,
      rx: 6,
      style: "fill: none; stroke: var(--rule); stroke-width: 2.5",
    },
    svg,
  );

  // the lots
  const sector = (a, hw) => {
    const r0 = 590 * k;
    const r1 = 720 * k;
    const p = (r, d) =>
      `${(sx + r * Math.cos(d * DEG)).toFixed(1)} ${(sy - r * Math.sin(d * DEG)).toFixed(1)}`;
    return `M ${p(r1, a - hw)} A ${r1} ${r1} 0 0 0 ${p(r1, a + hw)} L ${p(r0, a + hw)} A ${r0} ${r0} 0 0 1 ${p(r0, a - hw)} Z`;
  };
  const lotG = g();
  P.lots = BURDENED.map(([a, hw, reached]) => {
    const d = sector(a, hw);
    const edge = M.svg(
      "path",
      { d, style: "fill: none; stroke: var(--muted); stroke-width: 1.5" },
      lotG,
    );
    const ink = M.svg("path", { d, style: "fill: var(--rule); stroke: none" }, lotG);
    const gold = M.svg("path", { d, style: "fill: var(--video-accent); stroke: none" }, lotG);
    M.set([ink, gold], { opacity: 0 });
    return { edge, ink, gold, reached, a };
  });
  P.east = eastern
    ? EASTERN.map(([x, y, reached]) => {
        const r = {
          x: X(x - 30),
          y: Y(y + 31),
          width: 60 * k,
          height: 62 * k,
        };
        const edge = M.svg(
          "rect",
          { ...r, style: "fill: none; stroke: var(--muted); stroke-width: 1.5" },
          lotG,
        );
        const gold = M.svg(
          "rect",
          { ...r, style: "fill: var(--video-accent); stroke: none" },
          lotG,
        );
        M.set(gold, { opacity: 0 });
        return { edge, gold, reached };
      })
    : [];

  // the 1983 line: dashed, drawn as a path so it can sweep on
  P.line = M.svg(
    "path",
    { style: "fill: none; stroke: var(--video-text); stroke-width: 3.5; stroke-dasharray: 16 11" },
    svg,
  );
  P.lineTo = (p) => {
    const n = Math.max(2, Math.ceil(160 * p));
    const pts = Array.from({ length: n + 1 }, (_, i) => {
      const d = (90 + 360 * p * (i / n)) * DEG;
      return `${(sx + LINE_R * k * Math.cos(d)).toFixed(1)},${(sy - LINE_R * k * Math.sin(d)).toFixed(1)}`;
    });
    P.line.setAttribute("d", p > 0 ? `M ${pts.join(" L ")}` : "");
  };
  P.lineTo(1);

  // the drum store and the fill point
  const s = 26;
  P.storeEdge = M.svg(
    "rect",
    {
      x: X(0) - s / 2,
      y: Y(0) - s / 2,
      width: s,
      height: s,
      style: "fill: var(--video-ground); stroke: var(--video-text); stroke-width: 3",
    },
    svg,
  );
  P.storeFill = M.svg(
    "rect",
    { x: X(0) - s / 2, y: Y(0) - s / 2, width: s, height: s, style: "fill: var(--video-text)" },
    svg,
  );
  if (!store) M.set(P.storeFill, { opacity: 0 });
  P.storeLabel = M.svg(
    "text",
    {
      x: X(0),
      y: Y(30) - 16,
      "text-anchor": "middle",
      "font-size": 32,
      fill: "var(--video-text)",
      text: "Drum store",
    },
    svg,
  );
  P.fill = M.svg(
    "circle",
    { cx: X(FILL_X), cy: Y(0), r: 9, style: "fill: var(--video-text)" },
    svg,
  );
  return P;
}

// ------------------------------------------------------------------ helpers
const KICK = {
  fontSize: "30px",
  fontWeight: "600",
  letterSpacing: "0.08em",
  textTransform: "uppercase",
  color: "var(--video-accent-2)",
  whiteSpace: "nowrap",
};

function cursorEl(scene) {
  const c = M.layer(scene, 0, 0);
  c.innerHTML =
    '<svg width="60" height="72" viewBox="-3 -3 60 72" style="position:absolute;left:-3px;top:-3px;overflow:visible">' +
    '<path d="M0 0 L0 50 L12.5 38.5 L21.5 59 L30.5 55 L21.5 35 L38 35 Z" ' +
    'style="fill: var(--video-text); stroke: var(--video-ground); stroke-width: 3; stroke-linejoin: round"/></svg>';
  M.set(c, { opacity: 0, transformOrigin: "0 0" });
  return c;
}

// the cursor's moves: travel on a slight arc, eased, and a press with a ring
function driver(tl, scene, cursor, start) {
  let at = { ...start };
  const rings = [];
  return {
    rings,
    move(to, t, dur = 0.85) {
      const from = { ...at };
      const bow = Math.min(60, Math.hypot(to.x - from.x, to.y - from.y) * 0.12);
      tl.sample(
        cursor,
        t,
        dur,
        (p) => ({
          x: M.lerp(from.x, to.x, p),
          y: M.lerp(from.y, to.y, p) - bow * Math.sin(Math.PI * p),
        }),
        { ease: "in-out-cubic", step: 0.02 },
      );
      at = { ...to };
    },
    press(t) {
      tl.to(cursor, { scale: 0.84 }, t - 0.08, { dur: 0.08, ease: "in-quad" });
      tl.to(cursor, { scale: 1 }, t + 0.02, { dur: 0.16, ease: "out-quad" });
      const ring = M.layer(scene, at.x - 40, at.y - 40);
      Object.assign(ring.style, {
        width: "80px",
        height: "80px",
        borderRadius: "50%",
        border: "3px solid var(--video-accent)",
      });
      M.set(ring, { opacity: 0, scale: 0.3, transformOrigin: "50% 50%" });
      tl.to(ring, { opacity: 0.9 }, t, { dur: 0.05 });
      tl.to(ring, { scale: 1.1 }, t, { dur: 0.5, ease: "out-cubic" });
      tl.to(ring, { opacity: 0 }, t + 0.1, { dur: 0.45, ease: "out-quad" });
      rings.push(ring);
    },
  };
}

// a segmented control: three buttons, a code and a gloss each
function segmented(parent, { x, y, w, h, items }) {
  const gap = 15;
  const sw = (w - 2 * gap) / items.length;
  const box = M.layer(parent, x, y);
  const segs = items.map(([code, gloss], i) => {
    const s = M.layer(box, i * (sw + gap), 0);
    Object.assign(s.style, {
      width: `${sw}px`,
      height: `${h}px`,
      border: "2px solid var(--hairline)",
      borderRadius: "14px",
    });
    const style = (top, size, weight, color) => ({
      width: `${sw}px`,
      top: `${top}px`,
      textAlign: "center",
      fontSize: `${size}px`,
      fontWeight: weight,
      color,
      whiteSpace: "nowrap",
    });
    const ink = M.layer(s, 0, 0);
    text(ink, "", code, style(12, 44, "400", "var(--video-text)"));
    text(ink, "", gloss, style(64, 30, "400", "var(--video-text-2)"));
    const gold = M.layer(s, 0, 0);
    text(gold, "", code, style(12, 44, "500", "var(--video-accent)"));
    text(gold, "", gloss, style(64, 30, "400", "var(--video-accent-2)"));
    M.set(gold, { opacity: 0 });
    gold.setAttribute("data-layout-allow-overlap", "");
    return { el: s, ink, gold, cx: x + i * (sw + gap) + sw / 2, cy: y + h / 2 };
  });
  const pill = M.layer(box, 0, 0);
  Object.assign(pill.style, {
    width: `${sw}px`,
    height: `${h}px`,
    border: "4px solid var(--video-accent)",
    borderRadius: "14px",
  });
  M.set(pill, { opacity: 0 });
  const select = (tl, i, t) => {
    tl.to(pill, { x: i * (sw + gap) }, t, { dur: 0.3, ease: "out-cubic" });
    segs.forEach((s, j) => {
      tl.to(s.gold, { opacity: j === i ? 1 : 0 }, t, { dur: 0.2 });
      tl.to(s.ink, { opacity: j === i ? 0 : 1 }, t, { dur: 0.2 });
    });
  };
  return { box, segs, pill, select, sw };
}

// ------------------------------------------------------------- scene: site
// The plan of the Works drawn on: the store emptying, the line sweeping round
// it, and the 41 lots it burdens filling one by one.
export function site({ t0, tl, T, W, H, scene }) {
  const k = 0.62;
  const P = plan(scene, W, H, { k, sx: 505, sy: 600, id: "m-site", eastern: false });
  const lines = [
    P.works,
    P.storeEdge,
    P.storeFill,
    P.storeLabel,
    P.fill,
    ...P.lots.map((l) => l.edge),
  ];
  M.set(P.box, { opacity: 0 });
  M.set([...lines, P.line], { opacity: 0 });
  tl.to(P.box, { opacity: 1 }, t0 + 0.05, { dur: 0.3 });
  tl.to([P.works, P.storeEdge, P.storeFill, P.storeLabel], { opacity: 1 }, t0 + 0.15, {
    dur: 0.5,
    stagger: 0.08,
  });

  // the store, 1968 to 2009, emptying as it closes
  const years = M.svg(
    "text",
    {
      x: P.X(0),
      y: P.Y(-150) + 44,
      "text-anchor": "middle",
      "font-size": 30,
      fill: "var(--video-text-2)",
      text: "1968–2009",
    },
    P.svg,
  );
  M.set(years, { opacity: 0 });
  const tClosed = T.word(1, "closed");
  tl.to(P.storeFill, { opacity: 0 }, tClosed + 0.1, { dur: 0.7, ease: "in-out-quad" });
  tl.to(years, { opacity: 1 }, T.word(1, "2009"), { dur: 0.4 });

  // the line sweeps round
  const tLine = T.word(1, "line");
  P.lineTo(0);
  tl.to(P.line, { opacity: 1 }, tLine - 0.05, { dur: 0.1 });
  const sweep = M.ease("in-out-cubic");
  tl.draw((t) => P.lineTo(sweep(M.clamp((t - tLine) / 1.3, 0, 1))));
  const r650 = M.svg(
    "text",
    {
      x: P.X(-LINE_R * Math.cos(45 * DEG)) - 18,
      y: P.Y(-LINE_R * Math.sin(45 * DEG)) + 40,
      "text-anchor": "end",
      "font-size": 32,
      fill: "var(--video-text)",
      text: "650 m",
    },
    P.svg,
  );
  M.set(r650, { opacity: 0 });
  tl.to(r650, { opacity: 1 }, tLine + 1.0, { dur: 0.4 });
  tl.to(
    P.lots.map((l) => l.edge),
    { opacity: 1 },
    tLine + 1.1,
    { dur: 0.6 },
  );

  // the overlay and its lots, below the plan
  const yText = 1130;
  const kick = text(scene, "", "Works Separation Overlay, 1984", {
    ...KICK,
    width: `${W}px`,
    textAlign: "center",
  });
  M.set(kick, { x: 0, y: yText, opacity: 0 });
  M.appear(tl, kick, tLine + 0.5, { dur: 0.5 });

  // forty-one lots fill, the count with them
  const t41 = T.word(1, "forty-one");
  const order = P.lots.map((l, i) => i).sort((p, q) => P.lots[q].a - P.lots[p].a);
  const step = 0.028;
  order.forEach((i, n) => tl.to(P.lots[i].ink, { opacity: 1 }, t41 + n * step, { dur: 0.25 }));
  const count = text(scene, "", "0", {
    width: `${W}px`,
    textAlign: "center",
    fontSize: "150px",
    fontWeight: "300",
    lineHeight: "1",
    color: "var(--video-accent)",
    fontVariantNumeric: "tabular-nums",
  });
  const what = text(scene, "", "lots under its covenant", {
    width: `${W}px`,
    textAlign: "center",
    fontSize: "40px",
    fontWeight: "400",
    color: "var(--video-text)",
  });
  M.set(count, { x: 0, y: yText + 60, opacity: 0 });
  M.set(what, { x: 0, y: yText + 230, opacity: 0 });
  M.appear(tl, count, t41 - 0.1, { dur: 0.4 });
  M.appear(tl, what, t41 + 0.3, { dur: 0.4 });
  tl.draw((t) => {
    const n = M.clamp(Math.floor((t - t41) / step) + 1, 0, 41);
    count.textContent = String(n);
  });
  return [P.box, kick, count, what];
}

// ------------------------------------------------------- scene: the console
// The centrepiece: the plan above a console of Table 1's scenarios and
// conditions. A cursor works it: R0 under D5, E3 and F2, then S1 under F2,
// and the plan and the readout answer with the paper's distances.
export function explorer({ b, t0, tl, T, W, H, scene, img, A }) {
  const k = 0.56;
  const P = plan(scene, W, H, { k, sx: 510, sy: 550, id: "m-console", store: false });
  M.set(P.box, { opacity: 0 });
  tl.to(P.box, { opacity: 1 }, t0 + 0.05, { dur: 0.45 });
  P.lots.forEach((l) => M.set(l.edge, { opacity: 0.7 }));
  const X = P.X;
  const Y = P.Y;

  // footprints: R0 round the store, S1 round the fill point, and the part of
  // S1 beyond the line
  const fpStyle =
    "fill: var(--video-accent); fill-opacity: 0.16; stroke: var(--video-accent); stroke-width: 3.5";
  const r0 = M.svg("circle", { cx: X(0), cy: Y(0), r: 0, style: fpStyle }, P.svg);
  const ghost = M.svg(
    "circle",
    {
      cx: X(0),
      cy: Y(0),
      r: 610 * k,
      style: "fill: none; stroke: var(--video-accent-2); stroke-width: 2.5; stroke-dasharray: 6 8",
    },
    P.svg,
  );
  const s1 = M.svg("circle", { cx: X(FILL_X), cy: Y(0), r: 0, style: fpStyle }, P.svg);
  const beyond = M.svg(
    "circle",
    { cx: X(FILL_X), cy: Y(0), r: 195 * k, mask: P.maskUrl, style: "fill: var(--video-accent)" },
    P.svg,
  );
  M.set([ghost, beyond], { opacity: 0 });
  // keep the store, the fill point and the line on top of the footprints
  P.svg.append(P.line, P.storeEdge, P.storeFill, P.fill, P.storeLabel);

  // the fill point's label and the 560 m between store and fill point
  const fillLabel = M.svg(
    "text",
    {
      x: X(FILL_X) - 22,
      y: Y(0) + 11,
      "text-anchor": "end",
      "font-size": 32,
      fill: "var(--video-text)",
      text: "Fill point",
    },
    P.svg,
  );
  const dimY = Y(-150) + 26;
  const dim = M.svg(
    "path",
    {
      d: `M ${X(0)} ${dimY - 12} L ${X(0)} ${dimY + 12} M ${X(0)} ${dimY} L ${X(FILL_X)} ${dimY} M ${X(FILL_X)} ${dimY - 12} L ${X(FILL_X)} ${dimY + 12}`,
      style: "fill: none; stroke: var(--video-text); stroke-width: 2.5",
    },
    P.svg,
  );
  const dimLabel = M.svg(
    "text",
    {
      x: X(FILL_X / 2),
      y: dimY + 46,
      "text-anchor": "middle",
      "font-size": 32,
      fill: "var(--video-text)",
      text: "560 m",
    },
    P.svg,
  );
  M.set([fillLabel, dimLabel], { opacity: 0 });
  M.prepDraw([dim]);

  // a scale bar
  const sb = M.svg(
    "path",
    {
      d: `M 90 895 L 90 905 L ${90 + 200 * k} 905 L ${90 + 200 * k} 895`,
      style: "fill: none; stroke: var(--video-text); stroke-width: 2.5",
    },
    P.svg,
  );
  M.svg(
    "text",
    { x: 90, y: 880, "font-size": 30, fill: "var(--video-text-2)", text: "200 m" },
    P.svg,
  );
  void sb;

  // ---- the console
  const px = 60;
  const pw = W - 120;
  const top = 935;
  const panel = M.layer(scene, px, top);
  Object.assign(panel.style, {
    width: `${pw}px`,
    height: `${1600 - top}px`,
    border: "2px solid var(--hairline)",
    borderRadius: "18px",
    background: "var(--video-ground)",
  });
  M.set(panel, { opacity: 0 });
  M.appear(tl, panel, t0 + 0.2, { dur: 0.5, y: 30 });
  const ix = 30; // inner margin, in the panel
  const iw = pw - 2 * ix;
  const lab = (s, y) => {
    const d = text(panel, "", s, KICK);
    M.set(d, { x: ix, y });
    return d;
  };
  lab("Scenario", 18);
  const scen = segmented(panel, {
    x: ix,
    y: 62,
    w: iw,
    h: 110,
    items: [
      ["R0", "1983 reference"],
      ["S1", "tank vent"],
      ["S2", "drain sump"],
    ],
  });
  const descStyle = {
    width: `${iw}px`,
    fontSize: "30px",
    fontWeight: "400",
    lineHeight: "1.25",
    color: "var(--video-text-2)",
  };
  const descR0 = text(
    panel,
    "",
    "Instantaneous loss of one 920 kg container in the store yard",
    descStyle,
  );
  const descS1 = text(
    panel,
    "",
    "Coagulant delivered into a hypochlorite tank; 38 kg of gas evolved through the tank vent over 12 min",
    descStyle,
  );
  M.set([descR0, descS1], { x: ix, y: 186, opacity: 0 });
  lab("Conditions", 276);
  const cond = segmented(panel, {
    x: ix,
    y: 320,
    w: iw,
    h: 110,
    items: [
      ["D5", "neutral"],
      ["E3", "slightly stable"],
      ["F2", "stable"],
    ],
  });
  M.set(
    cond.segs.map((s) => s.el),
    { opacity: 0.35 },
  );

  // the readout: the distance, and a bar against the 650 m line
  const rl = text(panel, "", "Distance to the 1983 “Level B” end-point", {
    fontSize: "30px",
    fontWeight: "400",
    color: "var(--video-text-2)",
    whiteSpace: "nowrap",
  });
  M.set(rl, { x: ix, y: 448 });
  const numStyle = {
    width: "320px",
    fontSize: "88px",
    fontWeight: "300",
    lineHeight: "1",
    color: "var(--video-accent)",
    fontVariantNumeric: "tabular-nums",
    whiteSpace: "nowrap",
  };
  const nums = Object.fromEntries(
    ["—", "260 m", "430 m", "610 m", "195 m"].map((s) => {
      const d = text(panel, "", s, numStyle);
      M.set(d, { x: ix, y: 515, opacity: 0 });
      return [s, d];
    }),
  );
  const bx = ix + 340;
  const bw = iw - 340 - 10;
  const by = 560;
  const mx = (m) => bx + (bw * m) / BAR_MAX;
  const track0 = M.layer(panel, bx, by);
  Object.assign(track0.style, { width: `${bw}px`, height: "26px", background: "var(--hairline)" });
  const bar = M.layer(panel, bx, by);
  Object.assign(bar.style, { width: `${bw}px`, height: "26px", background: "var(--video-accent)" });
  M.set(bar, { scaleX: 0, transformOrigin: "0 0" });
  const tick = (m, style) => {
    const d = M.layer(panel, mx(m) - 2, by - 22);
    Object.assign(d.style, { width: "0px", height: "70px", borderLeft: style });
    return d;
  };
  tick(LINE_R, "4px dashed var(--video-text)");
  const l650 = text(panel, "", "650 m line", {
    fontSize: "30px",
    color: "var(--video-text)",
    whiteSpace: "nowrap",
    textAlign: "right",
    width: "300px",
  });
  M.set(l650, { x: mx(LINE_R) - 300 + 40, y: by - 56 });
  const t612 = tick(612, "3px solid var(--video-text)");
  const l612 = text(panel, "", "612 m in the 1983 file", {
    fontSize: "30px",
    color: "var(--video-text)",
    whiteSpace: "nowrap",
    textAlign: "right",
    width: "420px",
  });
  M.set(l612, { x: mx(LINE_R) - 420 + 40, y: by + 54 });
  const t610 = tick(610, "3px dashed var(--video-accent-2)");
  const l610 = text(panel, "", "R0 under F2: 610 m", {
    fontSize: "30px",
    color: "var(--video-accent-2)",
    whiteSpace: "nowrap",
    textAlign: "right",
    width: "420px",
  });
  M.set(l610, { x: mx(LINE_R) - 420 + 40, y: by + 54 });
  M.set([t612, l612, t610, l610], { opacity: 0 });

  // ---- the speaker, while Emenike speaks
  const who = A.people["vigdis-emenike"];
  const chip = M.layer(scene, 60, 28);
  const face = img(b.speaker);
  face.classList.add("headshot");
  Object.assign(face.style, {
    position: "absolute",
    left: "0px",
    top: "0px",
    width: "96px",
    height: "96px",
    borderRadius: "50%",
  });
  chip.appendChild(face);
  text(chip, "", `Dr ${who.name}`, {
    left: "122px",
    top: "4px",
    fontSize: "38px",
    fontWeight: "400",
    whiteSpace: "nowrap",
  });
  text(chip, "", who.school, {
    left: "122px",
    top: "54px",
    fontSize: "30px",
    color: "var(--video-text-2)",
    whiteSpace: "nowrap",
  });
  M.set(chip, { opacity: 0 });
  M.appear(tl, chip, T.start(5) - 0.15, { dur: 0.45, y: 16 });
  M.vanish(tl, chip, T.end(5) + 0.35, { dur: 0.4 });

  // ---- the cursor's script
  const cur = cursorEl(scene);
  const sc = (s) => ({ x: s.cx + px + 50, y: s.cy + top - 18 });
  const start = { x: W - 120, y: 1560 };
  M.set(cur, start);
  const D = driver(tl, scene, cur, start);
  const tIn = T.word(3, "So") - 0.2;
  tl.to(cur, { opacity: 1 }, tIn, { dur: 0.25 });

  // the old store: empty
  const tNothing = T.word(3, "nothing");
  const ring = M.svg(
    "circle",
    {
      cx: X(0),
      cy: Y(0),
      r: 30,
      style: "fill: none; stroke: var(--video-accent); stroke-width: 4",
    },
    P.svg,
  );
  M.set(ring, { opacity: 0, scale: 0.5, transformOrigin: "50% 50%" });
  tl.to(ring, { opacity: 1, scale: 1 }, tNothing, { dur: 0.35, ease: "out-cubic" });
  tl.to(ring, { opacity: 0, scale: 1.6 }, tNothing + 1.1, { dur: 0.5, ease: "in-quad" });

  // R0, the 1983 reference
  const pR0 = T.word(3, "1983");
  D.move(sc(scen.segs[0]), tIn + 0.1, pR0 - tIn - 0.25);
  D.press(pR0);
  tl.to(scen.pill, { opacity: 1 }, pR0 + 0.02, { dur: 0.15 });
  scen.select(tl, 0, pR0 + 0.02);
  M.appear(tl, descR0, pR0 + 0.2, { dur: 0.4, y: 10 });

  // three conditions come live
  const tThree = T.word(3, "three");
  tl.to(
    cond.segs.map((s) => s.el),
    { opacity: 1 },
    tThree,
    { dur: 0.3, stagger: 0.14 },
  );
  D.move(sc(cond.segs[0]), T.word(3, "under"), 0.9);

  // D5, E3, F2: the press lands just before the value is said
  const pD5 = T.word(4, "reaches") - 0.05;
  const pE3 = T.word(4, "stable", 1);
  const pF2 = T.word(4, "night");
  D.press(pD5);
  D.move(
    sc(cond.segs[1]),
    T.word(4, "metres") + 0.15,
    Math.min(0.7, pE3 - T.word(4, "metres") - 0.3),
  );
  D.press(pE3);
  D.move(
    sc(cond.segs[2]),
    T.word(4, "thirty") + 0.25,
    Math.min(0.7, pF2 - T.word(4, "thirty") - 0.45),
  );
  D.press(pF2);
  tl.to(cond.pill, { opacity: 1 }, pD5 + 0.02, { dur: 0.15 });
  cond.select(tl, 0, pD5 + 0.02);
  cond.select(tl, 1, pE3 + 0.02);
  cond.select(tl, 2, pF2 + 0.02);

  // S1: the scenario changes, the conditions clear, R0 becomes a ghost
  const pS1 = T.word(5, "coagulant");
  D.move(sc(scen.segs[1]), T.word(5, "Its"), Math.min(0.9, pS1 - T.word(5, "Its") - 0.3));
  D.press(pS1);
  scen.select(tl, 1, pS1 + 0.02);
  tl.to(descR0, { opacity: 0 }, pS1, { dur: 0.2 });
  tl.to(descS1, { opacity: 1 }, pS1 + 0.2, { dur: 0.35 });
  tl.to(cond.pill, { opacity: 0 }, pS1 + 0.02, { dur: 0.2 });
  cond.segs.forEach((s) => {
    tl.to(s.gold, { opacity: 0 }, pS1 + 0.02, { dur: 0.2 });
    tl.to(s.ink, { opacity: 1 }, pS1 + 0.02, { dur: 0.2 });
  });
  tl.to(r0, { opacity: 0 }, pS1 + 0.05, { dur: 0.4 });
  tl.to(ghost, { opacity: 0.55 }, pS1 + 0.05, { dur: 0.4 });
  tl.to([t612, l612], { opacity: 0 }, pS1, { dur: 0.3 });

  // the fill point, 560 m east
  const tFill = T.word(5, "fill");
  const ringF = M.svg(
    "circle",
    {
      cx: X(FILL_X),
      cy: Y(0),
      r: 26,
      style: "fill: none; stroke: var(--video-accent); stroke-width: 4",
    },
    P.svg,
  );
  M.set(ringF, { opacity: 0, scale: 0.5, transformOrigin: "50% 50%" });
  tl.to(ringF, { opacity: 1, scale: 1 }, tFill, { dur: 0.35, ease: "out-cubic" });
  tl.to(ringF, { opacity: 0, scale: 1.6 }, tFill + 1.2, { dur: 0.5, ease: "in-quad" });
  tl.to(fillLabel, { opacity: 1 }, tFill + 0.1, { dur: 0.4 });
  tl.to(dim, { strokeDashoffset: 0 }, T.word(5, "five"), { dur: 0.9, ease: "in-out-cubic" });
  tl.to(dimLabel, { opacity: 1 }, T.word(5, "metres"), { dur: 0.4 });

  // F2 again: S1 reaches 195 m
  const pF2b = T.word(6, "night");
  D.move(sc(cond.segs[2]), T.word(6, "On"), Math.min(0.8, pF2b - T.word(6, "On") - 0.25));
  D.press(pF2b);
  tl.to(cond.pill, { opacity: 1 }, pF2b + 0.02, { dur: 0.15 });
  cond.select(tl, 2, pF2b + 0.02);

  // the plan and the readout answer each press
  const go = (p) => p + 0.1;
  const rR0 = track(
    [
      [0, 0],
      [go(pD5), 260],
      [go(pE3), 430],
      [go(pF2), 610],
    ],
    0.7,
  );
  const rS1 = track(
    [
      [0, 0],
      [go(pF2b), 195],
    ],
    0.8,
  );
  tl.draw((t) => {
    r0.setAttribute("r", (rR0(t) * k).toFixed(2));
    s1.setAttribute("r", (rS1(t) * k).toFixed(2));
  });
  const states = [
    [go(pD5), "260 m", 260],
    [go(pE3), "430 m", 430],
    [go(pF2), "610 m", 610],
    [go(pS1), "—", 0],
    [go(pF2b), "195 m", 195],
  ];
  states.forEach(([t, s, m], i) => {
    const d = nums[s];
    tl.fromTo(d, { opacity: 0, y: 535 }, { opacity: 1, y: 515 }, t, {
      dur: 0.3,
      ease: "out-cubic",
      immediate: false,
    });
    if (states[i + 1])
      tl.to(d, { opacity: 0, y: 500 }, states[i + 1][0] - 0.12, { dur: 0.15, ease: "in-quad" });
    tl.to(bar, { scaleX: m / BAR_MAX }, t, { dur: 0.6, ease: "out-cubic" });
  });

  // against the file's own 612 m
  tl.to([t612, l612], { opacity: 1 }, T.word(4, "six", 2), { dur: 0.4 });

  // a third of the old radius: the ghost lights, on the plan and the bar
  const tThird = T.word(6, "third");
  tl.to(ghost, { opacity: 1 }, tThird - 0.1, { dur: 0.35 });
  tl.to([t610, l610], { opacity: 1 }, tThird - 0.1, { dur: 0.35 });

  // at the other end of the site: the part beyond the line
  tl.to(beyond, { opacity: 0.6 }, T.word(6, "at"), { dur: 0.5 });
  tl.to(cur, { opacity: 0 }, T.word(6, "at") - 0.2, { dur: 0.3 });

  return [P.box, panel, cur, chip, ...D.rings];
}

// ------------------------------------------------------------ scene: lots
// The same plan, the console gone and Table 2 in its place: the burdened lots
// fill, the 38 the present footprint misses light, then the four it reaches.
export function lots({ t0, t1, tl, T, W, H, scene }) {
  const k = 0.56;
  const P = plan(scene, W, H, { k, sx: 510, sy: 550, id: "m-lots", store: false });
  P.lots.forEach((l) => M.set(l.edge, { opacity: 0.7 }));
  const X = P.X;
  const Y = P.Y;
  const fpStyle =
    "fill: var(--video-accent); fill-opacity: 0.16; stroke: var(--video-accent); stroke-width: 3.5";
  M.svg("circle", { cx: X(FILL_X), cy: Y(0), r: 195 * k, style: fpStyle }, P.svg);
  M.svg(
    "circle",
    {
      cx: X(FILL_X),
      cy: Y(0),
      r: 195 * k,
      mask: P.maskUrl,
      style: "fill: var(--video-accent); opacity: 0.3",
    },
    P.svg,
  );
  P.svg.append(P.line, P.storeEdge, P.storeFill, P.fill, P.storeLabel);
  M.svg(
    "text",
    {
      x: X(FILL_X) - 22,
      y: Y(0) + 11,
      "text-anchor": "end",
      "font-size": 32,
      fill: "var(--video-text)",
      text: "Fill point",
    },
    P.svg,
  );
  // in under the console's fade, so the plan holds through the cut
  P.box.setAttribute("data-layout-allow-overlap", "");
  M.set(P.box, { opacity: 0 });
  tl.to(P.box, { opacity: 1 }, t0 - 0.55, { dur: 0.2 });

  // Table 2
  const x0 = 90;
  const y0 = 1000;
  const cols = [x0, x0 + 560, x0 + 760];
  const cell = (s, x, y, style = {}) => {
    const d = text(scene, "", s, {
      fontSize: "44px",
      fontWeight: "400",
      whiteSpace: "nowrap",
      ...style,
    });
    M.set(d, { x, y, opacity: 0 });
    return d;
  };
  const head = [
    cell("Lots", cols[0], y0, KICK),
    cell("Total", cols[1], y0, KICK),
    cell("In S1", cols[2], y0, KICK),
  ];
  const rule = M.layer(scene, x0, y0 + 56);
  Object.assign(rule.style, {
    width: `${W - 2 * x0}px`,
    height: "0px",
    borderTop: "2px solid var(--rule)",
  });
  M.set(rule, { opacity: 0 });
  const r1 = y0 + 96;
  const r2 = y0 + 196;
  const num = {
    fontSize: "64px",
    fontWeight: "300",
    lineHeight: "1",
    fontVariantNumeric: "tabular-nums",
  };
  const b0 = cell("Burdened (1986)", cols[0], r1 + 6);
  const b41 = cell("41", cols[1], r1, num);
  const b3 = cell("3", cols[2], r1, num);
  const u0 = cell("Unburdened", cols[0], r2 + 6);
  const u27 = cell("27", cols[1], r2, num);
  const u4 = cell("4", cols[2], r2, { ...num, color: "var(--video-accent)" });
  const note = text(
    scene,
    "",
    "All four unburdened lots inside the S1 footprint under F2 belong to the 1998 eastern subdivision.",
    { width: `${W - 2 * x0}px`, fontSize: "30px", lineHeight: "1.3", color: "var(--video-text-2)" },
  );
  M.set(note, { x: x0, y: r2 + 130, opacity: 0 });

  M.appear(tl, [...head, rule, b0, u0], t0 + 0.15, { dur: 0.45, y: 16, stagger: 0.05 });

  // the forty-one fill
  const t41 = T.word(7, "forty-one");
  const order = P.lots.map((_, i) => i).sort((p, q) => P.lots[q].a - P.lots[p].a);
  order.forEach((i, n) => tl.to(P.lots[i].ink, { opacity: 1 }, t41 + n * 0.022, { dur: 0.25 }));
  M.appear(tl, b41, t41, { dur: 0.4, y: 12 });

  // thirty-eight outside every footprint light; three inside it stay ink
  const t38 = T.word(7, "thirty-eight");
  const out = P.lots.filter((l) => !l.reached);
  out.forEach((l, n) => tl.to(l.gold, { opacity: 1 }, t38 + n * 0.02, { dur: 0.3 }));
  M.appear(tl, b3, t38 + 0.4, { dur: 0.4, y: 12 });

  // four lots the line never touched
  const t4 = T.word(7, "Four");
  tl.to(
    out.map((l) => l.gold),
    { opacity: 0 },
    t4 - 0.1,
    { dur: 0.4 },
  );
  M.appear(tl, u27, t4 - 0.1, { dur: 0.4, y: 12 });
  P.east.forEach((e) => tl.to(e.edge, { opacity: 1 }, t4 - 0.3, { dur: 0.2 }));
  P.east
    .filter((e) => e.reached)
    .forEach((e, n) => tl.to(e.gold, { opacity: 1 }, t4 + n * 0.12, { dur: 0.3 }));
  M.appear(tl, u4, t4 + 0.1, { dur: 0.4, y: 12 });
  M.appear(tl, note, Math.min(t4 + 1.2, t1 - 1.2), { dur: 0.5, y: 12 });

  return [P.box, ...head, rule, b0, b41, b3, u0, u27, u4, note];
}
