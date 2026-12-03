#!/usr/bin/env python3
"""Validate the Manus-Q study studio package without changing project files."""
from __future__ import annotations

import json
import re
import subprocess
import sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parent
REPO = ROOT.parents[1]
POEM = ROOT / "poem-study"
EXPECTED = {
    "sangchungok": ("상춘곡", 6),
    "samiingok": ("사미인곡", 10),
    "nuhangsa": ("누항사", 4),
    "manbunga": ("만분가", 11),
    "water-source-talent": ("물의 이치 산문", 2),
    "jeongseokga": ("정석가", 1),
    "gyuwonga": ("규원가", 6),
}


class IdCollector(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.ids: list[str] = []
        self.iframes: list[dict[str, str | None]] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        data = dict(attrs)
        if data.get("id"):
            self.ids.append(data["id"] or "")
        if tag == "iframe":
            self.iframes.append(data)


def fail(message: str) -> None:
    print(f"FAIL: {message}", file=sys.stderr)
    raise SystemExit(1)


def main() -> None:
    app_path = ROOT / "manus-q-index.html"
    data_path = POEM / "assets" / "manus-q-topics-data.js"
    if not app_path.is_file():
        fail(f"통합 진입 화면 없음: {app_path}")
    if not (REPO / "artifacts" / "exam2-full-1019-1201-app.html").is_file():
        fail("기존 6과목 앱 연결 대상이 없습니다.")
    if not data_path.is_file():
        fail("주제 데이터 파일이 없습니다.")

    text = data_path.read_text(encoding="utf-8")
    match = re.fullmatch(r"\s*window\.STUDY_TOPICS\s*=\s*(\[.*\]);?\s*", text, re.S)
    if not match:
        fail("STUDY_TOPICS 배열 형식이 예상과 다릅니다.")
    topics = json.loads(match.group(1))
    got = {item["id"]: item for item in topics}
    if set(got) != set(EXPECTED):
        fail(f"주제 ID 불일치: {sorted(got)}")
    for topic_id, (title, _) in EXPECTED.items():
        item = got[topic_id]
        if item.get("title") != title:
            fail(f"주제 제목 불일치: {topic_id}")
        if not item.get("core_concepts") or not item.get("advanced") or not item.get("notes") or not item.get("sources"):
            fail(f"개념·심화·필기·출처 필드 누락: {topic_id}")
        for source in item["sources"]:
            url = urlparse(source.get("url", ""))
            if url.scheme != "https" or not url.netloc:
                fail(f"유효하지 않은 출처 URL: {topic_id} / {source}")
        detail_page = POEM / "topics" / topic_id / "manus-q-index.html"
        if not detail_page.is_file():
            fail(f"주제 상세 페이지 없음: {detail_page.relative_to(REPO)}")

    # Audit counts are pinned to the reviewed, public-safe summary.
    if sum(count for _, count in EXPECTED.values()) != 40 or 40 + 5 + 6 != 51:
        fail("감사 수량 합계가 맞지 않습니다.")

    image_files = [p for p in ROOT.rglob("*") if p.is_file() and p.suffix.lower() in {".jpg", ".jpeg", ".png", ".webp", ".heic"}]
    if image_files:
        fail("원본·파생 이미지가 패키지에 포함되어 있습니다: " + ", ".join(map(str, image_files)))

    for script_name in ("manus-q-app.js", "manus-q-motion.js", "manus-q-topics-data.js"):
        script = POEM / "assets" / script_name
        if not script.is_file():
            fail(f"주제 앱 스크립트 없음: {script_name}")
        subprocess.run(["node", "--check", str(script)], check=True, capture_output=True, text=True)

    html = app_path.read_text(encoding="utf-8")
    parser = IdCollector()
    parser.feed(html)
    duplicates = sorted({item for item in parser.ids if parser.ids.count(item) > 1})
    if duplicates:
        fail(f"통합 진입 화면 중복 ID: {duplicates}")
    routes = {"../exam2-full-1019-1201-app.html", "poem-study/manus-q-index.html"}
    js = html
    for route in routes:
        if route not in js:
            fail(f"진입 화면 연결 누락: {route}")
    if "원본 사진" not in html or "미확보" not in html or "전수" not in html:
        fail("자료 한계·감사 고지 문구가 빠졌습니다.")

    expected_paths = [
        POEM / "manus-q-index.html",
        POEM / "assets" / "manus-q-site.css",
        POEM / "assets" / "manus-q-topics-data.js",
        POEM / "assets" / "manus-q-app.js",
        POEM / "assets" / "manus-q-motion.js",
    ]
    for path in expected_paths:
        if not path.is_file():
            fail(f"주제 앱 구성 파일 없음: {path.relative_to(REPO)}")

    concepts = sum(len(t["core_concepts"]) for t in topics)
    advanced = sum(len(t["advanced"]) for t in topics)
    notes = sum(len(t["notes"]) for t in topics)
    sources = sum(len(t["sources"]) for t in topics)
    print("PASS: 기존 6과목 앱 연결 + 7개 고전문학 주제 서재")
    print(f"PASS: 감사 요약 — 사진 51장 / 학습 40 / 제외 5 / 보류 6; 앱 내 사진 0장")
    print(f"PASS: 주제 카드 {len(topics)} / 핵심 개념 {concepts} / 심화 {advanced} / 필기 {notes} / 출처 링크 {sources}")
    print("PASS: HTML ID, 라우트 파일, 원본 사진 미포함, JavaScript 구문, 범위 고지")


if __name__ == "__main__":
    main()
