# v98 — deed.page 재배포 결과 (글씨 크기 5단계 · 글씨체 15종)
2026-12-06, pickle-letsgo

| 항목 | 값 |
|---|---|
| 소스 | `junyoung3723/12-1-ai-` `main` **`f25f7fb`** (PR [#124](https://github.com/junyoung3723/12-1-ai-/pull/124) 머지 · 이슈 #123) |
| 베이스 | `47de4c0`(한별 피클 v97 스크롤 120프레임 배경, PR #121·#122) — 이번 레이어는 **v98**로 올림 |
| 빌드 | `python3 build_v6.py` → `artifacts/exam2-full-1019-1201-app.html` **12,238,785 bytes** · sha256 `65d44ef9f2d0…` |
| 분할 | `SPLIT_VER=20261206v98 OUT_DIR=…/site python3 tools_split_deploy.py` → index **1,866,092** · d1 1,244,971 · d2 1,287,940 · d3 1,293,124 · d4 2,974,494 · d5 1,264,125 · d6 53,516 · covers 105장 · **bg_frames 120장 + MP4** · 그림은 info8 3사이트(복사 안 함) |
| 배포본 | `/workspace/deploy/exam2_full/site` — **234 files · 18.9MB**(19,853,638 bytes) / 25MB 한도 OK |
| 배포 | **deed.page version `v98`** · `https://exam2-1019-1201.deed.page/` · 고정 주소 `https://v98--exam2-1019-1201.deed.page/` · manifest `…/versions/v98/manifest` |
| 라이브 헤더 | `x-deed-version: v98` · `content-length: 1,866,092` · `bg_frames/frame_120.jpg` 200 (49,375 bytes) |

## 1. 배포 절차에서 달라진 점

- 이 작업 환경에 **node가 없어** `publish.sh`의 4MB 초과 경로(`publish-large.mjs`)가 실행되지 않았다("site is … over 4 MB needs Node 18+").
  `publish-large.mjs`의 절차(해시 매니페스트 `POST /v1/uploads` → 빠진 blob만 `PUT` → `finalize` POST)를 그대로 옮긴
  **`tools_publish_large_1206.py`**(표준 라이브러리만 사용)를 저장소에 넣고 이것으로 올렸다.
  토큰은 `$DEEDPAGE_TOKEN` 또는 `~/.config/deed-page/token`에서 읽고 절대 출력하지 않는다.
- 첫 업로드(1,866,038 bytes)는 deed.page가 **v97**로 매겼다 — 한별 피클은 로컬 분할 검증만 하고 업로드하지 않아 라이브가 v96이었기 때문이다.
  앱 표기(v98)와 호스팅 버전을 맞추려고 `<meta name="app-version" content="v98 · 2026-12-06">`를 넣어 한 번 더 올려 **v98**로 받았다(1,866,092 bytes, blob 1개만 추가 업로드).

## 2. 라이브 검증 (`tools_verify_v98_1206.py --live`)

`LD_LIBRARY_PATH=/workspace/.cache/libs/libsroot/usr/lib/x86_64-linux-gnu:/workspace/.local/chromedeps/usr/lib/x86_64-linux-gnu`

| 항목 | 1280×900 | 390×844 | 320×640 |
|---|---|---|---|
| 콘솔 오류 / 예외 | 0 / 0 | 0 / 0 | 0 / 0 |
| 라우트 21개 가로 넘침 | 0px | 0px | 0px |
| 크기 5단계 | 본문 13.2→15→16.5→18→19.8px · 넘침 0 | 동일 | 동일 |
| 글씨체 15종 | 15개 적용 · 추가 10종 실제 로드(20~40 face) · 둥근체와 폭 다름(예: 도현 326 vs 둥근 382) | 동일 | 동일 |
| 테마 8종 | 넘침 0 · 콘솔 0 | 동일 | 동일 |
| v97 배경 | 캔버스 · 모드 3종 · 배지 **001 → 060 → 120** · frame_120 960×540 | 001 → 061 → 120 | 001 → 060 → 120 |

- 배지 중간값이 061로 나오는 것은 `ceil(p×120)`에서 p가 0.5004로 잡힌 반올림 차이(결함 아님). 검증은 55~65 허용.
- 스크린샷(`downloads/`): `exam2_v98-menu-open-desktop/-mobile` · `exam2_v98-font-menu-desktop/-mobile` · `exam2_v98-font-menu2-desktop/-mobile` ·
  `exam2_v98-font-jua-desktop/-mobile` · `exam2_v98-font-dohyeon-desktop/-mobile` · `exam2_v98-font-dohyeon-lecture-desktop` ·
  `exam2_v98-size-xxl-desktop/-mobile` · `exam2_v98-info8-xxl-desktop/-mobile` · `exam2_v98-home-desktop/-mobile` · `exam2_v98-bg-mid-desktop/-mobile`

## 3. 단일본

- `downloads/태인고_1019_1201_교시별_2차고사_정리앱.html` = **12,238,785 bytes** · sha256 `65d44ef9f2d0…` (이전본은 `…_pre_v98.html`, 12,185,013 bytes = v96)
- 단일본의 8단 그림은 `exam2-img-1~3.deed.page`, 배경 프레임은 `junyoung3723.github.io/jarvis-field-notes/exam2/bg_frames/`에서 받는다(오프라인에서는 그림·배경만 빠짐).
