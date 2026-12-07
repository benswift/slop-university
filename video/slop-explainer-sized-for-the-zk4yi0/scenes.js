// The scenes of "Sized for the Deck, Explained": the paper's campaign model as
// one small simulation, run twice in front of the viewer. The five scenes are
// one picture (a field of sections, a berth, a control strip, counters and a
// chart), built once by whichever scene comes first and kept on screen until
// the last one ends, so every time below is worked out from the timing of
// lines 1 to 6 together.
//
// Every number shown is the paper's (Table 1, Table 2 and the results text):
// 1,920 t; the 18 t crane rating and the 15 t target; 173 sections, 23 calls
// and 182 days; 310 sections (+79%), 19 calls and 155 days, 27 days sooner;
// mean loads of 80 t, 108 t and 95 t a call; 8.9 and 4.6 workable hours; the
// 320 m2 deck allocation. Between a run's start and its end the picture is
// schematic: which section goes on which call, where it sits on the deck and
// the day of each call are a seeded layout, set so the tallies end on the
// table. The seasonal plan's 310 sections are 204 cut to 7 t and 106 to 11 t,
// the model's own piece count (n = M / (phi m)) for the as-built 55/45 split.
//
// The field, the vessels and the chart are one canvas, drawn as a pure
// function of t from events worked out at build time; type and controls are
// elements on top.

import * as M from "./kit/motion/motion.js";
import * as C from "./kit/motion/canvas.js";
import { text } from "./kit/beats.js";

const INK = "var(--video-text)";
const GOLD = "var(--video-accent)";
const GROUND = "var(--video-ground)";
const MUTED = "var(--muted)";
const HAIR = "var(--hairline)";
const RULE = "var(--rule)";
const KICK = "var(--video-accent-2)";

// ---------------------------------------------------------------- geometry
// a design space of 1080 x 1620 (the portrait scene area), fitted to W x H
const DW_ = 1080;
const DH_ = 1620;
const FX = 60; // the field: the topside in plan
const FW = 960;
const FH = 420;
const FY0 = 410; // where it sits alone (scene `plan`)
const FY1 = 104; // and in the panel
const HX0 = 150; // the vessel's hull at the berth
const HX1 = 930;
const HY0 = 546;
const HY1 = 786;
const BOW = 130;
const DX = 190; // its deck allocation
const DY = 576;
const DKW = 540;
const DKH = 180;
const TINT = 0.6; // how much of the hairline ink tints a section
const K = 1.56; // a section on the deck is drawn this much larger than in the field
const BY = 912; // the control strip
const BH = 88;
const BW = 96;
const STEP_X = 60;
const PLAY_X = 168;
const RESET_X = 276;
const TOG_X = 620;
const TOG_W = 400;
const CNT_Y = 1016; // the counters
const PX = 170; // the chart's plot
const PY = 1244;
const PW = 840;
const PH = 272;
const PB = PY + PH; // the day axis, which stays put
const PYE = 330; // the plot's top once the chart takes the frame (scene `rerun`)
const DAYS = 190; // its x axis
const MASS = 1920; // and its y axis, t

const box = (parent, x, y, w, h, style = {}) => {
  const d = M.el("div", { class: "layer" }, parent);
  Object.assign(d.style, { width: `${w}px`, height: `${h}px`, boxSizing: "border-box", ...style });
  M.set(d, { x, y });
  return d;
};

const type = (
  parent,
  s,
  x,
  y,
  w,
  { size = 34, weight = 400, align = "left", color = INK, ...rest } = {},
) => {
  const d = text(parent, "", s, {
    width: `${w}px`,
    fontSize: `${size}px`,
    fontWeight: weight,
    textAlign: align,
    color,
    lineHeight: 1.15,
    whiteSpace: "nowrap",
    fontVariantNumeric: "tabular-nums",
    ...rest,
  });
  M.set(d, { x, y });
  return d;
};

const kicker = (parent, s, x, y, w, rest = {}) =>
  type(parent, s, x, y, w, {
    size: 30,
    weight: 600,
    color: KICK,
    letterSpacing: "0.08em",
    textTransform: "uppercase",
    ...rest,
  });

const hidden = (els) => {
  M.set(els, { opacity: 0 });
  return els;
};

// piecewise-linear through [[t, v], ...], clamped at both ends
const through = (pts) => (t) => {
  if (t <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) {
    if (t <= pts[i][0]) {
      const [t0, v0] = pts[i - 1];
      const [t1, v1] = pts[i];
      return t1 > t0 ? v0 + ((v1 - v0) * (t - t0)) / (t1 - t0) : v1;
    }
  }
  return pts.at(-1)[1];
};

// ------------------------------------------------------------- the sections
// rows of cells filling the field from y0 down h: `counts` cells per row,
// widths jittered so no two rows line up (sections are cut at natural
// boundaries, not on a grid)
function rowsOf(counts, y0, h, jitter, rnd, mass, region) {
  const rh = h / counts.length;
  return counts.flatMap((c, r) => {
    const ws = Array.from({ length: c }, () => 1 + jitter * (rnd() * 2 - 1));
    const sum = ws.reduce((a, b) => a + b, 0);
    let x = 0;
    return ws.map((wv) => {
      const w = (wv / sum) * FW;
      const cell = { x, y: y0 + r * rh, w, h: rh, row: r, mass, region };
      x += w;
      return cell;
    });
  });
}

// the order the sections come off: roughly row by row from the far side, the
// one under the crane last
function liftOrder(cells, rnd, rowSpan) {
  const key = cells.map((c) => c.row + rnd() * rowSpan);
  const idx = cells.map((_, i) => i).sort((a, b) => key[a] - key[b]);
  const last = cells.findLastIndex((c) => c.x <= FW / 2 && c.x + c.w > FW / 2);
  return [...idx.filter((i) => i !== last), last];
}

// where the n sections of one call sit on the deck: rows of slots, each
// section somewhere in its slot (`loose` spreads them unevenly)
function deckSlots(pieces, cells, rows, rnd, loose) {
  const n = pieces.length;
  const per = Array.from({ length: rows }, (_, r) => Math.ceil((n - r) / rows));
  const sh = DKH / rows;
  let k = 0;
  const out = [];
  per.forEach((c, r) => {
    const sw = DKW / c;
    for (let j = 0; j < c; j++, k++) {
      const cell = cells[pieces[k]];
      const w = cell.w * K;
      const h = cell.h * K;
      const jx = loose ? 0.08 + 0.84 * rnd() : 0.5;
      const jy = loose ? 0.15 + 0.7 * rnd() : 0.5;
      out.push({ x: j * sw + (sw - w) * jx, y: r * sh + (sh - h) * jy, w, h });
    }
  });
  return out;
}

// calls from tA to tB, their lengths in proportion to `weights`
function spread(tA, tB, weights) {
  const sum = weights.reduce((a, b) => a + b, 0);
  let t = tA;
  return weights.map((w) => {
    const p = ((tB - tA) * w) / sum;
    const a = t;
    t += p;
    return { a, p };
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
      tl.set(cur, { x: x + 150, y: y + 110 }, 0);
      tl.to(cur, { x, y, opacity: 1 }, t, { dur: 0.55, ease: "out-cubic" });
    },
    // glide to (x, y), arriving at t
    move(x, y, t, dur = 0.55) {
      tl.to(cur, { x, y }, t - dur, { dur, ease: "in-out-cubic" });
    },
    // a press at the pointer's tip at t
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

// a control-strip button: a bordered box with an icon, a pressed flash, and
// an "on" face (ink, the icon reversed) for while the model runs
function button(root, tl, x, icon) {
  box(root.panel, x, BY, BW, BH, { border: `3px solid ${RULE}`, background: GROUND });
  const flash = hidden(box(root.panel, x, BY, BW, BH, { background: HAIR }));
  const draw = (parent, fill) => {
    const s = M.svg("svg", { width: BW, height: BH, viewBox: "0 0 96 88" }, parent);
    Object.assign(s.style, { position: "absolute", left: "0", top: "0" });
    icon(s, fill);
  };
  draw(box(root.panel, x, BY, BW, BH), INK);
  const on = hidden(box(root.panel, x, BY, BW, BH, { background: INK }));
  draw(on, GROUND);
  return {
    x: x + 60,
    y: BY + 46,
    press(t) {
      tl.to(flash, { opacity: 1 }, t, { dur: 0.06 });
      tl.to(flash, { opacity: 0 }, t + 0.12, { dur: 0.3 });
    },
    hold(t0, t1) {
      tl.to(on, { opacity: 1 }, t0 + 0.05, { dur: 0.12 });
      tl.to(on, { opacity: 0 }, t1, { dur: 0.3 });
    },
  };
}

const ICONS = {
  step(s, fill) {
    M.svg("path", { d: "M30 26 L56 44 L30 62 Z", fill }, s);
    M.svg("rect", { x: 60, y: 26, width: 7, height: 36, fill }, s);
  },
  play(s, fill) {
    M.svg("path", { d: "M34 24 L68 44 L34 64 Z", fill }, s);
  },
  reset(s, fill) {
    M.svg(
      "path",
      {
        d: "M66 44 A18 18 0 1 1 57 28.4",
        fill: "none",
        stroke: fill,
        "stroke-width": 5,
        "stroke-linecap": "butt",
      },
      s,
    );
    M.svg("path", { d: "M52 19 L67 29 L52 39 Z", fill }, s);
  },
};

// ------------------------------------------------------------------ build
let world = null;

function build({ tl, S, T, A, W, H, scene }) {
  const css = getComputedStyle(S.root);
  const tok = (n) => css.getPropertyValue(n).trim();
  const col = {
    ink: tok("--video-text"),
    gold: tok("--video-accent"),
    ground: tok("--video-ground"),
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
  const LEAD = 0.25;
  const OUT = 0.45;
  const q = {
    show: T.start(sb.plan.line) - LEAD + 0.45, // once the hero's backdrop has cleared
    records: at("plan", "records"),
    crane: at("plan", "crane"),
    rating: at("plan", "rating"),
    margin: at("plan", "margin"),
    planEnd: T.start(sb.call.line) - LEAD - OUT,
    step: at("call", "step"),
    gaps: at("call", "gaps"),
    load: at("call", "load"),
    sail: T.end(sb.call.line) - 0.15,
    play: at("run", "play"),
    lifts: at("run", "lifts"),
    landed: at("run", "landed"),
    calls: at("run", "calls"),
    days: at("run", "days"),
    reset: at("recut", "reset"),
    toggle: at("recut", "toggle"),
    summer: at("recut", "summer"),
    winter: at("recut", "winter"),
    hours: T.word(sb.recut.line, "when"),
    line5: T.start(sb.rerun.line),
    sections: at("rerun", "sections"),
    more: at("rerun", "more"),
    play2: at("rerun", "play"),
    winter2: at("rerun", "winter"),
    calls2: at("rerun", "calls"),
    day2: at("rerun", "day"),
    gap: at("rerun", "gap"),
  };
  q.cut = q.margin + 0.45; // the cut lines follow the target
  q.slide = q.planEnd + 0.05; // the plan moves up into the panel
  q.panel = q.planEnd + 0.38;
  // the picture leaves under the next beat as it arrives, with no empty frame between
  q.out = T.start(A.spec.beats[A.spec.beats.indexOf(sb.rerun) + 1].line) - LEAD;
  q.grow = q.calls2 + 0.5; // the chart takes the frame once the second run is in

  // ---- the two plans
  const rnd = C.rng(1920);
  const cells1 = rowsOf([19, 19, 20, 19, 19, 19, 20, 19, 19], 0, FH, 0.2, rnd, MASS / 173, 0);
  const hA = FH * 0.55;
  const cells2 = [
    ...rowsOf([29, 29, 29, 30, 29, 29, 29], 0, hA, 0.1, rnd, (MASS * 0.55) / 204, 0),
    ...rowsOf([21, 21, 22, 21, 21], hA, FH - hA, 0.14, rnd, (MASS * 0.45) / 106, 1),
  ];
  const order1 = liftOrder(cells1, rnd, 1.5);
  const a2 = cells2.filter((c) => c.region === 0);
  const b2 = cells2.filter((c) => c.region === 1);
  const order2 = [
    ...a2
      .map((_, i) => i)
      .sort((i, j) => a2[i].row + M.hash(i) * 1.6 - a2[j].row - M.hash(j) * 1.6),
    ...liftOrder(b2, rnd, 1.4).map((i) => i + a2.length),
  ];

  // a run: its calls (when each vessel arrives `a` and sails `d`, and the
  // sections it takes), every section's lift, and the day as a function of t
  function makeRun(cells, order, counts, rows, loose, times, dayPts) {
    const calls = [];
    let k = 0;
    counts.forEach((n, c) => {
      const pieces = order.slice(k, k + n);
      k += n;
      const slots = deckSlots(pieces, cells, rows(c), rnd, loose);
      const tm = times[c];
      const call = { ...tm, pieces, mass: 0 };
      pieces.forEach((i, j) => {
        const cell = cells[i];
        cell.call = c;
        cell.slot = slots[j];
        cell.lift = tm.l0 + (n > 1 ? ((tm.l1 - tm.l0) * j) / (n - 1) : 0);
        cell.fd = tm.fd;
        call.mass += cell.mass;
      });
      calls.push(call);
    });
    const day = through(dayPts(calls));
    calls.forEach((c) => (c.day = Math.round(day(c.d))));
    const landed = cells.map((c) => c.lift + c.fd).sort((a, b) => a - b);
    return { cells, calls, day, landed, start: calls[0].a, end: calls.at(-1).d };
  }

  // run 1: one call stepped through slowly (scene `call`), then the rest fast
  const counts1 = Array.from({ length: 23 }, (_, i) => (i % 2 ? 7 : 8));
  const first = { a: q.step + 0.15, da: 1.0, d: q.sail, dd: 0.9, fd: 0.6, slow: true };
  first.l0 = first.a + first.da + 0.1;
  first.l1 = q.gaps - 0.45 - first.fd;
  const fast = (tA, tB, weights) => {
    const sp = spread(tA, tB, weights);
    return sp.map(({ a, p }, i) => {
      const da = Math.min(0.45 * p, 0.5);
      const fd = Math.min(0.5, 0.34 * p);
      const next = sp[i + 1];
      return {
        a,
        da,
        d: a + p,
        dd: next ? Math.min(0.45 * next.p, 0.5) : 0.6,
        fd,
        l0: a + 0.5 * da,
        l1: a + p - fd - 0.03,
        swap: true,
      };
    });
  };
  // the last call loads and sails as the totals are read: its last section
  // lands on the count of lifts, and it leaves on the count of calls
  const w1 = Array.from({ length: 21 }, (_, i) => [1.7, 1.35, 1.1][i] ?? 1);
  const mid = fast(q.play + 0.3, q.lifts - 0.6, w1);
  const last = { a: q.lifts - 0.6, da: 0.45, d: q.calls - 0.05, dd: 0.7, fd: 0.32, swap: true };
  last.l0 = last.a + 0.3;
  last.l1 = q.landed - last.fd;
  mid.at(-1).dd = last.da;
  const times1 = [first, ...mid, last];
  times1[1].swap = false; // nothing is leaving as the second vessel arrives
  const run1 = makeRun(
    cells1,
    order1,
    counts1,
    () => 2,
    true,
    times1,
    (calls) => [
      [calls[0].a, 0],
      [calls[0].a + calls[0].da, 28],
      [calls[1].a, 28],
      ...calls.slice(1).map((c, i) => [c.d, 28 + 7 * (i + 1)]),
    ],
  );

  // run 2: ten summer calls, then nine winter calls
  const counts2 = [21, 20, 20, 21, 20, 20, 21, 20, 20, 21, 12, 12, 12, 11, 12, 12, 12, 11, 12];
  const wS = Array.from({ length: 10 }, (_, i) => [1.7, 1.3, 1.1][i] ?? 1);
  const wW = Array.from({ length: 9 }, (_, i) => [1.25][i] ?? 1);
  const times2 = [...fast(q.play2 + 0.3, q.winter2, wS), ...fast(q.winter2, q.calls2 - 0.35, wW)];
  times2[0].swap = false;
  times2[9].dd = times2[10].da;
  const run2 = makeRun(
    cells2,
    order2,
    counts2,
    (c) => (c < 10 ? 3 : 2),
    false,
    times2,
    (calls) => [[calls[0].a, 0], ...calls.map((c, i) => [c.d, 29 + 7 * i])],
  );

  // ---- the layers: everything in one root in the design space
  const sc = Math.min(W / DW_, H / DH_);
  const root = M.layer(scene, (W - DW_ * sc) / 2, (H - DH_ * sc) / 2);
  M.set(root, { scale: sc, opacity: 0 });
  tl.to(root, { opacity: 1 }, q.show, { dur: 0.5 });
  tl.to(root, { opacity: 0 }, q.out, { dur: 0.55, ease: "in-cubic" });

  // ================================================================ canvas
  const rect = (ctx, r) => ctx.rect(r.x, r.y, r.w, r.h);
  const X = (day) => PX + (day / DAYS) * PW;
  const seasonFlip1 = run1.calls[13].a; // 55% of the mass is off by here

  // a vessel's offset from the berth at t, or null when it is away
  const ENTER = HX1 + 40;
  const EXIT = DW_ - HX0 + 40;
  const offset = (c, t) => {
    if (t < c.a || t > c.d + c.dd) return null;
    if (t < c.a + c.da) {
      const p = (t - c.a) / c.da;
      return -ENTER * (1 - M.ease(c.swap ? "in-out-quad" : "out-cubic")(p));
    }
    if (t < c.d) return 0;
    const p = (t - c.d) / c.dd;
    return EXIT * M.ease(c.slow ? "in-cubic" : "in-out-quad")(p);
  };

  function hull(ctx, ox) {
    const cy = (HY0 + HY1) / 2;
    ctx.beginPath();
    ctx.moveTo(HX0 + 18 + ox, HY0);
    ctx.lineTo(HX1 - BOW + ox, HY0);
    ctx.quadraticCurveTo(HX1 - 30 + ox, HY0 + 14, HX1 + ox, cy);
    ctx.quadraticCurveTo(HX1 - 30 + ox, HY1 - 14, HX1 - BOW + ox, HY1);
    ctx.lineTo(HX0 + 18 + ox, HY1);
    ctx.quadraticCurveTo(HX0 + ox, HY1, HX0 + ox, HY1 - 18);
    ctx.lineTo(HX0 + ox, HY0 + 18);
    ctx.quadraticCurveTo(HX0 + ox, HY0, HX0 + 18 + ox, HY0);
    ctx.closePath();
  }

  function vessel(ctx, ox) {
    hull(ctx, ox);
    ctx.fillStyle = col.ground;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = col.ink;
    ctx.stroke();
    // the superstructure, forward
    ctx.lineWidth = 2;
    ctx.strokeStyle = col.rule;
    ctx.strokeRect(DX + DKW + 22 + ox, HY0 + 44, 62, HY1 - HY0 - 88);
    ctx.strokeRect(DX + DKW + 34 + ox, HY0 + 26, 28, HY1 - HY0 - 52);
    // the deck allocation
    ctx.setLineDash([10, 7]);
    ctx.strokeRect(DX + ox, DY, DKW, DKH);
    ctx.setLineDash([]);
  }

  function section(ctx, x, y, w, h, lw = 2) {
    ctx.fillStyle = col.ground;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = col.hair;
    ctx.globalAlpha *= TINT;
    ctx.fillRect(x, y, w, h);
    ctx.globalAlpha /= TINT;
    ctx.lineWidth = lw;
    ctx.strokeStyle = col.ink;
    ctx.strokeRect(x, y, w, h);
  }

  function field(ctx, t, fy) {
    const second = t >= q.reset;
    const run = second ? run2 : run1;
    const alpha = second ? C.phase(t, q.reset + 0.1, 0.5) : 1;
    // what stays when the topside has gone: its footprint and the jacket's legs
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = col.hair;
    ctx.setLineDash([8, 8]);
    ctx.strokeRect(FX, fy, FW, FH);
    ctx.setLineDash([]);
    ctx.strokeStyle = col.muted;
    ctx.lineWidth = 2;
    const legs = [
      [FX + 150, fy + 80],
      [FX + FW - 150, fy + 80],
      [FX + 150, fy + FH - 80],
      [FX + FW - 150, fy + FH - 80],
    ];
    ctx.beginPath();
    ctx.moveTo(...legs[0]);
    ctx.lineTo(...legs[3]);
    ctx.moveTo(...legs[1]);
    ctx.lineTo(...legs[2]);
    ctx.rect(legs[0][0], legs[0][1], FW - 300, FH - 160);
    ctx.stroke();
    for (const [lx, ly] of legs) {
      ctx.beginPath();
      ctx.arc(lx, ly, 15, 0, Math.PI * 2);
      ctx.fillStyle = col.ground;
      ctx.fill();
      ctx.stroke();
    }
    if (alpha <= 0) return;

    // when each cell's cut lines have reached it
    const reveal = (c) =>
      second
        ? (c.region ? q.winter : q.summer) + 0.9 * ((c.x + c.w / 2) / FW)
        : q.cut + 0.95 * ((c.x + c.w / 2) / FW) + 0.05 * (c.row % 3);
    const here = run.cells.filter((c) => t < c.lift);
    ctx.globalAlpha = alpha;
    // the plate
    ctx.beginPath();
    for (const c of here) ctx.rect(FX + c.x - 0.3, fy + c.y - 0.3, c.w + 0.6, c.h + 0.6);
    ctx.fillStyle = col.ground;
    ctx.fill();
    ctx.fillStyle = col.hair;
    ctx.globalAlpha = alpha * TINT;
    ctx.fill();
    ctx.globalAlpha = alpha;
    // its fittings, which go with the sections under them: helideck and crane
    ctx.save();
    ctx.beginPath();
    for (const c of here) rect(ctx, { x: FX + c.x, y: fy + c.y, w: c.w, h: c.h });
    ctx.clip();
    ctx.lineWidth = 2;
    ctx.strokeStyle = col.muted;
    ctx.beginPath();
    ctx.rect(FX + 64, fy + 58, 236, 128);
    ctx.rect(FX + 96, fy + 86, 172, 72);
    ctx.rect(FX + 330, fy + 252, 98, 112);
    ctx.rect(FX + 590, fy + 268, 250, 96);
    ctx.moveTo(FX + 300, fy + 122);
    ctx.lineTo(FX + 400, fy + 122);
    ctx.moveTo(FX + 715, fy + 268);
    ctx.lineTo(FX + 715, fy + 146);
    ctx.lineTo(FX + 674, fy + 146);
    for (const vx of [440, 520, 600]) {
      ctx.moveTo(FX + vx + 34, fy + 122);
      ctx.arc(FX + vx, fy + 122, 34, 0, Math.PI * 2);
    }
    ctx.moveTo(FX + 64, fy + 300);
    ctx.lineTo(FX + 330, fy + 300);
    ctx.stroke();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = col.rule;
    const hx = FX + FW - 128;
    const hy = fy + 112;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI / 4) * (i + 0.5);
      ctx[i ? "lineTo" : "moveTo"](hx + 84 * Math.cos(a), hy + 84 * Math.sin(a));
    }
    ctx.closePath();
    ctx.fillStyle = col.ground;
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(hx, hy, 50, 0, Math.PI * 2);
    ctx.moveTo(hx - 18, hy - 24);
    ctx.lineTo(hx - 18, hy + 24);
    ctx.moveTo(hx + 18, hy - 24);
    ctx.lineTo(hx + 18, hy + 24);
    ctx.moveTo(hx - 18, hy);
    ctx.lineTo(hx + 18, hy);
    ctx.stroke();
    const px = FX + FW / 2;
    const py = fy + FH - 24;
    ctx.beginPath();
    ctx.arc(px, py, 19, 0, Math.PI * 2);
    ctx.fillStyle = col.ground;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = col.ink;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(px, py, 6, 0, Math.PI * 2);
    ctx.fillStyle = col.ink;
    ctx.fill();
    ctx.restore();

    // the cut lines, and the plate's own edge
    ctx.strokeStyle = col.ink;
    ctx.lineWidth = second ? 1.4 : 1.6;
    const mid = [];
    ctx.beginPath();
    for (const c of here) {
      const r = reveal(c);
      if (t >= r + 0.12) ctx.rect(FX + c.x, fy + c.y, c.w, c.h);
      else if (t > r) mid.push([c, (t - r) / 0.12]);
    }
    ctx.stroke();
    for (const [c, p] of mid) {
      ctx.globalAlpha = alpha * p;
      ctx.strokeRect(FX + c.x, fy + c.y, c.w, c.h);
    }
    ctx.globalAlpha = alpha;
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (const c of here) {
      const x0 = FX + c.x;
      const y0 = fy + c.y;
      if (c.x < 0.5) (ctx.moveTo(x0, y0), ctx.lineTo(x0, y0 + c.h));
      if (c.x + c.w > FW - 0.5) (ctx.moveTo(x0 + c.w, y0), ctx.lineTo(x0 + c.w, y0 + c.h));
      if (c.y < 0.5) (ctx.moveTo(x0, y0), ctx.lineTo(x0 + c.w, y0));
      if (c.y + c.h > FH - 0.5) (ctx.moveTo(x0, y0 + c.h), ctx.lineTo(x0 + c.w, y0 + c.h));
    }
    ctx.stroke();

    // the count: a gold wave across the sections as their number is said
    if (second && t > q.sections - 0.1 && t < q.sections + 1.6) {
      ctx.strokeStyle = col.gold;
      ctx.lineWidth = 3;
      run.cells.forEach((c, i) => {
        const p = (t - (q.sections + (0.9 * i) / run.cells.length)) / 0.28;
        if (p <= 0 || p >= 1) return;
        ctx.globalAlpha = alpha * Math.sin(Math.PI * p);
        ctx.strokeRect(FX + c.x + 2, fy + c.y + 2, c.w - 4, c.h - 4);
      });
    }
    ctx.globalAlpha = 1;
  }

  function berth(ctx, t) {
    const a = C.phase(t, q.panel, 0.5);
    if (a <= 0) return;
    ctx.globalAlpha = a;
    // the empty berth
    hull(ctx, 0);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = col.hair;
    ctx.setLineDash([8, 8]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;

    const run = t >= q.reset ? run2 : run1;
    const fy = FY1;
    run.calls.forEach((c, k) => {
      const ox = offset(c, t);
      if (ox == null) return;
      vessel(ctx, ox);
      const on = c.pieces.map((i) => run.cells[i]).filter((s) => t >= s.lift + s.fd);
      for (const s of on) section(ctx, DX + ox + s.slot.x, DY + s.slot.y, s.slot.w, s.slot.h);
      // the gaps the large pieces leave, hatched
      if (run === run1 && k === 0 && t > q.gaps) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(DX + ox, DY, DKW, DKH);
        for (const s of on)
          rect(ctx, {
            x: DX + ox + s.slot.x - 2,
            y: DY + s.slot.y - 2,
            w: s.slot.w + 4,
            h: s.slot.h + 4,
          });
        ctx.clip("evenodd");
        ctx.globalAlpha = C.phase(t, q.gaps, 0.5, "out-cubic");
        ctx.strokeStyle = col.gold;
        ctx.lineWidth = 3;
        ctx.beginPath();
        const reach = C.phase(t, q.gaps, 0.7, "out-cubic") * (DKW + DKH);
        for (let d = 14; d < reach; d += 16) {
          ctx.moveTo(DX + ox + d, DY);
          ctx.lineTo(DX + ox + d - DKH, DY + DKH);
        }
        ctx.stroke();
        ctx.restore();
      }
    });

    // the sections in the air
    const px = FX + FW / 2;
    const py = fy + FH - 24;
    for (const s of run.cells) {
      if (t < s.lift || t >= s.lift + s.fd) continue;
      const c = run.calls[s.call];
      const ox = offset(c, t) ?? 0;
      const p = M.ease("in-out-cubic")((t - s.lift) / s.fd);
      const w = M.lerp(s.w, s.slot.w, p);
      const h = M.lerp(s.h, s.slot.h, p);
      const cx = M.lerp(FX + s.x + s.w / 2, DX + ox + s.slot.x + s.slot.w / 2, p);
      const cy = M.lerp(fy + s.y + s.h / 2, DY + s.slot.y + s.slot.h / 2, p);
      if (c.slow) {
        // the crane's hook line, on the call that is stepped through
        ctx.strokeStyle = col.ink;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(cx, cy);
        ctx.stroke();
      }
      section(ctx, cx - w / 2, cy - h / 2, w, h, 2.5);
    }
  }

  function stairs(ctx, run, t, style, width, Yt) {
    if (t < run.start) return;
    let level = 0;
    let x = X(0);
    ctx.beginPath();
    ctx.moveTo(x, Yt(0));
    for (const c of run.calls) {
      if (t < c.d) break;
      x = X(c.day);
      ctx.lineTo(x, Yt(level));
      level += c.mass * M.clamp((t - c.d) / 0.18, 0, 1);
      ctx.lineTo(x, Yt(level));
    }
    ctx.lineTo(Math.max(x, X(run.day(t))), Yt(level));
    ctx.strokeStyle = style;
    ctx.lineWidth = width;
    ctx.lineJoin = "miter";
    ctx.stroke();
  }

  function chart(ctx, t) {
    const a = C.phase(t, q.panel + 0.2, 0.5);
    if (a <= 0) return;
    const grown = C.phase(t, q.grow, 0.9, "in-out-cubic");
    const py = M.lerp(PY, PYE, grown);
    const Yt = (mass) => PB - (mass / MASS) * (PB - py);
    ctx.globalAlpha = a;
    // the finding: the days between the two endings, as a band
    const b = C.phase(t, q.gap, 0.55, "out-cubic");
    if (b > 0) {
      ctx.globalAlpha = a * 0.2;
      ctx.fillStyle = col.gold;
      ctx.fillRect(X(155), py, (X(182) - X(155)) * b, PB - py);
      ctx.globalAlpha = a;
    }
    // the whole topside, as a line to reach
    ctx.strokeStyle = col.muted;
    ctx.lineWidth = 2;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.moveTo(PX, py);
    ctx.lineTo(PX + PW, py);
    ctx.stroke();
    ctx.setLineDash([]);
    // where each run ended
    const drop = (day, since) => {
      const p = C.phase(t, since, 0.4, "out-cubic");
      if (p <= 0) return;
      ctx.strokeStyle = col.rule;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(X(day), py);
      ctx.lineTo(X(day), py + (PB - py) * p);
      ctx.stroke();
      ctx.setLineDash([]);
    };
    drop(182, q.days);
    drop(155, q.day2);
    // the first run, which fades to a ghost at the reset
    const g = C.phase(t, q.reset, 0.5);
    if (g < 1) {
      ctx.globalAlpha = a * (1 - g);
      stairs(ctx, run1, t, col.ink, 4, Yt);
    }
    if (g > 0) {
      ctx.globalAlpha = a * g;
      stairs(ctx, run1, t, col.muted, 3, Yt);
    }
    ctx.globalAlpha = a;
    stairs(ctx, run2, t, col.ink, M.lerp(4, 5, grown), Yt);
    // the axes
    ctx.strokeStyle = col.ink;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(PX, py - 8);
    ctx.lineTo(PX, PB);
    ctx.lineTo(PX + PW, PB);
    ctx.stroke();
    if (b > 0) {
      const x0 = X(155);
      const x1 = M.lerp(x0, X(182), b);
      const y = py - 18;
      ctx.strokeStyle = col.gold;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(x0, y);
      ctx.lineTo(x1, y);
      ctx.moveTo(x0, y - 14);
      ctx.lineTo(x0, y + 14);
      ctx.moveTo(x1, y - 14);
      ctx.lineTo(x1, y + 14);
      ctx.stroke();
      // and the same days on the day axis
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(x0, PB);
      ctx.lineTo(x1, PB);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  const fieldY = (t) => M.lerp(FY0, FY1, C.phase(t, q.slide, 0.7, "in-out-cubic"));
  const cv = C.canvas(
    tl,
    root,
    (ctx, t) => {
      if (t < q.show - 0.1 || t > q.out + 0.7) return;
      // the field and the berth, until the chart takes the frame
      const up = 1 - C.phase(t, q.grow - 0.1, 0.4);
      if (up > 0) {
        field(ctx, t, fieldY(t));
        berth(ctx, t);
        if (up < 1) {
          ctx.globalAlpha = 1 - up;
          ctx.fillStyle = col.ground;
          ctx.fillRect(0, 0, DW_, BY - 20);
          ctx.globalAlpha = 1;
        }
      }
      chart(ctx, t);
    },
    { x: 0, y: 0, w: DW_, h: DH_, density: sc },
  );

  // ================================================== scene `plan`'s own type
  const extras = [];
  const ex = (el) => {
    extras.push(el);
    return el;
  };
  const head = [
    ex(kicker(root, "Normally unattended gas topside", FX, 64, FW)),
    ex(type(root, "1,920 t", FX - 5, 112, FW, { size: 148, weight: 300, lineHeight: 1 })),
    ex(
      type(root, "dry mass, removed over 26 weeks", FX, 296, FW, {
        size: 36,
        color: MUTED,
      }),
    ),
  ];
  hidden(head);
  M.appear(tl, head, q.show + 0.1, { dur: 0.6, stagger: 0.12 });

  // the campaign's four records, each a small sheet
  const line = (sv, x1, y1, x2, y2, stroke = MUTED, w = 2.5) =>
    M.svg("line", { x1, y1, x2, y2, stroke, "stroke-width": w }, sv);
  const SHEETS = [
    [
      "Cut log",
      (sv) =>
        [22, 40, 58, 76, 94].forEach((y, i) => {
          line(sv, 14, y, 36, y, RULE, 3);
          line(sv, 46, y, 92 + ((i * 17) % 34), y);
        }),
    ],
    [
      "Lift log",
      (sv) =>
        [24, 46, 68, 90].forEach((y, i) => {
          M.svg(
            "rect",
            { x: 14, y: y - 7, width: 14, height: 14, fill: "none", stroke: RULE, "stroke-width": 2.5 },
            sv,
          );
          line(sv, 38, y, 84 + ((i * 11) % 20), y);
          line(sv, 110, y, 126, y, RULE, 3);
        }),
    ],
    [
      "Stowage plans",
      (sv) => {
        for (const [x, y, w, h] of [
          [14, 14, 32, 26],
          [54, 16, 26, 34],
          [90, 14, 36, 24],
          [16, 52, 26, 44],
          [52, 62, 36, 34],
          [98, 50, 28, 46],
        ])
          M.svg("rect", { x, y, width: w, height: h, fill: HAIR, stroke: RULE, "stroke-width": 2.5 }, sv);
      },
    ],
    [
      "Alongside record",
      (sv) => {
        M.svg(
          "line",
          { x1: 10, y1: 44, x2: 130, y2: 44, stroke: RULE, "stroke-width": 2.5, "stroke-dasharray": "7 6" },
          sv,
        );
        M.svg(
          "polyline",
          {
            points: "12,78 24,64 34,72 46,50 56,58 66,30 78,38 88,66 100,56 112,84 128,70",
            fill: "none",
            stroke: INK,
            "stroke-width": 2.5,
            "stroke-linejoin": "round",
          },
          sv,
        );
      },
    ],
  ];
  const recs = SHEETS.map(([label, art], i) => {
    const g = ex(M.layer(root, FX + (i % 2) * 490, 884 + Math.floor(i / 2) * 140));
    const sv = M.svg("svg", { width: 140, height: 112, viewBox: "0 0 140 112" }, g);
    Object.assign(sv.style, { position: "absolute", left: "0", top: "0" });
    M.svg(
      "rect",
      { x: 2, y: 2, width: 136, height: 108, fill: GROUND, stroke: RULE, "stroke-width": 2.5 },
      sv,
    );
    art(sv);
    type(g, label, 164, 32, 300, { size: 40 });
    return g;
  });
  hidden(recs);
  M.appear(tl, recs, q.records - 0.65, { dur: 0.45, stagger: 0.2, y: 16 });

  // the crane scale: its rating, then the target a margin under it
  const GX0 = 110;
  const GX1 = 930;
  const GY = 1370;
  const gx = (m) => GX0 + ((GX1 - GX0) * m) / 18;
  const gauge = ex(M.layer(root, 0, 0));
  kicker(gauge, "Crane capacity at the backload radius", FX, GY - 150, FW);
  const gs = M.svg("svg", { width: DW_, height: 200, viewBox: `0 ${GY - 60} ${DW_} 200` }, gauge);
  Object.assign(gs.style, {
    position: "absolute",
    left: "0",
    top: `${GY - 60}px`,
    overflow: "visible",
  });
  M.svg("line", { x1: GX0, y1: GY, x2: GX1, y2: GY, stroke: INK, "stroke-width": 3 }, gs);
  for (let m = 0; m <= 18; m++) {
    const big = m % 3 === 0;
    M.svg(
      "line",
      {
        x1: gx(m),
        y1: GY,
        x2: gx(m),
        y2: GY + (big ? 22 : 12),
        stroke: big ? INK : MUTED,
        "stroke-width": big ? 3 : 2,
      },
      gs,
    );
    if (big)
      type(gauge, m === 18 ? "18 t" : String(m), gx(m) - 60, GY + 30, 120, {
        size: 32,
        align: "center",
        color: MUTED,
      });
  }
  hidden(gauge);
  M.appear(tl, gauge, q.crane - 0.9, { dur: 0.5, y: 16 });
  // the rating marker runs up the scale to 18 t
  const rate = ex(M.layer(root, gx(0), GY));
  const rs = M.svg("svg", { width: 44, height: 40, viewBox: "-22 -40 44 40" }, rate);
  Object.assign(rs.style, { position: "absolute", left: "-22px", top: "-44px" });
  M.svg("path", { d: "M0 0 L-16 -32 L16 -32 Z", fill: INK }, rs);
  hidden(rate);
  tl.to(rate, { opacity: 1 }, q.rating - 0.5, { dur: 0.2 });
  tl.to(rate, { x: gx(18) }, q.rating - 0.4, { dur: 0.8, ease: "in-out-cubic" });
  const rateLabel = ex(
    type(root, "rated 18 t", gx(18) - 330, GY - 98, 350, { size: 40, align: "right" }),
  );
  hidden(rateLabel);
  M.appear(tl, rateLabel, q.rating + 0.3, { dur: 0.4, y: 12 });
  // the target backs off it, in gold
  const tgt = ex(M.layer(root, gx(18), GY));
  const ts = M.svg("svg", { width: 44, height: 40, viewBox: "-22 0 44 40" }, tgt);
  Object.assign(ts.style, { position: "absolute", left: "-22px", top: "4px" });
  M.svg("path", { d: "M0 0 L-16 32 L16 32 Z", fill: GOLD }, ts);
  const tgtLabel = type(tgt, "target 15 t", -300, 84, 600, {
    size: 56,
    weight: 400,
    align: "center",
    color: GOLD,
  });
  hidden([tgt, tgtLabel]);
  tl.to(tgt, { opacity: 1 }, q.margin - 0.15, { dur: 0.2 });
  tl.to(tgt, { x: gx(15) }, q.margin, { dur: 0.6, ease: "in-out-cubic" });
  tl.to(tgtLabel, { opacity: 1 }, q.margin + 0.35, { dur: 0.35 });
  // the margin itself, between the two markers
  const span = ex(box(root, gx(15), GY - 5, gx(18) - gx(15), 10, { background: GOLD }));
  M.set(span, { opacity: 0, scaleX: 0, transformOrigin: "100% 50%" });
  tl.set(span, { opacity: 1 }, q.margin);
  tl.to(span, { scaleX: 1 }, q.margin, { dur: 0.6, ease: "in-out-cubic" });

  // the count the cut lines leave, large for now
  const bigCount = ex(M.layer(root, 0, 0));
  const bigNum = type(bigCount, "0", FX + FW - 440, 112, 446, {
    size: 148,
    weight: 300,
    align: "right",
    lineHeight: 1,
  });
  type(bigCount, "sections", FX + FW - 440, 296, 440, { size: 36, align: "right", color: MUTED });
  hidden(bigCount);
  tl.to(bigCount, { opacity: 1 }, q.cut, { dur: 0.3 });
  const revealed1 = cells1.map(
    (c) => q.cut + 0.95 * ((c.x + c.w / 2) / FW) + 0.05 * (c.row % 3) + 0.12,
  );
  revealed1.sort((a, b) => a - b);
  const countBy = (list, t) => {
    let lo = 0;
    let hi = list.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (list[mid] <= t) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  };

  // ============================================================== the panel
  const panel = M.layer(root, 0, 0);
  // what clears when the chart takes the frame, and what moves
  const upper = M.layer(panel, 0, 0);
  const cntL = M.layer(panel, 0, 0);
  const chartTop = M.layer(panel, 0, 0);
  root.panel = upper;
  hidden(panel);
  tl.to(panel, { opacity: 1 }, q.panel, { dur: 0.5 });

  // the field's header
  type(upper, "Topside  1,920 t", FX, 42, 500, { size: 36 });
  const cntInk = type(upper, "173", FX + FW - 400, 30, 240, {
    size: 52,
    weight: 300,
    align: "right",
    lineHeight: 1.1,
  });
  const cntGold = type(upper, "310", FX + FW - 400, 30, 240, {
    size: 52,
    weight: 400,
    align: "right",
    color: GOLD,
    lineHeight: 1.1,
  });
  const word1 = type(upper, "sections", FX + FW - 146, 42, 150, { size: 36 });
  const word2 = type(upper, "sections", FX + FW - 146, 42, 150, { size: 36 });
  const more = type(upper, "+79%", FX + FW - 560, 36, 180, {
    size: 44,
    weight: 400,
    align: "right",
    color: GOLD,
  });
  for (const el of [cntInk, cntGold, word1, word2]) el.setAttribute("data-layout-allow-overlap", "");
  hidden([cntGold, word2, more]);
  // the old count goes when the target changes; the new one is counted in
  tl.to([cntInk, word1], { opacity: 0 }, q.toggle + 0.1, { dur: 0.3 });
  tl.to([cntGold, word2], { opacity: 1 }, q.sections, { dur: 0.2 });
  M.appear(tl, more, q.more - 0.05, { dur: 0.4, y: 12 });

  // the berth's labels
  type(upper, "Deck allocation  320 m²", FX, HY1 + 14, 460, { size: 34 });
  type(upper, "mean load per call", FX + FW - 470, HY1 + 16, 320, {
    size: 30,
    color: MUTED,
    align: "right",
  });
  const loads = ["80 t", "108 t", "95 t"].map((s) =>
    hidden(type(upper, s, FX + FW - 140, HY1 + 2, 140, { size: 46, weight: 400, align: "right" })),
  );
  for (const el of loads) el.setAttribute("data-layout-allow-overlap", "");
  const loadTimes = [q.load - 0.15, run2.calls[0].d - 0.1, run2.calls[10].d - 0.1];
  const loadEnds = [q.reset, loadTimes[2], null];
  loads.forEach((el, i) => {
    M.appear(tl, el, loadTimes[i], { dur: 0.35, y: 10 });
    if (loadEnds[i] != null) tl.to(el, { opacity: 0 }, loadEnds[i], { dur: 0.2 });
  });
  // the load is the thing to look at when the first call has filled
  const loadMark = box(upper, FX + FW - 140, HY1 + 57, 140, 6, { background: GOLD });
  M.set(loadMark, { opacity: 0, scaleX: 0, transformOrigin: "100% 50%" });
  tl.set(loadMark, { opacity: 1 }, q.load);
  tl.to(loadMark, { scaleX: 1 }, q.load, { dur: 0.45, ease: "out-cubic" });
  tl.to(loadMark, { opacity: 0 }, q.play - 0.3, { dur: 0.3 });

  // the control strip
  kicker(upper, "Run", STEP_X, BY - 46, 300);
  kicker(upper, "Season", 410, BY - 46, 200);
  kicker(upper, "Target section mass", TOG_X, BY - 46, TOG_W + 20);
  const step = button(root, tl, STEP_X, ICONS.step);
  const play = button(root, tl, PLAY_X, ICONS.play);
  const reset = button(root, tl, RESET_X, ICONS.reset);
  const summer = type(upper, "Summer", 410, BY + 18, 200, { size: 44, weight: 300 });
  const winter = hidden(type(upper, "Winter", 410, BY + 18, 200, { size: 44, weight: 300 }));
  for (const el of [summer, winter]) el.setAttribute("data-layout-allow-overlap", "");
  const season = (t, toWinter) => {
    tl.to(toWinter ? summer : winter, { opacity: 0 }, t, { dur: 0.15 });
    tl.to(toWinter ? winter : summer, { opacity: 1 }, t, { dur: 0.15 });
  };
  season(seasonFlip1, true);
  season(q.reset, false);
  season(q.winter2, true);
  box(upper, TOG_X, BY, TOG_W, BH, { border: `2px solid ${MUTED}` });
  const sel = box(upper, TOG_X, BY, TOG_W / 2, BH, {
    border: `3px solid ${INK}`,
    background: HAIR,
  });
  type(upper, "15 t", TOG_X, BY + 22, TOG_W / 2, { size: 38, align: "center" });
  type(upper, "7 t · 11 t", TOG_X + TOG_W / 2, BY + 22, TOG_W / 2, { size: 38, align: "center" });
  tl.to(sel, { x: TOG_X + TOG_W / 2 }, q.toggle + 0.05, { dur: 0.3, ease: "in-out-cubic" });

  // the counters
  const colW = FW / 3;
  const counters = ["Lifts", "Calls", "Day"].map((s, i) => {
    const x = FX + i * colW;
    type(cntL, s, x, CNT_Y, colW, {
      size: 30,
      weight: 600,
      color: MUTED,
      align: "center",
      letterSpacing: "0.08em",
      textTransform: "uppercase",
    });
    const num = type(cntL, "0", x, CNT_Y + 34, colW, {
      size: 88,
      weight: 300,
      align: "center",
      lineHeight: 1,
    });
    const bar = box(cntL, x + colW / 2 - 90, CNT_Y + 128, 180, 7, { background: GOLD });
    M.set(bar, { opacity: 0, scaleX: 0, transformOrigin: "50% 50%" });
    return { num, bar };
  });
  const mark = (c, t0, t1) => {
    tl.set(c.bar, { opacity: 1 }, t0);
    tl.fromTo(c.bar, { scaleX: 0 }, { scaleX: 1 }, t0, {
      dur: 0.4,
      ease: "out-cubic",
      immediate: false,
    });
    if (t1 != null) tl.to(c.bar, { opacity: 0 }, t1, { dur: 0.25 });
  };
  mark(counters[0], q.landed, q.reset);
  mark(counters[1], q.calls, q.reset);
  mark(counters[2], q.days, q.reset);
  mark(counters[1], q.calls2, null);
  mark(counters[2], q.day2, null);

  // the chart's type
  kicker(chartTop, "Backloaded to shore", FX, PY - 74, 600);
  type(chartTop, "1,920 t", PX - 160, PY - 20, 146, { size: 34, align: "right" });
  type(panel, "0", PX - 160, PY + PH - 22, 146, { size: 34, align: "right", color: MUTED });
  type(panel, "day", PX, PY + PH + 14, PW * 0.6, { size: 32, align: "center", color: MUTED });
  const d182 = hidden(
    type(panel, "182", X(182) - 60, PY + PH + 12, 120, { size: 36, align: "center" }),
  );
  const d155 = hidden(
    type(panel, "155", X(155) - 60, PY + PH + 12, 120, { size: 36, align: "center" }),
  );
  M.appear(tl, d182, q.days, { dur: 0.35, y: 10 });
  M.appear(tl, d155, q.day2, { dur: 0.35, y: 10 });
  // the gap's own label, in the clear corner of the grown plot beside the band
  const sooner = hidden(
    type(panel, "27 days", X(155) - 524, PB - 196, 500, {
      size: 100,
      weight: 300,
      align: "right",
      color: GOLD,
      lineHeight: 1,
    }),
  );
  M.appear(tl, sooner, q.gap + 0.1, { dur: 0.45, y: 12 });
  // the second run over, the chart takes the frame: the field, the berth and
  // the controls clear, the counters go to the top and the plot grows up
  tl.to(upper, { opacity: 0 }, q.grow - 0.1, { dur: 0.4 });
  tl.to(cntL, { y: 44 - CNT_Y }, q.grow, { dur: 0.9, ease: "in-out-cubic" });
  tl.to(chartTop, { y: PYE - PY }, q.grow, { dur: 0.9, ease: "in-out-cubic" });

  // the two seasons' targets, over the part of the plan each will cut
  const plates = [
    ["Summer · 7 t", "8.9 workable hours per call", FY1 + (hA - 150) / 2, q.summer],
    ["Winter · 11 t", "4.6 workable hours per call", FY1 + hA + (FH - hA - 150) / 2, q.winter],
  ].map(([a, b, y, t]) => {
    const g = M.layer(upper, (DW_ - 540) / 2, y);
    box(g, 0, 0, 540, 150, { background: GROUND, border: `2.5px solid ${RULE}` });
    type(g, a, 0, 18, 540, { size: 52, weight: 300, align: "center" });
    const hrs = hidden(type(g, b, 0, 88, 540, { size: 34, align: "center", color: MUTED }));
    hidden(g);
    M.appear(tl, g, t + 0.35, { dur: 0.4, y: 12 });
    tl.to(hrs, { opacity: 1 }, q.hours, { dur: 0.4 });
    tl.to(g, { opacity: 0 }, q.line5 - 0.2, { dur: 0.35 });
    return g;
  });

  // ---- the numbers that tick
  const run1Total = { lifts: 173, calls: 23, day: 182 };
  const callsDone = (run, t) => run.calls.filter((c) => t >= c.d).length;
  tl.draw((t) => {
    bigNum.textContent = String(countBy(revealed1, t));
    cntGold.textContent = String(Math.round(310 * C.phase(t, q.sections, 1.0)));
    let v;
    if (t < q.reset) {
      v = [countBy(run1.landed, t), callsDone(run1, t), Math.round(run1.day(t))];
    } else if (t < q.reset + 0.5) {
      const p = 1 - C.phase(t, q.reset, 0.5, "out-cubic");
      v = [run1Total.lifts * p, run1Total.calls * p, run1Total.day * p].map(Math.round);
    } else {
      v = [countBy(run2.landed, t), callsDone(run2, t), Math.round(run2.day(t))];
    }
    counters.forEach((c, i) => (c.num.textContent = String(v[i])));
  });

  // ---- the pointer
  const cur = pointer(root, tl);
  const tog = { x: TOG_X + TOG_W * 0.75 + 30, y: BY + 48 };
  cur.enter(step.x, step.y, q.step - 0.65);
  cur.press(step.x, step.y, q.step);
  step.press(q.step);
  cur.move(play.x, play.y, q.play - 0.05);
  cur.press(play.x, play.y, q.play);
  play.press(q.play);
  play.hold(q.play, run1.end);
  cur.move(reset.x, reset.y, q.reset - 0.05, 0.45);
  cur.press(reset.x, reset.y, q.reset);
  reset.press(q.reset);
  cur.move(tog.x, tog.y, q.toggle - 0.05);
  cur.press(tog.x, tog.y, q.toggle);
  cur.move(play.x, play.y, q.play2 - 0.05, 0.7);
  cur.press(play.x, play.y, q.play2);
  play.press(q.play2);
  play.hold(q.play2, run2.end);
  cur.leave(run2.end + 0.2);

  return { root, extras, cv, plates };
}

const ensure = (ctx) => (world ??= build(ctx));

// the topside alone: its mass, its records, the crane's rating, the target
// and the cut lines. Its own type clears with the scene; the plan stays.
export function plan(ctx) {
  return ensure(ctx).extras;
}

// the panel assembles round the plan, and one call is stepped through
export function call(ctx) {
  ensure(ctx);
  return [];
}

// the rest of the campaign at the 15 t target, fast
export function run(ctx) {
  ensure(ctx);
  return [];
}

// reset, and the plan cut again to the two seasonal targets
export function recut(ctx) {
  ensure(ctx);
  return [];
}

// the second run over the ghost of the first, and the days between them
export function rerun(ctx) {
  ensure(ctx);
  return [];
}
