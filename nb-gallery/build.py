#!/usr/bin/env python3
"""나노바나나 프로 824장 갤러리 빌더.

work/baze_nanobanana_800/ 의 prompts.json + manifest.json + PNG 를 읽어
work/nb_gallery/dist/ 에 정적 갤러리(HTML + WebP)를 만든다.
원본 폴더는 읽기만 한다.
"""
from __future__ import annotations

import json
import os
import sys
import time
from pathlib import Path

from PIL import Image

HERE = Path(__file__).resolve().parent
# 원본(읽기 전용)과 출력 경로는 환경변수로 바꿀 수 있다.
SRC = Path(os.environ.get("NB_SRC", HERE.parent / "baze_nanobanana_800"))
DIST = Path(os.environ.get("NB_DIST", HERE / "dist"))
STATE = Path(os.environ.get("NB_STATE", HERE))
STATE.mkdir(parents=True, exist_ok=True)
IMG_DIR = DIST / "img"
THUMB_DIR = DIST / "img" / "t"

SHARD_BUDGET = 17 * 1024 * 1024   # 사이트 1개당 이미지 예산(25MB 한도 여유)
SLUG = "exam2-nb-gallery"

FULL_W = 1376      # 원본 폭 유지(확대 없음)
FULL_Q = 84
THUMB_W = 640
THUMB_Q = 72

FOOTER_MARK = "적힌 한국어 문구만 그대로"


def parse_points(prompt: str) -> list[str]:
    lines = [l.strip() for l in prompt.split("\n")]
    pts: list[str] = []
    started = False
    for line in lines:
        if not line:
            continue
        if line.startswith("제목:"):
            started = True
            continue
        if not started:
            continue
        if line.startswith(FOOTER_MARK):
            break
        pts.append(line)
    if not pts:
        # 폴백: 헤더/라벨을 뺀 나머지 설명 문장
        for line in lines[1:]:
            if line and not line.startswith("라벨:") and not line.startswith(FOOTER_MARK):
                pts.append(line)
    return pts


def convert(src: Path, dst: Path, width: int, quality: int) -> None:
    dst.parent.mkdir(parents=True, exist_ok=True)
    if dst.exists() and dst.stat().st_mtime >= src.stat().st_mtime:
        return
    im = Image.open(src)
    if im.mode in ("RGBA", "P"):
        im = im.convert("RGB")
    if im.width != width:
        im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    im.save(dst, "WEBP", quality=quality, method=6)


def build() -> dict:
    prompts = json.loads((SRC / "prompts.json").read_text())
    manifest = json.loads((SRC / "manifest.json").read_text())

    done = {}
    for g in manifest.get("generated", []):
        p = SRC / g["file"]
        if p.exists():
            done[(g["lecture_id"], int(g["slot"]))] = g

    items = []
    lectures = []
    seen = {}
    for idx, it in enumerate(prompts["items"], start=1):
        lec = it["lecture_id"]
        if lec not in seen:
            seen[lec] = {
                "id": lec,
                "subject": it["subject"],
                "topic": it["topic"],
                "label": it["label"],
                "total": 0,
                "done": 0,
            }
            lectures.append(seen[lec])
        seen[lec]["total"] += 1

        slot = int(it["slot"])
        g = done.get((lec, slot))
        img = thumb = None
        if g:
            src = SRC / g["file"]
            stem = f"{lec}__s{slot:02d}"
            f_full = IMG_DIR / f"{stem}.webp"
            f_thumb = THUMB_DIR / f"{stem}.webp"
            convert(src, f_full, FULL_W, FULL_Q)
            convert(src, f_thumb, THUMB_W, THUMB_Q)
            img = f"img/{stem}.webp"
            thumb = f"img/t/{stem}.webp"
            seen[lec]["done"] += 1

        items.append({
            "n": idx,
            "id": f"{lec}_s{slot:02d}",
            "lec": lec,
            "slot": slot,
            "sub": it["subject"],
            "type": it["title"],
            "topic": it["topic"],
            "label": it["label"],
            "status": "done" if g else "pending",
            "img": img,
            "th": thumb,
            "pts": parse_points(it["prompt"]),
            "at": g.get("at") if g else None,
        })

    # ── 이미지 사이트 분산(25MB 한도) ──────────────────────────
    state_path = STATE / "shards.json"
    state = json.loads(state_path.read_text()) if state_path.exists() else {}
    assign = state.get("assign", {})
    sizes: dict[str, int] = {}
    for it in items:
        if it["status"] == "done":
            s = 0
            for rel in (it["img"], it["th"]):
                p = DIST / rel
                if p.exists():
                    s += p.stat().st_size
            sizes[it["lec"]] = sizes.get(it["lec"], 0) + s
    used: dict[int, int] = {}
    for lec, k in assign.items():
        used[k] = used.get(k, 0) + sizes.get(lec, 0)
    for lec in [l["id"] for l in lectures]:
        if lec in assign:
            continue
        b = sizes.get(lec, 0)
        k = 0
        while used.get(k, 0) + b > SHARD_BUDGET and k < 23:
            k += 1
        assign[lec] = k
        used[k] = used.get(k, 0) + b
    state_path.write_text(json.dumps({"slug": SLUG, "assign": assign}, ensure_ascii=False, indent=1))
    shards = [""]
    for k in range(1, 24):
        if used.get(k, 0) > 0:
            shards.append(f"https://{SLUG}-img{k+1}.deed.page/")
    for it in items:
        it["sh"] = assign.get(it["lec"], 0)

    subjects = []
    for lec in lectures:
        if lec["subject"] not in subjects:
            subjects.append(lec["subject"])

    total = len(items)
    built = len([i for i in items if i["status"] == "done"])
    data = {
        "builtAt": time.strftime("%Y-%m-%d %H:%M"),
        "title": "나노바나나 프로 · 시험정리 갤러리",
        "total": total,
        "done": built,
        "lectures": lectures,
        "subjects": subjects,
        "items": items,
        "shards": shards,
    }

    tpl = (HERE / "web" / "index.template.html").read_text()
    html = tpl.replace("__DATA__", json.dumps(data, ensure_ascii=False, separators=(",", ":")))
    (DIST / "index.html").write_text(html)

    # 로컬 상태(배포 스크립트용)
    (STATE / "state.json").write_text(json.dumps({
        "total": total,
        "done": built,
        "lectures": len(lectures),
        "builtAt": data["builtAt"],
        "items": [{"id": i["id"], "lec": i["lec"], "status": i["status"], "img": i["img"], "sh": i.get("sh", 0)} for i in items],
    }, ensure_ascii=False))

    size = sum(f.stat().st_size for f in DIST.rglob("*") if f.is_file())
    return {"total": total, "done": built, "lectures": len(lectures), "bytes": size}


if __name__ == "__main__":
    r = build()
    print(json.dumps(r, ensure_ascii=False))
    print(f"완성 {r['done']} / {r['total']}장 · 회차 {r['lectures']} · dist {r['bytes']/1024/1024:.2f} MB", file=sys.stderr)
