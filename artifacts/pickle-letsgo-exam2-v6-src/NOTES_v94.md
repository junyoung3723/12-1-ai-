# v94 — 8단 인포그래픽 3D 그림 1,680장 (2026-12-06, pickle-hanbyeol)

| 항목 | 값 |
|---|---|
| 브랜치 | `ai/pickle-hanbyeol/2026-12-06-info8-3d-1680` |
| 베이스 | `origin/main` `9959909` (PR #113 · 라이브 v93) |
| 새 파일 | `data/info8_img/` 1,680장(480×360 JPEG, 49MB) · `data/info8_fig_captions.json` · `tools_build_info8_3d_1206.py` · `tools_verify_info8_3d_1206.py` · `tools_build_miniapp_1206.py` · `NOTES_v94.md` |
| 변경 | `data/infographics8.json`(840장에 fig1·fig2 + 캡션, svg 제거) · `src/v6.js`(if8Visual) · `src/info8.css`(.if8-figs) · `build_v6.py` · `tools_split_deploy.py` · `tools_split_jarvis.py` |
| 단일본 | `artifacts/exam2-full-1019-1201-app.html` = `exports/exam2-6subjects-v6.html` **11,182,885 bytes** (`sha 771a8c466198`) |
| PR | **#114** `ai/pickle-hanbyeol/2026-12-06-info8-3d-1680` → main 머지 **`5bc112dec070f3f315f2fa63009d3cadf9df07c8`** (2026-12-06 08:22 KST) |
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
  - 단일 HTML(`build_v6.py`): `https://junyoung3723.github.io/jarvis-field-notes/exam2/` 주입 — 그림 경로가 이미 `info8_img/…`이므로 주소 끝에 `info8_img/`를 붙이지 않는다. 파일 하나로 열어도 그림이 뜬다(라이브 확인 16/16).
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

- 검증 대상: 배포본과 같은 구조의 분할본(`/workspace/work/jarvis-field-notes/exam2/index.html`, 상대경로)과 라이브 `https://junyoung3723.github.io/jarvis-field-notes/exam2/` — 둘 다 위 수치 동일(`verify-info8-3d-1206.json`·`verify-info8-3d-1206_live.json`). 파일별 크기: index 811,714 · d1 1,243,181 · d2 2,581,064 · d3 2,974,494 · d4 1,264,125 · d5 53,516 bytes (모두 4MB 미만).
- 스크린샷: `work/v94-info8-desktop.png` · `work/v94-info8-mobile.png`, 카드 1장 확대 `work/v94-card1-desktop.png`.

## 4. 확인이 필요한 것

- v93의 `tools_verify_info8_1206.py`는 SVG 840개를 검사하므로 v94 데이터에서는 실패한다(이력 보존용으로 남긴다). 8단 검증은 `tools_verify_info8_3d_1206.py`를 쓴다.

## 5. 배포 — 크롬 웹(GitHub Pages)

| 항목 | 값 |
|---|---|
| 저장소 | `junyoung3723/jarvis-field-notes` `main` |
| 커밋 | `f207d2b` (exam2 v94 본배포) · `d5311ea` (그림 실패 시 한 줄 안내로 접기) |
| 폴더 | `exam2/` — index 811,951 · d1 1,243,181 · d2 2,581,064 · d3 2,974,494 · d4 1,264,125 · d5 53,516 bytes · covers 105장 · **info8_img 1,680장(53MB)** |
| Pages | build `f207d2b` → `built` (2026-12-06 08:27 KST), source main / |
| HTTP | `exam2/` 200 · `d4.js?v=v94` 200 · `info8_img/h20261019kor_1_1.jpg` 200(26,800 bytes, image/jpeg) · `info8_img/bz1023p3kor_8_2.jpg` 200 · `covers/h20261019kor.jpg` 200 |
| 라이브 검증 | 데스크톱·모바일 콘솔 0 · 예외 0 · 넘침 0 · 그림 16/16 로드 · 인덱스 105타일 |

## 6. 피클 미니앱 (`c1c3c600-d1df-469b-8259-0d445997228d`)

- `miniapps/exam2-studio/index.html` — 단일본에서 **표지 105장을 400px q58로 다시 압축**(2.15MB → 0.88MB base64)해 10MiB 상한 안에 넣었다: **10,168,589 bytes**(여유 317,171). 페이지 갱신 완료(v93까지 없던 8단 인포그래픽이 이번에 처음 들어간다).
- 그림 1,680장(49MB)은 넣지 않는다. `window.INFO8_IMG_BASE = https://junyoung3723.github.io/jarvis-field-notes/exam2/`로 걸고, 앱 화면(오프라인)에서 그림이 막히면 그림 자리가 **한 줄 안내("3D 그림을 불러오지 못했습니다 — 크롬 웹에서 보기")로 접히고 캡션은 그대로** 남는다. 인덱스 위에는 `window.INFO8_WEB`로 "크롬 웹에서 1,680장 크게 보기" 링크가 뜬다.
- 로컬 파일 검증(그림 주소가 라이브라 브라우저에서는 그림이 뜸): 그림 16/16 · 캡션 16 · 인덱스 105타일 · 콘솔 0 · 넘침 0.
- 미니앱 갱신 결과에 기존 앱의 `confirm()`·`navigator.clipboard` 경고가 따라온다(이번 변경과 무관한 기존 코드 — 앱 화면에서는 confirm이 늘 '아니오'로 답해진다).
