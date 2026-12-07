// The scenes of "Tapped, Not Filled, Explained": the paper's audit of the
// hydration stations' activation sensor, drawn rather than cropped.
//
// beam       a station and its infrared beam; four things break it, each one
//            a bottle saved on the Living Dashboard's tile
// codes      the coded activations as two grids of a hundred, inked as bottles
//            saved, then recoded by what the observers saw (Figure 1, Results)
// threshold  the median durations (9.4 s, 1.8 s) and the 3 s cut (Method)
// split      the centrepiece: the dashboard's tally and the 3 s recount run the
//            same six weeks in two stacked panels, drift apart to 51,800 and
//            32,300 (38% lower), then merge into one chart inside Tier 2
//            (4,000 to 65,000). The weekly points are Figure 3's own, read
//            from the PDF's vector paths; the screen settles only on the
//            week-six totals the text gives.
//
// Every number on screen is the paper's; the beam scene's tile counts its four
// illustrative events.

import * as M from "./kit/motion/motion.js";
import { text } from "./kit/beats.js";

const INK = "var(--video-text)";
const INK2 = "var(--video-text-2)";
const GOLD = "var(--video-accent)";
const GOLD2 = "var(--video-accent-2)";
const GROUND = "var(--video-ground)";
const MUTED = "var(--muted)";
const HAIR = "var(--hairline)";
const RULE = "var(--rule)";

const fmt = (v) => Math.round(v).toLocaleString("en-AU");

// an SVG element whose paint goes in its style (so a token resolves)
const sv = (tag, attrs, parent, style = {}) => {
  const e = M.svg(tag, attrs, parent);
  Object.assign(e.style, style);
  return e;
};

// a full-scene SVG on its own layer
const canvasSvg = (scene, W, H) => {
  const root = M.layer(scene, 0, 0);
  const s = M.svg("svg", { width: W, height: H, viewBox: `0 0 ${W} ${H}` }, root);
  Object.assign(s.style, { position: "absolute", left: "0", top: "0", overflow: "visible" });
  return { root, s };
};

// a line of type at (x, y), w wide
const type = (
  parent,
  s,
  x,
  y,
  w,
  { size = 40, weight = 400, align = "left", color = INK, ...rest } = {},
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

const kicker = (parent, s, x, y, w, rest = {}) =>
  type(parent, s, x, y, w, {
    size: 32,
    weight: 600,
    color: GOLD2,
    letterSpacing: "0.08em",
    textTransform: "uppercase",
    ...rest,
  });

const hidden = (els) => {
  M.set(els, { opacity: 0 });
  return els;
};

// -------------------------------------------------------------------- beam
// a station from the front: housing, alcove, spout, a light on top and an
// infrared eye whose beam crosses the alcove; the tile below counts a bottle
// saved each time the beam breaks
export function beam({ b, t0, tl, W, H, scene, cue }) {
  const { root, s } = canvasSvg(scene, W, H);
  const hw = 520;
  const hx = W - 50 - hw;
  const hy = 60;
  const hh = 900;
  const ax = hx + 60;
  const ay = hy + 110;
  const aw = hw - 120;
  const ah = 620;
  const sx = hx + hw / 2; // the spout's centre line
  const beamY = ay + 400;
  const trayY = ay + ah - 44;

  const station = M.svg("g", {}, s);
  sv("rect", { x: hx, y: hy, width: hw, height: hh, rx: 28 }, station, {
    fill: GROUND,
    stroke: INK,
    strokeWidth: 4,
  });
  sv("rect", { x: ax, y: ay, width: aw, height: ah, rx: 14 }, station, {
    fill: HAIR,
    stroke: INK,
    strokeWidth: 3,
  });
  // the spout, out of the alcove's top
  sv(
    "path",
    {
      d: `M${sx - 34} ${ay} L${sx - 34} ${ay + 52} Q${sx - 34} ${ay + 70} ${sx - 16} ${ay + 70} L${sx + 16} ${ay + 70} Q${sx + 34} ${ay + 70} ${sx + 34} ${ay + 52} L${sx + 34} ${ay}`,
    },
    station,
    { fill: GROUND, stroke: INK, strokeWidth: 3 },
  );
  // the drip tray
  sv("rect", { x: ax + 30, y: trayY, width: aw - 60, height: 26, rx: 6 }, station, {
    fill: GROUND,
    stroke: INK,
    strokeWidth: 3,
  });
  // the light on top, and the sensor's eye on the alcove's wall
  const lightY = hy + 55;
  sv("circle", { cx: sx, cy: lightY, r: 20 }, station, {
    fill: GROUND,
    stroke: INK,
    strokeWidth: 3,
  });
  const eye = sv("circle", { cx: ax + 22, cy: beamY, r: 13 }, station, { fill: INK });
  hidden([station]);
  M.appear(tl, station, t0 + 0.1, { dur: 0.6, y: 20 });

  // the beam: dashed at rest, gold while something breaks it
  const beamRest = sv("line", { x1: ax + 36, y1: beamY, x2: ax + aw - 4, y2: beamY }, s, {
    stroke: INK,
    strokeWidth: 3,
    strokeDasharray: "10 12",
    opacity: 0,
  });
  const beamLit = sv("line", { x1: ax + 36, y1: beamY, x2: ax + aw - 4, y2: beamY }, s, {
    stroke: GOLD,
    strokeWidth: 8,
    opacity: 0,
  });
  const glow = sv("circle", { cx: sx, cy: lightY, r: 15 }, s, { fill: GOLD, opacity: 0 });
  const rays = M.svg("g", {}, s);
  for (let k = 0; k < 7; k++) {
    const a = Math.PI * (1 + k / 6);
    sv(
      "line",
      {
        x1: sx + Math.cos(a) * 32,
        y1: lightY + Math.sin(a) * 32,
        x2: sx + Math.cos(a) * 50,
        y2: lightY + Math.sin(a) * 50,
      },
      rays,
      { stroke: GOLD, strokeWidth: 4, strokeLinecap: "round" },
    );
  }
  M.set(rays, { opacity: 0 });
  tl.to(beamRest, { opacity: 1 }, cue(b.at), { dur: 0.4 });
  tl.to(eye, { opacity: 0.4 }, cue(b.at), { dur: 0.15 });
  tl.to(eye, { opacity: 1 }, cue(b.at) + 0.15, { dur: 0.2 });

  // the stream, from the spout down to whatever is under it
  const stream = sv("rect", { x: sx - 7, y: ay + 70, width: 14, height: 1 }, s, {
    fill: INK2,
    opacity: 0,
  });
  M.set(stream, { transformOrigin: "50% 0%" });

  // the things that break the beam, drawn at their resting place under the spout
  const bottle = (level) => {
    const g = M.svg("g", {}, s);
    const bw = 140;
    const bh = 290;
    const bx = sx - bw / 2;
    const by = trayY - bh;
    const clip = `clip-${level}`;
    const defs = M.svg("defs", {}, g);
    const cp = M.svg("clipPath", { id: clip }, defs);
    M.svg("rect", { x: bx, y: by, width: bw, height: bh, rx: 24 }, cp);
    const water = sv(
      "rect",
      { x: bx, y: by, width: bw, height: bh, "clip-path": `url(#${clip})` },
      g,
      {
        fill: INK2,
        opacity: 0.35,
      },
    );
    M.set(water, { scaleY: 0, transformOrigin: "50% 100%" });
    sv("rect", { x: bx, y: by, width: bw, height: bh, rx: 24 }, g, {
      fill: "none",
      stroke: INK,
      strokeWidth: 4,
    });
    sv("rect", { x: sx - 34, y: by - 46, width: 68, height: 50, rx: 8 }, g, {
      fill: GROUND,
      stroke: INK,
      strokeWidth: 4,
    });
    return { g, water, top: by - 46, level };
  };
  const hand = () => {
    const g = M.svg("g", {}, s);
    const y = beamY - 60;
    const x = sx - 90;
    // palm and fingers to the left, thumb up, cuff off to the right
    sv(
      "path",
      {
        d: `M${x} ${y + 45} Q${x} ${y} ${x + 45} ${y} L${x + 170} ${y} L${x + 170} ${y + 112} L${x + 45} ${y + 112} Q${x} ${y + 112} ${x} ${y + 68} Z`,
      },
      g,
      { fill: GROUND, stroke: INK, strokeWidth: 4, strokeLinejoin: "round" },
    );
    sv(
      "path",
      {
        d: `M${x + 80} ${y + 2} Q${x + 70} ${y - 46} ${x + 108} ${y - 52} Q${x + 132} ${y - 46} ${x + 126} ${y + 2}`,
      },
      g,
      { fill: GROUND, stroke: INK, strokeWidth: 4, strokeLinejoin: "round" },
    );
    for (const fy of [28, 56, 84])
      sv("line", { x1: x + 8, y1: y + fy, x2: x + 60, y2: y + fy }, g, {
        stroke: INK,
        strokeWidth: 3,
        strokeLinecap: "round",
      });
    sv("rect", { x: x + 170, y: y - 14, width: 260, height: 140, rx: 6 }, g, {
      fill: INK,
      stroke: INK,
      strokeWidth: 4,
    });
    return { g, top: y };
  };

  // the tags, one per break, down the left
  const tagX = 40;
  const tagW = hx - tagX - 20;
  const tags = b.events.map((ev, k) => {
    const row = M.layer(root, tagX, ay + 40 + k * 180);
    type(row, "+1", 0, 0, 90, { size: 52, weight: 500, color: GOLD });
    type(row, ev.label, 84, 2, tagW - 84, { size: 48, weight: 400, whiteSpace: "nowrap" });
    M.set(row, { opacity: 0 });
    return row;
  });

  // the dashboard tile
  const tileY = hy + hh + 70;
  const tileH = Math.min(420, H - tileY - 60);
  const tile = M.layer(root, 60, tileY);
  const tileBox = M.el("div", {}, tile);
  Object.assign(tileBox.style, {
    position: "absolute",
    width: `${W - 120}px`,
    height: `${tileH}px`,
    border: `3px solid ${RULE}`,
    background: GROUND,
    boxSizing: "border-box",
  });
  kicker(tile, "Living Dashboard", 44, 44, 600);
  type(tile, "Bottles saved", 44, 100, 600, { size: 60, weight: 300 });
  const count = type(tile, "0", W - 120 - 44 - 400, tileH / 2 - 120, 400, {
    size: 210,
    weight: 300,
    align: "right",
    fontVariantNumeric: "tabular-nums",
    lineHeight: 1,
  });
  M.set(tile, { opacity: 0 });
  M.appear(tl, tile, t0 + 0.35, { dur: 0.6, y: 20 });

  // each event: the thing arrives, breaks the beam on its word, then leaves
  const times = b.events.map((ev) => cue(ev.at));
  const things = [];
  b.events.forEach((ev, k) => {
    const c = times[k];
    const isBottle = ev.kind === "full" || ev.kind === "partial";
    const obj = isBottle ? bottle(ev.kind === "full" ? 1 : 0.45) : hand();
    things.push(obj.g);
    const quick = ev.kind === "false";
    const inAt = c - (quick ? 0.3 : 0.4);
    const outAt = c + (ev.kind === "full" ? 0.5 : ev.kind === "partial" ? 0.42 : quick ? 0.2 : 0.7);
    const flowEnd = ev.kind === "partial" ? outAt + 0.12 : quick ? c + 0.35 : outAt + 0.05;
    tl.fromTo(obj.g, { x: 520, opacity: 0 }, { x: 0, opacity: 1 }, inAt, {
      dur: c - inAt,
      ease: "out-cubic",
    });
    tl.to(obj.g, { x: 260, opacity: 0 }, outAt, { dur: 0.28, ease: "in-cubic" });
    if (ev.kind === "rinse")
      tl.sample(obj.g, c + 0.1, 0.5, (p) => ({ y: Math.sin(p * Math.PI * 3) * 10 }));
    // beam, light and stream
    tl.to([beamLit, glow, rays], { opacity: 1 }, c, { dur: 0.08 });
    tl.to([beamLit, glow, rays], { opacity: 0 }, outAt + 0.12, { dur: 0.15 });
    const len = obj.top - (ay + 70);
    tl.set(stream, { scaleY: 0 }, c);
    tl.set(stream, { opacity: 1 }, c + 0.04);
    tl.to(stream, { scaleY: len }, c + 0.04, { dur: 0.15, ease: "out-quad" });
    tl.to(stream, { opacity: 0 }, flowEnd, { dur: 0.12 });
    if (obj.water)
      tl.to(obj.water, { scaleY: obj.level }, c + 0.12, {
        dur: ev.kind === "full" ? 0.35 : 0.25,
        ease: "out-quad",
      });
    // the tag and the tile
    M.appear(tl, tags[k], c, { dur: 0.35, y: 12 });
  });
  tl.draw((t) => {
    count.textContent = String(times.filter((c) => t >= c).length);
  });
  return [root];
}

// ------------------------------------------------------------------- codes
// two grids of a hundred: every square starts inked as a bottle saved, then
// takes its coded category (gold: full fill; half: partial fill; hollow:
// rinse; dashed: false trigger)
export function codes({ b, t0, tl, W, H, scene, cue }) {
  const { root, s } = canvasSvg(scene, W, H);
  const n = 10;
  const gap = 8;
  const gx = 60;
  const legendX = 700;
  const cell = Math.floor((Math.min(legendX - 60 - gx, (H - 3 * 130) / 2) + gap) / n - gap);
  const side = n * (cell + gap) - gap;
  const block = side + 130;
  const top0 = (H - 2 * block + 70) / 2;
  const els = [root];

  b.grids.forEach((grid, gi) => {
    const top = top0 + gi * block + 60;
    const head = kicker(root, grid.label, gx, top - 60, legendX + 300, { size: 34 });
    hidden([head]);
    M.appear(tl, head, t0 + 0.15 + gi * 0.25, { dur: 0.45, y: 10 });

    // the categories, in reading order
    const kinds = grid.groups.flatMap((g, k) => Array.from({ length: g.n }, () => k));
    const recodeAt = cue(grid.at);
    const order = kinds
      .map((_, i) => i)
      .sort((p, q) => M.hash(p + gi * 131) - M.hash(q + gi * 131));
    const rank = new Map(order.map((i, r) => [i, r]));
    const squares = kinds.map((kind, i) => {
      const x = gx + (i % n) * (cell + gap);
      const y = top + Math.floor(i / n) * (cell + gap);
      const g = M.svg("g", {}, s);
      const name = grid.groups[kind].name;
      const dashed = /false/i.test(name) && !/\+/.test(name);
      sv("rect", { x: x + 2, y: y + 2, width: cell - 4, height: cell - 4 }, g, {
        fill: "none",
        stroke: INK,
        strokeWidth: 3,
        strokeDasharray: dashed ? "8 6" : "none",
      });
      const half = /partial/i.test(name)
        ? sv("rect", { x: x + 2, y: y + cell / 2, width: cell - 4, height: cell / 2 - 2 }, g, {
            fill: INK,
            opacity: 0,
          })
        : null;
      const gold = grid.groups[kind].fill
        ? sv("rect", { x, y, width: cell, height: cell }, g, { fill: GOLD, opacity: 0 })
        : null;
      const inked = sv("rect", { x, y, width: cell, height: cell }, g, { fill: INK });
      M.set(g, { opacity: 0, transformOrigin: "50% 50%" });
      const pop = t0 + 0.3 + gi * 0.25 + 0.7 * Math.sqrt(M.hash(i + 7 * gi));
      tl.fromTo(g, { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1 }, pop, {
        dur: 0.3,
        ease: "out-cubic",
      });
      const at = recodeAt + 0.9 * (rank.get(i) / kinds.length);
      tl.to(inked, { opacity: 0 }, at, { dur: 0.25 });
      if (gold) tl.to(gold, { opacity: 1 }, at, { dur: 0.25 });
      if (half) tl.to(half, { opacity: 1 }, at, { dur: 0.25 });
      return { g, kind };
    });

    // the legend: first the dashboard's one category, then the coded ones
    const ly = top;
    const asCounted = M.layer(root, legendX, ly);
    const sw0 = M.el("div", {}, asCounted);
    Object.assign(sw0.style, {
      position: "absolute",
      width: "44px",
      height: "44px",
      background: INK,
    });
    type(asCounted, "Bottles saved", 64, 0, W - legendX - 70, { size: 40 });
    hidden([asCounted]);
    M.appear(tl, asCounted, t0 + 0.6 + gi * 0.25, { dur: 0.4, y: 10 });
    M.vanish(tl, asCounted, recodeAt - 0.1, { dur: 0.25 });

    const rowH = side / 4;
    grid.groups.forEach((g, k) => {
      const row = M.layer(root, legendX, ly + k * rowH);
      const sw = M.svg("svg", { width: 48, height: 48, viewBox: "0 0 48 48" }, row);
      Object.assign(sw.style, { position: "absolute", left: "0", top: "8px" });
      const dashed = /false/i.test(g.name) && !/\+/.test(g.name);
      sv("rect", { x: 2, y: 2, width: 44, height: 44 }, sw, {
        fill: g.fill ? GOLD : "none",
        stroke: g.fill ? GOLD : INK,
        strokeWidth: 3,
        strokeDasharray: dashed ? "8 6" : "none",
      });
      if (/partial/i.test(g.name))
        sv("rect", { x: 2, y: 24, width: 44, height: 22 }, sw, { fill: INK });
      const tx = 66;
      const tw = W - legendX - tx - 30;
      if (!g.unlabelled)
        type(row, `${g.n}%`, tx, -4, tw, {
          size: 56,
          weight: 300,
          color: g.fill ? GOLD : INK,
          fontVariantNumeric: "tabular-nums",
          lineHeight: 1,
        });
      type(row, g.name, tx, g.unlabelled ? 8 : 58, tw, { size: 34, color: INK2 });
      hidden([row]);
      const at = g.lit ? cue(g.lit) : cue(grid.at) + 0.15 + k * 0.18;
      M.appear(tl, row, at, { dur: 0.4, y: 10 });
      if (g.lit) {
        // its squares answer as it lands
        const mine = squares.filter((q) => q.kind === k).map((q) => q.g);
        tl.to(mine, { scale: 1.16 }, at, { dur: 0.2, ease: "out-quad", stagger: 0.004 });
        tl.to(mine, { scale: 1 }, at + 0.25, { dur: 0.3, ease: "in-out-quad", stagger: 0.004 });
      }
    });
  });
  return els;
}

// the speaker's chip: headshot, name and title, at the top of the scene
function speakerChip(root, b, A, W, img) {
  const id = b.speaker.headshot;
  const who = A.people[id] ?? { name: id, title: "" };
  const chip = M.layer(root, 60, 50);
  const face = img(b.speaker);
  face.classList.add("headshot");
  Object.assign(face.style, {
    position: "absolute",
    width: "220px",
    height: "220px",
    left: "0",
    top: "0",
  });
  chip.appendChild(face);
  type(chip, who.name, 260, 36, W - 380, { size: 54, weight: 300 });
  type(chip, who.title, 260, 110, W - 380, { size: 32, color: INK2, textWrap: "balance" });
  hidden([chip]);
  return chip;
}

// ------------------------------------------------------------------- audit
// the campus's twenty-two stations, fourteen of them audited (eight high-,
// six low-traffic); six weeks; the coded activations counting up to 512
export function audit({ b, t0, tl, A, W, H, scene, img, cue }) {
  const { root, s } = canvasSvg(scene, W, H);
  const chip = speakerChip(root, b, A, W, img);
  M.appear(tl, chip, t0 + 0.1, { dur: 0.5, y: 16 });

  // the stations, as small station faces in rows of eight
  const cols = 8;
  const gw = 96;
  const gh = 126;
  const sx = 118;
  const sy = 160;
  const gx = (W - (cols - 1) * sx - gw) / 2;
  const gy = 350;
  const n = b.stations;
  // which are audited: eight high-traffic, six low-traffic, spread by hash
  const order = Array.from({ length: n }, (_, i) => i).sort((p, q) => M.hash(p + 3) - M.hash(q + 3));
  const role = new Map(order.map((i, r) => [i, r < b.high ? "high" : r < b.high + b.low ? "low" : "out"]));
  const lit = [];
  for (let i = 0; i < n; i++) {
    const x = gx + (i % cols) * sx;
    const y = gy + Math.floor(i / cols) * sy;
    const g = M.svg("g", {}, s);
    sv("rect", { x, y, width: gw, height: gh, rx: 12 }, g, { fill: GROUND, stroke: INK, strokeWidth: 3 });
    sv("rect", { x: x + 16, y: y + 26, width: gw - 32, height: gh - 46, rx: 6 }, g, {
      fill: HAIR,
      stroke: INK,
      strokeWidth: 2,
    });
    sv("rect", { x: x + gw / 2 - 8, y: y + 26, width: 16, height: 16 }, g, { fill: INK });
    M.set(g, { opacity: 0, transformOrigin: "50% 50%" });
    tl.fromTo(g, { opacity: 0, scale: 0.7 }, { opacity: 1, scale: 1 }, t0 + 0.3 + 0.03 * i, {
      dur: 0.3,
      ease: "out-cubic",
    });
    const r = role.get(i);
    if (r === "out") {
      tl.to(g, { opacity: 0.35 }, cue(b.at) + 0.2, { dur: 0.4 });
    } else {
      const mark = sv("rect", { x: x - 6, y: y - 6, width: gw + 12, height: gh + 12, rx: 16 }, s, {
        fill: r === "high" ? GOLD : "none",
        stroke: GOLD,
        strokeWidth: 6,
      });
      s.insertBefore(mark, g);
      M.set(mark, { opacity: 0 });
      lit.push({ mark, r });
    }
  }
  lit.forEach(({ mark }, k) => tl.to(mark, { opacity: 1 }, cue(b.at) + 0.04 * k, { dur: 0.25 }));
  const rowsEnd = gy + Math.ceil(n / cols) * sy;
  const legend = M.layer(root, gx, rowsEnd + 6);
  const items = [
    [`${b.high} high-traffic`, "high"],
    [`${b.low} low-traffic`, "low"],
    [`${n - b.high - b.low} outside the audit`, "out"],
  ];
  let lx = 0;
  for (const [label, r] of items) {
    const sw = M.el("div", {}, legend);
    Object.assign(sw.style, {
      position: "absolute",
      left: `${lx}px`,
      top: "8px",
      width: "30px",
      height: "30px",
      boxSizing: "border-box",
      background: r === "high" ? GOLD : "transparent",
      border: `4px solid ${r === "out" ? MUTED : GOLD}`,
    });
    type(legend, label, lx + 44, 0, 320, { size: 34, whiteSpace: "nowrap" });
    lx += r === "high" ? 270 : 262;
  }
  hidden([legend]);
  M.appear(tl, legend, cue(b.at) + 0.4, { dur: 0.4, y: 8 });

  // six weeks
  const wy = rowsEnd + 110;
  const weeks = M.layer(root, 0, wy);
  const ww = (W - 120 - (b.weeks - 1) * 12) / b.weeks;
  for (let k = 0; k < b.weeks; k++) {
    const cell = M.el("div", {}, weeks);
    Object.assign(cell.style, {
      position: "absolute",
      left: `${60 + k * (ww + 12)}px`,
      top: "0",
      width: `${ww}px`,
      height: "70px",
      boxSizing: "border-box",
      border: `3px solid ${RULE}`,
    });
    type(weeks, `Week ${k + 1}`, 60 + k * (ww + 12), 15, ww, { size: 34, align: "center" });
  }
  hidden([weeks]);
  M.appear(tl, weeks, cue(b.weeksAt), { dur: 0.45, y: 10 });

  // the coded activations
  const cy0 = wy + 130;
  const count = type(root, "0", 60, cy0, W - 120, {
    size: 200,
    weight: 300,
    align: "center",
    color: GOLD,
    lineHeight: 1,
    fontVariantNumeric: "tabular-nums",
  });
  const under = type(root, "coded activations", 60, cy0 + 210, W - 120, { size: 44, align: "center" });
  const parts = type(
    root,
    `${b.split[0]} high-traffic · ${b.split[1]} low-traffic`,
    60,
    cy0 + 275,
    W - 120,
    { size: 36, align: "center", color: INK2 },
  );
  hidden([count, under, parts]);
  const ca = cue(b.codedAt);
  M.appear(tl, [count, under], ca - 0.1, { dur: 0.4, y: 10 });
  M.appear(tl, parts, ca + 1.1, { dur: 0.4, y: 8 });
  const e = M.ease("out-cubic");
  tl.draw((t) => {
    count.textContent = fmt(b.coded * e(M.clamp((t - ca) / 1.0, 0, 1)));
  });
  return [root];
}

// --------------------------------------------------------------- threshold
// the median durations as bars on a seconds axis; a 3 s line sweeps in and
// leaves out the short one
export function threshold({ b, t0, tl, A, W, H, scene, img, cue }) {
  const { root, s } = canvasSvg(scene, W, H);
  const chip = speakerChip(root, b, A, W, img);
  M.appear(tl, chip, t0 + 0.1, { dur: 0.5, y: 16 });

  const x0 = 80;
  const x1 = W - 80;
  const maxS = 10;
  const X = (v) => x0 + ((x1 - x0) * v) / maxS;
  const head = kicker(root, "Median duration", x0, 330, 700, { size: 34 });
  const rowsTop = 470;
  const barH = 230;
  const rowStep = 400;
  const axisY = rowsTop + 2 * rowStep - 40;
  hidden([head]);
  M.appear(tl, head, t0 + 0.3, { dur: 0.4, y: 10 });

  // the axis
  // it draws out across the first sentence, a second at a time
  const axA = t0 + 0.5;
  const axDur = Math.max(1.5, cue("lasts") - axA);
  const axLine = sv("line", { x1: x0, y1: axisY, x2: x1, y2: axisY }, s, {
    stroke: INK,
    strokeWidth: 3,
  });
  M.prepDraw([axLine]);
  tl.to(axLine, { strokeDashoffset: 0 }, axA, { dur: axDur, ease: "linear" });
  for (let v = 0; v <= maxS; v++) {
    const tk = sv("line", { x1: X(v), y1: axisY, x2: X(v), y2: axisY + (v % 2 ? 12 : 20) }, s, {
      stroke: INK,
      strokeWidth: 3,
    });
    M.set(tk, { opacity: 0 });
    tl.to(tk, { opacity: 1 }, axA + (axDur * v) / maxS, { dur: 0.15 });
  }
  const ticks = [];
  for (let v = 0; v <= maxS; v += 2) {
    const lab = type(root, `${v}`, X(v) - 60, axisY + 28, 120, {
      size: 36,
      align: "center",
      color: INK2,
    });
    ticks.push(lab);
  }
  ticks.push(
    type(root, "seconds", x1 - 300, axisY + 82, 300, { size: 34, align: "right", color: INK2 }),
  );
  hidden(ticks);
  ticks.forEach((lab, i) =>
    M.appear(tl, lab, i < ticks.length - 1 ? axA + (axDur * 2 * i) / maxS : axA + axDur, {
      dur: 0.3,
      y: 8,
    }),
  );

  // the bars, each drawing out to its median on its word
  const bars = b.bars.map((bar, k) => {
    const y = rowsTop + k * rowStep;
    const label = type(root, bar.label, x1 - 620, y - 4, 620, { size: 42, align: "right" });
    const rect = sv("rect", { x: x0, y: y + 60, width: X(bar.value) - x0, height: barH }, s, {
      fill: bar.gold ? GOLD : INK,
    });
    M.set(rect, { scaleX: 0, transformOrigin: "0% 50%" });
    const at = cue(bar.at);
    const valueX = bar.value > 5 ? X(bar.value) - 300 : X(bar.value) + 28;
    const value = type(root, `${bar.value} s`, valueX, y + 60 + barH / 2 - 44, 300, {
      size: 80,
      weight: 300,
      align: bar.value > 5 ? "right" : "left",
      color: bar.value > 5 ? GROUND : INK,
      fontVariantNumeric: "tabular-nums",
    });
    hidden([label, value]);
    const from = cue(bar.from, at - 0.4);
    M.appear(tl, label, from - 0.1, { dur: 0.35, y: 10 });
    tl.to(rect, { scaleX: 1 }, from, { dur: at + 0.35 - from, ease: "out-cubic" });
    tl.to(value, { opacity: 1 }, at, { dur: 0.35 });
    return { rect, label, value, y, bar };
  });

  // the cut: a line from zero to 3 s, the short bar struck as it passes
  const cutX = X(b.cut);
  const lineTop = rowsTop - 30;
  const cutG = M.svg("g", {}, s);
  sv("line", { x1: x0, y1: lineTop, x2: x0, y2: axisY }, cutG, {
    stroke: INK,
    strokeWidth: 5,
    strokeDasharray: "16 10",
  });
  const shade = sv("rect", { x: x0, y: lineTop, width: cutX - x0, height: axisY - lineTop }, s, {
    fill: HAIR,
    opacity: 0,
  });
  s.insertBefore(shade, s.firstChild);
  M.set(cutG, { opacity: 0 });
  const go = cue("recounted");
  const sweep0 = cue("leaving");
  const arrive = cue(b.cutAt);
  tl.to(cutG, { opacity: 1 }, go, { dur: 0.3 });
  tl.to(cutG, { x: cutX - x0 }, sweep0, { dur: arrive - sweep0, ease: "in-out-cubic" });
  const cutLabel = type(root, `${b.cut} s`, cutX + 18, lineTop + 4, 300, {
    size: 64,
    weight: 400,
    fontVariantNumeric: "tabular-nums",
  });
  hidden([cutLabel]);
  M.appear(tl, cutLabel, arrive, { dur: 0.35, y: 10 });
  tl.to(shade, { opacity: 1 }, arrive, { dur: 0.4 });
  // when the sweeping line passes the end of each short bar
  const e = M.ease("in-out-cubic");
  for (const bb of bars.filter((q) => q.bar.value < b.cut)) {
    const frac = (X(bb.bar.value) - x0) / (cutX - x0);
    let p = 0;
    while (p < 1 && e(p) < frac) p += 0.005;
    const at = sweep0 + p * (arrive - sweep0);
    const strike = sv(
      "line",
      { x1: x0 - 16, y1: bb.y + 60 + barH + 16, x2: X(bb.bar.value) + 16, y2: bb.y + 60 - 16 },
      s,
      { stroke: INK, strokeWidth: 6, strokeLinecap: "round" },
    );
    M.prepDraw([strike]);
    tl.to(bb.rect, { opacity: 0.3 }, at, { dur: 0.3 });
    tl.to(bb.value, { opacity: 0.4 }, at, { dur: 0.3 });
    M.drawOn(tl, [strike], at, 0.3);
  }
  return [root];
}

// ------------------------------------------------------------------- split
// two panels, stacked, run the same six weeks: the dashboard's unfiltered
// tally over the 3 s recount, each a counter over its cumulative line on the
// same axes; a gold bar between them is the running difference. Then the
// lower panel rises into the upper and the two lines share the chart that
// states the finding: both inside Tier 2 at every checkpoint.
export function split({ b, t0, t1, tl, T, W, H, scene, cue }) {
  const { root, s } = canvasSvg(scene, W, H);
  const C = Object.fromEntries(Object.entries(b.cues).map(([k, v]) => [k, cue(v)]));
  const dash = b.series.dashboard;
  const rec = b.series.recount;
  const weeks = dash.length - 1;
  const vmax = 70000;
  const [tierLo, tierHi] = b.tiers;

  // the six weeks run from "Week" to "six"
  const runA = C.run + 0.05;
  const runB = C.six + 0.25;
  const weekAt = (t) => M.clamp((t - runA) / (runB - runA), 0, 1) * weeks;
  const valueAt = (ser, w) => {
    const i = Math.min(Math.floor(w), weeks - 1);
    return M.lerp(ser[i], ser[i + 1], w - i);
  };

  // ---- the frames
  const px = 40;
  const pw = W - 80;
  const ph = 580;
  const pyA = 170;
  const pyB = pyA + ph + 180;
  const panels = [
    { y: pyA, head: "Living Dashboard", sub: "Unfiltered count", ser: dash, dashed: false },
    { y: pyB, head: "Duration recount", sub: "3s-filtered count", ser: rec, dashed: true },
  ].map((p, k) => {
    const frame = M.layer(root, px, p.y);
    const box = M.el("div", {}, frame);
    Object.assign(box.style, {
      position: "absolute",
      width: `${pw}px`,
      height: `${ph}px`,
      border: `3px solid ${RULE}`,
      background: GROUND,
      boxSizing: "border-box",
    });
    const words = M.layer(root, px, p.y);
    kicker(words, p.head, 40, 36, 520);
    type(words, p.sub, 40, 84, 520, { size: 42, weight: 300 });
    const count = type(words, "0", pw - 40 - 480, 22, 480, {
      size: 124,
      weight: 300,
      align: "right",
      lineHeight: 1,
      fontVariantNumeric: "tabular-nums",
      transformOrigin: "100% 50%",
    });
    hidden([frame, words]);
    M.appear(tl, frame, t0 + 0.05 + k * 0.15, { dur: 0.5, y: 16 });
    M.appear(tl, words, t0 + 0.15 + k * 0.15, { dur: 0.5, y: 16 });
    // the chart's rectangle inside the panel, in scene px
    const rect = { l: px + 170, r: px + pw - 50, t: p.y + 200, b: p.y + ph - 44, vm: 55000 };
    return { ...p, frame, words, count, rect };
  });
  // the svg sits over the frames: move it to the end of the layer
  root.appendChild(s);

  // the shared, final chart
  const F = { l: 190, r: W - 225, t: 250, b: 1230 };

  // ---- the ticker
  const tick = M.layer(root, 0, 40);
  kicker(tick, "Audit week", 80, 30, 300, { size: 34 });
  const nums = Array.from({ length: weeks }, (_, i) =>
    type(tick, `${i + 1}`, 420 + i * 100 - 40, 0, 80, {
      size: 72,
      weight: 300,
      align: "center",
      fontVariantNumeric: "tabular-nums",
    }),
  );
  hidden([tick]);
  M.appear(tl, tick, t0 + 0.1, { dur: 0.45, y: 10 });

  // ---- the difference strip between the panels
  const stripY = pyA + ph + 30;
  const strip = M.layer(root, 0, stripY);
  kicker(strip, "Difference", 80, 0, 400, { size: 34 });
  const gapScale = 0.03; // px per unit: 20,000 is 600 px
  const pct = type(strip, "", 690, 36, 360, {
    size: 66,
    whiteSpace: "nowrap",
    weight: 300,
    color: GOLD,
    fontVariantNumeric: "tabular-nums",
    lineHeight: 1,
  });
  hidden([strip, pct]);
  M.appear(tl, strip, t0 + 0.3, { dur: 0.45, y: 10 });
  const gapBar = sv("rect", { x: 80, y: stripY + 56, width: 0, height: 44 }, s, { fill: GOLD });
  M.set(pct, { opacity: 0 });
  tl.to(pct, { opacity: 1 }, C.gap, { dur: 0.3 });

  // ---- the chart marks, positioned by the draw below
  const Y = (r, v) => r.b - ((r.b - r.t) * v) / (r.vm ?? vmax);
  const Xw = (r, w) => r.l + ((r.r - r.l) * w) / weeks;
  const grids = [20000, 40000];
  const mk = panels.map((p) => {
    const g = M.svg("g", {}, s);
    const base = sv("line", {}, g, { stroke: INK, strokeWidth: 3 });
    const gl = grids.map(() => sv("line", {}, g, { stroke: HAIR, strokeWidth: 2 }));
    const line = sv("path", {}, g, {
      fill: "none",
      stroke: INK,
      strokeWidth: 7,
      strokeLinejoin: "round",
      strokeLinecap: "round",
      strokeDasharray: p.dashed ? "20 12" : "none",
    });
    const labs = grids.map((v) =>
      type(root, fmt(v), 0, 0, 150, { size: 34, align: "right", color: INK2 }),
    );
    hidden([g, ...labs]);
    M.appear(tl, g, t0 + 0.35, { dur: 0.45, y: 0 });
    tl.to(labs, { opacity: 1 }, t0 + 0.35, { dur: 0.45 });
    return { g, base, gl, line, labs };
  });
  // in the recount's panel, the dashboard's line as a ghost, and the gap
  // between the two filled gold, once the recount's total is said
  const ghost = sv("path", {}, s, {
    fill: "none",
    stroke: MUTED,
    strokeWidth: 4,
    strokeLinejoin: "round",
    opacity: 0,
  });
  const gapFill = sv("path", {}, s, { fill: GOLD, opacity: 0 });
  s.insertBefore(gapFill, mk[1].g);
  tl.to(ghost, { opacity: 1 }, C.recount + 0.3, { dur: 0.5 });
  tl.to(gapFill, { opacity: 0.4 }, C.gap, { dur: 0.5 });
  tl.to([ghost, gapFill], { opacity: 0 }, C.merge - 0.1, { dur: 0.35 });

  // the lower panel's own gridline labels go as it merges (the upper's stay)
  M.vanish(tl, mk[1].labs, C.merge, { dur: 0.3 });

  // the tier band and its bounds, in the final chart's place
  const band = sv("rect", { x: F.l, width: F.r - F.l }, s, { fill: HAIR, opacity: 0.45 });
  s.insertBefore(band, s.firstChild);
  const lo = sv("line", { x1: F.l, x2: F.r, y1: Y(F, tierLo), y2: Y(F, tierLo) }, s, {
    stroke: INK,
    strokeWidth: 3,
    strokeDasharray: "12 10",
    opacity: 0,
  });
  const hi = sv("line", { x1: F.l, x2: F.r, y1: Y(F, tierHi), y2: Y(F, tierHi) }, s, {
    stroke: INK,
    strokeWidth: 3,
    strokeDasharray: "12 10",
    opacity: 0,
  });
  const tier2 = type(root, "Tier 2", F.l + 24, Y(F, tierHi) + 18, 300, {
    size: 56,
    weight: 400,
    color: GOLD2,
  });
  const tier3 = type(root, "Tier 3", F.l + 24, F.t - 4, 300, { size: 34, color: INK2 });
  const tier1 = type(root, "Tier 1", F.r - 324, Y(F, tierLo) + 6, 300, {
    size: 34,
    color: INK2,
    align: "right",
  });
  const loLab = type(root, fmt(tierLo), F.l - 170, Y(F, tierLo) - 22, 150, {
    size: 36,
    align: "right",
  });
  const hiLab = type(root, fmt(tierHi), F.l - 170, Y(F, tierHi) - 22, 150, {
    size: 36,
    align: "right",
  });
  const zero = type(root, "0", F.l - 170, F.b - 22, 150, { size: 36, align: "right", color: INK2 });
  hidden([tier2, tier3, tier1, loLab, hiLab, zero]);
  M.appear(tl, zero, C.merge + 1.15, { dur: 0.4, y: 8 });
  M.appear(tl, [tier2, tier3], C.tier + 0.3, { dur: 0.45, y: 10, stagger: 0.15 });
  M.vanish(tl, mk[0].labs, C.tier, { dur: 0.3 });
  tl.to(lo, { opacity: 1 }, C.low, { dur: 0.3 });
  M.appear(tl, [loLab, tier1], C.low, { dur: 0.4, y: 8 });
  tl.to(hi, { opacity: 1 }, C.high, { dur: 0.3 });
  M.appear(tl, hiLab, C.high, { dur: 0.4, y: 8 });

  // the final chart's week axis, line ends and checkpoints
  const wk = Array.from({ length: weeks }, (_, i) =>
    type(root, `${i + 1}`, Xw(F, i + 1) - 40, F.b + 16, 80, {
      size: 36,
      align: "center",
      color: INK2,
    }),
  );
  const wkTitle = type(root, "Audit week", F.l, F.b + 70, F.r - F.l, {
    size: 34,
    align: "center",
    color: INK2,
  });
  const ends = panels.map((p) =>
    type(root, fmt(p.ser[weeks]), F.r + 22, Y(F, p.ser[weeks]) - 30, 200, {
      size: 48,
      weight: 300,
      fontVariantNumeric: "tabular-nums",
    }),
  );
  const legend = M.layer(root, F.l, F.t - 170);
  panels.forEach((p, k) => {
    const sw = M.svg("svg", { width: 90, height: 20, viewBox: "0 0 90 20" }, legend);
    Object.assign(sw.style, { position: "absolute", left: "0", top: `${k * 56 + 18}px` });
    sv("line", { x1: 4, y1: 10, x2: 86, y2: 10 }, sw, {
      stroke: INK,
      strokeWidth: 7,
      strokeLinecap: "round",
      strokeDasharray: p.dashed ? "20 12" : "none",
    });
    type(legend, p.sub, 110, k * 56, 500, { size: 40 });
  });
  hidden([...wk, wkTitle, ...ends, legend]);
  const settled = C.merge + 1.35;
  M.appear(tl, [legend, ...wk, wkTitle], settled - 0.2, { dur: 0.45, y: 8, stagger: 0.03 });
  M.appear(tl, ends, settled, { dur: 0.45, y: 8, stagger: 0.15 });
  const dots = panels.flatMap((p) =>
    p.ser.slice(1).map((v, i) => {
      const d = sv("circle", { cx: Xw(F, i + 1), cy: Y(F, v), r: 13 }, s, {
        fill: GOLD,
        stroke: GROUND,
        strokeWidth: 4,
      });
      M.set(d, { opacity: 0, transformOrigin: "50% 50%" });
      return { d, i };
    }),
  );
  dots.forEach(({ d, i }) =>
    tl.fromTo(d, { opacity: 0, scale: 0.3 }, { opacity: 1, scale: 1 }, C.hold + i * 0.09, {
      dur: 0.3,
      ease: "out-back",
    }),
  );
  const note = type(root, "Tier 2 at all six weekly checkpoints", 60, F.b + 150, W - 120, {
    size: 42,
    weight: 400,
    align: "center",
  });
  hidden([note]);
  M.appear(tl, note, C.hold + 0.6, { dur: 0.45, y: 10 });

  // ---- what goes at the merge
  const leaving = [tick, strip, ...panels.flatMap((p) => [p.frame, p.words])];
  M.vanish(tl, leaving, C.merge - 0.1, { dur: 0.4 });
  tl.to(gapBar, { opacity: 0 }, C.merge - 0.1, { dur: 0.35 });

  // the counters' moments on their words
  for (const [k, at] of [
    [0, C.dashboard],
    [1, C.recount],
  ]) {
    tl.to(panels[k].count, { scale: 1.08 }, at, { dur: 0.2, ease: "out-quad" });
    tl.to(panels[k].count, { scale: 1 }, at + 0.7, { dur: 0.4, ease: "in-out-quad" });
  }

  // ---- the draw: everything that follows the week and the merge
  const mergeE = M.ease("in-out-cubic");
  const lerpRect = (a, f, p) => ({
    l: M.lerp(a.l, f.l, p),
    r: M.lerp(a.r, f.r, p),
    t: M.lerp(a.t, f.t, p),
    b: M.lerp(a.b, f.b, p),
    vm: M.lerp(a.vm ?? vmax, f.vm ?? vmax, p),
  });
  const tierE = M.ease("out-cubic");
  tl.draw((t) => {
    const w = weekAt(t);
    const mp = mergeE(M.clamp((t - C.merge) / 1.2, 0, 1));
    panels.forEach((p, k) => {
      const r = lerpRect(p.rect, F, mp);
      const m = mk[k];
      m.base.setAttribute("x1", r.l);
      m.base.setAttribute("x2", r.r);
      m.base.setAttribute("y1", r.b);
      m.base.setAttribute("y2", r.b);
      grids.forEach((v, i) => {
        const y = Y(r, v);
        m.gl[i].setAttribute("x1", r.l);
        m.gl[i].setAttribute("x2", r.r);
        m.gl[i].setAttribute("y1", y);
        m.gl[i].setAttribute("y2", y);
        M.set(m.labs[i], { x: r.l - 170, y: y - 22 });
      });
      const pts = [];
      const whole = Math.floor(w);
      for (let i = 0; i <= whole; i++) pts.push([Xw(r, i), Y(r, p.ser[i])]);
      if (w > whole) pts.push([Xw(r, w), Y(r, valueAt(p.ser, w))]);
      m.line.setAttribute(
        "d",
        pts.length > 1
          ? `M${pts.map((q) => q.map((v) => v.toFixed(1)).join(" ")).join(" L")}`
          : "M0 0",
      );
      m.line.style.opacity = pts.length > 1 ? 1 : 0;
      p.count.textContent = fmt(Math.round(valueAt(p.ser, w) / 100) * 100);
      const lit = k ? C.recount : C.dashboard;
      p.count.style.color = t >= lit && t < lit + 0.9 ? GOLD : INK;
    });
    // the ghost and the gap, in the recount's panel as it stands
    {
      const r = panels[1].rect;
      const up = [];
      const down = [];
      const whole = Math.floor(w);
      for (let i = 0; i <= whole; i++) {
        up.push([Xw(r, i), Y(r, dash[i])]);
        down.push([Xw(r, i), Y(r, rec[i])]);
      }
      if (w > whole) {
        up.push([Xw(r, w), Y(r, valueAt(dash, w))]);
        down.push([Xw(r, w), Y(r, valueAt(rec, w))]);
      }
      const P = (pts) => pts.map((q) => q.map((v) => v.toFixed(1)).join(" ")).join(" L");
      ghost.setAttribute("d", up.length > 1 ? `M${P(up)}` : "M0 0");
      gapFill.setAttribute("d", up.length > 1 ? `M${P(up)} L${P(down.reverse())} Z` : "M0 0");
    }
    // the ticker
    nums.forEach((el, i) => {
      el.style.color = w >= i + 1 ? INK : w > i ? GOLD : MUTED;
    });
    // the difference
    const gap = valueAt(dash, w) - valueAt(rec, w);
    gapBar.setAttribute("width", Math.max(0, gap * gapScale).toFixed(1));
    const pp = M.clamp((t - C.gap) / 0.9, 0, 1);
    const shown = Math.round(38 * M.ease("out-cubic")(pp));
    pct.textContent = `${shown}% lower`;
    // the tier band grows up from its floor
    const tp = tierE(M.clamp((t - C.tier) / 0.8, 0, 1));
    const yLo = Y(F, tierLo);
    const yHi = M.lerp(yLo, Y(F, tierHi), tp);
    band.setAttribute("y", yHi);
    band.setAttribute("height", Math.max(0, yLo - yHi));
    band.style.opacity = tp > 0 ? 0.45 : 0;
  });

  return [root];
}

// ----------------------------------------------------------------- authors
// the three authors down the frame, each with name, title and school
export function authors({ b, t0, tl, A, W, H, scene, img, cue }) {
  const root = M.layer(scene, 0, 0);
  const size = 300;
  const rowH = size + 90;
  const top = (H - b.people.length * rowH + 90) / 2;
  b.people.forEach((id, k) => {
    const who = A.people[id] ?? { name: id, title: "", school: "" };
    const row = M.layer(root, 70, top + k * rowH);
    const face = img({ headshot: id });
    face.classList.add("headshot");
    Object.assign(face.style, {
      position: "absolute",
      width: `${size}px`,
      height: `${size}px`,
      left: "0",
      top: "0",
    });
    row.appendChild(face);
    const tx = size + 44;
    const tw = W - 70 - tx - 60;
    type(row, who.name, tx, 70, tw, { size: 56, weight: 300 });
    type(row, `${who.title}\n${who.school}`, tx, 146, tw, {
      size: 32,
      color: INK2,
      lineHeight: 1.3,
    });
    hidden([row]);
    M.appear(tl, row, cue(b.at) + k * 0.35, { dur: 0.5, y: 16 });
  });
  return [root];
}
