// Calling It at the Lamp, explained: five scenes on one UV cabinet. The 214
// readings are the poster's own chart (data.json, read from its vector data):
// each mark is one of its points, in its column, at the time of day the chart
// places it. The replay runs the working day 09:00--21:00 in a few seconds and
// drops every reading into its column as the clock passes its time, so the
// tallies end on the poster's counts (214 read, 55 disputed, 19 at the lamp, 36
// overnight) because they are its points. The cabinet, the plates, the log card
// and the tallies are schematic.
import * as M from "./kit/motion/motion.js";
import * as C from "./kit/motion/canvas.js";
import { text } from "./kit/beats.js";

const ink = "var(--video-text)";
const gold = "var(--video-accent)";
const rule = "var(--rule)";
const muted = "var(--muted)";
const hair = "var(--hairline)";
const ground = "var(--video-ground)";

// what one scene hands the next (the builds run in order, the draws after all)
const X = {};

export async function load() {
  return await fetch("data.json").then((r) => r.json());
}

// ------------------------------------------------------------------ helpers
const css = (S, name) => getComputedStyle(S.root).getPropertyValue(name).trim();
const hidden = (els) => M.set(els, { opacity: 0 });

function svgLayer(parent, w, h, x = 0, y = 0) {
  const box = M.layer(parent, x, y);
  const s = M.svg("svg", { width: w, height: h, viewBox: `0 0 ${w} ${h}` }, box);
  Object.assign(s.style, { position: "absolute", left: "0", top: "0", overflow: "visible" });
  return { box, s };
}
function shape(parent, tag, attrs, style = {}) {
  const e = M.svg(tag, attrs, parent);
  Object.assign(e.style, style);
  return e;
}
function label(parent, s, x, y, { size = 36, weight = 400, color = ink, anchor = "start" } = {}) {
  const e = M.svg("text", { x, y, "text-anchor": anchor, text: s }, parent);
  Object.assign(e.style, { fontSize: `${size}px`, fontWeight: weight, fill: color });
  return e;
}
// a path drawn on by its dash
function drawable(e) {
  e.setAttribute("pathLength", 1);
  Object.assign(e.style, { strokeDasharray: "1 2", strokeDashoffset: "1" });
  return e;
}
const drawIn = (tl, els, t, dur = 0.6, stagger = 0) =>
  tl.to(els, { strokeDashoffset: 0 }, t, { dur, stagger, ease: "out-cubic" });
const hhmm = (h) => {
  const m = Math.min(Math.round(h * 60), 21 * 60);
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
};

// the researcher speaking, top left: headshot, name and school
function speaker(scene, A, img, ref, x = 60, y = 36) {
  const who = A.people[ref.headshot];
  const box = M.layer(scene, x, y);
  const face = img(ref);
  face.classList.add("headshot");
  Object.assign(face.style, {
    position: "absolute",
    left: "0px",
    top: "0px",
    width: "120px",
    height: "120px",
  });
  box.appendChild(face);
  const name = M.el("div", { text: who.name }, box);
  Object.assign(name.style, {
    position: "absolute",
    left: "146px",
    top: "6px",
    fontSize: "42px",
    fontWeight: "400",
    whiteSpace: "nowrap",
  });
  const school = M.el("div", { text: who.school }, box);
  Object.assign(school.style, {
    position: "absolute",
    left: "146px",
    top: "62px",
    fontSize: "34px",
    whiteSpace: "nowrap",
    color: "var(--video-text-2)",
  });
  hidden(box);
  return box;
}

// ------------------------------------------------------------- the cabinet
// A UV viewing cabinet, front on: the lamp housing with its tube, the opening,
// the shelf. k scales the drawing; strokes keep their weight. With `plate`, a
// TLC plate on the shelf: pencil baseline and front, three lanes, the
// starting material's spot in lanes 1 and 2, the product's in 2 and 3.
function cabinet(parent, k, x, y, { plate = false } = {}) {
  const w = 860 * k;
  const h = 1100 * k;
  const { box, s } = svgLayer(parent, w, h, x, y);
  const sw = (n) => `${Math.max(1.6, n * Math.sqrt(k))}px`;
  const c = { box, s, w, h, k };
  c.beam = shape(
    s,
    "polygon",
    {
      points: `${160 * k},${130 * k} ${700 * k},${130 * k} ${790 * k},${1010 * k} ${70 * k},${1010 * k}`,
    },
    { fill: gold, opacity: 0 },
  );
  c.lines = [
    shape(
      s,
      "rect",
      { x: 0, y: 0, width: w, height: h - 40 * k, rx: 18 * k },
      { fill: "none", stroke: rule, strokeWidth: sw(4) },
    ),
    shape(
      s,
      "path",
      { d: `M 0 ${180 * k} L ${w} ${180 * k}` },
      { fill: "none", stroke: rule, strokeWidth: sw(3) },
    ),
    shape(
      s,
      "rect",
      { x: 60 * k, y: 180 * k, width: 740 * k, height: 830 * k },
      { fill: "none", stroke: muted, strokeWidth: sw(2) },
    ),
    shape(
      s,
      "path",
      {
        d: `M ${90 * k} ${h - 40 * k} L ${90 * k} ${h} M ${w - 90 * k} ${h - 40 * k} L ${w - 90 * k} ${h}`,
      },
      { fill: "none", stroke: rule, strokeWidth: sw(5) },
    ),
  ];
  c.tube = shape(
    s,
    "rect",
    { x: 150 * k, y: 70 * k, width: 560 * k, height: 50 * k, rx: 25 * k },
    { fill: ground, stroke: ink, strokeWidth: sw(3) },
  );
  c.tubeOn = shape(
    s,
    "rect",
    { x: 150 * k, y: 70 * k, width: 560 * k, height: 50 * k, rx: 25 * k },
    { fill: gold, stroke: ink, strokeWidth: sw(3), opacity: 0 },
  );
  // the plate's slot, the centre of the shelf, in the layer's coordinates
  c.slot = { x: 430 * k, y: 760 * k };
  if (plate) {
    const g = M.svg("g", {}, s);
    const px = 290 * k;
    const py = 330 * k;
    const pw = 280 * k;
    const phh = 650 * k;
    const base = py + phh - 64 * k;
    const front = py + 50 * k;
    const lanes = [px + 62 * k, px + 140 * k, px + 218 * k];
    const rf = (f) => base - (base - front) * f;
    shape(
      g,
      "rect",
      { x: px, y: py, width: pw, height: phh },
      { fill: ground, stroke: rule, strokeWidth: sw(2.5) },
    );
    c.glow = shape(g, "rect", { x: px, y: py, width: pw, height: phh }, { fill: gold, opacity: 0 });
    shape(
      g,
      "path",
      {
        d: `M ${px + 16 * k} ${base} L ${px + pw - 16 * k} ${base} M ${px + 16 * k} ${front} L ${px + pw - 16 * k} ${front}`,
      },
      { fill: "none", stroke: muted, strokeWidth: sw(2), strokeDasharray: "10 8" },
    );
    lanes.forEach((lx) => shape(g, "circle", { cx: lx, cy: base, r: 5 * k }, { fill: muted }));
    const spot = (lx, f, rx = 22, ry = 14) =>
      shape(g, "ellipse", { cx: lx, cy: rf(f), rx: rx * k, ry: ry * k }, { fill: ink, opacity: 0 });
    c.spots = [
      spot(lanes[0], 0.64, 20, 13),
      spot(lanes[1], 0.64, 20, 13),
      spot(lanes[1], 0.36, 20, 13),
      spot(lanes[2], 0.36, 22, 14),
    ];
    c.plate = g;
  }
  return c;
}
function lampOn(tl, c, t) {
  tl.to(c.tubeOn, { opacity: 1 }, t, { dur: 0.25, ease: "out-quad" });
  tl.to(c.beam, { opacity: 0.12 }, t + 0.05, { dur: 0.35, ease: "out-quad" });
}

// ------------------------------------------------------------ 1. the lamp
// The cabinet, large. A plate slides in on "plate"; the lamp comes on on
// "lamp", the plate glows and its spots show dark; the call is stamped on
// "says". Its elements stay up into the next scene, which takes them over.
export function lamp({ b, t0, tl, W, scene, cue }) {
  const k = 1;
  const x = (W - 860 * k) / 2;
  const c = cabinet(scene, k, x, 170, { plate: true });
  hidden(c.box);
  tl.to(c.box, { opacity: 1 }, t0, { dur: 0.5 });
  M.set(c.lines, {});
  // the plate comes up from below the frame onto the shelf
  M.set(c.plate, { opacity: 0 });
  const tp = cue(b.at) - 0.3;
  tl.fromTo(c.plate, { opacity: 0, y: -70 }, { opacity: 1, y: 0 }, tp, { dur: 0.7, ease: "out-cubic" });
  const tLamp = cue(b.lamp) - 0.1;
  lampOn(tl, c, tLamp);
  tl.to(c.glow, { opacity: 0.85 }, tLamp + 0.1, { dur: 0.3 });
  tl.to(c.spots, { opacity: 1 }, cue(b.spots) - 0.45, { dur: 0.3, stagger: 0.12 });

  // the call, stamped beneath
  const stamp = text(scene, "", "Called finished", {
    width: "520px",
    textAlign: "center",
    fontSize: "60px",
    fontWeight: "400",
    padding: "14px 0 18px",
    border: "4px solid var(--video-text)",
    borderRadius: "8px",
  });
  M.set(stamp, { x: (W - 520) / 2, y: 170 + 1100 + 50, rotation: -3, opacity: 0 });
  const ts = cue(b.call) - 0.1;
  tl.fromTo(stamp, { opacity: 0, scale: 1.25 }, { opacity: 1, scale: 1 }, ts, {
    dur: 0.3,
    ease: "out-quad",
  });
  stamp.style.transformOrigin = "50% 50%";
  X.lamp = { c, stamp };
  return [];
}

// ------------------------------------------------------------- 2. the log
// The cabinet steps up to the corner and the log card comes in: the four
// fields the poster logged for every reading, each written on as it is said,
// the stamped call flying into "What was said". Cards stack behind it while
// the count climbs to 214.
export function log({ b, t0, t1, tl, T, A, W, H, scene, img, cue }) {
  const L = X.lamp;
  const out = [];
  // the big cabinet shrinks towards the corner as the small one takes over
  const kS = 0.26;
  const sx = W - 60 - 860 * kS;
  const sy = 40;
  tl.to(L.c.box, { x: sx, y: sy, scale: kS, opacity: 0 }, t0 + 0.1, {
    dur: 0.7,
    ease: "in-out-cubic",
  });
  const small = cabinet(scene, kS, sx, sy, { plate: true });
  hidden(small.box);
  M.set([small.tubeOn, small.glow, ...small.spots], { opacity: 1 });
  M.set(small.beam, { opacity: 0.12 });
  tl.to(small.box, { opacity: 1 }, t0 + 0.45, { dur: 0.35 });
  out.push(small.box);

  const who = speaker(scene, A, img, b.speaker);
  M.appear(tl, who, t0 + 0.3, { dur: 0.5, y: 12 });
  out.push(who);
  const months = text(scene, "kicker", "Eleven months\u2019 participant observation", {
    width: "620px",
    fontSize: "34px",
    lineHeight: "1.3",
    whiteSpace: "normal",
  });
  M.set(months, { x: 60, y: 200, opacity: 0 });
  const tMonths = Math.max(cue(b.at), t0 + 0.8);
  M.appear(tl, months, tMonths, { dur: 0.5, y: 10 });
  out.push(months);
  // a tally of the months, one mark each, drawn on up to "cabinet"
  const mt = svgLayer(scene, 400, 80, 60, 296);
  const monthMarks = Array.from({ length: 11 }, (_, i) => {
    const x = 6 + i * 26 + (M.hash(i + 7) - 0.5) * 4;
    const jy = (M.hash(i + 31) - 0.5) * 6;
    return drawable(
      shape(mt.s, "path", { d: `M ${x} ${4 + jy} Q ${x + 3} 26 ${x + (M.hash(i) - 0.5) * 4} ${50 + jy}` }, {
        fill: "none",
        stroke: gold,
        strokeWidth: "5px",
        strokeLinecap: "round",
      }),
    );
  });
  const tCab = cue("cabinet");
  drawIn(tl, monthMarks, tMonths + 0.2, 0.15, (tCab - tMonths - 0.2) / 11);
  tl.boil(monthMarks, { amp: 0.8, from: tMonths, to: t1 + 0.6 });
  out.push(mt.box);

  // the card and the stack behind it
  const cw = 900;
  const ch = 820;
  const cx0 = (W - cw) / 2;
  const cy0 = 400;
  const stackN = 12;
  const stack = Array.from({ length: stackN }, (_, i) => {
    const d = M.el("div", { class: "layer" }, scene);
    Object.assign(d.style, {
      width: `${cw}px`,
      height: `${ch}px`,
      background: "var(--video-ground)",
      boxShadow: "0 0 0 2px var(--hairline)",
    });
    const j = i + 1;
    M.set(d, {
      x: cx0 + (M.hash(j) - 0.5) * 30,
      y: cy0 - j * 5,
      rotation: (M.hash(j + 50) - 0.5) * 4,
      opacity: 0,
    });
    d.style.transformOrigin = "50% 50%";
    return d;
  }).reverse();
  out.push(...stack);
  const card = M.layer(scene, cx0, cy0);
  Object.assign(card.style, {
    width: `${cw}px`,
    height: `${ch}px`,
    background: "var(--video-ground)",
    boxShadow: "0 0 0 2px var(--rule)",
  });
  hidden(card);
  M.appear(tl, card, cue(b.at) + 0.1, { dur: 0.5, y: 30 });
  out.push(card);
  const fields = ["Who held the plate", "Who looked", "What was said", "What was done next"];
  const rowH = ch / 4;
  const { s } = svgLayer(card, cw, ch);
  const marks = fields.map((f, i) => {
    const y = i * rowH;
    if (i) shape(s, "path", { d: `M 0 ${y} L ${cw} ${y}` }, { stroke: hair, strokeWidth: "2px" });
    label(s, f, 40, y + 62, { size: 38, color: "var(--video-text-2)" });
    shape(
      s,
      "path",
      { d: `M 40 ${y + rowH - 34} L ${cw - 40} ${y + rowH - 34}` },
      { stroke: muted, strokeWidth: "1.6px", strokeDasharray: "3 7" },
    );
    if (i === 2) return null;
    // pencil handwriting: a run of loops along the rule, its length per field
    const len = [480, 300, 0, 620][i];
    let d = `M 46 ${y + rowH - 60}`;
    for (let x = 46; x < 46 + len; x += 26) {
      const hgt = 18 + 20 * M.hash(x + i * 97);
      d += ` C ${x + 6} ${y + rowH - 60 - hgt}, ${x + 18} ${y + rowH - 60 - hgt}, ${x + 14} ${y + rowH - 56} S ${x + 22} ${y + rowH - 46}, ${x + 26} ${y + rowH - 60}`;
    }
    return drawable(
      shape(
        s,
        "path",
        { d },
        {
          fill: "none",
          stroke: ink,
          strokeWidth: "3px",
          strokeLinecap: "round",
          strokeLinejoin: "round",
        },
      ),
    );
  });
  const wordAt = [b.fields[0], b.fields[1], b.fields[2], b.fields[3]].map((w) => cue(w));
  marks.forEach((m, i) => {
    if (m) drawIn(tl, m, wordAt[i] - 0.15, i === 3 ? 0.7 : 0.8);
  });
  tl.boil(marks.filter(Boolean), { amp: 0.8, from: cue(b.at), to: t1 + 0.6 });

  // the call, stamped, flies from the corner cabinet into its field
  const st = text(scene, "", "Called finished", {
    width: "330px",
    textAlign: "center",
    fontSize: "38px",
    fontWeight: "400",
    padding: "6px 0 8px",
    border: "3px solid var(--video-text)",
    borderRadius: "6px",
  });
  st.style.transformOrigin = "50% 50%";
  const fx = cx0 + 40;
  const fy = cy0 + 2 * rowH + 82;
  M.set(st, { x: sx + 20, y: sy + 330, scale: 0.6, rotation: -3, opacity: 0 });
  const tSaid = wordAt[2] - 0.35;
  tl.set(st, { opacity: 1 }, tSaid);
  tl.to(st, { x: fx, y: fy, scale: 1 }, tSaid, { dur: 0.55, ease: "in-out-cubic" });
  out.push(st);
  tl.to(L.stamp, { opacity: 0 }, t0 + 0.1, { dur: 0.4 });

  // the count
  const num = text(scene, "", "0", {
    width: `${W}px`,
    textAlign: "center",
    fontSize: "170px",
    fontWeight: "300",
    lineHeight: "1",
    color: gold,
    fontVariantNumeric: "tabular-nums",
  });
  const cap = text(scene, "", "plate readings logged at the cabinet", {
    width: `${W}px`,
    textAlign: "center",
    fontSize: "42px",
    fontWeight: "400",
  });
  M.set(num, { x: 0, y: cy0 + ch + 40, opacity: 0 });
  M.set(cap, { x: 0, y: cy0 + ch + 225, opacity: 0 });
  const tc = cue(b.count);
  const tEnd = cue("readings") + 0.3;
  M.appear(tl, [num, cap], tc - 0.1, { dur: 0.4, y: 16 });
  const e = M.ease("out-cubic");
  tl.draw((t) => {
    const p = M.clamp((t - tc) / (tEnd - tc), 0, 1);
    num.textContent = String(Math.round(214 * e(p)));
  });
  stack.forEach((d, i) => {
    const at = tc + ((tEnd - tc) * (stackN - 1 - i)) / stackN;
    tl.to(d, { opacity: 1 }, at, { dur: 0.15 });
  });
  out.push(num, cap);
  // clear a little after the last field is written, not before
  M.vanish(tl, out, Math.max(t1, wordAt[3] + 0.8), { dur: 0.4 });
  return [];
}

// ---------------------------------------------------------- 3. the replay
// The working day as a clock rail, the cabinet under it with its lamp on, and
// four trays, the poster's columns. Each reading enters the cabinet as the
// clock passes its chart time and drops into its tray; the tallies count what
// has landed. Then it freezes: the uncontested trays go, and the two disputed
// trays become the headline comparison, 36 overnight in gold.
const TRAYS = [
  { c: "finished", name: "Called finished" },
  { c: "notyet", name: "Called not yet" },
  { c: "overnight", name: "Disputed: overnight" },
  { c: "lamp", name: "Disputed: at lamp" },
];
const PL = { w: 16, h: 25 }; // a plate mark at scale 1
const FLY = 0.6;
// the comparison: [cx] for each disputed column, 4 plates a row, scale 2.1
const CMP = { lamp: 320, overnight: 760, base: 1360, s: 2.5, per: 4, px: 54, py: 82 };
// the clock scene's chart: hours up a vertical axis
const AX = { x: 210, y9: 1410, perH: 92, overnight: 480, lamp: 850, dx: 64, s: 1.15 };
const axY = (h) => AX.y9 - (h - 9) * AX.perH;

export function replay({ b, t0, t1, tl, T, A, W, H, S, scene, cue }) {
  const R = { readings: [] };
  const els = [];
  const tAll = cue(b.at);
  const rs = tAll + 0.6;
  const re = cue(b.disputed) + 0.25;
  const timeAt = (h) => rs + ((h - 9) / 12) * (re - rs);
  const tf = cue(b.lamp) - 0.15;
  const tGold = cue(b.overnight);

  // the clock: its readout and its rail
  const clock = text(scene, "", "09:00", {
    width: `${W}px`,
    textAlign: "center",
    fontSize: "92px",
    fontWeight: "300",
    lineHeight: "1",
    fontVariantNumeric: "tabular-nums",
  });
  M.set(clock, { x: 0, y: 26, opacity: 0 });
  tl.draw((t) => {
    clock.textContent = hhmm(9 + 12 * M.clamp((t - rs) / (re - rs), 0, 1));
  });
  const railX0 = 110;
  const railX1 = W - 110;
  const railY = 170;
  const rx = (h) => railX0 + ((h - 9) / 12) * (railX1 - railX0);
  const rail = svgLayer(scene, W, 300);
  const railLine = drawable(
    shape(
      rail.s,
      "path",
      { d: `M ${railX0} ${railY} L ${railX1} ${railY}` },
      {
        stroke: rule,
        strokeWidth: "3px",
      },
    ),
  );
  const ticks = [9, 12, 15, 18, 21].map((h) => {
    const g = M.svg("g", {}, rail.s);
    shape(
      g,
      "path",
      { d: `M ${rx(h)} ${railY - 12} L ${rx(h)} ${railY + 12}` },
      {
        stroke: rule,
        strokeWidth: "3px",
      },
    );
    label(g, hhmm(h), rx(h), railY + 54, {
      size: 34,
      anchor: "middle",
      color: "var(--video-text-2)",
    });
    return g;
  });
  hidden(ticks);
  const needle = svgLayer(scene, 40, 60, rx(9) - 20, railY - 40);
  shape(needle.s, "polygon", { points: "6,0 34,0 20,22" }, { fill: gold });
  shape(needle.s, "path", { d: "M 20 18 L 20 52" }, { stroke: gold, strokeWidth: "5px" });
  hidden(needle.box);
  drawIn(tl, railLine, t0 + 0.1, 0.7);
  M.appear(tl, ticks, t0 + 0.3, { dur: 0.4, y: 8, stagger: 0.07 });
  M.appear(tl, needle.box, rs - 0.4, { dur: 0.3, y: -10 });
  tl.to(needle.box, { x: rx(21) - 20 }, rs, { dur: re - rs, ease: "linear" });
  M.appear(tl, clock, t0 + 0.2, { dur: 0.4, y: 10 });
  els.push(clock, rail.box, needle.box);

  // the cabinet, its lamp on
  const kC = 0.36;
  const cab = cabinet(scene, kC, (W - 860 * kC) / 2, 290);
  M.set(cab.tubeOn, { opacity: 1 });
  M.set(cab.beam, { opacity: 0.12 });
  hidden(cab.box);
  tl.to(cab.box, { opacity: 1 }, t0 + 0.2, { dur: 0.5 });
  els.push(cab.box);
  const slot = { x: (W - 860 * kC) / 2 + cab.slot.x, y: 290 + cab.slot.y };

  // the trays
  const trayW = 224;
  const gap = (W - 120 - 4 * trayW) / 3;
  const trayX = (i) => 60 + i * (trayW + gap);
  const trayBase = 1200;
  const trayTop = 860;
  const trays = svgLayer(scene, W, H);
  const trayPaths = TRAYS.map((_, i) =>
    drawable(
      shape(
        trays.s,
        "path",
        {
          d: `M ${trayX(i)} ${trayTop} L ${trayX(i)} ${trayBase} L ${trayX(i) + trayW} ${trayBase} L ${trayX(i) + trayW} ${trayTop}`,
        },
        { fill: "none", stroke: rule, strokeWidth: "3px" },
      ),
    ),
  );
  drawIn(tl, trayPaths, t0 + 0.3, 0.6, 0.08);
  const names = TRAYS.map((tr, i) => {
    const n = text(scene, "", tr.name.replace(": ", ":\n"), {
      width: `${trayW + 20}px`,
      textAlign: "center",
      fontSize: "34px",
      lineHeight: "1.2",
      whiteSpace: "pre-line",
      color: i < 2 ? "var(--video-text-2)" : ink,
    });
    M.set(n, { x: trayX(i) - 10, y: trayBase + 18, opacity: 0 });
    return n;
  });
  // "Called finished" and "Called not yet" need no colon break
  names[0].textContent = "Called\nfinished";
  names[1].textContent = "Called\nnot yet";
  M.appear(tl, names, t0 + 0.5, { dur: 0.4, y: 10, stagger: 0.08 });
  els.push(trays.box, ...names);

  // the readings, each with its arrival, its tray slot, its comparison slot
  // and its place on the clock scene's chart
  const seen = {};
  const cols = 10;
  for (const r of A.data.readings) {
    const j = (seen[r.c] = (seen[r.c] ?? -1) + 1);
    const i = TRAYS.findIndex((tr) => tr.c === r.c);
    const tray = {
      x: trayX(i) + 12 + (j % cols) * 20 + PL.w / 2,
      y: trayBase - 8 - Math.floor(j / cols) * 31 - PL.h / 2,
    };
    let cmp = null;
    let ax = null;
    if (r.c === "lamp" || r.c === "overnight") {
      cmp = {
        x: CMP[r.c] + ((j % CMP.per) - (CMP.per - 1) / 2) * CMP.px,
        y: CMP.base - 6 - Math.floor(j / CMP.per) * CMP.py - (PL.h * CMP.s) / 2,
      };
      ax = { x: AX[r.c] + r.dx * AX.dx, y: axY(r.h) };
    }
    R.readings.push({ ...r, j, ta: timeAt(r.h), tray, cmp, ax });
  }

  // the tallies: totals at the foot, a count over each disputed tray
  const landed = (t, f) => R.readings.filter((r) => r.ta + FLY * 0.85 <= t && f(r)).length;
  const counter = (x, y, w, size, color) => {
    const n = text(scene, "", "0", {
      width: `${w}px`,
      textAlign: "center",
      fontSize: `${size}px`,
      fontWeight: "300",
      lineHeight: "1",
      color,
      fontVariantNumeric: "tabular-nums",
    });
    M.set(n, { x, y, opacity: 0 });
    return n;
  };
  const trayNum = {
    overnight: counter(trayX(2), trayTop - 76, trayW, 60, ink),
    lamp: counter(trayX(3), trayTop - 76, trayW, 60, ink),
  };
  M.appear(tl, Object.values(trayNum), t0 + 0.6, { dur: 0.4, y: 8 });
  const tot = [
    { k: "Readings", f: () => true, x: 110 },
    { k: "Disputed", f: (r) => r.c === "lamp" || r.c === "overnight", x: W / 2 + 50 },
  ].map((d) => {
    const n = counter(d.x, 1430, 380, 120, ink);
    const l = text(scene, "", d.k, { width: "380px", textAlign: "center", fontSize: "38px" });
    M.set(l, { x: d.x, y: 1384, opacity: 0 });
    M.appear(tl, [l, n], t0 + 0.7, { dur: 0.4, y: 8 });
    tl.draw((t) => {
      n.textContent = String(landed(t, d.f));
    });
    return [n, l];
  });
  tl.draw((t) => {
    trayNum.overnight.textContent = String(landed(t, (r) => r.c === "overnight"));
    trayNum.lamp.textContent = String(landed(t, (r) => r.c === "lamp"));
  });
  // "Fifty-five": the disputed total lights
  tl.to(tot[1][0], { color: gold }, re + FLY, { dur: 0.3 });
  els.push(...Object.values(trayNum), ...tot.flat());

  // the freeze: everything but the two disputed columns goes
  M.vanish(
    tl,
    [
      clock,
      rail.box,
      needle.box,
      cab.box,
      trays.box,
      ...names,
      ...Object.values(trayNum),
      ...tot.flat(),
    ],
    tf,
    { dur: 0.45 },
  );

  // the comparison's type
  const big = (s, color, cx, bottom) => {
    const n = text(scene, "", s, {
      width: "400px",
      textAlign: "center",
      fontSize: "160px",
      fontWeight: "300",
      lineHeight: "1",
      color,
      fontVariantNumeric: "tabular-nums",
    });
    M.set(n, { x: cx - 200, y: bottom - 150, opacity: 0 });
    return n;
  };
  const top19 = CMP.base - Math.ceil(19 / CMP.per) * CMP.py;
  const top36 = CMP.base - Math.ceil(36 / CMP.per) * CMP.py;
  const n19 = big("19", ink, CMP.lamp, top19 - 30);
  const n36 = big("36", gold, CMP.overnight, top36 - 30);
  const lab = [
    ["Disputed:\nat lamp", CMP.lamp],
    ["Disputed:\novernight", CMP.overnight],
  ].map(([s, cx]) => {
    const l = text(scene, "", s, {
      width: "400px",
      textAlign: "center",
      fontSize: "42px",
      lineHeight: "1.2",
      whiteSpace: "pre-line",
    });
    M.set(l, { x: cx - 200, y: CMP.base + 26, opacity: 0 });
    return l;
  });
  const baseLine = svgLayer(scene, W, H);
  const bl = drawable(
    shape(
      baseLine.s,
      "path",
      { d: `M 120 ${CMP.base} L ${W - 120} ${CMP.base}` },
      {
        stroke: rule,
        strokeWidth: "3px",
      },
    ),
  );
  const kick = text(scene, "kicker", "Of 55 disputed readings", {
    width: `${W}px`,
    textAlign: "center",
    fontSize: "36px",
  });
  M.set(kick, { x: 0, y: 260, opacity: 0 });
  drawIn(tl, bl, tf + 0.3, 0.6);
  M.appear(tl, kick, tf + 0.4, { dur: 0.5, y: 10 });
  M.appear(tl, lab, tf + 0.6, { dur: 0.5, y: 10, stagger: 0.15 });
  M.appear(tl, n19, cue(b.lamp) + 0.6, { dur: 0.5, y: 16 });
  M.appear(tl, n36, tGold, { dur: 0.5, y: 16 });
  els.push(n19, n36, ...lab, baseLine.box, kick);

  // the plates, on a canvas that the clock scene takes over
  const col = {
    ink: css(S, "--video-text"),
    gold: css(S, "--video-accent"),
    ground: css(S, "--video-ground"),
  };
  const inOut = M.ease("in-out-cubic");
  const out = M.ease("out-cubic");
  const plate = (ctx, x, y, s, fill, alpha, outline = col.ink) => {
    if (alpha <= 0.001) return;
    const w = PL.w * s;
    const h = PL.h * s;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = fill;
    ctx.fillRect(x - w / 2, y - h / 2, w, h);
    ctx.lineWidth = Math.max(2, 1.6 * Math.sqrt(s));
    ctx.strokeStyle = outline;
    ctx.strokeRect(x - w / 2, y - h / 2, w, h);
  };
  const cv = C.canvas(
    tl,
    scene,
    (ctx, t) => {
      const Ck = X.clock; // the clock scene's cues, once it has built
      for (const r of R.readings) {
        if (t < r.ta) continue;
        const disputed = r.cmp != null;
        // flight: from the lamp into the tray
        const p = C.phase(t, r.ta, FLY);
        let x = M.lerp(slot.x, r.tray.x, out(p));
        let y = M.lerp(slot.y, r.tray.y, p * p);
        let s = M.lerp(2.2, 1, out(p));
        let alpha = 1;
        let fill = p < 0.3 ? col.gold : disputed ? col.ink : col.ground;
        // the freeze: uncontested go; disputed move to the comparison
        const q = C.phase(
          t,
          tf + (disputed ? 0.15 + 0.022 * r.j : 0),
          disputed ? 0.9 : 0.4,
          "in-out-cubic",
        );
        if (!disputed) {
          alpha = 1 - q;
        } else {
          x = M.lerp(x, r.cmp.x, q);
          y = M.lerp(y, r.cmp.y, q);
          s = M.lerp(s, CMP.s, q);
        }
        if (alpha <= 0) continue;
        // the clock scene: the disputed plates fly to their chart times
        if (disputed && Ck) {
          const c2 = C.phase(
            t,
            Ck.fly + (0.6 * (r.h - 9)) / 12,
            0.9,
            "in-out-cubic",
          );
          x = M.lerp(x, r.ax.x, c2);
          y = M.lerp(y, r.ax.y, c2);
          s = M.lerp(s, AX.s, inOut(c2));
          if (r.c === "lamp") alpha *= M.lerp(1, 0.4, C.phase(t, Ck.dim, 0.6, "in-out-quad"));
        }
        plate(ctx, x, y, s, fill, alpha);
        if (r.c === "overnight") {
          const g = C.phase(t, tGold + 0.1 + 0.012 * r.j, 0.35, "out-quad");
          if (g > 0) plate(ctx, x, y, s, col.gold, alpha * g);
        }
      }
      ctx.globalAlpha = 1;
    },
    { x: 0, y: 0, w: W, h: H },
  );
  X.replayCanvas = cv.el;
  M.vanish(tl, els, t1, { dur: 0.4 });
  return [];
}

// ------------------------------------------------------------ 4. the clock
// The poster's chart, drawn natively: the disputed plates fly from the
// comparison to their times on a vertical axis, the 36 overnight in gold. On
// "four" the 16:00 line draws across under them.
export function clock({ b, t0, t1, tl, T, A, W, H, scene, img, cue }) {
  X.clock = { fly: t0 - 0.2, dim: cue(b.stirring) };
  const els = [];
  const who = speaker(scene, A, img, b.speaker);
  M.appear(tl, who, t0 + 0.2, { dur: 0.5, y: 12 });
  els.push(who);
  const g = svgLayer(scene, W, H);
  const axis = drawable(
    shape(
      g.s,
      "path",
      { d: `M ${AX.x} ${axY(8.6)} L ${AX.x} ${axY(21.2)}` },
      {
        stroke: rule,
        strokeWidth: "3px",
      },
    ),
  );
  drawIn(tl, axis, t0 + 0.2, 0.8);
  const ticks = [9, 12, 15, 18, 21].map((h) => {
    const t = M.svg("g", {}, g.s);
    shape(
      t,
      "path",
      { d: `M ${AX.x - 14} ${axY(h)} L ${AX.x} ${axY(h)}` },
      {
        stroke: rule,
        strokeWidth: "3px",
      },
    );
    shape(
      t,
      "path",
      { d: `M ${AX.x} ${axY(h)} L ${W - 50} ${axY(h)}` },
      {
        stroke: hair,
        strokeWidth: "2px",
      },
    );
    label(t, hhmm(h), AX.x - 26, axY(h) + 12, {
      size: 34,
      anchor: "end",
      color: "var(--video-text-2)",
    });
    return t;
  });
  hidden(ticks);
  M.appear(tl, ticks, t0 + 0.4, { dur: 0.4, y: 0, stagger: 0.06 });
  const cols = [
    ["Disputed:\novernight", AX.overnight],
    ["Disputed:\nat lamp", AX.lamp],
  ].map(([s, cx]) => {
    const l = text(scene, "", s, {
      width: "380px",
      textAlign: "center",
      fontSize: "38px",
      lineHeight: "1.2",
      whiteSpace: "pre-line",
    });
    M.set(l, { x: cx - 190, y: axY(8.6) + 24, opacity: 0 });
    return l;
  });
  M.appear(tl, cols, t0 + 0.8, { dur: 0.5, y: 10, stagger: 0.12 });
  const title = text(scene, "label", "Time the plate was read", {
    fontSize: "34px",
    color: "var(--video-text-2)",
  });
  M.set(title, { x: AX.x - 150, y: axY(21.2) - 64, opacity: 0 });
  M.appear(tl, title, t0 + 0.6, { dur: 0.4, y: 8 });
  els.push(g.box, ...cols, title);

  // 16:00, on "four"
  const y16 = axY(16);
  const line16 = drawable(
    shape(
      g.s,
      "path",
      { d: `M ${AX.x} ${y16} L ${W - 50} ${y16}` },
      {
        stroke: ink,
        strokeWidth: "4px",
        strokeDasharray: "14 10",
      },
    ),
  );
  // a dashed line draws on by a mask: reveal it with a clip that grows
  line16.style.strokeDasharray = "14 10";
  line16.removeAttribute("pathLength");
  line16.style.strokeDashoffset = "0";
  const clip = M.svg("clipPath", { id: "supj07-c16" }, g.s);
  const clipR = M.svg("rect", { x: AX.x, y: y16 - 10, width: 0, height: 20 }, clip);
  line16.setAttribute("clip-path", "url(#supj07-c16)");
  const t4 = cue(b.four);
  tl.sample(clipR, t4 - 0.05, 0.7, (p) => ({ width: `${p * (W - 50 - AX.x)}px` }), {
    ease: "out-cubic",
  });
  const l16 = label(g.s, "16:00", AX.x - 26, y16 + 12, {
    size: 38,
    anchor: "end",
    color: gold,
    weight: 500,
  });
  hidden(l16);
  tl.to(l16, { opacity: 1 }, t4 + 0.1, { dur: 0.4 });
  M.vanish(tl, [...els, X.replayCanvas], t1, { dur: 0.4 });
  return [];
}

// ---------------------------------------------------------- 5. the morning
// Three tally rows for the 36 overnight disputes: a fresh plate read, the
// reaction worked up, each filling with 36 hand-drawn marks; the third,
// returned to who had been right, stays empty.
export function morning({ b, t0, t1, tl, W, scene, cue }) {
  const els = [];
  const kick = text(scene, "kicker", "The morning closes the case", {
    width: `${W}px`,
    textAlign: "center",
    fontSize: "36px",
  });
  M.set(kick, { x: 0, y: 70, opacity: 0 });
  M.appear(tl, kick, t0 + 0.1, { dur: 0.5, y: 10 });
  els.push(kick);
  const sub = text(scene, "", "The 36 disputes left overnight", {
    width: `${W}px`,
    textAlign: "center",
    fontSize: "48px",
    fontWeight: "300",
  });
  M.set(sub, { x: 0, y: 130, opacity: 0 });
  M.appear(tl, sub, t0 + 0.3, { dur: 0.5, y: 10 });
  els.push(sub);
  const rowsY = [300, 760, 1220];
  const names = ["A fresh plate read", "The reaction worked up", "Returned to who had been right"];
  const at = [cue(b.at) - 0.1, cue(b.worked) - 0.1];
  const g = svgLayer(scene, W, 1620);
  els.push(g.box);
  names.forEach((n, i) => {
    const y = rowsY[i];
    const l = text(scene, "", n, { width: `${W - 120}px`, fontSize: "46px", fontWeight: "400" });
    M.set(l, { x: 90, y, opacity: 0 });
    M.appear(tl, l, i < 2 ? at[i] - 0.4 : at[1] + 0.8, { dur: 0.45, y: 10 });
    els.push(l);
    // the tally ground: a hairline under where the marks go
    const base = shape(
      g.s,
      "path",
      { d: `M 90 ${y + 230} L ${W - 90} ${y + 230}` },
      {
        stroke: hair,
        strokeWidth: "2px",
      },
    );
    hidden(base);
    tl.to(base, { opacity: 1 }, i < 2 ? at[i] - 0.4 : at[1] + 0.8, { dur: 0.4 });
    if (i === 2) return;
    // 36 tally marks, in fives
    const marks = [];
    for (let m = 0; m < 36; m++) {
      const grp = Math.floor(m / 5);
      const k = m % 5;
      const gx = 100 + grp * 100;
      const jx = (M.hash(m * 7 + i * 131) - 0.5) * 5;
      const jy = (M.hash(m * 11 + i * 71) - 0.5) * 8;
      let d;
      if (k < 4) {
        const x = gx + k * 20 + jx;
        d = `M ${x} ${y + 100 + jy} Q ${x + 3} ${y + 160} ${x + jx * 0.4} ${y + 214}`;
      } else {
        d = `M ${gx - 12} ${y + 196 + jy} Q ${gx + 30} ${y + 160} ${gx + 74} ${y + 112 + jy}`;
      }
      marks.push(
        drawable(
          shape(
            g.s,
            "path",
            { d },
            {
              fill: "none",
              stroke: ink,
              strokeWidth: "5px",
              strokeLinecap: "round",
            },
          ),
        ),
      );
    }
    drawIn(tl, marks, at[i], 0.12, 1.15 / 36);
    tl.boil(marks, { amp: 0.9, from: at[i], to: t1 + 0.5 });
    const n36 = text(scene, "", "36", {
      width: "160px",
      textAlign: "right",
      fontSize: "80px",
      fontWeight: "300",
      lineHeight: "1",
    });
    M.set(n36, { x: W - 90 - 160, y: y + 120, opacity: 0 });
    M.appear(tl, n36, at[i] + 1.25, { dur: 0.4, y: 8 });
    els.push(n36);
  });
  // the third row: nothing goes in
  const none = text(scene, "", "", {
    width: `${W - 180}px`,
    fontSize: "80px",
    fontWeight: "300",
    lineHeight: "1.1",
  });
  none.append("In ");
  M.el("span", { class: "gold", text: "none" }, none);
  none.append(" of the 36");
  M.set(none, { x: 90, y: rowsY[2] + 110, opacity: 0 });
  M.appear(tl, none, cue(b.none) - 0.1, { dur: 0.5, y: 14 });
  els.push(none);
  M.vanish(tl, els, t1, { dur: 0.4 });
  return [];
}
