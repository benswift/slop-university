#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.12"
# dependencies = ["pyyaml"]
# ///
"""Precompute Dr Bram Ntuli's h-index race for scenes.js into data.json.

Counts citations as website/src/lib/citations.ts does: each output whose
`cites:` holds one of his DOIs is one citation of it, every preset and
self-citations included, dated by the citing output's publishedAt. Outputs
published after website/dist/facts.json was built are left out, so the race
ends on the figures the video says, and the script stops if they differ.

    gen.py     # writes data.json beside this file
"""

import json
from datetime import UTC, datetime, timedelta, timezone
from pathlib import Path

import yaml

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
OUTPUTS = ROOT / "website" / "src" / "content" / "outputs"
FACTS = ROOT / "website" / "dist" / "facts.json"
WHO = "bram-ntuli"
AEST = timezone(timedelta(hours=10))


def when(o: dict) -> datetime:
    """When an output came out, in UTC (a date alone is midnight in Canberra)."""
    p = o.get("publishedAt") or o["date"]
    t = p if isinstance(p, datetime) else datetime.fromisoformat(str(p))
    return (t if t.tzinfo else t.replace(tzinfo=AEST)).astimezone(UTC)


def h_index(counts: list[int]) -> int:
    s = sorted(counts, reverse=True)
    h = 0
    while h < len(s) and s[h] >= h + 1:
        h += 1
    return h


def main() -> None:
    facts = json.loads(FACTS.read_text())
    me = next(r for r in facts["researchers"] if r["id"] == WHO)
    built = datetime.fromtimestamp(FACTS.stat().st_mtime, UTC)
    ledger = [
        {**yaml.safe_load(f.read_text()), "id": f.stem} for f in sorted(OUTPUTS.glob("*.yml"))
    ]
    ledger = [o for o in ledger if when(o) <= built]
    mine = sorted((o for o in ledger if me["name"] in o["authors"]), key=when)
    index = {o["doi"]: k for k, o in enumerate(mine)}
    events = [(when(o), 0, k) for k, o in enumerate(mine)]
    events += [(when(o), 1, index[d]) for o in ledger for d in o.get("cites") or [] if d in index]
    events.sort()
    counts = [0] * len(mine)
    for _, kind, k in events:
        counts[k] += kind
    final = {
        "outputs": len(mine),
        "citations": sum(counts),
        "hIndex": h_index(counts),
        "i10Index": sum(c >= 10 for c in counts),
    }
    want = {k: me[k] for k in final}
    if final != want:
        raise SystemExit(f"ledger {final} != facts.json {want}")
    out = {
        "built": built.replace(tzinfo=None).isoformat(timespec="seconds"),
        "final": final,
        "papers": [
            {"id": o["id"], "title": o["title"], "date": str(o["date"])} for o in mine
        ],
        # [UTC time, 0 = published / 1 = cited, paper index], in time order
        "events": [[t.replace(tzinfo=None).isoformat(timespec="seconds"), kind, k] for t, kind, k in events],
    }
    (HERE / "data.json").write_text(json.dumps(out, separators=(",", ":")) + "\n")
    print(final, len(events), "events")


main()
