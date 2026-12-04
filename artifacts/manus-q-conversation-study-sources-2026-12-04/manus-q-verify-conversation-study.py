#!/usr/bin/env python3
"""Validate the public, curated conversation-source extract."""
import json
import re
import sys
from datetime import datetime
from pathlib import Path

DATA = Path(__file__).with_name("manus-q-conversation-study-records.json")
EXPECTED_SUBJECTS = {
    "독서와 작문", "영어Ⅱ", "물리학Ⅰ", "정치", "생명과학Ⅰ", "미적분Ⅰ"
}
EMAIL = re.compile(r"[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}")
URL = re.compile(r"https?://\S+", re.I)
LOCAL_PATH = re.compile(r"(?<!\S)/(?:workspace|home/ubuntu)/\S+", re.I)
PHONE = re.compile(r"(?<!\d)(?:\+?82[- ]?)?0?10[- ]?\d{3,4}[- ]?\d{4}(?!\d)")


def fail(message: str) -> None:
    print(f"FAIL: {message}", file=sys.stderr)
    raise SystemExit(1)


def main() -> None:
    try:
        payload = json.loads(DATA.read_text(encoding="utf-8"))
    except Exception as exc:
        fail(f"JSON parse error: {exc}")

    records = payload.get("records")
    if payload.get("schema_version") != 1 or not isinstance(records, list):
        fail("unexpected schema")
    if payload.get("record_count") != len(records) or len(records) != 124:
        fail(f"record count mismatch: {len(records)}")

    previous = None
    text_parts = []
    for row in records:
        try:
            stamp = datetime.strptime(row["timestamp_kst"], "%Y-%m-%d %H:%M:%S")
        except Exception:
            fail(f"invalid timestamp: {row.get('timestamp_kst')}")
        if previous and stamp < previous:
            fail("records are not chronological")
        previous = stamp
        if row.get("evidence_status") != "conversation_report_not_independently_verified":
            fail("missing non-verification status")
        if row.get("source_archive_line_start", 0) < 1 or row.get("source_archive_line_end", 0) < row["source_archive_line_start"]:
            fail("invalid source line range")
        if not set(row.get("subject_mentions", [])) <= EXPECTED_SUBJECTS:
            fail("unexpected subject label")
        text_parts.append(row.get("text", ""))

    all_text = "\n".join(text_parts)
    for label, pattern in (("email", EMAIL), ("URL", URL), ("local path", LOCAL_PATH), ("phone", PHONE)):
        match = pattern.search(all_text)
        if match:
            fail(f"public text contains {label}: {match.group(0)}")

    print(f"PASS: {len(records)} source-message excerpts; chronology, provenance, status and privacy checks passed")


if __name__ == "__main__":
    main()
