// The scenes of "Measuring the Amber Line, Explained": the poster's study as
// the faceplate of one instrument, drawn flat like the plate in an instrument
// manual. A chart recorder sits at its centre; a selector sets the queue
// length at arrival; a dial repeats the pen; two lamps show the sign's colour;
// two counters hold the tally; a bar meter and two lamps report the
// discontinuity test. The first four scenes are one picture, built once by
// whichever comes first and kept until the last ends, so every time below is
// worked out from lines 1 to 4 together. The fifth scene is its own picture.
//
// Every figure in type is one the poster prints: 11.1% and 23.5% either side
// of the cutoff, the 12.4-point jump and its 6.1 to 18.7 interval, 1,142
// arrivals, 14 weeks, the cutoff of 8. The eleven levels the pen and the dial
// rest on are the plotted points of the poster's chart (queue lengths 3 to
// 13), measured from the PDF's vector marks against its gridlines. Mean wait
// time has no figure in the poster and gets none here: its lamp stays dark
// and the needle goes back to its rest, off the scale.
//
// The recorder is a canvas drawn as a pure function of t: the paper's feed
// and the pen's level are functions of time, and the trace is the path the
// pen has left on the paper so far.

import * as M from "./kit/motion/motion.js";
import * as C from "./kit/motion/canvas.js";

const INK = "var(--video-text)";
const GOLD = "var(--video-accent)";
const GROUND = "var(--video-ground)";
const MUTED = "var(--muted)";
const HAIR = "var(--hairline)";
const RULE = "var(--rule)";

const DW = 1920; // the design space: the landscape scene area
const DH = 890;

// queue length at arrival -> abandonment rate (%), the poster's plotted bins
const BINS = [
  [3, 5.8],
  [4, 6.9],
  [5, 8.4],
  [6, 9.6],
  [7, 11.1],
  [8, 23.5],
  [9, 24.2],
  [10, 25.4],
  [11, 26.3],
  [12, 27.6],
  [13, 28.9],
];
const RATE = Object.fromEntries(BINS);
const CUTOFF = 8;
const LO = 11.1; // the fits' values either side of the cutoff, as printed
const HI = 23.5;
const JUMP = 12.4;
const CI = [6.1, 18.7];
const ARRIVALS = 1142;
const WEEKS = 14;

// ---------------------------------------------------------------- helpers
const hidden = (els) => {
  M.set(els, { opacity: 0 });
  return els;
};

// a full-size SVG on its own layer, so a block of the faceplate fades as one
const group = (parent) => {
  const el = M.layer(parent, 0, 0);
  const s = M.svg("svg", { width: DW, height: DH, viewBox: `0 0 ${DW} ${DH}` }, el);
  Object.assign(s.style, { position: "absolute", left: "0", top: "0", overflow: "visible" });
  return { el, s };
};

// a zero-size layer at (x, y) holding an SVG drawn about its own origin: the
// layer turns and moves about that point
const pivot = (parent, x, y, draw, size = 480) => {
  const el = M.layer(parent, x, y);
  const h = size / 2;
  const s = M.svg("svg", { width: size, height: size, viewBox: `${-h} ${-h} ${size} ${size}` }, el);
  Object.assign(s.style, {
    position: "absolute",
    left: `${-h}px`,
    top: `${-h}px`,
    overflow: "visible",
  });
  draw(s);
  return el;
};

const st = (
  parent,
  s,
  x,
  y,
  { size = 30, weight = 500, anchor = "start", fill = INK, ls = 0 } = {},
) => {
  const t = M.svg(
    "text",
    { x, y, "text-anchor": anchor, "dominant-baseline": "central", fill, text: s },
    parent,
  );
  Object.assign(t.style, {
    fontFamily: "var(--video-font)",
    fontSize: `${size}px`,
    fontWeight: weight,
    letterSpacing: ls ? `${ls}em` : "normal",
    fontVariantNumeric: "tabular-nums",
  });
  return t;
};
// an engraved heading: semibold capitals, tracked
const eng = (parent, s, x, y, o = {}) => st(parent, s, x, y, { weight: 600, ls: 0.08, ...o });

const line = (parent, x1, y1, x2, y2, o = {}) =>
  M.svg(
    "path",
    {
      d: `M ${x1} ${y1} L ${x2} ${y2}`,
      fill: "none",
      stroke: INK,
      "stroke-width": 3,
      "stroke-linecap": "round",
      ...o,
    },
    parent,
  );

const polar = (cx, cy, r, deg) => {
  const a = (deg * Math.PI) / 180;
  return [cx + r * Math.sin(a), cy - r * Math.cos(a)]; // 0 degrees is up, clockwise
};

// a damped second-order step response: 0 at tau = 0, settling on 1, with the
// overshoot a moving-coil meter or a pen servo shows
const resp = (tau, zeta, w) => {
  if (tau <= 0) return 0;
  const wd = w * Math.sqrt(1 - zeta * zeta);
  return (
    1 - Math.exp(-zeta * w * tau) * (Math.cos(wd * tau) + ((zeta * w) / wd) * Math.sin(wd * tau))
  );
};

// the value of something that steps to ev[k].v at ev[k].t, from `rest`
const stepped = (ev, rest, zeta, w) => (t) => {
  let from = rest;
  let cur = null;
  for (const e of ev) {
    if (e.t > t) break;
    if (cur) from = cur.v;
    cur = e;
  }
  return cur ? from + (cur.v - from) * resp(t - cur.t, zeta, w) : rest;
};

// a lamp: an ink ring, and a lit face with rays on its own layer
function lamp(g, x, y, r, colour) {
  M.svg("circle", { cx: x, cy: y, r, fill: GROUND, stroke: RULE, "stroke-width": 3 }, g.s);
  const lit = pivot(g.el, x, y, (s) => {
    M.svg("circle", { cx: 0, cy: 0, r: r - 1.5, fill: colour }, s);
    for (let i = 0; i < 10; i++) {
      const [x1, y1] = polar(0, 0, r + 6, i * 36);
      const [x2, y2] = polar(0, 0, r + 6 + r * 0.36, i * 36);
      line(s, x1, y1, x2, y2, { stroke: colour, "stroke-width": 3 });
    }
  });
  return hidden(lit);
}

// a ring that swells out of (x, y) and fades: look here
function pulse(tl, parent, x, y, r, colour, t, n = 2) {
  for (let i = 0; i < n; i++) {
    const p = pivot(parent, x, y, (s) =>
      M.svg("circle", { cx: 0, cy: 0, r, fill: "none", stroke: colour, "stroke-width": 4 }, s),
    );
    M.set(p, { opacity: 0, scale: 0.9 });
    const at = t + i * 0.55;
    tl.to(p, { opacity: 0.9 }, at, { dur: 0.08 });
    tl.to(p, { scale: 1.9 }, at, { dur: 0.7, ease: "out-cubic" });
    tl.to(p, { opacity: 0 }, at + 0.15, { dur: 0.55, ease: "out-quad" });
  }
}

// a mechanical counter: one wheel per digit, each rolling as an odometer's
// does (a wheel turns only while the one below it passes nine)
function counter(tl, parent, x, y, digits, value) {
  const WW = 56;
  const WH = 76;
  const strips = Array.from({ length: digits }, (_, i) => {
    const cell = M.layer(parent, x + i * 60, y);
    Object.assign(cell.style, {
      width: `${WW}px`,
      height: `${WH}px`,
      overflow: "hidden",
      background: GROUND,
    });
    // the wheel's other digits sit hidden outside the window: intended
    cell.setAttribute("data-layout-allow-overflow", "");
    const strip = M.el("div", {}, cell);
    strip.style.cssText = "position:absolute;left:0;top:0;width:100%";
    strip.setAttribute("data-layout-allow-overflow", "");
    strip.setAttribute("data-layout-allow-occlusion", "");
    for (let d = 0; d <= 10; d++) {
      const c = M.el("div", { text: String(d % 10) }, strip);
      c.setAttribute("data-layout-allow-occlusion", "");
      c.style.cssText = `height:${WH}px;line-height:${WH}px;font-size:54px;font-weight:300;text-align:center;font-variant-numeric:tabular-nums;color:${INK}`;
    }
    const frame = M.layer(parent, x + i * 60, y);
    Object.assign(frame.style, {
      width: `${WW}px`,
      height: `${WH}px`,
      boxSizing: "border-box",
      border: `2.5px solid ${RULE}`,
      borderRadius: "5px",
    });
    return strip;
  });
  tl.draw((t) => {
    const v = value(t);
    strips.forEach((strip, i) => {
      const place = 10 ** (digits - 1 - i);
      const pos =
        place === 1
          ? v % 10
          : (Math.floor(v / place) % 10) + Math.max(0, (v % place) - (place - 1));
      strip.style.transform = `translateY(${(-pos * WH).toFixed(2)}px)`;
    });
  });
}

// ------------------------------------------------------------ the pointer
function pointer(root, tl) {
  const cur = M.layer(root, 0, 0);
  const s = M.svg("svg", { width: 56, height: 72, viewBox: "-3 -3 46 58" }, cur);
  M.svg(
    "path",
    {
      d: "M0 0 L0 44 L11 34 L19 52 L27 48 L19 31 L33 31 Z",
      fill: GROUND,
      stroke: INK,
      "stroke-width": 2.6,
      "stroke-linejoin": "round",
    },
    s,
  );
  Object.assign(s.style, { position: "absolute", left: "-3px", top: "-3px", overflow: "visible" });
  M.set(cur, { opacity: 0 });
  return {
    el: cur,
    enter(x, y, t) {
      tl.set(cur, { x: x + 170, y: y + 120 }, 0);
      tl.to(cur, { x, y, opacity: 1 }, t, { dur: 0.6, ease: "out-cubic" });
    },
    // glide to (x, y), arriving at t
    move(x, y, t, dur = 0.55, ease = "in-out-cubic") {
      tl.to(cur, { x, y }, t - dur, { dur, ease });
    },
    press(x, y, t) {
      const r = M.layer(root, x - 36, y - 36);
      M.el("div", {}, r).style.cssText =
        `width:72px;height:72px;border-radius:50%;border:3px solid ${INK};box-sizing:border-box`;
      M.set(r, { opacity: 0, scale: 0.3, transformOrigin: "50% 50%" });
      tl.to(r, { opacity: 0.8, scale: 0.5 }, t, { dur: 0.05 });
      tl.to(r, { opacity: 0, scale: 1.4 }, t + 0.05, { dur: 0.5, ease: "out-cubic" });
      tl.to(cur, { scale: 0.86 }, t - 0.05, { dur: 0.08 });
      tl.to(cur, { scale: 1 }, t + 0.12, { dur: 0.15 });
    },
    leave(t) {
      tl.to(cur, { opacity: 0 }, t, { dur: 0.4 });
    },
  };
}

// ------------------------------------------------------------ the recorder
// geometry, in the canvas's own pixels (it sits at RX, RY in the faceplate)
const RX = 60;
const RY = 92;
const RW = 1130;
const RH = 508;
const PEN = 1030; // where the pen meets the paper
const BINW = 90; // paper fed per selector position
const PY = (v) => 408 - 12.4 * v; // a rate (%) as a height on the paper
const BAND = 458; // the printed queue lengths
const PEN_REST = -1.4;

function recorder(tl, parent, col, sched) {
  const eio = M.ease("in-out-quad");
  const fed = (t) =>
    sched.feeds.reduce((u, f) => u + BINW * eio(M.clamp((t - f.t) / f.dur, 0, 1)), 0);
  const level = stepped(sched.pen, PEN_REST, 0.75, 22);

  // the pen's path on the paper: (paper position, level) at each moment the
  // pen is down, thinned to the points that differ
  const path = [];
  for (let t = sched.down; t <= sched.up; t += 0.008) {
    const u = fed(t);
    const v = level(t);
    const last = path.at(-1);
    if (!last || Math.abs(last.u - u) > 0.05 || Math.abs(last.v - v) > 0.004)
      path.push({ t, u, v });
  }
  const riserU = (CUTOFF - 3) * BINW; // the cutoff's place on the paper

  const draw = (ctx, t) => {
    const u = fed(t);
    const sx = (pu) => PEN - (u - pu); // a paper position on screen
    const v = level(t);

    // ---- the paper, left of the pen
    ctx.save();
    ctx.beginPath();
    ctx.rect(6, 6, PEN - 6, RH - 12);
    ctx.clip();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = col.hair;
    ctx.beginPath();
    for (let r = 5; r <= 30; r += 5) {
      ctx.moveTo(6, PY(r));
      ctx.lineTo(PEN, PY(r));
    }
    for (let m = -13; m <= 12; m++) {
      const x = sx(m * BINW);
      if (x < 0 || x > PEN + 2) continue;
      ctx.moveTo(x, PY(30) - 14);
      ctx.lineTo(x, PY(0) + 14);
    }
    ctx.stroke();
    ctx.strokeStyle = col.muted;
    ctx.beginPath();
    ctx.moveTo(6, PY(0));
    ctx.lineTo(PEN, PY(0));
    ctx.stroke();

    // the queue lengths printed along the paper's edge
    ctx.font = '500 34px "Public Sans"';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const [k] of BINS) {
      const x = sx((k - 2.5) * BINW);
      if (x > PEN + 30) continue;
      ctx.fillStyle = k === CUTOFF ? col.gold : col.muted;
      ctx.fillText(String(k), x, BAND);
    }

    // the trace
    if (t >= sched.down) {
      ctx.strokeStyle = col.ink;
      ctx.lineWidth = 5;
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      ctx.beginPath();
      let first = true;
      for (const p of path) {
        if (p.t > t) break;
        if (first) ctx.moveTo(sx(p.u), PY(p.v));
        else ctx.lineTo(sx(p.u), PY(p.v));
        first = false;
      }
      if (t <= sched.up) ctx.lineTo(PEN, PY(v));
      ctx.stroke();
    }

    // the step at the cutoff, inked in gold, and the three printed figures
    const g = C.phase(t, sched.gold, 0.7, "in-out-cubic");
    if (g > 0) {
      ctx.strokeStyle = col.gold;
      ctx.lineWidth = 9;
      ctx.lineCap = "butt";
      ctx.beginPath();
      ctx.moveTo(sx(riserU), PY(LO) + 2.5);
      ctx.lineTo(sx(riserU), PY(LO) + 2.5 + (PY(HI) - PY(LO) - 5) * g);
      ctx.stroke();
    }
    const label = (s, at, x, y, font, fill, base) => {
      const a = C.phase(t, at, 0.4, "out-cubic");
      if (a <= 0) return;
      ctx.globalAlpha = a;
      ctx.font = font;
      ctx.fillStyle = fill;
      ctx.textAlign = "right";
      ctx.textBaseline = base;
      ctx.fillText(s, x, y);
      ctx.globalAlpha = 1;
    };
    const rx = sx(riserU);
    label(
      `${LO}%`,
      sched.lo,
      rx - 16,
      PY(LO) - 14,
      '500 36px "Public Sans"',
      col.ink,
      "alphabetic",
    );
    label(`${HI}%`, sched.hi, rx - 18, PY(HI), '500 36px "Public Sans"', col.ink, "middle");
    label(
      `${JUMP} points`,
      sched.gold + 0.35,
      rx - 24,
      (PY(LO) + PY(HI)) / 2,
      '400 46px "Public Sans"',
      col.gold,
      "middle",
    );
    ctx.restore();

    // ---- the pen: its rails, its carriage and nib, and the scale beside it
    ctx.strokeStyle = col.rule;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(PEN + 1, 6);
    ctx.lineTo(PEN + 1, RH - 6);
    ctx.stroke();
    ctx.strokeStyle = col.muted;
    ctx.beginPath();
    for (const x of [PEN + 20, PEN + 32]) {
      ctx.moveTo(x, 14);
      ctx.lineTo(x, RH - 14);
    }
    ctx.stroke();
    const y = PY(v);
    ctx.fillStyle = col.ink;
    ctx.beginPath();
    ctx.moveTo(PEN + 1, y);
    ctx.lineTo(PEN + 18, y - 10);
    ctx.lineTo(PEN + 18, y + 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(PEN + 15, y - 14, 22, 28);

    ctx.strokeStyle = col.rule;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let r = 0; r <= 30; r += 5) {
      ctx.moveTo(PEN + 42, PY(r));
      ctx.lineTo(PEN + (r % 10 ? 49 : 54), PY(r));
    }
    ctx.stroke();
    ctx.font = '500 30px "Public Sans"';
    ctx.fillStyle = col.ink;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    for (let r = 0; r <= 30; r += 10) ctx.fillText(String(r), PEN + 59, PY(r) + 1);
  };
  // dense enough for line 1's push-in on the faceplate
  return C.canvas(tl, parent, draw, { x: RX, y: RY, w: RW, h: RH, density: 1.6 });
}

// ------------------------------------------------------------------ build
let world = null;

function build({ tl, S, T, A, W, H, scene }) {
  const css = getComputedStyle(S.root);
  const tok = (n) => css.getPropertyValue(n).trim();
  const col = {
    ink: tok("--video-text"),
    gold: tok("--video-accent"),
    rule: tok("--rule"),
    muted: tok("--muted"),
    hair: tok("--hairline"),
  };

  // ---- the cues, from the spec's words
  const sb = Object.fromEntries(
    A.spec.beats.filter((b) => b.type === "scene").map((b) => [b.name, b]),
  );
  const at = (name, key) => {
    const b = sb[name];
    const a = b[key];
    return typeof a === "string" ? T.word(b.line, a) : T.word(a[0], a[1], a[2] ?? 1);
  };
  const q = {
    show: T.start(sb.panel.line) + 0.1, // once the hero has all but cleared
    weeks: at("panel", "weeks"),
    camera: at("panel", "camera"),
    counted: at("panel", "counted"),
    selector: at("panel", "selector"),
    dial: at("panel", "dial"),
    enter: at("climb", "enter"),
    three: at("climb", "three"),
    more: at("climb", "more"),
    seven: at("climb", "seven"),
    label: at("climb", "label"),
    ready: at("cutoff", "ready"),
    amber: at("cutoff", "amber"),
    jump: at("cutoff", "jump"),
    hi: T.word(sb.cutoff.line, "twenty-three"),
    step: at("cutoff", "step"),
    meter: at("cutoff", "meter"),
    rest: at("cutoff", "rest"),
    reach: at("wait", "reach"),
    flip: at("wait", "flip"),
    none: at("wait", "none"),
    colour: at("wait", "colour"),
  };

  // ---- the selector's clicks, and what the pen and the paper do after each
  const gap = (q.seven - q.more) / 3;
  const clicks = [
    { k: 3, t: q.three },
    { k: 4, t: q.more },
    { k: 5, t: q.more + gap },
    { k: 6, t: q.more + 2 * gap },
    { k: 7, t: q.seven },
    { k: 8, t: q.amber, go: q.jump - 0.08 },
    ...[9, 10, 11, 12, 13].map((k, i) => ({ k, t: q.rest + i * 0.6, fast: true })),
  ].map((c) => {
    const go = c.go ?? c.t + 0.05; // when the pen and the dial respond
    return {
      ...c,
      go,
      feed: { t: go + (c.fast ? 0.17 : 0.42), dur: c.fast ? 0.36 : 0.5 },
    };
  });
  const lastFeed = clicks.at(-1).feed;
  const sched = {
    feeds: clicks.map((c) => c.feed),
    pen: clicks.map((c) => ({ t: c.go, v: RATE[c.k] })),
    down: clicks[0].feed.t,
    up: lastFeed.t + lastFeed.dur + 0.05,
    lo: Math.max(q.label, clicks[4].feed.t + clicks[4].feed.dur),
    hi: q.hi,
    gold: q.step,
  };

  // ---- the faceplate
  const k = Math.min(W / DW, H / DH);
  const root = M.layer(scene, (W - DW * k) / 2, (H - DH * k) / 2);
  M.set(root, { scale: k });

  // the plate, its screws and its nameplate
  const plate = group(root);
  const edge = M.svg(
    "path",
    {
      d: "M 44 10 L 1876 10 Q 1898 10 1898 32 L 1898 858 Q 1898 880 1876 880 L 44 880 Q 22 880 22 858 L 22 32 Q 22 10 44 10 Z",
      fill: "none",
      stroke: RULE,
      "stroke-width": 3,
    },
    plate.s,
  );
  const dress = group(root);
  [
    [50, 38],
    [1870, 38],
    [50, 852],
    [1870, 852],
  ].forEach(([x, y], i) => {
    M.svg(
      "circle",
      { cx: x, cy: y, r: 9, fill: GROUND, stroke: RULE, "stroke-width": 2.5 },
      dress.s,
    );
    const [x1, y1] = polar(x, y, 8, 30 + M.hash(i) * 120);
    const [x2, y2] = polar(x, y, -8, 30 + M.hash(i) * 120);
    line(dress.s, x1, y1, x2, y2, { stroke: RULE, "stroke-width": 2.5 });
  });
  eng(dress.s, "ABANDONMENT RATE (%) BY QUEUE LENGTH AT ARRIVAL", 84, 52);
  st(dress.s, "CAMPUS CAFE · 2 MARCH – 6 JUNE 2026", 1840, 52, {
    anchor: "end",
    weight: 400,
    fill: MUTED,
    ls: 0.04,
  });

  // the recorder: its window, and the canvas inside it
  const rec = group(root);
  const chart = recorder(tl, rec.el, col, sched);
  rec.el.appendChild(rec.s); // the window's frame over the paper
  M.svg(
    "rect",
    { x: RX, y: RY, width: RW, height: RH, rx: 6, fill: "none", stroke: RULE, "stroke-width": 3 },
    rec.s,
  );

  // the selector: queue length at arrival, 3 to 13, the cutoff at the top
  const KX = 330;
  const KY = 748;
  const turn = (pos) => (pos - CUTOFF) * 24; // degrees
  const REST = turn(2);
  const sel = group(root);
  for (const [pos] of BINS) {
    const cut = pos === CUTOFF;
    const [x1, y1] = polar(KX, KY, 76, turn(pos));
    const [x2, y2] = polar(KX, KY, cut ? 92 : 88, turn(pos));
    line(sel.s, x1, y1, x2, y2, cut ? { stroke: GOLD, "stroke-width": 5 } : {});
    const [tx, ty] = polar(KX, KY, 114, turn(pos));
    st(sel.s, String(pos), tx, ty + 1, { anchor: "middle", fill: cut ? GOLD : INK });
  }
  {
    const [x, y] = polar(KX, KY, 84, REST);
    M.svg("circle", { cx: x, cy: y, r: 4.5, fill: MUTED }, sel.s);
  }
  const knob = pivot(sel.el, KX, KY, (s) => {
    M.svg("circle", { cx: 0, cy: 0, r: 66, fill: GROUND, stroke: INK, "stroke-width": 3 }, s);
    M.svg("circle", { cx: 0, cy: 0, r: 50, fill: "none", stroke: HAIR, "stroke-width": 2 }, s);
    for (let i = 0; i < 24; i++) {
      const [x1, y1] = polar(0, 0, 57, i * 15 + 7.5);
      const [x2, y2] = polar(0, 0, 65, i * 15 + 7.5);
      line(s, x1, y1, x2, y2, { stroke: RULE, "stroke-width": 2 });
    }
    line(s, 0, -16, 0, -58, { "stroke-width": 6 });
    M.svg("circle", { cx: 0, cy: 0, r: 7, fill: INK }, s);
  });
  M.set(knob, { rotation: REST });
  eng(sel.s, "QUEUE LENGTH AT ARRIVAL", KX, 848, { anchor: "middle" });
  const selRule = line(sel.s, 78, 870, 582, 870, { stroke: GOLD, "stroke-width": 4 });
  const [cutX, cutY] = polar(KX, KY, 114, 0);
  const cutRing = pivot(sel.el, cutX, cutY, (s) =>
    M.svg("circle", { cx: 0, cy: 0, r: 26, fill: "none", stroke: GOLD, "stroke-width": 4 }, s),
  );
  M.set(cutRing, { opacity: 0, scale: 0.6 });

  // the dial: abandonment rate, 0 to 30 per cent
  const DX = 900;
  const DY = 812;
  const dialDeg = (v) => -70 + (v / 30) * 140; // on the same clock as polar()
  const DIAL_REST = (-82 + 70) * (30 / 140); // the rest peg, as a rate off the scale
  const dial = group(root);
  {
    const [ax, ay] = polar(DX, DY, 156, -70);
    const [bx, by] = polar(DX, DY, 156, 70);
    M.svg(
      "path",
      {
        d: `M ${ax} ${ay} A 156 156 0 0 1 ${bx} ${by}`,
        fill: "none",
        stroke: INK,
        "stroke-width": 3,
      },
      dial.s,
    );
    for (let v = 0; v <= 30; v++) {
      const major = v % 10 === 0;
      const mid = v % 5 === 0;
      const [x1, y1] = polar(DX, DY, 156, dialDeg(v));
      const [x2, y2] = polar(DX, DY, major ? 176 : mid ? 170 : 164, dialDeg(v));
      line(dial.s, x1, y1, x2, y2, { "stroke-width": major ? 3 : 2, stroke: major ? INK : RULE });
      if (major) {
        const [tx, ty] = polar(DX, DY, 198, dialDeg(v));
        st(dial.s, String(v), tx, ty, { anchor: "middle" });
      }
    }
    const [px, py] = polar(DX, DY, 150, -82 - 3);
    M.svg("circle", { cx: px, cy: py, r: 4.5, fill: MUTED }, dial.s);
  }
  const needle = pivot(dial.el, DX, DY, (s) => {
    line(s, 0, 20, 0, -146, { "stroke-width": 4 });
    M.svg("circle", { cx: 0, cy: 0, r: 11, fill: INK }, s);
  });
  M.set(needle, { rotation: dialDeg(DIAL_REST) });
  eng(dial.s, "ABANDONMENT RATE (%)", DX, 852, { anchor: "middle" });
  const dialRule = line(dial.s, 680, 872, 1120, 872, { stroke: GOLD, "stroke-width": 4 });

  // the sign's two lamps
  const BX = 1230;
  const sign = group(root);
  eng(sign.s, "QUEUE-LENGTH SIGN", BX, 112);
  st(sign.s, "CUTOFF 8", 1856, 112, { anchor: "end", weight: 400, fill: MUTED, ls: 0.04 });
  const green = lamp(sign, 1272, 188, 30, INK);
  st(sign.s, "GREEN", 1326, 189, { size: 34 });
  const amber = lamp(sign, 1572, 188, 30, GOLD);
  st(sign.s, "AMBER", 1626, 189, { size: 34 });

  // the tally: the camera's lamp and the two counters
  const tally = group(root);
  eng(tally.s, "OVERHEAD TALLY CAMERA", BX, 270);
  const cam = lamp(tally, 1836, 270, 14, GOLD);
  st(tally.s, "ARRIVALS", BX, 316, { weight: 400, fill: MUTED, ls: 0.04 });
  st(tally.s, "WEEKS", 1600, 316, { weight: 400, fill: MUTED, ls: 0.04 });
  const count = M.ease("out-cubic");
  const span = Math.max(1, q.counted - q.camera);
  counter(tl, tally.el, BX, 338, 4, (t) => ARRIVALS * count(M.clamp((t - q.camera) / span, 0, 1)));
  counter(tl, tally.el, 1600, 338, 2, (t) => WEEKS * count(M.clamp((t - q.weeks) / 1.1, 0, 1)));

  // the discontinuity test: a channel switch, a lamp for each channel, and a
  // meter of the jump at the cutoff in percentage points
  const disc = group(root);
  eng(disc.s, "DISCONTINUITY AT CUTOFF", BX, 458);
  M.svg(
    "rect",
    {
      x: 1232,
      y: 492,
      width: 44,
      height: 104,
      rx: 22,
      fill: GROUND,
      stroke: RULE,
      "stroke-width": 3,
    },
    disc.s,
  );
  const LEVER = [1254, 516, 572];
  const lever = pivot(disc.el, LEVER[0], LEVER[1], (s) =>
    M.svg("circle", { cx: 0, cy: 0, r: 15, fill: INK }, s),
  );
  st(disc.s, "ABANDONMENT", 1300, 517, { size: 34 });
  st(disc.s, "MEAN WAIT TIME", 1300, 573, { size: 34 });
  const found = lamp(disc, 1830, 516, 19, GOLD);
  M.svg(
    "circle",
    { cx: 1830, cy: 572, r: 19, fill: GROUND, stroke: RULE, "stroke-width": 3 },
    disc.s,
  );
  const MX = (v) => 1270 + v * 28; // points on the meter's scale
  const MY = 706;
  const M_REST = -0.95;
  line(disc.s, MX(0), MY, MX(20), MY);
  for (let v = 0; v <= 20; v++)
    line(disc.s, MX(v), MY, MX(v), MY - (v % 5 ? 8 : 16), {
      "stroke-width": v % 5 ? 2 : 3,
      stroke: v % 5 ? RULE : INK,
    });
  M.svg("circle", { cx: MX(M_REST) - 8, cy: MY - 6, r: 4.5, fill: MUTED }, disc.s);
  const nums = group(disc.el);
  for (let v = 0; v <= 20; v += 5) st(nums.s, String(v), MX(v), MY + 28, { anchor: "middle" });
  st(nums.s, "PERCENTAGE POINTS", MX(0) - 12, MY + 122, { weight: 400, fill: MUTED, ls: 0.04 });
  const ci = group(disc.el);
  const ciBar = M.svg(
    "path",
    {
      d: `M ${MX(CI[0])} ${MY - 62} L ${MX(CI[0])} ${MY - 42} M ${MX(CI[0])} ${MY - 52} L ${MX(CI[1])} ${MY - 52} M ${MX(CI[1])} ${MY - 62} L ${MX(CI[1])} ${MY - 42}`,
      fill: "none",
      stroke: INK,
      "stroke-width": 3,
    },
    ci.s,
  );
  st(ci.s, `95% CI ${CI[0]}–${CI[1]}`, MX((CI[0] + CI[1]) / 2), MY + 74, { anchor: "middle" });
  hidden(ci.el);
  const hand = pivot(disc.el, MX(M_REST), MY, (s) => {
    line(s, 0, -84, 0, -8, { "stroke-width": 4, "stroke-linecap": "butt" });
    M.svg("path", { d: "M -9 -20 L 9 -20 L 0 -3 Z", fill: INK }, s);
  });

  const cur = pointer(root, tl);

  // ---- line 1: the faceplate assembles, and the tally runs
  const blocks = [tally.el, rec.el, sign.el, sel.el, dial.el, disc.el];
  hidden([dress.el, ...blocks]);
  M.prepDraw([edge, selRule, dialRule, ciBar]);
  M.drawOn(tl, [edge], q.show - 0.15, 0.9, 0, "in-out-cubic");
  tl.to(dress.el, { opacity: 1 }, q.show + 0.3, { dur: 0.5 });
  M.appear(tl, blocks, q.show, { dur: 0.5, y: 18, stagger: 0.09 });
  tl.to(cam, { opacity: 1 }, q.camera, { dur: 0.15 });
  tl.to(cam, { opacity: 0 }, q.counted + 0.6, { dur: 0.4 });
  const underline = (rule, t) => {
    M.drawOn(tl, [rule], t, 0.5, 0, "out-cubic");
    tl.to(rule, { opacity: 0 }, t + 1.9, { dur: 0.5 });
  };
  // push in on the sign and the tally while the camera counts, then back to
  // the whole plate before the selector is named
  const home = { x: (W - DW * k) / 2, y: (H - DH * k) / 2 };
  const zs = 1.65 * k;
  tl.to(root, { x: home.x - 712 * zs, y: home.y - 68 * zs, scale: zs }, q.camera - 0.35, {
    dur: 1.0,
    ease: "in-out-cubic",
  });
  tl.to(root, { ...home, scale: k }, q.selector - 2.3, { dur: 1.1, ease: "in-out-cubic" });
  underline(selRule, q.selector - 0.1);
  underline(dialRule, q.dial - 0.1);

  // ---- lines 2 and 3: the selector is turned, and the panel answers
  const grip = (pos) => polar(KX, KY, 44, turn(pos));
  const [gx, gy] = polar(KX, KY, 44, REST);
  cur.enter(gx, gy, q.enter);
  cur.press(gx, gy, q.three - 0.42);
  for (const c of clicks) {
    const [x, y] = grip(c.k);
    const o = { dur: 0.24, ease: "out-back(1.3)" };
    tl.to(knob, { rotation: turn(c.k) }, c.t - 0.2, o);
    tl.to(cur.el, { x, y }, c.t - 0.2, o);
  }
  const rate = stepped(sched.pen, DIAL_REST, 0.42, 13);
  sched.pen.forEach((e, i) => {
    const dur = Math.min(1.3, (sched.pen[i + 1]?.t ?? Infinity) - e.t);
    tl.sample(needle, e.t, dur, (p) => ({ rotation: dialDeg(rate(e.t + p * dur)) }), {
      step: 0.02,
    });
  });
  tl.to(green, { opacity: 1 }, q.three, { dur: 0.12 });
  tl.to(cutRing, { opacity: 1, scale: 1 }, q.ready, { dur: 0.4, ease: "out-back" });
  tl.to(cutRing, { opacity: 0 }, q.amber + 0.5, { dur: 0.5 });
  tl.to(green, { opacity: 0 }, q.amber, { dur: 0.1 });
  tl.to(amber, { opacity: 1 }, q.amber, { dur: 0.12 });
  pulse(tl, sign.el, 1572, 188, 34, GOLD, q.amber + 0.05, 1);

  // the test reports the jump: 12.4 points, inside its interval
  const swing = stepped([{ t: q.meter, v: JUMP }], M_REST, 0.45, 12);
  tl.sample(hand, q.meter, 1.3, (p) => ({ x: MX(swing(q.meter + p * 1.3)) }), { step: 0.02 });
  tl.to(found, { opacity: 1 }, q.meter + 0.5, { dur: 0.15 });
  tl.to(ci.el, { opacity: 1 }, q.meter + 0.95, { dur: 0.3 });
  M.drawOn(tl, [ciBar], q.meter + 0.95, 0.6, 0, "out-cubic");

  // ---- line 4: the same test on mean wait time
  const [lx, ly] = [LEVER[0] + 4, LEVER[1] + 4];
  cur.move(lx, ly, q.flip - 0.25, 0.95);
  cur.press(lx, ly, q.flip - 0.12);
  const drop = { dur: 0.22, ease: "out-back(1.3)" };
  tl.to(lever, { y: LEVER[2] }, q.flip, drop);
  tl.to(cur.el, { y: LEVER[2] + 4 }, q.flip, drop);
  const fall = stepped([{ t: q.flip + 0.15, v: M_REST }], JUMP, 0.5, 10);
  tl.sample(hand, q.flip + 0.15, 1.4, (p) => ({ x: MX(fall(q.flip + 0.15 + p * 1.4)) }), {
    step: 0.02,
  });
  tl.to(ci.el, { opacity: 0 }, q.flip + 0.1, { dur: 0.35 });
  tl.to(nums.el, { opacity: 0.22 }, q.flip + 0.1, { dur: 0.35 });
  tl.to([sel.el, dial.el, tally.el], { opacity: 0.3 }, q.flip + 0.5, { dur: 0.6 });
  cur.move(1420, 640, q.none - 0.35, 0.6);
  cur.leave(q.none + 0.4);
  pulse(tl, disc.el, 1830, 572, 22, INK, q.none, 2);
  pulse(tl, sign.el, 1572, 188, 34, GOLD, q.colour, 2);

  return { root, chart };
}

const ensure = (ctx) => (world ??= build(ctx));

// the faceplate assembles and the tally runs to 1,142 arrivals in 14 weeks
export function panel(ctx) {
  ensure(ctx);
  return [];
}

// the selector is turned through 3 to 7: a shallow staircase
export function climb(ctx) {
  ensure(ctx);
  return [];
}

// one more click, to 8: the lamp turns amber and the pen steps, in gold
export function cutoff(ctx) {
  ensure(ctx);
  return [];
}

// the test channel is switched to mean wait time, and nothing lights
export function wait(ctx) {
  return [ensure(ctx).root];
}

// ----------------------------------------------------------- the rollout
// The validated threshold goes to every metered service point: the cafe's
// sign unit on the left, and a wall of units that runs off the frame, each
// taking the same setting in turn. The number of units is not a count.
export function rollout({ b, t0, tl, T, W, H, scene }) {
  const cue = (key) => T.word(b.line, b[key]);
  const k = Math.min(W / DW, H / DH);
  const root = M.layer(scene, (W - DW * k) / 2, (H - DH * k) / 2);
  M.set(root, { scale: k });

  // the validated unit
  const UX = 70;
  const UY = 56;
  const big = M.layer(root, UX, UY);
  const bs = M.svg("svg", { width: 480, height: 450, viewBox: "0 0 480 450" }, big);
  Object.assign(bs.style, { position: "absolute", left: "0", top: "0", overflow: "visible" });
  const bg = { el: big, s: bs };
  M.svg(
    "rect",
    { x: 0, y: 0, width: 480, height: 450, rx: 16, fill: "none", stroke: RULE, "stroke-width": 3 },
    bs,
  );
  eng(bs, "VALIDATED THRESHOLD", 240, 44, { anchor: "middle" });
  M.svg("circle", { cx: 70, cy: 118, r: 24, fill: GROUND, stroke: RULE, "stroke-width": 3 }, bs);
  st(bs, "GREEN", 108, 119);
  const lit = lamp(bg, 288, 118, 24, GOLD);
  M.set(lit, { opacity: 1 });
  st(bs, "AMBER", 326, 119);
  st(bs, "CUTOFF", 240, 184, { anchor: "middle", weight: 400, fill: MUTED, ls: 0.04 });
  M.svg(
    "rect",
    {
      x: 150,
      y: 208,
      width: 180,
      height: 170,
      rx: 8,
      fill: "none",
      stroke: RULE,
      "stroke-width": 3,
    },
    bs,
  );
  st(bs, "8", 240, 296, { anchor: "middle", size: 150, weight: 300, fill: GOLD });
  st(bs, "PEOPLE", 240, 412, { anchor: "middle", weight: 400, fill: MUTED, ls: 0.04 });

  // the poster's condition on the rollout, as the plate under the unit
  const note = M.layer(root, UX, 548);
  const ns = M.svg("svg", { width: 480, height: 190, viewBox: "0 0 480 190" }, note);
  Object.assign(ns.style, { position: "absolute", left: "0", top: "0", overflow: "visible" });
  M.svg(
    "rect",
    { x: 0, y: 0, width: 480, height: 190, rx: 8, fill: "none", stroke: RULE, "stroke-width": 2.5 },
    ns,
  );
  ["LOCAL RECALIBRATION", "ONLY AFTER AN APPROVED", "RE-VALIDATION STUDY"].forEach((s, i) =>
    st(ns, s, 240, 52 + i * 44, { anchor: "middle", ls: 0.05 }),
  );

  // the wall of units
  const UW = 300;
  const UH = 250;
  const cols = [640, 985, 1330, 1675];
  const rows = [34, 320, 606];
  const units = cols
    .flatMap((x, c) => rows.map((y, r) => ({ x, y, d: c + r * 0.6 + M.hash(c * 3 + r) * 0.3 })))
    .sort((p, s) => p.d - s.d)
    .map((u) => {
      const el = M.layer(root, u.x, u.y);
      const s = M.svg("svg", { width: UW, height: UH, viewBox: `0 0 ${UW} ${UH}` }, el);
      Object.assign(s.style, { position: "absolute", left: "0", top: "0", overflow: "visible" });
      M.svg(
        "rect",
        {
          x: 0,
          y: 0,
          width: UW,
          height: UH,
          rx: 12,
          fill: "none",
          stroke: RULE,
          "stroke-width": 3,
        },
        s,
      );
      st(s, "CUTOFF", UW / 2, 38, { anchor: "middle", weight: 400, ls: 0.04 });
      M.svg(
        "rect",
        {
          x: 95,
          y: 66,
          width: 110,
          height: 110,
          rx: 6,
          fill: "none",
          stroke: RULE,
          "stroke-width": 2.5,
        },
        s,
      );
      for (const cx of [124, 176])
        M.svg("circle", { cx, cy: 212, r: 13, fill: GROUND, stroke: RULE, "stroke-width": 2.5 }, s);
      const n = M.layer(root, 0, 0);
      const d = M.el("div", { text: "8" }, n);
      d.style.cssText = `position:absolute;left:-60px;top:-60px;width:120px;height:120px;line-height:120px;text-align:center;font-size:84px;font-weight:300;color:${GOLD}`;
      return { ...u, el, n };
    });

  hidden([big, note, ...units.map((u) => u.el), ...units.map((u) => u.n)]);
  const show = t0 + 0.35;
  M.appear(tl, big, show, { dur: 0.6 });
  const office = cue("office");
  units.forEach((u, i) => {
    const at = office - 0.5 + i * 0.1;
    tl.fromTo(u.el, { opacity: 0, y: u.y + 16 }, { opacity: 0.32, y: u.y }, at, {
      dur: 0.4,
      ease: "out-quart",
    });
  });
  // the setting spreads from the validated unit as a wave: each unit takes
  // its 8 in place, nearest first
  const go = cue("extend");
  units.forEach((u, i) => {
    const at = go + i * 0.13;
    M.set(u.n, { x: u.x + UW / 2, y: u.y + 121, scale: 1.5, opacity: 0 });
    tl.to(u.n, { opacity: 1, scale: 1 }, at, { dur: 0.45, ease: "out-cubic" });
    tl.to(u.el, { opacity: 1 }, at, { dur: 0.3 });
  });
  M.appear(tl, note, cue("every") + 0.6, { dur: 0.5, y: 14 });

  return [root];
}
