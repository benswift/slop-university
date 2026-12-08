// Past the Roots, explained: four scenes on one drawing, a vertical section of
// the paper's three irrigated treatments from the sprinklers to the water table
// 2.84 m below. The first scene builds the whole section (a little over four
// frames high) and the others only add to its timeline, so the camera makes one
// descent and one climb with no cut between scenes; the last scene hands the
// drawing back to the engine to clear.
//
// Depth is to scale, PXM px to the metre, and so is water: a millimetre of
// water is PXM / 1000 px wherever it is drawn, as the height of a slab on the
// surface, the width of a band in the soil, the rise of the water table and the
// gold slab of recharge inside that rise. Across the page the section is
// schematic. Every figure is the paper's (Table 1, "Water-table response",
// "Sprouting"); the crowns, roots and sprinklers are illustrative, and each
// column's five plants carry its mean shoots per plant.
import * as M from "./kit/motion/motion.js";

const PXM = 2000; // px per metre of depth
const mm = (v) => (v * PXM) / 1000;
const WT = 2.84; // depth to water before the irrigation, m
const SPLIT = 2.24; // where the part still held leaves the band (the paper gives the interval, 90 cm to 2.8 m)
const HELD_AT = 2.42;
const XT = 152; // the depth tape
const COLX = [175, 477, 779];
const CW = 280;
const FLOW = 150; // px/s, the marks inside a band

// Table 1 (mm, means of four plots), the peak rises (mm), the days to arrival
// and to peak, and shoots per plant on day 26 as five plants (2.4, 2.6, 2.6)
const COLS = [
  {
    nom: 25,
    applied: 24.1,
    storage: 15.9,
    evap: 7.4,
    below: 0.8,
    held: 0,
    recharge: 2.0,
    pct: 8,
    rise: 18,
    arrive: 3.1,
    peak: 5.8,
    shoots: [2, 3, 2, 3, 2],
  },
  {
    nom: 50,
    applied: 49.3,
    storage: 24.8,
    evap: 8.9,
    below: 15.6,
    held: 4.0,
    recharge: 11.6,
    pct: 24,
    rise: 105,
    arrive: 1.6,
    peak: 3.4,
    shoots: [3, 2, 3, 3, 2],
  },
  {
    nom: 75,
    applied: 73.8,
    storage: 27.6,
    evap: 9.6,
    below: 36.6,
    held: 7.8,
    recharge: 28.8,
    pct: 39,
    rise: 262,
    arrive: 0.9,
    peak: 2.1,
    shoots: [3, 3, 2, 2, 3],
  },
];

const INK = "var(--video-text)";
const INK2 = "var(--video-text-2)";
const GOLD = "var(--video-accent)";
const GROUND = "var(--video-ground)";
const RULE = "var(--rule)";
const MUTED = "var(--muted)";
const HAIR = "var(--hairline)";
const TONE = "color-mix(in srgb, var(--video-text) 24%, var(--video-ground))";
const FLECK = "color-mix(in srgb, var(--video-text) 44%, var(--video-ground))";

let Wd = null; // the drawing: built by `surface`, shared by the scenes after it

const ph = (t, t0, dur, e = "out-cubic") =>
  M.ease(e)(dur > 0 ? M.clamp((t - t0) / dur, 0, 1) : t < t0 ? 0 : 1);

// a value that moves between keyed states, each an eased move from wherever
// the last one left it; keys may be added by any scene, in any order
function mkTrack(v0) {
  const keys = [];
  let sorted = true;
  return {
    key(t, v, dur = 0.6, e = "out-cubic") {
      keys.push([t, v, dur, e]);
      sorted = false;
      return this;
    },
    at(t) {
      if (!sorted) {
        keys.sort((p, q) => p[0] - q[0]);
        sorted = true;
      }
      let v = v0;
      for (const [ti, vi, dur, e] of keys) {
        if (t <= ti) break;
        v = M.lerp(v, vi, ph(t, ti, dur, e));
      }
      return v;
    },
  };
}

const lagOf = (k) => [0.55, 0.4, 0][k]; // the largest watering is named; the others follow it

// ------------------------------------------------------------------ the build
function build({ tl, A, W, H, scene, img }) {
  const yI = Math.round(H * 0.7); // the index line: where the gauge reads
  const SKY = yI - 254;
  const Y = (d) => SKY + d * PXM;
  const G = Y(0);
  const BOTTOM = Y(WT) + (H - yI) + 60;
  const stops = { A: (yI - SKY) / PXM, B1: 0.42, B2: 0.9, D: WT };

  const root = M.layer(scene, 0, 0);
  M.set(root, { opacity: 0 });
  const svg = M.svg("svg", { width: W, height: H, viewBox: `0 0 ${W} ${H}` }, root);
  Object.assign(svg.style, { position: "absolute", left: "0", top: "0", overflow: "hidden" });
  const defs = M.svg("defs", {}, svg);
  const world = M.svg("g", {}, svg);
  const fixed = M.svg("g", {}, svg);
  const g = (parent = world) => M.svg("g", {}, parent);

  const rect = (parent, x, y, w, h, style) =>
    M.svg("rect", { x, y, width: Math.max(0, w), height: Math.max(0, h), style }, parent);
  const line = (parent, x1, y1, x2, y2, style) => M.svg("line", { x1, y1, x2, y2, style }, parent);
  const stroke = (parent, d, width, paint) =>
    M.svg(
      "path",
      { d, fill: "none", stroke: paint, "stroke-width": width, "stroke-linecap": "butt" },
      parent,
    );
  const txt = (
    parent,
    x,
    y,
    s,
    { size = 42, weight = 500, anchor = "start", fill = INK, halo = false, rot = 0 } = {},
  ) => {
    const t = M.svg(
      "text",
      { x, y, "text-anchor": anchor, "font-size": size, "font-weight": weight, text: s },
      parent,
    );
    t.style.fill = fill;
    t.style.fontVariantNumeric = "tabular-nums";
    if (halo)
      Object.assign(t.style, {
        paintOrder: "stroke",
        stroke: GROUND,
        strokeWidth: "10px",
        strokeLinejoin: "round",
      });
    if (rot) t.setAttribute("transform", `rotate(${rot} ${x} ${y})`);
    return t;
  };
  const hidden = (el) => {
    M.set(el, { opacity: 0 });
    return el;
  };

  // ---- the ground's textures, the house stipple: loamy sand, sandy loam,
  // sand and fine gravel, and the water marks of the saturated zone
  const pattern = (id, w, h) =>
    M.svg("pattern", { id, width: w, height: h, patternUnits: "userSpaceOnUse" }, defs);
  const scatter = (n, w, h, seed, pad) =>
    Array.from({ length: n }, (_, i) => [
      pad + M.hash(seed + i * 2.13) * (w - 2 * pad),
      pad + M.hash(seed + 71 + i * 3.71) * (h - 2 * pad),
      M.hash(seed + 133 + i * 1.37),
    ]);
  const pAp = pattern("pr-ap", 180, 180);
  for (const [x, y] of scatter(22, 180, 180, 3, 5))
    M.svg("circle", { cx: x.toFixed(1), cy: y.toFixed(1), r: 1.8, style: `fill: ${MUTED}` }, pAp);
  const pBw = pattern("pr-bw", 180, 180);
  for (const [x, y] of scatter(14, 180, 180, 17, 5))
    M.svg("circle", { cx: x.toFixed(1), cy: y.toFixed(1), r: 1.8, style: `fill: ${MUTED}` }, pBw);
  for (const [x, y, r] of scatter(10, 180, 180, 29, 12)) {
    const a = r * Math.PI;
    line(
      pBw,
      (x - 6 * Math.cos(a)).toFixed(1),
      (y - 6 * Math.sin(a)).toFixed(1),
      (x + 6 * Math.cos(a)).toFixed(1),
      (y + 6 * Math.sin(a)).toFixed(1),
      `stroke: ${MUTED}; stroke-width: 1.8; stroke-linecap: round`,
    );
  }
  const pGr = pattern("pr-gr", 220, 220);
  for (const [x, y, r] of scatter(11, 220, 220, 41, 14))
    M.svg(
      "circle",
      {
        cx: x.toFixed(1),
        cy: y.toFixed(1),
        r: (4 + 5 * r).toFixed(1),
        style: `fill: none; stroke: ${MUTED}; stroke-width: 1.8`,
      },
      pGr,
    );
  for (const [x, y] of scatter(16, 220, 220, 53, 5))
    M.svg("circle", { cx: x.toFixed(1), cy: y.toFixed(1), r: 1.8, style: `fill: ${MUTED}` }, pGr);
  const pSat = pattern("pr-sat", 150, 84);
  for (const [x, y] of [
    [14, 16],
    [88, 44],
    [40, 70],
  ])
    line(pSat, x, y, x + 30, y, `stroke: ${MUTED}; stroke-width: 2.4; stroke-linecap: round`);
  // the marks that run down a band (and up an evaporating strand)
  const flowTile = (id) => {
    const p = pattern(id, 36, 60);
    for (const [x, y] of [
      [9, 6],
      [27, 36],
    ])
      line(p, x, y, x, y + 18, `stroke: ${FLECK}; stroke-width: 2.6; stroke-linecap: round`);
    return p;
  };
  const flowDn = flowTile("pr-flow-dn");
  const flowUp = flowTile("pr-flow-up");

  // ---- the ground
  const soil = g();
  rect(soil, XT, Y(0), W - XT, Y(0.35) - Y(0), "fill: url(#pr-ap)");
  rect(soil, XT, Y(0.35), W - XT, Y(1.1) - Y(0.35), "fill: url(#pr-bw)");
  rect(soil, XT, Y(1.1), W - XT, BOTTOM - Y(1.1), "fill: url(#pr-gr)");
  rect(soil, XT, Y(WT), W - XT, BOTTOM - Y(WT), "fill: url(#pr-sat)");
  for (const d of [0.35, 1.1])
    line(soil, XT, Y(d), W, Y(d), `stroke: ${MUTED}; stroke-width: 2; stroke-dasharray: 10 10`);
  line(soil, XT, Y(0.9), W, Y(0.9), `stroke: ${RULE}; stroke-width: 2.5; stroke-dasharray: 18 10`);
  line(soil, XT, Y(WT), W, Y(WT), `stroke: ${INK}; stroke-width: 3.5`);

  const rootsG = g();
  M.set(rootsG, { opacity: 0.55 });
  const bandsG = g();
  const moundsG = g();
  const panelG = g();
  const labelsG = g();
  const aboveG = g();
  line(world, XT, G, W, G, `stroke: ${INK}; stroke-width: 4`);
  const plantsG = g();
  const tapeG = g();

  // ---- the depth tape down the left edge; its labels give way to the gauge
  // as they pass the index line (`dodge`, read in the draw)
  const dodge = [];
  const tapeLabel = (y0, y1) => {
    const w = M.svg("g", {}, tapeG);
    dodge.push([w, y0, y1]);
    return w;
  };
  line(tapeG, XT, G, XT, BOTTOM, `stroke: ${INK}; stroke-width: 3`);
  for (let i = 0; i <= 64; i++) {
    const len = i % 10 === 0 ? 26 : i % 5 === 0 ? 17 : 9;
    line(tapeG, XT - len, Y(i * 0.05), XT, Y(i * 0.05), `stroke: ${INK}; stroke-width: 2`);
  }
  const tapeNum = (d, s, weight) =>
    txt(tapeLabel(Y(d) - 20, Y(d) + 20), XT - 32, Y(d) + 12, s, {
      size: 34,
      weight,
      anchor: "end",
    });
  for (const d of [0.5, 1, 1.5, 2, 2.5, 3]) tapeNum(d, d.toFixed(1), 400);
  tapeNum(0.9, "0.9", 600);
  tapeNum(WT, "2.84", 600);
  const horizon = (d, s) => {
    const half = s.length * 10 + 8; // half the label's run, at 34 px
    const t = txt(tapeLabel(Y(d) - half, Y(d) + half), 38, Y(d), s, {
      size: 34,
      weight: 400,
      anchor: "middle",
      rot: -90,
    });
    M.set(t, { opacity: 0.5 });
    return t;
  };
  const apLabel = horizon(0.25, "Ap · loamy sand");
  const bwLabel = horizon(0.51, "Bw · sandy loam");
  for (const d of [1.52, 2.05, 2.52]) horizon(d, "Sand and fine gravel");

  // ---- the three plots
  const cols = COLS.map((c, k) => {
    const x0 = COLX[k];
    const cx = x0 + CW / 2;
    const main = k === 2;
    const num = { size: 42, weight: main ? 600 : 500, fill: main ? INK : INK2, halo: true };
    // the band's strands, left to right: storage, what passes 90 cm, evaporation
    const a = Math.round(mm(c.applied));
    const e = Math.round(mm(c.evap));
    const r = Math.max(2, Math.round(mm(c.below)));
    const st = a - e - r;
    const xl = Math.round(cx - a / 2);
    const hd = Math.round(mm(c.held));
    const rc = hd ? r - hd : Math.round(mm(c.recharge));
    const xs = xl + st / 2;
    const xr = xl + st + r / 2;
    const xe = xl + st + r + e / 2;
    const xg = hd ? xl + st + hd + rc / 2 : xr;
    const col = { c, k, x0, cx };

    // five crowns, cut back, with their roots in the top 90 cm
    col.shoots = [];
    c.shoots.forEach((n, i) => {
      const x = x0 + 28 + 56 * i;
      for (let j = 0; j < 3; j++) {
        const seed = k * 100 + i * 10 + j;
        const depth = 0.46 + 0.4 * M.hash(seed + 0.5);
        let d = `M ${x + (j - 1) * 6} ${G + 3}`;
        let px = x + (j - 1) * 6;
        for (let s = 1; s <= 5; s++) {
          const y = G + (depth * PXM * s) / 5;
          const nx = x + (j - 1) * 6 + (M.hash(seed + s * 7.3) - 0.5) * 46 * (s / 5 + 0.3);
          const qx = px + (M.hash(seed + s * 1.7) - 0.5) * 30;
          d += ` Q ${qx.toFixed(1)} ${(y - (depth * PXM) / 10).toFixed(1)} ${nx.toFixed(1)} ${y.toFixed(1)}`;
          px = nx;
        }
        M.svg("path", { d, style: `fill: none; stroke: ${MUTED}; stroke-width: 1.6` }, rootsG);
      }
      M.svg(
        "path",
        {
          d: `M ${x - 15} ${G} Q ${x} ${G - 20} ${x + 15} ${G} Z`,
          style: `fill: ${GROUND}; stroke: ${INK}; stroke-width: 3; stroke-linejoin: round`,
        },
        plantsG,
      );
      for (const [dx, tx, h] of [
        [-6, -10, 22],
        [0, 0, 28],
        [6, 10, 20],
      ])
        line(plantsG, x + dx, G - 8, x + tx, G - 8 - h, `stroke: ${INK}; stroke-width: 4`);
      const fan = n === 2 ? [-0.24, 0.22] : [-0.3, 0.02, 0.28];
      fan.forEach((ang, j) => {
        const h = 96 + 30 * M.hash(k * 37 + i * 11 + j * 5.1) + (ang === 0.02 ? 16 : 0);
        const bx = x + ang * 20;
        const by = G - 26;
        const tx = bx + h * Math.sin(ang);
        const ty = by - h * Math.cos(ang);
        const mx = (bx + tx) / 2;
        const my = (by + ty) / 2;
        const nx = Math.cos(ang);
        const ny = Math.sin(ang);
        const side = ang < 0 ? -1 : 1;
        const p = M.svg(
          "path",
          {
            d:
              `M ${bx.toFixed(1)} ${by} Q ${(mx + side * nx * 17).toFixed(1)} ${(my + side * ny * 17).toFixed(1)} ${tx.toFixed(1)} ${ty.toFixed(1)}` +
              ` Q ${(mx - side * nx * 5).toFixed(1)} ${(my - side * ny * 5).toFixed(1)} ${bx.toFixed(1)} ${by}`,
            style: `fill: none; stroke: ${INK}; stroke-width: 3; stroke-linejoin: round; stroke-linecap: round`,
          },
          plantsG,
        );
        col.shoots.push(p);
      });
    });
    M.prepDraw(col.shoots);

    // the sprinkler at the plot's edge
    line(aboveG, x0 - 4, G, x0 - 4, G - 122, `stroke: ${INK}; stroke-width: 4`);
    rect(aboveG, x0 - 11, G - 132, 20, 12, `fill: ${INK}`);
    col.arcs = [
      [70, 150],
      [162, 196],
      [252, 226],
    ].map(([dx, rise]) =>
      hidden(
        M.svg(
          "path",
          {
            d: `M ${x0 + 9} ${G - 126} Q ${x0 + dx / 2} ${G - 126 - 2 * rise} ${x0 + dx} ${G}`,
            style: `fill: none; stroke: ${INK}; stroke-width: 3.5; stroke-linecap: round; stroke-dasharray: 3 15`,
          },
          aboveG,
        ),
      ),
    );

    // the water on the surface: a slab as deep as the depth applied
    col.slab = rect(aboveG, x0, G, CW, 0, `fill: ${TONE}`);
    col.ghost = hidden(
      rect(
        aboveG,
        x0 + 1,
        G - a,
        CW - 2,
        a,
        `fill: none; stroke: ${RULE}; stroke-width: 2; stroke-dasharray: 9 8`,
      ),
    );
    const gs = Math.round(mm(c.recharge));
    col.slice = hidden(rect(aboveG, x0, G - gs, CW, gs, `fill: ${GOLD}`));
    col.head = hidden(
      txt(aboveG, cx, 215, `${c.nom} mm`, { size: 84, weight: 300, anchor: "middle" }),
    );
    col.nine = hidden(txt(aboveG, cx, 330, "9 days", { size: 72, weight: 300, anchor: "middle" }));
    col.pctTop = hidden(
      txt(aboveG, cx, G - 190, `${c.pct}%`, {
        size: 68,
        weight: 400,
        anchor: "middle",
        fill: GOLD,
      }),
    );
    col.applied = hidden(txt(labelsG, cx, G - 44, "0.0", { ...num, anchor: "middle" }));

    // the band in the soil, shown down to the wetting front
    const clip = M.svg("clipPath", { id: `pr-front-${k}` }, defs);
    col.clipRect = rect(clip, x0 - 60, G, CW + 120, 0, "");
    const bandG = M.svg("g", { "clip-path": `url(#pr-front-${k})` }, bandsG);
    const strand = (parent, d, w, paint = "url(#pr-flow-dn)") => {
      const tone = stroke(parent, d, w, TONE);
      return w >= 12 ? [tone, stroke(parent, d, w, paint)] : [tone];
    };
    const dx = 40;
    const sway = (x, d0, d1, d2) => {
      const y0 = Y(d0);
      const y1 = Y(d1);
      const h = (y1 - y0) / 2;
      return `C ${x} ${y0 + h} ${x - dx} ${y1 - h} ${x - dx} ${y1} L ${x - dx} ${Y(d2)}`;
    };
    strand(bandG, `M ${xs} ${G} L ${xs} ${Y(0.16)} ${sway(xs, 0.16, 0.3, 0.46)}`, st);
    col.evapDown = strand(bandG, `M ${xe} ${G} L ${xe} ${G + 50}`, e);
    if (hd) {
      const xh = xl + st + hd / 2;
      strand(bandG, `M ${xr} ${G} L ${xr} ${Y(SPLIT)}`, r);
      strand(bandG, `M ${xh} ${Y(SPLIT)} ${sway(xh, SPLIT, SPLIT + 0.12, HELD_AT)}`, hd);
      strand(bandG, `M ${xg} ${Y(SPLIT)} L ${xg} ${Y(WT)}`, rc);
      col.heldBar = hidden(
        rect(bandsG, xh - dx - hd / 2 - 6, Y(HELD_AT), hd + 12, 8, `fill: ${INK}`),
      );
      col.heldLabel = hidden(
        txt(labelsG, xh - dx - 4, Y(HELD_AT) + 52, c.held.toFixed(1), { ...num, anchor: "middle" }),
      );
    } else strand(bandG, `M ${xr} ${G} L ${xr} ${Y(WT)}`, r);
    col.stoBar = hidden(rect(bandsG, xs - dx - st / 2 - 6, Y(0.46), st + 12, 8, `fill: ${INK}`));
    col.stoLabel = hidden(
      txt(labelsG, xs - dx, Y(0.46) + 52, c.storage.toFixed(1), { ...num, anchor: "middle" }),
    );
    col.joinLabel = hidden(
      txt(labelsG, xl + st - 14, Y(0.9) + 54, c.below.toFixed(1), { ...num, anchor: "end" }),
    );

    // evaporation: the right-hand strand turns back up through the surface
    const rho = e / 2 + 12;
    const xu = xe + 2 * rho;
    col.evapUp = M.prepDraw(
      strand(
        bandsG,
        `M ${xe} ${G + 50} A ${rho} ${rho} 0 0 0 ${xu} ${G + 50} L ${xu} ${G - 118}`,
        e,
        "url(#pr-flow-up)",
      ),
    );
    col.evapArrow = hidden(
      M.svg(
        "path",
        {
          d: `M ${xu - e / 2 - 9} ${G - 118} L ${xu + e / 2 + 9} ${G - 118} L ${xu} ${G - 142} Z`,
          style: `fill: ${TONE}`,
        },
        bandsG,
      ),
    );
    col.evapLabel = hidden(
      txt(labelsG, xu, G - 154, c.evap.toFixed(1), { ...num, anchor: "middle" }),
    );

    // the part that reaches the water table, in gold, shown from goldTop down
    const gclip = M.svg("clipPath", { id: `pr-gold-${k}` }, defs);
    col.goldRect = rect(gclip, x0 - 60, Y(SPLIT), CW + 120, Y(WT) - Y(SPLIT), "");
    const goldG = M.svg("g", { "clip-path": `url(#pr-gold-${k})` }, bandsG);
    col.gold = hidden(stroke(goldG, `M ${xg} ${G} L ${xg} ${Y(WT)}`, hd ? rc : 4, GOLD));

    // at the water table: the rise, to scale, and the recharge inside it
    const mx = x0 + 8;
    const mw = CW - 16;
    col.mx = mx;
    col.mw = mw;
    col.mh = mm(c.rise);
    col.gh = Math.round(mm(c.recharge));
    col.mUnder = rect(moundsG, mx, Y(WT), mw, 0, `fill: ${GROUND}`);
    col.mGravel = rect(moundsG, mx, Y(WT), mw, 0, "fill: url(#pr-gr)");
    col.mSat = rect(moundsG, mx, Y(WT), mw, 0, "fill: url(#pr-sat)");
    col.mSlab = rect(moundsG, mx, Y(WT), mw, 0, `fill: ${GOLD}`);
    col.mEdge = M.svg(
      "path",
      { d: "", style: `fill: none; stroke: ${INK}; stroke-width: 3.5; stroke-linejoin: miter` },
      moundsG,
    );
    const inside = col.mh > 120;
    col.riseAt = inside ? 58 : -16; // the label's baseline, from the top of the rise
    col.riseLabel = hidden(
      txt(labelsG, inside ? cx : cx + 14, Y(WT), `+${c.rise} mm`, {
        size: inside ? 46 : 40,
        weight: main ? 600 : 500,
        anchor: inside ? "middle" : "start",
        halo: true,
      }),
    );
    col.peakLabel = hidden(
      txt(
        labelsG,
        inside ? cx : cx + 14,
        Y(WT) - col.mh + (inside ? 108 : -62),
        `day ${c.peak.toFixed(1)}`,
        { size: 38, weight: 400, anchor: inside ? "middle" : "start", fill: INK2, halo: true },
      ),
    );
    col.arrLabel = hidden(
      txt(labelsG, (hd ? xl + st + hd : xr - 2) - 14, Y(WT) - 22, `day ${c.arrive.toFixed(1)}`, {
        size: 38,
        weight: main ? 600 : 500,
        anchor: "end",
        halo: true,
      }),
    );
    col.value = hidden(
      txt(panelG, cx, Y(WT) + 84, `${c.recharge.toFixed(1)} mm`, {
        size: 48,
        weight: main ? 600 : 500,
        anchor: "middle",
      }),
    );
    col.pct = hidden(
      txt(panelG, cx, Y(WT) + 224, `${c.pct}%`, {
        size: 104,
        weight: 300,
        anchor: "middle",
        fill: GOLD,
      }),
    );

    col.grow = mkTrack(0);
    col.drain = mkTrack(1);
    col.frontT = mkTrack(0);
    col.front = (t) => col.frontT.at(t);
    col.goldTop = mkTrack(SPLIT);
    col.mound = mkTrack(0);
    col.gslab = mkTrack(0);
    return col;
  });

  // the row labels that have no column of their own, between the first two bands
  const heldNote = hidden(g(labelsG));
  txt(heldNote, 190, Y(HELD_AT) + 8, "Still held,", { size: 34, weight: 400, halo: true });
  txt(heldNote, 190, Y(HELD_AT) + 50, "90 cm–2.8 m", { size: 34, weight: 400, halo: true });
  const syNote = hidden(g(labelsG));
  txt(syNote, 190, Y(WT) - 668, "Specific yield", { size: 34, weight: 400, halo: true });
  txt(syNote, 190, Y(WT) - 600, "0.11", { size: 64, weight: 300, halo: true });

  // below the water table: the results, and the bore the water came from
  const panel = hidden(
    rect(
      panelG,
      XT + 16,
      Y(WT) + 28,
      W - XT - 34,
      232,
      `fill: ${GROUND}; stroke: ${HAIR}; stroke-width: 2`,
    ),
  );
  panelG.insertBefore(panel, panelG.firstChild);
  const farm = hidden(g(labelsG));
  txt(farm, 185, Y(WT) + 326, "Farm bore · 140 m up gradient", {
    size: 38,
    weight: 500,
    halo: true,
  });
  const farmLine = line(
    farm,
    185,
    Y(WT) + 376,
    1010,
    Y(WT) + 376,
    `stroke: ${INK}; stroke-width: 4; stroke-dasharray: 18 12`,
  );
  M.svg(
    "path",
    {
      d: `M 1010 ${Y(WT) + 362} L 1040 ${Y(WT) + 376} L 1010 ${Y(WT) + 390} Z`,
      style: `fill: ${INK}`,
    },
    farm,
  );

  // ---- fixed to the frame: the strip that names the quantity in view, and
  // the gauge on the index line
  rect(fixed, 0, 0, W, 92, `fill: ${GROUND}`);
  line(fixed, 0, 92, W, 92, `stroke: ${HAIR}; stroke-width: 2`);
  const gaugeG = hidden(g(fixed));
  rect(gaugeG, 6, yI - 28, 126, 56, `fill: ${GROUND}; stroke: ${RULE}; stroke-width: 2`);
  const gauge = txt(gaugeG, 69, yI + 12, "", { size: 34, weight: 600, anchor: "middle" });
  M.svg(
    "path",
    { d: `M 136 ${yI - 11} L ${XT} ${yI} L 136 ${yI + 11} Z`, style: `fill: ${GOLD}` },
    gaugeG,
  );

  const D = {
    root,
    tl,
    cols,
    stops,
    Y,
    G,
    cam: mkTrack(stops.A),
    gaugeG,
    rootsG,
    apLabel,
    bwLabel,
    heldNote,
    syNote,
    panel,
    farm,
    arcs: cols.flatMap((c) => c.arcs),
    tDrain: Infinity,
    tStop: Infinity,
    hudNow: null,
  };

  // the strip's title: the paper's own heading for what the figures in view are
  D.hud = (t, title) => {
    const el = hidden(txt(fixed, 30, 60, title, { size: 40, weight: 400 }));
    if (D.hudNow) tl.to(D.hudNow, { opacity: 0 }, t - 0.05, { dur: 0.2 });
    tl.to(el, { opacity: 1 }, t + 0.15, { dur: 0.3 });
    D.hudNow = el;
  };
  // a speaker's name and face, at the strip's right-hand end, while they speak
  D.chip = (id, tOn, tOff) => {
    const c = M.el("div", { class: "layer" }, root);
    Object.assign(c.style, {
      left: "30px",
      width: `${W - 60}px`,
      justifyContent: "flex-end",
      top: "12px",
      display: "flex",
      alignItems: "center",
      gap: "14px",
    });
    const name = M.el("div", { text: A.people[id]?.name ?? id }, c);
    Object.assign(name.style, { fontSize: "32px", fontWeight: "500", whiteSpace: "nowrap" });
    const face = img({ headshot: id });
    face.classList.add("headshot");
    Object.assign(face.style, { width: "68px", height: "68px", borderRadius: "50%" });
    c.appendChild(face);
    M.set(c, { opacity: 0 });
    tl.to(c, { opacity: 1 }, tOn, { dur: 0.3 });
    tl.to(c, { opacity: 0 }, tOff, { dur: 0.3 });
  };

  // ---- everything that is computed from t
  const set = (el, attrs) => {
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  };
  tl.draw((t) => {
    const d = D.cam.at(t);
    const off = yI - Y(d);
    world.setAttribute("transform", `translate(0 ${off.toFixed(2)})`);
    for (const [w, y0, y1] of dodge) {
      const gap = Math.max(y0 + off - (yI + 30), yI - 30 - (y1 + off));
      const inFrame = H - (y1 + off); // and are gone before the caption band
      w.setAttribute("opacity", M.clamp(Math.min(gap, inFrame) / 24, 0, 1).toFixed(3));
    }
    gauge.textContent = `${d.toFixed(2)} m`;
    const u = M.clamp(t - (D.tStop - 1), 0, 1);
    const phi =
      FLOW * (Math.max(0, M.clamp(t, D.tDrain, D.tStop - 1) - D.tDrain) + u - (u * u) / 2);
    flowDn.setAttribute("patternTransform", `translate(0 ${(phi % 60).toFixed(2)})`);
    flowUp.setAttribute("patternTransform", `translate(0 ${(60 - (phi % 60)).toFixed(2)})`);
    const spray = (-(t * 240) % 18).toFixed(1);
    for (const a of D.arcs) a.style.strokeDashoffset = spray;
    farmLine.style.strokeDashoffset = (-(t * 80) % 30).toFixed(1);
    for (const c of cols) {
      const grown = c.grow.at(t);
      const a = Math.round(mm(c.c.applied));
      const h = a * grown * c.drain.at(t);
      set(c.slab, { y: (G - h).toFixed(2), height: h.toFixed(2) });
      c.applied.textContent = (c.c.applied * grown).toFixed(1);
      c.applied.setAttribute("y", (G - Math.max(h, 30) - 14).toFixed(2));
      c.clipRect.setAttribute("height", Math.max(0, Y(c.front(t)) - G).toFixed(2));
      const gt = Y(c.goldTop.at(t));
      set(c.goldRect, { y: gt.toFixed(2), height: Math.max(0, Y(WT) + 2 - gt).toFixed(2) });
      const mh = c.mh * c.mound.at(t);
      const top = Y(WT) - mh;
      for (const el of [c.mUnder, c.mGravel, c.mSat])
        set(el, { y: top.toFixed(2), height: mh.toFixed(2) });
      c.mEdge.setAttribute(
        "d",
        mh > 0.5
          ? `M ${c.mx} ${Y(WT)} L ${c.mx} ${top.toFixed(2)} L ${c.mx + c.mw} ${top.toFixed(2)} L ${c.mx + c.mw} ${Y(WT)}`
          : "",
      );
      c.riseLabel.setAttribute("y", (top + c.riseAt).toFixed(2));
      const gh = c.gh * c.gslab.at(t);
      set(c.mSlab, { y: (Y(WT) - gh).toFixed(2), height: gh.toFixed(2) });
    }
  });
  return D;
}

// ------------------------------------------------------------------ the scenes
// the surface: three plots, the water applied to each as a slab to scale, and
// the slabs draining into the soil as bands of the same measure
export function surface(ctx) {
  const { t0, tl, T } = ctx;
  const D = (Wd = build(ctx));
  const { cols } = D;
  tl.to(D.root, { opacity: 1 }, t0, { dur: 0.5 });
  D.hud(t0, "Forcing irrigation, nominal depth");
  tl.to(D.arcs, { opacity: 1 }, T.word(0, "three"), { dur: 0.35 });
  ["twenty-five", "fifty", "seventy-five"].forEach((word, k) => {
    const t = T.word(0, word);
    tl.to(cols[k].head, { opacity: 1 }, t, { dur: 0.35 });
    tl.to(cols[k].applied, { opacity: 1 }, t + 0.05, { dur: 0.3 });
    cols[k].grow.key(t, 1, 0.9, "out-cubic");
  });
  D.chip("vigdis-emenike", T.start(1) - 0.1, T.end(1) + 0.3);
  const tDrain = (D.tDrain = T.word(1, "followed"));
  D.hud(tDrain - 0.1, "Applied (mm)");
  tl.to(D.arcs, { opacity: 0 }, tDrain - 0.1, { dur: 0.4 });
  cols.forEach((c, k) => {
    c.drain.key(tDrain, 0, 1.1, "in-out-quad");
    c.frontT
      .key(tDrain + 0.1, 0.42, 1.5, "in-out-quad")
      .key(tDrain + 1.6, 0.89, 2.2 + 0.3 * (2 - k), "out-quad");
    tl.to(c.stoBar, { opacity: 1 }, tDrain + 1.9 + 0.1 * (2 - k), { dur: 0.25 });
  });
  return [];
}

// the root zone: what the surface gave back to the air, what the top 90 cm
// kept, and what crossed the 90 cm line
export function roots({ tl, T }) {
  const D = Wd;
  const { cols } = D;
  D.cam.key(T.start(2) - 0.6, D.stops.B1, 1.2, "in-out-cubic");
  tl.to(D.gaugeG, { opacity: 1 }, T.start(2) - 0.6, { dur: 0.4 });
  const tEv = T.word(2, "nine");
  D.hud(tEv - 0.15, "Evaporation, days 0–7 (mm)");
  const tSt = T.word(2, "twenty-seven");
  D.hud(T.word(2, "top") - 0.1, "Storage gain, 0–90 cm (mm)");
  cols.forEach((c, k) => {
    const lag = lagOf(k);
    M.drawOn(tl, c.evapUp, tEv - 0.25 + lag, 0.8, 0);
    tl.to(c.evapArrow, { opacity: 1 }, tEv + 0.45 + lag, { dur: 0.2 });
    tl.to(c.evapLabel, { opacity: 1 }, tEv + lag, { dur: 0.3 });
    tl.to(c.stoLabel, { opacity: 1 }, tSt + lag, { dur: 0.3 });
  });

  D.chip("brynjar-obiora", T.start(3) - 0.1, T.end(3) + 0.3);
  const tAp = T.word(3, "loamy");
  D.hud(tAp - 0.25, "Ap 0–35 cm · Bw 35–110 cm");
  tl.to(D.apLabel, { opacity: 1 }, tAp, { dur: 0.3 });
  tl.to(D.bwLabel, { opacity: 1 }, T.word(3, "loam"), { dur: 0.3 });
  D.cam.key(T.word(3, "drains") - 0.1, D.stops.B2, 1.15, "in-out-cubic");
  const tJoin = T.word(3, "Thirty-six");
  D.hud(tJoin - 0.15, "Below 90 cm (mm)");
  cols[2].frontT.key(tJoin - 0.1, 1.16, 1.3, "in-out-quad");
  cols[1].frontT.key(tJoin + 0.15, 1.07, 1.5, "in-out-quad");
  cols[0].frontT.key(tJoin + 0.3, 1.0, 1.7, "in-out-quad");
  cols.forEach((c, k) => tl.to(c.joinLabel, { opacity: 1 }, tJoin + lagOf(k), { dur: 0.3 }));
  // the roots stand out while the root zone is the subject
  tl.to(D.rootsG, { opacity: 1 }, T.word(2, "roots") - 0.1, { dur: 0.4 });
  tl.to(D.rootsG, { opacity: 0.55 }, tJoin - 0.3, { dur: 0.5 });
  return [];
}

// the centrepiece: the drop through the gravel with the head of the largest
// band, the three arrivals, the rise of the water table to scale, and the
// recharge inside it
export function table({ tl, T }) {
  const D = Wd;
  const { cols } = D;
  D.hud(T.word(4, "sand") - 0.15, "Sand and fine gravel below 110 cm");
  const tD0 = T.word(4, "down") - 0.1;
  const tD1 = T.wordEnd(4, "metres") + 0.15;
  const dur = tD1 - tD0;
  D.cam.key(tD0, WT, dur, "in-out-quad");
  const tArr = T.word(4, "arrived");
  const land = [tArr + 1.6, tArr + 0.55, tArr];
  // the largest band's head rides the index down: a quarter of a metre ahead
  // of it at the start, a quarter behind at the end, then it lands on its word
  const f2 = cols[2].frontT;
  const t2 = Math.max(tD1, tArr - 0.55);
  cols[2].front = (t) =>
    t < tD0
      ? f2.at(t)
      : t < tD1
        ? D.cam.at(t) + 0.26 - 0.51 * ((t - tD0) / dur)
        : M.lerp(WT - 0.25, WT, ph(t, t2, tArr - t2, "in-quad"));
  for (const k of [0, 1]) {
    const f = cols[k].frontT;
    cols[k].front = (t) =>
      t < tD0 ? f.at(t) : M.lerp(f.at(tD0), WT, ph(t, tD0, land[k] - tD0, "in-quad"));
  }
  const when = (fn, d, a, b) => {
    for (let t = a; t < b; t += 0.02) if (fn(t) >= d) return t;
    return b;
  };
  for (const k of [1, 2]) {
    const t = when(cols[k].front, HELD_AT, tD0, land[k]);
    tl.to([cols[k].heldBar, cols[k].heldLabel], { opacity: 1 }, t, { dur: 0.3 });
    if (k === 2) tl.to(D.heldNote, { opacity: 1 }, t + 0.1, { dur: 0.3 });
  }
  D.hud(tArr - 0.25, "Wetting front at the water table");
  cols.forEach((c, k) => tl.to(c.arrLabel, { opacity: 1 }, land[k], { dur: 0.25 }));

  const tRise = T.word(5, "rose");
  D.hud(tRise - 0.15, "Peak rise above trend");
  tl.to(
    cols.map((c) => c.arrLabel),
    { opacity: 0 },
    tRise - 0.15,
    { dur: 0.25 },
  );
  cols.forEach((c, k) => {
    c.mound.key(tRise + [0.5, 0.25, 0][k], 1, [1.9, 1.6, 1.3][k], "out-cubic");
    tl.to(c.riseLabel, { opacity: 1 }, T.word(5, "two") + [0.8, 0.5, 0][k], { dur: 0.3 });
  });
  const tSy = T.word(5, "That");
  D.hud(tSy - 0.15, "Recharge at water table (mm)");
  tl.to(D.syNote, { opacity: 1 }, tSy + 0.1, { dur: 0.3 });
  const tVal = T.word(5, "twenty-eight");
  tl.to(D.panel, { opacity: 1 }, tVal - 0.35, { dur: 0.3 });
  cols.forEach((c, k) => {
    c.gslab.key(tSy + lagOf(k) * 0.5, 1, 0.8, "out-cubic");
    tl.to(c.gold, { opacity: 1 }, tSy + 0.2 + lagOf(k) * 0.5, { dur: 0.5 });
    tl.to(c.value, { opacity: 1 }, tVal + lagOf(k), { dur: 0.3 });
  });
  const tPct = T.word(5, "thirty-nine");
  D.hud(tPct - 0.15, "Recharge, % of water applied");
  tl.to(cols[2].pct, { opacity: 1 }, tPct, { dur: 0.35 });
  const tSm = T.word(5, "eight", 2);
  tl.to(cols[0].pct, { opacity: 1 }, tSm - 0.05, { dur: 0.35 });
  tl.to(cols[1].pct, { opacity: 1 }, tSm + 0.4, { dur: 0.35 });

  D.chip("vigdis-emenike", T.start(6) - 0.1, T.end(6) + 0.3);
  tl.to(D.farm, { opacity: 1 }, T.word(6, "pumped") - 0.1, { dur: 0.4 });
  const tWeek = T.word(6, "week");
  D.tStop = T.end(6) + 0.3;
  D.hud(tWeek - 0.15, "Days to peak rise");
  [2, 1, 0].forEach((k, i) =>
    tl.to(cols[k].peakLabel, { opacity: 1 }, tWeek + i * 0.22, { dur: 0.3 }),
  );
  return [];
}

// one climb back up the gold strands to the plots: each slab's outline with
// the slice that reached the water table, and every crown sprouting together
export function ascent({ tl, T }) {
  const D = Wd;
  const { cols } = D;
  const tUp = T.start(7) - 0.15;
  const dur = 1.6;
  D.cam.key(tUp, D.stops.A, dur, "in-out-cubic");
  cols.forEach((c, k) => {
    // off screen until the camera is back: what the top no longer needs
    tl.to([...c.evapUp, ...c.evapDown, c.evapArrow, c.evapLabel, c.applied], { opacity: 0 }, tUp, {
      dur: 0.3,
    });
    c.goldTop.key(tUp - 0.1, 0, dur * 0.72, "in-out-cubic");
    tl.to([c.ghost, c.slice], { opacity: 1 }, tUp + dur * 0.62, { dur: 0.4 });
    tl.to(c.pctTop, { opacity: 1 }, tUp + dur - 0.2 + 0.1 * k, { dur: 0.35 });
  });
  D.hud(tUp + dur * 0.55, "Recharge, % of water applied");
  D.hud(T.word(7, "median") - 0.1, "Median days to first sprout");
  const tSp = T.word(7, "sprouted");
  cols.forEach((c, k) =>
    c.shoots.forEach((s, i) =>
      M.drawOn(tl, [s], tSp - 0.15 + 0.5 * M.hash(k * 31 + i * 7.7), 0.7, 0),
    ),
  );
  tl.to(
    cols.map((c) => c.nine),
    { opacity: 1 },
    T.word(7, "nine"),
    { dur: 0.35, stagger: 0.07 },
  );
  // the drawing holds until the quote's backdrop has come up over it, so the
  // seam is a crossfade rather than an empty frame (the quote beat starts 0.25 s
  // ahead of its line and brings its backdrop up over 0.7 s)
  tl.to(D.root, { opacity: 0 }, T.start(8) - 0.25 + 0.75, { dur: 0.3 });
  return [];
}
