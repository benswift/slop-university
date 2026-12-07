// Passed on the Day, Explained: the scenes this video draws for itself
// (beats.js calls one export per `scene` beat in spec.json). Every number on
// screen is the paper's (slop-paper-backyard-pool-barrier-5e3jfu): the four
// criteria from its Method, the 1,058 inspections, 312 homes and 76 weeks from
// its abstract, the 61.4 / 27.6 / 11.0% split and the register's 98.1% from its
// Results, the 14.6-week mean sojourn against a 156-week certificate from
// Figure 2's text, and the 57.9% and 84.3% from its Results. The barrier is a
// schematic plan; the 1,058 marks are the inspections split 650 / 292 / 116 by
// those shares, in a seeded order.

import * as M from "./kit/motion/motion.js";
import * as C from "./kit/motion/canvas.js";

// ---------------------------------------------------------------- the data
const COUNTS = [650, 292, 116]; // all met, one defect, two or more: 1,058
const N = COUNTS.reduce((a, b) => a + b, 0);

// ---------------------------------------------------------------- geometry
// One barrier is drawn in a D x D box; in the field each inspection is a
// MARK-px square, so the barrier at full size is the mark at zoom Z0.
const D = 660;
const MARK = 22;
const Z0 = D / MARK; // 30
const ROWS = 20;
const PITCH = 30;
const COLS = Math.ceil(N / ROWS); // 53
const GX = Math.round((1920 - ((COLS - 1) * PITCH + MARK)) / 2); // 169
const GY = 168;
const slotXY = (k) => ({
  x: GX + Math.floor(k / ROWS) * PITCH + MARK / 2,
  y: GY + (k % ROWS) * PITCH + MARK / 2,
});
const pctX = (f) => GX + (f * N * PITCH) / ROWS; // a share of the inspections, as x
const LEFT = { x: 520, y: 445 }; // the barrier beside the checklist
const MID = { x: 960, y: 445 }; // the barrier alone, centred

// marks: state, unsorted slot, sorted slot. The gold mark is a one-defect
// inspection sitting near MID before the sort, and inside the one-defect
// block after it.
const GOLD_SLOT = 26 * ROWS + 10; // col 26, row 10 -> (960, 461)
const GOLD_SORTED = COUNTS[0] + 159; // col 40, row 9
const MARKS = (() => {
  const r = C.rng(5e3);
  const states = COUNTS.flatMap((n, s) => Array(n).fill(s));
  const goldIx = COUNTS[0] + 159; // the gold mark's index among the states
  // a seeded shuffle of slots, with the gold mark's slot fixed
  const slots = Array.from({ length: N }, (_, k) => k).filter((k) => k !== GOLD_SLOT);
  for (let i = slots.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [slots[i], slots[j]] = [slots[j], slots[i]];
  }
  slots.splice(goldIx, 0, GOLD_SLOT);
  return states.map((s, m) => ({
    s,
    u: slotXY(slots[m]),
    v: slotXY(m), // sorted: state order, column by column
    gold: m === goldIx,
    d: M.hash(m + 11),
  }));
})();
const GOLD = MARKS.find((m) => m.gold);

// ---------------------------------------------------------------- helpers
const ink = "var(--video-text)";
const gold = "var(--video-accent)";
const muted = "var(--muted)";
const hairline = "var(--hairline)";
const hidden = (els) => M.set(els, { opacity: 0 });

function tokens(S) {
  const cs = getComputedStyle(S.root);
  const v = (k) => cs.getPropertyValue(k).trim();
  return {
    ink: v("--video-text"),
    gold: v("--video-accent"),
    muted: v("--muted"),
    hairline: v("--hairline"),
    ground: v("--video-ground"),
  };
}

function div(parent, s, x, y, style = {}) {
  const e = M.el("div", { text: s }, parent);
  Object.assign(
    e.style,
    { position: "absolute", left: "0px", top: "0px", whiteSpace: "nowrap" },
    style,
  );
  M.set(e, { x, y });
  e.setAttribute("data-motion", "");
  return e;
}
const shape = (parent, tag, attrs, style = {}) => {
  const e = M.svg(tag, attrs, parent);
  Object.assign(e.style, style);
  return e;
};

// the researcher speaking, top right: headshot, name and school on one line
function speaker(scene, A, img, ref) {
  const who = A.people[ref.headshot];
  const box = M.layer(scene, 1250, 18);
  const face = img(ref);
  face.classList.add("headshot");
  Object.assign(face.style, {
    position: "absolute",
    left: "0px",
    top: "0px",
    width: "96px",
    height: "96px",
  });
  box.appendChild(face);
  const name = M.el("div", { text: who.name }, box);
  Object.assign(name.style, {
    position: "absolute",
    left: "118px",
    top: "2px",
    fontSize: "40px",
    fontWeight: "400",
    whiteSpace: "nowrap",
  });
  const school = M.el("div", { text: who.school }, box);
  Object.assign(school.style, {
    position: "absolute",
    left: "118px",
    top: "54px",
    fontSize: "30px",
    whiteSpace: "nowrap",
    color: "var(--video-text-2)",
  });
  hidden(box);
  return box;
}

// ---------------------------------------------------------------- the barrier
// A backyard pool barrier in plan, in a D x D box: the fence round the pool,
// the gate in its bottom side, the non-climbable zone outside the fence, and
// a garden chair standing in that zone. `outer` takes the engine's opacity;
// `inner` is placed and scaled by a camera's draw, never tweened.
const FENCE = [110, 550];
const ZONE = [30, 630];
const GATE = [270, 390];
function planBarrier(scene) {
  const outer = M.layer(scene, 0, 0);
  const inner = M.el("div", {}, outer);
  Object.assign(inner.style, {
    position: "absolute",
    left: "0px",
    top: "0px",
    width: `${D}px`,
    height: `${D}px`,
    transformOrigin: "0 0",
  });
  const s = M.svg("svg", { width: D, height: D, viewBox: `0 0 ${D} ${D}` }, inner);
  Object.assign(s.style, { overflow: "visible", display: "block" });
  const [f0, f1] = FENCE;
  const [z0, z1] = ZONE;
  const p = {};
  // the zone: a dashed boundary 900 mm out from the fence, and the band on the
  // right that lights when something stands in it
  p.zoneHi = shape(
    s,
    "rect",
    { x: f1, y: f0, width: z1 - f1, height: f1 - f0 },
    {
      fill: gold,
      fillOpacity: "0.3",
    },
  );
  p.zone = shape(
    s,
    "rect",
    { x: z0, y: z0, width: z1 - z0, height: z1 - z0, fill: "none" },
    { stroke: muted, strokeWidth: "3px", strokeDasharray: "16 12" },
  );
  // the pool, with a few ripples
  p.pool = M.svg("g", {}, s);
  shape(
    p.pool,
    "rect",
    { x: 165, y: 160, width: 330, height: 260, rx: 42 },
    { fill: hairline, stroke: ink, strokeWidth: "3px" },
  );
  for (const [x, y] of [
    [230, 230],
    [330, 300],
    [250, 350],
  ])
    shape(
      p.pool,
      "path",
      { d: `M${x},${y} q20,-12 40,0 q20,12 40,0`, fill: "none" },
      { stroke: muted, strokeWidth: "3px", strokeLinecap: "round" },
    );
  // the fence, the gate's posts and the gate
  p.fence = shape(
    s,
    "path",
    {
      d: `M${GATE[0]},${f1} L${f0},${f1} L${f0},${f0} L${f1},${f0} L${f1},${f1} L${GATE[1]},${f1}`,
      fill: "none",
    },
    { stroke: ink, strokeWidth: "6px", strokeLinejoin: "miter" },
  );
  p.posts = M.svg("g", {}, s);
  for (const [x, y] of [
    [f0, f0],
    [f1, f0],
    [f0, f1],
    [f1, f1],
    [GATE[0], f1],
    [GATE[1], f1],
  ])
    shape(p.posts, "rect", { x: x - 9, y: y - 9, width: 18, height: 18 }, { fill: ink });
  p.gate = shape(
    s,
    "rect",
    { x: GATE[0], y: f1 - 4, width: GATE[1] - GATE[0], height: 8 },
    { fill: ink },
  );
  M.set(p.gate, { transformOrigin: "0% 50%", rotation: 72 });
  p.swing = shape(
    s,
    "path",
    {
      d: `M${GATE[1]},${f1} A${GATE[1] - GATE[0]},${GATE[1] - GATE[0]} 0 0 1 ${GATE[0] + 31},${f1 + 95}`,
      fill: "none",
    },
    { stroke: muted, strokeWidth: "3px", strokeDasharray: "8 10" },
  );
  // the 900 mm dimension across the right-hand band, below the fence line
  p.dim = M.svg("g", {}, s);
  const dy = f1 + 30;
  shape(
    p.dim,
    "path",
    {
      d: `M${f1},${dy} L${z1},${dy} M${f1},${dy - 12} L${f1},${dy + 12} M${z1},${dy - 12} L${z1},${dy + 12}`,
      fill: "none",
    },
    { stroke: ink, strokeWidth: "3px" },
  );
  const dl = M.svg(
    "text",
    { x: z1 + 14, y: dy + 12, "text-anchor": "start", text: "900 mm" },
    p.dim,
  );
  Object.assign(dl.style, { fontSize: "34px", fontWeight: 400, fill: ink });
  // a garden chair in plan: seat, back and arms, set down at an angle in the zone
  p.chair = M.svg("g", {}, s);
  const cx = f1 + 12;
  const cy = 272;
  shape(
    p.chair,
    "rect",
    { x: cx, y: cy, width: 54, height: 60, rx: 6 },
    { fill: "var(--video-ground)", stroke: gold, strokeWidth: "5px" },
  );
  shape(
    p.chair,
    "path",
    {
      d: `M${cx + 54},${cy - 10} L${cx + 54},${cy + 70} M${cx - 2},${cy - 4} L${cx + 54},${cy - 4} M${cx - 2},${cy + 64} L${cx + 54},${cy + 64}`,
      fill: "none",
    },
    { stroke: gold, strokeWidth: "9px", strokeLinecap: "round" },
  );
  M.set(p.chair, { rotation: -12 });
  return { outer, inner, p };
}
// place a barrier's inner box with its centre at (x, y) at scale s
const placeBox = (inner, x, y, s) => {
  inner.style.transform = `translate(${x - (D / 2) * s}px, ${y - (D / 2) * s}px) scale(${s})`;
};

// a tick or a cross in a box, drawn on
function checkMark(parent, cross) {
  const s = M.svg("svg", { width: 56, height: 56, viewBox: "0 0 56 56" }, parent);
  Object.assign(s.style, { position: "absolute", left: "0px", top: "0px", overflow: "visible" });
  shape(
    s,
    "rect",
    { x: 2, y: 2, width: 52, height: 52, fill: "none" },
    { stroke: ink, strokeWidth: "3px" },
  );
  const d = cross ? "M14,14 L42,42 M42,14 L14,42" : "M12,29 L23,40 L44,15";
  const mark = shape(
    s,
    "path",
    { d, fill: "none", pathLength: 1 },
    {
      stroke: cross ? gold : ink,
      strokeWidth: "6px",
      strokeLinecap: "round",
      strokeLinejoin: "round",
      strokeDasharray: "1 2",
      strokeDashoffset: "1",
    },
  );
  return mark;
}

// ---------------------------------------------------------------- the field
// The canvas of 1,058 marks. cam(t) gives the zoom z and the screen point
// C where the gold mark's position sits; a mark at layout position p is drawn
// at C + (p - g) * z. Large marks become little barriers in plan.
function glyph(ctx, x, y, s, a, col) {
  const k = s / D;
  ctx.globalAlpha = a;
  ctx.fillStyle = col.hairline;
  ctx.strokeStyle = col.ink;
  ctx.lineWidth = Math.max(0.8, 3 * k);
  const pr = 42 * k;
  ctx.beginPath();
  ctx.roundRect(x + (165 - D / 2) * k, y + (160 - D / 2) * k, 330 * k, 260 * k, pr);
  ctx.fill();
  ctx.stroke();
  ctx.lineWidth = Math.max(1, 6 * k);
  const f0 = (FENCE[0] - D / 2) * k;
  const f1 = (FENCE[1] - D / 2) * k;
  ctx.beginPath();
  ctx.moveTo(x + (GATE[0] - D / 2) * k, y + f1);
  ctx.lineTo(x + f0, y + f1);
  ctx.lineTo(x + f0, y + f0);
  ctx.lineTo(x + f1, y + f0);
  ctx.lineTo(x + f1, y + f1);
  ctx.lineTo(x + (GATE[1] - D / 2) * k, y + f1);
  ctx.moveTo(x + (GATE[0] - D / 2) * k, y + f1);
  ctx.lineTo(x + (GATE[1] - D / 2) * k, y + f1);
  ctx.stroke();
  ctx.strokeStyle = col.muted;
  ctx.lineWidth = Math.max(0.6, 3 * k);
  ctx.setLineDash([16 * k, 12 * k]);
  const z0 = (ZONE[0] - D / 2) * k;
  ctx.strokeRect(x + z0, y + z0, (ZONE[1] - ZONE[0]) * k, (ZONE[1] - ZONE[0]) * k);
  ctx.setLineDash([]);
}

// a mark at (x, y), size s, in state style st (-1: not yet known)
function mark(ctx, x, y, s, st, a, col) {
  const h = s / 2;
  ctx.globalAlpha = a;
  if (st === 0) {
    ctx.fillStyle = col.ink;
    ctx.fillRect(x - h, y - h, s, s);
    return;
  }
  const w = st < 0 ? 2 : 2.5;
  ctx.strokeStyle = st < 0 ? col.muted : col.ink;
  ctx.lineWidth = w;
  ctx.strokeRect(x - h + w / 2, y - h + w / 2, s - w, s - w);
  if (st === 2) {
    const q = h * 0.5;
    ctx.beginPath();
    ctx.moveTo(x - q, y - q);
    ctx.lineTo(x + q, y + q);
    ctx.moveTo(x + q, y - q);
    ctx.lineTo(x - q, y + q);
    ctx.stroke();
  }
}

// the gold mark's barrier fades into its square as the zoom passes z 3.2..1.8
const svgAlpha = (z) => M.clamp((z - 1.8) / 1.4, 0, 1);

function fieldCanvas(tl, scene, S, W, H, { cam, pos, state, fade = () => 1 }) {
  const col = tokens(S);
  return C.canvas(
    tl,
    scene,
    (ctx, t) => {
      const { z, c, g } = cam(t);
      const all = fade(t, z);
      if (all <= 0) return;
      const s = MARK * z;
      const ga = M.clamp((s - 60) / 90, 0, 1);
      const pad = s;
      const grey = [];
      for (let m = 0; m < N; m++) {
        const mk = MARKS[m];
        const p = pos(mk, t);
        const x = c.x + (p.x - g.x) * z;
        const y = c.y + (p.y - g.y) * z;
        if (x < -pad || x > W + pad || y < -pad || y > H + pad) continue;
        if (mk.gold) {
          const a = 1 - svgAlpha(z);
          if (a > 0) {
            ctx.globalAlpha = a * all;
            ctx.fillStyle = col.gold;
            ctx.fillRect(x - s / 2, y - s / 2, s, s);
          }
          continue;
        }
        if (ga > 0) glyph(ctx, x, y, s, ga * all, col);
        if (ga < 1) grey.push([mk, x, y]);
      }
      for (const [mk, x, y] of grey) {
        const r = state(mk, t);
        if (r < 1) mark(ctx, x, y, s, -1, (1 - ga) * (1 - r) * all, col);
        if (r > 0) mark(ctx, x, y, s, mk.s, (1 - ga) * r * all, col);
      }
    },
    { x: 0, y: 0, w: W, h: H },
  );
}
// a field canvas shows only over its own scene's window
function showOnly(tl, cv, t0) {
  cv.el.setAttribute("data-layout-allow-occlusion", "");
  M.set(cv.el, { opacity: 0 });
  tl.set(cv.el, { opacity: 1 }, t0);
}

// a log zoom from z = a to z = b over [t0, t0 + dur], eased in log space
const logZoom = (t, t0, dur, a, b) => {
  const p = C.phase(t, t0, dur, "in-out-cubic");
  return Math.exp(Math.log(a) + (Math.log(b) - Math.log(a)) * p);
};
// the screen point the gold mark sits at for a pure zoom that puts it at
// `at` when z = Z0 and on its own layout position g when z = 1
const zoomAbout = (at, g, z) => {
  const F = { x: (at.x - Z0 * g.x) / (1 - Z0), y: (at.y - Z0 * g.y) / (1 - Z0) };
  return { x: F.x + (g.x - F.x) * z, y: F.y + (g.y - F.y) * z };
};

// ---------------------------------------------------------------- scenes
// shared between the barrier scene and the field, which takes the same
// barrier over and pulls back from it
const shared = {};

export function barrier({ b, t0, t1, tl, T, A, W, scene, img }) {
  const L = b.line; // 1: the method, 2: the visit
  const bar = planBarrier(scene);
  shared.bar = bar;
  const { p } = bar;
  placeBox(bar.inner, LEFT.x, LEFT.y, 1);
  hidden([bar.outer, p.chair, p.zoneHi, p.swing]);
  // the barrier draws on as the line starts
  t0 -= 0.3;
  tl.to(bar.outer, { opacity: 1 }, t0, { dur: 0.4 });
  p.fence.setAttribute("pathLength", 1);
  Object.assign(p.fence.style, { strokeDasharray: "1 2", strokeDashoffset: "1" });
  tl.to(p.fence, { strokeDashoffset: 0 }, t0 + 0.05, { dur: 0.9, ease: "in-out-cubic" });
  hidden([p.pool, p.posts, p.gate, p.zone, p.dim]);
  tl.to(p.pool, { opacity: 1 }, t0 + 0.1, { dur: 0.5 });
  tl.to(p.posts, { opacity: 1 }, t0 + 0.8, { dur: 0.3 });
  tl.to(p.gate, { opacity: 1 }, t0 + 0.9, { dur: 0.3 });
  tl.to([p.zone, p.dim], { opacity: 1 }, T.word(L, "barrier"), { dur: 0.6 });

  const who = speaker(scene, A, img, b.speaker);
  M.appear(tl, who, t0 + 0.2, { dur: 0.5 });
  M.vanish(tl, who, T.end(L) + 0.3, { dur: 0.4 });

  // the certifier's checklist, its four criteria in the paper's terms
  const items = [
    "Gate self-closes and self-latches",
    "No climbable object within 900 mm",
    "No gap over 100 mm",
    "Height and latch position to standard",
  ];
  const X = 1010;
  const head = div(scene, "The certifier’s four criteria", X, 196, {
    fontSize: "32px",
    fontWeight: "600",
    letterSpacing: "0.08em",
    textTransform: "uppercase",
    color: "var(--video-accent-2)",
  });
  hidden(head);
  M.appear(tl, head, T.word(L, "checked"), { dur: 0.5 });
  const list = T.word(L, b.list ?? "four");
  const rows = items.map((s, k) => {
    const row = M.layer(scene, X, 270 + k * 104);
    const marks = M.el("div", {}, row);
    Object.assign(marks.style, { position: "absolute", left: "0px", top: "0px" });
    const tick = checkMark(marks, false);
    const cross = k === 1 ? checkMark(marks, true) : null;
    if (cross) {
      // the cross shares the tick's box: hide the second box outline
      cross.parentNode.firstChild.style.stroke = "none";
    }
    const lab = M.el("div", { text: s }, row);
    Object.assign(lab.style, {
      position: "absolute",
      left: "84px",
      top: "4px",
      fontSize: "38px",
      fontWeight: "400",
      whiteSpace: "nowrap",
    });
    hidden(row);
    M.appear(tl, row, list + 0.1 + k * 0.22, { dur: 0.45 });
    return { row, tick, cross, lab };
  });

  // the visit: the gate swings shut and latches; gap and height pass; a chair
  // stands in the zone
  const V = L + 1;
  const swing = T.word(V, "swings");
  tl.to(p.swing, { opacity: 1 }, T.word(V, "gate") - 0.1, { dur: 0.3 });
  tl.to(p.gate, { rotation: 0 }, swing, { dur: 0.55, ease: "in-quad" });
  tl.to(p.swing, { opacity: 0 }, swing + 0.5, { dur: 0.3 });
  const latch = T.word(V, "latches");
  tl.to(rows[0].tick, { strokeDashoffset: 0 }, latch, { dur: 0.35, ease: "out-cubic" });
  tl.to(rows[2].tick, { strokeDashoffset: 0 }, latch + 0.45, { dur: 0.35, ease: "out-cubic" });
  tl.to(rows[3].tick, { strokeDashoffset: 0 }, latch + 0.75, { dur: 0.35, ease: "out-cubic" });
  const chair = T.word(V, "chair");
  tl.fromTo(p.chair, { opacity: 0, y: -40 }, { opacity: 1, y: 0 }, chair - 0.1, {
    dur: 0.45,
    ease: "out-cubic",
  });
  const inside = T.word(V, "inside");
  tl.to(p.zoneHi, { opacity: 1 }, inside, { dur: 0.4 });
  tl.to(rows[1].cross, { strokeDashoffset: 0 }, inside + 0.1, { dur: 0.4, ease: "out-cubic" });
  // the failed criterion's words turn gold: a gold copy fades in over them
  const goldLab = rows[1].lab.cloneNode(true);
  goldLab.style.color = gold;
  goldLab.setAttribute("data-layout-allow-overlap", "");
  rows[1].row.appendChild(goldLab);
  M.set(goldLab, { opacity: 0 });
  tl.to(goldLab, { opacity: 1 }, inside + 0.1, { dur: 0.3 });
  const verdict = div(scene, "One defect", X + 84, 270 + 4 * 104 + 20, {
    fontSize: "60px",
    fontWeight: "300",
    color: gold,
  });
  hidden(verdict);
  M.appear(tl, verdict, T.word(V, "zone") - 0.6, { dur: 0.5 });
  // the barrier stays: the field takes it over
  return [head, verdict, ...rows.map((r) => r.row)];
}

// The pull-back: the same barrier glides to the centre, then a log zoom takes
// it down to one gold mark among the 1,058 inspections; the counts land as
// they are said. Then (line 4) the marks show their states and sort into the
// paper's three shares, and (line 5) the register's 98.1% draws on above them.
export function field({ b, t0, tl, T, A, S, W, H, scene, img }) {
  const L = b.line;
  const bar = shared.bar;
  const tg = T.start(L) + 0.1;
  const zs = T.word(L, "one", 2);
  const ze = T.word(L, "fifty-eight") + 0.2;
  const cam = (t) => {
    if (t < zs) {
      const p = C.phase(t, tg, 1.1, "in-out-cubic");
      return { z: Z0, c: { x: M.lerp(LEFT.x, MID.x, p), y: M.lerp(LEFT.y, MID.y, p) }, g: GOLD.u };
    }
    const z = logZoom(t, zs, ze - zs, Z0, 1);
    return { z, c: zoomAbout(MID, GOLD.u, z), g: GOLD.u };
  };
  tl.draw((t) => {
    const { z, c } = cam(t);
    placeBox(bar.inner, c.x, c.y, z / Z0);
    bar.inner.style.opacity = String(svgAlpha(z));
  });

  // the sort, from the pause before line 4
  const S4 = L + 1;
  const tr = T.start(S4) - 0.35;
  const tm = tr + 0.3;
  const state = (mk, t) => C.phase(t, tr + mk.d * 0.4, 0.3);
  const pos = (mk, t) => {
    const q = C.phase(t, tm + mk.d * 0.5, 0.9, "in-out-cubic");
    return { x: M.lerp(mk.u.x, mk.v.x, q), y: M.lerp(mk.u.y, mk.v.y, q) };
  };

  // the register's span shades the field behind the marks (line 5)
  const S5 = L + 2;
  const regEnd = pctX(0.981);
  const shade = M.layer(scene, GX - 8, GY - 8);
  Object.assign(shade.style, {
    width: `${regEnd - GX + 8}px`,
    height: `${ROWS * PITCH + 8}px`,
    background: hairline,
  });
  hidden(shade);
  tl.to(shade, { opacity: 1 }, T.word(S5, "Every"), { dur: 0.8 });

  const cv = fieldCanvas(tl, scene, S, W, H, {
    cam,
    pos,
    state,
    fade: (t) => C.phase(t, tg, 0.8),
  });
  showOnly(tl, cv, t0);

  // the counts, above the field, as they are said
  const count = (n, what, x, at) => {
    const box = M.layer(scene, x, 34);
    const num = div(box, n, 0, 0, { fontSize: "68px", fontWeight: "300" });
    const lab = div(box, what, 0, 28, { fontSize: "36px", color: "var(--video-text-2)" });
    M.set(lab, { x: num.offsetWidth + 16 });
    hidden(box);
    M.appear(tl, box, at, { dur: 0.45 });
    M.vanish(tl, box, T.start(S5) - 0.5, { dur: 0.4 });
    return box;
  };
  const counts = [
    count("1,058", "inspections", GX, T.word(L, "thousand")),
    count("312", "homes", GX + 560, T.word(L, "twelve")),
    count("76", "weeks", GX + 930, T.word(L, "seventy-six")),
  ];

  // the three shares, under their blocks
  const share = (v, what, k, at) => {
    const first = COUNTS.slice(0, k).reduce((a, n) => a + n, 0);
    const x = GX + Math.ceil(first / ROWS) * PITCH;
    const box = M.layer(scene, x, GY + ROWS * PITCH + 4);
    div(box, v, 0, 0, { fontSize: "58px", fontWeight: "300" });
    div(box, what, 0, 66, { fontSize: "34px", color: "var(--video-text-2)" });
    hidden(box);
    M.appear(tl, box, at, { dur: 0.5 });
    return box;
  };
  const shares = [
    share("61.4%", "All criteria met", 0, T.word(S4, "sixty-one")),
    share("27.6%", "One defect", 1, T.word(S4, "one")),
    share("11.0%", "Two or more", 2, T.word(S4, "more")),
  ];

  // the register: its figure, and a rule across 98.1% of the same field
  const reg = M.layer(scene, GX, 26);
  const regNum = div(reg, "98.1%", 0, 0, { fontSize: "68px", fontWeight: "300" });
  const regLab = div(reg, "Council register", 0, 28, {
    fontSize: "36px",
    color: "var(--video-text-2)",
  });
  M.set(regLab, { x: regNum.offsetWidth + 16 });
  hidden(reg);
  M.appear(tl, reg, T.word(S5, "ninety-eight"), { dur: 0.45 });
  const rule = M.layer(scene, GX, 118);
  Object.assign(rule.style, { width: `${regEnd - GX}px`, height: "12px", background: ink });
  M.set(rule, { scaleX: 0, transformOrigin: "0 50%" });
  tl.to(rule, { scaleX: 1 }, T.word(S5, "register"), { dur: 1.1, ease: "in-out-cubic" });
  const ends = [GX, regEnd].map((x) => {
    const e = M.layer(scene, x - 1, 112);
    Object.assign(e.style, { width: "3px", height: "24px", background: ink });
    hidden(e);
    return e;
  });
  tl.to(ends[0], { opacity: 1 }, T.word(S5, "register"), { dur: 0.2 });
  tl.to(ends[1], { opacity: 1 }, T.word(S5, "register") + 1.0, { dur: 0.2 });

  const who = speaker(scene, A, img, b.speaker);
  M.appear(tl, who, T.start(S5) - 0.1, { dur: 0.5 });

  return [bar.outer, cv.el, shade, ...counts, ...shares, reg, rule, ...ends, who];
}

// A certificate's 156 weeks as a ruler; the mean time a barrier stays fully
// compliant, 14.6 weeks, grows in gold from its start; then the certificate's
// own bar runs the whole length.
export function sojourn({ b, t0, tl, T, A, W, scene, img }) {
  const L = b.line;
  t0 -= 0.35; // arrive under the last scene's fade, so no frame is empty
  const X0 = 120;
  const X1 = 1800;
  const wk = (w) => X0 + ((X1 - X0) * w) / 156;
  const RY = 610; // the ruler's line
  const BY = 440; // the bars' top
  const BH = 130;
  const els = [];

  const who = speaker(scene, A, img, b.speaker);
  M.appear(tl, who, t0 + 0.2, { dur: 0.5 });
  els.push(who);

  // the ruler: a tick a week, taller every 13, labelled every 26
  const rd = M.layer(scene, 0, 0);
  const rs = M.svg("svg", { width: W, height: 700, viewBox: `0 0 ${W} 700` }, rd);
  Object.assign(rs.style, { overflow: "visible", display: "block" });
  const base = shape(
    rs,
    "path",
    { d: `M${X0},${RY} L${X1},${RY}`, fill: "none", pathLength: 1 },
    { stroke: ink, strokeWidth: "3px", strokeDasharray: "1 2", strokeDashoffset: "1" },
  );
  tl.to(base, { strokeDashoffset: 0 }, t0 + 0.2, { dur: 1.2, ease: "in-out-cubic" });
  const ticks = [];
  for (let w = 0; w <= 156; w++) {
    const long = w % 13 === 0;
    const tk = shape(
      rs,
      "line",
      { x1: wk(w), y1: RY, x2: wk(w), y2: RY + (long ? 30 : 14) },
      { stroke: long ? ink : muted, strokeWidth: long ? "3px" : "2px" },
    );
    M.set(tk, { opacity: 0 });
    tl.to(tk, { opacity: 1 }, t0 + 0.25 + (1.1 * w) / 156, { dur: 0.15 });
    ticks.push(tk);
  }
  const marks = [0, 26, 52, 78, 104, 130, 156].map((w) => {
    const e = div(rd, String(w), wk(w), RY + 44, { fontSize: "34px", transform: "translateX(-50%)" });
    hidden(e);
    return e;
  });
  tl.to(marks, { opacity: 1 }, t0 + 0.6, { dur: 0.4, stagger: 0.12 });
  const axis = div(rd, "Weeks since certification", X0, RY + 104, {
    fontSize: "34px",
    color: "var(--video-text-2)",
  });
  hidden(axis);
  tl.to(axis, { opacity: 1 }, t0 + 1.2, { dur: 0.5 });
  els.push(rd);

  // the certificate: an ink outline the length of the ruler, drawn on as it
  // is named
  const cert = shape(
    rs,
    "rect",
    { x: X0, y: BY, width: X1 - X0, height: BH, fill: "none", pathLength: 1 },
    { stroke: ink, strokeWidth: "4px", strokeDasharray: "1 2", strokeDashoffset: "1" },
  );
  // its outline shows faintly from the start, and draws in ink as it is named
  const faint = shape(
    rs,
    "rect",
    { x: X0, y: BY, width: X1 - X0, height: BH, fill: "none" },
    { stroke: hairline, strokeWidth: "4px" },
  );
  M.set(faint, { opacity: 0 });
  tl.to(faint, { opacity: 1 }, t0 + 0.9, { dur: 0.8 });
  const tc = T.word(L, "certificate");
  tl.to(cert, { strokeDashoffset: 0 }, tc, { dur: 1.8, ease: "in-out-cubic" });

  // the mean sojourn, in gold, from week 0
  const sj = M.layer(scene, X0, BY);
  Object.assign(sj.style, { width: `${wk(14.6) - X0}px`, height: `${BH}px`, background: gold });
  M.set(sj, { scaleX: 0, transformOrigin: "0 50%" });
  const tf = T.word(L, "fourteen");
  const ts = T.word(L, "stayed");
  tl.to(sj, { scaleX: 1 }, ts, { dur: tf + 0.3 - ts, ease: "in-out-quad" });
  els.push(sj);

  const big = (v, what, x, right, color, at) => {
    const box = M.layer(scene, 0, 0);
    const n = div(box, v, 0, 0, { fontSize: "104px", fontWeight: "300", color });
    const l = div(box, what, 0, 122, { fontSize: "36px", color: "var(--video-text-2)" });
    const w = Math.max(n.offsetWidth, l.offsetWidth);
    if (right) {
      M.set(n, { x: w - n.offsetWidth });
      M.set(l, { x: w - l.offsetWidth });
    }
    M.set(box, { x: right ? x - w : x, y: 230 });
    hidden(box);
    M.appear(tl, box, at, { dur: 0.5 });
    els.push(box);
    return box;
  };
  big("14.6 weeks", "Mean time fully compliant", X0, false, gold, tf + 0.3);
  big("156 weeks", "Certificate valid", X1, true, ink, T.word(L, "hundred"));
  return els;
}

// Back to the sorted field, and a push-in on the gold mark until it is the
// barrier again, chair and all; on "gone" the chair moves back out of the zone.
export function back({ b, t0, tl, T, W, H, S, scene }) {
  const L = b.line;
  const bar = planBarrier(scene);
  const { p } = bar;
  M.set(p.gate, { rotation: 0 });
  hidden([p.swing, bar.outer]);
  tl.to(bar.outer, { opacity: 1 }, t0, { dur: 0.01 });
  const ps = t0 + 0.45;
  const pd = 2.0;
  const cam = (t) => {
    const z = logZoom(t, ps, pd, 1, Z0);
    return { z, c: zoomAbout(LEFT, GOLD.v, z), g: GOLD.v };
  };
  tl.draw((t) => {
    const { z, c } = cam(t);
    placeBox(bar.inner, c.x, c.y, z / Z0);
    bar.inner.style.opacity = String(svgAlpha(z));
  });
  const cv = fieldCanvas(tl, scene, S, W, H, {
    cam,
    pos: (mk) => mk.v,
    state: () => 1,
    fade: (t, z) => C.phase(t, t0, 0.4) * (1 - M.clamp((z - 8) / 14, 0, 1)),
  });
  showOnly(tl, cv, t0);

  // the two shares the line gives in words, beside the barrier
  const X = 1060;
  const stat = (v, what, y, at) => {
    const box = M.layer(scene, X, y);
    div(box, v, 0, 0, { fontSize: "100px", fontWeight: "300" });
    div(box, what, 0, 118, {
      fontSize: "36px",
      lineHeight: "1.25",
      whiteSpace: "normal",
      width: "780px",
      color: "var(--video-text-2)",
    });
    hidden(box);
    M.appear(tl, box, at, { dur: 0.5 });
    return box;
  };
  const a = stat(
    "57.9%",
    "of single defects: an object standing inside the non-climbable zone",
    150,
    T.word(L, "chair"),
  );
  const gone = T.word(L, "gone");
  tl.to(p.chair, { x: 112 }, gone - 0.1, { dur: 0.8, ease: "in-out-cubic" });
  tl.to(p.zoneHi, { opacity: 0 }, gone + 0.3, { dur: 0.5 });
  const c = stat(
    "84.3%",
    "of single defects present at one inspection were absent at the next",
    470,
    gone,
  );
  return [bar.outer, cv.el, a, c];
}

// The discussion's two numbers, side by side: the register's figure and the
// inspections', each with what it counts, in the paper's own words.
export function both({ b, t0, tl, T, W, scene }) {
  const L = b.line;
  const head = div(scene, "Both are correctly computed", 0, 150, {
    width: `${W}px`,
    textAlign: "center",
    fontSize: "34px",
    fontWeight: "600",
    letterSpacing: "0.08em",
    textTransform: "uppercase",
    color: "var(--video-accent-2)",
  });
  hidden(head);
  M.appear(tl, head, t0 + 0.1, { dur: 0.5 });
  const col = (v, what, x, color, at) => {
    const box = M.layer(scene, x, 260);
    div(box, v, 0, 0, {
      width: "760px",
      textAlign: "center",
      fontSize: "200px",
      fontWeight: "300",
      color,
    });
    div(box, what, 0, 250, { width: "760px", textAlign: "center", fontSize: "56px", fontWeight: "300" });
    hidden(box);
    M.appear(tl, box, at, { dur: 0.6 });
    return box;
  };
  const l = col("98.1%", "counts certificates", W / 2 - 820, ink, t0 + 0.2);
  const r = col("61.4%", "counts barriers", W / 2 + 60, gold, t0 + 0.5);
  const rule = M.layer(scene, W / 2 - 1, 290);
  Object.assign(rule.style, { width: "2px", height: "360px", background: hairline });
  hidden(rule);
  tl.to(rule, { opacity: 1 }, t0 + 0.3, { dur: 0.5 });
  // each lifts as it is named; the other dims
  const a1 = T.word(L, "certificates");
  const a2 = T.word(L, "barriers");
  tl.to(r, { opacity: 0.35 }, a1 - 0.2, { dur: 0.4 });
  tl.to(r, { opacity: 1 }, a2 - 0.3, { dur: 0.4 });
  tl.to(l, { opacity: 0.35 }, a2 - 0.3, { dur: 0.4 });
  return [head, l, r, rule];
}
