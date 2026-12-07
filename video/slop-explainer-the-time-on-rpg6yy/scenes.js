// The scenes of "The Time on the Sign, Explained": the paper's object, the
// shopfront "back at" clock sign, drawn and redrawn. The sign is set, shrinks
// into the census of 268, is visited week by week (Figure 2's two
// representative signs), and the census sorts itself into Figure 1's three
// groups, each a state of the same face: the hands as shipped, other hands held,
// hands that moved. Then Figure 3's reasons and the postcard arms. Every number
// on screen is the paper's; the hand positions are illustrative except where
// Figure 2 gives them.

import * as M from "./kit/motion/motion.js";
import * as C from "./kit/motion/canvas.js";
import { text } from "./kit/beats.js";

const INK = "var(--video-text)";
const GOLD = "var(--video-accent)";
const GROUND = "var(--video-ground)";
const MUTED = "var(--muted)";
const HAIR = "var(--hairline)";

// ------------------------------------------------------------------ helpers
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
    whiteSpace: "pre-line",
    ...rest,
  });
  M.set(d, { x, y });
  return d;
};

// the stage's tokens as colours a canvas can use
const tokens = (S) => {
  const css = getComputedStyle(S.root);
  const v = (k) => css.getPropertyValue(k).trim();
  return {
    ink: v("--video-text"),
    gold: v("--video-accent"),
    ground: v("--video-ground"),
    muted: v("--muted"),
    hair: v("--hairline"),
  };
};

// the canvases are transparent and the box hides the sign on purpose: mark
// every element a scene makes as intentionally layered, for the layout check
const layered = (els) => {
  for (const e of els) {
    e.setAttribute("data-layout-allow-occlusion", "");
    for (const d of e.querySelectorAll("*")) d.setAttribute("data-layout-allow-occlusion", "");
  }
  return els;
};

// hand angles in degrees, clockwise from twelve
const angles = ([h, m]) => ({ hour: ((h % 12) + m / 60) * 30, minute: m * 6 });

// a hand: a layer at the pivot holding a bar that points up, so rotating the
// layer turns the hand about the pivot
function hand(parent, x, y, len, w, color = INK) {
  const L = M.layer(parent, x, y);
  const bar = M.el("div", {}, L);
  Object.assign(bar.style, {
    position: "absolute",
    left: `${-w / 2}px`,
    top: `${-len}px`,
    width: `${w}px`,
    height: `${len + w * 0.8}px`,
    background: color,
    borderRadius: `${w / 2}px`,
  });
  return { el: L, bar };
}

// The sign: a suction cup and string, a card lettered BACK AT, a clock face
// with two hands. w is the card's width; the layer's origin is the cup.
function drawSign(parent, x, y, w, hands = [12, 0]) {
  const root = M.layer(parent, x, y);
  const sh = Math.round(w * 0.2); // string drop
  const ch = Math.round(w * 1.12); // card height
  const sw = Math.max(3, w / 110);
  const cup = M.svg("svg", { width: w, height: sh + 10, viewBox: `0 0 ${w} ${sh + 10}` }, root);
  Object.assign(cup.style, { position: "absolute", left: "0", top: "0", overflow: "visible" });
  M.svg(
    "path",
    {
      d: `M${w * 0.14} ${sh + 6} L${w / 2} 8 L${w * 0.86} ${sh + 6}`,
      fill: "none",
      stroke: INK,
      "stroke-width": sw * 0.7,
      "stroke-linejoin": "round",
    },
    cup,
  );
  M.svg(
    "circle",
    { cx: w / 2, cy: 8, r: w * 0.035, fill: GROUND, stroke: INK, "stroke-width": sw * 0.7 },
    cup,
  );
  const card = box(root, 0, sh, w, ch, {
    border: `${sw}px solid ${INK}`,
    borderRadius: `${w * 0.05}px`,
    background: GROUND,
  });
  const label = type(root, "BACK AT", 0, sh + ch * 0.07, w, {
    size: Math.round(w * 0.15),
    weight: 600,
    align: "center",
    letterSpacing: "0.06em",
  });
  const R = w * 0.34;
  const fx = w / 2;
  const fy = sh + ch * 0.62;
  const face = box(root, fx - R, fy - R, 2 * R, 2 * R, {
    border: `${sw}px solid ${INK}`,
    borderRadius: "50%",
    background: GROUND,
  });
  const ticks = M.svg(
    "svg",
    { width: 2 * R, height: 2 * R, viewBox: `${-R} ${-R} ${2 * R} ${2 * R}` },
    root,
  );
  Object.assign(ticks.style, { position: "absolute", left: "0", top: "0", overflow: "visible" });
  M.set(ticks, { x: fx - R, y: fy - R });
  for (let k = 0; k < 12; k++) {
    const a = (k * Math.PI) / 6;
    const r0 = R * (k % 3 ? 0.84 : 0.76);
    const r1 = R * 0.92;
    M.svg(
      "line",
      {
        x1: r0 * Math.sin(a),
        y1: -r0 * Math.cos(a),
        x2: r1 * Math.sin(a),
        y2: -r1 * Math.cos(a),
        stroke: INK,
        "stroke-width": sw * (k % 3 ? 0.6 : 1),
        "stroke-linecap": "round",
      },
      ticks,
    );
  }
  const hr = hand(root, fx, fy, R * 0.5, sw * 2.6);
  const mn = hand(root, fx, fy, R * 0.78, sw * 1.8);
  const hub = box(root, fx - sw * 2, fy - sw * 2, sw * 4, sw * 4, {
    borderRadius: "50%",
    background: INK,
  });
  const a = angles(hands);
  M.set(hr.el, { rotation: a.hour });
  M.set(mn.el, { rotation: a.minute });
  return {
    el: root,
    w,
    h: sh + ch,
    fx,
    fy,
    R,
    card,
    label,
    face,
    cup,
    ticks,
    hr,
    mn,
    hub,
    // turn the hands to [h, m] (forward, the way a hand-set sign is turned) at t
    turn(tl, to, t, dur = 0.6, from = null) {
      const b = angles(to);
      const cur = from ? angles(from) : null;
      let m1 = b.minute;
      let h1 = b.hour;
      if (cur) {
        while (m1 < cur.minute) m1 += 360;
        while (h1 < cur.hour) h1 += 360;
      }
      tl.to(mn.el, { rotation: m1 }, t, { dur, ease: "in-out-cubic" });
      tl.to(hr.el, { rotation: h1 }, t, { dur, ease: "in-out-cubic" });
    },
  };
}

// a speaker's tag: headshot, name and school, created hidden, up at `at`
function tag(scene, tl, A, img, who, x, y, at, { school = true } = {}) {
  const p = A.people[who.id] ?? { name: who.id, school: "" };
  const L = M.layer(scene, x, y);
  const face = img(who.image);
  Object.assign(face.style, {
    position: "absolute",
    left: "0",
    top: "0",
    width: "112px",
    height: "112px",
    borderRadius: "50%",
    objectFit: "cover",
    boxShadow: `0 0 0 2px ${INK}`,
  });
  L.appendChild(face);
  type(L, p.name, 136, school ? 14 : 34, school ? 520 : 300, { size: 40, weight: 400 });
  if (school) type(L, p.school, 136, 64, 520, { size: 30, color: "var(--video-text-2)" });
  M.set(L, { opacity: 0 });
  M.appear(tl, L, at, { dur: 0.5, y: 12 });
  return L;
}

// ------------------------------------------------------------ the census
// 268 faces: which are as shipped, which held some other position, which moved,
// scattered over the grid by a seeded shuffle. The shares are Figure 1's.
const GRID = { cols: 23, cell: 54, x: 60, y: 40 };

function censusLayout(b) {
  const total = b.total ?? 268;
  const shares = b.groups?.map((g) => g.share) ?? [34.7, 56.7, 8.6];
  const counts = shares.map((s) => Math.round((s / 100) * total));
  counts[1] = total - counts[0] - counts[2];
  const r = C.rng(4207);
  const order = Array.from({ length: total }, (_, i) => i);
  for (let i = total - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const factory = b.factory ?? [10, 10];
  const pick = () => {
    for (;;) {
      const h = 1 + Math.floor(r() * 12);
      const m = 5 * Math.floor(r() * 12);
      if (!(h === factory[0] && m === factory[1])) return [h, m];
    }
  };
  const group = new Array(total);
  order.forEach((cell, k) => {
    group[cell] = k < counts[0] ? 0 : k < counts[0] + counts[1] ? 1 : 2;
  });
  // the sorted layout: each group fills its own columns, top to bottom, with a
  // blank column between groups (Figure 1's blocks)
  const rows = 12;
  const slot = new Array(total);
  let col = 0;
  for (let g = 0; g < 3; g++) {
    let n = 0;
    for (let i = 0; i < total; i++) {
      if (group[i] !== g) continue;
      slot[i] = [col + Math.floor(n / rows), n % rows];
      n++;
    }
    col += Math.ceil(n / rows) + 1;
  }
  const faces = Array.from({ length: total }, (_, i) => {
    const hands = group[i] === 0 ? factory : pick();
    return {
      i,
      g: group[i],
      gx: GRID.x + (i % GRID.cols) * GRID.cell + GRID.cell / 2,
      gy: GRID.y + Math.floor(i / GRID.cols) * GRID.cell + GRID.cell / 2,
      sx: GRID.x + slot[i][0] * GRID.cell + GRID.cell / 2,
      sy: GRID.y + slot[i][1] * GRID.cell + GRID.cell / 2,
      a0: angles(hands),
      a1: group[i] === 2 ? angles(pick()) : angles(hands),
    };
  });
  const blocks = [];
  col = 0;
  for (let g = 0; g < 3; g++) {
    const w = Math.ceil(counts[g] / rows);
    blocks.push({ x: GRID.x + col * GRID.cell, w: w * GRID.cell });
    col += w + 1;
  }
  return { faces, counts, blocks, rows, bottom: GRID.y + rows * GRID.cell };
}

// one small clock face on a canvas
function drawFace(ctx, x, y, r, a, { stroke, fill = null, hands = stroke, lw = 2.4, s = 1 }) {
  if (s <= 0) return;
  const R = r * s;
  ctx.beginPath();
  ctx.arc(x, y, R, 0, Math.PI * 2);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  ctx.lineWidth = lw * s;
  ctx.strokeStyle = stroke;
  ctx.stroke();
  ctx.strokeStyle = hands;
  ctx.lineCap = "round";
  const arm = (deg, len, w) => {
    const t = (deg * Math.PI) / 180;
    ctx.lineWidth = w * s;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len * R * Math.sin(t), y - len * R * Math.cos(t));
    ctx.stroke();
  };
  arm(a.hour, 0.5, 3);
  arm(a.minute, 0.78, 2.2);
}

const lerpA = (a, b, p) => ({
  hour: M.lerp(a.hour, b.hour, p),
  minute: M.lerp(a.minute, b.minute, p),
});

// ---------------------------------------------------------------- scenes

// line 0 from "Does" and line 1: the sign itself, its hands set; then it
// shrinks into the first cell of the census and the other 267 fill in around it
export function sign({ b, t0, tl, S, A, W, H, scene, img, cue }) {
  const col = tokens(S);
  const els = [];
  const sw = 500;
  const sg = drawSign(scene, (W - sw) / 2, 34, sw, [12, 0]);
  M.set(sg.el, { opacity: 0 });
  M.appear(tl, sg.el, cue(b.at), { dur: 0.6, y: 20 });
  sg.turn(tl, b.hands, cue(b.at) + 0.5, 1.4, [12, 0]);
  els.push(sg.el);

  // "photographed": a viewfinder's four corners close on the sign, in gold
  const tPhoto = cue(b.cues.photo);
  const fx0 = (W - sw) / 2 - 40;
  const fy0 = 34 - 20;
  const fw = sw + 80;
  const fh = sg.h + 40;
  const corners = [
    [0, 0, 1, 1],
    [1, 0, -1, 1],
    [0, 1, 1, -1],
    [1, 1, -1, -1],
  ].map(([u, v, dx, dy]) => {
    const c = M.svg("svg", { width: 90, height: 90, viewBox: "-5 -5 90 90" }, scene);
    Object.assign(c.style, { position: "absolute", left: "0", top: "0", overflow: "visible" });
    M.svg(
      "path",
      {
        d: `M${dx > 0 ? 0 : 80} ${dy > 0 ? 70 : 10} L${dx > 0 ? 0 : 80} ${dy > 0 ? 0 : 80} L${dx > 0 ? 70 : 10} ${dy > 0 ? 0 : 80}`,
        fill: "none",
        stroke: GOLD,
        "stroke-width": 7,
        "stroke-linecap": "square",
      },
      c,
    );
    const x = fx0 + u * fw - (u ? 80 : 0);
    const y = fy0 + v * fh - (v ? 80 : 0);
    M.set(c, { x: x - dx * 60, y: y - dy * 60, opacity: 0 });
    tl.to(c, { x, y, opacity: 1 }, tPhoto, { dur: 0.45, ease: "out-cubic" });
    return c;
  });
  els.push(...corners);

  const speaker = tag(scene, tl, A, img, b.speaker, 60, 40, cue(b.speaker.at));
  els.push(speaker);

  // into the grid: the face lands on cell 0
  const C0 = censusLayout({ total: b.total });
  const tGrid = cue(b.cues.grid);
  const tCount = cue(b.cues.count);
  tl.to(speaker, { opacity: 0 }, tGrid, { dur: 0.4 });
  const r = GRID.cell * 0.4;
  const s = r / sg.R;
  const cell0 = C0.faces[0];
  const land = tGrid + 0.8;
  tl.to(sg.el, { x: cell0.gx - sg.fx * s, y: cell0.gy - sg.fy * s, scale: s }, tGrid, {
    dur: 0.8,
    ease: "in-out-cubic",
  });
  tl.to([sg.card, sg.label, sg.cup, sg.ticks, ...corners], { opacity: 0 }, tGrid, { dur: 0.4 });
  tl.set(sg.el, { opacity: 0 }, land + 0.04);

  // the census fills in, the count running beside it; face 0 at the landing,
  // the rest by "sixty-eight"
  const n = C0.faces.length;
  const ord = C0.faces
    .map((f) => f.i)
    .filter((i) => i > 0)
    .sort((p, q) => M.hash(p) - M.hash(q));
  const pop = new Array(n);
  pop[0] = land;
  ord.forEach((i, k) => {
    pop[i] = tGrid + 0.35 + (tCount - 0.1 - tGrid - 0.35) * Math.sqrt((k + 1) / ord.length);
  });
  const grid = C.canvas(
    tl,
    scene,
    (ctx, t) => {
      for (const f of C0.faces) {
        const p = C.phase(t, pop[f.i], 0.25, "out-back");
        // as it lands, face 0 matches the sign's hands
        const a = f.i === 0 ? angles(b.hands) : f.a0;
        drawFace(ctx, f.gx, f.gy, r, a, { stroke: col.ink, s: p });
      }
    },
    { x: 0, y: 0, w: W, h: H },
  );
  els.push(grid.el);

  const px = 1460;
  const num = type(scene, "", px, 260, 520, {
    size: 140,
    weight: 300,
    color: GOLD,
    fontVariantNumeric: "tabular-nums",
  });
  const cap = type(scene, "signs at the census,\nweek 0", px, 440, 520, {
    size: 34,
    color: "var(--video-text-2)",
  });
  M.set([num, cap], { opacity: 0 });
  M.appear(tl, [num, cap], land, { dur: 0.4, y: 12 });
  tl.draw((t) => {
    let k = 0;
    for (let i = 0; i < n; i++) if (pop[i] <= t) k++;
    num.textContent = String(k);
  });
  els.push(num, cap);
  return layered(els);
}

// line 2: Figure 2's two representative signs across the eleven visits
export function visits({ b, t0, t1, tl, S, W, H, scene, cue }) {
  const K = tokens(S);
  const els = [];
  const sw = 420;
  const gap = 340;
  const lx = W / 2 - gap / 2 - sw;
  const rx = W / 2 + gap / 2;
  const held = drawSign(scene, lx, 24, sw, b.held[0]);
  const moved = drawSign(scene, rx, 24, sw, b.moved[0]);
  const ly = 24 + held.h + 18;
  const heldL = type(scene, "Held sign", lx, ly, sw, { size: 38, align: "center" });
  const movedL = type(scene, "Moved sign", rx, ly, sw, { size: 38, align: "center" });
  M.set([held.el, moved.el, heldL, movedL], { opacity: 0 });
  M.appear(tl, [held.el, heldL], t0 + 0.15, { dur: 0.5, y: 16 });
  M.appear(tl, [moved.el, movedL], t0 + 0.35, { dur: 0.5, y: 16 });
  els.push(held.el, moved.el, heldL, movedL);

  // the week track
  const weeks = b.weeks ?? 10;
  const tx0 = W / 2 - 440;
  const step = 880 / weeks;
  const ty = ly + 118;
  const track = M.layer(scene, 0, 0);
  box(track, tx0, ty - 1.5, 880, 3, { background: "var(--rule)" });
  const dots = [];
  for (let k = 0; k <= weeks; k++) {
    const x = tx0 + k * step;
    const d = box(track, x - 11, ty - 11, 22, 22, {
      borderRadius: "50%",
      border: `3px solid ${INK}`,
      background: GROUND,
    });
    const fill = box(track, x - 11, ty - 11, 22, 22, { borderRadius: "50%", background: INK });
    M.set(fill, { opacity: 0 });
    dots.push(fill);
    if (k % 2 === 0)
      type(track, String(k), x - 40, ty + 22, 80, {
        size: 30,
        align: "center",
        color: "var(--video-text-2)",
      });
  }
  type(track, "Fieldwork week", tx0 + 880 + 40, ty - 20, 400, {
    size: 32,
    color: "var(--video-text-2)",
  });
  M.set(track, { opacity: 0 });
  M.appear(tl, track, t0 + 0.5, { dur: 0.5, y: 0 });
  els.push(track);

  // the visit marker steps along the weeks; at each visit the dot fills
  const a = cue(b.cues.start);
  const z = cue(b.cues.moved) - 0.5;
  const dt = (z - a) / weeks;
  const ring = box(scene, tx0 - 22, ty - 22, 44, 44, {
    borderRadius: "50%",
    border: `4px solid ${GOLD}`,
  });
  M.set(ring, { opacity: 0 });
  tl.to(ring, { opacity: 1 }, a - 0.2, { dur: 0.2 });
  els.push(ring);
  let mi = 0;
  let cur = b.moved[0];
  for (let k = 0; k <= weeks; k++) {
    const t = a + k * dt;
    if (k > 0)
      tl.to(ring, { x: tx0 + k * step - 22 }, t - 0.16, { dur: 0.16, ease: "in-out-quad" });
    tl.to(dots[k], { opacity: 1 }, t, { dur: 0.1 });
    const at = b.movedAt.indexOf(k);
    if (at > 0) {
      moved.turn(tl, b.moved[at], t, Math.min(0.5, dt * 1.6), cur);
      cur = b.moved[at];
      mi++;
    }
  }
  // "A few signs moved": the moved sign comes forward; "Most did not": the held sign in gold
  const tm = cue(b.cues.moved);
  tl.to(movedL, { fontWeight: 600 }, tm, { dur: 0.2 });
  const th = cue(b.cues.held);
  tl.to(ring, { opacity: 0 }, th - 0.2, { dur: 0.3 });
  tl.to([held.card, held.face], { borderColor: K.gold }, th, { dur: 0.4 });
  tl.to(held.label, { color: K.gold }, th, { dur: 0.4 });
  tl.to(heldL, { color: K.gold, fontWeight: 600 }, th, { dur: 0.4 });
  tl.to(movedL, { fontWeight: 400 }, th, { dur: 0.3 });
  tl.to([moved.el, movedL], { opacity: 0.45 }, th, { dur: 0.4 });
  return layered(els);
}

// lines 3 and 4, the centrepiece: the census of 268 again; the signs that moved
// turn and fall back; 245 of 268, 91.4%; a sign as shipped rises from its box,
// every face showing those same hands lights gold, and the grid sorts itself
// into Figure 1's three blocks
export function census({ b, t0, t1, tl, S, A, W, H, scene, img, cue }) {
  const col = tokens(S);
  const els = [];
  const Cn = censusLayout(b);
  const r = GRID.cell * 0.4;
  const tMoved = cue(b.cues.moved);
  const tGold = cue(b.cues.gold);
  const tSort = tGold + 0.55;

  const grid = C.canvas(
    tl,
    scene,
    (ctx, t) => {
      const show = C.phase(t, t0, 0.5, "out-cubic");
      if (show <= 0) return;
      ctx.globalAlpha = show;
      for (const f of Cn.faces) {
        const h = M.hash(f.i + 11);
        // the moved ones turn, then fall back to the hairline
        const pm = f.g === 2 ? C.phase(t, tMoved + h * 0.5, 0.6, "in-out-cubic") : 0;
        const a =
          f.g === 2 ? lerpA(f.a0, { hour: f.a1.hour + 360, minute: f.a1.minute + 720 }, pm) : f.a0;
        // the factory faces light gold
        const pg = f.g === 0 ? C.phase(t, tGold + h * 0.45, 0.25) : 0;
        const ps = C.phase(t, tSort + M.hash(f.i + 5) * 0.6, 1.0, "in-out-cubic");
        const x = M.lerp(f.gx, f.sx, ps);
        const y = M.lerp(f.gy, f.sy, ps);
        const pmOut = f.g === 2 ? C.phase(t, tMoved + h * 0.5 + 1.4, 0.5) : 0;
        const stroke =
          pmOut > 0.5 ? col.muted : pm > 0 ? col.gold : pg > 0.5 ? col.gold : col.ink;
        drawFace(ctx, x, y, r, a, {
          stroke,
          fill: pg > 0.5 ? col.gold : null,
          hands: pg > 0.5 ? col.ground : stroke,
          lw: pmOut > 0.5 ? 1.8 : pm > 0 ? 3.2 : 2.4,
        });
      }
    },
    { x: 0, y: 0, w: W, h: H },
  );
  els.push(grid.el);

  // the right-hand panel: the count, then the share that held
  const px = 1460;
  const count = type(scene, `${b.held} of ${b.total}`, px, 180, 440, { size: 56, weight: 300 });
  const cap = type(scene, "the same at the last visit\nas at the census", px, 250, 540, {
    size: 32,
    color: "var(--video-text-2)",
  });
  const pct = type(scene, `${b.pct}%`, px, 330, 440, { size: 140, weight: 300, color: GOLD });
  M.set([count, cap, pct], { opacity: 0 });
  M.appear(tl, [count, cap], cue(b.cues.count), { dur: 0.5, y: 14 });
  M.appear(tl, pct, cue(b.cues.pct), { dur: 0.5, y: 14 });
  tl.to(pct, { color: col.ink }, tGold, { dur: 0.4 });
  els.push(count, cap, pct);

  const speaker = tag(scene, tl, A, img, b.speaker, px, 30, cue(b.speaker.at), { school: false });
  els.push(speaker);
  // the count's block steps down under the tag
  // (it stands at y 200 from its cue; the tag comes in above it)

  // the box, and the sign as shipped rising out of it
  const bx = px;
  const bw = 220;
  const by = H - 170;
  const sw = 150;
  const tBox = cue(b.cues.box);
  const clipH = 300;
  const clip = box(scene, bx + (bw - sw) / 2 - 20, by - clipH, sw + 40, clipH, {
    overflow: "hidden",
  });
  const shipped = drawSign(clip, 20, clipH + 10, sw, b.factory);
  const front = box(scene, bx, by, bw, 130, { border: `4px solid ${INK}`, background: GROUND });
  const flapL = box(scene, bx, by, bw / 2, 4, { background: INK });
  const flapR = box(scene, bx + bw / 2, by, bw / 2, 4, { background: INK });
  M.set(flapR, { transformOrigin: "100% 50%" });
  const asShipped = type(scene, "As shipped", bx + bw + 18, by + 40, 210, {
    size: 34,
    color: "var(--video-text-2)",
  });
  M.set([front, flapL, flapR, asShipped], { opacity: 0 });
  M.appear(tl, [front, flapL, flapR], tBox, { dur: 0.4, y: 16 });
  tl.to(flapL, { rotation: -150 }, tBox + 0.4, { dur: 0.4, ease: "out-cubic" });
  tl.to(flapR, { rotation: 150 }, tBox + 0.4, { dur: 0.4, ease: "out-cubic" });
  tl.to(shipped.el, { y: clipH - shipped.h - 2 }, tBox + 0.7, { dur: 0.9, ease: "out-cubic" });
  M.appear(tl, asShipped, cue(b.cues.ship), { dur: 0.4, y: 10 });
  // on "third", its face lights gold with the grid's
  tl.to(shipped.face, { borderColor: col.gold, backgroundColor: col.gold }, tGold, { dur: 0.3 });
  tl.to([shipped.hr.bar, shipped.mn.bar, shipped.hub], { backgroundColor: col.ground }, tGold, {
    dur: 0.3,
  });
  const boxEls = [clip, front, flapL, flapR, asShipped];
  // the panel's lower half clears for the sorted blocks' labels
  tl.to(boxEls, { opacity: 0 }, tSort, { dur: 0.4 });
  els.push(...boxEls);

  // Figure 1's labels under its blocks
  const ly = Cn.bottom + 26;
  b.groups.forEach((g, k) => {
    const blk = Cn.blocks[k];
    const color = k === 0 ? GOLD : k === 2 ? "var(--video-text-2)" : INK;
    const p = type(scene, `${g.share}%`, blk.x, ly, 460, { size: 60, weight: 300, color });
    const l = type(scene, g.label, blk.x, ly + 76, 460, { size: 34, color });
    M.set([p, l], { opacity: 0 });
    M.appear(tl, [p, l], tSort + 1.0 + k * 0.35, { dur: 0.45, y: 10 });
    els.push(p, l);
  });
  return layered(els);
}

// line 6: Figure 3, one mark per interview dropping into its reason's row
export function reasons({ b, t0, tl, S, A, W, H, scene, img, cue }) {
  const K = tokens(S);
  const els = [];
  els.push(tag(scene, tl, A, img, b.speaker, 60, 30, cue(b.speaker.at)));
  const lx = 900; // the rows' left edge
  const pitch = 58;
  const d = 46;
  const rowH = 128;
  const y0 = 200;
  const tDrop = cue(b.cues.drop);
  const tGold = cue(b.cues.gold);
  let k = 0;
  const total = b.rows.reduce((s, r) => s + r.n, 0);
  b.rows.forEach((row, j) => {
    const y = y0 + j * rowH;
    const gold = j === 0;
    const label = type(scene, row.label, 60, y - 4, lx - 100, { size: 40, align: "right" });
    const n = type(scene, String(row.n), lx + row.n * pitch + 10, y - 8, 120, {
      size: 46,
      weight: 300,
    });
    M.set([label, n], { opacity: 0 });
    M.appear(tl, label, t0 + 0.2 + j * 0.12, { dur: 0.4, y: 10 });
    const marks = [];
    for (let i = 0; i < row.n; i++) {
      const m = box(scene, lx + i * pitch, y, d, d, { borderRadius: "50%", background: INK });
      M.set(m, { opacity: 0 });
      // row by row, left to right, all 38 down within 1.8 s
      const at = tDrop + (1.8 * k) / total;
      tl.fromTo(m, { opacity: 0, y: y - 90 }, { opacity: 1, y }, at, {
        dur: 0.35,
        ease: "out-quad",
      });
      if (gold) tl.to(m, { backgroundColor: K.gold }, tGold + i * 0.03, { dur: 0.25 });
      marks.push(m);
      k++;
    }
    M.appear(tl, n, tDrop + (1.8 * k) / total + 0.2, { dur: 0.4, y: 0 });
    if (gold) tl.to([label, n], { color: K.gold }, tGold, { dur: 0.3 });
    els.push(label, n, ...marks);
  });
  const axis = type(
    scene,
    `Interviews coded to this reason (of ${b.of})`,
    lx,
    y0 + 5 * rowH + 10,
    900,
    {
      size: 32,
      color: "var(--video-text-2)",
    },
  );
  M.set(axis, { opacity: 0 });
  M.appear(tl, axis, tDrop, { dur: 0.4, y: 0 });
  els.push(axis);
  return layered(els);
}

// line 7: the postcard, then its arm and the control arm, 19 faces each
export function postcard({ b, t0, tl, S, W, H, scene, cue }) {
  const K = tokens(S);
  const els = [];
  // the card: a stamp, address lines, and a handwritten note drawn on
  const cw = 640;
  const chh = 400;
  const card = M.layer(scene, (W - cw * 1.2) / 2, 30);
  M.set(card, { scale: 1.2 });
  box(card, 0, 0, cw, chh, { border: `4px solid ${INK}`, background: GROUND });
  box(card, cw / 2, 40, 3, chh - 80, { background: HAIR });
  box(card, cw - 120, 34, 86, 104, { border: `4px solid ${GOLD}` });
  for (let i = 0; i < 3; i++)
    box(card, cw / 2 + 40, 200 + i * 58, cw / 2 - 80, 3, { background: "var(--rule)" });
  // the note: a small stalled sign, sketched, and three lines of hand
  const note = M.svg("svg", { width: cw / 2, height: chh, viewBox: `0 0 ${cw / 2} ${chh}` }, card);
  Object.assign(note.style, { position: "absolute", left: "0", top: "0", overflow: "visible" });
  const paths = [];
  const pen = (d, w = 4) => {
    const p = M.svg(
      "path",
      {
        d,
        fill: "none",
        stroke: INK,
        "stroke-width": w,
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
      },
      note,
    );
    paths.push(p);
    return p;
  };
  // the sketch: a card with a face, hands at two
  pen("M70 60 L230 60 L230 200 L70 200 Z", 3.5);
  pen("M104 135 a46 46 0 1 0 92 0 a46 46 0 1 0 -92 0", 3.5);
  pen("M150 135 L150 101 M150 135 L172 124", 3.5);
  // three lines of handwriting
  const r = C.rng(19);
  for (let i = 0; i < 3; i++) {
    const y = 250 + i * 46;
    let d = `M40 ${y}`;
    const len = i === 2 ? 150 : 250;
    for (let x = 40; x < 40 + len; x += 14) {
      d += ` Q${x + 7} ${y - 10 - r() * 8} ${x + 14} ${y + (r() - 0.5) * 6}`;
    }
    pen(d, 3);
  }
  M.prepDraw(paths);
  M.set(card, { opacity: 0 });
  const tCard = cue(b.cues.card);
  M.appear(tl, card, Math.min(tCard, t0 + 0.15), { dur: 0.5, y: 20 });
  M.drawOn(tl, paths, tCard + 0.5, 0.5, 0.35);
  els.push(card);
  // the card shrinks to the corner as the arms come in
  const tSend = cue(b.cues.send);
  tl.to(card, { x: 60, y: 30, scale: 0.55 }, tSend, { dur: 0.7, ease: "in-out-cubic" });

  // the two arms: 19 faces each
  const pitch = 66;
  const fr = 29;
  const fx0 = 400;
  const rows = [470, 720];
  const tRow2 = cue(b.cues.row2);
  b.arms.forEach((arm, j) => {
    const y = rows[j];
    const label = type(scene, arm.label, 60, y - 24, 320, { size: 40, weight: 400 });
    const res = type(scene, `${arm.adjusted} of ${arm.n}`, fx0 + arm.n * pitch + 24, y - 32, 230, {
      size: 52,
      weight: 300,
      color: GOLD,
    });
    const show = j === 0 ? tSend + 0.6 : tRow2 - 0.3;
    M.set([label, res], { opacity: 0 });
    M.appear(tl, label, show, { dur: 0.4, y: 10 });
    els.push(label, res);
    // which faces turn: spread along the row, by a seeded draw
    const turners = new Set();
    for (let i = 0, s = 0; turners.size < arm.adjusted; i++)
      turners.add(Math.floor(M.hash(i * 7 + j * 101 + 3) * arm.n));
    const tTurn = cue(arm.at);
    for (let i = 0; i < arm.n; i++) {
      const x = fx0 + i * pitch;
      const f = M.layer(scene, x, y);
      const ring = box(f, -fr, -fr, 2 * fr, 2 * fr, {
        borderRadius: "50%",
        border: `3px solid ${INK}`,
        background: GROUND,
      });
      const h0 = [
        1 + Math.floor(M.hash(i + j * 40) * 12),
        5 * Math.floor(M.hash(i + j * 40 + 200) * 12),
      ];
      const a = angles(h0);
      const hr = hand(f, 0, 0, fr * 0.5, 5);
      const mn = hand(f, 0, 0, fr * 0.78, 3.2);
      M.set(hr.el, { rotation: a.hour });
      M.set(mn.el, { rotation: a.minute });
      M.set(f, { opacity: 0 });
      M.appear(tl, f, show + 0.25 + i * 0.03, { dur: 0.3, y: 10 });
      if (turners.has(i)) {
        const k = [...turners].sort((p, q) => p - q).indexOf(i);
        const t = tTurn + k * 0.12;
        tl.to(mn.el, { rotation: a.minute + 720 + 90 }, t, { dur: 0.7, ease: "in-out-cubic" });
        tl.to(hr.el, { rotation: a.hour + 67.5 }, t, { dur: 0.7, ease: "in-out-cubic" });
        tl.to(ring, { borderColor: K.gold, backgroundColor: K.gold }, t + 0.5, { dur: 0.25 });
        tl.to([hr.bar, mn.bar], { backgroundColor: K.ground }, t + 0.5, { dur: 0.25 });
      }
      els.push(f);
    }
    M.appear(tl, res, tTurn + 0.6, { dur: 0.4, y: 10 });
  });
  return layered(els);
}

// line 5: a shop door, open for trade, with the "back at" sign still hung in
// its glass; 61.2% of visits found the two together
export function open({ b, t0, tl, S, W, H, scene, cue }) {
  const K = tokens(S);
  const els = [];
  const dw = 560;
  const dh = H - 70;
  const dx = 200;
  const door = M.layer(scene, dx, 40);
  box(door, 0, 0, dw, dh, { border: `6px solid ${INK}`, background: GROUND });
  box(door, 50, 50, dw - 100, dh * 0.62, { border: `3px solid ${INK}` });
  box(door, 50, dh * 0.62 + 90, dw - 100, dh * 0.38 - 140, { border: `3px solid ${INK}` });
  box(door, dw - 46, dh * 0.55, 18, 70, { background: INK, borderRadius: "9px" });
  M.set(door, { opacity: 0 });
  M.appear(tl, door, t0 + 0.1, { dur: 0.5, y: 16 });
  els.push(door);
  // the two signs in the glass
  const back = drawSign(scene, dx + 80, 100, 210, [1, 50]);
  const op = M.layer(scene, dx + 310, 170);
  const opBox = box(op, 0, 0, 190, 96, {
    border: `5px solid ${INK}`,
    borderRadius: "10px",
    background: GROUND,
  });
  const opText = type(op, "OPEN", 0, 18, 190, { size: 54, weight: 600, align: "center", letterSpacing: "0.06em" });
  M.set([back.el, op], { opacity: 0 });
  M.appear(tl, back.el, t0 + 0.35, { dur: 0.5, y: 16 });
  M.appear(tl, op, t0 + 0.55, { dur: 0.5, y: 16 });
  els.push(back.el, op);
  const tSign = cue(b.cues.sign);
  const tOpen = cue(b.cues.open);
  tl.to([back.card, back.face], { borderColor: K.gold }, tSign, { dur: 0.3 });
  tl.to(back.label, { color: K.gold }, tSign, { dur: 0.3 });
  tl.to(opBox, { borderColor: K.gold }, tOpen, { dur: 0.3 });
  tl.to(opText, { color: K.gold }, tOpen, { dur: 0.3 });
  // the share, counting up
  const nx = dx + dw + 140;
  const num = type(scene, "", nx, H / 2 - 190, W - nx - 60, {
    size: 200,
    weight: 300,
    color: GOLD,
    fontVariantNumeric: "tabular-nums",
  });
  const lab = type(scene, b.label, nx, H / 2 + 50, W - nx - 60, { size: 40, color: INK });
  M.set([num, lab], { opacity: 0 });
  const at = cue(b.at);
  M.appear(tl, num, at, { dur: 0.4, y: 12 });
  M.appear(tl, lab, at + 0.5, { dur: 0.4, y: 12 });
  const e = M.ease("out-cubic");
  tl.draw((t) => {
    const p = M.clamp((t - at) / 1.2, 0, 1);
    num.textContent = `${(b.pct * e(p)).toFixed(1)}%`;
  });
  els.push(num, lab);
  return layered(els);
}
