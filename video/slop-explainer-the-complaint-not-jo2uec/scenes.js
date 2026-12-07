// The Complaint Not Made, explained: Slop University's Strategic Plan
// 2026-2031 drawn as one roadmap that builds from the first line to the last.
//
// unsaid       Ekwueme's chip; the foreword's two records as two ledgers, one
//              filling in ink, the other's rows dashed and empty
// reasons      Ogunbanjo's chip; the empty rows become the three reasons the
//              interviews found (Strategic context, "What our community told us")
// vision       the reasons settle down the frame; the vision sets at the top
//              clause by clause, a lintel draws under it, the years tick in
// pillars      each pillar arrives as a track to 2031 where its reason stood
// initiatives  the eight initiatives slot into their pillars
// phases       Mobilise, Deliver and Renew bracket the years; the twelve
//              indicators advance along their tracks to their target years
// double       the centrepiece: the first track opens into a gauge on the same
//              years, the 2026 baseline and the target twice it from 2029,
//              held to 2031; it folds back into the track as its milestone
// apart        the other indicators; 95% and 80% sweep to their years in gold
// whole        the whole plan on one screen, the doubling in gold
//
// Every word on screen is the plan's: its vision, pillar and initiative
// names, phases (Roadmap) and the indicators each pillar states, each at its
// target year. The doubling is drawn as stated (a 2026 baseline, twice it by
// 2029, sustained through 2031); the path between is the target's, not data.
// The ledgers' rows are illustrative: the plan counts no interviews.
//
// The roadmap persists from `vision` to `whole`: each scene schedules its own
// changes to it, and `whole` clears it as the first author is named.

import * as M from "./kit/motion/motion.js";
import { text } from "./kit/beats.js";

// ---- the plan ----
const PILLARS = [
  {
    name: "Voice Within Easy Reach",
    inits: ["The Two-Minute Concern", "Asked Before Leaving"],
    kpis: [
      { year: 2027, label: "< 2 min", note: "Median time to lodge a concern" },
      { year: 2028, label: "40%", note: "Concerns lodged verbally" },
      { year: 2029, label: "×2", note: "Concerns per thousand service contacts", hold: 2031 },
    ],
    key: 2,
  },
  {
    name: "Answered While Still Here",
    inits: ["Tenure-Matched Response", "Refer Before Warning"],
    kpis: [
      { year: 2028, label: "none", note: "Closed after departure without a response" },
      { year: 2029, label: "95%", note: "Resolved within the complainant’s period" },
      { year: 2031, label: "rising", note: "Resolved at first contact through referral" },
    ],
    key: 1,
  },
  {
    name: "Right the Second Time",
    inits: ["The Second-Failure Rule", "The Apology Register"],
    kpis: [
      { year: 2026, label: "Register", note: "The Apology Register established" },
      { year: 2027, label: "100%", note: "Second failures escalated within two working days" },
      { year: 2030, label: "< 5%", note: "Repeat failure on the same matter" },
    ],
    key: 1,
  },
  {
    name: "Counting What Goes Unsaid",
    inits: ["Semester Concerns Statement", "Unvoiced Leaver Conversation"],
    kpis: [
      { year: 2027, label: "every semester", note: "The Semester Concerns Statement published" },
      { year: 2030, label: "80%", note: "Confirmed resolved by the complainant" },
      { year: 2031, label: "one-third", note: "Leavers with a concern on record" },
    ],
    key: 1,
  },
];
const PHASES = [
  { name: "Mobilise", from: 2026, to: 2026 },
  { name: "Deliver", from: 2027, to: 2029 },
  { name: "Renew", from: 2030, to: 2031 },
];
const Y0 = 2026;
const Y1 = 2031;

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

// ---- geometry, from the scene area ----
const geo = (W, H) => {
  const X0 = 60;
  const X1 = W - 60;
  const YW = (X1 - X0) / (Y1 - Y0 + 1);
  const LANE0 = 470;
  const LH = Math.floor((H - 30 - LANE0) / 4);
  return {
    X0,
    X1,
    YW,
    LANE0,
    LH,
    yx: (y) => X0 + (y - Y0 + 0.5) * YW, // a year's centre
    yb: (y) => X0 + (y - Y0) * YW, // a year's left edge
    lane: (k) => LANE0 + k * LH,
  };
};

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
// a block of type at (x, y), w wide, hidden
const type = (
  parent,
  s,
  x,
  y,
  w,
  { size = 40, weight = 400, align = "left", color, nowrap = false, ...rest } = {},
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
const fadeIn = (tl, els, at, dur = 0.5, stagger = 0) =>
  tl.to(els, { opacity: 1 }, at, { dur, ease: "out-cubic", stagger });
const fadeOut = (tl, els, at, dur = 0.4) =>
  tl.to(els, { opacity: 0 }, at, { dur, ease: "in-cubic" });
const draw = (tl, paths, at, dur = 0.6, stagger = 0) => {
  M.prepDraw(paths);
  return M.drawOn(tl, paths, at, dur, stagger);
};

// the speaker's chip: headshot, name and title, at the top of the scene
function speakerChip(scene, id, A, img) {
  const who = A.people[id] ?? { name: id, title: "" };
  const chip = M.layer(scene, 60, 40);
  const face = img({ headshot: id });
  face.classList.add("headshot");
  Object.assign(face.style, {
    position: "absolute",
    left: "0px",
    top: "0px",
    width: "190px",
    height: "190px",
  });
  chip.appendChild(face);
  const name = type(chip, who.name, 230, 34, 700, { size: 56, weight: 300 });
  const title = type(chip, `${who.title}, ${who.school}`, 230, 108, 700, {
    size: 34,
    color: K.ink2,
  });
  M.set([name, title], { opacity: 1 });
  M.set(chip, { opacity: 0 });
  return chip;
}

// ================================================================ unsaid
const D = {}; // what carries from scene to scene

export function unsaid({ b, t0, tl, S, A, W, scene, img, cue }) {
  inks(S);
  const chip = speakerChip(scene, b.speaker.headshot, A, img);
  M.appear(tl, chip, t0 + 0.1, { dur: 0.5, y: 16 });

  const x = 60;
  const w = W - 120;
  const rows = 7;
  const rowH = 70;
  const ledger = (top, title, color) => {
    const g = M.layer(scene, 0, 0);
    M.set(g, { opacity: 1 });
    const label = type(g, title, x, top, w, { size: 40, weight: 400, color });
    const { root, s } = svgLayer(g, W, 1620);
    const frame = sv("rect", { x, y: top + 66, width: w, height: rows * rowH + 40, rx: 4 }, s, {
      fill: "none",
      stroke: K.rule,
      strokeWidth: 2,
    });
    return { g, label, s, root, frame, top: top + 66 };
  };

  // what the community tells: its rows fill in ink
  const a = ledger(280, b.records[0], K.ink);
  fadeIn(tl, a.label, t0 + 0.3);
  draw(tl, [a.frame], t0 + 0.3, 0.8);
  const told = cue(b.told);
  const entries = [];
  for (let i = 0; i < rows; i++) {
    const y = a.top + 40 + i * rowH + 12;
    const len = 0.45 + 0.4 * M.hash(i * 3 + 1);
    const d1 = sv("line", { x1: x + 40, y1: y, x2: x + 150, y2: y }, a.s, {
      stroke: K.rule,
      strokeWidth: 8,
      strokeLinecap: "round",
    });
    const d2 = sv("line", { x1: x + 190, y1: y, x2: x + 190 + (w - 260) * len, y2: y }, a.s, {
      stroke: K.rule,
      strokeWidth: 8,
      strokeLinecap: "round",
    });
    entries.push(d1, d2);
  }
  draw(tl, entries, told, 0.35, 0.16);

  // what it decides not to tell: rows that stay empty, dashed
  const bL = ledger(940, b.records[1], K.gold2);
  const untold = cue(b.untold);
  fadeIn(tl, bL.label, t0 + 0.9);
  draw(tl, [bL.frame], t0 + 0.9, 0.8);
  const slots = [];
  for (let i = 0; i < rows; i++) {
    const y = bL.top + 30 + i * rowH;
    const r = sv("rect", { x: x + 30, y, width: w - 60, height: 36, rx: 3 }, bL.s, {
      fill: "none",
      stroke: K.gold,
      strokeWidth: 2.5,
      strokeDasharray: "12 10",
      opacity: 0,
    });
    slots.push(r);
  }
  tl.to(slots, { opacity: 1 }, untold, { dur: 0.35, stagger: 0.12, ease: "out-cubic" });
  D.untold = bL;
  D.untoldSlots = slots;
  return [chip, a.g];
}

// ================================================================ reasons
export function reasons({ b, t0, tl, S, A, W, scene, img, cue }) {
  inks(S);
  const chip = speakerChip(scene, b.speaker.headshot, A, img);
  M.appear(tl, chip, t0 + 0.15, { dur: 0.5, y: 16 });
  // the empty rows lift away with their ledger
  tl.to(D.untold.g, { opacity: 0, y: -40 }, t0, { dur: 0.6, ease: "in-cubic" });

  const kicker = type(scene, "What our community told us", 60, 300, W - 120, {
    size: 34,
    weight: 600,
    color: K.gold2,
    letterSpacing: "0.08em",
    textTransform: "uppercase",
  });
  fadeIn(tl, kicker, t0 + 0.4);

  const x = 60;
  const w = W - 120;
  const ch = 260;
  D.cards = b.reasons.map((r, k) => {
    const g = M.layer(scene, 0, 400 + k * 380);
    const { s } = svgLayer(g, W, ch + 10);
    const dashed = sv("rect", { x, y: 0, width: w, height: ch, rx: 4 }, s, {
      fill: "none",
      stroke: K.gold,
      strokeWidth: 2.5,
      strokeDasharray: "12 10",
      opacity: 0,
    });
    const solid = sv("rect", { x, y: 0, width: w, height: ch, rx: 4 }, s, {
      fill: K.ground,
      stroke: K.rule,
      strokeWidth: 2,
      opacity: 0,
    });
    const word = type(g, r.word, x + 36, 26, w - 72, { size: 66, weight: 300 });
    const phrase = type(g, r.text, x + 36, 118, w - 72, { size: 36, color: K.ink2 });
    // three empty frames on "Three", each filled on its word
    tl.to(dashed, { opacity: 1 }, cue("Three") + k * 0.15, { dur: 0.4 });
    const at = cue(r.at);
    tl.to(solid, { opacity: 1 }, at - 0.1, { dur: 0.4 });
    tl.to(dashed, { opacity: 0 }, at - 0.1, { dur: 0.4 });
    M.appear(tl, word, at, { dur: 0.5, y: 14 });
    fadeIn(tl, phrase, at + 0.35, 0.5);
    return { g, k };
  });
  return [chip, kicker];
}

// ================================================================ vision
export function vision({ b, t0, tl, S, W, H, scene, cue }) {
  inks(S);
  const G = geo(W, H);
  D.G = G;
  const root = M.layer(scene, 0, 0);
  D.root = root;
  const { s } = svgLayer(root, W, H);
  D.svg = s;

  // the reasons settle down to where their pillars will stand
  D.cards.forEach(({ g, k }) =>
    tl.to(g, { y: G.lane(k) }, t0 + 0.1 + k * 0.08, { dur: 0.9, ease: "in-out-cubic" }),
  );

  // the keystone: the vision, clause by clause
  const top = M.layer(root, 0, 0);
  D.top = top;
  const kicker = type(top, b.kicker, G.X0, 34, 600, {
    size: 34,
    weight: 600,
    color: K.gold2,
    letterSpacing: "0.08em",
    textTransform: "uppercase",
  });
  fadeIn(tl, kicker, t0 + 0.3);
  let y = 84;
  b.clauses.forEach((c) => {
    const d = type(top, c.text, G.X0, y, G.X1 - G.X0, {
      size: 48,
      weight: 300,
      lineHeight: "1.15",
      textWrap: "balance",
    });
    y += d.offsetHeight;
    M.appear(tl, d, cue(c.at) - 0.1, { dur: 0.6, y: 14 });
  });
  // the lintel, under the vision
  const lintelY = Math.max(y + 14, 318);
  const lintel = sv("rect", { x: G.X0, y: lintelY, width: G.X1 - G.X0, height: 8 }, s, {
    fill: K.rule,
    transformOrigin: "50% 50%",
    transformBox: "fill-box",
  });
  M.set(lintel, { scaleX: 0 });
  const yrs = cue(b.years);
  tl.to(lintel, { scaleX: 1 }, yrs - 0.2, { dur: 0.7, ease: "in-out-cubic" });
  D.lintel = lintel;

  // the plan's years
  D.years = [];
  for (let yr = Y0; yr <= Y1; yr++) {
    const d = type(top, String(yr), G.yx(yr) - 80, lintelY + 22, 160, {
      size: 34,
      weight: 500,
      align: "center",
      color: K.ink2,
    });
    D.years.push(d);
  }
  tl.to(D.years, { opacity: 1 }, yrs + 0.3, { dur: 0.4, stagger: 0.08, ease: "out-cubic" });
  // year boundaries as ticks hanging from the lintel
  const ticks = [];
  for (let yr = Y0; yr <= Y1 + 1; yr++) {
    ticks.push(
      sv("line", { x1: G.yb(yr), y1: lintelY + 8, x2: G.yb(yr), y2: lintelY + 66 }, s, {
        stroke: K.hair,
        strokeWidth: 2,
      }),
    );
  }
  draw(tl, ticks, yrs + 0.3, 0.3, 0.06);
  D.phaseY = lintelY + 74;
  return [];
}

// ================================================================ pillars
export function pillars({ b, t0, tl, S, W, scene, cue }) {
  inks(S);
  const G = D.G;
  const s = D.svg;
  // four faint tracks first: four pillars
  const guides = PILLARS.map((_, k) =>
    sv("line", { x1: G.X0, y1: G.lane(k) + 148, x2: G.X1, y2: G.lane(k) + 148 }, s, {
      stroke: K.hair,
      strokeWidth: 3,
    }),
  );
  draw(tl, guides, cue("pillars"), 0.6, 0.12);

  D.lanes = PILLARS.map((p, k) => {
    const top = G.lane(k);
    const g = M.layer(D.root, 0, 0);
    const { s: ls } = svgLayer(g, W, 1620);
    const num = type(g, String(k + 1), G.X0, top - 4, 60, { size: 48, weight: 300, color: K.gold });
    const name = type(g, p.name, G.X0 + 52, top, G.X1 - G.X0 - 52, {
      size: 42,
      weight: 400,
      nowrap: true,
    });
    const rail = sv("line", { x1: G.X0, y1: top + 148, x2: G.X1, y2: top + 148 }, ls, {
      stroke: K.rule,
      strokeWidth: 3,
    });
    const at = cue(b.names[k]);
    if (D.cards[k]) fadeOut(tl, D.cards[k].g, at - 0.3, 0.35);
    M.appear(tl, [num, name], at - 0.1, { dur: 0.5, y: 14 });
    draw(tl, [rail], at, 0.8);
    tl.to(guides[k], { opacity: 0 }, at + 0.8, { dur: 0.3 });
    return { g, s: ls, top, rail, num, name, chips: [], marks: [] };
  });
  return [];
}

// ================================================================ initiatives
export function initiatives({ b, t0, tl, S, cue }) {
  inks(S);
  const G = D.G;
  const at = cue(b.at);
  let n = 0;
  D.lanes.forEach((L, k) => {
    let x = G.X0;
    PILLARS[k].inits.forEach((label, i) => {
      const make = (gold) => {
        const c = text(L.g, "", label, {
          fontSize: "32px",
          fontWeight: "400",
          lineHeight: "1",
          whiteSpace: "nowrap",
          padding: "10px 8px",
          border: `2px solid ${gold ? K.gold : K.rule}`,
          borderRadius: "4px",
          background: K.ground,
          color: gold ? K.gold : K.ink,
        });
        M.set(c, { x, y: L.top + 66, opacity: 0 });
        return c;
      };
      const chip = make(false);
      const lit = make(true);
      lit.setAttribute("data-layout-allow-overlap", "");
      x += chip.offsetWidth + 12;
      M.appear(tl, chip, at + 0.2 + n * 0.14, { dur: 0.45, y: 0 });
      tl.fromTo(chip, { x: "+=40" }, { x: "-=40" }, at + 0.2 + n * 0.14, {
        dur: 0.45,
        ease: "out-cubic",
      });
      n++;
      L.chips.push({ chip, lit });
    });
  });
  // the two the narrator names, in gold while named
  b.lit.forEach((l, j) => {
    const { lit } = D.lanes[l.pillar].chips[l.item];
    const on = cue(l.at) - 0.15;
    const next = b.lit[j + 1];
    const off = next ? cue(next.at) - 0.15 : null;
    tl.to(lit, { opacity: 1 }, on, { dur: 0.35 });
    D.chipOff ??= [];
    if (off != null) tl.to(lit, { opacity: 0 }, off, { dur: 0.35 });
    else D.chipOff.push(lit);
  });
  return [];
}

// a milestone on its lane: a marker that arrives at its year, its value under it
function milestone(L, kp, G) {
  const x = G.yx(kp.year);
  const y = L.top + 148;
  const dot = (gold) => {
    const d = M.el("div", { class: "layer" }, L.g);
    Object.assign(d.style, {
      width: "30px",
      height: "30px",
      borderRadius: "50%",
      boxSizing: "border-box",
      border: `4px solid ${gold ? K.gold : K.rule}`,
      background: gold ? K.gold : K.ground,
      transformOrigin: "50% 50%",
    });
    M.set(d, { x: x - 15, y: y - 15, opacity: 0 });
    return d;
  };
  const marker = dot(false);
  const goldDot = dot(true);
  const value = type(L.g, kp.label, x - 150, y + 22, 300, {
    size: 36,
    weight: 500,
    align: "center",
    nowrap: true,
  });
  const note = type(L.g, kp.note, G.X0, L.top + 222, G.X1 - G.X0, {
    size: 34,
    color: K.ink2,
    nowrap: true,
  });
  let hold = null;
  if (kp.hold) {
    hold = sv("line", { x1: x, y1: y, x2: G.X1, y2: y }, L.s, {
      stroke: K.rule,
      strokeWidth: 9,
      strokeLinecap: "round",
    });
  }
  // the sweep to the target, drawn when the measure is lit
  const sweep = sv("line", { x1: G.X0, y1: y, x2: x, y2: y }, L.s, {
    stroke: K.gold,
    strokeWidth: 9,
    strokeLinecap: "round",
  });
  M.prepDraw([sweep]);
  return { kp, x, y, marker, goldDot, value, note, hold, sweep };
}

// light a milestone: the gold sweep along its track, its marker and value in gold
function light(tl, m, at, { note = true, sweep = true } = {}) {
  if (sweep) {
    tl.set(m.sweep, { opacity: 1 }, at);
    M.drawOn(tl, [m.sweep], at, 0.8, 0, "in-out-cubic");
  }
  const lands = at + (sweep ? 0.65 : 0);
  tl.to(m.goldDot, { opacity: 1 }, lands, { dur: 0.3 });
  tl.to(m.value, { color: K.gold }, lands, { dur: 0.3 });
  if (m.hold) tl.to(m.hold, { stroke: K.gold }, lands + 0.2, { dur: 0.4 });
  if (note) {
    tl.to(m.note, { opacity: 1, color: K.ink }, lands + 0.1, { dur: 0.4 });
  }
}
// and back to ink, the note kept
function unlight(tl, m, at) {
  tl.to(m.sweep, { opacity: 0 }, at, { dur: 0.4 });
  tl.to(m.goldDot, { opacity: 0 }, at, { dur: 0.4 });
  tl.to(m.value, { color: K.ink }, at, { dur: 0.4 });
  if (m.hold) tl.to(m.hold, { stroke: K.rule }, at, { dur: 0.4 });
  tl.to(m.note, { color: K.ink2 }, at, { dur: 0.4 });
}

// ================================================================ phases
export function phases({ b, t0, tl, S, W, scene, cue }) {
  inks(S);
  const G = D.G;
  const s = D.svg;
  if (D.chipOff?.length) tl.to(D.chipOff, { opacity: 0 }, t0 + 0.2, { dur: 0.4 });

  // the roadmap's three phases, bracketing the years
  const at = cue(b.at);
  const y = D.phaseY;
  D.phases = PHASES.map((p, i) => {
    const x1 = G.yb(p.from) + 8;
    const x2 = G.yb(p.to + 1) - 8;
    const br = sv(
      "path",
      { d: `M ${x1} ${y - 10} L ${x1} ${y} L ${x2} ${y} L ${x2} ${y - 10}` },
      s,
      {
        fill: "none",
        stroke: K.gold,
        strokeWidth: 3,
      },
    );
    const label = type(D.top, p.name, x1, y + 6, x2 - x1, {
      size: 34,
      weight: 600,
      align: "center",
      color: K.gold2,
      letterSpacing: "0.04em",
    });
    const t = at + i * 0.35;
    draw(tl, [br], t, 0.5);
    fadeIn(tl, label, t + 0.15, 0.4);
    return { br, label };
  });

  // the twelve indicators advance along their tracks to their years
  const go = cue(b.measures);
  D.marks = [];
  D.lanes.forEach((L, k) => {
    PILLARS[k].kpis.forEach((kp, i) => {
      const m = milestone(L, kp, G);
      L.marks.push(m);
      D.marks.push(m);
      const t = go + (k * 3 + i) * 0.1;
      const dx = G.X0 - m.x + 15;
      tl.fromTo([m.marker, m.goldDot], { x: `+=${dx}` }, { x: `-=${dx}` }, t, {
        dur: 0.75,
        ease: "out-cubic",
      });
      tl.to(m.marker, { opacity: 1 }, t, { dur: 0.2 });
      M.appear(tl, m.value, t + 0.55, { dur: 0.4, y: 10 });
      if (m.hold) draw(tl, [m.hold], t + 0.8, 0.6);
    });
  });
  return [];
}

// ================================================================ double
export function double({ b, t0, tl, S, W, H, scene, cue }) {
  inks(S);
  const G = D.G;
  const L1 = D.lanes[0];
  const two = L1.marks[2];
  const others = D.lanes.slice(1).map((L) => L.g);

  // lead the eye: everything but the first pillar dims, its doubling in gold
  const look = cue("visible");
  tl.to([D.top], { opacity: 0.3 }, look, { dur: 0.6 });
  tl.to(others, { opacity: 0.22 }, look, { dur: 0.6 });
  tl.to(
    L1.chips.map((c) => c.chip),
    { opacity: 0.3 },
    look,
    { dur: 0.6 },
  );
  tl.to(
    [L1.marks[0].marker, L1.marks[0].value, L1.marks[1].marker, L1.marks[1].value],
    { opacity: 0.3 },
    look,
    { dur: 0.6 },
  );
  light(tl, two, cue("least"), { note: false, sweep: false });
  tl.to(two.goldDot, { scale: 1.5 }, cue("least"), { dur: 0.35, ease: "out-cubic" });
  tl.to(two.goldDot, { scale: 1 }, cue("least") + 0.4, { dur: 0.4, ease: "in-out-cubic" });

  // the track opens into a gauge on the same years
  const open = cue(b.open);
  tl.to(others, { opacity: 0 }, open - 0.3, { dur: 0.4 });
  const g = M.layer(scene, 0, 0);
  M.set(g, { opacity: 0 });
  const { s } = svgLayer(g, W, H);
  const PT = G.lane(1) + 140;
  const PB = H - 120;
  const vy = (v) => PB - ((v - 0.4) / 2.0) * (PB - PT);
  const title = type(
    g,
    "Concerns per thousand service contacts",
    G.X0,
    G.lane(1) + 20,
    540,
    {
      size: 38,
      weight: 400,
    },
  );
  // a drop line from the milestone: the gauge comes out of the track
  const drop = sv("line", { x1: two.x, y1: two.y + 20, x2: two.x, y2: vy(2) - 16 }, s, {
    stroke: K.gold,
    strokeWidth: 2.5,
    strokeDasharray: "8 8",
    opacity: 0,
  });
  const axis = sv("line", { x1: G.X0, y1: PB, x2: G.X1, y2: PB }, s, {
    stroke: K.rule,
    strokeWidth: 3,
  });
  const yrs = [];
  const yticks = [];
  for (let yr = Y0; yr <= Y1; yr++) {
    yrs.push(
      type(g, String(yr), G.yx(yr) - 80, PB + 16, 160, {
        size: 34,
        weight: 500,
        align: "center",
        color: K.ink2,
      }),
    );
    yticks.push(
      sv("line", { x1: G.yb(yr), y1: PB, x2: G.yb(yr), y2: PB + 12 }, s, {
        stroke: K.rule,
        strokeWidth: 2,
      }),
    );
  }
  yticks.push(
    sv("line", { x1: G.X1, y1: PB, x2: G.X1, y2: PB + 12 }, s, { stroke: K.rule, strokeWidth: 2 }),
  );
  tl.to(g, { opacity: 1 }, open - 0.1, { dur: 0.4 });
  tl.to(drop, { opacity: 1 }, open, { dur: 0.5 });
  draw(tl, [axis, ...yticks], open + 0.1, 0.6);
  fadeIn(tl, title, open + 0.1);
  fadeIn(tl, yrs, open + 0.3, 0.4, 0.05);

  // the 2026 baseline
  const base = cue("service");
  const bx = G.yx(Y0);
  const ref1 = sv("line", { x1: G.X0, y1: vy(1), x2: G.X1, y2: vy(1) }, s, {
    stroke: K.hair,
    strokeWidth: 3,
    strokeDasharray: "10 10",
    opacity: 0,
  });
  const ref2 = sv("line", { x1: G.X0, y1: vy(2), x2: G.X1, y2: vy(2) }, s, {
    stroke: K.hair,
    strokeWidth: 3,
    strokeDasharray: "10 10",
    opacity: 0,
  });
  const baseDot = sv("circle", { cx: bx, cy: vy(1), r: 13 }, s, { fill: K.rule, opacity: 0 });
  const baseLabel = type(g, "2026 baseline", bx - 20, vy(1) + 26, 400, { size: 34, weight: 500 });
  tl.to(ref1, { opacity: 1 }, base - 0.2, { dur: 0.5 });
  tl.to(baseDot, { opacity: 1 }, base, { dur: 0.3 });
  fadeIn(tl, baseLabel, base + 0.15, 0.4);

  // double by 2029, in gold
  const dbl = cue(b.double);
  const tx = G.yx(2029);
  const rise = sv("line", { x1: bx, y1: vy(1), x2: tx, y2: vy(2) }, s, {
    stroke: K.gold,
    strokeWidth: 9,
    strokeLinecap: "round",
  });
  const tDot = sv("circle", { cx: tx, cy: vy(2), r: 15 }, s, { fill: K.gold, opacity: 0 });
  tl.to(ref2, { opacity: 1 }, dbl - 0.3, { dur: 0.5 });
  draw(tl, [rise], dbl, 0.9);
  tl.to(tDot, { opacity: 1 }, dbl + 0.8, { dur: 0.2 });
  const big = type(g, "×2", tx + 30, vy(2) + 20, 240, {
    size: 120,
    weight: 300,
    align: "left",
    color: K.gold,
    nowrap: true,
  });
  const by = type(g, "by 2029", tx + 190, vy(2) + 90, 240, {
    size: 36,
    weight: 500,
    align: "left",
    color: K.gold2,
    nowrap: true,
  });
  M.appear(tl, big, dbl + 0.6, { dur: 0.5, y: 14 });
  fadeIn(tl, by, cue("twenty-nine"), 0.4);

  // and held at or above it through 2031
  const stay = cue(b.hold);
  const held = sv("line", { x1: tx, y1: vy(2), x2: G.X1, y2: vy(2) }, s, {
    stroke: K.gold,
    strokeWidth: 9,
    strokeLinecap: "round",
  });
  const band = sv("rect", { x: tx, y: PT, width: G.X1 - tx, height: vy(2) - PT }, s, {
    fill: K.hair,
    opacity: 0,
  });
  draw(tl, [held], stay, 1.0);
  tl.to(band, { opacity: 1 }, stay + 0.3, { dur: 0.6 });
  const bandLabel = type(g, "at or above,\nthrough 2031", tx + 20, PT + 18, G.X1 - tx - 40, {
    size: 34,
    weight: 400,
    align: "right",
    whiteSpace: "pre-line",
  });
  fadeIn(tl, bandLabel, stay + 0.5, 0.5);

  // fold back into the track: the gold point rises to its milestone
  const fold = cue("thirty-one") + 0.5;
  const rider = M.layer(scene, tx - 15, vy(2) - 15);
  Object.assign(rider.style, {
    width: "30px",
    height: "30px",
    borderRadius: "50%",
    background: K.gold,
  });
  M.set(rider, { opacity: 0 });
  tl.set(rider, { opacity: 1 }, fold);
  tl.set(tDot, { opacity: 0 }, fold);
  tl.to(rider, { y: two.y - 15 }, fold, { dur: 0.6, ease: "in-out-cubic" });
  tl.set(rider, { opacity: 0 }, fold + 0.6);
  tl.to(g, { opacity: 0 }, fold, { dur: 0.45, ease: "in-cubic" });
  D.restore = fold + 0.4;
  return [];
}

// ================================================================ apart
export function apart({ b, t0, tl, S, cue }) {
  inks(S);
  const L1 = D.lanes[0];
  const two = L1.marks[2];
  const back = Math.min(D.restore ?? t0, t0 + 0.2);
  tl.to([D.top], { opacity: 1 }, back, { dur: 0.5 });
  tl.to(
    D.lanes.slice(1).map((L) => L.g),
    { opacity: 1 },
    back,
    { dur: 0.5 },
  );
  tl.to(
    L1.chips.map((c) => c.chip),
    { opacity: 1 },
    back,
    { dur: 0.5 },
  );
  tl.to(
    [L1.marks[0].marker, L1.marks[0].value, L1.marks[1].marker, L1.marks[1].value],
    { opacity: 1 },
    back,
    { dur: 0.5 },
  );
  // the doubling's own words come up under its track
  tl.to(two.note, { opacity: 1, color: K.gold2 }, back + 0.2, { dur: 0.4 });

  // a rise alone is not the measure: the doubling goes back to ink
  unlight(tl, two, cue(b.poorly));

  // the other measures, the ones that tell the two apart
  const ap = cue(b.apart);
  const rest = D.lanes.slice(1).flatMap((L) => L.marks.map((m) => m.marker));
  tl.to(rest, { scale: 1.45 }, ap - 0.3, { dur: 0.25, ease: "out-cubic", stagger: 0.04 });
  tl.to(rest, { scale: 1 }, ap, { dur: 0.35, ease: "in-out-cubic", stagger: 0.04 });

  let prev = null;
  b.lit.forEach((l) => {
    const m = D.lanes[l.pillar].marks[l.kpi];
    const at = cue(l.at) - 0.1;
    if (prev) unlight(tl, prev, at);
    light(tl, m, at);
    prev = m;
  });
  D.lastLit = prev;
  return [];
}

// ================================================================ whole
export function whole({ b, t0, tl, S, cue }) {
  inks(S);
  const at = cue(b.at);
  if (D.lastLit) unlight(tl, D.lastLit, at - 0.2);
  // each pillar's measure in words; the doubling, the one to remember, in gold
  D.lanes.forEach((L, k) => {
    const m = L.marks[PILLARS[k].key];
    if (k === 0) {
      light(tl, m, at + 0.3);
      tl.to(m.note, { color: K.gold2 }, at + 1.0, { dur: 0.4 });
    } else tl.to(m.note, { opacity: 1 }, at + 0.5 + k * 0.2, { dur: 0.5 });
  });
  // the plan gives way to its authors as the first is named
  tl.to(D.root, { opacity: 0 }, cue(b.out) - 0.3, { dur: 0.5, ease: "in-cubic" });
  return [];
}
