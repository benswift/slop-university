// The School of Underlying Conditions' publishing record as a drill core: one
// layer per output in publication order from the base, as thick as its
// citations (BASE px, plus PER for each), its ink texture the series the
// site's outputs index files it under. The five scenes are one drawing on one
// canvas, a pure function of t: the core rises against its depth scale
// (drill), the scale stretches until the base fills the frame and the logger's
// callouts name the thick bands (log), the camera holds while a researcher
// speaks at a band of their own (voice), travels up the core (climb), and
// pulls back to the whole core beside its summary (sheet). Each scene only
// records its cue times in K; `render` draws the frame from them.
// data.json is written by make-data.py beside this file; every count shown is
// facts.json's (make-data.py checks the ledger agrees with it).

import * as M from "./kit/motion/motion.js";
import * as C from "./kit/motion/canvas.js";
import { src } from "./kit/beats.js";

const BASE = 3;
const PER = 2;
const FACE = '"Public Sans"';
const font = (weight, px) => `${weight} ${px}px ${FACE}`;
const BADGE = { "Research papers": "Paper", "Research posters": "Poster" };
const KEY = ["Papers", "Posters", "Other", "Videos"];

export async function load() {
  const D = await fetch("data.json").then((r) => r.json());
  const N = D.layers.length;
  const y0 = new Float64Array(N + 1);
  D.layers.forEach(([c], i) => (y0[i + 1] = y0[i] + BASE + PER * c));
  // how many of each series lie below layer i
  const run = D.series.map(() => new Uint16Array(N + 1));
  D.layers.forEach(([, s], i) => run.forEach((r, k) => (r[i + 1] = r[i] + (k === s ? 1 : 0))));
  const byId = Object.fromEntries(D.callouts.map((c, k) => [c.id, k]));
  return { ...D, N, y0, total: y0[N], run, byId };
}

// what the scenes record for `render`; times default to "never"
const K = {
  tHead: Infinity,
  tRise0: Infinity,
  tRise1: Infinity,
  tZoom: Infinity,
  tCount0: Infinity,
  tCount1: Infinity,
  tPull: Infinity,
  tCountOut: Infinity,
  moves: [],
  voices: [],
  rows: [],
};

const phase = C.phase;
const win = (t, a, b, fade = 0.35) => phase(t, a, fade) * (1 - phase(t, b - fade, fade));
const num = (n) => Math.round(n).toLocaleString("en-AU");

function setup({ S, A, W, H, tl, scene }) {
  if (K.canvas) return;
  const cs = getComputedStyle(S.root);
  const v = (k) => cs.getPropertyValue(k).trim();
  K.ink = {
    text: v("--video-text"),
    text2: v("--video-text-2"),
    accent: v("--video-accent"),
    accent2: v("--video-accent-2"),
    rule: v("--rule"),
    muted: v("--muted"),
    hairline: v("--hairline"),
    ground: v("--video-ground"),
  };
  const D = A.data;
  Object.assign(K, { D, A, W, H });
  K.x0 = 215; // the core's left edge
  K.cw = 300; // and its width
  K.xa = K.x0 - 14; // the depth scale's axis
  K.xl = 565; // the callouts' left edge
  K.xr = W - 40;
  K.floorWide = H - 100; // where the base sits with the whole core in view
  K.topWide = 240;
  K.floorClose = H - 190; // and with the scale stretched, above the key
  K.aim = H - 370; // where a band the camera goes to comes to rest
  K.syWide = (K.floorWide - K.topWide) / D.total;
  K.wide = { sy: K.syWide, off: K.floorWide };
  K.state = K.wide;
  K.lit = D.callouts.map(() => Infinity);
  K.metaLit = D.callouts.map(() => Infinity);
  layoutCallouts();
  K.canvas = C.canvas(tl, scene, render, { x: 0, y: 0, w: W, h: H }).el;
}

// screen y of world height y is off - y * sy
const close = (yb) => ({ sy: 1, off: K.floorClose + yb });
function move(t, dur, to, focus) {
  K.moves.push({ t, dur, from: K.state, to, focus });
  K.state = to;
}
function camera(t) {
  let s = K.wide;
  const e = M.ease("in-out-cubic");
  for (const m of K.moves) {
    if (t <= m.t) break;
    const p = e(M.clamp((t - m.t) / m.dur, 0, 1));
    if (p >= 1) {
      s = m.to;
      continue;
    }
    // the scale logarithmically, the focus's place on screen linearly
    const sy = Math.exp(M.lerp(Math.log(m.from.sy), Math.log(m.to.sy), p));
    const yf = M.lerp(m.from.off - m.focus * m.from.sy, m.to.off - m.focus * m.to.sy, p);
    s = { sy, off: yf + m.focus * sy };
  }
  return { ...s, z: Math.log(s.sy / K.syWide) / Math.log(1 / K.syWide) };
}
// bring callout k's band to rest in view by time t, if it isn't there already
function visit(k, t, dur = 0.95) {
  const D = K.D;
  const i = D.callouts[k].index;
  const mid = (D.y0[i] + D.y0[i + 1]) / 2;
  const at = K.state.off - mid * K.state.sy;
  if (K.state.sy === 1 && at > 420 && at < K.floorClose - 40) return;
  move(t - dur, dur, close(Math.max(0, mid - (K.floorClose - K.aim))), mid);
}

function greedy(ctx, s, maxW) {
  const lines = [];
  let line = "";
  for (const word of s.split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > maxW) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  lines.push(line);
  return lines;
}
// as few lines as fit, then as even as that number of lines allows
function wrap(ctx, s, maxW) {
  const n = greedy(ctx, s, maxW).length;
  let lo = 0;
  let hi = maxW;
  while (hi - lo > 2) {
    const mid = (lo + hi) / 2;
    if (greedy(ctx, s, mid).length > n) lo = mid;
    else hi = mid;
  }
  return greedy(ctx, s, hi);
}

// each callout's label hangs from its band's top edge, pushed up clear of the
// label below it; `top` is a world height at the stretched scale
const TITLE = { size: 40, lead: 48 };
function layoutCallouts() {
  const D = K.D;
  const ctx = document.createElement("canvas").getContext("2d");
  let prev = -Infinity;
  K.labels = D.callouts.map((c) => {
    ctx.font = font(500, TITLE.size);
    const lines = wrap(ctx, c.title, K.xr - K.xl);
    const h = lines.length * TITLE.lead + 44 + 40;
    const top = Math.max(D.y0[c.index + 1] + 6, prev + h + 34);
    prev = top;
    return {
      lines,
      h,
      top,
      meta: `${BADGE[c.series] ?? "Output"} · cited ${c.citations} times`,
      by: c.authors.join(", "),
    };
  });
}

// ---------------------------------------------------------------- drawing
// digits on a fixed advance, so a count doesn't shiver as it climbs
function tnum(ctx, s, x, y, align = "left") {
  const dw = ctx.measureText("0").width;
  const ws = [...s].map((ch) => (/\d/.test(ch) ? dw : ctx.measureText(ch).width));
  const total = ws.reduce((a, w) => a + w, 0);
  let at = align === "right" ? x - total : x;
  ctx.textAlign = "center";
  [...s].forEach((ch, k) => {
    ctx.fillText(ch, at + ws[k] / 2, y);
    at += ws[k];
  });
  ctx.textAlign = "left";
  return total;
}

function line(ctx, pts, style, width) {
  ctx.beginPath();
  pts.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.strokeStyle = style;
  ctx.lineWidth = width;
  ctx.stroke();
}

// a layer's ink: stipple for a paper, hatching for a poster, dashes for the
// other outputs, solid for a video; drawn from the layer's own bottom edge
function texture(ctx, s, i, x, yt, w, h, sy, ink) {
  const yb = yt + h;
  ctx.fillStyle = ink;
  ctx.strokeStyle = ink;
  if (s === 3) {
    ctx.fillRect(x, yt, w, h);
  } else if (s === 0) {
    const sx = 13;
    const step = 11 * sy;
    ctx.beginPath();
    for (let r = 0; (r + 0.5) * step < h - 1; r++) {
      for (let c = 0; (c + 1) * sx <= w; c++) {
        const dx = x + (c + 0.5 + (r % 2) * 0.5) * sx + (M.hash(i * 97 + r * 13 + c) - 0.5) * 5;
        const dy = yb - (r + 0.5) * step + (M.hash(i * 31 + r * 7 + c * 3) - 0.5) * 3;
        if (dx > x + 2 && dx < x + w - 2 && dy > yt + 2 && dy < yb - 2) {
          ctx.moveTo(dx + 1.5, dy);
          ctx.arc(dx, dy, 1.5, 0, Math.PI * 2);
        }
      }
    }
    ctx.fill();
  } else if (s === 1) {
    ctx.beginPath();
    ctx.lineWidth = 1.5;
    for (let o = -h + 6; o < w; o += 12) {
      const xa = Math.max(x, x + o);
      const xb = Math.min(x + w, x + o + h);
      if (xb <= xa) continue;
      ctx.moveTo(xa, yb - (xa - x - o));
      ctx.lineTo(xb, yb - (xb - x - o));
    }
    ctx.stroke();
  } else {
    const step = 9 * sy;
    ctx.beginPath();
    ctx.lineWidth = 1.5;
    for (let r = 0; (r + 0.5) * step < h - 1; r++) {
      const yy = yb - (r + 0.5) * step;
      for (let xx = x + 6 + (r % 2) * 15; xx + 16 < x + w - 4; xx += 30) {
        ctx.moveTo(xx, yy);
        ctx.lineTo(xx + 16, yy);
      }
    }
    ctx.stroke();
  }
}
// how dark a layer too thin to show its texture reads, by series
const TONE = [0.04, 0.12, 0.22, 0.8];

function render(ctx, t, { w: W, h: H }) {
  if (t < K.tHead) return;
  const { D, ink, x0, cw, xa, xl, xr } = K;
  const cam = camera(t);
  const Y = (y) => cam.off - y * cam.sy;
  const wideA = M.clamp(1 - cam.z * 3, 0, 1);
  const closeA = M.clamp((cam.z - 0.8) * 5, 0, 1);
  const all = phase(t, K.tHead, 0.5);
  const grow = phase(t, K.tHead + 0.1, 2.0, "in-out-cubic");
  const built = Math.min(
    D.N,
    Math.floor(D.N * M.clamp((t - K.tRise0) / (K.tRise1 - K.tRise0), 0, 1)),
  );
  const surface = D.y0[built];
  const lit = K.lit.map((at) => phase(t, at, 0.4));
  const litAt = new Map(D.callouts.map((c, k) => [c.index, lit[k]]));
  ctx.textBaseline = "alphabetic";
  ctx.lineCap = "butt";

  // ---- the heading of the log, with the whole core in view
  const headA = all * wideA * (1 - win(t, K.tZoom, K.tPull + 1.1, 0.25));
  if (headA > 0) {
    ctx.globalAlpha = headA;
    ctx.textAlign = "center";
    ctx.font = font(600, 30);
    ctx.letterSpacing = "2.4px";
    ctx.fillStyle = ink.accent2;
    ctx.fillText(D.school.toUpperCase(), W / 2, 96);
    ctx.letterSpacing = "0px";
    ctx.font = font(400, 34);
    ctx.fillStyle = ink.text;
    ctx.fillText(`Research outputs, ${D.first} to ${D.last} ${D.year}`, W / 2, 148);
    ctx.textAlign = "left";
    line(
      ctx,
      [
        [40, 182],
        [40 + (W - 80) * grow, 182],
      ],
      ink.hairline,
      2,
    );
  }

  // ---- the barrel the core rises in, and the scale's axis
  ctx.globalAlpha = all;
  const yBase = Y(0);
  const yFull = Y(D.total);
  const yGrown = M.lerp(yBase, yFull, grow);
  if (built < D.N) {
    for (const x of [x0, x0 + cw])
      line(
        ctx,
        [
          [x, yBase],
          [x, yGrown],
        ],
        ink.hairline,
        2,
      );
    if (grow >= 1)
      line(
        ctx,
        [
          [x0, yFull],
          [x0 + cw, yFull],
        ],
        ink.hairline,
        2,
      );
  }
  line(
    ctx,
    [
      [xa, Math.min(yBase, H)],
      [xa, Math.max(yGrown, 0)],
    ],
    ink.rule,
    2,
  );

  // ---- the core: every layer in view
  if (built > 0) {
    const ySurf = Y(surface);
    ctx.fillStyle = ink.ground;
    ctx.fillRect(x0, ySurf, cw, yBase - ySurf);
    // layers whose band is on screen (y0 is sorted)
    let lo = 0;
    let hi = built;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (Y(D.y0[mid + 1]) > H + 4) lo = mid + 1;
      else hi = mid;
    }
    for (let i = lo; i < built; i++) {
      const yb = Y(D.y0[i]);
      const yt = Y(D.y0[i + 1]);
      if (yb < -4) break;
      const h = yb - yt;
      const s = D.layers[i][1];
      const gold = litAt.get(i) ?? 0;
      const tex = M.clamp((h - 9) / 9, 0, 1);
      if (gold > 0) {
        ctx.globalAlpha = all * gold;
        ctx.fillStyle = ink.accent;
        ctx.fillRect(x0, yt, cw, h);
      }
      if (tex < 1 && !(gold >= 1)) {
        ctx.globalAlpha = all * TONE[s] * (1 - tex) * (1 - gold);
        ctx.fillStyle = ink.text;
        ctx.fillRect(x0, yt, cw, h);
      }
      if (tex > 0) {
        ctx.globalAlpha = all * tex * (s === 3 ? 0.85 : 0.7);
        texture(ctx, s, i, x0, yt, cw, h, cam.sy, ink.text);
      }
      // the layer's top edge, its ink in proportion to the layer when thin
      ctx.globalAlpha = all * 0.85 * M.clamp(h / 7, 0, 1);
      line(
        ctx,
        [
          [x0, yt],
          [x0 + cw, yt],
        ],
        ink.text,
        M.clamp(h / 5, 0.5, 1.5),
      );
    }
    ctx.globalAlpha = all;
    const top = Math.max(ySurf, -4);
    const bot = Math.min(yBase, H + 4);
    for (const x of [x0, x0 + cw])
      line(
        ctx,
        [
          [x, bot],
          [x, top],
        ],
        ink.rule,
        2.5,
      );
    line(
      ctx,
      [
        [x0, ySurf],
        [x0 + cw, ySurf],
      ],
      ink.rule,
      2.5,
    );
    line(
      ctx,
      [
        [x0 - 1.25, yBase],
        [x0 + cw + 1.25, yBase],
      ],
      ink.rule,
      2.5,
    );
  }

  // ---- the depth scale: months with the whole core in view, days up close,
  // and the running count of outputs wherever its marks have room
  const marks = []; // [y, alpha] of the labelled day and month lines
  if (wideA > 0) {
    for (const m of D.months) {
      if (m.index > built) break;
      const y = Y(D.y0[m.index]);
      const a = all * wideA * (m.index ? 1 : phase(t, K.tHead + 0.5, 0.5));
      ctx.globalAlpha = a;
      line(
        ctx,
        [
          [40, y],
          [x0, y],
        ],
        ink.rule,
        2,
      );
      ctx.font = font(600, 30);
      ctx.fillStyle = ink.text;
      ctx.fillText(m.label, 40, y - 12);
      marks.push([y, a]);
    }
  }
  if (closeA > 0) {
    for (const d of D.dates) {
      if (d.index > built) break;
      const y = Y(D.y0[d.index]);
      if (y < 46 || y > H + 50) continue;
      ctx.globalAlpha = all * closeA;
      line(
        ctx,
        [
          [40, y],
          [xa, y],
        ],
        ink.muted,
        1.5,
      );
      ctx.font = font(500, 30);
      ctx.fillStyle = ink.text;
      ctx.fillText(d.label, 40, y - 12);
      marks.push([y, closeA]);
    }
  }
  ctx.font = font(400, 30);
  for (let n = 10; n <= built && n < D.N; n += 10) {
    const y = Y(D.y0[n]);
    if (y < -20 || y > H + 20) continue;
    const level = n % 100 === 0 ? 100 : n % 50 === 0 ? 50 : 10;
    const gap = ((D.y0[Math.min(D.N, n + level)] - D.y0[Math.max(0, n - level)]) / 2) * cam.sy;
    let a = M.clamp((gap - 34) / 12, 0, 1);
    if (level < 100) a *= closeA;
    if (a <= 0) continue;
    // a count gives way to a day or month label it would run into
    for (const [my, ma] of marks) {
      if (y > my - 62 && y < my + 18) a *= 1 - ma;
    }
    ctx.globalAlpha = all * a;
    line(
      ctx,
      [
        [xa - (level === 100 ? 14 : 9), y],
        [xa, y],
      ],
      ink.rule,
      2,
    );
    ctx.fillStyle = ink.text2;
    tnum(ctx, String(n), xa - 22, y + 10, "right");
  }

  // ---- beside the rising core: the count, and the key with its own counts
  const drillA = all * wideA * phase(t, K.tHead + 0.5, 0.5) * (1 - phase(t, K.tZoom, 0.3));
  if (drillA > 0) {
    ctx.globalAlpha = drillA;
    ctx.font = font(300, 176);
    ctx.fillStyle = ink.accent;
    tnum(ctx, num(built), xl - 8, 470);
    ctx.font = font(400, 42);
    ctx.fillStyle = ink.text;
    ctx.fillText("research outputs", xl, 540);
    ctx.font = font(400, 32);
    ctx.fillStyle = ink.muted;
    ctx.fillText(
      built && D.layers[built - 1][2] ? `${D.first} to ${D.dates[D.layers[built - 1][2]].label}` : `from ${D.first}`,
      xl,
      594,
    );
    D.series.forEach((sr, k) => {
      const y = 800 + k * 150;
      ctx.globalAlpha = drillA * phase(t, K.tHead + 0.8 + k * 0.3, 0.4);
      const a = ctx.globalAlpha;
      texture(ctx, k, 900 + k, xl, y, 104, 78, 1, ink.text);
      ctx.strokeStyle = ink.rule;
      ctx.lineWidth = 2;
      ctx.strokeRect(xl, y, 104, 78);
      ctx.globalAlpha = a;
      ctx.font = font(400, 32);
      ctx.fillStyle = ink.text;
      ctx.fillText(sr.name, xl + 126, y + 51);
      ctx.font = font(500, 36);
      tnum(ctx, num(K.D.run[k][built]), xr, y + 52, "right");
    });
    // a tick rides up with the surface
    if (built > 0) {
      ctx.globalAlpha = drillA;
      line(
        ctx,
        [
          [x0 + cw, Y(surface)],
          [x0 + cw + 22, Y(surface)],
        ],
        ink.rule,
        2,
      );
    }
  }

  // ---- up close: the logger's callouts, the key, the citations, a speaker
  const near = phase(t, K.tZoom + 1.0, 0.5) * (1 - phase(t, K.tPull, 0.3));
  if (near > 0) {
    // a speaker's panel stands above their band's callout
    const panels = K.voices.map((v) => {
      const a = win(t, v.tIn, v.tOut);
      const L = K.labels[v.k];
      const bottom = Y(L.top) - 46;
      ctx.font = font(400, 30);
      const title = wrap(ctx, v.who.title, xr - xl);
      const top = bottom - title.length * 38 - 70 - 280;
      return { ...v, a, clear: win(t, v.tIn - 0.3, v.tOut + 0.3, 0.25), title, top, bottom, end: Y(L.top) + L.h };
    });

    D.callouts.forEach((c, k) => {
      const L = K.labels[k];
      const yb = Y(D.y0[c.index]);
      const yt = Y(D.y0[c.index + 1]);
      const top = Y(L.top);
      if (top > H + 40 || top + L.h < -40) return;
      let a = near;
      for (const p of panels) {
        if (p.k !== k && top < p.end + 20 && top + L.h > p.top - 20) a *= 1 - p.clear;
      }
      if (a <= 0) return;
      ctx.globalAlpha = a;
      // the bracket on the band, and the leader to its label
      const bx = x0 + cw + 10;
      line(
        ctx,
        [
          [bx - 6, yt + 3],
          [bx, yt + 3],
          [bx, yb - 3],
          [bx - 6, yb - 3],
        ],
        ink.rule,
        2,
      );
      const first = top + TITLE.lead / 2;
      line(
        ctx,
        [
          [bx, (yt + yb) / 2],
          [bx + 12, (yt + yb) / 2],
          [bx + 20, first],
          [xl - 14, first],
        ],
        ink.rule,
        2,
      );
      ctx.font = font(500, TITLE.size);
      ctx.fillStyle = ink.accent;
      L.lines.forEach((s, n) => ctx.fillText(s, xl, top + TITLE.lead * (n + 1) - 12));
      const y = top + TITLE.lead * L.lines.length;
      const said = phase(t, K.metaLit[k], 0.35);
      ctx.font = font(400, 32);
      ctx.fillStyle = ink.text;
      ctx.globalAlpha = a * (1 - said);
      ctx.fillText(L.meta, xl, y + 30);
      if (said > 0) {
        ctx.font = font(600, 32);
        ctx.fillStyle = ink.accent2;
        ctx.globalAlpha = a * said;
        ctx.fillText(L.meta, xl, y + 30);
      }
      ctx.globalAlpha = a;
      ctx.font = font(400, 30);
      ctx.fillStyle = ink.muted;
      ctx.fillText(L.by, xl, y + 70);
    });

    for (const p of panels) {
      if (p.a <= 0) continue;
      ctx.globalAlpha = near * p.a;
      // the rule that ties the speaker to the callout below
      ctx.fillStyle = ink.accent;
      ctx.fillRect(xl - 16, p.top, 4, p.end - p.top);
      const face = 280;
      ctx.drawImage(p.face, ...cover(p.face, 1), xl, p.top, face, face);
      const cw2 = face / 1.414;
      ctx.strokeStyle = ink.hairline;
      ctx.lineWidth = 2;
      ctx.strokeRect(xl, p.top, face, face);
      // the output's cover arrives on its word
      const ca = phase(t, p.tCover, 0.45, "out-cubic");
      if (ca > 0) {
        const cx = xl + face + 22 + (1 - ca) * 30;
        ctx.globalAlpha = near * p.a * ca;
        ctx.fillStyle = ink.ground;
        ctx.fillRect(cx, p.top, cw2, face);
        ctx.drawImage(p.sheet, cx, p.top, cw2, face);
        ctx.strokeRect(cx, p.top, cw2, face);
        ctx.globalAlpha = near * p.a;
      }
      ctx.font = font(500, 44);
      ctx.fillStyle = ink.text;
      ctx.fillText(p.who.name, xl, p.top + face + 54);
      ctx.font = font(400, 30);
      ctx.fillStyle = ink.text2;
      p.title.forEach((s, n) => ctx.fillText(s, xl, p.top + face + 98 + n * 38));
    }

    // the count of citations, over the callouts
    const countA = near * phase(t, K.tCount0 - 0.3, 0.4) * (1 - phase(t, K.tCountOut, 0.3));
    if (countA > 0) {
      const p = M.ease("out-cubic")(M.clamp((t - K.tCount0) / (K.tCount1 - K.tCount0), 0, 1));
      ctx.globalAlpha = countA;
      ctx.font = font(300, 150);
      ctx.fillStyle = ink.accent;
      tnum(ctx, num(D.facts.citations * p), xl - 6, 240);
      ctx.font = font(400, 42);
      ctx.fillStyle = ink.text;
      ctx.fillText("citations", xl, 306);
    }

    // the key, along the foot of the frame
    ctx.globalAlpha = near;
    ctx.fillStyle = ink.ground;
    ctx.fillRect(0, H - 116, W, 116);
    line(
      ctx,
      [
        [40, H - 116],
        [W - 40, H - 116],
      ],
      ink.hairline,
      2,
    );
    KEY.forEach((name, k) => {
      const x = 40 + k * 258;
      const y = H - 84;
      ctx.globalAlpha = near;
      texture(ctx, k, 900 + k, x, y, 70, 52, 1, ink.text);
      ctx.globalAlpha = near;
      ctx.strokeStyle = ink.rule;
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, 70, 52);
      ctx.font = font(400, 32);
      ctx.fillStyle = ink.text;
      ctx.fillText(name, x + 86, y + 37);
    });
  }

  // ---- the summary beside the whole core
  for (const [k, row] of K.rows.entries()) {
    const a = phase(t, row.at, 0.45);
    if (a <= 0) continue;
    const y = 244 + k * 212;
    const e = M.ease("out-cubic");
    const p = row.count ? e(M.clamp((t - row.at) / 1.0, 0, 1)) : 1;
    ctx.globalAlpha = a;
    ctx.font = font(300, 104);
    ctx.fillStyle = ink.accent;
    tnum(ctx, row.text ?? num(row.value * p), xl - 4, y + 96 + (1 - e(a)) * 14);
    ctx.font = font(400, 36);
    ctx.fillStyle = ink.text;
    ctx.fillText(row.label, xl, y + 148 + (1 - e(a)) * 14);
    if (k)
      line(
        ctx,
        [
          [xl, y - 4],
          [xr, y - 4],
        ],
        ink.hairline,
        2,
      );
  }
  ctx.globalAlpha = 1;
}

// the source rectangle that fills a box of aspect ar (w / h) from an image
function cover(img, ar) {
  const iw = img.naturalWidth;
  const ih = img.naturalHeight;
  const w = Math.min(iw, ih * ar);
  const h = w / ar;
  return [(iw - w) / 2, (ih - h) / 2, w, h];
}

// ------------------------------------------------------------------ scenes
// the heading, the scale and the barrel draw on; then the core rises, a layer
// per output, and the count lands as the number is said
export function drill(ctx) {
  setup(ctx);
  const { b, t0, cue } = ctx;
  K.tHead = Math.max(t0, cue(b.at) - 0.2);
  K.tRise0 = cue(b.rise);
  K.tRise1 = cue(b.until) + 0.5;
  // the core runs off the top of the frame by design once the scale stretches
  K.canvas.setAttribute("data-layout-allow-overflow", "");
  M.set(K.canvas, { opacity: 0 });
  ctx.tl.set(K.canvas, { opacity: 1 }, K.tHead - 0.02);
  return [];
}

// the scale stretches until the base fills the frame; the callouts name the
// thick bands there, and the citations count up
export function log(ctx) {
  setup(ctx);
  const { b, t0, t1, cue } = ctx;
  K.tZoom = t0;
  move(t0, 1.5, close(0), 0);
  K.tCount0 = cue(b.count) - 0.1;
  K.tCount1 = cue(b.until) + 0.5;
  return [];
}

// a researcher speaks at a band of their own: it turns gold, and their
// headshot, name and title stand beside its callout with the output's cover
export function voice(ctx) {
  setup(ctx);
  const { b, t0, t1, A, cue } = ctx;
  const k = A.data.byId[b.band.thumb];
  const tIn = Math.max(t0, cue(b.at) - 0.2);
  visit(k, tIn);
  K.lit[k] = Math.min(K.lit[k], b.band_at ? cue(b.band_at) - 0.15 : tIn);
  if (b.count_at) K.metaLit[k] = cue(b.count_at) - 0.15;
  K.voices.push({
    k,
    tIn,
    tCover: b.cover_at ? cue(b.cover_at) - 0.2 : tIn,
    tOut: t1 + 0.35,
    who: A.people[b.speaker.headshot],
    face: A.images[src(b.speaker)],
    sheet: A.images[src(b.band)],
  });
  return [];
}

// the camera travels up the core, each band turning gold on its word
export function climb(ctx) {
  setup(ctx);
  const { b, A, cue } = ctx;
  for (const stop of b.stops) {
    const k = A.data.byId[stop.band.thumb];
    const at = cue(stop.at) - 0.15;
    const still = K.state;
    visit(k, at - 0.05);
    if (K.state !== still) K.tCountOut = Math.min(K.tCountOut, K.moves.at(-1).t - 0.25);
    K.lit[k] = Math.min(K.lit[k], at);
  }
  return [];
}

// the camera pulls back to the whole core, every called-out band gold, and
// the log's summary sets out beside it
export function sheet(ctx) {
  setup(ctx);
  const { b, t0, A, cue } = ctx;
  const D = A.data;
  const F = D.facts;
  K.tPull = t0;
  const from = K.state;
  move(t0, 1.6, K.wide, (from.off - K.aim) / from.sy);
  K.lit = K.lit.map((at, k) => Math.min(at, t0 + 0.2 + k * 0.06));
  const land = t0 + 1.15;
  K.rows = [
    { value: F.researchers, label: "researchers", at: land },
    { value: F.outputs, label: "research outputs", at: land + 0.2 },
    { value: F.citations, label: "citations", at: land + 0.4 },
    { value: F.hIndex, label: "h-index", at: cue(b.rows.hIndex) - 0.1, count: true },
    { value: F.grants, label: "grants and prizes", at: cue(b.rows.grants) - 0.1 },
    {
      text: `$${(F.funding / 1e6).toFixed(1)}M`,
      label: "in funding",
      at: cue(b.rows.funding) - 0.1,
    },
  ];
  return [K.canvas];
}
