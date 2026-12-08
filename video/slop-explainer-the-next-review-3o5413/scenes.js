// The Next Review Will See to It, Explained: the scenes this video draws for
// itself (beats.js calls one export per `scene` beat in spec.json). One
// simulated rig is followed along a time strip, in the paper's natural
// periods. A gold playhead travels the strip once; the array's offset from
// its templates writes the mismatch trace above it, every review ticks onto
// the strip, and at the end of each stretch a pin drops and the table under
// the strip takes that stretch's column of the paper's Table 1. A drawn
// cursor tightens the review interval three times, scrubs the playhead back
// over the last stretch, and switches what the cost is charged against.
//
// Every number on screen is the paper's (slop-paper-scheduled-review-of-
// 1ai8hj): the review intervals 1.00, 0.50, 0.20 and 0.06 and the shares of
// reviews ending in recalibration 35.91, 14.45, 3.18 and 0.34 per cent
// (Table 1), "about one review in 290" and the cost of 3.72 times continuous
// monitoring (Simulations, Table 1), and the fixed-horizon rule's cost within
// 3% of it. The counter is a count of the review ticks on screen. The drift
// itself is sim.js, a seeded run of the paper's model, and the array, the
// tissue and the control panel are schematic.
//
// The picture is designed on a 1920 x 890 landscape scene area and fitted to
// W x H. It is one world, built once (`world`) and shared by the scenes,
// which add their own cues; the last scene returns the root for the engine
// to clear.

import * as M from "./kit/motion/motion.js";
import * as C from "./kit/motion/canvas.js";
import { build as simulate, DT, XSTAR } from "./sim.js";

// ---------------------------------------------------------------- the data
const SHARES = ["35.91%", "14.45%", "3.18%", "0.34%"]; // Table 1, next-review rule
const INTERVALS = ["1.00", "0.50", "0.20", "0.06"]; // Table 1, review interval
const ONE_IN = "about one review in 290";
const COST = "3.72 ×";
const COST_OF = "the cost of continuous monitoring";
const REPAIR = "within 3%";
const REPAIR_OF = "of continuous monitoring";

// ---------------------------------------------------------------- tokens
const ink = "var(--video-text)";
const gold = "var(--video-accent)";
const text2 = "var(--video-text-2)";
const kickerInk = "var(--video-accent-2)";
const line = "var(--rule)";
const muted = "var(--muted)";
const hairline = "var(--hairline)";
const ground = "var(--video-ground)";

// ---------------------------------------------------------------- geometry
const DW = 1920;
const DH = 890;
const U_END = 36.6;
const AX = { x0: 452, x1: 1868 };
const AXW = AX.x1 - AX.x0;
// the view zooms out each time the schedule is tightened: the natural periods
// across the strip, and the px per unit of mismatch, at each of the four stages
const STAGES = [
  { V: 6.6, sy: 90 },
  { V: 13.7, sy: 80 },
  { V: 19.9, sy: 62 },
  { V: U_END, sy: 40 },
];
const ZOOM = 0.75; // seconds a zoom takes
const PX = AXW / U_END; // px per natural period, in the last view
const ux = (u) => AX.x0 + u * PX;
const TR = { cy: 488, sy: 40 }; // the trace: zero line, px per unit of mismatch in the last view
const ty = (x) => TR.cy - x * TR.sy;
// a view: px per natural period (k) and px per unit of mismatch (sy); the
// first four are the stages, and the view between two is eased in a zoom
const VIEWS = STAGES.map((s) => ({ k: AXW / s.V, sy: s.sy }));
const uxV = (u, v) => AX.x0 + u * v.k;
const tyV = (x, v) => TR.cy - x * v.sy;
const STRIP = 708;
const ROW1 = 728; // the table under the strip: review interval
const ROW2 = 770; // and the share of reviews ending in recalibration
const PLATE = { x: 40, y: 150, w: 380, h: 526, cx: 160 };
const TIP = TR.cy - PLATE.y; // the array's tip, in the plate, at no mismatch
const PANEL = { x: 680, seg: 120, tog: 262, cell: 56, rowA: 62, rowB: 172 };
const LAMPS = { x: 1322, y: [92, 164] };
const COUNT = { x: 1612 };
const BRACKET = 296;
const CV = { x: PLATE.x + PLATE.w, y: 290, w: DW - (PLATE.x + PLATE.w), h: 440 };

// ---------------------------------------------------------------- helpers
const hidden = (els) => M.set(els, { opacity: 0 });
const fadeIn = (tl, els, t, dur = 0.4, stagger = 0) =>
  tl.to(els, { opacity: 1 }, t, { dur, stagger, ease: "out-cubic" });
const fadeOut = (tl, els, t, dur = 0.35) =>
  tl.to(els, { opacity: 0 }, t, { dur, ease: "in-cubic" });
const tok = (S, name) => getComputedStyle(S.root).getPropertyValue(name).trim();

// the picture layers by design (a selected cell over its unselected twin, a
// clipped plate, labels under a transparent canvas): say so to the layout lint
function allow(e) {
  for (const k of ["overlap", "occlusion", "overflow"])
    e.setAttribute(`data-layout-allow-${k}`, "");
  return e;
}

// a line of type at (x, y), y its top; `anchor` as in SVG. Returns the layer
// (tween that), with the text node at `.t`.
function txt(parent, s, x, y, o = {}) {
  const { size = 32, weight = 400, color = ink, anchor = "start", kicker = false } = o;
  const box = M.layer(parent, x, y);
  allow(box);
  const e = M.el("div", { text: s }, box);
  Object.assign(e.style, {
    position: "absolute",
    top: "0px",
    whiteSpace: "nowrap",
    lineHeight: "1.1",
    fontSize: `${size}px`,
    fontWeight: kicker ? 600 : weight,
    color: kicker ? kickerInk : color,
    fontVariantNumeric: "tabular-nums",
    ...(kicker ? { letterSpacing: "0.08em", textTransform: "uppercase" } : {}),
  });
  if (anchor === "end") e.style.right = "0px";
  else {
    e.style.left = "0px";
    if (anchor === "middle") e.style.transform = "translateX(-50%)";
  }
  box.t = e;
  return box;
}
function box(parent, x, y, w, h, style = {}) {
  const d = M.layer(parent, x, y);
  allow(d);
  Object.assign(d.style, { width: `${w}px`, height: `${h}px`, boxSizing: "border-box", ...style });
  return d;
}
function svgAt(parent, x, y, w, h, clip = false) {
  const d = M.layer(parent, x, y);
  const s = M.svg("svg", { width: w, height: h, viewBox: `0 0 ${w} ${h}` }, d);
  Object.assign(s.style, { overflow: clip ? "hidden" : "visible", display: "block" });
  allow(s);
  allow(d);
  return { d, s };
}
function shape(parent, tag, attrs, style = {}) {
  const e = M.svg(tag, { fill: "none", ...attrs }, parent);
  if (tag === "g") allow(e);
  Object.assign(e.style, style);
  return e;
}

// a move with a short ramp at each end and an even speed between
const run = (p, r = 0.16) => {
  const v = 1 / (1 - r);
  if (p < r) return (v * p * p) / (2 * r);
  if (p > 1 - r) return 1 - (v * (1 - p) ** 2) / (2 * r);
  return v * (p - r / 2);
};
const EASE = {
  linear: (p) => p,
  io: M.ease("in-out-cubic"),
  in: M.ease("in-quad"),
  out: M.ease("out-quad"),
  run,
};
// the playhead's place on the strip as a function of video time, through
// keys { t, u, ease }: the ease is the one the move into that key takes
function schedule(keys) {
  return (t) => {
    if (t <= keys[0].t) return keys[0].u;
    for (let i = 1; i < keys.length; i++) {
      if (t > keys[i].t) continue;
      const a = keys[i - 1];
      const b = keys[i];
      if (a.u === b.u) return a.u;
      return a.u + (b.u - a.u) * EASE[b.ease ?? "linear"]((t - a.t) / (b.t - a.t));
    }
    return keys.at(-1).u;
  };
}
// the first time in [t0, t1] at which a rising U reaches u
function reaches(U, u, t0, t1) {
  let lo = t0;
  let hi = t1;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (U(mid) >= u - 1e-7) hi = mid;
    else lo = mid;
  }
  return hi;
}
// the last index of a sorted array of times at or before t, or -1
function lastAtOrBefore(times, t) {
  let lo = -1;
  let hi = times.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (times[mid] <= t) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}

// the researcher speaking, top left: their headshot, name and school
function chip(parent, A, img, ref) {
  const who = A.people[ref.headshot];
  const b = M.layer(parent, 40, 16);
  const face = img(ref);
  face.classList.add("headshot");
  Object.assign(face.style, {
    position: "absolute",
    left: "0px",
    top: "0px",
    width: "116px",
    height: "116px",
  });
  b.appendChild(face);
  const line = (s, top, size, color) => {
    const e = M.el("div", { text: s }, b);
    Object.assign(e.style, {
      position: "absolute",
      left: "140px",
      top: `${top}px`,
      fontSize: `${size}px`,
      whiteSpace: "nowrap",
      color,
    });
  };
  line(who.name, 10, 44, ink);
  line(who.school, 68, 30, text2);
  hidden(b);
  return b;
}

// ---------------------------------------------------------------- the world
const WORLD = new WeakMap();
function world(ctx) {
  const { scene, S, W, H, T, tl } = ctx;
  if (WORLD.has(scene)) return WORLD.get(scene);
  const k = Math.min(W / DW, H / DH);
  const root = M.layer(scene, (W - DW * k) / 2, (H - DH * k) / 2);
  Object.assign(root.style, { width: `${DW}px`, height: `${DH}px` });
  M.set(root, { scale: k });
  const c = {
    ink: tok(S, "--video-text"),
    gold: tok(S, "--video-accent"),
    ground: tok(S, "--video-ground"),
  };
  const d = simulate();
  const w = { root, c, d };
  WORLD.set(scene, w);

  // ---- the cues every scene shares, and the playhead's schedule
  const q = {
    in: T.word(0, "drifts") - 0.25,
    go: T.word(0, "drifts") + 0.3,
    weighs: T.word(2, "weighs"),
    pin1: T.word(3, "thirty-six"),
    click1: T.word(3, "two"),
    pin2: T.word(3, "fourteen"),
    click2: T.word(3, "Five"),
    pin3: T.word(3, "three"),
    click3: T.word(4, "fastest"),
    pin4: T.word(4, "ninety"),
    grab: T.word(6, "mismatch") - 0.25,
    back: T.word(6, "grow") + 0.5,
    toggle: T.word(7, "horizon"),
    again: T.word(7, "Charge"),
    done: T.word(7, "works"),
  };
  w.q = q;
  const [s1, s2, s3, s4] = d.stretches;
  const keys = [
    { t: q.go, u: 0 },
    { t: T.word(1, "reviews") + 0.1, u: 1, ease: "run" },
    { t: T.word(1, "carry"), u: 2, ease: "out" },
    { t: T.word(2, "reviewer"), u: 2 },
    { t: T.end(2) + 0.25, u: 3, ease: "io" },
    { t: T.start(3) + 0.3, u: 3 },
    { t: q.pin1, u: s1.u1, ease: "io" },
    { t: q.click1 + 0.3, u: s1.u1 },
    { t: q.pin2, u: s2.u1, ease: "run" },
    { t: q.click2 + 0.3, u: s2.u1 },
    { t: q.pin3, u: s3.u1, ease: "run" },
    { t: q.click3 + 0.4, u: s3.u1 },
    { t: q.pin4, u: s4.u1, ease: "run" },
    { t: q.grab, u: s4.u1 },
    { t: q.back, u: s4.u0, ease: "io" },
    { t: q.again, u: s4.u0 },
    { t: q.done, u: s4.u1, ease: "run" },
  ];
  const U = schedule(keys);
  w.U = U;
  // the view zooms out as each new interval is pressed, to take in the stretch
  // it starts; the DOM that sits at a time on the strip follows on the same ease
  const zoomAt = [q.click1, q.click2, q.click3].map((t) => t + 0.05);
  const view = (t) => {
    let j = 0;
    while (j < zoomAt.length && t >= zoomAt[j]) j++;
    if (j === 0) return VIEWS[0];
    const p = C.phase(t, zoomAt[j - 1], ZOOM, "in-out-cubic");
    const a = VIEWS[j - 1];
    const b = VIEWS[j];
    return { k: a.k + (b.k - a.k) * p, sy: a.sy + (b.sy - a.sy) * p };
  };
  w.view = view;
  // place an element at time u on the strip in stage j's view, and keep it there
  const follow = (e, u, j, dx = 0) => {
    M.set(e, { x: uxV(u, VIEWS[j]) + dx });
    for (let i = j; i < zoomAt.length; i++)
      tl.to(e, { x: uxV(u, VIEWS[i + 1]) + dx }, zoomAt[i], { dur: ZOOM, ease: "in-out-cubic" });
  };
  // when each review is held, on the first pass and on the fixed-horizon pass
  const timesA = d.reviews.map((r) => reaches(U, r.u, q.go, q.grab));
  const timesB = d.alt.reviews.map((r) => reaches(U, r.u, q.again, q.done));
  const recalA = d.reviews.map((r, i) => ({ ...r, t: timesA[i] })).filter((r) => r.recal);
  const recalB = d.alt.reviews.map((r, i) => ({ ...r, t: timesB[i] })).filter((r) => r.recal);
  const recalTimesA = recalA.map((r) => r.t);
  const recalTimesB = recalB.map((r) => r.t);
  w.recalA = recalA;

  // the mismatch at u, on either pass; at a recalibration step it is the reset
  const at = (x, peak, k0, u) => {
    const f = u / DT - k0;
    const n = x.length - 1;
    const i = Math.min(Math.floor(f + 1e-7), n);
    if (i >= n) return x[n];
    const next = peak.has(k0 + i + 1) ? peak.get(k0 + i + 1) : x[i + 1];
    return x[i] + (next - x[i]) * M.clamp(f - i, 0, 1);
  };
  const xA = (u) => at(d.x, d.peak, 0, u);
  const xB = (u) => at(d.alt.x, d.alt.peak, d.alt.k0, Math.max(u, s4.u0));
  const state = (t) => {
    const u = U(t);
    const B = t >= q.toggle;
    const scrub = t >= q.grab && !B;
    return { u, B, scrub, x: B ? xB(u) : xA(u), far: t >= q.grab ? U_END : u };
  };
  // the templates moving to the array at a recalibration, then both settling:
  // the array's and the templates' offsets, in units of mismatch
  const SNAP = 0.22;
  const SETTLE = 0.38;
  const outC = M.ease("out-cubic");
  const ioC = M.ease("in-out-cubic");
  const offsets = (t, st) => {
    if (st.scrub || t < q.go) return { a: st.x, g: 0, snap: false };
    const list = st.B ? recalB : recalA;
    const times = st.B ? recalTimesB : recalTimesA;
    const i = lastAtOrBefore(times, t);
    if (i < 0 || t - times[i] > SNAP + SETTLE) return { a: st.x, g: 0, snap: false };
    const peak = (st.B ? d.alt.peak : d.peak).get(list[i].k);
    const dt = t - times[i];
    if (dt < SNAP) return { a: peak + st.x, g: peak * outC(dt / SNAP), snap: true };
    const left = 1 - ioC((dt - SNAP) / SETTLE);
    return { a: peak * left + st.x, g: peak * left, snap: true };
  };

  // ---- the plate: the array in tissue, its templates dashed where fitted
  const plate = svgAt(root, PLATE.x, PLATE.y, PLATE.w, PLATE.h, true);
  hidden(plate.d);
  w.plate = plate.d;
  {
    const s = plate.s;
    const cx = PLATE.cx;
    // the tissue's surface, and the cells in it
    shape(s, "path", {
      d: `M0,58 C70,48 130,62 ${cx - 20},56 M${cx + 20},56 C240,50 310,64 ${PLATE.w},54`,
      stroke: line,
      "stroke-width": 2.5,
    });
    const cell = (x, y, sc = 1, flip = 1) => {
      const g = shape(s, "g", { transform: `translate(${x},${y}) scale(${sc * flip},${sc})` });
      shape(g, "path", {
        d: "M0,-14 V-62 M0,-44 L-14,-60 M0,-34 L13,-52 M-12,10 L-32,24 M12,10 L30,26 M0,10 V40",
        stroke: line,
        "stroke-width": 2 / sc,
        "stroke-linecap": "round",
      });
      shape(g, "path", {
        d: "M0,-14 L12,10 L-12,10 Z",
        stroke: line,
        "stroke-width": 2.5 / sc,
        "stroke-linejoin": "round",
        fill: ground,
      });
    };
    cell(64, 246, 1.1);
    cell(98, 392, 0.95, -1);
    cell(52, 496, 1.05);
    cell(268, 222, 1, -1);
    cell(314, 452, 1.1);
    cell(244, 352, 0.9);
    const outline = `M${cx - 15},-600 V${TIP - 44} L${cx},${TIP} L${cx + 15},${TIP - 44} V-600`;
    // the templates: the array's outline where the sorter last fitted it
    const ghost = shape(s, "g", {});
    shape(ghost, "path", {
      d: outline,
      stroke: line,
      "stroke-width": 2.5,
      "stroke-dasharray": "9 7",
    });
    for (let i = 0; i < 7; i++)
      shape(ghost, "rect", {
        x: cx - 7,
        y: TIP - 78 - i * 38,
        width: 14,
        height: 14,
        stroke: line,
        "stroke-width": 1.5,
        "stroke-dasharray": "4 3",
      });
    // the mismatch, in gold beside the tip
    const dim = shape(s, "path", { stroke: gold, "stroke-width": 4, "stroke-linecap": "butt" });
    // the array
    const array = shape(s, "g", {});
    shape(array, "path", {
      d: outline,
      stroke: ink,
      "stroke-width": 3,
      "stroke-linejoin": "round",
      fill: ground,
    });
    for (let i = 0; i < 7; i++)
      shape(array, "rect", { x: cx - 7, y: TIP - 78 - i * 38, width: 14, height: 14, fill: ink });
    // the legend, above the tissue
    shape(s, "path", { d: "M12,30 H44", stroke: ink, "stroke-width": 3 });
    shape(s, "path", {
      d: `M${cx + 32},30 H${cx + 64}`,
      stroke: line,
      "stroke-width": 2.5,
      "stroke-dasharray": "9 7",
    });
    shape(s, "rect", {
      x: 1,
      y: 1,
      width: PLATE.w - 2,
      height: PLATE.h - 2,
      stroke: line,
      "stroke-width": 2,
    });
    Object.assign(w, { ghost, array, dim });
  }
  const legend = [
    txt(root, "array", PLATE.x + 52, PLATE.y + 12, { size: 30 }),
    txt(root, "templates", PLATE.x + PLATE.cx + 72, PLATE.y + 12, { size: 30 }),
  ];
  hidden(legend);
  w.legend = legend;

  // ---- the trace panel's furniture: zero line, title, thresholds
  const zero = box(root, PLATE.x + PLATE.w, TR.cy - 1, AX.x1 - PLATE.x - PLATE.w + 12, 2, {
    background: hairline,
  });
  hidden(zero);
  const title = txt(root, "Mismatch between array and templates", AX.x0 + 4, 246, {
    size: 30,
    color: text2,
  });
  hidden(title);
  Object.assign(w, { zero, title });
  // each stretch's next-review threshold, above and below, drawn on the canvas
  // so it follows the zoom. The scenes set its cues: `show` (it steps out from
  // the last stretch's threshold), `gold` and `goldOff` (a gold copy), `gone`
  // (it pulls in to the band and fades)
  w.thr = d.stretches.map((st, j) => ({
    u0: st.u0,
    u1: st.u1,
    thr: st.thr,
    from: j ? d.stretches[j - 1].thr : st.thr,
    show: Infinity,
    gold: Infinity,
    goldOff: Infinity,
    gone: Infinity,
  }));
  w.thrLabel = txt(
    root,
    "next-review threshold",
    uxV(0, VIEWS[0]) + 6,
    tyV(s1.thr, VIEWS[0]) - 44,
    { size: 30, color: text2 },
  );
  hidden(w.thrLabel);
  c.rule = tok(S, "--rule");

  // ---- the canvas: the trace, the gold beyond the band, the review ticks
  const field = C.canvas(
    tl,
    root,
    (ctx2, t) => {
      if (t < q.in) return;
      const st = state(t);
      const v = view(t);
      const X = (u) => uxV(u, v) - CV.x;
      const Y = (x) => tyV(x, v) - CV.y;
      const sy = STRIP - CV.y;
      const fade = 1 - C.phase(t, q.toggle, 0.5, "out-cubic"); // the first pass, dimming
      // the thresholds
      const level = (h, val, colour, width, alpha) => {
        if (alpha <= 0) return;
        ctx2.globalAlpha = alpha;
        ctx2.strokeStyle = colour;
        ctx2.lineWidth = width;
        ctx2.setLineDash([9, 7]);
        ctx2.beginPath();
        for (const sign of [1, -1]) {
          ctx2.moveTo(X(h.u0), Y(val * sign));
          ctx2.lineTo(X(h.u1), Y(val * sign));
        }
        ctx2.stroke();
        ctx2.setLineDash([]);
        ctx2.globalAlpha = 1;
      };
      // inside the strip's width and above it, so a step during a zoom stays in frame
      ctx2.save();
      ctx2.beginPath();
      ctx2.rect(AX.x0 - CV.x, 0, AX.x1 - AX.x0, sy - 8);
      ctx2.clip();
      for (const h of w.thr) {
        if (t < h.show) continue;
        const p = C.phase(t, h.show, 0.5, "out-cubic");
        let val = h.from + (h.thr - h.from) * p;
        let alpha = p;
        if (t >= h.gone) {
          const g = C.phase(t, h.gone, 0.6, "in-out-cubic");
          val += (XSTAR - val) * g;
          alpha *= 1 - g;
        }
        level(h, val, c.rule, 2.5, alpha);
        const ga = C.phase(t, h.gold, 0.3) * (1 - C.phase(t, h.goldOff, 0.4));
        level(h, val, c.gold, 4, ga);
      }
      ctx2.restore();
      // the gold beyond the continuous-monitoring band, as the scrub uncovers it
      if (t >= q.grab && fade > 0) {
        const from = Math.max(st.B ? s4.u0 : st.u, s4.u0);
        ctx2.fillStyle = c.gold;
        ctx2.globalAlpha = 0.34 * fade;
        const k0 = Math.ceil(from / DT - 1e-7);
        for (const sign of [1, -1]) {
          let open = false;
          ctx2.beginPath();
          for (let k = k0; k <= d.steps; k++) {
            const v = (d.peak.has(k) ? d.peak.get(k) : d.x[k]) * sign;
            if (v > XSTAR) {
              if (!open) {
                ctx2.moveTo(X(k * DT), Y(XSTAR * sign));
                open = true;
              }
              ctx2.lineTo(X(k * DT), Y(v * sign));
            } else if (open) {
              ctx2.lineTo(X(k * DT), Y(XSTAR * sign));
              ctx2.closePath();
              open = false;
            }
          }
          if (open) {
            ctx2.lineTo(X(d.steps * DT), Y(XSTAR * sign));
            ctx2.closePath();
          }
          ctx2.fill();
        }
        ctx2.globalAlpha = 1;
      }
      // the first pass's trace, up to where the playhead has been
      const path = (x, peak, k0, uFrom, uTo, xTo) => {
        const a = Math.round(uFrom / DT);
        const b = Math.min(Math.floor(uTo / DT + 1e-7), k0 + x.length - 1);
        ctx2.beginPath();
        for (let k = a; k <= b; k++) {
          const px = X(k * DT);
          if (k === a) ctx2.moveTo(px, Y(x[k - k0]));
          else if (peak.has(k)) {
            ctx2.lineTo(px, Y(peak.get(k)));
            ctx2.lineTo(px, Y(0));
          } else ctx2.lineTo(px, Y(x[k - k0]));
        }
        if (uTo > b * DT + 1e-9) ctx2.lineTo(X(uTo), Y(xTo));
        ctx2.stroke();
      };
      ctx2.lineJoin = "round";
      ctx2.lineCap = "round";
      ctx2.lineWidth = 2.5;
      ctx2.strokeStyle = c.ink;
      if (st.far > 0) {
        const split = st.B ? s4.u0 : st.far;
        path(d.x, d.peak, 0, 0, Math.min(st.far, split), xA(Math.min(st.far, split)));
        if (st.B) {
          ctx2.globalAlpha = 0.22 + 0.78 * fade;
          path(d.x, d.peak, 0, s4.u0, U_END, 0);
          ctx2.globalAlpha = 1;
        }
      }
      // the fixed-horizon pass, in gold
      if (st.B && st.u > s4.u0) {
        ctx2.strokeStyle = c.gold;
        ctx2.lineWidth = 3.5;
        path(d.alt.x, d.alt.peak, d.alt.k0, s4.u0, st.u, st.x);
      }
      // the reviews held so far: a tick each, gold where one recalibrated
      ctx2.lineCap = "butt";
      for (const r of d.reviews) {
        if (r.u > st.far + 1e-7) break;
        if (r.recal) continue;
        const dense = r.s < 0.1;
        ctx2.strokeStyle = c.ink;
        ctx2.globalAlpha = dense ? 0.5 : 0.85;
        ctx2.lineWidth = dense ? 1 : 2.5;
        ctx2.beginPath();
        ctx2.moveTo(X(r.u), sy - 16);
        ctx2.lineTo(X(r.u), sy);
        ctx2.stroke();
      }
      ctx2.globalAlpha = 1;
      const mark = (u, alpha = 1) => {
        const px = X(u);
        ctx2.globalAlpha = alpha;
        ctx2.strokeStyle = c.gold;
        ctx2.fillStyle = c.gold;
        ctx2.lineWidth = 4;
        ctx2.beginPath();
        ctx2.moveTo(px, sy - 30);
        ctx2.lineTo(px, sy);
        ctx2.stroke();
        ctx2.beginPath();
        ctx2.moveTo(px, sy - 42);
        ctx2.lineTo(px + 9, sy - 31);
        ctx2.lineTo(px, sy - 20);
        ctx2.lineTo(px - 9, sy - 31);
        ctx2.closePath();
        ctx2.fill();
        ctx2.globalAlpha = 1;
      };
      for (const r of recalA) if (r.u <= st.far + 1e-7) mark(r.u);
      if (st.B) for (const r of recalB) if (r.u <= st.u + 1e-7) mark(r.u);
      // the pen: where the trace is being written
      if (t >= q.go - 0.3) {
        ctx2.fillStyle = c.gold;
        ctx2.beginPath();
        ctx2.arc(X(st.u), Y(st.x), 7, 0, 2 * Math.PI);
        ctx2.fill();
      }
    },
    { x: CV.x, y: CV.y, w: CV.w, h: CV.h },
  );
  allow(field.el);
  hidden(field.el);
  w.field = field.el;

  // ---- the strip, its header, the table's headers and cells
  const strip = box(root, AX.x0, STRIP - 1.5, AX.x1 - AX.x0, 3, { background: ink });
  M.set(strip, { scaleX: 0, transformOrigin: "0 50%" });
  const heads = [
    txt(root, "Time, in natural periods", AX.x0 - 18, STRIP - 20, {
      size: 30,
      color: text2,
      anchor: "end",
    }),
    txt(root, "Review interval", AX.x0 - 18, ROW1 + 22, { size: 30, color: text2, anchor: "end" }),
    txt(root, "Reviews ending in", AX.x0 - 18, ROW2 + 20, {
      size: 30,
      color: text2,
      anchor: "end",
    }),
    txt(root, "recalibration", AX.x0 - 18, ROW2 + 54, { size: 30, color: text2, anchor: "end" }),
  ];
  hidden(heads);
  w.strip = strip;
  w.heads = heads;
  w.cols = d.stretches.map((st, j) => {
    // each column arrives in stretch j's view and follows the later zooms
    const mid = (st.u0 + st.u1) / 2;
    const stem = box(root, 0, STRIP, 3, DH - STRIP - 34, { background: gold });
    M.set(stem, { scaleY: 0, transformOrigin: "50% 0" });
    follow(stem, st.u1, j, -1.5);
    const interval = txt(root, INTERVALS[j], 0, ROW1 + 20, { size: 34, anchor: "middle" });
    const share = txt(root, SHARES[j], 0, ROW2 + 26, {
      size: 52,
      weight: 300,
      anchor: "middle",
    });
    follow(interval, mid, j);
    follow(share, mid, j);
    // a gold copy of the interval, for the scene that compares them
    const hot = txt(root, INTERVALS[j], ux(mid), ROW1 + 20, {
      size: 34,
      anchor: "middle",
      color: gold,
    });
    hidden([interval, share, hot]);
    return { stem, interval, share, hot };
  });

  // ---- the control panel: review interval, and what the cost is charged against
  const cells = (labels, x0, y, cw) =>
    labels.map((s, i) => {
      const off = box(root, x0 + i * cw, y, cw + 2, PANEL.cell, {
        border: `2px solid ${ink}`,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: "32px",
        color: ink,
        fontVariantNumeric: "tabular-nums",
      });
      off.textContent = s;
      const on = box(root, x0 + i * cw, y, cw + 2, PANEL.cell, {
        background: ink,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: "32px",
        fontWeight: 500,
        color: ground,
        fontVariantNumeric: "tabular-nums",
      });
      on.textContent = s;
      hidden([off, on]);
      return { off, on, x: x0 + i * cw + cw / 2, y: y + PANEL.cell / 2 };
    });
  w.segLabel = txt(root, "Review interval, in natural periods", PANEL.x, PANEL.rowA - 40, {
    size: 30,
    color: text2,
  });
  w.seg = cells(INTERVALS, PANEL.x, PANEL.rowA, PANEL.seg);
  w.togLabel = txt(root, "Cost charged against", PANEL.x, PANEL.rowB - 40, {
    size: 30,
    color: text2,
  });
  w.tog = cells(["the next review", "a fixed horizon"], PANEL.x, PANEL.rowB, PANEL.tog);
  hidden([w.segLabel, w.togLabel]);

  // ---- the lamps and the counter
  const lamps = svgAt(root, 0, 0, DW, 260);
  hidden(lamps.d);
  w.lampEls = LAMPS.y.map((y) =>
    shape(lamps.s, "circle", {
      cx: LAMPS.x + 22,
      cy: y,
      r: 20,
      stroke: ink,
      "stroke-width": 2.5,
      fill: ground,
    }),
  );
  w.lampText = [
    txt(root, "At each review", LAMPS.x, 22, { size: 30, color: text2 }),
    txt(root, "Ratify", LAMPS.x + 60, LAMPS.y[0] - 20, { size: 36 }),
    txt(root, "Recalibrate", LAMPS.x + 60, LAMPS.y[1] - 20, { size: 36 }),
  ];
  hidden(w.lampText);
  w.lamps = lamps.d;
  w.countText = [
    txt(root, "Reviews since", COUNT.x, 22, { size: 30, color: text2 }),
    txt(root, "last recalibration", COUNT.x, 56, { size: 30, color: text2 }),
  ];
  w.count = txt(root, "0", COUNT.x - 4, 96, { size: 116, weight: 300 });
  hidden([...w.countText, w.count]);

  // ---- the leader from the array's tip to the pen, and the playhead
  const over = svgAt(root, 0, 0, DW, DH);
  hidden(over.d);
  w.leader = shape(over.s, "path", { stroke: gold, "stroke-width": 2, opacity: 0.7 });
  w.over = over.d;
  const head = svgAt(root, 0, 0, DW, DH);
  hidden(head.d);
  const hg = shape(head.s, "g", {});
  shape(hg, "path", { d: `M0,${CV.y + 12} V${STRIP}`, stroke: gold, "stroke-width": 3 });
  shape(hg, "circle", { cx: 0, cy: STRIP, r: 13, fill: gold });
  shape(hg, "circle", { cx: 0, cy: STRIP, r: 5, fill: ground });
  w.head = head.d;

  // ---- the gold bracket over the last stretch, and its three labels
  const br = svgAt(root, 0, 0, DW, DH);
  hidden(br.d);
  shape(br.s, "path", {
    d: `M${ux(s4.u0) + 2},${BRACKET + 14} V${BRACKET} H${ux(s4.u1) - 2} V${BRACKET + 14}`,
    stroke: gold,
    "stroke-width": 4,
  });
  w.bracket = br.d;
  const bmid = (ux(s4.u0) + ux(s4.u1)) / 2;
  const pair = (big, small) => {
    const g = M.layer(root, bmid, BRACKET - 62);
    const row = M.el("div", {}, g);
    Object.assign(row.style, {
      position: "absolute",
      top: "0px",
      left: "0px",
      transform: "translateX(-50%)",
      display: "flex",
      alignItems: "baseline",
      gap: "16px",
      whiteSpace: "nowrap",
      lineHeight: "1.1",
    });
    M.el(
      "div",
      { text: big, style: { fontSize: "52px", fontWeight: 400, color: gold } },
      row,
    ).style.fontVariantNumeric = "tabular-nums";
    M.el("div", { text: small, style: { fontSize: "32px", color: ink } }, row);
    hidden(g);
    return g;
  };
  w.oneIn = txt(root, ONE_IN, bmid, BRACKET - 50, { size: 38, anchor: "middle" });
  w.cost = pair(COST, COST_OF);
  w.repair = pair(REPAIR, REPAIR_OF);
  hidden(w.oneIn);

  // ---- the continuous-monitoring band over the last stretch
  w.band = [
    box(root, ux(s4.u0), ty(XSTAR) - 1.5, ux(s4.u1) - ux(s4.u0), 3, { background: gold }),
    box(root, ux(s4.u0), ty(-XSTAR) - 1.5, ux(s4.u1) - ux(s4.u0), 3, { background: gold }),
  ];
  w.bandLabel = txt(root, "continuous-monitoring band", ux(s4.u0) - 14, ty(XSTAR) - 17, {
    size: 30,
    color: kickerInk,
    anchor: "end",
  });
  w.bandLabel.t.style.background = ground;
  w.bandLabel.t.style.padding = "2px 8px";
  hidden([...w.band, w.bandLabel]);

  // ---- what stands top left when nobody is speaking
  w.kicker = [
    txt(root, "Simulation", 40, 34, { kicker: true, size: 28 }),
    txt(root, "The reviewed random walk", 40, 74, { size: 36, weight: 300 }),
  ];
  hidden(w.kicker);

  // ---- the cursor
  const cur = svgAt(root, 0, 0, 44, 60);
  shape(cur.s, "path", {
    d: "M3,3 L3,43 L13,34 L20,51 L28,47 L21,31 L35,31 Z",
    stroke: ink,
    "stroke-width": 3,
    "stroke-linejoin": "round",
    fill: ground,
  });
  hidden(cur.d);
  w.cursor = cur.d;
  const ring = svgAt(root, 0, 0, 80, 80);
  shape(ring.s, "circle", { cx: 40, cy: 40, r: 30, stroke: gold, "stroke-width": 5 });
  hidden(ring.d);
  w.ring = ring.d;
  // a press at (x, y): the cursor dips and a gold ring opens from its tip
  w.press = (x, y, t) => {
    tl.to(w.cursor, { scale: 0.86 }, t - 0.08, { dur: 0.08, ease: "out-quad" });
    tl.to(w.cursor, { scale: 1 }, t + 0.06, { dur: 0.16, ease: "out-quad" });
    tl.set(
      w.ring,
      { x: x - 40, y: y - 40, scale: 0.3, opacity: 0.9, transformOrigin: "40px 40px" },
      t,
    );
    tl.to(w.ring, { scale: 1.3, opacity: 0 }, t + 0.01, { dur: 0.42, ease: "out-cubic" });
  };
  w.moveTo = (x, y, t, dur = 0.7) =>
    tl.to(w.cursor, { x: x - 3, y: y - 3 }, t, { dur, ease: "in-out-cubic" });
  w.select = (group, i, t) => {
    group.forEach((g, n) => tl.set(g.on, { opacity: n === i ? 1 : 0 }, t));
  };

  // ---- everything the playhead drives, frame by frame
  const reviewTimesA = timesA;
  const ratifyA = d.reviews.map((r, i) => (r.recal ? -1 : timesA[i])).filter((x) => x >= 0);
  const ratifyB = d.alt.reviews.map((r, i) => (r.recal ? -1 : timesB[i])).filter((x) => x >= 0);
  const usA = d.reviews.map((r) => r.u);
  const usB = d.alt.reviews.map((r) => r.u);
  tl.draw((t) => {
    const st = state(t);
    const o = offsets(t, st);
    const v = view(t);
    // the plate
    const ya = TIP - o.a * v.sy;
    const yg = TIP - o.g * v.sy;
    w.array.setAttribute("transform", `translate(0,${(ya - TIP).toFixed(2)})`);
    w.ghost.setAttribute("transform", `translate(0,${(yg - TIP).toFixed(2)})`);
    const dx = PLATE.cx - 34;
    w.dim.setAttribute(
      "d",
      Math.abs(ya - yg) < 3
        ? ""
        : `M${dx - 9},${yg} H${dx + 9} M${dx},${yg} V${ya} M${dx - 9},${ya} H${dx + 9}`,
    );
    // the leader, from the tip to the pen
    const y = tyV(st.x, v);
    const px = uxV(st.u, v);
    w.leader.setAttribute(
      "d",
      o.snap || t < q.go - 0.3 ? "" : `M${PLATE.x + PLATE.cx + 4},${y} H${px - 8}`,
    );
    hg.setAttribute("transform", `translate(${px.toFixed(2)},0)`);
    // the counter: reviews since the last recalibration; a closed gap holds, in gold
    const us = st.B ? usB : usA;
    const list = st.B ? d.alt.reviews : d.reviews;
    let i = lastAtOrBefore(us, st.u + 1e-7);
    let r = i >= 0 ? list[i] : null;
    // the scrub back revisits the stretch: the count holds at its 290
    if (t >= q.grab && !st.B) r = d.reviews.at(-1);
    if (st.B && !r) r = d.reviews[lastAtOrBefore(usA, st.u + 1e-7)];
    w.count.t.textContent = r ? String(r.n) : "0";
    w.count.t.style.color = r?.recal ? c.gold : c.ink;
    // the lamps: lit by the last review, for a moment
    let ratify = false;
    let recal = false;
    if (!st.scrub) {
      const rt = st.B ? recalTimesB : recalTimesA;
      const j = lastAtOrBefore(rt, t);
      recal = j >= 0 && t - rt[j] < 1.1;
      const at2 = st.B ? ratifyB : ratifyA;
      const n = lastAtOrBefore(at2, t);
      ratify = !recal && n >= 0 && t - at2[n] < 0.5;
    }
    w.lampEls[0].setAttribute("fill", ratify ? c.ink : c.ground);
    w.lampEls[1].setAttribute("fill", recal ? c.gold : c.ground);
    w.lampEls[1].setAttribute("stroke", recal ? c.gold : c.ink);
  });
  void reviewTimesA;
  return w;
}

// ---------------------------------------------------------------- the scenes

// Line 1: the rig. The plate, the strip and the playhead; the first two
// reviews tick on and ratify.
export function rig(ctx) {
  const { tl, T } = ctx;
  const w = world(ctx);
  const q = w.q;
  fadeIn(tl, [w.plate, ...w.legend, ...w.kicker], q.in, 0.5);
  fadeIn(tl, [w.zero, w.title], q.in + 0.3, 0.5);
  tl.to(w.strip, { scaleX: 1 }, q.in + 0.3, { dur: 0.9, ease: "in-out-cubic" });
  fadeIn(tl, w.heads[0], q.in + 0.6, 0.4);
  fadeIn(tl, [w.field, w.over, w.head], q.go - 0.35, 0.3);
  // the lamps and the counter, ahead of the first review
  const lab = T.word(1, "lab") - 0.2;
  fadeIn(tl, [w.lamps, ...w.lampText], lab, 0.4);
  fadeIn(tl, [...w.countText, w.count], lab + 0.2, 0.4);
  // the schedule: the review interval's control
  const sched = T.word(1, "schedule") - 0.1;
  fadeIn(tl, [w.segLabel, ...w.seg.map((g) => g.off)], sched, 0.4, 0.04);
  tl.set(w.seg[0].on, { opacity: 1 }, sched + 0.25);
  return [];
}

// Line 2 (an author): what the review weighs. The threshold, the interval to
// the next review, and the first recalibration.
export function rule(ctx) {
  const { b, t0, t1, tl, T, A, img } = ctx;
  const w = world(ctx);
  const q = w.q;
  speak(ctx, w);
  w.thr[0].show = q.weighs;
  fadeIn(tl, w.thrLabel, q.weighs, 0.5);
  // what the cost is charged against: the next review
  const before = T.word(2, "before") - 0.15;
  fadeIn(tl, [w.togLabel, ...w.tog.map((g) => g.off)], before, 0.4, 0.04);
  tl.set(w.tog[0].on, { opacity: 1 }, before + 0.25);
  void [b, t0, t1, A, img];
  return [];
}

// Line 3: the schedule tightened twice. Three pins, three columns of the table.
export function cadence(ctx) {
  const { tl, T } = ctx;
  const w = world(ctx);
  const q = w.q;
  // one natural period, on the strip, as it is named
  const nat = svgAt(w.root, 0, 0, DW, DH);
  hidden(nat.d);
  shape(nat.s, "path", {
    d: `M${uxV(3, VIEWS[0]) + 2},${STRIP + 22} V${STRIP + 36} H${uxV(4, VIEWS[0]) - 2} V${STRIP + 22}`,
    stroke: gold,
    "stroke-width": 4,
  });
  const natLabel = txt(w.root, "one natural period", uxV(3, VIEWS[0]) - 4, STRIP + 48, {
    size: 30,
    color: kickerInk,
  });
  hidden(natLabel);
  const named = T.word(3, "natural") - 0.1;
  fadeIn(tl, [nat.d, natLabel], named, 0.35);
  fadeOut(tl, [nat.d, natLabel], T.word(3, "simulated"), 0.4);
  fadeOut(tl, w.thrLabel, T.word(3, "simulated"), 0.4);
  // the pins, and the table's columns
  fadeIn(tl, w.heads.slice(1), q.pin1 - 0.5, 0.4);
  [q.pin1, q.pin2, q.pin3].forEach((t, j) => pin(tl, w, j, t));
  // the cursor tightens the schedule: 0.50, then 0.20
  const park = { x: PANEL.x + 4 * PANEL.seg + 70, y: PANEL.rowA + 96 };
  M.set(w.cursor, { x: park.x + 260, y: park.y + 40 });
  fadeIn(tl, w.cursor, q.click1 - 1.25, 0.3);
  w.moveTo(w.seg[1].x + 6, w.seg[1].y + 8, q.click1 - 1.1, 0.9);
  tighten(tl, w, 1, q.click1);
  w.moveTo(w.seg[2].x + 6, w.seg[2].y + 8, q.click2 - 0.95, 0.8);
  tighten(tl, w, 2, q.click2);
  return [];
}

// Line 4, the centrepiece: the fastest schedule. The long last stretch, and
// the counter running to 290.
export function drought(ctx) {
  const { tl } = ctx;
  const w = world(ctx);
  const q = w.q;
  w.moveTo(w.seg[3].x + 6, w.seg[3].y + 8, q.click3 - 0.95, 0.8);
  tighten(tl, w, 3, q.click3);
  // the cursor leaves the panel
  w.moveTo(PANEL.x + 4 * PANEL.seg + 70, PANEL.rowA + 150, q.click3 + 0.5, 0.8);
  fadeOut(tl, w.cursor, q.click3 + 1.2, 0.4);
  pin(tl, w, 3, q.pin4);
  // the counter, read
  tl.to(w.count, { scale: 1.12, transformOrigin: "0 100%" }, q.pin4, {
    dur: 0.25,
    ease: "out-quad",
  });
  tl.to(w.count, { scale: 1 }, q.pin4 + 0.4, { dur: 0.4, ease: "in-out-cubic" });
  return [];
}

// Line 5 (an author): why. The stretch between the last two pins, bracketed;
// then each stretch's interval and threshold in turn, narrower and wider.
export function why(ctx) {
  const { tl, T } = ctx;
  const w = world(ctx);
  speak(ctx, w);
  const less = T.word(5, "less") - 0.1;
  fadeOut(tl, w.title, less - 0.3, 0.3);
  fadeIn(tl, [w.bracket, w.oneIn], less, 0.5);
  // one review interval of each stretch, in gold on the strip
  const words = ["narrows", "interval", "charge", "against"].map((x) => T.word(5, x));
  const bars = w.d.stretches.map((st) => {
    const wide = Math.max(st.s * PX, 3);
    const e = box(w.root, ux(st.u0), STRIP - 30, wide, 30, { background: gold });
    hidden(e);
    return e;
  });
  // each with its interval in the table, and its threshold, lit in gold
  const off = T.start(6) - 0.3;
  w.d.stretches.forEach((st, j) => {
    const t = words[j] - 0.05;
    fadeIn(tl, [bars[j], w.cols[j].hot], t, 0.3);
    Object.assign(w.thr[j], { gold: t, goldOff: off });
  });
  w.whyGold = [...bars, ...w.cols.map((col) => col.hot)];
  return [];
}

// Line 6: the cost. The cursor scrubs the playhead back over the bracketed
// stretch, and the mismatch beyond the continuous-monitoring band fills in.
export function cost(ctx) {
  const { tl, T } = ctx;
  const w = world(ctx);
  const q = w.q;
  const s4 = w.d.stretches[3];
  fadeOut(tl, w.whyGold, T.start(6) - 0.3, 0.4);
  const sorting = T.word(6, "sorting");
  fadeIn(tl, w.band, sorting, 0.5);
  fadeIn(tl, w.bandLabel, sorting + 0.2, 0.4);
  // the cursor takes the playhead and draws it back
  M.set(w.cursor, { x: ux(s4.u1) - 120, y: STRIP - 220 });
  tl.set(w.cursor, { x: ux(s4.u1) - 120, y: STRIP - 220 }, sorting - 0.2);
  fadeIn(tl, w.cursor, sorting - 0.1, 0.3);
  w.moveTo(ux(s4.u1) + 2, STRIP + 4, sorting, 0.8);
  w.press(ux(s4.u1), STRIP, q.grab - 0.15);
  tl.to(w.cursor, { x: ux(s4.u0) - 1 }, q.grab, { dur: q.back - q.grab, ease: "in-out-cubic" });
  // the bracket's label becomes the cost
  const three = T.word(6, "three") - 0.1;
  fadeOut(tl, w.oneIn, three - 0.3, 0.3);
  fadeIn(tl, w.cost, three, 0.45);
  return [];
}

// Line 7 (an author): the repair. The interval stays; the cost is charged
// against a fixed horizon, and the same stretch is run again.
export function horizon(ctx) {
  const { tl, T } = ctx;
  const w = world(ctx);
  const q = w.q;
  speak(ctx, w);
  w.moveTo(w.tog[1].x + 10, w.tog[1].y + 8, q.toggle - 1.15, 0.95);
  w.press(w.tog[1].x + 10, w.tog[1].y + 8, q.toggle);
  w.select(w.tog, 1, q.toggle);
  // the threshold comes in to the band; the first pass's cost goes
  w.thr[3].gone = q.toggle + 0.1;
  fadeOut(tl, w.cost, q.toggle, 0.4);
  w.moveTo(w.tog[1].x + 150, w.tog[1].y + 80, q.toggle + 0.6, 0.8);
  fadeOut(tl, w.cursor, q.toggle + 1.3, 0.4);
  // the result as the rerun reaches the end, held until the authors come up
  fadeIn(tl, w.repair, q.done + 0.15, 0.45);
  M.vanish(tl, w.root, T.word(8, "Tove") - 0.5, { dur: 0.4 });
  return [];
}

// ---------------------------------------------------------------- shared moves

// the speaker's chip, in place of the kicker, for the length of their line
function speak(ctx, w) {
  const { b, t0, t1, tl, A, img } = ctx;
  if (!b.speaker) return;
  const c = chip(w.root, A, img, b.speaker);
  fadeOut(tl, w.kicker, t0 - 0.1, 0.3);
  fadeIn(tl, c, t0 + 0.15, 0.4);
  fadeOut(tl, c, t1 - 0.1, 0.35);
  fadeIn(tl, w.kicker, t1 + 0.3, 0.4);
}

// a pin at the end of stretch j: its stem drops through the table, and the
// stretch's column arrives
function pin(tl, w, j, t) {
  const col = w.cols[j];
  tl.to(col.stem, { scaleY: 1 }, t, { dur: 0.45, ease: "out-cubic" });
  tl.fromTo(col.interval, { opacity: 0, y: "-=12" }, { opacity: 1, y: "+=12" }, t + 0.1, {
    dur: 0.4,
    ease: "out-cubic",
  });
  tl.fromTo(col.share, { opacity: 0, y: "-=14" }, { opacity: 1, y: "+=14" }, t + 0.2, {
    dur: 0.45,
    ease: "out-cubic",
  });
}

// the cursor presses interval j: the cell takes the selection and the next
// stretch's threshold steps out from the last one's
function tighten(tl, w, j, t) {
  const cell = w.seg[j];
  w.press(cell.x + 6, cell.y + 8, t);
  w.select(w.seg, j, t);
  w.thr[j].show = t + 0.05;
}
