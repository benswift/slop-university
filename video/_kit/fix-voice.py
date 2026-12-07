#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.12"
# dependencies = ["numpy", "pyloudnorm", "scipy", "soundfile", "typer"]
# ///
"""Level-match and clean a templated video's assets/voice.wav, so that
_kit/review.py's `levels` and `tails` checks pass.

    _kit/fix-voice.py <id>              # after every `video.sh voice`: match each segment
                                   # to the narrator's median, zero bad tails
    fix-voice.py <id> --from-mix   # after `video.sh mix`: fold the residual offsets
                                   # measured on assets/mix.wav into the gains, redo

Then run `video.sh mix <id>` (again). The pristine take is kept as
assets/voice.orig.wav and the gains in assets/voice.gains.json; a fresh
`voice` run (a voice.wav this script did not write) resets both.
"""

import hashlib
import json
from pathlib import Path
from typing import Annotated

import numpy as np
import pyloudnorm
import soundfile
import typer
from scipy.signal import butter, sosfilt

VIDEO = Path(__file__).resolve().parent.parent
DEAD_AIR_DB = 30.0


def sha(p: Path) -> str:
    return hashlib.sha256(p.read_bytes()).hexdigest()


def frame_db(x: np.ndarray, rate: int) -> np.ndarray:
    hop = rate // 100
    f = x[: len(x) // hop * hop].reshape(-1, hop)
    return 20 * np.log10(np.sqrt(np.mean(f**2, axis=1)) + 1e-9)


def centroid(x: np.ndarray, rate: int) -> float:
    if len(x) < 64:
        return 0.0
    mag = np.abs(np.fft.rfft(x * np.hanning(len(x))))
    freqs = np.fft.rfftfreq(len(x), 1 / rate)
    return float((mag * freqs).sum() / (mag.sum() + 1e-12))


def segments(timing: dict) -> list[dict]:
    return [
        {
            **s,
            "speaker": line.get("speaker"),
            "line": n,
            "words": [
                w
                for w in line["words"]
                if s["start"] - 1e-6 <= w["start"] <= s["end"] + 1e-6
            ],
        }
        for n, line in enumerate(timing["lines"])
        for s in line["segments"]
    ]


def loudness(x: np.ndarray, rate: int, segs: list[dict]) -> list[float]:
    meter = pyloudnorm.Meter(rate, block_size=0.2)
    out = []
    for s in segs:
        a, b = int(s["start"] * rate), int(s["end"] * rate)
        out.append(
            float(meter.integrated_loudness(x[a:b]))
            if b - a >= int(0.25 * rate)
            else float("nan")
        )
    return out


def reference(levels: list[float], segs: list[dict]) -> float:
    narrator = [v for s, v in zip(segs, levels) if not s["speaker"] and np.isfinite(v)]
    return float(
        np.median(narrator if narrator else [v for v in levels if np.isfinite(v)])
    )


def tail_cut(seg: np.ndarray, high: np.ndarray, rate: int, s: dict) -> int | None:
    """The sample (within the segment) from which the take should be silence:
    trailing dead air, a blip after a gap in the last word, or rumble."""
    if len(seg) < rate // 2:
        return None
    hop = rate // 100
    db = frame_db(seg, rate)
    loud = float(np.percentile(db, 95))
    zero = db < -120
    quiet = (db < loud - DEAD_AIR_DB) & ~zero
    cut = None
    end = len(db) - 1
    while end > 0 and (zero[end] or (not quiet[end] and len(db) - 1 - end < 5)):
        end -= 1
    run = 0
    while end - run >= 0 and quiet[end - run]:
        run += 1
    if run >= 20:  # 0.2 s of dead air (review warns at 0.3)
        cut = (end - run + 1) * hop
    last_word = max((w["start"] for w in s["words"]), default=s["start"])
    k0 = max(0, int((last_word - s["start"]) * 100))
    q = (db < loud - DEAD_AIR_DB) | zero
    n = 12
    for k in range(k0, len(db) - n):
        if q[k : k + n].all():
            after = db[k + n :]
            hz = centroid(seg[(k + n) * hop :], rate)
            sound = int((after > loud - 20).sum())
            if 3 <= sound <= 30 and hz < 4000:
                cut = min(cut, k * hop) if cut is not None else k * hop
            break
    hdb = frame_db(high, rate)
    hq = (hdb < float(np.percentile(hdb, 95)) - DEAD_AIR_DB) | zero
    hrun = 0
    while hrun < len(hq) and hq[len(hq) - 1 - hrun]:
        hrun += 1
    if hrun and int((~quiet[len(db) - hrun :] & ~zero[len(db) - hrun :]).sum()) >= 40:
        c = (len(db) - hrun) * hop
        cut = min(cut, c) if cut is not None else c
    return cut


def main(
    vid: str, from_mix: Annotated[bool, typer.Option("--from-mix")] = False
) -> None:
    proj = VIDEO / vid
    assets = proj / "assets"
    voice, orig, state_f = (
        assets / "voice.wav",
        assets / "voice.orig.wav",
        assets / "voice.gains.json",
    )
    timing = json.loads((proj / "timing.json").read_text())
    segs = segments(timing)
    state = json.loads(state_f.read_text()) if state_f.is_file() else {}
    if state.get("written") != sha(voice) or not orig.is_file():
        orig.write_bytes(voice.read_bytes())  # a fresh take
        state = {}
    x, rate = soundfile.read(orig, dtype="float32", always_2d=True)
    x = x.mean(axis=1)
    gains = state.get("gains")
    if gains is None or len(gains) != len(segs):
        levels = loudness(x, rate, segs)
        ref = reference(levels, segs)
        gains = [
            float(np.clip(ref - v, -30, 36)) if np.isfinite(v) else 0.0 for v in levels
        ]
        gains = [g if abs(g) > 0.7 else 0.0 for g in gains]
    elif from_mix:
        m, mrate = soundfile.read(assets / "mix.wav", dtype="float32", always_2d=True)
        levels = loudness(m.mean(axis=1), mrate, segs)
        ref = reference(levels, segs)
        for i, v in enumerate(levels):
            if np.isfinite(v) and abs(v - ref) > 0.8:
                gains[i] += float(np.clip(1.3 * (ref - v), -12, 12))
    # piecewise-constant gain, changing at the middle of each gap over 30 ms
    env = np.ones(len(x), dtype=np.float32)
    edges = (
        [0]
        + [
            int((segs[i]["end"] + segs[i + 1]["start"]) / 2 * rate)
            for i in range(len(segs) - 1)
        ]
        + [len(x)]
    )
    for i, g in enumerate(gains):
        env[edges[i] : edges[i + 1]] = 10 ** (g / 20)
    ramp = int(0.03 * rate)
    kernel = np.ones(ramp, dtype=np.float32) / ramp
    env = np.convolve(env, kernel, mode="same")
    env[:ramp], env[-ramp:] = 10 ** (gains[0] / 20), 10 ** (gains[-1] / 20)
    y = x * env
    high = sosfilt(butter(4, 120, "highpass", fs=rate, output="sos"), x)
    cuts = 0
    for i, s in enumerate(segs):
        a, b = int(s["start"] * rate), min(len(x), int(s["end"] * rate))
        c = tail_cut(x[a:b], high[a:b], rate, s)
        if c is not None:
            fade = min(int(0.02 * rate), b - a - c)
            y[a + c : a + c + fade] *= np.linspace(1, 0, fade, dtype=np.float32)
            stop = edges[i + 1] if i + 1 < len(segs) else b
            y[a + c + fade : max(b, min(stop, b + int(0.3 * rate)))] = 0.0
            cuts += 1
            print(
                f"  line {s['line']}: silenced the tail from {s['start'] + c / rate:.2f} s ({(b - a - c) / rate:.2f} s)"
            )
    peak = float(np.abs(y).max())
    soundfile.write(voice, y, rate, subtype="FLOAT")
    state_f.write_text(json.dumps({"written": sha(voice), "gains": gains}, indent=1))
    for s, g in zip(segs, gains):
        if g:
            print(
                f"  line {s['line']} ({s['speaker'] or 'narrator'}): {g:+.1f} dB  {s['caption'][:50]!r}"
            )
    print(
        f"{vid}: {sum(1 for g in gains if g)} of {len(segs)} segments regained, {cuts} tails silenced, peak {20 * np.log10(peak + 1e-9):.1f} dBFS"
    )


if __name__ == "__main__":
    typer.run(main)
