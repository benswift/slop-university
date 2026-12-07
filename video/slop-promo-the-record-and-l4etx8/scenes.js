// Fenna Okoro's research as a survey sheet, and a flight over it. data.json
// (make-data.py, beside this file) holds the layout: one mark per output, six
// regions, the contours, the tracks of citation, her five most-cited outputs
// and her two grants, with her figures as facts.json had them.
//
// The sheet is built once, in `survey`, and shared: every scene but the last
// returns nothing, so nothing clears between lines, and `whole` returns the
// lot. The camera is a list of moves the scenes add to; one draw sets the
// map's viewBox from it on every seek, so the linework is drawn at the scale
// it is seen at, and places the type (region names, plates) at a constant
// size over the points it belongs to.

import * as M from "./kit/motion/motion.js";
import { figure } from "./kit/beats.js";

export async function load({ spec, images }) {
  // Her hero is a landscape picture with her left of centre, and a portrait
  // frame takes its middle third: hold the crop on her instead. The hero and
  // quote beats clone this image, style and all.
  const hero = images[`assets/people/${spec.person}.avif`];
  if (hero) hero.style.objectPosition = "27% 50%";
  return fetch("data.json").then((r) => r.json());
}

const style = (el, s) => {
  Object.assign(el.style, s);
  return el;
};
const INK = "var(--video-text)";
const GOLD = "var(--video-accent)";
const GROUND = "var(--video-ground)";
const RULE = "var(--rule)";
const MUTED = "var(--muted)";
const HAIR = "var(--hairline)";

// an SVG element whose paint comes from the stage's tokens (a presentation
// attribute cannot hold a var(), a style can)
const vec = (tag, attrs, paint, parent) => style(M.svg(tag, attrs, parent), paint);
const div = (parent, s = {}, textContent) => {
  const d = M.el("div", textContent == null ? {} : { text: textContent }, parent);
  style(d, { position: "absolute", left: "0", top: "0", ...s });
  return d;
};

const X = {}; // the sheet, shared by the scenes

// ---------------------------------------------------------------- the camera
// A state is the sheet point at the centre of the frame and the zoom. Moving
// in, the place arrived at glides straight to the centre while the zoom runs
// logarithmically; pulling back, the place left glides straight off; a
// crossing at one height lifts a little on the way, as a flight does.
function glide(a, b, p, lift) {
  if (p <= 0) return a;
  if (p >= 1) return b;
  if (a.z === b.z) {
    return {
      cx: M.lerp(a.cx, b.cx, p),
      cy: M.lerp(a.cy, b.cy, p),
      z: a.z * (1 - lift * Math.sin(Math.PI * p)),
    };
  }
  const z = Math.exp(M.lerp(Math.log(a.z), Math.log(b.z), p));
  if (b.z > a.z) {
    const k = (a.z * (1 - p)) / z;
    return { cx: b.cx + (a.cx - b.cx) * k, cy: b.cy + (a.cy - b.cy) * k, z };
  }
  const k = (b.z * p) / z;
  return { cx: a.cx + (b.cx - a.cx) * k, cy: a.cy + (b.cy - a.cy) * k, z };
}

function cameraAt(t) {
  let s = X.home;
  for (const m of X.moves) {
    if (t <= m.t) break;
    s = glide(s, m.to, M.ease(m.ease)(M.clamp((t - m.t) / m.dur, 0, 1)), m.lift);
  }
  return s;
}

// a move to a place: whatever the last stop put up comes down as it starts
function moveTo(tl, to, t, dur, { ease = "in-out-cubic", lift = 0.14 } = {}) {
  X.moves.push({ t, dur, to, ease, lift });
  X.moves.sort((a, b) => a.t - b.t);
  if (X.up.length) M.vanish(tl, X.up, t - 0.1, { dur: 0.3 });
  X.up = [];
}

// the frame centred on a sheet point, kept on the sheet
function view(x, y, z) {
  const { W, H } = X;
  return {
    cx: M.clamp(x, W / 2 / z, W - W / 2 / z),
    cy: M.clamp(y, H / 2 / z, H - H / 2 / z),
    z,
  };
}

// ------------------------------------------------------------------ the type
// something held over a sheet point at a constant size: the wrapper follows
// the camera (the draw moves it), the inner element is the timeline's
function over(x, y) {
  const wrap = div(X.hud);
  const inner = div(wrap);
  X.pins.push({ wrap, x, y });
  M.set(inner, { opacity: 0 });
  return inner;
}

// a plate: a title and what is counted of it, tied by a gold leader to its
// point. `at` is [dx, dy, width], the plate's corner from the point, in
// frame pixels.
function plate(x, y, [dx, dy, w], build) {
  const inner = over(x, y);
  const box = div(inner, {
    left: `${dx}px`,
    top: `${dy}px`,
    width: `${w}px`,
    padding: "20px 26px 22px",
    background: GROUND,
    border: `2px solid ${RULE}`,
    boxSizing: "border-box",
  });
  build(box);
  const h = box.offsetHeight;
  // the leader: from just off the point to the nearest edge of the plate
  const ex = M.clamp(0, dx + 28, dx + w - 28);
  const ey = dy > 0 ? dy : dy + h < 0 ? dy + h : M.clamp(0, dy + 20, dy + h - 20);
  const fx = dy > 0 || dy + h < 0 ? ex : dx > 0 ? dx : dx + w;
  const len = Math.hypot(fx, ey) || 1;
  const off = 26;
  const s = M.svg("svg", { width: 2, height: 2 }, inner);
  style(s, { position: "absolute", left: "0", top: "0", overflow: "visible" });
  vec(
    "line",
    { x1: (fx / len) * off, y1: (ey / len) * off, x2: fx, y2: ey },
    { stroke: GOLD, strokeWidth: "3px" },
    s,
  );
  return inner;
}

const plateTitle = (box, s, size = 36) =>
  div(
    box,
    {
      position: "static",
      fontSize: `${size}px`,
      fontWeight: "400",
      lineHeight: "1.2",
      color: INK,
      textWrap: "balance",
    },
    s,
  );
const plateCount = (box, s) =>
  div(
    box,
    {
      position: "static",
      marginTop: "10px",
      fontSize: "32px",
      fontWeight: "600",
      color: GOLD,
      fontVariantNumeric: "tabular-nums",
    },
    s,
  );

// ------------------------------------------------------------------- survey
// The sheet draws itself: the neatline and graticule, the contours ring by
// ring from the foot of each hill, the marks, the tracks, the names.
export function survey({ b, t0, tl, S, T, A, W, H, scene, cue }) {
  const D = A.data;
  const map = D.sheet.map;
  Object.assign(X, { W, H, D, home: { cx: W / 2, cy: H / 2, z: 1 }, moves: [], up: [], pins: [] });

  const root = div(scene, { width: `${W}px`, height: `${H}px` });
  X.root = root;
  M.set(root, { opacity: 0 });
  tl.to(root, { opacity: 1 }, t0, { dur: 0.4 });

  const svg = M.svg("svg", { width: W, height: H, viewBox: `0 0 ${W} ${H}` }, root);
  style(svg, { position: "absolute", left: "0", top: "0" });
  // the legend and the figures under the map: part of the sheet, so it scales
  const panel = div(root, { transformOrigin: "0 0" });
  X.hud = div(root);

  // ---- the neatline and the graticule
  const frame = M.svg("g", {}, svg);
  const cell = map.w / 8;
  let grid = "";
  for (let x = map.x + cell; x < map.x + map.w - 1; x += cell)
    grid += `M ${x} ${map.y} V ${map.y + map.h} `;
  for (let y = map.y + cell; y < map.y + map.h - 1; y += cell)
    grid += `M ${map.x} ${y} H ${map.x + map.w} `;
  const lines = vec(
    "path",
    { d: grid, fill: "none" },
    { stroke: HAIR, strokeWidth: "1.2px" },
    frame,
  );
  const neat = vec(
    "rect",
    { x: map.x, y: map.y, width: map.w, height: map.h, fill: "none" },
    { stroke: RULE, strokeWidth: "3px" },
    frame,
  );
  const inner = vec(
    "rect",
    { x: map.x - 10, y: map.y - 10, width: map.w + 20, height: map.h + 20, fill: "none" },
    { stroke: RULE, strokeWidth: "1px" },
    frame,
  );
  M.set([lines, inner], { opacity: 0 });
  M.prepDraw([neat]);
  M.drawOn(tl, [neat], t0 + 0.1, 0.9, 0, "in-out-cubic");
  tl.to([lines, inner], { opacity: 1 }, t0 + 0.5, { dur: 0.6 });

  // ---- the contours: every fourth is an index contour, drawn heavier
  const tC = cue(b.contours);
  const rings = M.svg("g", {}, svg);
  D.contours
    .toSorted((p, q) => p.level - q.level || p.region - q.region)
    .forEach((c) => {
      const index = c.level % 4 === 0;
      const p = vec(
        "path",
        { d: c.d, fill: "none" },
        {
          stroke: INK,
          strokeWidth: index ? "2.2px" : "1.1px",
          strokeOpacity: index ? "0.8" : "0.42",
          strokeLinejoin: "round",
        },
        rings,
      );
      M.prepDraw([p]);
      M.drawOn(tl, [p], tC - 0.15 + c.level * 0.07 + M.hash(c.region + 3) * 0.12, 0.7 + c.len / 5000, 0, "out-cubic");
    });

  // ---- the tracks: one output citing another
  const tM = cue(b.marks);
  const tracks = vec(
    "path",
    {
      d: D.links
        .map(([i, j]) => `M ${D.marks[i].x} ${D.marks[i].y} L ${D.marks[j].x} ${D.marks[j].y}`)
        .join(" "),
      fill: "none",
    },
    {
      stroke: INK,
      strokeWidth: "1.5px",
      strokeOpacity: "0.5",
      strokeDasharray: "1 6",
      strokeLinecap: "round",
    },
    svg,
  );
  M.set(tracks, { opacity: 0 });
  tl.to(tracks, { opacity: 1 }, tM + 0.7, { dur: 0.6 });

  // ---- the marks: one output each
  const R = 5.2;
  const gm = M.svg("g", {}, svg);
  X.marks = D.marks.map((m, i) => {
    const c = vec("circle", { cx: m.x, cy: m.y, r: R }, { fill: INK }, gm);
    M.set(c, { transformOrigin: "50% 50%" });
    tl.fromTo(c, { opacity: 0, scale: 0.2 }, { opacity: 1, scale: 1 }, tM + M.hash(i) * 0.8, {
      dur: 0.3,
      ease: "out-back(1.4)",
    });
    return c;
  });
  X.R = R;

  // ---- her five most cited: a survey marker each, in gold
  X.markers = {};
  D.top.forEach((t, k) => {
    const m = D.marks[t.i];
    const g = M.svg("g", { transform: `translate(${m.x} ${m.y})` }, svg);
    const tri = M.svg("g", {}, g);
    vec(
      "path",
      { d: "M 0 -19 L 16.5 9.5 L -16.5 9.5 Z" },
      { fill: GROUND, stroke: GOLD, strokeWidth: "3.4px", strokeLinejoin: "round" },
      tri,
    );
    vec("circle", { cx: 0, cy: 0, r: 4.2 }, { fill: GOLD }, tri);
    M.set(tri, { transformOrigin: "50% 62%" });
    tl.fromTo(tri, { opacity: 0, scale: 0.3 }, { opacity: 1, scale: 1 }, tM + 0.95 + k * 0.1, {
      dur: 0.4,
      ease: "out-back(1.4)",
    });
    X.markers[t.id] = { ...t, x: m.x, y: m.y, tri };
  });

  // ---- her two grants: a pin each, set when its line comes
  X.grants = D.grants.map((g) => {
    const at = M.svg("g", { transform: `translate(${g.x} ${g.y})` }, svg);
    const pin = M.svg("g", {}, at);
    vec(
      "path",
      { d: "M 0 0 V -40" },
      { stroke: GOLD, strokeWidth: "3.4px", strokeLinecap: "round" },
      pin,
    );
    vec(
      "path",
      { d: "M 0 -40 L 27 -31 L 0 -22 Z" },
      { fill: GOLD, stroke: GOLD, strokeWidth: "2px", strokeLinejoin: "round" },
      pin,
    );
    vec("circle", { cx: 0, cy: 0, r: 5 }, { fill: GROUND, stroke: GOLD, strokeWidth: "3px" }, pin);
    M.set(pin, { opacity: 0, transformOrigin: "0% 100%" });
    return { ...g, pin };
  });

  // ---- the regions' names, each a word of her own titles
  X.names = {};
  D.regions.forEach((r, k) => {
    const [x, y] = b.names[r.word];
    const label = over(x, y);
    // the ink and gold copies of a name sit on each other by design (the layout lint's marker)
    label.setAttribute("data-layout-allow-overlap", "");
    const face = {
      transform: "translate(-50%, -50%)",
      fontSize: "44px",
      fontWeight: "500",
      letterSpacing: "0.34em",
      paddingLeft: "0.34em",
      textTransform: "uppercase",
      whiteSpace: "nowrap",
    };
    div(
      label,
      { ...face, color: INK, WebkitTextStroke: `24px ${GROUND}`, paintOrder: "stroke fill" },
      r.word,
    );
    // the gold copy carries the halo too, so it covers the ink one whole
    const gold = div(
      label,
      { ...face, color: GOLD, WebkitTextStroke: `24px ${GROUND}`, paintOrder: "stroke fill" },
      r.word,
    );
    M.set(gold, { opacity: 0 });
    M.appear(tl, label, tC + 0.75 + k * 0.08, { dur: 0.5, y: 10 });
    X.names[r.word] = { label, gold, r };
  });

  // ---- under the map: the legend
  const lx = map.x + 46;
  const legend = div(panel);
  const title = div(
    legend,
    {
      left: `${lx}px`,
      top: `${map.y + map.h + 40}px`,
      fontSize: "44px",
      fontWeight: "300",
      color: INK,
      whiteSpace: "nowrap",
    },
    b.legend.title,
  );
  M.set(title, { opacity: 0 });
  M.appear(tl, title, t0 + 0.5, { dur: 0.5, y: 12 });
  const rowAt = { mark: tM, track: tM + 0.4, marker: tM + 0.8 };
  b.legend.rows.forEach(([kind, label], k) => {
    const y = map.y + map.h + 132 + k * 68;
    const row = div(legend, { left: `${lx}px`, top: `${y}px` });
    const key = M.svg("svg", { width: 70, height: 44, viewBox: "0 0 70 44" }, row);
    style(key, { position: "absolute", left: "0", top: "0", overflow: "visible" });
    if (kind === "mark") vec("circle", { cx: 28, cy: 22, r: 7 }, { fill: INK }, key);
    if (kind === "track")
      vec(
        "path",
        { d: "M 2 22 H 56" },
        { stroke: INK, strokeWidth: "3px", strokeDasharray: "1 8", strokeLinecap: "round" },
        key,
      );
    if (kind === "marker") {
      vec(
        "path",
        { d: "M 28 4 L 44 31 L 12 31 Z" },
        { fill: GROUND, stroke: GOLD, strokeWidth: "3.4px", strokeLinejoin: "round" },
        key,
      );
      vec("circle", { cx: 28, cy: 22, r: 4 }, { fill: GOLD }, key);
    }
    div(
      row,
      {
        left: "84px",
        top: "0",
        fontSize: "36px",
        lineHeight: "44px",
        color: INK,
        whiteSpace: "nowrap",
      },
      label,
    );
    M.set(row, { opacity: 0 });
    M.appear(tl, row, rowAt[kind], { dur: 0.45, y: 10 });
  });
  const note = div(
    legend,
    {
      left: `${lx}px`,
      top: `${map.y + map.h + 132 + b.legend.rows.length * 68 + 22}px`,
      width: `${map.w - 92}px`,
      fontSize: "32px",
      lineHeight: "1.3",
      color: "var(--video-text-2)",
      textWrap: "balance",
    },
    b.legend.note,
  );
  M.set(note, { opacity: 0 });
  M.appear(tl, note, tC + 0.9, { dur: 0.5, y: 10 });
  X.legend = legend;
  X.panel = panel;

  // ---- the camera, on every seek
  tl.draw((t) => {
    const c = cameraAt(t);
    const vw = W / c.z;
    const vh = H / c.z;
    const x0 = c.cx - vw / 2;
    const y0 = c.cy - vh / 2;
    svg.setAttribute("viewBox", `${x0} ${y0} ${vw} ${vh}`);
    panel.style.transform = `translate(${-x0 * c.z}px, ${-y0 * c.z}px) scale(${c.z})`;
    for (const p of X.pins)
      p.wrap.style.transform = `translate(${(p.x - x0) * c.z}px, ${(p.y - y0) * c.z}px)`;
  });
  return [];
}

// a stop of the flight: fly to the region, light its name, title its markers
function stop(tl, T, b, s, k, cue) {
  const { r, gold } = X.names[s.region];
  const go = cue(s.go) - (k === 0 ? 0.15 : 0.3);
  const dur = 1.25;
  const [ox, oy] = s.offset ?? [0, 0];
  moveTo(tl, view(r.cx + ox, r.cy + oy, s.zoom), go, dur);
  const there = go + dur;
  tl.to(gold, { opacity: 1 }, there - 0.5, { dur: 0.4 });
  // the region's marks answer the arrival: one ripple out from its middle
  const ri = X.D.regions.indexOf(r);
  X.D.marks.forEach((m, i) => {
    if (m.region !== ri) return;
    const at = there - 0.25 + Math.hypot(m.x - r.cx, m.y - r.cy) / 260;
    tl.to(X.marks[i], { scale: 1.45 }, at, { dur: 0.16, ease: "out-quad" });
    tl.to(X.marks[i], { scale: 1 }, at + 0.16, { dur: 0.3, ease: "in-out-quad" });
  });
  (s.markers ?? []).forEach((m, j) => {
    const mk = X.markers[m.output];
    const p = plate(mk.x, mk.y, m.plate, (box) => {
      plateTitle(box, mk.title);
      plateCount(box, `${mk.citations} citations`);
    });
    M.appear(tl, p, Math.max(cue(m.on), there - 0.3 + j * 0.5), { dur: 0.45, y: 12 });
    X.up.push(p);
  });
  if (s.pin) {
    const g = X.grants[s.pin.grant];
    const at = Math.max(cue(s.pin.on), there - 0.5);
    tl.fromTo(g.pin, { opacity: 0, y: -46 }, { opacity: 1, y: 0 }, at, {
      dur: 0.45,
      ease: "out-back(1.4)",
    });
    const p = plate(g.x, g.y, s.pin.plate, (box) => {
      div(
        box,
        {
          position: "static",
          fontSize: "64px",
          fontWeight: "300",
          lineHeight: "1",
          color: GOLD,
          fontVariantNumeric: "tabular-nums",
          marginBottom: "14px",
        },
        figure(g.value, { format: "money" }),
      );
      plateTitle(box, g.name, 34);
    });
    M.appear(tl, p, at + 0.3, { dur: 0.45, y: 12 });
    X.up.push(p);
  }
  // its name goes back to ink as the camera leaves
  X.leave = (t) => tl.to(gold, { opacity: 0 }, t, { dur: 0.4 });
}

function stops({ b, tl, T, cue }) {
  b.stops.forEach((s, k) => {
    const first = X.moves.length === 0;
    const go = cue(s.go) - (k === 0 ? 0.15 : 0.3);
    if (X.leave) X.leave(go);
    if (first) {
      // the legend is for the whole sheet: it goes as the flight begins
      tl.to(X.legend, { opacity: 0 }, go, { dur: 0.4 });
    }
    stop(tl, T, b, s, k, (at) => cue(at));
  });
  return [];
}

// ------------------------------------------------------------------- flight
// The centrepiece: in over the first region, then on to the next.
export function flight(ctx) {
  return stops(ctx);
}

// ------------------------------------------------------------------- funded
// The same flight, on to the regions her two grants landed in.
export function funded(ctx) {
  return stops(ctx);
}

// -------------------------------------------------------------------- whole
// One pull-back to the whole sheet, and her figures under it: every mark
// blinks once down the sheet for the outputs, each swells to its own
// citations, and the two pins show their amounts.
export function whole({ b, t0, tl, T, W, H, cue }) {
  const D = X.D;
  const map = D.sheet.map;
  const back = T.end(b.line - 1) + 0.6;
  if (X.leave) X.leave(back);
  moveTo(tl, X.home, back, Math.max(1.1, t0 + 0.5 - back), { ease: "in-out-cubic" });

  const top = map.y + map.h + 26;
  const stat = (key, x, y, w, format) => {
    const box = div(X.panel, {
      left: `${x}px`,
      top: `${y}px`,
      width: `${w}px`,
      textAlign: "center",
    });
    const num = div(
      box,
      {
        position: "static",
        fontSize: "132px",
        fontWeight: "300",
        lineHeight: "1",
        color: GOLD,
        fontVariantNumeric: "tabular-nums",
        whiteSpace: "nowrap",
      },
      figure(D.facts[key], { format }),
    );
    div(
      box,
      { position: "static", marginTop: "12px", fontSize: "38px", lineHeight: "1.2", color: INK },
      b.labels[key],
    );
    M.set(box, { opacity: 0 });
    const at = cue(b[key]);
    M.appear(tl, box, at, { dur: 0.45, y: 14 });
    const e = M.ease("out-cubic");
    tl.draw((t) => {
      num.textContent = figure(D.facts[key] * e(M.clamp((t - at) / 1.0, 0, 1)), { format });
    });
    return at;
  };
  const tO = stat("outputs", map.x, top, map.w / 2, "number");
  const tC = stat("citations", map.x + map.w / 2, top, map.w / 2, "number");
  const tF = stat("funding", map.x, top + 214, map.w, "money");

  // outputs: every mark blinks once, in a sweep down the sheet
  const y0 = Math.min(...D.marks.map((m) => m.y));
  const y1 = Math.max(...D.marks.map((m) => m.y));
  X.marks.forEach((c, i) => {
    const at = tO + ((D.marks[i].y - y0) / (y1 - y0)) * 0.9;
    tl.to(c, { scale: 1.9 }, at, { dur: 0.16, ease: "out-quad" });
    tl.to(c, { scale: 1 }, at + 0.16, { dur: 0.22, ease: "in-out-quad" });
  });
  // citations: each mark takes the area of its own count
  X.marks.forEach((c, i) => {
    const r = Math.sqrt(10 + 4.2 * D.marks[i].cites);
    tl.to(c, { scale: r / X.R }, tC + M.hash(i + 7) * 0.35, { dur: 0.7, ease: "out-back(1.4)" });
  });
  // funding: the pins stand up again, each with its amount
  X.grants.forEach((g, k) => {
    tl.to(g.pin, { scale: 1.5 }, tF + k * 0.25, { dur: 0.25, ease: "out-quad" });
    tl.to(g.pin, { scale: 1.15 }, tF + k * 0.25 + 0.25, { dur: 0.3, ease: "in-out-quad" });
    // beside the flag, on the side clear of the markers
    const left = X.D.top.some((t) => Math.hypot(X.D.marks[t.i].x - (g.x + 110), X.D.marks[t.i].y - g.y) < 90);
    const chip = over(g.x + (left ? -14 : 30), g.y - 34);
    div(
      chip,
      {
        transform: left ? "translate(-100%, -50%)" : "translate(0, -50%)",
        fontSize: "36px",
        fontWeight: "600",
        color: GOLD,
        whiteSpace: "nowrap",
        fontVariantNumeric: "tabular-nums",
        WebkitTextStroke: `10px ${GROUND}`,
        paintOrder: "stroke fill",
      },
      figure(g.value, { format: "money" }),
    );
    M.appear(tl, chip, tF + 0.15 + k * 0.25, { dur: 0.4, y: 8 });
  });
  return [X.root];
}
