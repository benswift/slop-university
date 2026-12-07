// A Hundred and Fifty Milliseconds at Pressure, explained: four scenes on one
// drawing. The fourteen serial sections of the paper's Table 1 stand side by
// side, each a strip of the vein between its two walls, to scale (K px per
// millimetre), so the row is the paper's Figure 1 with the vein itself as the
// bars. Gold is what crystallised at pressure (the garnet matrix), ink the
// low-pressure core, as that figure colours them.
//
// The freezing fronts are the paper's conduction model, re-run from the
// parameters its Methods give: model.py writes data.json (the solidus front's
// depth from a wall, per section, per millisecond) and says how closely the
// re-run lands on the paper's 99 and 222 ms. Nothing is stepped here: every
// frame looks its fronts up by the time the slider shows.
//
// The scenes share one world, built by the first; each adds its own stretch of
// the choreography and only the last hands the world back to be cleared, so
// the picture is continuous across the three joins. Drawn for the landscape
// stage this video was dealt.
import * as M from "./kit/motion/motion.js";

export async function load() {
  return await fetch("data.json").then((r) => r.json());
}

const K = 260; // px per mm in the row
const PITCH = 126;
const BW = 100;
const YC = 345; // the vein's centre line in the row
const BIG = 9; // S10, the section the opening looks at
const K_BIG = 520;
const FIN = 12; // S13, the section the close looks at
const K_FIN = 1900;
const FIN_TOP = 150;
const FIN_W = 1080;
const ALIGN_TOP = YC - (1.91 * K) / 2; // where the five wide sections line their upper walls up
const SL = { x0: 91, x1: 1191, y: 768, max: 250 }; // the slider, 0--250 ms

const INK = "var(--video-text)";
const GOLD = "var(--video-accent)";
const BRONZE = "var(--video-accent-2)";
const RULE = "var(--rule)";
const MUTED = "var(--muted)";
const HAIR = "var(--hairline)";
const GROUND = "var(--video-ground)";

const NAMES = {
  "anselm-threlkeld": "Associate Professor Anselm Threlkeld",
  "brynjar-obiora": "Dr Brynjar Obiora",
};

// a value keyed in time: f.to(v, t, dur, ease) moves it there, and it holds between
function track(v0 = 0) {
  const keys = [];
  const f = (t) => {
    let v = v0;
    for (const k of keys) {
      if (t < k.t) break;
      v = M.lerp(v, k.v, k.e(M.clamp((t - k.t) / k.dur, 0, 1)));
    }
    return v;
  };
  f.to = (v, t, dur = 0.6, ease = "in-out-cubic") => {
    keys.push({ v, t, dur: Math.max(dur, 1e-6), e: M.ease(ease) });
    keys.sort((a, b) => a.t - b.t);
    return f;
  };
  return f;
}

const put = (el, o) => {
  for (const k in o) el.setAttribute(k, typeof o[k] === "number" ? o[k].toFixed(2) : o[k]);
};

const tx = (
  parent,
  x,
  y,
  s,
  { size = 34, weight = 400, fill = INK, anchor = "start", ls = 0 } = {},
) =>
  M.svg(
    "text",
    {
      x,
      y,
      text: s,
      "text-anchor": anchor,
      style:
        `font-family: var(--video-font); font-size: ${size}px; font-weight: ${weight}; ` +
        `fill: ${fill}; font-variant-numeric: tabular-nums;` +
        (ls ? ` letter-spacing: ${ls}em;` : ""),
    },
    parent,
  );
const kicker = (parent, x, y, s, o = {}) =>
  tx(parent, x, y, s, { size: 30, weight: 600, fill: BRONZE, ls: 0.08, ...o });
const hidden = (...els) => M.set(els.flat(), { opacity: 0 });

// ----------------------------------------------------------------- host rock
// A chondrite's texture, schematic: chondrules as outlined circles (some
// barred), metal grains as dots. Seeded, and kept clear of `keep` rectangles.
function rock(parent, { x0, x1, y0, y1, n, seed, keep = [] }) {
  const g = M.svg("g", {}, parent);
  const placed = [];
  const clear = (x, y, r) =>
    y - r > y0 &&
    y + r < y1 &&
    placed.every((p) => Math.hypot(p.x - x, p.y - y) > p.r + r + 10) &&
    keep.every(([a, b, c, d]) => x + r < a || x - r > c || y + r < b || y - r > d);
  let tries = 0;
  for (let i = 0; placed.length < n && tries < n * 40; i++, tries++) {
    const h = (j) => M.hash(seed * 977 + i * 13 + j);
    const r = 13 + 34 * h(0) ** 1.7;
    const x = M.lerp(x0, x1, h(1));
    const y = M.lerp(y0 + r, y1 - r, h(2));
    if (!clear(x, y, r)) continue;
    placed.push({ x, y, r });
    M.svg(
      "circle",
      {
        cx: x.toFixed(1),
        cy: y.toFixed(1),
        r: r.toFixed(1),
        style: `fill: ${h(3) < 0.3 ? HAIR : "none"}; stroke: ${MUTED}; stroke-width: 2.5`,
      },
      g,
    );
    if (h(4) < 0.34 && r > 22) {
      // a barred chondrule: parallel chords
      const a = h(5) * Math.PI;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const bars = r > 34 ? 4 : 3;
      for (let b = 0; b < bars; b++) {
        const d = ((b + 0.5) / bars - 0.5) * 1.5 * r;
        const half = Math.sqrt(Math.max(0, (r - 5) ** 2 - d * d));
        M.svg(
          "line",
          {
            x1: (x - sa * d - ca * half).toFixed(1),
            y1: (y + ca * d - sa * half).toFixed(1),
            x2: (x - sa * d + ca * half).toFixed(1),
            y2: (y + ca * d + sa * half).toFixed(1),
            style: `stroke: ${MUTED}; stroke-width: 2`,
          },
          g,
        );
      }
    }
  }
  // metal grains
  for (let i = 0; i < n * 2; i++) {
    const h = (j) => M.hash(seed * 31 + 5000 + i * 7 + j);
    const r = 2.5 + 3 * h(0);
    const x = M.lerp(x0, x1, h(1));
    const y = M.lerp(y0 + r, y1 - r, h(2));
    if (!clear(x, y, r + 4)) continue;
    M.svg(
      "circle",
      { cx: x.toFixed(1), cy: y.toFixed(1), r: r.toFixed(1), style: `fill: ${MUTED}` },
      g,
    );
  }
  return g;
}

// ----------------------------------------------------------------- the world
let G = null;

function world({ tl, A, W, H, scene }) {
  const D = A.data;
  const w = D.widths;
  const rims = D.rims;
  const n = w.length;
  const X0 = (W - ((n - 1) * PITCH + BW)) / 2;
  const slotX = (i) => X0 + i * PITCH;
  const cxOf = (i) => slotX(i) + BW / 2;
  const front = (i, ms) => {
    const f = D.fronts[i];
    const x = M.clamp(ms, 0, f.length - 1);
    const j = Math.min(Math.floor(x), f.length - 2);
    return f[j] + (f[j + 1] - f[j]) * (x - j);
  };

  const box = M.layer(scene, 0, 0);
  const svg = M.svg("svg", { width: W, height: H, viewBox: `0 0 ${W} ${H}` }, box);
  Object.assign(svg.style, { position: "absolute", left: "0", top: "0", overflow: "visible" });
  const defs = M.svg("defs", {}, svg);

  // ---- tracks
  const each = (v) => w.map(() => track(v));
  const S = {
    open: each(0), // a vein's walls parting, 0..1
    fill: each(0), // the observed garnet, as a fraction of what Table 1 records
    core: each(0), // the observed low-pressure core
    melt: each(0), // the melt tint
    dash: each(0), // the measured rim, as dashed lines
    rew: track(1), // 1 while the observed fills stand; 0 once the model runs
    tau: track(0), // the slider: ms the pressure is held
    tau1: track(0), // the opening's own run of the model, ms
    rel: track(0), // pressure released: what is left sets as core
    found: track(0), // S10's core as found, over the model's garnet
    zBig: track(1), // S10 as the opening's wide view (1) or in its slot (0)
    zFin: track(0), // S13 in its slot (0) or as the close's wide view (1)
    prof: track(0), // the vein's profile, drawn left to right
    align: track(0), // the five wide sections with their upper walls level
    guide: track(0), // the level line across their fronts
    guideW: track(3),
    hand: track(0), // the close's reading of one rim, ms
    bracket: track(0), // the slider's track lit from 99 to 222
    pin: track(0), // the 150 ms mark on the track
    cur: { x: track(700), y: track(960) },
  };

  const lay = (i, t) => {
    let x = slotX(i);
    let wp = BW;
    let k = K;
    let yc = YC;
    if (i >= BIG) yc += S.align(t) * (ALIGN_TOP + (w[i] * K) / 2 - YC);
    if (i === BIG) {
      const z = S.zBig(t);
      if (z > 0) {
        x = M.lerp(x, -20, z);
        wp = M.lerp(BW, W + 40, z);
        k = M.lerp(K, K_BIG, z);
        yc = M.lerp(YC, H / 2, z);
      }
    }
    if (i === FIN) {
      const z = S.zFin(t);
      if (z > 0) {
        k = Math.exp(M.lerp(Math.log(K), Math.log(K_FIN), z));
        x = M.lerp(x, -20, z);
        wp = M.lerp(BW, FIN_W + 20, z);
        yc = M.lerp(YC - (w[i] * K) / 2, FIN_TOP, z) + (w[i] * k) / 2;
      }
    }
    return { x, wp, k, yc };
  };
  const scale1 = rims[BIG] / front(BIG, 150); // the opening ends on S10's measured rim
  const goldMm = (i, t) => {
    const target = rims[i] ?? w[i] / 2;
    const obs = (i === BIG ? front(BIG, S.tau1(t)) * scale1 : S.fill[i](t) * target) * S.rew(t);
    return Math.max(obs, front(i, S.tau(t)));
  };

  // ---- the opening's host rock: two halves that part as the vein opens
  const halfBig = (w[BIG] * K_BIG) / 2;
  const wallT = H / 2 - halfBig;
  const wallB = H / 2 + halfBig;
  const ARROWS = [0, 1, 2, 3, 4].map((j) => 480 + 260 * j);
  const lanes = (ya, yb) => ARROWS.map((x) => [x - 36, ya, x + 36, yb]);
  const rockA = M.svg("g", {}, svg);
  const rockTop = rock(rockA, {
    x0: -10,
    x1: W + 10,
    y0: wallT - halfBig - 210,
    y1: wallT - 12,
    n: 76,
    seed: 3,
    keep: [[60, 14, 520, 84], [W - 250, wallT - 62, W - 60, wallT], ...lanes(40, wallT)],
  });
  const rockBot = rock(rockA, {
    x0: -10,
    x1: W + 10,
    y0: wallB + 12,
    y1: wallB + halfBig + 210,
    n: 76,
    seed: 8,
    keep: [[W - 330, H - 84, W - 60, H - 20], ...lanes(wallB, H - 40)],
  });
  hidden(rockA);

  // ---- the vein's profile through the fourteen sections, filled linearly
  const clip = M.svg("clipPath", { id: "veinprofile" }, defs);
  const clipRect = M.svg("rect", { x: 0, y: 0, width: 0, height: H }, clip);
  const edge = (sgn) =>
    "M " + w.map((wi, i) => `${cxOf(i)} ${(YC + (sgn * wi * K) / 2).toFixed(1)}`).join(" L ");
  const profile = M.svg("g", {}, svg);
  const profPath = M.svg(
    "path",
    {
      d: `${edge(-1)} ${edge(1)}`,
      "clip-path": "url(#veinprofile)",
      style: `fill: none; stroke: ${MUTED}; stroke-width: 2.5; stroke-dasharray: 3 8; stroke-linecap: round`,
    },
    profile,
  );

  // ---- the sections
  const barsG = M.svg("g", {}, svg);
  const bars = w.map((wi, i) => {
    const g = M.svg("g", {}, barsG);
    const r = (style) => M.svg("rect", { x: 0, y: 0, width: 0, height: 0, style }, g);
    const l = (style) => M.svg("line", { x1: 0, y1: 0, x2: 0, y2: 0, style }, g);
    const b = { g };
    b.melt = r(`fill: ${HAIR}`);
    b.core = r(`fill: ${INK}`);
    b.goldT = r(`fill: ${GOLD}`);
    b.goldB = r(`fill: ${GOLD}`);
    if (i === BIG) b.found = r(`fill: ${INK}`);
    if (rims[i] != null) {
      const dash = `stroke: ${INK}; stroke-width: 3; stroke-dasharray: 11 8`;
      b.dashT = l(dash);
      b.dashB = l(dash);
    }
    b.edgeL = l(`stroke: ${MUTED}; stroke-width: 1.5`);
    b.edgeR = l(`stroke: ${MUTED}; stroke-width: 1.5`);
    b.wallT = l(`stroke: ${INK}; stroke-width: 3.5`);
    b.wallB = l(`stroke: ${INK}; stroke-width: 3.5`);
    hidden(g);
    return b;
  });

  // the level line across the four widest sections' fronts
  const guide = M.svg(
    "line",
    { x1: slotX(BIG) - 16, x2: slotX(n - 1) + BW + 16, y1: 0, y2: 0, style: `stroke: ${INK}; stroke-width: 3` },
    svg,
  );
  const riders = []; // labels that ride a wide section when it lines up: { el, i }

  // ---- labels: the section names, and Table 1's widths above each
  const names = w.map((_, i) =>
    tx(svg, cxOf(i), 646, `S${i + 1}`, { size: 34, weight: 500, fill: MUTED, anchor: "middle" }),
  );
  // (the first, with its unit, is set from the section's right edge so it clears the second)
  const widths = w.map((wi, i) =>
    tx(
      svg,
      i === 0 ? slotX(0) + BW + 6 : cxOf(i),
      YC - (wi * K) / 2 - 16,
      wi.toFixed(2) + (i === 0 || i === n - 1 ? " mm" : ""),
      { size: 34, weight: 400, anchor: i === 0 ? "end" : "middle" },
    ),
  );
  hidden(names, widths);
  widths.forEach((el, i) => i >= BIG && riders.push({ el, i }));

  tl.draw((t) => {
    // the opening's rock rides its walls
    const o = S.open[BIG](t);
    rockTop.setAttribute("transform", `translate(0 ${(halfBig * (1 - o)).toFixed(2)})`);
    rockBot.setAttribute("transform", `translate(0 ${(-halfBig * (1 - o)).toFixed(2)})`);
    clipRect.setAttribute("width", (W * S.prof(t)).toFixed(1));
    const al = S.align(t);
    profPath.style.opacity = (1 - al).toFixed(3);
    for (const { el, i } of riders)
      el.setAttribute("transform", `translate(0 ${(al * (ALIGN_TOP - YC + (w[i] * K) / 2)).toFixed(2)})`);

    for (let i = 0; i < n; i++) {
      const b = bars[i];
      const { x, wp, k, yc } = lay(i, t);
      const th = w[i] * k * S.open[i](t);
      const top = yc - th / 2;
      const bot = yc + th / 2;
      const g = Math.min(goldMm(i, t) * k, th / 2);
      put(b.melt, { x, y: top, width: wp, height: th });
      b.melt.style.opacity = S.melt[i](t).toFixed(3);
      // frozen through: one fill, so no seam shows where the two fronts met
      put(b.goldT, { x, y: top, width: wp, height: 2 * g > th - 1 ? th : g });
      put(b.goldB, { x, y: bot - g, width: wp, height: g });
      put(b.core, { x, y: top + g, width: wp, height: Math.max(0, th - 2 * g) });
      b.core.style.opacity = Math.max(S.core[i](t) * S.rew(t), rims[i] != null ? S.rel(t) : 0).toFixed(3);
      if (b.dashT) {
        const d = Math.min(rims[i] * k, th / 2);
        put(b.dashT, { x1: x, x2: x + wp, y1: top + d, y2: top + d });
        put(b.dashB, { x1: x, x2: x + wp, y1: bot - d, y2: bot - d });
        const op = S.dash[i](t).toFixed(3);
        b.dashT.style.opacity = op;
        b.dashB.style.opacity = op;
        if (b.found) {
          put(b.found, { x, y: top + d, width: wp, height: Math.max(0, th - 2 * d) });
          b.found.style.opacity = S.found(t).toFixed(3);
        }
      }
      put(b.edgeL, { x1: x, x2: x, y1: top, y2: bot });
      put(b.edgeR, { x1: x + wp, x2: x + wp, y1: top, y2: bot });
      put(b.wallT, { x1: x, x2: x + wp, y1: top, y2: top });
      put(b.wallB, { x1: x, x2: x + wp, y1: bot, y2: bot });
    }

    // the level line rides the widest section's front, while the walls are lined up
    const gy = ALIGN_TOP + front(n - 1, S.tau(t)) * K;
    put(guide, { y1: gy, y2: gy });
    guide.style.opacity = (S.guide(t) * (al > 0.98 ? 1 : 0)).toFixed(3);
    guide.style.strokeWidth = S.guideW(t).toFixed(2);
  });

  G = {
    box,
    svg,
    S,
    bars,
    names,
    widths,
    profile,
    riders,
    rockA,
    w,
    rims,
    n,
    front,
    slotX,
    cxOf,
    wallT,
    wallB,
    ARROWS,
    extras: [],
  };
  return G;
}

// a speaker's name plate: headshot, name, school
function chip({ tl, A, scene, img, W }, id, x, y, tIn, tOut, right = false) {
  const who = A.people[id] ?? { name: id, school: "" };
  const plate = M.layer(scene, x, y);
  Object.assign(plate.style, {
    display: "flex",
    alignItems: "center",
    gap: "22px",
    padding: "10px 30px 10px 10px",
    background: GROUND,
    border: `1.5px solid ${HAIR}`,
    whiteSpace: "nowrap",
  });
  const face = img({ headshot: id });
  face.classList.add("headshot");
  Object.assign(face.style, { width: "84px", height: "84px", display: "block", flex: "none" });
  plate.appendChild(face);
  const words = M.el("div", {}, plate);
  M.el(
    "div",
    { text: NAMES[id] ?? who.name, style: { fontSize: "34px", fontWeight: "500", lineHeight: "1.2" } },
    words,
  );
  M.el(
    "div",
    {
      text: who.school,
      style: { fontSize: "30px", fontWeight: "400", lineHeight: "1.25", color: "var(--video-text-2)" },
    },
    words,
  );
  if (right) M.set(plate, { x: W - x - plate.offsetWidth });
  M.set(plate, { opacity: 0 });
  M.appear(tl, plate, tIn, { dur: 0.45, y: 14 });
  M.vanish(tl, plate, tOut, { dur: 0.4 });
  G.extras.push(plate);
  return plate;
}

// ------------------------------------------------------------ 1: the freeze
// One section, wide: cold host rock, the sheet of melt opening across it, the
// pressure pressing in, garnet growing from both walls at the model's pace,
// and what is left when the pressure falls setting as the low-pressure core.
export function freeze(ctx) {
  const { t0, tl, T, W, H } = ctx;
  const { box, svg, S, bars, rockA, wallT, wallB, ARROWS } = world(ctx);
  const tOpen = T.word(0, "sheet");
  const tPress = T.word(0, "shock") - 0.3;
  const tFreeze = T.word(1, "freezes");
  const tGarnet = T.word(1, "garnet");
  const tFalls = T.word(1, "falls");
  const tNot = T.word(1, "not");
  const tOut = T.word(2, "Most") + 0.2;

  M.set(box, { opacity: 0 });
  tl.to(box, { opacity: 1 }, t0 + 0.15, { dur: 0.5 });
  tl.to(rockA, { opacity: 1 }, t0 + 0.15, { dur: 0.5 });
  tl.set(bars[BIG].g, { opacity: 1 }, t0);

  S.open[BIG].to(1, tOpen, 1.1, "out-cubic");
  S.melt[BIG].to(1, tOpen, 0.3, "linear");
  S.tau1.to(150, tFreeze, tFalls - tFreeze, "linear");
  S.core[BIG].to(1, tNot, 0.55, "out-cubic");

  const lab = M.svg("g", {}, svg);
  const rockLab = tx(lab, W - 91, H - 40, "cold host rock", { fill: MUTED, anchor: "end" });
  const wallLab = tx(lab, W - 91, wallT - 20, "wall", { fill: MUTED, anchor: "end" });
  const meltLab = tx(lab, 91, H / 2 + 14, "melt", { size: 40 });
  const garnetLab = tx(lab, 91, wallT + 54, "garnet", { size: 40 });
  const coreLab = tx(lab, 91, H / 2 + 14, "low-pressure core", { size: 40, fill: GROUND });
  const held = kicker(lab, 91, 62, "PRESSURE HELD");
  const released = kicker(lab, 91, 62, "PRESSURE RELEASED");
  hidden(rockLab, wallLab, meltLab, garnetLab, coreLab, held, released);
  tl.to(rockLab, { opacity: 1 }, t0 + 0.5, { dur: 0.4 });
  tl.to(meltLab, { opacity: 1 }, tOpen + 0.7, { dur: 0.4 });
  tl.to(wallLab, { opacity: 1 }, T.word(1, "walls") - 0.15, { dur: 0.4 });
  tl.to(garnetLab, { opacity: 1 }, tGarnet, { dur: 0.4 });
  tl.to(meltLab, { opacity: 0 }, tNot, { dur: 0.3 });
  tl.to(coreLab, { opacity: 1 }, tNot + 0.3, { dur: 0.4 });
  tl.to(held, { opacity: 1 }, tPress + 0.2, { dur: 0.4 });
  tl.to(held, { opacity: 0 }, tFalls, { dur: 0.25 });
  tl.to(released, { opacity: 1 }, tFalls + 0.25, { dur: 0.35 });

  // the pressure: arrows pressing on both walls, drawing back when it falls
  const arrows = M.svg("g", {}, svg);
  const arrow = (x, tip, dir) => {
    const g = M.svg("g", {}, arrows);
    const tail = tip - dir * 118;
    const d = `M ${x} ${tail} L ${x} ${tip - dir * 16} M ${x - 17} ${tip - dir * 30} L ${x} ${tip} L ${x + 17} ${tip - dir * 30}`;
    M.svg(
      "path",
      { d, style: `fill: none; stroke: ${GROUND}; stroke-width: 13; stroke-linecap: round; stroke-linejoin: round` },
      g,
    );
    M.svg(
      "path",
      { d, style: `fill: none; stroke: ${INK}; stroke-width: 5; stroke-linecap: round; stroke-linejoin: round` },
      g,
    );
    return g;
  };
  const downs = ARROWS.map((x) => arrow(x, wallT - 20, 1));
  const ups = ARROWS.map((x) => arrow(x, wallB + 20, -1));
  tl.fromTo(downs, { opacity: 0, y: -44 }, { opacity: 1, y: 0 }, tPress, {
    dur: 0.5,
    ease: "out-cubic",
    stagger: 0.05,
  });
  tl.fromTo(ups, { opacity: 0, y: 44 }, { opacity: 1, y: 0 }, tPress, {
    dur: 0.5,
    ease: "out-cubic",
    stagger: 0.05,
  });
  tl.to(downs, { opacity: 0, y: -52 }, tFalls, { dur: 0.5, ease: "in-cubic" });
  tl.to(ups, { opacity: 0, y: 52 }, tFalls, { dur: 0.5, ease: "in-cubic" });

  // everything of the wide view but the vein goes as the view narrows
  tl.to([lab, rockA], { opacity: 0 }, tOut, { dur: 0.45, ease: "in-cubic" });
  G.lab1 = lab;
  return [];
}

// ---------------------------------------------------------- 2: the sections
// The wide view narrows to one strip, S10, and the other thirteen are cut in
// along the vein: Table 1's widths, then what each section was found to be.
export function sections(ctx) {
  const { b, tl, T } = ctx;
  const { svg, S, bars, names, widths, n, w, rims, cxOf } = G;
  const tClock = T.word(2, "clock");
  const tNarrow = T.word(2, "Most") + 0.3;
  const tCut = T.word(2, "We") + 0.05;
  const tAlong = T.word(2, "along");
  const tLen = T.start(3);
  const tWid = T.word(3, "widens");
  const tTwo = T.word(3, "two");
  const tNine = T.word(3, "nine");
  const tFive = T.word(3, "five");
  const tRim = T.word(3, "rim");

  chip(ctx, b.speaker.headshot, 91, 752, T.start(2) - 0.1, T.end(2) + 0.25);

  // where the freezing stopped: the line the rest of the video reads
  S.dash[BIG].to(1, tClock, 0.5, "out-cubic");
  // and the thickness it stopped at, on each wall
  const spans = M.svg("g", {}, G.lab1);
  const rimPx = rims[BIG] * K_BIG;
  const span = (ya, yb) => {
    const x = 1720;
    const stroke = `fill: none; stroke: ${INK}; stroke-width: 3.5; stroke-linecap: round; stroke-linejoin: round`;
    M.svg(
      "path",
      {
        d:
          `M ${x} ${ya + 8} L ${x} ${yb - 8} ` +
          `M ${x - 13} ${ya + 28} L ${x} ${ya + 7} L ${x + 13} ${ya + 28} ` +
          `M ${x - 13} ${yb - 28} L ${x} ${yb - 7} L ${x + 13} ${yb - 28}`,
        style: stroke,
      },
      spans,
    );
  };
  span(G.wallT, G.wallT + rimPx);
  span(G.wallB - rimPx, G.wallB);
  hidden(spans);
  tl.to(spans, { opacity: 1 }, tClock + 0.25, { dur: 0.4 });

  // the wide view narrows to a strip and takes its place in the row
  S.zBig.to(0, tNarrow, 1.4, "in-out-cubic");
  tl.to(names[BIG], { opacity: 1 }, tNarrow + 1.2, { dur: 0.3 });

  // the other thirteen, cut in from S1 to S14
  let k = 0;
  for (let i = 0; i < n; i++) {
    if (i === BIG) continue;
    const at = tCut + 0.085 * k++;
    tl.set(bars[i].g, { opacity: 1 }, at);
    S.open[i].to(1, at, 0.45, "out-cubic");
    S.melt[i].to(1, at, 0.01, "linear");
    tl.to(names[i], { opacity: 1 }, at + 0.1, { dur: 0.3 });
  }
  S.prof.to(1, tAlong, 1.1, "in-out-cubic");

  // 28.6 mm of vein
  const y = 694;
  const dim = M.svg("g", {}, svg);
  const a = cxOf(0);
  const z = cxOf(n - 1);
  const line = (x1, y1, x2, y2) =>
    M.svg("line", { x1, y1, x2, y2, style: `stroke: ${INK}; stroke-width: 2.5` }, dim);
  line(a, y, (a + z) / 2 - 150, y);
  line((a + z) / 2 + 150, y, z, y);
  line(a, y - 13, a, y + 13);
  line(z, y - 13, z, y + 13);
  tx(dim, (a + z) / 2, y + 12, "28.6 mm of vein", { anchor: "middle" });
  hidden(dim);
  tl.to(dim, { opacity: 1 }, tLen, { dur: 0.5 });
  G.dim = dim;

  // Table 1's widths, counted across as the vein widens
  widths.forEach((el, i) =>
    tl.to(el, { opacity: 1 }, M.lerp(tWid, tTwo, i / (n - 1)), { dur: 0.3 }),
  );

  // as found: nine garnet to the centre, five with rims around a core
  for (let i = 0; i < 9; i++) S.fill[i].to(1, tNine + 0.07 * i, 0.7, "out-cubic");
  for (let i = BIG + 1; i < n; i++) {
    S.fill[i].to(1, tFive + 0.25 + 0.12 * (i - BIG - 1), 0.9, "out-cubic");
    S.core[i].to(1, tRim + 0.1 * (i - BIG - 1), 0.5, "out-cubic");
    S.dash[i].to(1, tRim + 0.1 * (i - BIG - 1), 0.5, "out-cubic");
  }

  // the figure's key
  const key = M.svg("g", {}, svg);
  const row = (yy, mark, label) => {
    const g = M.svg("g", {}, key);
    mark(g, yy);
    tx(g, 156, yy, label);
    hidden(g);
    return g;
  };
  const sw = (fill) => (g, yy) =>
    M.svg("rect", { x: 91, y: yy - 27, width: 46, height: 30, style: `fill: ${fill}` }, g);
  const kGold = row(76, sw(GOLD), "garnet, frozen at pressure");
  const kCore = row(128, sw(INK), "low-pressure core");
  const kDash = row(
    180,
    (g, yy) =>
      M.svg(
        "line",
        { x1: 91, x2: 137, y1: yy - 12, y2: yy - 12, style: `stroke: ${INK}; stroke-width: 3; stroke-dasharray: 11 8` },
        g,
      ),
    "measured rim (mm)",
  );
  tl.to(kGold, { opacity: 1 }, tNine, { dur: 0.4 });
  tl.to(kCore, { opacity: 1 }, tRim + 0.1, { dur: 0.4 });
  G.key = key;
  G.kDash = kDash;
  return [];
}

// -------------------------------------------------------------- 3: the clock
// The centrepiece. The sections melt back and a console arrives: a slider for
// how long the pressure is held, and a held/released switch. A cursor works
// it: to 99 ms (S9 freezes through), to 222 ms (S10 would have, and did not),
// back to 100 and out to 200 (the rims move as one line), then to 150 ms,
// where the fronts meet the five measured rims, and "released".
export function clock(ctx) {
  const { b, tl, T, W, scene } = ctx;
  const { svg, S, bars, names, widths, n, w, rims, cxOf, slotX } = G;
  const sx = (ms) => SL.x0 + ((SL.x1 - SL.x0) * ms) / SL.max;
  const tModel = T.word(4, "model");
  const tHold1 = T.word(4, "Hold");
  const t99 = T.word(4, "ninety-nine") + 0.3;
  const tWidest = T.word(4, "widest");
  const tHold2 = T.word(4, "Hold", 2);
  const t222 = T.word(4, "twenty-two") + 0.3;
  const tNext = T.word(4, "next");
  const tNot = T.word(4, "not");
  const tSome = T.word(4, "somewhere");
  const tRims = T.start(5);
  const tIn5 = T.word(5, "In");
  const tEach = T.word(5, "each");
  const tGrows = T.word(5, "grows");
  const tHeld = T.word(5, "held") + 0.35;
  const tHardly = T.word(5, "hardly");
  const tFit = T.start(6);
  const tMeasured = T.word(6, "measured");
  const t150 = T.word(6, "hundred") + 0.25;
  const tRelease = T.word(6, "milliseconds") + 0.3;

  // ---- the sections melt back, leaving the measured rims as dashed lines
  S.rew.to(0, tModel, 0.9, "in-out-cubic");
  tl.to([G.dim, G.profile], { opacity: 0 }, tModel - 0.35, { dur: 0.35 });
  tl.to(G.kDash, { opacity: 1 }, tModel + 0.7, { dur: 0.4 });

  // ---- the console
  const con = M.svg("g", {}, svg);
  const line = (x1, y1, x2, y2, style, parent = con) =>
    M.svg("line", { x1, y1, x2, y2, style }, parent);
  line(SL.x0, SL.y, SL.x1, SL.y, `stroke: ${HAIR}; stroke-width: 6; stroke-linecap: round`);
  const run = line(SL.x0, SL.y, SL.x0, SL.y, `stroke: ${INK}; stroke-width: 6; stroke-linecap: round`);
  const span = line(sx(99), SL.y, sx(99), SL.y, `stroke: ${GOLD}; stroke-width: 14`);
  for (let ms = 0; ms <= SL.max; ms += 50) {
    line(sx(ms), SL.y + 14, sx(ms), SL.y + 28, `stroke: ${MUTED}; stroke-width: 2.5`);
    tx(con, sx(ms), SL.y + 64, ms === SL.max ? `${ms} ms` : `${ms}`, {
      size: 30,
      fill: MUTED,
      anchor: ms === SL.max ? "start" : "middle",
    }).setAttribute("dx", ms === SL.max ? -26 : 0);
  }
  const ends = [99, 222].map((ms) => tx(con, sx(ms), SL.y - 34, `${ms}`, { size: 34, weight: 500, fill: BRONZE, anchor: "middle" }));
  const pin = M.svg(
    "path",
    {
      d: `M ${sx(150)} ${SL.y - 30} l -13 -22 l 26 0 Z`,
      style: `fill: ${GOLD}`,
    },
    con,
  );
  const handle = M.svg(
    "circle",
    { cx: SL.x0, cy: SL.y, r: 21, style: `fill: ${GOLD}; stroke: ${INK}; stroke-width: 3.5` },
    con,
  );
  kicker(con, SL.x0, 474, "PRESSURE HELD FOR");
  const readout = tx(con, SL.x0 - 6, 588, "0 ms", { size: 124, weight: 300 });

  // the switch
  const TG = { x: 1335, y: 728, w: 240, h: 82, gap: 14 };
  kicker(con, TG.x, TG.y - 22, "PRESSURE");
  const seg = (k, label) => {
    const x = TG.x + k * (TG.w + TG.gap);
    M.svg(
      "rect",
      { x, y: TG.y, width: TG.w, height: TG.h, rx: 12, style: `fill: none; stroke: ${MUTED}; stroke-width: 2` },
      con,
    );
    const on = M.svg("rect", { x, y: TG.y, width: TG.w, height: TG.h, rx: 12, style: `fill: ${INK}` }, con);
    const pair = M.svg("g", { "data-layout-allow-overlap": "" }, con);
    const dark = tx(pair, x + TG.w / 2, TG.y + 54, label, { size: 32, weight: 500, anchor: "middle", ls: 0.04 });
    const light = tx(pair, x + TG.w / 2, TG.y + 54, label, {
      size: 32,
      weight: 500,
      anchor: "middle",
      fill: GROUND,
      ls: 0.04,
    });
    return { on, dark, light, x: x + TG.w - 44, y: TG.y + TG.h - 22 };
  };
  const segs = [seg(0, "HELD"), seg(1, "RELEASED")];

  tl.fromTo(con, { opacity: 0, y: 26 }, { opacity: 1, y: 0 }, tModel + 0.25, {
    dur: 0.6,
    ease: "out-cubic",
  });

  // ---- the slider's travels
  const drag = (ms, from, to) => {
    S.tau.to(ms, from, to - from, "in-out-cubic");
    S.cur.x.to(sx(ms), from, to - from, "in-out-cubic");
  };
  drag(99, tHold1 + 0.1, t99);
  drag(222, tHold2 + 0.15, t222);
  drag(100, tRims + 0.4, tRims + 1.4);
  drag(200, tGrows - 0.1, tHeld);
  drag(150, t150 - 1.2, t150);

  S.found.to(0.92, tNot, 0.4, "out-cubic");
  S.found.to(0, tRims + 0.3, 0.5, "in-out-cubic");
  S.bracket.to(1, tSome, 0.7, "in-out-cubic");
  S.rel.to(1, tRelease, 0.55, "out-cubic");
  S.pin.to(1, tRelease, 0.4, "out-cubic");
  // the five wide sections line their upper walls up, and stand back down once it is released
  S.align.to(1, Math.max(tIn5 - 0.1, tRims + 1.45), 1.0, "in-out-cubic");
  S.align.to(0, tRelease + 0.65, 0.9, "in-out-cubic");
  S.guide.to(1, tEach + 0.3, 0.5, "out-cubic");
  S.guide.to(0, tFit, 0.5, "in-cubic");
  S.guideW.to(6, tHardly, 0.3, "out-cubic");
  S.guideW.to(3, tHardly + 0.9, 0.5, "in-out-cubic");

  // the times the model gives the two widths either side of the change
  // (set from the section's right edge, so the wider label stays clear of the next section)
  const time = (i, s, at) => {
    const el = tx(svg, cxOf(i) + BW / 2 + 2, YC + (w[i] * K) / 2 + 48, s, {
      size: 38,
      weight: 500,
      fill: BRONZE,
      anchor: "end",
    });
    hidden(el);
    tl.to(el, { opacity: 1 }, at, { dur: 0.4 });
    return el;
  };
  const times = [time(8, "99 ms", tWidest - 0.1), time(9, "222 ms", tNext - 0.2)];
  G.riders.push({ el: times[1], i: BIG });

  // Table 1's five rims, in the cores they bound
  const vals = [];
  for (let i = BIG; i < n; i++) {
    const s = rims[i].toFixed(2);
    const yv = YC - (w[i] * K) / 2 + rims[i] * K + 46;
    const pair = M.svg("g", { "data-layout-allow-overlap": "" }, svg);
    const dark = tx(pair, cxOf(i), yv, s, { size: 34, weight: 500, anchor: "middle" });
    const light = tx(pair, cxOf(i), yv, s, { size: 34, weight: 500, anchor: "middle", fill: GROUND });
    hidden(dark, light);
    G.riders.push({ el: pair, i });
    const at = tMeasured + 0.1 * (i - BIG);
    tl.to(dark, { opacity: 1 }, at, { dur: 0.35 });
    tl.to(dark, { opacity: 0 }, tRelease, { dur: 0.3 });
    tl.to(light, { opacity: 1 }, tRelease + 0.15, { dur: 0.3 });
    vals.push(dark, light);
  }

  // the nine narrow sections stand back while the rims are read
  // (and the two bracket times leave the picture: the slider's span keeps them)
  const narrow = [...bars.slice(0, 9).map((x) => x.g), ...names.slice(0, 9), ...widths.slice(0, 9)];
  tl.to(narrow, { opacity: 0.28 }, tRims + 0.1, { dur: 0.5 });
  tl.to(times, { opacity: 0 }, tRims + 0.1, { dur: 0.4 });
  tl.to(narrow, { opacity: 1 }, tRelease + 0.1, { dur: 0.6 });
  tl.to(times, { opacity: 1 }, tRelease + 1.5, { dur: 0.4 });

  // ---- the cursor
  const wrap = M.el("div", { style: { position: "absolute", left: "0", top: "0" } }, scene);
  const cur = M.layer(wrap, 0, 0);
  cur.innerHTML =
    '<svg width="60" height="72" viewBox="-3 -3 60 72" style="position:absolute;left:-3px;top:-3px;overflow:visible">' +
    '<path d="M0 0 L0 50 L12.5 38.5 L21.5 59 L30.5 55 L21.5 35 L38 35 Z" ' +
    'style="fill: var(--video-text); stroke: var(--video-ground); stroke-width: 3; stroke-linejoin: round"/></svg>';
  M.set(cur, { opacity: 0, transformOrigin: "0 0" });
  const rings = [];
  const press = (t, x, y, hold = 0) => {
    tl.to(cur, { scale: 0.84 }, t - 0.08, { dur: 0.08, ease: "in-quad" });
    tl.to(cur, { scale: 1 }, t + 0.04 + hold, { dur: 0.16, ease: "out-quad" });
    const ring = M.layer(scene, x - 40, y - 40);
    Object.assign(ring.style, {
      width: "80px",
      height: "80px",
      borderRadius: "50%",
      border: "3px solid var(--video-accent)",
    });
    M.set(ring, { opacity: 0, scale: 0.3, transformOrigin: "50% 50%" });
    tl.to(ring, { opacity: 0.9 }, t, { dur: 0.05 });
    tl.to(ring, { scale: 1.15 }, t, { dur: 0.5, ease: "out-cubic" });
    tl.to(ring, { opacity: 0 }, t + 0.1, { dur: 0.45, ease: "out-quad" });
    rings.push(ring);
  };
  const tIn = tModel + 0.95;
  tl.to(cur, { opacity: 1 }, tIn, { dur: 0.3 });
  S.cur.x.to(sx(0), tIn, tHold1 - 0.25 - tIn, "in-out-cubic");
  S.cur.y.to(SL.y, tIn, tHold1 - 0.25 - tIn, "in-out-cubic");
  press(tHold1 - 0.05, sx(0), SL.y, t99 - tHold1);
  press(tHold2 + 0.05, sx(99), SL.y, t222 - tHold2);
  press(tRims + 0.3, sx(222), SL.y, 1.1);
  press(tGrows - 0.2, sx(100), SL.y, tHeld - tGrows);
  press(t150 - 1.3, sx(200), SL.y, 1.3);
  // across to the switch
  const tGo = t150 + 0.3;
  S.cur.x.to(segs[1].x, tGo, tRelease - 0.2 - tGo, "in-out-cubic");
  S.cur.y.to(segs[1].y, tGo, tRelease - 0.2 - tGo, "in-out-cubic");
  press(tRelease, segs[1].x, segs[1].y);
  // the handle shows it is held while a drag runs
  const grips = [
    [tHold1 - 0.05, t99],
    [tHold2 + 0.05, t222],
    [tRims + 0.3, tRims + 1.4],
    [tGrows - 0.2, tHeld],
    [t150 - 1.3, t150],
  ];

  tl.draw((t) => {
    const ms = S.tau(t);
    const x = sx(ms);
    handle.setAttribute("cx", x.toFixed(2));
    handle.setAttribute("r", grips.some(([p, q]) => t >= p && t <= q + 0.1) ? 25 : 21);
    run.setAttribute("x2", x.toFixed(2));
    span.setAttribute("x2", M.lerp(sx(99), sx(222), S.bracket(t)).toFixed(2));
    span.style.opacity = S.bracket(t) > 0 ? 1 : 0;
    ends[0].style.opacity = M.clamp(S.bracket(t) * 4, 0, 1).toFixed(3);
    ends[1].style.opacity = M.clamp(S.bracket(t) * 4 - 3, 0, 1).toFixed(3);
    pin.style.opacity = S.pin(t).toFixed(3);
    readout.textContent = `${Math.round(ms)} ms`;
    const r = S.rel(t);
    readout.style.fill = r > 0.5 ? GOLD : INK;
    segs[0].on.style.opacity = (1 - r).toFixed(3);
    segs[0].light.style.opacity = (1 - r).toFixed(3);
    segs[0].dark.style.opacity = r.toFixed(3);
    segs[1].on.style.opacity = r.toFixed(3);
    segs[1].light.style.opacity = r.toFixed(3);
    segs[1].dark.style.opacity = (1 - r).toFixed(3);
    wrap.style.transform = `translate(${(S.cur.x(t) + 3).toFixed(2)}px, ${(S.cur.y(t) + 5).toFixed(2)}px)`;
  });

  chip(ctx, b.speaker.headshot, 625, 24, T.start(5) - 0.1, T.end(5) + 0.25);

  G.con = con;
  G.cursor = cur;
  G.times = times;
  G.vals = vals;
  G.extras.push(wrap, ...rings);
  return [];
}

// ---------------------------------------------------------------- 4: one rim
// S13 opens out until one wall and its rim fill the frame: the measured rim,
// 0.19 mm, against a scale graduated in the model's own 100, 150 and 200 ms
// (the three curves of the paper's Figure 2, read at this section's width).
export function rim(ctx) {
  const { b, t0, tl, T, W, H } = ctx;
  const { svg, S, bars, names, widths, n, w, rims, front } = G;
  const tZoom = t0 + 0.1;
  const tLand = tZoom + 1.5;
  const tClock = T.word(7, "clock");

  // everything but S13 stands down
  const rest = [
    ...bars.filter((_, i) => i !== FIN).map((x) => x.g),
    ...names,
    ...widths,
    ...G.times,
    ...G.vals,
    G.con,
    G.key,
    G.profile,
    G.cursor,
  ];
  tl.to(rest, { opacity: 0 }, t0, { dur: 0.4, ease: "in-cubic" });
  S.dash[FIN].to(0, t0, 0.4, "linear");
  S.zFin.to(1, tZoom, 1.5, "in-out-cubic");

  const fin = M.svg("g", {}, svg);
  const edgeX = FIN_W;
  const yRim = FIN_TOP + rims[FIN] * K_FIN;
  const line = (x1, y1, x2, y2, style, parent = fin) =>
    M.svg("line", { x1, y1, x2, y2, style }, parent);

  // the rock above the wall
  const rockB = rock(fin, { x0: -10, x1: edgeX - 30, y0: -30, y1: FIN_TOP - 10, n: 22, seed: 21 });
  // the cut edge of the strip
  const cut = line(edgeX, 0, edgeX, H, `stroke: ${MUTED}; stroke-width: 2`);

  // the measured rim, dimensioned from the wall
  const dimG = M.svg("g", {}, fin);
  const dx = 230;
  line(dx, FIN_TOP + 8, dx, yRim - 8, `stroke: ${INK}; stroke-width: 3.5`, dimG);
  const head = (y, dir) =>
    M.svg(
      "path",
      {
        d: `M ${dx - 14} ${y + dir * 24} L ${dx} ${y} L ${dx + 14} ${y + dir * 24}`,
        style: `fill: none; stroke: ${INK}; stroke-width: 3.5; stroke-linecap: round; stroke-linejoin: round`,
      },
      dimG,
    );
  head(FIN_TOP + 6, 1);
  head(yRim - 6, -1);
  tx(dimG, dx + 44, (FIN_TOP + yRim) / 2 - 34, "MEASURED RIM, S13", { size: 30, weight: 600, ls: 0.08 });
  tx(dimG, dx + 40, (FIN_TOP + yRim) / 2 + 64, `${rims[FIN].toFixed(2)} mm`, { size: 104, weight: 300 });
  const coreLab = tx(fin, 91, H - 44, "low-pressure core", { size: 40, fill: GROUND });

  // the scale: how deep the model's front stands after 100, 150 and 200 ms
  const scale = M.svg("g", {}, fin);
  const ax = edgeX + 78;
  kicker(scale, ax, 96, "PRESSURE HELD FOR");
  const yOf = (ms) => FIN_TOP + front(FIN, ms) * K_FIN;
  line(ax, FIN_TOP, ax, yOf(200) + 46, `stroke: ${INK}; stroke-width: 3`, scale);
  const tick = (ms) => {
    const y = ms ? yOf(ms) : FIN_TOP;
    const g = M.svg("g", {}, scale);
    line(ax, y, ax + 26, y, `stroke: ${INK}; stroke-width: 3`, g);
    tx(g, ax + 46, y + 12, `${ms} ms`, { fill: MUTED });
    return g;
  };
  const ticks = [tick(0), tick(100), tick(200)];
  // the reading: a hand that runs from the wall at the model's pace and stops
  // on the rim's edge, carried across the scale to the time it stands for
  const hand = M.svg("g", {}, fin);
  // (it starts clear of the dimension, which it would otherwise strike through on the way)
  line(748, 0, edgeX, 0, `stroke: ${INK}; stroke-width: 3; stroke-dasharray: 11 8`, hand);
  line(edgeX, 0, ax + 196, 0, `stroke: ${GOLD}; stroke-width: 6`, hand);
  const reading = tx(hand, ax + 218, 42, "0 ms", { size: 120, weight: 300, fill: GOLD });
  S.hand.to(150, tClock - 0.15, 1.7, "linear");
  tl.draw((t) => {
    const ms = S.hand(t);
    hand.setAttribute("transform", `translate(0 ${yOf(ms).toFixed(2)})`);
    reading.textContent = `${Math.round(ms)} ms`;
  });

  hidden(rockB, cut, dimG, coreLab, scale, hand, ...ticks);
  tl.to([rockB, cut], { opacity: 1 }, tLand - 0.5, { dur: 0.5 });
  tl.to(coreLab, { opacity: 1 }, tLand - 0.1, { dur: 0.4 });
  tl.to(dimG, { opacity: 1 }, tLand - 0.1, { dur: 0.45 });
  tl.to(scale, { opacity: 1 }, tClock - 0.6, { dur: 0.4 });
  tl.to(ticks, { opacity: 1 }, tClock - 0.45, { dur: 0.35, stagger: 0.12 });
  tl.to(hand, { opacity: 1 }, tClock - 0.2, { dur: 0.25 });

  chip(ctx, b.speaker.headshot, 60, 740, tLand - 0.1, T.end(7) + 0.2, true);
  return [G.box, ...G.extras];
}
