#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.12"
# dependencies = ["numpy", "pyyaml"]
# ///
"""The University's citation graph as data.json, for scenes.js to draw.

    ./data.py        # from this directory; writes data.json beside it

Nodes are every output in website/src/content/outputs/, in publication order
(`publishedAt`); an edge is one entry of a citing output's `cites:` that
resolves to an output, counted once per citing output, as
website/src/lib/citations.ts counts them. The layout is a seeded
Fruchterman-Reingold simulation run here to rest, never in the render; each
frame only looks up where a node is and when it arrived. The totals are
checked against website/dist/facts.json, so the picture and the numbers the
film says are the same record.
"""

import json
from datetime import datetime
from pathlib import Path

import numpy as np
import yaml

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
OUTPUTS = ROOT / "website" / "src" / "content" / "outputs"
FACTS = ROOT / "website" / "dist" / "facts.json"
SEED = 7
ITERATIONS = 200
REPULSION = 0.05


def load() -> list[dict]:
    outs = []
    for f in sorted(OUTPUTS.glob("*.yml")):
        d = yaml.safe_load(f.read_text())
        published = d["publishedAt"]
        if isinstance(published, str):
            published = datetime.fromisoformat(published)
        outs.append(
            {
                "id": f.stem,
                "title": d["title"],
                "doi": d["doi"],
                "at": published.timestamp(),
                "cites": sorted(set(d.get("cites") or [])),
            }
        )
    return sorted(outs, key=lambda o: (o["at"], o["id"]))


def h_index(counts: list[int]) -> int:
    s = sorted(counts, reverse=True)
    h = 0
    while h < len(s) and s[h] >= h + 1:
        h += 1
    return h


def layout(n: int, edges: np.ndarray, rng: np.random.Generator) -> np.ndarray:
    """ForceAtlas2's forces (repulsion weighted by degree, linear attraction
    along each citation, gravity weighted by degree), cooled linearly from a
    seeded start. The unlinked outputs are then set down beside a random
    linked one, so none floats off the edge of the picture."""
    src, dst = edges[:, 0], edges[:, 1]
    deg = np.bincount(edges.ravel(), minlength=n).astype(np.float32)
    mass = deg + 1
    pos = rng.normal(size=(n, 2)).astype(np.float32) * 10
    for it in range(ITERATIONS):
        disp = np.zeros_like(pos)
        for a in range(0, n, 1000):
            d = pos[a : a + 1000, None, :] - pos[None, :, :]
            f = REPULSION * mass[a : a + 1000, None] * mass[None, :] / ((d**2).sum(-1) + 0.01)
            disp[a : a + 1000] += (d * f[..., None]).sum(1)
        delta = pos[src] - pos[dst]
        np.add.at(disp, src, -delta)
        np.add.at(disp, dst, delta)
        r = np.sqrt((pos**2).sum(-1, keepdims=True)) + 1e-6
        disp -= mass[:, None] * pos / r
        length = np.sqrt((disp**2).sum(-1, keepdims=True)) + 1e-9
        step = 2.0 * (1 - it / ITERATIONS) + 0.05
        pos += disp / length * np.minimum(length / mass[:, None], step)
    linked = np.flatnonzero(deg > 0)
    for i in np.flatnonzero(deg == 0):
        pos[i] = pos[rng.choice(linked)] + rng.normal(size=2) * 3
    return pos.astype(np.float64)


def main() -> None:
    outs = load()
    index = {o["doi"]: i for i, o in enumerate(outs)}
    edges = np.array(
        [(i, index[c]) for i, o in enumerate(outs) for c in o["cites"] if c in index],
        dtype=np.int64,
    )
    n = len(outs)
    counts = np.bincount(edges[:, 1], minlength=n)

    facts = json.loads(FACTS.read_text())["university"]
    assert n == facts["outputs"], (n, facts["outputs"])
    assert int(counts.sum()) == facts["citations"], (counts.sum(), facts["citations"])
    assert h_index(counts.tolist()) == facts["hIndex"]
    assert int((counts >= 10).sum()) == facts["i10Index"]
    for t in facts["topCited"]:
        i = next(j for j, o in enumerate(outs) if o["id"] == t["id"])
        assert counts[i] == t["citations"], t
    # an edge always points back in time: the citing output is the later one
    assert (edges[:, 0] > edges[:, 1]).all()

    pos = layout(n, edges, np.random.default_rng(SEED))
    # time runs left to right: the first outputs sit at the left
    arrive = np.array([o["at"] for o in outs])
    if np.corrcoef(pos[:, 0], arrive)[0, 1] < 0:
        pos[:, 0] *= -1
    # one scale for both axes, the 0.5--99.5th percentile box to [-1, 1] on its
    # longer side; the stragglers are pulled in to just past it
    lo, hi = np.quantile(pos, 0.005, axis=0), np.quantile(pos, 0.995, axis=0)
    pos = (pos - (lo + hi) / 2) / ((hi - lo).max() / 2)
    half = (hi - lo) / (hi - lo).max()
    pos = np.clip(pos, -half * 1.03, half * 1.03)

    t0, t1 = outs[0]["at"], outs[-1]["at"]
    arrive = [(o["at"] - t0) / (t1 - t0) for o in outs]
    order = np.argsort(edges[:, 0], kind="stable")
    edges = edges[order]
    top = [
        {
            "i": next(j for j, o in enumerate(outs) if o["id"] == t["id"]),
            "title": next(o["title"] for o in outs if o["id"] == t["id"]),
            "citations": t["citations"],
        }
        for t in facts["topCited"]
    ]
    data = {
        "first": datetime.fromtimestamp(t0).date().isoformat(),
        "last": datetime.fromtimestamp(t1).date().isoformat(),
        "firstAt": t0,
        "lastAt": t1,
        "aspect": round(float(half[0] / half[1]), 4),
        "outputs": n,
        "citations": int(counts.sum()),
        "hIndex": facts["hIndex"],
        "i10Index": facts["i10Index"],
        "x": [round(float(v), 4) for v in pos[:, 0]],
        "y": [round(float(v), 4) for v in pos[:, 1]],
        "a": [round(v, 5) for v in arrive],
        "c": counts.tolist(),
        "edges": edges.flatten().tolist(),
        "ranked": sorted(counts.tolist(), reverse=True),
        "top": top,
    }
    (HERE / "data.json").write_text(json.dumps(data, separators=(",", ":")))
    print(
        f"{n} outputs, {len(edges)} citations, h {data['hIndex']}, i10 {data['i10Index']}"
    )


if __name__ == "__main__":
    main()
