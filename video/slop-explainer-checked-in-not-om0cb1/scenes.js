// The scenes of "Checked In, Not Parked, Explained": the paper's validation of
// a park-and-ride booking app against the magnetometers under every bay,
// drawn rather than cropped.
//
// bay       three bays from above and the app: a check-in tap marks a bay
//           occupied before any car is there; the sensors under the bays see
//           the car itself (Introduction, Method)
// matched   the two records for one booking in five-minute bins over the
//           study window, and the count of matched bay-sessions (Method)
// sites     the centrepiece: six car parks of a hundred bays run one working
//           day at once under the morning and afternoon concordance (Results);
//           a cursor picks Site C, the widest gap in Figure 2, which fills the
//           frame for the two failure modes (no-shows, 8.8%; release lag, 47
//           minutes mean, both across all sites); it shrinks back and the six
//           re-sort by app-reported afternoon-peak utilisation, each settling
//           on Figure 2's own pair (read from the PDF's vector paths) with its
//           gap in gold
// waitlist  Figure 3's two release-lag boxes, waitlist sites against the rest,
//           and the text's medians (44 vs. 46 minutes)
//
// Which bays fill, and when, is a seeded schedule; at the afternoon hold each
// panel shows exactly Figure 2's sensor-audited and app-reported counts out of
// a hundred. The detail rows' clock times are illustrative; their one number
// each is the paper's.

import * as M from "./kit/motion/motion.js";
import * as C from "./kit/motion/canvas.js";
import { text } from "./kit/beats.js";

const INK = "var(--video-text)";
const INK2 = "var(--video-text-2)";
const GOLD = "var(--video-accent)";
const GOLD2 = "var(--video-accent-2)";
const GROUND = "var(--video-ground)";
const MUTED = "var(--muted)";
const HAIR = "var(--hairline)";

// an SVG element whose paint goes in its style (so a token resolves)
const sv = (tag, attrs, parent, style = {}) => {
  const e = M.svg(tag, attrs, parent);
  Object.assign(e.style, style);
  return e;
};

// a full-scene SVG on its own layer
const sheet = (parent, W, H, x = 0, y = 0) => {
  const root = M.layer(parent, x, y);
  const s = M.svg("svg", { width: W, height: H, viewBox: `0 0 ${W} ${H}` }, root);
  Object.assign(s.style, { position: "absolute", left: "0", top: "0", overflow: "visible" });
  return { root, s };
};

// a line of type at (x, y), w wide
const type = (
  parent,
  s,
  x,
  y,
  w,
  { size = 40, weight = 400, align = "left", color = INK, ...rest } = {},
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
  M.set(d, { x, y });
  return d;
};

const kicker = (parent, s, x, y, w, rest = {}) =>
  type(parent, s, x, y, w, {
    size: 32,
    weight: 600,
    color: GOLD2,
    letterSpacing: "0.08em",
    textTransform: "uppercase",
    ...rest,
  });

const hidden = (els) => {
  M.set(els, { opacity: 0 });
  return els;
};

// the stage's tokens as canvas colours
const inks = (S) => {
  const css = getComputedStyle(S.root);
  const v = (k) => css.getPropertyValue(k).trim();
  return { ink: v("--video-text"), gold: v("--video-accent"), ground: v("--video-ground") };
};

// a pointer, its tip at the layer's origin
const pointer = (parent) => {
  const { root, s } = sheet(parent, 60, 80);
  sv("path", { d: "M2 2 L2 58 L16 45 L26 70 L37 65 L27 41 L46 41 Z" }, s, {
    fill: INK,
    stroke: GROUND,
    strokeWidth: 3,
    strokeLinejoin: "round",
  });
  M.set(root, { transformOrigin: "0 0" });
  hidden([root]);
  return root;
};

// a car from above, nose up, w x h at (x, y)
const car = (parent, x, y, w, h) => {
  const g = M.svg("g", {}, parent);
  sv("rect", { x, y, width: w, height: h, rx: w * 0.22 }, g, {
    fill: GROUND,
    stroke: INK,
    strokeWidth: 4,
  });
  // windscreen, roof and rear window
  const m = w * 0.14;
  sv(
    "path",
    {
      d: `M${x + m} ${y + h * 0.3} L${x + m * 1.6} ${y + h * 0.19} L${x + w - m * 1.6} ${y + h * 0.19} L${x + w - m} ${y + h * 0.3} Z`,
    },
    g,
    { fill: INK },
  );
  sv("rect", { x: x + m, y: y + h * 0.34, width: w - 2 * m, height: h * 0.36, rx: 8 }, g, {
    fill: "none",
    stroke: INK,
    strokeWidth: 3,
  });
  sv(
    "path",
    {
      d: `M${x + m} ${y + h * 0.75} L${x + w - m} ${y + h * 0.75} L${x + w - m * 1.5} ${y + h * 0.84} L${x + m * 1.5} ${y + h * 0.84} Z`,
    },
    g,
    { fill: INK },
  );
  return g;
};

// a magnetometer puck: a ring with a core, lit by filling the core
const puck = (parent, x, y, r) => {
  const g = M.svg("g", {}, parent);
  sv("circle", { cx: x, cy: y, r }, g, { fill: GROUND, stroke: INK, strokeWidth: 4 });
  const core = sv("circle", { cx: x, cy: y, r: r * 0.55 }, g, {
    fill: "none",
    stroke: INK,
    strokeWidth: 3,
  });
  return { g, core };
};

// a researcher's headshot, name and title in a column at (x, y)
const speaker = (parent, img, who, id, x, y, w, size) => {
  const box = M.layer(parent, x, y);
  const face = img({ headshot: id });
  face.classList.add("headshot");
  Object.assign(face.style, {
    position: "absolute",
    width: `${size}px`,
    height: `${size}px`,
    left: "0",
    top: "0",
  });
  box.appendChild(face);
  type(box, who.name, 0, size + 24, w, { size: 46, weight: 300 });
  type(box, who.title, 0, size + 90, w, { size: 30, color: INK2, lineHeight: 1.3 });
  hidden([box]);
  return box;
};

// --------------------------------------------------------------------- bay
// three bays from above (open to the aisle at the top), a puck under each, and
// the app on a phone. The check-in tap marks the middle bay occupied in gold
// with nobody there; the pucks draw on; then the car pulls in and its puck
// lights.
export function bay({ b, t0, tl, W, H, scene, cue }) {
  const { root, s } = sheet(scene, W, H);
  const bw = 280;
  const bh = 580;
  const bx0 = 130;
  const by = 50;
  const mid = bx0 + bw;

  const lot = M.svg("g", {}, s);
  for (let k = 0; k <= 3; k++)
    sv("line", { x1: bx0 + k * bw, y1: by, x2: bx0 + k * bw, y2: by + bh }, lot, {
      stroke: INK,
      strokeWidth: 5,
    });
  sv("line", { x1: bx0 - 30, y1: by + bh, x2: bx0 + 3 * bw + 30, y2: by + bh }, lot, {
    stroke: INK,
    strokeWidth: 5,
  });
  hidden([lot]);
  M.appear(tl, lot, t0 + 0.1, { dur: 0.6, y: 16 });

  // the app's claim: the bay marked occupied, in gold
  const claim = sv(
    "rect",
    { x: mid + 14, y: by + 14, width: bw - 28, height: bh - 28, rx: 10 },
    s,
    {
      fill: GOLD,
      fillOpacity: 0.3,
      stroke: GOLD,
      strokeWidth: 7,
    },
  );
  hidden([claim]);

  // the car, waiting above the frame
  const cw = 190;
  const ch = 380;
  const theCar = car(s, mid + (bw - cw) / 2, by + (bh - ch) / 2 - 10, cw, ch);
  M.set(theCar, { y: -560 });

  // the pucks, drawn over the bay (a diagram, so the one under the car shows)
  const pucks = [0, 1, 2].map((k) => puck(s, bx0 + k * bw + bw / 2, by + bh / 2 + 60, 34));
  hidden(pucks.map((p) => p.g));

  // the phone
  const px = 1240;
  const py = 70;
  const pw = 420;
  const ph = 770;
  const phone = M.layer(scene, 0, 0);
  const { s: ps } = sheet(phone, W, H);
  sv("rect", { x: px, y: py, width: pw, height: ph, rx: 48 }, ps, {
    fill: GROUND,
    stroke: INK,
    strokeWidth: 5,
  });
  sv("line", { x1: px + pw / 2 - 50, y1: py + 30, x2: px + pw / 2 + 50, y2: py + 30 }, ps, {
    stroke: INK,
    strokeWidth: 6,
    strokeLinecap: "round",
  });
  type(phone, "Bay reserved", px + 40, py + 80, pw - 80, { size: 40, weight: 500 });
  const booked = type(phone, "Booked", px + 40, py + 150, pw - 80, { size: 36, color: MUTED });
  const occ = type(phone, "Occupied", px + 40, py + 150, pw - 80, {
    size: 36,
    weight: 600,
    color: GOLD2,
  });
  hidden([occ]);
  const btn = (label, y) => {
    const g = M.layer(phone, px + 40, y);
    const { s: gs } = sheet(g, pw - 80, 96);
    const face = sv("rect", { x: 0, y: 0, width: pw - 80, height: 96, rx: 16 }, gs, {
      fill: GROUND,
      stroke: INK,
      strokeWidth: 4,
    });
    const lit = sv("rect", { x: 0, y: 0, width: pw - 80, height: 96, rx: 16 }, gs, {
      fill: GOLD,
      stroke: INK,
      strokeWidth: 4,
    });
    hidden([lit]);
    type(g, label, 0, 25, pw - 80, { size: 38, weight: 500, align: "center" });
    M.set(g, { transformOrigin: `${(pw - 80) / 2}px 48px` });
    return { g, face, lit, cx: px + 40 + (pw - 80) / 2, cy: y + 48 };
  };
  const checkIn = btn("Check in", py + 450);
  const checkOut = btn("Check out", py + 590);
  hidden([phone]);
  M.appear(tl, phone, t0 + 0.3, { dur: 0.6, y: 16 });

  const appLabel = kicker(scene, "App", px, py - 60, pw, { align: "center" });
  hidden([appLabel]);
  M.appear(tl, appLabel, t0 + 0.4, { dur: 0.5 });

  // the legend under the bays
  const lg = M.layer(scene, bx0, by + bh + 40);
  const { s: ls } = sheet(lg, 900, 160);
  sv("rect", { x: 0, y: 4, width: 44, height: 40, rx: 6 }, ls, {
    fill: GOLD,
    fillOpacity: 0.3,
    stroke: GOLD,
    strokeWidth: 5,
  });
  type(lg, "App: bay marked occupied", 70, 2, 820, { size: 36 });
  hidden([lg]);
  const lg2 = M.layer(scene, bx0, by + bh + 104);
  const { s: ls2 } = sheet(lg2, 900, 80);
  sv("circle", { cx: 22, cy: 24, r: 20 }, ls2, { fill: INK, stroke: INK, strokeWidth: 3 });
  type(lg2, "Sensor: car present", 70, 2, 820, { size: 36 });
  hidden([lg2]);

  // the cursor taps Check in
  const cur = pointer(scene);
  const tTap = cue(b.cues.tap);
  M.set(cur, { x: px + pw + 80, y: py + 640 });
  tl.to(cur, { opacity: 1 }, tTap - 1.0, { dur: 0.3 });
  tl.to(cur, { x: checkIn.cx + 30, y: checkIn.cy + 10 }, tTap - 0.8, {
    dur: 0.7,
    ease: "in-out-cubic",
  });
  tl.to(cur, { scale: 0.82 }, tTap - 0.05, { dur: 0.1 });
  tl.to(cur, { scale: 1 }, tTap + 0.12, { dur: 0.15 });
  tl.to(checkIn.g, { scale: 0.95 }, tTap - 0.05, { dur: 0.1 });
  tl.to(checkIn.g, { scale: 1 }, tTap + 0.12, { dur: 0.2 });
  tl.to(checkIn.lit, { opacity: 1 }, tTap, { dur: 0.1 });
  tl.to(checkIn.lit, { opacity: 0 }, tTap + 0.5, { dur: 0.5 });
  tl.to(checkIn.g, { opacity: 0.35 }, tTap + 0.8, { dur: 0.4 });
  // the bay goes gold with nobody in it
  tl.fromTo(claim, { opacity: 0 }, { opacity: 1 }, tTap + 0.1, { dur: 0.35 });
  const tOcc = cue(b.cues.occupied);
  tl.to(booked, { opacity: 0 }, tOcc - 0.1, { dur: 0.25 });
  tl.to(occ, { opacity: 1 }, tOcc, { dur: 0.3 });
  M.appear(tl, lg, tOcc + 0.1, { dur: 0.45, y: 10 });
  // the second tap waits: the cursor rests on Check out without pressing
  const tSecond = cue(b.cues.second);
  tl.to(cur, { x: checkOut.cx + 30, y: checkOut.cy + 10 }, tSecond - 0.1, {
    dur: 0.6,
    ease: "in-out-cubic",
  });
  tl.to(checkOut.face, { strokeWidth: 7 }, tSecond + 0.45, { dur: 0.2 });
  const tSensor = cue(b.cues.sensor);
  tl.to(checkOut.face, { strokeWidth: 4 }, tSensor - 0.3, { dur: 0.3 });
  tl.to(cur, { opacity: 0 }, tSensor - 0.3, { dur: 0.3 });

  // the pucks draw on under every bay, then the car pulls in
  pucks.forEach((p, k) =>
    M.appear(tl, p.g, tSensor + 0.1 + k * 0.25, { dur: 0.4, y: 0, scale: 0.6 }),
  );
  M.appear(tl, lg2, tSensor + 0.6, { dur: 0.45, y: 10 });
  const tCar = cue(b.cues.car);
  tl.to(theCar, { y: 0 }, tCar - 0.9, { dur: 1.0, ease: "out-cubic" });
  tl.to(pucks[1].core, { fill: INK }, tCar + 0.1, { dur: 0.2 });
  return [root, phone, appLabel, lg, lg2, cur];
}

// ------------------------------------------------------------------ matched
// one booking's two records over the study window, in five-minute bins (App
// over Sensor), then the count of bay-sessions matched that way
export function matched({ b, t0, tl, A, W, H, scene, img, cue }) {
  const who = A.people[b.who] ?? { name: b.who, title: "" };
  const face = speaker(scene, img, who, b.who, 70, 80, 470, 380);
  M.appear(tl, face, t0 + 0.15, { dur: 0.5, y: 16 });

  const x0 = 800;
  const x1 = 1840;
  const h0 = 6;
  const h1 = 19;
  const bins = (h1 - h0) * 12;
  const pitch = (x1 - x0) / bins;
  const X = (h) => x0 + ((h - h0) / (h1 - h0)) * (x1 - x0);
  const rows = [
    { name: "App", y: 150, on: [7.08, 17.17], fill: GOLD },
    { name: "Sensor", y: 280, on: [7.25, 16.33], fill: INK },
  ];
  const { root, s } = sheet(scene, W, H);
  const tM = cue(b.cues.matched);
  const sweep0 = tM + 0.3;
  const sweep1 = sweep0 + 2.6;
  const els = [root];
  rows.forEach((r, k) => {
    const label = type(scene, r.name, 600, r.y + 14, 180, { size: 38, weight: 500 });
    hidden([label]);
    M.appear(tl, label, tM + k * 0.15, { dur: 0.4, y: 8 });
    els.push(label);
    const cells = [];
    for (let i = 0; i < bins; i++) {
      const h = h0 + i / 12;
      const on = h >= r.on[0] && h < r.on[1];
      const c = sv("rect", { x: x0 + i * pitch, y: r.y, width: pitch - 1.6, height: 100 }, s, {
        fill: on ? r.fill : HAIR,
      });
      cells.push({ c, on, i });
    }
    hidden(cells.map((c) => c.c));
    // the bins come in left to right as the day passes
    cells.forEach(({ c, i }) =>
      tl.to(c, { opacity: 1 }, sweep0 + ((sweep1 - sweep0) * i) / bins + k * 0.05, { dur: 0.12 }),
    );
  });
  // the hours under the strips
  for (const h of [6, 9, 12, 15, 19]) {
    const t = type(scene, `${String(h).padStart(2, "0")}:00`, X(h) - 60, 392, 120, {
      size: 30,
      color: MUTED,
      align: "center",
    });
    sv("line", { x1: X(h), y1: 140, x2: X(h), y2: 384 }, s, { stroke: HAIR, strokeWidth: 2 });
    hidden([t]);
    M.appear(tl, t, tM + 0.2, { dur: 0.4, y: 0 });
    els.push(t);
  }
  hidden([root]);
  tl.to(root, { opacity: 1 }, tM, { dur: 0.3 });

  // one five-minute bin, picked out
  const tBin = cue(b.cues.bins);
  const bi = Math.round((12.5 - h0) * 12);
  const box = sv("rect", { x: x0 + bi * pitch - 5, y: 138, width: pitch + 8, height: 246 }, s, {
    fill: "none",
    stroke: GOLD,
    strokeWidth: 5,
  });
  hidden([box]);
  tl.to(box, { opacity: 1 }, tBin - 0.1, { dur: 0.3 });
  const binLabel = type(scene, "5 min", x0 + bi * pitch - 100, 84, 200, {
    size: 34,
    weight: 600,
    color: GOLD2,
    align: "center",
  });
  hidden([binLabel]);
  M.appear(tl, binLabel, tBin, { dur: 0.35, y: 8 });
  els.push(binLabel);

  // the study's span, then the count
  const tWeeks = cue(b.cues.weeks);
  const span = type(scene, "Six sites · ten weeks of weekdays · 06:00 to 19:00", 600, 480, 1240, {
    size: 36,
    color: INK2,
  });
  hidden([span]);
  M.appear(tl, span, tWeeks, { dur: 0.45, y: 10 });
  const tCount = cue(b.cues.count);
  const num = type(scene, "0", 600, 560, 900, {
    size: 150,
    weight: 300,
    color: GOLD,
    fontVariantNumeric: "tabular-nums",
  });
  const lab = type(scene, "reserved bay-sessions, matched bin by bin", 600, 740, 1240, {
    size: 40,
  });
  hidden([num, lab]);
  M.appear(tl, num, tCount - 0.1, { dur: 0.4, y: 10 });
  M.appear(tl, lab, tCount + 0.3, { dur: 0.45, y: 10 });
  const e = M.ease("out-cubic");
  tl.draw((t) => {
    const p = M.clamp((t - tCount) / 1.8, 0, 1);
    num.textContent = Math.round(b.sessions * e(p)).toLocaleString("en-AU");
  });
  els.push(face, span, num, lab);
  return els;
}

// -------------------------------------------------------------------- sites
// a seeded schedule for one site's hundred bays whose afternoon state (at
// hour TP) is exactly the site's Figure 2 pair: `sensor` cars present and
// `app` bays marked occupied. The rest of the day is illustrative.
const TP = 16;
function schedule(site, seed, noShowPct) {
  const r = C.rng(seed);
  const n = 100;
  const ns = Math.round((noShowPct / 100) * site.app);
  const late = site.app - site.sensor - ns;
  const free = n - site.app;
  const never = Math.round(free * 0.45);
  const kinds = [
    ...Array(site.sensor).fill("present"),
    ...Array(ns).fill("noshow"),
    ...Array(late).fill("late"),
    ...Array(free - never).fill("early"),
    ...Array(never).fill("none"),
  ];
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [kinds[i], kinds[j]] = [kinds[j], kinds[i]];
  }
  const OFF = 99;
  return kinds.map((k) => {
    const arr = 6.3 + 3.0 * r() ** 1.3;
    const tap = arr - 0.25 * r();
    const u = r();
    const v = r();
    if (k === "none") return { tap: OFF, arr: OFF, dep: OFF, out: OFF };
    if (k === "noshow") return { tap, arr: OFF, dep: OFF, out: OFF };
    if (k === "present") {
      const dep = TP + 0.15 + (18.8 - TP) * u;
      return { tap, arr, dep, out: dep + 0.3 + v };
    }
    if (k === "late") {
      const lag = 0.4 + 1.1 * u;
      const dep = TP - lag * (0.1 + 0.8 * v);
      return { tap, arr, dep, out: dep + lag };
    }
    const dep = 11.5 + 3.0 * u;
    return { tap, arr, dep, out: Math.min(dep + 0.2 + v, TP - 0.05) };
  });
}

// piecewise-linear through [t, value] keys, held at both ends
const keyed = (keys) => (t) => {
  if (t <= keys[0][0]) return keys[0][1];
  for (let k = 1; k < keys.length; k++) {
    const [ta, va] = keys[k - 1];
    const [tb, vb] = keys[k];
    if (t <= tb) return va + (vb - va) * M.ease("in-out-quad")((t - ta) / (tb - ta));
  }
  return keys.at(-1)[1];
};

export function sites({ b, t0, t1, tl, S, T, W, H, scene, cue }) {
  const ink = inks(S);
  const q = Object.fromEntries(Object.entries(b.cues).map(([k, v]) => [k, cue(v)]));
  const root = M.layer(scene, 0, 0);
  const els = [root];

  // ---- the day bar ----
  const bx0 = 220;
  const bx1 = 1700;
  const BX = (h) => bx0 + ((h - 6) / 13) * (bx1 - bx0);
  const barY = 78;
  const bar = M.layer(root, 0, 0);
  const { s: bs } = sheet(bar, W, 130);
  const band = (h0, h1) =>
    sv("rect", { x: BX(h0), y: barY - 20, width: BX(h1) - BX(h0), height: 40 }, bs, {
      fill: HAIR,
    });
  band(6, 9);
  band(15, 19);
  sv("line", { x1: bx0, y1: barY, x2: bx1, y2: barY }, bs, { stroke: INK, strokeWidth: 3 });
  for (let h = 6; h <= 19; h++)
    sv("line", { x1: BX(h), y1: barY - 8, x2: BX(h), y2: barY + 8 }, bs, {
      stroke: INK,
      strokeWidth: 2,
    });
  type(bar, "06:00", 60, barY - 20, 140, { size: 32, align: "right" });
  type(bar, "19:00", bx1 + 22, barY - 20, 140, { size: 32 });
  type(bar, "6:00–9:00", BX(6), 4, 170, { size: 30, color: INK2 });
  type(bar, "15:00–19:00", BX(15), 4, 190, { size: 30, color: INK2 });
  const rhoM = type(bar, `ρc ${b.morning.toFixed(2)}`, BX(6) + 176, 2, 160, {
    size: 32,
    weight: 600,
  });
  const rhoA = type(bar, `ρc ${b.afternoon.toFixed(2)}`, BX(15) + 196, 2, 160, {
    size: 32,
    weight: 600,
    color: GOLD2,
  });
  hidden([rhoM, rhoA]);
  // the playhead
  const day = keyed([
    [q.run + 0.7, 6],
    [q.agree, 9.5],
    [q.afternoon - 0.1, 14.6],
    [q.apart - 0.05, TP],
  ]);
  const head = M.layer(bar, BX(6) - 10, 0);
  const { s: hs } = sheet(head, 40, 130);
  sv("path", { d: "M0 0 L20 0 L10 14 Z", transform: `translate(0 ${barY - 40})` }, hs, {
    fill: GOLD,
  });
  sv("line", { x1: 10, y1: barY - 26, x2: 10, y2: barY + 24 }, hs, {
    stroke: GOLD,
    strokeWidth: 5,
  });
  tl.sample(
    head,
    q.run,
    q.apart + 0.2 - q.run,
    (p) => {
      const t = q.run + p * (q.apart + 0.2 - q.run);
      return { x: BX(day(t)) - 10 };
    },
    { ease: "linear", step: 0.02 },
  );
  hidden([bar]);
  M.appear(tl, bar, t0 + 0.15, { dur: 0.5, y: -10 });
  M.appear(tl, rhoM, q.agree, { dur: 0.4, y: 8 });
  M.appear(tl, rhoA, q.apart, { dur: 0.4, y: 8 });

  // ---- the six panels ----
  const PW = 590;
  const PH = 360;
  const slot = (k) => ({ x: 45 + (k % 3) * (PW + 30), y: 140 + Math.floor(k / 3) * (PH + 18) });
  const sorted = [...b.sites].sort((p, r) => r.app - p.app).map((p) => p.id);
  const pickK = b.sites.findIndex((p) => p.id === b.pick);
  const tBack = q.back - 0.25;
  const tSort = q.every + 0.4;
  const tHi = q.range;

  // bay geometry inside a panel: two double rows of 25, open to an aisle
  const bayW = 22;
  const bayH = 56;
  const ox = (PW - 25 * bayW) / 2;
  const rowY = [64, 64 + bayH, 64 + 2 * bayH + 44, 64 + 3 * bayH + 44];
  const panels = b.sites.map((site, k) => {
    const plan = schedule(site, 101 + k * 17, b.noShow);
    const p = M.layer(root, slot(k).x, slot(k).y);
    const frame = M.el("div", { class: "layer" }, p);
    Object.assign(frame.style, {
      width: `${PW}px`,
      height: `${PH}px`,
      border: `2px solid ${HAIR}`,
      boxSizing: "border-box",
      background: GROUND,
    });
    const big = site.id === b.pick;
    C.canvas(
      tl,
      p,
      (ctx, t) => {
        const h = t < q.closer ? day(t) : TP;
        const hp = C.phase(t, tHi, 0.6, "out-cubic");
        ctx.lineWidth = 1.5;
        plan.forEach((bay, i) => {
          const r = Math.floor(i / 25);
          const c = i % 25;
          const x = ox + c * bayW;
          const y = rowY[r];
          const app = bay.tap <= h && h < bay.out;
          const sen = bay.arr <= h && h < bay.dep;
          const ghost = app && !sen;
          if (app) {
            ctx.globalAlpha = ghost ? 0.9 + 0.1 * hp : 0.3 * (1 - 0.7 * hp);
            ctx.fillStyle = ink.gold;
            ctx.fillRect(x + 2, y + 2, bayW - 4, bayH - 4);
          }
          if (sen) {
            ctx.globalAlpha = 1 - 0.75 * hp;
            ctx.fillStyle = ink.ink;
            ctx.beginPath();
            ctx.roundRect(x + 4, y + 8, bayW - 8, bayH - 16, 4);
            ctx.fill();
            // a windscreen, so a mark reads as a car
            ctx.fillStyle = ink.ground;
            ctx.fillRect(x + 7, y + (r % 2 ? bayH - 22 : 17), bayW - 14, 5);
          }
        });
        // the painted lines: a divider either side of each bay, a back line
        // down the middle of each double row
        ctx.globalAlpha = 0.55;
        ctx.strokeStyle = ink.ink;
        ctx.beginPath();
        for (const y0 of [rowY[0], rowY[2]]) {
          for (let c = 0; c <= 25; c++) {
            ctx.moveTo(ox + c * bayW, y0);
            ctx.lineTo(ox + c * bayW, y0 + 2 * bayH);
          }
          ctx.moveTo(ox, y0 + bayH);
          ctx.lineTo(ox + 25 * bayW, y0 + bayH);
        }
        ctx.stroke();
        ctx.globalAlpha = 1;
      },
      { w: PW, h: PH, density: big ? 3 : 1 },
    );
    const name = type(p, `Site ${site.id}`, 20, 10, 200, { size: 36, weight: 500 });
    // the pair, sensor-audited to app-reported, for the sorted grid
    const pair = M.layer(p, 0, 0);
    const a = type(pair, `${site.sensor}%`, PW - 330, 10, 130, { size: 36, align: "right" });
    type(pair, "→", PW - 192, 10, 50, { size: 36, align: "center", color: MUTED });
    type(pair, `${site.app}%`, PW - 140, 10, 120, { size: 36, weight: 600, color: GOLD2 });
    hidden([pair]);
    // the gap, on a plate over the bays
    const plate = M.el("div", { class: "layer" }, p);
    Object.assign(plate.style, {
      width: "250px",
      height: "176px",
      background: GROUND,
      border: `3px solid ${GOLD}`,
      boxSizing: "border-box",
    });
    M.set(plate, { x: (PW - 250) / 2, y: 104 });
    const gap = type(p, `+${site.app - site.sensor}`, 0, 106, PW, {
      size: 110,
      weight: 300,
      color: GOLD,
      align: "center",
    });
    const pts = type(p, "points", 0, 226, PW, {
      size: 34,
      weight: 500,
      color: GOLD2,
      align: "center",
    });
    hidden([plate, gap, pts]);
    hidden([p]);
    M.set(p, { transformOrigin: "0 0" });
    return { p, site, k, pair, gap, pts, plate, name, a };
  });

  panels.forEach(({ p, k }) => M.appear(tl, p, t0 + 0.3 + k * 0.08, { dur: 0.5, y: 14 }));

  // ---- line 4: the cursor picks a site, and it fills the frame ----
  const pk = panels[pickK];
  const cur = pointer(root);
  const home = slot(pickK);
  M.set(cur, { x: W / 2, y: H - 120 });
  tl.to(cur, { opacity: 1 }, q.closer - 0.6, { dur: 0.25 });
  tl.to(cur, { x: home.x + PW / 2, y: home.y + PH / 2 }, q.closer - 0.5, {
    dur: 0.65,
    ease: "in-out-cubic",
  });
  tl.to(cur, { scale: 0.82 }, q.closer + 0.2, { dur: 0.1 });
  tl.to(cur, { scale: 1 }, q.closer + 0.32, { dur: 0.12 });
  tl.to(cur, { opacity: 0 }, q.closer + 0.45, { dur: 0.2 });
  // a gold ring round the picked panel as it is pressed
  const ring = M.el("div", { class: "layer" }, root);
  Object.assign(ring.style, {
    width: `${PW + 12}px`,
    height: `${PH + 12}px`,
    border: `6px solid ${GOLD}`,
    boxSizing: "border-box",
  });
  M.set(ring, { x: home.x - 6, y: home.y - 6, opacity: 0 });
  tl.to(ring, { opacity: 1 }, q.closer + 0.2, { dur: 0.12 });
  tl.to(ring, { opacity: 0 }, q.closer + 0.5, { dur: 0.2 });

  const tGrow = q.closer + 0.4;
  const zs = Math.min(W / PW, H / PH);
  tl.to(pk.p, { x: W / 2 - (PW / 2) * zs, y: H / 2 - (PH / 2) * zs, scale: zs }, tGrow, {
    dur: 0.8,
    ease: "in-out-cubic",
  });
  panels.filter((x) => x !== pk).forEach(({ p }) => tl.to(p, { opacity: 0 }, tGrow, { dur: 0.35 }));
  tl.to(bar, { opacity: 0 }, tGrow, { dur: 0.35 });
  tl.to(pk.p, { opacity: 0 }, tGrow + 0.8, { dur: 0.2 });

  // ---- the detail: two bays through a day against their two records ----
  const det = M.layer(root, 0, 0);
  const { s: ds } = sheet(det, W, H);
  const sx0 = 540;
  const sx1 = 1560;
  const SX = (h) => sx0 + ((h - 6) / 13) * (sx1 - sx0);
  type(det, `Site ${b.pick}`, 80, 18, 400, { size: 46, weight: 300 });
  for (const h of [6, 9, 12, 15, 19]) {
    type(det, `${String(h).padStart(2, "0")}:00`, SX(h) - 60, 70, 120, {
      size: 30,
      color: MUTED,
      align: "center",
    });
    sv("line", { x1: SX(h), y1: 116, x2: SX(h), y2: 800 }, ds, { stroke: HAIR, strokeWidth: 2 });
  }
  const detail = (top, label) => {
    const k = kicker(det, label, 80, top, 440);
    hidden([k]);
    // the bay: two dividers and a back line, open at the top
    const x = 110;
    const y = top + 56;
    const w = 190;
    const h = 260;
    sv("path", { d: `M${x} ${y} L${x} ${y + h} L${x + w} ${y + h} L${x + w} ${y}` }, ds, {
      fill: "none",
      stroke: INK,
      strokeWidth: 5,
    });
    const claim = sv("rect", { x: x + 10, y: y + 10, width: w - 20, height: h - 20, rx: 6 }, ds, {
      fill: GOLD,
      fillOpacity: 0.3,
      stroke: GOLD,
      strokeWidth: 6,
    });
    hidden([claim]);
    const pk2 = puck(ds, x + w / 2, y + h / 2 + 50, 24);
    // the two strips
    const strips = ["App", "Sensor"].map((name, j) => {
      const sy = top + 66 + j * 100;
      type(det, name, 330, sy + 18, 190, { size: 36, weight: 500 });
      sv("rect", { x: sx0, y: sy, width: sx1 - sx0, height: 80 }, ds, { fill: HAIR });
      const bar = sv("rect", { x: sx0, y: sy, width: 0, height: 80 }, ds, {
        fill: j === 0 ? GOLD : INK,
      });
      return { sy, bar };
    });
    // the playhead
    const ph = sv("line", { x1: 0, y1: top + 52, x2: 0, y2: top + 258 }, ds, {
      stroke: INK,
      strokeWidth: 4,
    });
    hidden([ph]);
    return { k, x, y, w, h, claim, pk: pk2, strips, ph };
  };
  const r1 = detail(130, "No-show");
  const r2 = detail(500, "Release lag");

  // the strips grow with each row's own clock, a pure function of t
  const run = (row, clock, on, carOn) => {
    tl.draw((t) => {
      const h = clock(t);
      const seg = (span, el) => {
        const a = Math.min(h, span[1]);
        const w = a > span[0] ? SX(a) - SX(span[0]) : 0;
        el.setAttribute("x", SX(span[0]));
        el.setAttribute("width", Math.max(0, w));
      };
      seg(on.app, row.strips[0].bar);
      if (on.sensor) seg(on.sensor, row.strips[1].bar);
      row.ph.setAttribute("x1", SX(h));
      row.ph.setAttribute("x2", SX(h));
      const app = h >= on.app[0] && h < on.app[1];
      row.claim.style.opacity = app ? 1 : 0;
      if (carOn) carOn(on.sensor && h >= on.sensor[0] && h < on.sensor[1]);
    });
  };
  // row 1: checked in, never parked, held occupied for the whole window
  const tIn = tGrow + 0.85;
  const c1 = keyed([
    [q.noshow - 0.2, 6],
    [q.allday + 0.3, 19],
  ]);
  run(r1, c1, { app: [7.17, 19.5] }, null);
  // row 2: parked, gone at "leaves", checked out 47 minutes on
  const dep = 16.08;
  const out = dep + b.lag / 60;
  const tAnd = T.word(4, "And", 2);
  const c2 = keyed([
    [tAnd - 0.1, 6],
    [q.leaves - 0.35, 15.6],
    [q.leaves + 0.05, dep],
    [q.checkout + 0.45, out],
  ]);
  const car2 = car(ds, r2.x + 22, r2.y + 30, r2.w - 44, r2.h - 60);
  const carLit = (on) => {
    car2.style.opacity = on ? 1 : 0;
    r2.pk.core.style.fill = on ? ink.ink : "none";
  };
  run(r2, c2, { app: [7.25, out], sensor: [7.33, dep] }, carLit);

  hidden([det]);
  tl.to(det, { opacity: 1 }, tIn - 0.05, { dur: 0.3 });
  M.appear(tl, r1.k, q.noshow - 0.1, { dur: 0.4, y: 8 });
  tl.to(r1.ph, { opacity: 1 }, q.checked - 0.2, { dur: 0.2 });
  tl.to(r1.ph, { opacity: 0 }, q.allday + 0.5, { dur: 0.3 });
  // row 2 waits for its line
  M.appear(tl, r2.k, tAnd - 0.1, { dur: 0.4, y: 8 });
  tl.to(r2.ph, { opacity: 1 }, tAnd - 0.1, { dur: 0.2 });

  // the gap the app holds open: a gold bracket over the app strip
  const gy = r2.strips[0].sy - 14;
  const brk = sv(
    "path",
    { d: `M${SX(dep)} ${gy + 10} L${SX(dep)} ${gy} L${SX(out)} ${gy} L${SX(out)} ${gy + 10}` },
    ds,
    { fill: "none", stroke: GOLD, strokeWidth: 5 },
  );
  hidden([brk]);
  tl.to(brk, { opacity: 1 }, q.lag - 0.1, { dur: 0.3 });
  const brkL = type(det, `${b.lag} min`, SX(dep) - 160, gy - 50, 160, {
    size: 34,
    weight: 600,
    color: GOLD2,
    align: "right",
  });
  hidden([brkL]);
  M.appear(tl, brkL, q.lag, { dur: 0.35, y: 6 });

  // the numbers, across all six sites
  const stat = (top, value, label, at) => {
    const v = type(det, value, 1600, top + 64, 300, {
      size: 88,
      weight: 300,
      color: GOLD,
      whiteSpace: "nowrap",
    });
    const l = type(det, label, 1600, top + 170, 300, { size: 30, color: INK2, lineHeight: 1.25 });
    hidden([v, l]);
    M.appear(tl, [v, l], at, { dur: 0.45, y: 10 });
  };
  stat(130, `${b.noShow}%`, "of daily bookings,\nall six sites", T.word(4, "eleven"));
  stat(500, `${b.lag} min`, "mean lag,\nall six sites", q.lag + 0.3);

  // ---- line 5: back into the grid, re-sorted by app-reported ----
  tl.to(det, { opacity: 0 }, tBack - 0.35, { dur: 0.2 });
  tl.to(pk.p, { opacity: 1 }, tBack - 0.2, { dur: 0.2 });
  tl.to(pk.p, { x: home.x, y: home.y, scale: 1 }, tBack, { dur: 0.8, ease: "in-out-cubic" });
  panels
    .filter((x) => x !== pk)
    .forEach(({ p }) => tl.to(p, { opacity: 1 }, tBack + 0.35, { dur: 0.4 }));
  const head2 = type(root, "", 0, 30, W, { size: 40, weight: 400, align: "center" });
  head2.append("Afternoon-peak utilisation (%): sensor-audited → ");
  M.el("span", { class: "gold", text: "app-reported" }, head2);
  hidden([head2]);
  M.appear(tl, head2, tBack + 0.7, { dur: 0.5, y: 10 });
  panels.forEach(({ p, site, pair }, k) => {
    const to = slot(sorted.indexOf(site.id));
    tl.to(p, { x: to.x, y: to.y }, tSort + k * 0.04, { dur: 0.9, ease: "in-out-cubic" });
    M.appear(tl, pair, q.every + 1.5 + sorted.indexOf(site.id) * 0.15, { dur: 0.4, y: 8 });
  });
  // the gap in gold, the bays dimmed under it
  panels.forEach(({ gap, pts, plate, site }) => {
    const at = tHi + 0.4 + sorted.indexOf(site.id) * 0.12;
    M.appear(tl, plate, at - 0.1, { dur: 0.4, y: 0, scale: 0.9 });
    M.appear(tl, gap, at, { dur: 0.45, y: 10 });
    M.appear(tl, pts, at + 0.1, { dur: 0.45, y: 10 });
  });
  hidden([root]);
  tl.set(root, { opacity: 1 }, t0);
  return els;
}

// ----------------------------------------------------------------- waitlist
// Figure 3: the sensor-to-release check-out lag at sites without a waitlist
// and at waitlist sites, as the figure draws them (whiskers, quartiles,
// median), and the text's medians
export function waitlist({ b, t0, tl, A, W, H, scene, img, cue }) {
  const who = A.people[b.who] ?? { name: b.who, title: "" };
  const face = speaker(scene, img, who, b.who, 70, 80, 470, 380);
  M.appear(tl, face, t0 + 0.15, { dur: 0.5, y: 16 });

  const { root, s } = sheet(scene, W, H);
  const ax = 860;
  const ax1 = 1800;
  const y0 = 720; // 0 minutes
  const y1 = 110; // 100 minutes
  const Y = (m) => y0 + ((y1 - y0) * m) / 100;
  const axis = M.svg("g", {}, s);
  sv("line", { x1: ax, y1: y0, x2: ax1, y2: y0 }, axis, { stroke: INK, strokeWidth: 3 });
  const ticks = [];
  for (const m of [20, 40, 60, 80]) {
    sv("line", { x1: ax, y1: Y(m), x2: ax1, y2: Y(m) }, axis, { stroke: HAIR, strokeWidth: 2 });
    ticks.push(
      type(scene, String(m), ax - 90, Y(m) - 20, 70, { size: 32, align: "right", color: MUTED }),
    );
  }
  const ylab = type(scene, "Sensor-to-release check-out lag (minutes)", 640, 52, 1200, {
    size: 32,
    color: INK2,
  });
  hidden([axis, ...ticks, ylab]);
  M.appear(tl, [axis, ...ticks, ylab], t0 + 0.3, { dur: 0.5, y: 0, stagger: 0.03 });

  const cues = Object.fromEntries(Object.entries(b.cues).map(([k, v]) => [k, cue(v)]));
  const bw = 230;
  const centres = [ax + 260, ax + 680];
  const at = [cues.sites, cues.waiting];
  const meds = [];
  const els = [face, root, ...ticks, ylab];
  b.boxes.forEach((bx, k) => {
    const cx = centres[k];
    const g = M.svg("g", {}, s);
    sv("line", { x1: cx, y1: Y(bx.lo), x2: cx, y2: Y(bx.hi) }, g, { stroke: INK, strokeWidth: 3 });
    for (const m of [bx.lo, bx.hi])
      sv("line", { x1: cx - 50, y1: Y(m), x2: cx + 50, y2: Y(m) }, g, {
        stroke: INK,
        strokeWidth: 3,
      });
    sv("rect", { x: cx - bw / 2, y: Y(bx.q3), width: bw, height: Y(bx.q1) - Y(bx.q3) }, g, {
      fill: GROUND,
      stroke: INK,
      strokeWidth: 4,
    });
    const med = sv("line", { x1: cx - bw / 2, y1: Y(bx.med), x2: cx + bw / 2, y2: Y(bx.med) }, g, {
      stroke: INK,
      strokeWidth: 6,
    });
    meds.push(med);
    M.set(g, { transformOrigin: `${cx}px ${y0}px` });
    hidden([g]);
    tl.fromTo(g, { opacity: 0, scaleY: 0.02 }, { opacity: 1, scaleY: 1 }, at[k], {
      dur: 0.7,
      ease: "out-cubic",
    });
    const lab = type(scene, bx.label, cx - 200, y0 + 20, 400, { size: 36, align: "center" });
    hidden([lab]);
    M.appear(tl, lab, at[k] + 0.1, { dur: 0.4, y: 8 });
    els.push(lab);
  });
  // no difference: both medians light, level
  meds.forEach((m) => tl.to(m, { stroke: GOLD }, cues.difference, { dur: 0.3 }));
  const level = sv("line", { x1: ax, y1: Y(46), x2: ax1, y2: Y(46) }, s, {
    stroke: GOLD,
    strokeWidth: 3,
    strokeDasharray: "14 10",
  });
  hidden([level]);
  tl.to(level, { opacity: 1 }, cues.difference + 0.1, { dur: 0.4 });
  const read = type(scene, "Median lag: 44 vs. 46 minutes", 640, 800, 1200, {
    size: 40,
    weight: 500,
    color: GOLD2,
  });
  hidden([read]);
  M.appear(tl, read, cues.median, { dur: 0.45, y: 8 });
  els.push(read);
  return els;
}

// --------------------------------------------------------------------- next
// the authors, and the test they suggest: the check-out tap accepted only
// inside the car park. The bays and the phone are the opening's, so the close
// rhymes with it.
export function next({ b, t0, tl, A, W, H, scene, img, cue }) {
  const els = b.people.map((id, k) => {
    const who = A.people[id] ?? { name: id, title: "" };
    const row = M.layer(scene, 70, 70 + k * 380);
    const face = img({ headshot: id });
    face.classList.add("headshot");
    Object.assign(face.style, {
      position: "absolute",
      width: "230px",
      height: "230px",
      left: "0",
      top: "0",
    });
    row.appendChild(face);
    type(row, who.name, 0, 246, 480, { size: 40, weight: 300 });
    type(row, who.title, 0, 298, 480, { size: 28, color: INK2, lineHeight: 1.25 });
    hidden([row]);
    M.appear(tl, row, t0 + 0.2 + k * 0.3, { dur: 0.5, y: 14 });
    return row;
  });
  const q = Object.fromEntries(Object.entries(b.cues).map(([k, v]) => [k, cue(v)]));
  const { root, s } = sheet(scene, W, H);
  // eight bays, from above, open to the aisle below
  const bx0 = 760;
  const bw = 100;
  const by = 150;
  const bh = 220;
  const lot = M.svg("g", {}, s);
  sv("line", { x1: bx0 - 20, y1: by, x2: bx0 + 8 * bw + 20, y2: by }, lot, {
    stroke: INK,
    strokeWidth: 5,
  });
  for (let k = 0; k <= 8; k++)
    sv("line", { x1: bx0 + k * bw, y1: by, x2: bx0 + k * bw, y2: by + bh }, lot, {
      stroke: INK,
      strokeWidth: 5,
    });
  hidden([lot]);
  M.appear(tl, lot, t0 + 0.3, { dur: 0.5, y: 10 });
  // the boundary the tap must come from
  const fence = sv("rect", { x: 700, y: 100, width: 920, height: 680, rx: 24 }, s, {
    fill: "none",
    stroke: GOLD,
    strokeWidth: 6,
    strokeDasharray: "26 16",
  });
  hidden([fence]);
  tl.to(fence, { opacity: 1 }, q.fence, { dur: 0.5 });
  const lab = kicker(scene, "Car park", 730, 700, 400);
  hidden([lab]);
  M.appear(tl, lab, q.fence + 0.2, { dur: 0.4, y: 8 });
  // the phone, outside the boundary, then carried inside
  const phone = M.layer(scene, 1660, 330);
  const { s: ps } = sheet(phone, 230, 380);
  sv("rect", { x: 0, y: 0, width: 230, height: 380, rx: 32 }, ps, {
    fill: GROUND,
    stroke: INK,
    strokeWidth: 5,
  });
  const face = sv("rect", { x: 22, y: 250, width: 186, height: 90, rx: 14 }, ps, {
    fill: GROUND,
    stroke: INK,
    strokeWidth: 4,
  });
  const lit = sv("rect", { x: 22, y: 250, width: 186, height: 90, rx: 14 }, ps, {
    fill: GOLD,
    stroke: INK,
    strokeWidth: 4,
  });
  hidden([lit]);
  type(phone, "Bay reserved", 20, 40, 190, { size: 30, weight: 500 });
  const btnText = type(phone, "Check out", 22, 274, 186, { size: 34, weight: 500, align: "center" });
  M.set(btnText, { opacity: 0.35 });
  M.set(face, { opacity: 0.35 });
  hidden([phone]);
  M.appear(tl, phone, t0 + 0.5, { dur: 0.5, y: 14 });
  tl.to(phone, { x: 1300, y: 390 }, q.move, { dur: 0.9, ease: "in-out-cubic" });
  tl.to([btnText, face], { opacity: 1 }, q.on - 0.1, { dur: 0.2 });
  tl.to(lit, { opacity: 1 }, q.on + 0.15, { dur: 0.15 });
  return [...els, root, lab, phone];
}
