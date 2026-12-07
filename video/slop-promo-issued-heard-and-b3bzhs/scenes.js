// The Department of Policy Settings as a machine that runs: four stations down
// the frame on one spine (the paper and its window, the submissions tray, the
// shelf of questions on notice with its clock, the box the answers are filed
// in). One consultation goes through it in gold, a station a line (issue,
// submissions, notice, answered), and then every document on the ledger runs
// through at once (all), the gold pieces shrinking into their own marks first.
//
// The machine is built once and shared: every scene but the last returns
// nothing, so nothing clears between lines, and `all` returns the lot.
// data.json is written by make-data.py beside this file (every Department
// document with its publishedAt; its counts are facts.json's).

import * as M from "./kit/motion/motion.js";
import { text, figure } from "./kit/beats.js";

export async function load() {
  return fetch("data.json").then((r) => r.json());
}

const style = (el, s) => Object.assign(el.style, s);

// the stage's inks, resolved, so colours can tween
const inks = (S) => {
  const cs = getComputedStyle(S.root);
  const v = (k) => cs.getPropertyValue(k).trim();
  return {
    text: v("--video-text"),
    text2: v("--video-text-2"),
    accent: v("--video-accent"),
    rule: v("--rule"),
    muted: v("--muted"),
    hairline: v("--hairline"),
    ground: v("--video-ground"),
  };
};

const M_ = {}; // the machine, shared by the scenes

// one station's furniture: a <g> for its linework and a div for its type,
// dimmed together
function station(svgRoot, scene, k) {
  const g = M.svg("g", {}, svgRoot);
  const d = M.layer(scene, 0, 0);
  M.set([g, d], { opacity: 0 });
  return { g, d, k };
}

// an SVG text, in the stage's face
function stext(parent, s, x, y, { size = 34, weight = 400, fill, anchor = "middle" } = {}) {
  const t = M.svg(
    "text",
    { x, y, "text-anchor": anchor, "font-size": size, "font-weight": weight, fill, text: s },
    parent,
  );
  style(t, { fontFamily: "Public Sans" });
  return t;
}

// a page: an A-ratio sheet with ruled lines, top-left at (x, y), w wide
function pageIcon(parent, x, y, w, stroke, sw) {
  const g = M.svg("g", {}, parent);
  const h = w * 1.414;
  M.svg(
    "rect",
    {
      x,
      y,
      width: w,
      height: h,
      fill: "none",
      stroke,
      "stroke-width": sw,
      "stroke-linejoin": "round",
    },
    g,
  );
  const lines = [0.2, 0.34, 0.48, 0.62, 0.76];
  const d = lines
    .map(
      (f, i) =>
        `M ${x + w * 0.18} ${y + h * f} H ${x + w * (i === 0 ? 0.62 : i === 4 ? 0.58 : 0.82)}`,
    )
    .join(" ");
  M.svg("path", { d, stroke, "stroke-width": Math.max(1.5, sw * 0.7), fill: "none" }, g);
  return g;
}

// a filing box: a front face and the rim of its open top
function boxIcon(parent, x, y, w, h, stroke, sw) {
  const g = M.svg("g", {}, parent);
  const r = Math.max(4, w * 0.05);
  M.svg(
    "path",
    {
      d: `M ${x} ${y} L ${x + r} ${y - r * 1.6} H ${x + w - r} L ${x + w} ${y}`,
      stroke,
      "stroke-width": sw,
      fill: "none",
      "stroke-linejoin": "round",
    },
    g,
  );
  M.svg("rect", { x, y, width: w, height: h, fill: "none", stroke, "stroke-width": sw }, g);
  return g;
}

// a big count with its label, in a column
function counter(parent, x, y, w, label, ink) {
  const box = text(parent, "count", "", { width: `${w}px`, textAlign: "center" });
  const num = M.el("div", { text: "0" }, box);
  style(num, {
    fontSize: "128px",
    fontWeight: "300",
    lineHeight: "1",
    fontVariantNumeric: "tabular-nums",
    color: ink.text,
  });
  const lab = M.el("div", { text: label }, box);
  style(lab, { marginTop: "10px", fontSize: "36px", fontWeight: "400", color: ink.text });
  M.set(box, { x, y, opacity: 0 });
  return { box, num };
}

// ------------------------------------------------------------------ issue
export function issue({ b, t0, tl, S, T, W, H, scene, cue }) {
  const ink = inks(S);
  const top = 30;
  const rowH = (H - top - 10) / 4;
  const Y = (k) => top + k * rowH;
  const X0 = 170;
  const X1 = W - 50;
  const spineX = 100;
  Object.assign(M_, { ink, Y, rowH, X0, X1, W, H, els: [] });

  const svg = M.svg("svg", { width: W, height: H, class: "layer" }, scene);
  style(svg, { overflow: "visible" });
  M_.svg = svg;
  M_.els.push(svg);
  const st = [0, 1, 2, 3].map((k) => station(svg, scene, k));
  M_.st = st;
  M_.els.push(...st.map((s) => s.d));

  // the spine, drawing down through the four stations' nodes
  const tFrame = t0 + 0.1;
  const spine = M.svg(
    "path",
    {
      d: `M ${spineX} ${Y(0) + 26} V ${Y(3) + 26}`,
      stroke: ink.rule,
      "stroke-width": 3,
      fill: "none",
    },
    svg,
  );
  M.prepDraw([spine]);
  M.drawOn(tl, [spine], tFrame, 1.4, 0, "in-out-cubic");
  const labels = ["Consultation paper", "Submissions", "Taken on notice", "Answers"];
  M_.nodes = st.map((s, k) => {
    const at = tFrame + (1.4 * k) / 3;
    const node = M.svg(
      "circle",
      { cx: spineX, cy: Y(k) + 26, r: 15, fill: ink.ground, stroke: ink.rule, "stroke-width": 3 },
      svg,
    );
    M.set(node, { opacity: 0 });
    tl.to(node, { opacity: 1 }, at, { dur: 0.25 });
    const lab = text(s.d, "station-label", labels[k], {
      fontSize: "34px",
      fontWeight: "600",
      letterSpacing: "0.06em",
      textTransform: "uppercase",
      color: ink.text2,
      whiteSpace: "nowrap",
    });
    M.set(lab, { x: X0, y: Y(k) + 4 });
    tl.to(s.g, { opacity: 0.3 }, at, { dur: 0.3 });
    tl.to(s.d, { opacity: 0.3 }, at, { dur: 0.3 });
    return node;
  });
  // a station lights: its group and type up, its node gold
  M_.light = (k, t, level = 1) => {
    tl.to([st[k].g, st[k].d], { opacity: level }, t, { dur: 0.4 });
    if (level === 1) tl.to(M_.nodes[k], { fill: ink.accent, stroke: ink.accent }, t, { dur: 0.3 });
    else tl.to(M_.nodes[k], { fill: ink.ground, stroke: ink.rule }, t, { dur: 0.3 });
  };

  // every station's furniture, drawn on with the spine
  const furn = [];
  // 1: the window, shut
  const wx = 330;
  const wy = Y(0) + 248;
  const ww = X1 - wx;
  const wh = 112;
  Object.assign(M_, { wx, wy, ww, wh });
  const wText = M.svg("g", {}, st[0].g);
  stext(wText, b.paper.closes[0], wx + ww / 2, wy + 44, { size: 32, fill: ink.text2 });
  stext(wText, b.paper.closes[1], wx + ww / 2, wy + 88, { size: 36, fill: ink.text });
  M_.wText = wText;
  const shutters = [0, 1].map((i) =>
    M.svg(
      "rect",
      {
        x: wx + (i * ww) / 2,
        y: wy,
        width: ww / 2,
        height: wh,
        fill: ink.ground,
        stroke: ink.rule,
        "stroke-width": 2,
      },
      st[0].g,
    ),
  );
  shutters.forEach((r, i) => style(r, { transformOrigin: i ? "100% 50%" : "0% 50%" }));
  // a pull on each shutter, at the meeting edge
  const pulls = [0, 1].map((i) =>
    M.svg(
      "path",
      {
        d: `M ${wx + ww / 2 + (i ? 16 : -16)} ${wy + wh / 2 - 22} v 44`,
        stroke: ink.rule,
        "stroke-width": 3,
        fill: "none",
      },
      st[0].g,
    ),
  );
  const frame = M.svg(
    "rect",
    { x: wx, y: wy, width: ww, height: wh, fill: "none", stroke: ink.rule, "stroke-width": 3 },
    st[0].g,
  );
  furn.push(frame);
  M_.shutters = shutters;
  M_.pulls = pulls;
  M_.window = [frame, ...shutters, ...pulls, wText];

  // 2: the tray, open at the top
  const ty0 = Y(1) + 62;
  const ty1 = Y(1) + rowH - 8;
  const tray = M.svg(
    "path",
    {
      d: `M ${X0 - 14} ${ty0} h 14 V ${ty1} H ${X1} V ${ty0} h 14`,
      stroke: ink.rule,
      "stroke-width": 3,
      fill: "none",
      "stroke-linejoin": "round",
    },
    st[1].g,
  );
  furn.push(tray);
  Object.assign(M_, { ty0, ty1 });

  // 3: three shelves on brackets, and the clock
  const shelfX1 = 680;
  const shelves = [0, 1, 2].map((r) => Y(2) + 150 + r * 82);
  M_.shelves = shelves;
  M_.shelfX1 = shelfX1;
  for (const y of shelves) {
    const p = M.svg(
      "path",
      {
        d: `M ${X0} ${y} H ${shelfX1} M ${X0 + 40} ${y} v 18 M ${shelfX1 - 40} ${y} v 18`,
        stroke: ink.rule,
        "stroke-width": 3,
        fill: "none",
      },
      st[2].g,
    );
    furn.push(p);
  }
  const ccx = 880;
  const ccy = Y(2) + 165;
  const cr = 88;
  Object.assign(M_, { ccx, ccy, cr });
  const face = M.svg(
    "circle",
    { cx: ccx, cy: ccy, r: cr, fill: "none", stroke: ink.rule, "stroke-width": 3 },
    st[2].g,
  );
  furn.push(face);
  const ticks = Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * Math.PI * 2;
    const r0 = i % 3 ? cr - 12 : cr - 20;
    return `M ${ccx + Math.sin(a) * r0} ${ccy - Math.cos(a) * r0} L ${ccx + Math.sin(a) * (cr - 4)} ${ccy - Math.cos(a) * (cr - 4)}`;
  }).join(" ");
  M.svg("path", { d: ticks, stroke: ink.rule, "stroke-width": 3, fill: "none" }, st[2].g);
  const hour = M.svg(
    "line",
    { stroke: ink.text, "stroke-width": 6, "stroke-linecap": "round" },
    st[2].g,
  );
  const minute = M.svg(
    "line",
    { stroke: ink.text, "stroke-width": 4, "stroke-linecap": "round" },
    st[2].g,
  );
  M.svg("circle", { cx: ccx, cy: ccy, r: 7, fill: ink.text }, st[2].g);
  // the clock's hands read a time in hours, set per frame from the runs the
  // later scenes add: [t start, t end, hours from, hours to, ease]
  M_.runs = [];
  const handAt = (t) => {
    let h = 10; // ten o'clock at rest
    for (const [a, z, h0, h1, e] of M_.runs) {
      if (t >= z) h = h1;
      else if (t > a) h = M.lerp(h0, h1, M.ease(e)((t - a) / (z - a)));
    }
    return h;
  };
  tl.draw((t) => {
    const h = handAt(t);
    const ah = (h / 12) * Math.PI * 2;
    const am = (h % 1) * Math.PI * 2;
    hour.setAttribute("x1", ccx);
    hour.setAttribute("y1", ccy);
    hour.setAttribute("x2", ccx + Math.sin(ah) * cr * 0.5);
    hour.setAttribute("y2", ccy - Math.cos(ah) * cr * 0.5);
    minute.setAttribute("x1", ccx);
    minute.setAttribute("y1", ccy);
    minute.setAttribute("x2", ccx + Math.sin(am) * cr * 0.78);
    minute.setAttribute("y2", ccy - Math.cos(am) * cr * 0.78);
  });

  // 4: the box the answers are filed in
  const bx = X0;
  const by = Y(3) + 150;
  const bw = X1 - X0;
  const bh = rowH - 160;
  Object.assign(M_, { bx, by, bw, bh });
  M_.box = boxIcon(st[3].g, bx, by, bw, bh, ink.rule, 3);
  furn.push(...M_.box.children);

  M.prepDraw(furn);
  furn.forEach((p, i) => M.drawOn(tl, [p], tFrame + 0.2 + i * 0.12, 0.6, 0, "out-cubic"));

  // ---- station 1 lights: the paper drops in, then the window opens
  const tLight = Math.max(tFrame + 0.4, T.start(b.line));
  M_.light(0, tLight);
  const tPaper = cue(b.at);
  const paper = pageIcon(st[0].g, X0, Y(0) + 72, 120, ink.accent, 4);
  M.set(paper, { opacity: 0 });
  tl.fromTo(paper, { opacity: 0, y: -50 }, { opacity: 1, y: 0 }, tPaper - 0.1, {
    dur: 0.5,
    ease: "out-cubic",
  });
  M_.paper = paper;
  const title = text(st[0].d, "paper-title", b.paper.title, {
    width: `${X1 - wx}px`,
    fontSize: "42px",
    fontWeight: "300",
    lineHeight: "1.15",
    color: ink.text,
    textWrap: "balance",
  });
  M.set(title, { x: wx, y: Y(0) + 64 });
  M.appear(tl, title, tPaper + 0.25, { dur: 0.5 });
  const issued = text(st[0].d, "paper-issued", "", {
    fontSize: "34px",
    fontWeight: "400",
    color: ink.text2,
    whiteSpace: "nowrap",
  });
  const [pre, time] = b.paper.issued.split(/, (?=\d)/);
  issued.append(`${pre}, `);
  const timeSpan = M.el("span", { text: time }, issued);
  M.set(issued, { x: wx, y: Y(0) + 64 + title.offsetHeight + 12 });
  M.appear(tl, issued, cue(b.issues, tPaper + 0.6), { dur: 0.5 });
  M_.timeSpan = timeSpan;
  M_.paperText = [title, issued];

  // the shutters slide apart on "window"
  const tOpen = cue(b.window);
  tl.to(shutters, { scaleX: 0 }, tOpen - 0.1, { dur: 0.7, ease: "in-out-cubic" });
  tl.to(pulls[0], { x: -ww / 2 + 22 }, tOpen - 0.1, { dur: 0.7, ease: "in-out-cubic" });
  tl.to(pulls[1], { x: ww / 2 - 22 }, tOpen - 0.1, { dur: 0.7, ease: "in-out-cubic" });
  tl.to(frame, { stroke: ink.accent }, tOpen + 0.3, { dur: 0.4 });
  M_.frame = frame;
  return [];
}

// ------------------------------------------------------------ submissions
export function submissions({ b, t0, tl, S, T, scene, cue }) {
  const { ink, st, X0, X1, ty0, wx, wy, ww, wh } = M_;
  const tLight = T.start(b.line) - 0.05;
  M_.light(1, tLight);
  M_.light(0, tLight, 0.5);

  const pitch = 50;
  const sh = 44;
  const sw = X1 - X0 - 40;
  const sx = X0 + 20;
  const sy0 = ty0 + 12;
  const tIn = cue(b.at) + 0.1;
  const slips = b.slips.map((s, k) => {
    const gold = k === 0;
    const slip = text(st[1].d, "slip", "", {
      width: `${sw}px`,
      height: `${sh}px`,
      boxSizing: "border-box",
      border: `2px solid ${gold ? ink.accent : ink.rule}`,
      background: ink.ground,
      padding: "0 18px",
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      fontSize: "34px",
      fontWeight: "400",
      color: gold ? ink.accent : ink.text,
      whiteSpace: "nowrap",
      transformOrigin: "50% 50%",
    });
    slip.setAttribute("data-layout-allow-overlap", "");
    const name = M.el("span", { text: s.title }, slip);
    const y = sy0 + k * pitch;
    // each drops out of the open window into its place in the tray
    const at = tIn + k * 0.3;
    tl.fromTo(
      slip,
      { x: wx + ww / 2 - sw / 2, y: wy + wh / 2 - sh / 2, scale: 0.55, opacity: 0 },
      { x: sx, y, scale: 1, opacity: 1 },
      at,
      { dur: 0.55, ease: "out-cubic" },
    );
    let tag = null;
    if (s.time) {
      tag = M.el("span", { text: s.time }, slip);
      style(tag, { fontSize: "34px", fontWeight: "500", color: ink.accent });
      M.set(tag, { opacity: 0 });
      tl.to(tag, { opacity: 1 }, cue(b.first) - 0.05, { dur: 0.4 });
    }
    return { slip, name, tag, x: sx, y, w: sw, h: sh };
  });
  // the paper's own time lights with the first submission's
  tl.to(M_.timeSpan, { color: ink.accent }, cue(b.first) - 0.05, { dur: 0.4 });
  M_.slips = slips;
  return [];
}

// ----------------------------------------------------------------- notice
export function notice({ b, tl, S, T, cue }) {
  const { ink, st, X0, shelves, ccx, ccy, cr } = M_;
  const tLight = T.start(b.line) - 0.05;
  M_.light(2, tLight);
  M_.light(1, tLight, 0.5);

  // under the clock: where the questions were asked
  const cap = text(st[2].d, "clock-cap", b.hearing, {
    width: "340px",
    textAlign: "center",
    fontSize: "34px",
    fontWeight: "400",
    color: ink.text,
  });
  M.set(cap, { x: ccx - 170, y: ccy + cr + 20 });
  M.appear(tl, cap, tLight + 0.3, { dur: 0.5 });
  M_.cap = cap;

  // the questions set down on the shelves, two to a shelf
  const tw = 240;
  const th = 62;
  const tAsk = cue(b.ask);
  const tickets = b.tickets.map((ref, k) => {
    const x = X0 + (k % 2) * (tw + 20);
    const y = shelves[Math.floor(k / 2)] - th - 3;
    const tk = text(st[2].d, "ticket", ref, {
      width: `${tw}px`,
      height: `${th}px`,
      lineHeight: `${th - 4}px`,
      boxSizing: "border-box",
      textAlign: "center",
      border: `2px solid ${ink.rule}`,
      background: ink.ground,
      fontSize: "34px",
      fontWeight: "500",
      color: ink.text,
      transformOrigin: "50% 50%",
    });
    tk.setAttribute("data-layout-allow-overlap", "");
    M.set(tk, { x, y, opacity: 0 });
    tl.fromTo(tk, { opacity: 0, y: y - 40 }, { opacity: 1, y }, tAsk + k * 0.28, {
      dur: 0.4,
      ease: "out-cubic",
    });
    return { el: tk, x, y, w: tw, h: th };
  });
  // they are the ones to follow from here: gold on "questions"
  tl.to(
    tickets.map((t) => t.el),
    { borderColor: ink.accent, color: ink.accent },
    cue(b.questions) - 0.05,
    { dur: 0.35, stagger: 0.05 },
  );
  // and on "notice" the clock starts
  const tRun = cue(b.notice);
  M_.tRun = tRun;
  M_.tickets = tickets;
  return [];
}

// --------------------------------------------------------------- answered
export function answered({ b, tl, S, T, cue }) {
  const { ink, st, bx, by, bw, bh, ccx, ccy, cr } = M_;
  const tLight = T.start(b.line) - 0.15;
  M_.light(3, tLight);

  // the clock runs from "notice" to the next day
  const tDay = cue(b.day);
  M_.runs.push([M_.tRun, tDay + 0.2, 10, 13, "in-out-quad"]);
  // and its caption turns to the day the answers were published
  const cap2 = text(st[2].d, "clock-cap", `Answered\n${b.date}`, {
    width: "340px",
    textAlign: "center",
    fontSize: "34px",
    fontWeight: "400",
    lineHeight: "1.25",
    whiteSpace: "pre-line",
    color: ink.accent,
  });
  M.set(cap2, { x: ccx - 170, y: ccy + cr + 18, opacity: 0 });
  tl.to(M_.cap, { opacity: 0 }, tDay - 0.1, { dur: 0.25 });
  tl.to(cap2, { opacity: 1 }, tDay + 0.1, { dur: 0.35 });
  M_.cap2 = cap2;

  // each question is stamped where it waits, in turn
  const tSix = cue(b.at);
  const tk = M_.tickets;
  tk.forEach((t, k) => {
    const mark = M.el("div", { text: "ANSWERED" }, t.el);
    style(mark, {
      position: "absolute",
      inset: "5px 14px",
      border: `3px solid ${ink.accent}`,
      background: ink.ground,
      color: ink.accent,
      fontSize: "32px",
      fontWeight: "600",
      letterSpacing: "0.06em",
      lineHeight: "40px",
      textAlign: "center",
      rotate: "-4deg",
      transformOrigin: "50% 50%",
    });
    const at = tSix + 0.05 + k * 0.22;
    tl.fromTo(mark, { opacity: 0, scale: 1.35 }, { opacity: 1, scale: 1 }, at, {
      dur: 0.18,
      ease: "in-quad",
    });
  });

  // then all six go down into the box together, and the box takes its name
  const tFly = Math.max(tSix + 0.05 + tk.length * 0.22 + 0.2, tDay - 0.2);
  tk.forEach((t, k) => {
    const tx = bx + bw / 2 - t.w / 2 + (k - 2.5) * 70;
    tl.to(t.el, { x: tx, y: by + 30, scale: 0.6 }, tFly + k * 0.05, {
      dur: 0.55,
      ease: "in-out-cubic",
    });
    tl.to(t.el, { opacity: 0 }, tFly + k * 0.05 + 0.4, { dur: 0.2 });
  });
  const tRec = tFly + 0.65;
  tl.to([...M_.box.children], { stroke: ink.accent }, tRec, { dur: 0.4 });
  const label = text(st[3].d, "box-label", "", { width: `${bw}px`, textAlign: "center" });
  const l1 = M.el("div", { text: b.folder[0] }, label);
  style(l1, { fontSize: "48px", fontWeight: "300", color: ink.accent, lineHeight: "1.2" });
  const l2 = M.el("div", { text: b.folder[1] }, label);
  style(l2, { fontSize: "34px", fontWeight: "400", color: ink.text2, marginTop: "12px" });
  M.set(label, { x: bx, y: by + (bh - 120) / 2 });
  M.appear(tl, label, tRec + 0.05, { dur: 0.45 });
  M_.boxLabel = label;
  return [];
}

// -------------------------------------------------------------------- all
export function all({ b, t0, tl, S, T, A, W, cue }) {
  const D = A.data;
  const { ink, st, X0, X1, Y, ty0, bx, by, bw, bh, ccx, ccy, cr } = M_;
  const tClear = t0 + 0.15;
  // every station up, every node back to ink
  for (let k = 0; k < 4; k++) {
    tl.to([st[k].g, st[k].d], { opacity: 1 }, tClear, { dur: 0.4 });
    tl.to(M_.nodes[k], { fill: ink.ground, stroke: ink.rule }, tClear, { dur: 0.4 });
  }
  // the followed consultation's words go; its pieces stay gold
  M.vanish(tl, [...M_.paperText, M_.boxLabel, M_.cap2, ...M_.window], tClear, { dur: 0.35 });
  M.vanish(
    tl,
    M_.slips.map((s) => s.slip),
    tClear + 0.25,
    { dur: 0.3 },
  );

  // where every document's mark sits
  const docs = D.docs;
  const idx = [0, 0, 0];
  const pos = docs.map((d) => {
    const i = idx[d.preset]++;
    if (d.preset === 0) {
      // papers: two rows of ten
      return { i, x: X0 + (i % 10) * 50, y: Y(0) + 84 + Math.floor(i / 10) * 84, w: 38, h: 54 };
    }
    if (d.preset === 1) {
      // submissions: three columns in the tray
      return { i, x: X0 + 20 + Math.floor(i / 8) * 166, y: ty0 + 18 + (i % 8) * 36, w: 150, h: 24 };
    }
    // answers: three rows of nine boxes
    return { i, x: X0 + (i % 9) * 54, y: Y(3) + 96 + Math.floor(i / 9) * 88, w: 44, h: 56 };
  });
  const followed = new Set([
    "slop-consult-the-minimum-interval-o3plsh",
    ...docs
      .filter((d) => d.preset === 1)
      .slice(0, M_.slips.length)
      .map((d) => d.id),
    "slop-qon-the-committee-presses-79m8mq",
  ]);

  // the flow: the clock races from the first day to the last, every mark
  // dropping in on its own date
  const tA = T.word(b.line, "Since") + 0.45;
  const tB = cue(b.papers) - 0.3;
  const land = docs.map((d) => tA + ((tB - tA) * d.day) / D.days);
  M_.runs.push([tA, tB, 13, 16, "in-out-quad"]);
  const g = M.svg("g", {}, M_.svg);
  const marks = docs.map((d, n) => {
    const p = pos[n];
    const gold = followed.has(d.id);
    const stroke = gold ? ink.accent : ink.rule;
    let m;
    if (d.preset === 0) m = pageIcon(g, p.x, p.y, p.w, stroke, 2.5);
    else if (d.preset === 1)
      m = M.svg(
        "rect",
        { x: p.x, y: p.y, width: p.w, height: p.h, fill: ink.ground, stroke, "stroke-width": 2.5 },
        g,
      );
    else m = boxIcon(g, p.x, p.y + 6, p.w, p.h - 6, stroke, 2.5);
    M.set(m, { opacity: 0 });
    if (!gold)
      tl.fromTo(m, { opacity: 0, y: -26 }, { opacity: 1, y: 0 }, land[n], {
        dur: 0.3,
        ease: "out-quad",
      });
    return m;
  });

  // the gold pieces shrink into their own marks (then the crisp mark takes over)
  const tMorph = tClear + 0.35;
  const dur = 0.6;
  const morph = (el, from, to) => {
    style(el, { transformOrigin: "0 0" });
    tl.to(
      el,
      { x: to.x - from.x, y: to.y - from.y, scaleX: to.w / from.w, scaleY: to.h / from.h },
      tMorph,
      { dur, ease: "in-out-cubic" },
    );
  };
  const goldMark = (n) => tl.set(marks[n], { opacity: 1 }, tMorph + dur);
  const nPaper = docs.findIndex((d) => d.id === "slop-consult-the-minimum-interval-o3plsh");
  morph(M_.paper, { x: X0, y: Y(0) + 72, w: 120, h: 170 }, pos[nPaper]);
  tl.set(M_.paper, { opacity: 0 }, tMorph + dur);
  goldMark(nPaper);
  // the slips: their rectangles (redrawn in SVG) shrink into the tray's first marks
  const subN = docs
    .map((d, n) => (d.preset === 1 && followed.has(d.id) ? n : -1))
    .filter((n) => n >= 0);
  M_.slips.forEach((s, k) => {
    const r = M.svg(
      "rect",
      {
        x: s.x,
        y: s.y,
        width: s.w,
        height: s.h,
        fill: ink.ground,
        stroke: k === 0 ? ink.accent : ink.rule,
        "stroke-width": 2,
        "vector-effect": "non-scaling-stroke",
      },
      g,
    );
    M.set(r, { opacity: 0 });
    tl.set(r, { opacity: 1 }, tClear + 0.25);
    tl.to(r, { stroke: ink.accent }, tClear + 0.25, { dur: 0.3 });
    morph(r, s, pos[subN[k]]);
    tl.set(r, { opacity: 0 }, tMorph + dur);
    goldMark(subN[k]);
  });
  const nAns = docs.findIndex((d) => d.id === "slop-qon-the-committee-presses-79m8mq");
  for (const c of M_.box.children) c.setAttribute("vector-effect", "non-scaling-stroke");
  const pa = pos[nAns];
  const rim = Math.max(4, bw * 0.05) * 1.6;
  morph(M_.box, { x: bx, y: by - rim, w: bw, h: bh + rim }, { x: pa.x, y: pa.y, w: pa.w, h: pa.h });
  tl.set(M_.box, { opacity: 0 }, tMorph + dur);
  goldMark(nAns);

  // the date under the clock, as the clock races
  const date = text(st[2].d, "clock-cap", "", {
    width: "340px",
    textAlign: "center",
    fontSize: "34px",
    fontWeight: "400",
    color: ink.text,
    fontVariantNumeric: "tabular-nums",
  });
  M.set(date, { x: ccx - 170, y: ccy + cr + 24, opacity: 0 });
  tl.to(date, { opacity: 1 }, tA - 0.3, { dur: 0.3 });
  const day0 = new Date(`${D.start}T12:00:00`);
  tl.draw((t) => {
    const p = M.clamp((t - tA) / (tB - tA), 0, 1);
    const d = new Date(day0);
    d.setDate(day0.getDate() + Math.min(D.days - 1, Math.floor(p * D.days)));
    date.textContent = d.toLocaleDateString("en-AU", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  });

  // the counts, ticking as the marks land, each turning gold on its word
  const colX = 690;
  const colW = X1 - colX;
  const counts = [
    counter(st[0].d, colX, Y(0) + 80, colW, "consultation papers", ink),
    counter(st[1].d, colX, ty0 + 60, colW - 20, "submissions", ink),
    counter(st[3].d, colX, Y(3) + 90, colW, "sets of answers", ink),
  ];
  const words = [b.papers, b.submissions, b.answers];
  counts.forEach((c, k) => {
    M.appear(tl, c.box, tA + 0.05, { dur: 0.4 });
    const times = land.filter((_, n) => docs[n].preset === k);
    const total = A.data.counts[["consultation-paper", "submission", "questions-on-notice"][k]];
    tl.draw((t) => {
      let n = 0;
      for (const x of times) if (x <= t) n++;
      c.num.textContent = figure(Math.min(n, total));
    });
    const at = cue(words[k]) - 0.1;
    tl.to(c.num, { color: ink.accent }, at, { dur: 0.3 });
    tl.fromTo(c.num, { scale: 1 }, { scale: 1.08 }, at, {
      dur: 0.18,
      ease: "out-quad",
      immediate: false,
    });
    tl.to(c.num, { scale: 1 }, at + 0.18, { dur: 0.3, ease: "out-quad" });
    // and the station's marks light gold in a sweep, then settle back to ink
    let j = 0;
    docs.forEach((d, n) => {
      if (d.preset !== k || followed.has(d.id)) return;
      const parts = marks[n].tagName === "g" ? [...marks[n].children] : [marks[n]];
      const t = at + 0.05 + j++ * 0.03;
      tl.to(parts, { stroke: ink.accent }, t, { dur: 0.2 });
      tl.to(parts, { stroke: ink.rule }, t + 0.9, { dur: 0.5 });
    });
  });

  return [...M_.els, g, date, ...counts.map((c) => c.box)];
}
