#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.12"
# dependencies = ["contourpy", "networkx", "numpy", "pyyaml"]
# ///
"""The map of Fenna Okoro's research, precomputed: data.json for scenes.js.

    make-data.py <facts.json snapshot>

Every output she has authored is one mark. Two outputs are tied when their
titles (title and subtitle, as the site prints them) share words, weighted by
how rare the word is across her titles, or when one cites the other. The ties
are grouped into regions (Louvain, seeded), each region is named with the two
words most its own, and a seeded force layout puts tied marks near each other
with the regions set out down a portrait sheet. The contours are level lines of
the marks' density, so each cluster stands as a hill.

Her figures (outputs, citations, funding, her five most-cited outputs and their
counts) are copied from the facts.json snapshot given, read at the same moment
as the outputs entries; the two grants are the records in
website/src/content/grants/, each pinned beside the outputs whose titles share
most with its own. Everything is seeded: the same inputs give the same map.
"""

import collections
import glob
import json
import math
import re
import sys
from pathlib import Path

import contourpy
import networkx as nx
import numpy as np
import yaml

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
WHO, NAME = "fenna-okoro", "Fenna Okoro"
SEED = 208

# the sheet, in the scene's own pixels (portrait: 1080 x 1620 above the captions)
MAP = dict(x=44, y=40, w=992, h=1116)  # the neatline
PAD = 78  # marks keep this far inside it

STOP = set(
    """a an the of and or to in on at by for from with without into is are was
    were be been it its as that this than then not no never still what who how
    does do did which when where whose their our your you we they them us his
    her has have had one two three four five six nine any all every each more
    most own can will would should may might already ever only just also across
    between after before under over behind within about against during per up
    out off new now via slop university school emergent priorities explained
    really actually whether really come keep know see find make take get goes
    first""".split()
)


# words of method and measure that say nothing of the subject: never a region's name
GENERIC = set(
    """time case study survey suburban research replication taxonomy typology
    field audit stand long model analysi test trial interview week year""".split()
)


def stem(w: str) -> str:
    for suf, rep in (("ies", "y"), ("ing", ""), ("ed", ""), ("es", ""), ("s", "")):
        if w.endswith(suf) and len(w) - len(suf) >= 4:
            return w[: -len(suf)] + rep
    return w


def words(s: str) -> list[str]:
    return [
        w.split("'")[0]
        for w in re.findall(r"[a-z]+(?:'[a-z]+)?", s.lower().replace("’", "'"))
    ]


def main() -> None:
    facts = json.loads(Path(sys.argv[1]).read_text())
    me = next(p for p in facts["researchers"] if p["id"] == WHO)
    roster = yaml.safe_load((ROOT / "canon" / "roster.yml").read_text())["researchers"]
    names = {w for p in roster for w in words(p["name"])}

    outs = {}
    for f in glob.glob(str(ROOT / "website/src/content/outputs/*.yml")):
        d = yaml.safe_load(Path(f).read_text())
        d["id"] = Path(f).stem
        outs[d["id"]] = d
    bydoi = {d["doi"]: d for d in outs.values() if d.get("doi")}
    mine = sorted(
        (d for d in outs.values() if NAME in (d.get("authors") or [])),
        key=lambda d: (str(d["publishedAt"]), d["id"]),
    )
    n = len(mine)
    idx = {d["id"]: i for i, d in enumerate(mine)}
    cited = collections.Counter()
    for d in outs.values():
        for c in set(d.get("cites") or []):
            if c in bydoi and bydoi[c]["id"] in idx:
                cited[idx[bydoi[c]["id"]]] += 1
    # the snapshot and the entries must be of the same moment
    assert n == me["outputs"], (n, me["outputs"])
    assert sum(cited.values()) == me["citations"], (sum(cited.values()), me["citations"])
    for t in me["topCited"]:
        assert cited[idx[t["id"]]] == t["citations"], t

    # ---- title words, and the ties between outputs
    def toks(d: dict) -> collections.Counter:
        c = collections.Counter()
        for part, wt in ((d["title"], 2.0), (d.get("subtitle") or "", 1.0)):
            for w in words(part):
                if w not in STOP and w not in names and len(w) > 2:
                    c[stem(w)] += wt
        return c

    surface = collections.defaultdict(collections.Counter)
    for d in mine:
        for w in words(d["title"] + " " + (d.get("subtitle") or "")):
            surface[stem(w)][w] += 1
    T = [toks(d) for d in mine]
    df = collections.Counter(w for t in T for w in t)
    idf = {w: math.log(n / c) for w, c in df.items() if c >= 2}
    vecs = []
    for t in T:
        v = {w: (1 + math.log(c)) * idf[w] for w, c in t.items() if w in idf}
        nrm = math.sqrt(sum(x * x for x in v.values())) or 1.0
        vecs.append({w: x / nrm for w, x in v.items()})
    G = nx.Graph()
    G.add_nodes_from(range(n))
    for i in range(n):
        for j in range(i + 1, n):
            s = sum(x * vecs[j].get(w, 0.0) for w, x in vecs[i].items())
            if s > 0.1:
                G.add_edge(i, j, weight=s)
    links = []
    for i, d in enumerate(mine):
        for c in sorted(set(d.get("cites") or [])):
            if c in bydoi and bydoi[c]["id"] in idx:
                j = idx[bydoi[c]["id"]]
                if i == j:
                    continue
                links.append([i, j])
                w = G[i][j]["weight"] if G.has_edge(i, j) else 0.0
                G.add_edge(i, j, weight=w + 0.6)

    # ---- regions: her six commonest title words each seed one, and every other
    # output joins the region it is most tied to, strongest tie first
    anchors = [w for w, _ in sorted(df.items(), key=lambda kv: (-kv[1], kv[0])) if w not in GENERIC][:6]
    region_of: dict[int, int] = {}
    for i, t in enumerate(T):
        held = [(t[w], idf[w], -k) for k, w in enumerate(anchors) if w in t]
        if held:
            region_of[i] = -max(held)[2]
    while len(region_of) < n:
        best = None
        for i in range(n):
            if i in region_of:
                continue
            ties = collections.defaultdict(list)
            for j in G[i]:
                if j in region_of:
                    ties[region_of[j]].append(G[i][j]["weight"])
            for k, ws in ties.items():
                # a little less for a region already large, or the first to grow takes all
                size = sum(1 for r in region_of.values() if r == k)
                pull = sum(sorted(ws, reverse=True)[:3]) / size**0.5
                if best is None or (pull, -i, -k) > best[0]:
                    best = ((pull, -i, -k), i, k)
        assert best, "an output tied to nothing"
        region_of[best[1]] = best[2]
    K = len(anchors)
    regions = [sorted(i for i in range(n) if region_of[i] == k) for k in range(K)]
    seeded = [sum(1 for i in c if anchors[region_of[i]] in T[i]) for c in regions]
    names_of = []
    for k, c in enumerate(regions):
        cnt = collections.Counter(w for i in c for w in T[i])
        score = {
            w: (v * v / len(c)) * math.log(n / df[w]) * (v / df[w]) ** 0.5
            for w, v in cnt.items()
            if v >= 3 and w not in anchors
        }
        top = [anchors[k]] + sorted(score, key=lambda w: (-score[w], w))[:5]
        # a word as her titles print it: the stem where it is itself a word of hers
        form = lambda w: w if w in surface[w] else surface[w].most_common(1)[0][0]
        names_of.append([(w, form(w), cnt[w]) for w in top])

    # ---- layout: the regions set out on the sheet, then the marks within
    rng = np.random.default_rng(SEED)
    Q = nx.Graph()
    Q.add_nodes_from(range(K))
    for a, b, w in G.edges(data="weight"):
        ka, kb = region_of[a], region_of[b]
        if ka != kb:
            Q.add_edge(ka, kb, weight=(Q[ka][kb]["weight"] if Q.has_edge(ka, kb) else 0) + w)
    x0, y0 = MAP["x"] + PAD, MAP["y"] + PAD
    x1, y1 = MAP["x"] + MAP["w"] - PAD, MAP["y"] + MAP["h"] - PAD
    # slots: two columns down the sheet, staggered, so no region sits square on another
    rows = math.ceil(K / 2)
    slots = []
    for k in range(K):
        r, c = divmod(k, 2)
        fx = 0.27 + 0.46 * c + (0.05 if r % 2 else -0.05)
        fy = (r + 0.5) / rows + (0.04 if c else -0.04)
        slots.append((x0 + fx * (x1 - x0), y0 + fy * (y1 - y0)))
    # which region takes which slot: the assignment that keeps tied regions adjacent
    import itertools

    def cost(perm):
        return sum(
            w * math.dist(slots[perm[a]], slots[perm[b]]) for a, b, w in Q.edges(data="weight")
        )

    perm = min(itertools.permutations(range(K)), key=lambda p: (round(cost(p), 3), p))
    centre = np.array([slots[perm[k]] for k in range(K)])
    reg = np.array([region_of[i] for i in range(n)])
    size = np.array([len(regions[k]) for k in range(K)])
    pos = centre[reg] + rng.normal(0, 1, (n, 2)) * (np.sqrt(size[reg])[:, None] * 9)
    theta = rng.uniform(0, math.pi, K)
    axis = np.stack([np.cos(theta), np.sin(theta) * 0.8], axis=1)
    axis /= np.linalg.norm(axis, axis=1, keepdims=True)
    half = np.sqrt(size) * 11.0
    A = np.zeros((n, n))
    for a, b, w in G.edges(data="weight"):
        if region_of[a] == region_of[b]:
            A[a, b] = A[b, a] = w
    MIN = 30.0  # marks stand at least this far apart
    for it in range(600):
        cool = 1 - it / 600
        d = pos[:, None, :] - pos[None, :, :]
        dist = np.linalg.norm(d, axis=2) + 1e-6
        f = np.zeros_like(pos)
        # ties pull, within a region
        f -= (A[:, :, None] * d).sum(axis=1) * 0.035
        # the region's centre pulls, harder the further out
        # (its ridge: a short seeded line through the centre, so no two regions
        # are the same round hill)
        rel = pos - centre[reg]
        along = np.clip((rel * axis[reg]).sum(axis=1), -half[reg], half[reg])
        to_c = centre[reg] + axis[reg] * along[:, None] - pos
        f += to_c * 0.014
        # every pair pushes apart at close range
        push = np.clip((MIN * 1.8 - dist) / dist, 0, None)
        np.fill_diagonal(push, 0)
        f += (push[:, :, None] * d).sum(axis=1) * 0.22
        step = np.linalg.norm(f, axis=1, keepdims=True)
        f = f / np.maximum(step, 1e-6) * np.minimum(step, 14 * cool + 1.5)
        pos += f
        pos[:, 0] = np.clip(pos[:, 0], x0, x1)
        pos[:, 1] = np.clip(pos[:, 1], y0, y1)

    # ---- contours: level lines of the marks' density
    step = 6.0
    gx = np.arange(MAP["x"], MAP["x"] + MAP["w"] + step, step)
    gy = np.arange(MAP["y"], MAP["y"] + MAP["h"] + step, step)
    X, Y = np.meshgrid(gx, gy)
    # a much-cited output stands higher, so her most-cited work is the summits
    sig = 36.0
    Z = np.zeros_like(X)
    for i, (px, py) in enumerate(pos):
        Z += (1 + cited[i] / 9) * np.exp(-((X - px) ** 2 + (Y - py) ** 2) / (2 * sig * sig))
    # nothing crosses the neatline
    edge = np.minimum.reduce(
        [X - MAP["x"], MAP["x"] + MAP["w"] - X, Y - MAP["y"], MAP["y"] + MAP["h"] - Y]
    )
    Z *= np.clip(edge / 30.0, 0, 1)
    cg = contourpy.contour_generator(x=X, y=Y, z=Z)
    NL = 9
    levels = [0.45 * (Z.max() * 0.92 / 0.45) ** (k / (NL - 1)) for k in range(NL)]

    def path(line: np.ndarray) -> tuple[str, float]:
        closed = np.allclose(line[0], line[-1])
        pts = line[:-1] if closed else line
        # thin the polyline, then a Catmull-Rom spline through what is left
        keep = [pts[0]]
        for p in pts[1:]:
            if np.linalg.norm(p - keep[-1]) >= 14:
                keep.append(p)
        pts = np.array(keep)
        if len(pts) < 4:
            return "", 0.0
        m = len(pts)
        get = (lambda k: pts[k % m]) if closed else (lambda k: pts[min(max(k, 0), m - 1)])
        d = [f"M {pts[0][0]:.1f} {pts[0][1]:.1f}"]
        length = 0.0
        for k in range(m if closed else m - 1):
            p0, p1, p2, p3 = get(k - 1), get(k), get(k + 1), get(k + 2)
            c1 = p1 + (p2 - p0) / 6
            c2 = p2 - (p3 - p1) / 6
            d.append(
                f"C {c1[0]:.1f} {c1[1]:.1f} {c2[0]:.1f} {c2[1]:.1f} {p2[0]:.1f} {p2[1]:.1f}"
            )
            length += float(np.linalg.norm(p2 - p1))
        if closed:
            d.append("Z")
        return " ".join(d), length

    contours = []
    for li, lv in enumerate(levels):
        for line in cg.lines(lv):
            d, length = path(np.asarray(line))
            if length < 120:
                continue
            cx, cy = np.asarray(line).mean(axis=0)
            k = int(np.argmin(np.linalg.norm(centre - [cx, cy], axis=1)))
            contours.append(
                {"level": li, "d": d, "len": round(length), "region": k, "cy": round(float(cy))}
            )

    # ---- the regions as the camera needs them
    reg_out = []
    for k, c in enumerate(regions):
        p = pos[c]
        lo, hi = p.min(axis=0), p.max(axis=0)
        reg_out.append(
            {
                "word": names_of[k][0][1],
                "seeded": seeded[k],
                "candidates": [[w, cnt] for _, w, cnt in names_of[k]],
                "n": len(c),
                "cx": round(float(p[:, 0].mean()), 1),
                "cy": round(float(p[:, 1].mean()), 1),
                "box": [round(float(v), 1) for v in (lo[0], lo[1], hi[0], hi[1])],
            }
        )

    # ---- the grants, each pinned beside the outputs whose titles share most with it
    grants = []
    for f in sorted(glob.glob(str(ROOT / "website/src/content/grants/*.yml"))):
        g = yaml.safe_load(Path(f).read_text())
        if NAME not in g["grantees"]:
            continue
        gt = collections.Counter(stem(w) for w in words(g["name"]) if w not in STOP)
        gv = {w: (1 + math.log(c)) * idf[w] for w, c in gt.items() if w in idf}
        sim = [sum(x * vecs[i].get(w, 0.0) for w, x in gv.items()) for i in range(n)]
        # the region that shares most with it, and its four nearest outputs there
        home = max(range(K), key=lambda k: sum(sorted((sim[i] for i in regions[k]), reverse=True)[:4]))
        sims = sorted(((sim[i], i) for i in regions[home]), reverse=True)[:4]
        wsum = sum(s for s, _ in sims)
        at = sum(pos[i] * s for s, i in sims) / wsum
        grants.append(
            {
                "name": g["name"],
                "scheme": g["scheme"],
                "date": str(g["date"]),
                "value": g["value"],
                "x": round(float(at[0]), 1),
                "y": round(float(at[1]), 1),
                "region": home,
                "near": [mine[i]["title"] for _, i in sims],
                "shared": sorted(w for w in gv),
            }
        )
    assert len(grants) == me["grants"] and sum(g["value"] for g in grants) == me["funding"]

    marks = [
        {
            "id": d["id"],
            "title": d["title"],
            "preset": d["preset"],
            "date": str(d["date"]),
            "x": round(float(pos[i][0]), 1),
            "y": round(float(pos[i][1]), 1),
            "region": region_of[i],
            "cites": cited[i],
        }
        for i, d in enumerate(mine)
    ]
    top = [
        {"i": idx[t["id"]], "id": t["id"], "title": t["title"].split(":")[0], "citations": t["citations"]}
        for t in me["topCited"]
    ]
    data = {
        "who": WHO,
        "facts": {k: me[k] for k in ("outputs", "citations", "hIndex", "i10Index", "grants", "funding", "coauthors")},
        "sheet": {"w": 1080, "h": 1620, "map": MAP},
        "regions": reg_out,
        "marks": marks,
        "links": links,
        "contours": contours,
        "top": top,
        "grants": grants,
    }
    (HERE / "data.json").write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n")
    print(f"{n} marks, {len(links)} citation links, {K} regions, {len(contours)} contours")
    for k, r in enumerate(reg_out):
        print(k, r["n"], r["seeded"], r["word"], r["candidates"], (r["cx"], r["cy"]))
    for t in top:
        print("top", marks[t["i"]]["region"], t["citations"], t["title"])
    for g in grants:
        print("grant", g["region"], g["value"], g["name"], g["near"], g["shared"])


main()
