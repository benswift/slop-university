// The funding promo's own scenes: a flow diagram of the University's research
// funding (funders, then schemes, then schools) that builds over two lines,
// then the awards landing on a timeline of their dates. Every width, height and
// figure is data.json's, which holds the award events and the facts.json
// numbers they were checked against (the script's header says how).
//
// A school's funding is the site's count: an award held jointly by researchers
// in two schools counts in full in each, so a joint award's ribbon leaves its
// scheme once and arrives at both schools at its full width.

import * as M from "./kit/motion/motion.js";
import * as C from "./kit/motion/canvas.js";

export async function load() {
  return fetch("data.json").then((r) => r.json());
}

const money = (v) => `$${Math.round(v).toLocaleString("en-AU")}`;

// names as the diagram sets them, a line each
const LINES = {
  "School of Continuous Improvement": "School of\nContinuous\nImprovement",
  "School of Emergent Priorities": "School of\nEmergent\nPriorities",
  "School of Underlying Conditions": "School of\nUnderlying\nConditions",
  "School of Settled Matters": "School of\nSettled\nMatters",
  "Office of Research Outputs": "Office of\nResearch\nOutputs",
  "Indicator Stewardship Seed Fund": "Indicator\nStewardship\nSeed Fund",
  "Anticipatory Capability Fund": "Anticipatory\nCapability Fund",
  "Deposit of the Quarter Prize": "Deposit of the\nQuarter Prize",
};
const SCHEME_ORDER = [
  "indicator-stewardship-seed-fund",
  "anticipatory-capability-fund",
  "deposit-of-the-quarter-prize",
];
const SCHOOL_ORDER = [
  "School of Continuous Improvement",
  "School of Underlying Conditions",
  "School of Emergent Priorities",
  "School of Settled Matters",
];

const INK_A = 0.16; // a ribbon at rest
const GOLD_A = 0.72; // the ribbon being spoken of
const NODE = 12; // a bar's thickness

// a label: lines of type, created hidden, measured, placed by its centre
function label(
  parent,
  s,
  { size = 32, weight = 400, colour = "var(--video-text)", align = "center" } = {},
) {
  const d = M.el("div", { class: "layer", text: s }, parent);
  Object.assign(d.style, {
    fontSize: `${size}px`,
    fontWeight: String(weight),
    lineHeight: "1.18",
    whiteSpace: "pre",
    textAlign: align,
    color: colour,
    fontVariantNumeric: "tabular-nums",
  });
  M.set(d, { opacity: 0 });
  return d;
}

// a level that steps between values, each change easing over `dur` from its time
function level(keys, t, dur = 0.35) {
  let v = 0;
  for (const k of keys) {
    if (t < k.t) break;
    const p = M.ease("in-out-quad")(M.clamp((t - k.t) / dur, 0, 1));
    v = v + (k.v - v) * p;
  }
  return v;
}

const tokens = (S) => {
  const cs = getComputedStyle(S.root);
  return {
    ink: cs.getPropertyValue("--video-text").trim(),
    gold: cs.getPropertyValue("--video-accent").trim(),
  };
};

// ---------------------------------------------------------------- the diagram
// Built once by the first scene; the second finds it here and carries it on.
let G = null;

function diagram({ A, S, W, H, P, tl, scene }) {
  const d = A.data;
  const m = 60;
  const schemes = SCHEME_ORDER.map((id) => d.schemes.find((s) => s.id === id));
  const schools = SCHOOL_ORDER.map((n) => d.schools.find((s) => s.name === n));
  const schoolSum = schools.reduce((a, s) => a + s.funding, 0);
  const gap = P ? 90 : 120;
  const k = (W - 2 * m - 3 * gap) / schoolSum; // px per dollar, set by the widest row
  const y = P ? { fn: 270, sn: 610, kn: 1250 } : { fn: 210, sn: 400, kn: 700 };

  // the schools along the bottom
  let x = m;
  const kn = schools.map((s) => {
    const n = { ...s, x0: x, x1: x + s.funding * k, fill: x };
    x = n.x1 + gap;
    return n;
  });

  // funders and schemes in one column each, the Deposit's name beside its band
  const sGap = 60;
  const depLabelW = 230;
  const rowW = schemes.reduce((a, s) => a + s.total * k, 0) + 2 * sGap + 20 + depLabelW;
  x = (W - rowW) / 2;
  const sn = schemes.map((s) => {
    const n = { ...s, x0: x, x1: x + s.total * k, fill: x };
    x = n.x1 + sGap;
    return n;
  });

  // ribbons: a scheme's awards grouped by the schools that hold them; a group
  // leaves its scheme once and reaches each of its schools at full width
  const ribbons = [];
  for (const s of sn) {
    const groups = new Map();
    for (const a of d.awards.filter((a) => a.scheme === s.id)) {
      const key = a.schools.join("|");
      const g = groups.get(key) ?? { schools: a.schools, value: 0 };
      g.value += a.value;
      groups.set(key, g);
    }
    const idx = (n) => SCHOOL_ORDER.indexOf(n);
    const sorted = [...groups.values()].sort((p, q) => {
      const pi = p.schools.map(idx).sort((a, b) => a - b);
      const qi = q.schools.map(idx).sort((a, b) => a - b);
      return pi[0] - qi[0] || (pi[1] ?? -1) - (qi[1] ?? -1);
    });
    for (const g of sorted) {
      const sx0 = s.fill;
      s.fill += g.value * k;
      for (const name of g.schools)
        ribbons.push({ scheme: s.id, school: name, value: g.value, sx0, sx1: s.fill, keys: [] });
    }
  }
  for (const n of kn) {
    const into = ribbons
      .filter((r) => r.school === n.name)
      .sort((p, q) => p.sx0 + p.sx1 - (q.sx0 + q.sx1));
    for (const r of into) {
      r.tx0 = n.fill;
      n.fill += r.value * k;
      r.tx1 = n.fill;
    }
  }

  const ink = tokens(S);
  G = {
    k,
    y,
    sn,
    kn,
    ribbons,
    // filled in by the scenes: when each part arrives and lights
    t: { funders: Infinity, schemes: Infinity, schools: Infinity },
    bands: Object.fromEntries(sn.map((s) => [s.id, { at: Infinity, keys: [] }])),
    flows: Object.fromEntries(sn.map((s) => [s.id, Infinity])),
  };

  // the whole diagram sits on one layer, which the scenes move as one
  G.root = M.layer(scene, 0, 0);
  scene.prepend(G.root); // under the beats' own type
  // one canvas for the bars, bands and ribbons, drawn as a pure function of t
  const cv = C.canvas(
    tl,
    G.root,
    (ctx, t) => {
      const fill = (colour, alpha, path) => {
        if (alpha <= 0.001) return;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = colour;
        path();
        ctx.fill();
      };
      // funder → scheme bands, flowing down on the scheme's name
      for (const s of sn) {
        const b = G.bands[s.id];
        const p = C.phase(t, b.at, 0.7, "in-out-quad");
        if (p <= 0) continue;
        const h = level(b.keys, t);
        const top = y.fn + NODE;
        const len = (y.sn - top) * p;
        const rect = () => {
          ctx.beginPath();
          ctx.rect(s.x0, top, s.x1 - s.x0, len);
        };
        fill(ink.ink, INK_A * (1 - h), rect);
        fill(ink.gold, GOLD_A * h, rect);
      }
      // scheme → school ribbons, ink first, the lit ones over them
      const ys = y.sn + NODE;
      const yt = y.kn;
      const ym = (ys + yt) / 2;
      for (const pass of ["ink", "gold"]) {
        for (const r of ribbons) {
          const p = C.phase(t, G.flows[r.scheme], 1.3, "in-out-quad");
          if (p <= 0) continue;
          const h = level(r.keys, t);
          ctx.save();
          ctx.beginPath();
          ctx.rect(0, ys, W, (yt - ys) * p + 0.5);
          ctx.clip();
          const path = () => {
            ctx.beginPath();
            ctx.moveTo(r.sx0, ys);
            ctx.bezierCurveTo(r.sx0, ym, r.tx0, ym, r.tx0, yt);
            ctx.lineTo(r.tx1, yt);
            ctx.bezierCurveTo(r.tx1, ym, r.sx1, ym, r.sx1, ys);
            ctx.closePath();
          };
          if (pass === "ink") fill(ink.ink, INK_A * (1 - h), path);
          else fill(ink.gold, GOLD_A * h, path);
          ctx.restore();
        }
      }
      // the bars: funders, schemes, schools, each row growing from its left
      const bars = (row, yy, at) => {
        row.forEach((n, i) => {
          const p = C.phase(t, at + i * 0.12, 0.5, "out-cubic");
          if (p <= 0) return;
          ctx.globalAlpha = 1;
          ctx.fillStyle = ink.ink;
          ctx.fillRect(n.x0, yy, Math.max(2, (n.x1 - n.x0) * p), NODE);
        });
      };
      bars(sn, y.fn, G.t.funders);
      bars(sn, y.sn, G.t.schemes);
      bars(kn, y.kn, G.t.schools);
      ctx.globalAlpha = 1;
    },
    { x: 0, y: 0, w: W, h: H },
  );
  G.canvas = cv.el;
  return G;
}

// ------------------------------------------------- scene: where it comes from
export function sources(ctx) {
  const { b, t0, tl, T, W, scene } = ctx;
  const g = diagram(ctx);
  const L = b.line;
  g.t.funders = t0 + 0.2;
  g.t.schemes = T.word(L, "three");

  // the funders' names over their bars
  g.sn.forEach((s, i) => {
    const el = label(g.root, LINES[s.funder] ?? s.funder);
    const w = el.offsetWidth;
    const cx = (s.x0 + s.x1) / 2;
    M.set(el, { x: M.clamp(cx - w / 2, 60, W - 60 - w), y: g.y.fn - 18 - el.offsetHeight });
    M.appear(tl, el, t0 + 0.2 + i * 0.12, { dur: 0.5, y: 16 });
  });

  // each scheme's band flows down on its name, in gold while it is spoken
  const said = [
    ["indicator-stewardship-seed-fund", "Indicator"],
    ["anticipatory-capability-fund", "Anticipatory"],
    ["deposit-of-the-quarter-prize", "Deposit"],
  ];
  said.forEach(([id, word], i) => {
    const at = T.word(L, word);
    const band = g.bands[id];
    band.at = at;
    band.keys.push({ t: at, v: 1 });
    const next = said[i + 1] ? T.word(L, said[i + 1][1]) : T.start(L + 1) - 0.25;
    band.keys.push({ t: next, v: 0 });

    const s = g.sn.find((n) => n.id === id);
    const el = label(g.root, LINES[s.name] ?? s.name, { size: 30 });
    const midY = (g.y.fn + NODE + g.y.sn) / 2 - el.offsetHeight / 2;
    const inside = s.x1 - s.x0 > el.offsetWidth + 16;
    M.set(el, {
      x: inside ? (s.x0 + s.x1) / 2 - el.offsetWidth / 2 : s.x1 + 20,
      y: midY,
    });
    if (!inside) el.style.textAlign = "left";
    M.appear(tl, el, at + 0.35, { dur: 0.5, y: 12 });
  });
  // the funders and schemes sit centred until the schools' line moves the
  // diagram up into place
  const top = g.y.fn - 18 - 3 * 38;
  g.lift = Math.round(ctx.H / 2 - (top + g.y.sn + NODE) / 2);
  M.set(g.root, { y: g.lift });
  // the diagram carries on into the next scene, which clears it
  return [];
}

// ---------------------------------------------------- scene: where it goes to
export function schools({ b, t0, tl, T, W }) {
  const g = G;
  const L = b.line;
  tl.to(g.root, { y: 0 }, t0, { dur: 0.9, ease: "in-out-cubic" });
  const flow = Math.max(T.word(L, "flows"), t0 + 0.7);
  g.sn.forEach((s, i) => (g.flows[s.id] = flow + i * 0.25));
  g.t.schools = flow + 1.0;

  const names = [];
  const amounts = [];
  g.kn.forEach((n, i) => {
    const el = label(g.root, LINES[n.name] ?? n.name);
    const w = el.offsetWidth;
    const cx = (n.x0 + n.x1) / 2;
    M.set(el, { x: M.clamp(cx - w / 2, 60, W - 60 - w), y: g.y.kn + NODE + 18 });
    M.appear(tl, el, T.word(L, "four") + i * 0.12, { dur: 0.5, y: 12 });
    names.push(el);
    // the school's funding as the site counts it, gold while it is spoken
    const top = g.y.kn + NODE + 18 + el.offsetHeight + 10;
    const pair = ["var(--video-text)", "var(--video-accent)"].map((colour) => {
      const a = label(g.root, money(n.funding), { size: 32, weight: 400, colour });
      // the ink and gold copies cross-fade in place
      a.setAttribute("data-layout-allow-overlap", "");
      const aw = a.offsetWidth;
      M.set(a, { x: M.clamp(cx - aw / 2, 60, W - 60 - aw), y: top });
      return a;
    });
    amounts.push(pair);
  });
  // a row of names or figures, centred under their bars, kept apart
  const spread = (row) => {
    const xs = row.map((els) => M.get(els[0], "x"));
    const ws = row.map((els) => els[0].offsetWidth);
    for (let i = row.length - 2; i >= 0; i--)
      xs[i] = Math.min(xs[i], xs[i + 1] - 28 - ws[i]);
    row.forEach((els, i) => M.set(els, { x: Math.max(60, xs[i]) }));
  };
  spread(names.map((el) => [el]));
  spread(amounts);

  // [school, the word its figure is said on]; Settled Matters' figure comes
  // in with the last one, unspoken
  const said = [
    ["School of Continuous Improvement", "Six"],
    ["School of Emergent Priorities", "Five"],
    ["School of Underlying Conditions", "Two"],
  ];
  said.forEach(([name, word], i) => {
    const at = T.word(L, word);
    const off = said[i + 1] ? T.word(L, said[i + 1][1]) : Infinity;
    for (const r of g.ribbons.filter((r) => r.school === name)) {
      r.keys.push({ t: at, v: 1 });
      if (off < Infinity) r.keys.push({ t: off, v: 0 });
    }
    const [inkA, goldA] = amounts[g.kn.findIndex((n) => n.name === name)];
    M.appear(tl, goldA, at, { dur: 0.4, y: 10 });
    if (off < Infinity) {
      tl.to(goldA, { opacity: 0 }, off, { dur: 0.35 });
      tl.fromTo(inkA, { opacity: 0 }, { opacity: 1 }, off, { dur: 0.35 });
    }
  });
  const sm = amounts[g.kn.findIndex((n) => n.name === "School of Settled Matters")][0];
  M.appear(tl, sm, T.word(L, "Two") + 0.7, { dur: 0.4, y: 10 });

  return [g.root];
}

// ------------------------------------------- scene: the awards, date by date
export function timeline({ b, t0, tl, T, A, S, W, H, P, scene }) {
  const d = A.data;
  const L = b.line;
  const ink = tokens(S);
  const m = P ? 100 : 160;
  const day = (s) => (Date.parse(s) - Date.parse("2026-07-01")) / 864e5;
  const span = day("2026-12-08");
  const x0 = m;
  const x1 = W - m;
  const base = P ? 1320 : 790;
  const tallest = Math.max(...d.awards.map((a) => a.value));
  const hk = (P ? 560 : 330) / tallest;
  const bw = P ? 10 : 12;

  // the awards land in date order across the line, each on its own date
  const a = T.word(L, "Award");
  const z = T.word(L, "keeps");
  const first = day(d.awards[0].date);
  const last = day(d.awards.at(-1).date);
  const seen = {};
  const marks = d.awards.map((w) => {
    const n = (seen[w.date] = (seen[w.date] ?? 0) + 1);
    const dd = day(w.date);
    return {
      ...w,
      x: x0 + (dd / span) * (x1 - x0) + (n - 1) * (bw + 1),
      at: a + ((dd - first) / (last - first)) * (z - a) + (n - 1) * 0.05,
    };
  });

  // the axis, and the months along it
  const axis = M.el("div", { class: "layer" }, scene);
  Object.assign(axis.style, {
    width: `${x1 - x0}px`,
    height: "3px",
    background: "var(--video-text)",
    transformOrigin: "0 50%",
  });
  M.set(axis, { x: x0, y: base, scaleX: 0 });
  tl.to(axis, { scaleX: 1 }, t0 + 0.1, { dur: 0.6, ease: "out-cubic" });
  const months = ["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"].map((s, i) => {
    const el = label(scene, s, { size: 32 });
    const dd = day(`2026-${String(7 + i).padStart(2, "0")}-01`);
    M.set(el, { x: x0 + (dd / span) * (x1 - x0), y: base + 22 });
    M.appear(tl, el, t0 + 0.2 + i * 0.06, { dur: 0.4, y: 10 });
    return el;
  });
  const ticks = months.map((_, i) => {
    const el = M.el("div", { class: "layer" }, scene);
    const dd = day(`2026-${String(7 + i).padStart(2, "0")}-01`);
    Object.assign(el.style, { width: "2px", height: "16px", background: "var(--video-text)" });
    M.set(el, { x: x0 + (dd / span) * (x1 - x0), y: base, opacity: 0 });
    M.appear(tl, el, t0 + 0.2 + i * 0.06, { dur: 0.3, y: 0 });
    return el;
  });

  // the bars, gold as they land, then ink, on a canvas just their height
  const chartTop = base - tallest * hk - 8;
  const bars = C.canvas(
    tl,
    scene,
    (ctx, t) => {
      ctx.translate(0, -chartTop);
      for (const k of marks) {
        const p = C.phase(t, k.at, 0.35, "out-cubic");
        if (p <= 0) continue;
        const h = k.value * hk * p;
        const g = 1 - C.phase(t, k.at + 0.45, 0.4, "linear");
        ctx.globalAlpha = 1;
        ctx.fillStyle = ink.ink;
        ctx.fillRect(k.x, base - h, bw, h);
        if (g > 0) {
          ctx.globalAlpha = g;
          ctx.fillStyle = ink.gold;
          ctx.fillRect(k.x, base - h, bw, h);
        }
      }
      ctx.globalAlpha = 1;
    },
    { x: 0, y: chartTop, w: W, h: base - chartTop + 4 },
  );
  scene.prepend(bars.el);

  // the running total and the count, as each award lands
  const total = label(scene, money(d.total), {
    size: P ? 120 : 130,
    weight: 300,
    colour: "var(--video-accent)",
  });
  const tw = total.offsetWidth;
  const topY = P ? 340 : 70;
  M.set(total, { x: (W - tw) / 2, y: topY });
  const count = label(scene, `${d.grants} grants and prizes`, { size: 40 });
  const cw = count.offsetWidth;
  M.set(count, { x: (W - cw) / 2, y: topY + total.offsetHeight + 16 });
  M.appear(tl, [total, count], a - 0.1, { dur: 0.4, y: 12 });
  // widths are set by the final figures, so the numbers never reflow
  total.style.width = `${tw}px`;
  count.style.width = `${cw}px`;
  tl.draw((t) => {
    let sum = 0;
    let n = 0;
    for (const k of marks) {
      // each award counts whole from the moment it lands, so every total
      // shown is the real total to that date
      if (t >= k.at) {
        sum += k.value;
        n++;
      }
    }
    total.textContent = money(sum);
    count.textContent = `${n} ${n === 1 ? "grant or prize" : "grants and prizes"}`;
  });

  return [axis, ...months, ...ticks, bars.el, total, count];
}
