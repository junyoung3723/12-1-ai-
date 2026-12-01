#!/usr/bin/env python3
"""Validate vocabulary.json against PR #15 source data (stdlib only)."""
import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
SOURCE = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(
    "/workspace/exam2-issue13-work/artifacts/pickle-hanbyeol-exam2-integrated-src"
)
data = json.loads((HERE / "vocabulary.json").read_text(encoding="utf-8"))
assert data["schema_version"] == "1.0.0"
assert data["provenance"]["textbook_mapping"].startswith("미확인")
seen_subjects, seen_ids, total = set(), set(), 0
for subj in data["subjects"]:
    assert subj["id"] not in seen_subjects, subj["id"]
    seen_subjects.add(subj["id"])
    assert subj["terms"], subj["id"]
    for term in subj["terms"]:
        total += 1
        assert term["id"] not in seen_ids, term["id"]
        seen_ids.add(term["id"])
        assert term["term"].strip() and term["definition"].strip()
        assert term["textbook_page_status"] == "미확인", term["id"]
        ref = term["source_ref"]
        source = json.loads((SOURCE / ref["file"]).read_text(encoding="utf-8"))
        cards = source.get("cards", []) + source.get("quiz", [])
        assert any(c.get("id") == ref["card_id"] for c in cards), (term["id"], ref)
        # Public deliverable must not contain obvious contact identifiers.
        blob = json.dumps(term, ensure_ascii=False)
        assert not re.search(r"[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}|\b01[016789]-\d{3,4}-\d{4}\b", blob), term["id"]
assert seen_subjects == {"kor", "phys", "pol", "eng", "bio", "calc"}
assert total == 30, total
print(f"PASS: {len(seen_subjects)} subjects, {total} entries; all source card IDs resolve; textbook mappings explicitly unverified; no obvious email/phone patterns.")
