// The drawn scenes of "Dark, and On No List, Explained" (spec.json names them).
// Every number and label on screen is the poster's
// (slop-poster-streetlights-nobody-reported-69l72s); the street, its twelve
// lamps, which list catches which lamp, the street map and the scatter of the
// marks are schematic, drawn from seeded noise.

import * as M from "./kit/motion/motion.js";
import * as C from "./kit/motion/canvas.js";
import { figure } from "./kit/beats.js";

// ------------------------------------------------------------------ shared
const LAMP_X0 = 560; // the one street of the `lists` scene: twelve lamps
const LAMP_X1 = 1800;
const HEAD_Y = 250;
const ROAD_Y = 420;
const NLAMPS = 12;
const lampX = (i) => LAMP_X0 + ((LAMP_X1 - LAMP_X0) * i) / (NLAMPS - 1);

const tok = (S, name) => getComputedStyle(S.root).getPropertyValue(name).trim();
const inks = (S) => ({
  ink: tok(S, "--video-text"),
  gold: tok(S, "--video-accent"),
  rule: tok(S, "--rule"),
  muted: tok(S, "--muted"),
  hair: tok(S, "--hairline"),
  ground: tok(S, "--video-ground"),
});

// a line of type, hidden, at (x, y); `align: "right"` right-aligns it to x
function label(
  parent,
  s,
  {
    x = 0,
    y = 0,
    size = 34,
    weight = 400,
    color = "var(--video-text)",
    align = "left",
    width = 900,
  } = {},
) {
  const d = M.el("div", { class: "layer", text: s }, parent);
  Object.assign(d.style, {
    fontSize: `${size}px`,
    fontWeight: String(weight),
    color,
    whiteSpace: "nowrap",
    lineHeight: "1.15",
    fontVariantNumeric: "tabular-nums",
    textAlign: align,
    width: `${width}px`,
  });
  M.set(d, { x: align === "right" ? x - width : x, y, opacity: 0 });
  return d;
}

function svgLayer(parent, W, H) {
  const d = M.layer(parent, 0, 0);
  const s = M.svg("svg", { width: W, height: H, viewBox: `0 0 ${W} ${H}` }, d);
  Object.assign(s.style, { display: "block", overflow: "visible" });
  return { d, s };
}

// who is speaking: their headshot and name, top left
function speaker(scene, img, b, tl, at) {
  if (!b.speaker) return null;
  const chip = M.layer(scene, 60, 34);
  const face = img(b.speaker);
  face.classList.add("headshot");
  Object.assign(face.style, {
    position: "absolute",
    left: "0px",
    top: "0px",
    width: "110px",
    height: "110px",
  });
  chip.appendChild(face);
  const name = M.el("div", { class: "layer", text: b.speakerName }, chip);
  Object.assign(name.style, { fontSize: "36px", fontWeight: "500", whiteSpace: "nowrap" });
  M.set(name, { x: 136, y: 32 });
  M.set(chip, { opacity: 0 });
  M.appear(tl, chip, at, { dur: 0.5, y: 12 });
  return chip;
}

// a number that counts from `from` to `to` over [at, at + dur]
function counter(tl, el, from, to, at, dur, fmt = (v) => figure(v)) {
  el.textContent = fmt(from);
  const e = M.ease("out-cubic");
  tl.draw((t) => {
    el.textContent = fmt(from + (to - from) * e(M.clamp((t - at) / dur, 0, 1)));
  });
}

// the 62 streets: 3,180 poles in streets of 20 to 80, one of them twelve long
// (the street the `lists` scene walks), packed into rows like a street map
const PITCH = 8;
function streetMap() {
  const r = C.rng(62);
  const n = 62;
  const target = 33;
  let lens = Array.from({ length: n }, () => 20 + Math.floor(r() * 62));
  lens[target] = NLAMPS;
  let sum = lens.reduce((a, b) => a + b, 0);
  for (let i = 0; sum !== 3180; i = (i + 1) % n) {
    if (i === target) continue;
    const d = sum < 3180 ? 1 : -1;
    if (lens[i] + d < 18 || lens[i] + d > 86) continue;
    lens[i] += d;
    sum += d;
  }
  const X0 = 120;
  const X1 = 1800;
  const gap = 34;
  const rows = [];
  let row = [];
  let x = X0;
  lens.forEach((len, i) => {
    const w = (len - 1) * PITCH;
    if (x + w > X1) {
      rows.push(row);
      row = [];
      x = X0 + (rows.length % 2 ? 40 : 0);
    }
    row.push({ i, n: len, x0: x, x1: x + w });
    x += w + gap;
  });
  rows.push(row);
  const top = 222;
  const step = (800 - top) / (rows.length - 1);
  const streets = [];
  rows.forEach((rw, k) => rw.forEach((s) => streets.push({ ...s, y: top + k * step, row: k })));
  streets.sort((a, b) => a.i - b.i);
  return { streets, target: streets[target], rows: rows.length };
}

// ---------------------------------------------------------------- streets
// 62 streets draw on, their 3,180 poles come up, fourteen weeks fill; then the
// camera falls into one street, whose poles become the next scene's lamps
export function streets({ b, t0, tl, S, T, W, H, scene }) {
  const K = inks(S);
  const L = b.line;
  const { streets: ss, target } = streetMap();
  const w62 = T.word(L, "sixty-two");
  const wRes = T.word(L, "residential");
  const w14 = T.word(L, "fourteen");
  const tCut = T.start(L + 1) - 0.25; // the next scene's first frame
  const zd = 0.8;
  const zs = tCut - zd;
  const Z = (lampX(1) - lampX(0)) / PITCH;
  const F = { x: target.x0, y: target.y };
  const order = ss.map((s) => M.hash(s.i + 3));
  const draw0 = t0 + 0.1;
  const drawSpan = Math.max(0.8, w62 - draw0 - 0.2);

  const cv = C.canvas(
    tl,
    scene,
    (ctx, t) => {
      const p = C.phase(t, zs, zd, "in-out-cubic");
      const z = Math.exp(Math.log(Z) * p);
      const sx = M.lerp(F.x, LAMP_X0, p);
      const sy = M.lerp(F.y, HEAD_Y, p);
      const X = (x) => sx + (x - F.x) * z;
      const Y = (y) => sy + (y - F.y) * z;
      const ink = C.phase(t, w62, 0.5);
      const goldOn = C.phase(t, zs - 0.5, 0.4) * (1 - C.phase(t, zs + zd * 0.4, zd * 0.6));
      ctx.lineCap = "round";
      const others = 1 - C.phase(t, zs, zd * 0.7);
      for (const s of ss) {
        const lp = C.phase(t, draw0 + drawSpan * order[s.i], 0.6, "out-cubic");
        if (lp <= 0) continue;
        const xa = X(s.x0 - 6);
        const xb = X(s.x0 - 6 + (s.x1 - s.x0 + 12) * lp);
        const y = Y(s.y);
        if (y < -40 || y > H + 40) continue;
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = K.muted;
        ctx.globalAlpha = others;
        ctx.beginPath();
        ctx.moveTo(xa, y);
        ctx.lineTo(xb, y);
        ctx.stroke();
        if (ink > 0) {
          ctx.globalAlpha = ink * others;
          ctx.strokeStyle = K.rule;
          ctx.stroke();
        }
      }
      const r = 2.7 * z ** 0.673;
      for (const s of ss) {
        const tp = wRes - 0.1 + 0.9 * order[s.i];
        const a = C.phase(t, tp, 0.3);
        if (a <= 0) continue;
        const y = Y(s.y);
        if (y < -40 || y > H + 40) continue;
        const gold = s === target ? goldOn : 0;
        const keep = s === target ? 1 : others;
        if (keep <= 0) continue;
        for (let k = 0; k < s.n; k++) {
          const x = X(s.x0 + k * PITCH);
          if (x < -40 || x > W + 40) continue;
          ctx.globalAlpha = a * keep;
          ctx.fillStyle = K.ink;
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fill();
          if (gold > 0) {
            ctx.globalAlpha = a * gold;
            ctx.fillStyle = K.gold;
            ctx.beginPath();
            ctx.arc(x, y, r + 0.6, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
      ctx.globalAlpha = 1;
    },
    { x: 0, y: 0, w: W, h: H },
  );
  scene.prepend(cv.el); // behind the type
  tl.set(cv.el, { opacity: 0 }, tCut);

  // the counts, each on its word
  const row = (num, word, x, at) => {
    const g = M.layer(scene, x, 52);
    const n = M.el("span", { text: num }, g);
    Object.assign(n.style, {
      fontSize: "76px",
      fontWeight: "300",
      fontVariantNumeric: "tabular-nums",
    });
    const w = M.el("span", { text: ` ${word}` }, g);
    Object.assign(w.style, { fontSize: "36px", fontWeight: "400", color: "var(--video-text-2)" });
    g.style.whiteSpace = "nowrap";
    M.set(g, { opacity: 0 });
    M.appear(tl, g, at, { dur: 0.5, y: 16 });
    return g;
  };
  const a = row("62", "streets", 120, w62 - 0.05);
  const c = row("3,180", "poles", 560, wRes + 0.25);
  const d = row("14", "weeks", 1120, w14 - 0.05);
  // fourteen week boxes beside the weeks
  const { d: wk, s: ws } = svgLayer(scene, 440, 30);
  M.set(wk, { x: 1370, y: 78 });
  const fills = [];
  for (let k = 0; k < 14; k++) {
    const x = k * 30;
    M.svg(
      "rect",
      { x, y: 0, width: 22, height: 22, fill: "none", stroke: K.rule, "stroke-width": 1.5 },
      ws,
    );
    const f = M.svg("rect", { x, y: 0, width: 22, height: 22, fill: K.ink }, ws);
    M.set(f, { opacity: 0 });
    fills.push(f);
  }
  M.set(wk, { opacity: 0 });
  tl.to(wk, { opacity: 1 }, w14 - 0.05, { dur: 0.3 });
  tl.to(fills, { opacity: 1 }, w14 + 0.1, { dur: 0.08, stagger: 0.035 });
  M.vanish(tl, [a, c, d, wk], zs - 0.05, { dur: 0.4 });
  return [];
}

// ------------------------------------------------------------------ lists
// One street and the three lists as rows under it (a capture history). A
// report comes in, the night-drive van passes, the walker passes; one lamp
// (gold) is caught by the van and the walker and never reported; one by
// nobody. Then the many: each list's count, the marks pouring into one field
// of 271 lamps, the gaps the model infers, filled in gold to 486.
const DARK = [1, 3, 6, 8, 10];
const CASE = 6;
const NOBODY = 10;
const CAUGHT = { 0: [1, 3], 1: [3, 6, 8], 2: [1, 6] }; // list -> lamps (schematic)
const ROW_Y = [520, 612, 704];
const LISTS = ["Resident reports", "Night-drive audit", "Walking survey"];
const SIZES = [174, 141, 96];

export function lists({ b, t0, t1, tl, S, T, W, H, scene, img }) {
  const K = inks(S);
  const L = b.line;
  const N = L + 1; // the narrator's line that follows, in the same picture
  const els = [];
  const chip = speaker(scene, img, b, tl, t0 + 0.4);

  // ---- part A: the street ----
  const { d: stA, s: sv } = svgLayer(scene, W, H);
  const road = M.svg(
    "line",
    {
      x1: 440,
      y1: ROAD_Y,
      x2: 1880,
      y2: ROAD_Y,
      stroke: K.rule,
      "stroke-width": 2.5,
      "stroke-linecap": "round",
    },
    sv,
  );
  const lamps = Array.from({ length: NLAMPS }, (_, i) => {
    const x = lampX(i);
    const g = M.svg("g", {}, sv);
    const post = M.svg(
      "line",
      { x1: x, y1: HEAD_Y + 16, x2: x, y2: ROAD_Y, stroke: K.ink, "stroke-width": 3 },
      g,
    );
    const rays = M.svg("g", {}, g);
    for (let k = 0; k < 8; k++) {
      const an = (k / 8) * Math.PI * 2 + Math.PI / 8;
      M.svg(
        "line",
        {
          x1: x + Math.cos(an) * 25,
          y1: HEAD_Y + Math.sin(an) * 25,
          x2: x + Math.cos(an) * 36,
          y2: HEAD_Y + Math.sin(an) * 36,
          stroke: K.rule,
          "stroke-width": 2,
          "stroke-linecap": "round",
        },
        rays,
      );
    }
    const head = M.svg("circle", { cx: x, cy: HEAD_Y, r: 16, fill: K.ink }, g);
    const lit = M.svg("circle", { cx: x, cy: HEAD_Y, r: 12.5, fill: K.ground }, g);
    const gold = M.svg("circle", { cx: x, cy: HEAD_Y, r: 16, fill: K.gold }, g);
    const pulse = M.svg(
      "circle",
      { cx: x, cy: HEAD_Y, r: 16, fill: "none", stroke: K.ink, "stroke-width": 2 },
      g,
    );
    M.set([rays, lit, gold, pulse], { opacity: 0 });
    M.set(pulse, { transformOrigin: "50% 50%" });
    return { x, g, post, rays, head, lit, gold, pulse, dark: DARK.includes(i) };
  });
  // the cut: the heads are there at once (the zoom's poles), then the posts drop
  M.set(stA, { opacity: 0 });
  tl.set(stA, { opacity: 1 }, t0);
  const posts = lamps.map((l) => l.post);
  M.prepDraw([road, ...posts]);
  M.drawOn(tl, posts, t0 + 0.05, 0.35, 0.02);
  M.drawOn(tl, [road], t0 + 0.1, 0.5);
  const litOn = t0 + 0.5;
  lamps
    .filter((l) => !l.dark)
    .forEach((l, k) => {
      tl.to(l.lit, { opacity: 1 }, litOn + k * 0.04, { dur: 0.3 });
      tl.to(l.rays, { opacity: 1 }, litOn + k * 0.04, { dur: 0.3 });
    });
  const wDark = T.word(L, "dark");
  const darkHeads = lamps.filter((l) => l.dark).map((l) => l.pulse);
  tl.fromTo(darkHeads, { opacity: 0.9, scale: 1 }, { opacity: 0, scale: 2.2 }, wDark, {
    dur: 0.7,
    stagger: 0.06,
    ease: "out-cubic",
    immediate: false,
  });

  // the three lists, rows under the street, on "side by side"
  const rowsSvg = svgLayer(scene, W, H);
  const rowLines = ROW_Y.map((y) =>
    M.svg(
      "line",
      { x1: 500, y1: y, x2: 1860, y2: y, stroke: K.hair, "stroke-width": 2 },
      rowsSvg.s,
    ),
  );
  M.prepDraw(rowLines);
  const wSide = T.word(L, "side");
  M.drawOn(tl, rowLines, wSide - 0.1, 0.5, 0.12);
  const rowLabels = LISTS.map((s, k) => label(scene, s, { x: 60, y: ROW_Y[k] - 21, size: 34 }));
  rowLabels.forEach((el, k) => M.appear(tl, el, wSide - 0.1 + k * 0.12, { dur: 0.4, y: 10 }));

  const dots = [];
  const catchAt = (list, i, at) => {
    const l = lamps[i];
    const isCase = i === CASE;
    const dot = M.svg(
      "circle",
      { cx: l.x, cy: ROW_Y[list], r: 13, fill: isCase ? K.gold : K.ink },
      rowsSvg.s,
    );
    M.set(dot, { opacity: 0, transformOrigin: "50% 50%" });
    tl.fromTo(dot, { opacity: 0, scale: 0.3 }, { opacity: 1, scale: 1 }, at + 0.15, {
      dur: 0.35,
      ease: "out-back(1.4)",
    });
    tl.fromTo(l.pulse, { opacity: 0.9, scale: 1 }, { opacity: 0, scale: 2 }, at, {
      dur: 0.5,
      ease: "out-cubic",
      immediate: false,
    });
    dots.push({ dot, i });
    return dot;
  };

  // reports: a form over a lamp, its mark in the first row
  const wRep = T.word(L, "Residents'");
  CAUGHT[0].forEach((i, k) => {
    const at = wRep + 0.15 + k * 0.45;
    const x = lampX(i);
    const form = M.svg("g", {}, sv);
    M.svg(
      "rect",
      {
        x: x - 17,
        y: 120,
        width: 34,
        height: 44,
        fill: K.ground,
        stroke: K.ink,
        "stroke-width": 2,
      },
      form,
    );
    for (let j = 0; j < 3; j++)
      M.svg(
        "line",
        {
          x1: x - 9,
          y1: 133 + j * 10,
          x2: x + 9,
          y2: 133 + j * 10,
          stroke: K.rule,
          "stroke-width": 1.6,
        },
        form,
      );
    M.set(form, { opacity: 0 });
    tl.fromTo(form, { opacity: 0, y: -30 }, { opacity: 1, y: 0 }, at - 0.2, {
      dur: 0.35,
      ease: "out-cubic",
    });
    tl.to(form, { opacity: 0, y: 40 }, at + 0.55, { dur: 0.3, ease: "in-cubic" });
    catchAt(0, i, at + 0.3);
  });

  // the night drive: a van along the road
  const wNight = T.word(L, "night");
  const vanFrom = 300;
  const vanTo = 1960;
  const vanT0 = wNight - 0.15;
  const vanDur = 1.35;
  const van = M.svg("g", {}, sv);
  M.svg(
    "polygon",
    { points: `150,${ROAD_Y - 34} 300,${ROAD_Y - 62} 300,${ROAD_Y - 6}`, fill: K.hair },
    van,
  );
  M.svg(
    "rect",
    {
      x: 0,
      y: ROAD_Y - 62,
      width: 112,
      height: 48,
      fill: K.ground,
      stroke: K.ink,
      "stroke-width": 2.5,
    },
    van,
  );
  M.svg(
    "path",
    {
      d: `M112 ${ROAD_Y - 48} L136 ${ROAD_Y - 48} L150 ${ROAD_Y - 30} L150 ${ROAD_Y - 14} L112 ${ROAD_Y - 14} Z`,
      fill: K.ground,
      stroke: K.ink,
      "stroke-width": 2.5,
      "stroke-linejoin": "round",
    },
    van,
  );
  for (const cx of [30, 118]) M.svg("circle", { cx, cy: ROAD_Y - 11, r: 11, fill: K.ink }, van);
  M.set(van, { x: vanFrom - 150, opacity: 0 });
  tl.set(van, { opacity: 1 }, vanT0);
  tl.to(van, { x: vanTo }, vanT0, { dur: vanDur, ease: "linear" });
  tl.set(van, { opacity: 0 }, vanT0 + vanDur);
  const vanPass = (x) => vanT0 + ((x - 75 - (vanFrom - 150)) / (vanTo - (vanFrom - 150))) * vanDur;
  CAUGHT[1].forEach((i) => catchAt(1, i, vanPass(lampX(i))));

  // the walking survey: a walker along the footpath
  const wWalk = T.word(L, "walking");
  const walkFrom = 380;
  const walkTo = 1900;
  const walkT0 = wWalk - 0.05;
  const walkDur = 1.5;
  const walker = M.svg("g", {}, sv);
  const st = { stroke: K.ink, "stroke-width": 3, "stroke-linecap": "round", fill: "none" };
  M.svg("circle", { cx: 0, cy: ROAD_Y - 80, r: 10, fill: K.ink }, walker);
  M.svg("line", { x1: 0, y1: ROAD_Y - 68, x2: 0, y2: ROAD_Y - 34, ...st }, walker);
  M.svg("line", { x1: 0, y1: ROAD_Y - 60, x2: 14, y2: ROAD_Y - 44, ...st }, walker);
  M.svg(
    "rect",
    {
      x: 12,
      y: ROAD_Y - 56,
      width: 14,
      height: 18,
      fill: K.ground,
      stroke: K.ink,
      "stroke-width": 2,
    },
    walker,
  );
  const legsA = M.svg(
    "path",
    { d: `M-13 ${ROAD_Y - 3} L0 ${ROAD_Y - 34} L13 ${ROAD_Y - 3}`, ...st },
    walker,
  );
  const legsB = M.svg(
    "path",
    { d: `M-4 ${ROAD_Y - 3} L0 ${ROAD_Y - 34} L5 ${ROAD_Y - 3}`, ...st },
    walker,
  );
  M.set(walker, { x: walkFrom, opacity: 0 });
  M.set(legsB, { opacity: 0 });
  tl.set(walker, { opacity: 1 }, walkT0);
  tl.to(walker, { x: walkTo }, walkT0, { dur: walkDur, ease: "linear" });
  tl.set(walker, { opacity: 0 }, walkT0 + walkDur);
  for (let k = 0, t = walkT0; t < walkT0 + walkDur; k++, t += 0.12) {
    tl.set(legsA, { opacity: k % 2 ? 0 : 1 }, t);
    tl.set(legsB, { opacity: k % 2 ? 1 : 0 }, t);
  }
  const walkPass = (x) => walkT0 + ((x - walkFrom) / (walkTo - walkFrom)) * walkDur;
  CAUGHT[2].forEach((i) => catchAt(2, i, walkPass(lampX(i))));

  // the case: gold from its first catch
  const c = lamps[CASE];
  const tCase = vanPass(c.x);
  tl.to(c.gold, { opacity: 1 }, tCase, { dur: 0.3 });
  // the lamp nobody caught, once the walker is past it
  const tNone = walkPass(lampX(NOBODY)) + 0.15;
  const nx = lampX(NOBODY);
  const box = M.svg(
    "rect",
    {
      x: nx - 34,
      y: ROW_Y[0] - 34,
      width: 68,
      height: ROW_Y[2] - ROW_Y[0] + 68,
      rx: 8,
      fill: "none",
      stroke: K.gold,
      "stroke-width": 3,
      "stroke-dasharray": "10 8",
    },
    rowsSvg.s,
  );
  const noneRing = M.svg(
    "circle",
    {
      cx: nx,
      cy: HEAD_Y,
      r: 24,
      fill: "none",
      stroke: K.gold,
      "stroke-width": 3,
      "stroke-dasharray": "8 6",
    },
    sv,
  );
  M.set([box, noneRing], { opacity: 0 });
  tl.to([box, noneRing], { opacity: 1 }, tNone, { dur: 0.35 });
  tl.to(c.gold, { opacity: 0 }, tNone, { dur: 0.35 });
  dots
    .filter((d) => d.i === CASE)
    .forEach((d) => tl.to(d.dot, { fill: K.ink }, tNone, { dur: 0.35 }));
  const noneLbl = label(scene, "on no list", {
    x: nx,
    y: ROW_Y[2] + 46,
    size: 34,
    color: "var(--video-accent-2)",
    align: "left",
    width: 300,
  });
  M.set(noneLbl, { x: nx - 150, y: ROW_Y[2] + 44 });
  noneLbl.style.textAlign = "center";
  M.appear(tl, noneLbl, tNone + 0.1, { dur: 0.4, y: 10 });

  // ---- part B: the many ----
  const tB = Math.max(T.end(L) + 0.2, tNone + 1.1); // after "both."
  if (chip) M.vanish(tl, chip, tB - 0.1, { dur: 0.4 });
  M.vanish(tl, [stA, rowsSvg.d, noneLbl], tB, { dur: 0.45 });
  const LX = 120;
  const NUMX = 780;
  const BY = [150, 272, 394];
  rowLabels.forEach((el, k) =>
    tl.to(el, { x: LX, y: BY[k] }, tB + 0.05 + k * 0.06, { dur: 0.7, ease: "in-out-cubic" }),
  );
  const head = label(scene, "dark lamps", {
    x: NUMX,
    y: 92,
    size: 34,
    color: "var(--muted)",
    align: "right",
    width: 300,
  });
  M.appear(tl, head, tB + 0.6, { dur: 0.4, y: 8 });
  const sub = label(scene, "from 208 reports", {
    x: LX,
    y: BY[0] + 44,
    size: 34,
    color: "var(--muted)",
  });
  M.appear(tl, sub, tB + 0.7, { dur: 0.4, y: 8 });
  const tCount = tB + 0.6;
  const counts = SIZES.map((n, k) => {
    const el = label(scene, "0", {
      x: NUMX,
      y: BY[k] - 22,
      size: 72,
      weight: 300,
      align: "right",
      width: 300,
    });
    M.appear(tl, el, tCount + k * 0.08, { dur: 0.35, y: 8 });
    counter(tl, el, 0, n, tCount + k * 0.08, 0.9);
    return el;
  });
  const rule = M.el("div", { class: "layer" }, scene);
  Object.assign(rule.style, { width: `${NUMX - LX}px`, height: "2px", background: "var(--rule)" });
  M.set(rule, { x: LX, y: 532, opacity: 0, scaleX: 0, transformOrigin: "0 0" });

  // the field: 486 places in a 27 x 18 grid; 271 named (ink), 215 inferred
  const GX = 950;
  const GY = 104;
  const GP = 33;
  const COLS = 27;
  const cells = Array.from({ length: 486 }, (_, k) => ({
    x: GX + (k % COLS) * GP,
    y: GY + Math.floor(k / COLS) * GP,
  }));
  const rr = C.rng(271);
  const perm = cells.map((_, k) => k);
  for (let k = perm.length - 1; k > 0; k--) {
    const j = Math.floor(rr() * (k + 1));
    [perm[k], perm[j]] = [perm[j], perm[k]];
  }
  const named = perm.slice(0, 271);
  const missed = perm.slice(271);
  // which named lamps each list holds: every named lamp on at least one list
  const pick = (n, must) => {
    const rest = named.filter((c) => !must.includes(c));
    const out = [...must];
    for (let k = 0; out.length < n; k++)
      out.push(rest[Math.floor(M.hash(k * 7 + n) * rest.length)]);
    return out;
  };
  const l0 = named.slice(0, 174);
  const l1 = pick(141, named.slice(174, 271));
  const l2 = pick(96, []);
  const fromY = BY.map((y) => y + 12);
  const tFly0 = tCount + 1.05;
  const w271 = T.word(N, "seventy-one");
  const tFly1 = w271 + 0.1;
  const marks = [];
  [l0, l1, l2].forEach((list, k) =>
    list.forEach((cell, j) => {
      const at = tFly0 + (tFly1 - 0.6 - tFly0) * M.hash(k * 1000 + j + 0.5);
      marks.push({ cell, k, at });
    }),
  );
  const firstIn = new Map();
  for (const m of marks) {
    const land = m.at + 0.6;
    if (!firstIn.has(m.cell) || firstIn.get(m.cell) > land) firstIn.set(m.cell, land);
  }
  const lands = [...firstIn.values()].sort((a, b) => a - b);
  const wOverlap = T.word(N, "overlap");
  const wMissed = T.word(N, "missed.");
  const wFour = T.word(N, "four");
  const missOrder = missed.map((c, k) => ({ c, h: M.hash(k + 99) }));
  const fe = M.ease("in-out-cubic");
  const field = C.canvas(
    tl,
    scene,
    (ctx, t) => {
      if (t < tFly0 - 0.1) return;
      // the named lamps, filled as their first mark lands; a ripple on "overlap"
      for (const cell of named) {
        const land = firstIn.get(cell);
        const a = C.phase(t, land, 0.15);
        if (a <= 0) continue;
        const c = cells[cell];
        const rip = Math.max(
          0,
          1 - Math.abs(t - (wOverlap + 0.6 * ((c.x - GX) / (COLS * GP)))) / 0.25,
        );
        ctx.globalAlpha = a;
        ctx.fillStyle = K.ink;
        ctx.beginPath();
        ctx.arc(c.x, c.y, 10.5 + 3 * rip, 0, Math.PI * 2);
        ctx.fill();
      }
      // marks in flight
      ctx.fillStyle = K.ink;
      for (const m of marks) {
        const p = (t - m.at) / 0.6;
        if (p <= 0 || p >= 1) continue;
        const e = fe(p);
        const c = cells[m.cell];
        const x = M.lerp(NUMX + 30, c.x, e);
        const y = M.lerp(fromY[m.k], c.y, e) - Math.sin(Math.PI * e) * 60;
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.arc(x, y, 6 + 4.5 * e, 0, Math.PI * 2);
        ctx.fill();
      }
      // the inferred lamps: rings on "missed", gold on "four hundred"
      for (const { c: cell, h } of missOrder) {
        const c = cells[cell];
        const ring = C.phase(t, wMissed - 0.1 + 0.7 * h, 0.25);
        if (ring <= 0) continue;
        const fill = C.phase(t, wFour + 0.75 * h, 0.25);
        ctx.globalAlpha = ring;
        ctx.strokeStyle = K.gold;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(c.x, c.y, 9.5, 0, Math.PI * 2);
        ctx.stroke();
        if (fill > 0) {
          ctx.globalAlpha = fill;
          ctx.fillStyle = K.gold;
          ctx.beginPath();
          ctx.arc(c.x, c.y, 10.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    },
    { x: 0, y: 0, w: W, h: H },
  );
  scene.prepend(field.el); // behind the type

  // the totals: named, then estimated
  const tTot = lands[0] - 0.1;
  tl.to(rule, { opacity: 1, scaleX: 1 }, tTot - 0.2, { dur: 0.5, ease: "out-cubic" });
  const namedLbl = label(scene, "On at least one list", { x: LX, y: 566, size: 36 });
  const namedNum = label(scene, "0", {
    x: NUMX,
    y: 548,
    size: 72,
    weight: 300,
    align: "right",
    width: 300,
  });
  M.appear(tl, [namedLbl, namedNum], tTot, { dur: 0.35, y: 8 });
  tl.draw((t) => {
    let n = 0;
    for (const x of lands) if (x <= t) n++;
    namedNum.textContent = figure(n);
  });
  const estLbl = label(scene, "Estimated total", {
    x: LX,
    y: 676,
    size: 36,
    color: "var(--video-accent-2)",
  });
  const estNum = label(scene, "271", {
    x: NUMX,
    y: 658,
    size: 72,
    weight: 300,
    align: "right",
    width: 300,
    color: "var(--video-accent)",
  });
  const ci = label(scene, "95% CI 402–612", { x: LX, y: 728, size: 34, color: "var(--muted)" });
  M.appear(tl, [estLbl, estNum], wFour - 0.15, { dur: 0.35, y: 8 });
  counter(tl, estNum, 271, 486, wFour, 1.0);
  M.appear(tl, ci, wFour + 1.0, { dur: 0.4, y: 8 });

  els.push(
    field.el,
    ...rowLabels,
    head,
    sub,
    ...counts,
    rule,
    namedLbl,
    namedNum,
    estLbl,
    estNum,
    ci,
  );
  return els;
}

// -------------------------------------------------------------- quintiles
// The highest- and lowest-reporting fifths of streets as unit marks, 28 to a
// row: 84 lamps (76 found) and an estimated 112 (31 found)
export function quintiles({ b, t0, tl, S, T, W, H, scene }) {
  const K = inks(S);
  const L = b.line;
  const P = 44;
  const X0 = 130;
  const rows = [
    {
      name: "Highest-reporting quintile",
      n: 84,
      found: 76,
      pct: 90.5,
      of: "76 of 84",
      y: 96,
      at: T.word(L, "most,"),
      num: T.word(L, "ninety"),
    },
    {
      name: "Lowest-reporting quintile",
      n: 112,
      found: 31,
      pct: 27.7,
      of: "31 of an estimated 112",
      y: 440,
      at: T.word(L, "least,"),
      num: T.word(L, "twenty-seven"),
    },
  ];
  const els = [];
  const { d, s } = svgLayer(scene, W, H);
  els.push(d);
  rows.forEach((r, k) => {
    const gold = k === 1;
    const name = label(scene, r.name, { x: X0 - 14, y: r.y - 6, size: 38 });
    M.appear(tl, name, t0 + 0.3 + k * 0.25, { dur: 0.45, y: 10 });
    els.push(name);
    const gy = r.y + 84;
    const rings = [];
    const fills = [];
    for (let j = 0; j < r.n; j++) {
      // column by column, so the found ones read as a bar
      const rowsN = r.n / 28;
      const col = Math.floor(j / rowsN);
      const rw = j % rowsN;
      const cx = X0 + col * P;
      const cy = gy + rw * P;
      rings.push(
        M.svg("circle", { cx, cy, r: 15, fill: "none", stroke: K.rule, "stroke-width": 2 }, s),
      );
      if (j < r.found)
        fills.push(M.svg("circle", { cx, cy, r: 16, fill: gold ? K.gold : K.ink }, s));
    }
    M.set([...rings, ...fills], { opacity: 0 });
    const rIn = t0 + 0.5 + k * 0.3;
    tl.to(rings, { opacity: 1 }, rIn, { dur: 0.2, stagger: 0.9 / r.n });
    tl.to(fills, { opacity: 1 }, r.at + 0.1, { dur: 0.15, stagger: 0.9 / r.found });
    const pct = label(scene, `${r.pct}%`, {
      x: X0 + 28 * P + 40,
      y: gy - 40,
      size: 124,
      weight: 300,
      color: gold ? "var(--video-accent)" : "var(--video-text)",
      width: 520,
    });
    const of = label(scene, r.of, {
      x: X0 + 28 * P + 46,
      y: gy + 104,
      size: 34,
      color: "var(--video-text-2)",
      width: 600,
    });
    M.appear(tl, pct, r.num - 0.05, { dur: 0.45, y: 12 });
    counter(tl, pct, 0, r.pct, r.num - 0.05, 0.8, (v) => `${v.toFixed(1)}%`);
    M.appear(tl, of, r.at + 0.4, { dur: 0.4, y: 8 });
    els.push(pct, of);
  });
  return els;
}

// ------------------------------------------------------------------- rate
// 96.1% rectified within ten business days, over its denominator, the 208
// reports; the lamps on no list stay outside the bracket and the rate holds
export function rate({ b, t0, tl, S, T, W, H, scene, img }) {
  const K = inks(S);
  const L = b.line;
  const els = [];
  const chip = speaker(scene, img, b, tl, t0 + 0.3);
  if (chip) els.push(chip);
  const panel = M.layer(scene, 0, 0);
  const PW = 760;
  const home = (W - PW) / 2;
  M.set(panel, { x: home });
  els.push(panel);
  const wRect = T.word(L, "rectification");
  const w96 = T.word(L, "ninety-six");
  const wWithin = T.word(L, "within");
  const wDen = T.word(L, "denominator");
  const wTwo = T.word(L, "two");
  const wAn = T.word(L, "An");
  const wLamp = T.word(L, "lamp");
  const wLower = T.word(L, "lower");

  const num = label(panel, "0.0%", {
    x: 0,
    y: 150,
    size: 132,
    weight: 300,
    color: "var(--video-accent)",
    width: PW,
  });
  const cap = label(panel, "rectified within ten business days", {
    x: 4,
    y: 312,
    size: 34,
    width: PW,
  });
  M.appear(tl, num, w96 - 0.1, { dur: 0.45, y: 12 });
  counter(tl, num, 0, 96.1, w96 - 0.1, 1.1, (v) => `${v.toFixed(1)}%`);
  M.appear(tl, cap, wWithin - 0.05, { dur: 0.45, y: 10 });

  // the 208 reports: 26 x 8 forms, nearly all rectified
  const { d: gd, s } = svgLayer(panel, PW + 60, 340);
  M.set(gd, { x: 0, y: 400 });
  const GX = 20;
  const GY = 22;
  const forms = [];
  const done = [];
  for (let k = 0; k < 208; k++) {
    const x = GX + (k % 26) * 28;
    const y = GY + Math.floor(k / 26) * 34;
    forms.push(
      M.svg(
        "rect",
        { x, y, width: 20, height: 26, fill: "none", stroke: K.rule, "stroke-width": 1.5 },
        s,
      ),
    );
    if (k < Math.round(208 * 0.961))
      done.push(M.svg("rect", { x, y, width: 20, height: 26, fill: K.ink }, s));
  }
  M.set([...forms, ...done], { opacity: 0 });
  tl.to(forms, { opacity: 1 }, Math.min(wRect - 0.1, t0 + 0.4), { dur: 0.15, stagger: 0.9 / 208 });
  tl.to(done, { opacity: 1 }, w96 - 0.05, { dur: 0.12, stagger: 1.1 / done.length });
  const bw = 26 * 28 - 8 + 2 * GX;
  const bh = 8 * 34 - 8 + 2 * GY;
  const bracket = M.svg(
    "rect",
    { x: 0, y: 0, width: bw, height: bh, rx: 6, fill: "none", stroke: K.gold, "stroke-width": 3.5 },
    s,
  );
  M.prepDraw([bracket]);
  M.drawOn(tl, [bracket], wDen - 0.05, 0.8, 0, "in-out-cubic");
  const den = label(panel, "denominator: the 208 reports", {
    x: 4,
    y: 400 + bh + 18,
    size: 34,
    color: "var(--video-accent-2)",
    width: PW,
  });
  M.appear(tl, den, wTwo - 0.1, { dur: 0.4, y: 8 });

  // the panel steps aside; the lamps on no list, outside the bracket
  const left = 120;
  tl.to(panel, { x: left }, wAn - 0.35, { dur: 0.6, ease: "in-out-cubic" });
  const cloud = svgLayer(scene, W, H);
  els.push(cloud.d);
  const r = C.rng(612);
  const pts = [];
  for (let row = 0; row < 12; row++)
    for (let col = 0; col < 18; col++)
      pts.push({ x: 990 + col * 46 + (r() - 0.5) * 18, y: 230 + row * 46 + (r() - 0.5) * 18 });
  pts.length = 215;
  const rings = pts.map((p) =>
    M.svg(
      "circle",
      { cx: p.x, cy: p.y, r: 12, fill: "none", stroke: K.rule, "stroke-width": 2 },
      cloud.s,
    ),
  );
  const order = rings.map((_, k) => k).sort((a, c) => M.hash(a + 5) - M.hash(c + 5));
  M.set(rings, { opacity: 0 });
  order.forEach((k, j) =>
    tl.to(rings[k], { opacity: 1 }, wAn - 0.1 + (0.6 * j) / order.length, { dur: 0.2 }),
  );
  const cloudLbl = label(scene, "on no list", {
    x: 980,
    y: 160,
    size: 34,
    color: "var(--video-text-2)",
    width: 500,
  });
  M.appear(tl, cloudLbl, wAn + 0.1, { dur: 0.4, y: 8 });
  els.push(cloudLbl);
  // one of them tries the bracket and stays out
  const k0 = 12 * 0 + 0; // the cloud's leftmost lamp in the middle row
  const one = rings[6 * 18];
  const p0 = pts[6 * 18];
  const edgeX = left + bw + 26;
  const edgeY = 400 + bh / 2;
  const mover = M.svg("circle", { cx: p0.x, cy: p0.y, r: 13, fill: K.gold }, cloud.s);
  M.set(mover, { opacity: 0 });
  tl.set(one, { opacity: 0 }, wLamp - 0.2);
  tl.to(mover, { opacity: 1 }, wLamp - 0.2, { dur: 0.2 });
  tl.to(mover, { x: edgeX - p0.x, y: edgeY - p0.y }, wLamp - 0.05, {
    dur: wLower - wLamp + 0.05,
    ease: "in-quad",
  });
  tl.to(mover, { x: edgeX - p0.x + 60 }, wLower, { dur: 0.5, ease: "out-cubic" });
  tl.fromTo(bracket, { strokeWidth: 3.5 }, { strokeWidth: 6 }, wLower - 0.02, {
    dur: 0.12,
    yoyo: true,
    immediate: false,
  });
  void k0;
  return els;
}

// ------------------------------------------------------------------ route
// The street map again: report density along each street, and the audit
// route keeping to the streets that report the most
export function route({ b, t0, t1, tl, S, T, W, H, scene, img }) {
  const K = inks(S);
  const L = b.line;
  const chip = speaker(scene, img, b, tl, t0 + 0.3);
  const { streets: ss } = streetMap();
  const dens = ss.map((s) => M.hash(s.i * 3 + 11));
  const busy = ss.filter((s) => dens[s.i] > 0.55);
  // the route: busy streets in map order, serpentine by row
  busy.sort((a, c) => a.row - c.row || (a.row % 2 ? c.x0 - a.x0 : a.x0 - c.x0));
  const wAudit = T.word(L, "Audit");
  const wFollow = T.word(L, "follow");
  const wLeast = T.word(L, "least-reported");
  const rStart = wFollow + 0.1;
  const rEnd = Math.min(wLeast + 0.2, t1 - 1.2);
  const lens = busy.map((s) => s.x1 - s.x0 + 12);
  const total = lens.reduce((a, c) => a + c, 0);
  const cum = [];
  lens.reduce((a, c, k) => ((cum[k] = a), a + c), 0);
  const ticks = ss.map((s) => {
    const n = Math.round(1 + dens[s.i] * dens[s.i] * 9);
    const r = C.rng(s.i + 400);
    return Array.from({ length: n }, () => s.x0 + r() * (s.x1 - s.x0));
  });
  const cv = C.canvas(
    tl,
    scene,
    (ctx, t) => {
      const a = C.phase(t, t0, 0.5);
      if (a <= 0) return;
      ctx.lineCap = "round";
      for (const s of ss) {
        ctx.globalAlpha = a;
        ctx.strokeStyle = K.rule;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(s.x0 - 6, s.y);
        ctx.lineTo(s.x1 + 6, s.y);
        ctx.stroke();
      }
      // the reports along each street, as they come in
      ctx.fillStyle = K.ink;
      ss.forEach((s, k) => {
        ticks[k].forEach((x, j) => {
          const p = C.phase(t, wAudit + 0.1 + 0.8 * M.hash(k * 31 + j), 0.2);
          if (p <= 0) return;
          ctx.globalAlpha = p;
          ctx.fillRect(x - 2, s.y - 13, 4, 10);
        });
      });
      // the route, street by street along the busy ones
      const d = total * C.phase(t, rStart, rEnd - rStart, "in-out-quad");
      ctx.globalAlpha = 1;
      ctx.strokeStyle = K.gold;
      ctx.lineWidth = 7;
      busy.forEach((s, k) => {
        const got = M.clamp(d - cum[k], 0, lens[k]);
        if (got <= 0) return;
        const back = s.row % 2 === 1;
        const xa = back ? s.x1 + 6 : s.x0 - 6;
        const xb = back ? xa - got : xa + got;
        ctx.beginPath();
        ctx.moveTo(xa, s.y);
        ctx.lineTo(xb, s.y);
        ctx.stroke();
      });
      ctx.globalAlpha = 1;
    },
    { x: 0, y: 0, w: W, h: H },
  );
  scene.prepend(cv.el); // behind the type
  return chip ? [cv.el, chip] : [cv.el];
}
