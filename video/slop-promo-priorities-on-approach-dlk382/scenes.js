// The School of Emergent Priorities' own ledger, drawn five ways: its outputs
// sorted by subject into a ranked list that runs from July to December
// (register), the same outputs as one mark each on the day they came out
// (skyline), its researchers as a ring joined by the outputs they share
// (ring), its grants and prizes stacked into their total (awards), and the
// list as it stands, its first row in gold (first).
// data.json is written by make-data.py beside this file, whose docstring says
// what each count is; the School's own figures in it are facts.json's.

import * as M from "./kit/motion/motion.js";
import * as C from "./kit/motion/canvas.js";
import { text, figure } from "./kit/beats.js";

export async function load() {
  const D = await fetch("data.json").then((r) => r.json());
  // the italic the register's titles are measured and set in (the engine loads the uprights)
  await document.fonts.load('italic 400 32px "Public Sans"');
  // running totals at the end of each day, for the counters
  const total = [];
  D.daily.reduce((sum, n, d) => (total[d] = sum + n), 0);
  return { ...D, total };
}

// the stage's inks, never hex values
const inks = (S) => {
  const cs = getComputedStyle(S.root);
  const v = (k) => cs.getPropertyValue(k).trim();
  return {
    text: v("--video-text"),
    text2: v("--video-text-2"),
    accent: v("--video-accent"),
    accent2: v("--video-accent-2"),
    rule: v("--rule"),
    muted: v("--muted"),
    hairline: v("--hairline"),
    ground: v("--video-ground"),
  };
};

const style = (el, s) => Object.assign(el.style, s);
const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
// day d of the data (0 is its first date) as a calendar date
const dateOf = (D, d) => {
  const [y, m, day] = D.start.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, day + d));
};
const dayMonth = (date) => `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]}`;

// a running total at a fractional day x in [0, days]: 0 at the start of the
// first day, cum[n - 1] at the end of day n - 1, straight between
const cumAt = (cum, x) => {
  const n = Math.floor(x);
  const a = n > 0 ? cum[Math.min(n, cum.length) - 1] : 0;
  const b = cum[Math.min(n, cum.length - 1)];
  return a + (b - a) * (x - n);
};

// a small heading over a scene: what the picture is, in the kit's kicker and label
function heading(scene, x, y, kicker, label) {
  const box = M.layer(scene, x, y);
  const k = text(box, "kicker", kicker, { fontSize: "30px" });
  const l = label ? text(box, "label", label, { top: "46px", fontSize: "34px" }) : null;
  M.set(box, { opacity: 0 });
  return { box, kicker: k, label: l };
}

// ---------------------------------------------------------------- the register
// The ranked list, as rows the caller places: a rank, the subject, a bar as
// long as its count and the count at the bar's end. `register` moves the rows
// on every frame; `first` sets them once.
const ROWS = 10;
function makeRegister(scene, D, { W, H }) {
  const X0 = 120;
  const top = 184;
  const rowH = Math.floor((H - top - 12) / ROWS);
  const XB = 410; // where a bar starts, from X0
  const WB = 900; // the longest bar, the largest final count
  const BAR = 38;
  const max = Math.max(...D.subjects.map((s) => s.total));

  const box = M.layer(scene, 0, 0);
  M.set(box, { opacity: 0 });
  const head = heading(box, X0, 40, "Priority register", "Research outputs by subject");
  M.set(head.box, { opacity: 1 });
  const date = text(box, "", "", {
    width: "900px",
    left: `${W - X0 - 900}px`,
    top: "24px",
    textAlign: "right",
    fontSize: "76px",
    fontWeight: "300",
    lineHeight: "1.1",
    whiteSpace: "nowrap",
  });
  const count = text(box, "", "", {
    width: "900px",
    left: `${W - X0 - 900}px`,
    top: "114px",
    textAlign: "right",
    fontSize: "36px",
    fontWeight: "400",
    fontVariantNumeric: "tabular-nums",
    color: "var(--video-text-2)",
    whiteSpace: "nowrap",
  });
  const rule = M.el("div", { class: "layer" }, box);
  style(rule, {
    left: `${X0}px`,
    top: `${top - 12}px`,
    width: `${W - 2 * X0}px`,
    height: "2px",
    background: "var(--rule)",
  });

  // the rows live in a window ten rows high, so one below the tenth is out of sight
  // (rows cross as they overtake, which the layout check would call an overlap)
  const win = M.el("div", { class: "layer", "data-layout-allow-overlap": "" }, box);
  style(win, {
    left: "0px",
    top: `${top}px`,
    width: `${W}px`,
    height: `${ROWS * rowH}px`,
    overflow: "hidden",
  });
  const rows = D.subjects.map((s) => {
    const row = M.el("div", { class: "layer" }, win);
    // on the ground colour, so a row passing another covers it and the two never print through
    style(row, {
      left: `${X0}px`,
      width: `${W - 2 * X0}px`,
      height: `${rowH}px`,
      opacity: "0",
      background: "var(--video-ground)",
    });
    const cell = {
      position: "absolute",
      top: "0px",
      lineHeight: `${rowH}px`,
      whiteSpace: "nowrap",
      fontVariantNumeric: "tabular-nums",
    };
    const rank = M.el("div", {}, row);
    style(rank, {
      ...cell,
      left: "0px",
      width: "46px",
      textAlign: "right",
      fontSize: "34px",
      color: "var(--muted)",
    });
    const label = M.el("div", { text: s.label }, row);
    style(label, { ...cell, left: "74px", fontSize: "40px", fontWeight: "400" });
    const bar = M.el("div", {}, row);
    style(bar, {
      position: "absolute",
      left: `${XB}px`,
      top: `${(rowH - BAR) / 2}px`,
      width: `${WB}px`,
      height: `${BAR}px`,
      background: "var(--video-text)",
      transformOrigin: "0 50%",
    });
    const num = M.el("div", {}, row);
    style(num, { ...cell, left: `${XB}px`, fontSize: "40px", fontWeight: "400" });
    return { row, rank, label, bar, num };
  });

  // put row k at list position `pos` (0 is first) with count v; gold when it leads
  const place = (k, pos, v, lead, rank = pos) => {
    const r = rows[k];
    r.row.style.zIndex = String(rows.length - rank);
    const w = (v / max) * WB;
    r.row.style.transform = `translateY(${(pos * rowH).toFixed(2)}px)`;
    r.row.style.opacity = M.clamp(Math.min(v, ROWS + 0.4 - pos), 0, 1).toFixed(3);
    r.rank.textContent = String(Math.round(rank) + 1);
    r.bar.style.transform = `scaleX(${Math.max(w, 2) / WB})`;
    r.num.style.transform = `translateX(${(w + 18).toFixed(2)}px)`;
    r.num.textContent = String(Math.floor(v + 1e-6));
    const c = lead ? "var(--video-accent)" : "var(--video-text)";
    r.bar.style.background = c;
    r.label.style.color = c;
    r.num.style.color = c;
  };
  // where a title flashed beside row k's count starts, and the room it has
  const beside = (v) => {
    const x = X0 + XB + (v / max) * WB + 18 + String(Math.floor(v)).length * 24 + 30;
    return { x, room: W - X0 - x };
  };
  return { box, head, date, count, win, rows, place, beside, top, rowH, X0 };
}

// The order of the list through the days, worked out once. A subject passes
// another only when its whole count is the greater, so two that are level
// keep the order they had and never trade places back and forth. Stepped in
// eighths of a day from the first: `changes[k]` is each change of row k's rank as [x, rank],
// `rankAt(x)` every row's rank at fractional day x, `last` where they finish.
const STEPS = 8;
let run = null;
function ordering(D) {
  if (run) return run;
  const n = D.subjects.length;
  let order = D.subjects.map((_, k) => k);
  const rank = order.map(() => -1); // unplaced, so every row's first rank is a change
  const changes = D.subjects.map(() => []);
  const frames = [order.slice()];
  for (let i = 1; i <= D.days * STEPS; i++) {
    const x = i / STEPS;
    const c = D.subjects.map((s) => Math.floor(cumAt(s.cum, x) + 1e-6));
    order = order.toSorted((p, q) => c[q] - c[p]); // stable: level counts keep their order
    order.forEach((k, r) => {
      if (rank[k] === r) return;
      rank[k] = r;
      changes[k].push([x, r]);
    });
    frames.push(rank.slice());
  }
  const rankAt = (x) => frames[M.clamp(Math.floor(x * STEPS), 0, frames.length - 1)];
  run = { n, changes, rankAt, last: frames.at(-1) };
  return run;
}
const counts = (D, x) => D.subjects.map((s) => cumAt(s.cum, x));

// the centrepiece: the School's outputs run through the register from its
// first day to its last, each landing in the rows of the subjects it names
export function register({ b, t0, t1, tl, T, A, W, H, scene, cue }) {
  const D = A.data;
  const R = makeRegister(scene, D, { W, H });
  const tIn = cue(b.at);
  const tA = tIn + 0.6; // the first day
  const tB = T.wordEnd(b.until[0], b.until[1]) + 0.25; // the last
  const dayAt = (t) => M.clamp((t - tA) / (tB - tA), 0, 1) * D.days;
  // (the hero's backdrop is still fading when this beat starts)
  M.appear(tl, R.box, tIn + 0.15, { dur: 0.4, y: 0 });

  // a row moves to its new rank over a moment from the day it changes, the
  // row that passed it moving the other way, so an overtake is seen to happen
  const O = ordering(D);
  const MOVE = 0.5;
  const glide = M.ease("in-out-cubic");
  const timeOf = (x) => tA + (x / D.days) * (tB - tA);
  const positions = (t) =>
    O.changes.map((list, k) => {
      let p = ROWS + 1; // a row comes up from under the list
      for (const [x, r] of list) {
        const tc = timeOf(x);
        if (t <= tc) break;
        p += (r - p) * glide(M.clamp((t - tc) / MOVE, 0, 1));
      }
      return p;
    });

  // the titles that flash: now and then, the newest output out by that day
  // that names a subject in the top rows, beside the best placed of them
  const ctx = document.createElement("canvas").getContext("2d");
  ctx.font = 'italic 400 32px "Public Sans"';
  const flashes = [];
  const used = new Set();
  const HOLD = 0.72;
  for (let t = tA + 0.5; t < tB - 0.2; t += 0.8) {
    const x = dayAt(t);
    const rank = O.rankAt(x);
    for (let i = D.outputs.length - 1; i >= 0; i--) {
      const [day, title, subjects] = D.outputs[i];
      if (day > x - 1 || used.has(i)) continue;
      const k = subjects.filter((s) => rank[s] < ROWS - 1).sort((p, q) => rank[p] - rank[q])[0];
      if (k == null) continue;
      // the room beside the row once its bar has grown through the hold
      const later = cumAt(D.subjects[k].cum, dayAt(t + HOLD));
      if (ctx.measureText(title).width + 24 > R.beside(later).room) continue;
      used.add(i);
      flashes.push({ t, k, title });
      break;
    }
  }
  const flash = text(R.box, "", "", {
    fontSize: "32px",
    fontStyle: "italic",
    lineHeight: `${R.rowH}px`,
    whiteSpace: "nowrap",
    color: "var(--video-text-2)",
    opacity: "0",
    zIndex: "100", // over the rows, which are opaque
  });

  tl.draw((t) => {
    if (t < t0 - 1 || t > t1 + 1) return;
    const x = dayAt(t);
    const v = counts(D, x);
    const rank = O.rankAt(x);
    const pos = positions(t);
    D.subjects.forEach((_, k) => R.place(k, pos[k], v[k], pos[k] < 0.5 && v[k] >= 1, rank[k]));
    const date = dateOf(D, Math.min(Math.floor(x), D.days - 1));
    R.date.textContent = `${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
    R.count.textContent = `${figure(Math.floor(cumAt(D.total, x) + 1e-6))} research outputs`;
    const f = flashes.find((q) => t >= q.t && t < q.t + HOLD);
    if (f) {
      const at = R.beside(v[f.k]);
      flash.textContent = f.title;
      flash.style.transform = `translate(${at.x.toFixed(1)}px, ${(R.top + pos[f.k] * R.rowH).toFixed(1)}px)`;
      flash.style.opacity = Math.min((t - f.t) / 0.1, 1, (f.t + HOLD - t) / 0.18).toFixed(3);
    } else flash.style.opacity = "0";
  });
  // the settled list holds through the pause and leaves under the next beat as
  // it arrives (the engine would clear it 0.45 s sooner, onto an empty frame)
  tl.to(R.box, { opacity: 0 }, t1 + 0.45, { dur: 0.5, ease: "in-cubic" });
  return [];
}

// the register as it stands on its last day; on the cue its first row turns
// gold and the rest step back, and the researcher who speaks comes up beside it
export function first({ b, t0, t1, tl, S, A, W, H, scene, img, cue }) {
  const D = A.data;
  const ink = inks(S);
  const R = makeRegister(scene, D, { W, H });
  const v = counts(D, D.days);
  const rank = ordering(D).last;
  D.subjects.forEach((_, k) => R.place(k, rank[k], v[k], false));
  const last = dateOf(D, D.days - 1);
  R.date.textContent = `${dayMonth(last)} ${last.getUTCFullYear()}`;
  R.count.textContent = `${figure(D.facts.outputs)} research outputs`;
  M.appear(tl, R.box, t0, { dur: 0.5, y: 0 });

  const tGold = cue(b.at);
  D.subjects.forEach((_, k) => {
    const r = R.rows[k];
    if (rank[k] >= ROWS) return;
    if (rank[k] === 0) {
      tl.fromTo(r.bar, { backgroundColor: ink.text }, { backgroundColor: ink.accent }, tGold, {
        dur: 0.5,
      });
      tl.fromTo([r.label, r.num], { color: ink.text }, { color: ink.accent }, tGold, { dur: 0.5 });
    } else {
      // a wrapper's opacity, so the row's own (set by place) is left alone
      tl.fromTo(r.row, { opacity: 1 }, { opacity: 0.3 }, tGold + 0.1 + rank[k] * 0.03, {
        dur: 0.6,
        ease: "out-cubic",
      });
    }
  });

  // the speaker, in the room the shorter rows leave at the right
  const who = A.people[b.speaker.headshot];
  const size = 290;
  const cw = 480;
  const card = M.layer(scene, W - R.X0 - cw, R.top + 2 * R.rowH + 26);
  const face = img(b.speaker);
  face.classList.add("headshot");
  style(face, {
    position: "absolute",
    left: `${(cw - size) / 2}px`,
    top: "0px",
    width: `${size}px`,
    height: `${size}px`,
  });
  card.appendChild(face);
  text(card, "", `Dr ${who.name}`, {
    width: `${cw}px`,
    top: `${size + 20}px`,
    textAlign: "center",
    fontSize: "42px",
    fontWeight: "400",
    lineHeight: "1.2",
  });
  text(card, "", who.title, {
    width: `${cw}px`,
    top: `${size + 78}px`,
    textAlign: "center",
    fontSize: "30px",
    lineHeight: "1.3",
    color: "var(--video-text-2)",
    textWrap: "balance",
  });
  M.set(card, { opacity: 0 });
  M.appear(tl, card, cue(b.speak) - 0.25, { dur: 0.5 });
  // held to just before the close's first line of type, so no frame is empty
  M.vanish(tl, [R.box, card], t1 + 0.1, { dur: 0.3 });
  return [];
}

// ---------------------------------------------------------------- skyline
// one mark per output, stacked on the day it came out: the towers rise from
// left to right, and on the cue the busiest month's turn gold
export function skyline({ b, t0, tl, S, A, W, H, scene, cue }) {
  const D = A.data;
  const ink = inks(S);
  const X0 = 120;
  const base = H - 150;
  const cell = (W - 2 * X0) / D.days;
  const top = Math.max(...D.daily);
  const unit = Math.min(12, (base - 210) / top);
  const tRise = t0 + 0.15;
  const SWEEP = 1.0;
  const RISE = 0.5;
  const tGold = cue(b.at);
  const busiest = D.months.reduce((a, m) => (m.outputs > a.outputs ? m : a));
  const monthOf = (d) => D.months.findLast((m) => m.day <= d);

  const head = heading(
    scene,
    X0,
    40,
    "Research outputs by day",
    `${dayMonth(dateOf(D, 0))} to ${dayMonth(dateOf(D, D.days - 1))} ${dateOf(D, 0).getUTCFullYear()}`,
  );
  M.appear(tl, head.box, t0, { dur: 0.5, y: 0 });

  const cv = C.canvas(
    tl,
    scene,
    (ctx, t) => {
      if (t < tRise) return;
      const gold = C.phase(t, tGold, 0.5, "out-cubic");
      for (let d = 0; d < D.days; d++) {
        const p = C.phase(t, tRise + (SWEEP * d) / D.days, RISE, "out-cubic");
        const n = D.daily[d] * p;
        const turns = monthOf(d) === busiest;
        for (let j = 0; j < Math.ceil(n); j++) {
          // the change of ink runs up each of the busiest month's towers
          ctx.fillStyle = turns && j / top < gold ? ink.accent : ink.text;
          const h = Math.min(1, n - j) * (unit - 2);
          ctx.fillRect(X0 + d * cell + 1, base - j * unit - h, cell - 2.5, h);
        }
      }
    },
    { x: 0, y: 0, w: W, h: H },
  );
  M.set(cv.el, { opacity: 0 });
  tl.set(cv.el, { opacity: 1 }, tRise);

  // the baseline and its months, each with its total
  const svg = M.svg("svg", { width: W, height: H, class: "layer" }, scene);
  style(svg, { overflow: "visible" });
  const axis = M.svg(
    "path",
    {
      d: `M ${X0} ${base + 5} H ${W - X0}`,
      stroke: ink.rule,
      "stroke-width": 2,
      fill: "none",
    },
    svg,
  );
  M.prepDraw([axis]);
  M.drawOn(tl, [axis], t0, 0.6, 0, "out-cubic");
  const els = [head.box, cv.el, svg];
  const measure = document.createElement("canvas").getContext("2d");
  measure.font = '400 34px "Public Sans"';
  D.months.forEach((m, k) => {
    const x = X0 + m.day * cell;
    const next = D.months[k + 1]?.day ?? D.days;
    const tick = M.svg(
      "line",
      { x1: x, x2: x, y1: base + 5, y2: base + 22, stroke: ink.rule, "stroke-width": 2 },
      svg,
    );
    M.set(tick, { opacity: 0 });
    const room = (next - m.day) * cell - 14;
    const name = measure.measureText(m.label).width <= room ? m.label : m.label.slice(0, 3);
    const lab = M.layer(scene, x + 8, base + 22);
    const nm = text(lab, "", name, { fontSize: "34px", lineHeight: "1.2", whiteSpace: "nowrap" });
    const tot = text(lab, "", figure(m.outputs), {
      top: "42px",
      fontSize: "34px",
      lineHeight: "1.2",
      color: "var(--video-text-2)",
      fontVariantNumeric: "tabular-nums",
    });
    M.set(lab, { opacity: 0 });
    const at = tRise + (SWEEP * m.day) / D.days + 0.1;
    tl.to([tick, lab], { opacity: 1 }, at, { dur: 0.35 });
    if (m === busiest)
      tl.fromTo([nm, tot], { color: ink.text }, { color: ink.accent }, tGold, { dur: 0.5 });
    els.push(lab);
  });

  // the busiest month's count, beside its towers
  const tCount = cue(b.count);
  const right = X0 + (D.months[D.months.indexOf(busiest) + 1]?.day ?? D.days) * cell + 60;
  const box = text(scene, "stat", "", { width: `${W - X0 - right}px`, textAlign: "left" });
  const num = M.el("div", { class: "stat-num", text: "0" }, box);
  M.el(
    "div",
    {
      class: "stat-label",
      text: `research outputs in ${busiest.label}`,
    },
    box,
  );
  M.set(box, { x: right, y: 150, opacity: 0 });
  M.appear(tl, box, tCount - 0.15, { dur: 0.5 });
  const e = M.ease("out-cubic");
  tl.draw((t) => {
    num.textContent = figure(busiest.outputs * e(M.clamp((t - tCount + 0.15) / 0.95, 0, 1)));
  });
  els.push(box);
  return els;
}

// ---------------------------------------------------------------- ring
// the School's researchers round a ring; a chord joins every pair with a
// shared output, heavier the more they share, the heaviest last and in gold
export function ring({ b, t0, tl, S, A, W, H, scene, img, cue }) {
  const D = A.data;
  const ink = inks(S);
  const n = D.people.length;
  const FACE = 100;
  const rx = 510;
  const ry = H / 2;
  const R = Math.min(ry - FACE / 2 - 14, 370);
  const tChord = cue(b.at);
  const tCited = cue(b.cited);
  const most = D.pairs.reduce((a, p) => (p[2] > a[2] ? p : a));
  // five places round for each next person, which sets the heaviest pair
  // nearly opposite each other, so their chord crosses the ring
  const angle = (i) => -Math.PI / 2 + (2 * Math.PI * ((i * 5) % n)) / n;
  const at = (i, r) => [rx + r * Math.cos(angle(i)), ry + r * Math.sin(angle(i))];

  const svg = M.svg("svg", { width: W, height: H, class: "layer" }, scene);
  style(svg, { overflow: "visible" });
  const inner = R - FACE / 2 - 10;
  const chord = ([i, j]) => {
    const [x1, y1] = at(i, inner);
    const [x2, y2] = at(j, inner);
    // bowed towards the centre, more for a pair far apart
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2;
    return `M ${x1.toFixed(1)} ${y1.toFixed(1)} Q ${(rx + (mx - rx) * 0.6).toFixed(1)} ${(ry + (my - ry) * 0.6).toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
  };
  const rest = D.pairs.filter((p) => p !== most).sort((p, q) => p[2] - q[2]);
  const paths = rest.map((p) =>
    M.svg(
      "path",
      {
        d: chord(p),
        fill: "none",
        stroke: ink.text,
        "stroke-width": (0.8 + (6 * p[2]) / most[2]).toFixed(2),
        "stroke-opacity": (0.16 + (0.5 * p[2]) / most[2]).toFixed(3),
        "stroke-linecap": "round",
      },
      svg,
    ),
  );
  M.prepDraw(paths);
  paths.forEach((p, k) =>
    M.drawOn(tl, [p], tChord + (1.5 * k) / paths.length, 0.55, 0, "out-cubic"),
  );
  const tMost = tChord + 1.55;
  const gold = M.svg(
    "path",
    {
      d: chord(most),
      fill: "none",
      stroke: ink.accent,
      "stroke-width": 9,
      "stroke-linecap": "round",
    },
    svg,
  );
  M.prepDraw([gold]);
  M.drawOn(tl, [gold], tMost, 0.6, 0, "out-cubic");

  // the faces, and a gold ring round the two the heaviest chord joins
  const faces = D.people.map((p, i) => {
    const [x, y] = at(i, R);
    const f = img({ headshot: p.id });
    f.classList.add("layer");
    style(f, {
      width: `${FACE}px`,
      height: `${FACE}px`,
      borderRadius: "50%",
      objectFit: "cover",
      outline: "2px solid var(--video-ground)",
    });
    scene.appendChild(f);
    M.set(f, { x: x - FACE / 2, y: y - FACE / 2, opacity: 0 });
    tl.fromTo(f, { opacity: 0, scale: 0.7 }, { opacity: 1, scale: 1 }, t0 + 0.05 + ((i * 5) % n) * 0.035, {
      dur: 0.4,
      ease: "out-back(1.4)",
    });
    f.style.transformOrigin = "50% 50%";
    return f;
  });
  const halos = [most[0], most[1]].map((i) => {
    const [x, y] = at(i, R);
    const h = M.el("div", { class: "layer" }, scene);
    style(h, {
      width: `${FACE + 14}px`,
      height: `${FACE + 14}px`,
      borderRadius: "50%",
      border: "5px solid var(--video-accent)",
      boxSizing: "border-box",
    });
    M.set(h, { x: x - FACE / 2 - 7, y: y - FACE / 2 - 7, opacity: 0 });
    tl.to(h, { opacity: 1 }, tMost + 0.1, { dur: 0.4 });
    return h;
  });

  // at the right: what the ring is, the pair in gold, then the citations
  const cx0 = rx + R + FACE / 2 + 110;
  const head = heading(
    scene,
    cx0,
    64,
    "Shared research outputs",
    `${n} researchers, ${D.pairs.length} pairs`,
  );
  M.appear(tl, head.box, tChord - 0.2, { dur: 0.5, y: 0 });
  const pair = M.layer(scene, cx0, 232);
  const swatch = M.el("div", { class: "layer" }, pair);
  style(swatch, { width: "72px", height: "9px", top: "20px", background: "var(--video-accent)" });
  text(pair, "", `${D.people[most[0]].name} and ${D.people[most[1]].name}`, {
    left: "96px",
    fontSize: "40px",
    lineHeight: "1.2",
    whiteSpace: "nowrap",
  });
  text(pair, "", `${most[2]} research outputs together`, {
    left: "96px",
    top: "56px",
    fontSize: "34px",
    lineHeight: "1.2",
    whiteSpace: "nowrap",
    color: "var(--video-text-2)",
  });
  M.set(pair, { opacity: 0 });
  M.appear(tl, pair, tMost, { dur: 0.5 });

  const box = text(scene, "stat", "", { width: `${W - cx0 - 60}px`, textAlign: "left" });
  const num = M.el("div", { class: "stat-num", text: "0" }, box);
  M.el("div", { class: "stat-label", text: "citations" }, box);
  M.set(box, { x: cx0, y: 470, opacity: 0 });
  M.appear(tl, box, tCited - 0.1, { dur: 0.5 });
  const land = Math.max(1.2, cue(b.land) + 0.45 - tCited);
  const e = M.ease("out-cubic");
  tl.draw((t) => {
    num.textContent = figure(D.facts.citations * e(M.clamp((t - tCited + 0.1) / land, 0, 1)));
  });
  return [svg, ...faces, ...halos, head.box, pair, box];
}

// ---------------------------------------------------------------- awards
// each grant or prize a block as tall as its value, dropped in date order
// onto the total before it, so the stair's last step tops out at the sum
export function awards({ b, t0, tl, S, A, W, H, scene, cue }) {
  const D = A.data;
  const ink = inks(S);
  const n = D.awards.length;
  const X0 = 120;
  const base = H - 128;
  const col = (W - 2 * X0) / n;
  const tall = base - 130;
  const scale = tall / D.facts.funding;
  const tDrop = cue(b.at) + 0.1;
  const tGold = cue(b.gold);
  const STEP = Math.min(0.11, (tGold - tDrop - 0.5) / n);
  const DROP = 0.38;

  const svg = M.svg("svg", { width: W, height: H, class: "layer" }, scene);
  style(svg, { overflow: "visible" });
  const axis = M.svg(
    "path",
    { d: `M ${X0} ${base + 1} H ${W - X0}`, stroke: ink.rule, "stroke-width": 2, fill: "none" },
    svg,
  );
  M.prepDraw([axis]);
  M.drawOn(tl, [axis], t0, 0.6, 0, "out-cubic");

  let sum = 0;
  const landed = [];
  const blocks = D.awards.map((a, k) => {
    const x = X0 + k * col + 4;
    const below = sum * scale;
    sum += a.value;
    // a prize of a few thousand dollars would be under a pixel: three at least, so it shows
    const h = Math.max(3, a.value * scale);
    const at = tDrop + k * STEP;
    landed.push({ at: at + DROP * 0.8, sum, k });
    // what it stands on: the total before it, as a pale column
    const under = M.el("div", { class: "layer" }, scene);
    style(under, {
      width: `${col - 8}px`,
      height: `${below}px`,
      background: "var(--hairline)",
      transformOrigin: "0 100%",
    });
    M.set(under, { x, y: base - below, opacity: 0 });
    tl.to(under, { opacity: 1 }, at + DROP * 0.6, { dur: 0.3 });
    const block = M.el("div", { class: "layer" }, scene);
    style(block, { width: `${col - 8}px`, height: `${h}px`, background: "var(--video-text)" });
    M.set(block, { x, y: base - below - h, opacity: 0 });
    tl.fromTo(block, { opacity: 0, y: "-=70" }, { opacity: 1, y: "+=70" }, at, {
      dur: DROP,
      ease: "in-quad",
    });
    return [under, block];
  });

  // the first and last award dates under the stair
  const first = text(scene, "label", dayMonth(dateOf(D, D.awards[0].day)), { fontSize: "34px" });
  M.set(first, { x: X0 + 4, y: base + 18, opacity: 0 });
  const lastDate = dayMonth(dateOf(D, D.awards[n - 1].day));
  const last = text(scene, "label", lastDate, {
    fontSize: "34px",
    width: "400px",
    textAlign: "right",
  });
  M.set(last, { x: W - X0 - 4 - 400, y: base + 18, opacity: 0 });
  tl.to(first, { opacity: 1 }, tDrop, { dur: 0.4 });
  tl.to(last, { opacity: 1 }, tDrop + (n - 1) * STEP, { dur: 0.4 });

  // the running total and the count of awards, top left
  const head = heading(scene, X0, 40, "Awarded to the School's researchers");
  M.appear(tl, head.box, t0, { dur: 0.5, y: 0 });
  const total = text(scene, "", "$0", {
    fontSize: "132px",
    fontWeight: "300",
    lineHeight: "1",
    fontVariantNumeric: "tabular-nums",
    whiteSpace: "nowrap",
  });
  M.set(total, { x: X0 - 6, y: 96, opacity: 0 });
  const count = text(scene, "", "", {
    fontSize: "40px",
    lineHeight: "1.2",
    whiteSpace: "nowrap",
    fontVariantNumeric: "tabular-nums",
  });
  M.set(count, { x: X0, y: 244, opacity: 0 });
  M.appear(tl, [total, count], tDrop - 0.2, { dur: 0.5 });
  tl.fromTo(total, { color: ink.text }, { color: ink.accent }, tGold, { dur: 0.5 });
  tl.draw((t) => {
    // the total climbs as each block lands, running up over the drop
    let shown = 0;
    let k = 0;
    for (const l of landed) {
      const prev = l.sum - D.awards[l.k].value;
      const p = M.clamp((t - (l.at - DROP * 0.8)) / DROP, 0, 1);
      if (p <= 0) break;
      shown = prev + D.awards[l.k].value * p;
      if (p >= 0.8) k = l.k + 1;
    }
    total.textContent = `$${Math.round(shown).toLocaleString("en-AU")}`;
    count.textContent = `${k} grants and prizes`;
  });
  return [svg, ...blocks.flat(), first, last, head.box, total, count];
}
