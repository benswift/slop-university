#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.12"
# dependencies = ["pytest", "typer"]
# ///
"""Unit checks for the publish pipeline's dead-man check.

`problems()` is pure by design so the interesting cases can be asserted here
rather than by stopping a live timer and waiting an hour.
"""

from __future__ import annotations

import datetime as dt
import importlib.util
import itertools
from pathlib import Path

import pytest

ROOT = Path(__file__).parent.parent
SPEC = importlib.util.spec_from_file_location(
    "publish_check", ROOT / "ops" / "publish-check.py"
)
assert SPEC and SPEC.loader
publish_check = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(publish_check)

NOW = dt.datetime(2026, 9, 16, 12, 0, tzinfo=dt.UTC)
ARMED = {"slop-publish-gen@1.timer": None, "slop-publish-land.timer": None}
LIMIT = 14 * 3600.0


def ago(**kwargs: float) -> dt.datetime:
    return NOW - dt.timedelta(**kwargs)


def found(**overrides) -> list[str]:
    kwargs = {
        "now": NOW,
        "newest_publish": ago(minutes=20),
        "stopped_for": ARMED,
        "max_age": LIMIT,
    }
    kwargs.update(overrides)
    return publish_check.problems(**kwargs)


def test_healthy_pipeline_is_silent():
    assert found() == []


def test_a_landing_inside_the_limit_passes():
    assert found(newest_publish=ago(hours=13, minutes=55)) == []


def test_a_stalled_pipeline_is_reported():
    result = found(newest_publish=ago(hours=15))
    assert len(result) == 1
    assert "nothing has landed for 15.0h" in result[0]


def test_a_stopped_timer_past_grace_is_reported():
    result = found(
        stopped_for={
            "slop-publish-gen@1.timer": 2 * 3600,
            "slop-publish-land.timer": None,
        }
    )
    assert len(result) == 1
    assert "slop-publish-gen@1.timer has been stopped for 2.0h" in result[0]
    assert "systemctl --user start" in result[0]


def test_a_brief_pause_is_not_an_outage():
    # The stop-edit-start cycle AGENTS.md prescribes must not page.
    assert (
        found(
            stopped_for={
                "slop-publish-gen@1.timer": 15 * 60,
                "slop-publish-land.timer": 15 * 60,
            }
        )
        == []
    )


def test_both_timers_stopped_are_reported_separately():
    result = found(
        stopped_for={
            "slop-publish-gen@1.timer": 2 * 3600,
            "slop-publish-land.timer": 2 * 3600,
        }
    )
    assert len(result) == 2


def test_a_stopped_timer_is_caught_before_the_stall_shows():
    # The point of watching the timers at all: a stop is visible within the
    # hour, where the freshness limit would not notice for six.
    result = found(
        newest_publish=ago(minutes=20),
        stopped_for={
            "slop-publish-gen@1.timer": 90 * 60,
            "slop-publish-land.timer": None,
        },
    )
    assert len(result) == 1


def test_an_empty_corpus_is_reported_once():
    assert found(newest_publish=None) == ["main carries no publish commit at all"]


def test_an_empty_corpus_still_reports_a_stopped_timer():
    result = found(
        newest_publish=None,
        stopped_for={
            "slop-publish-gen@1.timer": 2 * 3600,
            "slop-publish-land.timer": None,
        },
    )
    assert len(result) == 2


def every(hours: float, count: int = 12) -> list[dt.datetime]:
    return [NOW + dt.timedelta(hours=hours * i) for i in range(count)]


def test_a_four_hourly_generator_allows_three_ticks_plus_slack():
    # Land at 16:00, social posts at 20:00 and 00:00, land again from 04:00.
    assert publish_check.stall_limit(every(4)) == 14 * 3600


def test_the_limit_follows_a_cadence_change():
    assert publish_check.stall_limit(every(1)) == 5 * 3600


def test_an_uneven_schedule_is_sized_by_its_widest_span():
    # 08:00, 12:00, 16:00 and 20:00 daily: a span across the night, such as
    # 12:00 to 08:00, is 20h against the daytime 12h.
    ticks = [
        NOW.replace(hour=0) + dt.timedelta(days=day, hours=hour)
        for day in range(4)
        for hour in (8, 12, 16, 20)
    ]
    assert publish_check.stall_limit(ticks) == (20 + 2) * 3600


def test_too_few_ticks_to_size_a_limit_is_an_error():
    with pytest.raises(ValueError):
        publish_check.stall_limit(every(4, count=3))


def test_calendar_ticks_expands_a_spec():
    ticks = publish_check.calendar_ticks(["*-*-* 00/4:00:00"], iterations=6)
    assert len(ticks) == 6
    assert {b - a for a, b in itertools.pairwise(ticks)} == {dt.timedelta(hours=4)}


def test_the_live_generator_timer_sizes_a_limit():
    specs = publish_check.calendar_specs(publish_check.GENERATOR_TIMER)
    assert specs
    assert (
        publish_check.stall_limit(publish_check.calendar_ticks(specs))
        > publish_check.SLACK
    )


def test_an_unknown_timer_has_no_schedule():
    assert publish_check.calendar_specs("slop-does-not-exist.timer") == []


@pytest.mark.parametrize(
    ("seconds", "expected"), [(45, "45s"), (30 * 60, "30m"), (6 * 3600, "6.0h")]
)
def test_format_age_reads_naturally_at_each_scale(seconds, expected):
    assert publish_check.format_age(seconds) == expected


def test_newest_publish_reads_this_checkout():
    # Not a fixture: the corpus is the thing being measured, and a wrong
    # ref or a wrong --grep would return None here rather than a date.
    newest = publish_check.newest_publish()
    assert newest is not None
    assert newest.tzinfo is not None


def test_an_unknown_timer_reads_as_stopped_not_armed():
    # Fail closed: a renamed unit must not read as healthy.
    assert publish_check.timer_stopped_for("slop-does-not-exist.timer") is not None


if __name__ == "__main__":
    raise SystemExit(pytest.main([__file__, "-q"]))
