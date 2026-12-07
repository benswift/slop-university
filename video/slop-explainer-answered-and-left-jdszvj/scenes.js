// The drawn scenes of "Answered and Left Standing, Explained" (spec.json names
// them). They are one map, drawn on one canvas that every scene shares: the
// 31 floors of the poster (slop-poster-does-a-locked-jb9x2i) as flat top-down
// plates, and a camera that moves over them from scene to scene. The floor
// plan, the desks, which desk raised which ticket and the estate's other
// floors are schematic, from seeded noise; the counts of floors and tickets,
// the split between the arms and every percentage on screen are the poster's.

import * as M from "./kit/motion/motion.js";
import * as C from "./kit/motion/canvas.js";
import { figure } from "./kit/beats.js";

// ------------------------------------------------------------------ the plan
// one floor plate, in plate units: walls, a service core with two lifts and a
// stair, eighteen clusters of six desks, the thermostat on the core's east wall
const PW = 400;
const PH = 240;
const PX = PW + 44; // lattice pitch
const PY = PH + 60;
const CORE = { x: 165, y: 85, w: 70, h: 70 };
const DOOR = { x: 200, y: 160 };
const TH = { x: 247, y: 120, r: 12 };
const COVER = 19; // half side of the cover
const BASE_A = -2.25; // the needle's set-point, radians from +x
const TURN = 1.0; // how far an adjustment turns it
const GAP = 180; // between the covered and the bare blocks
const BARE_X = 4 * PX - 44 + GAP;

const DESKS = (() => {
  const cl = [];
  for (const x of [20, 90, 272, 332]) for (const y of [24, 80, 136, 192]) cl.push([x, y]);
  cl.push([171, 24], [171, 192]);
  const out = [];
  for (const [x, y] of cl)
    for (let r = 0; r < 2; r++)
      for (let c = 0; c < 3; c++) out.push({ x: x + c * 20, y: y + r * 14, w: 18, h: 12 });
  return out;
})();
const deskC = (d) => ({ x: d.x + d.w / 2, y: d.y + d.h / 2 });

// the poster's arms: 16 covered floors with 1,204 tickets, 15 bare with 1,131;
// 97% of the covered floors' tickets and 24% of the bare floors' closed with
// the set-point unchanged
const ARMS = {
  covered: { floors: 16, tickets: 1204, unchanged: 0.97 },
  bare: { floors: 15, tickets: 1131, unchanged: 0.24 },
};

const tok = (S, name) => getComputedStyle(S.root).getPropertyValue(name).trim();

// split `total` into n seeded parts near total/n that sum exactly
function shares(total, n, seed) {
  const r = C.rng(seed);
  const raw = Array.from({ length: n }, () => 0.85 + 0.3 * r());
  const sum = raw.reduce((a, b) => a + b, 0);
  const out = raw.map((x) => Math.floor((x / sum) * total));
  let left = total - out.reduce((a, b) => a + b, 0);
  for (let i = 0; left > 0; i = (i + 1) % n, left--) out[i]++;
  return out;
}

function shuffle(xs, seed) {
  const r = C.rng(seed);
  const a = xs.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ------------------------------------------------------------- the one map
let MAP = null;

function ensureMap(ctx) {
  if (MAP) return MAP;
  const { tl, S, T, A, W, H, scene } = ctx;
  const K = {
    ink: tok(S, "--video-text"),
    gold: tok(S, "--video-accent"),
    rule: tok(S, "--rule"),
    muted: tok(S, "--muted"),
    hair: tok(S, "--hairline"),
    ground: tok(S, "--video-ground"),
  };
  const lineOf = (name) => A.spec.beats.find((b) => b.name === name).line;
  const L = {
    floor: lineOf("floor"),
    floors: lineOf("floors"),
    ticket: lineOf("ticket"),
    split: lineOf("split"),
    standing: lineOf("standing"),
    estate: lineOf("estate"),
    volume: lineOf("volume"),
  };
  const w = (l, word, n) => T.word(L[l], word, n);

  // ---- events, all in seconds
  const E = {
    floorIn: w("floor", "Facilities") - 0.25,
    slip0: w("floor", "Facilities") + 0.45,
    thermo: w("floor", "thermostat"),
    cover0: w("floor", "locked") + 0.1,
    reveal: w("floors", "thirty-one") + 0.2,
    covers: w("floors", "Sixteen") + 0.05,
    bare: w("floors", "Fifteen") + 0.05,
    sort: T.end(L.floors) - 0.35,
    pair: T.start(L.ticket) - 0.15,
    tslip: w("ticket", "ticket's"),
    walk: w("ticket", "closure") + 0.3,
    turn: w("ticket", "not") - 0.1,
    split: T.start(L.split) - 0.2,
    bloom: w("split", "Two") + 0.1,
    resBare: w("split", "bare") + 0.1,
    resCov: w("split", "covered") + 0.05,
    push: w("split", "first") - 1.15,
    standIn: T.start(L.standing) - 0.25,
    vol: T.start(L.volume) - 0.2,
    volOut: w("volume", "cover") - 0.2,
    answered: w("standing", "answered"),
    pull: T.start(L.estate) - 0.15,
    every: w("estate", "every"),
    any: w("estate", "Any"),
    fitting: w("estate", "fitting"),
  };
  E.sortEnd = E.sort + 1.1;
  E.marksOff = E.volOut - 0.75; // gone with the volume scene

  // ---- the floors
  const plates = [];
  for (let i = 0; i < 31; i++) {
    const col = i % 8;
    const row = Math.floor(i / 8);
    plates.push({
      i,
      grid: { x: col * PX, y: row * PY },
      covered: (col + row) % 2 === 1,
      study: true,
    });
  }
  let nc = 0;
  let nb = 0;
  for (const p of plates) {
    const k = p.covered ? nc++ : nb++;
    const bx = p.covered ? 0 : BARE_X;
    p.slot = k;
    p.group = { x: bx + (k % 4) * PX, y: Math.floor(k / 4) * PY };
    p.sortAt = E.sort + 0.35 * M.hash(p.i + 11);
  }
  const cased = plates.find((p) => p.covered && p.slot === 7); // the case floor
  const partner = plates.find((p) => !p.covered && p.slot === 4);
  const covered = plates.filter((p) => p.covered);
  const bare = plates.filter((p) => !p.covered);
  plates.forEach((p) => {
    p.reveal = p === cased ? E.floorIn : E.reveal + 1.3 * M.hash(p.i + 5);
    if (p === cased) p.coverAt = E.cover0;
    else if (p.covered) p.coverAt = E.covers + 1.0 * M.hash(p.i + 23);
    else p.pulseAt = E.bare + 0.7 * M.hash(p.i + 29);
  });

  // ---- the estate: more floors on the same lattice, around the study's two blocks
  const estate = [];
  for (let j = -5; j <= 8; j++)
    for (let k = -7; k <= 15; k++) {
      const x = k * PX;
      const y = j * PY;
      if (j >= 0 && j <= 3 && x > -PX + 1 && x < BARE_X + 4 * PX) continue;
      estate.push({ i: 100 + estate.length, group: { x, y }, grid: { x, y }, estate: true });
    }
  const centre = { x: (BARE_X + 4 * PX - 44) / 2, y: (4 * PY - 60) / 2 };
  const far = Math.hypot(9 * PX, 6 * PY);
  for (const p of estate) {
    const d = Math.hypot(p.group.x + PW / 2 - centre.x, p.group.y + PH / 2 - centre.y);
    p.reveal = E.pull + 0.9 + 0.8 * M.hash(p.i);
    p.coverAt = E.every + 0.15 + 2.0 * Math.min(1, d / far);
  }
  for (const p of bare) {
    const d = Math.hypot(p.group.x + PW / 2 - centre.x, p.group.y + PH / 2 - centre.y);
    p.coverAt = E.every + 0.15 + 2.0 * Math.min(1, d / far);
  }
  const all = [...plates, ...estate];

  // ---- the study's 2,335 tickets, one per desk that raised one
  const marks = [];
  for (const [arm, group, seed] of [
    ["covered", covered, 3],
    ["bare", bare, 4],
  ]) {
    const A0 = ARMS[arm];
    const n = shares(A0.tickets, group.length, seed);
    const armMarks = [];
    group.forEach((p, g) => {
      const desks = shuffle(
        DESKS.map((_, d) => d),
        seed * 100 + g,
      ).slice(0, n[g]);
      desks.forEach((d) => armMarks.push({ p, d: deskC(DESKS[d]) }));
    });
    const golds = Math.round(A0.unchanged * A0.tickets);
    shuffle(
      armMarks.map((_, i) => i),
      seed * 7,
    )
      .slice(0, golds)
      .forEach((i) => (armMarks[i].gold = true));
    const r0 = arm === "covered" ? E.resCov : E.resBare;
    const rd = arm === "covered" ? 1.6 : 2.3;
    armMarks.forEach((m, i) => {
      const h = M.hash(marks.length + i + 7);
      m.tb = E.bloom + 2.5 * (1 - Math.sqrt(1 - h));
      m.tr = r0 + rd * M.hash(marks.length + i + 99991);
    });
    marks.push(...armMarks);
  }
  const blooms = marks.map((m) => m.tb).sort((a, b) => a - b);
  const bloomed = (t) => {
    let lo = 0;
    let hi = blooms.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (blooms[mid] <= t) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  };

  // ---- this term's tickets across the estate, closed on the day of fitting
  const terms = [];
  for (const p of all) {
    shuffle(
      DESKS.map((_, d) => d),
      p.i + 500,
    )
      .slice(0, 10)
      .forEach((d, k) => {
        const h = M.hash(p.i * 7 + k);
        terms.push({ p, d: deskC(DESKS[d]), tb: E.any + 0.1 + 0.9 * h, tr: E.fitting + 0.3 * h });
      });
  }

  // ---- the shots: a world rectangle into a screen rectangle
  const frame = (r, s) => {
    const z = Math.min(s.w / r.w, s.h / r.h);
    return {
      s: z,
      cx: r.x + r.w / 2 - (s.x + s.w / 2 - W / 2) / z,
      cy: r.y + r.h / 2 - (s.y + s.h / 2 - H / 2) / z,
    };
  };
  const cg = cased.grid;
  const cp = cased.group;
  const F = {
    floor: frame({ x: cg.x, y: cg.y, w: PW, h: PH }, { x: 80, y: 40, w: 1280, h: 800 }),
    grid: frame({ x: 0, y: 0, w: 8 * PX - 44, h: 4 * PY - 60 }, { x: 80, y: 125, w: 1760, h: 572 }),
    pair: frame(
      { x: cp.x, y: cp.y, w: BARE_X - cp.x + PW, h: PH },
      { x: 110, y: 190, w: 1700, h: 390 },
    ),
    groups: frame(
      { x: 0, y: 0, w: BARE_X + 4 * PX - 44, h: 4 * PY - 60 },
      { x: 80, y: 135, w: 1760, h: 533 },
    ),
    push: frame({ x: cp.x, y: cp.y, w: PW, h: PH }, { x: 720, y: 70, w: 1120, h: 650 }),
    thermo: { cx: cp.x + 262, cy: cp.y + 116, s: 4.7 },
    estate: { cx: centre.x, cy: centre.y + 40, s: 0.3 },
  };
  const moves = [
    { t: E.reveal - 0.2, dur: 1.8, to: F.grid },
    { t: E.pair, dur: 0.9, to: F.pair },
    { t: E.split, dur: 1.0, to: F.groups },
    { t: E.push, dur: 1.2, to: F.push },
    { t: E.vol, dur: 1.0, to: F.groups },
    { t: E.volOut, dur: 0.05, to: F.push },
    { t: E.standIn + 0.15, dur: 1.0, to: F.thermo },
    { t: E.pull, dur: 2.2, to: F.estate },
  ];
  const mix = (a, b, p) => {
    const s = Math.exp(M.lerp(Math.log(a.s), Math.log(b.s), p));
    const q = Math.abs(b.s - a.s) > 1e-6 ? (1 / s - 1 / a.s) / (1 / b.s - 1 / a.s) : p;
    return { s, cx: M.lerp(a.cx, b.cx, q), cy: M.lerp(a.cy, b.cy, q) };
  };
  const io = M.ease("in-out-cubic");
  const cam = (t) => {
    let c = F.floor;
    for (const m of moves) {
      if (t >= m.t + m.dur) c = m.to;
      else if (t > m.t) return mix(c, m.to, io((t - m.t) / m.dur));
      else break;
    }
    return c;
  };
  // where a world point sits on screen under a shot (for the DOM labels)
  const at = (shot, x, y) => ({
    x: W / 2 + (x - shot.cx) * shot.s,
    y: H / 2 + (y - shot.cy) * shot.s,
  });

  const oc = M.ease("out-cubic");
  const ph = (t, t0, d, e = "out-cubic") => C.phase(t, t0, d, e);
  const posOf = (p, t) => {
    if (!p.study) return p.group;
    const q = io(M.clamp((t - p.sortAt) / 0.75, 0, 1));
    return { x: M.lerp(p.grid.x, p.group.x, q), y: M.lerp(p.grid.y, p.group.y, q) };
  };
  // how present a floor is: its reveal, then the dimming that leads the eye
  const presence = (p, t) => {
    let a = ph(t, p.reveal, 0.5);
    if (p.study) {
      const pairDim = p !== cased && p !== partner;
      if (pairDim) a *= 1 - 0.88 * ph(t, E.pair + 0.1, 0.6) * (1 - ph(t, E.split + 0.1, 0.6));
      if (p !== cased) {
        const dimA = ph(t, E.push + 0.1, 0.8) * (1 - ph(t, E.vol, 0.6));
        const dimB = ph(t, E.volOut, 0.05) * (1 - ph(t, E.pull + 0.6, 1.0));
        a *= 1 - 0.85 * Math.max(dimA, dimB);
      }
    }
    return a;
  };
  // after the first, three more tickets on each of the pair: the covered dial
  // stays where it was, the bare one is turned for each
  const more = [0, 1, 2].map((k) => ({
    at: w("ticket", "rule") - 0.9 + k * 0.9,
    c: deskC(DESKS[[44, 100, 3][k]]),
    b: deskC(DESKS[[70, 26, 95][k]]),
  }));
  const needle = (p, t) => {
    if (p !== partner) return BASE_A;
    let a = BASE_A + TURN * ph(t, E.turn, 0.5, "in-out-cubic");
    more.forEach((m, k) => (a += (k % 2 ? 0.45 : -0.45) * ph(t, m.at + 0.6, 0.35, "in-out-cubic")));
    return a;
  };

  // ---- the floor's own drawing
  function plate(ctx, p, t, c) {
    const a = presence(p, t);
    if (a <= 0.003) return;
    const pos = posOf(p, t);
    const s = c.s;
    const ox = W / 2 + (pos.x - c.cx) * s;
    const oy = H / 2 + (pos.y - c.cy) * s;
    if (ox > W + 20 || oy > H + 20 || ox + PW * s < -20 || oy + PH * s < -20) return;
    const X = (u) => ox + u * s;
    const Y = (v) => oy + v * s;
    const lw = M.clamp(1.15 * s, 0.9, 4.2);
    const dl = M.clamp(0.55 * s, 0.6, 2.2);
    ctx.globalAlpha = a;
    // desks: faded under the tickets, and dropped at the estate's distance
    const lod = M.clamp((s - 0.3) / 0.15, 0, 1);
    const under = 1 - 0.6 * ph(t, E.bloom, 1.0) * (1 - ph(t, E.marksOff, 0.4));
    ctx.strokeStyle = K.muted;
    ctx.lineWidth = dl;
    ctx.globalAlpha = a * lod * under;
    const stagger = p === cased && t < E.floorIn + 1.6;
    if (stagger) {
      DESKS.forEach((d, n) => {
        const q = ph(t, E.floorIn + 0.25 + 0.9 * M.hash(n + 3), 0.3);
        if (q <= 0) return;
        ctx.globalAlpha = a * q;
        ctx.strokeRect(X(d.x), Y(d.y), d.w * s, d.h * s);
      });
      ctx.globalAlpha = a;
    } else if (lod > 0) {
      ctx.beginPath();
      for (const d of DESKS) ctx.rect(X(d.x), Y(d.y), d.w * s, d.h * s);
      ctx.stroke();
    }
    ctx.globalAlpha = a;
    // core: the walls, two lifts, a stair
    ctx.strokeStyle = K.rule;
    ctx.lineWidth = dl * 1.3;
    ctx.strokeRect(X(CORE.x), Y(CORE.y), CORE.w * s, CORE.h * s);
    if (s > 0.6) {
      ctx.beginPath();
      for (const lx of [172, 204]) {
        ctx.rect(X(lx), Y(92), 24 * s, 24 * s);
        ctx.moveTo(X(lx), Y(92));
        ctx.lineTo(X(lx + 24), Y(116));
        ctx.moveTo(X(lx + 24), Y(92));
        ctx.lineTo(X(lx), Y(116));
      }
      for (let k = 0; k < 6; k++) {
        ctx.moveTo(X(172 + k * 11.2), Y(124));
        ctx.lineTo(X(172 + k * 11.2), Y(148));
      }
      ctx.strokeStyle = K.muted;
      ctx.lineWidth = dl;
      ctx.stroke();
    }
    // walls, with the core's doorway
    ctx.strokeStyle = K.rule;
    ctx.lineWidth = lw;
    ctx.strokeRect(X(0), Y(0), PW * s, PH * s);
    // the thermostat: a dial and its set-point needle
    const tx = X(TH.x);
    const ty = Y(TH.y);
    const tr = TH.r * s;
    ctx.lineWidth = M.clamp(0.9 * s, 0.8, 4);
    ctx.strokeStyle = K.ink;
    ctx.fillStyle = K.ground;
    ctx.beginPath();
    ctx.arc(tx, ty, Math.max(tr, 1.6), 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (s > 0.35) {
      const na = needle(p, t);
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(tx + Math.cos(na) * tr * 0.78, ty + Math.sin(na) * tr * 0.78);
      if (s > 1.2)
        for (let k = 0; k <= 6; k++) {
          const ka = -Math.PI * 0.95 + (k * Math.PI * 0.9) / 6;
          ctx.moveTo(tx + Math.cos(ka) * tr * 1.25, ty + Math.sin(ka) * tr * 1.25);
          ctx.lineTo(tx + Math.cos(ka) * tr * 1.5, ty + Math.sin(ka) * tr * 1.5);
        }
      ctx.stroke();
    }
    // the floor's thermostat noticed (the opening's "thermostat")
    if (p === cased) {
      const q = ph(t, E.thermo, 0.9, "out-quad");
      if (q > 0 && q < 1) {
        ctx.globalAlpha = a * (1 - q);
        ctx.strokeStyle = K.ink;
        ctx.lineWidth = M.clamp(0.7 * s, 0.8, 3);
        ctx.beginPath();
        ctx.arc(tx, ty, tr * (1.4 + 1.8 * q), 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = a;
      }
    }
    // a bare floor's thermostat, counted
    if (p.pulseAt != null) {
      const q = ph(t, p.pulseAt, 0.7, "out-quad");
      if (q > 0) {
        ctx.strokeStyle = K.ink;
        ctx.lineWidth = M.clamp(0.9 * s, 1, 3);
        if (q < 1) {
          ctx.globalAlpha = a * (1 - q);
          ctx.beginPath();
          ctx.arc(tx, ty, Math.max(tr, 5) * (1.5 + 3 * q), 0, Math.PI * 2);
          ctx.stroke();
        }
        // until it gets a cover of its own, a bare thermostat keeps an ink ring
        const keep = p.coverAt != null ? 1 - ph(t, p.coverAt, 0.3) : 1;
        ctx.globalAlpha = a * q * keep;
        ctx.beginPath();
        ctx.arc(tx, ty, Math.max(tr * 1.6, 7), 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = a;
      }
    }
    // the keyed cover, dropped on
    if (p.coverAt != null && t >= p.coverAt) {
      const q = ph(t, p.coverAt, 0.4);
      const h = COVER * (1.6 - 0.6 * q) * s;
      const hh = Math.max(h, 8 * (1.6 - 0.6 * q));
      ctx.globalAlpha = a * q * (s < 0.55 ? 0.55 : 0.22);
      ctx.fillStyle = K.gold;
      ctx.fillRect(tx - hh, ty - hh, 2 * hh, 2 * hh);
      ctx.globalAlpha = a * q;
      ctx.strokeStyle = K.gold;
      ctx.lineWidth = M.clamp(1.3 * s, 2.2, 5.5);
      ctx.beginPath();
      ctx.roundRect(tx - hh, ty - hh, 2 * hh, 2 * hh, Math.min(hh * 0.25, 3 * s));
      ctx.stroke();
      if (s > 0.8) {
        ctx.fillStyle = K.gold;
        ctx.beginPath();
        ctx.arc(tx, ty + hh * 0.72, Math.max(1.2, 1.4 * s), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = a;
    }
    return { ox, oy, s };
  }

  // a paper slip: the ticket, a cream card with three lines of type
  function slip(ctx, x, y, s, alpha, tick = 0) {
    const w = 16 * s;
    const h = 21 * s;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = K.ground;
    ctx.strokeStyle = K.ink;
    ctx.lineWidth = M.clamp(0.55 * s, 1, 3);
    ctx.fillRect(x - w / 2, y - h / 2, w, h);
    ctx.strokeRect(x - w / 2, y - h / 2, w, h);
    ctx.strokeStyle = K.muted;
    ctx.lineWidth = M.clamp(0.4 * s, 0.7, 2);
    ctx.beginPath();
    for (let k = 0; k < 3; k++) {
      const ly = y - h / 2 + (4.5 + k * 3.4) * s;
      ctx.moveTo(x - w / 2 + 3 * s, ly);
      ctx.lineTo(x + w / 2 - (k === 2 ? 7 : 3) * s, ly);
    }
    ctx.stroke();
    if (tick > 0) {
      ctx.globalAlpha = alpha * tick;
      ctx.strokeStyle = K.gold;
      ctx.lineWidth = M.clamp(1.3 * s, 1.5, 6);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(x - 4.2 * s, y + 5 * s);
      ctx.lineTo(x - 1.2 * s, y + 8 * s);
      ctx.lineTo(x + 4.8 * s, y + 1.2 * s);
      ctx.stroke();
      ctx.lineCap = "butt";
    }
    ctx.globalAlpha = 1;
  }

  // a ticket's run from its desk to the core (to Facilities), as a slip
  function run(ctx, p, t, c, desk, t0, dur) {
    const a = presence(p, t);
    const q = ph(t, t0, dur, "in-out-cubic");
    const vis = ph(t, t0 - 0.3, 0.3) * (1 - ph(t, t0 + dur, 0.25));
    if (vis <= 0) return;
    const pos = posOf(p, t);
    const x = M.lerp(desk.x, DOOR.x, q);
    const y = M.lerp(desk.y, DOOR.y, q);
    // the route draws on behind it
    const X = (u) => W / 2 + (pos.x + u - c.cx) * c.s;
    const Y = (v) => H / 2 + (pos.y + v - c.cy) * c.s;
    ctx.globalAlpha = a * vis * 0.9;
    ctx.strokeStyle = K.ink;
    ctx.lineWidth = M.clamp(0.5 * c.s, 1, 2.4);
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(X(desk.x), Y(desk.y));
    ctx.lineTo(X(x), Y(y));
    ctx.stroke();
    ctx.setLineDash([]);
    slip(ctx, X(x), Y(y), c.s * 0.9, a * vis);
  }

  // Facilities, walking from the core to the thermostat
  function walker(ctx, p, t, c) {
    const a = presence(p, t);
    const q = ph(t, E.walk, 0.8, "in-out-quad");
    const vis = ph(t, E.walk - 0.1, 0.25) * (1 - ph(t, E.split - 0.6, 0.4));
    if (vis <= 0) return;
    const pts = [DOOR, { x: 250, y: 162 }, { x: 250, y: TH.y + COVER + 6 }];
    const seg = q < 0.55 ? 0 : 1;
    const qq = seg === 0 ? q / 0.55 : (q - 0.55) / 0.45;
    const u = M.lerp(pts[seg].x, pts[seg + 1].x, qq);
    const v = M.lerp(pts[seg].y, pts[seg + 1].y, qq);
    const pos = posOf(p, t);
    ctx.globalAlpha = a * vis;
    ctx.fillStyle = K.ink;
    ctx.beginPath();
    ctx.arc(
      W / 2 + (pos.x + u - c.cx) * c.s,
      H / 2 + (pos.y + v - c.cy) * c.s,
      M.clamp(5 * c.s, 3, 14),
      0,
      Math.PI * 2,
    );
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  const markR = (s) => M.clamp(5.5 * s ** 0.8, 3.4, 15);
  function dots(ctx, list, t, c, fade, rmin = 0) {
    const r = Math.max(rmin, markR(c.s));
    const lw = Math.max(1, r * 0.34);
    // batched by state: rings, ink fills, gold fills
    const ring = [];
    const inkF = [];
    const goldF = [];
    for (const m of list) {
      if (t < m.tb) continue;
      const a = presence(m.p, t) * fade;
      if (a <= 0.01) continue;
      const pos = posOf(m.p, t);
      const x = W / 2 + (pos.x + m.d.x - c.cx) * c.s;
      const y = H / 2 + (pos.y + m.d.y - c.cy) * c.s;
      if (x < -20 || x > W + 20 || y < -20 || y > H + 20) continue;
      const grow = oc(M.clamp((t - m.tb) / 0.25, 0, 1));
      const done = t >= m.tr ? oc(M.clamp((t - m.tr) / 0.25, 0, 1)) : 0;
      const item = { x, y, r: r * (0.4 + 0.6 * grow), a };
      if (done < 1) ring.push({ ...item, a: a * (1 - done) });
      if (done > 0) (m.gold || m.allGold ? goldF : inkF).push({ ...item, a: a * done });
    }
    const pass = (items, fn) => {
      // group by alpha bucket so a batch is one path
      const buckets = new Map();
      for (const it of items) {
        const k = Math.round(it.a * 20);
        if (!buckets.has(k)) buckets.set(k, []);
        buckets.get(k).push(it);
      }
      for (const [k, its] of buckets) {
        ctx.globalAlpha = k / 20;
        ctx.beginPath();
        for (const it of its) {
          ctx.moveTo(it.x + it.r, it.y);
          ctx.arc(it.x, it.y, it.r, 0, Math.PI * 2);
        }
        fn();
      }
    };
    ctx.lineWidth = lw;
    ctx.strokeStyle = K.ink;
    pass(ring, () => ctx.stroke());
    ctx.fillStyle = K.ink;
    pass(inkF, () => ctx.fill());
    ctx.fillStyle = K.gold;
    pass(goldF, () => ctx.fill());
    ctx.globalAlpha = 1;
  }
  terms.forEach((m) => (m.allGold = true));

  // the floor's first ticket, the pair's tickets, the standing slips
  const firstDesk = deskC(DESKS[29]);
  const pairDesk = { c: deskC(DESKS[78]), b: deskC(DESKS[11]) };
  const pinned = [0, 1, 2, 3, 4].map((k) => ({
    from: deskC(DESKS[[66, 58, 84, 61, 90][k]]),
    to: { x: 279 + k * 21, y: 121 },
    at: E.standIn + 1.05 + k * ((E.answered - E.standIn - 1.9) / 4),
  }));

  const cv = C.canvas(
    tl,
    scene,
    (ctx, t) => {
      const c = cam(t);
      ctx.lineJoin = "miter";
      for (const p of all) if (p.study || t > E.pull) plate(ctx, p, t, c);
      // the opening's ticket, off to Facilities
      if (t < E.reveal) run(ctx, cased, t, c, firstDesk, E.slip0 + 0.35, 0.8);
      // the pair: one ticket each, Facilities at each thermostat
      if (t > E.pair && t < E.split + 0.5) {
        run(ctx, cased, t, c, pairDesk.c, E.tslip, 0.7);
        run(ctx, partner, t, c, pairDesk.b, E.tslip + 0.1, 0.7);
        walker(ctx, cased, t, c);
        walker(ctx, partner, t, c);
        const fade = 1 - ph(t, E.split + 0.1, 0.4);
        const r = markR(c.s);
        for (const m of more) {
          run(ctx, cased, t, c, m.c, m.at, 0.55);
          run(ctx, partner, t, c, m.b, m.at + 0.05, 0.55);
          for (const [p, d, col] of [
            [cased, m.c, K.gold],
            [partner, m.b, K.ink],
          ]) {
            const q = ph(t, m.at + 0.7, 0.3);
            if (q <= 0) continue;
            const pos = posOf(p, t);
            ctx.globalAlpha = q * fade * presence(p, t);
            ctx.fillStyle = col;
            ctx.beginPath();
            ctx.arc(W / 2 + (pos.x + d.x - c.cx) * c.s, H / 2 + (pos.y + d.y - c.cy) * c.s, r, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.globalAlpha = 1;
      }
      // the 2,335
      if (t > E.bloom && t < E.marksOff + 0.5) dots(ctx, marks, t, c, 1 - ph(t, E.marksOff, 0.3));
      // answered and left standing
      if (t > E.standIn && t < E.pull + 1.2) {
        const pos = cased.group;
        const fade = 1 - ph(t, E.pull + 0.2, 0.6);
        for (const [k, sl] of pinned.entries()) {
          const q = ph(t, sl.at, 0.65, "in-out-cubic");
          if (t < sl.at - 0.2) continue;
          const u = M.lerp(sl.from.x, sl.to.x, q);
          const v = M.lerp(sl.from.y, sl.to.y, q);
          const tick = ph(t, E.answered + 0.12 * k, 0.3);
          slip(
            ctx,
            W / 2 + (pos.x + u - c.cx) * c.s,
            H / 2 + (pos.y + v - c.cy) * c.s,
            c.s,
            ph(t, sl.at - 0.2, 0.2) * fade,
            tick,
          );
        }
      }
      // this term's tickets, estate-wide, closed on the day of fitting
      if (t > E.any) dots(ctx, terms, t, c, 1, 4.2);
      ctx.globalAlpha = 1;
    },
    { x: 0, y: 0, w: W, h: H },
  );
  M.set(cv.el, { opacity: 0 });

  MAP = { cv, E, F, at, cased, partner, plates, bloomed, K };
  return MAP;
}

// the map shows across a run of scene beats, and hides for the standard beats
function mapWindow(ctx) {
  const { b, t0, t1, tl, A } = ctx;
  const map = ensureMap(ctx);
  const beats = A.spec.beats;
  const k = beats.indexOf(b);
  if (beats[k - 1]?.type !== "scene") tl.to(map.cv.el, { opacity: 1 }, t0, { dur: 0.45 });
  if (beats[k + 1]?.type !== "scene") tl.to(map.cv.el, { opacity: 0 }, t1, { dur: 0.4 });
  return map;
}

// ------------------------------------------------------------------ DOM type
function label(
  parent,
  s,
  {
    x = 0,
    y = 0,
    size = 36,
    weight = 400,
    color = "var(--video-text)",
    align = "left",
    width = 900,
    wrap = false,
  } = {},
) {
  const d = M.el("div", { class: "layer", text: s }, parent);
  Object.assign(d.style, {
    fontSize: `${size}px`,
    fontWeight: String(weight),
    color,
    whiteSpace: wrap ? "normal" : "nowrap",
    lineHeight: wrap ? "1.25" : "1.1",
    fontVariantNumeric: "tabular-nums",
    textAlign: align,
    width: width === "auto" ? "auto" : `${width}px`,
  });
  const lx = align === "right" ? x - width : align === "center" ? x - width / 2 : x;
  M.set(d, { x: lx, y, opacity: 0 });
  return d;
}

function speaker(scene, img, b, tl, at) {
  if (!b.speaker) return null;
  const chip = M.layer(scene, 60, 34);
  const face = img(b.speaker);
  face.classList.add("headshot");
  Object.assign(face.style, {
    position: "absolute",
    left: "0px",
    top: "0px",
    width: "96px",
    height: "96px",
  });
  chip.appendChild(face);
  const name = M.el("div", { class: "layer", text: b.speakerName }, chip);
  Object.assign(name.style, { fontSize: "34px", fontWeight: "500", whiteSpace: "nowrap" });
  M.set(name, { x: 122, y: 28 });
  M.set(chip, { opacity: 0 });
  M.appear(tl, chip, at, { dur: 0.5, y: 12 });
  return chip;
}

// a small svg (icons, leader lines) in scene coordinates
function svgLayer(parent, W, H) {
  const d = M.layer(parent, 0, 0);
  const s = M.svg("svg", { width: W, height: H, viewBox: `0 0 ${W} ${H}` }, d);
  Object.assign(s.style, { display: "block", overflow: "visible" });
  M.set(d, { opacity: 0 });
  return { d, s };
}

// ------------------------------------------------------------------ scenes

// one open-plan floor; a ticket goes off to Facilities; the cover drops on
export function floor(ctx) {
  const { tl, W, H, scene } = ctx;
  const map = mapWindow(ctx);
  const { F, at, E } = map;
  const p = at(F.floor, map.cased.grid.x + TH.x, map.cased.grid.y + TH.y);
  const hc = COVER * F.floor.s;
  const lx = 1420;
  const ly = 330;
  const { d, s } = svgLayer(scene, W, H);
  M.svg(
    "path",
    {
      d: `M ${p.x + hc + 6} ${p.y} L ${lx - 24} ${p.y} L ${lx - 24} ${ly + 22} L ${lx - 10} ${ly + 22}`,
      fill: "none",
      stroke: "var(--video-accent)",
      "stroke-width": 2.5,
    },
    s,
  );
  const l1 = label(scene, "keyed perspex cover", {
    x: lx,
    y: ly,
    size: 40,
    weight: 400,
    color: "var(--video-accent)",
  });
  const t = E.cover0 + 0.35;
  M.appear(tl, d, t, { dur: 0.4 });
  M.appear(tl, l1, t + 0.1, { dur: 0.4 });
  return [d, l1];
}

// thirty-one floors; sixteen covered, fifteen bare; fourteen weeks
export function floors(ctx) {
  const { b, tl, T, W, H, scene } = ctx;
  const map = mapWindow(ctx);
  const { E } = map;
  const L = b.line;
  const els = [];
  const a1 = label(scene, "31 open-plan floors", { x: 80, y: 44, size: 40, width: "auto" });
  M.appear(tl, a1, E.reveal + 0.6, { dur: 0.5 });
  const a2 = label(scene, "· 9 head offices", {
    x: 80 + a1.offsetWidth + 14,
    y: 44,
    size: 40,
    color: "var(--video-text-2)",
  });
  M.appear(tl, a2, T.word(L, "nine"), { dur: 0.5 });
  els.push(a1, a2);

  // the legend, right: a cover in gold, a ring in ink
  const icons = svgLayer(scene, W, H);
  M.set(icons.d, { opacity: 1 });
  const gIcon = M.svg(
    "rect",
    {
      x: 1420,
      y: 48,
      width: 34,
      height: 34,
      rx: 5,
      fill: "none",
      stroke: "var(--video-accent)",
      "stroke-width": 3.5,
    },
    icons.s,
  );
  const bIcon = M.svg(
    "circle",
    { cx: 1437 + 270, cy: 65, r: 15, fill: "none", stroke: "var(--video-text)", "stroke-width": 3 },
    icons.s,
  );
  M.set([gIcon, bIcon], { opacity: 0 });
  const g = label(scene, "16 covered", { x: 1466, y: 44, size: 40, color: "var(--video-accent)" });
  const bl = label(scene, "15 bare", { x: 1466 + 270, y: 44, size: 40 });
  M.appear(tl, [gIcon, g], E.covers, { dur: 0.45 });
  M.appear(tl, [bIcon, bl], E.bare, { dur: 0.45 });
  els.push(icons.d, g, bl);

  // fourteen weeks, filling
  const weeks = svgLayer(scene, W, H);
  M.set(weeks.d, { opacity: 1 });
  const wl = label(scene, "14 weeks", { x: 80, y: 742, size: 40 });
  const bx0 = 290;
  const bw = 96;
  const gap = 8;
  const fills = [];
  const boxes = [];
  for (let k = 0; k < 14; k++) {
    const x = bx0 + k * (bw + gap);
    boxes.push(
      M.svg(
        "rect",
        {
          x,
          y: 744,
          width: bw,
          height: 40,
          fill: "none",
          stroke: "var(--rule)",
          "stroke-width": 2,
        },
        weeks.s,
      ),
    );
    fills.push(
      M.svg(
        "rect",
        { x: x + 5, y: 749, width: bw - 10, height: 30, fill: "var(--hairline)" },
        weeks.s,
      ),
    );
  }
  M.set([...boxes, ...fills], { opacity: 0 });
  const tw = T.word(L, "fourteen");
  M.appear(tl, wl, tw - 0.1, { dur: 0.4 });
  tl.to(boxes, { opacity: 1 }, tw - 0.1, { dur: 0.3 });
  fills.forEach((f, k) => tl.to(f, { opacity: 1 }, tw + 0.05 + k * 0.07, { dur: 0.2 }));
  els.push(weeks.d, wl);
  return els;
}

// a covered floor beside a bare one: one ticket each, and its closure note
export function ticket(ctx) {
  const { b, t0, tl, T, scene, img } = ctx;
  const map = mapWindow(ctx);
  const { F, at, E, cased, partner } = map;
  const L = b.line;
  const els = [];
  const chip = speaker(scene, img, b, tl, t0 + 0.15);
  if (chip) els.push(chip);
  const c0 = at(F.pair, cased.group.x, cased.group.y + PH);
  const b0 = at(F.pair, partner.group.x, partner.group.y + PH);
  const pw = PW * F.pair.s;
  const top = at(F.pair, 0, cased.group.y).y;
  const k1 = label(scene, "Covered floor", {
    x: c0.x,
    y: top - 52,
    size: 36,
    color: "var(--video-text-2)",
  });
  const k2 = label(scene, "Bare floor", {
    x: b0.x,
    y: top - 52,
    size: 36,
    color: "var(--video-text-2)",
  });
  M.appear(tl, [k1, k2], E.pair + 0.6, { dur: 0.4 });
  els.push(k1, k2);
  const note = (x, y, lines, at0) => {
    const box = M.layer(scene, 0, 0);
    Object.assign(box.style, { width: `${pw}px` });
    lines.forEach(([s, size, color, weight], n) => {
      const d = M.el("div", { class: "layer", text: s }, box);
      Object.assign(d.style, {
        fontSize: `${size}px`,
        color,
        fontWeight: String(weight),
        whiteSpace: "nowrap",
        lineHeight: "1.1",
      });
      M.set(d, { x: 0, y: [0, 48, 100][n] });
    });
    M.set(box, { x, y, opacity: 0 });
    M.appear(tl, box, at0, { dur: 0.45, y: 10 });
    return box;
  };
  const ny = c0.y + 30;
  els.push(
    note(
      c0.x,
      ny,
      [
        ["Closure note", 32, "var(--video-text-2)", 400],
        ["Set-point unchanged", 40, "var(--video-text)", 400],
        ["Binding", 48, "var(--video-accent)", 500],
      ],
      T.word(L, "binding") - 0.05,
    ),
    note(
      b0.x,
      ny,
      [
        ["Closure note", 32, "var(--video-text-2)", 400],
        ["Set-point adjusted", 40, "var(--video-text)", 400],
        ["Not binding", 48, "var(--video-text)", 500],
      ],
      T.word(L, "not") + 0.1,
    ),
  );
  return els;
}

// the centrepiece: 2,335 tickets bloom where they were raised, and close
export function split(ctx) {
  const { b, tl, T, scene } = ctx;
  const map = mapWindow(ctx);
  const { F, at, E, bloomed } = map;
  const L = b.line;
  const els = [];
  const s = F.groups.s;
  const cl = at(F.groups, 0, 0);
  const cr = at(F.groups, 4 * PX - 44, 4 * PY - 60);
  const bl = at(F.groups, BARE_X, 0);
  const br = at(F.groups, BARE_X + 4 * PX - 44, 4 * PY - 60);
  const head = (x, y, a, n) => {
    const h = label(scene, a, { x, y, size: 40, width: "auto" });
    const k = label(scene, n, {
      x: x + h.offsetWidth + 16,
      y,
      size: 40,
      color: "var(--video-text-2)",
    });
    return [h, k];
  };
  const ch = head(cl.x, cl.y - 62, "Covered floors", "16");
  const bh = head(bl.x, bl.y - 62, "Bare floors", "15");
  M.appear(tl, [...ch, ...bh], E.split + 0.7, { dur: 0.45 });
  els.push(...ch, ...bh);

  // the total, counting as the tickets bloom, then split between the arms
  const by = cr.y + 22;
  const total = label(scene, "", {
    x: ctx.W / 2,
    y: by,
    size: 52,
    weight: 400,
    align: "center",
    width: 700,
  });
  tl.draw((t) => {
    total.textContent = `${figure(bloomed(t))} tickets`;
  });
  M.appear(tl, total, E.bloom, { dur: 0.3 });
  const tEnd = T.wordEnd(L, "in");
  M.vanish(tl, total, tEnd + 0.05, { dur: 0.3 });
  const c1 = label(scene, "1,204 tickets", { x: cl.x, y: by, size: 44 });
  const b1 = label(scene, "1,131 tickets", { x: bl.x, y: by, size: 44 });
  M.appear(tl, [c1, b1], tEnd + 0.3, { dur: 0.4 });
  els.push(total, c1, b1);

  // the results, on their words
  const result = (xr, y, num, word, color) => {
    const d = label(scene, "", { x: xr, y: y - 18, size: 76, weight: 300, color, align: "right", width: 600 });
    M.el("span", { text: num }, d);
    const wd = M.el("span", { text: ` ${word}` }, d);
    Object.assign(wd.style, { fontSize: "44px", fontWeight: "400" });
    return [d];
  };
  const r76 = result(br.x, by, "76%", "adjusted", "var(--video-text)");
  const r97 = result(cr.x, by, "97%", "unchanged", "var(--video-accent)");
  M.appear(tl, r76, T.word(L, "seventy-six"), { dur: 0.45 });
  M.appear(tl, r97, T.word(L, "ninety-seven"), { dur: 0.45 });
  els.push(...r76, ...r97);

  // the push: everything but the covered floor's finding clears
  M.vanish(tl, [...ch, ...bh, c1, b1, ...r76, ...r97], E.push - 0.05, { dur: 0.4 });
  const big = label(scene, "97%", {
    x: 80,
    y: 170,
    size: 168,
    weight: 300,
    color: "var(--video-accent)",
    width: 600,
  });
  const cap = label(
    scene,
    "of 1,204 tickets on covered floors closed with the set-point unchanged",
    {
      x: 84,
      y: 390,
      size: 40,
      width: 560,
      wrap: true,
    },
  );
  M.appear(tl, big, E.push + 0.7, { dur: 0.5 });
  M.appear(tl, cap, E.push + 0.95, { dur: 0.5 });
  els.push(big, cap);
  return els;
}

// one covered thermostat; ticket after ticket, answered, left standing
export function standing(ctx) {
  mapWindow(ctx);
  return [];
}

// the cover on every thermostat; every ticket closed on the day of fitting
export function estate(ctx) {
  mapWindow(ctx);
  return [];
}

// the volume: both arms raised tickets at the same rate
export function volume(ctx) {
  const { b, tl, T, W, H, scene } = ctx;
  const map = mapWindow(ctx);
  const { F, at, E } = map;
  const L = b.line;
  const els = [];
  const tw = T.word(L, "five");
  const len = 470;
  const bars = svgLayer(scene, W, H);
  M.set(bars.d, { opacity: 1 });
  for (const [bx, head] of [
    [0, "Covered floors"],
    [BARE_X, "Bare floors"],
  ]) {
    const o = at(F.groups, bx, 0);
    const bot = at(F.groups, bx, 4 * PY - 60);
    const h = label(scene, head, { x: o.x, y: o.y - 62, size: 40 });
    M.appear(tl, h, E.vol + 0.8, { dur: 0.45 });
    const y = bot.y + 34;
    const bar = M.svg("rect", { x: o.x, y, width: len, height: 26, fill: "var(--video-text)" }, bars.s);
    M.set(bar, { scaleX: 0, transformOrigin: "0 50%" });
    tl.to(bar, { scaleX: 1 }, tw, { dur: 0.9, ease: "out-cubic" });
    const n = label(scene, "5.4", { x: o.x + len + 20, y: y - 22, size: 64, weight: 300, color: "var(--video-accent)", width: 200 });
    const u = label(scene, "tickets per floor-week", { x: o.x, y: y + 42, size: 36, color: "var(--video-text-2)" });
    M.appear(tl, n, tw + 0.7, { dur: 0.4 });
    M.appear(tl, u, tw + 0.9, { dur: 0.4 });
    els.push(h, n, u);
  }
  els.push(bars.d);
  return els;
}
