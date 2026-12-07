// The scenes of "What the Chamber Still Carries, Explained": the poster's
// changeover costs and its re-sequencing result, drawn rather than cropped.
// `prices` and `replay` are one touchscreen panel (the same build, two states):
// a fingertip works its controls and the display redraws with the poster's own
// values. Every number on screen is the poster's.

import * as M from "./kit/motion/motion.js";
import { text } from "./kit/beats.js";

const INK = "var(--video-text)";
const GOLD = "var(--video-accent)";
const GROUND = "var(--video-ground)";
const MUTED = "var(--muted)";
const HAIR = "var(--hairline)";
const RULE = "var(--rule)";

// a box: an absolutely placed div at (x, y), w x h, styled
const box = (parent, x, y, w, h, style = {}) => {
  const d = M.el("div", { class: "layer" }, parent);
  Object.assign(d.style, { width: `${w}px`, height: `${h}px`, boxSizing: "border-box", ...style });
  M.set(d, { x, y });
  return d;
};

// a line of type at (x, y), w wide, aligned
const type = (
  parent,
  s,
  x,
  y,
  w,
  { size = 32, weight = 400, align = "left", color = INK, ...rest } = {},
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

const kicker = (parent, s, x, y, w) =>
  type(parent, s, x, y, w, {
    size: 30,
    weight: 600,
    color: "var(--video-accent-2)",
    letterSpacing: "0.08em",
    textTransform: "uppercase",
  });

// ------------------------------------------------------------ the fingertip
// an arrow pointer, tip at its layer's origin, and a ring that rings out on a press
function finger(scene, tl) {
  const cur = M.layer(scene, 0, 0);
  const s = M.svg("svg", { width: 60, height: 76, viewBox: "-3 -3 46 58" }, cur);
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
  Object.assign(s.style, { position: "absolute", left: "-2px", top: "-2px", overflow: "visible" });
  M.set(cur, { opacity: 0 });
  const rings = [];
  return {
    el: cur,
    rings,
    // glide to (x, y), arriving at t
    move(x, y, t, dur = 0.6) {
      tl.to(cur, { x, y }, t - dur, { dur, ease: "in-out-cubic" });
    },
    enter(x, y, t) {
      tl.set(cur, { x: x + 120, y: y + 90 }, 0);
      tl.to(cur, { x, y, opacity: 1 }, t, { dur: 0.6, ease: "out-cubic" });
    },
    // a tap at the pointer's tip at t
    press(x, y, t) {
      const r = M.layer(scene, x - 40, y - 40);
      M.el("div", {}, r).style.cssText =
        `width:80px;height:80px;border-radius:50%;border:3px solid ${INK};box-sizing:border-box`;
      M.set(r, { opacity: 0, scale: 0.3, transformOrigin: "50% 50%" });
      tl.to(r, { opacity: 0.8, scale: 0.5 }, t, { dur: 0.05 });
      tl.to(r, { opacity: 0, scale: 1.4 }, t + 0.05, { dur: 0.5, ease: "out-cubic" });
      tl.to(cur, { scale: 0.86 }, t - 0.05, { dur: 0.08 });
      tl.to(cur, { scale: 1 }, t + 0.12, { dur: 0.15 });
      rings.push(r);
    },
  };
}

// --------------------------------------------------------------- the panel
// the touchscreen: three labelled controls on the left, a display on the
// right. Coordinates come back in scene px.
function panel(scene, b, { W, H }) {
  const pw = Math.min(1620, W - 120);
  const ph = Math.min(780, H - 100);
  const px = (W - pw) / 2;
  const py = (H - ph) / 2;
  const root = M.layer(scene, px, py);
  box(root, 0, 0, pw, ph, { border: `3px solid ${RULE}`, background: GROUND });
  const cx = 70;
  const cw = 520;
  const targets = b.targets ?? ["W", "Mo", "Nb", "Ti", "Ni", "V"];

  // In chamber: six tabs, a sliding selection block behind them
  const tabsY = 140;
  const tw = (cw - 5 * 8) / 6;
  const tabsLabel = kicker(root, "In chamber", cx, tabsY - 52, cw);
  const tabSel = box(root, cx, tabsY, tw, 80, { border: `3px solid ${INK}`, background: HAIR });
  M.set(tabSel, { opacity: 0 });
  const tabs = targets.map((t, i) => {
    const x = cx + i * (tw + 8);
    box(root, x, tabsY, tw, 80, { border: `2px solid ${MUTED}` });
    type(root, t, x, tabsY + 18, tw, { size: 36, align: "center" });
    return { x: px + x + tw / 2, y: py + tabsY + 40, rx: x };
  });
  const tabGroup = [tabsLabel];

  // Order: a two-way toggle
  const togY = 380;
  const sw = cw / 2;
  const orderLabel = kicker(root, "Order", cx, togY - 52, cw);
  box(root, cx, togY, cw, 80, { border: `2px solid ${MUTED}` });
  const togSel = box(root, cx, togY, sw, 80, { border: `3px solid ${INK}`, background: HAIR });
  const sides = ["As booked", "Re-sequenced"].map((s, i) => {
    type(root, s, cx + i * sw, togY + 21, sw, { size: 32, align: "center" });
    return { x: px + cx + i * sw + sw / 2, y: py + togY + 40, rx: cx + i * sw };
  });

  // Span: a slider with two stops
  const slY = 620;
  const spanLabel = kicker(root, "Span", cx, slY - 92, cw);
  const x0 = cx + 30;
  const x1 = cx + cw - 30;
  box(root, x0, slY - 2, x1 - x0, 4, { background: MUTED });
  for (const x of [x0, x1]) box(root, x - 2, slY - 16, 4, 32, { background: MUTED });
  const knob = box(root, x0 - 22, slY - 22, 44, 44, {
    borderRadius: "50%",
    border: `3px solid ${INK}`,
    background: GROUND,
  });
  type(root, "Median week", cx, slY + 38, cw, { size: 30, align: "left" });
  type(root, "All 61 weeks", cx, slY + 38, cw, { size: 30, align: "right" });
  const stops = [x0, x1].map((x) => ({ x: px + x, y: py + slY, rx: x - 22 }));

  // the display
  const dx = cx + cw + 90;
  const dy = 60;
  const dw = pw - dx - 60;
  const dh = ph - 120;
  box(root, dx, dy, dw, dh, { border: `2px solid ${HAIR}` });
  // the greyed-out controls sit under a veil on purpose (grey, below)
  for (const d of root.querySelectorAll("div")) d.setAttribute("data-layout-allow-occlusion", "");
  const display = M.layer(root, dx, dy);

  return {
    root,
    px,
    py,
    tabs,
    tabSel,
    tabGroup,
    sides,
    togSel,
    orderLabel,
    stops,
    knob,
    spanLabel,
    display,
    dw,
    dh,
    // the controls a state doesn't use sit greyed out
    groups: {
      tabs: [tabsY - 60, 100],
      order: [togY - 60, 100],
      span: [slY - 100, 180],
    },
    cx,
    cw,
    ph,
  };
}

// a veil over a control group, so the panel shows which controls are live
function grey(P, name) {
  const [y, h] = P.groups[name];
  const v = box(P.root, P.cx - 20, y, P.cw + 40, h + 30, { background: GROUND });
  v.setAttribute("data-layout-allow-occlusion", "");
  M.set(v, { opacity: 0.62 });
  return v;
}

// ---------------------------------------------------------------- scenes

// line 1: the run before sets part of the next run's cost; the gap between
// two runs fills with the poster's cost terms
export function changeover({ b, t0, tl, W, H, scene, cue }) {
  const root = M.layer(scene, 0, 0);
  const runW = 290;
  const segW = Math.min(210, (W - 160 - 2 * runW) / b.terms.length);
  const total = 2 * runW + segW * b.terms.length;
  const x0 = (W - total) / 2;
  const y = H / 2 - 40;
  const h = 150;

  // the time strip
  const axis = box(root, x0 - 30, y + h + 40, total + 60, 3, { background: RULE });
  const arrow = M.svg("svg", { width: 30, height: 30, viewBox: "0 0 30 30" }, root);
  M.svg("path", { d: "M0 3 L24 15 L0 27", fill: "none", stroke: INK, "stroke-width": 3 }, arrow);
  Object.assign(arrow.style, { position: "absolute", left: "0", top: "0" });
  M.set(arrow, { x: x0 + total + 22, y: y + h + 27 });
  const timeLabel = type(root, "time", x0 + total - 170, y + h + 60, 200, {
    size: 30,
    align: "right",
    color: MUTED,
  });
  M.set([axis, arrow, timeLabel], { opacity: 0 });
  M.appear(tl, [axis, arrow, timeLabel], t0 + 0.2, { dur: 0.5, y: 0 });

  const run = (label, x, at) => {
    const r = M.layer(root, x, y);
    box(r, 0, 0, runW, h, { border: `3px solid ${INK}`, background: HAIR });
    type(r, label, 0, h / 2 - 34, runW, { size: 54, weight: 300, align: "center" });
    M.set(r, { opacity: 0 });
    M.appear(tl, r, at, { dur: 0.5, y: 20 });
    return r;
  };
  // the run, then the run before it
  const next = run("V run", x0 + total - runW, cue(b.at));
  const before = run("W run", x0, cue("before"));

  // the gap's bracket and its name
  const gx = x0 + runW;
  const gw = segW * b.terms.length;
  const br = M.svg("svg", { width: gw, height: 40, viewBox: `0 0 ${gw} 40` }, root);
  const bp = M.svg(
    "path",
    { d: `M2 38 L2 12 L${gw - 2} 12 L${gw - 2} 38`, fill: "none", stroke: GOLD, "stroke-width": 3 },
    br,
  );
  Object.assign(br.style, { position: "absolute", left: "0", top: "0", overflow: "visible" });
  M.set(br, { x: gx, y: y - 56 });
  M.prepDraw([bp]);
  const name = type(root, "Changeover cost", gx, y - 120, gw, {
    size: 40,
    weight: 400,
    align: "center",
    color: GOLD,
  });
  M.set(name, { opacity: 0 });
  const tb = cue("it") + 0.1;
  M.drawOn(tl, [bp], tb, 0.6);
  M.appear(tl, name, tb + 0.2, { dur: 0.5, y: 12 });

  // the terms, in turn
  const segs = b.terms.map(([label, word], i) => {
    const s = M.layer(root, gx + i * segW, y);
    box(s, 4, 10, segW - 8, h - 20, { border: `2px dashed ${RULE}` });
    type(s, label.replace(" ", "\n"), 4, h / 2 - (label.includes(" ") ? 36 : 18), segW - 8, {
      size: 30,
      align: "center",
    });
    M.set(s, { opacity: 0 });
    M.appear(tl, s, cue(word) + (i === 2 ? 0.35 : 0), { dur: 0.45, y: 16 });
    return s;
  });
  return [root, ...segs, next, before];
}

// line 3: the In chamber tabs; the display draws that target's row of the
// cost matrix, the change the voice names lit
export function prices({ b, t0, tl, W, H, scene, cue }) {
  const P = panel(scene, b, { W, H });
  const veils = [grey(P, "order"), grey(P, "span")];
  M.set(P.root, { opacity: 0 });
  M.appear(tl, P.root, t0, { dur: 0.5, scale: 0.98, y: 0 });

  const D = P.display;
  const n = b.targets.length;
  const bw = 92;
  const gap = (P.dw - 80 - n * bw) / (n - 1);
  const base = P.dh - 150;
  const maxH = base - 150;
  const max = 131;
  const title = type(D, "Changeover, minutes", 40, 30, P.dw - 80, { size: 30, color: MUTED });
  const axis = box(D, 30, base, P.dw - 60, 3, { background: RULE });
  const xl = b.targets.map((t, i) =>
    type(D, t, 40 + i * (bw + gap), base + 16, bw, { size: 34, align: "center" }),
  );
  const xt = type(D, "Next target", 40, base + 70, P.dw - 80, {
    size: 30,
    align: "center",
    color: MUTED,
  });

  // each step: tap a tab, the bars redraw to that row
  const steps = b.steps.map((s) => ({ ...s, t: cue(s.at) }));
  const bars = b.targets.map((_, i) => {
    const bar = box(D, 40 + i * (bw + gap), base - maxH, bw, maxH, { background: MUTED });
    M.set(bar, { scaleY: 0, transformOrigin: "50% 100%" });
    const lit = box(D, 40 + i * (bw + gap), base - maxH, bw, maxH, { background: INK });
    M.set(lit, { scaleY: 0, opacity: 0, transformOrigin: "50% 100%" });
    const gold = box(D, 40 + i * (bw + gap), base - maxH, bw, maxH, { background: GOLD });
    M.set(gold, { scaleY: 0, opacity: 0, transformOrigin: "50% 100%" });
    const label = type(D, "", 40 + i * (bw + gap) - 20, base - 50, bw + 40, {
      size: 36,
      align: "center",
    });
    M.set(label, { opacity: 0 });
    // the reading never shows a value in passing: it fades while its bar
    // moves and comes back on the new row's value
    const shown = [];
    steps.forEach((s, k) => {
      const v = b.rows[s.tab][i];
      const at = s.t + 0.1;
      shown.push({ t: at + 0.3, v });
      tl.to([bar, lit, gold], { scaleY: v / max }, at, { dur: 0.7, ease: "in-out-cubic" });
      tl.to(label, { y: base - (v / max) * maxH - 50 }, at, { dur: 0.7, ease: "in-out-cubic" });
      if (k > 0) tl.to(label, { opacity: 0 }, at, { dur: 0.2 });
      tl.to(label, { opacity: 1 }, at + 0.55, { dur: 0.3 });
    });
    const val = (t) => shown.filter((x) => t >= x.t).at(-1)?.v ?? shown[0].v;
    const goldStep = steps.find((s) => s.gold && b.targets.indexOf(s.lit) === i);
    const goldAt = goldStep ? cue(goldStep.lightAt) : Infinity;
    tl.draw((t) => {
      label.textContent = String(val(t));
      label.style.color = t >= goldAt ? GOLD : INK;
    });
    return { bar, lit: goldStep ? gold : lit, label };
  });

  // the lit change: ink on the first step, gold on the step that is the point
  steps.forEach((s, k) => {
    const i = b.targets.indexOf(s.lit);
    const { lit, label } = bars[i];
    const at = cue(s.lightAt);
    tl.to(lit, { opacity: 1 }, at, { dur: 0.4 });
    const off = steps[k + 1]?.t;
    if (off != null) {
      tl.to(lit, { opacity: 0 }, off - 0.2, { dur: 0.3 });
    }
  });

  // the fingertip works the tabs
  const F = finger(scene, tl);
  steps.forEach((s, k) => {
    const tab = P.tabs[b.targets.indexOf(s.tab)];
    const at = s.t - 0.05;
    if (k === 0) F.enter(tab.x + 6, tab.y + 6, Math.max(t0 + 0.1, at - 0.6));
    else F.move(tab.x + 6, tab.y + 6, at - 0.05);
    F.press(tab.x, tab.y, at);
    if (k === 0) {
      tl.set(P.tabSel, { x: tab.rx }, 0);
      tl.to(P.tabSel, { opacity: 1 }, at, { dur: 0.15 });
    } else tl.to(P.tabSel, { x: tab.rx }, at, { dur: 0.3, ease: "out-cubic" });
  });
  // after the last tap the pointer steps aside, off the bars
  F.move(P.px + P.cx + P.cw - 40, P.py + P.ph - 60, steps.at(-1).t + 1.4, 0.8);
  return [P.root, F.el, ...F.rings, ...veils];
}

// line 5: the Order toggle and the Span slider; the display reads the hours
// as booked and as re-sequenced, for the median week, then for all 61 weeks
export function replay({ b, t0, tl, W, H, scene, cue }) {
  const P = panel(scene, { targets: ["W", "Mo", "Nb", "Ti", "Ni", "V"] }, { W, H });
  const veils = [grey(P, "tabs")];
  M.set(P.root, { opacity: 0 });
  M.appear(tl, P.root, t0, { dur: 0.5, scale: 0.98, y: 0 });
  const c = Object.fromEntries(Object.entries(b.cues).map(([k, v]) => [k, cue(v)]));

  const D = P.display;
  const titleWeek = type(D, "Changeover hours, median week", 40, 30, P.dw - 80, {
    size: 30,
    color: MUTED,
  });
  const titleAll = type(D, "Changeover hours, all 61 weeks", 40, 30, P.dw - 80, {
    size: 30,
    color: MUTED,
  });
  M.set(titleAll, { opacity: 0 });
  const lx = 40;
  const bx = 300;
  const bmax = P.dw - bx - 180;
  const rows = [170, 330];
  const bh = 90;
  const names = ["As booked", "Re-sequenced"].map((s, i) =>
    type(D, s, lx, rows[i] + bh / 2 - 20, bx - lx - 20, { size: 34 }),
  );
  box(D, bx - 2, rows[0] - 30, 3, rows[1] + bh - rows[0] + 60, { background: RULE });
  const bars = [MUTED, INK].map((fill, i) => {
    const bar = box(D, bx, rows[i], bmax, bh, { background: fill });
    M.set(bar, { scaleX: 0, transformOrigin: "0 50%" });
    return bar;
  });
  const val = (s, i) => {
    const v = type(D, s, bx + bmax + 24, rows[i] + bh / 2 - 26, 160, { size: 44, weight: 300 });
    M.set(v, { opacity: 0 });
    return v;
  };
  const { week, period } = b;
  const vb = val(`${week.booked} h`, 0);
  const vr = val(`${week.resequenced} h`, 1);
  const pb = val(`${period.booked} h`, 0);
  const pr = val(`${period.resequenced} h`, 1);

  // as booked, the median week
  tl.to(bars[0], { scaleX: 1 }, c.booked, { dur: 0.7, ease: "out-cubic" });
  tl.to(vb, { opacity: 1 }, c.booked + 0.3, { dur: 0.4 });

  // the fingertip: to the toggle, press Re-sequenced
  const F = finger(scene, tl);
  const side = P.sides[1];
  const tTog = c.resequenced - 0.35;
  F.enter(side.x + 10, side.y + 8, Math.max(t0 + 0.3, c.booked - 0.2));
  F.press(side.x, side.y, tTog);
  tl.to(P.togSel, { x: P.sides[1].rx }, tTog, { dur: 0.3, ease: "out-cubic" });
  tl.to(bars[1], { scaleX: week.resequenced / week.booked }, c.resequenced, {
    dur: 0.7,
    ease: "out-cubic",
  });
  tl.to(vr, { opacity: 1 }, c.resequenced + 0.3, { dur: 0.4 });

  // to the slider: drag to all 61 weeks
  const [s0, s1] = P.stops;
  F.move(s0.x + 6, s0.y + 6, c.slider + 0.4, 0.6);
  const tg = c.slider + 0.5;
  F.press(s0.x, s0.y, tg);
  const tDrag = Math.max(tg + 0.3, c.drag);
  tl.to(F.el, { x: s1.x + 6 }, tDrag, { dur: 0.7, ease: "in-out-cubic" });
  tl.to(P.knob, { x: s1.rx }, tDrag, { dur: 0.7, ease: "in-out-cubic" });
  // the display rescales: the week's readings clear, the period's arrive on their words
  tl.to([vb, vr, titleWeek], { opacity: 0 }, tDrag, { dur: 0.3 });
  tl.to(titleAll, { opacity: 1 }, tDrag + 0.4, { dur: 0.4 });
  tl.to(bars[1], { scaleX: 0 }, tDrag, { dur: 0.5, ease: "in-cubic" });
  tl.to(pb, { opacity: 1 }, c.periodBooked, { dur: 0.4 });
  tl.to(bars[1], { scaleX: period.resequenced / period.booked }, c.periodResequenced, {
    dur: 0.8,
    ease: "out-cubic",
  });
  tl.to(pr, { opacity: 1 }, c.periodResequenced + 0.3, { dur: 0.4 });
  // the pointer steps aside, off the display
  F.move(P.px + P.cx + P.cw - 40, P.py + P.ph - 60, c.periodBooked, 0.8);

  // the saving: outlined in gold, its share in gold beneath it
  const f = period.resequenced / period.booked;
  const gx = bx + bmax * f;
  const gw = bmax * (1 - f);
  const save = box(D, gx, rows[1], gw, bh, { border: `4px solid ${GOLD}` });
  M.set(save, { opacity: 0 });
  tl.to(save, { opacity: 1 }, c.periodResequenced + 0.8, { dur: 0.5 });
  const cut = type(D, `−${b.cut}%`, gx - 100, rows[1] + bh + 40, gw + 200, {
    size: 120,
    weight: 300,
    align: "center",
    color: GOLD,
    lineHeight: 1,
  });
  M.set(cut, { opacity: 0 });
  M.appear(tl, cut, c.cut, { dur: 0.6, y: 20, scale: 0.92 });
  return [P.root, F.el, ...F.rings, ...veils];
}

// line 6: the 61 logged weeks, one mark each; 54 fill as improved, the 7 that
// could not improve stay open
export function weeks({ b, t0, tl, W, H, scene, cue }) {
  const root = M.layer(scene, 0, 0);
  const n = b.weeks;
  const gap = 6;
  const mw = Math.min(22, (W - 200 - (n - 1) * gap) / n);
  const total = n * mw + (n - 1) * gap;
  const x0 = (W - total) / 2;
  const y = H / 2 - 100;
  const mh = 170;
  const head = kicker(root, "61 logged weeks", x0, y - 70, total);
  M.set(head, { opacity: 0 });
  M.appear(tl, head, t0 + 0.1, { dur: 0.4, y: 10 });
  const at = cue(b.at);
  const marks = Array.from({ length: n }, (_, i) => {
    const x = x0 + i * (mw + gap);
    const m = box(root, x, y, mw, mh, { border: `2px solid ${RULE}` });
    M.set(m, { opacity: 0 });
    tl.to(m, { opacity: 1 }, t0 + 0.1 + i * 0.008, { dur: 0.3 });
    if (i < b.improved) {
      const fill = box(root, x, y, mw, mh, { background: INK });
      M.set(fill, { opacity: 0, scaleY: 0, transformOrigin: "50% 100%" });
      const t = at + 0.05 + i * 0.018;
      tl.to(fill, { opacity: 1, scaleY: 1 }, t, { dur: 0.35, ease: "out-cubic" });
      return [m, fill];
    }
    return [m];
  }).flat();

  // the two groups, bracketed and named in the poster's words
  const bracket = (xa, xb, label, align, tAt) => {
    const g = M.layer(root, 0, 0);
    box(g, xa, y + mh + 24, xb - xa, 3, { background: RULE });
    box(g, xa, y + mh + 12, 3, 15, { background: RULE });
    box(g, xb - 3, y + mh + 12, 3, 15, { background: RULE });
    const w = 760;
    type(g, label, align === "left" ? xa : xb - w, y + mh + 48, w, { size: 34, align });
    M.set(g, { opacity: 0 });
    M.appear(tl, g, tAt, { dur: 0.5, y: 12 });
    return g;
  };
  const xSplit = x0 + b.improved * (mw + gap) - gap;
  const g1 = bracket(x0, xSplit, `${b.improved} improve`, "left", at + 0.9);
  const g2 = bracket(
    xSplit + gap,
    x0 + total,
    "7 held one target,\nor their windows fixed the order",
    "right",
    at + 1.6,
  );
  return [root, head, ...marks, g1, g2];
}

// line 6, from "follows": a week of runs. The vanadium run in gold; the
// change out of it prices 96 to 131 min; it moves to the end of the week, or
// runs straight into its own campaign at 15 min a change
export function afterV({ b, t0, tl, W, H, scene, cue }) {
  const root = M.layer(scene, 0, 0);
  const c = Object.fromEntries(Object.entries(b.cues).map(([k, v]) => [k, cue(v)]));
  const n = 6;
  const bw = 170;
  const gap = 90;
  const total = n * bw + (n - 1) * gap;
  const x0 = (W - total) / 2;
  const y1 = 200;
  const bh = 110;
  const slot = (i) => x0 + i * (bw + gap);
  const vAt = 2;


  // the runs: hollow, and the vanadium run in gold
  const order = [0, 1, 3, 4, 5]; // the other runs, by their slot before the move
  const others = order.map((i, k) => {
    const r = box(root, slot(i), y1, bw, bh, { border: `3px solid ${RULE}` });
    M.set(r, { opacity: 0 });
    M.appear(tl, r, t0 + 0.15 + k * 0.06, { dur: 0.4, y: 14 });
    return { r, from: i, to: k };
  });
  const v = M.layer(root, slot(vAt), y1);
  box(v, 0, 0, bw, bh, { background: GOLD });
  type(v, "V", 0, bh / 2 - 30, bw, { size: 52, weight: 400, align: "center", color: GROUND });
  M.set(v, { opacity: 0 });
  M.appear(tl, v, t0 + 0.27, { dur: 0.4, y: 14 });

  // the changes between runs: short arrows in each gap
  const arrowAt = (parent, x, y, w) => {
    const s = M.svg("svg", { width: w, height: 30, viewBox: `0 0 ${w} 30` }, parent);
    M.svg(
      "path",
      {
        d: `M8 15 L${w - 10} 15 M${w - 22} 5 L${w - 10} 15 L${w - 22} 25`,
        fill: "none",
        stroke: INK,
        "stroke-width": 3,
      },
      s,
    );
    Object.assign(s.style, { position: "absolute", left: "0", top: "0" });
    M.set(s, { x, y });
    return s;
  };
  const arrows = Array.from({ length: n - 1 }, (_, i) => {
    const a = arrowAt(root, slot(i) + bw, y1 + bh / 2 - 15, gap);
    M.set(a, { opacity: 0 });
    tl.to(a, { opacity: 1 }, t0 + 0.4 + i * 0.05, { dur: 0.3 });
    return a;
  });
  // what the change out of V costs: the poster's V row, every other target
  const outCost = type(
    root,
    `${b.out[0]}–${b.out[1]} min`,
    slot(vAt) + bw - 70,
    y1 + bh + 20,
    gap + 140,
    {
      size: 34,
      align: "center",
      color: INK,
    },
  );
  M.set(outCost, { opacity: 0 });
  M.appear(tl, outCost, c.v + 0.6, { dur: 0.4, y: -10 });

  // V moves to the end of the week; the runs after it close up
  const tm = c.last;
  tl.to(outCost, { opacity: 0 }, tm - 0.2, { dur: 0.3 });
  tl.to(v, { y: y1 - bh - 20 }, tm, { dur: 0.35, ease: "in-out-cubic" });
  tl.to(v, { x: slot(n - 1) }, tm + 0.3, { dur: 0.7, ease: "in-out-cubic" });
  tl.to(v, { y: y1 }, tm + 0.95, { dur: 0.35, ease: "in-out-cubic" });
  // the arrows step out while the runs move, so no run slides through one
  tl.to(arrows, { opacity: 0 }, tm + 0.15, { dur: 0.2 });
  tl.to(arrows, { opacity: 1 }, tm + 1.0, { dur: 0.3 });
  for (const o of others) {
    if (o.to !== o.from)
      tl.to(o.r, { x: slot(o.to) }, tm + 0.35, { dur: 0.6, ease: "in-out-cubic" });
  }
  const endRule = box(root, slot(n - 1) + bw + 30, y1 - 30, 4, bh + 60, { background: RULE });
  const endLabel = type(root, "last in its week", slot(n - 1) - 160, y1 + bh + 20, bw + 190, {
    size: 34,
    align: "right",
  });
  M.set([endRule, endLabel], { opacity: 0 });
  M.appear(tl, [endRule, endLabel], tm + 1.2, { dur: 0.4, y: 0 });

  // or its own campaign: V into V into V, 15 min a change
  const y2 = y1 + bh + 190;
  const camp = M.layer(root, 0, 0);
  const cx0 = (W - (3 * bw + 2 * gap)) / 2;
  for (let i = 0; i < 3; i++) {
    const r = M.layer(camp, cx0 + i * (bw + gap), y2);
    box(r, 0, 0, bw, bh, { background: GOLD });
    type(r, "V", 0, bh / 2 - 30, bw, { size: 52, weight: 400, align: "center", color: GROUND });
    if (i < 2) {
      arrowAt(camp, cx0 + i * (bw + gap) + bw, y2 + bh / 2 - 15, gap);
      type(camp, `${b.campaign} min`, cx0 + i * (bw + gap) + bw - 40, y2 + bh + 16, gap + 80, {
        size: 34,
        align: "center",
      });
    }
  }
  const campLabel = kicker(root, "or its own campaign", cx0, y2 - 60, 3 * bw + 2 * gap);
  M.set([camp, campLabel], { opacity: 0 });
  M.appear(tl, [campLabel, camp], c.campaign, { dur: 0.5, y: 16 });
  return [
    root,
    v,
    ...others.map((o) => o.r),
    ...arrows,
    outCost,
    endRule,
    endLabel,
    camp,
    campLabel,
  ];
}
