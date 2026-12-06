# v96 — 둥근 글씨체 기본 적용 · 8단 그림 3사이트 분산 로직 정식 반영
2026-12-06 (pickle-letsgo) · 직전 v95(0169868) 위에 쌓은 커밋

## 1. 둥근 글씨체 — 앱 전체 기본값

| 항목 | 내용 |
|---|---|
| 글꼴 | **나눔스퀘어라운드(NanumSquareRound)** 400·700·800 (`src/fonts/*.woff2`, SIL OFL 1.1 — `src/fonts/OFL.txt`) |
| 싣는 방식 | `build_v6.py`가 woff2 3종을 **base64로 `src/round.css`의 `@font-face`에 박아** 넣는다 → 오프라인 단일본·deed.page 분할본 모두 외부 CDN 없이 같은 글꼴(파일이 없으면 네이버 CDN 주소로 폴백) |
| 토큰 | `--round`(round.css) → `--sans`·`--serif`·`--serif-hero` 기본값이 이 스택. v6.css·v60.css의 `--sans`도 `var(--round, …)`로 바꿔 첫 페인트부터 둥근체 |
| 스킨 | `html[data-font="round"]`(마지막에 실리는 v95.css)가 같은 특이도(0,1,1)의 스킨별 `--sans/--serif`(editorial·folio)도 이긴다 |
| 보기 메뉴 | 글씨체 **5종**: 둥근(기본) · 고딕 · 바탕 · 명조 · 모노. `localStorage` 기본값 `round` |
| 읽기 설정(v60) | 글꼴 기본 '둥근' + 옵션 4종(둥근·고딕·명조·모노) |
| 선생님 코멘트(v6) | `CM_FONT.round` = NanumSquareRound, 기본값 'round' |

글꼴 파일은 정식 배포본(NAVER hangeul.pstatic.net) 그대로이며, 라틴·한글 11,172자 전체를 담고 있다(부분집합 아님 → 새 문구가 생겨도 깨지지 않는다).

## 2. 8단 그림 3사이트 분산 — 배포 뒤 패치에서 소스로

v95까지는 `tools_patch_info8_split.py`로 **배포본 HTML만** 고쳐 `if8ImgUrl()`을 심었다. v96은 같은 로직을 소스·빌드에 정식으로 넣는다.

| 파일 | 바뀐 것 |
|---|---|
| `src/v6.js` | `IF8_IMG_HOSTS`(exam2-img-1~3) · `IF8_IMG_SPLIT()` · **`if8ImgUrl(p)`** — `info8_img/<회차>_<카드>_<그림>.jpg`에서 회차를 떼어 맵의 사이트로 보내고, 맵에 없으면 `INFO8_IMG_BASE + p`로 떨어진다. `if8Fig()`가 이 함수를 쓴다 |
| `build_v6.py` | `info8_split_map()` — 회차 id 정렬 후 35·35·35로 잘라 `window.INFO8_IMG_SPLIT`을 데이터에 심고, `window.INFO8_IMG_BASE`를 GitHub Pages 대신 `https://exam2-img-1.deed.page/`로 바꾼다. 빌드 때 105회차·35/35/35을 검사 |
| `tools_split_deploy.py` | `IMG_MODE` 추가 — `split`(기본)은 그림 53MB를 복사하지 않고 3사이트에서 받게 두어 **배포본 11.1MB**(deed.page 무료 25MB 한도 검사 포함), `local`은 예전처럼 `info8_img/`를 복사하고 기준 주소를 비워 상대경로로(검사·백업용 63MB) |

`tools_patch_info8_split.py`는 더 이상 필요 없다(과거 배포 기록으로만 남긴다).

## 3. 검증 (`tools_verify_v96_1206.py`)

`LD_LIBRARY_PATH=/workspace/.cache/libs/libsroot/usr/lib/x86_64-linux-gnu:/workspace/.local/chromedeps/usr/lib/x86_64-linux-gnu`

| 대상 | 결과 |
|---|---|
| 데이터 | 전사 105 · 8단 카드 840 · 그림 1,680 · 회차 105(분산 35/35/35) · 글꼴 3종 · 오류 0 |
| 단일본(`--file ../exam2-full-1019-1201-app.html`) 1280·390·320 | 콘솔 0 · 예외 0 · 라우트 21개 넘침 0 · 글씨체 round(로드 400·700) · 메뉴 5종 · 테마 8종 넘침 0 · 그림 16/16 ×3사이트 · github.io 0 |
| 분할본(로컬 http) 1280·390·320 | 위와 동일 |

- "글씨체 round" 판정은 `document.fonts.check` + **캔버스 폭 대조**(둥근체 417.0px ≠ 폴백 399.0px)로, 실제로 그 글꼴로 그려지는지 확인한다.
- 글씨체를 바꿔도 넘침 0(둥근체가 가장 넓다 — 그것도 0).

## 4. 빌드·배포

```sh
python3 build_v6.py                                     # 단일본 + exports/
SPLIT_VER=… OUT_DIR=/workspace/deploy/exam2_full/site python3 tools_split_deploy.py   # 11.1MB 분할본
sh /workspace/tmp/publish.sh site --slug exam2-1019-1201 --client pickle-letsgo      # deed.page 재배포
```

- 그림 사이트(exam2-img-1~3)는 이번에 그림이 바뀌지 않아 다시 올리지 않았다.
