# v129 — 상단 메뉴 겹침 수정 + 12/07 신규 7회차 배포 (2026-12-07, pickle-letsgo)

| 항목 | 값 |
|---|---|
| 베이스 | `origin/main` `f257218` (PR #153·#154·#155 머지 — 12/07 신규 7회차·11/04 생명과학 보완·미니앱 10MiB) |
| 브랜치 | `ai/pickle-letsgo/2026-12-07-v129` |
| 앱 표기 | `v129 · 2026-12-07` (한별 님 쪽 `v110` 표기와 겹치지 않게 준영 님 라이브 번호 `v128` 다음으로 조정) |
| 라이브 | https://exam2-1019-1201.deed.page/ |

## 1. 고친 것 — 상단 메뉴 줄이 D-DAY 띠 위로 겹치던 현상

한별 님 비서 제보: 크롬 웹 1280px 상단에서 전체 메뉴 줄이 D-DAY 배너 위로 살짝 겹쳐 보임.

원인(실측, v128 라이브):

| 항목 | v128 (수정 전) | v129 (수정 후) |
|---|---|---|
| `.hdr-in` 높이 | 60px 고정 | 내용 높이(60px 이상) |
| 메뉴 줄 위치 | 52–94px (헤더 60px 밖으로 34px 넘침) | 52–94px, 헤더 높이 94px |
| D-DAY 띠 | 61–106px → 메뉴와 33px 겹침 | 95–140px (겹침 0) |
| 1280·1440·1920 | 모두 겹침 | 모두 겹침 0 |

- v111(12-06)이 `상단 메뉴 가로 넘침`을 고치며 `.hdr-in{flex-wrap:wrap}`으로 메뉴를 둘째 줄로 내렸지만, 헤더 높이가 60px 로 고정돼 있어(`unslop2.css`) 둘째 줄이 헤더 밖으로 나와 아래 D-DAY 띠를 덮었다. `.hdr .wrap`의 `max-width:1360px` 때문에 1920px 에서도 메뉴가 둘째 줄로 내려가 같은 증상이 났다.
- 수정: `src/v129.css` ① `.hdr-in{height:auto;min-height:60px}` — 메뉴가 둘째 줄로 내려가면 헤더도 그만큼 늘어난다.

## 2. 함께 고친 폰 화면

- ② `html[data-view="phone"] .wrap{padding-bottom:96px}`(v111)가 헤더·D-DAY 띠까지 밀어 넣어, 폰에서 헤더가 96px 상자에 눌리고 D-DAY 띠가 140px 로 부풀던 문제 → 하단 여백을 `main.wrap` 에만 적용. 폰 헤더 57px·D-DAY 띠 51px 로 정상화.
- ③ 폰(≤860px)에서 상단 버튼 6개가 2~3줄로 접히던 문제 → `폰용 보기`·`☰ 전체 메뉴` 버튼을 숨겨 한 줄 유지(전체 메뉴는 하단 탭 「전체」가 같은 패널을 연다). `웹용 보기` 상태(`html[data-view="web"]`)에서는 되돌릴 수 있게 `폰용 보기` 버튼만 남긴다.

## 3. 내용 확인 (f257218 그대로)

| 항목 | 값 |
|---|---|
| 회차 | 앱 표시 **107**(+묵음 보관함) · 12/07 신규 7회차 `uxengdespite`·`uxengcolloc`·`uxbiosupply`·`uxbioorgans`·`uxphys12`·`uxpolgrass`·`uxpolelect` 각 8카드·16그림 |
| 11/04 생명과학 보완 | 본문에 `히스타민`·`기억세포`·`2차 면역 반응` 확인 |
| 표지 / 4단 / 8단 | 107장 / 428장 / 855장(3D 그림 1,710장) |
| 코멘트 / 개념 손노트 / 손필기 | 370건 / 20장 / 8장 |
| v128 기능 회귀 | `#/lectures`·`#/textbooks`·`#/muted`·`#/concept`·`#/handwrite`·폰용/웹용 보기 모두 정상, 28개 라우트 가로 넘침 0 |
| 빌드 | 단일본 15,139,522 bytes · 분할본 17MB(그림은 3개 그림 사이트에서 로드) |

## 4. 배포 결과 (2026-12-07 05시경)

| 항목 | 값 |
|---|---|
| 라이브 | https://exam2-1019-1201.deed.page/ · `x-deed-version: v129` |
| 고정 주소 | https://v129--exam2-1019-1201.deed.page/ |
| 파일 / 용량 | 143개 / 16,715,820 bytes (13.3MB → 개념 손노트 20장 2.7MB 포함 15.9MB 업로드 · 25MB 한도 안) |
| 머지 커밋 | `516e7b4` (PR #156) |
| HTTP | `/` · `/index.html` · `/d1.js` · `/d6.js` · `/covers.js` · `/concept/kor_01.webp` · `/hw/hw1.webp` · `/covers/*.jpg` 모두 200 |
| 라이브 재검 | 1280·1440·1920·900·390·320 **겹침 0px · 가로 넘침 0 · HTTP 4xx 0 · 콘솔 오류 0 · 깨진 그림 0** |
| 그림 로드 | 8단 3D 그림 — 새 7회차는 jarvis-field-notes, 나머지는 exam2-img-1~3 (표본 4장 모두 200) |
| 상호작용 | 폰용 보기 토글(1280) 후에도 헤더 95px·겹침 0 · `☰ 전체 메뉴` 49항목 · 폰 하단 탭 「전체」 49항목 · 상단 고정+스크롤 겹침 0 |

스크린샷: `downloads/v129live-desktop1280.png` · `v129live-desktop1440.png` · `v129live-desktop1920.png` · `v129live-mobile390.png` · `v129live-mobile320.png`
수정 전(v128): `downloads/live128-desktop1280.png` · `live128-mobile.png`

## 5. 재현

```
cd artifacts/pickle-letsgo-exam2-v6-src
python3 build_v6.py
SPLIT_VER=20261207v129 OUT_DIR=/workspace/deploy/exam2_full/site_v129 python3 tools_split_deploy.py
cp -r /workspace/deploy/exam2_full/site_v128/concept /workspace/deploy/exam2_full/site_v129/   # 개념 손노트 20장(저장소 밖 생성물)
DEEDPAGE_TOKEN=$(cat ~/.config/deed-page/token) python3 tools_publish_large_1207.py \
  /workspace/deploy/exam2_full/site_v129 --slug exam2-1019-1201 --client pickle-letsgo
```

검증: `tools_verify_v110_1207.py`(라우트·자료 수) + `work/verify_v129.py`(헤더 겹침 실측)
결과 JSON: `verify-v129-1207.json`
