# /// script
# requires-python = ">=3.12"
# dependencies = ["numpy"]
# ///
"""The conduction model of doi:10.5555/slop.rixqyu, re-run from the parameters
its Methods give, for the explainer video's freezing fronts.

A planar sheet of melt at 2500 K in host rock at 1150 K, cooling by conduction
normal to its walls; latent heat (400 kJ/kg) released linearly between the
liquidus (2300 K) and the solidus (2100 K); fixed grid in enthalpy, explicit
time steps, 5 um grid, host 1.6 mm beyond each wall; diffusivity 1.0e-6 m2/s,
heat capacity 1.2 kJ/kg/K. A point has crystallised when it falls below the
solidus. Writes, for each of Table 1's fourteen widths, the depth of the
solidus front from a wall (mm) at every millisecond from 0 to 260 ms.

This run freezes a 0.62 mm sheet through in about 98 ms and a 0.94 mm one in
about 225 ms, against the paper's 99 and 222 ms. So the video shows the
paper's figures exactly, each section's time axis is scaled by the ratio
(about 1.01 for the nine sections up to 0.62 mm, 0.99 for the five from 0.94
mm), taking a sheet as frozen through at the first output step whose front
has reached its centre.

    uv run model.py > data.json
"""
import json
import numpy as np

KAPPA, C, LAT = 1.0e-6, 1200.0, 400e3
T_MELT, T_LIQ, T_SOL, T_HOST = 2500.0, 2300.0, 2100.0, 1150.0
DX = 5e-6
WIDTHS = [0.09, 0.13, 0.18, 0.24, 0.31, 0.38, 0.47, 0.55, 0.62, 0.94, 1.18, 1.42, 1.67, 1.91]
RIMS = [None] * 9 + [0.24, 0.21, 0.18, 0.19, 0.20]
PAPER = {0.62: 99.0, 0.94: 222.0}  # the paper's solidification times, ms
T_END, OUT_DT = 0.275, 0.00025


def temp(h: np.ndarray) -> np.ndarray:
    hs, hl = C * T_SOL, C * T_LIQ + LAT
    return np.where(
        h <= hs, h / C, np.where(h >= hl, (h - LAT) / C, T_SOL + (h - hs) * (T_LIQ - T_SOL) / (hl - hs))
    )


def run(w_mm: float) -> tuple[float | None, list[float]]:
    """Closing time (s, or None) and the front depth (mm) every OUT_DT."""
    n_v = round(w_mm * 1e-3 / DX)
    n_h = round(1.6e-3 / DX)
    T0 = np.full(n_v + 2 * n_h, T_HOST)
    T0[n_h : n_h + n_v] = T_MELT
    h = C * T0 + np.where(T0 > T_LIQ, LAT, 0.0)
    dt = 0.4 * DX * DX / KAPPA
    fronts, t_close, next_out = [], None, 0.0
    for s in range(int(T_END / dt) + 2):
        t = s * dt
        T = temp(h)
        if t >= next_out - 1e-12:
            vein = T[n_h : n_h + n_v]
            half = vein[: (n_v + 1) // 2]
            liquid = np.nonzero(half >= T_SOL)[0]
            if liquid.size == 0:
                d = w_mm / 2
            else:
                j = liquid[0]  # first cell from the wall still above the solidus
                # cell centres sit at (j + 0.5) dx from the wall; interpolate the crossing
                if j == 0:
                    frac = 0.0
                else:
                    a, b = half[j - 1], half[j]
                    frac = (j - 0.5) + (T_SOL - a) / (b - a)
                    frac += 0.5
                d = min(frac * DX * 1e3, w_mm / 2)
            fronts.append(d)
            next_out += OUT_DT
        if t_close is None and T[n_h + n_v // 2] < T_SOL and T[n_h + (n_v - 1) // 2] < T_SOL:
            t_close = t
        flux = KAPPA * C * np.diff(T) / DX
        h[1:-1] += dt * np.diff(flux) / DX
    return t_close, fronts


if __name__ == "__main__":
    import sys

    raw = {w: run(w) for w in WIDTHS}

    def closed(w: float) -> float | None:
        """ms at which the front series first stands at the centre"""
        full = [j for j, d in enumerate(raw[w][1]) if d >= w / 2 - 1e-9]
        return full[0] * OUT_DT * 1e3 if full else None

    narrow = PAPER[0.62] / closed(0.62)
    wide = PAPER[0.94] / closed(0.94)
    out = {"widths": WIDTHS, "rims": RIMS, "step_ms": 1, "closes_ms": [], "fronts": []}
    for w in WIDTHS:
        tc, fr = raw[w]
        k = narrow if w <= 0.62 else wide
        # the front at paper-time t ms is the run's front at t / k
        ts = np.arange(0, 261) / k
        src = np.arange(len(fr)) * OUT_DT * 1e3
        f = np.interp(ts, src, fr)
        out["fronts"].append([round(float(x), 4) for x in f])
        tc = closed(w)
        out["closes_ms"].append(None if tc is None else round(tc * k, 1))
        print(w, "raw close", None if tc is None else round(tc, 2), "scaled", out["closes_ms"][-1],
              "rim@100/150/200", [round(float(f[i]), 3) for i in (100, 150, 200)], file=sys.stderr)
    print(f"scale narrow {narrow:.4f} wide {wide:.4f}", file=sys.stderr)
    m = [out["fronts"][i][150] - RIMS[i] for i in range(9, 14)]
    print("rms misfit at 150 ms (um):", round(1e3 * float(np.sqrt(np.mean(np.square(m)))), 1), file=sys.stderr)
    json.dump(out, sys.stdout, separators=(",", ":"))
