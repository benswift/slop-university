// Dollars per Living Tree, explained: the poster's finding as an isotype
// chart, one street-tree pictogram for every five trees in a hundred planted.
//
// key     386 small trees stamp into a field under the poster's study design;
//         one of them grows into the chart's key (each symbol: 5 trees in
//         every 100 planted; solid for alive after two summers, hollow for
//         lost), which then settles into a band at the top
// rows    the centrepiece: 24 verge segments pair off and become the two
//         ruled rows; twenty symbols stamp onto each, the bagged row with a
//         bag at every foot; a 24-month bar runs and the lost trees go hollow
//         from the right (14 and 9 left, 71.4% and 46.9% beside the rows);
//         the five symbols by which the bagged row outruns the unbagged one
//         turn gold one at a time and are counted out below, at $318 per
//         additional tree alive; then the canopy target's count sweeps both
//         rows and every symbol, hollow or gold, becomes one plain planting
// plate   one symbol from each row grows into a plate of the tree itself: the
//         one that lived, in leaf with its watering bag, and the one that
//         died, bare; each takes the same stamp
// price   the plates move up and the poster's chart draws under them: cost
//         per tree planted ($41 to $36) and per tree alive ($88 to $149)
//
// Every number on screen is the poster's. The symbol counts are its 71.4% and
// 46.9% rounded as the key says (to the nearest five in a hundred); the exact
// figures sit beside each row. The chart's end values are the poster's and
// the quarters between are read from its figure. The order in which symbols
// are lost along the 24-month bar, the leaves and the two full-size trees are
// illustrative.

import * as M from "./kit/motion/motion.js";
import * as C from "./kit/motion/canvas.js";
import { text } from "./kit/beats.js";

// ---- inks, resolved from the tokens so colours can tween ----
const tok = (S, name) => getComputedStyle(S.root).getPropertyValue(name).trim();
let K = null;
const inks = (S) =>
  (K ??= {
    ink: tok(S, "--video-text"),
    ink2: tok(S, "--video-text-2"),
    gold: tok(S, "--video-accent"),
    gold2: tok(S, "--video-accent-2"),
    ground: tok(S, "--video-ground"),
    rule: tok(S, "--rule"),
    muted: tok(S, "--muted"),
    hair: tok(S, "--hairline"),
  });

const D = {}; // what carries from scene to scene

// ---- the chart's geometry ----
const SW = 44; // a symbol's box
const SH = 170;
const PITCH = 48;
const X0 = 60;
const N = 20; // symbols to a row: 100 planted
const ALIVE = [14, 9]; // 71.4% and 46.9%, to the nearest five in a hundred
const ROWS = [
  { labelY: 286, base: 530 },
  { labelY: 676, base: 920 },
];
const KEY = { bx: 84, by: 198, s: 0.82 }; // the key's symbol, in the band
const BIG = { bx: 200, by: 1060, s: 4.0 }; // and as the key is first shown

// ---- small builders ----
const sv = (tag, attrs, parent, style = {}) => {
  const e = M.svg(tag, attrs, parent);
  Object.assign(e.style, style);
  return e;
};
const svgLayer = (parent, W, H) => {
  const root = M.layer(parent, 0, 0);
  const s = M.svg("svg", { width: W, height: H, viewBox: `0 0 ${W} ${H}` }, root);
  Object.assign(s.style, { position: "absolute", left: "0", top: "0", overflow: "visible" });
  return { root, s };
};
const type = (
  parent,
  s,
  x,
  y,
  w,
  { size = 36, weight = 400, align = "left", color, nowrap = true, ...rest } = {},
) => {
  const d = text(parent, "", s, {
    width: `${w}px`,
    fontSize: `${size}px`,
    fontWeight: String(weight),
    textAlign: align,
    color: color ?? K.ink,
    lineHeight: "1.2",
    whiteSpace: nowrap ? "nowrap" : "normal",
    ...rest,
  });
  M.set(d, { x, y, opacity: 0 });
  return d;
};
const kicker = (parent, s, x, y, w, opts = {}) =>
  type(parent, s, x, y, w, {
    size: 30,
    weight: 600,
    color: K.gold2,
    letterSpacing: "0.08em",
    textTransform: "uppercase",
    ...opts,
  });
const fadeIn = (tl, els, at, dur = 0.45, stagger = 0) =>
  tl.to(els, { opacity: 1 }, at, { dur, ease: "out-cubic", stagger });
const fadeOut = (tl, els, at, dur = 0.4) =>
  tl.to(els, { opacity: 0 }, at, { dur, ease: "in-cubic" });
const draw = (tl, paths, at, dur = 0.6, stagger = 0) => {
  M.prepDraw(paths);
  return M.drawOn(tl, paths, at, dur, stagger);
};

// The pictogram: a newly planted street tree, staked and tied, drawn in the
// element's `color` so a symbol turns gold by tweening one property. `bag`
// adds the watering bag at its foot. Hidden, anchored bottom-centre.
function sym(parent, bx, by, { bag = false, scale = 1, crownStroke = 2.5 } = {}) {
  const el = M.layer(parent, 0, 0);
  Object.assign(el.style, { width: `${SW}px`, height: `${SH}px` });
  const s = M.svg("svg", { width: SW, height: SH, viewBox: `0 0 ${SW} ${SH}` }, el);
  Object.assign(s.style, { position: "absolute", left: "0", top: "0", overflow: "visible" });
  const line = (x1, y1, x2, y2, w) =>
    sv("line", { x1, y1, x2, y2 }, s, {
      stroke: "currentColor",
      strokeWidth: w,
      strokeLinecap: "round",
    });
  line(9, 167, 9, 124, 2.5); // the stake
  line(9, 133, 23, 128, 2); // and its tie
  line(23, 167, 23, 95, 5); // the trunk
  const crown = sv(
    "path",
    {
      d: "M23,98 C31,98 38,93 38,85 C43,81 44,71 39,66 C44,60 43,49 38,45 C41,38 38,28 33,25 C33,14 28,5 23,5 C18,5 13,14 13,25 C8,28 5,38 8,45 C3,49 2,60 7,66 C2,71 3,81 8,85 C8,93 15,98 23,98 Z",
    },
    s,
    {
      fill: "currentColor",
      stroke: "currentColor",
      strokeWidth: crownStroke,
      strokeLinejoin: "round",
    },
  );
  M.set(crown, { fillOpacity: 1 });
  if (bag)
    sv("path", { d: "M23,169 L40,169 L37,138 Q30,133 23,138 Z" }, s, {
      fill: "currentColor",
      stroke: "currentColor",
      strokeWidth: 1.5,
      strokeLinejoin: "round",
    });
  M.set(el, {
    x: bx - SW / 2,
    y: by - SH,
    transformOrigin: "50% 100%",
    scale,
    opacity: 0,
    color: K.ink,
  });
  return { el, crown };
}
const symTo = (bx, by, s) => ({ x: bx - SW / 2, y: by - SH, scale: s });
const hollow = (tl, s, at, dur = 0.3) => tl.to(s.crown, { fillOpacity: 0 }, at, { dur });

// a speaker's chip along the foot of the scene: headshot, name and title
function speakerChip(scene, id, A, img, H) {
  const who = A.people[id] ?? { name: id, title: "" };
  const chip = M.layer(scene, 60, H - 178);
  const face = img({ headshot: id });
  face.classList.add("headshot");
  Object.assign(face.style, {
    position: "absolute",
    left: "0px",
    top: "0px",
    width: "148px",
    height: "148px",
  });
  chip.appendChild(face);
  const name = type(chip, who.name, 180, 6, 780, { size: 46, weight: 300 });
  const title = type(chip, who.title, 180, 70, 780, {
    size: 30,
    color: K.ink2,
    nowrap: false,
    lineHeight: "1.25",
  });
  M.set([name, title], { opacity: 1 });
  M.set(chip, { opacity: 0 });
  return chip;
}

// ================================================================ key
export function key({ b, t0, t1, tl, S, W, H, scene, cue }) {
  inks(S);
  const c = Object.fromEntries(Object.entries(b.cues).map(([k, v]) => [k, cue(v)]));
  const total = parseInt(b.design[0], 10);

  // ---- the study, in the poster's words ----
  const head = type(scene, b.design[0], 60, 64, W - 120, { size: 96, weight: 300 });
  const d2 = type(scene, b.design[1], 60, 190, W - 120, { size: 40, color: K.ink2 });
  const d3 = type(scene, b.design[2], 60, 244, W - 120, { size: 40, color: K.ink2 });
  const tA = t0 + 0.4; // the hero's backdrop has cleared
  const tB = c.count + 1.25; // "... eighty-six"
  fadeIn(tl, head, tA, 0.4);
  fadeIn(tl, d2, tB + 0.5);
  fadeIn(tl, d3, tB + 1.3);
  const rest = b.design[0].replace(/^\d+/, "");

  // ---- one small tree for each of the 386, stamped row by row ----
  const FY = 346;
  const FP = 60;
  const marks = Array.from({ length: total }, (_, i) => ({
    x: X0 + (i % N) * PITCH + PITCH / 2,
    y: FY + Math.floor(i / N) * FP + 54,
    at: tA + ((tB - tA) * i) / total,
    out: c.chart + 0.5 * M.hash(i * 7 + 3),
  }));
  const pick = 11 * N + 2; // the one that becomes the key
  const arrived = (t) => marks.filter((m) => t >= m.at).length;
  tl.draw((t) => {
    head.textContent = `${Math.min(total, arrived(t))}${rest}`;
  });
  const field = C.canvas(
    tl,
    scene,
    (ctx, t) => {
      if (t < tA - 0.1 || t > c.chart + 1.2) return;
      ctx.fillStyle = K.ink;
      ctx.strokeStyle = K.ink;
      ctx.lineCap = "round";
      marks.forEach((m, i) => {
        const p = M.clamp((t - m.at) / 0.16, 0, 1);
        if (p <= 0) return;
        const q = i === pick ? (t >= c.chart ? 1 : 0) : M.clamp((t - m.out) / 0.35, 0, 1);
        if (q >= 1) return;
        const s = 1.3 - 0.3 * p;
        ctx.save();
        ctx.globalAlpha = p * (1 - q);
        ctx.translate(m.x, m.y);
        ctx.scale(s, s);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -20);
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(0, -34, 8, 17, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
    },
    { x: 0, y: 0, w: W, h: H },
  );

  // ---- the key: that one tree, grown ----
  const m = marks[pick];
  const big = sym(scene, m.x, m.y, { scale: 0.3 });
  tl.set(big.el, { opacity: 1 }, c.chart);
  tl.to(big.el, symTo(BIG.bx, BIG.by, BIG.s), c.chart + 0.1, { dur: 0.95, ease: "in-out-cubic" });
  const kx = 350;
  const k1 = kicker(scene, "Each symbol", kx, 560, 640, { size: 40 });
  const k2 = type(scene, "5 trees", kx - 8, 614, 700, { size: 180, weight: 300, lineHeight: "1" });
  const k3 = type(scene, "in every 100 planted", kx, 822, 660, { size: 60, weight: 300 });
  fadeIn(tl, k1, c.symbol - 0.1);
  M.appear(tl, k2, c.five, { dur: 0.5, y: 18 });
  M.appear(tl, k3, c.hundred, { dur: 0.5, y: 18 });

  // ---- its two states ----
  const { root: ruleRoot, s: ruleSvg } = svgLayer(scene, W, H);
  const rule = sv("line", { x1: 60, y1: 1132, x2: W - 60, y2: 1132 }, ruleSvg, {
    stroke: K.hair,
    strokeWidth: 2,
  });
  const tV = cue([b.line, "planted"]) + 0.1;
  draw(tl, [rule], tV - 0.3, 0.6);
  const alive = sym(scene, 150, 1506, { scale: 1.9 });
  const lost = sym(scene, 640, 1506, { scale: 1.9 });
  M.set(lost.crown, { fillOpacity: 0 });
  const aL = type(scene, "alive after\ntwo summers", 232, 1306, 330, {
    size: 46,
    weight: 300,
    nowrap: false,
    whiteSpace: "pre-line",
  });
  const lL = type(scene, "lost", 722, 1334, 300, { size: 46, weight: 300 });
  M.appear(tl, [alive.el, aL], tV, { dur: 0.45, y: 14, stagger: 0 });
  M.appear(tl, [lost.el, lL], tV + 0.55, { dur: 0.45, y: 14, stagger: 0 });

  // the study's lines clear first: the key's band lands where they stood
  fadeOut(tl, [head, d2, d3], t1 - 0.4, 0.35);
  // the key's symbol settles into the band the next scene builds around it
  tl.to(big.el, symTo(KEY.bx, KEY.by, KEY.s), t1, { dur: 0.7, ease: "in-out-cubic" });
  D.keySym = big;
  return [head, d2, d3, field.el, k1, k2, k3, ruleRoot, alive.el, lost.el, aL, lL];
}

// ================================================================ rows
export function rows({ b, t0, t1, tl, S, A, W, H, scene, img, cue }) {
  inks(S);
  const c = Object.fromEntries(Object.entries(b.cues).map(([k, v]) => [k, cue(v)]));
  const els = [];
  const keep = (...x) => (els.push(...x.flat()), x.length === 1 ? x[0] : x);

  // ---- the key, as a band along the top ----
  const band = M.layer(scene, 0, 0);
  M.set(band, { opacity: 0 });
  const bk = kicker(band, "Each symbol", 126, 62, 400);
  const b1 = type(band, "5 trees in every", 126, 102, 420, { size: 42, weight: 300 });
  const b2 = type(band, "100 planted", 126, 152, 420, { size: 42, weight: 300 });
  const ka = sym(band, 572, 124, { scale: 0.5, crownStroke: 4 });
  const kl = sym(band, 572, 216, { scale: 0.5, crownStroke: 5 });
  M.set(kl.crown, { fillOpacity: 0 });
  const kaL = type(band, "alive after two summers", 604, 70, 420, { size: 32 });
  const klL = type(band, "lost", 604, 162, 420, { size: 32 });
  M.set([bk, b1, b2, ka.el, kl.el, kaL, klL], { opacity: 1 });
  fadeIn(tl, band, t0 - 0.4, 0.5); // as the key clears, so the frame is never empty
  const { root: lines, s } = svgLayer(scene, W, H);
  const bandRule = sv("line", { x1: 60, y1: 238, x2: W - 60, y2: 238 }, s, {
    stroke: K.hair,
    strokeWidth: 2,
  });
  draw(tl, [bandRule], t0 - 0.3, 0.7);
  keep(band, lines, D.keySym.el);

  // ---- speakers, along the foot ----
  const speakers = Object.entries(b.speakers).map(([line, id]) => ({
    line: Number(line),
    chip: speakerChip(scene, id, A, img, H),
  }));
  const chipOf = (line) => speakers.find((x) => x.line === line).chip;
  M.appear(tl, chipOf(2), t0 + 0.1, { dur: 0.5, y: 14 });
  fadeOut(tl, chipOf(2), c.summers - 0.5);
  M.appear(tl, chipOf(4), c.gap - 0.45, { dur: 0.5, y: 14 });
  fadeOut(tl, chipOf(4), c.target - 1.3);
  M.appear(tl, chipOf(5), c.target - 0.9, { dur: 0.5, y: 14 });
  keep(chipOf(2), chipOf(4));
  D.chip = chipOf(5); // she is still speaking when the next scene opens

  // ---- 24 verge segments, matched in pairs, become the two rows ----
  const segW = (N * PITCH) / 12;
  const pairsL = keep(type(scene, "24 verge segments · matched pairs", 60, 1210, W - 120, { size: 50, weight: 300 }));
  fadeIn(tl, pairsL, c.pairs - 0.1);
  const segs = [0, 1].map((r) =>
    Array.from({ length: 12 }, (_, k) => {
      const d = M.layer(scene, 0, 0);
      Object.assign(d.style, { width: `${segW - 6}px`, height: "6px", background: K.rule });
      M.set(d, { x: X0 + k * segW + 3, y: 1080 + r * 70, opacity: 0 });
      tl.to(d, { opacity: 1 }, c.pairs + 0.1 + k * 0.09 + r * 0.05, { dur: 0.2 });
      tl.to(d, { y: ROWS[r].base + 3 }, [c.bagged, c.unbagged][r] - 0.15 + k * 0.025, {
        dur: 0.7,
        ease: "in-out-cubic",
      });
      return d;
    }),
  );
  const ties = Array.from({ length: 12 }, (_, k) =>
    sv(
      "line",
      { x1: X0 + (k + 0.5) * segW, y1: 1094, x2: X0 + (k + 0.5) * segW, y2: 1142 },
      s,
      { stroke: K.gold, strokeWidth: 4, strokeLinecap: "round", opacity: 0 },
    ),
  );
  tl.to(ties, { opacity: 1 }, c.pairs + 0.5, { dur: 0.25, stagger: 0.09 });
  fadeOut(tl, ties, c.bagged - 0.25, 0.25);
  fadeOut(tl, pairsL, c.unbagged - 0.2);
  keep(segs);

  // ---- the rows: label, twenty symbols, the exact figure ----
  const names = ["Bagged rounds", "Unbagged"];
  const exact = ["71.4% survive to establishment", "46.9% survive to establishment"];
  const rowT = [c.bagged, c.unbagged];
  const stampGap = [0.085, 0.062];
  const row = ROWS.map((R, r) => {
    const label = keep(type(scene, names[r], X0, R.labelY, 400, { size: 42, weight: 400 }));
    fadeIn(tl, label, t0 - 0.1 + r * 0.25);
    const ghost = sv("line", { x1: X0, y1: R.base + 6, x2: X0 + N * PITCH, y2: R.base + 6 }, s, {
      stroke: K.hair,
      strokeWidth: 2,
    });
    draw(tl, [ghost], t0 - 0.1 + r * 0.25, 0.8);
    const fig = keep(
      type(scene, exact[r], X0, R.labelY + 5, N * PITCH, { size: 36, align: "right" }),
    );
    const syms = Array.from({ length: N }, (_, i) => {
      const y = sym(scene, X0 + i * PITCH + PITCH / 2, R.base, { bag: r === 0 });
      tl.fromTo(
        y.el,
        { opacity: 0, scale: 1.25 },
        { opacity: 1, scale: 1 },
        rowT[r] + 0.45 + i * stampGap[r],
        { dur: 0.14, ease: "out-quad" },
      );
      keep(y.el);
      return y;
    });
    return { label, fig, syms };
  });

  // ---- 24 months: the lost trees go hollow, from the right ----
  const tM0 = c.summers - 0.35;
  const tM1 = tM0 + 2.3;
  const bar = M.layer(scene, 0, 0);
  M.set(bar, { opacity: 0 });
  const barL = type(bar, "24 months spanning two summers", 60, 1030, W - 120, { size: 50, weight: 300 });
  const { s: bs } = svgLayer(bar, W, H);
  const by = 1296;
  sv("line", { x1: X0, y1: by, x2: W - 60, y2: by }, bs, { stroke: K.rule, strokeWidth: 2 });
  for (const x of [X0, W - 60])
    sv("line", { x1: x, y1: by - 14, x2: x, y2: by + 14 }, bs, { stroke: K.rule, strokeWidth: 2 });
  const b0 = type(bar, "planted", 60, by + 28, 300, { size: 36, color: K.ink2 });
  const b24 = type(bar, "24 months", W - 360, by + 28, 300, {
    size: 36,
    color: K.ink2,
    align: "right",
  });
  M.set([barL, b0, b24], { opacity: 1 });
  const run = M.layer(bar, X0, by - 4);
  Object.assign(run.style, { width: `${N * PITCH}px`, height: "8px", background: K.gold });
  M.set(run, { scaleX: 0, transformOrigin: "0 50%" });
  const dot = M.layer(bar, X0 - 14, by - 14);
  Object.assign(dot.style, {
    width: "28px",
    height: "28px",
    borderRadius: "50%",
    background: K.gold,
  });
  const suns = [0.25, 0.75].map((f) => {
    const g = M.layer(bar, X0 + f * N * PITCH - 48, by - 136);
    Object.assign(g.style, { width: "96px", height: "96px" });
    const gs = M.svg("svg", { width: 96, height: 96, viewBox: "0 0 60 60" }, g);
    sv("circle", { cx: 30, cy: 30, r: 11 }, gs, { fill: "currentColor" });
    for (let a = 0; a < 8; a++) {
      const ca = Math.cos((a * Math.PI) / 4);
      const sa = Math.sin((a * Math.PI) / 4);
      sv("line", { x1: 30 + 17 * ca, y1: 30 + 17 * sa, x2: 30 + 26 * ca, y2: 30 + 26 * sa }, gs, {
        stroke: "currentColor",
        strokeWidth: 3.5,
        strokeLinecap: "round",
      });
    }
    M.set(g, { color: K.muted });
    tl.to(g, { color: K.gold }, tM0 + (tM1 - tM0) * (f - 0.08), { dur: 0.3 });
    return g;
  });
  void suns;
  fadeIn(tl, bar, c.unbagged + 0.9, 0.5);
  tl.to(run, { scaleX: 1 }, tM0, { dur: tM1 - tM0, ease: "in-out-quad" });
  tl.to(dot, { x: X0 - 14 + N * PITCH }, tM0, { dur: tM1 - tM0, ease: "in-out-quad" });
  fadeOut(tl, bar, c.gap - 0.4);
  keep(bar);
  row.forEach(({ syms, fig }, r) => {
    const lost = N - ALIVE[r];
    for (let k = 0; k < lost; k++) {
      const at = tM0 + (tM1 - tM0) * (0.14 + (0.8 * (k + 0.5 * r)) / lost);
      hollow(tl, syms[N - 1 - k], at, 0.35);
    }
    void fig;
  });
  fadeIn(tl, row[0].fig, tM1 + 0.05);
  fadeIn(tl, row[1].fig, c.without + 0.94);
  // each row's living trees are counted along as its figure is said
  const ripple = (r, at) =>
    row[r].syms
      .slice(0, ALIVE[r])
      .forEach((y, i) => tl.to(y.el, { y: "-=12" }, at + i * 0.07, { dur: 0.13, yoyo: true }));
  ripple(0, cue([3, "hundred"]));
  ripple(1, c.without + 0.1);

  // ---- the gap, counted out in gold ----
  const gx = X0 + ALIVE[1] * PITCH;
  // (broken where it would cross the lower row's figure)
  const guide = [
    [ROWS[1].base + 12, ROWS[1].base - SH - 14],
    [ROWS[1].labelY - 12, ROWS[0].base - SH - 16],
  ].map(([y1, y2]) =>
    sv("line", { x1: gx, y1, x2: gx, y2 }, s, {
      stroke: K.muted,
      strokeWidth: 2.5,
      strokeLinecap: "round",
    }),
  );
  draw(tl, guide, c.gap, 0.45, 0.4);
  const tray = M.layer(scene, 0, 0);
  const { s: ts } = svgLayer(tray, W, H);
  const trayY = 1336;
  const trayRule = sv("line", { x1: X0, y1: trayY + 3, x2: X0 + 480, y2: trayY + 3 }, ts, {
    stroke: K.rule,
    strokeWidth: 6,
  });
  draw(tl, [trayRule], c.gap + 0.2, 0.6);
  const extra = ALIVE[0] - ALIVE[1];
  const tC = c.count - 0.3;
  const beat = 0.8;
  for (let k = 0; k < extra; k++) {
    const at = tC + k * beat;
    const src = row[0].syms[ALIVE[1] + k];
    tl.to(src.el, { color: K.gold }, at, { dur: 0.25 });
    tl.to(src.el, { scale: 1.16 }, at, { dur: 0.18, yoyo: true });
    const copy = sym(tray, X0 + (ALIVE[1] + k) * PITCH + PITCH / 2, ROWS[0].base, { bag: true });
    M.set(copy.el, { color: K.gold });
    tl.set(copy.el, { opacity: 1 }, at + 0.2);
    tl.to(copy.el, symTo(X0 + 48 + k * 96, trayY, 1.8), at + 0.2, {
      dur: 0.6,
      ease: "in-out-cubic",
    });
  }
  const tDone = tC + (extra - 1) * beat + 0.9;
  const trayL = type(tray, "additional trees alive", X0, trayY + 22, 500, {
    size: 36,
    color: K.gold2,
  });
  fadeIn(tl, trayL, tDone);
  const price = type(tray, "$0", 572, 1040, 448, {
    size: 172,
    weight: 300,
    color: K.gold,
    lineHeight: "1",
    align: "right",
    fontVariantNumeric: "tabular-nums",
  });
  const priceL = type(tray, "per additional\ntree alive", 572, 1228, 448, {
    size: 42,
    weight: 300,
    align: "right",
    nowrap: false,
    whiteSpace: "pre-line",
  });
  const e = M.ease("out-cubic");
  tl.draw((t) => {
    const p = M.clamp((t - c.dollars) / 1.1, 0, 1);
    price.textContent = `$${Math.round(318 * e(p))}`;
  });
  M.appear(tl, price, c.dollars, { dur: 0.45, y: 16 });
  fadeIn(tl, priceL, c.dollars + 0.5);
  fadeOut(tl, [tray, ...guide], c.target - 1.2, 0.45);
  keep(tray);

  // ---- the canopy target's count: every symbol is one planting ----
  const tk = kicker(scene, "Canopy target", X0, 1050, 700, { size: 36 });
  const tsay = type(scene, "", X0, 1110, W - 120, { size: 96, weight: 300, lineHeight: "1.1" });
  tsay.append("books ");
  M.el("span", { class: "gold", text: "only plantings" }, tsay);
  fadeIn(tl, tk, c.target - 0.35);
  M.appear(tl, tsay, c.target - 0.15, { dur: 0.5, y: 18 });
  keep(tk, tsay);
  const sweepDur = 1.7;
  const wand = M.layer(scene, X0, ROWS[0].base - SH - 20);
  Object.assign(wand.style, {
    width: "4px",
    height: `${ROWS[1].base - ROWS[0].base + SH + 60}px`,
    background: K.gold,
  });
  M.set(wand, { opacity: 0 });
  tl.set(wand, { opacity: 1 }, c.sweep);
  tl.to(wand, { x: X0 + N * PITCH }, c.sweep, { dur: sweepDur, ease: "linear" });
  fadeOut(tl, wand, c.sweep + sweepDur, 0.3);
  keep(wand);
  row.forEach(({ syms, fig }, r) => {
    syms.forEach((y, i) => {
      const at = c.sweep + (sweepDur * (i + 0.5)) / N;
      tl.to(y.el, { color: K.ink }, at, { dur: 0.15 });
      tl.to(y.crown, { fillOpacity: 1 }, at, { dur: 0.15 });
      const x = X0 + i * PITCH + PITCH / 2;
      const tick = sv(
        "path",
        { d: `M${x - 9},${ROWS[r].base + 30} l7,8 l12,-17` },
        s,
        {
          fill: "none",
          stroke: K.rule,
          strokeWidth: 4,
          strokeLinecap: "round",
          strokeLinejoin: "round",
          opacity: 0,
        },
      );
      tl.to(tick, { opacity: 1 }, at, { dur: 0.12 });
    });
    tl.to(fig, { opacity: 0.25 }, c.sweep + sweepDur * 0.6, { dur: 0.5 });
  });

  D.rowsEnd = t1;
  return els;
}

// ================================================================ plate
// A young street tree, staked on its verge: trunk, limbs and leaves from a
// seeded generator, every point absolute so a leaf can fall by transform.
function tree(svgEl, cx, ground, seed, { bag }) {
  const r = C.rng(seed);
  const top = ground - 900;
  const ink = { stroke: K.ink, strokeLinecap: "round", fill: "none" };
  // the verge: footpath to kerb, and the root ball under it
  sv(
    "path",
    {
      d: `M${cx - 232},${ground} L${cx + 168},${ground} L${cx + 168},${ground + 26} L${cx + 232},${ground + 26}`,
    },
    svgEl,
    { ...ink, strokeWidth: 5, strokeLinejoin: "round" },
  );
  sv("ellipse", { cx, cy: ground + 50, rx: 118, ry: 42 }, svgEl, {
    fill: "none",
    stroke: K.muted,
    strokeWidth: 3,
    strokeDasharray: "12 10",
  });
  // two stakes and their ties
  for (const side of [-1, 1]) {
    sv("line", { x1: cx + side * 104, y1: ground, x2: cx + side * 104, y2: ground - 420 }, svgEl, {
      ...ink,
      strokeWidth: 10,
    });
    sv(
      "line",
      { x1: cx + side * 104, y1: ground - 350, x2: cx, y2: ground - 338 },
      svgEl,
      { ...ink, strokeWidth: 4 },
    );
  }
  // trunk
  sv(
    "path",
    {
      d: `M${cx - 10},${ground} L${cx - 4},${top + 150} L${cx},${top + 30} L${cx + 4},${top + 150} L${cx + 10},${ground} Z`,
    },
    svgEl,
    { fill: K.ink, stroke: K.ink, strokeWidth: 2, strokeLinejoin: "round" },
  );
  const leaves = [];
  const leaf = (x, y, deg) => {
    const a = (deg * Math.PI) / 180;
    const pt = (u, v) =>
      `${(x + u * Math.cos(a) - v * Math.sin(a)).toFixed(1)},${(y + u * Math.sin(a) + v * Math.cos(a)).toFixed(1)}`;
    const p = sv(
      "path",
      {
        d: `M${pt(0, -27)} C${pt(13, -13)} ${pt(13, 11)} ${pt(0, 27)} C${pt(-13, 11)} ${pt(-13, -13)} ${pt(0, -27)} Z`,
      },
      svgEl,
      { fill: K.ink },
    );
    leaves.push({ el: p, x, y });
  };
  const limbs = 9;
  for (let k = 0; k < limbs; k++) {
    const side = k % 2 ? 1 : -1;
    const y0 = ground - 400 - k * 50;
    const len = 235 - k * 15 + r() * 28;
    const ang = ((36 + r() * 14) * Math.PI) / 180;
    const x1 = cx + side * len * Math.sin(ang);
    const y1 = y0 - len * Math.cos(ang);
    const qx = cx + side * len * 0.2;
    const qy = y0 - len * Math.cos(ang) * 0.72;
    sv("path", { d: `M${cx},${y0} Q${qx},${qy} ${x1.toFixed(1)},${y1.toFixed(1)}` }, svgEl, {
      ...ink,
      strokeWidth: 6.5 - k * 0.35,
    });
    const n = 5;
    for (let j = 0; j < n; j++) {
      const u = 0.34 + (0.66 * j) / (n - 1);
      const bx = (1 - u) * (1 - u) * cx + 2 * (1 - u) * u * qx + u * u * x1;
      const byy = (1 - u) * (1 - u) * y0 + 2 * (1 - u) * u * qy + u * u * y1;
      const tx = 2 * (1 - u) * (qx - cx) + 2 * u * (x1 - qx);
      const ty = 2 * (1 - u) * (qy - y0) + 2 * u * (y1 - qy);
      const tang = (Math.atan2(ty, tx) * 180) / Math.PI + 90;
      const flip = j % 2 ? 1 : -1;
      const tip = j === n - 1;
      const off = tip ? 0 : 20 * flip;
      const nl = Math.hypot(tx, ty) || 1;
      leaf(
        bx + (-ty / nl) * off + (tip ? (tx / nl) * 22 : 0),
        byy + (tx / nl) * off + (tip ? (ty / nl) * 22 : 0),
        tang + (tip ? 0 : flip * (48 + r() * 16)),
      );
    }
  }
  // the leader
  for (const [dx, dy, deg] of [
    [0, 4, 0],
    [-20, 62, -42],
    [20, 96, 44],
    [-20, 132, -46],
  ])
    leaf(cx + dx, top + dy, deg);
  let bagEl = null;
  const drops = [];
  if (bag) {
    bagEl = sv(
      "path",
      {
        d: `M${cx - 66},${ground - 2} L${cx - 40},${ground - 218} Q${cx},${ground - 240} ${cx + 40},${ground - 218} L${cx + 66},${ground - 2} Z`,
      },
      svgEl,
      { fill: K.gold, stroke: K.ink, strokeWidth: 5, strokeLinejoin: "round" },
    );
    for (const dx of [-24, 24])
      sv(
        "line",
        { x1: cx + dx, y1: ground - 16, x2: cx + dx * 0.62, y2: ground - 204 },
        svgEl,
        { ...ink, strokeWidth: 3 },
      );
    for (let k = 0; k < 3; k++)
      drops.push(
        sv("circle", { cx: cx - 44 + k * 44, cy: ground + 22, r: 8 }, svgEl, {
          fill: K.gold,
          opacity: 0,
        }),
      );
  }
  return { leaves, bagEl, drops, ground };
}

const PLATE = { y: 40, ground: 1090, cx: [290, 790] };

export function plate({ b, t0, tl, S, W, scene, cue }) {
  inks(S);
  const c = Object.fromEntries(Object.entries(b.cues).map(([k, v]) => [k, cue(v)]));
  const tG = D.rowsEnd ?? t0 - 0.45; // as the rows clear

  const root = M.layer(scene, 0, PLATE.y);
  const panels = [0, 1].map((k) => {
    const p = M.layer(root, 0, 0);
    M.set(p, { opacity: 0 });
    const s = M.svg("svg", { width: W, height: 1360, viewBox: `0 0 ${W} 1360` }, p);
    Object.assign(s.style, { position: "absolute", left: "0", top: "0", overflow: "visible" });
    const head = type(p, ["Alive at 24 months", "Lost"][k], PLATE.cx[k] - 240, 30, 480, {
      size: 46,
      weight: 300,
      align: "center",
    });
    M.set(head, { opacity: 1 });
    const t = tree(s, PLATE.cx[k], PLATE.ground, 11 + k * 6, { bag: k === 0 });
    const stamp = text(p, "", "1 planted", {
      width: "330px",
      height: "104px",
      lineHeight: "92px",
      fontSize: "52px",
      fontWeight: "500",
      letterSpacing: "0.06em",
      textTransform: "uppercase",
      textAlign: "center",
      whiteSpace: "nowrap",
      color: K.ink,
      border: `6px solid ${K.ink}`,
      borderRadius: "8px",
    });
    M.set(stamp, {
      x: PLATE.cx[k] - 165,
      y: 1210,
      rotation: k ? 3 : -4,
      transformOrigin: "50% 50%",
      opacity: 0,
    });
    return { p, t, stamp };
  });

  // one symbol from each row, as the target left them: alike
  const from = [
    { bx: X0 + 5 * PITCH + PITCH / 2, by: ROWS[0].base, bag: true },
    { bx: X0 + 15 * PITCH + PITCH / 2, by: ROWS[1].base, bag: false },
  ];
  from.forEach((f, k) => {
    const y = sym(scene, f.bx, f.by, { bag: f.bag });
    tl.set(y.el, { opacity: 1 }, tG);
    tl.to(y.el, symTo(PLATE.cx[k], PLATE.y + PLATE.ground, 5.25), tG + 0.05, {
      dur: 0.95,
      ease: "in-out-cubic",
    });
    fadeOut(tl, y.el, tG + 0.65, 0.4);
    fadeIn(tl, panels[k].p, tG + 0.6, 0.5);
  });

  // the one that died: its leaves come down
  const dead = panels[1].t;
  dead.leaves.forEach((l, i) => {
    const at = c.died - 0.05 + 0.75 * M.hash(i * 5 + 1);
    const fall = dead.ground - 14 - l.y;
    M.set(l.el, { transformOrigin: "50% 50%" });
    tl.to(l.el, { y: fall, rotation: (M.hash(i * 3 + 2) - 0.5) * 160 }, at, {
      dur: 0.5 + fall / 1400,
      ease: "in-quad",
    });
    tl.to(l.el, { opacity: 0 }, at + 0.35 + fall / 1400, { dur: 0.3 });
  });
  // the one that lived: the bag at its foot
  const live = panels[0].t;
  M.set(live.bagEl, { transformOrigin: "50% 100%" });
  tl.to(live.bagEl, { scale: 1.08 }, c.lived, { dur: 0.22, yoyo: true });
  live.drops.forEach((d, i) => {
    for (let n = 0; n < 2; n++) {
      const at = c.lived + 0.15 + i * 0.12 + n * 0.7;
      tl.set(d, { y: 0 }, at);
      tl.to(d, { opacity: 1 }, at, { dur: 0.1 });
      tl.to(d, { y: 52 }, at, { dur: 0.6, ease: "in-quad" });
      tl.to(d, { opacity: 0 }, at + 0.4, { dur: 0.2 });
    }
  });
  // each one planting
  panels.forEach(({ stamp }, k) => {
    tl.fromTo(stamp, { opacity: 0, scale: 1.5 }, { opacity: 1, scale: 1 }, c.stamp + k * 0.3, {
      dur: 0.16,
      ease: "out-quad",
    });
  });

  D.plate = { root, panels };
  return [];
}

// ================================================================ price
const Q1 = [41, 40, 39, 41, 38, 37, 38, 36]; // per tree planted: the ends are the poster's, the rest read from its figure
const Q2 = [88, 92, 98, 106, 115, 126, 137, 149]; // per tree alive after two summers

export function price({ b, t0, tl, S, W, H, scene, cue }) {
  inks(S);
  const c = Object.fromEntries(Object.entries(b.cues).map(([k, v]) => [k, cue(v)]));
  const { root: plateRoot, panels } = D.plate;
  fadeOut(tl, D.chip, t0 - 0.2, 0.4);
  const ps = 0.7;
  tl.to(plateRoot, { x: (W - W * ps) / 2, y: 14, scale: ps }, t0, { dur: 0.9, ease: "in-out-cubic" });
  tl.to(
    panels.map((p) => p.stamp),
    { scale: 1.12 },
    c.books,
    { dur: 0.2, yoyo: true },
  );
  tl.to(panels[1].p, { opacity: 0.22 }, c.alive - 0.1, { dur: 0.5 });

  const { root, s } = svgLayer(scene, W, H);
  const px0 = 176;
  const px1 = W - 96;
  const py0 = 1036;
  const py1 = 1478;
  const X = (q) => px0 + ((q - 1) / 7) * (px1 - px0);
  const Y = (v) => py1 - ((v - 20) / 160) * (py1 - py0);
  const frame = [];
  for (const v of [40, 80, 120, 160]) {
    frame.push(
      sv("line", { x1: px0, y1: Y(v), x2: px1, y2: Y(v) }, s, { stroke: K.hair, strokeWidth: 2 }),
    );
    const t = M.svg("text", { x: px0 - 18, y: Y(v) + 11, "text-anchor": "end", text: String(v) }, s);
    Object.assign(t.style, { fontSize: "32px", fill: K.ink2 });
  }
  frame.push(
    sv("line", { x1: px0, y1: py1, x2: px1, y2: py1 }, s, { stroke: K.rule, strokeWidth: 2.5 }),
  );
  for (let q = 1; q <= 8; q++) {
    const t = M.svg("text", { x: X(q), y: py1 + 44, "text-anchor": "middle", text: String(q) }, s);
    Object.assign(t.style, { fontSize: "32px", fill: K.ink2 });
  }
  const xt = M.svg(
    "text",
    { x: (px0 + px1) / 2, y: py1 + 96, "text-anchor": "middle", text: "Program quarter" },
    s,
  );
  Object.assign(xt.style, { fontSize: "32px", fill: K.ink2 });
  const yt = M.svg(
    "text",
    {
      x: 0,
      y: 0,
      "text-anchor": "middle",
      transform: `translate(72 ${(py0 + py1) / 2}) rotate(-90)`,
      text: "Cost per tree (AUD)",
    },
    s,
  );
  Object.assign(yt.style, { fontSize: "32px", fill: K.ink2 });
  M.set(root, { opacity: 0 });
  fadeIn(tl, root, t0 + 0.5, 0.5);

  // the gap between the two prices, as the poster shades it
  const area = sv(
    "path",
    {
      d: `M${Q2.map((v, i) => `${X(i + 1)},${Y(v)}`).join(" L")} L${Q1.map((v, i) => `${X(i + 1)},${Y(v)}`)
        .reverse()
        .join(" L")} Z`,
    },
    s,
    { fill: K.gold, opacity: 0 },
  );
  tl.to(area, { opacity: 0.16 }, c.p149 + 0.5, { dur: 0.6 });

  // per tree planted: dashed, as the canopy target books it
  const pts = Q1.map((v, i) => [X(i + 1), Y(v)]);
  const dashes = [];
  const DASH = 20;
  const GAP = 12;
  let carry = 0;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, ay] = pts[i];
    const [bx, by] = pts[i + 1];
    const L = Math.hypot(bx - ax, by - ay);
    let d = carry;
    while (d < L) {
      const e = Math.min(L, d + DASH);
      dashes.push(
        sv(
          "line",
          {
            x1: ax + ((bx - ax) * d) / L,
            y1: ay + ((by - ay) * d) / L,
            x2: ax + ((bx - ax) * e) / L,
            y2: ay + ((by - ay) * e) / L,
          },
          s,
          { stroke: K.ink, strokeWidth: 6, opacity: 0 },
        ),
      );
      d += DASH + GAP;
    }
    carry = d - L;
  }
  const dT = c.p36 + 0.25 - c.p41;
  dashes.forEach((d, i) =>
    tl.to(d, { opacity: 1 }, c.p41 + (dT * i) / dashes.length, { dur: 0.1 }),
  );
  const lab = (str, x, y, w, opts) => {
    const d = type(scene, str, x, y, w, opts);
    return d;
  };
  const l41 = lab("$41", px0, Y(41) - 70, 200, { size: 48, weight: 500 });
  const lp = lab("per tree planted", px0 + 112, Y(41) - 60, 400, { size: 34, color: K.ink2 });
  const l36 = lab("$36", px1 - 200, Y(36) - 70, 200, { size: 48, weight: 500, align: "right" });
  fadeIn(tl, lp, c.books + 0.2);
  M.appear(tl, l41, c.p41, { dur: 0.35, y: 10 });
  M.appear(tl, l36, c.p36, { dur: 0.35, y: 10 });

  // per tree alive after two summers: gold, rising
  const gold = sv(
    "path",
    { d: `M${Q2.map((v, i) => `${X(i + 1)},${Y(v)}`).join(" L")}` },
    s,
    { fill: "none", stroke: K.gold, strokeWidth: 7, strokeLinecap: "round", strokeLinejoin: "round" },
  );
  M.prepDraw([gold]);
  const tR = c.p88 + 0.3;
  tl.to(gold, { strokeDashoffset: 0 }, tR, { dur: c.p149 + 0.35 - tR, ease: "in-out-quad" });
  const la = lab("per tree alive after two summers", px0 + 8, py0 - 14, 700, {
    size: 34,
    color: K.gold2,
    weight: 500,
  });
  const l88 = lab("$88", px0, Y(88) - 74, 200, { size: 48, weight: 500, color: K.gold2 });
  const l149 = lab("$149", px1 - 290, Y(149) - 118, 300, {
    size: 96,
    weight: 300,
    color: K.gold,
    align: "right",
    lineHeight: "1",
  });
  fadeIn(tl, la, c.alive);
  M.appear(tl, l88, c.p88, { dur: 0.35, y: 10 });
  M.appear(tl, l149, c.p149, { dur: 0.4, y: 14 });
  void frame;
  return [plateRoot, root, l41, lp, l36, la, l88, l149];
}
