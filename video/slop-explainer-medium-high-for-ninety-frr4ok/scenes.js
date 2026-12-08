// Medium-High for Ninety Seconds, explained: five scenes, three of them on one
// drawing. The drawing is the group's bench as a flat elevation, with the
// poster's five authorities along it (the coats of the two members who had
// used the oven, a telephone for the recipe's author, the binder and its
// margin notes, the reactor, the product on its dish), a measuring cylinder
// beside each filled to that authority's share of translation episodes, and a
// flag on each cylinder with the figure.
//
// The bench is drawn in two states that share every fixed line: months 1--9
// (n = 38) and months 10--14 (n = 23). A gold divider splits them, the first to
// its left and the second to its right, and a cursor drags it. The shares are
// the poster's chart: K0 of 38 and K1 of 23 are the whole numbers its dots sit
// on (they sum to each period's n), shown rounded to the per cent.
//
// The scenes share the world built by `bench`; only `shares` hands it back to
// be cleared. Drawn for the landscape stage this video was dealt.
import * as M from "./kit/motion/motion.js";

export async function load() {
  await document.fonts.load('italic 400 20px "Public Sans"');
  return null;
}

const INK = "var(--video-text)";
const INK2 = "var(--video-text-2)";
const GOLD = "var(--video-accent)";
const BRONZE = "var(--video-accent-2)";
const RULE = "var(--rule)";
const MUTED = "var(--muted)";
const HAIR = "var(--hairline)";
const GROUND = "var(--video-ground)";

const N0 = 38;
const N1 = 23;
// in bench order, left to right; label lines are the poster's chart labels
const AUTH = [
  { label: ["A member’s memory", "of the oven"], k0: 11, k1: 0 },
  { label: ["The recipe’s", "author, asked"], k0: 3, k1: 1 },
  { label: ["A margin", "note"], k0: 9, k1: 5 },
  { label: ["Trial at the", "reactor, unaided"], k0: 3, k1: 2 },
  { label: ["The product", "as described"], k0: 12, k1: 15, gold: true },
].map((a) => ({ ...a, s0: a.k0 / N0, s1: a.k1 / N1 }));
const pct = (s) => `${Math.round(s * 100)}%`;

const NAMES = {
  "anselm-threlkeld": "Associate Professor Anselm Threlkeld",
  "hedvig-anyanwu": "Ms Hedvig Anyanwu",
  "gunnhild-ekwueme": "Ms Gunnhild Ekwueme",
};

// ---- the bench plate's geometry
const BENCH = 690; // the bench top
const COL = (i) => 40 + 368 * i;
const CYL = (i) => COL(i) + 300; // a cylinder's centre line
const CY0 = 682; // a cylinder's floor
const PX = 372 / 0.7; // px per unit share: the cylinder is graduated to 70%
const X_EDGE = 1880; // where the divider first stands
const X_MID = 1500; // between the reactor's cylinder and the product
const X_FAR = 30;
const X_PAST = 1150; // past the binder's cylinder
const X_PARK = 770; // between the telephone's cylinder and the binder
const GRIP_Y = 818;
const DY = 40; // the bench plate sits this far down the scene
const BINDER = { x: 796, y: 470, w: 210 };
const PAGE = { x: 110, y: 60, w: 880, h: 760 };

// ---- the chart's geometry
const CH_X = [296, 650, 970, 1290, 1610];
const CH_Y0 = 690;
const CH_PX = 500 / 0.7;
const chY = (s) => CH_Y0 - s * CH_PX;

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
const smooth = (x) => {
  const c = M.clamp(x, 0, 1);
  return c * c * (3 - 2 * c);
};

const st = (w = 3, c = INK, fill = "none") =>
  `fill: ${fill}; stroke: ${c}; stroke-width: ${w}; stroke-linejoin: round; stroke-linecap: round`;
const path = (parent, d, style) => M.svg("path", { d, style }, parent);
const line = (parent, x1, y1, x2, y2, style) => M.svg("line", { x1, y1, x2, y2, style }, parent);
const rect = (parent, x, y, width, height, style, rx = 0) =>
  M.svg("rect", { x, y, width, height, rx, style }, parent);
const circle = (parent, cx, cy, r, style) => M.svg("circle", { cx, cy, r, style }, parent);
const tx = (
  parent,
  x,
  y,
  s,
  { size = 34, weight = 400, fill = INK, anchor = "start", ls = 0, italic = false } = {},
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
        (italic ? " font-style: italic;" : "") +
        (ls ? ` letter-spacing: ${ls}em;` : ""),
    },
    parent,
  );
const kicker = (parent, x, y, s, o = {}) =>
  tx(parent, x, y, s, { size: 30, weight: 600, fill: BRONZE, ls: 0.08, ...o });
const hidden = (...els) => {
  M.set(els.flat(), { opacity: 0 });
  return els.flat();
};
const svgRoot = (parent, w, h) =>
  M.svg(
    "svg",
    {
      width: w,
      height: h,
      viewBox: `0 0 ${w} ${h}`,
      style: "position: absolute; left: 0; top: 0; overflow: visible",
    },
    parent,
  );

// a hand's line, as a wavering stroke (too small to read on the bench)
function scrawl(x0, y0, x1, y1, seed, amp = 4) {
  const n = Math.max(4, Math.round(Math.hypot(x1 - x0, y1 - y0) / 9));
  let d = `M ${x0.toFixed(1)} ${y0.toFixed(1)}`;
  for (let k = 1; k <= n; k++) {
    const p = k / n;
    const x = M.lerp(x0, x1, p);
    const y = M.lerp(y0, y1, p) + (k % 2 ? -1 : 1) * amp * (0.5 + M.hash(seed * 53 + k));
    d += ` L ${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  return d;
}

// who is speaking: a headshot, name and school on a plate
function chip({ tl, A, scene, img, W }, id, x, y, tIn, tOut, align = "left") {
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
    {
      text: NAMES[id] ?? who.name,
      style: { fontSize: "34px", fontWeight: "500", lineHeight: "1.2" },
    },
    words,
  );
  M.el(
    "div",
    {
      text: who.school,
      style: { fontSize: "30px", fontWeight: "400", lineHeight: "1.25", color: INK2 },
    },
    words,
  );
  if (align === "right") M.set(plate, { x: W - x - plate.offsetWidth });
  if (align === "centre") M.set(plate, { x: (W - plate.offsetWidth) / 2 });
  M.set(plate, { opacity: 0 });
  M.appear(tl, plate, tIn, { dur: 0.45, y: 14 });
  M.vanish(tl, plate, tOut, { dur: 0.4 });
  return plate;
}

// ------------------------------------------------------------ the recipe page
// Recipe 14 of 38, as the poster's "One recipe, three hands" gives it: the
// typed line, two pencil notes and one in biro. Drawn in its own 880-wide
// coordinates; `h` crops it to its head.
function page(parent, { h = PAGE.h, notes = true } = {}) {
  const g = M.svg("g", {}, parent);
  rect(g, 0, 0, PAGE.w, h, st(3, INK, GROUND));
  for (const f of [0.2, 0.5, 0.8]) circle(g, 46, h * f, 14, st(3, MUTED));
  kicker(g, 112, 96, "RECIPE 14 OF 38");
  const spans = {};
  const typed = (key, s, x, y) => {
    const el = tx(g, x, y, s, { size: 56 });
    const w = el.getComputedTextLength();
    const lit = tx(g, x, y, s, { size: 56, fill: GOLD });
    lit.setAttribute("data-layout-allow-overlap", "");
    el.setAttribute("data-layout-allow-overlap", "");
    hidden(lit);
    spans[key] = { el, lit, x, y, w };
    return x + w;
  };
  let x = typed("med", "Med-high,", 112, 210);
  x = typed("x3", "3 ×", x + 17, 210);
  typed("s30", "30 s,", x + 15, 210);
  typed("stir", "stir between.", 112, 286);
  typed("pale", "Pale blue, free-flowing.", 112, 362);
  const rule = (a, b) =>
    line(
      g,
      a.x,
      a.y + 18,
      b.x + b.w,
      b.y + 18,
      `stroke: ${GOLD}; stroke-width: 6; stroke-linecap: butt`,
    );
  const under = [rule(spans.med, spans.med), rule(spans.x3, spans.s30)];
  M.prepDraw(under);
  const hands = [];
  if (notes) {
    const note = (s, nx, ny, r, fill) => {
      const el = tx(g, nx, ny, s, { size: 34, fill, italic: true });
      el.setAttribute("transform", `rotate(${r} ${nx} ${ny})`);
      hands.push(el);
    };
    note("“ran hot at back — turn dish”", 150, 490, -2.5, INK2);
    note("“2 × 30 if humid”", 500, 566, -4, INK2);
    note("“no turntable on new one — go by colour”", 128, 676, -1.5, INK);
  }
  return { g, spans, under, hands };
}

// ------------------------------------------------------------- 1: the recipe
// The binder's page, and what it gives: a power setting and a time. Then the
// reactor that replaced the oven, whose one field is a temperature, blank.
export function recipe({ b, t0, t1, tl, T, W, H, scene }) {
  const L = b.line;
  // the page has the frame to itself until the reactor needs the right half
  const pg = M.layer(scene, (W - PAGE.w) / 2, PAGE.y);
  const p = page(svgRoot(pg, PAGE.w, PAGE.h));
  M.set(pg, { opacity: 0 });
  M.appear(tl, pg, t0 + 0.1, { dur: 0.6 });

  // the first sentence rules the setting; the second is read along the line
  M.drawOn(tl, [p.under[0]], T.word(L, "power"), 0.5, 0);
  M.drawOn(tl, [p.under[1]], T.word(L, "time"), 0.5, 0);
  const read = [
    ["med", T.word(L, "Medium-high")],
    ["s30", T.word(L, "thirty")],
    ["x3", T.word(L, "three")],
    ["stir", T.word(L, "stir")],
  ];
  read.forEach(([key, at], k) => {
    tl.to(p.spans[key].lit, { opacity: 1 }, at, { dur: 0.25 });
    const off = read[k + 1]?.[1] ?? T.word(L, "between") + 0.7;
    tl.to(p.spans[key].lit, { opacity: 0 }, off + 0.15, { dur: 0.35 });
  });

  // ---- the reactor's panel
  const box = M.layer(scene, 0, 0);
  const svg = svgRoot(box, W, H);
  const panel = M.svg("g", {}, svg);
  kicker(panel, 1110, 150, "TEMPERATURE-CONTROLLED REACTOR");
  rect(panel, 1110, 186, 700, 470, st(3, INK, GROUND), 22);
  rect(panel, 1150, 228, 440, 190, st(3, INK), 10);
  line(panel, 1190, 368, 1400, 368, st(4, INK));
  tx(panel, 1424, 372, "°C", { size: 96, weight: 300 });
  const degLit = tx(panel, 1424, 372, "°C", { size: 96, weight: 300, fill: GOLD });
  degLit.setAttribute("data-layout-allow-overlap", "");
  // the dial
  circle(panel, 1700, 322, 68, st(3, INK));
  for (let k = 0; k < 11; k++) {
    const a = ((-210 + k * 24) * Math.PI) / 180;
    line(
      panel,
      1700 + 80 * Math.cos(a),
      322 + 80 * Math.sin(a),
      1700 + 92 * Math.cos(a),
      322 + 92 * Math.sin(a),
      st(3, MUTED),
    );
  }
  line(panel, 1700, 322, 1700 - 30, 322 - 40, st(5, INK));
  circle(panel, 1700, 322, 7, `fill: ${INK}`);
  // the vessel door and three keys
  rect(panel, 1150, 462, 440, 152, st(3, INK), 10);
  rect(panel, 1340, 500, 60, 96, st(3, INK), 12);
  rect(panel, 1332, 484, 76, 20, st(3, INK, GROUND), 4);
  for (let k = 0; k < 3; k++) rect(panel, 1640 + k * 46, 500, 30, 30, st(3, MUTED), 6);
  line(panel, 1640, 580, 1762, 580, st(3, MUTED));
  hidden(panel, degLit);
  const tPanel = T.word(L, "reactor") - 0.15;
  tl.to(pg, { x: PAGE.x }, tPanel - 0.6, { dur: 0.7, ease: "in-out-cubic" });
  tl.to(panel, { opacity: 1 }, tPanel, { dur: 0.5 });

  // the typed setting reaches for the blank field
  const s30 = p.spans.s30;
  const ax = PAGE.x + s30.x + s30.w + 22;
  const ay = PAGE.y + s30.y - 18;
  const arrow = path(
    svg,
    `M ${ax} ${ay} C ${ax + 130} ${ay - 130} 1040 196 1150 330`,
    `fill: none; stroke: ${GOLD}; stroke-width: 5; stroke-linecap: round`,
  );
  M.prepDraw([arrow]);
  const tSet = T.word(L, "set");
  M.drawOn(tl, [arrow], tSet - 0.1, 0.7, 0, "in-out-cubic");
  const head = path(svg, "M 1163 345 L 1155 315 L 1135 332 Z", `fill: ${GOLD}`);
  const ask = tx(svg, 1295, 350, "?", { size: 104, weight: 300, fill: GOLD, anchor: "middle" });
  hidden(head, ask);
  tl.to(head, { opacity: 1 }, tSet + 0.5, { dur: 0.15 });
  tl.to(ask, { opacity: 1 }, T.word(L, "temperature"), { dur: 0.35 });
  tl.to(degLit, { opacity: 1 }, T.word(L, "temperature"), { dur: 0.35 });

  // the page goes back into the binder on the bench
  tl.to(pg, { x: BINDER.x, y: BINDER.y + DY, scale: BINDER.w / PAGE.w }, t1 - 0.25, {
    dur: 0.85,
    ease: "in-out-cubic",
  });
  tl.to(pg, { opacity: 0 }, t1 + 0.5, { dur: 0.3 });
  return [box];
}

// ----------------------------------------------------------------- the world
let G = null;

function coat(parent, cx, top, style) {
  const g = M.svg("g", { transform: `translate(${cx} ${top})` }, parent);
  path(
    g,
    "M -15 4 C -32 10 -48 20 -54 32 L -64 168 L -46 171 L -41 78 L -41 250 L 41 250 L 41 78 " +
      "L 46 171 L 64 168 L 54 32 C 48 20 32 10 15 4 L 0 24 Z",
    style,
  );
  return g;
}

function world(ctx) {
  if (G) return G;
  const { tl, W, H, scene } = ctx;
  const root = M.layer(scene, 0, 0);
  const svg = svgRoot(root, W, H);
  const defs = M.svg("defs", {}, svg);
  const clipB = rect(M.svg("clipPath", { id: "mh-before" }, defs), 0, 0, W, H, "");
  const clipA = rect(M.svg("clipPath", { id: "mh-after" }, defs), W, 0, 0, H, "");
  const down = (parent) => M.svg("g", { transform: `translate(0 ${DY})` }, parent);
  const gBase = down(svg);
  const gBefore = down(M.svg("g", { "clip-path": "url(#mh-before)" }, svg));
  const gAfter = down(M.svg("g", { "clip-path": "url(#mh-after)" }, svg));
  const gGlass = down(svg);
  const gOver = M.svg("g", {}, svg);
  const gLit = down(gOver);

  const S = {
    hx: track(W), // the divider
    held: track(0), // the grip, pressed
    fill: AUTH.map(() => track(0)), // months 1--9 pouring in
    chart: track(0), // the flags' labels on their way to the chart
    cur: { x: track(W + 80), y: track(H + 80) },
  };

  // ---- the bench and its cupboards
  const bench = M.svg("g", {}, gBase);
  rect(bench, 40, BENCH + 16, 1840, 134, st(2.5, MUTED));
  for (let k = 1; k < 10; k++)
    line(bench, 40 + 184 * k, BENCH + 16, 40 + 184 * k, 840, st(2.5, MUTED));
  for (let k = 0; k < 10; k++)
    line(bench, 40 + 184 * k + 68, BENCH + 44, 40 + 184 * k + 116, BENCH + 44, st(4, MUTED));
  line(bench, 40, 822, 1880, 822, st(2.5, MUTED));
  rect(bench, 20, BENCH, 1880, 16, st(3, INK, GROUND));

  // ---- the five things on it
  const objs = AUTH.map(() => M.svg("g", {}, gBase));
  // 0: the coat rail; the coats themselves belong to months 1--9
  {
    const g = objs[0];
    rect(g, 58, 344, 232, 12, st(3, INK, GROUND));
    for (const x of [115, 225]) path(g, `M ${x} 356 v 8 a 7 7 0 0 0 14 0`, st(3.5, INK));
  }
  const coats = M.svg("g", {}, gBefore);
  const coatsLit = M.svg("g", {}, gLit);
  for (const x of [122, 232]) {
    const c = coat(coats, x, 364, st(3, INK, GROUND));
    path(c, "M -15 4 L 0 70 L 15 4 M 0 70 L 0 250", st(2.5, INK));
    for (const y of [102, 142, 182]) circle(c, 10, y, 3.6, `fill: ${INK}`);
    rect(c, -31, 190, 20, 24, st(2.5, INK));
    coat(coatsLit, x, 364, st(6, GOLD));
  }
  // 1: the telephone
  {
    const g = objs[1];
    const c = 533;
    path(
      g,
      `M ${c - 70} 620 c -24 6 -24 14 0 18 c 24 4 24 12 0 16 c -24 4 -24 12 0 16 c 12 3 14 8 8 14`,
      st(2.5, INK),
    );
    path(
      g,
      `M ${c - 64} 690 L ${c - 50} 634 L ${c + 50} 634 L ${c + 64} 690 Z`,
      st(3, INK, GROUND),
    );
    rect(g, c - 52, 622, 16, 12, st(3, INK, GROUND));
    rect(g, c + 36, 622, 16, 12, st(3, INK, GROUND));
    path(
      g,
      `M ${c - 82} 598 q 0 -16 16 -16 h 132 q 16 0 16 16 v 14 q 0 8 -8 8 h -24 q -8 0 -8 -8 v -6 ` +
        `h -84 v 6 q 0 8 -8 8 h -24 q -8 0 -8 -8 Z`,
      st(3, INK, GROUND),
    );
    for (let r = 0; r < 3; r++)
      for (let k = -1; k <= 1; k++) circle(g, c + k * 17, 650 + r * 13, 3.4, `fill: ${MUTED}`);
  }
  // 2: the binder on its rest, open at recipe 14 (the page of scene 1, small)
  const notesLit = M.svg("g", {}, gLit);
  {
    const g = objs[2];
    const { x, y, w } = BINDER;
    path(g, `M 846 658 L 830 690 M 956 658 L 972 690`, st(3.5, INK));
    rect(g, x - 9, y - 9, w + 18, 197, st(3, INK, GROUND), 4);
    line(g, 782, 660, 1020, 660, st(4.5, INK));
    rect(g, x, y, w, 181, st(2.5, INK, GROUND));
    for (const f of [0.2, 0.5, 0.8]) circle(g, x + 11, y + 181 * f, 3.4, st(2, MUTED));
    line(g, x + 27, y + 23, x + 96, y + 23, st(3, BRONZE));
    line(g, x + 27, y + 48, x + 148, y + 48, st(3.5, INK));
    line(g, x + 27, y + 66, x + 108, y + 66, st(3.5, INK));
    line(g, x + 27, y + 84, x + 170, y + 84, st(3.5, INK));
    const hands = [
      [scrawl(x + 36, y + 117, x + 136, y + 113, 1), MUTED],
      [scrawl(x + 120, y + 135, x + 180, y + 131, 2), MUTED],
      [scrawl(x + 31, y + 161, x + 168, y + 158, 3), INK],
    ];
    for (const [d, c] of hands) {
      path(g, d, st(2.5, c));
      path(notesLit, d, st(4, GOLD));
    }
  }
  // 3: the reactor (the panel of scene 1, small)
  {
    const g = objs[3];
    rect(g, 1190, 680, 26, 10, st(3, INK, GROUND));
    rect(g, 1342, 680, 26, 10, st(3, INK, GROUND));
    rect(g, 1174, 452, 210, 230, st(3, INK, GROUND), 10);
    rect(g, 1192, 472, 112, 54, st(2.5, INK), 5);
    line(g, 1202, 512, 1240, 512, st(3, INK));
    tx(g, 1296, 511, "°C", { size: 32, anchor: "end" });
    circle(g, 1344, 499, 23, st(3, INK));
    line(g, 1344, 499, 1334, 485, st(3.5, INK));
    rect(g, 1196, 548, 166, 116, st(3, INK), 8);
    rect(g, 1264, 584, 30, 68, st(2.5, INK), 7);
    rect(g, 1259, 573, 40, 13, st(2.5, INK, GROUND), 3);
  }
  // 4: the product on its dish, the vial, and the tag that describes it
  const tagLit = rect(gLit, 1540, 516, 196, 96, st(5, GOLD));
  {
    const g = objs[4];
    path(g, "M 1716 532 C 1766 548 1752 600 1733 620", st(2.5, MUTED));
    rect(g, 1540, 516, 196, 96, st(2.5, INK, GROUND));
    circle(g, 1718, 532, 4.5, st(2.5, INK));
    tx(g, 1556, 556, "pale blue,", { size: 30, italic: true });
    tx(g, 1556, 594, "free-flowing", { size: 30, italic: true });
    rect(g, 1716, 628, 30, 62, st(3, INK, GROUND), 5);
    rect(g, 1720, 660, 22, 27, `fill: ${HAIR}`, 3);
    rect(g, 1711, 616, 40, 14, st(3, INK, GROUND), 3);
    path(g, "M 1586 679 C 1602 650 1660 650 1676 679 Z", st(2.5, INK, HAIR));
    path(g, "M 1556 668 Q 1631 706 1706 668", st(3.5, INK));
  }

  // ---- a cylinder beside each: what settled an episode, as a share of them
  const cyls = [];
  const liquids = AUTH.map((a, i) => {
    const x = CYL(i);
    const before = rect(gBefore, x - 30, CY0, 60, 0, `fill: ${RULE}`);
    rect(gAfter, x - 30, CY0 - a.s1 * PX, 60, a.s1 * PX, `fill: ${a.gold ? GOLD : RULE}`);
    // where it stood in months 1--9, kept as a dashed mark
    line(
      gAfter,
      x - 30,
      CY0 - a.s0 * PX,
      x + 30,
      CY0 - a.s0 * PX,
      `stroke: ${INK}; stroke-width: 3.5; stroke-dasharray: 10 7; fill: none`,
    );
    const g = M.svg("g", {}, gGlass);
    for (let p = 10; p <= 70; p += 10) {
      const y = CY0 - (p / 100) * PX;
      line(g, x - 32, y, x - (p % 20 ? 21 : 13), y, st(2.5, MUTED));
    }
    path(
      g,
      `M ${x - 40} 296 L ${x - 32} 306 L ${x - 32} ${CY0} L ${x + 32} ${CY0} L ${x + 32} 306 L ${x + 40} 296`,
      st(3, INK),
    );
    rect(g, x - 52, CY0, 104, 8, `fill: ${INK}`, 2);
    cyls.push(g);
    return before;
  });
  // the memory's cylinder, lit when it stands empty (the poster's dot on 0%)
  const memGlass = M.svg("g", {}, gLit);
  {
    const x = CYL(0);
    path(
      memGlass,
      `M ${x - 40} 296 L ${x - 32} 306 L ${x - 32} ${CY0} L ${x + 32} ${CY0} L ${x + 32} 306 L ${x + 40} 296`,
      st(6, GOLD),
    );
    rect(memGlass, x - 52, CY0, 104, 8, `fill: ${GOLD}`, 2);
  }

  // ---- a flag on each: the poster's label. The levels are placed from the
  // poster's chart and no share is printed; the one figure is the entry's 15 of 23
  const flags = AUTH.map((a, i) => {
    const x = CYL(i);
    const xr = x - 18;
    const pole = line(gOver, x, 138, x, 298 + DY, st(2.5, MUTED));
    const label = M.svg("g", {}, gOver);
    a.label.forEach((s, k) =>
      tx(label, xr, 204 - 38 * (a.label.length - 1 - k), s, { size: 32, anchor: "end" }),
    );
    const lw = label.getBBox().width;
    const nums = M.svg("g", {}, gOver);
    const was = tx(nums, xr, 276, "", { size: 46, weight: 300, anchor: "end" });
    const w0 = was.getComputedTextLength();
    const now = tx(nums, xr, 276, a.gold ? `15 of ${N1}` : "", {
      size: 62,
      weight: a.gold ? 500 : 400,
      fill: a.gold ? GOLD : INK,
      anchor: "end",
    });
    const w1 = now.getComputedTextLength();
    for (const el of [was, now]) el.setAttribute("data-layout-allow-overlap", "");
    const strike = line(nums, 0, 260, 0, 260, st(3.5, INK));
    return { x, xr, pole, label, lw, nums, was, now, strike, w0, w1 };
  });

  // ---- the divider, its grip, and which months lie either side
  const handle = M.svg("g", {}, gOver);
  // from under the flags, so it never runs through their labels
  line(handle, 0, 300, 0, H, `stroke: ${GOLD}; stroke-width: 5`);
  const grip = circle(handle, 0, GRIP_Y, 30, st(5, GOLD, GROUND));
  path(
    handle,
    `M -8 ${GRIP_Y - 11} l -10 11 l 10 11 M 8 ${GRIP_Y - 11} l 10 11 l -10 11`,
    st(4, GOLD),
  );
  const badge = (x, anchor, months, n) => {
    const outer = M.svg("g", {}, gOver);
    const inner = M.svg("g", {}, outer);
    kicker(inner, x, 58, months, { anchor });
    kicker(inner, x, 96, `n = ${n}`, { anchor });
    return { outer, inner };
  };
  const badgeB = badge(60, "start", "MONTHS 1–9", N0);
  const badgeA = badge(W - 60, "end", "MONTHS 10–14", N1);
  const count = kicker(gOver, 60, 62, "61 TRANSLATION EPISODES · 14 MONTHS");

  hidden(
    bench,
    objs,
    coats,
    coatsLit,
    notesLit,
    tagLit,
    memGlass,
    cyls,
    handle,
    badgeB.outer,
    badgeA.outer,
    count,
  );
  hidden(flags.flatMap((f) => [f.pole, f.label, f.nums]));

  // ---- the cursor
  const wrap = M.el("div", { style: { position: "absolute", left: "0", top: "0" } }, scene);
  const cur = M.layer(wrap, 0, 0);
  cur.innerHTML =
    '<svg width="60" height="72" viewBox="-3 -3 60 72" style="position:absolute;left:-3px;top:-3px;overflow:visible">' +
    '<path d="M0 0 L0 50 L12.5 38.5 L21.5 59 L30.5 55 L21.5 35 L38 35 Z" ' +
    'style="fill: var(--video-text); stroke: var(--video-ground); stroke-width: 3; stroke-linejoin: round"/></svg>';
  M.set(cur, { opacity: 0, transformOrigin: "0 0" });

  // a flag turns over when the divider crosses its cylinder's centre line, in
  // its own time however fast the divider is going
  let cross = null;
  const crossings = () =>
    flags.map((f) => {
      const out = [];
      let side = S.hx(0) < f.x;
      for (let t = 0; t <= ctx.T.duration + 10; t += 0.02) {
        const s = S.hx(t) < f.x;
        if (s !== side) out.push({ t, to: s ? 1 : 0 });
        side = s;
      }
      return out;
    });
  const turned = (list, t) => {
    let v = 0;
    for (const c of list) {
      if (t < c.t) break;
      v = M.lerp(v, c.to, smooth((t - c.t) / 0.28));
    }
    return v;
  };

  tl.draw((t) => {
    cross ??= crossings();
    const hx = S.hx(t);
    clipB.setAttribute("width", Math.max(0, hx).toFixed(2));
    clipA.setAttribute("x", hx.toFixed(2));
    clipA.setAttribute("width", Math.max(0, W - hx).toFixed(2));
    handle.setAttribute("transform", `translate(${hx.toFixed(2)} 0)`);
    const held = S.held(t);
    grip.setAttribute("r", (30 + 5 * held).toFixed(2));
    // each period's name shows while its side of the divider has room for it
    badgeB.inner.style.opacity = smooth((hx - 330) / 60).toFixed(3);
    badgeA.inner.style.opacity = smooth((1570 - hx) / 50).toFixed(3);
    const c = S.chart(t);
    AUTH.forEach((a, i) => {
      const f = flags[i];
      const fill = S.fill[i](t);
      const h = a.s0 * PX * fill;
      liquids[i].setAttribute("y", (CY0 - h).toFixed(2));
      liquids[i].setAttribute("height", h.toFixed(2));
      // across the divider: the product's figure arrives
      const p = turned(cross[i], t);
      const x = f.xr - p * (f.w1 + 18);
      f.was.setAttribute("x", x.toFixed(2));
      f.was.style.opacity = (1 - 0.45 * p).toFixed(3);
      f.strike.setAttribute("x1", (x - f.w0 - 5).toFixed(2));
      f.strike.setAttribute("x2", (x - f.w0 - 5 + (f.w0 + 10) * p).toFixed(2));
      f.strike.style.opacity = 0;
      f.now.style.opacity = p.toFixed(3);
      // on the way to the chart, a label comes to rest under its column
      const dx = (CH_X[i] - f.xr + f.lw / 2) * c;
      f.label.setAttribute("transform", `translate(${dx.toFixed(2)} ${(596 * c).toFixed(2)})`);
    });
    const grab = S.held(t) > 0.5;
    const x = grab ? hx + 3 : S.cur.x(t);
    const y = grab ? GRIP_Y + 5 : S.cur.y(t);
    wrap.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)`;
  });

  G = {
    root,
    svg,
    S,
    bench,
    objs,
    coats,
    coatsLit,
    notesLit,
    tagLit,
    memGlass,
    cyls,
    flags,
    handle,
    badgeA,
    badgeB,
    count,
    cur,
    wrap,
    gBefore,
    gAfter,
    extras: [wrap],
  };
  return G;
}

// -------------------------------------------------------------- 2: the bench
// The page lands in its binder and the bench draws on around it: the five
// things a reading could be settled by, an empty cylinder beside each, and the
// poster's name for each on a flag.
export function bench(ctx) {
  const { b, t0, tl, T } = ctx;
  const L = b.line;
  const { objs, cyls, flags, count } = world(ctx);
  tl.to(objs[2], { opacity: 1 }, t0 - 0.05, { dur: 0.35 });
  tl.to(G.bench, { opacity: 1 }, t0 + 0.2, { dur: 0.5 });
  const tBench = T.start(L) + 0.15;
  [0, 1, 3, 4].forEach((i, k) => tl.to(objs[i], { opacity: 1 }, tBench + 0.22 * k, { dur: 0.45 }));
  tl.to(G.coats, { opacity: 1 }, tBench, { dur: 0.45 });
  const tLog = T.word(L, "logged");
  cyls.forEach((c, i) => tl.to(c, { opacity: 1 }, tLog + 0.12 * i, { dur: 0.4 }));
  tl.to(count, { opacity: 1 }, T.word(L, "sixty-one"), { dur: 0.4 });
  const tEach = T.word(L, "Each") - 0.1;
  flags.forEach((f, i) => tl.to([f.pole, f.label], { opacity: 1 }, tEach + 0.3 * i, { dur: 0.4 }));
  // one translation episode: an oven instruction on its way to the reactor
  const hop = path(
    G.svg,
    "M 930 494 C 1000 236 1210 236 1266 474",
    `fill: none; stroke: ${GOLD}; stroke-width: 5; stroke-linecap: round`,
  );
  M.prepDraw([hop]);
  const hopHead = path(G.svg, "M 1270 490 L 1277 463 L 1252 469 Z", `fill: ${GOLD}`);
  hidden(hopHead);
  const tHop = T.word(L, "instruction");
  M.drawOn(tl, [hop], tHop, 0.9, 0, "in-out-cubic");
  tl.to(hopHead, { opacity: 1 }, tHop + 0.8, { dur: 0.15 });
  tl.to([hop, hopHead], { opacity: 0 }, tEach - 0.4, { dur: 0.35 });
  G.extras.push(chip(ctx, b.speaker.headshot, 60, 14, T.start(L) - 0.1, T.end(L) + 0.25, "right"));
  return [];
}

// --------------------------------------------------------------- 3: the wipe
// The centrepiece. Months 1--9 pour into the cylinders. A divider stands at
// the right edge and the cursor drags it left: everything to its right is
// months 10--14. It crosses the product first, then the reactor, the binder
// and the telephone, and takes the two coats off their hooks; comes back over
// the binder, whose cylinder is all but the same either side; and is parked
// between the telephone and the binder.
export function wipe(ctx) {
  const { b, t0, tl, T } = ctx;
  const L = b.line;
  const { S, flags, handle, badgeA, badgeB, count, cur, coatsLit, notesLit, tagLit } = world(ctx);

  // ---- months 1--9
  tl.to(count, { opacity: 0 }, t0, { dur: 0.3 });
  tl.to(badgeB.outer, { opacity: 1 }, t0 + 0.3, { dur: 0.4 });
  const tPour = T.start(L) + 0.1;
  flags.forEach((f, i) => {
    S.fill[i].to(1, tPour + 0.14 * i, 1.0, "out-cubic");
    tl.to(f.nums, { opacity: 1 }, tPour + 0.14 * i, { dur: 0.3 });
  });
  // the two who had used the oven, and what their memory settled
  const tTwo = T.word(L, "two");
  const tMem = T.word(L, "memory");
  tl.to(coatsLit, { opacity: 1 }, tTwo, { dur: 0.3 });
  const mem = flags[0];
  const memRule = line(
    G.svg,
    mem.xr - mem.lw - 2,
    224,
    mem.xr + 2,
    224,
    `stroke: ${GOLD}; stroke-width: 6; stroke-linecap: butt`,
  );
  M.prepDraw([memRule]);
  M.drawOn(tl, [memRule], tMem, 0.5, 0);
  const tBy = T.word(L, "By") - 0.1;
  tl.to([coatsLit, memRule], { opacity: 0 }, tBy, { dur: 0.4 });

  // ---- the divider arrives, and the cursor takes its grip
  S.hx.to(X_EDGE, tBy - 0.01, 0.01, "linear");
  tl.to(handle, { opacity: 1 }, tBy, { dur: 0.4 });
  tl.to(badgeA.outer, { opacity: 1 }, tBy, { dur: 0.01 });
  const tGrab = T.word(L, "left") + 0.35;
  S.cur.x.to(X_EDGE - 150, tBy - 0.02, 0.01, "linear").to(X_EDGE + 3, tBy + 0.2, tGrab - tBy - 0.3);
  S.cur.y.to(GRIP_Y + 150, tBy - 0.02, 0.01, "linear").to(GRIP_Y + 5, tBy + 0.2, tGrab - tBy - 0.3);
  tl.to(cur, { opacity: 1 }, tBy + 0.2, { dur: 0.3 });
  S.held.to(1, tGrab, 0.12, "out-quad");
  tl.to(cur, { scale: 0.86 }, tGrab - 0.06, { dur: 0.1, ease: "in-quad" });

  // ---- across, right to left
  const L4 = L + 1;
  const tGo = T.start(L4) - 0.15;
  const tMid = T.word(L4, "pale") - 0.15;
  S.hx.to(X_MID, tGo, tMid - tGo, "in-out-cubic");
  // the product, as described: the tag, and two readings in three
  const tPale = T.word(L4, "pale");
  tl.to(tagLit, { opacity: 1 }, tPale, { dur: 0.3 });
  const prod = flags[4];
  const prodRule = line(
    G.svg,
    prod.xr - prod.w1 - 2,
    292,
    prod.xr + 2,
    292,
    `stroke: ${GOLD}; stroke-width: 6; stroke-linecap: butt`,
  );
  M.prepDraw([prodRule]);
  M.drawOn(tl, [prodRule], T.word(L4, "two") - 0.1, 0.5, 0);
  const tSweep = T.wordEnd(L4, "three") + 0.3;
  const tMemory = T.word(L4, "Memory");
  tl.to([tagLit, prodRule], { opacity: 0 }, tSweep + 0.2, { dur: 0.5 });
  // the reactor, the binder, the telephone
  S.hx.to(430, tSweep, tMemory + 0.25 - tSweep, "in-out-quad");
  // the coats
  const tNone = T.word(L4, "none");
  S.hx.to(X_FAR, tMemory + 0.3, tNone + 0.15 - (tMemory + 0.3), "in-out-quad");
  // its cylinder stands empty: lit until the margin notes take the eye
  tl.to(G.memGlass, { opacity: 1 }, tNone, { dur: 0.3 });

  // ---- back again: the margin notes
  const L5 = L + 2;
  const tBack = T.start(L5) - 0.1;
  const tShare = T.wordEnd(L5, "throughout");
  tl.to(notesLit, { opacity: 1 }, T.word(L5, "notes"), { dur: 0.3 });
  tl.to(G.memGlass, { opacity: 0 }, T.word(L5, "notes") - 0.1, { dur: 0.4 });
  S.hx.to(X_PAST, tBack, tShare - tBack, "in-out-cubic");
  const tPark = T.word(L5, "They") - 0.25;
  S.hx.to(X_PARK, tPark, 1.1, "in-out-cubic");
  // let go
  const tDrop = tPark + 1.35;
  S.held.to(0, tDrop, 0.12, "out-quad");
  tl.to(cur, { scale: 1 }, tDrop, { dur: 0.16, ease: "out-quad" });
  S.cur.x.to(X_PARK + 3, tDrop - 0.02, 0.01, "linear").to(X_PARK + 150, tDrop + 0.25, 0.8);
  S.cur.y.to(GRIP_Y + 5, tDrop - 0.02, 0.01, "linear").to(GRIP_Y + 70, tDrop + 0.25, 0.8);
  tl.to(cur, { opacity: 0 }, tDrop + 0.7, { dur: 0.4 });

  G.extras.push(
    chip(ctx, b.speaker.headshot, 0, 14, T.start(L5) - 0.1, T.end(L5) + 0.3, "centre"),
    memRule,
    prodRule,
  );
  return [];
}

// ------------------------------------------------------------- 4: the shares
// The bench clears and the five flags' labels come down to stand under five
// columns of one chart, the poster's own, on one scale: months 1--9 an open
// dot, months 10--14 a filled one, a line from the first to the second.
export function shares(ctx) {
  const { b, t0, tl, T, W } = ctx;
  const L = b.line;
  const { svg, S, flags } = world(ctx);
  const tGo = t0 - 0.1;
  const plate = [
    G.bench,
    ...G.objs,
    ...G.cyls,
    G.gBefore,
    G.gAfter,
    G.handle,
    G.badgeA.outer,
    G.badgeB.outer,
    G.notesLit,
    ...flags.flatMap((f) => [f.pole, f.nums]),
  ];
  tl.to(plate, { opacity: 0 }, tGo, { dur: 0.45, ease: "in-cubic" });
  S.chart.to(1, tGo + 0.1, 1.0, "in-out-cubic");

  const ch = M.svg("g", {}, svg);
  // the scale
  const axis = M.svg("g", {}, ch);
  for (const p of [0, 20, 40, 60]) {
    const y = chY(p / 100);
    line(axis, 150, y, 1860, y, st(p ? 2 : 3, p ? HAIR : MUTED));
    tx(axis, 126, y + 11, `${p}%`, { size: 30, fill: INK2, anchor: "end" });
  }
  kicker(axis, 60, 62, "SHARE OF TRANSLATION EPISODES SETTLED");
  const key = M.svg("g", {}, ch);
  tx(key, W - 60, 62, `months 10–14 (n = ${N1})`, { size: 30, anchor: "end" });
  circle(key, W - 60 - 348, 52, 11, `fill: ${INK}`);
  tx(key, W - 60 - 410, 62, `months 1–9 (n = ${N0})`, { size: 30, anchor: "end" });
  circle(key, W - 60 - 410 - 320, 52, 11, st(4, INK, GROUND));
  hidden(axis, key);
  tl.to(axis, { opacity: 1 }, tGo + 0.45, { dur: 0.5 });
  tl.to(key, { opacity: 1 }, tGo + 0.9, { dur: 0.5 });

  const cols = AUTH.map((a, i) => {
    const g = M.svg("g", {}, ch);
    const xa = CH_X[i] - 72;
    const xb = CH_X[i] + 72;
    const ya = chY(a.s0);
    const yb = chY(a.s1);
    const c = a.gold ? GOLD : INK;
    const run = line(
      g,
      xa,
      ya,
      xb,
      yb,
      `stroke: ${c}; stroke-width: ${a.gold ? 7 : 4}; stroke-linecap: round`,
    );
    M.prepDraw([run]);
    const d0 = circle(g, xa, ya, 14, st(4.5, INK, GROUND));
    const v0 = tx(g, xa - 28, ya + 14, "", { size: 40, weight: 300, anchor: "end" });
    const d1 = circle(g, xb, yb, a.gold ? 18 : 14, `fill: ${c}`);
    // the one figure the poster's entry gives: the product, after
    const v1 = tx(g, xb - 36, yb + 22, a.gold ? `15 of ${N1}` : "", {
      size: 64,
      weight: 500,
      fill: c,
      anchor: "end",
    });
    hidden(d0, v0, d1, v1);
    tl.to([d0, v0], { opacity: 1 }, tGo + 0.8 + 0.1 * i, { dur: 0.4 });
    return { g, run, d1, v1, len: Math.hypot(xb - xa, yb - ya) };
  });
  const land = (i, at, dur) => {
    M.drawOn(tl, [cols[i].run], at, dur, 0, "in-out-cubic");
    tl.to([cols[i].d1, cols[i].v1], { opacity: 1 }, at + dur - 0.1, { dur: 0.3 });
  };
  // three hardly move
  const tThree = T.word(L, "three");
  [1, 2, 3].forEach((i, k) => land(i, tThree + 0.32 * k, 0.4));
  // one falls to nothing, one climbs to two in three
  const tFalls = T.word(L, "falls") - 0.05;
  land(0, tFalls, 0.55);
  // it lands on the chart's own 0%: the label, the axis up to it and the dot light
  const y0 = chY(0);
  const xm = CH_X[0] + 72;
  const zero = M.svg("g", {}, ch);
  const zeroLabel = tx(zero, 126, y0 + 11, "0%", { size: 30, fill: GOLD, anchor: "end" });
  zeroLabel.setAttribute("data-layout-allow-overlap", "");
  const zeroRun = line(zero, 150, y0, xm - 26, y0, `stroke: ${GOLD}; stroke-width: 5; stroke-linecap: butt`);
  M.prepDraw([zeroRun]);
  const ring = circle(zero, xm, y0, 25, st(4.5, GOLD));
  hidden(zeroLabel, ring);
  const tZero = tFalls + 0.45;
  tl.to([zeroLabel, ring], { opacity: 1 }, tZero, { dur: 0.3 });
  M.drawOn(tl, [zeroRun], tZero, 0.4, 0);
  tl.to(zero, { opacity: 0 }, T.word(L, "reads") - 0.2, { dur: 0.5 });
  land(4, T.word(L, "climbs") - 0.05, 0.9);
  // what the recipe was meant to make
  const tReads = T.word(L, "reads");
  const rest = [0, 1, 2, 3];
  tl.to(
    [...rest.map((i) => cols[i].g), ...rest.map((i) => flags[i].label)],
    { opacity: 0.3 },
    tReads - 0.2,
    { dur: 0.5 },
  );
  const made = tx(ch, CH_X[4] + 36, chY(AUTH[4].s1) - 62, "“pale blue, free-flowing”", {
    size: 38,
    italic: true,
    anchor: "end",
  });
  hidden(made);
  tl.to(made, { opacity: 1 }, tReads, { dur: 0.5 });
  return [G.root, ...G.extras];
}

// ------------------------------------------------------------ 5: the heading
// The typed setting, and how many of the 61 episodes it settled alone: none.
// Then where it went: copied as the first line of every new reactor method,
// above the parameters that replace it (which the poster does not give).
export function heading(ctx) {
  const { b, t0, tl, T, W, H, scene } = ctx;
  const L = b.line;
  const box = M.layer(scene, 0, 0);
  const svg = svgRoot(box, W, H);
  const PX0 = 90;
  const PY0 = 136;
  const pg = M.svg("g", { transform: `translate(${PX0} ${PY0})` }, svg);
  const p = page(pg, { h: 420, notes: false });
  hidden(pg);
  tl.to(pg, { opacity: 1 }, t0 + 0.1, { dur: 0.5 });
  const tPrinted = T.word(L, "printed");
  M.drawOn(tl, p.under, tPrinted, 0.5, 0.12);

  // none of the 61
  const none = M.svg("g", {}, svg);
  tx(none, PX0, 716, "0", { size: 150, weight: 300, fill: GOLD });
  tx(none, PX0 + 108, 716, "of 61", { size: 64, weight: 300 });
  tx(none, PX0 + 300, 672, "settled by the printed", { size: 36 });
  tx(none, PX0 + 300, 716, "power setting alone", { size: 36 });
  const marks = M.svg("g", {}, svg);
  const each = [];
  for (let k = 0; k < 61; k++)
    each.push(rect(marks, PX0 + k * 28.5, 808, 19, 30, st(2.5, MUTED), 3));
  hidden(none, each);
  const tSettle = T.word(L, "settle");
  tl.to(each, { opacity: 1 }, tSettle - 0.35, { dur: 0.25, stagger: 0.012 });
  tl.to(none, { opacity: 1 }, T.word(L, "reading") - 0.1, { dur: 0.45 });

  // ---- every new method, headed with it
  const HEAD = "orig. MW med-high 3 × 30 s";
  const SX = 1090;
  const SW = 740;
  const tops = [136, 286, 436];
  const at = [T.word(L, "heading") - 0.1, T.word(L, "copied") + 0.05, T.word(L, "every") + 0.05];
  const sheets = tops.map((y, k) => {
    const g = M.svg("g", {}, svg);
    rect(g, SX, y, SW, 776 - y, st(3, INK, GROUND));
    kicker(g, SX + 44, y + 50, "REACTOR METHOD");
    const hx = SX + 44;
    const hy = y + 52;
    if (k === 2) {
      // the parameters actually run: lines the poster leaves unprinted
      const rows = [
        [SX + 44, 300],
        [SX + 44, 420],
        [SX + 44, 250],
      ];
      rows.forEach(([x, w], r) => rect(g, x, y + 170 + r * 46, w, 16, `fill: ${HAIR}`, 3));
      tx(g, SX + SW - 44, y + 170 + 3 * 46 + 4, "the parameters actually run", {
        size: 32,
        italic: true,
        fill: INK2,
        anchor: "end",
      });
    }
    hidden(g);
    tl.to(g, { opacity: 1 }, at[k], { dur: 0.4 });
    return { g, hx, hy, k };
  });
  // the heading itself, on top of everything so the first can travel
  const heads = sheets.map(({ hx, hy, k }) => {
    const g = M.svg("g", {}, svg);
    const t = tx(g, hx, hy + 60, HEAD, { size: 46, weight: 500 });
    const w = t.getComputedTextLength();
    rect(g, hx - 14, hy + 16, w + 28, 62, st(4, GOLD));
    g.appendChild(t);
    hidden(g);
    tl.to(g, { opacity: 1 }, at[k] + 0.3, { dur: 0.4 });
    return g;
  });
  // the typed setting leaves the page for the first sheet
  const s = p.spans;
  const fromX = PX0 + s.med.x;
  const fromY = PY0 + s.med.y;
  const ghost = tx(svg, 0, 0, "Med-high, 3 × 30 s", { size: 56, fill: GOLD });
  ghost.setAttribute("data-layout-allow-overlap", "");
  hidden(ghost);
  const fly = track(0).to(1, at[0] - 0.15, 0.75, "in-out-cubic");
  tl.to(ghost, { opacity: 1 }, at[0] - 0.2, { dur: 0.15 });
  tl.to(ghost, { opacity: 0 }, at[0] + 0.45, { dur: 0.25 });
  tl.draw((t) => {
    const q = fly(t);
    const x = M.lerp(fromX, sheets[0].hx, q);
    const y = M.lerp(fromY, sheets[0].hy + 60, q) - 70 * Math.sin(Math.PI * q);
    const k = M.lerp(1, 46 / 56, q);
    ghost.setAttribute(
      "transform",
      `translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${k.toFixed(4)})`,
    );
  });

  const who = chip(ctx, b.speaker.headshot, PX0, 14, T.start(L) - 0.1, T.end(L) + 0.25);
  return [box, who, ...heads];
}
