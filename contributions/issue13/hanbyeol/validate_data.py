#!/usr/bin/env python3
"""Validate issue 13 day-one retrieval supplement; no external dependencies."""
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
DATA = json.loads((HERE / "day1_retrieval.json").read_text(encoding="utf-8"))


def validate(data):
    assert data["schema"] == "exam2.retrieval.v1"
    assert {c["subject"] for c in data["cards"]} == {"독서와작문", "물리학Ⅰ"}
    assert len(data["cards"]) == 12
    assert len(data["recall_items"]) == 6
    all_items = data["cards"] + data["recall_items"]
    ids = [x["id"] for x in all_items]
    assert len(ids) == len(set(ids)), "duplicate IDs"
    required = {"id", "subject", "unit", "source_basis", "q", "a", "source_vs_explanation"}
    for c in data["cards"]:
        assert required <= c.keys(), (c.get("id"), required - c.keys())
        assert c["subject"] in ("독서와작문", "물리학Ⅰ")
        assert c["q"].strip() and c["a"].strip()
        assert c["source_vs_explanation"].strip()
        # Guard against accidentally embedding private source transcripts or identities.
        text = json.dumps(c, ensure_ascii=False)
        assert "@" not in text and "010-" not in text
    assert "AI explanatory material" in data["provenance"]["source_vs_explanation"]
    for r in data["recall_items"]:
        assert {"id", "subject", "prompt", "expected", "hint", "source_basis", "label"} <= r.keys()
        assert r["label"] == "AI 작성 인출 문항"
    return len(data["cards"]), len(data["recall_items"])


if __name__ == "__main__":
    cards, recalls = validate(DATA)
    print(f"PASS: {cards} schema-valid cards; {recalls} schema-valid recall prompts; unique IDs; privacy guard passed")
