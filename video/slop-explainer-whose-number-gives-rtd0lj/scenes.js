// The scenes of "Whose Number Gives Way, Explained": the poster played as a
// scroll-driven article being read. One sheet holds a pinned graphic, a column
// of step cards that scroll past under it, a progress rail and a cursor; the
// seven scene beats are its seven steps, and each adds its card and its change
// to the pinned graphic. The first scene builds the sheet and the last returns
// it, so the engine clears it once, at the end.
//
// Every number and label is the poster's. The sixteen shares are its chart's
// bars (measured from the PDF's vector chart: 62/12/12/14, 55/13/13/19,
// 38/12/19/31, 17/7/30/46), and the cards carry its headings and phrases. The
// unit marks are drawn to its counts, not transcribed from the log: 312 dots,
// 58, 91, 104 and 59 by phase, each phase split in whole dots that round to
// its shares, and 42 of the 59 pre-freeze dots for its 71%.

import * as M from "./kit/motion/motion.js";
import * as C from "./kit/motion/canvas.js";

const INK = "var(--video-text)";
const TEXT2 = "var(--video-text-2)";
const GOLD = "var(--video-accent)";
const GOLD2 = "var(--video-accent-2)";
const GROUND = "var(--video-ground)";
const MUTED = "var(--muted)";
const HAIR = "var(--hairline)";
const RULE = "var(--rule)";

const PHASES = [
  { name: "Concept", n: 58, share: [62, 12, 12, 14], count: [36, 7, 7, 8] },
  { name: "Preliminary", n: 91, share: [55, 13, 13, 19], count: [50, 12, 12, 17] },
  { name: "Detailed", n: 104, share: [38, 12, 19, 31], count: [40, 12, 20, 32] },
  { name: "Pre-freeze", n: 59, share: [17, 7, 30, 46], count: [10, 4, 18, 27] },
];
const OUTCOMES = ["CFD revised", "Both revised", "Carried as a band", "Tunnel data corrected"];
const STEPS = 7;

// ---------------------------------------------------------------- geometry
const PX = 60; // the pinned panel, in sheet px
const PY = 140;
const PW = 960;
const PH = 850;
const BLEED = 20; // the canvas runs this far past the panel
const CARD_Y = 1030;
const CARD_GAP = 36;
const CARD_TOP = 26;

// the log as a grid: 24 x 13 = 312
const GRID = { cols: 24, pitch: 38, r: 13, x: 43, y: 197 };
const SEED = { col: 12, row: 6 }; // the one disagreement the pair closes into
const gridXY = (slot) => ({
  x: GRID.x + (slot % GRID.cols) * GRID.pitch,
  y: GRID.y + Math.floor(slot / GRID.cols) * GRID.pitch,
});
const HOME = gridXY(SEED.row * GRID.cols + SEED.col);
const APART = 220; // each mark this far from the midpoint
const STEM = 280;
const HEAD = 30;

// the four phase bands of dots
const BAND = { pitch: 30, r: 11, rows: 4, x: 55, top: 67, step: 182 };
const bandXY = (p, j) => ({
  x: BAND.x + Math.floor(j / BAND.rows) * BAND.pitch,
  y: p * BAND.step + BAND.top + (j % BAND.rows) * BAND.pitch,
});

// the filtered view: one row per outcome, on a share axis
const PCT = 12.4; // px per percentage point
const ROW = { top: 185, step: 158, bar: 56, h: 62 };
const rowY = (k) => ROW.top + k * ROW.step;
const rowXY = (p, o, idx) => ({
  x: ((100 * PCT) / PHASES[p].n) * (idx + 0.5),
  y: rowY(o) + ROW.bar + ROW.h / 2,
});

// the pre-freeze entries as one block: 10 x 6
const BLOCK = { cols: 10, pitch: 72, r: 26, x: 156, y: 226 };
const blockXY = (j) => ({
  x: BLOCK.x + (j % BLOCK.cols) * BLOCK.pitch,
  y: BLOCK.y + Math.floor(j / BLOCK.cols) * BLOCK.pitch,
});

// the phase slider
const SLIDER = { x: 70, y: 86, step: 820 / 3 };
const detentX = (i) => SLIDER.x + i * SLIDER.step;

// ----------------------------------------------------------------- helpers
const tokens = (S) => {
  const cs = getComputedStyle(S.root);
  const v = (k) => cs.getPropertyValue(k).trim();
  return { ink: v("--video-text"), gold: v("--video-accent"), ground: v("--video-ground") };
};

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
  const d = M.el("div", { class: "layer", text: s }, parent);
  Object.assign(d.style, {
    width: `${w}px`,
    fontSize: `${size}px`,
    fontWeight: weight,
    textAlign: align,
    color,
    lineHeight: 1.2,
    fontVariantNumeric: "tabular-nums",
    ...rest,
  });
  M.set(d, { x, y });
  return d;
};

const kickerStyle = {
  size: 30,
  weight: 600,
  color: GOLD2,
  letterSpacing: "0.07em",
  textTransform: "uppercase",
};

// a scalar that eases from value to value at given times: a pure function of t
function track(v0) {
  const keys = [];
  let sorted = true;
  return {
    to(v, t, dur = 0.4, ease = "out-cubic") {
      keys.push({ v, t, dur, e: M.ease(ease) });
      sorted = false;
      return this;
    },
    at(t) {
      if (!sorted) {
        keys.sort((a, b) => a.t - b.t);
        sorted = true;
      }
      let v = v0;
      for (const k of keys) {
        if (t <= k.t) break;
        const p = k.dur > 0 ? Math.min(1, (t - k.t) / k.dur) : 1;
        v += (k.v - v) * k.e(p);
      }
      return v;
    },
  };
}

// ------------------------------------------------------------------- dots
// A dot's keys ease its position, radius and alpha, and cross-fade its look.
const NUM = ["x", "y", "r", "a"];
function key(d, t, dur, props, ease = "in-out-cubic") {
  d.keys.push({ t, dur, e: M.ease(ease), ...props });
  d.sorted = false;
}
function dotAt(d, t) {
  if (!d.sorted) {
    d.keys.sort((a, b) => a.t - b.t);
    d.sorted = true;
  }
  const s = { x: d.x, y: d.y, r: 0, a: 1, look: "neutral", from: null, mix: 1 };
  for (const k of d.keys) {
    if (t <= k.t) break;
    const p = k.dur > 0 ? Math.min(1, (t - k.t) / k.dur) : 1;
    const e = k.e(p);
    for (const n of NUM) if (k[n] != null) s[n] += (k[n] - s[n]) * e;
    if (k.look && k.look !== s.look) {
      if (p >= 1) {
        s.look = k.look;
        s.from = null;
      } else {
        s.from = s.look;
        s.look = k.look;
        s.mix = e;
      }
    }
  }
  return s;
}

const disc = (ctx, x, y, r, a0 = 0, a1 = 2 * Math.PI) => {
  ctx.beginPath();
  ctx.arc(x, y, r, a0, a1);
  ctx.fill();
};
const ring = (ctx, x, y, r) => {
  const lw = Math.max(2.2, r * 0.22);
  ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.arc(x, y, r - lw / 2, 0, 2 * Math.PI);
  ctx.stroke();
};
// ink: the simulation gave way. gold: the tunnel did. split: both. a ring:
// neither, carried as a band.
const LOOKS = {
  neutral(ctx, K, d, x, y, r, a) {
    ctx.globalAlpha = a * 0.4;
    ctx.fillStyle = K.ink;
    disc(ctx, x, y, r);
  },
  ring(ctx, K, d, x, y, r, a) {
    ctx.globalAlpha = a * 0.55;
    ctx.strokeStyle = K.ink;
    ring(ctx, x, y, r);
  },
  ink(ctx, K, d, x, y, r, a) {
    ctx.globalAlpha = a;
    ctx.fillStyle = K.ink;
    disc(ctx, x, y, r);
  },
  coded(ctx, K, d, x, y, r, a) {
    ctx.globalAlpha = a;
    if (d.o === 0) {
      ctx.fillStyle = K.ink;
      disc(ctx, x, y, r);
    } else if (d.o === 3) {
      ctx.fillStyle = K.gold;
      disc(ctx, x, y, r);
    } else if (d.o === 1) {
      ctx.fillStyle = K.ink;
      disc(ctx, x, y, r, Math.PI, 2 * Math.PI);
      ctx.fillStyle = K.gold;
      disc(ctx, x, y, r, 0, Math.PI);
    } else {
      ctx.strokeStyle = K.ink;
      ring(ctx, x, y, r);
    }
  },
};
function paintDot(ctx, K, d, s) {
  if (s.a < 0.004 || s.r < 0.3) return;
  if (s.from) {
    LOOKS[s.from](ctx, K, d, s.x, s.y, s.r, s.a * (1 - s.mix));
    LOOKS[s.look](ctx, K, d, s.x, s.y, s.r, s.a * s.mix);
  } else LOOKS[s.look](ctx, K, d, s.x, s.y, s.r, s.a);
}

// a small DOM swatch in a dot's coded look, for the legend and the tooltips
function swatch(parent, o, size = 30) {
  const d = M.el("div", {}, parent);
  Object.assign(d.style, {
    width: `${size}px`,
    height: `${size}px`,
    borderRadius: "50%",
    flex: "none",
    boxSizing: "border-box",
    overflow: "hidden",
  });
  if (o === 0) d.style.background = INK;
  else if (o === 3) d.style.background = GOLD;
  else if (o === 2) d.style.border = `${Math.round(size * 0.13)}px solid ${INK}`;
  else {
    for (const c of [INK, GOLD]) {
      const h = M.el("div", {}, d);
      Object.assign(h.style, { width: "100%", height: "50%", background: c });
    }
  }
  return d;
}


// A tooltip that says what an outcome is: the tunnel's mark and the
// simulation's, as the opening drew them, then what was done about the gap
// (the tunnel's mark moved across it, or a band left standing over it), over
// the poster's own phrase.
function outcomeTip(A, tl, y, phrase, kind) {
  const tip = box(A.panel, 430, y, 530, 286, { background: GROUND, border: `3px solid ${INK}` });
  const g = M.svg("svg", { width: 530, height: 150, viewBox: "0 0 530 150" }, tip);
  Object.assign(g.style, { position: "absolute", left: "0", top: "14px", overflow: "visible" });
  const ln = (parent, x1, y1, x2, y2) => {
    const p = M.svg(
      "path",
      { d: `M${x1} ${y1} L${x2} ${y2}`, fill: "none", "stroke-width": 3 },
      parent,
    );
    p.style.stroke = RULE;
    return p;
  };
  ln(g, 60, 132, 470, 132);
  const ghost = M.svg(
    "circle",
    { cx: 160, cy: 50, r: 18.5, fill: "none", "stroke-width": 3, "stroke-dasharray": "6 6" },
    g,
  );
  ghost.style.stroke = MUTED;
  M.set(ghost, { opacity: 0 });
  const mark = (x, col) => {
    const m = M.svg("g", {}, g);
    ln(m, x, 68, x, 132);
    M.svg("circle", { cx: x, cy: 50, r: 20 }, m).style.fill = col;
    return m;
  };
  mark(370, INK);
  const tunnel = mark(160, GOLD);
  const span = M.svg(
    "rect",
    { x: 132, y: 22, width: 266, height: 56, fill: "none", "stroke-width": 5 },
    g,
  );
  span.style.stroke = INK;
  M.set(span, { opacity: 0, scaleX: 0.2, transformOrigin: "50% 50%" });
  const words = M.el("div", { text: phrase }, tip);
  Object.assign(words.style, {
    position: "absolute",
    left: "30px",
    right: "30px",
    top: "176px",
    fontSize: "36px",
    lineHeight: 1.22,
    textWrap: "balance",
  });
  M.set(tip, { opacity: 0, transformOrigin: "0 100%" });
  return {
    show: (t) => M.appear(tl, tip, t, { dur: 0.25, y: 0, scale: 0.96 }),
    hide: (t) => M.vanish(tl, tip, t, { dur: 0.25 }),
    act(t) {
      if (kind === "band") {
        tl.to(span, { opacity: 1, scaleX: 1 }, t, { dur: 0.5, ease: "out-cubic" });
      } else {
        tl.to(tunnel, { x: 166 }, t, { dur: 0.6, ease: "in-out-cubic" });
        tl.to(ghost, { opacity: 1 }, t + 0.15, { dur: 0.3 });
      }
    },
  };
}

// ---------------------------------------------------------------- the sheet
let X = null;

function article({ tl, S, T, W, H, scene, t0 }) {
  if (X) return X;
  const K = tokens(S);
  const sheet = M.layer(scene, 0, 0);
  Object.assign(sheet.style, { width: `${W}px`, height: `${H}px`, background: GROUND });
  // the page scrolls up over the hero, as an article's body follows its lead image
  M.set(sheet, { y: H, opacity: 0 });
  tl.set(sheet, { opacity: 1 }, t0 - 0.8);
  tl.to(sheet, { y: 0 }, t0 - 0.75, { dur: 0.95, ease: "in-out-cubic" });

  // the header and the progress rail
  type(sheet, "Whose Number Gives Way", PX, 40, 560, kickerStyle);
  type(sheet, "School of Settled Matters", W - PX - 460, 40, 460, {
    size: 30,
    align: "right",
    color: MUTED,
  });
  box(sheet, PX, 106, PW, 4, { background: HAIR });
  const fill = box(sheet, PX, 106, PW, 4, { background: GOLD });
  M.set(fill, { scaleX: 1 / STEPS, transformOrigin: "0 50%" });
  const pips = Array.from({ length: STEPS }, (_, k) => {
    const x = PX + (PW * (k + 1)) / STEPS;
    box(sheet, x - 8, 100, 16, 16, {
      borderRadius: "50%",
      background: GROUND,
      border: `3px solid ${HAIR}`,
    });
    const on = box(sheet, x - 8, 100, 16, 16, { borderRadius: "50%", background: GOLD });
    M.set(on, { opacity: k === 0 ? 1 : 0 });
    return on;
  });

  // the pinned graphic: a canvas for the marks, a panel of type over it
  const paint = []; // (ctx, t, K) layers under the dots
  const dom = []; // (t) for type the canvas' numbers drive
  const dots = [];
  C.canvas(
    tl,
    sheet,
    (ctx, t) => {
      ctx.translate(BLEED, BLEED);
      for (const fn of paint) fn(ctx, t, K);
      for (const d of dots) paintDot(ctx, K, d, dotAt(d, t));
      ctx.globalAlpha = 1;
    },
    { x: PX - BLEED, y: PY - BLEED, w: PW + 2 * BLEED, h: PH + 2 * BLEED },
  );
  tl.draw((t) => {
    for (const fn of dom) fn(t);
  });
  const panel = M.layer(sheet, PX, PY);
  box(sheet, PX, CARD_Y - 18, PW, 2, { background: HAIR });

  // the 312 entries: phase and outcome by count, grid slots shuffled so the
  // sort into phases is a real one
  const r = C.rng(312);
  const slots = Array.from({ length: 312 }, (_, i) => i);
  for (let i = slots.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [slots[i], slots[j]] = [slots[j], slots[i]];
  }
  PHASES.forEach((ph, p) => {
    let j = 0;
    ph.count.forEach((c, o) => {
      for (let idx = 0; idx < c; idx++, j++) {
        const slot = slots[dots.length];
        dots.push({ p, o, idx, j, slot, ...gridXY(slot), keys: [], sorted: true });
      }
    });
  });

  // the step cards, on a strip that scrolls in a clipped column
  const column = box(sheet, PX, CARD_Y, PW, H - CARD_Y - 8, { overflow: "hidden" });
  const strip = M.layer(column, 0, CARD_TOP);
  const cards = [];
  const tops = [];
  const scrolled = [0];
  const card = ({ kicker, title, sub, who, face }) => {
    const k = cards.length;
    const top = k ? tops[k - 1] + cards[k - 1].offsetHeight + CARD_GAP : 0;
    tops.push(top);
    const el = M.layer(strip, 0, top);
    el.setAttribute("data-layout-allow-occlusion", "");
    el.setAttribute("data-layout-allow-overflow", "");
    Object.assign(el.style, {
      width: `${PW}px`,
      boxSizing: "border-box",
      padding: "28px 40px 34px 40px",
      background: GROUND,
      border: `2px solid ${HAIR}`,
      borderLeft: `8px solid ${GOLD}`,
    });
    const kk = M.el("div", { text: kicker }, el);
    Object.assign(kk.style, {
      fontSize: "30px",
      fontWeight: 600,
      letterSpacing: "0.07em",
      textTransform: "uppercase",
      color: GOLD2,
    });
    const tt = M.el("div", { text: title }, el);
    Object.assign(tt.style, {
      marginTop: "12px",
      fontSize: "58px",
      fontWeight: 300,
      lineHeight: 1.12,
      textWrap: "balance",
    });
    if (sub) {
      const ss = M.el("div", { text: sub }, el);
      Object.assign(ss.style, {
        marginTop: "14px",
        fontSize: "36px",
        lineHeight: 1.25,
        color: TEXT2,
        textWrap: "balance",
      });
    }
    if (who) {
      const by = M.el("div", {}, el);
      Object.assign(by.style, {
        marginTop: "24px",
        display: "flex",
        gap: "22px",
        alignItems: "center",
      });
      face.classList.add("headshot");
      Object.assign(face.style, { width: "88px", height: "88px", flex: "none" });
      by.appendChild(face);
      const txt = M.el("div", {}, by);
      const nm = M.el("div", { text: who.name }, txt);
      Object.assign(nm.style, { fontSize: "34px", fontWeight: 500, lineHeight: 1.2 });
      const ti = M.el("div", { text: who.title }, txt);
      Object.assign(ti.style, { fontSize: "30px", lineHeight: 1.25, color: TEXT2 });
    }
    // the next two cards wait, dimmed, under the one being read
    if (k > 2) {
      M.set(el, { opacity: 0 });
      tl.to(el, { opacity: 0.35 }, scrolled[k - 2], { dur: 0.4 });
    } else if (k > 0) M.set(el, { opacity: 0.35 });
    cards.push(el);
    return k;
  };

  // the cursor, with the two chevrons that show a scroll
  const cur = M.layer(sheet, 870, CARD_Y + 300);
  const cs = M.svg("svg", { width: 56, height: 70, viewBox: "-3 -3 46 58" }, cur);
  Object.assign(cs.style, { position: "absolute", left: "-3px", top: "-3px", overflow: "visible" });
  const arrow = M.svg(
    "path",
    {
      d: "M0 0 L0 44 L11 34 L19 52 L27 48 L19 31 L33 31 Z",
      "stroke-width": 2.6,
      "stroke-linejoin": "round",
    },
    cs,
  );
  arrow.style.fill = GROUND;
  arrow.style.stroke = INK;
  const chev = M.layer(cur, 40, 30);
  const chs = M.svg("svg", { width: 36, height: 44, viewBox: "0 0 36 44" }, chev);
  for (const y of [6, 22]) {
    const p = M.svg(
      "path",
      {
        d: `M6 ${y} L18 ${y + 12} L30 ${y}`,
        fill: "none",
        "stroke-width": 4,
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
      },
      chs,
    );
    p.style.stroke = GOLD2;
  }
  M.set(chev, { opacity: 0 });
  M.set(cur, { transformOrigin: "0 0" });
  const pointer = {
    // arrive at (x, y), sheet px, at time t
    go(x, y, t, dur = 0.8, ease = "in-out-cubic") {
      tl.to(cur, { x, y }, t - dur, { dur, ease });
    },
    press(x, y, t) {
      const rg = box(sheet, x - 34, y - 34, 68, 68, {
        borderRadius: "50%",
        border: `3px solid ${INK}`,
      });
      M.set(rg, { opacity: 0, scale: 0.3, transformOrigin: "50% 50%" });
      tl.to(rg, { opacity: 0.8, scale: 0.5 }, t, { dur: 0.05 });
      tl.to(rg, { opacity: 0, scale: 1.3 }, t + 0.05, { dur: 0.5, ease: "out-cubic" });
      tl.to(cur, { scale: 0.86 }, t - 0.05, { dur: 0.08 });
    },
    release(t) {
      tl.to(cur, { scale: 1 }, t, { dur: 0.15 });
    },
  };

  // scroll the column to card k: the strip moves, the rail fills, the chevrons blip
  const scroll = (k, t) => {
    scrolled[k] = t;
    tl.to(strip, { y: CARD_TOP - tops[k] }, t, { dur: 0.9, ease: "in-out-cubic" });
    if (k > 0) tl.to(cards[k - 1], { opacity: 0 }, t + 0.55, { dur: 0.3 });
    tl.to(cards[k], { opacity: 1 }, t + 0.3, { dur: 0.5 });
    tl.to(fill, { scaleX: (k + 1) / STEPS }, t, { dur: 0.9, ease: "in-out-cubic" });
    tl.to(pips[k], { opacity: 1 }, t + 0.7, { dur: 0.25 });
    tl.to(chev, { opacity: 1 }, t - 0.05, { dur: 0.15 });
    tl.fromTo(chev, { y: 22 }, { y: 40 }, t - 0.05, {
      dur: 0.85,
      ease: "out-quad",
      immediate: false,
    });
    tl.to(chev, { opacity: 0 }, t + 0.6, { dur: 0.25 });
  };

  // ---- the filtered view's state: which phase is selected, and so the shares
  const sel = []; // { t, i }, in time order
  const EASE = M.ease("out-cubic");
  const shareAt = (t) => {
    const v = [...PHASES[0].share];
    for (const s of sel) {
      if (t <= s.t) break;
      const e = EASE(Math.min(1, (t - s.t) / 0.45));
      PHASES[s.i].share.forEach((x, k) => {
        v[k] += (x - v[k]) * e;
      });
    }
    return v;
  };

  const phaseAt = (t) => {
    let i = 0;
    for (const s of sel) if (t > s.t) i = s.i;
    return i;
  };

  X = {
    K,
    phaseAt,
    sheet,
    panel,
    paint,
    dom,
    dots,
    card,
    scroll,
    pointer,
    sel,
    shareAt,
    bars: track(0), // the bars' alpha
    barH: track(16), // and height: they grow out of a row of dots
    rowsText: track(0), // the row labels
    nums: track(0), // the shares at the bars' ends
    ticks: track(0), // the concept shares, kept as ticks
    dim: OUTCOMES.map(() => track(1)), // each row's emphasis
  };
  return X;
}

// ------------------------------------------------------------------ scenes

// line 0, from "Doctrine": one disagreement, and the question
export function question(ctx) {
  const { tl, T } = ctx;
  const A = article(ctx);
  const { panel } = A;
  A.card({
    kicker: "The question",
    title: "Which side does a working aerodynamics group actually revise?",
  });

  const xT = track(HOME.x - APART); // the tunnel's mark
  const xC = track(HOME.x + APART); // the simulation's
  const stem = track(STEM);
  const head = track(HEAD);
  const plain = track(0); // 1: the pair has become one uncoded dot
  const alive = track(1);

  const tA = T.word(0, "group's");
  const tB = tA + 1.4;
  const tCol = T.start(1) + 0.15;
  xC.to(HOME.x - APART, tA, 0.5, "in-out-cubic").to(
    HOME.x + APART,
    tA + 0.85,
    0.45,
    "in-out-cubic",
  );
  xT.to(HOME.x + APART, tB, 0.5, "in-out-cubic").to(
    HOME.x - APART,
    tB + 0.85,
    0.45,
    "in-out-cubic",
  );
  xT.to(HOME.x, tCol, 0.55, "in-out-cubic");
  xC.to(HOME.x, tCol, 0.55, "in-out-cubic");
  stem.to(0, tCol, 0.5, "in-cubic");
  head.to(GRID.r, tCol, 0.55, "in-out-cubic");
  plain.to(1, tCol + 0.1, 0.45, "linear");
  alive.to(0, tCol + 0.55, 0);

  A.paint.push((c, t, K) => {
    const a = alive.at(t);
    if (a <= 0) return;
    const y = HOME.y;
    const st = stem.at(t);
    const r = head.at(t);
    const pl = plain.at(t);
    const marks = [
      { x: xT.at(t), home: HOME.x - APART, col: K.gold },
      { x: xC.at(t), home: HOME.x + APART, col: K.ink },
    ];
    marks.sort((p, q) => Math.abs(p.x - p.home) - Math.abs(q.x - q.home));
    // the scale both numbers sit on
    c.globalAlpha = (1 - pl) * 0.85;
    c.strokeStyle = K.ink;
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(HOME.x - APART - 170, y + STEM);
    c.lineTo(HOME.x + APART + 170, y + STEM);
    c.stroke();
    // the gap between them
    const [l, rgt] = [Math.min(marks[0].x, marks[1].x), Math.max(marks[0].x, marks[1].x)];
    if (rgt - l > 2 * r + 12) {
      c.globalAlpha = (1 - pl) * 0.5;
      c.setLineDash([10, 10]);
      c.beginPath();
      c.moveTo(l + r + 8, y);
      c.lineTo(rgt - r - 8, y);
      c.stroke();
      c.setLineDash([]);
    }
    for (const m of marks) {
      // where a mark that has moved started from
      const away = Math.min(1, Math.abs(m.x - m.home) / 60) * (1 - pl);
      if (away > 0.01) {
        c.globalAlpha = away * 0.45;
        c.strokeStyle = K.ink;
        c.lineWidth = 3;
        c.setLineDash([7, 7]);
        c.beginPath();
        c.arc(m.home, y, r - 1.5, 0, 2 * Math.PI);
        c.stroke();
        c.setLineDash([]);
      }
    }
    for (const m of marks) {
      if (st > 1) {
        c.globalAlpha = 0.85 * (1 - pl);
        c.strokeStyle = K.ink;
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(m.x, y + r);
        c.lineTo(m.x, y + st);
        c.stroke();
      }
      c.globalAlpha = 1 - pl;
      c.fillStyle = m.col;
      disc(c, m.x, y, r);
      c.globalAlpha = pl * 0.4;
      c.fillStyle = K.ink;
      disc(c, m.x, y, r);
    }
    c.globalAlpha = 1;
  });

  const lw = 360;
  const names = [
    type(panel, "Wind tunnel", HOME.x - APART - lw / 2, HOME.y - 126, lw, {
      size: 50,
      align: "center",
    }),
    type(panel, "CFD", HOME.x + APART - lw / 2, HOME.y - 126, lw, { size: 50, align: "center" }),
  ];
  const tag = type(panel, "the referent", HOME.x - APART - lw / 2, HOME.y - 178, lw, {
    ...kickerStyle,
    size: 34,
    align: "center",
  });
  M.set(tag, { opacity: 0 });
  M.appear(tl, tag, T.word(0, "reference") - 0.1, { dur: 0.5, y: 12 });
  M.vanish(tl, [...names, tag], tCol - 0.1, { dur: 0.35 });
  return [];
}

// line 1: the log, 312 entries
export function log(ctx) {
  const { tl, T } = ctx;
  const A = article(ctx);
  const k = A.card({
    kicker: "Materials",
    title: "312 logged disagreements",
    sub: "9 programmes, six years",
  });
  A.scroll(k, T.start(1) - 0.15);

  const seedSlot = SEED.row * GRID.cols + SEED.col;
  const tSeed = T.start(1) + 0.7; // the pair has closed into it
  const a = tSeed + 0.2;
  const z = T.word(1, "entries") + 0.15;
  // the grid grows out from the seed
  const order = A.dots
    .map((d) => ({
      d,
      far: Math.hypot(d.x - HOME.x, d.y - HOME.y) + 60 * M.hash(d.slot + 5),
    }))
    .sort((p, q) => p.far - q.far);
  order.forEach(({ d }, n) => {
    if (d.slot === seedSlot) key(d, tSeed, 0, { r: GRID.r });
    else key(d, a + (z - a) * (n / order.length) ** 0.8, 0.3, { r: GRID.r }, "out-cubic");
  });
  return [];
}

// line 2: sorted into four phases, then coded for the side revised
export function phases(ctx) {
  const { b, tl, T, A: assets, img } = ctx;
  const A = article(ctx);
  const { panel } = A;
  const id = b.speaker.headshot;
  const k = A.card({
    kicker: "Materials",
    title: "Four phases",
    sub: "from concept to the last three months before design freeze",
    who: assets.people[id],
    face: img(b.speaker),
  });
  A.scroll(k, T.start(2) - 0.15);

  const tSort = T.word(2, "sorted");
  for (const d of A.dots) {
    key(d, tSort + 0.5 * M.hash(d.slot + 31), 0.95, { ...bandXY(d.p, d.j), r: BAND.r });
  }
  A.bandLabels = PHASES.map((ph, p) => {
    const el = type(panel, "", 40, p * BAND.step, 700, { size: 36 });
    el.append(`${ph.name} `);
    const n = M.el("span", { text: `(n = ${ph.n})` }, el);
    n.style.color = MUTED;
    M.set(el, { opacity: 0 });
    M.appear(tl, el, tSort + 0.75 + p * 0.12, { dur: 0.5, y: 10 });
    return el;
  });

  // the coding sweeps down the bands and along each one
  const tCode = T.word(2, "coded");
  for (const d of A.dots) {
    const col = Math.floor(d.j / BAND.rows);
    key(d, tCode + d.p * 0.14 + col * 0.022, 0.3, { look: "coded" }, "linear");
  }
  // the legend, laid out as the poster's is
  const at = T.word(2, "side") - 0.25;
  A.legend = [0, 2, 1, 3].map((o, n) => {
    const el = M.layer(panel, 40 + (n % 2) * 440, 752 + Math.floor(n / 2) * 52);
    Object.assign(el.style, { display: "flex", gap: "16px", alignItems: "center", width: "430px" });
    swatch(el, o, 30);
    const lab = M.el("div", { text: OUTCOMES[o] }, el);
    Object.assign(lab.style, { fontSize: "34px", lineHeight: 1.2, whiteSpace: "nowrap" });
    M.set(el, { opacity: 0 });
    M.appear(tl, el, at + n * 0.12, { dur: 0.45, y: 10 });
    return el;
  });
  return [];
}

// line 3: hover the concept band's ink run for its share
export function early(ctx) {
  const { tl, T } = ctx;
  const A = article(ctx);
  const { panel, pointer } = A;
  const k = A.card({
    kicker: "Findings",
    title: "Early, the simulation gives way.",
    sub: "mesh, turbulence model, transition location",
  });
  A.scroll(k, T.start(3) - 0.15);

  // the other phases step back, then the rest of the concept band
  const t1 = T.word(3, "concept") - 0.1;
  for (const d of A.dots) if (d.p > 0) key(d, t1, 0.45, { a: 0.28 }, "out-cubic");
  tl.to(A.bandLabels.slice(1), { opacity: 0.35 }, t1, { dur: 0.45 });
  const tHover = T.word(3, "sixty-two") - 0.3;
  const tInk = T.word(3, "simulation") - 0.05;
  for (const d of A.dots) {
    if (d.p !== 0) continue;
    if (d.o > 0) key(d, tInk, 0.4, { a: 0.28 }, "out-cubic");
    else {
      const at = tInk + Math.floor(d.j / BAND.rows) * 0.07;
      key(d, at, 0.18, { r: BAND.r + 3.5 }, "out-cubic");
      key(d, at + 0.18, 0.3, { r: BAND.r }, "in-out-cubic");
    }
  }

  // the cursor comes up from the cards to the run
  const hx = PX + BAND.x + 4.6 * BAND.pitch;
  const hy = PY + BAND.top + 2.1 * BAND.pitch;
  pointer.go(hx, hy, tHover, 1.0);

  // the tooltip stands in the clear right of the band, above the next one's dots
  const tip = box(panel, 520, -6, 410, 240, {
    background: GROUND,
    border: `3px solid ${INK}`,
    padding: "18px 26px",
  });
  const l1 = M.el("div", {}, tip);
  l1.append("Concept ");
  M.el("span", { text: "(n = 58)" }, l1).style.color = MUTED;
  Object.assign(l1.style, { fontSize: "34px", lineHeight: 1.2 });
  const l2 = M.el("div", {}, tip);
  Object.assign(l2.style, {
    display: "flex",
    alignItems: "center",
    gap: "14px",
    marginTop: "8px",
    fontSize: "38px",
    lineHeight: 1.2,
    whiteSpace: "nowrap",
  });
  swatch(l2, 0, 30);
  M.el("div", { text: "CFD revised" }, l2);
  const big = M.el("div", { text: "62%" }, tip);
  Object.assign(big.style, {
    marginTop: "4px",
    fontSize: "100px",
    fontWeight: 300,
    lineHeight: 1,
    fontVariantNumeric: "tabular-nums",
  });
  M.set(tip, { opacity: 0, transformOrigin: "0 50%" });
  M.appear(tl, tip, tHover + 0.12, { dur: 0.25, y: 0, scale: 0.96 });
  A.tip = tip;
  return [];
}

// line 4, the centrepiece: filter by phase, and drag the filter toward freeze
export function filter(ctx) {
  const { tl, T } = ctx;
  const A = article(ctx);
  const { panel, pointer, sel } = A;
  const k = A.card({
    kicker: "Findings",
    title: "Late, the tunnel does.",
  });
  A.scroll(k, T.start(4) - 0.15);
  M.vanish(tl, A.tip, T.start(4) - 0.2, { dur: 0.25 });

  // ---- the slider arrives and the other phases leave
  const tF = T.word(4, "filter") - 0.2;
  M.vanish(tl, [...A.bandLabels, ...A.legend], tF - 0.15, { dur: 0.3 });
  for (const d of A.dots) {
    if (d.p > 0) key(d, tF, 0.35, { a: 0 }, "out-cubic");
    else {
      key(d, tF + 0.05 + 0.25 * M.hash(d.slot + 77), 0.85, {
        ...rowXY(0, d.o, d.idx),
        r: 8,
        a: 1,
      });
    }
  }

  const head = type(panel, "Share of discrepancies (%)", 0, 0, 600, kickerStyle);
  const track_ = box(panel, SLIDER.x, SLIDER.y - 2, 820, 4, { background: RULE });
  const stops = PHASES.map((_, i) =>
    box(panel, detentX(i) - 10, SLIDER.y - 10, 20, 20, {
      borderRadius: "50%",
      background: GROUND,
      border: `4px solid ${INK}`,
    }),
  );
  const names = PHASES.map((ph, i) => {
    const off = type(panel, ph.name, detentX(i) - 140, SLIDER.y + 22, 280, {
      size: 34,
      align: "center",
      color: MUTED,
    });
    const on = type(panel, ph.name, detentX(i) - 140, SLIDER.y + 22, 280, {
      size: 34,
      align: "center",
      weight: 600,
    });
    return { off, on };
  });
  const chosen = PHASES.map((ph) => {
    const el = type(panel, "", 500, -8, 460, { size: 40, weight: 500, align: "right" });
    el.append(`${ph.name} `);
    M.el("span", { text: `(n = ${ph.n})` }, el).style.color = MUTED;
    return el;
  });
  const thumb = box(panel, detentX(0) - 24, SLIDER.y - 24, 48, 48, {
    borderRadius: "50%",
    background: GROUND,
    border: `5px solid ${INK}`,
  });
  const held = box(thumb, -5, -5, 48, 48, { borderRadius: "50%", background: GOLD });
  M.set(held, { opacity: 0 });
  const slider = [head, track_, ...stops, ...names.map((n) => n.off), thumb];
  M.set(slider, { opacity: 0 });
  M.appear(tl, slider, tF + 0.5, { dur: 0.5, y: -14, stagger: 0.02 });
  M.set([...names.map((n) => n.on), ...chosen], { opacity: 0 });
  for (const el of [...names.flatMap((n) => [n.on, n.off]), ...chosen]) {
    el.setAttribute("data-layout-allow-overlap", "");
  }
  tl.to([names[0].on, chosen[0]], { opacity: 1 }, tF + 0.75, { dur: 0.4 });
  tl.to(names[0].off, { opacity: 0 }, tF + 1.0, { dur: 0.2 });

  // select phase i at t: the shares follow, and the labels swap
  let now = 0;
  A.select = (i, t) => {
    if (i === now) return;
    sel.push({ t, i });
    tl.set([names[now].on, chosen[now]], { opacity: 0 }, t);
    tl.set(names[now].off, { opacity: 1 }, t);
    tl.set([names[i].on, chosen[i]], { opacity: 1 }, t);
    tl.set(names[i].off, { opacity: 0 }, t);
    now = i;
  };
  A.thumb = thumb;
  A.held = held;

  // ---- the rows: labels, then the dots close up into bars with their shares
  const labels = OUTCOMES.map((s, o) => type(panel, s, 0, rowY(o), 700, { size: 36 }));
  const nums = OUTCOMES.map((_, o) => {
    const el = type(panel, "", 0, rowY(o) + ROW.bar - 12, 220, { size: 72, weight: 300 });
    M.set(el, { transformOrigin: "0 50%" });
    return el;
  });
  for (const el of [...labels, ...nums]) el.style.opacity = 0;
  // a share's width in its type, for what has to clear it
  const measure = (str) => {
    const m = type(panel, str, 0, 0, 0, { size: 72, weight: 300, whiteSpace: "nowrap" });
    m.style.width = "auto";
    const w = m.offsetWidth;
    m.remove();
    return w;
  };
  const NW = { 1: measure("7%"), 2: measure("46%") };
  const numW = (v) => NW[String(Math.round(v)).length] ?? NW[2];
  A.rowsText.to(1, tF + 0.6, 0.45);
  // the dots close up into bars as the next sentence starts
  const tMelt = Math.max(tF + 1.3, T.word(4, "At") - 0.15);
  A.bars.to(1, tMelt, 0.35);
  A.barH.to(ROW.h, tMelt, 0.45);
  A.nums.to(1, tMelt + 0.25, 0.35);
  for (const d of A.dots) if (d.p === 0) key(d, tMelt + 0.1, 0.3, { a: 0 }, "out-cubic");
  A.dom.push((t) => {
    const v = A.shareAt(t);
    const shown = PHASES[A.phaseAt(t)].share;
    const ta = A.rowsText.at(t);
    const na = A.nums.at(t);
    OUTCOMES.forEach((_, o) => {
      const dm = A.dim[o].at(t);
      labels[o].style.opacity = ta * dm;
      nums[o].style.opacity = na * dm;
      nums[o].textContent = `${shown[o]}%`;
      nums[o].style.setProperty("--astromotion-x", `${v[o] * PCT + 16}px`);
    });
  });

  // the share axis: a baseline and two gridlines
  const gy = rowY(0) - 8;
  const gh = rowY(3) + ROW.bar + ROW.h + 14 - gy;
  const axis = [
    box(panel, -3, gy, 3, gh, { background: RULE }),
    box(panel, 25 * PCT - 1, gy, 2, gh, { background: HAIR }),
    box(panel, 50 * PCT - 1, gy, 2, gh, { background: HAIR }),
    type(panel, "0%", 0, gy + gh + 4, 100, { size: 30, color: MUTED }),
    type(panel, "25%", 25 * PCT - 60, gy + gh + 4, 120, {
      size: 30,
      color: MUTED,
      align: "center",
    }),
    type(panel, "50%", 50 * PCT - 60, gy + gh + 4, 120, {
      size: 30,
      color: MUTED,
      align: "center",
    }),
  ];
  M.set(axis, { opacity: 0 });
  tl.to(axis, { opacity: 1 }, tMelt, { dur: 0.4 });
  A.axis = axis;

  A.paint.push((c, t, K) => {
    const a = A.bars.at(t);
    if (a < 0.004) return;
    const v = A.shareAt(t);
    const h = A.barH.at(t);
    const tk = A.ticks.at(t);
    OUTCOMES.forEach((_, o) => {
      const dm = A.dim[o].at(t);
      const y = rowY(o) + ROW.bar + (ROW.h - h) / 2;
      const w = v[o] * PCT;
      c.globalAlpha = a * dm;
      if (o === 0 || o === 3) {
        c.fillStyle = o === 0 ? K.ink : K.gold;
        c.fillRect(0, y, w, h);
      } else if (o === 1) {
        c.fillStyle = K.ink;
        c.fillRect(0, y, w, h / 2);
        c.fillStyle = K.gold;
        c.fillRect(0, y + h / 2, w, h / 2);
      } else {
        c.strokeStyle = K.ink;
        c.lineWidth = 5;
        c.strokeRect(2.5, y + 2.5, Math.max(0, w - 5), h - 5);
      }
      // where the share stood at concept: a notch above the bar, a line
      // through it or out to it where that clears the share's own type
      const x0 = PHASES[0].share[o] * PCT;
      const moved = tk * Math.min(1, Math.abs(x0 - w) / 12);
      if (moved > 0.004) {
        const clear = w + 16 + numW(PHASES[A.phaseAt(t)].share[o]) + 14;
        c.globalAlpha = a * dm * moved;
        c.fillStyle = K.ink;
        c.beginPath();
        c.moveTo(x0 - 9, y - 15);
        c.lineTo(x0 + 9, y - 15);
        c.lineTo(x0, y - 3);
        c.closePath();
        c.fill();
        c.strokeStyle = K.ink;
        c.lineWidth = 3;
        if (x0 < w) {
          c.strokeStyle = o === 0 ? K.ground : K.ink;
          c.beginPath();
          c.moveTo(x0, y);
          c.lineTo(x0, y + h);
          c.stroke();
        } else if (x0 > clear + 20) {
          c.beginPath();
          c.moveTo(x0, y);
          c.lineTo(x0, y + h);
          c.stroke();
          c.globalAlpha = a * dm * moved * 0.5;
          c.setLineDash([8, 8]);
          c.beginPath();
          c.moveTo(clear, y + h / 2);
          c.lineTo(x0, y + h / 2);
          c.stroke();
          c.setLineDash([]);
        }
      }
    });
    c.globalAlpha = 1;
  });

  // ---- "At concept ... fourteen per cent": the tunnel's row
  const tAt = Math.max(tMelt + 0.6, T.word(4, "tunnel") - 0.15);
  [0, 1, 2].forEach((o) => A.dim[o].to(0.34, tAt, 0.5));
  const tx = (i) => PX + detentX(i) + 6;
  const ty = PY + SLIDER.y + 8;
  const tPress = T.word(4, "Move");
  const tTip = T.word(4, "tunnel") + 0.25;
  pointer.go(PX + 8 * PCT, PY + rowY(3) + ROW.bar + ROW.h / 2 + 6, tTip, 0.9);
  const tip = outcomeTip(
    A,
    tl,
    rowY(3) - 300,
    "wall-interference and blockage corrections re-run",
    "tunnel",
  );
  tip.show(tTip + 0.12);
  tip.act(T.word(4, "corrected"));
  tip.hide(tPress - 1.25);
  const tFourteen = T.word(4, "fourteen");
  tl.to(nums[3], { scale: 1.22 }, tFourteen - 0.05, { dur: 0.22, ease: "out-cubic" });
  tl.to(nums[3], { scale: 1 }, tFourteen + 0.3, { dur: 0.35, ease: "in-out-cubic" });

  // ---- "Move toward freeze": press the thumb and drag it to Pre-freeze
  pointer.go(tx(0), ty, tPress - 0.2, 0.95);
  pointer.press(tx(0), ty, tPress);
  tl.to(held, { opacity: 1 }, tPress, { dur: 0.1 });
  A.dim[0].to(1, tPress, 0.4);
  [1, 2].forEach((o) => A.dim[o].to(0.5, tPress, 0.4));
  const d0 = tPress + 0.2;
  const d1 = T.word(4, "forty-six") + 0.25;
  const dragE = "in-out-quad";
  const span = detentX(3) - detentX(0);
  tl.to(thumb, { x: `+=${span}` }, d0, { dur: d1 - d0, ease: dragE });
  pointer.go(tx(3), ty, d1, d1 - d0, dragE);
  // the phase changes as the thumb passes halfway to each stop
  const e = M.ease(dragE);
  [0.5, 1.5, 2.5].forEach((u, n) => {
    let lo = 0;
    let hi = 1;
    for (let it = 0; it < 30; it++) {
      const mid = (lo + hi) / 2;
      if (3 * e(mid) < u) lo = mid;
      else hi = mid;
    }
    A.select(n + 1, d0 + (d1 - d0) * lo);
  });
  A.ticks.to(1, sel[0].t, 0.3);
  tl.to(held, { opacity: 0 }, d1 + 0.3, { dur: 0.15 });
  pointer.release(d1 + 0.3);

  // the poster's phrase beside the share it reaches
  const up = type(panel, "up from 14%", 46 * PCT + 16 + NW[2] + 22, rowY(3) + ROW.bar + 12, 260, {
    size: 34,
    weight: 600,
    color: GOLD2,
  });
  M.set(up, { opacity: 0 });
  M.appear(tl, up, T.word(4, "forty-six") + 1.0, { dur: 0.45, y: 0 });
  A.up = up;
  A.numW = NW;
  return [];
}

// line 5: the third outcome, carried as a band
export function band(ctx) {
  const { tl, T } = ctx;
  const A = article(ctx);
  const { panel, pointer } = A;
  const k = A.card({ kicker: "Findings", title: "Unsettled is a third outcome." });
  A.scroll(k, T.start(5) - 0.15);

  const t0 = T.start(5) + 0.2;
  M.vanish(tl, A.up, t0, { dur: 0.3 });
  [0, 1, 3].forEach((o) => A.dim[o].to(0.34, t0, 0.5));
  A.dim[2].to(1, t0, 0.5);

  // hover the band's bar: what the outcome is
  const bx = PX + 15 * PCT;
  const by = PY + rowY(2) + ROW.bar + ROW.h / 2 + 4;
  const tHover = T.word(5, "Both") + 0.2;
  pointer.go(bx, by, tHover, 0.9);
  const tip = outcomeTip(A, tl, 196, "the minutes record a width, not a verdict", "band");
  tip.show(tHover + 0.12);
  tip.act(T.word(5, "band"));
  tip.hide(T.word(5, "twelve") - 0.75);

  // click Concept, then Pre-freeze: the band's share, early and late
  const tx = (i) => PX + detentX(i) + 6;
  const ty = PY + SLIDER.y + 8;
  const jump = (i, t, travel) => {
    pointer.go(tx(i), ty, t - 0.08, travel);
    pointer.press(tx(i), ty, t);
    pointer.release(t + 0.15);
    tl.to(A.thumb, { x: detentX(i) - 24 }, t, { dur: 0.35, ease: "out-cubic" });
    A.select(i, t + 0.05);
  };
  const tEarly = T.word(5, "twelve") - 0.1;
  jump(0, tEarly, 0.6);
  const tLate = T.word(5, "thirty") - 0.1;
  jump(3, tLate, Math.min(1.1, tLate - tEarly - 0.5));

  const from = type(panel, "from 12%", 30 * PCT + 16 + A.numW[2] + 22, rowY(2) + ROW.bar + 12, 260, {
    size: 34,
    weight: 600,
    color: GOLD2,
  });
  M.set(from, { opacity: 0 });
  M.appear(tl, from, tLate + 0.65, { dur: 0.45, y: 0 });
  A.from = from;
  return [];
}

// line 6: the pre-freeze entries, by the reason they record
export function reasons(ctx) {
  const { b, tl, T, H, A: assets, img } = ctx;
  const A = article(ctx);
  const { panel, pointer } = A;
  const id = b.speaker.headshot;
  const k = A.card({
    kicker: "Findings",
    title: "Reasons thin out.",
    who: assets.people[id],
    face: img(b.speaker),
  });
  // what the article goes on to, below the last step
  A.card({ kicker: "Discussion", title: "Neither instrument wins on evidence alone." });
  A.scroll(k, T.start(6) - 0.15);
  pointer.go(940, H - 90, T.start(6) + 0.9, 1.0);

  // the bars open back into the 59 pre-freeze dots, which gather as one block
  const tM = T.word(6, "log") + 0.05;
  M.vanish(tl, [A.from, ...A.axis], tM - 0.1, { dur: 0.3 });
  A.rowsText.to(0, tM - 0.1, 0.3);
  A.nums.to(0, tM - 0.1, 0.3);
  A.ticks.to(0, tM - 0.1, 0.3);
  A.dim.forEach((d) => d.to(1, tM - 0.1, 0.3));
  A.barH.to(16, tM, 0.35, "in-out-cubic");
  A.bars.to(0, tM + 0.1, 0.3);
  const mine = A.dots.filter((d) => d.p === 3);
  for (const d of mine) {
    key(d, tM - 0.2, 0, { ...rowXY(3, d.o, d.idx), r: 8, look: "coded" });
    key(d, tM, 0.3, { a: 1 }, "out-cubic");
    key(d, tM + 0.4 + 0.3 * M.hash(d.slot + 9), 0.9, { ...blockXY(d.j), r: BLOCK.r, look: "ring" });
  }

  // 71% of them record only a correction method
  const tFill = T.word(6, "seventy-one");
  const marked = Math.round(0.71 * mine.length); // 42 of 59
  for (const d of mine) {
    if (d.j < marked) key(d, tFill + (d.j / marked) * 0.8, 0.22, { look: "ink" }, "linear");
  }
  const by = BLOCK.y + 5 * BLOCK.pitch + BLOCK.r;
  const pct = type(panel, "71%", 120, by + 26, 300, {
    size: 124,
    weight: 300,
    color: GOLD,
    lineHeight: 1,
  });
  const what = type(panel, "cite only a correction method", 420, by + 40, 520, {
    size: 44,
    lineHeight: 1.15,
    textWrap: "balance",
  });
  const none = type(panel, "none names what the tunnel got wrong", 120, by + 178, 840, {
    size: 38,
    color: TEXT2,
  });
  M.set([pct, what, none], { opacity: 0 });
  M.appear(tl, pct, tFill, { dur: 0.45, y: 14 });
  M.appear(tl, what, tFill + 0.35, { dur: 0.45, y: 10 });
  M.appear(tl, none, T.word(6, "Not") - 0.05, { dur: 0.5, y: 10 });
  return [A.sheet];
}
