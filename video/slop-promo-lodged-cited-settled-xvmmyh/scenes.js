// The School of Settled Matters' research record as a registry would keep it:
// every output a numbered matter on a ruled register page, and a rubber stamp
// that marks each one SETTLED. The weight of an impression is the matter's
// citations (paler uncited, full at ten), and a matter cited ten times or
// more carries a gold seal.
//
//   register     week one's matters, stamped row by row and then folio by
//                folio, to the ruling-off of Volume I, with the week by day
//   shelf        the same page shut into Volume I, and the weekly volumes on a
//                shelf, each as thick as its week's count
//   seals        the spec's low rows and the most cited matters, in order of
//                citation, struck harder each time
//   signatories  the three researchers, a tally of the matters each signs, and
//                the matters each pair signs together
//   envelopes    the three awards under seal, with their sum
//   lastrow      the last folio, its last row stamped, and the book shut
//
// data.json is written by make-data.py beside this file, whose docstring says
// what each count is; the School's own figures in it are facts.json's. Every
// number on screen comes from it: the spec holds only cue words and the
// matter numbers of the seals' low rows.

import * as M from "./kit/motion/motion.js";
import * as C from "./kit/motion/canvas.js";
import { text, figure } from "./kit/beats.js";

export async function load() {
  return await fetch("data.json").then((r) => r.json());
}

const style = (el, s) => Object.assign(el.style, s);
const px = (n) => `${n}px`;
// a plain absolutely placed element: its styles are set per frame by a draw,
// so it never takes a tween (the engine's tweens own an element's transform)
const div = (parent, s = {}, txt) => {
  const d = M.el("div", txt == null ? {} : { text: txt }, parent);
  style(d, { position: "absolute", left: "0px", top: "0px", ...s });
  return d;
};
const svgEl = (tag, attrs, css, parent) => {
  const e = M.svg(tag, attrs, parent);
  style(e, css);
  return e;
};
const token = (S, k) => getComputedStyle(S.root).getPropertyValue(k).trim();
const INK = "var(--video-text)";
const INK2 = "var(--video-text-2)";
const GOLD = "var(--video-accent)";
const BRONZE = "var(--video-accent-2)";
const GROUND = "var(--video-ground)";
const MUTED = "var(--muted)";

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
const dateOf = (D, day) => {
  const [y, m, d] = D.start.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + day));
};
const iso = (s) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
};
const shortDate = (date) => `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()].slice(0, 3)}`;
const longDate = (date) => `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]}`;
const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"];
// how many of a sorted list of times have passed at t
const passed = (times, t) => {
  let lo = 0;
  let hi = times.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (times[mid] <= t) lo = mid + 1;
    else hi = mid;
  }
  return lo;
};

// ------------------------------------------------------------------ the stamp
// A rubber stamp in side view. Its origin is the middle of the pad's lower
// edge, the point that strikes.
function makeStamp(parent) {
  const outer = M.layer(parent, 0, 0);
  M.set(outer, { opacity: 0 });
  const inner = div(outer, { width: "0px", height: "0px", transformOrigin: "0 0", opacity: "0" });
  const s = M.svg("svg", { viewBox: "0 0 200 190", width: 200, height: 190 }, inner);
  style(s, { position: "absolute", left: "-100px", top: "-186px", overflow: "visible" });
  svgEl("ellipse", { cx: 100, cy: 30, rx: 36, ry: 28 }, { fill: INK }, s);
  svgEl(
    "path",
    { d: "M82 48 C82 92 66 100 58 130 L142 130 C134 100 118 92 118 48 Z" },
    { fill: INK },
    s,
  );
  svgEl("rect", { x: 16, y: 128, width: 168, height: 38, rx: 6 }, { fill: INK }, s);
  svgEl("rect", { x: 10, y: 168, width: 180, height: 18, rx: 3 }, { fill: GOLD }, s);
  return { outer, inner };
}

// Where the stamp is at t, given its strikes [{ t, x, y, lift }] in time
// order: it flies in from `from`, hops from strike to strike (the hop as high
// as the gap allows, so a fast run hammers), and leaves for `to`.
function stampPose(t, strikes, { from, to, tin = 0.55, tout = 0.6, lmax = 110 }) {
  const first = strikes[0];
  const last = strikes.at(-1);
  if (t < first.t - tin || t > last.t + tout) return null;
  let x;
  let y;
  let lift;
  let o = 1;
  let since = 1;
  if (t < first.t) {
    const u = (t - (first.t - tin)) / tin;
    const e = M.ease("out-cubic")(u);
    x = M.lerp(from.x, first.x, e);
    y = M.lerp(from.y, first.y, e);
    lift = (first.lift ?? lmax) * (1 - u ** 3);
    o = M.clamp(u / 0.3, 0, 1);
  } else if (t >= last.t) {
    const u = (t - last.t) / tout;
    const e = M.ease("in-cubic")(u);
    x = M.lerp(last.x, to.x, e);
    y = M.lerp(last.y, to.y, e);
    lift = lmax * M.ease("out-cubic")(Math.min(1, u * 2.5));
    o = M.clamp((1 - u) / 0.4, 0, 1);
    since = t - last.t;
  } else {
    let lo = 0;
    let hi = strikes.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (strikes[mid].t <= t) lo = mid;
      else hi = mid;
    }
    const a = strikes[lo];
    const b = strikes[hi];
    const d = b.t - a.t;
    // up quickly, across, and down hard: a long gap is spent held over the next mark
    const up = Math.min(d / 2, 0.25);
    const down = Math.min(d / 2, 0.2);
    const e = M.ease("in-out-cubic")(M.clamp((t - a.t) / Math.max(d - down, 0.001), 0, 1));
    x = M.lerp(a.x, b.x, e);
    y = M.lerp(a.y, b.y, e);
    const rise = 1 - (1 - M.clamp((t - a.t) / up, 0, 1)) ** 2;
    const fall = 1 - M.clamp((t - (b.t - down)) / down, 0, 1) ** 2;
    lift = Math.min(b.lift ?? lmax, d * 300) * Math.min(rise, fall);
    since = t - a.t;
  }
  const sy = since < 0.07 ? 0.88 + (0.12 * since) / 0.07 : 1;
  return { x, y: y - lift, s: 1 + lift / 700, sy, o, r: -5 * Math.min(1, lift / lmax) };
}

function applyStamp(stamp, pose) {
  if (!pose) {
    stamp.inner.style.opacity = "0";
    return;
  }
  stamp.inner.style.opacity = pose.o.toFixed(3);
  stamp.inner.style.transform =
    `translate(${pose.x.toFixed(2)}px, ${pose.y.toFixed(2)}px) rotate(${pose.r.toFixed(2)}deg) ` +
    `scale(${pose.s.toFixed(4)}, ${(pose.s * pose.sy).toFixed(4)})`;
}

// a seal: a gold rosette of `r`, drawn about (0, 0) of an svg of side 2r
function sealSvg(parent, r) {
  const s = M.svg("svg", { viewBox: `${-r} ${-r} ${2 * r} ${2 * r}`, width: 2 * r, height: 2 * r });
  parent.appendChild(s);
  const pts = [];
  const n = 14;
  for (let i = 0; i < 2 * n; i++) {
    const a = (Math.PI * i) / n;
    const q = i % 2 ? r * 0.86 : r * 0.99;
    pts.push(`${(q * Math.cos(a)).toFixed(2)},${(q * Math.sin(a)).toFixed(2)}`);
  }
  svgEl("polygon", { points: pts.join(" ") }, { fill: GOLD }, s);
  svgEl(
    "circle",
    { cx: 0, cy: 0, r: r * 0.58 },
    { fill: "none", stroke: GROUND, strokeWidth: px(Math.max(2, r * 0.07)) },
    s,
  );
  return s;
}

// ------------------------------------------------------------------- the page
// A ruled register page: number, date lodged, matter, form, citations, and
// the column the stamp lands in. The caller fills and marks the rows.
const COL = { no: 0, lodged: 112, matter: 268, form: 870, cited: 1030, status: 1160 };
const HEAD = 132;
const IMP = { w: 172, h: 46 };
function makePage(parent, { x, y, rows = 10, rowH = 64, font = 32, right = "" }) {
  const w = 1380;
  const h = HEAD + rows * rowH + 14;
  const box = M.layer(parent, x, y);
  M.set(box, { opacity: 0 });
  const sheet = div(box, {
    width: px(w),
    height: px(h),
    background: GROUND,
    border: `3px solid ${INK}`,
    boxSizing: "border-box",
  });
  const content = M.layer(box, 0, 0);
  const kicker = text(content, "kicker", "Register of matters", {
    left: "28px",
    top: "22px",
    fontSize: "30px",
  });
  const folio = div(
    content,
    {
      left: px(w - 28 - 700),
      top: "20px",
      width: "700px",
      textAlign: "right",
      fontSize: "32px",
      color: INK2,
      whiteSpace: "nowrap",
      fontVariantNumeric: "tabular-nums",
    },
    right,
  );
  const head = { fontSize: "30px", fontWeight: "600", letterSpacing: "0.06em", color: MUTED };
  const heads = [
    ["No.", COL.no, 84, "right"],
    ["Lodged", COL.lodged],
    ["Matter", COL.matter],
    ["Form", COL.form],
    ["Cited", COL.cited, 110, "right"],
    ["Status", COL.status],
  ];
  for (const [label, left, width, align] of heads)
    div(
      content,
      {
        ...head,
        left: px(left),
        top: "78px",
        textTransform: "uppercase",
        whiteSpace: "nowrap",
        ...(width ? { width: px(width), textAlign: align } : {}),
      },
      label,
    );
  div(content, { left: "0px", top: px(HEAD - 6), width: px(w), height: "3px", background: INK });
  div(content, {
    left: "97px",
    top: px(HEAD - 6),
    width: "2px",
    height: px(h - HEAD + 6),
    background: "var(--hairline)",
  });
  const body = div(content, { top: px(HEAD), width: px(w), height: px(rows * rowH) });
  const cell = {
    top: "0px",
    lineHeight: px(rowH),
    fontSize: px(font),
    whiteSpace: "nowrap",
    fontVariantNumeric: "tabular-nums",
  };
  const list = Array.from({ length: rows }, (_, j) => {
    const row = div(body, { top: px(j * rowH), width: px(w), height: px(rowH) });
    div(row, {
      left: "3px",
      top: px(rowH - 1),
      width: px(w - 6),
      height: "1px",
      background: "var(--hairline)",
    });
    const ink = div(row, { width: px(w), height: px(rowH) });
    const no = div(ink, {
      ...cell,
      left: px(COL.no),
      width: "84px",
      textAlign: "right",
      color: MUTED,
    });
    const lodged = div(ink, { ...cell, left: px(COL.lodged) });
    const matter = div(ink, {
      ...cell,
      left: px(COL.matter),
      width: px(COL.form - COL.matter - 22),
      overflow: "hidden",
      textOverflow: "ellipsis",
    });
    // a long title is cut with an ellipsis, as a register's column would cut it
    matter.setAttribute("data-layout-allow-overlap", "");
    const form = div(ink, { ...cell, left: px(COL.form), color: INK2 });
    const cited = div(ink, { ...cell, left: px(COL.cited), width: "66px", textAlign: "right" });
    const imp = div(
      row,
      {
        left: px(COL.status),
        top: px((rowH - IMP.h) / 2),
        width: px(IMP.w),
        height: px(IMP.h),
        boxSizing: "border-box",
        borderStyle: "solid",
        borderColor: GOLD,
        borderRadius: "7px",
        color: GOLD,
        fontSize: "30px",
        fontWeight: "700",
        letterSpacing: "0.1em",
        textAlign: "center",
        whiteSpace: "nowrap",
        opacity: "0",
      },
      "SETTLED",
    );
    const sealBox = div(row, {
      left: px(COL.status + IMP.w - 12),
      top: px((rowH - 56) / 2),
      width: "56px",
      height: "56px",
      transformOrigin: "28px 28px",
      opacity: "0",
    });
    style(sealSvg(sealBox, 28), { position: "absolute", left: "0px", top: "0px" });
    let shown = -1;
    let marked = -2;
    return {
      row,
      ink,
      cited,
      // the matter in this row: `m` a data.json matter, `n` its number; null clears the row
      fill(D, m, n) {
        if (shown === (m ? n : 0)) return;
        shown = m ? n : 0;
        no.textContent = m ? String(n) : "";
        lodged.textContent = m ? shortDate(dateOf(D, m[0])) : "";
        matter.textContent = m ? m[1] : "";
        form.textContent = m ? m[2] : "";
        cited.textContent = m ? String(m[3]) : "";
        const r = (M.hash(n) - 0.5) * 7;
        imp.style.transform = `translateX(${((M.hash(n + 500) - 0.5) * 10).toFixed(1)}px) rotate(${r.toFixed(2)}deg)`;
      },
      // the impression at `cites` citations (null: not yet stamped), `since`
      // seconds after its strike
      mark(cites, since = 1) {
        const key = cites == null ? -1 : since < 0.25 ? -3 : cites;
        if (key === marked && key !== -3) return;
        marked = key;
        if (cites == null) {
          imp.style.opacity = "0";
          sealBox.style.opacity = "0";
          return;
        }
        const wgt = Math.min(cites, 10) / 10;
        imp.style.opacity = (0.5 + 0.5 * wgt).toFixed(3);
        imp.style.borderWidth = px(2 + 2.5 * wgt);
        imp.style.lineHeight = px(IMP.h - 2 * (2 + 2.5 * wgt));
        sealBox.style.opacity = cites >= 10 ? "1" : "0";
        const pop = since < 0.25 ? 1 + 0.7 * (1 - since / 0.25) ** 2 : 1;
        sealBox.style.transform = `scale(${pop.toFixed(3)})`;
      },
    };
  });
  return {
    box,
    sheet,
    content,
    body,
    kicker,
    folio,
    rows: list,
    w,
    h,
    rowH,
    // the point a strike on row j lands at, in the parent's coordinates
    strike: (j) => ({
      x: x + COL.status + IMP.w / 2,
      y: y + HEAD + j * rowH + (rowH + IMP.h) / 2,
    }),
  };
}

// a gold double rule across the page under row j, as a ledger is ruled off
function ruleOff(page, j, label) {
  const g = M.layer(page.content, 0, HEAD + j * page.rowH);
  div(g, { left: "3px", top: "-2px", width: px(page.w - 6), height: "4px", background: GOLD });
  div(g, { left: "3px", top: "7px", width: px(page.w - 6), height: "2px", background: GOLD });
  M.set(g, { scaleX: 0, transformOrigin: "0 0" });
  const note = text(page.content, "", label, {
    left: px(COL.matter),
    top: px(HEAD + j * page.rowH + 9),
    lineHeight: px(page.rowH),
    fontSize: "32px",
    fontWeight: "500",
    color: BRONZE,
    whiteSpace: "nowrap",
  });
  M.set(note, { opacity: 0 });
  return { rule: g, note };
}

// the running count beside a page: a kicker, a large number, a line under it
function makePanel(parent, x, y, kicker) {
  const box = M.layer(parent, x, y);
  M.set(box, { opacity: 0 });
  const k = text(box, "kicker", kicker, { fontSize: "30px" });
  const num = div(
    box,
    {
      top: "40px",
      fontSize: "150px",
      fontWeight: "300",
      lineHeight: "1.1",
      whiteSpace: "nowrap",
      fontVariantNumeric: "tabular-nums",
      transformOrigin: "0 0",
      color: INK,
    },
    "0",
  );
  const sub = text(box, "", "", {
    top: "212px",
    fontSize: "36px",
    lineHeight: "1.25",
    color: INK2,
    whiteSpace: "nowrap",
  });
  return { box, kicker: k, num, sub, x, y };
}

// ------------------------------------------------------------- the register
// Week one, stamped: four rows one at a time, then faster, then folio by
// folio, landing on the week's last matter as the line says its number. The
// page and the count stay up for `shelf`, which shuts them into Volume I.
let carried = null;
const PER = 10;

export function register({ b, t0, tl, A, W, H, scene, cue }) {
  const D = A.data;
  const N = D.weeks[0].count;
  const PX = 60;
  const PY = 22;
  const page = makePage(scene, { x: PX, y: PY, rows: PER });
  const panel = makePanel(scene, 1490, 56, "Matters settled");
  const stamp = makeStamp(scene);

  // under the count, the week by day: each day's matters as a bar that fills
  // as the stamp settles them, the day it has reached in gold
  const dayOf = D.matters.slice(0, N).map((m) => m[0]);
  const ndays = dayOf.at(-1) + 1;
  const dayFirst = Array.from({ length: ndays }, (_, d) => dayOf.indexOf(d));
  const dayCount = Array.from({ length: ndays }, (_, d) => dayOf.filter((x) => x === d).length);
  const most = Math.max(...dayCount);
  const DY = 360;
  const DROW = Math.min(66, Math.floor((H - 40 - DY) / ndays));
  const BARX = 112;
  const BARW = W - 60 - panel.x - BARX - 96;
  const days = M.layer(scene, panel.x, DY);
  M.set(days, { opacity: 0 });
  const dayRows = dayCount.map((_, d) => {
    const y = d * DROW;
    const cellS = { top: px(y), lineHeight: px(DROW), fontSize: "32px", whiteSpace: "nowrap" };
    const date = div(days, { ...cellS, color: INK2 }, shortDate(dateOf(D, d)));
    const bar = div(days, {
      left: px(BARX),
      top: px(y + (DROW - 24) / 2),
      width: "0px",
      height: "24px",
      background: INK,
    });
    const num = div(days, {
      ...cellS,
      left: px(BARX + BARW + 10),
      width: "86px",
      textAlign: "right",
      fontVariantNumeric: "tabular-nums",
    });
    return { date, bar, num };
  });

  const tIn = t0 + 0.15;
  M.appear(tl, [page.box, panel.box, days], tIn, { dur: 0.5, stagger: 0.12 });
  const tWrite = tIn + 0.2;

  // the strikes: four in step with the first sentence, then gaps that shrink
  // to a riffle and open again, scaled so the last lands on its word
  const tFirst = cue(b.first);
  const tRun = cue(b.run);
  const tLand = cue(b.land) + 0.28;
  const slow = 4;
  const gaps = [];
  for (let k = slow; k < N; k++) {
    const p = Math.floor(k / PER);
    const j = k % PER;
    const pages = Math.floor((N - 1) / PER);
    let g;
    if (p === 0) g = [0.22, 0.17, 0.13, 0.1, 0.08, 0.06][k - slow];
    else if (p === 1) g = j ? 0.04 : 0.1;
    else if (p === 2) g = j ? 0.025 : 0.06;
    else if (p === pages) g = j ? [0.05, 0.06, 0.08, 0.1, 0.14, 0.18, 0.2, 0.2, 0.2][j - 1] : 0.08;
    else if (p === pages - 1) g = j ? 0.02 : 0.05;
    else g = j ? 0.008 : 0.03;
    gaps.push(g);
  }
  const scale = (tLand - tRun) / gaps.reduce((a, g) => a + g, 0);
  const times = [];
  for (let k = 0; k < slow; k++) times.push(tFirst + ((tRun - tFirst) * k) / (slow - 1));
  for (const g of gaps) times.push(times.at(-1) + g * scale);
  const gapOf = (k) => (k ? times[k] - times[k - 1] : 1);
  // a folio turns a little after its last row is struck
  const flips = [];
  for (let p = 1; p * PER < N; p++) flips.push(times[p * PER - 1] + 0.55 * gapOf(p * PER));
  // at speed the stamp stops travelling the column and hammers at its middle
  const mid = page.strike((PER - 1) / 2);
  const strikes = times.map((t, k) => {
    const at = page.strike(k % PER);
    const a = M.clamp((Math.min(gapOf(k), gapOf(Math.min(k + 1, N - 1))) - 0.012) / 0.06, 0, 1);
    return { t, x: at.x, y: M.lerp(mid.y, at.y, a) };
  });
  const from = { x: strikes[0].x + 60, y: H + 240 };
  const to = from;
  tl.set(stamp.outer, { opacity: 1 }, times[0] - 0.7);

  const off = ruleOff(page, N % PER || PER, `Week ending ${longDate(iso(D.weeks[0].to))}`);
  tl.to(off.rule, { scaleX: 1 }, tLand + 0.45, { dur: 0.5, ease: "out-cubic" });
  tl.to(off.note, { opacity: 1 }, tLand + 0.8, { dur: 0.4 });

  tl.draw((t) => {
    if (t < tIn - 0.2) return;
    const n = passed(times, t);
    const p = passed(flips, t);
    page.folio.textContent = `Volume I, folio ${p + 1}`;
    page.rows.forEach((row, j) => {
      const k = p * PER + j;
      row.fill(D, k < N ? D.matters[k] : null, k + 1);
      row.mark(k < n ? D.matters[k][3] : null, k < n ? t - times[k] : 1);
      // the first folio is written in row by row; the rest arrive written
      row.ink.style.opacity = p ? "1" : C.phase(t, tWrite + j * 0.06, 0.25).toFixed(3);
    });
    // a folio turning: the rows dip out and in, for as long as the turn has
    const last = p ? flips[p - 1] : -9;
    const turn = Math.min(0.14, p ? (p < flips.length ? flips[p] - last : 1) * 0.5 : 0);
    page.body.style.opacity =
      turn > 0.03 && t - last < turn ? (0.25 + (0.75 * (t - last)) / turn).toFixed(3) : "1";
    panel.num.textContent = String(n);
    panel.sub.textContent = `to ${longDate(dateOf(D, D.matters[Math.max(n, 1) - 1][0]))}`;
    const today = n ? dayOf[n - 1] : -1;
    dayRows.forEach((r, d) => {
      const k = M.clamp(n - dayFirst[d], 0, dayCount[d]);
      const lit = d === today && n < N;
      r.bar.style.width = px(((BARW * k) / most).toFixed(1));
      r.bar.style.background = lit ? GOLD : INK;
      r.num.textContent = k ? String(k) : "";
      r.num.style.color = lit ? GOLD : INK;
      r.date.style.color = d <= today ? INK : MUTED;
    });
    const pose = stampPose(t, strikes, { from, to });
    // the riffle: a stepped shake in place of a hop too small to see
    if (pose && n > 0 && n < N && gapOf(n) < 0.03)
      pose.y += (M.hash(Math.floor(t * 25)) - 0.5) * 14 - 8;
    applyStamp(stamp, pose);
  });

  carried = { page, panel, days, N, PX, PY, tLand };
  return [stamp.outer];
}

// ------------------------------------------------------------------ the shelf
// The register bound by week: the page shuts into the spine of Volume I, its
// count goes up above it, and the later volumes arrive along the shelf, each
// as thick as its week's count. Beside the shelf the total runs from the
// first week's count to the whole register's.
export function shelf({ b, t0, tl, T, A, scene, cue }) {
  const D = A.data;
  const { page, panel, days, N, PX, PY, tLand } = carried;
  const K = 1.9;
  const GAP = 14;
  const VH = 500;
  const BASE = 706;
  const TOP = BASE - VH;
  let x = 150;
  const vols = D.weeks.map((w, i) => {
    const v = {
      i,
      x,
      w: Math.round(w.count * K),
      count: w.count,
      from: iso(w.from),
      to: iso(w.to),
    };
    x += v.w + GAP;
    return v;
  });
  const end = x - GAP;
  const els = [page.box, panel.box, days];

  // the page clears, and its sheet becomes the first spine
  const tm = t0 - 0.75;
  tl.to([page.content, panel.kicker, panel.sub, days], { opacity: 0 }, tm, { dur: 0.25 });
  const v0 = vols[0];
  const io = M.ease("in-out-cubic");
  const numS = 60 / 150;
  // the count's own size at its large setting, measured once
  panel.num.textContent = String(N);
  const numW = panel.num.offsetWidth;
  const numH = panel.num.offsetHeight;
  panel.num.textContent = "0";
  const numTo = {
    x: v0.x + v0.w / 2 - (numW * numS) / 2 - panel.x,
    y: TOP - 20 - numH * numS - panel.y - 40,
  };
  tl.draw((t) => {
    const p = io(M.clamp((t - (tm + 0.2)) / 0.7, 0, 1));
    style(page.sheet, {
      transform: `translate(${M.lerp(0, v0.x - PX, p).toFixed(2)}px, ${M.lerp(0, TOP - PY, p).toFixed(2)}px)`,
      width: px(M.lerp(page.w, v0.w, p).toFixed(2)),
      height: px(M.lerp(page.h, VH, p).toFixed(2)),
    });
    panel.num.style.transform = `translate(${(numTo.x * p).toFixed(2)}px, ${(numTo.y * p).toFixed(2)}px) scale(${M.lerp(1, numS, p).toFixed(4)})`;
    // gold while it is the landed count, ink once it is one count of five
    panel.num.style.color = t >= tLand && t < tm + 0.5 ? GOLD : INK;
  });

  // the shelf board, with room on it for the volumes to come
  const board = M.layer(scene, 110, BASE);
  div(board, { width: px(end + 150 - 110), height: "6px", background: INK });
  M.set(board, { scaleX: 0, transformOrigin: "0 0" });
  tl.to(board, { scaleX: 1 }, tm + 0.5, { dur: 0.7, ease: "out-cubic" });
  els.push(board);

  // each spine: gold bands, its numeral where there is room, and its count above
  // a volume past the spec's cue words follows the one before it
  const arrive = [tm + 0.6, ...b.arrive.map((a) => cue(a))];
  for (let i = arrive.length; i < vols.length; i++) arrive.push(arrive[i - 1] + 0.3);
  // a volume too thin for its count and week to sit under it: the trailing ones
  const thin = vols.filter((v, i) => i && v.w < 100 && vols.slice(i).every((u) => u.w < 100));
  vols.forEach((v, i) => {
    const g = M.layer(scene, v.x, TOP);
    M.set(g, { opacity: 0 });
    if (i)
      div(g, {
        width: px(v.w),
        height: px(VH),
        background: GROUND,
        border: `3px solid ${INK}`,
        boxSizing: "border-box",
      });
    for (const top of [40, 64, VH - 76, VH - 52])
      div(g, {
        left: "3px",
        top: px(top),
        width: px(v.w - 6),
        height: top === 40 || top === VH - 52 ? "12px" : "4px",
        background: GOLD,
      });
    if (v.w > 100)
      div(
        g,
        {
          top: "150px",
          width: px(v.w),
          textAlign: "center",
          fontSize: "110px",
          fontWeight: "300",
          lineHeight: "1",
          color: INK,
        },
        ROMAN[i],
      );
    if (v.w > 240)
      div(
        g,
        {
          left: "20px",
          top: "290px",
          width: px(v.w - 40),
          textAlign: "center",
          fontSize: "30px",
          fontWeight: "600",
          letterSpacing: "0.08em",
          lineHeight: "1.3",
          textTransform: "uppercase",
          color: BRONZE,
        },
        "Register of matters",
      );
    if (i) {
      // thin volumes stand closer than their counts can: those go a tier up,
      // stepped apart, each on a leader from its volume
      const k = thin.indexOf(v);
      const nudge = k < 0 ? 0 : (k - (thin.length - 1) / 2) * 64;
      if (k >= 0) {
        const lead = M.svg("svg", { viewBox: "-100 -100 200 100", width: 200, height: 100 }, g);
        style(lead, { position: "absolute", left: px(v.w / 2 - 100), top: "-100px" });
        svgEl(
          "path",
          { d: `M0 -10 L0 -36 L${nudge} -62 L${nudge} -84` },
          { fill: "none", stroke: INK, strokeWidth: "2.5px" },
          lead,
        );
      }
      text(g, "", String(v.count), {
        left: px(v.w / 2 - 150 + nudge),
        top: k < 0 ? "-86px" : "-158px",
        width: "300px",
        textAlign: "center",
        fontSize: "60px",
        fontWeight: "300",
        lineHeight: "1.1",
        fontVariantNumeric: "tabular-nums",
      });
      tl.fromTo(g, { opacity: 0, x: v.x + 70 }, { opacity: 1, x: v.x }, arrive[i], {
        dur: 0.45,
        ease: "out-cubic",
      });
    } else tl.to(g, { opacity: 1 }, arrive[0], { dur: 0.4 });
    els.push(g);
  });

  // under the shelf: the weeks, the thin ones named together off a leader
  const range = (a, z) =>
    a.getUTCMonth() === z.getUTCMonth()
      ? `${a.getUTCDate()} to ${shortDate(z)}`
      : `${shortDate(a)} to ${shortDate(z)}`;
  const label = (left, kicker, sub, at, align) => {
    const g = M.layer(scene, left, BASE + 26);
    const s = { width: "600px", textAlign: align, whiteSpace: "nowrap" };
    text(g, "kicker", kicker, { ...s, fontSize: "30px" });
    text(g, "", sub, { ...s, top: "44px", fontSize: "32px", color: INK2 });
    M.set(g, { opacity: 0 });
    tl.to(g, { opacity: 1 }, at + 0.15, { dur: 0.4 });
    els.push(g);
  };
  vols
    .filter((v) => !thin.includes(v))
    .forEach((v) =>
      label(v.x + v.w / 2 - 300, `Week ${v.i + 1}`, range(v.from, v.to), arrive[v.i], "center"),
    );
  if (thin.length) {
    const a = thin[0];
    const z = thin.at(-1);
    const mid = (a.x + z.x + z.w) / 2;
    const lead = M.layer(scene, mid, BASE + 14);
    div(lead, { left: "-1.5px", width: "3px", height: "33px", background: INK });
    div(lead, { top: "30px", width: "24px", height: "3px", background: INK });
    M.set(lead, { opacity: 0 });
    tl.to(lead, { opacity: 1 }, arrive[z.i] + 0.15, { dur: 0.4 });
    els.push(lead);
    label(
      mid + 36,
      thin.length > 1 ? `Weeks ${a.i + 1} and ${z.i + 1}` : `Week ${a.i + 1}`,
      range(a.from, z.to),
      arrive[z.i],
      "left",
    );
  }

  // the heading, and the total running up as the volumes land
  const heading = text(scene, "kicker", "Register of matters, bound by week", {
    left: "150px",
    top: "34px",
    fontSize: "30px",
  });
  M.set(heading, { opacity: 0 });
  tl.to(heading, { opacity: 1 }, tm + 0.7, { dur: 0.4 });
  const totalBox = M.layer(scene, 1250, 236);
  text(totalBox, "kicker", "In the register", { fontSize: "30px" });
  const total = div(
    totalBox,
    {
      top: "34px",
      fontSize: "230px",
      fontWeight: "300",
      lineHeight: "1.1",
      fontVariantNumeric: "tabular-nums",
      whiteSpace: "nowrap",
    },
    String(N),
  );
  text(totalBox, "", `matters lodged since ${longDate(iso(D.start))}`, {
    top: "296px",
    fontSize: "38px",
    color: INK2,
    whiteSpace: "nowrap",
  });
  M.set(totalBox, { opacity: 0 });
  M.appear(tl, totalBox, arrive[1] - 0.3, { dur: 0.4 });
  // gold on the last word of the count as said, unless the spec names one
  const tGold = b.land ? cue(b.land) : T.line(b.line).words.at(-1).start;
  const oc = M.ease("out-cubic");
  tl.draw((t) => {
    let v = vols[0].count;
    for (let i = 1; i < vols.length; i++)
      v += vols[i].count * oc(M.clamp((t - arrive[i]) / 0.4, 0, 1));
    total.textContent = String(Math.round(v));
    total.style.color = t >= tGold ? GOLD : INK;
  });
  els.push(heading, totalBox);
  return els;
}

// ------------------------------------------------------------------ the seals
// Seven matters in order of citation. The stamp strikes each in turn, harder
// the more it is cited: a higher lift, a jolt through the page, a darker
// impression, and a seal at ten citations or more.
export function seals({ b, t0, tl, A, H, scene, cue }) {
  const D = A.data;
  const PX = 60;
  const PY = 22;
  // the spec's low rows (matter numbers, which never change) under the most
  // cited matters as the ledger stands, all in order of citation
  const all = D.matters.map((m, i) => ({ n: i + 1, m }));
  const byCites = (a, z) => a.m[3] - z.m[3] || a.n - z.n;
  const ranked = [...all].sort((a, z) => z.m[3] - a.m[3] || a.n - z.n);
  const picks = ranked.slice(0, b.top);
  for (const n of b.low) if (!picks.some((p) => p.n === n)) picks.push(all[n - 1]);
  for (const p of ranked) if (picks.length < b.strikes.length && !picks.includes(p)) picks.push(p);
  picks.sort(byCites);
  const cmax = Math.max(1, picks.at(-1).m[3]);
  const page = makePage(scene, {
    x: PX,
    y: PY,
    rows: picks.length,
    rowH: 92,
    right: "Extract, in order of citation",
  });
  page.rows.forEach((row, j) => {
    row.fill(D, picks[j].m, picks[j].n);
    // this page is read down its citations column
    style(row.cited, { color: GOLD, fontWeight: "600" });
  });
  const panel = makePanel(scene, 1490, 56, "Citations");
  const stamp = makeStamp(scene);
  M.appear(tl, [page.box, panel.box], t0 + 0.05, { dur: 0.5, stagger: 0.12 });

  // the count of citations, landing as the line finishes saying it
  const c0 = cue(b.count);
  const c1 = cue(b.land) + 0.3;
  const oc = M.ease("out-cubic");

  const strikes = b.strikes.map((at, j) => {
    const c = picks[j].m[3];
    return { t: cue(at), ...page.strike(j), lift: 44 + (114 * c) / cmax, c };
  });
  tl.set(stamp.outer, { opacity: 1 }, strikes[0].t - 0.8);
  const from = { x: strikes[0].x + 120, y: H + 240 };

  // ten times or more: the seal, and how many matters carry one
  const ten = M.layer(scene, 1490, 430);
  const icon = div(ten, { top: "10px", width: "84px", height: "84px" });
  sealSvg(icon, 42);
  div(
    ten,
    {
      left: "108px",
      top: "-6px",
      fontSize: "104px",
      fontWeight: "300",
      lineHeight: "1.1",
      color: GOLD,
      fontVariantNumeric: "tabular-nums",
    },
    String(D.facts.i10Index),
  );
  text(ten, "", "matters cited ten times or more", {
    top: "128px",
    width: "360px",
    fontSize: "36px",
    lineHeight: "1.25",
    color: INK2,
  });
  M.set(ten, { opacity: 0 });
  const firstSeal = strikes.find((s) => s.c >= 10) ?? strikes.at(-1);
  M.appear(tl, ten, firstSeal.t + 0.15, { dur: 0.5 });

  tl.draw((t) => {
    if (t < t0 - 0.2) return;
    panel.num.textContent = figure(D.facts.citations * oc(M.clamp((t - c0) / (c1 - c0), 0, 1)));
    panel.num.style.color = GOLD;
    panel.sub.textContent = "of the School's work";
    let jolt = 0;
    page.rows.forEach((row, j) => {
      const s = strikes[j];
      const since = t - s.t;
      row.mark(since >= 0 ? s.c : null, since >= 0 ? since : 1);
      row.ink.style.opacity = C.phase(t, t0 + 0.35 + j * 0.12, 0.3).toFixed(3);
      if (since >= 0 && since < 0.2) jolt = (2 + (9.5 * s.c) / cmax) * (1 - since / 0.2) ** 2;
    });
    page.body.style.transform = `translateY(${jolt.toFixed(2)}px)`;
    applyStamp(stamp, stampPose(t, strikes, { from, to: from, lmax: 160, tout: 0.7 }));
  });
  return [page.box, panel.box, stamp.outer, ten];
}

// ------------------------------------------------------------ the signatories
// The School's three researchers, each over a tally of the matters they sign:
// one mark a matter, those signed alone first, those that carry a second
// signature after them and in gold. Between each pair, the matters both sign.
export function signatories({ b, t0, t1, tl, S, A, W, H, scene, cue, img }) {
  const D = A.data;
  const order = b.faces.map((f) => D.people.findIndex((p) => p.id === f.headshot));
  const cxs = [W / 2 - 590, W / 2, W / 2 + 590];
  const FACE = 200;
  const FY = 122;
  const els = [];
  const tSigned = cue(b.signed);
  const tSecond = cue(b.second);
  const tMost = cue(b.most);
  const ink = token(S, "--video-text");
  const gold = token(S, "--video-accent");

  order.forEach((pi, c) => {
    const who = D.people[pi];
    const card = M.layer(scene, cxs[c] - 280, 0);
    const face = img({ headshot: who.id });
    face.classList.add("headshot");
    style(face, {
      position: "absolute",
      left: px(280 - FACE / 2),
      top: px(FY),
      width: px(FACE),
      height: px(FACE),
    });
    card.appendChild(face);
    text(card, "", who.name, {
      top: px(FY + FACE + 16),
      width: "560px",
      textAlign: "center",
      fontSize: "38px",
      fontWeight: "500",
      lineHeight: "1.2",
    });
    text(card, "", who.title, {
      left: "40px",
      top: px(FY + FACE + 66),
      width: "480px",
      textAlign: "center",
      fontSize: "30px",
      lineHeight: "1.25",
      color: INK2,
      textWrap: "balance",
    });
    M.set(card, { opacity: 0 });
    M.appear(tl, card, t0 + 0.05 + c * 0.12, { dur: 0.5 });

    // the count and the tally
    const tally = M.layer(scene, cxs[c] - 280, 480);
    const line = div(tally, {
      width: "560px",
      display: "flex",
      justifyContent: "center",
      alignItems: "baseline",
      gap: "16px",
      whiteSpace: "nowrap",
    });
    style(line, { position: "absolute" });
    const num = M.el("div", { text: "0" }, line);
    style(num, {
      fontSize: "84px",
      fontWeight: "300",
      lineHeight: "1.1",
      fontVariantNumeric: "tabular-nums",
    });
    const lab = M.el("div", { text: "matters signed" }, line);
    style(lab, { fontSize: "32px", color: INK2 });
    M.set(tally, { opacity: 0 });
    tl.to(tally, { opacity: 1 }, tSigned - 0.15, { dur: 0.3 });

    const mine = D.matters.filter((m) => m[4].includes(pi));
    const alone = mine.filter((m) => m[5] === 1).length;
    const n = mine.length;
    const COLS = 28;
    const PITCH = 14;
    // rows close up if the tally grows past the room above the captions
    const most = Math.max(...D.people.map((p) => p.signed));
    const ROW = Math.min(30, Math.floor((H - 480 - 112 - 16) / Math.ceil(most / COLS)));
    const cw = COLS * PITCH;
    const ch = Math.ceil(n / COLS) * ROW;
    const oc = M.ease("out-cubic");
    C.canvas(
      tl,
      tally,
      (ctx, t) => {
        // blank outside the beat: the renderer let a hidden canvas's marks show
        if (t < t0 - 0.5 || t > t1 + 0.5) return;
        const shown = Math.round(n * oc(M.clamp((t - tSigned - c * 0.1) / 1.0, 0, 1)));
        const gilt = alone + (n - alone) * M.clamp((t - tMost) / 0.7, 0, 1);
        for (let k = 0; k < shown; k++) {
          ctx.fillStyle = k >= alone && k < gilt ? gold : ink;
          ctx.fillRect((k % COLS) * PITCH, Math.floor(k / COLS) * ROW, 6, ROW - 8);
        }
        num.textContent = String(shown);
      },
      { x: 280 - cw / 2 + 4, y: 112, w: cw, h: ch },
    );
    els.push(card, tally);
  });

  // who signs with whom: a line between neighbours, a bracket over the top for the outer pair
  const pair = (i, j) => {
    const a = Math.min(order[i], order[j]);
    const z = Math.max(order[i], order[j]);
    return D.pairs.find((p) => p[0] === a && p[1] === z)?.[2] ?? 0;
  };
  const g = M.svg("svg", { viewBox: `0 0 ${W} 500`, width: W, height: 500 });
  style(g, { position: "absolute", left: "0px", top: "0px", overflow: "visible" });
  const links = M.layer(scene, 0, 0);
  links.appendChild(g);
  const stroke = { fill: "none", stroke: GOLD, strokeWidth: "4px", strokeLinecap: "round" };
  const mid = FY + FACE / 2;
  const paths = [
    svgEl(
      "path",
      { d: `M${cxs[0] + FACE / 2 + 14} ${mid} L${cxs[1] - FACE / 2 - 14} ${mid}` },
      stroke,
      g,
    ),
    svgEl(
      "path",
      { d: `M${cxs[1] + FACE / 2 + 14} ${mid} L${cxs[2] - FACE / 2 - 14} ${mid}` },
      stroke,
      g,
    ),
    svgEl(
      "path",
      {
        d: `M${cxs[0]} ${FY - 12} L${cxs[0]} 84 Q${cxs[0]} 62 ${cxs[0] + 22} 62 L${cxs[2] - 22} 62 Q${cxs[2]} 62 ${cxs[2]} 84 L${cxs[2]} ${FY - 12}`,
      },
      stroke,
      g,
    ),
  ];
  M.prepDraw(paths);
  M.drawOn(tl, paths, tSecond - 0.1, 0.6, 0.12);
  const tag = (cxl, top, n, at, plate) => {
    const box = M.layer(scene, cxl - 220, top);
    const row = div(box, {
      width: "440px",
      display: "flex",
      justifyContent: "center",
    });
    const inner = M.el("div", {}, row);
    style(inner, {
      display: "flex",
      alignItems: "baseline",
      gap: "14px",
      whiteSpace: "nowrap",
      padding: "0 22px",
      background: plate ? GROUND : "transparent",
    });
    const nn = M.el("div", { text: String(n) }, inner);
    style(nn, { fontSize: "56px", fontWeight: "400", color: GOLD, lineHeight: "1.1" });
    const ll = M.el("div", { text: "signed together" }, inner);
    style(ll, { fontSize: "30px", color: INK2 });
    M.set(box, { opacity: 0 });
    M.appear(tl, box, at, { dur: 0.4, y: 10 });
    els.push(box);
  };
  tag((cxs[0] + cxs[1]) / 2, mid - 78, pair(0, 1), tSecond + 0.2);
  tag((cxs[1] + cxs[2]) / 2, mid - 78, pair(1, 2), tSecond + 0.32);
  tag(cxs[1], 30, pair(0, 2), tSecond + 0.44, true);
  els.push(links);
  return els;
}

// --------------------------------------------------------------- the envelopes
// The School's awards as sealed envelopes in date order. The stamp sets a seal
// on each, its amount comes up under the seal, and the sum runs up below.
export function envelopes({ b, t0, tl, A, W, scene, cue }) {
  const D = A.data;
  const GAPX = 80;
  const EW = Math.min(500, Math.floor((W - 120 - (D.awards.length - 1) * GAPX) / D.awards.length));
  const EH = 300;
  const X0 = (W - (D.awards.length * EW + (D.awards.length - 1) * GAPX)) / 2;
  const Y0 = 130;
  const els = [];
  const stamp = makeStamp(scene);
  const strikes = [];
  D.awards.forEach((a, i) => {
    const x = X0 + i * (EW + GAPX);
    const env = M.layer(scene, x, Y0);
    const s = M.svg("svg", { viewBox: `0 0 ${EW} ${EH}`, width: EW, height: EH }, env);
    style(s, { position: "absolute", left: "0px", top: "0px", overflow: "visible" });
    const line = { fill: GROUND, stroke: INK, strokeWidth: "3px", strokeLinejoin: "round" };
    svgEl("rect", { x: 1.5, y: 1.5, width: EW - 3, height: EH - 3, rx: 4 }, line, s);
    svgEl("path", { d: `M1.5 1.5 L${EW / 2} 150 L${EW - 1.5} 1.5` }, { ...line, fill: "none" }, s);
    const seal = M.layer(env, EW / 2 - 46, 150 - 46);
    sealSvg(seal, 46);
    M.set(seal, { opacity: 0, transformOrigin: "46px 46px" });
    const amount = text(env, "", figure(a.value, { prefix: "$" }), {
      top: "206px",
      width: px(EW),
      textAlign: "center",
      fontSize: "66px",
      fontWeight: "300",
      lineHeight: "1.1",
      fontVariantNumeric: "tabular-nums",
    });
    M.set(amount, { opacity: 0 });
    const under = M.layer(env, 0, EH + 22);
    text(under, "kicker", `${a.kind}, ${longDate(iso(a.date))}`, {
      width: px(EW),
      textAlign: "center",
      fontSize: "30px",
    });
    text(under, "", a.scheme, {
      top: "46px",
      width: px(EW),
      textAlign: "center",
      fontSize: "34px",
      lineHeight: "1.25",
      textWrap: "balance",
    });
    M.set(env, { opacity: 0 });
    M.appear(tl, env, t0 + 0.05 + i * 0.1, { dur: 0.45 });
    // an award past the spec's cue words is sealed just after the one before
    const t = i < b.strikes.length ? cue(b.strikes[i]) : strikes[i - 1].t + 0.35;
    strikes.push({ t, x: x + EW / 2, y: Y0 + 150 + 30, lift: 70, value: a.value });
    tl.fromTo(seal, { opacity: 0, scale: 1.6 }, { opacity: 1, scale: 1 }, t, {
      dur: 0.22,
      ease: "out-cubic",
    });
    M.appear(tl, amount, t + 0.1, { dur: 0.35, y: 12 });
    els.push(env);
  });
  tl.set(stamp.outer, { opacity: 1 }, strikes[0].t - 0.8);
  const from = { x: W + 120, y: 420 };
  tl.draw((t) => applyStamp(stamp, stampPose(t, strikes, { from, to: from, lmax: 130 })));

  // the sum
  const sum = M.layer(scene, 0, 606);
  const num = div(
    sum,
    {
      width: px(W),
      textAlign: "center",
      fontSize: "150px",
      fontWeight: "300",
      lineHeight: "1.1",
      fontVariantNumeric: "tabular-nums",
      whiteSpace: "nowrap",
    },
    "$0",
  );
  text(sum, "", "in grants and prizes to the School's researchers", {
    top: "176px",
    width: px(W),
    textAlign: "center",
    fontSize: "38px",
    color: INK2,
  });
  M.set(sum, { opacity: 0 });
  // it stands at nothing until the first seal, takes each amount as its
  // envelope is sealed, and turns gold when the line says what it comes to
  M.appear(tl, sum, t0 + 0.3, { dur: 0.4 });
  const tGold = cue(b.land);
  const oc = M.ease("out-cubic");
  tl.draw((t) => {
    const v = strikes.reduce((a, s) => a + s.value * oc(M.clamp((t - s.t) / 0.5, 0, 1)), 0);
    num.textContent = figure(v, { prefix: "$" });
    num.style.color = t >= tGold ? GOLD : INK;
  });
  els.push(sum, stamp.outer);
  return els;
}

// ---------------------------------------------------------------- the last row
// The last folio as it stands: the newest matters, all but the last stamped.
// The stamp settles the last one, the page is ruled off, and the cover shuts
// over it. The speaker's card sits under the count.
export function lastrow({ b, t0, tl, T, A, H, scene, cue, img }) {
  const D = A.data;
  const N = D.matters.length;
  const last = D.weeks.at(-1);
  const PX = 60;
  const PY = 22;
  // the last volume's folios: ten rows as in the register, or as many as fit
  // above the captions, split evenly when its week holds more than that
  // (a row kept free under the last for the ruling-off)
  const room = H - 2 * PY - HEAD - 14;
  const fit = Math.floor(room / 52) - 1;
  const folios = Math.ceil(last.count / fit);
  const per = last.count <= PER ? PER : Math.ceil(last.count / folios);
  const onPage = last.count - (folios - 1) * per;
  const first = N - onPage;
  const rows = per + (onPage === per ? 1 : 0);
  const rowH = Math.min(64, Math.floor(room / rows));
  const page = makePage(scene, {
    x: PX,
    y: PY,
    rows,
    rowH,
    font: rowH < 60 ? 30 : 32,
    right: `Volume ${ROMAN[D.weeks.length - 1]}, folio ${folios}`,
  });
  page.rows.forEach((row, j) => {
    const k = first + j;
    row.fill(D, k < N ? D.matters[k] : null, k + 1);
  });
  const panel = makePanel(scene, 1490, 56, "Matters settled");
  const stamp = makeStamp(scene);
  M.appear(tl, [page.box, panel.box], t0 + 0.05, { dur: 0.5, stagger: 0.12 });

  // who is speaking
  const who = A.people[b.speaker.headshot] ?? { name: "", title: "" };
  const card = M.layer(scene, 1490, 330);
  const face = img(b.speaker);
  face.classList.add("headshot");
  style(face, { position: "absolute", left: "0px", top: "0px", width: "230px", height: "230px" });
  card.appendChild(face);
  text(card, "", who.name, {
    top: "248px",
    fontSize: "38px",
    fontWeight: "500",
    lineHeight: "1.2",
    whiteSpace: "nowrap",
  });
  text(card, "", who.title, {
    top: "300px",
    width: "370px",
    fontSize: "30px",
    lineHeight: "1.25",
    color: INK2,
  });
  M.set(card, { opacity: 0 });
  M.appear(tl, card, T.start(b.line) - 0.1, { dur: 0.5 });

  const tStrike = cue(b.strike);
  const j = N - 1 - first;
  // the folio's earlier rows are stamped in step with the first sentence, the last on its word
  const tA = T.start(b.line) + 0.45;
  const tB = cue(b.until);
  const strikes = [];
  for (let r = 0; r < j; r++)
    strikes.push({ t: tA + ((tB - tA) * r) / Math.max(1, j - 1), ...page.strike(r), lift: 80 });
  strikes.push({ t: tStrike, ...page.strike(j), lift: 150 });
  const times = strikes.map((s) => s.t);
  tl.set(stamp.outer, { opacity: 1 }, t0);
  const from = { x: strikes[0].x + 120, y: H + 240 };
  const off = ruleOff(page, j + 1, `Settled to ${longDate(iso(D.end))}`);
  tl.to(off.rule, { scaleX: 1 }, tStrike + 0.45, { dur: 0.5, ease: "out-cubic" });
  tl.to(off.note, { opacity: 1 }, tStrike + 0.8, { dur: 0.4 });

  // the cover: it swings shut about the spine, the page's left edge
  const cover = M.layer(page.box, 0, 0);
  cover.setAttribute("data-layout-allow-overlap", "");
  page.content.setAttribute("data-layout-allow-occlusion", "");
  div(cover, { width: px(page.w), height: px(page.h), background: INK });
  for (const inset of [22, 34])
    div(cover, {
      left: px(inset),
      top: px(inset),
      width: px(page.w - 2 * inset),
      height: px(page.h - 2 * inset),
      border: `${inset === 22 ? 4 : 2}px solid ${GOLD}`,
      boxSizing: "border-box",
    });
  div(
    cover,
    {
      top: px(page.h / 2 - 150),
      width: px(page.w),
      textAlign: "center",
      fontSize: "110px",
      fontWeight: "300",
      lineHeight: "1.15",
      color: GOLD,
    },
    "Register of Matters",
  );
  div(cover, {
    left: px(page.w / 2 - 110),
    top: px(page.h / 2 + 6),
    width: "220px",
    height: "4px",
    background: GOLD,
  });
  div(
    cover,
    {
      top: px(page.h / 2 + 40),
      width: px(page.w),
      textAlign: "center",
      fontSize: "44px",
      fontWeight: "400",
      letterSpacing: "0.04em",
      color: GOLD,
    },
    "School of Settled Matters",
  );
  const tShut = cue(b.shut, T.end(b.line));
  // hidden as well as folded until it shuts: a zero-width cover left a strip
  // of ink at the page's edge in the renderer's frames
  M.set(cover, { scaleX: 0, opacity: 0, transformOrigin: "0 0" });
  tl.set(cover, { opacity: 1 }, tShut);
  tl.to(cover, { scaleX: 1 }, tShut, { dur: 0.7, ease: "in-out-cubic" });

  tl.draw((t) => {
    if (t < t0 - 0.2) return;
    page.rows.forEach((row, r) => {
      const k = first + r;
      const done = k < N && t >= times[r];
      row.mark(done ? D.matters[k][3] : null, done ? t - times[r] : 1);
    });
    const jolt = t >= tStrike && t - tStrike < 0.2 ? 6 * (1 - (t - tStrike) / 0.2) ** 2 : 0;
    page.body.style.transform = `translateY(${jolt.toFixed(2)}px)`;
    panel.num.textContent = String(first + passed(times, t));
    panel.num.style.color = t >= tStrike ? GOLD : INK;
    panel.sub.textContent = `of ${N} lodged`;
    applyStamp(stamp, stampPose(t, strikes, { from, to: from, lmax: 150, tout: 0.7 }));
  });
  return [page.box, panel.box, card, stamp.outer];
}
