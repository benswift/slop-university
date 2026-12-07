#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.12"
# dependencies = ["pillow", "pyyaml"]
# ///
"""Write data.json for scenes.js: Dr Vigdis Emenike's record, drawn from the
ledger (website/src/content/outputs/*.yml) and checked against
website/dist/facts.json, so every count on screen is the site's own.

- marks: every output she is an author of, in publication order, with its
  kind's stack, its slot in that stack, the x it drops from on the timeline,
  and its citations as the site counts them (distinct citing outputs);
- top: her three most-cited outputs, as facts.json ranks them;
- colleagues: her co-authors placed round her (seeded), each with the number
  of outputs they share, which sets the link's width;
- words: subject words of her own titles, with how many titles use each.

The layout is for the portrait cut (1080 x 1620 of scene above the captions).
It also writes assets/faces/<id>.jpg, the roster headshots at 512 px: the
scene shows 42 of them, and Chrome will not decode 42 of the 2048 px
originals at once.
"""

import collections
import datetime as dt
import json
import math
import random
import re
from pathlib import Path

import yaml
from PIL import Image

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
NAME, PID = "Vigdis Emenike", "vigdis-emenike"
W, H = 1080, 1620

# the stacks, left to right: [label, presets]
KINDS = [
    ["Research posters", ["research-poster"]],
    ["Research papers", ["paper"]],
    ["Brochures", ["brochure"]],
    ["Everything else", ["marketing-poster", "strategy", "questions-on-notice", "submission",
                         "impact-report", "consultation-paper", "thesis", "video-promo",
                         "video-explainer"]],
]
COLS_X0, COLS_W, GAP = 60, 210, 40  # four stacks across 960 px
PER_ROW, PITCH_X, PITCH_Y = 8, 210 / 8, 34
PAGE = [20, 28]
BASE = 1440  # the stacks' foot
AXIS = {"x0": 90, "x1": 990, "y": 410}
# the subjects: words of her titles (title and subtitle), counted per title
WORDS = """water ground bore soil groundwater aquifer monitoring core field
reading depth boundary survey drilling clay level drawdown rock borehole
horizon recharge trench probe stone slope surface river dry wet storage
recovery farm coastal district record bench sample paddock fence""".split()


def main() -> None:
    outs = []
    for f in sorted((ROOT / "website/src/content/outputs").glob("*.yml")):
        d = yaml.safe_load(f.read_text())
        d["id"] = f.stem
        outs.append(d)
    cited = collections.Counter(doi for o in outs for doi in set(o.get("cites") or []))
    her = [o for o in outs if NAME in o["authors"]]
    facts = next(
        r for r in json.loads((ROOT / "website/dist/facts.json").read_text())["researchers"]
        if r["id"] == PID
    )
    when = lambda o: dt.datetime.fromisoformat(str(o["publishedAt"])).timestamp()
    her.sort(key=lambda o: (when(o), o["id"]))
    cites = [cited[o["doi"]] for o in her]
    co = collections.Counter(a for o in her for a in o["authors"] if a != NAME)
    assert len(her) == facts["outputs"], (len(her), facts["outputs"])
    assert sum(cites) == facts["citations"], (sum(cites), facts["citations"])
    assert sum(c >= 10 for c in cites) == facts["i10Index"]
    assert len(co) == facts["coauthors"]

    # the timeline: midnight of her first day to midnight after her last, Canberra time
    tz = dt.timezone(dt.timedelta(hours=11))
    first = dt.datetime.fromtimestamp(when(her[0]), tz).replace(hour=0, minute=0, second=0)
    last = dt.datetime.fromtimestamp(when(her[-1]), tz).replace(hour=0, minute=0, second=0)
    t0, t1 = first.timestamp(), (last + dt.timedelta(days=1)).timestamp()
    xof = lambda ts: AXIS["x0"] + (ts - t0) / (t1 - t0) * (AXIS["x1"] - AXIS["x0"])
    months = []
    d = first
    while d.timestamp() < t1:
        if d == first or d.day == 1:
            months.append({"label": d.strftime("%B"), "x": round(xof(d.timestamp()), 1)})
        d += dt.timedelta(days=1)

    kind_of = {p: k for k, (_, ps) in enumerate(KINDS) for p in ps}
    filled = [0] * len(KINDS)
    marks = []
    for o, c in zip(her, cites):
        k = kind_of[o["preset"]]
        n = filled[k]
        filled[k] += 1
        marks.append({
            "id": o["id"],
            "k": k,
            "ts": when(o),
            "bx": round(xof(when(o)), 1),
            "sx": round(COLS_X0 + k * (COLS_W + GAP) + (n % PER_ROW) * PITCH_X + (PITCH_X - PAGE[0]) / 2, 1),
            "sy": BASE - (n // PER_ROW + 1) * PITCH_Y,
            "c": c,
        })
    kinds = [
        {"label": lab, "x": COLS_X0 + k * (COLS_W + GAP), "w": COLS_W, "n": filled[k]}
        for k, (lab, _) in enumerate(KINDS)
    ]

    index = {m["id"]: i for i, m in enumerate(marks)}
    top = []
    for t in facts["topCited"][:3]:
        o = next(o for o in her if o["id"] == t["id"])
        assert cites[index[t["id"]]] == t["citations"]
        top.append({
            "id": t["id"],
            "i": index[t["id"]],
            "title": o["title"],
            "citations": t["citations"],
            "aspect": o["thumb"]["height"] / o["thumb"]["width"],
        })

    # her co-authors round her: the two she shares most with on an inner
    # ring, the rest evenly by arc length round an outer ellipse, in a seeded
    # order, leaving room where the inner two's links run
    roster = {p["name"]: p for p in yaml.safe_load((ROOT / "canon/roster.yml").read_text())["researchers"]}
    rnd = random.Random(20261207)
    cx, cy, rx, ry = 540, 800, 440, 700
    ranked = co.most_common()
    inner = ranked[:2]
    outer = [x for x in ranked[2:]]
    rnd.shuffle(outer)
    inner_at = [-120.0, 60.0]  # degrees, the inner two's bearings
    nodes = []
    for (name, n), a in zip(inner, inner_at):
        r = math.radians(a)
        nodes.append({"id": roster[name]["id"], "name": name, "n": n, "inner": True,
                      "x": round(cx + 0.52 * rx * math.cos(r), 1),
                      "y": round(cy + 0.52 * ry * math.sin(r), 1), "d": 160})
    # arc-length table of the outer ellipse
    steps = 3600
    pts = [(cx + rx * math.cos(2 * math.pi * s / steps), cy + ry * math.sin(2 * math.pi * s / steps))
           for s in range(steps + 1)]
    arc = [0.0]
    for p, q in zip(pts, pts[1:]):
        arc.append(arc[-1] + math.dist(p, q))
    total = arc[-1]
    gap = 170.0  # px of perimeter kept clear round each inner bearing
    holes = sorted(arc[round(((a % 360) / 360) * steps)] for a in inner_at)
    free = total - gap * len(holes)
    spacing = free / len(outer)
    pos, s = [], holes[0] + gap / 2 + spacing / 2
    for _ in outer:
        pos.append(s % total)
        s += spacing
        nxt = next((h for h in holes if s % total > h - gap / 2 - 1e-6 and s % total < h + gap / 2), None)
        if nxt is not None:
            s += gap
    for (name, n), p in zip(outer, pos):
        j = min(range(len(arc)), key=lambda i: abs(arc[i] - p))
        x, y = pts[j]
        jit = rnd.uniform(-10, 10)
        nodes.append({"id": roster[name]["id"], "name": name, "n": n, "inner": False,
                      "x": round(x + jit * (x - cx) / rx, 1), "y": round(y + jit * (y - cy) / ry, 1), "d": 72})
    colleagues = {"cx": cx, "cy": cy, "d": 250, "nodes": nodes}

    counts = collections.Counter()
    for o in her:
        s = f"{o['title']} {o.get('subtitle') or ''}".lower()
        for t in set(re.findall(r"[a-z][a-z'-]+", s)):
            counts[t] += 1
    words = [{"w": w, "n": counts[w]} for w in WORDS if counts[w]]
    words.sort(key=lambda x: -x["n"])

    faces = HERE / "assets" / "faces"
    faces.mkdir(parents=True, exist_ok=True)
    for pid in [PID] + [n["id"] for n in nodes]:
        im = Image.open(ROOT / "canon" / "headshots" / f"{pid}.jpg").convert("RGB")
        side = min(im.size)  # a centred square, as the scene crops it
        x0, y0 = (im.width - side) // 2, (im.height - side) // 2
        im.crop((x0, y0, x0 + side, y0 + side)).resize((512, 512), Image.LANCZOS).save(
            faces / f"{pid}.jpg", quality=90
        )

    data = {
        "W": W, "H": H, "page": PAGE, "base": BASE, "axis": AXIS,
        "t0": t0, "t1": t1, "months": months, "kinds": kinds, "marks": marks,
        "outputs": facts["outputs"], "citations": facts["citations"], "i10": facts["i10Index"],
        "coauthors": facts["coauthors"], "top": top, "colleagues": colleagues, "words": words,
    }
    (HERE / "data.json").write_text(json.dumps(data, separators=(",", ":")) + "\n")
    print(f"{len(marks)} marks, {sum(cites)} citations, {len(nodes)} colleagues, {len(words)} words;",
          "stacks", [k["n"] for k in kinds], "top", [t["citations"] for t in top])


main()
