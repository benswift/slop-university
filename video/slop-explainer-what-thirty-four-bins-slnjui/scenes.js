// The drawn scenes of "What Thirty-Four Bins Do Not Average Away, Explained"
// (spec.json names them). Every number and label on screen is the paper's
// (slop-paper-uncertainty-budgets-for-987h5j).
//
// One apparatus runs through the middle of the video: a hopper over a scale.
// In `bins` it releases the 34 bins one at a time onto a scale of each bin's
// relative expanded uncertainty; BINS below is read from the paper's Figure 2
// (fill, uncertainty, recorded surface profile and whether the surface was
// sighted, one row per marker), and agrees with every value the text states
// (range 6.3% to 68.8%, median 9.4%, B10 and B21). In `total` the same hopper
// pours 400 marks, each standing for 250 of the paper's 10^5 Monte Carlo
// draws, onto a scale of the stocktake total; the pile is built from the
// paper's mean (7,503 t) and 95% interval (7,234 t to 7,778 t) by quantile,
// so where each mark lands is schematic and the shape is the paper's. The
// lower pile is the same marks drawn in by the paper's factor of 1.49.
//
// The balls and marks live on one canvas (`RIG`), built in `bins` and carried
// into `total`, which returns it; both scenes only add type and rules around
// it. The canvas is a pure function of t.

import * as M from "./kit/motion/motion.js";
import * as C from "./kit/motion/canvas.js";
import { figure } from "./kit/beats.js";

// ------------------------------------------------------------------ shared
const tok = (S, name) => getComputedStyle(S.root).getPropertyValue(name).trim();
const inks = (S) => ({
  ink: tok(S, "--video-text"),
  gold: tok(S, "--video-accent"),
  rule: tok(S, "--rule"),
  muted: tok(S, "--muted"),
  hair: tok(S, "--hairline"),
  ground: tok(S, "--video-ground"),
});
const lerp = M.lerp;

function svgLayer(parent, W, H, before = null) {
  const d = M.layer(parent, 0, 0);
  if (before) parent.insertBefore(d, before);
  const s = M.svg("svg", { width: W, height: H, viewBox: `0 0 ${W} ${H}` }, d);
  Object.assign(s.style, { display: "block", overflow: "visible" });
  return { d, s };
}

// a line (or lines) of type, hidden, at (x, y); "right" and "center" align to x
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
    lh = 1.18,
    caps = false,
  } = {},
) {
  const d = M.el("div", { class: "layer", text: s }, parent);
  Object.assign(d.style, {
    fontSize: `${size}px`,
    fontWeight: String(weight),
    color,
    whiteSpace: "pre",
    lineHeight: String(lh),
    fontVariantNumeric: "tabular-nums",
    textAlign: align,
  });
  if (caps) Object.assign(d.style, { textTransform: "uppercase", letterSpacing: "0.08em" });
  const w = d.offsetWidth;
  M.set(d, { x: align === "right" ? x - w : align === "center" ? x - w / 2 : x, y, opacity: 0 });
  return d;
}

const path = (s, d, color, width = 3, extra = {}) =>
  M.svg(
    "path",
    {
      d,
      fill: "none",
      stroke: color,
      "stroke-width": width,
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      ...extra,
    },
    s,
  );

function drawIn(tl, paths, t, dur = 0.5, stagger = 0) {
  const ps = [paths].flat();
  M.prepDraw(ps);
  M.drawOn(tl, ps, t, dur, stagger, "out-cubic");
}

// who is speaking: a headshot and a name, top left, for the span of their line
function speaker(parent, img, A, ref, tl, tIn, tOut) {
  const id = ref.headshot;
  const chip = M.layer(parent, 40, 30);
  const face = img(ref);
  face.classList.add("headshot");
  Object.assign(face.style, {
    position: "absolute",
    left: "0px",
    top: "0px",
    width: "96px",
    height: "96px",
  });
  chip.appendChild(face);
  const name = M.el("div", { class: "layer", text: A.people[id]?.name ?? id }, chip);
  Object.assign(name.style, { fontSize: "32px", fontWeight: "500", whiteSpace: "nowrap" });
  M.set(name, { x: 116, y: 28 });
  M.set(chip, { opacity: 0 });
  M.appear(tl, chip, tIn, { dur: 0.5, y: 10 });
  if (tOut != null) M.vanish(tl, chip, tOut, { dur: 0.35 });
  return chip;
}

// the type of a layer under the rig's canvas, where the marks fall past it
const allowUnder = (layer) =>
  [layer, ...layer.querySelectorAll("div")].forEach((e) =>
    e.setAttribute("data-layout-allow-occlusion", ""),
  );

// a bracket under a span: a rule with a cap at each end
const bracket = (x0, x1, y, cap = 14) =>
  `M${x0} ${y - cap} L${x0} ${y} L${x1} ${y} L${x1} ${y - cap}`;

// the standard normal quantile (Acklam's rational approximation)
function invNorm(p) {
  const a = [
    -3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2, 1.38357751867269e2,
    -3.066479806614716e1, 2.506628277459239,
  ];
  const b = [
    -5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2, 6.680131188771972e1,
    -1.328068155288572e1,
  ];
  const c = [
    -7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838, -2.549732539343734,
    4.374664141464968, 2.938163982698783,
  ];
  const d = [7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996, 3.754408661907416];
  const lo = 0.02425;
  if (p < lo || p > 1 - lo) {
    const q = Math.sqrt(-2 * Math.log(p < lo ? p : 1 - p));
    const v =
      (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
      ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
    return p < lo ? v : -v;
  }
  const q = p - 0.5;
  const r = q * q;
  return (
    ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q) /
    (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1)
  );
}

// ---------------------------------------------------------------- the data
// The paper's Figure 2, marker by marker, in order of uncertainty:
// [fill as a fraction of eave height, relative expanded uncertainty (%, k = 2),
//  recorded surface profile, surface not sighted]
const BINS = [
  [0.905, 6.33, "peaked", 0],
  [0.905, 6.53, "drawn", 0],
  [0.982, 6.77, "peaked", 0],
  [0.897, 6.85, "drawn", 0],
  [0.676, 6.91, "peaked", 0],
  [0.789, 6.98, "peaked", 0],
  [0.706, 7.06, "peaked", 0],
  [0.95, 7.15, "peaked", 0],
  [0.639, 7.18, "drawn", 0],
  [0.796, 7.48, "peaked", 0],
  [0.7, 7.52, "drawn", 0],
  [0.625, 7.85, "peaked", 0],
  [0.899, 8.14, "peaked", 0],
  [0.802, 8.25, "peaked", 0],
  [0.595, 8.36, "drawn", 0],
  [0.472, 8.88, "level", 0],
  [0.805, 9.32, "level", 0],
  [0.671, 9.49, "peaked", 0],
  [0.754, 10.68, "drawn", 0],
  [0.626, 10.98, "drawn", 0],
  [0.709, 11.17, "peaked", 0],
  [0.703, 11.91, "level", 0],
  [0.221, 11.99, "peaked", 0],
  [0.485, 12.59, "peaked", 0],
  [0.264, 12.85, "drawn", 0],
  [0.404, 14.39, "peaked", 0],
  [0.633, 16.15, "drawn", 0],
  [0.86, 17.92, "drawn", 1],
  [0.485, 22.67, "drawn", 0],
  [0.568, 27.51, "drawn", 1],
  [0.445, 29.7, "peaked", 1],
  [0.153, 29.79, "level", 0], // B10: wheat, levelled at 15% fill
  [0.233, 41.37, "peaked", 1],
  [0.309, 68.8, "drawn", 0], // B21: barley, drawn down to 31% of eave height
].map(([fill, u, profile, unsighted]) => ({ fill, u, profile, unsighted: !!unsighted }));
const LOWEST = 0;
const B10 = 31;
const B21 = 33;

const MEDIAN = 9.4;
const MC = { mean: 7503, lo: 7234, hi: 7778, n: 100000 };
const COUNT = 7511;
const EXPANDED = 278;
const MATERIALITY = 190;
const FACTOR = 1.49;

// ----------------------------------------------------------------- the rig
// The hopper, the canvas and every ball's and mark's schedule, built once in
// `bins` and carried into `total`.
const RIG = {};

// a small cutaway bin: walls, roof and the grain at its fill and profile.
// It strokes in currentColor, so a tween of `color` on the group relights it.
function miniBin(s, x, y, w, { fill, profile }) {
  const roofH = w * 0.26;
  const wallH = w * 1.1;
  const eave = y + roofH;
  const floor = eave + wallH;
  const yw = floor - fill * wallH;
  const cone = 0.266 * w;
  const mid =
    profile === "peaked" ? yw - cone : profile === "drawn" ? Math.min(yw + cone, floor - 2) : yw;
  const g = M.svg("g", {}, s);
  g.style.color = "var(--video-text)";
  M.svg(
    "path",
    {
      d: `M${x} ${floor} L${x} ${yw} L${x + w / 2} ${mid} L${x + w} ${yw} L${x + w} ${floor} Z`,
      fill: "currentColor",
      "fill-opacity": 0.28,
      stroke: "none",
    },
    g,
  );
  path(g, `M${x} ${yw} L${x + w / 2} ${mid} L${x + w} ${yw}`, "currentColor", 2.5);
  path(
    g,
    `M${x} ${eave} L${x} ${floor} L${x + w} ${floor} L${x + w} ${eave} M${x - 5} ${eave + 2} L${x + w / 2} ${y} L${x + w + 5} ${eave + 2}`,
    "currentColor",
    3,
  );
  M.set(g, { opacity: 0 });
  return g;
}

function buildRig({ tl, S, T, W, H, scene, K, under }) {
  const R = RIG;
  const cx = W / 2;
  R.K = K;
  R.mouth = { x: cx, y: 352 };
  R.top = 205; // inside the hopper

  // ---- the bins' scale: 5% to 80%, a doubling every PXD px
  const AX0 = 90;
  const PXD = (W - 180) / 4;
  R.xOfU = (u) => AX0 + PXD * Math.log2(u / 5);
  R.base1 = 900;
  R.base2 = 1196;
  const D = 48;
  R.r = D / 2 - 2;
  // bin edges fall on the median, so the line the paper reports cuts no ball
  const xMed = R.xOfU(MEDIAN);
  const col = (u) => Math.floor((R.xOfU(u) - xMed) / D);

  // release order: the lowest bin, then B10, both followed by eye; a seeded
  // shuffle of the rest; the four unsighted bins on top of their stacks; B21
  // last and alone
  const rnd = C.rng(34);
  const rest = BINS.map((_, i) => i).filter(
    (i) => ![LOWEST, B10, B21].includes(i) && !BINS[i].unsighted,
  );
  for (let i = rest.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [rest[i], rest[j]] = [rest[j], rest[i]];
  }
  const unsighted = BINS.map((_, i) => i).filter((i) => BINS[i].unsighted);
  const order = [LOWEST, B10, ...rest, ...unsighted, B21];

  const L2 = 2;
  const L3 = 3;
  const rel = [];
  rel.push(T.word(L2, "each") - 0.1);
  rel.push(T.word(L2, "bins"));
  // nine followed one at a time, closing up, through the pause
  let t = T.word(L2, "uncertainty") - 0.1;
  const nSolo = 9;
  for (let i = 0; i < nSolo; i++) {
    rel.push(t);
    t += lerp(0.34, 0.16, i / (nSolo - 1));
  }
  // then the rest pour, to stand before the median is named
  const pourEnd = T.word(L2, "nine") - 0.75;
  const nPour = order.length - 1 - rel.length;
  for (let i = 0; i < nPour; i++) rel.push(lerp(t, pourEnd, i / (nPour - 1)));
  rel.push(T.word(L2, "barley"));

  const heap = {};
  const heap2 = {};
  R.tGold = T.word(L3, "four");
  R.tGather = T.start(4);
  R.balls = order.map((i, n) => {
    const b = BINS[i];
    const k = col(b.u);
    const h = (heap[k] = (heap[k] ?? 0) + 1) - 1;
    const solo = n < 2 + nSolo || i === B21;
    const ball = {
      i,
      n,
      unsighted: b.unsighted,
      x: xMed + (k + 0.5) * D,
      y: R.base1 - D / 2 - h * D,
      tRel: rel[n],
      tLand: rel[n] + (solo ? 0.55 : 0.45),
      gDelay: 0.3 * M.hash(i + 11),
    };
    if (b.unsighted) {
      const h2 = (heap2[k] = (heap2[k] ?? 0) + 1) - 1;
      ball.y2 = R.base2 - D / 2 - h2 * D;
      ball.tSlide = T.word(L3, "hid") + 0.45 + 0.12 * Object.keys(heap2).length;
    }
    return ball;
  });
  R.ball = Object.fromEntries(R.balls.map((b) => [b.i, b]));
  R.tB21 = [T.word(L2, "sixty-nine"), T.start(L3)];

  // ---- the total's scale: tonnes, PXT px to the tonne about the mean
  const PXT = 1.1;
  R.xOfT = (v) => cx + (v - MC.mean) * PXT;
  R.baseT = 860;
  R.baseT2 = 1500;
  const d = 15;
  R.mr = d / 2 - 0.5;
  const N = 400;
  R.per = MC.n / N;
  const sdLo = (MC.mean - MC.lo) / 1.96;
  const sdHi = (MC.hi - MC.mean) / 1.96;
  const vals = Array.from({ length: N }, (_, i) => {
    const z = invNorm((i + 0.5) / N);
    return MC.mean + z * (z < 0 ? sdLo : sdHi);
  });
  const r2 = C.rng(7503);
  const ord = vals.map((_, i) => i);
  for (let i = N - 1; i > 0; i--) {
    const j = Math.floor(r2() * (i + 1));
    [ord[i], ord[j]] = [ord[j], ord[i]];
  }
  // the first draw lands a little right of the middle, where it can be seen
  const first = Math.round(0.62 * N);
  ord.splice(ord.indexOf(first), 1);
  ord.unshift(first);

  const L4 = 4;
  const L6 = 6;
  const tr = [T.word(L4, "total")];
  let u = T.word(L4, "So") + 0.15;
  const mSolo = 9;
  for (let i = 0; i < mSolo; i++) {
    tr.push(u);
    u += lerp(0.3, 0.1, i / (mSolo - 1));
  }
  const pour0 = Math.max(u, T.word(L4, "hundred") - 0.1);
  const pour1 = T.start(5) - 1.05;
  const stack = {};
  const stack2 = {};
  const tCopy0 = T.word(L6, "differ");
  const marks = ord.map((i, n) => {
    const v = vals[i];
    const k = Math.round((R.xOfT(v) - cx) / d);
    const h = (stack[k] = (stack[k] ?? 0) + 1) - 1;
    const tRel =
      n < tr.length
        ? tr[n]
        : lerp(pour0, pour1, Math.pow((n - tr.length) / (N - tr.length - 1), 0.85));
    return {
      n,
      v,
      first: n === 0,
      x: cx + k * d,
      y: R.baseT - d / 2 - h * d,
      tRel,
      tLand: tRel + (n < tr.length ? 0.55 : 0.42),
      // the copies leave from the outside in
      tCopy: tCopy0 + 1.0 * (1 - Math.min(1, Math.abs(v - MC.mean) / 330)) + 0.25 * r2(),
    };
  });
  [...marks]
    .sort((a, b) => a.tCopy - b.tCopy)
    .forEach((m) => {
      const v2 = MC.mean + (m.v - MC.mean) / FACTOR;
      const k = Math.round((R.xOfT(v2) - cx) / d);
      const h = (stack2[k] = (stack2[k] ?? 0) + 1) - 1;
      m.x2 = cx + k * d;
      m.y2 = R.baseT2 - d / 2 - h * d;
    });
  R.marks = marks;
  R.lands = marks.map((m) => m.tLand).sort((a, b) => a - b);
  R.tSeed = R.tGather + 0.55;

  // ---- the canvas: every ball and mark as a function of t
  const circle = (ctx, x, y, r) => {
    ctx.moveTo(x + r, y);
    ctx.arc(x, y, r, 0, Math.PI * 2);
  };
  const draw = (ctx, now) => {
    const { mouth } = R;
    // the 34 bins
    const gather = now >= R.tGather;
    for (const b of R.balls) {
      if (now < b.tRel - 0.3) continue;
      let x;
      let y;
      let r = R.r;
      if (now < b.tRel) {
        const p = (now - (b.tRel - 0.3)) / 0.3;
        x = mouth.x;
        y = lerp(R.top + 30, mouth.y, p);
        r *= lerp(0.6, 1, p);
      } else if (now < b.tLand) {
        const p = (now - b.tRel) / (b.tLand - b.tRel);
        x = lerp(mouth.x, b.x, p);
        y = lerp(mouth.y, b.y, p * p);
      } else {
        x = b.x;
        y = b.y;
        const q = (now - b.tLand) / 0.28;
        if (q < 1) y -= 12 * Math.sin(Math.PI * q) * (1 - q);
      }
      let gold = 0;
      if (b.unsighted) {
        gold = C.phase(now, R.tGold, 0.4);
        y = lerp(y, b.y2, C.phase(now, b.tSlide, 0.8, "in-out-cubic"));
      }
      if (b.i === B21) gold = C.phase(now, R.tB21[0], 0.3) * (1 - C.phase(now, R.tB21[1], 0.3));
      if (gather) {
        const g = C.phase(now, R.tGather + b.gDelay, 0.6, "in-out-cubic");
        if (g >= 1) continue;
        x = lerp(x, mouth.x, g);
        y = lerp(y, R.top, g);
        r = lerp(r, 9, g);
      }
      ctx.beginPath();
      circle(ctx, x, y, r);
      ctx.fillStyle = K.ink;
      ctx.fill();
      if (gold > 0) {
        ctx.globalAlpha = gold;
        ctx.fillStyle = K.gold;
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }
    if (!gather) return;

    // one simulated count, gathered in the hopper, then the 400 marks
    const m0 = R.marks[0];
    ctx.beginPath();
    if (now >= R.tSeed && now < m0.tRel) {
      const p = C.phase(now, R.tSeed, 0.45, "out-cubic");
      circle(ctx, mouth.x, lerp(R.top, R.top + 40, p), lerp(9, 17, p));
    }
    for (const m of R.marks) {
      if (now < m.tRel) continue;
      if (now < m.tLand) {
        const p = (now - m.tRel) / (m.tLand - m.tRel);
        const y0 = m.first ? R.top + 40 : mouth.y;
        circle(
          ctx,
          lerp(mouth.x, m.x, m.first ? p * p : p),
          lerp(y0, m.y, p * p),
          m.first ? lerp(17, R.mr, p * p) : R.mr,
        );
      } else circle(ctx, m.x, m.y, R.mr);
    }
    ctx.fillStyle = K.ink;
    ctx.fill();

    // the gold copies, drawn in to what independent bins would give
    if (now < tCopy0) return;
    ctx.beginPath();
    for (const m of R.marks) {
      const p = C.phase(now, m.tCopy, 1.0, "in-out-cubic");
      if (p <= 0) continue;
      circle(ctx, lerp(m.x, m.x2, p), lerp(m.y, m.y2, p), R.mr);
    }
    ctx.fillStyle = K.gold;
    ctx.fill();
  };
  R.canvas = C.canvas(tl, scene, draw, { x: 0, y: 0, w: W, h: H });
  // transparent but full-frame: hidden outside its two scenes, and its marks
  // are meant to sit over the scales' type
  R.canvas.el.setAttribute("data-layout-allow-occlusion", "");
  M.set(R.canvas.el, { opacity: 0 });

  // ---- the hopper, over the canvas, so a ball is seen inside it
  const { d: hd, s: hs } = svgLayer(scene, W, H);
  const hop = [-1, 1].map((sg) =>
    path(
      hs,
      `M${cx + sg * 170} 150 L${cx + sg * 170} 218 L${cx + sg * 38} 314 L${cx + sg * 38} 346`,
      K.rule,
      4,
    ),
  );
  R.hopper = hd;
  R.hopperPaths = hop;
}

// ------------------------------------------------------------ 1: one bin
// A steel bin in cutaway and the record made at it: the line lowered from the
// roof hatch, the surface in the paper's three profiles, the tabulated pack
// factor.
export function bin({ t0, tl, S, T, W, H, scene }) {
  const K = inks(S);
  const L = 1;
  const { d: g, s } = svgLayer(scene, W, H);
  const bx = 250;
  const bw = W - 2 * bx;
  const cxb = W / 2;
  const eave = 330;
  const floor = 930;
  const wallH = floor - eave;
  const apex = 188;
  const FILL = 0.62;
  const CONE = Math.tan((28 * Math.PI) / 180) * (bw / 2);
  const yw = floor - FILL * wallH;
  const xl = bx + 56; // the line, under the hatch

  // the bin
  const rings = [1, 2, 3, 4, 5].map((k) =>
    path(s, `M${bx} ${eave + k * 100} L${bx + bw} ${eave + k * 100}`, K.hair, 2),
  );
  const grain = M.svg("path", { d: "", fill: K.muted, "fill-opacity": 0.4, stroke: "none" }, s);
  const surface = path(s, "", K.gold, 6);
  const ground = path(s, `M120 ${floor} L${W - 120} ${floor}`, K.rule, 3);
  const walls = [
    path(s, `M${bx} ${floor} L${bx} ${eave}`, K.rule, 5),
    path(s, `M${bx + bw} ${floor} L${bx + bw} ${eave}`, K.rule, 5),
  ];
  const roof = path(
    s,
    `M${bx - 16} ${eave + 8} L${cxb} ${apex} L${bx + bw + 16} ${eave + 8}`,
    K.rule,
    5,
  );
  // the hatch, on the roof above the wall
  const slope = (Math.atan2(apex - eave, cxb - bx) * 180) / Math.PI;
  const hx = bx + 62;
  const hy = eave + ((apex - eave) * 62) / (cxb - bx);
  const hatch = M.svg(
    "rect",
    {
      x: hx - 34,
      y: hy - 20,
      width: 68,
      height: 16,
      fill: K.ground,
      stroke: K.rule,
      "stroke-width": 4,
      transform: `rotate(${slope} ${hx} ${hy})`,
    },
    s,
  );
  const lineP = path(s, "", K.rule, 3);
  const weight = M.svg("circle", { cx: xl, cy: 0, r: 10, fill: K.ink }, s);
  const dimX = bx - 46;
  const dim = path(
    s,
    `M${dimX} ${eave} L${dimX} ${yw} M${dimX - 13} ${eave} L${dimX + 13} ${eave} M${dimX - 13} ${yw} L${dimX + 13} ${yw}`,
    K.rule,
    3,
  );
  const lead = path(s, `M${bx - 40} 268 L${hx - 30} ${hy - 26}`, K.rule, 2.5);
  M.set([grain, surface, hatch, lineP, weight], { opacity: 0 });

  const tGrain = t0 + 0.7;
  const tLine = T.word(L, "line");
  const tSurf = T.word(L, "surface");
  const tLevel = T.word(L, "level");
  const tDrawn = T.word(L, "drawn");
  drawIn(tl, [ground, ...walls, roof], t0 + 0.1, 0.7, 0.12);
  drawIn(tl, rings, t0 + 0.6, 0.5, 0.06);
  tl.to(grain, { opacity: 1 }, tGrain, { dur: 0.3 });
  tl.to(hatch, { opacity: 1 }, t0 + 0.9, { dur: 0.3 });
  tl.to(hatch, { stroke: K.gold }, T.word(L, "roof"), { dur: 0.3 });
  tl.to(hatch, { stroke: K.rule }, tLine + 0.6, { dur: 0.4 });
  drawIn(tl, lead, T.word(L, "roof"), 0.3);
  tl.to([lineP, weight], { opacity: 1 }, tLine, { dur: 0.15 });
  drawIn(tl, dim, T.word(L, "lowered") + 0.5, 0.5);
  tl.to(surface, { opacity: 1 }, tSurf, { dur: 0.35 });
  tl.draw((now) => {
    const rise = C.phase(now, tGrain, 1.1, "out-cubic");
    // +1 peaked, 0 level, -1 drawn down
    const sgn =
      1 - C.phase(now, tLevel, 0.55, "in-out-cubic") - C.phase(now, tDrawn, 0.55, "in-out-cubic");
    const w = floor - FILL * wallH * rise;
    const mid = w - sgn * CONE * rise;
    grain.setAttribute(
      "d",
      `M${bx} ${floor} L${bx} ${w} L${cxb} ${mid} L${bx + bw} ${w} L${bx + bw} ${floor} Z`,
    );
    surface.setAttribute("d", `M${bx} ${w} L${cxb} ${mid} L${bx + bw} ${w}`);
    const at = w - sgn * CONE * rise * ((xl - bx) / (bw / 2));
    const end = lerp(hy + 4, at - 10, C.phase(now, tLine, 1.0, "in-out-cubic"));
    lineP.setAttribute("d", `M${xl} ${hy + 4} L${xl} ${end}`);
    weight.setAttribute("cy", end);
  });

  const hatchL = label(scene, "roof hatch", { x: bx - 46, y: 222, align: "right" });
  M.appear(tl, hatchL, T.word(L, "roof"), { dur: 0.4, y: 10 });
  const depthL = label(scene, "depth", { x: dimX - 26, y: (eave + yw) / 2 - 22, align: "right" });
  M.appear(tl, depthL, T.word(L, "lowered") + 0.6, { dur: 0.4, y: 10 });

  // the record made at each bin
  const y0 = 1030;
  const rowH = 165;
  const kick = label(scene, "Recorded at each bin", {
    x: 90,
    y: y0,
    size: 30,
    weight: 600,
    color: "var(--video-accent-2)",
    caps: true,
  });
  const rules = [0, 1, 2, 3].map((k) =>
    path(s, `M90 ${y0 + 56 + k * rowH} L${W - 90} ${y0 + 56 + k * rowH}`, K.hair, 2),
  );
  const heads = ["Depth", "Surface", "Pack factor"].map((h, k) =>
    label(scene, h, {
      x: 90,
      y: y0 + 56 + k * rowH + 52,
      size: 44,
      weight: 300,
      color: K.muted,
    }),
  );
  M.appear(tl, kick, t0 + 0.5, { dur: 0.4, y: 10 });
  drawIn(tl, rules, t0 + 0.6, 0.6, 0.08);
  M.appear(tl, heads, t0 + 0.8, { dur: 0.4, y: 10, stagger: 0.1 });
  const vx = 400;
  const row = (k) => y0 + 56 + k * rowH;

  const depthV = label(scene, "weighted line, from the roof\nhatch to the grain at the wall", {
    x: vx,
    y: row(0) + 38,
    size: 34,
  });
  tl.to(heads[0], { color: K.ink }, T.word(L, "lowered"), { dur: 0.3 });
  M.appear(tl, depthV, T.word(L, "lowered"), { dur: 0.45, y: 10 });

  const profs = ["peaked", "level", "drawn down"];
  let px = vx;
  const profEls = profs.map((p) => {
    const e = label(scene, p, { x: px, y: row(1) + 56, size: 40, color: K.ink });
    px += e.offsetWidth + 44;
    return e;
  });
  tl.to(heads[1], { color: K.ink }, tSurf, { dur: 0.3 });
  M.appear(tl, profEls, tSurf, { dur: 0.45, y: 10, stagger: 0.08 });
  const cues = [T.word(L, "peaked"), tLevel, tDrawn];
  profEls.forEach((e, k) => {
    tl.to(e, { color: K.gold }, cues[k], { dur: 0.25 });
    if (k < 2) tl.to(e, { color: K.ink }, cues[k + 1], { dur: 0.25 });
  });

  const tPack = T.word(L, "pack");
  tl.to(heads[2], { color: K.ink }, tPack, { dur: 0.3 });
  const packs = [
    ["wheat", "1.045"],
    ["barley", "1.050"],
    ["canola", "1.035"],
  ].flatMap(([c, v], k) => [
    label(scene, c, { x: vx + k * 205, y: row(2) + 30, size: 30, color: K.muted }),
    label(scene, v, { x: vx + k * 205, y: row(2) + 70, size: 46, weight: 300 }),
  ]);
  M.appear(tl, packs, tPack, { dur: 0.45, y: 10, stagger: 0.07 });

  return [g, hatchL, depthL, kick, ...heads, depthV, ...profEls, ...packs];
}

// -------------------------------------------------- 2: thirty-four bins
// The hopper releases the 34 bins onto a scale of each bin's uncertainty; the
// median is ruled through the heap; the four unsighted bins turn gold and
// slide to a second scale.
export function bins({ b, t0, t1, tl, S, T, A, W, H, scene, img }) {
  const K = inks(S);
  const L2 = 2;
  const L3 = 3;
  const { d: under, s: us } = svgLayer(scene, W, H);
  buildRig({ tl, S, T, W, H, scene, K, under });
  const R = RIG;
  const { d: over, s: os } = svgLayer(scene, W, H);
  const els = [under, over];
  const txt = (parent, s, o) => label(parent, s, o);

  tl.set(R.canvas.el, { opacity: 1 }, t0);
  drawIn(tl, R.hopperPaths, t0 + 0.05, 0.6, 0.1);

  // the scale
  const base = R.base1;
  const axis = path(us, `M66 ${base} L${W - 66} ${base}`, K.rule, 3);
  const ticks = [5, 10, 20, 40, 80];
  const tk = ticks.map((u) =>
    path(us, `M${R.xOfU(u)} ${base} L${R.xOfU(u)} ${base + 14}`, K.rule, 3),
  );
  drawIn(tl, [axis, ...tk], t0 + 0.2, 0.6, 0.04);
  const tkL = ticks.map((u) =>
    txt(under, `${u}%`, { x: R.xOfU(u), y: base + 20, size: 32, align: "center" }),
  );
  const title = txt(under, "relative expanded uncertainty of each bin’s estimate (k = 2)", {
    x: W / 2,
    y: base + 64,
    size: 30,
    color: K.muted,
    align: "center",
  });
  M.appear(tl, [...tkL, title], t0 + 0.4, { dur: 0.4, y: 8, stagger: 0.04 });

  // the counter, beside the hopper
  const num = txt(over, "34", { x: W - 60, y: 160, size: 92, weight: 300, align: "right", lh: 1 });
  const numL = txt(over, "of 34 bins", {
    x: W - 60,
    y: 258,
    size: 32,
    color: K.muted,
    align: "right",
  });
  M.appear(tl, [num, numL], t0 + 0.4, { dur: 0.4, y: 8 });
  const lands = R.balls.map((x) => x.tLand).sort((p, q) => p - q);
  tl.draw((now) => {
    let n = 0;
    while (n < lands.length && lands[n] <= now) n++;
    num.textContent = String(n);
  });

  els.push(speaker(over, img, A, b.who, tl, T.start(L2) - 0.2, T.end(L2) + 0.2));

  // each bin's fill and surface, as recorded: one small cutaway per ball
  const gy = 1078;
  const cellW = 100;
  const rowH = 134;
  const bw = 70;
  const gridL = txt(under, "each bin’s fill and surface, as recorded", {
    x: 90,
    y: gy - 62,
    size: 30,
    color: K.muted,
  });
  M.appear(tl, gridL, R.ball[LOWEST].tLand, { dur: 0.4, y: 8 });
  const { d: gridD, s: gs } = svgLayer(under, W, H);
  const cellOf = (i) => ({
    x: 90 + (i % 9) * cellW + (cellW - bw) / 2,
    y: gy + Math.floor(i / 9) * rowH,
  });
  const cells = BINS.map((bn, i) => {
    const c = cellOf(i);
    const g = miniBin(gs, c.x, c.y, bw, bn);
    M.appear(tl, g, R.ball[i].tLand, { dur: 0.3, y: 6 });
    return g;
  });
  const cellNames = [
    [B10, "B10"],
    [B21, "B21"],
  ].map(([i, name]) => {
    const c = cellOf(i);
    const e = txt(gridD, name, { x: c.x + bw / 2, y: c.y + 24, size: 28, weight: 600, align: "center" });
    M.appear(tl, e, R.ball[i].tLand + 0.1, { dur: 0.3, y: 6 });
    return e;
  });
  // a ring on the cell of the bin being named
  const ringOn = (i, tIn, tOut) => {
    const c = cellOf(i);
    const ring = path(
      gs,
      `M${c.x - 12} ${c.y - 10} L${c.x + bw + 12} ${c.y - 10} L${c.x + bw + 12} ${c.y + bw * 1.36 + 12} L${c.x - 12} ${c.y + bw * 1.36 + 12} Z`,
      K.gold,
      3,
    );
    M.set(ring, { opacity: 0 });
    tl.to(ring, { opacity: 1 }, tIn, { dur: 0.25 });
    tl.to(ring, { opacity: 0 }, tOut, { dur: 0.3 });
  };

  // a flag on a ball as it lands, in the paper's terms
  const flag = (i, lines, { tx, ty, align = "left", tIn, tOut }) => {
    const ball = R.ball[i];
    const fl = M.layer(over, 0, 0);
    const fs = M.svg("svg", { width: W, height: H, viewBox: `0 0 ${W} ${H}` }, fl);
    Object.assign(fs.style, { display: "block", overflow: "visible", position: "absolute" });
    let y = ty;
    for (const [s, o] of lines) {
      const e = txt(fl, s, { x: tx, y, align, ...o });
      M.set(e, { opacity: 1 });
      y += (o.size ?? 34) * 1.22;
    }
    const lx = align === "right" ? tx + 14 : tx - 14;
    path(fs, `M${lx} ${ty + 6} L${lx} ${y - 6}`, K.rule, 3);
    path(fs, `M${lx} ${y - 6} L${ball.x} ${ball.y - R.r - 8}`, K.rule, 2.5);
    M.set(fl, { opacity: 0 });
    M.appear(tl, fl, tIn, { dur: 0.35, y: 8 });
    M.vanish(tl, fl, tOut, { dur: 0.3 });
    ringOn(i, tIn, tOut);
    return fl;
  };
  const big = { size: 54, weight: 300 };
  const tSolo = R.balls[2].tRel;
  flag(
    LOWEST,
    [
      ["±6.3%", big],
      ["the lowest: a full,", { size: 32 }],
      ["peaked bin", { size: 32 }],
    ],
    { tx: 120, ty: 640, tIn: R.ball[LOWEST].tLand, tOut: R.ball[B10].tLand - 0.1 },
  );
  flag(
    B10,
    [
      ["±30%", big],
      ["B10, wheat:", { size: 32 }],
      ["levelled at 15% fill", { size: 32 }],
    ],
    { tx: 716, ty: 640, tIn: R.ball[B10].tLand, tOut: tSolo + 1.5 },
  );
  flag(
    B21,
    [
      ["±69% on 62 t", big],
      ["B21, barley: drawn down", { size: 32 }],
      ["to 31% of eave height", { size: 32 }],
    ],
    {
      tx: W - 50,
      ty: 500,
      align: "right",
      tIn: R.ball[B21].tLand,
      tOut: T.start(L3) - 0.1,
    },
  );

  // the median, ruled through the heap
  const tMed = T.word(L2, "nine");
  const xm = R.xOfU(MEDIAN);
  const med = path(os, `M${xm} ${base + 8} L${xm} 530`, K.gold, 4);
  drawIn(tl, med, tMed - 0.15, 0.5);
  const medL = txt(over, "median 9.4%", {
    x: xm,
    y: 474,
    size: 38,
    weight: 600,
    color: K.gold,
    align: "center",
  });
  M.appear(tl, medL, tMed + 0.1, { dur: 0.4, y: 8 });

  // the four unsighted bins: gold, then down to a second scale
  const tFour = R.tGold;
  BINS.forEach((bn, i) => {
    if (bn.unsighted) tl.to(cells[i], { color: K.gold }, tFour, { dur: 0.4 });
  });
  const tHid = T.word(L3, "hid");
  M.vanish(tl, [gridL, gridD], tHid, { dur: 0.4 });
  const axis2 = path(us, `M66 ${R.base2} L${W - 66} ${R.base2}`, K.rule, 3);
  const tk2 = ticks.map((u) =>
    path(us, `M${R.xOfU(u)} ${R.base2} L${R.xOfU(u)} ${R.base2 + 12}`, K.rule, 3),
  );
  drawIn(tl, [axis2, ...tk2], tHid + 0.3, 0.5, 0.04);
  const unL = [
    txt(under, "surface not sighted", { x: 90, y: R.base2 - 112, size: 34, weight: 600 }),
    txt(under, "B07, B15, B23, B29", { x: 90, y: R.base2 - 66, size: 34, color: K.muted }),
  ];
  M.appear(tl, unL, tHid + 0.5, { dur: 0.4, y: 8, stagger: 0.08 });

  // what the four hold, and what they supply
  const share = (y, pct, text, color, at) => {
    const n = txt(under, `${pct}%`, { x: 90, y, size: 92, weight: 300, color, lh: 1 });
    const l = txt(under, text, { x: 90 + n.offsetWidth + 26, y: y + 40, size: 36 });
    const track = path(us, `M90 ${y + 124} L${W - 90} ${y + 124}`, K.hair, 3, {
      "stroke-linecap": "butt",
    });
    const bar = M.svg(
      "rect",
      { x: 90, y: y + 110, width: ((W - 180) * pct) / 100, height: 28, fill: color },
      us,
    );
    M.set(bar, { scaleX: 0, transformOrigin: "0 50%" });
    M.set(track, { opacity: 0 });
    M.appear(tl, [n, l], at, { dur: 0.45, y: 10 });
    tl.to(track, { opacity: 1 }, at, { dur: 0.3 });
    tl.to(bar, { scaleX: 1 }, at + 0.15, { dur: 0.7, ease: "out-cubic" });
  };
  share(R.base2 + 62, 8.4, "of the grain", K.ink, T.word(L3, "eight"));
  share(R.base2 + 226, 22.7, "of the variance of the total", K.gold, T.word(L3, "twenty-two"));

  allowUnder(under);
  // the balls and the hopper stay: `total` gathers them
  return els;
}

// ------------------------------------------------------- 3: the total
// The 34 balls gather into one simulated count of the whole stocktake, and
// the hopper pours the paper's draws onto a scale of tonnes. The count is one
// line through the pile; its expanded uncertainty and the auditor's
// threshold are bracketed under it; then the same marks close up to what
// independent bins would give.
export function total({ b, t0, tl, S, T, A, W, H, scene, img }) {
  const K = inks(S);
  const R = RIG;
  const L4 = 4;
  const L5 = 5;
  const L6 = 6;
  const cx = W / 2;
  const { d: under, s: us } = svgLayer(scene, W, H, R.canvas.el);
  const { d: over, s: os } = svgLayer(scene, W, H);
  const txt = label;
  const X = R.xOfT;

  // the scale, in tonnes
  const base = R.baseT;
  const axis = path(us, `M50 ${base} L${W - 50} ${base}`, K.rule, 3);
  const ticks = [7200, 7400, 7600, 7800];
  const tk = ticks.map((v) => path(us, `M${X(v)} ${base} L${X(v)} ${base + 14}`, K.rule, 3));
  drawIn(tl, [axis, ...tk], t0 + 0.3, 0.6, 0.04);
  const tkL = ticks.map((v) =>
    txt(under, `${figure(v)} t`, { x: X(v), y: base + 20, size: 30, align: "center" }),
  );
  const axL = txt(under, "stocktake\ntotal", { x: 60, y: base - 100, size: 32, color: K.muted });
  M.appear(tl, [...tkL, axL], t0 + 0.5, { dur: 0.4, y: 8, stagger: 0.04 });

  // one simulated count
  const m0 = R.marks[0];
  const oneL = txt(over, "one simulated count\nof all 34 bins", {
    x: cx + 190,
    y: 392,
    size: 34,
  });
  M.appear(tl, oneL, R.tSeed + 0.2, { dur: 0.4, y: 8 });
  M.vanish(tl, oneL, R.marks[9].tRel, { dur: 0.4 });

  // the counter of draws
  const num = txt(over, figure(MC.n), {
    x: W - 50,
    y: 172,
    size: 60,
    weight: 300,
    align: "right",
    lh: 1,
  });
  const numX = M.get(num, "x");
  const numW = num.offsetWidth;
  const numL = txt(over, "draws", { x: W - 50, y: 240, size: 32, color: K.muted, align: "right" });
  M.appear(tl, [num, numL], m0.tRel, { dur: 0.4, y: 8 });
  num.style.width = `${numW}px`;
  M.set(num, { x: numX });
  tl.draw((now) => {
    let lo = 0;
    let hi = R.lands.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (R.lands[mid] <= now) lo = mid + 1;
      else hi = mid;
    }
    num.textContent = figure(lo * R.per);
  });
  const note = txt(under, `each mark: ${R.per} draws\npositions schematic`, {
    x: 50,
    y: 214,
    size: 30,
    color: K.muted,
  });
  M.appear(tl, note, T.word(L4, "hundred"), { dur: 0.4, y: 8 });

  // the count, as one line through the pile
  const tCount = T.word(L5, "seven");
  const xc = X(COUNT);
  const countLine = path(os, `M${xc} ${base + 8} L${xc} 520`, K.rule, 4);
  drawIn(tl, countLine, tCount, 0.5);
  const countN = txt(over, `${figure(COUNT)} t`, {
    x: xc + 22,
    y: 442,
    size: 68,
    weight: 300,
    lh: 1,
  });
  const countL = txt(over, "physical estimate", { x: xc + 24, y: 516, size: 30, color: K.muted });
  M.appear(tl, [countN, countL], tCount + 0.15, { dur: 0.45, y: 10, stagger: 0.08 });

  // its expanded uncertainty
  const tExp = T.word(L5, "two");
  const yA = base + 110;
  const brA = path(us, bracket(X(COUNT - EXPANDED), X(COUNT + EXPANDED), yA, 18), K.rule, 4);
  drawIn(tl, brA, tExp, 0.6);
  const expN = txt(under, `±${EXPANDED} t`, { x: 0, y: yA + 14, size: 64, weight: 400 });
  const expL = txt(under, "expanded uncertainty (k = 2)", {
    x: 0,
    y: yA + 40,
    size: 32,
    color: K.muted,
  });
  const wA = expN.offsetWidth + 18 + expL.offsetWidth;
  M.set(expN, { x: xc - wA / 2 });
  M.set(expL, { x: xc - wA / 2 + expN.offsetWidth + 18 });
  M.appear(tl, [expN, expL], tExp + 0.2, { dur: 0.45, y: 10 });

  // what the auditor had set out to detect
  const tMat = T.word(L5, "one");
  const yB = yA + 190;
  const brB = path(us, bracket(X(COUNT - MATERIALITY), X(COUNT + MATERIALITY), yB, 18), K.gold, 5);
  drawIn(tl, brB, tMat, 0.6);
  const matN = txt(under, `${MATERIALITY} t`, {
    x: 0,
    y: yB + 14,
    size: 64,
    weight: 400,
    color: K.gold,
  });
  const matL = txt(under, "performance materiality", {
    x: 0,
    y: yB + 40,
    size: 32,
    color: K.muted,
  });
  const wB = matN.offsetWidth + 18 + matL.offsetWidth;
  M.set(matN, { x: xc - wB / 2 });
  M.set(matL, { x: xc - wB / 2 + matN.offsetWidth + 18 });
  M.appear(tl, [matN, matL], tMat + 0.2, { dur: 0.45, y: 10 });

  const chip = speaker(over, img, A, b.who, tl, T.start(L5) - 0.2, T.end(L5) + 0.3);

  // the same marks, if the 34 bins were measured independently
  const tSurf = T.start(L6);
  M.vanish(tl, [brB, matN, matL], tSurf - 0.25, { dur: 0.35 });
  const base2 = R.baseT2;
  const axis2 = path(us, `M50 ${base2} L${W - 50} ${base2}`, K.rule, 3);
  const tk2 = ticks.map((v) => path(us, `M${X(v)} ${base2} L${X(v)} ${base2 + 12}`, K.rule, 3));
  drawIn(tl, [axis2, ...tk2], tSurf + 0.1, 0.6, 0.04);
  const indL = txt(under, "if the 34 bins\nwere measured\nindependently", {
    x: 50,
    y: base2 - 330,
    size: 32,
    color: K.muted,
    lh: 1.22,
  });
  M.appear(tl, indL, tSurf + 0.4, { dur: 0.4, y: 8 });

  // the two widths, bracketed, and the factor between them
  const tPack = T.word(L6, "pack");
  const x0 = X(COUNT - EXPANDED);
  const x1 = X(COUNT + EXPANDED);
  const yG = base2 + 40;
  const yI = base2 + 74;
  const guides = [x0, x1].map((x) =>
    path(us, `M${x} ${yA} L${x} ${yI}`, K.hair, 2.5, { "stroke-dasharray": "2 9" }),
  );
  M.set(guides, { opacity: 0 });
  tl.to(guides, { opacity: 1 }, tPack, { dur: 0.5 });
  const brI = path(us, bracket(x0, x1, yI, 16), K.rule, 4);
  const brG = path(
    us,
    bracket(X(COUNT - EXPANDED / FACTOR), X(COUNT + EXPANDED / FACTOR), yG, 16),
    K.gold,
    4,
  );
  drawIn(tl, brG, tPack, 0.5);
  drawIn(tl, brI, tPack + 0.35, 0.6);
  const yR = base2 - 196;
  const facN = txt(under, `${FACTOR}×`, { x: 50, y: yR, size: 84, weight: 300, lh: 1 });
  const facL = txt(under, "the spread, with\nthe shared factors", {
    x: 50,
    y: yR + 94,
    size: 30,
    color: K.muted,
    lh: 1.22,
  });
  M.appear(tl, [facN, facL], T.word(L6, "shared"), { dur: 0.45, y: 10 });
  const tHalf = T.word(L6, "forty-nine");
  const pfN = txt(under, "49%", {
    x: W - 50,
    y: base2 - 330,
    size: 84,
    weight: 300,
    color: K.gold,
    lh: 1,
    align: "right",
  });
  const pfL = txt(under, "of the variance:\nthe pack factor", {
    x: W - 50,
    y: base2 - 236,
    size: 30,
    lh: 1.22,
    align: "right",
  });
  M.appear(tl, [pfN, pfL], tHalf, { dur: 0.45, y: 10 });

  allowUnder(under);
  return [under, over, R.canvas.el, R.hopper, chip];
}

// --------------------------------------------------- 4: the outturn check
// Three bins emptied across the weighbridge: each weighed outturn against its
// estimate, inside that bin's expanded uncertainty, and all three high.
const OUTTURN = [
  { bin: "B11", grain: "wheat", est: 397, out: 411, pct: 3.5, U: 7.2 },
  { bin: "B26", grain: "barley", est: 502, out: 519, pct: 3.4, U: 9.3 },
  { bin: "B33", grain: "canola", est: 247, out: 252, pct: 2.0, U: 6.9 },
];
export function outturn({ b, t0, tl, S, T, A, W, H, scene, img }) {
  const K = inks(S);
  const L = 7;
  const { d: g, s } = svgLayer(scene, W, H);
  const txt = label;
  const x0 = W / 2;
  const PX = 40; // px to the per cent
  const xs = (p) => x0 + p * PX;
  const els = [g];
  const keep = (...e) => {
    els.push(...e.flat());
    return e.length === 1 ? e[0] : e;
  };
  els.push(speaker(scene, img, A, b.who, tl, T.start(L) - 0.2, null));

  const lane0 = 440;
  const pitch = 340;
  const tRoll = T.word(L, "All");
  const zero = path(s, `M${x0} ${lane0 - 60} L${x0} ${lane0 + 2 * pitch + 60}`, K.hair, 2.5, {
    "stroke-dasharray": "2 9",
  });
  M.set(zero, { opacity: 0 });
  tl.to(zero, { opacity: 1 }, t0 + 0.5, { dur: 0.4 });
  const pctAt = [T.word(L, "three", 3) + 0.25, T.word(L, "three", 3), T.word(L, "two")];

  OUTTURN.forEach((o, k) => {
    const y = lane0 + k * pitch;
    const tIn = t0 + 0.15 + k * 0.3;
    const name = keep(txt(scene, o.bin, { x: 90, y: y - 186, size: 64, weight: 300, lh: 1 }));
    const grain = keep(
      txt(scene, o.grain, { x: 90 + name.offsetWidth + 20, y: y - 162, size: 36, color: K.muted }),
    );
    const est = keep(txt(scene, `estimate ${o.est} t`, { x: 90, y: y - 104, size: 36 }));
    M.appear(tl, [name, grain, est], tIn, { dur: 0.45, y: 10, stagger: 0.06 });
    const track = path(s, `M${xs(-11)} ${y} L${xs(11)} ${y}`, K.hair, 3);
    const tick = path(s, `M${x0} ${y - 32} L${x0} ${y + 32}`, K.rule, 4);
    drawIn(tl, [track, tick], tIn + 0.1, 0.5, 0.1);
    // the bin's own expanded uncertainty about its estimate
    const wh = path(
      s,
      `M${xs(-o.U)} ${y - 16} L${xs(-o.U)} ${y + 16} M${xs(-o.U)} ${y} L${xs(o.U)} ${y} M${xs(o.U)} ${y - 16} L${xs(o.U)} ${y + 16}`,
      K.rule,
      3,
    );
    const tWh = T.word(L, "three") + k * 0.25;
    drawIn(tl, wh, tWh, 0.6);
    const whL = keep(
      txt(scene, `expanded uncertainty ±${o.U.toFixed(1)}%`, {
        x: xs(-o.U),
        y: y + 34,
        size: 30,
        color: K.muted,
      }),
    );
    M.appear(tl, whL, tWh + 0.2, { dur: 0.4, y: 8 });
    // the weighed outturn rolls out from the estimate
    const ball = M.svg("circle", { cx: x0, cy: y, r: 22, fill: K.gold }, s);
    M.set(ball, { opacity: 0 });
    const tb = tRoll + k * 0.3;
    tl.to(ball, { opacity: 1 }, tb, { dur: 0.2 });
    tl.to(ball, { x: o.pct * PX }, tb + 0.15, { dur: 0.8, ease: "out-cubic" });
    const out = keep(
      txt(scene, `weighed ${o.out} t`, {
        x: W - 90,
        y: y - 104,
        size: 36,
        weight: 600,
        align: "right",
      }),
    );
    M.appear(tl, out, tb + 0.6, { dur: 0.4, y: 8 });
    const pct = keep(
      txt(scene, `+${o.pct.toFixed(1)}%`, {
        x: W - 90,
        y: y + 30,
        size: 72,
        weight: 300,
        color: K.gold,
        align: "right",
        lh: 1,
      }),
    );
    M.appear(tl, pct, pctAt[k], { dur: 0.45, y: 10 });
  });

  // the scale, under the three lanes
  const ya = lane0 + 2 * pitch + 122;
  const axL = [-5, 0, 5].map((p) =>
    keep(
      txt(scene, p === 0 ? "estimate" : `${p > 0 ? "+" : "−"}${Math.abs(p)}%`, {
        x: xs(p),
        y: ya,
        size: 30,
        color: K.muted,
        align: "center",
      }),
    ),
  );
  M.appear(tl, axL, t0 + 0.9, { dur: 0.4, y: 8, stagger: 0.05 });

  // the paper's own summary of the three
  const yf = ya + 78;
  const f1 = keep(txt(scene, "All three run high,", { x: 90, y: yf, size: 52, weight: 300 }));
  const f2 = keep(txt(scene, "by a mean of ", { x: 90, y: yf + 68, size: 52, weight: 300 }));
  const f3 = keep(
    txt(scene, "3.0%", {
      x: 90 + f2.offsetWidth,
      y: yf + 68,
      size: 52,
      weight: 300,
      color: K.gold,
    }),
  );
  M.appear(tl, f1, T.word(L, "estimated"), { dur: 0.45, y: 10 });
  M.appear(tl, [f2, f3], T.word(L, "three", 3) + 0.4, { dur: 0.45, y: 10 });
  return els;
}
