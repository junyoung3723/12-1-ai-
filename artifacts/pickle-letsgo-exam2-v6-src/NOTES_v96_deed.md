# v96 — deed.page 재배포 (둥근 글씨체 · 그림 3사이트 분산 정식 반영)
2026-12-06, pickle-letsgo 검수·배포

| 항목 | 값 |
|---|---|
| 소스 | `junyoung3723/12-1-ai-` `main` **`6319e04`** (PR [#119](https://github.com/junyoung3723/12-1-ai-/pull/119) 머지) |
| 로컬 체크아웃 | `/workspace/work-12-1-ai` — `git checkout main && git reset --hard 6319e04`, 로컬 변경 없음 |
| 빌드 | `python3 build_v6.py` → `artifacts/exam2-full-1019-1201-app.html` **12,185,013 bytes** · sha256 `998a116cbdda…` |
| 분할 | `SPLIT_VER=20261206v96 OUT_DIR=…/site python3 tools_split_deploy.py` → index 1,812,520 · d1 1,244,883 · d2 1,287,940 · d3 1,293,124 · d4 2,974,494 · d5 1,264,125 · d6 53,516 · covers 105장 · **그림은 복사하지 않음(3사이트)** |
| 배포본 | `/workspace/deploy/exam2_full/site` — 113 files · **11.1MB**(12,179,891 bytes) / 25MB limit |
| 배포 | `sh /workspace/tmp/publish.sh site --slug exam2-1019-1201 --client pickle-letsgo` (5MB↑ → `publish-large.mjs`) |
| 라이브 | **https://exam2-1019-1201.deed.page/** · `x-deed-version: v96` · index **1,812,520 bytes** · files **113** |

## 1. 둥근 글씨체

- 나눔스퀘어라운드 400·700·800을 `src/fonts/*.woff2`에 두고, 빌드가 **base64로 CSS에 심는다**(`src/round.css`). 단일본·분할본 모두 외부 CDN 요청 0 — 글꼴은 원래 문서 안에 있다.
- `--round` → `--sans`·`--serif`·`--serif-hero` 기본값. `html[data-font="round"]`(v95.css, 가장 마지막)가 editorial·folio 스킨 자체 정의보다 뒤라 앱 전체가 둥근체.
- 보기(가) 메뉴 글씨체 **5종**: 둥근(기본) · 고딕 · 바탕 · 명조 · 모노.
- 페이지 무게: index.html 862KB → **1,812,520 bytes**(글꼴 3종 base64 약 941KB 포함), 사이트 전체 11.1MB.

## 2. 그림 3사이트 분산 — 이제 배포 뒤 패치 없음

- `src/v6.js`의 `if8ImgUrl()`이 회차 id로 `exam2-img-1~3.deed.page`를 고른다. 빌드가 `window.INFO8_IMG_SPLIT`(105회차, 35·35·35)을 데이터에 심는다.
- 그림 사이트는 이번에 그림이 바뀌지 않아 **재업로드하지 않았다**(로컬 `img_sites/`·각 사이트 16.8~17.6MB 그대로).

## 3. 검증 (`tools_verify_v96_1206.py`, 결과 `verify-v96-1206.json`)

`LD_LIBRARY_PATH=/workspace/.cache/libs/libsroot/usr/lib/x86_64-linux-gnu:/workspace/.local/chromedeps/usr/lib/x86_64-linux-gnu`

| 대상 | 결과 |
|---|---|
| 데이터 | 전사 105 · 8단 카드 840 · 그림 1,680 · 회차 105(분산 35/35/35) · 글꼴 3종 · 오류 0 |
| **라이브** `--live https://exam2-1019-1201.deed.page/` 1280·390·**320** | 콘솔 0 · 예외 0 · 라우트 21개 넘침 0 · 글씨체 `round`(NanumSquareRound 400·700 로드, 캔버스 폭 417.0 ≠ 폴백 399.0) · 메뉴 `round*/sans/batang/myeongjo/mono` · 테마 8종 넘침 0 |
| 8단 그림(라이브) | `bz1023p3kor` 16/16 ← img-1 · `h20261109p4phys` 16/16 ← img-2 · `tr1130p2` 16/16 ← img-3 · `github.io` 요청 0 · 콘솔 0 |
| 단일본(로컬) | 위와 동일(1280·390·320) |
| 분할본(로컬 http) | 위와 동일 |
| v95 회귀(`tools_verify_v95_1206.py --file`) | 보드 1(슬롯 8·배지 8) · 그래프 3 · 표 3(행 21) · 큐브 1 · 상단바 y 0→−600 · 그림 16/16 — 그대로 통과 |

스크린샷(`downloads/`): `exam2_v96_deed-home-desktop.png` · `-home-mobile.png` · `-font-menu-desktop.png` · `-info8-desktop.png` · `-info8-mobile.png`

## 4. 단일본 갱신

- `downloads/태인고_1019_1201_교시별_2차고사_정리앱.html` = 12,185,013 bytes · sha256 `998a116cbdda…` (이전본은 `_pre_v96.html`, 11,240,067 bytes)
- 단일본도 그림을 `exam2-img-1~3.deed.page`에서 받는다(오프라인에서는 그림만 빠지고 글꼴·본문은 그대로).

## 참고

- 그림까지 한 사이트에 올리려면 여전히 Hobby 플랜이 필요하다. 무료 갱신은 이 구조(메인 11.1MB + 그림 3사이트)를 유지한다.
- 다음에 그림이 바뀌면 `tools_build_img_sites.py`로 3묶음을 다시 만들어 각 사이트를 같은 slug로 재배포한다.
