#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.12"
# dependencies = ["numpy", "pyyaml"]
# ///
"""data.json for this video's scenes (scenes.js), from the outputs ledger.

    video/slop-promo-measured-and-improved-vfblct/make-data.py

The school's outputs in publication order (day and stack slot for the
timeline), every citation of them in the citing output's order, a seeded
force layout of the network those citations make (the school's outputs in a
disc, the outputs citing them from elsewhere on a ring outside it), the
ranked citation counts for the h-index bars, and every number a scene shows,
taken from website/dist/facts.json. The ledger's own counts must equal
facts.json's, or the script stops: a scene never shows a number the site
doesn't.
"""

import json
import math
from datetime import date
from pathlib import Path

import numpy as np
import yaml

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
SCHOOL = "School of Continuous Improvement"
SCHOOL_ID = "continuous-improvement"
COVERS = 4  # the school's most-cited outputs whose covers the network scene flies out
BARS = 84  # ranked outputs drawn in the h-index scene
SEED = 20261207


def load_outputs() -> dict[str, dict]:
    outs = {}
    for p in sorted((ROOT / "website" / "src" / "content" / "outputs").glob("*.yml")):
        d = yaml.safe_load(p.read_text())
        d["id"] = p.stem
        d["doi"] = str(d["doi"])
        outs[p.stem] = d
    return outs


def when(o: dict) -> tuple:
    return (str(o.get("publishedAt") or o["date"]), o["id"])


def h_index(counts: list[int]) -> int:
    s = sorted(counts, reverse=True)
    h = 0
    while h < len(s) and s[h] >= h + 1:
        h += 1
    return h


def layout(
    n: int, edges: list[tuple[int, int]], rng: np.random.Generator
) -> np.ndarray:
    """Fruchterman-Reingold with a weak pull to the centre, in the unit disc."""
    pos = rng.uniform(-1, 1, (n, 2))
    k = math.sqrt(4.0 / n)
    e = np.array(edges)
    t = 0.12
    for it in range(420):
        d = pos[:, None, :] - pos[None, :, :]
        dist2 = (d**2).sum(-1) + 1e-6
        rep = (k * k / dist2)[:, :, None] * d
        disp = rep.sum(1)
        de = pos[e[:, 0]] - pos[e[:, 1]]
        dl = np.sqrt((de**2).sum(-1))[:, None] + 1e-6
        att = de * dl / k
        np.add.at(disp, e[:, 0], -att)
        np.add.at(disp, e[:, 1], att)
        disp -= pos * 2.2 * k  # gravity, so the uncited outputs ring the core
        ln = np.sqrt((disp**2).sum(-1))[:, None] + 1e-9
        pos += disp / ln * np.minimum(ln, t)
        t *= 0.991
    # spread the dense core: keep each bearing, and give radii by rank so the
    # disc fills evenly (the best-connected nearest the centre)
    pos -= np.median(pos, axis=0)
    r = np.sqrt((pos**2).sum(-1))
    a = np.arctan2(pos[:, 1], pos[:, 0])
    rank = np.empty(n)
    rank[np.argsort(r)] = np.arange(n)
    r2 = np.sqrt((rank + 0.5) / n)
    return np.stack([r2 * np.cos(a), r2 * np.sin(a)], axis=1)


def main() -> None:
    facts = json.loads((ROOT / "website" / "dist" / "facts.json").read_text())
    fs = next(s for s in facts["schools"] if s["id"] == SCHOOL_ID)
    outs = load_outputs()
    own = sorted((o for o in outs.values() if o.get("school") == SCHOOL), key=when)
    index = {o["doi"]: i for i, o in enumerate(own)}

    # every citation of the school's outputs, a citing output counted once per target
    citers: list[dict] = []
    ext_index: dict[str, int] = {}
    cites = []
    for o in sorted(outs.values(), key=when):
        for doi in sorted(set(map(str, o.get("cites") or []))):
            if doi not in index:
                continue
            if o.get("school") == SCHOOL:
                src = index[o["doi"]]
            else:
                if o["id"] not in ext_index:
                    ext_index[o["id"]] = len(citers)
                    citers.append(o)
                src = -1 - ext_index[o["id"]]
            cites.append((src, index[doi]))
    counts = [0] * len(own)
    for _, tgt in cites:
        counts[tgt] += 1

    got = {
        "outputs": len(own),
        "citations": len(cites),
        "hIndex": h_index(counts),
    }
    want = {k: fs[k] for k in got}
    if got != want:
        raise SystemExit(
            f"the ledger counts {got}, facts.json {want}: rebuild the site"
        )

    rng = np.random.default_rng(SEED)
    internal = [(s, t) for s, t in cites if s >= 0]
    pos = layout(len(own), internal, rng)
    # an outside citer sits on the ring at the mean bearing of what it cites
    ang = np.arctan2(pos[:, 1], pos[:, 0])
    ext_pos = []
    targets: dict[int, list[int]] = {}
    for s, t in cites:
        if s < 0:
            targets.setdefault(-1 - s, []).append(t)
    for j in range(len(citers)):
        a = ang[targets[j]]
        m = math.atan2(np.sin(a).mean(), np.cos(a).mean()) + rng.normal(0, 0.05)
        r = 1.1 + rng.uniform(0, 0.14)
        ext_pos.append((r * math.cos(m), r * math.sin(m)))

    first = date.fromisoformat(str(own[0]["date"]))
    day = [(date.fromisoformat(str(o["date"])) - first).days for o in own]
    slot, seen = [], {}
    for d in day:
        slot.append(seen.get(d, 0))
        seen[d] = seen.get(d, 0) + 1
    months = []
    for m in range(first.month, 13):
        d1 = date(first.year, m, 1)
        months.append({"label": d1.strftime("%b"), "day": max(0, (d1 - first).days)})

    top = []
    for t in fs["topCited"][:COVERS]:
        o = outs[t["id"]]
        top.append({"id": t["id"], "title": o["title"], "node": index[o["doi"]]})

    others = sorted(
        (s for s in facts["schools"] if s["id"] != SCHOOL_ID),
        key=lambda s: -s["hIndex"],
    )
    data = {
        "facts": {
            "outputs": fs["outputs"],
            "citations": fs["citations"],
            "hIndex": fs["hIndex"],
            "researchers": fs["researchers"],
        },
        "first": str(first),
        "days": max(day) + 1,
        "months": months,
        # per output: day, slot in the day's stack, x, y in the unit disc
        "outputs": [
            [d, s, round(float(x), 4), round(float(y), 4)]
            for d, s, (x, y) in zip(day, slot, pos)
        ],
        "citers": [[round(x, 4), round(y, 4)] for x, y in ext_pos],
        "cites": cites,
        "bars": sorted(counts, reverse=True)[:BARS],
        "schools": [
            {"name": fs["name"], "h": fs["hIndex"]},
            *({"name": s["name"], "h": s["hIndex"]} for s in others),
        ],
        "top": top,
    }
    (HERE / "data.json").write_text(json.dumps(data, separators=(",", ":")) + "\n")
    print(
        f"data.json: {len(own)} outputs, {len(citers)} outside citers, "
        f"{len(cites)} citations ({len(internal)} within the school), h {got['hIndex']}"
    )


if __name__ == "__main__":
    main()
