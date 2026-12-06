# v101 — 10/13 4교시 생명과학(ADH·옥시토신) 추가 · 표지 106장 · 8단 848장 (2026-12-06, pickle-hanbyeol)

| 항목 | 값 |
|---|---|
| 브랜치 | `ai/pickle-hanbyeol/2026-12-06-v101-bio-oct13` |
| 베이스 | `origin/main` `a2288b7` (PR #129 · v100) |
| PR | `junyoung3723/12-1-ai-` **#130** |
| 새 파일 | `data/covers/h20261013p4bio.jpg` · `data/info8_img/h20261013p4bio_{1..8}_{1,2}.jpg`(16) · `tools_add_bio1013_1206.py` · `tools_verify_v101_1206.py` · `verify-v101-1206.json` · `NOTES_v101.md` |
| 변경 | `data/raw.json`·`ai_notes.json`·`comments.json`·`origins.json`·`courses.json`·`infographics4.json`·`infographics8.json` · `src/v6.js`(v101 표기·그림 override·848) · `src/head.html`(app-version v101) · `build_v6.py`(106/848/1,696/424·override) · `tools_split_jarvis.py`·`tools_split_deploy.py`(106·1,696) · `verify-report.json` |
| 보존 | v100 푸터·배지·토스트·접근성, v99 배너 10·기능 10, v98 크기 5·글씨체 15, v97 120프레임, v95 보드·표·그래프, 기존 105회차·표지·그림 1,680장 — 데이터·코드 그대로 |

## 1. 새 회차

| 항목 | 값 |
|---|---|
| id | `h20261013p4bio` |
| 제목 | `10/13 4교시 생명과학 — 자율신경계·항이뇨호르몬(ADH)·옥시토신·항상성` |
| 위치 | `h20261008p6bio` 바로 뒤(날짜·교시 순) — 전사 106회차 |
| 전사본 | 3,109자 정리본. 원음 STT 33,563자에서 수업 내용·선생님 비유를 남기고 잡담·조 편성 잡음을 줄임 |
| AI 해설 | 한 줄 요지 · 개념 · 포인트 5 · 함정 4 · 암기 2 |
| 코멘트 | 10건 `c201`~`c210` (총 210건) |
| 4단 카드 | 4장 (총 424장) |
| 8단 카드 | 8장 (총 848장) + 3D 그림 16장·캡션 16개 |

수업 축: ① 교감=절전 짧음·절후 김, 부교감=반대 ② 신경절은 둘 다 아세틸콜린, 말단은 교감=노르에피네프린·부교감=아세틸콜린 ③ 길항작용·자율신경계에 연합뉴런 없음·조절 중심 간뇌(사이뇌) ④ ADH: 혈장 삼투압↑ → 콩팥 물 재흡수↑ → 오줌량↓·농도↑ ⑤ 뇌하수체 후엽 옥시토신(교과서 외) = 자궁 수축 촉진 ⑥ 신경계는 빠르고 짧게 / 호르몬은 느리고 오래 ⑦ 인슐린·글루카곤, 생명의 특성 6, 광견병·에볼라, 독서 수행평가 20점 안내.

## 2. 마스킹·사생활

- 급우 실명·호격 6건은 정리본 단계에서 제거(`tools_add_bio1013_1206.py`가 재확인).
- 원음에 있던 **학생 개인 상담 일화(미성년자 사생활)** 는 공개 저장소·공개 사이트(`jarvis-field-notes`, `deed.page`) 배포를 고려해 옮기지 않고, 수업에서 남긴 조언 한 문장("혼자 감당하지 말고 믿을 수 있는 어른과 상의")만 전사본·코멘트에 남겼다.
- 전화번호·메일·학번은 원문에 없다.

## 3. 이미지

| 종류 | 규격 | 수 |
|---|---|---|
| 표지 | 480×270 JPEG q82 (`data/covers/`) | 1 (총 106) |
| 8단 3D 그림 | 480×360 JPEG q82 (`data/info8_img/`) | 16 (총 1,696) |

- 프롬프트는 기존 v94 규격(`vivid multi-color 3D isometric educational illustration … no text/letters/numbers`)을 따르고, 카드별로 다른 사물·장면을 썼다(저울+레일, 소금통→뇌하수체→콩팥, 비커 두 개, 경고 표지, 마네킹 대비, 레일 두 줄, 보석 7개, 구슬 굴림, 점검판).
- 캡션은 그림을 읽는 한국어 한 줄(40~70자)로 `infographics8.json`의 `fig1_caption`·`fig2_caption`에 들어간다.

## 4. 그림 로드 — 신규 회차 override

신규 16장은 아직 `exam2-img-1~3.deed.page`에 없다. 세 경로 모두에서 깨지지 않게 했다.

| 배포본 | 동작 |
|---|---|
| 단일 HTML·미니앱 | `build_v6.py`가 `window.INFO8_IMG_OVERRIDE={"h20261013p4bio":"https://junyoung3723.github.io/jarvis-field-notes/exam2/"}`를 내보내고 `if8ImgUrl()`이 split 맵보다 먼저 본다 |
| 크롬 웹(`tools_split_jarvis.py`) | 값을 `""`로 바꿔 같은 폴더 상대경로(`info8_img/…`)로 받는다 |
| deed.page(`tools_split_deploy.py`) | split 모드 그대로 — 나머지 회차는 기존 3사이트, 신규 회차는 위 override 주소 |

## 5. 검증 (`tools_verify_v101_1206.py` → `verify-v101-1206.json`)

| 항목 | 1280×900 | 390×844 |
|---|---|---|
| 콘솔 오류 / 페이지 예외 | 0 / 0 | 0 / 0 |
| 23개 라우트 가로 넘침 | 0px | 0px |
| 회차 / 표지 | 106 / 106 | 동일 |
| 4단 / 8단 카드 | 424 / 848 | 동일 |
| 새 회차 인포 8단 | 카드 8 · 그림 16 · 캡션 16 | 동일 |
| 그림 로드(라이브) | 16/16 · 폭 480 | 16/16 · 폭 480 |
| `#/info8` 타일 | 106 | 106 |
| 회귀 | 배너 10 · 글씨 크기 5 | 동일 |

- 스크린샷: `work/v101-live-info8.png` · `work/v101-live-desktop.png` (로컬 빌드: `work/v101-bio-info8.png` · `work/v101-bio-desktop.png`)

## 6. 배포 (2026-12-06)

| 항목 | 값 |
|---|---|
| PR | `junyoung3723/12-1-ai-` **#130** → `main` 머지 |
| 크롬 웹 | `junyoung3723/jarvis-field-notes` `79496cd` · https://junyoung3723.github.io/jarvis-field-notes/exam2/ · index.html **1,979,016 bytes** · d1 1,245,262 · d2 2,588,978 · d3 2,983,309 · d4 1,276,977 · d5 53,516 · covers 106 · info8_img **1,696** |
| 라이브 검증 | 위 5장과 동일 — 콘솔 0 · 예외 0 · 넘침 0 · 신규 16그림 480px 로드 |
| 피클 미니앱 | `c1c3c600-d1df-469b-8259-0d445997228d` **10,322,507 bytes**(9.84MB, 10MiB 이내 · 여유 163,253) · 표지 106장 320px q52 · 둥근체 700/800 CDN 대체(v96 방식) |
| 이슈 | `#25` 코멘트 |
