#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.12"
# dependencies = ["pyyaml"]
# ///
"""The University's outputs by day, by hour and by kind, as data.json for
scenes.js to draw.

    ./data.py        # from this directory; writes data.json beside it

One record per output in website/src/content/outputs/ published up to CUTOFF
(the newest output in the facts.json build the film quotes): its calendar day
and hour from `publishedAt`, in the offset it was published in (the
University keeps Canberra's calendar), and its kind from `preset`, labelled
as the site labels it (website/src/lib/preset-labels.json). The totals are
checked against that build's figures, copied into FACTS below, since
website/dist/facts.json is rebuilt as later outputs land.
"""

import json
from collections import Counter
from datetime import date, datetime
from pathlib import Path

import yaml

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
OUTPUTS = ROOT / "website" / "src" / "content" / "outputs"
LABELS = ROOT / "website" / "src" / "lib" / "preset-labels.json"
CUTOFF = datetime.fromisoformat("2026-12-07T22:14:56+11:00")
# website/dist/facts.json `university`, as built at 22:16 on 7 December 2026
FACTS = {
    "outputs": 3980,
    "outputsPerFte": 94.76190476190476,
    "academicFte": 42,
    "first": "2026-07-04",
    "byPreset": {
        "video-explainer": 30,
        "video-promo": 28,
        "questions-on-notice": 27,
        "brochure": 414,
        "consultation-paper": 20,
        "research-poster": 1424,
        "strategy": 98,
        "impact-report": 101,
        "paper": 1402,
        "marketing-poster": 402,
        "submission": 23,
        "thesis": 11,
    },
}


def load() -> list[tuple[datetime, str, str]]:
    outs = []
    for f in sorted(OUTPUTS.glob("*.yml")):
        d = yaml.safe_load(f.read_text())
        at = d["publishedAt"]
        if isinstance(at, str):
            at = datetime.fromisoformat(at)
        if at <= CUTOFF:
            outs.append((at, d["preset"], f.stem))
    return sorted(outs)


def main() -> None:
    outs = load()
    labels = json.loads(LABELS.read_text())
    kinds = Counter(p for _, p, _ in outs)
    assert len(outs) == FACTS["outputs"], len(outs)
    assert dict(kinds) == FACTS["byPreset"], kinds
    first = date.fromisoformat(FACTS["first"])
    assert outs[0][0].date() == first
    last = outs[-1][0].date()

    # kinds, most first; each output's place within its kind, day and hour
    order = sorted(kinds, key=lambda p: (-kinds[p], labels[p]))
    seen_day, seen_hour, seen_kind = Counter(), Counter(), Counter()
    day, hour, kind, in_day, in_hour, in_kind, frac = [], [], [], [], [], [], []
    for at, preset, _ in outs:
        d = (at.date() - first).days
        k = order.index(preset)
        day.append(d)
        hour.append(at.hour)
        kind.append(k)
        in_day.append(seen_day[d])
        in_hour.append(seen_hour[at.hour])
        in_kind.append(seen_kind[k])
        seen_day[d] += 1
        seen_hour[at.hour] += 1
        seen_kind[k] += 1
        # when in its day it came out, 0..1 of the day's clock
        frac.append(round((at.hour * 3600 + at.minute * 60 + at.second) / 86400, 5))

    ndays = (last - first).days + 1
    per_day = [seen_day[d] for d in range(ndays)]
    per_hour = [seen_hour[h] for h in range(24)]
    busy_day = max(range(ndays), key=lambda d: (per_day[d], -d))
    busy_hour = max(range(24), key=lambda h: (per_hour[h], -h))
    data = {
        "first": first.isoformat(),
        "last": last.isoformat(),
        "days": ndays,
        "outputs": FACTS["outputs"],
        "outputsPerFte": FACTS["outputsPerFte"],
        "academicFte": FACTS["academicFte"],
        "perDay": per_day,
        "perHour": per_hour,
        "busyDay": busy_day,
        "busyHour": busy_hour,
        "kinds": [{"preset": p, "label": labels[p], "count": kinds[p]} for p in order],
        "day": day,
        "hour": hour,
        "kind": kind,
        "inDay": in_day,
        "inHour": in_hour,
        "inKind": in_kind,
        "frac": frac,
    }
    (HERE / "data.json").write_text(json.dumps(data, separators=(",", ":")))
    print(
        f"{len(outs)} outputs over {ndays} days, {first} to {last}; busiest day "
        f"{date.fromordinal(first.toordinal() + busy_day)} ({per_day[busy_day]}), "
        f"busiest hour {busy_hour}:00 ({per_hour[busy_hour]}), quietest hour "
        f"{min(per_hour)}"
    )


if __name__ == "__main__":
    main()
