#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.12"
# dependencies = ["pyyaml"]
# ///
"""data.json for this video's scenes (scenes.js), from the outputs ledger.

    video/slop-promo-laid-down-in-4u2m6k/make-data.py

The School of Underlying Conditions' publishing record as a drill core: one
layer per output in publication order (the first at the base), each with its
citation count (its thickness), its series as the site's outputs index groups
the presets (website/src/lib/outputs.ts, `presetSeries`: its ink texture) and
its day; the first layer of each month and day (the depth scale); the outputs
the logger's callouts name; and the School's totals, copied from
website/dist/facts.json at the moment this runs. The ledger's own counts, and
the grants files', must equal facts.json's, or the script stops: a scene never
shows a number the site doesn't.
"""

import json
from datetime import date
from pathlib import Path

import yaml

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
CONTENT = ROOT / "website" / "src" / "content"
SCHOOL = "School of Underlying Conditions"
SCHOOL_ID = "underlying-conditions"
# the site's series (presetSeries); anything else is "Other outputs"
SERIES = ["Research papers", "Research posters", "Other outputs", "Videos"]
PRESET_SERIES = {
    "paper": 0,
    "research-poster": 1,
    "video-explainer": 3,
    "video-promo": 3,
}
# the bands the logger calls out, base upwards: the School's outputs cited
# thirty times or more
CALLOUT_MIN = 30


def load_outputs() -> dict[str, dict]:
    outs = {}
    for p in sorted((CONTENT / "outputs").glob("*.yml")):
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


def main() -> None:
    facts = json.loads((ROOT / "website" / "dist" / "facts.json").read_text())
    fs = next(s for s in facts["schools"] if s["id"] == SCHOOL_ID)
    outs = load_outputs()
    own = sorted((o for o in outs.values() if o.get("school") == SCHOOL), key=when)
    index = {o["doi"]: i for i, o in enumerate(own)}

    # a citing output counts once per target (website/src/lib/citations.ts)
    counts = [0] * len(own)
    for o in outs.values():
        for doi in set(map(str, o.get("cites") or [])):
            if doi in index:
                counts[index[doi]] += 1

    roster = yaml.safe_load((ROOT / "canon" / "roster.yml").read_text())["researchers"]
    staff = [p["name"] for p in roster if p["school"] == SCHOOL]
    grants = [
        g
        for g in (
            yaml.safe_load(p.read_text()) for p in sorted((CONTENT / "grants").glob("*.yml"))
        )
        if any(n in staff for n in g["grantees"])
    ]

    got = {
        "researchers": len(staff),
        "outputs": len(own),
        "citations": sum(counts),
        "hIndex": h_index(counts),
        "i10Index": sum(c >= 10 for c in counts),
        "grants": len(grants),
        "funding": sum(g["value"] for g in grants),
    }
    want = {k: fs[k] for k in got}
    if got != want:
        raise SystemExit(f"the ledger counts {got}, facts.json {want}: rebuild the site")

    series = [PRESET_SERIES.get(o["preset"], 2) for o in own]
    first = date.fromisoformat(str(own[0]["date"]))
    days = [(date.fromisoformat(str(o["date"])) - first).days for o in own]
    months, dates = [], []
    for i, o in enumerate(own):
        d = date.fromisoformat(str(o["date"]))
        if not dates or dates[-1]["day"] != days[i]:
            dates.append({"day": days[i], "label": f"{d.day} {d.strftime('%b')}", "index": i})
        if not months or months[-1]["month"] != d.month:
            months.append({"month": d.month, "label": d.strftime("%B"), "index": i})

    surname = {p["name"]: p["name"].split()[-1] for p in roster}
    callouts = [
        {
            "index": i,
            "id": o["id"],
            "title": o["title"],
            "series": SERIES[series[i]],
            "citations": counts[i],
            "authors": [surname[a] for a in o["authors"]],
            "date": dates[[d["day"] for d in dates].index(days[i])]["label"],
        }
        for i, o in enumerate(own)
        if counts[i] >= CALLOUT_MIN
    ]
    top = {t["id"]: t["citations"] for t in fs["topCited"]}
    for c in callouts:
        if c["id"] in top and top[c["id"]] != c["citations"]:
            raise SystemExit(f"{c['id']}: the ledger and facts.json disagree")

    data = {
        "school": SCHOOL,
        "facts": got,
        "first": dates[0]["label"],
        "last": dates[-1]["label"],
        "year": first.year,
        "series": [{"name": n, "outputs": series.count(k)} for k, n in enumerate(SERIES)],
        # per output, base upwards: citations, series, index into dates
        "layers": [
            [c, s, next(k for k, d in enumerate(dates) if d["day"] == day)]
            for c, s, day in zip(counts, series, days)
        ],
        "months": months,
        "dates": dates,
        "callouts": callouts,
    }
    (HERE / "data.json").write_text(json.dumps(data, separators=(",", ":")) + "\n")
    print(f"data.json: {got}")
    print("series:", data["series"])
    for c in callouts:
        print(f"  {c['index']:>4} {c['citations']:>3} {c['date']:>7} {c['series']:<17} {c['title']}  {c['authors']}  {c['id']}")


if __name__ == "__main__":
    main()
