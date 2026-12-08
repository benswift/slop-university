// The drift this video follows: a seeded run of the paper's own model
// (slop-paper-scheduled-review-of-1ai8hj, Simulations: K = b = sigma = 1, so the
// natural period is 1), with no DOM in it, so the seeds can be searched in node.
//
// The mismatch x is a driftless Brownian motion in steps of DT natural
// periods, reset to zero at a recalibration. Under the next-review rule a
// review held every s recalibrates when |x| > 1 / sqrt(s) (the paper's
// Equation 5 with K = b = 1). The strip is four stretches at the paper's
// cadences s = 1.00, 0.50, 0.20 and 0.06; each gap between recalibrations is
// drawn from its own seed, chosen so that the gap is the mean one the paper's
// Table 1 implies (1 / share: 3, 7 and 31 reviews) and, in the last stretch,
// the 290 the paper states. The fixed-horizon pass reruns the last stretch
// on the same increments with the threshold X* = 6^(1/4) at every review
// (Proposition 3), as the paper's simulations use common random numbers.

export const DT = 0.01;
export const XSTAR = 6 ** 0.25; // 1.565: the continuous-monitoring band

// mulberry32, as astromotion's canvas.js has it
export function rng(seed = 1) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let z = a;
    z = Math.imul(z ^ (z >>> 15), z | 1);
    z ^= z + Math.imul(z ^ (z >>> 7), z | 61);
    return ((z ^ (z >>> 14)) >>> 0) / 4294967296;
  };
}

// the increments of one gap: n reviews at interval s, from a seed
export function increments(seed, s, n) {
  const r = rng(seed);
  const per = Math.round(s / DT);
  const out = new Float32Array(per * n);
  const sd = Math.sqrt(DT);
  for (let i = 0; i < out.length; i += 2) {
    const u = Math.max(r(), 1e-12);
    const v = r();
    const m = Math.sqrt(-2 * Math.log(u)) * sd;
    out[i] = m * Math.cos(2 * Math.PI * v);
    if (i + 1 < out.length) out[i + 1] = m * Math.sin(2 * Math.PI * v);
  }
  return out;
}

// the review at which a gap's walk first lies beyond the threshold (1-based),
// or 0 if it never does; with the walk itself
export function firstAction(dw, s, thr = 1 / Math.sqrt(s)) {
  const per = Math.round(s / DT);
  const x = new Float32Array(dw.length + 1);
  let at = 0;
  for (let i = 0; i < dw.length; i++) {
    x[i + 1] = x[i] + dw[i];
    if (!at && (i + 1) % per === 0 && Math.abs(x[i + 1]) > thr) at = (i + 1) / per;
  }
  return { at, x };
}

// the four stretches and their gaps: [review interval, reviews to the
// recalibration, seed]
export const STRETCHES = [
  { s: 1.0, gaps: [[3, 53], [3, 218]] },
  { s: 0.5, gaps: [[7, 9], [7, 190]] },
  { s: 0.2, gaps: [[31, 314]] },
  { s: 0.06, gaps: [[290, 80016]] },
];

export function build(stretches = STRETCHES) {
  const dws = [];
  const out = { stretches: [], reviews: [], recals: [] };
  let steps = 0;
  for (const st of stretches) {
    const per = Math.round(st.s / DT);
    const thr = 1 / Math.sqrt(st.s);
    const k0 = steps;
    let count = 0;
    for (const [n, seed] of st.gaps) {
      const dw = increments(seed, st.s, n);
      dws.push(dw);
      for (let j = 1; j <= n; j++) {
        const k = steps + j * per;
        out.reviews.push({ k, u: k * DT, n: j, recal: j === n, s: st.s });
        count++;
      }
      steps += dw.length;
      out.recals.push({ k: steps, u: steps * DT });
    }
    out.stretches.push({ s: st.s, thr, k0, k1: steps, u0: k0 * DT, u1: steps * DT, reviews: count });
  }
  // the walk: x[k] is the mismatch after step k; at a recalibration step the
  // value before the reset is kept in `peak`, and x holds the reset
  const dw = new Float32Array(steps);
  let o = 0;
  for (const d of dws) {
    dw.set(d, o);
    o += d.length;
  }
  const x = new Float32Array(steps + 1);
  const peak = new Map();
  const resets = new Set(out.recals.map((r) => r.k));
  for (let k = 1; k <= steps; k++) {
    const v = x[k - 1] + dw[k - 1];
    if (resets.has(k)) {
      peak.set(k, v);
      x[k] = 0;
    } else x[k] = v;
  }
  Object.assign(out, { steps, U: steps * DT, dw, x, peak });

  // the fixed-horizon pass over the last stretch, on the same increments
  const last = out.stretches.at(-1);
  const per = Math.round(last.s / DT);
  const n = last.k1 - last.k0;
  const y = new Float32Array(n + 1);
  const alt = { k0: last.k0, x: y, peak: new Map(), reviews: [], recals: [] };
  let since = 0;
  for (let i = 1; i <= n; i++) {
    let v = y[i - 1] + dw[last.k0 + i - 1];
    if (i % per === 0) {
      since++;
      const act = Math.abs(v) > XSTAR;
      alt.reviews.push({ k: last.k0 + i, u: (last.k0 + i) * DT, n: since, recal: act, s: last.s });
      if (act) {
        alt.peak.set(last.k0 + i, v);
        alt.recals.push({ k: last.k0 + i, u: (last.k0 + i) * DT });
        v = 0;
        since = 0;
      }
    }
    y[i] = v;
  }
  out.alt = alt;
  return out;
}
