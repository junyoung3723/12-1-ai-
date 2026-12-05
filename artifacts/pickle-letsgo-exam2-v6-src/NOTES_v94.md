# v94 — 8단 인포그래픽 3D 그림 1,680장 (2026-12-06, pickle-hanbyeol)

| 항목 | 값 |
|---|---|
| 브랜치 | `ai/pickle-hanbyeol/2026-12-06-info8-3d-1680` |
| 베이스 | `origin/main` `9959909` (PR #113 · 라이브 v93) |
| 새 파일 | `data/info8_img/` 1,680장(480×360 JPEG, 49MB) · `data/info8_fig_captions.json` · `tools_build_info8_3d_1206.py` · `tools_verify_info8_3d_1206.py` · `NOTES_v94.md` |
| 변경 | `data/infographics8.json`(840장에 fig1·fig2 + 캡션, svg 제거) · `src/v6.js`(if8Visual) · `src/info8.css`(.if8-figs) · `build_v6.py` · `tools_split_deploy.py` · `tools_split_jarvis.py` |
| 단일본 | `artifacts/exam2-full-1019-1201-app.html` = `exports/exam2-6subjects-v6.html` **11,182,663 bytes** (`sha 5f1b73528f44`) |
| 8단 데이터 | 3,333,526 → **943,661 bytes** (SVG 2.19MB 제거, 캡션 0.19MB 추가) |

## 1. 카드마다 3D 그림 2장

v90의 8단 카드 840장은 카드마다 회차 고유 SVG 선 도식 1개를 달고 있었다. v94는 그 자리를 **3D 구체화 그림 2장**으로 바꿨다.

- **그림** — `data/info8_img/{회차ID}_{카드번호}_{1|2}.jpg`, 480×360 JPEG, 105회차 × 8장 × 2 = **1,680장**(평균 30KB, 합계 49MB). 전수 확인: 누락 0, 초과 0.
- **캡션** — `fig1_caption`·`fig2_caption`, 그림을 읽는 한국어 한 줄(35~70자). `data/info8_fig_captions.json`에 원문을 남기고 `tools_build_info8_3d_1206.py`가 데이터에 합친다.
- **SVG 제거** — `svg` 키를 지워 8단 데이터가 3.3MB → 0.9MB로 줄었다. 1~4장 문구·5~8장 문구·키워드·비교표·점검 항목은 그대로다(`tools_verify_info8_3d_1206.py`가 1~4장 문구를 INFO4 420장과 대조).
- 힉스필드(`hix`) 기본 테마, 105개 표지 이미지(`covers/`), `'카메라와 워커'` 제외 원칙은 손대지 않았다.

## 2. 렌더링 · 경로

- `if8Svg(c)` → **`if8Visual(c)`**: `.if8-figs` 안에 `figure.if8-fig` 2개. 데스크톱은 2열, 720px 이하는 1열(세로). 그림 아래 `figcaption`에 `그림 1`·`그림 2` 표식과 캡션.
- 그림 경로는 `window.INFO8_IMG_BASE`를 앞에 붙인다.
  - 단일 HTML(`build_v6.py`): `https://junyoung3723.github.io/jarvis-field-notes/exam2/info8_img/` 주입 — 파일 하나로 열어도 그림이 뜬다.
  - 분할 배포본(`tools_split_deploy.py`·`tools_split_jarvis.py`): 값을 빈 문자열로 바꿔 **상대경로** `info8_img/…` — deed.page·GitHub Pages가 그림 1,680장을 함께 내려받는다.
  - 피클 미니앱: 같은 주소를 주입하고 `window.INFO8_WEB`(크롬 웹 링크)를 함께 넣어, 앱 화면에서 그림이 막히면 인덱스 위에 안내 한 줄이 뜬다.
- 이미지가 로드되지 않으면(`error` 캡처 리스너) 그림 자리에 "3D 그림을 불러오지 못했습니다 — 크롬 웹에서 보기" 안내가 뜨고 캡션은 그대로 남는다.

## 3. 검증

`LD_LIBRARY_PATH=/workspace/work/libs/usr/lib/x86_64-linux-gnu python3 tools_verify_info8_3d_1206.py --file …`

| 항목 | 1280×900 | 390×844 |
|---|---|---|
| 데이터 | 회차 105 · 카드 840 · 그림 1,680 · 943,661 bytes · 오류 0 | 동일 |
| 콘솔 오류 / 예외 | 0 / 0 | 0 / 0 |
| 라우트 21개 가로 넘침 | 0 | 0 |
| 인덱스 타일 | 105 | 105 |
| 회차 8단: 카드 / 그림 / 캡션 | 8 / 16 / 16 | 8 / 16 / 16 |
| 그림 로드(naturalWidth>0) | 16/16 (480×360) | 16/16 (480×360) |
| 로드 실패 표시 | 0 | 0 |
| 학습앱 도크 | 1개·8장 | 1개·8장 |

- 분할본(상대경로, `/workspace/work/v94-local`)에서 검증했다. 파일별 크기: index 811,714 · d1 1,243,181 · d2 2,581,064 · d3 2,974,494 · d4 1,264,125 · d5 53,516 bytes (모두 4MB 미만).
- 스크린샷: `work/v94-info8-desktop.png` · `work/v94-info8-mobile.png`, 카드 1장 확대 `work/v94-card1-desktop.png`.

## 4. 확인이 필요한 것

- v93의 `tools_verify_info8_1206.py`는 SVG 840개를 검사하므로 v94 데이터에서는 실패한다(이력 보존용으로 남긴다). 8단 검증은 `tools_verify_info8_3d_1206.py`를 쓴다.
- deed.page 배포는 그림 1,680장(49MB) 업로드가 필요해 이 작업에서 하지 않았다(메인 에이전트가 `tell_clone`으로 요청).
