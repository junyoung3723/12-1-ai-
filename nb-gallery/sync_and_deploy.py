#!/usr/bin/env python3
"""나노바나나 프로 갤러리 — 빌드 + deed.page 배포 + 검증.

배치가 이미지를 더 쌓은 뒤 이 스크립트 한 번이면
  work/baze_nanobanana_800/  (읽기 전용)
    → work/nb_gallery/dist/   (WebP · HTML)
    → https://exam2-nb-gallery.deed.page/

사용:
  python3 sync_and_deploy.py              # 빌드 → 배포 → 검증
  python3 sync_and_deploy.py --build-only # 빌드만 (배포 안 함)
  python3 sync_and_deploy.py --no-build   # 이미 만든 dist 그대로 배포
  python3 sync_and_deploy.py --verify-only

25MB/사이트 한도를 넘길 때는 build.py 가 회차 단위로 이미지 사이트를
자동 분산하고(shards.json), HTML 이 그 주소를 참조한다.
"""
from __future__ import annotations

import argparse
import hashlib
import io
import json
import os
import sys
import tarfile
import time
from pathlib import Path

import requests

HERE = Path(__file__).resolve().parent
DIST = Path(os.environ.get("NB_DIST", HERE / "dist"))
STATE = Path(os.environ.get("NB_STATE", HERE))
STATE.mkdir(parents=True, exist_ok=True)
TOKEN_FILE = Path.home() / ".config" / "deed-page" / "token"
SLUG = "exam2-nb-gallery"
CLIENT = "Pickle-nb-gallery"
BASE = "https://deed.page"
BATCH_BYTES = 3_200_000       # 요청 본문 4MB 한도 (gzip 후 여유)
MAX_SITE_BYTES = 24 * 1024 * 1024


def token() -> str:
    return TOKEN_FILE.read_text().strip()


def log(*a):
    print(*a, file=sys.stderr, flush=True)


def build() -> dict:
    import build as b
    r = b.build()
    log(f"[build] 완성 {r['done']}/{r['total']} · dist {r['bytes']/1024/1024:.2f} MB")
    return r


PUB = STATE / "published.json"


def sha(f: Path) -> str:
    h = hashlib.sha256()
    with f.open("rb") as fh:
        for chunk in iter(lambda: fh.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def load_pub() -> dict:
    return json.loads(PUB.read_text()) if PUB.exists() else {}


def save_pub(d: dict) -> None:
    PUB.write_text(json.dumps(d, ensure_ascii=False))


def plan_uploads() -> dict[int, list[Path]]:
    """shards.json 의 회차 배정에 따라 파일을 사이트별로 나눈다."""
    state = json.loads((STATE / "shards.json").read_text())
    assign = state.get("assign", {})
    groups: dict[int, list[Path]] = {}
    for f in sorted(DIST.rglob("*")):
        if not f.is_file() or f.name == "index.html":
            continue
        rel = f.relative_to(DIST).as_posix()
        lec = f.name.split("__")[0]
        k = assign.get(lec, 0)
        groups.setdefault(k, []).append(f)
    return groups


def batches(files: list[Path]) -> list[list[Path]]:
    out, cur, size = [], [], 0
    for f in files:
        s = f.stat().st_size
        if cur and size + s > BATCH_BYTES:
            out.append(cur)
            cur, size = [], 0
        cur.append(f)
        size += s
    if cur:
        out.append(cur)
    return out


def tar_gz(files: list[Path]) -> bytes:
    buf = io.BytesIO()
    with tarfile.open(fileobj=buf, mode="w:gz", compresslevel=6) as t:
        for f in files:
            t.add(f, arcname=f.relative_to(DIST).as_posix())
    return buf.getvalue()


def publish(slug: str, blob: bytes, merge: bool, retries: int = 3) -> dict:
    headers = {
        "Authorization": f"Bearer {token()}",
        "X-Client": CLIENT,
        "Content-Type": "application/gzip",
    }
    if merge:
        headers["X-Merge"] = "1"
    url = f"{BASE}/v1/sites?slug={slug}&ref=nb-gallery"
    for i in range(retries):
        try:
            r = requests.put(url, data=blob, headers=headers, timeout=180)
        except requests.RequestException as e:
            log(f"[deploy] {slug} 네트워크 오류({e}) · 재시도 {i+1}/{retries}")
            time.sleep(3)
            continue
        if r.status_code in (200, 201):
            return r.json()
        if r.status_code == 409:
            log(f"[deploy] {slug} 버전 충돌 · {i+1}회 재시도")
            time.sleep(2)
            continue
        log(f"[deploy] {slug} 실패 {r.status_code}: {r.text[:300]}")
        if r.status_code >= 500:
            time.sleep(4)
            continue
        raise SystemExit(1)
    raise SystemExit(f"{slug} 배포 실패")


def site_exists(slug: str) -> bool:
    try:
        r = requests.head(f"https://{slug}.deed.page/", timeout=20, allow_redirects=True)
        return r.status_code == 200
    except requests.RequestException:
        return False


def deploy(force: bool = False) -> None:
    groups = plan_uploads()
    pub = load_pub()
    total_bytes = 0
    for k in sorted(groups):
        slug = SLUG if k == 0 else f"{SLUG}-img{k+1}"
        files = groups[k]
        exists = site_exists(slug)
        sent = pub.get(slug, {}) if exists and not force else {}
        fresh = [f for f in files if sent.get(f.relative_to(DIST).as_posix()) != sha(f)]
        size = sum(f.stat().st_size for f in fresh)
        bins = batches(fresh)
        log(f"[deploy] {slug}: 전체 {len(files)}파일 중 변경 {len(fresh)}파일 {size/1024/1024:.2f} MB → {len(bins)}배치")
        if not fresh and exists and k == 0:
            log("   - 변경 없음: 이미지 업로드 생략")
        pub[slug] = sent
        for i, b in enumerate(bins):
            blob = tar_gz(b)
            if len(blob) > 3_900_000:
                raise SystemExit(f"배치가 너무 큽니다: {len(blob)} bytes ({b[0].name}…)")
            res = publish(slug, blob, merge=(exists or i > 0))
            # 첫 배치(사이트 신규 생성)에서는 merge 없이 전체본이 만들어지고,
            # 이후 배치는 X-Merge 로 덧붙인다.
            log(f"   - {i+1}/{len(bins)} {len(blob)/1024/1024:.2f} MB → {res.get('version')} ({len(res.get('files', [])) if isinstance(res.get('files'), list) else res.get('files')} files)")
            total_bytes += sum(f.stat().st_size for f in b)
            for f in b:
                pub[slug][f.relative_to(DIST).as_posix()] = sha(f)
            save_pub(pub)
        # shard 사이트에도 최소 index.html (루트 접근용)
        if k != 0:
            idx = b"<!doctype html><meta charset=utf-8><title>nb-gallery images</title><p>\xeb\x82\x98\xeb\x85\xb8\xeb\xb0\x94\xeb\x82\x98\xeb\x82\x98 \xea\xb0\xa4\xeb\x9f\xac\xeb\xa6\xac \xec\x9d\xb4\xeb\xaf\xb8\xec\xa7\x80 \xec\xa0\x80\xec\x9e\xa5\xec\x86\x8c</p>"
            idx = "<!doctype html><meta charset=utf-8><title>nb-gallery images</title><p>나노바나나 갤러리 이미지 저장소</p>".encode()
            buf = io.BytesIO()
            with tarfile.open(fileobj=buf, mode="w:gz") as t:
                info = tarfile.TarInfo("index.html")
                info.size = len(idx)
                t.addfile(info, io.BytesIO(idx))
            publish(slug, buf.getvalue(), merge=True)

    # index.html 은 항상 마지막 — 이미지가 다 올라간 뒤에 참조가 열린다.
    buf = io.BytesIO()
    with tarfile.open(fileobj=buf, mode="w:gz") as t:
        t.add(DIST / "index.html", arcname="index.html")
    res = publish(SLUG, buf.getvalue(), merge=True)
    pub.setdefault(SLUG, {})["index.html"] = sha(DIST / "index.html")
    save_pub(pub)
    log(f"[deploy] index.html → {res.get('version')} · {res.get('url')}")
    log(f"[deploy] 완료 · 총 {total_bytes/1024/1024:.2f} MB")


def verify() -> dict:
    state = json.loads((STATE / "shards.json").read_text())
    assign = state.get("assign", {})
    url = f"https://{SLUG}.deed.page/"
    r = requests.get(url, timeout=30)
    ok_index = r.status_code == 200 and "나노바나나 프로 갤러리" in r.text and "__DATA__" not in r.text
    data = None
    if r.ok:
        import re
        m = re.search(r"const DATA = (\{.*?\});\n", r.text, re.S)
        if m:
            data = json.loads(m.group(1))
    checks = []
    if data:
        done = [i for i in data["items"] if i["status"] == "done"]
        sample = done[:2] + done[len(done)//2:len(done)//2+1] + done[-1:]
        for it in sample:
            base = data["shards"][it.get("sh", 0)] or url
            for rel in (it["img"], it["th"]):
                u = base + rel
                rr = requests.head(u, timeout=30, allow_redirects=True)
                checks.append({"url": u, "status": rr.status_code, "type": rr.headers.get("content-type"), "len": rr.headers.get("content-length")})
    total = 0
    for f in DIST.rglob("*"):
        if f.is_file():
            total += f.stat().st_size
    res = {
        "index": {"status": r.status_code, "ok": ok_index, "bytes": len(r.content)},
        "images": checks,
        "dist_bytes": total,
        "items": data["total"] if data else None,
        "done": data["done"] if data else None,
    }
    log(f"[verify] index {r.status_code} {len(r.content)/1024:.0f}KB ok={ok_index}")
    for c in checks:
        log(f"[verify] {c['status']} {c['type']} {int(c['len'] or 0)/1024:.0f}KB {c['url'].split('/')[-1]}")
    return res


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--build-only", action="store_true")
    ap.add_argument("--no-build", action="store_true")
    ap.add_argument("--verify-only", action="store_true")
    ap.add_argument("--force", action="store_true", help="모든 파일 다시 올리기")
    a = ap.parse_args()

    out = {}
    if a.verify_only:
        out = verify()
    else:
        if not a.no_build:
            out["build"] = build()
        if not a.build_only:
            deploy(force=a.force)
            out["verify"] = verify()
    print(json.dumps(out, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
