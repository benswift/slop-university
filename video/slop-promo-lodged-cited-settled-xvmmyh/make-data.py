#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.12"
# dependencies = ["pyyaml"]
# ///
"""data.json for this video's scenes (scenes.js), from the outputs ledger.

    video/slop-promo-lodged-cited-settled-xvmmyh/make-data.py --snapshot # read the ledger, then write
    video/slop-promo-lodged-cited-settled-xvmmyh/make-data.py            # write again from the snapshot

The site's numbers move every time an output lands, so the video is made from
one moment. `--snapshot` reads the committed outputs and grants entries (the
landed ledger: other videos' staged, unlanded entries sit untracked in the
working tree and are left out), works out the School's figures the way
website/src/pages/facts.json.ts does, and stops unless they equal
website/dist/facts.json's; then it saves what it read to
video/out/<id>/snapshot.json (not committed). A run without the flag reads
that file and never the ledger. data.json is the record of the moment.

The video draws the School's outputs as a register of matters. What it writes:

- `facts`: the School's figures, facts.json's.
- `matters`: every School output in the order the site dates them (`date`,
  then `publishedAt`), as [day, short title, form, citations, signatories,
  number of authors].
  A matter's number is its place in that list, from 1. `day` counts from the
  first output's date; the short title is the entry's `title` (the site's full
  title is `title: subtitle`); the form is the site's badge label for the
  preset; citations are the outputs whose `cites` lists its DOI, as
  website/src/lib/citations.ts counts them; signatories are indices into
  `people` (authors from other schools are counted in `outside`, not listed).
- `weeks`: the matters by week of the School's life, seven days from its first
  output's date (week 1 is 8 to 14 November).
- `people`: the School's researchers, with the School outputs each signs.
- `pairs`: for each pair of them, the School outputs both sign.
- `signed`: School outputs by number of authors (`one`, `more`), and how many
  carry an author from another school (`outside`).
- `awards`: the grants and prizes whose grantees include one of them, as the
  site's funding figure counts them, in date order.
"""

import itertools
import json
import subprocess
import sys
from datetime import date, datetime, timedelta
from pathlib import Path

import yaml

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
SCHOOL = "School of Settled Matters"
SCHOOL_ID = "settled-matters"
OUTPUTS = "website/src/content/outputs"
GRANTS = "website/src/content/grants"
SNAP = HERE.parent / "out" / HERE.name / "snapshot.json"
FIGURES = ["researchers", "outputs", "citations", "hIndex", "i10Index", "grants", "funding"]
# the site's badge labels (website/src/lib/outputs.ts), a video as the register would enter it
FORMS = {
    "paper": "Paper",
    "research-poster": "Poster",
    "marketing-poster": "Ad",
    "brochure": "Brochure",
    "submission": "Submission",
    "strategy": "Strategy",
    "impact-report": "Report",
    "thesis": "Thesis",
    "consultation-paper": "Consultation",
    "questions-on-notice": "QoN",
    "video-explainer": "Explainer",
    "video-promo": "Video",
}


def ledger() -> tuple[list[dict], list[dict]]:
    """The committed outputs and grants entries, as they stand in the working tree."""

    def read(rel: str) -> list[dict]:
        tracked = subprocess.run(
            ["git", "-C", str(ROOT), "ls-files", rel], check=True, capture_output=True, text=True
        ).stdout.split()
        rows = []
        for p in sorted(ROOT / t for t in tracked if t.endswith(".yml")):
            d = yaml.safe_load(p.read_text())
            d["id"] = p.stem
            rows.append(d)
        return rows

    return read(OUTPUTS), read(GRANTS)


def roster() -> list[dict]:
    r = yaml.safe_load((ROOT / "canon" / "roster.yml").read_text())
    r = r if isinstance(r, list) else r["researchers"]
    return [p for p in r if p.get("school") == SCHOOL]


def h_index(counts: list[int]) -> int:
    s = sorted(counts, reverse=True)
    h = 0
    while h < len(s) and s[h] >= h + 1:
        h += 1
    return h


def citations(outs: list[dict]) -> dict[str, int]:
    cited: dict[str, int] = {}
    for o in outs:
        for doi in o.get("cites") or []:
            cited[str(doi)] = cited.get(str(doi), 0) + 1
    return cited


def figures(outs: list[dict], grants: list[dict], staff: list[str]) -> dict:
    """The School's figures as website/src/pages/facts.json.ts counts them."""
    cited = citations(outs)
    own = [o for o in outs if o.get("school") == SCHOOL]
    counts = [cited.get(str(o["doi"]), 0) for o in own]
    awarded = [g for g in grants if any(n in staff for n in g["grantees"])]
    return {
        "researchers": len(staff),
        "outputs": len(own),
        "citations": sum(counts),
        "hIndex": h_index(counts),
        "i10Index": sum(c >= 10 for c in counts),
        "grants": len(awarded),
        "funding": sum(g["value"] for g in awarded),
    }


def take_snapshot(staff: list[str]) -> None:
    facts = json.loads((ROOT / "website" / "dist" / "facts.json").read_text())
    school = next(s for s in facts["schools"] if s["id"] == SCHOOL_ID)
    want = {k: school[k] for k in FIGURES}
    outs, grants = ledger()
    got = figures(outs, grants, staff)
    if got != want:
        sys.exit(f"the ledger gives {got}, facts.json {want}: try again after the next build")
    cited = citations(outs)
    keep = ("id", "title", "subtitle", "date", "publishedAt", "authors", "preset", "doi")
    snap = {
        "taken": datetime.now().astimezone().isoformat(timespec="seconds"),
        "head": subprocess.run(
            ["git", "-C", str(ROOT), "rev-parse", "HEAD"], check=True, capture_output=True, text=True
        ).stdout.strip(),
        "school": school,
        "researchers": [
            {k: r[k] for k in ("id", "name", "outputs", "citations", "hIndex")}
            for r in facts["researchers"]
            if r["name"] in staff
        ],
        "outputs": [
            {
                **{k: (str(o[k]) if k in ("date", "publishedAt", "doi") else o.get(k)) for k in keep},
                "citations": cited.get(str(o["doi"]), 0),
            }
            for o in outs
            if o.get("school") == SCHOOL
        ],
        "grants": [
            {**g, "date": str(g["date"])} for g in grants if any(n in staff for n in g["grantees"])
        ],
    }
    SNAP.parent.mkdir(parents=True, exist_ok=True)
    SNAP.write_text(json.dumps(snap, indent=1) + "\n")


def when(o: dict) -> tuple:
    return (str(o["date"]), str(o.get("publishedAt") or ""), o["id"])


def main() -> None:
    staff_rows = roster()
    staff = [p["name"] for p in staff_rows]
    if "--snapshot" in sys.argv:
        take_snapshot(staff)
    snap = json.loads(SNAP.read_text())
    want = {k: snap["school"][k] for k in FIGURES}
    own = sorted(snap["outputs"], key=when)
    d0 = date.fromisoformat(own[0]["date"])
    d1 = date.fromisoformat(own[-1]["date"])
    day = lambda o: (date.fromisoformat(o["date"]) - d0).days  # noqa: E731

    index = {n: i for i, n in enumerate(staff)}
    matters = [
        [
            day(o),
            o["title"],
            FORMS[o["preset"]],
            o["citations"],
            sorted(index[n] for n in o["authors"] if n in index),
            len(o["authors"]),
        ]
        for o in own
    ]

    weeks = []
    for o in own:
        w = day(o) // 7
        while len(weeks) <= w:
            a = d0 + timedelta(days=7 * len(weeks))
            weeks.append(
                {"from": a.isoformat(), "to": min(a + timedelta(days=6), d1).isoformat(), "count": 0}
            )
        weeks[w]["count"] += 1

    signed = [0] * len(staff)
    joint: dict[tuple[int, int], int] = {}
    one = more = outside = 0
    for o in own:
        a = sorted(index[n] for n in o["authors"] if n in index)
        for i in a:
            signed[i] += 1
        for pair in itertools.combinations(a, 2):
            joint[pair] = joint.get(pair, 0) + 1
        if len(o["authors"]) > 1:
            more += 1
        elif len(o["authors"]) == 1:
            one += 1
        if any(n not in index for n in o["authors"]):
            outside += 1

    schemes = {
        s["id"]: s for s in yaml.safe_load((ROOT / "canon" / "grants.yml").read_text())["schemes"]
    }
    site = {r["name"]: r for r in snap["researchers"]}
    data = {
        "head": snap["head"],
        "taken": snap["taken"],
        "facts": want,
        "start": d0.isoformat(),
        "end": d1.isoformat(),
        "days": (d1 - d0).days + 1,
        "matters": matters,
        "weeks": weeks,
        "people": [
            {
                "id": p["id"],
                "name": p["name"],
                "title": p["title"],
                "signed": signed[i],
                "outputs": site[p["name"]]["outputs"],
            }
            for i, p in enumerate(staff_rows)
        ],
        "pairs": sorted([i, j, n] for (i, j), n in joint.items()),
        "signed": {"one": one, "more": more, "outside": outside},
        "awards": [
            {
                "date": g["date"],
                "value": g["value"],
                "kind": schemes[g["scheme"]]["kind"],
                "scheme": schemes[g["scheme"]]["name"],
                "grantees": g["grantees"],
            }
            for g in sorted(snap["grants"], key=lambda g: (g["date"], g["id"]))
        ],
    }
    assert len(matters) == want["outputs"] == sum(w["count"] for w in weeks)
    assert sum(m[3] for m in matters) == want["citations"]
    assert sum(m[3] >= 10 for m in matters) == want["i10Index"]
    assert sum(a["value"] for a in data["awards"]) == want["funding"]
    assert len(data["awards"]) == want["grants"]
    (HERE / "data.json").write_text(json.dumps(data, separators=(",", ":")) + "\n")
    print(snap["taken"], want)
    print("days:", data["days"], d0, d1)
    print("weeks:", ", ".join(f"{w['from']}..{w['to']} {w['count']}" for w in weeks))
    print("people:", [(p["name"], p["signed"], p["outputs"]) for p in data["people"]])
    print("pairs:", [(staff[i], staff[j], n) for i, j, n in data["pairs"]])
    print("signed:", data["signed"])
    print("awards:", [(a["date"], a["value"], a["scheme"], a["kind"]) for a in data["awards"]])
    top = sorted(enumerate(matters, 1), key=lambda m: -m[1][3])[:16]
    for n, m in top:
        print(f"  no. {n} cited {m[3]}: {m[1]} ({m[2]}, day {m[0]})")
    dist: dict[int, int] = {}
    for m in matters:
        dist[m[3]] = dist.get(m[3], 0) + 1
    print("cited:", sorted(dist.items()))


if __name__ == "__main__":
    main()
