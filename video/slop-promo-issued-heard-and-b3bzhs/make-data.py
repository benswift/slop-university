#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.12"
# dependencies = ["pyyaml"]
# ///
"""Write data.json for scenes.js: every Department of Policy Settings document
on the ledger (consultation papers, submissions, answers to questions on
notice), each with its preset and its publishedAt, in order. The finale lands
each on its own date. Checks the ledger's counts agree with facts.json's
university.byPreset, the counts the video says."""

import json
from datetime import datetime
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[2]
PRESETS = ["consultation-paper", "submission", "questions-on-notice"]

docs = []
for f in sorted((ROOT / "website/src/content/outputs").glob("*.yml")):
    d = yaml.safe_load(f.read_text())
    if d.get("preset") in PRESETS:
        docs.append((datetime.fromisoformat(str(d["publishedAt"])), d["preset"], f.stem))
docs.sort()

facts = json.loads((ROOT / "website/dist/facts.json").read_text())["university"]["byPreset"]
for p in PRESETS:
    n = sum(1 for _, q, _ in docs if q == p)
    assert n == facts[p], (p, n, facts[p])

t0 = docs[0][0].replace(hour=0, minute=0, second=0)
end = docs[-1][0]
out = {
    "start": t0.date().isoformat(),
    "days": (end.replace(hour=0, minute=0, second=0) - t0).days + 1,
    "counts": {p: facts[p] for p in PRESETS},
    "docs": [
        {"day": round((t - t0).total_seconds() / 86400, 4), "preset": PRESETS.index(p), "id": i}
        for t, p, i in docs
    ],
}
(Path(__file__).parent / "data.json").write_text(json.dumps(out, indent=1) + "\n")
print(out["start"], out["days"], out["counts"], docs[0][2], docs[-1][2])
