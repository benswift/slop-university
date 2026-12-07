// The drawn scenes of "The Lever Still Gets a Visit, Explained" (spec.json
// names them): the operant chamber as a cutaway plate, and the study run
// inside it. Every count, proportion and label on screen is the poster's
// (slop-poster-resistance-to-extinction-9dhf9o): 48 rats, n = 24 a group,
// 0.05 mL water, 12 daily 30-min sessions, reward probability halved each
// session for six sessions, fewer than 5 presses in each of two consecutive
// sessions, the two survival curves as the poster draws them (read from its
// chart: animals at criterion by unrewarded session), medians 6 and 14, all by
// 13, 4 of 24 at close, 9% and 64% of presses in the first 2 min, five
// sessions sooner. The chamber, the rat, when each press falls within a
// session and one animal's falling press counts are schematic.

import * as M from "./kit/motion/motion.js";

// ------------------------------------------------------------------ the data
// sessions to criterion, per animal, as the poster's chart steps them down
// (24 per group); Infinity is still pressing at close (censored at 24)
const runs = (pairs) => pairs.flatMap(([s, n]) => Array(n).fill(s));
const ABRUPT = runs([
  [3, 1],
  [4, 3],
  [5, 4],
  [6, 5],
  [7, 3],
  [8, 3],
  [9, 2],
  [10, 1],
  [11, 1],
  [13, 1],
]);
const THINNED = runs([
  [8, 1],
  [9, 1],
  [10, 1],
  [11, 2],
  [12, 2],
  [13, 3],
  [14, 2],
  [15, 2],
  [16, 1],
  [17, 1],
  [18, 1],
  [19, 1],
  [20, 1],
  [22, 1],
  [Infinity, 4],
]);
// share still pressing after session s
const still = (exits, s) => exits.filter((e) => e > s).length / exits.length;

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
const FONT = '"Public Sans", sans-serif';
const shared = {}; // what one scene hands the next (the build runs in beat order)
let uid = 0;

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
    wrap = false,
  } = {},
) {
  const d = M.el("div", { class: "layer", text: s }, parent);
  d.setAttribute("data-layout-allow-occlusion", "");
  Object.assign(d.style, {
    fontSize: `${size}px`,
    fontWeight: String(weight),
    color,
    whiteSpace: wrap ? "normal" : "nowrap",
    lineHeight: "1.18",
    fontVariantNumeric: "tabular-nums",
    textAlign: align,
    width: `${width}px`,
  });
  if (wrap) d.style.textWrap = "balance";
  if (spacing) d.style.letterSpacing = spacing;
  if (upper) d.style.textTransform = "uppercase";
  const left = align === "right" ? x - width : align === "center" ? x - width / 2 : x;
  M.set(d, { x: left, y, opacity: 0 });
  return d;
}
const kicker = (parent, s, o) =>
  label(parent, s, {
    size: 32,
    weight: 600,
    spacing: "0.08em",
    upper: true,
    color: "var(--video-accent-2)",
    ...o,
  });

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

// piecewise-linear through [[t, v], ...], held at the ends
function keyed(keys) {
  return (t) => {
    if (t <= keys[0][0]) return keys[0][1];
    for (let k = 1; k < keys.length; k++) {
      const [ta, va] = keys[k - 1];
      const [tb, vb] = keys[k];
      if (t <= tb) return va + ((vb - va) * (t - ta)) / (tb - ta);
    }
    return keys.at(-1)[1];
  };
}
const smooth = (u) => u * u * (3 - 2 * u);

// ---------------------------------------------------------------- the chamber
// A section through an operant chamber, 1000 x 780 units: the reservoir and
// its line outside the left wall, the cut walls hatched, the lever and the
// water cup on the left wall, the grid floor, the rat at the lever.
const CW = 1000;
const CHH = 780;
const PIPE = [
  [70, 262],
  [70, 575],
  [214, 575],
];
const LEVER = { x: 206, y: 399 };
const CUP = { x: 242, y: 590 };

function chamber(parent, tl, I, { x, y, s, drawn = false }) {
  const n = ++uid;
  const { d, s: svg } = svgLayer(parent, CW, CHH, x, y);
  M.set(d, { scale: s, opacity: 0 });
  const st = { presses: [], drops: [], valveOff: Infinity };
  const S = (tag, a, p = svg) => M.svg(tag, a, p);

  // the cut walls: ground, then section hatching, then the outlines
  const wall = "M170 140 H960 V660 H170 Z M206 176 H924 V624 H206 Z";
  const clip = S("clipPath", { id: `wall-${n}` }, S("defs", {}));
  S("path", { d: wall, "clip-rule": "evenodd" }, clip);
  const hatch = S("g", { "clip-path": `url(#wall-${n})` });
  S("path", { d: wall, fill: I.ground, "fill-rule": "evenodd" }, hatch);
  let hd = "";
  for (let k = -560; k < 800; k += 15) hd += `M${170 + k} 660 L${170 + k + 520} 140 `;
  S("path", { d: hd, stroke: I.rule, "stroke-width": 1.6, fill: "none" }, hatch);

  // the floor rods, in section
  const rods = S("g", { fill: I.ink });
  for (let rx = 228; rx < 910; rx += 27) S("circle", { cx: rx, cy: 606, r: 5.5 }, rods);

  // reservoir and line (outside the left wall)
  const water = S("rect", { x: 36, y: 120, width: 68, height: 114, fill: I.gold, opacity: 0.55 });
  const lines = [
    S("path", {
      d: "M30 70 Q30 60 40 60 H100 Q110 60 110 70 V232 Q110 240 100 240 H80 V262 H60 V240 H40 Q30 240 30 232 Z",
      fill: "none",
      stroke: I.ink,
      "stroke-width": 4,
    }),
    S("path", {
      d: `M${PIPE.map((p) => p.join(" ")).join(" L")}`,
      fill: "none",
      stroke: I.ink,
      "stroke-width": 12,
      "stroke-linejoin": "round",
    }),
    S("path", { d: "M170 140 H960 V660 H170 Z", fill: "none", stroke: I.ink, "stroke-width": 4 }),
    S("path", { d: "M206 176 H924 V624 H206 Z", fill: "none", stroke: I.ink, "stroke-width": 4 }),
    S("path", { d: "M212 556 V590 H272 V556", fill: "none", stroke: I.ink, "stroke-width": 4 }),
  ];
  const bore = S("path", {
    d: `M${PIPE.map((p) => p.join(" ")).join(" L")}`,
    fill: "none",
    stroke: I.ground,
    "stroke-width": 5,
    "stroke-linejoin": "round",
  });
  const cupWater = S("rect", { x: 215, y: 572, width: 54, height: 16, fill: I.gold, opacity: 0 });
  // the valve on the line, and its actuator
  const valve = S("path", {
    d: "M54 412 H86 L54 448 H86 Z",
    fill: I.ground,
    stroke: I.ink,
    "stroke-width": 4,
    "stroke-linejoin": "round",
  });
  const act = S("path", {
    d: "M54 430 H34 M14 416 H34 V444 H14 Z",
    fill: "none",
    stroke: I.ink,
    "stroke-width": 4,
  });
  const drop = S("circle", { cx: 70, cy: 262, r: 7.5, fill: I.gold, opacity: 0 });

  // the lever, pivoting at the wall
  const lever = S("g", {});
  S("rect", { x: 206, y: 392, width: 84, height: 14, rx: 4, fill: I.ink }, lever);
  S("rect", { x: 206, y: 372, width: 10, height: 54, fill: I.ink });

  // the rat, rearing at the lever, facing left, a forepaw on its end
  const rat = S("g", { fill: I.ink });
  S("path", {
    d: "M296 398 C306 384 328 370 352 368 C374 366 394 376 408 390 C452 420 502 470 516 530 C526 572 504 600 470 600 L404 600 C414 592 420 582 414 570 C392 540 370 500 356 464 C346 442 332 428 318 420 C308 414 298 408 296 398 Z",
  }, rat);
  S("path", { d: "M352 448 Q322 418 286 392", fill: "none", stroke: I.ink, "stroke-width": 12, "stroke-linecap": "round" }, rat);
  S("path", { d: "M510 556 C560 600 640 600 720 594 C780 590 830 592 884 598", fill: "none", stroke: I.ink, "stroke-width": 7, "stroke-linecap": "round" }, rat);
  S("circle", { cx: 384, cy: 370, r: 18 }, rat);
  S("circle", { cx: 386, cy: 372, r: 8, fill: I.ground }, rat);
  S("circle", { cx: 334, cy: 386, r: 5, fill: I.ground }, rat);

  const fills = [hatch, rods, water, rat, bore, valve, act];
  if (!drawn) {
    M.prepDraw(lines);
    M.set(fills, { opacity: 0 });
  }

  // presses, drops and the valve, as a pure function of t
  const plen = PIPE.slice(1).map((p, k) => Math.hypot(p[0] - PIPE[k][0], p[1] - PIPE[k][1]));
  const along = (u) => {
    let L = u * (plen[0] + plen[1]);
    for (let k = 0; k < plen.length; k++) {
      if (L <= plen[k] || k === plen.length - 1) {
        const f = Math.min(1, L / plen[k]);
        return [
          PIPE[k][0] + (PIPE[k + 1][0] - PIPE[k][0]) * f,
          PIPE[k][1] + (PIPE[k + 1][1] - PIPE[k][1]) * f,
        ];
      }
      L -= plen[k];
    }
  };
  tl.draw((t) => {
    let a = 0;
    for (const p of st.presses) {
      const u = t - p;
      if (u >= 0 && u < 0.5) a = Math.max(a, 14 * (u < 0.12 ? u / 0.12 : 1 - (u - 0.12) / 0.38));
    }
    lever.setAttribute("transform", `rotate(${a.toFixed(2)} ${LEVER.x} ${LEVER.y})`);
    rat.setAttribute("transform", `translate(${(-a * 0.25).toFixed(2)} ${(a * 0.55).toFixed(2)})`);
    let on = false;
    let full = 0;
    for (const q of st.drops) {
      const u = (t - q) / 0.55;
      if (u >= 0 && u <= 1) {
        const [px, py] = along(u * u);
        drop.setAttribute("cx", px.toFixed(1));
        drop.setAttribute("cy", py.toFixed(1));
        on = true;
      }
      const w = t - q - 0.55;
      if (w >= 0 && w < 0.9)
        full = Math.max(full, w < 0.1 ? w / 0.1 : 1 - Math.max(0, w - 0.5) / 0.4);
    }
    drop.setAttribute("opacity", on ? 1 : 0);
    cupWater.setAttribute("opacity", full.toFixed(2));
    valve.setAttribute("fill", t >= st.valveOff ? I.ink : I.ground);
  });

  const at = (lx, ly) => ({ x: x + lx * s, y: y + ly * s });
  return { d, st, lines, fills, at, s, x, y };
}

// the chamber appearing: drawn on as a plate, or brought in whole
function showChamber(tl, ch, t, { draw = true } = {}) {
  tl.set(ch.d, { opacity: 1 }, t);
  if (draw) {
    M.drawOn(tl, ch.lines, t, 0.9, 0.14, "in-out-cubic");
    tl.to(ch.fills, { opacity: 1 }, t + 0.7, { dur: 0.6, stagger: 0.08 });
  }
}

// --------------------------------------------------------------- the clock
// a thirty-minute session dial: minutes clockwise from the top
function dial(parent, I, { cx, cy, r, nums = [0, 10, 20], fs = 34, out = false, stroke = 3 }) {
  const pad = out ? fs * 1.6 + 10 : 10;
  const size = 2 * (r + pad);
  const c = r + pad;
  const { d, s } = svgLayer(parent, size, size, cx - c, cy - c);
  M.set(d, { opacity: 0 });
  const pt = (m, R) => [
    c + R * Math.sin((m / 30) * 2 * Math.PI),
    c - R * Math.cos((m / 30) * 2 * Math.PI),
  ];
  const wedge = M.svg(
    "path",
    {
      d: `M${c} ${c} L${pt(0, r).join(" ")} A${r} ${r} 0 0 1 ${pt(2, r).join(" ")} Z`,
      fill: I.gold,
      "fill-opacity": 0,
      stroke: I.gold,
      "stroke-width": stroke + 1,
      "stroke-opacity": 0,
    },
    s,
  );
  const face = M.svg(
    "circle",
    { cx: c, cy: c, r, fill: "none", stroke: I.ink, "stroke-width": stroke },
    s,
  );
  let td = "";
  for (let m = 0; m < 30; m++) {
    const L = m % 5 === 0 ? r * 0.13 : r * 0.06;
    td += `M${pt(m, r).join(" ")} L${pt(m, r - L).join(" ")} `;
  }
  const ticks = M.svg(
    "path",
    { d: td, stroke: I.ink, "stroke-width": stroke * 0.8, fill: "none" },
    s,
  );
  const labels = nums.map((m) => {
    const [tx, ty] = pt(m, out ? r + fs * 0.95 : r - r * 0.13 - fs * 0.85);
    return M.svg(
      "text",
      {
        x: tx,
        y: ty + fs * 0.36,
        "text-anchor": "middle",
        fill: I.ink,
        "font-size": fs,
        "font-family": FONT,
        "font-weight": 400,
        text: String(m),
      },
      s,
    );
  });
  const hand = M.svg(
    "line",
    {
      x1: c,
      y1: c,
      x2: c,
      y2: c - r * 0.82,
      stroke: I.ink,
      "stroke-width": stroke + 2,
      "stroke-linecap": "round",
    },
    s,
  );
  const hub = M.svg("circle", { cx: c, cy: c, r: stroke * 2.4, fill: I.ink }, s);
  const setHand = (m) => {
    const [hx, hy] = pt(m, r * 0.82);
    hand.setAttribute("x2", hx.toFixed(1));
    hand.setAttribute("y2", hy.toFixed(1));
  };
  return { d, s, c, pt, face, ticks, labels, hand, hub, wedge, setHand, r };
}

// a counter's digits
function counterBox(parent, I, { x, y, w = 300, h = 140, fs = 96 }) {
  const box = M.layer(parent, x, y);
  Object.assign(box.style, {
    width: `${w}px`,
    height: `${h}px`,
    border: `3px solid ${I.ink}`,
    background: I.ground,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  });
  const num = M.el("div", { text: "0" }, box);
  Object.assign(num.style, {
    fontSize: `${fs}px`,
    fontWeight: "300",
    fontVariantNumeric: "tabular-nums",
    lineHeight: "1",
  });
  M.set(box, { opacity: 0 });
  return { box, num };
}

// ============================================================== the scenes

// 1. the chamber, drawn on as a plate; training: every press pays
function chamberScene({ b, t0, t1, tl, T, S, W, scene, img }) {
  const I = inks(S);
  const s = 0.98;
  const ch = chamber(scene, tl, I, { x: (W - CW * s) / 2, y: 300, s });
  shared.first = ch;
  showChamber(tl, ch, t0 + 0.1);

  const kick = kicker(scene, "Water-reinforced lever press", { x: 60, y: 190 });
  M.appear(tl, kick, t0 + 0.1, { dur: 0.5 });
  const cohort = label(scene, "48 adult rats, one cohort, water-restricted", {
    x: 60,
    y: 238,
    color: "var(--muted)",
  });
  M.appear(tl, cohort, T.word(1, "forty-eight") - 0.1, { dur: 0.5 });

  // the parts, labelled in the poster's words
  const lv = ch.at(250, 392);
  const lvText = ch.at(232, 236);
  const leader1 = svgLayer(scene, W, 1620);
  const l1 = M.svg(
    "path",
    { d: `M${lv.x} ${lvText.y + 46} V${lv.y - 4}`, stroke: I.ink, "stroke-width": 2, fill: "none" },
    leader1.s,
  );
  const lvLab = label(scene, "Lever", { x: lvText.x - 14, y: lvText.y, size: 36, weight: 500 });
  const cp = ch.at(CUP.x, CUP.y);
  const cpText = ch.at(150, 690);
  const l2 = M.svg(
    "path",
    { d: `M${cp.x} ${cp.y + 4} V${cpText.y - 6}`, stroke: I.ink, "stroke-width": 2, fill: "none" },
    leader1.s,
  );
  const cpLab = label(scene, "0.05 mL water", { x: cp.x - 40, y: cpText.y, size: 36, weight: 500 });
  M.prepDraw([l1, l2]);
  tl.set(leader1.d, { opacity: 1 }, t0);
  M.set(leader1.d, { opacity: 0 });
  M.drawOn(tl, [l1, l2], t0 + 1.4, 0.4, 0.3);
  M.appear(tl, [lvLab, cpLab], t0 + 1.6, { dur: 0.5, stagger: 0.3 });

  // the instruments under the plate: the session clock, the press counter
  const dl = dial(scene, I, { cx: 290, cy: 1215, r: 112, nums: [0, 10, 20], fs: 30 });
  const dlLab = label(scene, "30-min session", { x: 290, y: 1345, align: "center", width: 400 });
  const cnt = counterBox(scene, I, { x: 610, y: 1140, w: 300, h: 150 });
  const cnLab = label(scene, "Presses", { x: 760, y: 1345, align: "center", width: 400 });
  M.appear(tl, [dl.d, cnt.box], t0 + 0.9, { dur: 0.5, stagger: 0.15 });
  M.appear(tl, [dlLab, cnLab], t0 + 1.2, { dur: 0.5, stagger: 0.15 });
  const sweep0 = t0 + 0.9;
  tl.draw((t) => dl.setHand(Math.max(0, t - sweep0) * 2.4));

  // training: every press of the lever gives a drop
  const p0 = t0 + 2.0;
  const pEnd = t1 + 1.2;
  for (let p = p0, k = 0; p < pEnd; p += 1.05 + 0.25 * M.hash(k + 3), k++) {
    ch.st.presses.push(p);
    ch.st.drops.push(p + 0.06);
  }
  const before = ch.st.presses.filter((p) => p < t1 + 1);
  tl.draw((t) => {
    cnt.num.textContent = String(before.filter((p) => p <= t).length);
  });

  // the twelve daily sessions
  const stripLab = label(scene, "12 daily 30-min sessions, every press rewarded", {
    x: W / 2,
    y: 1410,
    align: "center",
    width: 1000,
  });
  const strip = svgLayer(scene, 960, 70, 60, 1470);
  M.set(strip.d, { opacity: 0 });
  const boxes = Array.from({ length: 12 }, (_, k) =>
    M.svg(
      "rect",
      {
        x: k * 80 + 4,
        y: 4,
        width: 68,
        height: 58,
        fill: I.ground,
        stroke: I.ink,
        "stroke-width": 3,
      },
      strip.s,
    ),
  );
  const at12 = T.word(1, "twelve");
  M.appear(tl, [stripLab, strip.d], at12 - 0.15, { dur: 0.4 });
  boxes.forEach((r, k) => tl.set(r, { fill: I.gold }, at12 + 0.1 + k * 0.08));

  const chip = speaker(scene, img, b.speaker, b.speakerName, tl, T.start(1) - 0.1);
  return [
    kick,
    cohort,
    leader1.d,
    lvLab,
    cpLab,
    dl.d,
    dlLab,
    cnt.box,
    cnLab,
    stripLab,
    strip.d,
    chip,
  ];
}
export { chamberScene as chamber };

// 2. withdrawal: the chamber becomes two, each with its reward gauge
export function withdrawal({ b, t0, t1, tl, T, S, W, scene, img }) {
  const I = inks(S);
  const s = 0.6;
  const A = shared.first;
  const top = { x: 14, y: 210 };
  const bot = { x: 14, y: 820 };
  tl.to(A.d, { x: top.x, y: top.y, scale: s }, t0, { dur: 0.8, ease: "in-out-cubic" });
  A.x = top.x;
  A.y = top.y;
  A.s = s;
  const B = chamber(scene, tl, I, { x: bot.x, y: bot.y, s, drawn: true });
  M.appear(tl, B.d, t0 + 0.5, { dur: 0.6 });
  shared.pair = [A, B];

  const off = T.word(2, "once");
  const halved = T.word(2, "halved");
  const last = T.word(2, "stopped", 2);
  A.st.valveOff = off + 0.1;
  // the abrupt chamber: still pressing, nothing comes
  A.st.drops = A.st.drops.filter((q) => q < off);
  for (let p = t0 + 0.9, k = 0; p < t1 + 1; p += 1.2 + 0.4 * M.hash(k + 40), k++)
    A.st.presses.push(p);
  A.st.presses.sort((a, b2) => a - b2);
  // the thinned chamber: the reward halves each session for six, then stops
  const steps = Array.from(
    { length: 6 },
    (_, k) => halved + 0.05 + (k * (last - halved - 0.4)) / 6,
  );
  const prob = (t) =>
    t < steps[0] ? 1 : t >= last ? 0 : 0.5 ** (1 + steps.filter((x) => x <= t).length - 1);
  for (let p = t0 + 1.1, k = 0; p < t1 + 1; p += 0.9 + 0.3 * M.hash(k + 70), k++) {
    B.st.presses.push(p);
    if (M.hash(k + 7) < prob(p) || (p < halved && true)) B.st.drops.push(p + 0.06);
  }
  B.st.valveOff = last;

  // the gauges, right of each chamber
  const col = 690;
  const els = [];
  const gauge = (y, name, gold, keys) => {
    const nm = label(scene, name, {
      x: col,
      y,
      size: 44,
      weight: 400,
      color: gold ? "var(--video-accent)" : "var(--video-text)",
    });
    const nn = label(scene, "n = 24", { x: col, y: y + 56, color: "var(--muted)" });
    const rp = label(scene, "Reward probability", {
      x: col,
      y: y + 118,
      size: 30,
      color: "var(--muted)",
      width: 360,
    });
    const g = svgLayer(scene, 120, 250, col, y + 170);
    M.set(g.d, { opacity: 0 });
    M.svg(
      "rect",
      { x: 2, y: 2, width: 96, height: 246, fill: "none", stroke: I.ink, "stroke-width": 3 },
      g.s,
    );
    const bar = M.svg("rect", { x: 10, y: 10, width: 80, height: 230, fill: I.gold }, g.s);
    const one = label(scene, "1", { x: col + 116, y: y + 170, size: 34 });
    const zero = label(scene, "0", { x: col + 116, y: y + 384, size: 34 });
    const offL = label(scene, "Off", {
      x: col + 160,
      y: y + 384,
      size: 34,
      weight: 600,
      color: "var(--video-accent-2)",
    });
    const val = keyed(keys);
    tl.draw((t) => {
      const v = val(t);
      bar.setAttribute("height", (230 * v).toFixed(1));
      bar.setAttribute("y", (10 + 230 * (1 - v)).toFixed(1));
    });
    return { all: [nm, nn, rp, g.d, one, zero], offL };
  };
  const ga = gauge(200, "Abrupt", false, [
    [off, 1],
    [off + 0.35, 0],
  ]);
  const thinKeys = [[steps[0], 1]];
  steps.forEach((x, k) => {
    thinKeys.push([x, 0.5 ** k], [x + 0.25, 0.5 ** (k + 1)]);
  });
  thinKeys.push([last, 0.5 ** 6], [last + 0.3, 0]);
  const gb = gauge(810, "Thinned", true, thinKeys);
  M.appear(tl, ga.all, t0 + 0.6, { dur: 0.5, stagger: 0.06 });
  M.appear(tl, gb.all, t0 + 0.9, { dur: 0.5, stagger: 0.06 });
  M.appear(tl, ga.offL, off + 0.3, { dur: 0.4 });
  M.appear(tl, gb.offL, last + 0.3, { dur: 0.4 });

  // the six sessions of thinning, then off
  const pipLab = label(scene, "Halved each session for six sessions, then off", {
    x: 60,
    y: 1330,
    size: 34,
  });
  const pips = svgLayer(scene, 960, 90, 60, 1390);
  M.set(pips.d, { opacity: 0 });
  const pr = Array.from({ length: 7 }, (_, k) => {
    const g = M.svg("g", {}, pips.s);
    const r = M.svg(
      "rect",
      {
        x: k * 136 + 2,
        y: 2,
        width: 120,
        height: 80,
        fill: I.ground,
        stroke: I.ink,
        "stroke-width": 3,
      },
      g,
    );
    M.svg(
      "text",
      {
        x: k * 136 + 62,
        y: 55,
        "text-anchor": "middle",
        "font-size": 34,
        "font-family": FONT,
        fill: I.ink,
        text: k < 6 ? String(k + 1) : "Off",
      },
      g,
    );
    return r;
  });
  M.appear(tl, [pipLab, pips.d], halved - 0.3, { dur: 0.4 });
  steps.forEach((x, k) => tl.set(pr[k], { fill: I.gold }, x));
  tl.set(pr[6], { fill: I.hair }, last);

  const chip = speaker(scene, img, b.speaker, b.speakerName, tl, t0 + 0.2);
  return [chip, ...ga.all, ga.offL, ...gb.all, gb.offL, pipLab, pips.d];
}

// 3. the racks: 24 chambers a group, the session count running, the lamps
// going out as the poster's curves step down
export function rack({ t0, t1, tl, T, S, W, scene }) {
  const I = inks(S);
  const els = [];
  // the session counter
  const cLab = label(scene, "Unrewarded session", {
    x: W / 2,
    y: 26,
    align: "center",
    width: 800,
    color: "var(--muted)",
  });
  const cNum = label(scene, "0", {
    x: W / 2,
    y: 70,
    align: "center",
    width: 400,
    size: 120,
    weight: 300,
  });
  els.push(cLab, cNum);

  // two racks of 24 cells
  const cellW = 110;
  const cellH = 98;
  const rackY = 300;
  const racks = [
    { x: 60, name: "Abrupt", gold: false, exits: ABRUPT },
    { x: 560, name: "Thinned", gold: true, exits: THINNED },
  ];
  const cells = [];
  const heads = [];
  racks.forEach((rk, ri) => {
    const head = label(scene, rk.name, {
      x: rk.x,
      y: 222,
      size: 44,
      color: rk.gold ? "var(--video-accent)" : "var(--video-text)",
    });
    const nn = label(scene, "n = 24", {
      x: rk.x + 460,
      y: 232,
      align: "right",
      width: 200,
      color: "var(--muted)",
    });
    heads.push(head, nn);
    const g = svgLayer(scene, 460, 6 * cellH + 20, rk.x, rackY - 10);
    M.set(g.d, { opacity: 0 });
    els.push(g.d, head, nn);
    rk.g = g;
    const frame = M.svg(
      "rect",
      {
        x: 1.5,
        y: 1.5,
        width: 457,
        height: 6 * cellH + 17,
        fill: "none",
        stroke: I.ink,
        "stroke-width": 3,
      },
      g.s,
    );
    M.prepDraw([frame]);
    rk.frame = frame;
    // which animal sits in which cell: scattered, the same every render
    const order = rk.exits.map((_, i) => i).sort((p, q) => M.hash(p * 7 + ri) - M.hash(q * 7 + ri));
    for (let k = 0; k < 24; k++) {
      const cx = 10 + (k % 4) * cellW;
      const cy = 10 + Math.floor(k / 4) * cellH;
      const cg = M.svg("g", {}, g.s);
      const box = M.svg(
        "rect",
        {
          x: cx + 5,
          y: cy + 5,
          width: cellW - 10,
          height: cellH - 10,
          fill: I.ground,
          stroke: I.ink,
          "stroke-width": 2.5,
        },
        cg,
      );
      M.svg("rect", { x: cx + 5, y: cy + 52, width: 26, height: 7, fill: I.ink }, cg);
      M.svg(
        "path",
        {
          d: `M${cx + 12} ${cy + 80} H${cx + cellW - 12}`,
          stroke: I.ink,
          "stroke-width": 2,
          "stroke-dasharray": "3 6",
        },
        cg,
      );
      const lamp = M.svg(
        "circle",
        {
          cx: cx + cellW / 2,
          cy: cy + 28,
          r: 14,
          fill: rk.gold ? I.gold : I.ink,
          stroke: rk.gold ? I.gold : I.ink,
          "stroke-width": 2.5,
        },
        cg,
      );
      M.set(cg, { opacity: 0 });
      cells.push({ ri, k, cg, box, lamp, exit: rk.exits[order[k]], gold: rk.gold });
    }
  });

  // the match cut: each chamber shrinks into the first cell of its rack
  const [A, B] = shared.pair;
  [A, B].forEach((ch, ri) => {
    const rk = racks[ri];
    const tx = rk.x + 10 + 5;
    const ty = rackY - 10 + 10 + 5 + 4;
    tl.to(ch.d, { x: tx, y: ty, scale: (cellW - 10) / CW }, t0 + 0.05, {
      dur: 0.9,
      ease: "in-out-cubic",
    });
    tl.to(ch.d, { opacity: 0 }, t0 + 0.95, { dur: 0.3 });
  });
  const tBuild = t0 + 0.3;
  racks.forEach((rk) => {
    tl.set(rk.g.d, { opacity: 1 }, tBuild);
    M.drawOn(tl, [rk.frame], tBuild, 0.6);
  });
  cells.forEach((c) => {
    const at = c.k === 0 ? t0 + 0.9 : tBuild + 0.1 + 1.0 * M.hash(c.k * 3 + c.ri * 101);
    tl.to(c.cg, { opacity: 1 }, at, { dur: c.k === 0 ? 0.3 : 0.25 });
  });
  M.appear(
    tl,
    [cLab, cNum, ...heads],
    tBuild,
    { dur: 0.5, stagger: 0.05 },
  );

  // the criterion, set out with one animal's falling counts
  const crit = [];
  const ck = kicker(scene, "Criterion", { x: 60, y: 960 });
  const ct = label(scene, "Fewer than 5 presses in each of two consecutive sessions", {
    x: 60,
    y: 1008,
    size: 42,
    width: 960,
    wrap: true,
    weight: 300,
  });
  const bars = svgLayer(scene, 960, 330, 60, 1160);
  M.set(bars.d, { opacity: 0 });
  crit.push(ck, ct, bars.d);
  const counts = [24, 17, 12, 8, 6, 4, 3];
  const base = 300;
  const unit = 11;
  const barEls = counts.map((v, k) =>
    M.svg(
      "rect",
      { x: 60 + k * 96, y: base - v * unit, width: 64, height: v * unit, fill: I.ink, opacity: 0 },
      bars.s,
    ),
  );
  const fiveY = base - 5 * unit;
  const fiveLine = M.svg(
    "path",
    {
      d: `M40 ${fiveY} H720`,
      stroke: I.gold,
      "stroke-width": 3,
      "stroke-dasharray": "10 8",
      opacity: 0,
    },
    bars.s,
  );
  const fiveLab = M.svg(
    "text",
    {
      x: 20,
      y: fiveY + 12,
      "text-anchor": "end",
      "font-size": 36,
      "font-family": FONT,
      fill: I.gold,
      text: "5",
      opacity: 0,
    },
    bars.s,
  );
  M.svg("path", { d: `M40 ${base} H720`, stroke: I.ink, "stroke-width": 3 }, bars.s);
  const brk = M.svg(
    "path",
    {
      d: `M540 ${base + 14} V${base + 26} H700 V${base + 14}`,
      stroke: I.gold,
      "stroke-width": 3,
      fill: "none",
      opacity: 0,
    },
    bars.s,
  );
  // the one animal's cell, its lamp going out
  const big = M.svg("g", { transform: "translate(790 120)" }, bars.s);
  M.svg(
    "rect",
    { x: 0, y: 0, width: 150, height: 134, fill: I.ground, stroke: I.ink, "stroke-width": 3.5 },
    big,
  );
  M.svg("rect", { x: 0, y: 70, width: 36, height: 10, fill: I.ink }, big);
  const bigLamp = M.svg(
    "circle",
    { cx: 75, cy: 38, r: 20, fill: I.ink, stroke: I.ink, "stroke-width": 3.5 },
    big,
  );
  M.set([...barEls, fiveLine, fiveLab, brk], { opacity: 0 });
  const tCrit = T.word(3, "criterion");
  M.appear(tl, [ck, ct], tCrit - 0.3, { dur: 0.5, stagger: 0.1 });
  tl.set(bars.d, { opacity: 1 }, tCrit);
  barEls.forEach((r, k) => tl.to(r, { opacity: 1 }, tCrit + 0.2 + k * 0.22, { dur: 0.2 }));
  tl.to([fiveLine, fiveLab], { opacity: 1 }, T.word(3, "five") - 0.05, { dur: 0.3 });
  const tTwo = T.word(3, "two");
  tl.set(barEls.slice(5), { fill: I.gold }, tTwo);
  tl.to(brk, { opacity: 1 }, tTwo, { dur: 0.3 });
  tl.set(bigLamp, { fill: I.ground }, T.word(3, "running") + 0.1);
  const tChart = T.start(4) - 0.2;
  M.vanish(tl, crit, tChart - 0.35, { dur: 0.35 });

  // the poster's curves, drawn as the count runs
  const px0 = 170;
  const px1 = 1000;
  const py0 = 1020;
  const py1 = 1380;
  const X = (sess) => px0 + ((px1 - px0) * sess) / 24;
  const Y = (f) => py1 - (py1 - py0) * f;
  const ch = svgLayer(scene, W, 1620, 0, 0);
  M.set(ch.d, { opacity: 0 });
  els.push(ch.d);
  const axes = M.svg(
    "path",
    {
      d: `M${px0} ${py0 - 10} V${py1} H${px1 + 10}`,
      stroke: I.ink,
      "stroke-width": 3,
      fill: "none",
    },
    ch.s,
  );
  const grid = M.svg(
    "path",
    { d: `M${px0} ${Y(0.5)} H${px1}`, stroke: I.hair, "stroke-width": 2, fill: "none" },
    ch.s,
  );
  const tk = [];
  for (let k = 0; k <= 24; k += 4)
    tk.push(
      M.svg(
        "text",
        {
          x: X(k),
          y: py1 + 46,
          "text-anchor": "middle",
          "font-size": 34,
          "font-family": FONT,
          fill: I.ink,
          text: String(k),
        },
        ch.s,
      ),
    );
  for (const f of [0, 50, 100])
    tk.push(
      M.svg(
        "text",
        {
          x: px0 - 16,
          y: Y(f / 100) + 12,
          "text-anchor": "end",
          "font-size": 34,
          "font-family": FONT,
          fill: I.ink,
          text: String(f),
        },
        ch.s,
      ),
    );
  const yLab = label(scene, "Still pressing (%)", { x: 60, y: 946, color: "var(--muted)" });
  const xLab = label(scene, "Unrewarded session", {
    x: (px0 + px1) / 2,
    y: py1 + 66,
    align: "center",
    width: 600,
    color: "var(--muted)",
  });
  els.push(yLab, xLab);
  const curve = (exits, color) =>
    M.svg(
      "path",
      { d: "", stroke: color, "stroke-width": 6, fill: "none", "stroke-linejoin": "miter" },
      ch.s,
    );
  const cA = curve(ABRUPT, I.ink);
  const cB = curve(THINNED, I.gold);
  const stepPath = (exits, upto) => {
    let d = `M${X(0)} ${Y(1)}`;
    let f = 1;
    for (let k = 1; k <= Math.floor(upto); k++) {
      d += ` H${X(k)}`;
      const g = still(exits, k);
      if (g !== f) d += ` V${Y(g)}`;
      f = g;
    }
    d += ` H${X(upto)}`;
    return d;
  };
  tl.set(ch.d, { opacity: 1 }, tChart);
  M.prepDraw([axes]);
  M.drawOn(tl, [axes], tChart, 0.6);
  tl.set(grid, { opacity: 0 }, 0);
  tl.to(grid, { opacity: 1 }, tChart + 0.4, { dur: 0.4 });
  M.set(tk, { opacity: 0 });
  tl.to(tk, { opacity: 1 }, tChart + 0.3, { dur: 0.4 });
  M.appear(tl, [yLab, xLab], tChart + 0.3, { dur: 0.4 });

  // the count: keyed to the words that name it
  const sess = keyed([
    [T.start(4) + 0.4, 0],
    [T.word(4, "six"), 6],
    [T.word(4, "thirteen"), 13],
    [T.word(4, "fourteen"), 14],
    [T.word(4, "close"), 24],
  ]);
  const tGold = T.word(4, "close");
  tl.draw((t) => {
    const v = t < tChart ? 0 : sess(t);
    cNum.textContent = String(Math.floor(v + 1e-6));
    cA.setAttribute("d", stepPath(ABRUPT, v));
    cB.setAttribute("d", stepPath(THINNED, v));
    const whole = Math.floor(v + 1e-6);
    for (const c of cells) {
      const outNow = t >= tChart && c.exit <= whole;
      c.lamp.setAttribute("fill", outNow ? I.ground : c.gold ? I.gold : I.ink);
      c.lamp.setAttribute("stroke", outNow ? I.muted : c.gold ? I.gold : I.ink);
      c.box.setAttribute(
        "stroke",
        outNow ? I.muted : !outNow && c.gold && t >= tGold ? I.gold : I.ink,
      );
      c.box.setAttribute("stroke-width", !outNow && c.gold && t >= tGold ? 5 : 2.5);
    }
  });

  // the medians and the close, on their words
  const mark = (sx, f, txt, gold, at, { dx = 0, dy = -64, align = "center" } = {}) => {
    const col = gold ? I.gold : I.ink;
    const v = M.svg(
      "path",
      {
        d: `M${X(sx)} ${Y(f)} V${py1}`,
        stroke: col,
        "stroke-width": 3,
        "stroke-dasharray": "8 7",
        fill: "none",
        opacity: 0,
      },
      ch.s,
    );
    const dot = M.svg("circle", { cx: X(sx), cy: Y(f), r: 10, fill: col, opacity: 0 }, ch.s);
    M.set([v, dot], { opacity: 0 });
    tl.to([v, dot], { opacity: 1 }, at, { dur: 0.3 });
    const lb = label(scene, txt, {
      x: X(sx) + dx,
      y: Y(f) + dy,
      align,
      width: 400,
      size: 36,
      weight: 500,
      color: gold ? "var(--video-accent)" : "var(--video-text)",
    });
    M.appear(tl, lb, at + 0.05, { dur: 0.4, y: 10 });
    els.push(lb);
  };
  mark(6, 0.5, "Median 6", false, T.word(4, "six") + 0.05, { dx: -18, dy: 12, align: "right" });
  const all13 = label(scene, "All by 13", { x: X(13) + 14, y: Y(0) - 52, size: 36, weight: 500 });
  M.appear(tl, all13, T.word(4, "thirteen") + 0.1, { dur: 0.4, y: 10 });
  els.push(all13);
  mark(14, 0.5, "Median 14", true, T.word(4, "fourteen") + 0.05, { dx: 20, align: "left" });
  const four = label(scene, "4 of 24 still pressing at close", {
    x: px1,
    y: Y(0.99),
    align: "right",
    width: 330,
    size: 36,
    weight: 500,
    wrap: true,
    color: "var(--video-accent)",
  });
  const fourLead = M.svg(
    "path",
    { d: `M${X(23)} ${Y(0.74)} V${Y(4 / 24) - 12}`, stroke: I.gold, "stroke-width": 3, fill: "none" },
    ch.s,
  );
  M.prepDraw([fourLead]);
  M.drawOn(tl, [fourLead], tGold + 0.2, 0.4);
  M.appear(tl, four, tGold + 0.1, { dur: 0.4, y: 10 });
  els.push(four);

  // more than doubled: the gap between the medians, bracketed
  const tSo = T.start(5);
  const gap = M.svg(
    "path",
    {
      d: `M${X(6)} ${Y(0.5) - 34} V${Y(0.5) - 50} H${X(14)} V${Y(0.5) - 34}`,
      stroke: I.gold,
      "stroke-width": 4,
      fill: "none",
    },
    ch.s,
  );
  M.prepDraw([gap]);
  M.drawOn(tl, [gap], tSo + 0.3, 0.6);
  return els;
}

// 4. the session, lifted out of the chamber: where in thirty minutes the
// presses fall
export function session({ t0, t1, tl, T, S, W, scene }) {
  const I = inks(S);
  const els = [];
  const k1 = kicker(scene, "One 30-min session", { x: W / 2, y: 40, align: "center", width: 900 });
  const logged = label(scene, "Press times logged to 10 ms", {
    x: W / 2,
    y: 92,
    align: "center",
    width: 900,
    color: "var(--muted)",
  });
  els.push(k1, logged);
  const R = 370;
  const dl = dial(scene, I, {
    cx: W / 2,
    cy: 650,
    r: R,
    nums: [0, 5, 10, 15, 20, 25],
    fs: 36,
    out: true,
    stroke: 4,
  });
  els.push(dl.d);
  M.prepDraw([dl.face]);
  tl.set(dl.d, { opacity: 1 }, t0);
  M.drawOn(tl, [dl.face], t0, 0.8, 0, "in-out-cubic");
  M.set([dl.ticks, dl.hand, dl.hub, ...dl.labels], { opacity: 0 });
  tl.to([dl.ticks, ...dl.labels], { opacity: 1 }, t0 + 0.4, { dur: 0.5 });
  tl.to([dl.hand, dl.hub], { opacity: 1 }, t0 + 0.6, { dur: 0.3 });
  M.appear(tl, k1, t0, { dur: 0.5 });
  M.appear(tl, logged, T.word(5, "logged") - 0.1, { dur: 0.5 });

  // one hundred presses, stacked by half-minute from the rim inwards:
  // 9 in the first two minutes, then 64
  const BINS = 60;
  const alloc = (inFirst, total, tau) => {
    const n = Array(BINS).fill(0);
    const split = [Math.ceil(inFirst / 4), Math.ceil((inFirst - Math.ceil(inFirst / 4)) / 3)];
    let left = inFirst;
    for (let b = 0; b < 4; b++) {
      const v = b === 0 ? split[0] : Math.min(left, Math.ceil(left / (4 - b)));
      n[b] = v;
      left -= v;
    }
    const rest = total - inFirst;
    const w = Array.from(
      { length: BINS - 4 },
      (_, k) => Math.exp(-k / tau) * (0.75 + 0.5 * M.hash(k + tau)),
    );
    const sw = w.reduce((a, x) => a + x, 0);
    const raw = w.map((x) => (rest * x) / sw);
    const fl = raw.map(Math.floor);
    let rem = rest - fl.reduce((a, x) => a + x, 0);
    raw
      .map((x, k) => [x - fl[k], k])
      .sort((a, b) => b[0] - a[0])
      .forEach(([, k]) => {
        if (rem > 0) {
          fl[k]++;
          rem--;
        }
      });
    fl.forEach((v, k) => (n[k + 4] = v));
    return n;
  };
  const nA = alloc(9, 100, 34);
  const nB = alloc(64, 100, 14);
  const slots = (n) => n.flatMap((v, b) => Array.from({ length: v }, (_, j) => ({ b, j })));
  const sA = slots(nA);
  const sB = slots(nB);
  // the 9 early presses stay; of the rest, 55 move in and 36 settle outside
  const inA = sA.filter((p) => p.b < 4);
  const outA = sA.filter((p) => p.b >= 4);
  const inB = sB.filter((p) => p.b < 4);
  const outB = sB.filter((p) => p.b >= 4);
  const movers = outA.map((p, i) => ({ p, i })).sort((a, b) => M.hash(a.i + 5) - M.hash(b.i + 5));
  const toIn = movers.slice(0, 55).sort((a, b) => a.p.b - b.p.b);
  const stay = movers.slice(55).sort((a, b) => a.p.b - b.p.b);
  const pairs = [
    ...inA.map((p, i) => [p, inB[i]]),
    ...toIn.map((m, i) => [m.p, inB[inA.length + i]]),
    ...stay.map((m, i) => [m.p, outB[i]]),
  ];
  const rim = R - 24;
  const stepR = 11.5;
  const pos = ({ b, j }) => dl.pt((b + 0.5) / 2, rim - j * stepR);
  const dots = pairs.map(([a, bb], i) => {
    const c = M.svg("circle", { r: 5, fill: I.ink, opacity: 0 }, dl.s);
    return { c, a: pos(a), b: pos(bb), early: a.b < 4, late: bb.b < 4, t: (a.b + 0.5) / 2, i };
  });

  // the hand sweeps once, laying the first session's presses down
  const sw0 = T.word(5, "times");
  const sw1 = sw0 + 2.4;
  const mv0 = T.word(6, "last") + 0.1;
  const mv1 = mv0 + 1.3;
  const tNine = T.word(6, "nine");
  const tSixty = T.word(6, "sixty-four");
  tl.draw((t) => {
    const hm = t < sw0 ? 0 : t < sw1 ? (30 * (t - sw0)) / (sw1 - sw0) : 30;
    dl.setHand(hm % 30);
    for (const d of dots) {
      const shown = t >= sw0 + ((sw1 - sw0) * d.t) / 30;
      const u = smooth(M.clamp((t - mv0 - 0.4 * M.hash(d.i)) / (mv1 - mv0 - 0.4), 0, 1));
      const x = d.a[0] + (d.b[0] - d.a[0]) * u;
      const y = d.a[1] + (d.b[1] - d.a[1]) * u;
      d.c.setAttribute("cx", x.toFixed(1));
      d.c.setAttribute("cy", y.toFixed(1));
      d.c.setAttribute("opacity", shown && !(d.late && t >= tLift) ? 1 : 0);
      const goldNow = (t >= tNine && t < mv0 && d.early) || (t >= tSixty - 0.1 && d.late);
      d.c.setAttribute("fill", goldNow ? I.gold : I.ink);
    }
  });
  // the first two minutes, marked, then lit
  tl.set(dl.wedge, { strokeOpacity: 1 }, tNine - 0.1);
  tl.to(dl.wedge, { fillOpacity: 0.16 }, tNine - 0.1, { dur: 0.4 });

  // the readouts
  const colL = 70;
  const colR = 580;
  const rY = 1110;
  const fl = label(scene, "First unrewarded session", {
    x: colL,
    y: rY,
    width: 440,
    wrap: true,
    color: "var(--muted)",
  });
  const fn = label(scene, "9%", { x: colL, y: rY + 92, size: 120, weight: 300 });
  const ll = label(scene, "Final three sessions before criterion", {
    x: colR,
    y: rY,
    width: 440,
    wrap: true,
    color: "var(--muted)",
  });
  const ln = label(scene, "64%", {
    x: colR,
    y: rY + 92,
    size: 120,
    weight: 300,
    color: "var(--video-accent)",
  });
  const unit = label(scene, "of presses in the first 2 min", {
    x: W / 2,
    y: rY + 250,
    align: "center",
    width: 900,
  });
  const alike = label(scene, "Groups alike", {
    x: colR,
    y: rY + 320,
    size: 36,
    weight: 600,
    color: "var(--video-accent)",
  });
  els.push(fl, fn, ll, ln, unit, alike);
  M.appear(tl, fl, sw0, { dur: 0.4 });
  M.appear(tl, [fn, unit], tNine, { dur: 0.4, stagger: 0.2 });
  M.appear(tl, ll, T.word(6, "last") - 0.1, { dur: 0.4 });
  M.appear(tl, ln, tSixty, { dur: 0.4 });
  M.appear(tl, alike, T.word(6, "both"), { dur: 0.4 });

  // the opening wedge lifts out of the dial, enlarged in gold
  const lift = M.svg("g", { opacity: 0 }, dl.s);
  const c = dl.c;
  M.svg(
    "path",
    {
      d: dl.wedge.getAttribute("d"),
      fill: I.gold,
      "fill-opacity": 0.22,
      stroke: I.gold,
      "stroke-width": 5,
    },
    lift,
  );
  const liftDots = dots
    .filter((d) => d.late)
    .map((d) => M.svg("circle", { cx: d.b[0], cy: d.b[1], r: 5, fill: I.gold }, lift));
  const tLift = T.word(6, "both") - 0.2;
  const dir = [Math.sin((Math.PI * 2) / 30), -Math.cos((Math.PI * 2) / 30)];
  tl.draw((t) => {
    const p = smooth(M.clamp((t - tLift) / 0.9, 0, 1));
    const k = 1 + 0.22 * p;
    const dx = dir[0] * 50 * p;
    const dy = dir[1] * 50 * p;
    lift.setAttribute(
      "transform",
      `translate(${(c + dx).toFixed(1)} ${(c + dy).toFixed(1)}) scale(${k.toFixed(3)}) translate(${-c} ${-c})`,
    );
  });
  tl.set(lift, { opacity: 1 }, tLift);
  tl.to([k1, logged], { opacity: 0.3 }, tLift, { dur: 0.6 });
  tl.to([dl.face, dl.ticks, dl.hand, dl.hub, ...dl.labels], { opacity: 0.3 }, tLift, { dur: 0.6 });
  tl.set(dl.wedge, { opacity: 0 }, tLift);
  shared.dots = dots;
  return els;
}

// 5. a visit: two presses as the clock passes its first two minutes, then
// nothing for the rest of the session
export function visit({ b, t0, t1, tl, T, S, W, scene, img }) {
  const I = inks(S);
  const words =
    "By the end, pressing was a visit: once or twice on entry, then not again that session.";
  const box = M.layer(scene, 60, 176);
  box.setAttribute("data-layout-allow-occlusion", "");
  Object.assign(box.style, {
    width: `${W - 120}px`,
    fontSize: "52px",
    fontWeight: "300",
    lineHeight: "1.25",
    textWrap: "balance",
  });
  const said = T.line(b.line).words;
  const norm = (x) => x.toLowerCase().replace(/[^a-z0-9']/g, "");
  let k = 0;
  const spans = words.split(" ").map((w) => {
    const sp = M.el("span", { text: `${w} ` }, box);
    if (w === "a" || w === "visit:") sp.classList.add("gold");
    const j = said.findIndex((x, n) => n >= k && norm(x.w) === norm(w));
    let at = t0 + 0.3;
    if (j >= 0) {
      k = j + 1;
      at = said[j].start;
    }
    M.set(sp, { opacity: 0.18 });
    tl.to(sp, { opacity: 1 }, at, { dur: 0.35 });
    return sp;
  });
  M.set(box, { opacity: 0 });
  M.appear(tl, box, t0, { dur: 0.5 });
  const src = label(scene, "The Lever Still Gets a Visit", {
    x: 60,
    y: 520,
    size: 30,
    weight: 600,
    spacing: "0.08em",
    upper: true,
    color: "var(--video-accent-2)",
  });
  M.appear(tl, src, t0 + 0.4, { dur: 0.4 });

  const s = 0.9;
  const ch = chamber(scene, tl, I, { x: (W - CW * s) / 2, y: 590, s, drawn: true });
  M.appear(tl, ch.d, t0 + 0.1, { dur: 0.5 });
  ch.st.valveOff = 0;
  const dl = dial(scene, I, { cx: 300, cy: 1440, r: 112, nums: [0, 10, 20], fs: 30 });
  const cnt = counterBox(scene, I, { x: 610, y: 1370, w: 300, h: 140 });
  M.appear(tl, [dl.d, cnt.box], t0 + 0.2, { dur: 0.5, stagger: 0.1 });
  tl.set(dl.wedge, { fillOpacity: 0.25, strokeOpacity: 1 }, t0);
  // the clock: slow through the first two minutes, then on to thirty
  const c0 = T.word(7, "once") - 0.5;
  const c1 = T.word(7, "entry") + 0.3;
  const c2 = T.end(7) + 0.2;
  const presses = [T.word(7, "once"), T.word(7, "twice")];
  ch.st.presses.push(...presses);
  const clock = keyed([
    [c0, 0],
    [c1, 2],
    [c2, 30],
  ]);
  tl.draw((t) => {
    dl.setHand(Math.min(29.99, clock(t)));
    cnt.num.textContent = String(presses.filter((p) => p <= t).length);
  });
  const chip = speaker(scene, img, b.speaker, b.speakerName, tl, t0 + 0.1);
  return [box, src, ch.d, dl.d, cnt.box, chip];
}

// 6. score after minute two only: the opening wedge cut out, and the thinned
// median five sessions sooner
export function sooner({ b, t0, t1, tl, T, S, W, scene, img }) {
  const I = inks(S);
  const R = 270;
  const dl = dial(scene, I, {
    cx: W / 2,
    cy: 490,
    r: R,
    nums: [0, 10, 20],
    fs: 34,
    out: true,
    stroke: 4,
  });
  M.appear(tl, dl.d, t0 + 0.1, { dur: 0.5 });
  // the wedge, hatched and pulled away
  const cut = M.svg("g", { opacity: 0 }, dl.s);
  const id = `cut-${++uid}`;
  const cp = M.svg("clipPath", { id }, M.svg("defs", {}, dl.s));
  M.svg("path", { d: dl.wedge.getAttribute("d") }, cp);
  let hd = "";
  for (let k = -400; k < 400; k += 13)
    hd += `M${dl.c + k} ${dl.c + 200} L${dl.c + k + 400} ${dl.c - 400} `;
  M.svg("path", { d: hd, stroke: I.rule, "stroke-width": 1.6, "clip-path": `url(#${id})` }, cut);
  M.svg(
    "path",
    { d: dl.wedge.getAttribute("d"), fill: "none", stroke: I.ink, "stroke-width": 3 },
    cut,
  );
  const slice = M.svg(
    "path",
    {
      d: dl.wedge.getAttribute("d"),
      fill: I.gold,
      "fill-opacity": 0.3,
      stroke: I.gold,
      "stroke-width": 4,
    },
    dl.s,
  );
  const tCut = T.word(8, "minute");
  tl.set(cut, { opacity: 1 }, tCut);
  const dir = [Math.sin((Math.PI * 2) / 30), -Math.cos((Math.PI * 2) / 30)];
  tl.fromTo(
    slice,
    { x: 0, y: 0, opacity: 1 },
    { x: dir[0] * 140, y: dir[1] * 140, opacity: 0 },
    tCut,
    { dur: 0.9, ease: "in-cubic" },
  );
  const sc = label(scene, "Scored on presses after minute 2 only", {
    x: W / 2,
    y: 870,
    align: "center",
    width: 960,
    size: 44,
    weight: 400,
  });
  M.appear(tl, sc, tCut + 0.2, { dur: 0.4 });

  // the session rule, the thinned median and five sessions back from it
  const x0 = 90;
  const x1 = 990;
  const ry = 1330;
  const X = (sv) => x0 + ((x1 - x0) * sv) / 24;
  const rl = svgLayer(scene, W, 1620, 0, 0);
  M.set(rl.d, { opacity: 0 });
  let td = `M${x0} ${ry} H${x1} `;
  for (let k = 0; k <= 24; k++) td += `M${X(k)} ${ry} V${ry + (k % 4 === 0 ? 22 : 12)} `;
  M.svg("path", { d: td, stroke: I.ink, "stroke-width": 4, fill: "none" }, rl.s);
  for (let k = 0; k <= 24; k += 4)
    M.svg(
      "text",
      {
        x: X(k),
        y: ry + 70,
        "text-anchor": "middle",
        "font-size": 38,
        "font-family": FONT,
        fill: I.ink,
        text: String(k),
      },
      rl.s,
    );
  const rlab = label(scene, "Unrewarded session", {
    x: W / 2,
    y: ry + 100,
    align: "center",
    width: 600,
    color: "var(--muted)",
  });
  const thin = label(scene, "Thinned", { x: x0, y: 1060, size: 52, color: "var(--video-accent)" });
  const med = M.svg("circle", { cx: X(14), cy: ry, r: 16, fill: I.gold }, rl.s);
  const medLab = label(scene, "Median 14", {
    x: X(14),
    y: ry - 104,
    align: "center",
    width: 300,
    size: 40,
    weight: 500,
    color: "var(--video-accent)",
  });
  const tThin = T.word(8, "thinned");
  tl.set(rl.d, { opacity: 1 }, tThin - 0.3);
  M.set(med, { opacity: 0 });
  tl.to(med, { opacity: 1 }, tThin, { dur: 0.3 });
  M.appear(tl, [thin, rlab, medLab], tThin - 0.3, { dur: 0.4, stagger: 0.1 });
  const brk = M.svg(
    "path",
    {
      d: `M${X(14)} ${ry - 34} V${ry - 50} H${X(9)} V${ry - 34}`,
      stroke: I.gold,
      "stroke-width": 5,
      fill: "none",
    },
    rl.s,
  );
  M.prepDraw([brk]);
  const tFive = T.word(8, "five");
  M.drawOn(tl, [brk], tFive - 0.1, 0.6, 0, "in-out-cubic");
  const five = label(scene, "5 sessions sooner", {
    x: (X(9) + X(14)) / 2,
    y: ry - 170,
    align: "center",
    width: 500,
    size: 44,
    weight: 500,
    color: "var(--video-accent)",
  });
  M.appear(tl, five, tFive + 0.2, { dur: 0.4 });
  // the median label moves up out of the bracket's way
  tl.to(medLab, { x: `+=${150}` }, tFive - 0.1, { dur: 0.5, ease: "in-out-cubic" });
  const chip = speaker(scene, img, b.speaker, b.speakerName, tl, t0 + 0.1);
  return [dl.d, sc, rl.d, rlab, thin, medLab, five, chip];
}
