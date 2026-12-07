// The drawn scenes of "Same Terms, Read Aloud, Explained" (spec.json names them):
// one exploded view, carried across six scene beats. The agreement page with
// clause 9 assembled; the clause pulled apart along one axis into the paper's
// four legal elements; each element turned over to the 48 recorded formation
// meetings behind it; the page put back together; then who enforced it.
//
// Every count, share and label on screen is the paper's
// (slop-paper-a-microlender-s-plain-language-nbbvij): 214 words in one
// sentence, 71 words in six, under 100 words read verbatim, the four elements
// and their wording, 31, 6, 4 and 94 per cent of 48 meetings (1.35 of four),
// 100, 96, 98 and 100 per cent after (3.94), counsel's "identical
// obligations", 97.1% on time and +0.4 points (s.e. 0.6), peer covers 6.8 per
// 1,000 instalments +3.1 (+46%), officer holds 2.4 per group-cycle -0.9 (-38%).
// The word marks, the page's other clauses and which of the 48 marks fill are
// schematic. The scenes share one set of objects, built by the first.

import * as M from "./kit/motion/motion.js";
import * as C from "./kit/motion/canvas.js";

// ------------------------------------------------------------------ shared
const INK = "var(--video-text)";
const INK2 = "var(--video-text-2)";
const GOLD = "var(--video-accent)";
const BRONZE = "var(--video-accent-2)";
const RULE = "var(--rule)";
const MUTED = "var(--muted)";
const HAIR = "var(--hairline)";
const GROUND = "var(--video-ground)";

// a line (or block) of type at (x, y); align "right" or "center" about x
function txt(
  parent,
  s,
  {
    x = 0,
    y = 0,
    size = 34,
    weight = 400,
    color = INK,
    align = "left",
    width = null,
    spacing = null,
    upper = false,
    wrap = false,
    lh = 1.15,
    hidden = false,
  } = {},
) {
  const d = M.el("div", { class: "layer", text: s }, parent);
  // parts slide under and over one another through the whole piece
  d.setAttribute("data-layout-allow-occlusion", "");
  d.setAttribute("data-layout-allow-overlap", "");
  Object.assign(d.style, {
    fontSize: `${size}px`,
    fontWeight: String(weight),
    color,
    whiteSpace: wrap ? "pre-line" : "nowrap",
    lineHeight: String(lh),
    fontVariantNumeric: "tabular-nums",
    textAlign: align,
    width: width == null ? "max-content" : `${width}px`,
  });
  if (spacing) d.style.letterSpacing = spacing;
  if (upper) d.style.textTransform = "uppercase";
  const left = align === "right" ? x - width : align === "center" ? x - width / 2 : x;
  M.set(d, { x: left, y });
  if (hidden) M.set(d, { opacity: 0 });
  return d;
}

function box(parent, x, y, w, h, style = {}) {
  const d = M.layer(parent, x, y);
  d.setAttribute("data-layout-allow-occlusion", "");
  d.setAttribute("data-layout-allow-overlap", "");
  Object.assign(d.style, { width: `${w}px`, height: `${h}px`, boxSizing: "border-box", ...style });
  return d;
}

function svgIn(parent, w, h, x = 0, y = 0) {
  const d = M.layer(parent, x, y);
  const s = M.svg("svg", { width: w, height: h, viewBox: `0 0 ${w} ${h}` }, d);
  Object.assign(s.style, { display: "block", overflow: "visible" });
  return { d, s };
}

// who is speaking: their headshot, name and title
function chip(scene, img, b, x, y) {
  const c = M.layer(scene, x, y);
  const face = img(b.speaker);
  face.classList.add("headshot");
  Object.assign(face.style, {
    position: "absolute",
    left: "0px",
    top: "0px",
    width: "110px",
    height: "110px",
  });
  c.appendChild(face);
  txt(c, b.speakerName, { x: 136, y: 12, size: 38, weight: 500 });
  txt(c, b.speakerTitle, { x: 136, y: 62, size: 30, color: INK2 });
  M.set(c, { opacity: 0 });
  return c;
}

// a number that runs as a pure function of t
function runner(tl, el, value, fmt) {
  tl.draw((t) => {
    el.textContent = fmt(value(t));
  });
}
const eOut = M.ease("out-cubic");
const eIO = M.ease("in-out-cubic");
const ramp = (t, at, dur, e = eOut) => e(M.clamp((t - at) / dur, 0, 1));

// ---- the layout (portrait: 1080 wide, the scene area about 1620 tall) ----
const SX = 90; // the agreement page
const SY = 50;
const SW = 900;
const SH = 1210;
const BX = 130; // the clause's text block, within the page
const BY = 340;
const BW = 700;
const ROW = 32;
const BAR = 14;
const PAD = 30; // the slip of paper around the block once it leaves the page
const CX = 60; // an element card
const CW = 960;
const CH = 256;
const LEVEL = [400, 700, 1000, 1300];
const AXIS = 116;
const SLIP_TOP = 76;
const SLIP_BOTTOM = 357;
const RX = 440; // the right-hand column of the top band
const CTL_BAND_Y = 186;
const CTL_PAGE_Y = 1330;

const ELEMENTS = [
  {
    name: "Whole liability",
    text: "Each member is liable for the outstanding balance of every member’s loan, not only her share.",
    before: 31,
    after: 100,
    nBefore: 15,
    miss: [],
  },
  {
    name: "Survival",
    text: "That liability continues after a member leaves the group, for loans disbursed while she was a member.",
    before: 6,
    after: 96,
    nBefore: 3,
    miss: [46, 47],
  },
  {
    name: "Direct recovery",
    text: "The Lender may recover from any member without first pursuing the member in arrears.",
    before: 4,
    after: 98,
    nBefore: 2,
    miss: [45],
  },
  {
    name: "Disbursement bar",
    text: "No member receives a new loan while any member of the group is in arrears.",
    before: 94,
    after: 100,
    nBefore: 45,
    miss: [],
  },
];
const MEETINGS = 48;

// word marks: `sentences` is a list of word counts; each sentence starts a row,
// full rows are justified, a sentence's last row runs ragged
function setWords(sentences, seed) {
  const r = C.rng(seed);
  const bars = [];
  let y = 0;
  sentences.forEach((n, si) => {
    const widths = Array.from({ length: n }, () => {
      const u = r();
      const len =
        u < 0.42
          ? 2 + Math.floor(r() * 3)
          : u < 0.84
            ? 5 + Math.floor(r() * 4)
            : 9 + Math.floor(r() * 4);
      return 6 + len * 9;
    });
    let row = [];
    let used = 0;
    const flush = (justify) => {
      const gap = justify && row.length > 1 ? (BW - used) / (row.length - 1) : 14;
      let x = 0;
      for (const w of row) {
        bars.push({ x, y, w });
        x += w + gap;
      }
      y += ROW;
      row = [];
      used = 0;
    };
    for (const w of widths) {
      if (used + w + row.length * 14 > BW) flush(true);
      row.push(w);
      used += w;
    }
    flush(false);
    if (si < sentences.length - 1) y += 12;
  });
  return { bars, height: y - (ROW - BAR) };
}

// a speech mark, one per recorded meeting, in a 40 x 34 box
const BUBBLE =
  "M8 1 H32 A7 7 0 0 1 39 8 V18 A7 7 0 0 1 32 25 H18 L10 33 V25 H8 A7 7 0 0 1 1 18 V8 A7 7 0 0 1 8 1 Z";

let WORLD = null;

function world({ tl, scene, W, H }) {
  if (WORLD) return WORLD;
  const w = {};

  // ---- the page ----
  w.sheet = M.layer(scene, SX, SY);
  const paper = box(w.sheet, 0, 0, SW, SH);
  paper.classList.add("page");
  txt(w.sheet, "Group loan agreement", {
    x: 70,
    y: 44,
    size: 30,
    weight: 600,
    spacing: "0.1em",
    upper: true,
    color: BRONZE,
  });
  const cs = svgIn(w.sheet, SW, SH).s;
  M.svg("rect", { x: 70, y: 100, width: SW - 140, height: 2, fill: RULE }, cs);
  const greek = (parent, n, y, lines) => {
    txt(parent, String(n), { x: 70, y: y - 12, size: 32, color: MUTED });
    const g = svgIn(parent, SW, SH).s;
    for (let i = 0; i < lines; i++)
      M.svg(
        "rect",
        {
          x: BX,
          y: y + i * 28,
          width: i === lines - 1 ? BW * 0.58 : BW,
          height: 10,
          rx: 3,
          fill: HAIR,
        },
        g,
      );
  };
  greek(w.sheet, 8, 140, 3);
  txt(w.sheet, "9", { x: 70, y: 256, size: 40, weight: 500 });
  txt(w.sheet, "Liability", { x: BX, y: 256, size: 40, weight: 500 });
  w.underline = box(w.sheet, BX, 310, 168, 4, { background: GOLD });
  M.set(w.underline, { scaleX: 0 });

  const old = setWords([214], 9);
  const neu = setWords([9, 10, 13, 14, 13, 12], 71);
  w.oldH = old.height;
  w.newH = neu.height;
  w.chromeOld = M.layer(w.sheet, 0, 0);
  greek(w.chromeOld, 10, BY + old.height + 46, 2);
  w.chromeNew = M.layer(w.sheet, 0, 0);
  [10, 11, 12, 13].forEach((n, i) => greek(w.chromeNew, n, BY + neu.height + 60 + i * 122, 3));
  M.set(w.chromeNew, { opacity: 0 });
  M.set(w.sheet, { opacity: 0 });

  // ---- the axis the parts are strung on ----
  const ax = svgIn(scene, W, H).s;
  const seg = (y0, y1) => {
    const l = M.svg(
      "line",
      {
        x1: AXIS,
        y1: y0,
        x2: AXIS,
        y2: y1,
        stroke: RULE,
        "stroke-width": 2,
        "stroke-dasharray": "14 6 3 6",
      },
      ax,
    );
    M.set(l, { opacity: 0 });
    return l;
  };
  w.segs = [seg(150, LEVEL[0]), ...[0, 1, 2].map((k) => seg(LEVEL[k] + CH, LEVEL[k + 1]))];

  // where each part will sit, before it is pulled out
  w.ghosts = LEVEL.map((y, k) => {
    const g = box(scene, CX, y, CW, CH, { border: `2px dashed ${MUTED}` });
    txt(g, String(k + 1), {
      x: AXIS - CX,
      y: 32,
      size: 32,
      weight: 500,
      align: "center",
      width: 60,
      color: MUTED,
    });
    M.set(g, { opacity: 0 });
    return g;
  });

  // ---- the four elements, as cards: front as written, back as conveyed ----
  w.slipS = (SLIP_BOTTOM - SLIP_TOP) / (old.height + 2 * PAD);
  w.slipW = (BW + 2 * PAD) * w.slipS;
  w.cardS = w.slipW / CW;
  w.cards = [];
  for (let k = 3; k >= 0; k--) {
    const e = ELEMENTS[k];
    const outer = M.layer(scene, CX, SLIP_BOTTOM - CH * w.cardS);
    const face = box(outer, 0, 0, CW, CH, {
      border: `2px solid ${RULE}`,
      background: GROUND,
    });
    M.set(face, { transformOrigin: "50% 50%" });
    const cx = AXIS - CX;
    const badge = box(face, cx - 30, 22, 60, 60, {
      border: `2px solid ${RULE}`,
      borderRadius: "50%",
      background: GROUND,
    });
    const badgeOn = box(face, cx - 30, 22, 60, 60, { borderRadius: "50%", background: INK });
    M.set(badgeOn, { opacity: 0 });
    txt(face, String(k + 1), { x: cx, y: 32, size: 32, weight: 500, align: "center", width: 60 });
    const numOn = txt(face, String(k + 1), {
      x: cx,
      y: 32,
      size: 32,
      weight: 500,
      align: "center",
      width: 60,
      color: GROUND,
      hidden: true,
    });

    const front = M.layer(face, 0, 0);
    txt(front, e.name, { x: 106, y: 24, size: 46 });
    txt(front, e.text, {
      x: 106,
      y: 94,
      size: 34,
      color: INK2,
      wrap: true,
      width: 810,
      lh: 1.3,
    });

    const back = M.layer(face, 0, 0);
    txt(back, e.name, { x: 106, y: 30, size: 36, weight: 500 });
    const bs = svgIn(back, 560, 180, 106, 72).s;
    const outlines = [];
    const fills = [];
    for (let i = 0; i < MEETINGS; i++) {
      const tr = `translate(${(i % 12) * 46} ${Math.floor(i / 12) * 44})`;
      const o = M.svg(
        "path",
        { d: BUBBLE, transform: tr, fill: "none", stroke: RULE, "stroke-width": 1.6 },
        bs,
      );
      M.set(o, { opacity: 0 });
      outlines.push(o);
    }
    for (let i = 0; i < MEETINGS; i++) {
      const tr = `translate(${(i % 12) * 46} ${Math.floor(i / 12) * 44})`;
      const f = M.svg(
        "path",
        { d: BUBBLE, transform: tr, fill: GOLD, stroke: GOLD, "stroke-width": 1.6 },
        bs,
      );
      M.set(f, { opacity: 0 });
      fills.push(f);
    }
    const pct = txt(back, "0%", {
      x: CW - 30,
      y: 62,
      size: 92,
      weight: 300,
      align: "right",
      width: 260,
      lh: 1,
      hidden: true,
    });
    M.set(pct, { transformOrigin: "100% 50%" });
    const pctLabel = txt(back, "of meetings", {
      x: CW - 30,
      y: 176,
      size: 30,
      color: INK2,
      align: "right",
      width: 260,
      hidden: true,
    });
    const held = txt(back, "48 meetings", {
      x: CW - 30,
      y: 176,
      size: 30,
      color: INK2,
      align: "right",
      width: 260,
      hidden: true,
    });
    M.set(back, { opacity: 0 });

    const veil = box(face, 0, 0, CW, CH, { background: GROUND });
    M.set(veil, { opacity: 0 });
    const frame = box(face, 0, 0, CW, CH, { border: `6px solid ${GOLD}` });
    M.set(frame, { opacity: 0 });
    M.set(outer, { scale: w.cardS, opacity: 0 });
    w.cards[k] = {
      outer,
      face,
      badge,
      badgeOn,
      numOn,
      front,
      back,
      outlines,
      fills,
      pct,
      pctLabel,
      veil,
      frame,
      held,
      e,
    };
  }

  // ---- the clause's own words, as marks; a slip of paper once off the page ----
  w.block = M.layer(scene, SX + BX, SY + BY);
  w.slip = box(w.block, -PAD, -PAD, BW + 2 * PAD, old.height + 2 * PAD);
  w.slip.classList.add("page");
  M.set(w.slip, { opacity: 0 });
  w.slipNewScale = (neu.height + 2 * PAD) / (old.height + 2 * PAD);
  const ws = svgIn(w.block, BW, old.height).s;
  const marks = (set, fill, op) => {
    const g = M.svg("g", { opacity: op }, ws);
    return set.bars.map((b) => {
      const r = M.svg("rect", { x: b.x, y: b.y, width: b.w, height: BAR, rx: 3, fill }, g);
      M.set(r, { opacity: 0 });
      return r;
    });
  };
  w.oldBars = marks(old, INK, 0.62);
  w.newBars = marks(neu, INK, 0.62);
  w.readBars = marks(neu, GOLD, 1);
  w.bandX = CX + PAD * w.slipS;
  w.bandY = SLIP_TOP + PAD * w.slipS;

  // ---- the counts ----
  w.count = M.layer(scene, 60, 1296);
  w.countNum = txt(w.count, "0", { size: 130, weight: 300, lh: 1 });
  txt(w.count, "words, one sentence", { y: 140, size: 36, color: INK2 });
  M.set(w.count, { opacity: 0 });
  w.count71 = M.layer(scene, 60, 1296);
  txt(w.count71, "71", { size: 130, weight: 300, lh: 1 });
  txt(w.count71, "words, six sentences", { y: 140, size: 36, color: INK2 });
  M.set(w.count71, { opacity: 0 });
  w.bandOld = txt(scene, "214 words, one sentence", {
    x: 60,
    y: 26,
    size: 30,
    weight: 500,
    hidden: true,
  });
  w.bandNew = txt(scene, "71 words, six sentences", {
    x: 60,
    y: 26,
    size: 30,
    weight: 500,
    hidden: true,
  });

  // ---- the officer manual's reading rule ----
  w.ctl = M.layer(scene, RX, CTL_PAGE_Y);
  txt(w.ctl, "Officer manual", {
    size: 30,
    weight: 600,
    spacing: "0.1em",
    upper: true,
    color: BRONZE,
  });
  const rows = [56, 118];
  const cg = svgIn(w.ctl, 580, 180).s;
  w.pillInk = box(w.ctl, 0, rows[1], 580, 56, {
    border: `2px solid ${RULE}`,
    borderRadius: "28px",
  });
  w.pillGold = box(w.ctl, 0, rows[0], 580, 56, {
    border: `4px solid ${GOLD}`,
    borderRadius: "28px",
  });
  M.set([w.pillInk, w.pillGold], { opacity: 0 });
  rows.forEach((y) =>
    M.svg(
      "circle",
      { cx: 28, cy: y + 28, r: 11, fill: "none", stroke: RULE, "stroke-width": 2 },
      cg,
    ),
  );
  w.dotInk = M.svg("circle", { cx: 28, cy: rows[1] + 28, r: 6, fill: INK }, cg);
  w.dotGold = M.svg("circle", { cx: 28, cy: rows[0] + 28, r: 6, fill: GOLD }, cg);
  M.set([w.dotInk, w.dotGold], { opacity: 0 });
  txt(w.ctl, "Under 100 words: read verbatim", { x: 54, y: rows[0] + 10, size: 30 });
  txt(w.ctl, "Longer: explain", { x: 54, y: rows[1] + 10, size: 30 });
  M.set(w.ctl, { opacity: 0 });

  // ---- the composite: how many of the four elements a meeting conveyed ----
  w.num = txt(scene, "0.00", {
    x: RX,
    y: 26,
    size: 116,
    weight: 300,
    color: GOLD,
    lh: 1,
    hidden: true,
  });
  w.numBefore = txt(scene, "of four elements\nconveyed, before\nthe revision", {
    x: 752,
    y: 34,
    size: 30,
    wrap: true,
    width: 300,
    lh: 1.25,
    hidden: true,
  });
  w.numAfter = txt(scene, "of four elements\nconveyed, after\nthe revision", {
    x: 752,
    y: 34,
    size: 30,
    wrap: true,
    width: 300,
    lh: 1.25,
    hidden: true,
  });

  // the times the composite's parts arrive; set by the scenes that own them
  w.sumAt = null;
  w.afterAt = null;
  runner(
    tl,
    w.num,
    (t) => {
      if (w.sumAt == null) return 0;
      let v = 0;
      ELEMENTS.forEach((e, k) => {
        v += (e.before / 100) * ramp(t, w.sumAt[k], 0.35);
      });
      if (w.afterAt != null) v += (3.94 - 1.35) * ramp(t, w.afterAt, 1.5, eIO);
      return v;
    },
    (v) => v.toFixed(2),
  );
  w.pctAt = [null, null, null, null];
  w.pctAfterAt = null;
  w.cards.forEach((c, k) =>
    runner(
      tl,
      c.pct,
      (t) => {
        if (w.pctAt[k] == null) return 0;
        let v = c.e.before * ramp(t, w.pctAt[k], 0.7);
        if (w.pctAfterAt != null)
          v += (c.e.after - c.e.before) * ramp(t, w.pctAfterAt + k * 0.1, 1.1, eIO);
        return v;
      },
      (v) => `${Math.round(v)}%`,
    ),
  );

  WORLD = w;
  return w;
}

// ------------------------------------------------------------------ scenes

// Line 1: the agreement page, clause 9 assembled: 214 words in one sentence,
// and the manual's rule that decides how it reaches a borrower.
export function clause(ctx) {
  const { tl, t0, T, b } = ctx;
  const w = world(ctx);
  const L = b.line;
  M.appear(tl, w.sheet, t0 + 0.05, { dur: 0.6, y: 30 });
  tl.to(w.underline, { scaleX: 1 }, T.word(L, "that"), { dur: 0.5, ease: "out-cubic" });

  const a = T.word(L, "clause");
  const z = T.word(L, "words") - 0.1;
  const n = w.oldBars.length;
  w.oldBars.forEach((r, i) => tl.to(r, { opacity: 1 }, a + ((z - a) * i) / (n - 1), { dur: 0.12 }));
  M.appear(tl, w.count, a - 0.15, { dur: 0.4, y: 16 });
  runner(
    tl,
    w.countNum,
    (t) => n * M.clamp((t - a) / (z - a), 0, 1),
    (v) => String(Math.round(v)),
  );

  M.appear(tl, w.ctl, T.word(L, "Too"), { dur: 0.5, y: 16 });
  const sel = T.word(L, "explained");
  tl.to([w.pillInk, w.dotInk], { opacity: 1 }, sel, { dur: 0.3 });
  return [];
}

// Line 2: the page falls away, the clause goes to the top of the frame, and a
// cursor pulls its four elements out along one axis, each to its own level.
export function explode(ctx) {
  const { tl, t0, T, b, scene, img } = ctx;
  const w = world(ctx);
  const L = b.line;

  tl.to(w.sheet, { opacity: 0 }, t0, { dur: 0.45, ease: "in-cubic" });
  tl.to(w.count, { opacity: 0 }, t0, { dur: 0.3 });
  tl.to(w.slip, { opacity: 1 }, t0 + 0.1, { dur: 0.4 });
  const tUp = T.word(L, "that") - 0.15;
  tl.to(w.block, { x: w.bandX, y: w.bandY, scale: w.slipS }, tUp, {
    dur: 0.85,
    ease: "in-out-cubic",
  });
  // the rule leaves with the page and comes back beside the clause
  tl.to(w.ctl, { opacity: 0 }, t0, { dur: 0.3 });
  tl.set(w.ctl, { y: CTL_BAND_Y }, t0 + 0.35);
  tl.to(w.ctl, { opacity: 1 }, tUp + 0.6, { dur: 0.4 });
  tl.to(w.bandOld, { opacity: 1 }, tUp + 0.7, { dur: 0.4 });
  w.chipA = chip(scene, img, b, RX, 36);
  M.appear(tl, w.chipA, t0 + 0.55, { dur: 0.5, y: 12 });

  // four plates show under the slip on "four"
  const tFour = T.word(L, "four");
  const outers = w.cards.map((c) => c.outer);
  const y0 = SLIP_BOTTOM - CH * w.cardS;
  tl.set(outers, { opacity: 1 }, tFour - 0.05);
  tl.to(w.ghosts, { opacity: 1 }, tFour, { dur: 0.3, stagger: 0.1 });
  outers.forEach((o, k) =>
    tl.to(o, { y: y0 + 9 * (k + 1) }, tFour + k * 0.06, { dur: 0.35, ease: "out-back(1.4)" }),
  );

  // the cursor: in, press, pull the stack out to the first level, let go
  const cur = M.layer(scene, 0, 0);
  const cs = M.svg("svg", { width: 44, height: 62, viewBox: "0 0 44 62" }, cur);
  cs.style.display = "block";
  M.svg(
    "path",
    {
      d: "M2 2 L2 50 L14 39 L23 59 L32 55 L23 36 L40 36 Z",
      fill: INK,
      stroke: GROUND,
      "stroke-width": 3,
      "stroke-linejoin": "round",
    },
    cs,
  );
  const tPull = T.word(L, "Each") - 0.2;
  const grab = { x: CX + (CW / 2) * w.cardS, y: y0 + 9 + (CH / 2) * w.cardS + 18 };
  const drop = { x: CX + CW / 2, y: LEVEL[0] + CH / 2 + 18 };
  M.set(cur, { x: 860, y: 700, opacity: 0 });
  tl.to(cur, { opacity: 1 }, tFour - 0.75, { dur: 0.25 });
  tl.to(cur, { x: grab.x, y: grab.y }, tFour - 0.75, { dur: 0.85, ease: "in-out-cubic" });
  tl.to(cur, { scale: 0.86 }, tPull - 0.14, { dur: 0.12 });
  tl.to(cur, { x: drop.x, y: drop.y }, tPull, { dur: 0.65, ease: "in-out-cubic" });
  tl.to(outers, { x: CX, y: LEVEL[0], scale: 1 }, tPull, { dur: 0.65, ease: "in-out-cubic" });
  tl.to(cur, { scale: 1 }, tPull + 0.7, { dur: 0.12 });
  tl.to(cur, { x: drop.x + 220, y: drop.y + 260, opacity: 0 }, tPull + 1.0, {
    dur: 0.6,
    ease: "in-cubic",
  });
  tl.to(w.segs[0], { opacity: 1 }, tPull + 0.45, { dur: 0.3 });
  tl.set(w.ghosts[0], { opacity: 0 }, tPull + 0.6);

  // the rest slide out from under it, one level at a time
  [T.word(L, "She"), T.word(L, "lender") - 0.2, T.word(L, "And")].forEach((at, i) => {
    tl.to(outers.slice(i + 1), { y: LEVEL[i + 1] }, at - 0.1, { dur: 0.6, ease: "out-cubic" });
    tl.to(w.segs[i + 1], { opacity: 1 }, at + 0.3, { dur: 0.3 });
    tl.set(w.ghosts[i + 1], { opacity: 0 }, at + 0.45);
  });
  return [];
}

// Lines 3 and 4, the centrepiece: each element turns over to the 48 recorded
// meetings behind it; the meetings that conveyed it fill, and the four shares
// add to 1.35 of four, most of it the disbursement bar.
export function meetings(ctx) {
  const { tl, t0, T, b, scene, img } = ctx;
  const w = world(ctx);
  const L = b.line;

  tl.to(w.chipA, { opacity: 0 }, t0 - 0.3, { dur: 0.3 });
  w.chipB = chip(scene, img, b, RX, 36);
  M.appear(tl, w.chipB, t0 + 0.05, { dur: 0.5, y: 12 });

  // turn over
  const tFlip = T.word(L, "coded");
  w.cards.forEach((c, k) => {
    const at = tFlip + k * 0.14;
    tl.to(c.face, { scaleY: 0 }, at, { dur: 0.2, ease: "in-quad" });
    tl.set(c.front, { opacity: 0 }, at + 0.2);
    tl.set(c.back, { opacity: 1 }, at + 0.2);
    tl.to(c.face, { scaleY: 1 }, at + 0.2, { dur: 0.26, ease: "out-quad" });
  });
  // the 48 meetings
  const tMeet = T.word(L, "forty-eight");
  w.cards.forEach((c, k) =>
    c.outlines.forEach((o, i) =>
      tl.to(o, { opacity: 1 }, tMeet + k * 0.42 + (i % 12) * 0.035 + Math.floor(i / 12) * 0.08, {
        dur: 0.18,
      }),
    ),
  );
  w.cards.forEach((c, k) => tl.to(c.held, { opacity: 1 }, tMeet + k * 0.42 + 0.45, { dur: 0.3 }));

  // each element in turn: its badge on its name, its share on its number
  const named = [
    T.word(L, "whole") - 0.25,
    T.word(L, "Liability"),
    T.word(L, "Direct"),
    T.word(L, "bar") - 0.2,
  ];
  const said = [
    T.word(L, "thirty-one"),
    T.word(L, "six"),
    T.word(L, "four"),
    T.word(L, "ninety-four"),
  ];
  w.cards.forEach((c, k) => {
    tl.to([c.badgeOn, c.numOn], { opacity: 1 }, named[k], { dur: 0.3 });
    w.pctAt[k] = said[k];
    tl.to(c.held, { opacity: 0 }, said[k] - 0.2, { dur: 0.15 });
    tl.to([c.pct, c.pctLabel], { opacity: 1 }, said[k] - 0.05, { dur: 0.25 });
    const n = c.e.nBefore;
    const step = Math.min(0.04, 0.6 / n);
    for (let i = 0; i < n; i++)
      tl.to(c.fills[i], { opacity: 1 }, said[k] + i * step, { dur: 0.15 });
  });

  // the sum
  const S = L + 1;
  tl.to(w.chipB, { opacity: 0 }, T.start(S) - 0.45, { dur: 0.3 });
  const tOne = T.word(S, "one");
  M.appear(tl, w.num, tOne - 0.2, { dur: 0.35, y: 12 });
  w.sumAt = ELEMENTS.map((_, k) => tOne + 0.1 + k * 0.3);
  const target = { x: RX + 130, y: 92 };
  w.cards.forEach((c, k) => {
    const at = w.sumAt[k];
    tl.to(c.pct, { scale: 1.08 }, at - 0.3, { dur: 0.16, yoyo: true });
    const from = { x: CX + CW - 150, y: LEVEL[k] + 112 };
    const dot = box(scene, 0, 0, 26, 26, { borderRadius: "50%", background: GOLD });
    M.set(dot, { x: from.x - 13, y: from.y - 13, opacity: 0 });
    tl.set(dot, { opacity: 1 }, at - 0.3);
    tl.to(dot, { x: target.x - 13, y: target.y - 13 }, at - 0.3, { dur: 0.36, ease: "in-cubic" });
    tl.to(dot, { opacity: 0 }, at + 0.02, { dur: 0.12 });
  });
  M.appear(tl, w.numBefore, T.word(S, "of"), { dur: 0.4, y: 10 });

  // most of it is one element
  const tMost = T.word(S, "Most");
  tl.to(
    w.cards.slice(0, 3).map((c) => c.veil),
    { opacity: 0.66 },
    tMost,
    { dur: 0.5 },
  );
  tl.to(w.cards[3].frame, { opacity: 1 }, tMost + 0.1, { dur: 0.4 });
  return [];
}

// Line 5: the clause is rewritten in 71 words; under 100, the manual has it
// read verbatim; now nearly every meeting hears all four.
export function aloud(ctx) {
  const { tl, t0, T, b } = ctx;
  const w = world(ctx);
  const L = b.line;

  tl.to(
    w.cards.map((c) => c.veil),
    { opacity: 0 },
    t0 + 0.05,
    { dur: 0.4 },
  );
  tl.to(w.cards[3].frame, { opacity: 0 }, t0 + 0.05, { dur: 0.4 });

  // 214 marks clear, 71 set in six sentences
  const tRe = T.word(L, "rewrote");
  tl.to(w.oldBars, { opacity: 0 }, tRe, { dur: 0.12, stagger: 0.55 / w.oldBars.length });
  tl.to(w.slip, { scaleY: w.slipNewScale }, tRe + 0.45, { dur: 0.55, ease: "in-out-cubic" });
  const a = tRe + 0.75;
  const z = T.word(L, "plain");
  w.newBars.forEach((r, i) =>
    tl.to(r, { opacity: 1 }, a + ((z - a) * i) / (w.newBars.length - 1), { dur: 0.12 }),
  );
  const tN = T.word(L, "seventy-one");
  tl.to(w.bandOld, { opacity: 0 }, tN - 0.15, { dur: 0.2 });
  tl.to(w.bandNew, { opacity: 1 }, tN, { dur: 0.3 });

  // the rule flips
  const tRule = T.word(L, "hundred");
  tl.to(w.ctl, { scale: 1.04 }, T.word(L, "Under") - 0.05, { dur: 0.18, yoyo: true });
  tl.to([w.pillInk, w.dotInk], { opacity: 0 }, tRule, { dur: 0.3 });
  tl.to([w.pillGold, w.dotGold], { opacity: 1 }, tRule + 0.1, { dur: 0.35 });

  // read aloud: the words light in turn
  const r0 = T.word(L, "read");
  const r1 = T.word(L, "Now") - 0.35;
  w.readBars.forEach((r, i) => {
    const at = r0 + ((r1 - r0 - 0.3) * i) / (w.readBars.length - 1);
    tl.to(r, { opacity: 1 }, at, { dur: 0.1 });
    tl.to(r, { opacity: 0 }, at + 0.22, { dur: 0.2 });
  });

  // every element's meetings fill
  const tNow = T.word(L, "Now");
  tl.to(w.numBefore, { opacity: 0 }, tNow - 0.1, { dur: 0.2 });
  tl.to(w.numAfter, { opacity: 1 }, tNow + 0.1, { dur: 0.3 });
  w.pctAfterAt = tNow;
  w.afterAt = tNow + 0.1;
  w.cards.forEach((c, k) => {
    const todo = [];
    for (let i = c.e.nBefore; i < MEETINGS; i++) if (!c.e.miss.includes(i)) todo.push(i);
    todo.forEach((i, j) =>
      tl.to(c.fills[i], { opacity: 1 }, tNow + k * 0.1 + (1.0 * j) / Math.max(1, todo.length), {
        dur: 0.15,
      }),
    );
  });
  return [];
}

// Line 6: put back together. The elements slide back into the clause, the page
// returns whole, counsel finds identical obligations, the on-time rate holds.
export function same(ctx) {
  const { tl, t0, T, b, scene } = ctx;
  const w = world(ctx);
  const L = b.line;

  tl.to([w.num, w.numAfter, w.ctl], { opacity: 0 }, t0, { dur: 0.3 });

  const outers = w.cards.map((c) => c.outer);
  const c0 = T.word(L, "Put");
  [3, 2, 1].forEach((k, i) => {
    tl.to(outers.slice(k), { y: LEVEL[k - 1] }, c0 + i * 0.17, { dur: 0.2, ease: "in-out-quad" });
    tl.to(w.segs[k], { opacity: 0 }, c0 + i * 0.17, { dur: 0.12 });
  });
  const slipBottom = SLIP_TOP + (w.newH + 2 * PAD) * w.slipS;
  tl.to(outers, { y: slipBottom - CH * w.cardS, scale: w.cardS }, c0 + 0.54, {
    dur: 0.36,
    ease: "in-cubic",
  });
  tl.to(w.segs[0], { opacity: 0 }, c0 + 0.5, { dur: 0.15 });
  tl.set(outers, { opacity: 0 }, c0 + 0.92);

  // the clause back into its page
  const tR = c0 + 0.78;
  tl.to(w.bandNew, { opacity: 0 }, tR - 0.1, { dur: 0.2 });
  tl.set(w.chromeOld, { opacity: 0 }, tR);
  tl.set(w.chromeNew, { opacity: 1 }, tR);
  tl.to(w.block, { x: SX + BX, y: SY + BY, scale: 1 }, tR, { dur: 0.75, ease: "in-out-cubic" });
  tl.to(w.sheet, { opacity: 1 }, tR + 0.05, { dur: 0.55 });
  tl.to(w.slip, { opacity: 0 }, tR + 0.45, { dur: 0.3 });
  M.appear(tl, w.count71, tR + 0.7, { dur: 0.4, y: 16 });

  // counsel's opinion
  w.stamp = box(scene, SX + 448, SY + 212, 392, 108, {
    border: `4px solid ${GOLD}`,
    borderRadius: "10px",
    background: "transparent",
  });
  txt(w.stamp, "Counsel’s opinion:\nidentical obligations", {
    x: 192,
    y: 12,
    size: 32,
    weight: 500,
    color: BRONZE,
    wrap: true,
    align: "center",
    width: 384,
    lh: 1.25,
  });
  M.set(w.stamp, { rotation: -3, transformOrigin: "50% 50%", opacity: 0, scale: 1.25 });
  const tSt = T.word(L, "identical");
  tl.to(w.stamp, { opacity: 1, scale: 1 }, tSt, { dur: 0.22, ease: "out-cubic" });

  // on time, before and after
  w.ot = M.layer(scene, RX, 1296);
  txt(w.ot, "97.1%", { size: 104, weight: 300, lh: 1 });
  txt(w.ot, "of instalments\npaid on time", {
    x: 362,
    y: 14,
    size: 30,
    color: INK2,
    wrap: true,
    width: 260,
    lh: 1.25,
  });
  const os = svgIn(w.ot, 580, 60, 0, 136).s;
  const line = M.svg(
    "line",
    { x1: 14, y1: 24, x2: 566, y2: 24, stroke: GOLD, "stroke-width": 5 },
    os,
  );
  M.prepDraw([line]);
  M.svg("circle", { cx: 14, cy: 24, r: 12, fill: INK }, os);
  const after = M.svg("circle", { cx: 566, cy: 24, r: 12, fill: GOLD }, os);
  txt(w.ot, "before", { x: 0, y: 186, size: 30, color: INK2 });
  const afterLabel = txt(w.ot, "after: +0.4 points (s.e. 0.6)", {
    x: 580,
    y: 186,
    size: 30,
    align: "right",
    width: 460,
  });
  M.set([after, afterLabel, w.ot], { opacity: 0 });
  M.appear(tl, w.ot, T.word(L, "on-time"), { dur: 0.45, y: 16 });
  const tDid = T.word(L, "did");
  M.drawOn(tl, [line], tDid, 0.5, 0, "in-out-cubic");
  tl.to([after, afterLabel], { opacity: 1 }, tDid + 0.45, { dur: 0.3 });
  return [];
}

// Line 7: what moved was who enforced. The level on-time line goes to the top;
// under it, peer-covered instalments grow by 46% and officer holds shrink by 38%.
export function enforce(ctx) {
  const { tl, t0, T, b, scene, img } = ctx;
  const w = world(ctx);
  const L = b.line;

  tl.to([w.sheet, w.block, w.stamp, w.count71], { opacity: 0 }, t0, { dur: 0.4, ease: "in-cubic" });
  tl.to(w.ot, { y: 172 }, t0 + 0.1, { dur: 0.8, ease: "in-out-cubic" });
  const who = chip(scene, img, b, 60, 36);
  M.appear(tl, who, t0 + 0.55, { dur: 0.5, y: 12 });
  const kicker = txt(scene, "Who enforced", {
    x: 60,
    y: 204,
    size: 34,
    weight: 600,
    spacing: "0.1em",
    upper: true,
    color: BRONZE,
    hidden: true,
  });
  M.appear(tl, kicker, T.word(L, "who"), { dur: 0.4, y: 10 });
  const ruleLine = box(scene, 60, 424, 960, 2, { background: HAIR });
  M.set(ruleLine, { opacity: 0 });
  tl.to(ruleLine, { opacity: 1 }, t0 + 0.9, { dur: 0.3 });

  const els = [w.ot, who, kicker, ruleLine];
  const BAR_X = 200;
  const FULL = 700;
  const panel = ({ y, title, unit, before, change, after, delta, sign, tHead, tA, tB }) => {
    const head = txt(scene, title, { x: 60, y, size: 44, hidden: true });
    const sub = txt(scene, unit, { x: 60, y: y + 58, size: 30, color: INK2, hidden: true });
    const lb = txt(scene, "Before", { x: 60, y: y + 150, size: 32, hidden: true });
    const la = txt(scene, "After", { x: 60, y: y + 266, size: 32, hidden: true });
    const k = FULL / Math.max(before, after);
    const b0 = box(scene, BAR_X, y + 122, before * k, 96, { border: `3px solid ${RULE}` });
    const b1 = box(scene, BAR_X, y + 238, after * k, 96, { background: GOLD });
    M.set([b0, b1], { scaleX: 0, opacity: 0 });
    const v0 = txt(scene, String(before), {
      x: BAR_X + before * k + 18,
      y: y + 146,
      size: 40,
      hidden: true,
    });
    const v1 = txt(scene, change, {
      x: BAR_X + after * k + 18,
      y: y + 262,
      size: 40,
      weight: 500,
      hidden: true,
    });
    const big = txt(scene, `${sign}0%`, {
      x: BAR_X,
      y: y + 352,
      size: 150,
      weight: 300,
      color: GOLD,
      lh: 1,
      hidden: true,
    });
    M.appear(tl, [head, sub], tHead, { dur: 0.4, y: 12, stagger: 0.08 });
    tl.to(lb, { opacity: 1 }, tA + 0.2, { dur: 0.3 });
    tl.set(b0, { opacity: 1 }, tA + 0.2);
    tl.to(b0, { scaleX: 1 }, tA + 0.2, { dur: 0.55, ease: "out-cubic" });
    tl.to(v0, { opacity: 1 }, tA + 0.6, { dur: 0.3 });
    tl.to(la, { opacity: 1 }, tB - 0.25, { dur: 0.3 });
    tl.set(b1, { opacity: 1 }, tB - 0.2);
    tl.to(b1, { scaleX: 1 }, tB - 0.2, { dur: 0.8, ease: "out-cubic" });
    tl.to(v1, { opacity: 1 }, tB + 0.5, { dur: 0.3 });
    tl.to(big, { opacity: 1 }, tB, { dur: 0.3 });
    runner(
      tl,
      big,
      (t) => delta * ramp(t, tB, 0.9),
      (v) => `${sign}${Math.round(v)}%`,
    );
    els.push(head, sub, lb, la, b0, b1, v0, v1, big);
  };
  panel({
    y: 456,
    title: "Peer-covered instalments",
    unit: "per 1,000 instalments",
    before: 6.8,
    change: "+3.1",
    after: 6.8 + 3.1,
    delta: 46,
    sign: "+",
    tHead: T.word(L, "who"),
    tA: T.word(L, "Members"),
    tB: T.word(L, "forty-six"),
  });
  panel({
    y: 1026,
    title: "Officer holds",
    unit: "per group-cycle",
    before: 2.4,
    change: "−0.9",
    after: 2.4 - 0.9,
    delta: 38,
    sign: "−",
    tHead: T.word(L, "who") + 0.3,
    tA: T.word(L, "officers"),
    tB: T.word(L, "thirty-eight"),
  });
  return els;
}
