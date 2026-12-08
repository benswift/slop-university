// What the Casting Still Carries, Explained: the scenes this video draws for
// itself (beats.js calls one export per `scene` beat in spec.json).
//
// One drawing sheet, four views and a title block, which a camera moves over:
//   A (top left)     the ingot in elevation and the cut face, section A–A,
//                    with its three zones; later the anneal runs on it
//   B (top right)    section B–B, a radial strip from wall to axis, its
//                    dendrite arms coarsening inward; the spacings and the
//                    time each zone needs
//   C (bottom left)  detail C: the assumed and the centre's arm spacing at
//                    one scale, and the furnace clock run on them
//   D (bottom right) notes, the revision table and the title block
// The first scene builds the whole sheet with every cue (each view is drawn
// as its line is spoken); the middle scenes return nothing and the last
// returns the sheet, so it never clears between views.
//
// Every number and label is the paper's (slop-paper-how-long-a-ftjf3v): the
// 60 mm bore and the 80 mm cut, the zones (6 mm of the wall, 12 to 20 mm
// and 8 mm of the axis), Table 1's spacings (18, 31 and 52 µm, 74 µm at the
// 95th percentile), times (6.8, 20 and 57 h) and indices at 48 h (0.012,
// 0.021, 0.13), the section's mean of 31 µm, 820 °C in twelve 4 h steps, the
// bulk index at 48 h (0.0008 predicted, 0.052 measured), the 115 h that
// Equation 2 gives at 74 µm, the 120 h campaign, the centre's median of 0.034
// against the 0.05 target, and the reporting criterion. Schematic: the arms'
// pitch (in proportion to the spacings, not the sheet's scale), the pace of
// the furnace clocks, and how fast each residue fades (Equation 1's shape;
// no value read off it is printed).

import * as M from "./kit/motion/motion.js";

const INK = "var(--video-text)";
const INK2 = "var(--video-text-2)";
const GOLD = "var(--video-accent)";
const BRONZE = "var(--video-accent-2)";
const MUTED = "var(--muted)";
const HAIR = "var(--hairline)";
const GROUND = "var(--video-ground)";

const PW = 1920; // a view's panel, in sheet px (the camera shows one at scale 1)
const PH = 890;
const SW = 2 * PW; // the sheet
const SH = 2 * PH;

const io = M.ease("in-out-cubic");
const hidden = (els) => M.set(els, { opacity: 0 });
const fadeIn = (tl, els, t, dur = 0.4) => tl.to(els, { opacity: 1 }, t, { dur, ease: "out-cubic" });
const fadeOut = (tl, els, t, dur = 0.4) => tl.to(els, { opacity: 0 }, t, { dur, ease: "in-cubic" });

// ---------------------------------------------------------------- drawing
const grp = (p, hide = true) => {
  const g = M.svg("g", {}, p);
  if (hide) hidden(g);
  return g;
};
function stroke(p, tag, attrs, { c = INK, w = 2, dash, cap = "butt", fill = "none" } = {}) {
  const e = M.svg(tag, attrs, p);
  Object.assign(e.style, { stroke: c, strokeWidth: `${w}px`, fill, strokeLinecap: cap });
  if (dash) e.style.strokeDasharray = dash;
  return e;
}
const line = (p, x1, y1, x2, y2, o) => stroke(p, "line", { x1, y1, x2, y2 }, o);
const path = (p, d, o) => stroke(p, "path", { d }, o);
const circle = (p, cx, cy, r, o) => stroke(p, "circle", { cx, cy, r }, o);
function solid(p, d, c = INK) {
  const e = M.svg("path", { d }, p);
  Object.assign(e.style, { fill: c, stroke: "none" });
  return e;
}
const rect = (p, x, y, w, h, c) => solid(p, `M${x},${y}h${w}v${h}h${-w}Z`, c);
function text(
  p,
  s,
  x,
  y,
  { size = 40, weight = 400, c = INK, anchor = "start", caps = false } = {},
) {
  const e = M.svg("text", { x, y, "text-anchor": anchor, text: caps ? s.toUpperCase().replace(/\u039C/g, "µ") : s }, p);
  Object.assign(e.style, { fontSize: `${size}px`, fontWeight: weight, fill: c });
  if (caps) e.style.letterSpacing = "0.08em";
  return e;
}
const caps = (p, s, x, y, o = {}) =>
  text(p, s, x, y, { size: 30, weight: 600, c: BRONZE, caps: true, ...o });
const CHAIN = "34 8 6 8"; // a centre line's dash-dot

// an arrowhead whose tip is at (x, y), pointing along (dx, dy)
function arrow(p, x, y, dx, dy, c = INK, len = 18, half = 6) {
  const n = Math.hypot(dx, dy);
  const ux = dx / n,
    uy = dy / n;
  const bx = x - ux * len,
    by = y - uy * len;
  return solid(
    p,
    `M${x},${y}L${bx - uy * half},${by + ux * half}L${bx + uy * half},${by - ux * half}Z`,
    c,
  );
}
// a dimension line between two points with arrowheads at both ends; `out`
// puts them outside, pointing in, for a gap too small to hold them
function dim(p, x1, y1, x2, y2, { c = INK, out = false } = {}) {
  const dx = x2 - x1,
    dy = y2 - y1;
  const n = Math.hypot(dx, dy);
  if (out) {
    const ux = dx / n,
      uy = dy / n;
    line(p, x1 - ux * 40, y1 - uy * 40, x2 + ux * 40, y2 + uy * 40, { c, w: 2 });
    arrow(p, x1, y1, dx, dy, c);
    arrow(p, x2, y2, -dx, -dy, c);
  } else {
    line(p, x1, y1, x2, y2, { c, w: 2 });
    arrow(p, x1, y1, -dx, -dy, c);
    arrow(p, x2, y2, dx, dy, c);
  }
}
// a hatch pattern of parallel lines
function hatch(defs, id, { c, w, gap, angle }) {
  const pat = M.svg(
    "pattern",
    {
      id,
      patternUnits: "userSpaceOnUse",
      width: gap,
      height: gap,
      patternTransform: `rotate(${angle})`,
    },
    defs,
  );
  line(pat, 0, 0, 0, gap, { c, w: w * 2 });
  return `url(#${id})`;
}
const annulus = (cx, cy, r0, r1) =>
  `M${cx + r1},${cy}A${r1},${r1} 0 1 0 ${cx - r1},${cy}A${r1},${r1} 0 1 0 ${cx + r1},${cy}Z` +
  (r0 > 0
    ? `M${cx + r0},${cy}A${r0},${r0} 0 1 1 ${cx - r0},${cy}A${r0},${r0} 0 1 1 ${cx + r0},${cy}Z`
    : "");
function fillPath(p, d, fill) {
  const e = M.svg("path", { d, "fill-rule": "evenodd" }, p);
  Object.assign(e.style, { fill, stroke: "none" });
  return e;
}
// stroke draw-on: the paths are invisible until drawn
const drawOn = (tl, paths, t, dur = 0.6, stagger = 0) => {
  M.prepDraw(paths);
  M.drawOn(tl, paths, t, dur, stagger, "in-out-cubic");
};

// a furnace clock: cumulative hours as a function of t, from step end times
// (`ends[k]` is when the clock reaches hours[k])
const clock = (marks) => (t) => {
  if (t <= marks[0][0]) return marks[0][1];
  for (let k = 1; k < marks.length; k++) {
    const [ta, ha] = marks[k - 1],
      [tb, hb] = marks[k];
    if (t < tb) return M.lerp(ha, hb, (t - ta) / (tb - ta));
  }
  return marks.at(-1)[1];
};
// Equation 1's single-wavelength decay, as an opacity: 1 as cast, 0 at the
// measurement floor (0.01), on a log scale
const residue = (h, tau, at48 = null) => {
  const d = Math.exp(-h / tau);
  return M.clamp(1 + Math.log10(Math.max(d, at48 ?? 0)) / 2, 0, 1);
};

// the researcher speaking, top right: headshot, name and school
function speaker(scene, A, img, id) {
  const who = A.people[id];
  const box = M.layer(scene, 1262, 16);
  Object.assign(box.style, { width: "640px", height: "112px", background: GROUND });
  const face = img({ headshot: id });
  face.classList.add("headshot");
  Object.assign(face.style, {
    position: "absolute",
    left: "8px",
    top: "8px",
    width: "96px",
    height: "96px",
  });
  box.appendChild(face);
  const row = (s, top, style) => {
    const e = M.el("div", { text: s }, box);
    Object.assign(
      e.style,
      { position: "absolute", left: "124px", top, whiteSpace: "nowrap" },
      style,
    );
  };
  row(who.name, "10px", { fontSize: "40px", fontWeight: "400" });
  row(who.school, "60px", { fontSize: "30px", color: INK2 });
  hidden(box);
  return box;
}

// ---------------------------------------------------------------- the sheet
let G = null;

function sheet({ tl, S, T, A, scene, img }) {
  if (G) return G;
  const lineOf = (name) => A.spec.beats.find((b) => b.name === name).line;
  const L1 = lineOf("elevation"),
    L2 = lineOf("plan"),
    L3 = lineOf("section");
  const L4 = lineOf("schedule"),
    L5 = lineOf("anneal"),
    L6 = lineOf("detail");
  const L7 = L6 + 1,
    L8 = lineOf("revision"),
    L9 = L8 + 1;
  const w = (l, word, nth = 1) => T.word(l, word, nth);
  const wEnd = (l, word, nth = 1) =>
    T.line(l).words.filter(
      (x) =>
        x.w.toLowerCase().replace(/[^a-z0-9']/g, "") ===
        word.toLowerCase().replace(/[^a-z0-9']/g, ""),
    )[nth - 1].end;

  const world = M.layer(scene, 0, 0);
  const svg = M.svg("svg", { width: SW, height: SH, viewBox: `0 0 ${SW} ${SH}` }, world);
  Object.assign(svg.style, { position: "absolute", left: "0px", top: "0px", overflow: "visible" });
  const defs = M.svg("defs", {}, svg);
  const LINING = hatch(defs, "lining", { c: HAIR, w: 1.2, gap: 20, angle: 45 });
  const RESIDUE = hatch(defs, "residue", { c: GOLD, w: 2.2, gap: 14, angle: -45 });
  const DIFF = hatch(defs, "diff", { c: GOLD, w: 2, gap: 10, angle: -45 });

  // ---- the camera: the whole sheet at half scale, or one view at scale 1
  const VIEW = {
    full: [0, 0, 0.5],
    A: [0, 0, 1],
    B: [-PW, 0, 1],
    Bz: [960 - (PW + 960) * 1.15, 445 - 337 * 1.15, 1.15], // pushed in on section B–B's strip
    C: [0, -PH, 1],
    D: [-PW, -PH, 1],
  };
  const t0 = T.start(L1) - 0.25;
  M.set(world, { x: 0, y: 0, scale: 0.5, opacity: 0 });
  fadeIn(tl, world, t0, 0.4);
  const move = (v, t, dur = 1.0) => {
    const [x, y, s] = VIEW[v];
    tl.to(world, { x, y, scale: s }, t, { dur, ease: "in-out-cubic" });
  };

  // ---- the sheet itself: border, notes, revision table, title block
  const frame = M.svg("rect", { x: 24, y: 24, width: SW - 48, height: SH - 48 }, svg);
  Object.assign(frame.style, { fill: "none", stroke: INK, strokeWidth: "3px" });
  drawOn(tl, [frame], t0 + 0.05, 0.8);

  const D = { x: PW, y: PH }; // panel D's origin
  const notes = grp(svg);
  caps(notes, "Notes", D.x + 100, D.y + 580);
  [
    [0, "1. One 12 kg heat, Cu–10Ni–7Sn (wt.%),", 632],
    [1, "steel mould of 60 mm bore.", 674],
    [0, "2. Annealed at 820 °C in steps of 4 h,", 730],
    [1, "water quench between steps.", 772],
    [0, "3. Target residual index 0.05.", 828],
  ].forEach(([indent, s, y]) =>
    text(notes, s, D.x + 100 + indent * 40, D.y + y, { size: 32, c: INK2 }),
  );

  // the revision table, full width across the top of the panel
  const RV = { x: D.x + 100, y: D.y + 150, w: 1780, h: 340 };
  const rev = grp(svg);
  const revBox = M.svg("rect", { x: RV.x, y: RV.y, width: RV.w, height: RV.h }, rev);
  Object.assign(revBox.style, { fill: "none", stroke: INK, strokeWidth: "2.5px" });
  line(rev, RV.x, RV.y + 60, RV.x + RV.w, RV.y + 60, { w: 1.5 });
  line(rev, RV.x, RV.y + 160, RV.x + RV.w, RV.y + 160, { w: 1.5 });
  line(rev, RV.x + 130, RV.y, RV.x + 130, RV.y + RV.h, { w: 1.5 });
  caps(rev, "Rev", RV.x + 26, RV.y + 42);
  caps(rev, "Description", RV.x + 160, RV.y + 42);
  text(rev, "A", RV.x + 65, RV.y + 128, { size: 52, weight: 300, anchor: "middle" });
  const revA = text(rev, "Target time from the mean spacing, 31 µm", RV.x + 160, RV.y + 126, {
    size: 46,
    weight: 300,
  });

  const TB = { x: D.x + 760, y: D.y + 540, w: 1120, h: 310 };
  const tb = grp(svg);
  const tbBox = M.svg("rect", { x: TB.x, y: TB.y, width: TB.w, height: TB.h }, tb);
  Object.assign(tbBox.style, { fill: "none", stroke: INK, strokeWidth: "3px" });
  line(tb, TB.x, TB.y + 120, TB.x + TB.w, TB.y + 120, { w: 1.5 });
  line(tb, TB.x, TB.y + 190, TB.x + TB.w, TB.y + 190, { w: 1.5 });
  line(tb, TB.x + 640, TB.y + 190, TB.x + 640, TB.y + TB.h, { w: 1.5 });
  line(tb, TB.x + 1000, TB.y + 190, TB.x + 1000, TB.y + TB.h, { w: 1.5 });
  text(tb, "What the Casting Still Carries", TB.x + 30, TB.y + 84, { size: 60, weight: 300 });
  text(tb, "Cu–10Ni–7Sn, chill-cast · twelve 4 h anneals at 820 °C", TB.x + 30, TB.y + 166, {
    size: 32,
    c: INK2,
  });
  caps(tb, "Authors", TB.x + 30, TB.y + 232);
  text(tb, "Clemency Tredinnick, Casimir Beng", TB.x + 30, TB.y + 284, { size: 32 });
  caps(tb, "DOI", TB.x + 670, TB.y + 232);
  text(tb, "10.5555/slop.ftjf3v", TB.x + 670, TB.y + 284, { size: 32 });
  caps(tb, "Rev", TB.x + 1030, TB.y + 232);
  const tbRevA = text(tb, "A", TB.x + 1060, TB.y + 290, { size: 48, weight: 300, anchor: "middle" });
  fadeIn(tl, [notes, rev, tb], t0 + 0.4, 0.5);

  // ---- line 1: the elevation at 5 px per mm, then the cut face
  move("A", t0 + 0.95, 0.95);
  const AX = 350, EL = 200, ER = 500; // the ingot's axis and walls: Ø60 is 300 px
  const BASE = 800, CUT = 400, TOP = 170; // 80 mm from the base is 400 px
  const elev = grp(svg, false);
  const outline = path(elev, `M${EL},${TOP}L${EL},${BASE}L${ER},${BASE}L${ER},${TOP}`, { w: 3.5 });
  const brk = path(
    elev,
    `M${EL - 8},${TOP + 4}C${EL + 45},${TOP - 24} ${AX - 50},${TOP + 26} ${AX},${TOP}S${ER - 45},${TOP - 24} ${ER + 8},${TOP + 2}`,
    { w: 2 },
  );
  const tIngot = w(L1, "ingot");
  drawOn(tl, [outline], tIngot, 0.8);
  drawOn(tl, [brk], tIngot + 0.6, 0.4);
  const axisE = line(elev, AX, 130, AX, 830, { c: MUTED, w: 1.5, dash: CHAIN });
  hidden(axisE);
  fadeIn(tl, axisE, tIngot + 0.5);
  const elevLabel = caps(elev, "Elevation", AX, 856, { anchor: "middle" });
  hidden(elevLabel);
  fadeIn(tl, elevLabel, tIngot + 0.8);

  // the material, element by element as it is named
  const mat = grp(elev);
  line(mat, ER, 690, ER + 40, 730, { w: 1.5 });
  M.svg("circle", { cx: ER, cy: 690, r: 4 }, mat).style.fill = INK;
  let mx = ER + 48;
  const spans = ["Cu", "–10Ni", "–7Sn", "(wt.%)"].map((part, k) => {
    if (k === 3) mx += 12;
    const e = text(mat, part, mx, 754, { size: 38 });
    mx += e.getComputedTextLength();
    hidden(e);
    return e;
  });
  fadeIn(tl, mat, w(L1, "copper") - 0.05, 0.3);
  [w(L1, "copper"), w(L1, "nickel"), w(L1, "tin"), w(L1, "tin") + 0.45].forEach((t, k) =>
    fadeIn(tl, spans[k], t, 0.3),
  );

  // Ø60 across the bore
  const d60 = grp(elev);
  line(d60, EL, TOP - 14, EL, 88, { w: 1.5 });
  line(d60, ER, TOP - 14, ER, 88, { w: 1.5 });
  dim(d60, EL, 110, ER, 110);
  text(d60, "Ø60", AX, 94, { size: 42, anchor: "middle" });
  fadeIn(tl, d60, w(L1, "sixty") - 0.05, 0.4);

  // the cutting plane A–A, 80 mm from the base
  const cut = grp(elev);
  line(cut, EL - 34, CUT, ER + 34, CUT, { c: INK, w: 1.5, dash: CHAIN });
  line(cut, EL - 40, CUT, EL - 8, CUT, { w: 6 });
  line(cut, ER + 8, CUT, ER + 40, CUT, { w: 6 });
  line(cut, EL - 34, CUT, EL - 34, CUT + 36, { w: 2 });
  arrow(cut, EL - 34, CUT + 50, 0, 1);
  line(cut, ER + 34, CUT, ER + 34, CUT + 36, { w: 2 });
  arrow(cut, ER + 34, CUT + 50, 0, 1);
  text(cut, "A", EL - 58, CUT - 14, { size: 40, anchor: "middle" });
  text(cut, "A", ER + 58, CUT - 14, { size: 40, anchor: "middle" });
  fadeIn(tl, cut, w(L1, "cut") - 0.05, 0.35);

  const d80 = grp(elev);
  line(d80, EL - 8, BASE, 104, BASE, { w: 1.5 });
  line(d80, EL - 46, CUT, 104, CUT, { w: 1.5 });
  dim(d80, 124, CUT, 124, BASE);
  text(d80, "80", 110, (CUT + BASE) / 2 + 14, { size: 42, anchor: "end" });
  fadeIn(tl, d80, w(L1, "eighty") - 0.05, 0.4);

  // the cut face, projected across as it is cut: section A–A, 260 px for 30 mm
  const C0 = { x: 1000, y: CUT },
    R = 260,
    MM = R / 30;
  const face = grp(svg, false);
  const tFace = w(L1, "through") + 0.05;
  const proj = line(face, ER + 46, CUT, C0.x - R, CUT, { c: MUTED, w: 1.5 });
  drawOn(tl, [proj], tFace, 0.45);
  const lining = fillPath(face, annulus(C0.x, C0.y, 0, R), LINING);
  hidden(lining);
  fadeIn(tl, lining, tFace + 0.8, 0.5);
  const rim = circle(face, C0.x, C0.y, R, { w: 3.5 });
  drawOn(tl, [rim], tFace + 0.35, 0.8);
  const axesA = [
    line(face, C0.x - R - 24, C0.y, C0.x + R + 24, C0.y, { c: MUTED, w: 1.5, dash: CHAIN }),
    line(face, C0.x, C0.y - R - 24, C0.x, C0.y + R + 24, { c: MUTED, w: 1.5, dash: CHAIN }),
  ];
  hidden(axesA);
  fadeIn(tl, axesA, tFace + 0.9);
  const secLabel = caps(face, "Section A–A", C0.x, 856, { anchor: "middle" });
  hidden(secLabel);
  fadeIn(tl, secLabel, tFace + 1.0);

  // ---- line 2: three zones, each struck on the face and named at the side
  const ZONES = [
    {
      key: "chill",
      name: "Chill zone",
      sub: "within 6 mm of the wall",
      r0: 24 * MM,
      r1: R,
      ang: -35,
      at: w(L2, "chill"),
      y: 285,
      d48: "0.012",
    },
    {
      key: "mid",
      name: "Mid-radius",
      sub: "12 to 20 mm from the axis",
      r0: 12 * MM,
      r1: 20 * MM,
      ang: -5,
      at: w(L2, "mid-radius"),
      y: 445,
      d48: "0.021",
    },
    {
      key: "centre",
      name: "Centre",
      sub: "within 8 mm of the axis",
      r0: 0,
      r1: 8 * MM,
      ang: 30,
      at: w(L2, "centre"),
      y: 605,
      d48: "0.13",
    },
  ];
  const bounds = grp(face);
  for (const r of [24 * MM, 20 * MM, 12 * MM, 8 * MM])
    circle(bounds, C0.x, C0.y, r, { w: 2, dash: "12 8" });
  fadeIn(tl, bounds, w(L2, "three"), 0.5);
  const tPlanEnd = T.end(L2) + 0.3;
  ZONES.forEach((z, k) => {
    // a gold tint while it is named
    const tint = fillPath(face, annulus(C0.x, C0.y, z.r0, z.r1), GOLD);
    hidden(tint);
    tl.to(tint, { opacity: 0.32 }, z.at - 0.05, { dur: 0.35 });
    fadeOut(tl, tint, k < 2 ? ZONES[k + 1].at - 0.05 : tPlanEnd, 0.4);
    // the leader and the name
    const rm = (z.r0 + z.r1) / 2;
    const a = (z.ang * Math.PI) / 180;
    const px = C0.x + rm * Math.cos(a),
      py = C0.y + rm * Math.sin(a);
    z.lab = grp(svg);
    line(z.lab, px, py, 1322, z.y - 14, { w: 1.5 });
    M.svg("circle", { cx: px, cy: py, r: 5 }, z.lab).style.fill = INK;
    text(z.lab, z.name, 1340, z.y, { size: 44 });
    text(z.lab, z.sub, 1340, z.y + 42, { size: 32, c: INK2 });
    fadeIn(tl, z.lab, z.at - 0.05, 0.35);
  });
  // B–B: the radial strip the next view takes, wall to axis
  const bb = grp(face);
  line(bb, C0.x, C0.y, C0.x, C0.y + R + 30, { w: 1.5, dash: CHAIN });
  line(bb, C0.x, C0.y + R - 6, C0.x, C0.y + R + 30, { w: 6 });
  text(bb, "B", C0.x + 32, C0.y + R + 28, { size: 40, anchor: "middle" });
  text(bb, "B", C0.x - 34, C0.y + 52, { size: 40, anchor: "middle" });
  fadeIn(tl, bb, T.end(L2) + 0.05, 0.3);

  // ---- line 3: section B–B, wall (left) to axis (right), 52 px per mm
  const B0 = { x: PW, y: 0 };
  move("Bz", T.start(L3) - 0.25, 1.1);
  move("B", T.start(L4) - 0.3, 0.9);
  const X0 = B0.x + 180,
    X1 = B0.x + 1740,
    SY0 = 180,
    SY1 = 470;
  const zx = (mmFromWall) => X0 + (mmFromWall / 30) * (X1 - X0);
  const ZB = [
    { name: "Chill", a: zx(0), b: zx(6) },
    { name: "Mid-radius", a: zx(10), b: zx(18) },
    { name: "Centre", a: zx(22), b: zx(30) },
  ].map((z) => ({ ...z, c: (z.a + z.b) / 2 }));
  const strip = grp(svg);
  const sOut = M.svg("rect", { x: X0, y: SY0, width: X1 - X0, height: SY1 - SY0 }, strip);
  Object.assign(sOut.style, { fill: "none", stroke: INK, strokeWidth: "2px" });
  line(strip, X0, SY0 - 10, X0, SY1 + 10, { w: 6 });
  line(strip, X1, SY0 - 10, X1, SY1 + 30, { c: MUTED, w: 1.5, dash: CHAIN });
  caps(strip, "Wall", X0, SY0 - 24, { anchor: "middle" });
  caps(strip, "Axis", X1 + 4, SY0 - 24, { anchor: "middle" });
  for (const z of ZB) {
    for (const x of [z.a, z.b])
      if (x > X0 && x < X1) line(strip, x, SY0, x, SY1, { c: MUTED, w: 1.5, dash: "10 8" });
    caps(strip, z.name, z.c, SY0 - 24, { anchor: "middle", c: INK2 });
  }
  caps(strip, "Section B–B", X0, 100, { c: BRONZE });
  const tStrip = T.start(L3) + 0.4;
  fadeIn(tl, strip, tStrip - 0.3, 0.5);

  // the arms: three trunks grow in from the wall; their secondary arms are
  // spaced in proportion to each zone's mean spacing (1.5 px per µm)
  const pitch = (x) => {
    const u = (x - X0) / (X1 - X0);
    const k = [
      [0.1, 18],
      [7 / 15, 31],
      [13 / 15, 52],
    ];
    if (u <= k[0][0]) return k[0][1];
    if (u >= k[2][0]) return k[2][1];
    const j = u < k[1][0] ? 0 : 1;
    return M.lerp(k[j][1], k[j + 1][1], (u - k[j][0]) / (k[j + 1][0] - k[j][0]));
  };
  const TRUNKS = [235, 325, 415];
  const tGrow = w(L3, "grow");
  const arms = grp(svg, false);
  const goldArms = grp(svg);
  const armAt = {};
  TRUNKS.forEach((ty, i) => {
    const tr = line(arms, X0, ty, X1 - 14, ty, { w: 2.5 });
    drawOn(tl, [tr], tGrow + i * 0.12, 1.3);
    let x = X0 + 10 + i * 6;
    const xs = [];
    let n = 0;
    while (x < X1 - 20) {
      xs.push(x);
      const len = 34 + 8 * M.hash(i * 97 + n);
      const arm = line(arms, x, ty - len, x, ty + len, { w: 2 });
      hidden(arm);
      fadeIn(tl, arm, tGrow + i * 0.12 + io((x - X0) / (X1 - X0)) * 1.3 + 0.05, 0.25);
      if (x > ZB[2].a) line(goldArms, x, ty - len, x, ty + len, { c: GOLD, w: 3 });
      x += pitch(x) * 1.5;
      n++;
    }
    armAt[ty] = xs;
  });
  const tWider = w(L3, "wider");
  fadeIn(tl, goldArms, tWider - 0.1, 0.4);
  fadeOut(tl, goldArms, w(L3, "Eighteen") - 0.2, 0.5);

  // the spacing in each end zone, on its word
  const pair = (cx) => {
    const xs = armAt[TRUNKS[2]];
    let k = xs.findIndex((x) => x > cx);
    return [xs[k - 1], xs[k]];
  };
  const spacing = (cx, label, at, c = INK) => {
    const g = grp(svg);
    const [xa, xb] = pair(cx);
    line(g, xa, SY1 - 6, xa, 518, { w: 1.5 });
    line(g, xb, SY1 - 6, xb, 518, { w: 1.5 });
    dim(g, xa, 502, xb, 502, { out: true });
    text(g, label, (xa + xb) / 2, 560, { size: 44, anchor: "middle", c });
    fadeIn(tl, g, at - 0.05, 0.35);
    return g;
  };
  spacing(ZB[0].c, "18 µm", w(L3, "Eighteen"));
  spacing(ZB[2].c, "52 µm", w(L3, "Fifty-two"));

  // ---- line 4: one number for the whole strip, and the time each zone needs
  const brace = grp(svg, false);
  const br = path(
    brace,
    `M${X0},578L${X0},592L${X1},592L${X1},578M${(X0 + X1) / 2},592L${(X0 + X1) / 2},612`,
    { w: 2.5 },
  );
  drawOn(tl, [br], w(L4, "one") - 0.1, 0.7);
  const meanLab = caps(brace, "Section mean", (X0 + X1) / 2 - 20, 656, { anchor: "end" });
  hidden(meanLab);
  fadeIn(tl, meanLab, w(L4, "average") - 0.05, 0.35);
  const mean31 = text(brace, "31 µm", (X0 + X1) / 2, 664, {
    size: 56,
    weight: 400,
    c: GOLD,
  });
  hidden(mean31);
  fadeIn(tl, mean31, w(L4, "thirty-one") - 0.05, 0.4);

  const HB = 690,
    PXH = 2.9; // bars hang from HB, 2.6 px per hour
  const bars = grp(svg, false);
  const head = grp(bars);
  caps(head, "Hours to", B0.x + 30, 728);
  caps(head, "index 0.05", B0.x + 30, 764);
  const tTime = w(L4, "time");
  fadeIn(tl, head, tTime - 0.05, 0.35);
  [
    ["6.8 h", 6.8],
    ["20 h", 20],
    ["57 h", 57],
  ].forEach(([s, h], k) => {
    const x = ZB[k].c;
    const bar = line(bars, x, HB, x, HB + h * PXH, { w: 70 });
    const at = tTime + 0.1 + k * 0.3;
    drawOn(tl, [bar], at, 0.45 + h / 120);
    const lab = text(bars, s, x + 54, HB + h * PXH + 4, { size: 44 });
    if (h < 10) lab.setAttribute("y", HB + 40);
    hidden(lab);
    fadeIn(tl, lab, at + 0.35 + h / 120, 0.3);
  });

  // ---- line 5: back to the face; the furnace runs on it
  move("A", T.start(L5) - 0.25, 1.0);
  const tHatch = w(L5, "zone") - 0.1;
  const resid = ZONES.map((z) => {
    const g = grp(face);
    fillPath(g, annulus(C0.x, C0.y, z.r0, z.r1), RESIDUE);
    fadeIn(tl, g, tHatch, 0.5);
    return g.firstChild;
  });
  // the clock: twelve 4 h steps at 820 °C
  const ck = grp(svg);
  const hrs = text(ck, "0 h", 1340, 106, { size: 60, weight: 300 });
  caps(ck, "820 °C", 1490, 100, { c: INK2 });
  fadeIn(tl, ck, w(L5, "furnace") - 0.05, 0.35);
  const steps = caps(svg, "Steps of 4 h", 1880, 100, { anchor: "end" });
  hidden(steps);
  fadeIn(tl, steps, w(L5, "four") - 0.05, 0.35);
  const boxes = Array.from({ length: 12 }, (_, k) => {
    const g = grp(svg);
    const x = 1340 + k * 45;
    const o = M.svg("rect", { x, y: 130, width: 37, height: 30 }, g);
    Object.assign(o.style, { fill: "none", stroke: INK, strokeWidth: "2px" });
    const f = M.svg("rect", { x, y: 130, width: 37, height: 30 }, g);
    Object.assign(f.style, { fill: INK, stroke: "none", opacity: 0 });
    fadeIn(tl, g, w(L5, "twelve") + k * 0.04, 0.25);
    return f;
  });
  const tS0 = wEnd(L5, "times") + 0.1;
  const t8 = w(L5, "zone", 2) + 0.05;
  const t24 = w(L5, "cleared", 2) - 0.05;
  const t48 = w(L5, "not") - 0.15;
  const marks5 = [[tS0, 0]];
  for (let k = 1; k <= 12; k++) {
    const [ta, tb, k0, k1] =
      k <= 2 ? [tS0, t8, 0, 2] : k <= 6 ? [t8 + 0.08, t24, 2, 6] : [t24 + 0.08, t48, 6, 12];
    if (k === 3 || k === 7) marks5.push([ta, 4 * (k - 1)]);
    marks5.push([M.lerp(ta, tb, (k - k0) / (k1 - k0)), 4 * k]);
  }
  const h5 = clock(marks5);
  const TAU = {
    chill: 8 / Math.log(100),
    mid: 24 / Math.log(100),
    centre: 48 / Math.log(1 / 0.13),
  };
  tl.draw((t) => {
    const h = h5(t);
    hrs.textContent = `${Math.round(h)} h`;
    boxes.forEach((f, k) => (f.style.opacity = M.clamp((h - 4 * k) / 4, 0, 1)));
    ZONES.forEach((z, k) => (resid[k].style.opacity = residue(h, TAU[z.key])));
  });
  const d48h = caps(svg, "Index at 48 h", 1880, 222, { anchor: "end" });
  hidden(d48h);
  fadeIn(tl, d48h, w(L5, "cleared") - 0.1, 0.35);
  [w(L5, "cleared"), w(L5, "cleared", 2), w(L5, "not") - 0.05].forEach((t, k) => {
    const v = text(svg, ZONES[k].d48, 1880, ZONES[k].y, {
      size: 48,
      weight: k === 2 ? 400 : 300,
      anchor: "end",
      c: k === 2 ? GOLD : INK,
    });
    hidden(v);
    fadeIn(tl, v, t, 0.35);
  });

  // ---- lines 6 and 7: detail C, the assumed spacing against the centre's
  const C = { x: 0, y: PH };
  move("C", T.start(L6) - 0.2, 1.0);
  const WX = C.x + 150; // the witness line
  const PX = 4; // px per µm
  const ROW = [
    {
      y: C.y + 260,
      pitch: 31,
      n: 10,
      label: "Assumed: the section mean",
      ly: C.y + 150,
      at: T.start(L6) + 0.8,
      labAt: w(L6, "schedule"),
      tau: 48 / Math.log(1 / 0.0008),
    },
    {
      y: C.y + 540,
      pitch: 74,
      n: 5,
      label: "Centre: 95th percentile",
      ly: C.y + 730,
      at: w(L6, "not"),
      labAt: w(L6, "centre"),
      tau: 0,
    },
  ];
  ROW[1].tau = ROW[0].tau * (74 / 31) ** 2;
  const detail = grp(svg);
  caps(detail, "Detail C · arm spacing at one scale", WX, C.y + 70);
  fadeIn(tl, detail, T.start(L6) + 0.6, 0.4);
  const witness = line(svg, WX, C.y + 120, WX, C.y + 690, { w: 2.5 });
  drawOn(tl, [witness], w(L6, "dimension"), 0.6);
  const rowEls = ROW.map((r) => {
    const g = grp(svg, false);
    const lab = caps(g, r.label, WX + 30, r.ly, { c: INK2 });
    hidden(lab);
    fadeIn(tl, lab, r.labAt - 0.1, 0.35);
    const res = [];
    const resG = grp(g);
    for (let i = 0; i < r.n - 1; i++) {
      const xa = WX + i * r.pitch * PX,
        xb = xa + r.pitch * PX;
      res.push(rect(resG, xa + 6, r.y - 72, xb - xa - 12, 66, RESIDUE));
      res.push(rect(resG, xa + 6, r.y + 6, xb - xa - 12, 66, RESIDUE));
    }
    fadeIn(tl, resG, r.at + 0.9, 0.5);
    const tr = line(g, WX, r.y, WX + (r.n - 1) * r.pitch * PX + 30, r.y, { w: 3 });
    drawOn(tl, [tr], r.at, 0.6);
    for (let i = 0; i < r.n; i++) {
      const x = WX + i * r.pitch * PX;
      const arm = line(g, x, r.y - 76, x, r.y + 76, { w: 4 });
      hidden(arm);
      fadeIn(tl, arm, r.at + 0.1 + i * 0.06, 0.25);
    }
    return { g, res, resG };
  });
  // the two dimensions from the one witness line, and the difference in gold
  const d31 = grp(svg);
  const xa31 = WX + 31 * PX;
  line(d31, xa31, ROW[0].y + 80, xa31, ROW[0].y + 128, { w: 1.5 });
  dim(d31, WX, ROW[0].y + 110, xa31, ROW[0].y + 110);
  text(d31, "31 µm", xa31 + 20, ROW[0].y + 124, { size: 44 });
  fadeIn(tl, d31, w(L6, "thirty-one") - 0.05, 0.35);
  const d74 = grp(svg);
  const xa74 = WX + 74 * PX,
    DY74 = ROW[1].y + 110;
  line(d74, xa74, ROW[1].y + 80, xa74, DY74 + 18, { w: 1.5 });
  dim(d74, WX, DY74, xa74, DY74);
  text(d74, "74 µm", xa74 + 20, DY74 + 14, { size: 44 });
  fadeIn(tl, d74, w(L6, "seventy-four") - 0.05, 0.35);
  const diff = grp(svg);
  line(diff, xa31, ROW[0].y + 128, xa31, DY74 + 22, { c: GOLD, w: 2, dash: "10 8" });
  fillPath(diff, `M${xa31},${DY74 - 14}H${xa74 - 18}V${DY74 + 14}H${xa31}Z`, DIFF);
  fadeIn(tl, diff, wEnd(L6, "seventy-four") + 0.2, 0.5);

  // the readout: a clock and a log scale of the residual index
  const RX = C.x + 1560; // the scale's axis
  const ry = (d) => C.y + 270 + -Math.log10(d) * 170;
  const ro = grp(svg);
  const hrs6 = text(ro, "0 h", C.x + 1440, C.y + 196, { size: 64, weight: 300 });
  text(ro, "820 °C", C.x + 1880, C.y + 196, { size: 40, anchor: "end", c: INK2 });
  caps(ro, "Residual index", C.x + 1440, C.y + 244);
  line(ro, RX, ry(1), RX, ry(0.0005), { w: 2.5 });
  for (const [d, s] of [
    [1, "1"],
    [0.1, "0.1"],
    [0.01, "0.01"],
    [0.001, "0.001"],
  ]) {
    line(ro, RX - 12, ry(d), RX, ry(d), { w: 2 });
    text(ro, s, RX - 22, ry(d) + 11, { size: 30, anchor: "end", c: INK2 });
  }
  const tClock6 = w(L6, "After") - 0.1;
  fadeIn(tl, ro, wEnd(L6, "close") + 0.5, 0.5);
  const mark = (d, label, value, c, at, { dash = null, below = false } = {}) => {
    const g = grp(svg);
    line(g, RX, ry(d), RX + 66, ry(d), { c, w: 4, dash });
    const y = below ? ry(d) + 50 : ry(d) - 14;
    caps(g, label, RX + 84, y - 38, { c: c === GOLD ? BRONZE : INK2 });
    text(g, value, RX + 84, y + 4, { size: 44, c, weight: c === GOLD ? 400 : 300 });
    fadeIn(tl, g, at - 0.05, 0.35);
    return g;
  };
  const mModel = mark(0.0008, "Model", "0.0008", INK, w(L6, "model"), { dash: "8 6", below: true });
  const mMeas = mark(0.052, "Measured", "0.052", GOLD, w(L6, "measurement"));
  const gap = grp(svg);
  dim(gap, RX + 30, ry(0.052) + 8, RX + 30, ry(0.0008) - 8);
  fadeIn(tl, gap, w(L6, "orders") - 0.05, 0.4);

  // line 7: only the centre goes on, to 120 h
  const tL7 = T.start(L7);
  fadeOut(tl, [mModel, mMeas, gap], tL7 - 0.2, 0.4);
  tl.to(rowEls[0].g, { opacity: 0.3 }, tL7 - 0.2, { dur: 0.5 });
  const target = grp(svg);
  line(target, RX - 20, ry(0.05), C.x + 1880, ry(0.05), { c: INK, w: 2, dash: "12 8" });
  caps(target, "Target", RX + 84, ry(0.05) - 56, { c: INK2 });
  text(target, "0.05", RX + 84, ry(0.05) - 12, { size: 44, weight: 300 });
  fadeIn(tl, target, tL7 + 0.4, 0.4);
  const t115 = grp(svg);
  caps(t115, "Equation 2 at 74 µm: 115 h", WX + 30, ROW[1].ly + 46, { c: INK2 });
  fadeIn(tl, t115, w(L7, "coarsest") - 0.05, 0.35);
  const med = grp(svg);
  line(med, RX, ry(0.034), RX + 66, ry(0.034), { c: GOLD, w: 4 });
  caps(med, "Median", RX + 84, ry(0.034) + 40, { c: BRONZE });
  text(med, "0.034", RX + 84, ry(0.034) + 88, { size: 44, c: GOLD });
  fadeIn(tl, med, w(L7, "median") - 0.05, 0.35);

  const tClock7 = w(L7, "one") - 0.05;
  const h6 = clock([
    [tClock6, 0],
    [wEnd(L6, "hours"), 48],
    [tClock7, 48],
    [wEnd(L7, "hours"), 120],
  ]);
  tl.draw((t) => {
    const h = h6(t);
    hrs6.textContent = `${Math.round(h)} h`;
    ROW.forEach((r, k) => {
      const a = residue(h, r.tau);
      for (const e of rowEls[k].res) e.style.opacity = a;
    });
  });

  // ---- line 8: the revision, in the table and the title block
  move("D", T.start(L8) - 0.25, 1.0);
  const strike = line(svg, RV.x + 150, RV.y + 110, RV.x + 176 + revA.getComputedTextLength(), RV.y + 110, { w: 3 });
  drawOn(tl, [strike], w(L8, "line") - 0.1, 0.5);
  tl.to(revA, { opacity: 0.45 }, w(L8, "line") + 0.3, { dur: 0.4 });
  const revB = grp(svg);
  text(revB, "B", RV.x + 65, RV.y + 240, { size: 52, weight: 400, anchor: "middle", c: GOLD });
  fadeIn(tl, revB, w(L8, "Work") - 0.05, 0.35);
  const rb1 = text(svg, "Target time from the 95th-percentile spacing of the coarsest zone,", RV.x + 160, RV.y + 236, {
    size: 46,
    weight: 300,
  });
  const rb2 = text(svg, "and confirmed in that zone", RV.x + 160, RV.y + 302, {
    size: 46,
    weight: 400,
    c: GOLD,
  });
  hidden([rb1, rb2]);
  fadeIn(tl, rb1, w(L8, "coarsest") - 0.05, 0.4);
  fadeIn(tl, rb2, w(L8, "confirm") - 0.05, 0.4);
  const tbRevB = text(svg, "B", TB.x + 1060, TB.y + 290, {
    size: 48,
    weight: 400,
    anchor: "middle",
    c: GOLD,
  });
  hidden(tbRevB);
  fadeOut(tl, tbRevA, w(L8, "Work") - 0.05, 0.3);
  fadeIn(tl, tbRevB, w(L8, "Work") + 0.2, 0.35);

  // and back to the whole sheet, as the paper is named
  move("full", wEnd(L8, "there") + 0.1, 0.8);
  const titleGold = text(svg, "What the Casting Still Carries", TB.x + 30, TB.y + 84, {
    size: 60,
    weight: 300,
    c: GOLD,
  });
  titleGold.setAttribute("data-layout-allow-overlap", "");
  hidden(titleGold);
  fadeIn(tl, titleGold, wEnd(L8, "there") + 0.8, 0.5);

  // ---- who is speaking
  const chips = [];
  T.lines.forEach((l, i) => {
    if (!l.speaker || i < L1 || i > L8) return;
    const chip = speaker(scene, A, img, l.speaker);
    fadeIn(tl, chip, l.start - 0.15, 0.35);
    fadeOut(tl, chip, Math.min(l.end + 0.4, (T.lines[i + 1]?.start ?? l.end + 1) - 0.3), 0.3);
    chips.push(chip);
  });

  // the sheet runs past the scene's clip, under the caption band, between views
  for (const e of svg.querySelectorAll("text")) e.setAttribute("data-layout-allow-occlusion", "");

  G = { world };
  return G;
}

// ---------------------------------------------------------------- the scenes
export function elevation(ctx) {
  sheet(ctx);
  return [];
}
export const plan = () => [];
export const section = () => [];
export const schedule = () => [];
export const anneal = () => [];
export const detail = () => [];
export function revision(ctx) {
  return [sheet(ctx).world];
}
