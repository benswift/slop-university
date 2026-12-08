// Sorted, Not Saved, explained: the paper's 4,318 cancellation events as a deck
// of 216 small cards on a sorting table seen from directly above, one card for
// every 20 events, each a miniature of the cancellation form (the five-option
// dropdown with one reason ticked, and the optional free-text field).
//
// deck    the cards are dealt into a grid while a counter ticks to 4,318
// card    one card is picked up and shown large: the five reasons, one ticked,
//         then the free-text field and the paper's 61%
// sort    the grid squares up into a deck; a tent card asks each of the
//         taxonomy's three questions and the cards that answer yes are dealt
//         into a pile, its counter ticking to the paper's count
// offer   the centrepiece: the piles spread down the table; one Price-Sensitive
//         card is turned over to its record in the offer-display log, then gold
//         runs through its pile to 94.1%, the gold cards square up and are tied
//         with a band; 3.0% and 1.0% turn in the other two
// hidden  a strip covers every free-text field, the piles are run through
//         again and five cards (2.1% of 216, to the nearest card) change piles
// table   every pile at once, to scale, with its count; then the dropdown's
//         five reasons along the top, each ruled to its pile (figure 2)
//
// Every number and label is the paper's. The cards are unit marks: the reason
// ticked on each small card, which cards carry free text (61% of them) and
// which five change piles are illustrative; the gold cards are each pile's
// offer rate rounded to whole cards (56 of 60, 3 of 93, 1 of 63).
//
// The table is one canvas that persists from `deck` to `table`: every card's
// place, turn and cover is a keyframed track, so a frame is a pure function of
// t. Each scene adds its own keyframes; `table` hands everything to the engine
// to clear.

import * as M from "./kit/motion/motion.js";
import * as C from "./kit/motion/canvas.js";
import { text } from "./kit/beats.js";

// ---- the paper ----
const REASONS = [
  "Too expensive",
  "Not enough new content",
  "Switching to a rival service",
  "Technical or account problems",
  "No longer needed",
];
const CATS = [
  {
    name: "Price-Sensitive",
    n: 1209,
    share: 28.0,
    rate: 94.1,
    cards: 60,
    gold: 56,
    ask: ["Question 1", "Cost, value or a competitor’s price?"],
  },
  {
    name: "Content-Dissatisfied",
    n: 1857,
    share: 43.0,
    rate: 3.0,
    cards: 93,
    gold: 3,
    ask: ["Question 2", "Catalogue breadth, recommendation quality or title availability?"],
  },
  {
    name: "Circumstantial",
    n: 1252,
    share: 29.0,
    rate: 1.0,
    cards: 63,
    gold: 1,
    ask: ["Question 3", "Account access, technical failure or stated non-use?"],
  },
];
const TOTAL = 4318;
const UNIT = 20;
const N = 216; // cards: 4,318 events at 20 to a card
const WITH_TEXT = 132; // 61% of the cards
const SEL = 5 * 16 + 8; // the card picked up in `card`

// ---- inks, resolved from the tokens (the canvas needs values) ----
const tok = (S, name) => getComputedStyle(S.root).getPropertyValue(name).trim();
let K = null;
const inks = (S) => {
  if (K) return K;
  const probe = M.el("div", { class: "page" }, S.root);
  const paper = getComputedStyle(probe).backgroundColor;
  probe.remove();
  K = {
    ink: tok(S, "--video-text"),
    gold: tok(S, "--video-accent"),
    bronze: tok(S, "--video-accent-2"),
    ground: tok(S, "--video-ground"),
    paper,
  };
  return K;
};

// ---- keyframed tracks: a value that eases to each target in turn ----
const track = (v0) => ({ v0, segs: [] });
const go = (tr, v, t, dur = 0.6, e = "in-out-cubic", z = null) => {
  tr.segs.push({ t0: t, t1: t + dur, v, e: M.ease(e), z });
  return t + dur;
};
const mix = (a, b, p) =>
  typeof a === "number" ? a + (b - a) * p : a.map((x, i) => x + (b[i] - x) * p);
const val = (tr, t) => {
  let v = tr.v0;
  for (const s of tr.segs) {
    if (t >= s.t1) v = s.v;
    else if (t > s.t0) return mix(v, s.v, s.e((t - s.t0) / (s.t1 - s.t0)));
    else break;
  }
  return v;
};
// a card's place: its point, how far through a move it is, and its stacking
const place = (c, t) => {
  let v = c.pos.v0;
  let z = c.z0;
  for (const s of c.pos.segs) {
    if (t >= s.t1) {
      v = s.v;
      if (s.z != null) z = s.z;
    } else if (t > s.t0) {
      const p = (t - s.t0) / (s.t1 - s.t0);
      return { p: mix(v, s.v, s.e(p)), lift: Math.sin(Math.PI * p), z: 1e5 + (s.z ?? z) };
    } else break;
  }
  return { p: v, lift: 0, z };
};

// ---- the table's geometry (a portrait frame: W 1080, H 1620) ----
const CW = 48;
const CH = 64;
const FLIP = 0.32;
const geo = (W, H) => {
  const gx = (W - (15 * 62 + CW)) / 2;
  const gy = 405;
  const gpy = Math.floor((H - 46 - gy - CH) / 13);
  const dx = (W - (17 * 55 + CW)) / 2;
  const pw = 5 * 52 + CW; // a pile's width, six cards across
  const gap = (W - 80 - 3 * pw) / 2;
  const px = (c) => 40 + c * (pw + gap);
  const rows = (c) => Math.ceil(CATS[c].cards / 6);
  return {
    pw,
    px,
    // the dealt grid, 16 across
    grid: (i) => [gx + (i % 16) * 62 + CW / 2, gy + Math.floor(i / 16) * gpy + CH / 2],
    // the squared-up deck, 18 across, rows overlapping
    deck: (i) => [dx + (i % 18) * 55 + CW / 2, 215 + Math.floor(i / 18) * 40 + CH / 2],
    // a pile's slot k, six across; `y0` and `pitch` set how far it is spread
    pile: (c, k, y0, pitch) => [
      px(c) + (k % 6) * 52 + CW / 2,
      y0 + Math.floor(k / 6) * pitch + CH / 2,
    ],
    SORT: { y0: 870, pitch: 40, head: 745 },
    OPEN: { y0: 420, pitch: 58, head: 290 },
    bottom: (c, L, k = CATS[c].cards) => L.y0 + (Math.ceil(k / 6) - 1) * L.pitch + CH,
    rows,
  };
};

// ---- the cards: seeded, so every render deals the same deck ----
const shuffle = (a, r) => {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
function makeCards() {
  const r = C.rng(41);
  const cat = shuffle(
    CATS.flatMap((c, k) => Array(c.cards).fill(k)),
    r,
  );
  const txt = shuffle(
    Array.from({ length: N }, (_, i) => i < WITH_TEXT),
    r,
  );
  // the card picked up in `card` is a Content-Dissatisfied one with free text
  const j = cat.findIndex((c, i) => c === 1 && txt[i]);
  [cat[j], cat[SEL]] = [cat[SEL], cat[j]];
  [txt[j], txt[SEL]] = [txt[SEL], txt[j]];
  const cards = cat.map((c, i) => {
    const q = r();
    // the reason ticked: each category's own reasons, the rival-service reason in all three
    const tick =
      i === SEL
        ? 1
        : c === 0
          ? q < 0.9
            ? 0
            : 2
          : c === 1
            ? q < 0.76
              ? 1
              : 2
            : q < 0.44
              ? 3
              : q < 0.86
                ? 4
                : 2;
    return {
      i,
      cat: c,
      text: txt[i],
      tick,
      lens: [r(), r(), r()],
      pos: track([0, 0]),
      rot: track(0),
      sc: track(1),
      alpha: track(1),
      ring: track(0),
      z0: i,
      tGold: Infinity,
      strip: null,
      tSorted: Infinity,
    };
  });
  // each pile in deck order; slot 0 of the first is the card turned over in `offer`
  const piles = CATS.map((_, k) => cards.filter((c) => c.cat === k));
  piles[0][0].tick = 0;
  piles.forEach((p, k) => {
    const slots = shuffle(
      p.map((_, s) => s).filter((s) => s >= 7),
      r,
    );
    const gold = new Set(k === 0 ? p.map((_, s) => s) : slots.slice(0, CATS[k].gold));
    if (k === 0) slots.slice(0, CATS[k].cards - CATS[k].gold).forEach((s) => gold.delete(s));
    p.forEach((c, s) => (c.gold = gold.has(s)));
  });
  return { cards, piles };
}

// ---- one small card, drawn about its centre ----
const STUB = [14, 24, 30, 31, 18]; // each reason's line, to its label's length
function drawCard(ctx, c, t, dim) {
  const { p, lift } = c._pl;
  const a = val(c.alpha, t) * dim;
  if (a <= 0.004) return;
  let fx = 1;
  let gold = false;
  if (c.tGold < Infinity) {
    const q = M.clamp((t - c.tGold) / FLIP + 0.5, 0, 1);
    fx = Math.max(0.03, Math.abs(Math.cos(Math.PI * q)));
    gold = q >= 0.5;
  }
  const s = val(c.sc, t) * (1 + 0.16 * lift);
  ctx.save();
  ctx.translate(p[0], p[1]);
  ctx.rotate((val(c.rot, t) * Math.PI) / 180);
  ctx.scale(s * fx, s);
  const x = -CW / 2;
  const y = -CH / 2;
  ctx.globalAlpha = a;
  ctx.fillStyle = gold ? K.gold : K.paper;
  ctx.fillRect(x, y, CW, CH);
  ctx.globalAlpha = a * 0.62;
  ctx.strokeStyle = K.ink;
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, CW, CH);
  const mark = gold ? K.ground : K.ink;
  ctx.strokeStyle = mark;
  ctx.fillStyle = mark;
  // the dropdown: five reasons, one ticked
  for (let k = 0; k < 5; k++) {
    const ry = y + 9 + k * 6.4;
    ctx.globalAlpha = a * (gold ? 0.75 : 0.42);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x + 13, ry);
    ctx.lineTo(x + 13 + STUB[k], ry);
    ctx.stroke();
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(x + 7.5, ry, 1.9, 0, 6.2832);
    if (k === c.tick) {
      ctx.globalAlpha = a;
      ctx.arc(x + 7.5, ry, 2.7, 0, 6.2832);
      ctx.fill();
    } else ctx.stroke();
  }
  // the free-text field, with what was typed
  ctx.globalAlpha = a * (gold ? 0.7 : 0.4);
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 6, y + 42, CW - 12, 16);
  if (c.text) {
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let k = 0; k < 2; k++) {
      ctx.moveTo(x + 9, y + 47.5 + k * 5.5);
      ctx.lineTo(x + 9 + 14 + c.lens[k] * 16, y + 47.5 + k * 5.5);
    }
    ctx.stroke();
  }
  // the strip that covers it
  if (c.strip) {
    const on = M.clamp((t - c.strip.on) / 0.22, 0, 1);
    const off = M.clamp((t - c.strip.off) / 0.22, 0, 1);
    if (on > off) {
      ctx.globalAlpha = a;
      ctx.fillStyle = K.ink;
      ctx.fillRect(x + 4 + (CW - 8) * off, y + 40.5, (CW - 8) * (on - off), 19);
    }
  }
  const ring = val(c.ring, t);
  if (ring > 0.01) {
    ctx.globalAlpha = a * ring;
    ctx.strokeStyle = K.ink;
    ctx.lineWidth = 3;
    ctx.strokeRect(x - 2.5, y - 2.5, CW + 5, CH + 5);
  }
  ctx.restore();
}

// ---- small builders for type and objects ----
const type = (
  parent,
  s,
  x,
  y,
  w,
  {
    size = 40,
    weight = 400,
    align = "left",
    color = "var(--video-text)",
    nowrap = false,
    ...rest
  } = {},
) => {
  const d = text(parent, "", s, {
    width: `${w}px`,
    fontSize: `${size}px`,
    fontWeight: String(weight),
    textAlign: align,
    color,
    lineHeight: "1.18",
    whiteSpace: nowrap ? "nowrap" : "normal",
    ...rest,
  });
  M.set(d, { x, y });
  return d;
};
const KICK = {
  size: 30,
  weight: 600,
  color: "var(--video-accent-2)",
  letterSpacing: "0.08em",
  textTransform: "uppercase",
  nowrap: true,
};
const box = (parent, x, y, w, h, style = {}) => {
  const d = M.layer(parent, x, y);
  Object.assign(d.style, { width: `${w}px`, height: `${h}px`, boxSizing: "border-box", ...style });
  return d;
};
const fadeIn = (tl, els, at, dur = 0.45, stagger = 0) =>
  tl.to(els, { opacity: 1 }, at, { dur, ease: "out-cubic", stagger });
const fadeOut = (tl, els, at, dur = 0.4) =>
  tl.to(els, { opacity: 0 }, at, { dur, ease: "in-cubic" });
const hide = (els) => M.set(els, { opacity: 0 });

// the speaker: headshot, name and title
function chip(scene, id, A, img, W, y) {
  const who = A.people[id] ?? { name: id, title: "" };
  const g = M.layer(scene, 50, y);
  const face = img({ headshot: id });
  face.classList.add("headshot");
  Object.assign(face.style, {
    position: "absolute",
    left: "0px",
    top: "0px",
    width: "150px",
    height: "150px",
  });
  g.appendChild(face);
  type(g, who.name, 180, 6, W - 280, { size: 52, weight: 300, nowrap: true });
  type(g, who.title, 180, 76, W - 280, { size: 30, color: "var(--video-text-2)" });
  hide(g);
  return g;
}

// a printed tent card, seen from above: the far face is the strip along its top
function tent(scene, W, kicker, body, { size = 44, h = 190 } = {}) {
  const g = box(scene, 40, 22, W - 80, h, { border: "2px solid var(--rule)" });
  g.classList.add("page");
  box(g, 0, 0, W - 84, 16, {
    borderBottom: "1px solid var(--hairline)",
    background: "var(--video-ground)",
  });
  const k = type(g, kicker, 34, 34, W - 150, KICK);
  const q = type(g, body, 34, 78, W - 150, { size, weight: 400, lineHeight: "1.14" });
  M.set(g, { transformOrigin: "50% 50%" });
  hide(g);
  return { g, k, q };
}
const setDown = (tl, el, at) => M.appear(tl, el, at, { dur: 0.45, y: 0, scale: 1.05, stagger: 0 });

// the cancellation form, large: the front a small card is a miniature of, and
// the back, the offer-display log's record of it
const BW = 885;
const BH = 1180;
function bigCard(scene, tick) {
  const el = M.layer(scene, 0, 0);
  el.style.zIndex = "6";
  el.setAttribute("data-layout-allow-overlap", "");
  const flip = box(el, 0, 0, BW, BH);
  M.set(flip, { transformOrigin: "50% 50%" });
  const front = box(flip, 0, 0, BW, BH, { border: "3px solid var(--rule)" });
  front.classList.add("page");
  type(front, "Cancellation reason", 62, 56, 760, KICK);
  const opts = REASONS.map((r, k) => {
    const row = M.layer(front, 62, 132 + k * 96);
    box(row, 0, 6, 40, 40, { border: "3px solid var(--rule)", borderRadius: "50%" });
    type(row, r, 66, 0, 700, { size: 44, nowrap: true });
    return row;
  });
  const dot = box(opts[tick], 10, 16, 20, 20, {
    background: "var(--video-text)",
    borderRadius: "50%",
  });
  M.set(dot, { transformOrigin: "50% 50%" });
  const rule = box(front, 62, 630, BW - 124, 0, { borderTop: "1px solid var(--hairline)" });
  const fieldLabel = type(front, "Free text (optional)", 62, 668, 760, KICK);
  const field = box(front, 62, 722, BW - 130, 250, { border: "2px solid var(--rule)" });
  // what was typed: blocks, not words, as the paper quotes none
  const r = C.rng(7);
  const words = [];
  for (let line = 0; line < 3; line++) {
    let x = 30;
    const end = line === 2 ? 420 : BW - 130 - 60;
    while (x < end - 60) {
      const w = Math.min(60 + Math.floor(r() * 110), end - x);
      words.push(
        box(field, x, 34 + line * 64, w, 26, { background: "var(--muted)", borderRadius: "4px" }),
      );
      x += w + 20;
    }
  }
  const pct = type(front, "61%", 62, 1004, 250, {
    size: 100,
    weight: 300,
    color: "var(--video-accent)",
    lineHeight: "1",
    nowrap: true,
  });
  const note = type(front, "of subscribers completed the free-text field", 300, 1016, 520, {
    size: 36,
    color: "var(--video-text-2)",
  });
  const back = box(flip, 0, 0, BW, BH, {
    background: "var(--video-accent)",
    border: "3px solid var(--rule)",
  });
  type(back, "Offer-display log", 0, 330, BW, {
    ...KICK,
    size: 34,
    align: "center",
    color: "var(--video-ground)",
  });
  type(back, "Discount offer shown", 90, 410, BW - 180, {
    size: 118,
    weight: 300,
    align: "center",
    color: "var(--video-ground)",
    lineHeight: "1.08",
  });
  type(back, "before completion", 0, 700, BW, {
    size: 44,
    align: "center",
    color: "var(--video-ground)",
  });
  hide([el, back]);
  return { el, flip, front, back, opts, dot, rule, fieldLabel, field, words, pct, note };
}
// pick a small card up to the big one's place, and put it back
const pickUp = (tl, big, c, from, to, at, dur = 0.8) => {
  const k = CW / BW;
  M.set(big.el, { x: from[0] - CW / 2, y: from[1] - CH / 2, scale: k });
  tl.set(big.el, { opacity: 1 }, at);
  tl.to(big.el, { x: to[0], y: to[1], scale: 1 }, at, { dur, ease: "in-out-cubic" });
  go(c.alpha, 0, at, 0.06, "linear");
};
const putBack = (tl, big, c, to, at, dur = 0.7) => {
  const k = CW / BW;
  tl.to(big.el, { x: to[0] - CW / 2, y: to[1] - CH / 2, scale: k }, at, {
    dur,
    ease: "in-out-cubic",
  });
  tl.set(big.el, { opacity: 0 }, at + dur);
  go(c.alpha, 1, at + dur - 0.06, 0.06, "linear");
};

// what carries from scene to scene
const D = {};

// ================================================================== deck
export function deck({ b, t0, tl, S, T, A, W, H, scene, img, cue }) {
  inks(S);
  const G = (D.G = geo(W, H));
  Object.assign(D, makeCards());
  D.dim = track(1); // every card
  D.catDim = CATS.map(() => track(1)); // a pile at a time
  D.legend = track(0);

  // the table
  D.table = C.canvas(
    tl,
    scene,
    (ctx, t) => {
      for (const c of D.cards) c._pl = place(c, t);
      const order = [...D.cards].sort((p, q) => p._pl.z - q._pl.z);
      const dim = val(D.dim, t);
      const cd = D.catDim.map((d) => val(d, t));
      for (const c of order) drawCard(ctx, c, t, dim * (c._pl.z >= 1e5 ? 1 : cd[c.cat]));
      const la = val(D.legend, t);
      if (la > 0.004) {
        const c = D.legendCard;
        c._pl = { p: D.legendAt, lift: 0 };
        drawCard(ctx, c, t, la);
      }
    },
    { x: 0, y: 0, w: W, h: H },
  );
  // the table sits under everything drawn over it, by design
  D.table.el.setAttribute("data-layout-allow-occlusion", "");

  // the count, the unit and the speaker
  const head = M.layer(scene, 0, 0);
  const num = type(head, "0", 50, 24, 460, {
    size: 156,
    weight: 300,
    lineHeight: "1",
    nowrap: true,
    fontVariantNumeric: "tabular-nums",
  });
  const l1 = type(head, "cancellation events", 570, 40, 500, { size: 46, nowrap: true });
  const l2 = type(head, "logged over fourteen weeks", 570, 100, 500, {
    size: 34,
    color: "var(--video-text-2)",
    nowrap: true,
  });
  const l3 = type(head, `= ${UNIT} events`, 624, 156, 400, {
    size: 34,
    color: "var(--video-text-2)",
    nowrap: true,
  });
  hide([num, l1, l2, l3]);
  D.head = head;
  D.legendAt = [590, 176];
  D.legendCard = {
    ...D.cards[SEL],
    alpha: track(1),
    sc: track(0.72),
    rot: track(0),
    ring: track(0),
  };
  const who = chip(scene, b.speaker.headshot, A, img, W, 222);
  M.appear(tl, who, t0 + 0.35, { dur: 0.5, y: 16 });
  fadeIn(tl, num, t0 + 0.35);
  const tL = cue(b.labels);
  fadeIn(tl, [l1, l2, l3], tL, 0.45, 0.25);
  go(D.legend, 1, tL + 0.5, 0.45, "out-cubic");

  // the deal: from the dealer's side, off the table's right edge
  const a = cue(b.deal);
  const z = cue(b.landed) + 0.4;
  const FLY = 0.55;
  D.cards.forEach((c, i) => {
    c.pos.v0 = [W + 70, 300 + 80 * M.hash(i)];
    c.rot.v0 = -30 + 60 * M.hash(i + 500);
    const at = a + ((z - FLY - a) * i) / (N - 1);
    go(c.pos, G.grid(i), at, FLY, "out-cubic", i);
    go(c.rot, -2.4 + 4.8 * M.hash(i + 900), at, FLY, "out-cubic");
    c.tDealt = at + FLY * 0.8;
  });
  tl.draw((t) => {
    let n = 0;
    for (const c of D.cards) if (t >= c.tDealt) n++;
    num.textContent = (n === N ? TOTAL : n * UNIT).toLocaleString("en-AU");
  });
  return [who];
}

// ================================================================== card
export function card({ b, t0, t1, tl, W, scene, cue }) {
  const c = D.cards[SEL];
  const big = bigCard(scene, c.tick);
  const home = D.G.grid(SEL);
  const at = [(W - BW) / 2, 236];
  hide([
    ...big.opts,
    big.dot,
    big.rule,
    big.fieldLabel,
    big.field,
    ...big.words,
    big.pct,
    big.note,
  ]);
  go(c.rot, 0, t0, 0.2);
  pickUp(tl, big, c, home, at, t0 + 0.1);
  go(D.dim, 0.3, t0 + 0.1, 0.6);

  // the dropdown, reason by reason, and the one picked
  const tO = cue(b.options) - 0.5;
  fadeIn(tl, big.opts, tO, 0.3, 0.13);
  const tK = cue(b.tick);
  tl.fromTo(big.dot, { opacity: 0, scale: 0.2 }, { opacity: 1, scale: 1 }, tK, {
    dur: 0.3,
    ease: "out-back",
  });
  // the free-text field, and the few words
  const tF = cue(b.field);
  fadeIn(tl, [big.rule, big.fieldLabel, big.field], tF - 0.3, 0.4, 0.08);
  M.appear(tl, [big.pct, big.note], tF, { dur: 0.45, y: 14, stagger: 0.12 });
  const tT = cue(b.typed);
  big.words.forEach((w, k) => tl.set(w, { opacity: 1 }, tT + k * 0.075));

  const out = t1 - 0.25;
  putBack(tl, big, c, home, out, 0.7);
  go(D.dim, 1, out, 0.6);
  return [];
}

// ================================================================== sort
export function sort({ b, t0, tl, T, A, W, scene, img, cue }) {
  const G = D.G;
  const L = G.SORT;
  // the count leaves; the grid squares up into a deck
  fadeOut(tl, D.head, t0, 0.4);
  go(D.legend, 0, t0, 0.4);
  D.cards.forEach((c, i) => {
    const at = t0 + 0.15 + 0.3 * M.hash(i + 77);
    go(c.pos, G.deck(i), at, 0.8, "in-out-cubic", i);
    go(c.rot, 0, at, 0.8);
  });
  const who = chip(scene, b.speaker.headshot, A, img, W, 26);
  M.appear(tl, who, t0 + 0.45, { dur: 0.5, y: 16 });

  // three empty bays on the table, one for each category, before any question
  D.bays = CATS.map((_, k) => {
    const g = box(scene, G.px(k) - 14, L.y0 - 14, G.pw + 28, G.bottom(k, L) - L.y0 + 28, {
      border: "2px dashed var(--muted)",
    });
    hide(g);
    return g;
  });
  fadeIn(tl, D.bays, cue(b.bays) + 0.1, 0.5, 0.2);

  // each pile's name and counter
  D.heads = CATS.map((cat, k) => {
    const g = M.layer(scene, G.px(k), L.head);
    type(g, cat.name, 0, 0, G.pw + 30, { size: 30, weight: 600, nowrap: true });
    // its share of all events, shown when the piles are compared
    const share = type(g, `${cat.share.toFixed(1)}%`, G.pw - 120, 60, 120, {
      size: 34,
      align: "right",
      weight: 400,
      color: "var(--video-text-2)",
      nowrap: true,
      fontVariantNumeric: "tabular-nums",
    });
    hide(share);
    const n = type(g, "0", 0, 38, G.pw, {
      size: 60,
      weight: 300,
      lineHeight: "1",
      nowrap: true,
      fontVariantNumeric: "tabular-nums",
    });
    hide(g);
    return { g, n, share };
  });

  // the questions, one tent card at a time
  const asks = b.asks.map(([w, nth]) => T.word(b.line, w, nth) - 0.4);
  const deals = b.deals.map((w) => cue(w));
  fadeOut(tl, who, asks[0] - 0.45, 0.35);
  D.tents = CATS.map((cat, k) => {
    const card = tent(scene, W, cat.ask[0], cat.ask[1], { size: k === 0 ? 50 : 42 });
    setDown(tl, card.g, asks[k]);
    if (k < 2) fadeOut(tl, card.g, asks[k + 1] - 0.3, 0.25);
    fadeIn(tl, D.heads[k].g, asks[k] + 0.15);
    // the cards that answer yes are ringed, then dealt to the pile
    const pile = D.piles[k];
    const span = Math.min(1.5, 0.02 * pile.length);
    pile.forEach((c, s) => {
      go(c.ring, 1, asks[k] + 0.25 + 0.25 * M.hash(c.i), 0.25, "out-cubic");
      const at = deals[k] + (span * s) / (pile.length - 1);
      const end = go(c.pos, G.pile(k, s, L.y0, L.pitch), at, 0.6, "in-out-cubic", s);
      go(c.ring, 0, at + 0.35, 0.25, "in-cubic");
      c.tSorted = end - 0.12;
    });
    return card;
  });
  tl.draw((t) => {
    CATS.forEach((cat, k) => {
      let n = 0;
      for (const c of D.piles[k]) if (t >= c.tSorted) n++;
      D.heads[k].n.textContent = (
        n === cat.cards ? cat.n : Math.round((cat.n * n) / cat.cards)
      ).toLocaleString("en-AU");
    });
  });
  return [];
}

// ================================================================== offer
export function offer({ b, t0, tl, T, W, H, scene, cue }) {
  const G = D.G;
  const L = G.OPEN;
  // the last question leaves; the piles are spread out down the table
  fadeOut(tl, D.tents[2].g, t0 - 0.2, 0.3);
  const tS = t0 + 0.1;
  fadeOut(tl, D.bays, t0 - 0.2, 0.3);
  D.piles.forEach((pile, k) => {
    pile.forEach((c, s) =>
      go(c.pos, G.pile(k, s, L.y0, L.pitch), tS + 0.004 * s, 0.9, "in-out-cubic", s),
    );
    tl.to(D.heads[k].g, { y: L.head }, tS, { dur: 0.9, ease: "in-out-cubic" });
  });

  // the log's question
  const ask = tent(
    scene,
    W,
    "The service’s flow-analytics log",
    "Saw a discount offer before completion?",
    {
      size: 46,
      h: 190,
    },
  );
  setDown(tl, ask.g, cue(b.ask) - 0.3);

  // each pile's offer rate, under it
  D.tags = CATS.map((cat, k) => {
    const g = M.layer(scene, G.px(k), G.bottom(k, L) + 20);
    const n = type(g, "0.0%", 0, 0, G.pw, {
      size: 92,
      weight: 300,
      lineHeight: "1",
      nowrap: true,
      color: k === 0 ? "var(--video-accent)" : "var(--video-text)",
      fontVariantNumeric: "tabular-nums",
    });
    type(g, "shown an offer", 0, 98, G.pw, {
      size: 32,
      color: "var(--video-text-2)",
      nowrap: true,
    });
    M.set(g, { transformOrigin: "0% 50%" });
    hide(g);
    return { g, n };
  });

  // one Price-Sensitive card, picked up and turned over to its record
  const veil = box(scene, 0, 232, W, H - 232, { background: "var(--video-ground)", zIndex: "5" });
  hide(veil);
  const first = D.piles[0][0];
  const big = bigCard(scene, 0);
  hide([big.rule, big.fieldLabel, big.field, ...big.words, big.pct, big.note]);
  const home = G.pile(0, 0, L.y0, L.pitch);
  const at = [(W - BW) / 2, 290];
  const tU = cue(b.lift);
  pickUp(tl, big, first, home, at, tU, 0.7);
  tl.to(veil, { opacity: 0.78 }, tU, { dur: 0.5 });
  const tT = cue(b.turn);
  tl.to(big.flip, { scaleX: 0.02 }, tT - 0.22, { dur: 0.22, ease: "in-quad" });
  tl.set(big.front, { opacity: 0 }, tT);
  tl.set(big.back, { opacity: 1 }, tT);
  tl.to(big.flip, { scaleX: 1 }, tT, { dur: 0.3, ease: "out-quad" });
  first.tGold = tT;
  const tB = T.wordEnd(b.line, b.back) + 0.55;
  putBack(tl, big, first, home, tB, 0.7);
  tl.to(veil, { opacity: 0 }, tB + 0.1, { dur: 0.5 });

  // gold runs through the pile, card by card, as its rate counts up
  const run0 = cue(b.run);
  const run1 = cue(b.rate) + 0.5;
  const price = D.piles[0];
  const golds = price.filter((c) => c.gold && c !== first);
  golds.forEach((c, k) => (c.tGold = run0 + ((run1 - run0) * k) / (golds.length - 1)));
  fadeIn(tl, D.tags[0].g, run0 - 0.15, 0.35);
  // then they square up, the four without an offer last, and are tied
  const tQ = T.wordEnd(b.line, "cent") + 0.15;
  const squared = [...price.filter((c) => c.gold), ...price.filter((c) => !c.gold)];
  squared.forEach((c, s) => {
    if (price[s] !== c)
      go(c.pos, G.pile(0, s, L.y0, L.pitch), tQ + 0.003 * s, 0.6, "in-out-cubic", s);
  });
  D.piles[0] = squared;
  const bx = G.px(0);
  const by = L.y0;
  const bh = G.bottom(0, L) - L.y0;
  const across = box(scene, bx - 12, by + bh / 2 - 13, G.pw + 24, 26, {
    background: "var(--video-accent-2)",
  });
  const down = box(scene, bx + G.pw / 2 - 13, by - 12, 26, bh + 24, {
    background: "var(--video-accent-2)",
  });
  const knot = box(scene, bx + G.pw / 2 - 22, by + bh / 2 - 22, 44, 44, {
    background: "var(--video-accent-2)",
    border: "3px solid var(--video-ground)",
  });
  M.set(knot, { transformOrigin: "50% 50%", rotation: 45, opacity: 0 });
  M.set(across, { transformOrigin: "0% 50%" });
  M.set(down, { transformOrigin: "50% 0%" });
  const tie = tQ + 0.75;
  tl.fromTo(across, { opacity: 0, scaleX: 0 }, { opacity: 1, scaleX: 1 }, tie, {
    dur: 0.4,
    ease: "out-cubic",
  });
  tl.fromTo(down, { opacity: 0, scaleY: 0 }, { opacity: 1, scaleY: 1 }, tie + 0.25, {
    dur: 0.45,
    ease: "out-cubic",
  });
  tl.fromTo(knot, { opacity: 0, scale: 0.3 }, { opacity: 1, scale: 1 }, tie + 0.6, {
    dur: 0.3,
    ease: "out-back",
  });
  D.band = [across, down, knot];

  // the other two piles: three cards, and one
  b.others.forEach(([w, nth], j) => {
    const k = j + 1;
    const tG = T.word(b.line, w, nth);
    const pile = D.piles[k];
    const gold = pile.filter((c) => c.gold);
    gold.forEach((c, n) => {
      go(c.ring, 1, tG - 0.3, 0.2);
      c.tGold = tG + n * 0.16;
      go(c.ring, 0, tG + 0.9, 0.3);
    });
    fadeIn(tl, D.tags[k].g, tG - 0.1, 0.35);
    // squared up: the gold to the head of the pile
    const tM = tG + 1.25;
    const rest = pile.filter((c) => !c.gold);
    const next = [...gold, ...rest];
    // a plain swap keeps every other card where it lies
    const swapped = [...pile];
    gold.forEach((c, n) => {
      const s = swapped.indexOf(c);
      [swapped[n], swapped[s]] = [swapped[s], swapped[n]];
    });
    swapped.forEach((c, s) => {
      if (pile[s] !== c) go(c.pos, G.pile(k, s, L.y0, L.pitch), tM, 0.6, "in-out-cubic", s);
    });
    D.piles[k] = swapped;
    void next;
  });

  tl.draw((t) => {
    CATS.forEach((cat, k) => {
      const pile = D.piles[k];
      let n = 0;
      let all = 0;
      for (const c of pile)
        if (c.gold) {
          all++;
          if (t >= c.tGold) n++;
        }
      D.tags[k].n.textContent = `${(n === all ? cat.rate : (cat.rate * n) / all).toFixed(1)}%`;
    });
  });
  return [ask.g];
}

// ================================================================== hidden
export function hidden({ b, t0, tl, A, W, scene, img, cue }) {
  const G = D.G;
  const L = G.OPEN;
  const who = chip(scene, b.speaker.headshot, A, img, W, 26);
  M.appear(tl, who, t0 + 0.2, { dur: 0.5, y: 16 });

  // a strip over every free-text field, pile by pile
  const tC = cue(b.cover);
  const all = D.piles.flatMap((pile, k) => pile.map((c, s) => ({ c, k, s })));
  all.forEach(({ c, k, s }) => {
    c.strip = { on: tC + 0.3 * k + (0.7 * s) / 93, off: Infinity };
  });
  // run through again: a ripple down each pile
  const tA = cue(b.again);
  all.forEach(({ c, k, s }) => {
    const at = tA + 0.12 * k + 0.045 * Math.floor(s / 6) + 0.012 * (s % 6);
    go(c.sc, 1.14, at, 0.12, "out-quad");
    go(c.sc, 1, at + 0.12, 0.2, "in-out-quad");
  });

  // five cards change piles: 2.1% of 216, to the nearest card
  const tM = cue(b.moved);
  fadeOut(tl, who, tM - 0.6, 0.3);
  const note = tent(scene, W, "Dropdown reason alone", "", { h: 236 });
  note.q.textContent = "";
  const big = M.el("span", { text: "2.1%" }, note.q);
  Object.assign(big.style, { color: "var(--video-accent)", fontWeight: "400" });
  note.q.append(" of events reassigned to a different category");
  Object.assign(note.q.style, { fontSize: "40px", width: `${W - 150}px`, whiteSpace: "nowrap" });
  const hold = type(
    note.g,
    "Offer rates moved by less than half a percentage point",
    34,
    150,
    W - 150,
    {
      size: 36,
      color: "var(--video-text-2)",
      nowrap: true,
    },
  );
  hide(hold);
  setDown(tl, note.g, tM - 0.25);
  const tX = cue(b.cross);
  const plain = (k) => D.piles[k].map((c, s) => ({ c, s })).filter(({ c }) => !c.gold);
  const pick = (k, slots) => slots.map((s) => plain(k).find((x) => x.s === s)).filter(Boolean);
  const moves = [
    ...pick(1, [39, 57, 76]).map((x, n) => ({ ...x, from: 1, to: 2, slot: CATS[2].cards + n })),
    ...pick(2, [20, 43]).map((x, n) => ({ ...x, from: 2, to: 1, slot: CATS[1].cards + n })),
  ];
  D.moves = moves;
  moves.forEach((m, n) => {
    go(m.c.ring, 1, tM + 0.12 * n, 0.25, "out-cubic");
    go(m.c.pos, G.pile(m.to, m.slot, L.y0, L.pitch), tX + 0.16 * n, 0.85, "in-out-cubic", m.slot);
  });

  // the offer rates hold
  const tH = cue(b.hold);
  fadeIn(tl, hold, tH - 0.2, 0.4);
  D.tags.forEach(({ g }, k) =>
    tl.to(g, { scale: 1.07 }, tH + 0.45 + 0.08 * k, { dur: 0.22, ease: "out-quad", yoyo: true }),
  );
  D.note = note.g;
  return [];
}

// ================================================================== table
export function table({ b, t0, tl, W, scene, cue }) {
  const G = D.G;
  const L = G.OPEN;
  // the strips come off and the five go back: the full two-field sort again
  fadeOut(tl, D.note, t0 - 0.25, 0.3);
  D.piles.forEach((pile, k) =>
    pile.forEach((c, s) => (c.strip.off = t0 + 0.1 + 0.2 * k + (0.5 * s) / 93)),
  );
  D.moves.forEach((m, n) => {
    go(m.c.pos, G.pile(m.from, m.s, L.y0, L.pitch), t0 + 0.2 + 0.08 * n, 0.75, "in-out-cubic", m.s);
    go(m.c.ring, 0, t0 + 0.7, 0.3);
  });

  // the smallest pile holds; the others stand back
  const tS0 = cue(b.smallest);
  fadeIn(tl, D.heads.map((h) => h.share), tS0 - 0.1, 0.4, 0.15);
  tl.to(D.heads[0].share, { color: "var(--video-accent)" }, tS0 + 0.5, { dur: 0.3 });
  const tS = cue(b.receives);
  const tU = cue(b.list) - 0.5;
  [1, 2].forEach((k) => {
    go(D.catDim[k], 0.3, tS, 0.5);
    go(D.catDim[k], 1, tU, 0.5);
    tl.to([D.heads[k].g, D.tags[k].g], { opacity: 0.3 }, tS, { dur: 0.5 });
    tl.to([D.heads[k].g, D.tags[k].g], { opacity: 1 }, tU, { dur: 0.5 });
  });
  const tO = cue(b.offers);
  tl.to(D.tags[0].g, { scale: 1.1 }, tO - 0.1, { dur: 0.28, ease: "out-quad", yoyo: true });

  // the dropdown's five reasons, each ruled to its pile
  const cw = 196;
  const cg = (W - 60 - 5 * cw) / 4;
  const cx = (k) => 30 + k * (cw + cg) + cw / 2;
  const chips = REASONS.map((r, k) => {
    const g = box(scene, cx(k) - cw / 2, 20, cw, 152, {
      border: "2px solid var(--rule)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
    });
    g.classList.add("page");
    const d = M.el("div", { text: r }, g);
    Object.assign(d.style, {
      fontSize: "30px",
      lineHeight: "1.16",
      textAlign: "center",
      padding: "0 10px",
      textWrap: "balance",
    });
    M.set(g, { transformOrigin: "50% 50%" });
    hide(g);
    return g;
  });
  const tL = cue(b.list) - 0.15;
  chips.forEach((g, k) => setDown(tl, g, tL + 0.13 * k));

  const lay = M.layer(scene, 0, 0);
  const svg = M.svg("svg", { width: W, height: 300, viewBox: `0 0 ${W} 300` }, lay);
  Object.assign(svg.style, { position: "absolute", left: "0", top: "0", overflow: "visible" });
  const mid = (k) => G.px(k) + G.pw / 2;
  // [reason, pile, where it lands across the pile's head, weight]: figure 2
  const ROUTES = [
    [1, 1, -70, 6],
    [2, 1, 0, 5],
    [2, 2, -80, 2.5],
    [3, 2, -10, 6],
    [4, 2, 60, 6],
    [0, 0, 0, 6],
  ];
  const y0 = 174;
  const y1 = L.head - 12;
  const lines = ROUTES.map(([r, k, dx, w]) => {
    const x0 = cx(r) + (r === 2 ? (k === 1 ? -14 : 14) : 0);
    const x1 = mid(k) + dx;
    const p = M.svg(
      "path",
      { d: `M ${x0} ${y0} C ${x0} ${y0 + 62}, ${x1} ${y1 - 62}, ${x1} ${y1}` },
      svg,
    );
    Object.assign(p.style, {
      fill: "none",
      stroke: k === 0 ? "var(--video-accent)" : "var(--rule)",
      strokeWidth: `${w}px`,
      strokeLinecap: "round",
    });
    return p;
  });
  M.prepDraw(lines);
  const tR = cue(b.route);
  const ink = lines.slice(0, 5);
  M.drawOn(tl, ink, tR - 1.9, 0.6, 0.22, "in-out-cubic");
  M.drawOn(tl, [lines[5]], tR, 0.7, 0, "in-out-cubic");
  const band = D.band;
  tl.to(band[2], { scale: 1.3 }, tR + 0.6, { dur: 0.25, ease: "out-quad", yoyo: true });

  return [
    D.table.el,
    ...D.heads.map((h) => h.g),
    ...D.tags.map((x) => x.g),
    ...band,
    ...chips,
    lay,
  ];
}
