// The scenes of "While the Cheques Were Checked, Explained": one side-on
// contraption in ink, a chain of consequences that runs twice. A ball is one
// per cent of a period's query-book entries; it rolls from the query book
// along the rail, a switch drops it to its own practice, or it waits on the
// bench outside the settlement room, where the wheel under the front seat (a
// clerk from another practice) takes it, and what gets past the room goes on
// to the other side, the lender or registry desk, or off the end. The bench
// stage is gold. The first run is the room years, the second (hollow balls)
// the electronic years, with the room's gate left up. Every bin holds the
// paper's Figure 1 percentages for its period (slop-paper-know-how-traded-
// between-34vya2); the order the balls arrive in is schematic.
//
// One picture outlives its beats: `chain` builds it and the camera, the middle
// scenes move the camera and return nothing, `compare` hands it back to the
// engine to clear. The motion is sim.js, run once at build time and looked up
// by t.

import * as M from "./kit/motion/motion.js";
import { text } from "./kit/beats.js";
import * as Q from "./sim.js";

// the stage's tokens, resolved when the build reads them, so a colour tween
// has values at both ends
const tok = (n) => getComputedStyle(document.getElementById("stage")).getPropertyValue(n).trim();
const K = {
  get ink() {
    return tok("--video-text");
  },
  get gold() {
    return tok("--video-accent");
  },
  get ground() {
    return tok("--video-ground");
  },
  get muted() {
    return tok("--muted");
  },
  get rule() {
    return tok("--rule");
  },
  get hair() {
    return tok("--hairline");
  },
};

// the searched parameters (sim.js plan): these give the paper's 31 and 7
const PARAMS = {
  wheel: 1.15,
  feed1: 4.1,
  feed2: 12,
  g1: 0.9,
  g4: 0.6,
  seed1: 1,
  seed2: 15,
  lead: 43,
};

const KEYS = ["own", "peer", "other", "desk", "unres"];
const NAMES = {
  own: "Own practice",
  peer: "Peer, unrelated\nmatter",
  other: "Other side,\nsame matter",
  desk: "Lender or\nregistry desk",
  unres: "Unresolved",
};

// world extents and the overview shot
const OVER = { px: 1378, py: 470, s: 0.7 };

// module state: the one picture
const W0 = {};

const f1 = (v) => String(Math.round(v * 10) / 10);
const pts = (a) => a.map(([x, y], i) => `${i ? "L" : "M"}${f1(x)} ${f1(y)}`).join(" ");

function path(parent, d, { w = 4, color = K.ink, fill = "none", cap = "round" } = {}) {
  const p = M.svg("path", { d, fill }, parent);
  Object.assign(p.style, {
    stroke: color,
    strokeWidth: `${w}px`,
    strokeLinecap: cap,
    strokeLinejoin: "round",
  });
  return p;
}

// a label in the world, in world px
function label(
  parent,
  s,
  x,
  y,
  { size = 44, weight = 400, color = K.ink, align = "left", w = null, lh = 1.12 } = {},
) {
  const d = text(parent, "", s, {
    fontSize: `${size}px`,
    fontWeight: weight,
    lineHeight: lh,
    color,
    whiteSpace: "pre",
    textAlign: align,
    ...(w ? { width: `${w}px` } : {}),
  });
  const dx = align === "center" ? -(w ?? 0) / 2 : align === "right" ? -(w ?? 0) : 0;
  M.set(d, { x: x + dx, y });
  return d;
}

// the wheel, as a path: a rim of radius RW with four notches cut in it, a
// notch at the top at rotation 0
function wheelPath() {
  const c = Q.RN;
  const rho = Q.R + 3;
  const out = [];
  for (let i = 0; i <= 720; i++) {
    const th = (i / 720) * 2 * Math.PI - Math.PI / 2;
    let r = Q.RW;
    for (let k = 0; k < 4; k++) {
      const phi = -Math.PI / 2 + (k * Math.PI) / 2;
      let a = th - phi;
      a = Math.atan2(Math.sin(a), Math.cos(a));
      const s = c * Math.sin(Math.abs(a));
      if (Math.abs(a) < Math.PI / 2 && s <= rho) {
        const near = c * Math.cos(a) - Math.sqrt(rho * rho - s * s);
        if (near < r) r = near;
      }
    }
    out.push([Q.XW + r * Math.cos(th), Q.YW + r * Math.sin(th)]);
  }
  return pts(out) + " Z";
}

// a researcher's chip, in screen space: headshot, name, school
function chip({ A, img, scene, tl }, id, x, y, tIn, tOut) {
  const p = A.people[id] ?? { name: id, school: "" };
  const w = 660;
  const h = 136;
  const el = M.layer(scene, 0, 0);
  Object.assign(el.style, {
    width: `${w}px`,
    height: `${h}px`,
    background: K.ground,
    boxShadow: `inset 0 0 0 2.5px ${K.rule}`,
  });
  const face = img({ headshot: id });
  Object.assign(face.style, {
    position: "absolute",
    left: "14px",
    top: "14px",
    width: `${h - 28}px`,
    height: `${h - 28}px`,
    objectFit: "cover",
  });
  el.appendChild(face);
  const box = M.el("div", {}, el);
  Object.assign(box.style, {
    position: "absolute",
    left: `${h + 4}px`,
    top: "0",
    width: `${w - h - 20}px`,
    height: `${h}px`,
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
  });
  const row = (s, style) => Object.assign(M.el("div", { text: s }, box).style, style);
  row(p.name, { fontSize: "42px", fontWeight: 500, lineHeight: 1.15, color: K.ink });
  row(p.school, {
    fontSize: "32px",
    fontWeight: 400,
    lineHeight: 1.2,
    marginTop: "6px",
    color: K.ink,
  });
  M.set(el, { x, y, opacity: 0 });
  M.appear(tl, el, tIn, { dur: 0.45, y: 16 });
  M.vanish(tl, el, tOut, { dur: 0.35 });
  return el;
}

// the camera: a move from wherever the last one left it, the scale tweened
// logarithmically and the focus point linearly
function cam(tl, t, dur, to, ease = "in-out-cubic") {
  const from = { ...W0.cam };
  const { sx, sy } = W0;
  tl.sample(
    W0.layer,
    t,
    dur,
    (p) => {
      const s = Math.exp(M.lerp(Math.log(from.s), Math.log(to.s), p));
      const px = M.lerp(from.px, to.px, p);
      const py = M.lerp(from.py, to.py, p);
      return { x: sx - px * s, y: sy - py * s, scale: s };
    },
    { ease, step: 0.02 },
  );
  W0.cam = { ...to };
}

// world labels that only read at close range, or only in the wide shots
const fade = (tl, els, t, on, dur = 0.35) => tl.to(els, { opacity: on ? 1 : 0 }, t, { dur });

// ------------------------------------------------------------------ chain
// The whole contraption draws on in the wide shot; the header counts the
// entries and each bin takes the paper's name for its source.
export function chain({ t0, tl, T, W, H, scene }) {
  const pl = Q.plan(T, PARAMS);
  if (!Q.ok(pl))
    throw new Error("sim.js: the searched parameters no longer give the paper's Figure 1");
  W0.pl = pl;
  W0.sx = W / 2;
  W0.sy = H / 2;

  const layer = M.layer(scene, 0, 0);
  W0.layer = layer;
  W0.cam = { ...OVER };
  M.set(layer, {
    x: W0.sx - OVER.px * OVER.s,
    y: W0.sy - OVER.py * OVER.s,
    scale: OVER.s,
    transformOrigin: "0 0",
    opacity: 0,
  });
  tl.to(layer, { opacity: 1 }, t0, { dur: 0.4 });

  const svg = M.svg("svg", { width: 2800, height: 1100, viewBox: "0 0 2800 1100" }, layer);
  Object.assign(svg.style, { position: "absolute", left: "0", top: "0", overflow: "visible" });
  const g = (parent = svg) => M.svg("g", {}, parent);
  const back = g();
  const front = g();

  // draw-on, left to right, from just after the beat arrives
  const strokes = [];
  const drawn = (p, x) => {
    strokes.push([p, x]);
    return p;
  };
  const tDraw = t0 + 0.1;
  const spanDraw = 2.1;

  // the query book: an open book, its pages ruled
  const bk = g(back);
  drawn(
    path(
      bk,
      pts([
        [62, 330],
        [62, 214],
        [140, 200],
        [222, 214],
        [222, 330],
        [140, 316],
        [62, 330],
      ]) + " Z",
      { w: 4 },
    ),
    62,
  );
  drawn(
    path(
      bk,
      pts([
        [140, 200],
        [140, 316],
      ]),
      { w: 3 },
    ),
    140,
  );
  for (let i = 0; i < 4; i++) {
    drawn(
      path(
        bk,
        pts([
          [78, 236 + i * 20],
          [126, 228 + i * 20],
        ]),
        { w: 2.5, color: K.muted },
      ),
      80,
    );
    drawn(
      path(
        bk,
        pts([
          [154, 228 + i * 20],
          [206, 236 + i * 20],
        ]),
        { w: 2.5, color: K.muted },
      ),
      150,
    );
  }

  // the rail: ink, with gaps at the switches and where the wheel comes through
  const railXs = [];
  const cuts = [
    [Q.SW.own - 2, Q.SW.own + Q.TONGUE + 2],
    [Q.XW - 30, Q.XW + 30],
    [Q.SW.other - 2, Q.SW.other + Q.TONGUE + 2],
    [Q.SW.desk - 2, Q.SW.desk + Q.TONGUE + 2],
  ];
  let xa = 226;
  for (const [a, b] of [...cuts, [Q.XEND, Q.XEND]]) {
    railXs.push([xa, a]);
    xa = b;
  }
  const surf = (a, b) => {
    const p = [];
    for (let x = a; x < b; x += 20) p.push([x, Q.ySurf(x)]);
    p.push([b, Q.ySurf(b)]);
    return pts(p);
  };
  for (const [a, b] of railXs) {
    const onBench = a < Q.XW && b > Q.BENCH0;
    if (onBench) {
      // the bench seat is the gold stretch of the rail
      drawn(path(back, surf(a, Q.BENCH0), { w: 5 }), a);
      drawn(path(back, surf(Q.BENCH0, b), { w: 6, color: K.gold }), Q.BENCH0);
    } else if (a < Q.ROOM1 && b > Q.XW) {
      drawn(path(back, surf(a, b), { w: 6, color: K.gold }), a);
    } else drawn(path(back, surf(a, b), { w: 5 }), a);
  }
  // the rail's end
  drawn(
    path(
      back,
      pts([
        [Q.XEND, Q.ySurf(Q.XEND)],
        [Q.XEND, Q.ySurf(Q.XEND) + 22],
      ]),
      { w: 5 },
    ),
    Q.XEND,
  );

  // the bench: two backrest slats, posts and legs, in gold
  const bench = g(back);
  const by = Q.YB;
  const line = (parent, a, b, w, color, x) => drawn(path(parent, pts([a, b]), { w, color }), x);
  line(bench, [800, 194], [1096, 194], 6, K.gold, 800);
  line(bench, [800, 228], [1096, 228], 6, K.gold, 800);
  line(bench, [806, 184], [814, by], 5, K.gold, 806);
  line(bench, [1090, 184], [1098, by], 5, K.gold, 1090);
  line(bench, [820, by], [804, 470], 5, K.gold, 820);
  line(bench, [1066, by], [1076, 470], 5, K.gold, 1066);

  // the wheel, turning under the front seat: gold, with its hub
  const wheelG = g(back);
  drawn(path(wheelG, wheelPath(), { w: 5, color: K.gold }), Q.XW - Q.RW);
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2 - Math.PI / 4 - Math.PI / 2;
    const c = Math.cos(a);
    const sn = Math.sin(a);
    line(wheelG, [Q.XW + 14 * c, Q.YW + 14 * sn], [Q.XW + 60 * c, Q.YW + 60 * sn], 4, K.gold, Q.XW);
  }
  const hub = M.svg("circle", { cx: Q.XW, cy: Q.YW, r: 9 }, back);
  hub.style.fill = K.gold;
  M.set(hub, { opacity: 0 });
  tl.to(hub, { opacity: 1 }, tDraw + spanDraw * (Q.XW / 2700), { dur: 0.3 });

  // the settlement room: a washed box the rail runs through, its door at the
  // left shut by the gate
  const RX0 = 1215;
  const RX1 = 1545;
  const RT = 130;
  const room = g(back);
  const wash = M.svg("rect", { x: RX0, y: RT, width: RX1 - RX0, height: Q.YB - RT }, room);
  wash.style.fill = K.hair;
  M.set(wash, { opacity: 0 });
  tl.to(wash, { opacity: 0.55 }, tDraw + spanDraw * (RX0 / 2700) + 0.2, { dur: 0.4 });
  const roomLines = [
    drawn(path(room, pts([[RX0, 196], [RX0, RT], [RX1, RT], [RX1, Q.ySurf(RX1) - 2 * Q.R - 12]]), { w: 5, color: K.ink }), RX0),
    drawn(path(room, pts([[RX0 - 12, RT], [RX1 + 12, RT]]), { w: 5, color: K.ink }), RX0),
  ];
  const roomName = label(layer, "Settlement\nroom", (RX0 + RX1) / 2, 140, {
    size: 44,
    align: "center",
    w: 300,
    color: K.ink,
    lh: 1.06,
  });
  M.set(roomName, { opacity: 0 });

  // the gate: a bar across the rail at the door, lifted into the wall
  const gate = M.svg("rect", { x: Q.XW + Q.R + 5, y: 196, width: 11, height: Q.YB - 196, rx: 2 }, front);
  gate.style.fill = K.ink;
  M.set(gate, { opacity: 0 });
  tl.to(gate, { opacity: 1 }, tDraw + spanDraw * (RX0 / 2700), { dur: 0.3 });

  // two signal arms on masts on the roof: the purchaser's clerk and the
  // vendor's clerk, level when not ready, raised when ready
  const AY = 64;
  const arms = [RX0 + 30, RX1 - 30].map((x, k) => {
    line(back, [x, RT], [x, AY], 4, K.ink, x);
    const a = path(front, pts([[x, AY], [x + (k ? 64 : -64), AY]]), { w: 8, color: K.ink });
    const knob = M.svg("circle", { cx: x, cy: AY, r: 8 }, front);
    knob.style.fill = K.ink;
    M.set([a, knob], { opacity: 0 });
    tl.to([a, knob], { opacity: 1 }, tDraw + spanDraw * (x / 2700) + 0.2, { dur: 0.3 });
    return { a, x, k };
  });
  const armNames = [
    label(layer, "Purchaser's\nclerk", RX0 - 24, 146, { size: 32, align: "right", w: 220 }),
    label(layer, "Vendor's\nclerk", RX1 + 24, 146, { size: 32, align: "left", w: 220 }),
  ];
  M.set(armNames, { opacity: 0 });
  const wheelName = label(layer, "Peer, unrelated\nmatter", Q.XW + Q.RW + 26, 318, {
    size: 34,
    color: K.gold,
    lh: 1.06,
  });
  M.set(wheelName, { opacity: 0 });

  // the wait dial on the corridor wall: 0 to 40 minutes, 20 to 40 in gold
  const DX = 940;
  const DY = 440;
  const DR = 62;
  const arc = (m0, m1, r) => {
    const p = [];
    for (let i = 0; i <= 30; i++) {
      const a = Math.PI + ((m0 + ((m1 - m0) * i) / 30) / 40) * Math.PI;
      p.push([DX + r * Math.cos(a), DY + r * Math.sin(a)]);
    }
    return pts(p);
  };
  drawn(path(back, arc(0, 40, DR), { w: 4 }), DX - DR);
  drawn(path(back, arc(20, 40, DR - 9), { w: 9, color: K.gold, cap: "butt" }), DX);
  drawn(
    path(
      back,
      pts([
        [DX - DR - 8, DY],
        [DX + DR + 8, DY],
      ]),
      { w: 3 },
    ),
    DX - DR,
  );
  for (const m of [0, 10, 20, 30, 40]) {
    const a = Math.PI + (m / 40) * Math.PI;
    drawn(
      path(
        back,
        pts([
          [DX + (DR + 2) * Math.cos(a), DY + (DR + 2) * Math.sin(a)],
          [DX + (DR + 14) * Math.cos(a), DY + (DR + 14) * Math.sin(a)],
        ]),
        { w: 3 },
      ),
      DX,
    );
  }
  const needle = path(
    front,
    pts([
      [DX, DY],
      [DX - DR + 6, DY],
    ]),
    { w: 5 },
  );
  M.set(needle, { opacity: 0 });
  tl.to(needle, { opacity: 1 }, tDraw + spanDraw * (DX / 2700), { dur: 0.3 });
  const dialNames = [
    label(layer, "0", DX - DR - 32, DY - 38, { size: 30, align: "center", w: 50 }),
    label(layer, "20", DX, DY - DR - 54, { size: 30, align: "center", w: 60 }),
    label(layer, "40", DX + DR + 34, DY - 38, { size: 30, align: "center", w: 50 }),
    label(layer, "minutes", DX, DY + 4, { size: 30, align: "center", w: 160 }),
  ];
  M.set(dialNames, { opacity: 0 });

  // the switches: a tongue in the rail that drops when a ball leaves there
  const tongues = {};
  for (const k of ["own", "other", "desk"]) {
    const xs = Q.SW[k];
    const tg = g(front);
    const tp = path(
      tg,
      pts([
        [xs, Q.ySurf(xs)],
        [xs + Q.TONGUE, Q.ySurf(xs + Q.TONGUE)],
      ]),
      { w: 5 },
    );
    drawn(tp, xs);
    tongues[k] = { tg, xs };
  }

  // the chutes, under each ball's path from its switch to its bin
  const chute = (k) => {
    const p = Q.pathFor(k, 0, Q.slot(k, 0, 0));
    if (k === "peer") return null;
    const n = k === "unres" ? 5 : 4;
    const under = p.slice(0, n).map(([x, y], i) => [x + (i === 0 ? 8 : 0), y + Q.R + 3]);
    return under;
  };
  for (const k of ["own", "other", "desk", "unres"]) {
    const u = chute(k);
    drawn(path(back, pts(u), { w: 4 }), u[0][0]);
  }

  // the bins: open boxes, two compartments, the room years on the left
  const binG = {};
  for (const k of KEYS) {
    const b = Q.BINS[k];
    const L = b - Q.BIN_HALF;
    const Rr = b + Q.BIN_HALF;
    const gg = g(back);
    drawn(
      path(
        gg,
        pts([
          [L, Q.BIN_TOP],
          [L, Q.BIN_BOT],
          [Rr, Q.BIN_BOT],
          [Rr, Q.BIN_TOP],
        ]),
        { w: 5 },
      ),
      L,
    );
    drawn(
      path(
        gg,
        pts([
          [b, Q.BIN_TOP + 44],
          [b, Q.BIN_BOT],
        ]),
        { w: 3 },
      ),
      b,
    );
    binG[k] = [...gg.querySelectorAll("path")];
  }

  // stroke draw-on, left to right
  M.prepDraw(
    strokes.map(([p]) => p),
    2,
  );
  for (const [p, x] of strokes) {
    tl.to(p, { strokeDashoffset: 0 }, tDraw + spanDraw * Math.max(0, x / 2700), {
      dur: 0.55,
      ease: "out-quad",
    });
  }
  // the room's name with the room
  tl.to(roomName, { opacity: 1 }, tDraw + spanDraw * (RX0 / 2700) + 0.3, { dur: 0.4 });

  // the bins' names, on "questions", left to right
  const tq = T.word(0, "questions");
  const names = KEYS.map((k, i) => {
    const n = label(layer, NAMES[k], Q.BINS[k], 878, {
      size: 46,
      align: "center",
      w: 440,
      lh: 1.08,
    });
    M.set(n, { opacity: 0 });
    M.appear(tl, n, tq + i * 0.14, { dur: 0.45, y: 12 });
    return n;
  });

  // the counters under each compartment: the period's per cent, counted as
  // the balls land
  const counters = {};
  for (const k of KEYS) {
    counters[k] = [0, 1].map((c) => {
      const x = Q.BINS[k] + (c ? 1 : -1) * (Q.BIN_HALF / 2 + 1);
      const d = label(layer, "0%", x, 800, { size: 58, weight: 300, align: "center", w: 150 });
      d.style.fontVariantNumeric = "tabular-nums";
      M.set(d, { opacity: 0 });
      return d;
    });
  }

  // the header: the entries counted, and whose books they are
  const head = text(layer, "", "", { whiteSpace: "nowrap" });
  const headNum = M.el("span", { text: "0" }, head);
  Object.assign(headNum.style, {
    fontSize: "88px",
    fontWeight: 300,
    color: K.ink,
    fontVariantNumeric: "tabular-nums",
  });
  const headWord = M.el("span", { text: " entries" }, head);
  Object.assign(headWord.style, { fontSize: "50px", fontWeight: 400, color: K.ink });
  M.set(head, { x: 40, y: -14, opacity: 0 });
  const sub = label(layer, "Query books of three\nsmall practices", 40, 88, {
    size: 44,
    color: K.ink,
    lh: 1.1,
  });
  M.set(sub, { opacity: 0 });
  const tCount = T.word(0, "two");
  M.appear(tl, [head, sub], tCount - 0.3, { dur: 0.45, y: 12 });
  tl.draw((t) => {
    const p = M.clamp((t - tCount) / 1.6, 0, 1);
    headNum.textContent = Math.round(2151 * M.ease("out-cubic")(p)).toLocaleString("en-AU");
  });

  // the legend: the two periods, as the paper's figure gives them
  const LX = 1640;
  const legend = [
    { y: 34, solid: true, name: "Room years", n: "n = 1,214" },
    { y: 104, solid: false, name: "Electronic years", n: "n = 937" },
  ].map((r) => {
    const row = M.layer(layer, LX, r.y);
    const dot = M.el("div", {}, row);
    Object.assign(dot.style, {
      position: "absolute",
      left: "0px",
      top: "13px",
      width: "30px",
      height: "30px",
      borderRadius: "50%",
      boxSizing: "border-box",
      background: r.solid ? K.ink : K.ground,
      border: `3.5px solid ${K.ink}`,
    });
    const s = text(row, "", r.name, {
      fontSize: "44px",
      fontWeight: 400,
      color: K.ink,
      whiteSpace: "nowrap",
    });
    M.set(s, { x: 50, y: 0 });
    const n = text(row, "", r.n, {
      fontSize: "44px",
      fontWeight: 400,
      color: K.muted,
      whiteSpace: "nowrap",
    });
    M.set(n, { x: 460, y: 0 });
    M.set(row, { opacity: 0 });
    return row;
  });

  // the median time to an answer, beside each period (shown in `compare`)
  const medHead = label(layer, "Median time to\nan answer", 2350, -84, {
    size: 44,
    color: K.muted,
    lh: 1.04,
  });
  const meds = [
    label(layer, "same day", 2350, 34, { size: 44, color: K.ink }),
    label(layer, "two working days", 2350, 104, { size: 44, color: K.ink }),
  ];
  M.set([medHead, ...meds], { opacity: 0 });

  // ---- the balls: solid for the room years, hollow for the electronic years
  const groups = Object.fromEntries(KEYS.map((k) => [k, g(front)]));
  const make = (b, solid) => {
    const c = M.svg("circle", { cx: -100, cy: -100, r: Q.R }, groups[b.dest]);
    Object.assign(c.style, {
      fill: solid ? K.ink : K.ground,
      stroke: K.ink,
      strokeWidth: solid ? "0px" : "3.5px",
    });
    c.setAttribute("visibility", "hidden");
    return c;
  };
  const balls = [
    ...pl.one.balls.map((b) => [b, make(b, true)]),
    ...pl.two.balls.map((b) => [b, make(b, false)]),
  ];
  // the one question followed through, ringed in gold
  const ring = M.svg("circle", { cx: -100, cy: -100, r: Q.R + 11 }, front);
  Object.assign(ring.style, { fill: "none", stroke: K.gold, strokeWidth: "6px" });
  M.set(ring, { opacity: 0 });

  // landings by bin and compartment, for the counters
  const landed = Object.fromEntries(KEYS.map((k) => [k, [pl.one.landings[k], pl.two.landings[k]]]));
  const leaves = Object.fromEntries(
    ["own", "other", "desk"].map((k) => [
      k,
      [...pl.one.balls, ...pl.two.balls].filter((b) => b.dest === k).map((b) => b.leave),
    ]),
  );

  // the gate: up through each interval the sim opens it, with a short lift
  const opens = [...pl.open1, [pl.online, 1e9]];
  const gateUp = (t) => {
    let u = 0;
    for (const [a, b] of opens) {
      const up = M.clamp((t - (a - 0.14)) / 0.14, 0, 1);
      const down = M.clamp((t - b) / 0.16, 0, 1);
      u = Math.max(u, up * (1 - down));
    }
    return u;
  };
  // the arms: one clerk is ready early, the other late, every time; the
  // gate lifts when both are up
  const early = [
    pl.open1[0][0] - 0.7,
    pl.open1[1][0] - 0.55,
    T.word(3, "side") - 0.05,
    pl.open1[3][0] - 0.4,
    pl.online - 0.5,
  ];
  const armUp = (t, k) => {
    let u = 0;
    opens.forEach(([a, b], i) => {
      const late = i % 2 === 0 ? 1 : 0; // which arm is late this time
      const tUp = k === late ? a - 0.2 : early[i];
      const up = M.ease("out-cubic")(M.clamp((t - tUp) / 0.2, 0, 1));
      const down = M.clamp((t - b) / 0.2, 0, 1);
      u = Math.max(u, up * (1 - down));
    });
    return u;
  };
  // the dial: schematic minutes waited, as the voice gives them
  const dialKeys = [
    [0, 0],
    [15.5, 0],
    [20.9, 16],
    [21.9, 6],
    [26.3, 10],
    [T.word(2, "twenty"), 20],
    [T.word(2, "forty"), 34],
    [T.word(2, "forty") + 0.6, 38],
    [pl.open1[1][0], 39],
    [pl.open1[1][1] + 0.3, 24],
    [pl.open1[2][0], 36],
    [pl.open1[2][1] + 0.3, 26],
    [pl.online - 0.3, 30],
    [T.word(5, "ended") + 0.5, 0],
  ];
  const minutes = (t) => {
    if (t <= dialKeys[0][0]) return dialKeys[0][1];
    for (let i = 1; i < dialKeys.length; i++) {
      const [ta, va] = dialKeys[i - 1];
      const [tb, vb] = dialKeys[i];
      if (t <= tb) return va + (vb - va) * M.ease("in-out-quad")((t - ta) / (tb - ta));
    }
    return dialKeys.at(-1)[1];
  };

  tl.draw((t) => {
    const turns = pl.turns(t);
    wheelG.setAttribute("transform", `rotate(${f1(turns * 90)} ${Q.XW} ${Q.YW})`);
    for (const [b, c] of balls) {
      const p = Q.where(b, t, pl.turns);
      if (!p) {
        c.setAttribute("visibility", "hidden");
        continue;
      }
      c.setAttribute("visibility", "visible");
      c.setAttribute("cx", f1(p[0]));
      c.setAttribute("cy", f1(p[1]));
    }
    const lp = Q.where(pl.lead, t, pl.turns);
    if (lp) {
      ring.setAttribute("cx", f1(lp[0]));
      ring.setAttribute("cy", f1(lp[1]));
    }
    gate.setAttribute("transform", `translate(0 ${f1(-84 * gateUp(t))})`);
    for (const { a, x, k } of arms)
      a.setAttribute("transform", `rotate(${f1((k ? -70 : 70) * armUp(t, k))} ${x} ${AY})`);
    const m = minutes(t);
    needle.setAttribute("transform", `rotate(${f1((m / 40) * 180)} ${DX} ${DY})`);
    for (const k of Object.keys(tongues)) {
      const near = leaves[k].some((l) => t >= l - 0.06 && t <= l + 0.22);
      const { tg, xs } = tongues[k];
      tg.setAttribute("transform", near ? `rotate(32 ${xs} ${f1(Q.ySurf(xs))})` : "");
    }
    for (const k of KEYS)
      for (const c of [0, 1]) {
        const n = landed[k][c].filter((x) => x <= t).length;
        counters[k][c].textContent = `${n}%`;
      }
  });

  Object.assign(W0, {
    svg,
    names,
    counters,
    head: [head, sub],
    legend,
    meds,
    medHead,
    ring,
    groups,
    binG,
    roomName,
    roomLines,
    armNames,
    dialNames,
    gate,
    wheelName,
  });
  return [];
}

// ------------------------------------------------------------------ bench
// In on the gold stage: the bench, the wheel under its front seat and the
// settlement room's door. The first questions stop at the gate.
export function bench(ctx) {
  const { b, t0, tl, T } = ctx;
  const t = t0 + 0.15;
  cam(tl, t, 1.1, { px: 1060, py: 235, s: 1.6 });
  fade(tl, [...W0.head, ...W0.names], t, false, 0.3);
  fade(tl, W0.dialNames, t + 0.8, true);
  chip(ctx, b.who.headshot, 40, 40, T.start(1) + 0.1, T.start(2) - 0.7);
  return [];
}

// ------------------------------------------------------------------ follow
// Back to the query book for one question, ringed, along the rail to the end
// of the queue; the dial sweeps; the wheel takes the balls ahead of it, then
// this one, and drops it in the bin for a peer on an unrelated matter.
export function follow({ t0, tl, T }) {
  const pl = W0.pl;
  const tRel = pl.lead.rel;
  cam(tl, t0 + 0.05, tRel - t0 - 0.05, { px: 520, py: 235, s: 1.6 });
  tl.to(W0.ring, { opacity: 1 }, tRel + 0.05, { dur: 0.35 });
  cam(tl, tRel + 0.15, 1.9, { px: 1060, py: 235, s: 1.6 });
  // the wheel is named for the bin it fills, on the clerks from other practices
  M.appear(tl, W0.wheelName, T.word(2, "clerks"), { dur: 0.45, y: 10 });
  // out a little so the bin under the wheel is in shot when the wheel lets go
  const tTake = pl.lead.leave;
  cam(tl, tTake + 0.15, 1.2, { px: 1180, py: 450, s: 1.25 });
  return [];
}

// ------------------------------------------------------------------ motive
// Close on the settlement room: its gate lifts only when both clerks' arms are
// up, and one of them is late each time.
export function motive(ctx) {
  const { b, tl, T } = ctx;
  const pl = W0.pl;
  const tLand = pl.lead.land;
  fade(tl, [W0.ring, W0.wheelName], tLand + 0.2, false, 0.4);
  fade(tl, W0.dialNames, tLand + 0.1, false, 0.3);
  cam(tl, tLand + 0.1, 1.0, { px: 1400, py: 230, s: 1.7 });
  fade(tl, W0.armNames, tLand + 0.9, true);
  chip(ctx, b.who.headshot, 1240, 40, tLand + 1.0, T.start(4) - 0.7);
  return [];
}

// ------------------------------------------------------------------ room
// The wide shot: the rest of the room years pour through, and the counters
// click up to the paper's Figure 1, the 31 in gold.
export function room({ t0, tl, T, cue, b }) {
  const t = t0 + 0.1;
  fade(tl, W0.armNames, t, false, 0.3);
  cam(tl, t, 1.0, OVER);
  fade(tl, [...W0.head, ...W0.names], t + 0.6, true, 0.4);
  const tRoom = T.word(4, "room");
  M.appear(tl, W0.legend[0], tRoom, { dur: 0.45, y: 10 });
  const cs = KEYS.map((k) => W0.counters[k][0]);
  M.appear(tl, cs, tRoom + 0.2, { dur: 0.4, y: 10, stagger: 0.08 });
  tl.to(W0.counters.peer[0], { color: K.gold }, cue(b.at), { dur: 0.3 });
  tl.to(W0.binG.peer, { stroke: K.gold }, cue(b.at), { dur: 0.3 });
  return [];
}

// ------------------------------------------------------------------ online
// The centrepiece, with `otherside`. Close on the stage: the gate lifts and
// stays up, the dial falls to rest, the room goes quiet, and the electronic
// years' questions roll across the bench and over the turning wheel.
export function online({ t0, tl, T }) {
  const t = t0 + 0.15;
  fade(
    tl,
    [...W0.head, ...W0.names, W0.legend[0], ...KEYS.map((k) => W0.counters[k][0])],
    t,
    false,
    0.3,
  );
  tl.to(W0.counters.peer[0], { color: K.ink }, t + 0.3, { dur: 0.1 });
  tl.to(W0.binG.peer, { stroke: K.ink }, t + 0.3, { dur: 0.3 });
  cam(tl, t, 1.0, { px: 1120, py: 225, s: 1.5 });
  fade(tl, W0.dialNames, t + 0.8, true);
  const tEnd = T.word(5, "ended");
  tl.to([...W0.roomLines], { stroke: K.hair }, tEnd, { dur: 0.8 });
  tl.to(W0.roomName, { color: K.muted }, tEnd, { dur: 0.8 });
  return [];
}

// ------------------------------------------------------------------ otherside
// Down the rail to the switch for the other side of the same matter, where the
// second compartment fills past the first.
export function otherside(ctx) {
  const { b, t0, tl, T } = ctx;
  const t = t0 + 0.1;
  fade(tl, W0.dialNames, t, false, 0.3);
  cam(tl, t, 1.4, { px: 1580, py: 500, s: 1.2 });
  const shown = ["peer", "other", "desk"].flatMap((k) => W0.counters[k]);
  M.appear(tl, shown, t + 1.1, { dur: 0.4, y: 10, stagger: 0.04 });
  const tOther = T.word(6, "other");
  tl.to(W0.binG.other, { stroke: K.gold }, tOther, { dur: 0.3 });
  tl.to(W0.counters.other, { color: K.gold }, tOther, { dur: 0.3 });
  chip(ctx, b.who.headshot, 1220, 30, T.start(6) + 0.2, T.start(7) - 0.7);
  return [];
}

// ------------------------------------------------------------------ compare
// The wide shot with both runs in every bin: the 31 and the 7, then the 9 and
// the 22; then in on the legend for the paper's median time to an answer.
export function compare({ t0, tl, T, cue, b }) {
  const t = t0 + 0.1;
  cam(tl, t, 1.0, OVER);
  const all = KEYS.flatMap((k) => W0.counters[k]);
  fade(tl, [...W0.head, ...W0.names, ...W0.legend, ...all], t + 0.5, true, 0.4);
  tl.to(W0.binG.other, { stroke: K.ink }, t, { dur: 0.3 });
  tl.to(W0.counters.other, { color: K.ink }, t, { dur: 0.3 });
  const tSeven = T.word(7, "seven");
  const tTwenty = T.word(7, "twenty-two");
  const dim = (keys, at, on) => {
    for (const k of keys) tl.to(W0.groups[k], { opacity: on ? 1 : 0.28 }, at, { dur: 0.4 });
  };
  // 31 and 7
  dim(["own", "other", "desk", "unres"], tSeven - 0.1, false);
  tl.to(W0.counters.peer, { color: K.gold }, tSeven, { dur: 0.3 });
  tl.to(W0.binG.peer, { stroke: K.gold }, tSeven, { dur: 0.3 });
  // 9 and 22
  dim(["peer"], tTwenty - 0.1, false);
  dim(["other"], tTwenty - 0.1, true);
  tl.to(W0.counters.peer, { color: K.ink }, tTwenty - 0.1, { dur: 0.3 });
  tl.to(W0.binG.peer, { stroke: K.ink }, tTwenty - 0.1, { dur: 0.3 });
  tl.to(W0.counters.other, { color: K.gold }, tTwenty, { dur: 0.3 });
  tl.to(W0.binG.other, { stroke: K.gold }, tTwenty, { dur: 0.3 });
  // the median time, from entry to resolution: in on the legend
  const tMed = cue(b.at);
  dim(["own", "peer", "desk", "unres"], tMed - 0.2, true);
  tl.to(W0.counters.other, { color: K.ink }, tMed - 0.2, { dur: 0.3 });
  tl.to(W0.binG.other, { stroke: K.ink }, tMed - 0.2, { dur: 0.3 });
  cam(tl, tMed - 0.2, 1.0, { px: 2180, py: 36, s: 1.62 });
  M.appear(tl, W0.medHead, tMed + 0.4, { dur: 0.4, y: 10 });
  M.appear(tl, W0.meds[0], T.word(7, "same"), { dur: 0.4, y: 10 });
  M.appear(tl, W0.meds[1], T.word(7, "two"), { dur: 0.4, y: 10 });
  tl.to(W0.meds[1], { color: K.gold }, T.word(7, "two") + 0.4, { dur: 0.3 });
  return [W0.layer];
}
