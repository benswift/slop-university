// The contraption of "While the Cheques Were Checked, Explained", as numbers:
// its geometry, and a seeded simulation of the balls that run through it,
// stepped once ahead of the render and looked up by t (scenes.js draws it).
//
// A ball is one per cent of a period's query-book entries. It rolls along the
// rail from the query book; a switch sends it to the bin for its own practice,
// or it rolls on to the bench outside the settlement room. While the room's
// gate is shut it waits there, and the notched wheel under the front seat (a
// clerk from another practice) takes whichever ball rests on it as a notch
// comes round. A ball that crosses the wheel at speed is taken only if a notch
// happens to be under it. What gets past the room goes to the other side of
// the same matter, to the lender or registry desk, or off the end, unresolved.
//
// The rules are physical and the same in both runs; the only change in the
// second is that the gate stays up. Which balls leave at the plain switches is
// a seeded shuffle with the paper's counts. How many the wheel takes is the
// simulation's outcome, so plan() is searched offline (seeds, the gate's
// timings) for the parameters that give the paper's 31 and 7, and scenes.js
// refuses to build if they ever give anything else.

export const R = 13; // a ball
export const V = 480; // rolling speed, px/s
export const ACC = 1600;
export const DT = 0.005;
export const TOL = 5.3; // degrees either side of top at which a notch takes a ball

export const XA = 236; // where a ball leaves the query book
export const X0 = 250;
export const BENCH0 = 780;
export const XW = 1180; // the wheel's top: the front seat of the bench
export const RW = 92;
export const RN = 78; // a carried ball's centre
export const YB = 284; // the bench's surface
export const YW = YB + RW;
export const ROOM1 = 1470;
export const XEND = 2470;
export const SW = { own: 520, other: 1580, desk: 2020 };
export const TONGUE = 36;
export const BINS = { own: 600, peer: 1180, other: 1660, desk: 2100, unres: 2540 };
export const BIN_TOP = 520;
export const BIN_BOT = 790;
export const BIN_HALF = 150;
export const PITCH = 27;

export const ySurf = (x) =>
  x <= BENCH0
    ? 268 + ((x - X0) * 16) / (BENCH0 - X0)
    : x <= ROOM1
      ? YB
      : YB + (x - ROOM1) * 0.03;
export const yBall = (x) => ySurf(x) - R;

// a seeded PRNG (mulberry32), as the engine's canvas.js has it
export function rng(seed = 1) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let z = a;
    z = Math.imul(z ^ (z >>> 15), z | 1);
    z ^= z + Math.imul(z ^ (z >>> 7), z | 61);
    return ((z ^ (z >>> 14)) >>> 0) / 4294967296;
  };
}
const shuffle = (a, r) => {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

// the integral of a rate given as [t, rate] knots, linear between them
export function phase(knots) {
  const cum = [0];
  for (let i = 1; i < knots.length; i++) {
    const [ta, ra] = knots[i - 1];
    const [tb, rb] = knots[i];
    cum.push(cum[i - 1] + ((ra + rb) / 2) * (tb - ta));
  }
  const f = (t) => {
    if (t <= knots[0][0]) return (t - knots[0][0]) * knots[0][1];
    const n = knots.length - 1;
    if (t >= knots[n][0]) return cum[n] + (t - knots[n][0]) * knots[n][1];
    let i = 1;
    while (knots[i][0] < t) i++;
    const [ta, ra] = knots[i - 1];
    const [tb, rb] = knots[i];
    const u = t - ta;
    const rt = ra + ((rb - ra) * u) / (tb - ta);
    return cum[i - 1] + ((ra + rt) / 2) * u;
  };
  f.inverse = (p, lo, hi) => {
    for (let k = 0; k < 60; k++) {
      const mid = (lo + hi) / 2;
      if (f(mid) < p) lo = mid;
      else hi = mid;
    }
    return (lo + hi) / 2;
  };
  return f;
}

// degrees from top of the notch nearest it (negative: still on its way up)
export const notchOffset = (turns) => {
  const d = (((turns * 90 + 45) % 90) + 90) % 90;
  return d - 45;
};

// ---- the paths a ball takes once it leaves the rail (its centre) ----
const side = (k) => (k === 0 ? -1 : 1); // compartment 0 is the room years, on the left
export const slot = (bin, comp, n) => ({
  x: BINS[bin] + side(comp) * (BIN_HALF / 2 + 1) + ((n % 5) - 2) * PITCH,
  y: BIN_BOT - 4 - R - Math.floor(n / 5) * PITCH,
});
const mouth = (bin, comp, s) => [
  [BINS[bin], BIN_TOP - 28],
  [BINS[bin] + side(comp) * (BIN_HALF / 2 + 1), BIN_TOP + 6],
  [s.x, BIN_TOP + 20],
  [s.x, s.y],
];
export function pathFor(dest, comp, s) {
  if (dest === "peer") return [[XW, YW + RN], ...mouth("peer", comp, s)];
  if (dest === "unres")
    return [
      [XEND, yBall(XEND)],
      [XEND + 34, yBall(XEND) + 10],
      [BINS.unres - 6, yBall(XEND) + 44],
      [BINS.unres, yBall(XEND) + 90],
      ...mouth("unres", comp, s),
    ];
  const xs = SW[dest];
  return [
    [xs, yBall(xs)],
    [xs + TONGUE - 4, yBall(xs) + 20],
    [xs + 62, yBall(xs) + 52],
    [BINS[dest], yBall(xs) + 104],
    ...mouth(dest, comp, s),
  ];
}
const lengths = (pts) => {
  const L = [0];
  for (let i = 1; i < pts.length; i++)
    L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return L;
};
const along = (pts, L, d) => {
  if (d <= 0) return pts[0];
  const n = pts.length - 1;
  if (d >= L[n]) return pts[n];
  let i = 1;
  while (L[i] < d) i++;
  const p = (d - L[i - 1]) / (L[i] - L[i - 1]);
  return [
    pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * p,
    pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * p,
  ];
};
const FALL = 2200; // px/s^2 along a chute
const VMAX = 1100;
const dist = (v0, tau) => {
  const tc = (VMAX - v0) / FALL;
  return tau <= tc ? v0 * tau + (FALL * tau * tau) / 2 : v0 * tc + (FALL * tc * tc) / 2 + VMAX * (tau - tc);
};
const timeFor = (v0, d) => {
  let lo = 0,
    hi = 5;
  for (let k = 0; k < 50; k++) {
    const mid = (lo + hi) / 2;
    if (dist(v0, mid) < d) lo = mid;
    else hi = mid;
  }
  return hi;
};

// ---- one run ----
// n balls released at `rel` (seconds), `own[i]` true for those the first
// switch takes; `pass` the destinations of the balls that get past the room,
// in the order they pass; `open` the intervals the gate is up; `turns(t)` the
// wheel's phase in notches; `comp` the compartment (0 or 1) they land in.
export function run({ rel, own, pass, open, turns, comp, tEnd }) {
  const n = rel.length;
  const balls = rel.map((t, i) => ({ i, rel: t, xs: [], dest: null, leave: null }));
  const isOpen = (t) => open.some(([a, b]) => t >= a && t < b);
  let rail = []; // on the rail, front first
  let next = 0;
  let passed = 0;
  const t0 = rel[0];
  for (let k = 0; ; k++) {
    const t = t0 + k * DT;
    if (t > tEnd) break;
    while (next < n && rel[next] <= t) {
      const b = balls[next++];
      b.x = XA;
      b.v = V;
      b.k0 = k;
      rail.push(b);
    }
    if (next === n && rail.length === 0) break;
    const up = isOpen(t);
    const gone = [];
    let ahead = null;
    for (const b of rail) {
      let limit = Infinity;
      if (ahead) limit = ahead.x - (2 * R + 1);
      if (!up && b.x <= XW) limit = Math.min(limit, XW);
      const v = Math.min(V, b.v + ACC * DT);
      let nx = b.x + v * DT;
      if (nx > limit) nx = Math.max(b.x, limit);
      const was = b.x;
      b.v = (nx - was) / DT;
      b.x = nx;
      let out = null;
      if (own[b.i] && was < SW.own && nx >= SW.own) out = "own";
      else if (!b.through && nx >= XW - 1e-6) {
        const d = notchOffset(turns(t));
        if (Math.abs(d) <= TOL) {
          out = "peer";
          b.offset = d;
        } else if (nx > XW + 1e-6) {
          b.through = true;
          b.to = pass[passed++];
          b.passAt = t;
        }
      } else if (b.through && b.to !== "unres" && was < SW[b.to] && nx >= SW[b.to]) out = b.to;
      else if (b.through && nx >= XEND) out = "unres";
      b.xs.push(nx);
      if (out) {
        b.dest = out;
        b.leave = t;
        gone.push(b);
      } else ahead = b;
    }
    if (gone.length) rail = rail.filter((b) => !gone.includes(b));
  }
  // the wheel carries a ball it took round to the bottom, then lets it fall
  for (const b of balls) {
    if (b.dest === "peer") {
      const p = turns(b.leave) + (180 - b.offset) / 90;
      b.drop = turns.inverse(p, b.leave, b.leave + 60);
      b.t0 = turns(b.leave);
    }
  }
  // slots in the order the balls reach their bin
  const counts = { own: 0, peer: 0, other: 0, desk: 0, unres: 0 };
  const done = balls.filter((b) => b.dest);
  for (const b of done) b.go = b.dest === "peer" ? b.drop : b.leave;
  for (const b of [...done].sort((p, q) => p.go - q.go)) {
    b.slot = slot(b.dest, comp, counts[b.dest]++);
    b.path = pathFor(b.dest, comp, b.slot);
    b.len = lengths(b.path);
    b.v0 = b.dest === "peer" ? 140 : V;
    b.land = b.go + timeFor(b.v0, b.len.at(-1));
  }
  const landings = {};
  for (const k of Object.keys(counts)) landings[k] = done.filter((b) => b.dest === k).map((b) => b.land).sort((p, q) => p - q);
  return { balls, counts, landings, unfinished: balls.length - done.length, passed };
}

// where ball b is at t: [x, y], or null before it leaves the query book
export function where(b, t, turns) {
  if (t < b.rel) return null;
  if (b.leave == null || t < b.leave) {
    const f = (t - b.rel) / DT;
    const k = Math.min(b.xs.length - 1, Math.floor(f));
    const x0 = k <= 0 ? (b.xs[0] ?? XA) : b.xs[k - 1];
    const x1 = b.xs[Math.max(0, k)] ?? x0;
    const x = k <= 0 ? x1 : x0 + (x1 - x0) * (f - Math.floor(f));
    return [x, yBall(x)];
  }
  if (b.dest === "peer" && t < b.drop) {
    const a = ((-90 + b.offset + (turns(t) - b.t0) * 90) * Math.PI) / 180;
    const px = XW + RN * Math.cos(a);
    const py = YW + RN * Math.sin(a);
    const p = Math.min(1, (t - b.leave) / 0.12);
    return [XW + (px - XW) * p, yBall(XW) + (py - yBall(XW)) * p];
  }
  return along(b.path, b.len, dist(b.v0, t - b.go));
}

const count = (n, k, r, keep = []) => {
  // n flags, exactly k true, never at an index in `keep`
  const a = shuffle(
    Array.from({ length: n - keep.length }, (_, i) => i < k),
    r,
  );
  for (const i of [...keep].sort((p, q) => p - q)) a.splice(i, 0, false);
  return a;
};
const dests = (o, d, u, r) =>
  shuffle([...Array(o).fill("other"), ...Array(d).fill("desk"), ...Array(u).fill("unres")], r);

// The paper's Figure 1, per cent of queries by source of resolution
export const FIG = {
  room: { own: 38, peer: 31, other: 9, desk: 14, unres: 8 },
  electronic: { own: 41, peer: 7, other: 22, desk: 19, unres: 11 },
};

// ---- both runs, timed to the voice ----
// T is the engine's timing (word(line, w, nth), start(line), end(line)); P the
// searched parameters.
export function plan(T, P) {
  const tQ = T.word(2, "question") - 0.1; // the followed ball leaves the query book
  const lead = P.lead;
  const start1 = tQ - lead / P.feed1;
  const rel1 = Array.from({ length: 100 }, (_, i) => start1 + i / P.feed1);
  const turns = phase([
    [start1 - 3.0, 0],
    [start1 - 1.5, P.wheel],
    [T.word(7, "median") - 2.2, P.wheel],
    [T.word(7, "median") - 0.6, 0],
  ]);
  const tWhy = T.start(3);
  const tBoth = T.word(3, "both");
  const online = T.word(5, "online");
  const g1 = T.word(1, "Much") + P.g1;
  const open1 = [
    [g1, g1 + 0.8],
    [tWhy + 0.75, tWhy + 1.55],
    [tBoth + 0.18, tBoth + 1.08],
    [tBoth + 1.08 + P.g4, T.start(5) - 0.7],
  ];
  const r1 = rng(P.seed1);
  const one = run({
    rel: rel1,
    own: count(100, FIG.room.own, r1, [0, lead]),
    pass: dests(FIG.room.other, FIG.room.desk, FIG.room.unres, r1),
    open: open1,
    turns,
    comp: 0,
    tEnd: online,
  });
  const start2 = T.word(5, "settlement") + 0.05;
  const rel2 = [];
  const feed2 = phase([
    [start2, P.feed1],
    [start2 + 1.2, P.feed1],
    [start2 + 2.0, P.feed2],
  ]);
  for (let i = 0; i < 100; i++) rel2.push(feed2.inverse(i + 0.2, start2, start2 + 60));
  const r2 = rng(P.seed2);
  const two = run({
    rel: rel2,
    own: count(100, FIG.electronic.own, r2),
    pass: dests(FIG.electronic.other, FIG.electronic.desk, FIG.electronic.unres, r2),
    open: [[online, 1e9]],
    turns,
    comp: 1,
    tEnd: T.end(8),
  });
  return { one, two, turns, open1, online, start1, start2, rel1, rel2, lead: one.balls[lead], feed2 };
}

export const ok = (pl) =>
  ["own", "peer", "other", "desk", "unres"].every(
    (k) => pl.one.counts[k] === FIG.room[k] && pl.two.counts[k] === FIG.electronic[k],
  ) &&
  pl.one.unfinished === 0 &&
  pl.two.unfinished === 0 &&
  pl.lead.dest === "peer";
