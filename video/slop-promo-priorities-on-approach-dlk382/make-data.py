#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.12"
# dependencies = ["pyyaml"]
# ///
"""data.json for this video's scenes (scenes.js), from the outputs ledger.

    video/slop-promo-priorities-on-approach-dlk382/make-data.py --snapshot # read the ledger, then write
    video/slop-promo-priorities-on-approach-dlk382/make-data.py            # write again from the snapshot

The site's numbers move every time an output lands, so the video is made from
one moment. `--snapshot` reads the outputs and grants entries in the working
tree (what the site build reads), works out the School's figures the way
website/src/pages/facts.json.ts does, and stops unless they equal
website/dist/facts.json's; then it saves what it read to
video/out/<id>/snapshot.json (not committed). A run without the flag reads
that file and never the ledger, so the subjects can be retuned without the
numbers moving. data.json is the record of the moment.

What it writes:

- `facts`: the School's figures, facts.json's.
- `subjects`: the priority register. Each subject is one word family (SUBJECTS
  below), matched as whole words in an output's title, subtitle and topic with
  the University's own unit names removed first (so the Strategic Drift Survey
  is not a survey and Futures in Committee is not a committee). An output
  counts once for every subject it names. `cum[d]` is the subject's running
  count at the end of day d, by the entry's `date`, which is how the site
  dates an output.
- `outputs`: [day, short title, [subject indices]] in publication order, for
  the titles the register flashes.
- `daily`, `months`: outputs per day and per calendar month.
- `people`, `pairs`: the School's researchers and, for each pair, the School
  outputs they both sign.
- `awards`: the grants and prizes whose grantees include one of them, as the
  site's funding figure counts them, in date order.
"""

import itertools
import json
import re
import subprocess
import sys
from datetime import date, datetime
from pathlib import Path

import yaml

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
SCHOOL = "School of Emergent Priorities"
SCHOOL_ID = "emergent-priorities"
OUTPUTS = "website/src/content/outputs"
GRANTS = "website/src/content/grants"
SNAP = HERE.parent / "out" / HERE.name / "snapshot.json"
FIGURES = ["researchers", "outputs", "citations", "hIndex", "i10Index", "grants", "funding"]

# the register's subjects: a label and the word family that names it
SUBJECTS = [
    ("Counts", r"count(s|ed|ing)?"),
    ("Scores", r"scor(e|es|ed|ing)"),
    ("Households", r"households?"),
    ("Signs", r"sign(s|age)?"),
    ("Logs", r"log(s|ged|ging|book|books)?"),
    ("Audits", r"audit(s|ed|ing)?"),
    ("Records", r"record(s|ed|ing)?"),
    ("Rules", r"rules?"),
    ("Surveys", r"survey(s|ed|ing)?"),
    ("Taxonomies", r"taxonom(y|ies)"),
    ("Campaigns", r"campaigns?"),
    ("Clubs", r"clubs?"),
    ("Councils", r"councils?"),
    ("Registers", r"registers?"),
    ("Rosters", r"roster(s|ed|ing)?"),
    ("Apps", r"apps?"),
    ("Rooms", r"rooms?"),
    ("Replications", r"replicat(e|es|ed|ing|ion|ions)"),
    ("Thresholds", r"thresholds?"),
    ("Committees", r"committees?"),
    ("Queues", r"queu(e|es|ed|ing|eing)"),
    ("Bookings", r"book(ing|ings|ed)"),
    ("Maturity models", r"maturity"),
    ("Forecasts", r"forecast(s|ed|ing)?"),
]


def ledger() -> tuple[list[dict], list[dict]]:
    """The outputs and grants entries in the working tree."""

    def read(rel: str) -> list[dict]:
        rows = []
        for p in sorted((ROOT / rel).glob("*.yml")):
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


def figures(outs: list[dict], grants: list[dict], staff: list[str]) -> dict:
    """The School's figures as website/src/pages/facts.json.ts counts them."""
    cited: dict[str, int] = {}
    for o in outs:
        for doi in o.get("cites") or []:
            cited[str(doi)] = cited.get(str(doi), 0) + 1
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
    keep = ("id", "title", "subtitle", "topic", "date", "publishedAt", "authors", "preset", "doi")
    snap = {
        "taken": datetime.now().astimezone().isoformat(timespec="seconds"),
        "head": subprocess.run(
            ["git", "-C", str(ROOT), "rev-parse", "HEAD"], check=True, capture_output=True, text=True
        ).stdout.strip(),
        "school": school,
        "schools": [{k: s[k] for k in ["id", "name", *FIGURES]} for s in facts["schools"]],
        "outputs": [
            {k: (str(o[k]) if k in ("date", "publishedAt", "doi") else o.get(k)) for k in keep}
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
    grants = snap["grants"]
    own = sorted(snap["outputs"], key=when)
    d0 = date.fromisoformat(str(own[0]["date"]))
    d1 = date.fromisoformat(str(own[-1]["date"]))
    days = (d1 - d0).days + 1
    day = lambda o: (date.fromisoformat(str(o["date"])) - d0).days  # noqa: E731

    # the University's own unit names are not subjects
    canon = yaml.safe_load((ROOT / "canon" / "schools.yml").read_text())
    names = sorted(
        {it["name"] for v in canon.values() if isinstance(v, list) for it in v if "name" in it}
        | {"Slop University"},
        key=len,
        reverse=True,
    )

    def words(o: dict) -> str:
        t = " ".join(str(o.get(k) or "") for k in ("title", "subtitle", "topic"))
        for n in names:
            t = t.replace(n, " ")
        return t.lower()

    pats = [re.compile(rf"(?<![a-z\-])(?:{rx})(?![a-z])") for _, rx in SUBJECTS]
    rows = []
    cum = [[0] * days for _ in SUBJECTS]
    for o in own:
        w = words(o)
        hit = [k for k, p in enumerate(pats) if p.search(w)]
        for k in hit:
            cum[k][day(o)] += 1
        rows.append([day(o), o["title"], hit])
    for c in cum:
        for d in range(1, days):
            c[d] += c[d - 1]

    daily = [0] * days
    for o in own:
        daily[day(o)] += 1
    months = []
    for o in own:
        d = date.fromisoformat(str(o["date"]))
        if not months or months[-1]["ym"] != d.strftime("%Y-%m"):
            months.append(
                {"ym": d.strftime("%Y-%m"), "label": d.strftime("%B"), "day": day(o), "outputs": 0}
            )
        months[-1]["outputs"] += 1

    index = {n: i for i, n in enumerate(staff)}
    joint: dict[tuple[int, int], int] = {}
    signed = [0] * len(staff)
    for o in own:
        a = sorted(index[n] for n in o["authors"] if n in index)
        for i in a:
            signed[i] += 1
        for pair in itertools.combinations(a, 2):
            joint[pair] = joint.get(pair, 0) + 1

    awards = sorted(grants, key=lambda g: (g["date"], g["id"]))
    schemes = {
        s["id"]: s for s in yaml.safe_load((ROOT / "canon" / "grants.yml").read_text())["schemes"]
    }

    data = {
        "head": snap["head"],
        "taken": snap["taken"],
        "facts": want,
        "start": d0.isoformat(),
        "end": d1.isoformat(),
        "days": days,
        "subjects": [
            {"label": label, "cum": cum[k], "total": cum[k][-1]}
            for k, (label, _) in enumerate(SUBJECTS)
        ],
        "outputs": rows,
        "daily": daily,
        "months": months,
        "people": [
            {"id": p["id"], "name": p["name"], "title": p["title"], "outputs": signed[i]}
            for i, p in enumerate(staff_rows)
        ],
        "pairs": sorted([i, j, n] for (i, j), n in joint.items()),
        "awards": [
            {
                "day": (date.fromisoformat(str(g["date"])) - d0).days,
                "date": str(g["date"]),
                "value": g["value"],
                "kind": schemes[g["scheme"]]["kind"],
                "scheme": schemes[g["scheme"]]["name"],
            }
            for g in awards
        ],
    }
    assert len(rows) == want["outputs"] and sum(daily) == want["outputs"]
    assert sum(a["value"] for a in data["awards"]) == want["funding"]
    (HERE / "data.json").write_text(json.dumps(data, separators=(",", ":")) + "\n")
    top = sorted(data["subjects"], key=lambda s: -s["total"])[:10]
    print(snap["taken"], want)
    print("register:", ", ".join(f"{s['label']} {s['total']}" for s in top))
    print("months:", ", ".join(f"{m['label']} {m['outputs']}" for m in months))
    best = max(data["pairs"], key=lambda p: p[2])
    print("pairs:", len(data["pairs"]), "most:", staff[best[0]], "and", staff[best[1]], best[2])


if __name__ == "__main__":
    main()
