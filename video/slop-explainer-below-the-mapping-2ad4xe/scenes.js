// Below the Mapping Unit, Explained: the scenes this video draws for itself
// (beats.js calls one export per `scene` beat in spec.json). It is one
// continuous zoom over one map: a single Landsat pixel, then three pull-backs,
// each ten times wider (a market garden, a creek flat, the district), and one
// push back in. The map is world.js's seeded district, whose areas are the
// paper's (slop-paper-the-rarest-land-cover-t502o7); every number on screen is
// the paper's too: the 30 m pixel, the seven classes and the 1 ha, 11 pixel
// minimum mapping unit from its Methods, the 3 ha market garden and the 1.6
// and 0.8 ha median patch from its Patch size section, the 1,180 km² district,
// Table 1's 1,610 and 850 ha at 1 ha, the 630 and 970 ha (28% and 53%) the
// filter removed, the 47% and 16% declines, and Table 2's 380, 40 and 340 ha.
//
// Ink is the class as the per-pixel map has it; gold is the class in patches
// under the mapping unit, which the filter removes.

import * as M from "./kit/motion/motion.js";
import * as C from "./kit/motion/canvas.js";
import { makeWorld } from "./world.js";

const WORLD = makeWorld();
const [HX, HY] = WORLD.hero; // the pixel the video opens on
const HERO = WORLD.patches.find((p) => p.tag === "hero");
const TWIN = WORLD.patches.find((p) => p.tag === "twin");

// ---------------------------------------------------------------- the levels
// screen px per Landsat pixel at each level, ten times wider at each step
const LV = [640, 64, 6.4, 0.64];
const CELL = LV[1];
// where the opening pixel's centre sits at the first three levels, and the
// district's corner at the last
const P0 = { x: 420, y: 462 };
const P1 = { x: 960, y: 400 };
const D3 = { x: 40, y: 124 };
const view = (s, wx, wy, sx, sy) => ({ s, ox: sx - wx * s, oy: sy - wy * s });
const VIEWS = [
  view(LV[0], HX + 0.5, HY + 0.5, P0.x, P0.y),
  view(LV[1], HX + 0.5, HY + 0.5, P1.x, P1.y),
  view(LV[2], HX + 0.5, HY + 0.5, P1.x, P1.y),
  view(LV[3], 0, 0, D3.x, D3.y),
];
// a zoom between two views keeps one screen point fixed and moves evenly in
// log scale, so every doubling takes as long
const between = (a, b, p) => {
  const s = Math.exp(M.lerp(Math.log(a.s), Math.log(b.s), p));
  const f = (k) => (b[k] - a[k]) / (a.s - b.s);
  return { s, ox: f("ox") * a.s + a.ox - f("ox") * s, oy: f("oy") * a.s + a.oy - f("oy") * s };
};

// the chart of the district level (screen px)
const CH = {
  base: 540,
  perHa: 0.125,
  cols: [
    { x: 1130, year: 2004, kept: 1610, removed: 630, share: "28%" },
    { x: 1350, year: 2024, kept: 850, removed: 970, share: "53%" },
  ],
  w: 170,
};

// ---------------------------------------------------------------- helpers
const ink = "var(--video-text)";
const gold = "var(--video-accent)";
const muted = "var(--muted)";
const hairline = "var(--hairline)";
const ground = "var(--video-ground)";
const hidden = (els) => M.set(els, { opacity: 0 });
const io = M.ease("in-out-cubic");
const out = M.ease("out-cubic");
const smooth = (x, a, b) => {
  const p = M.clamp((x - a) / (b - a), 0, 1);
  return p * p * (3 - 2 * p);
};

function tokens(S) {
  const cs = getComputedStyle(S.root);
  const v = (k) => cs.getPropertyValue(k).trim();
  return { ink: v("--video-text"), gold: v("--video-accent"), ground: v("--video-ground") };
}

function div(parent, s, x, y, style = {}) {
  const e = M.el("div", { text: s }, parent);
  Object.assign(e.style, { position: "absolute", left: "0px", top: "0px", whiteSpace: "nowrap" }, style);
  M.set(e, { x, y });
  e.setAttribute("data-motion", "");
  return e;
}
const KICK = { fontSize: "30px", fontWeight: "600", letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--video-accent-2)" };
const BIG = { fontSize: "56px", fontWeight: "300", lineHeight: "1.1" };
const TXT = { fontSize: "34px", fontWeight: "400" };
const PLATE = { background: ground, padding: "8px 18px 10px" };

function svgLayer(parent, x, y, w, h) {
  const s = M.svg("svg", { width: w, height: h, viewBox: `0 0 ${w} ${h}` }, parent);
  Object.assign(s.style, { position: "absolute", left: "0px", top: "0px", overflow: "visible" });
  M.set(s, { x, y });
  s.setAttribute("data-motion", "");
  return s;
}

// the researcher speaking, top right: headshot, name and school
function speaker(scene, A, img, ref) {
  const who = A.people[ref.headshot];
  const box = M.layer(scene, 1250, 18);
  const face = img(ref);
  face.classList.add("headshot");
  Object.assign(face.style, { position: "absolute", left: "0px", top: "0px", width: "96px", height: "96px" });
  box.appendChild(face);
  const line = (s, top, style) => {
    const e = M.el("div", { text: s }, box);
    Object.assign(e.style, { position: "absolute", left: "118px", top, whiteSpace: "nowrap" }, style);
  };
  line(who.name, "2px", { fontSize: "40px", fontWeight: "400" });
  line(who.school, "54px", { fontSize: "30px", color: "var(--video-text-2)" });
  hidden(box);
  return box;
}

// a value that steps between states at keyed times; `d` (0..1) staggers a mark
const keyed = (init, keys) => (t, d = 0) => {
  let v = init;
  for (const k of keys) {
    const p = M.clamp((t - k.t - d * (k.spread ?? 0)) / k.fade, 0, 1);
    if (p > 0) v = M.lerp(v, k.to, io(p));
  }
  return v;
};

// ---------------------------------------------------------------- the world
// Built once, by the first scene, for every scene: the camera's whole path,
// the year and the filter as functions of t, the map's canvas, and the three
// things that track the zoom (the level's label, the scale bar, the year).
let G = null;

function world({ tl, S, T, A, W, H, scene, t0 }) {
  if (G) return G;
  // the paper's subtitle is wider than the frame on one line: break it in two
  // before "Is", never at one of its hyphens
  const tag = S.root.querySelector(".video-hero-tagline");
  if (tag?.textContent.includes(" Is ")) {
    tag.textContent = tag.textContent.replace(" Is ", "\nIs ");
    tag.style.whiteSpace = "pre-line";
    // and lift the title block by the line it gained, to keep the byline in frame
    const block = tag.parentElement;
    block.style.top = `${parseFloat(block.style.top) - tag.offsetHeight / 2}px`;
  }
  const lineOf = (name) => A.spec.beats.find((b) => b.name === name).line;
  const L = { pixel: lineOf("pixel"), unit: lineOf("unit"), divide: lineOf("divide"), flat: lineOf("flat"), district: lineOf("district"), back: lineOf("back") };
  L.finding = L.district + 1;
  const col = tokens(S);

  // ---- the camera
  const zooms = [
    { t: T.word(L.pixel, "Pull") - 0.05, dur: 2.3, a: 0, b: 1 },
    { t: T.start(L.flat) - 0.85, dur: 2.1, a: 1, b: 2 },
    { t: T.start(L.district) - 0.5, dur: 2.4, a: 2, b: 3 },
    { t: T.start(L.back) - 0.9, dur: 2.0, a: 3, b: 0 },
  ].map((z) => ({ ...z, end: z.t + z.dur }));
  const cam = (t) => {
    let v = VIEWS[0];
    for (const z of zooms) {
      if (t < z.t) break;
      v = t >= z.end ? VIEWS[z.b] : between(VIEWS[z.a], VIEWS[z.b], io((t - z.t) / z.dur));
    }
    return v;
  };

  // ---- the year (0 is 2004, 1 is 2024) and the filter, in time
  const tDivide = T.word(L.divide, "divide");
  const tBack04 = Math.max(T.word(L.flat, "2004") - 0.2, zooms[1].end + 0.05);
  const tFwd24 = T.word(L.flat, "By");
  const tDist04 = zooms[2].end + 0.1;
  const tDist24 = T.word(L.district, "and") - 0.35;
  const year = keyed(0, [
    { t: tDivide, to: 1, fade: 0.6 },
    { t: tBack04, to: 0, spread: 0.6, fade: 0.45 },
    { t: tFwd24, to: 1, spread: 0.6, fade: 0.45 },
    { t: tDist04, to: 0, spread: 0.5, fade: 0.4 },
    { t: tDist24, to: 1, spread: 0.6, fade: 0.45 },
  ]);
  const tDissolve = T.word(L.unit, "dissolved") + 0.25;
  const filter = keyed(0, [{ t: tDissolve, to: 1, fade: 0.4 }]);
  // the garden's three plots go under the gauge one at a time
  const tBelow = T.word(L.divide, "Each", 2);
  const tPlots = [0.25, 0.65, 1.05].map((d) => tBelow + d);
  const plotGold = tPlots.map((t) => keyed(0, [{ t, to: 1, fade: 0.4 }]));
  // and its four-plot twin, which grows in with the photograph's frame, goes
  // under after it, one plot after another
  const tTwin = T.word(L.divide, "aerial") + 0.35;
  const twinGold = [0, 1, 2, 3].map((k) => keyed(0, [{ t: tBelow + 1.4 + k * 0.14, to: 1, fade: 0.35 }]));

  // ---- the scale bar: the length it measures, and its label, in time
  const tBar = T.word(L.pixel, "thirty");
  const BARS = [
    { t: -1, len: 1, text: "30 m" },
    { t: zooms[0].end - 0.2, len: 10 / 3, text: "100 m" },
    { t: zooms[1].end - 0.2, len: 100 / 3, text: "1 km" },
    { t: zooms[2].end - 0.2, len: 1000 / 3, text: "10 km" },
  ];
  const BAR = { x: 100, y: 812 };

  // ---- the chart's marks: each patch of each year, flying to its column
  const v3 = VIEWS[3];
  const flights = CH.cols.map((c, ci) => {
    const r = C.rng(40 + ci);
    const now = WORLD.patches.flatMap((p) => {
      if (ci === 0) return [{ r: p.r[0], n: p.n, small: p.small }];
      if (p.fate === 0) return [{ r: p.r[0], n: p.n, small: p.small }];
      if (p.fate === 2) return p.kids.map((k) => ({ r: k, n: k[2] * k[3], small: k[4] }));
      return [];
    });
    const tA = (ci === 0 ? tDist04 : tDist24) + 0.35; // when the first mark lands
    const hKept = c.kept * CH.perHa, hRem = c.removed * CH.perHa;
    return [false, true].flatMap((small) => {
      const set = now.filter((m) => m.small === small).sort(() => r() - 0.5);
      const total = set.reduce((a, m) => a + m.n, 0);
      const land0 = tA + (small ? 0.95 : 0), span = small ? 0.75 : 0.9;
      let acc = 0;
      return set.map((m) => {
        acc += m.n;
        const f = acc / total;
        return {
          small,
          x0: (m.r[0] + m.r[2] / 2) * v3.s + v3.ox,
          y0: (m.r[1] + m.r[3] / 2) * v3.s + v3.oy,
          x1: c.x + 6 + r() * (CH.w - 12),
          y1: CH.base - (small ? hKept + f * hRem : f * hKept),
          land: land0 + f * span,
          fly: 0.55 + r() * 0.3,
          lift: 30 + r() * 50,
        };
      });
    });
  });
  // how much of a column's segment has landed at t
  const landed = (ci, small, t) => {
    const tA = (ci === 0 ? tDist04 : tDist24) + 0.35;
    return small ? M.clamp((t - tA - 0.95) / 0.75, 0, 1) : M.clamp((t - tA) / 0.9, 0, 1);
  };
  const tChartOut = zooms[3].t - 0.35;
  // as the filter's share of the decline is named, the map dims what the
  // filter kept and leaves what it removed
  const tGold = T.word(L.finding, "three");
  const kept = (t) => 1 - 0.75 * io(M.clamp((t - tGold) / 0.6, 0, 1)) * (1 - M.clamp((t - tChartOut) / 0.3, 0, 1));

  // ---- the map
  const bbox = WORLD.patches.map((p) => p.r.reduce((b, [x, y, w, h]) => [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x + w), Math.max(b[3], y + h)], [1e9, 1e9, -1e9, -1e9]));
  const path = (ctx, pts, v, close) => {
    ctx.beginPath();
    pts.forEach(([x, y], i) => ctx[i ? "lineTo" : "moveTo"](x * v.s + v.ox, y * v.s + v.oy));
    if (close) ctx.closePath();
  };
  const draw = (ctx, t) => {
    const v = cam(t);
    const { s, ox, oy } = v;
    const wx0 = -ox / s, wy0 = -oy / s, wx1 = (W - ox) / s, wy1 = (H - oy) / s;
    const yAll = year(t, 0.5);

    // other land: woodland and built-up as flat tints, the creeks, the boundary
    ctx.fillStyle = col.ink;
    ctx.globalAlpha = 0.07;
    for (const w of WORLD.woods) path(ctx, w.p, v, true), ctx.fill();
    ctx.globalAlpha = 0.15;
    path(ctx, WORLD.city, v, true);
    ctx.fill();
    for (const e of WORLD.estates) {
      ctx.globalAlpha = 0.15 * (1 - yAll);
      path(ctx, e.p, v, true);
      ctx.fill();
      ctx.globalAlpha = 0.15 * yAll;
      path(ctx, e.q, v, true);
      ctx.fill();
    }
    ctx.strokeStyle = col.ink;
    ctx.lineJoin = "round";
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = M.clamp(0.5 * s, 1.3, 9);
    for (const c of WORLD.creeks) path(ctx, c, v), ctx.stroke();
    ctx.globalAlpha = 0.85 * (1 - smooth(s, 8, 30));
    if (ctx.globalAlpha > 0) {
      ctx.lineWidth = 2.5;
      path(ctx, WORLD.poly, v, true);
      ctx.stroke();
    }

    // the pixel grid, where a pixel is large enough to see
    const gridA = smooth(s, 14, 44);
    if (gridA > 0) {
      ctx.globalAlpha = 0.16 * gridA;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = Math.ceil(wx0); x <= wx1; x++) ctx.moveTo(Math.round(x * s + ox) + 0.5, 0), ctx.lineTo(Math.round(x * s + ox) + 0.5, H);
      for (let y = Math.ceil(wy0); y <= wy1; y++) ctx.moveTo(0, Math.round(y * s + oy) + 0.5), ctx.lineTo(W, Math.round(y * s + oy) + 0.5);
      ctx.stroke();
    }

    // the class: one tile per pixel up close, a solid patch from further off
    // (at the closest level the opening pixel stands alone: its neighbours
    // grow in, ring by ring outwards, as the camera pulls back, each tile
    // solid from its first frame)
    const gap = M.clamp((s - 12) * 0.05, 0, 3);
    const u = M.clamp(Math.log(LV[0] / s) / Math.LN10, 0, 1); // 0 at the pixel, 1 ten times wider
    const ringIn = (d) => out(M.clamp((u - 0.06 - 0.06 * Math.min(d - 1, 7)) / 0.12, 0, 1));
    const others = ringIn(2);
    const inkA = 0.92 * kept(t);
    const rect = ([x, y, w, h], a, g, grow) => {
      if (a <= 0.004) return;
      const fill = (c, alpha) => {
        if (alpha <= 0.004) return;
        ctx.fillStyle = c;
        ctx.globalAlpha = alpha;
        if (gap <= 0) ctx.fillRect(x * s + ox, y * s + oy, w * s, h * s);
        else
          for (let j = Math.max(y, Math.floor(wy0)); j < Math.min(y + h, wy1); j++)
            for (let i = Math.max(x, Math.floor(wx0)); i < Math.min(x + w, wx1); i++) {
              const e = grow ? grow(i, j) : i === HX && j === HY ? 1 : ringIn(Math.max(Math.abs(i - HX), Math.abs(j - HY)));
              if (e <= 0) continue;
              const k = (s - gap) * e;
              ctx.fillRect(i * s + ox + (s - k) / 2, j * s + oy + (s - k) / 2, k, k);
            }
      };
      fill(col.ink, inkA * a * (1 - g));
      fill(col.gold, a * g);
    };
    // the twin's tiles grow in from its west edge, nearest the garden first
    const twinA = smooth(t, tTwin, tTwin + 0.6);
    const twinGrow = (i, j) => out(M.clamp((t - tTwin - 0.035 * (i - WORLD.twin[0]) - 0.02 * (j - WORLD.twin[1])) / 0.3, 0, 1));
    WORLD.patches.forEach((p, i) => {
      const b = bbox[i];
      if (b[2] < wx0 || b[0] > wx1 || b[3] < wy0 || b[1] > wy1) return;
      const y = year(t, p.d), f = filter(t, p.d);
      const pa = p === TWIN ? twinA : 1;
      if (pa <= 0) return;
      // the twin grows in tile by tile where tiles are drawn, and fades in where not
      const grow = p === TWIN && gap > 0 ? twinGrow : undefined;
      const ga = grow ? 1 : pa;
      if (p.fate === 2) {
        const gold = (j) => (p === HERO ? plotGold[j](t) : p === TWIN ? twinGold[j](t) : f);
        p.kids.forEach((k, j) => rect(k, ga, k[4] ? gold(j) * y : 0, grow));
        for (const q of p.rest) rect(q, ga * (1 - y), 0, grow);
        // a new track, as a lane down the middle of its pixels
        const lane = pa * y * smooth(s, 20, 50) * others;
        if (lane > 0) {
          ctx.globalAlpha = 0.5 * lane;
          ctx.strokeStyle = col.ink;
          ctx.lineWidth = 2;
          ctx.setLineDash([s * 0.18, s * 0.14]);
          ctx.beginPath();
          for (const [qx, qy, qw, qh] of p.rest) {
            if (qw === 1) ctx.moveTo((qx + 0.5) * s + ox, qy * s + oy), ctx.lineTo((qx + 0.5) * s + ox, (qy + qh) * s + oy);
            else if (qh === 1) ctx.moveTo(qx * s + ox, (qy + 0.5) * s + oy), ctx.lineTo((qx + qw) * s + ox, (qy + 0.5) * s + oy);
          }
          ctx.stroke();
          ctx.setLineDash([]);
        }
      } else {
        const a = p.fate === 1 ? 1 - y : 1;
        for (const q of p.r) rect(q, a, p.small ? f : 0);
      }
    });

    // the opening pixel, ringed while it is one of many
    const ring = smooth(s, 20, 44) * (1 - smooth(s, 330, 570));
    if (ring > 0) {
      ctx.globalAlpha = ring;
      ctx.strokeStyle = col.ground;
      ctx.lineWidth = Math.max(2, s * 0.035);
      const m = s * 0.2;
      ctx.strokeRect(HX * s + ox + m, HY * s + oy + m, s - 2 * m, s - 2 * m);
    }

    // and its garden, boxed while it is one holding among a flat of them
    const box = smooth(s, 3, 6) * (1 - smooth(s, 16, 40));
    if (box > 0) {
      const [gx, gy, gw, gh] = WORLD.garden;
      ctx.globalAlpha = 0.85 * box;
      ctx.strokeStyle = col.ink;
      ctx.lineWidth = 2;
      ctx.strokeRect((gx - 2.5) * s + ox, (gy - 2.5) * s + oy, (gw + 5) * s, (gh + 5) * s);
    }

    // ---- the chart's columns and the marks on their way to them
    const chartA = 1 - M.clamp((t - tChartOut) / 0.3, 0, 1);
    if (t > tDist04 && chartA > 0) {
      CH.cols.forEach((c, ci) => {
        const hK = c.kept * CH.perHa * landed(ci, false, t), hR = c.removed * CH.perHa * landed(ci, true, t);
        ctx.globalAlpha = 0.92 * chartA;
        ctx.fillStyle = col.ink;
        ctx.fillRect(c.x, CH.base - hK, CH.w, hK);
        ctx.globalAlpha = chartA;
        ctx.fillStyle = col.gold;
        ctx.fillRect(c.x, CH.base - c.kept * CH.perHa - hR, CH.w, hR);
        for (const m of flights[ci]) {
          const p = (t - (m.land - m.fly)) / m.fly;
          if (p <= 0 || p >= 1) continue;
          const e = io(p);
          ctx.globalAlpha = Math.min(1, p * 5) * chartA;
          ctx.fillStyle = m.small ? col.gold : col.ink;
          ctx.fillRect(M.lerp(m.x0, m.x1, e) - 2, M.lerp(m.y0, m.y1, e) - Math.sin(Math.PI * p) * m.lift - 2, 4, 4);
        }
      });
    }

    // ---- the scale bar, which keeps its length on the ground through a zoom
    // and grows to the next round length on arrival
    const z3 = zooms[3];
    let barA = M.clamp((t - tBar) / 0.01, 0, 1) * (1 - M.clamp((t - z3.t) / 0.3, 0, 1));
    let len = 1, label = "30 m", labelA = 1, ticks = 0, grow = out(M.clamp((t - tBar) / 0.5, 0, 1));
    for (let k = 1; k < BARS.length; k++) {
      const e = io(M.clamp((t - BARS[k].t) / 0.6, 0, 1));
      if (e <= 0) break;
      len = M.lerp(BARS[k - 1].len, BARS[k].len, e);
      label = e < 0.5 ? BARS[k - 1].text : BARS[k].text;
      labelA = Math.abs(2 * e - 1);
      ticks = k > 1 ? e : 0;
    }
    if (t > z3.end) (barA = M.clamp((t - z3.end) / 0.3, 0, 1)), (len = 1), (label = "30 m"), (labelA = 1), (ticks = 0), (grow = 1);
    if (barA > 0) {
      const px = len * s * grow;
      ctx.globalAlpha = 0.9 * barA;
      ctx.fillStyle = col.ground;
      ctx.fillRect(BAR.x - 14, BAR.y - 14, Math.max(px, 150) + 28, 70);
      ctx.globalAlpha = barA;
      ctx.fillStyle = col.ink;
      ctx.fillRect(BAR.x, BAR.y - 1.5, px, 3);
      ctx.fillRect(BAR.x - 1.5, BAR.y - 9, 3, 18);
      ctx.fillRect(BAR.x + px - 1.5, BAR.y - 9, 3, 18);
      const tick = ticks * smooth(px / 10, 5, 14);
      if (tick > 0) {
        ctx.globalAlpha = barA * tick;
        for (let i = 1; i < 10; i++) ctx.fillRect(BAR.x + (px * i) / 10 - 1, BAR.y - 6, 2, 12);
      }
      ctx.globalAlpha = barA * labelA * grow;
      ctx.font = '400 34px "Public Sans"';
      ctx.textBaseline = "top";
      ctx.fillText(label, BAR.x, BAR.y + 12);
    }
  };
  const map = C.canvas(tl, scene, draw, { x: 0, y: 0, w: W, h: H });
  hidden(map.el);
  tl.to(map.el, { opacity: 1 }, t0 + 0.05, { dur: 0.5 });

  // ---- the level's label, top left
  const level = (kick, value) => {
    const box = div(scene, "", 82, 16, PLATE);
    Object.assign(M.el("div", { text: kick }, box).style, KICK);
    if (value) Object.assign(M.el("div", { text: value }, box).style, BIG);
    hidden(box);
    return box;
  };
  const levels = [level("One pixel", "30 m across"), level("One market garden", "3 ha"), level("A creek flat", "holdings under about 5 ha"), level("The district", "1,180 km²")];
  const tLevel = [T.word(L.pixel, "pixels"), T.word(L.pixel, "market"), zooms[1].end - 0.1, zooms[2].end - 0.1];
  levels.forEach((el, k) => {
    M.appear(tl, el, tLevel[k], { dur: 0.45, y: 12 });
    M.vanish(tl, el, zooms[k].t + (k === 3 ? -0.3 : 0.1), { dur: 0.3 });
  });
  // the pixel's label comes back with it
  const again = level("One pixel", "30 m across");
  M.appear(tl, again, zooms[3].end, { dur: 0.45, y: 12 });

  // ---- the year, top centre
  const years = [2004, 2024].map((y) => {
    const e = div(scene, String(y), 800, 14, { ...PLATE, fontSize: "84px", fontWeight: "300", lineHeight: "1", fontVariantNumeric: "tabular-nums" });
    hidden(e);
    return e;
  });
  const flips = [
    [T.word(L.pixel, "2004"), 0],
    [tDivide, 1],
    [tBack04, 0],
    [tFwd24 + 0.2, 1],
    [tDist04, 0],
    [tDist24 + 0.25, 1],
  ];
  flips.forEach(([t, k], n) => {
    if (n) tl.to(years[1 - k], { opacity: 0, y: "-=26" }, t, { dur: 0.25, ease: "in-cubic" });
    tl.fromTo(years[k], { opacity: 0, y: 40 }, { opacity: 1, y: 14 }, t + (n ? 0.15 : 0), { dur: 0.4, ease: "out-cubic", immediate: n === 0 });
  });

  G = { L, zooms, map, levels, again, years, tDivide, tBack04, tFwd24, tDist04, tDist24, tDissolve, tPlots, tTwin, tChartOut, landed, col };
  return G;
}

// the map's legend: seven classes, the rarest at the foot
const CLASSES = ["built-up", "cropland", "improved pasture", "woodland", "water", "bare and extractive", "small-plot horticulture"];
const LEG = { x: 900, y: 268, step: 64 };
function legend(scene) {
  const head = div(scene, "Class", LEG.x, LEG.y - 62, KICK);
  const rows = CLASSES.map((name, k) => {
    const row = M.layer(scene, LEG.x, LEG.y + k * LEG.step);
    const sw = M.el("div", {}, row);
    Object.assign(sw.style, { position: "absolute", left: "0px", top: "2px", width: "44px", height: "44px", boxSizing: "border-box", border: `2px solid ${muted}` });
    if (k === 6) Object.assign(sw.style, { background: ink, border: "none" });
    if (k === 0) sw.style.background = hairline;
    if (k === 3) sw.style.background = "rgb(26 26 26 / 7%)";
    if (k === 4) Object.assign(M.el("div", {}, sw).style, { position: "absolute", left: "4px", right: "4px", top: "18px", height: "4px", background: muted });
    const label = M.el("div", { text: name }, row);
    Object.assign(label.style, { position: "absolute", left: "66px", top: "0px", fontSize: "40px", fontWeight: "300", lineHeight: "48px", whiteSpace: "nowrap" });
    hidden(row);
    return { row, label, sw };
  });
  hidden(head);
  return { head, rows, els: [head, ...rows.map((r) => r.row)] };
}
// a rule from the pixel's edge to a legend row's swatch
function pointer(scene, k, colour) {
  const y = LEG.y + k * LEG.step + 24;
  const x0 = P0.x + LV[0] / 2;
  const e = M.el("div", {}, scene);
  Object.assign(e.style, { position: "absolute", left: "0px", top: "0px", width: `${LEG.x - 14 - x0}px`, height: "5px", background: colour, transformOrigin: "0 50%" });
  M.set(e, { x: x0, y: y - 2.5, scaleX: 0 });
  e.setAttribute("data-motion", "");
  return e;
}

// ---------------------------------------------------------------- one pixel
// The opening: one Landsat pixel at full size, with the map's legend. Then
// the first pull-back, to the market garden it is one pixel of.
export function pixel(ctx) {
  const { tl, T, scene, t0 } = ctx;
  const g = world(ctx);
  const leg = legend(scene);
  const tSeven = T.word(g.L.pixel, "seven");
  M.appear(tl, leg.head, tSeven - 1.25, { dur: 0.4, y: 10 });
  leg.rows.forEach((r, k) => M.appear(tl, r.row, tSeven - 1.1 + k * 0.15, { dur: 0.4, y: 10 }));
  const to = pointer(scene, 6, gold);
  tl.to(to, { scaleX: 1 }, tSeven + 0.45, { dur: 0.4, ease: "out-cubic" });
  tl.to(leg.rows[6].label, { fontWeight: 500 }, tSeven + 0.45, { dur: 0.01 });
  const gone = g.zooms[0].t - 0.3;
  M.vanish(tl, [...leg.els, to], gone, { dur: 0.3 });
  return [...leg.els, to];
}

// ---------------------------------------------------------------- the unit
// The minimum mapping unit as a gauge of eleven pixels: smaller than the
// garden, larger than the patch beside it, which is dissolved.
const cellXY = (c, r) => ({ x: P1.x - CELL / 2 + c * CELL, y: P1.y - CELL / 2 + r * CELL });
let GAUGE = null;
export function unit(ctx) {
  const { tl, T, scene } = ctx;
  const g = world(ctx);
  const l = g.L.unit;
  const home = cellXY(0, 3);
  const box = svgLayer(scene, home.x, home.y, 4 * CELL, 3 * CELL);
  const cells = [];
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 4; c++) {
      if (r === 0 && c === 3) continue;
      const q = M.svg("rect", { x: c * CELL + 5, y: r * CELL + 5, width: CELL - 10, height: CELL - 10, fill: "none", stroke: gold, "stroke-width": 2.5 }, box);
      hidden(q);
      cells.push(q);
    }
  const edge = M.svg("path", { d: `M0 0H${3 * CELL}V${CELL}H${4 * CELL}V${3 * CELL}H0Z`, fill: "none", stroke: gold, "stroke-width": 7, "stroke-linejoin": "miter" }, box);
  hidden(box);
  const tUnit = T.word(l, "hectare");
  M.appear(tl, box, tUnit - 0.1, { dur: 0.45, y: 16 });
  const tEleven = T.word(l, "eleven");
  cells.forEach((q, k) => tl.to(q, { opacity: 1 }, tEleven - 0.05 + k * 0.035, { dur: 0.15 }));

  // the series' five treatments, as its Figure 1 keys them; the choice moves
  // from the per-pixel map to the series' own 1 ha on "smoothed"
  const tag = div(scene, "", home.x + 4 * CELL + 34, home.y + 40);
  Object.assign(M.el("div", { text: "Minimum mapping unit, ha" }, tag).style, KICK);
  const OPT = { w: 116, h: 62 };
  const opts = M.el("div", {}, tag);
  Object.assign(opts.style, { position: "relative", height: `${OPT.h}px`, marginTop: "12px", width: `${5 * OPT.w}px`, boxSizing: "border-box", border: `2px solid ${muted}` });
  ["none", "0.27", "0.54", "1", "2"].forEach((s, k) => {
    const o = M.el("div", { text: s }, opts);
    Object.assign(o.style, { position: "absolute", left: `${k * OPT.w}px`, top: "0px", width: `${OPT.w}px`, lineHeight: `${OPT.h - 4}px`, textAlign: "center", fontSize: "36px", fontVariantNumeric: "tabular-nums", boxSizing: "border-box", borderLeft: k ? `2px solid ${hairline}` : "none" });
  });
  const chosen = M.el("div", {}, opts);
  Object.assign(chosen.style, { position: "absolute", left: "-4px", top: "-4px", width: `${OPT.w + 4}px`, height: `${OPT.h + 4}px`, boxSizing: "border-box", border: `6px solid ${ink}` });
  chosen.setAttribute("data-motion", "");
  M.set(chosen, { x: 0 });
  const val = M.el("div", {}, tag);
  Object.assign(val.style, { ...BIG, marginTop: "14px" });
  const ha = M.el("span", { text: "1 ha" }, val);
  const pxs = M.el("span", { text: " · 11 pixels" }, val);
  hidden([tag, ha, pxs]);
  const tSmooth = T.word(l, "smoothed");
  M.appear(tl, tag, ctx.t0 + 0.3, { dur: 0.45, y: 12 });
  tl.to(chosen, { x: 3 * OPT.w }, tSmooth - 0.05, { dur: 0.5, ease: "in-out-cubic" });
  tl.to(ha, { opacity: 1 }, tUnit - 0.1, { dur: 0.3 });
  tl.to(pxs, { opacity: 1 }, tEleven, { dur: 0.3 });

  // onto the small patch, which goes
  const over = cellXY(-10, 3);
  tl.to(box, { x: over.x }, g.tDissolve - 0.65, { dur: 0.6, ease: "in-out-cubic" });
  GAUGE = { box, tag };
  return [];
}

// ---------------------------------------------------------------- the divide
// By 2024 the garden is three plots, split by two tracks, and its twin beside
// it four: the paper's "three or four smaller plots". Each is still the class;
// each fits inside the gauge, and is removed.
export function divide(ctx) {
  const { b, tl, T, A, scene, img, t0, t1 } = ctx;
  const g = world(ctx);
  const l = g.L.divide;
  const who = speaker(scene, A, img, b.speaker);
  M.appear(tl, who, t0 + 0.1, { dur: 0.45, y: 12 });

  // the orthophoto's frame round the two gardens, its caption below it
  const a = cellXY(-6, -3.45), z = cellXY(14.45, 2.95);
  const fw = z.x - a.x, fh = z.y - a.y, k = 46;
  const frame = svgLayer(scene, a.x, a.y, fw, fh);
  const corner = (x, y, dx, dy) => M.svg("path", { d: `M${x + dx * k} ${y}H${x}V${y + dy * k}`, fill: "none", stroke: ink, "stroke-width": 3 }, frame);
  corner(0, 0, 1, 1), corner(fw, 0, -1, 1), corner(0, fh, 1, -1), corner(fw, fh, -1, -1);
  const cap = div(scene, "Orthophoto archive, 0.5 m", a.x + 36, z.y + 12, { ...TXT, color: "var(--video-text-2)" });
  hidden([frame, cap]);
  const tPhoto = T.word(l, "aerial");
  M.appear(tl, [frame, cap], tPhoto, { dur: 0.45, y: 0 });

  // each plot outlined as its number is said, with the count below its garden
  const outline = (c, r, w, h, at) => {
    const p = cellXY(c, r), m = 10;
    const o = M.el("div", {}, scene);
    Object.assign(o.style, { position: "absolute", left: "0px", top: "0px", width: `${w * CELL + 2 * m}px`, height: `${h * CELL + 2 * m}px`, boxSizing: "border-box", border: `4px solid ${ink}` });
    M.set(o, { x: p.x - m, y: p.y - m, opacity: 0 });
    o.setAttribute("data-motion", "");
    tl.to(o, { opacity: 1 }, at, { dur: 0.2 });
    tl.to(o, { opacity: 0 }, g.tPlots[0] - 0.45, { dur: 0.3 });
    return o;
  };
  const tThree = T.word(l, "three"), tFour = T.word(l, "four");
  const plots = [
    ...[-5, -1, 3].map((c, n) => outline(c, -1, 3, 3, tThree - 0.05 + n * 0.12)),
    ...[[7, -3], [11, -3], [7, 0], [11, 0]].map(([c, r], n) => outline(c, r, 3, 2, tFour - 0.05 + n * 0.1)),
  ];
  const count = (s, c0, c1, at) => {
    const e = div(scene, s, cellXY(c0, 0).x, cellXY(0, 2).y + 12, { ...TXT, fontSize: "38px", width: `${(c1 - c0) * CELL}px`, textAlign: "center" });
    hidden(e);
    M.appear(tl, e, at, { dur: 0.35, y: 8 });
    return e;
  };
  const counts = [count("3 plots", -5, 6, tThree), count("4 plots", 7, 14, tFour)];

  // every plot still the class: its legend row, over the garden
  const cls = div(scene, "", cellXY(-5, -2).x, cellXY(0, -2).y - 4);
  Object.assign(cls.style, { display: "flex", alignItems: "center", gap: "16px", fontSize: "36px", fontWeight: "400" });
  Object.assign(M.el("span", {}, cls).style, { display: "inline-block", width: "36px", height: "36px", background: ink });
  M.el("span", { text: "small-plot horticulture" }, cls);
  hidden(cls);
  M.appear(tl, cls, T.word(l, "still") - 0.05, { dur: 0.4, y: 10 });
  counts.push(cls);

  // the gauge over each of the garden's plots in turn (the twin's follow it)
  const { box, tag } = GAUGE;
  [-5, -1, 3].forEach((c, n) => {
    const p = cellXY(c, -1);
    tl.to(box, { x: p.x, y: p.y }, g.tPlots[n] - (n ? 0.36 : 0.5), { dur: n ? 0.3 : 0.45, ease: "in-out-cubic" });
  });
  const gone = g.zooms[1].t - 0.15;
  M.vanish(tl, [box, tag, frame, cap, who, ...counts], gone, { dur: 0.3 });
  void t1;
  return [...plots, ...counts, box, tag, frame, cap, who];
}

// ---------------------------------------------------------------- the flat
// Ten times wider: the creek flat. Back to 2004, whole holdings; forward to
// 2024, the same land in fragments, most of them under the unit.
export function flat(ctx) {
  const { tl, T, scene } = ctx;
  const g = world(ctx);
  const l = g.L.flat;
  const box = div(scene, "", 1360, 16, { ...PLATE, width: "470px" });
  Object.assign(M.el("div", { text: "Median patch" }, box).style, KICK);
  const row = M.el("div", {}, box);
  Object.assign(row.style, { position: "relative", height: "100px" });
  const value = (s) => {
    const e = M.el("div", { text: s }, row);
    Object.assign(e.style, { position: "absolute", left: "0px", top: "0px", fontSize: "88px", fontWeight: "300", lineHeight: "100px", whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" });
    e.setAttribute("data-motion", "");
    return e;
  };
  const v04 = value("1.6 ha"), v24 = value("0.8 ha");
  // the median patch itself, in pixels: 18 of them, then 9
  const tile = 20;
  const glyph = (n, colour) => {
    const s = M.el("div", {}, row);
    Object.assign(s.style, { position: "absolute", left: "300px", top: "20px", width: `${6 * tile}px`, height: `${3 * tile}px` });
    for (let k = 0; k < n; k++) {
      const c = M.el("div", {}, s);
      Object.assign(c.style, { position: "absolute", left: `${Math.floor(k / 3) * tile}px`, top: `${(k % 3) * tile}px`, width: `${tile - 2}px`, height: `${tile - 2}px`, background: colour });
    }
    s.setAttribute("data-motion", "");
    return s;
  };
  const g04 = glyph(18, ink), g24 = glyph(9, gold);
  hidden([box, v24, g24]);
  const tIn = T.word(l, "median") - 0.1;
  M.appear(tl, box, tIn, { dur: 0.45, y: 12 });
  const tSwap = T.word(l, "zero") - 0.05;
  tl.to([v04, g04], { opacity: 0 }, tSwap, { dur: 0.25 });
  tl.to([v24, g24], { opacity: 1 }, tSwap + 0.15, { dur: 0.35 });
  M.vanish(tl, box, g.zooms[2].t - 0.1, { dur: 0.3 });
  return [box];
}

// ---------------------------------------------------------------- the district
// Ten times wider again, and the centrepiece. The patches of each year lift
// off the map into a column of hectares, ink for what the 1 ha map keeps and
// gold for what its filter removed; then the fall the series reports, and how
// Table 2 splits it.
export function district(ctx) {
  const { b, tl, T, A, scene, img, t0 } = ctx;
  const g = world(ctx);
  const l = g.L.district, lf = g.L.finding;
  const els = [];
  const who = speaker(scene, A, img, b.speaker);
  M.appear(tl, who, t0 + 0.1, { dur: 0.45, y: 12 });
  M.vanish(tl, who, T.end(l) + 0.2, { dur: 0.3 });
  els.push(who);

  // the columns' own labels: the year under each, the hectares in each part,
  // the share the filter removed above
  const tCol = [g.tDist04 + 0.35, g.tDist24 + 0.35];
  const tShare = [T.word(l, "twenty-eight"), T.word(l, "fifty-three")];
  CH.cols.forEach((c, ci) => {
    const hK = c.kept * CH.perHa, hR = c.removed * CH.perHa;
    const centred = (s, y, style) => div(scene, s, c.x, y, { width: `${CH.w}px`, textAlign: "center", ...style });
    const yr = centred(String(c.year), CH.base + 8, { ...TXT, fontSize: "36px" });
    const kept = centred("0", CH.base - hK / 2 - 23, { fontSize: "38px", fontWeight: "400", color: ground, fontVariantNumeric: "tabular-nums" });
    const rem = centred("0", CH.base - hK - hR / 2 - 23, { fontSize: "38px", fontWeight: "400", color: ink, fontVariantNumeric: "tabular-nums" });
    const share = centred(c.share, CH.base - hK - hR - 76, { fontSize: "64px", fontWeight: "400", color: gold, lineHeight: "1" });
    hidden([yr, kept, rem, share]);
    M.appear(tl, yr, tCol[ci] - 0.3, { dur: 0.4, y: 8 });
    tl.to(kept, { opacity: 1 }, tCol[ci] + 0.35, { dur: 0.3 });
    tl.to(rem, { opacity: 1 }, tCol[ci] + 1.3, { dur: 0.3 });
    M.appear(tl, share, Math.max(tShare[ci], tCol[ci] + 1.2), { dur: 0.45, y: 12 });
    const num = (v) => Math.round(v).toLocaleString("en-AU");
    tl.draw((t) => {
      kept.textContent = num(c.kept * g.landed(ci, false, t));
      rem.textContent = num(c.removed * g.landed(ci, true, t));
    });
    els.push(yr, kept, rem, share);
  });
  // what the two inks are
  const key = div(scene, "", 1130, CH.base + 62);
  const chip = (colour, s) => {
    const e = M.el("span", {}, key);
    Object.assign(e.style, { display: "inline-flex", alignItems: "center", gap: "12px", marginRight: "34px", fontSize: "32px" });
    Object.assign(M.el("span", {}, e).style, { display: "inline-block", width: "26px", height: "26px", background: colour });
    M.el("span", { text: s }, e);
    return e;
  };
  const k1 = chip(ink, "kept at 1 ha"), k2 = chip(gold, "removed by the filter");
  hidden([k1, k2]);
  tl.to(k1, { opacity: 1 }, tCol[0] + 0.2, { dur: 0.4 });
  tl.to(k2, { opacity: 1 }, tCol[0] + 1.1, { dur: 0.4 });
  const unitLabel = div(scene, "Small-plot horticulture, ha", 1130, 124, KICK);
  hidden(unitLabel);
  M.appear(tl, unitLabel, tCol[0] - 0.3, { dur: 0.4, y: 8 });
  els.push(key, unitLabel);

  // the fall between the two ink columns, and the two accounts of it
  const yA = CH.base - CH.cols[0].kept * CH.perHa, yB = CH.base - CH.cols[1].kept * CH.perHa;
  const gx = CH.cols[0].x + CH.w + 25;
  const drop = svgLayer(scene, 0, 0, 10, 10);
  const shaft = M.svg("path", { d: `M${gx} ${yA}V${yB - 4}`, fill: "none", stroke: ink, "stroke-width": 5 }, drop);
  const head = M.svg("path", { d: `M${gx - 13} ${yB - 18}L${gx} ${yB - 2}L${gx + 13} ${yB - 18}`, fill: "none", stroke: ink, "stroke-width": 5, "stroke-linejoin": "miter" }, drop);
  const level = M.svg("path", { d: `M${CH.cols[0].x + CH.w} ${yA}H${gx + 16}`, fill: "none", stroke: ink, "stroke-width": 3 }, drop);
  M.prepDraw([shaft]);
  hidden([head, level]);
  const tFall = T.word(lf, "forty-seven");
  tl.to(level, { opacity: 1 }, tFall - 0.35, { dur: 0.2 });
  M.drawOn(tl, [shaft], tFall - 0.25, 0.45, 0);
  tl.to(head, { opacity: 1 }, tFall + 0.15, { dur: 0.2 });
  els.push(drop);
  const readout = (y, value, label, colour) => {
    const box = div(scene, "", 1570, y);
    Object.assign(M.el("div", { text: value }, box).style, { fontSize: "92px", fontWeight: "300", lineHeight: "1", color: colour, fontVariantNumeric: "tabular-nums" });
    Object.assign(M.el("div", { text: label }, box).style, { ...TXT, marginTop: "6px" });
    hidden(box);
    els.push(box);
    return box;
  };
  M.appear(tl, readout(236, "−47%", "the 1 ha series", ink), tFall, { dur: 0.5, y: 14 });
  M.appear(tl, readout(398, "−16%", "reference sample", ink), T.word(lf, "sixteen"), { dur: 0.5, y: 14 });

  // Table 2: the 760 ha the series reports lost, by component
  const tOf = T.word(lf, "Of");
  const head2 = div(scene, "Of the 760 ha reported lost", 1130, 660, KICK);
  hidden(head2);
  M.appear(tl, head2, T.word(lf, "seven") - 0.1, { dur: 0.4, y: 8 });
  els.push(head2);
  const rows = [
    ["On the ground", 380, ink, T.word(lf, "reported")],
    ["Classification", 40, ink, T.word(lf, "reported") + 0.35],
    ["Filter", 340, gold, T.word(lf, "three")],
  ];
  rows.forEach(([name, ha, colour, at], k) => {
    const y = 706 + k * 50;
    const label = div(scene, name, 1130, y, { ...TXT, lineHeight: "42px", fontWeight: colour === gold ? "600" : "400" });
    const bar = M.el("div", {}, scene);
    Object.assign(bar.style, { position: "absolute", left: "0px", top: "0px", width: `${ha * 0.86}px`, height: "34px", background: colour, transformOrigin: "0 50%" });
    M.set(bar, { x: 1400, y: y + 4, scaleX: 0 });
    bar.setAttribute("data-motion", "");
    const val = div(scene, `${ha} ha`, 1400 + ha * 0.86 + 14, y, { ...TXT, lineHeight: "42px", fontWeight: colour === gold ? "600" : "400", fontVariantNumeric: "tabular-nums" });
    hidden([label, val]);
    tl.to(label, { opacity: 1 }, at - 0.1, { dur: 0.3 });
    tl.to(bar, { scaleX: 1 }, at, { dur: colour === gold ? 0.7 : 0.45, ease: "out-cubic" });
    tl.to(val, { opacity: 1 }, at + (colour === gold ? 0.5 : 0.3), { dur: 0.3 });
    els.push(label, bar, val);
  });
  void tOf;
  M.vanish(tl, els, g.tChartOut, { dur: 0.3 });
  return els;
}

// ---------------------------------------------------------------- back
// One push back in, a thousand times closer, to the first pixel: gold now.
// The legend returns with two rows lit, its class on the ground and on the map.
export function back(ctx) {
  const { tl, T, scene } = ctx;
  const g = world(ctx);
  const l = g.L.back;
  const leg = legend(scene);
  const tIn = Math.max(g.zooms[3].end, T.word(l, "still") - 0.1);
  M.appear(tl, leg.head, tIn, { dur: 0.4, y: 10 });
  leg.rows.forEach((r, k) => M.appear(tl, r.row, tIn + 0.05 + k * 0.05, { dur: 0.4, y: 10 }));
  const tag = (k, s, colour) => {
    const e = div(scene, s, 1500, LEG.y + k * LEG.step + 6, { ...KICK, color: colour });
    hidden(e);
    return e;
  };
  const onGround = pointer(scene, 6, gold), groundTag = tag(6, "On the ground", gold);
  const tGround = T.word(l, "market");
  tl.to(onGround, { scaleX: 1 }, tGround, { dur: 0.4, ease: "out-cubic" });
  tl.to(leg.rows[6].label, { fontWeight: 500 }, tGround, { dur: 0.01 });
  M.appear(tl, groundTag, tGround + 0.1, { dur: 0.4, y: 0 });
  const onMap = pointer(scene, 2, ink), mapTag = tag(2, "On the map", ink);
  const tMap = T.word(l, "pasture");
  tl.to(onMap, { scaleX: 1 }, tMap - 0.1, { dur: 0.4, ease: "out-cubic" });
  tl.to(leg.rows[2].label, { fontWeight: 500 }, tMap - 0.1, { dur: 0.01 });
  const lit = M.el("div", {}, leg.rows[2].sw);
  Object.assign(lit.style, { position: "absolute", inset: "-2px", boxSizing: "border-box", border: `5px solid ${ink}` });
  hidden(lit);
  tl.to(lit, { opacity: 1 }, tMap - 0.1, { dur: 0.2 });
  M.appear(tl, mapTag, tMap, { dur: 0.4, y: 0 });
  return [...leg.els, onGround, onMap, groundTag, mapTag, g.map.el, g.again, ...g.years];
}
