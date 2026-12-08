// Below the Mapping Unit, Explained: the district the video draws. A seeded,
// illustrative map in Landsat pixels (1 unit = 30 m), built so that the areas
// it shows are the paper's (slop-paper-the-rarest-land-cover-t502o7):
//
//   district                       1,180 km²                 1,311,111 px
//   small-plot horticulture 2004   2,240 ha per pixel          24,889 px
//     in patches under 1 ha        630 ha (28%), the filter's   7,000 px
//   small-plot horticulture 2024   1,820 ha per pixel          20,222 px
//     in patches under 1 ha        970 ha (53%)                10,778 px
//
// with the 1 ha minimum mapping unit at 11 pixels, the area-weighted median
// patch at 18 px (1.6 ha) in 2004 and 9 px (0.8 ha) in 2024, and the paper's
// own case at the centre: a market garden of 3 ha (33 px) that is three plots
// of 9 px by 2024, beside a twin of about 3 ha (35 px) that is four plots of
// 6 px (the paper's "three or four smaller plots"). The twin stands in for one
// of the district's other 35 px holdings, so the totals are unchanged.
// `node world.js` prints the totals this file reaches.
//
// A patch is { r, n, small, fate, kids, rest, d }: `r` its 2004 footprint as
// rects [x, y, w, h], `n` its pixels, `small` under the unit in 2004, `fate`
// 0 unchanged, 1 gone by 2024, 2 subdivided into `kids` ([x, y, w, h, small])
// with `rest` (the new tracks, and a dwelling) no longer the class.

const UNIT = 11; // pixels in 1 ha, as the paper counts them

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let z = a;
    z = Math.imul(z ^ (z >>> 15), z | 1);
    z ^= z + Math.imul(z ^ (z >>> 7), z | 61);
    return ((z ^ (z >>> 14)) >>> 0) / 4294967296;
  };
}

// the district, in fractions of its bounding box: a shire's mix of survey
// lines and a ragged edge, its north-west corner cut square
const POLY = [
  [0.02, 0.17], [0.27, 0.17], [0.27, 0.02], [0.7, 0.02], [0.74, 0.1], [0.98, 0.13],
  [1.0, 0.55], [0.91, 0.62], [0.93, 0.95], [0.56, 1.0], [0.5, 0.9], [0.2, 0.93],
  [0.12, 0.8], [0.0, 0.62],
];
const ASPECT = 0.66;
const AREA = 1311111; // 1,180 km² in 900 m² pixels

const shoelace = (p) =>
  Math.abs(p.reduce((a, [x, y], i) => a + x * p[(i + 1) % p.length][1] - y * p[(i + 1) % p.length][0], 0)) / 2;

const inside = (p, x, y) => {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [xi, yi] = p[i], [xj, yj] = p[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
};

// a smooth line through control points (Catmull-Rom), with a meander laid over it
function creek(ctrl, r, step = 4) {
  const pts = [];
  for (let i = 0; i < ctrl.length - 1; i++) {
    const p0 = ctrl[Math.max(0, i - 1)], p1 = ctrl[i], p2 = ctrl[i + 1], p3 = ctrl[Math.min(ctrl.length - 1, i + 2)];
    const len = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
    const n = Math.max(2, Math.round(len / step));
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      pts.push([0, 1].map((a) =>
        0.5 * (2 * p1[a] + (p2[a] - p0[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t2 + (3 * p1[a] - p0[a] - 3 * p2[a] + p3[a]) * t3),
      ));
    }
  }
  pts.push(ctrl.at(-1));
  const waves = [0, 1, 2].map(() => ({ k: (2 * Math.PI) / (50 + r() * 110), a: 2 + r() * 4, ph: r() * 7 }));
  let s = 0;
  return pts.map((p, i) => {
    const q = pts[Math.min(pts.length - 1, i + 1)], o = pts[Math.max(0, i - 1)];
    const dx = q[0] - o[0], dy = q[1] - o[1], L = Math.hypot(dx, dy) || 1;
    if (i) s += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]);
    const edge = Math.min(1, i / 8, (pts.length - 1 - i) / 8); // the ends stay put, so a confluence meets
    const w = edge * waves.reduce((a, v) => a + v.a * Math.sin(v.k * s + v.ph), 0);
    return [p[0] - (dy / L) * w, p[1] + (dx / L) * w];
  });
}

// an irregular blob round (cx, cy)
function blob(r, cx, cy, rad, n = 14) {
  const ph = r() * 7, ph2 = r() * 7;
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * 2 * Math.PI;
    const k = rad * (0.78 + 0.22 * Math.sin(2 * a + ph) + 0.14 * Math.sin(3 * a + ph2) + 0.1 * (r() - 0.5));
    return [cx + k * Math.cos(a) * 1.25, cy + k * Math.sin(a)];
  });
}

// ---- how a holding subdivides: [w, h, kids, rest], kids as [x, y, w, h]
const cols = (h, xs, w) => xs.map((x) => [x, 0, w, h]);
const quad = (a, b) => [[0, 0, a, b], [a + 1, 0, a, b], [0, b + 1, a, b], [a + 1, b + 1, a, b]];
const cross = (w, h, a, b) => [[a, 0, 1, h], [0, b, a, 1], [a + 1, b, w - a - 1, 1]];
const SPLITS = {
  // into plots under the unit
  s33: [11, 3, cols(3, [0, 4, 8], 3), [[3, 0, 1, 3], [7, 0, 1, 3]]], // the paper's case: 3 ha, three plots
  s21: [7, 3, cols(3, [0, 4], 3), [[3, 0, 1, 3]]],
  s35: [7, 5, quad(3, 2), cross(7, 5, 3, 2)],
  s45: [9, 5, quad(4, 2), cross(9, 5, 4, 2)],
  s25: [5, 5, quad(2, 2), cross(5, 5, 2, 2)],
  s30: [10, 3, [[0, 0, 3, 3], [4, 0, 3, 3], [8, 0, 2, 3]], [[3, 0, 1, 3], [7, 0, 1, 3]]],
  s33d: [11, 3, cols(3, [0, 8], 3), [[3, 0, 5, 3]]], // and the occasional dwelling
  s15: [5, 3, cols(3, [0, 3], 2), [[2, 0, 1, 3]]],
  // into plots still at or over it
  g36: [9, 4, cols(4, [0, 5], 4), [[4, 0, 1, 4]]],
  g44: [11, 4, cols(4, [0, 4, 8], 3), [[3, 0, 1, 4], [7, 0, 1, 4]]],
  g28: [7, 4, cols(4, [0, 4], 3), [[3, 0, 1, 4]]],
  g27: [9, 3, cols(3, [0, 5], 4), [[4, 0, 1, 3]]],
};
const QUOTA = { s33: 59, s21: 49, s35: 25, s45: 20, s25: 16, s30: 20, s33d: 10, s15: 10, g36: 12, g44: 10, g28: 10, g27: 10 };

// a patch of n pixels as a w x h block with its last row cut short
function shape(n, r) {
  const hs = n <= 4 ? [1, 2] : n <= 10 ? [2, 2, 3] : n <= 17 ? [2, 3, 3] : n <= 30 ? [3, 3, 4] : [3, 4, 4, 5];
  let h = hs[Math.floor(r() * hs.length)];
  if (n === 3 && h === 2) h = 1;
  const w = Math.ceil(n / h), cut = w * h - n;
  return { w, h, cut };
}

export function makeWorld() {
  const r = rng(502);
  const WD = Math.round(Math.sqrt(AREA / (shoelace(POLY) * ASPECT)));
  const HD = Math.round(AREA / (shoelace(POLY) * WD));
  const poly = POLY.map(([x, y]) => [x * WD, y * HD]);
  const px = (c) => c.map(([x, y]) => [x * WD, y * HD]);

  const creeks = [
    creek(px([[-0.03, 0.41], [0.12, 0.46], [0.27, 0.4], [0.42, 0.47], [0.58, 0.44], [0.72, 0.36], [0.86, 0.3], [1.03, 0.33]]), r),
    creek(px([[0.27, 1.03], [0.34, 0.86], [0.46, 0.76], [0.5, 0.62], [0.56, 0.52], [0.58, 0.44]]), r),
  ];
  // the regional city the district is the fringe of, on its eastern edge, and
  // the residential estates spreading out from it (each larger by 2024)
  const city = px([[0.87, 0.115], [0.98, 0.13], [1.0, 0.52], [0.93, 0.5], [0.9, 0.4], [0.84, 0.36], [0.86, 0.24], [0.83, 0.17]]);

  // ---- the hero: a 3 ha market garden north of the first creek
  const at = creeks[0].reduce((b, p) => (Math.abs(p[0] - 0.41 * WD) < Math.abs(b[0] - 0.41 * WD) ? p : b));
  const garden = [Math.round(at[0]) - 5, Math.round(at[1]) - 13, 11, 3];
  const hero = [garden[0] + 5, garden[1] + 1];
  const stray = [garden[0] - 4, garden[1] + 4, 2, 2];
  const twin = [hero[0] + 7, hero[1] - 3]; // the four-plot garden beside it
  const keep = [hero[0] - 18, hero[1] - 9, 37, 19]; // nothing else inside the closest view

  const distTo = (x, y) => {
    let best = 1e9;
    for (const c of creeks) for (let i = 0; i < c.length; i += 2) best = Math.min(best, Math.hypot(c[i][0] - x, c[i][1] - y));
    return best;
  };
  const woods = [], estates = [];
  for (let tries = 0; woods.length < 16 && tries < 4000; tries++) {
    const x = r() * WD, y = r() * HD, rad = 22 + r() * 46;
    if (!inside(poly, x, y) || inside(city, x, y) || distTo(x, y) < rad * 1.3 + 60) continue;
    if (woods.some((w) => Math.hypot(w.c[0] - x, w.c[1] - y) < w.rad + rad + 20)) continue;
    woods.push({ c: [x, y], rad, p: blob(r, x, y, rad) });
  }
  for (let tries = 0; estates.length < 11 && tries < 6000; tries++) {
    const x = (0.45 + 0.5 * r()) * WD, y = r() * HD, rad = 10 + r() * 16;
    const d = distTo(x, y);
    if (!inside(poly, x, y) || inside(city, x, y) || d < rad * 1.6 + 46 || d > 260) continue;
    if ([...woods, ...estates].some((w) => Math.hypot(w.c[0] - x, w.c[1] - y) < w.rad * 1.7 + rad * 1.7 + 14)) continue;
    const seed = Math.floor(r() * 1e6);
    estates.push({ c: [x, y], rad, p: blob(rng(seed), x, y, rad, 10), q: blob(rng(seed), x, y, rad * 1.55, 10) });
  }

  // ---- the inventory, by quota (pixels)
  const want = [];
  const add = (n, kind, fate, split) => want.push({ n, kind, fate, split });
  let kidsSmall = 0, kidsBig = 0, splitSmall = 0, splitBig = 0;
  for (const [k, q] of Object.entries(QUOTA)) {
    const [w, h, kids] = SPLITS[k];
    const sum = kids.reduce((a, c) => a + c[2] * c[3], 0);
    for (let i = 0; i < q; i++) add(w * h, "split", 2, k);
    if (k[0] === "s") (kidsSmall += q * sum), (splitSmall += q * w * h);
    else (kidsBig += q * sum), (splitBig += q * w * h);
  }
  // the hero is one more s33
  kidsSmall += 27;
  splitSmall += 33;
  const BIG04 = 17889, SMALL04 = 7000, BIG24 = 9444, SMALL24 = 10778;
  const stayBig = BIG24 - kidsBig; // whole in both years
  const lostBig = BIG04 - splitSmall - splitBig - stayBig;
  const staySmall = SMALL24 - kidsSmall;
  const lostSmall = SMALL04 - staySmall;
  // sizes: the mid band (11 to 17 px), a block of 18 px patches that carries
  // the 2004 median, and the larger holdings, up to about 5 ha
  const fill = (total, sizes, fate) => {
    let left = total;
    while (left > 0) {
      let n = sizes();
      if (left - n < 3 && left - n !== 0) n = left; // never strand a remainder too small to draw
      n = Math.min(n, left);
      add(n, "whole", fate);
      left -= n;
    }
  };
  const pick = (a, b) => () => a + Math.floor(r() * (b - a + 1));
  const midShare = 4250 / (stayBig + lostBig), m18 = 1620 / (stayBig + lostBig);
  for (const [tot, fate] of [[stayBig, 0], [lostBig, 1]]) {
    const mid = Math.round(tot * midShare), e18 = Math.round((tot * m18) / 18) * 18;
    fill(mid, pick(11, 17), fate);
    fill(e18, () => 18, fate);
    fill(tot - mid - e18, pick(19, 54), fate);
  }
  // small patches: 4 px for the stray one beside the hero, a block at 9 and
  // at 10 px, the rest 3 to 8
  fill(900, () => 9, 0);
  fill(500, () => 10, 0);
  fill(staySmall - 1400 - 4, pick(3, 8), 0);
  fill(lostSmall, pick(3, 8), 1);

  // ---- placement along the two creek flats
  const occ = new Uint8Array((WD + 2) * (HD + 2));
  const free = (x, y, w, h) => {
    if (x < 2 || y < 2 || x + w > WD - 2 || y + h > HD - 2) return false;
    for (let j = y - 1; j <= y + h; j++) for (let i = x - 1; i <= x + w; i++) if (occ[j * WD + i]) return false;
    return true;
  };
  const mark = (x, y, w, h) => {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) occ[j * WD + i] = 1;
  };
  const hit = (a, x, y, w, h) => x < a[0] + a[2] && x + w > a[0] && y < a[1] + a[3] && y + h > a[1];
  // keep the creek's own cells clear
  for (const c of creeks) for (const [x, y] of c) if (x > 1 && y > 1 && x < WD - 2 && y < HD - 2) mark(Math.round(x) - 1, Math.round(y) - 1, 2, 2);

  const density = creeks.map((c) => {
    const w = [0, 1, 2].map(() => ({ k: (2 * Math.PI) / (120 + r() * 260), ph: r() * 7 }));
    return (i) => 0.55 + 0.45 * Math.max(-1, Math.min(1, w.reduce((a, v) => a + Math.sin(v.k * i * 4 + v.ph), 0) / 1.6));
  });
  const lens = creeks.map((c) => c.length);
  const spot = (reach, w, h) => {
    for (let tries = 0; tries < 400; tries++) {
      const ci = r() * (lens[0] + lens[1]) < lens[0] ? 0 : 1, c = creeks[ci];
      const i = 1 + Math.floor(r() * (c.length - 2));
      if (r() > density[ci](i)) continue;
      const dx = c[i + 1][0] - c[i - 1][0], dy = c[i + 1][1] - c[i - 1][1], L = Math.hypot(dx, dy) || 1;
      const flip = Math.abs(dy) > Math.abs(dx) * 1.2; // long side along the creek
      const [pw, ph] = flip ? [h, w] : [w, h];
      const off = (3 + Math.pow(r(), 1.5) * reach) * (r() < 0.5 ? -1 : 1);
      const x = Math.round(c[i][0] - (dy / L) * off - pw / 2), y = Math.round(c[i][1] + (dx / L) * off - ph / 2);
      if (!inside(poly, x + pw / 2, y + ph / 2) || inside(city, x + pw / 2, y + ph / 2)) continue;
      if (hit(keep, x - 1, y - 1, pw + 2, ph + 2) || !free(x, y, pw, ph)) continue;
      mark(x, y, pw, ph);
      return { x, y, flip };
    }
    return null;
  };

  const patches = [];
  const push = (p) => patches.push({ ...p, d: r() });
  const split = (k, x, y, flip) => {
    const [w, h, kids, rest] = SPLITS[k];
    const tr = ([a, b, c, e]) => (flip ? [x + b, y + a, e, c] : [x + a, y + b, c, e]);
    return {
      r: [flip ? [x, y, h, w] : [x, y, w, h]],
      split: k,
      n: w * h,
      small: false,
      fate: 2,
      kids: kids.map((c) => [...tr(c), c[2] * c[3] < UNIT]),
      rest: rest.map(tr),
    };
  };
  mark(...garden);
  mark(...stray);
  mark(...twin, 7, 5);
  push({ ...split("s33", garden[0], garden[1], false), tag: "hero" });
  push({ r: [stray], n: 4, small: true, fate: 0, kids: [], rest: [], tag: "stray" });

  let missed = 0;
  want.sort((a, b) => b.n - a.n);
  for (const q of want) {
    if (q.kind === "split") {
      const [w, h] = SPLITS[q.split];
      const s = spot(26, w, h) ?? spot(60, w, h);
      if (!s) { missed += q.n; continue; }
      push(split(q.split, s.x, s.y, s.flip));
      continue;
    }
    const { w, h, cut } = shape(q.n, r);
    const small = q.n < UNIT;
    const s = spot(small && r() < 0.45 ? 95 : 28, w, h) ?? spot(140, w, h);
    if (!s) { missed += q.n; continue; }
    const [pw, ph] = s.flip ? [h, w] : [w, h];
    // the cut comes off the end of the last row (or column, when turned)
    const rects = cut === 0
      ? [[s.x, s.y, pw, ph]]
      : s.flip
        ? [[s.x, s.y, pw - 1, ph], [s.x + pw - 1, s.y, 1, ph - cut]]
        : [[s.x, s.y, pw, ph - 1], [s.x, s.y + ph - 1, pw - cut, 1]];
    push({ r: rects.filter((q) => q[2] > 0 && q[3] > 0), n: q.n, small, fate: q.fate, kids: [], rest: [] });
  }

  // the twin replaces the last 35 px holding placed, after placement, so the
  // seeded draw of everything else is untouched
  const swap = patches.findLastIndex((p) => p.split === "s35" && !p.tag);
  patches.splice(swap, 1);
  patches.push({ ...split("s35", twin[0], twin[1], false), tag: "twin", d: 0.5 });

  return { W: WD, H: HD, poly, creeks, city, woods, estates, patches, garden, hero, stray, twin, missed };
}

// the totals a patch list reaches, in pixels (and the area-weighted medians)
export function tally(patches) {
  const y04 = patches.map((p) => p.n);
  const y24 = patches.flatMap((p) => (p.fate === 0 ? [p.n] : p.fate === 2 ? p.kids.map((k) => k[2] * k[3]) : []));
  const sum = (a) => a.reduce((x, y) => x + y, 0);
  const median = (a) => {
    const s = [...a].sort((x, y) => x - y), half = sum(s) / 2;
    let acc = 0;
    for (const n of s) if ((acc += n) >= half) return n;
  };
  const of = (a) => ({ px: sum(a), under: sum(a.filter((n) => n < UNIT)), patches: a.length, median: median(a) });
  return { 2004: of(y04), 2024: of(y24) };
}

if (typeof process !== "undefined" && process.argv[1]?.endsWith("world.js")) {
  const w = makeWorld();
  const t = tally(w.patches);
  console.log(`district ${w.W} x ${w.H} px, ${Math.round(shoelace(w.poly))} px (${(shoelace(w.poly) * 0.0009).toFixed(1)} km²)`);
  for (const y of [2004, 2024]) {
    const a = t[y];
    console.log(`${y}: ${a.px} px = ${(a.px * 0.09).toFixed(0)} ha in ${a.patches} patches; under the unit ${a.under} px = ${(a.under * 0.09).toFixed(0)} ha (${((100 * a.under) / a.px).toFixed(1)}%); median ${a.median} px = ${(a.median * 0.09).toFixed(2)} ha`);
  }
  console.log(`unplaced ${w.missed} px; hero ${w.hero}; garden ${w.garden}; woods ${w.woods.length}; estates ${w.estates.length}`);
}
