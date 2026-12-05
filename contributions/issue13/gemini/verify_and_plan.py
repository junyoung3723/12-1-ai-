#!/usr/bin/env python3
"""Validate gemini supplemental data and create a generic deadline-first plan."""
import json
import math
from datetime import date
from pathlib import Path

DATA = Path(__file__).with_name("day3_supplement.json")


def backward_plan(exam_date, available_days, capacity, tasks):
    """Place prerequisite-respecting tasks as late as possible; report overflow."""
    deadline = date.fromisoformat(exam_date)
    days = sorted({date.fromisoformat(d) for d in available_days if date.fromisoformat(d) < deadline})
    if capacity <= 0 or not days:
        raise ValueError("positive capacity and at least one pre-exam study day are required")
    by_id = {t["id"]: t for t in tasks}
    if len(by_id) != len(tasks):
        raise ValueError("task IDs must be unique")
    for task in tasks:
        if int(task["minutes"]) <= 0:
            raise ValueError("task minutes must be positive")
        if any(dep not in by_id for dep in task.get("prerequisites", [])):
            raise ValueError("unknown prerequisite")
    # Stable topological ordering; cycles are an explicit input error.
    remaining = set(by_id)
    ordered = []
    while remaining:
        ready = [by_id[k] for k in sorted(remaining) if set(by_id[k].get("prerequisites", [])) <= {x["id"] for x in ordered}]
        if not ready:
            raise ValueError("prerequisite cycle")
        for task in ready:
            ordered.append(task)
            remaining.remove(task["id"])
    loads = {d: 0 for d in days}
    placed = {}
    unscheduled = []
    # Place dependents first, leaving earlier days for their prerequisites.
    dependents = {key: [] for key in by_id}
    for task in tasks:
        for parent in task.get("prerequisites", []):
            dependents[parent].append(task["id"])
    for task in reversed(ordered):
        earliest_dependent = min((placed[c] for c in dependents[task["id"]] if c in placed), default=deadline)
        # Prerequisites must land strictly before their dependent task.
        candidates = [d for d in reversed(days) if d < earliest_dependent and loads[d] + int(task["minutes"]) <= capacity]
        if candidates:
            chosen = candidates[0]
            loads[chosen] += int(task["minutes"])
            placed[task["id"]] = chosen
        else:
            unscheduled.append(task)
    schedule = []
    for d in days:
        todays = [t for t in tasks if placed.get(t["id"]) == d]
        if todays:
            schedule.append({"date": d.isoformat(), "tasks": todays, "minutes": loads[d]})
    warnings = ["Some tasks could not be scheduled; reduce work or add capacity/days." ] if unscheduled else []
    return {"schedule": schedule, "unscheduled": unscheduled, "warnings": warnings}


def run_checks():
    data = json.loads(DATA.read_text(encoding="utf-8"))
    assert data["schema_version"] == 1 and len(data["items"]) == 5
    assert all(x["kind"] == "original_practice" and "교재 문항 아님" in x["source_label"] for x in data["items"])
    got = {x["id"]: x["answer"] for x in data["items"]}
    assert math.isclose(got["gem-bio-hw-01"]["p"] + got["gem-bio-hw-01"]["q"], 1)
    assert math.isclose(got["gem-bio-hw-01"]["p"]**2 + got["gem-bio-hw-01"]["heterozygote_2pq"] + got["gem-bio-hw-01"]["q"]**2, 1)
    assert got["gem-bio-hw-02"]["A_count"] + got["gem-bio-hw-02"]["a_count"] == got["gem-bio-hw-02"]["allele_copies"]
    # Independent recomputation of all calculus answers.
    assert (0.5 * 2**2 - 2) - 0 == got["gem-calc-int-01"]["signed_integral"]
    assert got["gem-calc-int-01"]["geometric_area"] == 1
    assert 0.5 * 3**2 - 3 == got["gem-calc-int-02"]["displacement"]
    assert 0.5 + 2 == got["gem-calc-int-02"]["distance"]
    vals = {x: x**3 - 3*x for x in [-2, -1, 1, 2]}
    assert max(vals.values()) == got["gem-calc-opt-01"]["maximum"]["value"]
    assert min(vals.values()) == got["gem-calc-opt-01"]["minimum"]["value"]
    plan = backward_plan("2026-12-09", ["2026-12-06", "2026-12-07", "2026-12-08"], 60, [
        {"id": "learn", "subject": "미적분Ⅰ", "label": "개념", "minutes": 30},
        {"id": "retrieve", "subject": "미적분Ⅰ", "label": "인출", "minutes": 30, "prerequisites": ["learn"]},
        {"id": "extra", "subject": "생명과학Ⅰ", "label": "복습", "minutes": 70}
    ])
    assert len(plan["schedule"]) == 2 and len(plan["unscheduled"]) == 1
    dates = {t["id"]: date.fromisoformat(day["date"]) for day in plan["schedule"] for t in day["tasks"]}
    assert dates["learn"] < dates["retrieve"]
    assert all(day["minutes"] <= 60 for day in plan["schedule"])
    print("PASS: 5 data items; 2 Hardy-Weinberg/allele checks; 3 calculus recomputations; planner capacity, overflow, prerequisites.")


if __name__ == "__main__":
    run_checks()
