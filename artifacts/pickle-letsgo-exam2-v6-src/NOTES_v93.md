# v93 — 06 KEYWORDS 한 줄 뜻 다듬기 · #/archive 320px 넘침 보완 (2026-12-06, pickle-letsgo)

| 항목 | 값 |
|---|---|
| 브랜치 | `feat/text-polish-1205` |
| 베이스 | `origin/main` `29772b3` (PR #109 · 라이브 v92) |
| 새 파일 | `data/kw_glossary.json`(한 줄 뜻 사전 246개) · `tools_polish_keywords_1206.py` · `NOTES_v93.md` |
| 변경 | `data/infographics8.json`(카드 6만) · `src/v6.js`(키워드 '단원' 표식) · `src/info8.css`(표식 스타일) · `src/v6.css`(`#/archive` 320px) · `tools_verify_info8_1206.py`(키워드 검사 2종) |
| 단일본 | `artifacts/exam2-full-1019-1201-app.html` = `exports/exam2-6subjects-v6.html` **13,438,354 bytes** (`sha 047cb06f727a`, md5 `f27fa5c27a853397cb0d57435c4d3ae0`) |
| 배포 | PR **#112** 머지(`072c89b`) → `SPLIT_VER=20261206v93 python3 tools_split_deploy.py` → `sh publish.sh site --slug exam2-1019-1201` · deed **v93** · files 113 · 12,875,876 bytes |
| 분할 | index 807,783 · d1 1,243,155 · d2 1,287,940 · d3 1,293,124 · d4 2,974,494 · d5 3,523,931 · d6 53,516 (모두 4MB 미만) |
| 단일본 배포 | `downloads/태인고_1019_1201_교시별_2차고사_정리앱.html` (빌드와 md5 동일, 이전본 `_pre_v93.html`) |

## 1. 06 KEYWORDS — 문장 조각을 한 줄 뜻으로

v90 보고서 §5에 남긴 한계("한 줄 뜻이 회차 문장을 잘라 쓴 조각")를 없앴다.

- **낱말 조각 키워드 제거** — `준비해야`, `챕터까지`, `가까운 B`, `구간이나`, `아무에게나`, `no`, `was`처럼 문장 토막이던 키워드를 버리고, 그 회차 본문에 실제로 나온 용어를 쓴다.
- **한 줄 뜻 246개 사전** — `data/kw_glossary.json`. 과목별(생명과학 52 · 독서와작문 46 · 물리학Ⅰ 44 · 영어Ⅱ 43 · 정치 32 · 법과사회 18 · 미적분Ⅰ 30)로 정리했고, 공유 용어(주제·제목·근거·속도·위치 등 14개)는 쓰이는 과목을 지정했다.
- **선정 방식** — 회차 전사본 + AI 해설 + 기존 4단 카드의 텍스트에서 사전 용어를 찾아 (등장 횟수 × 희소도)로 6개를 고르고, **본문에 먼저 나온 순서**로 놓아 `chain`이 수업 흐름을 따르게 했다.
- **부족한 회차** — 본문 용어가 3개 이상이면 같은 단원 필수 용어를 최대 2개, 본문이 짧으면(0~2개) 3개까지 채웠다. 채운 용어에는 화면에 `단원` 표식을 붙이고 카드 문구도 "같은 단원 필수 용어 n개를 더했다/위주로 묶었다"로 밝힌다.
- **결과** — 카드 105 · 키워드 615개(본문 매칭 579 · 단원 보충 36). 6개 카드 95, 5개 7, 4개 1, 3개 2. 카드 6의 SVG 105개는 새 라벨로 다시 그렸다(골격·색·배치는 그대로).
- 1~4장 카드 문구·5·7·8장·기존 `#/info4` 420장은 손대지 않았다(`tools_verify_info8_1206.py`가 1~4장 문구 불변을 420장 전부 대조).

## 2. `#/archive` 320px 가로 넘침 15px

- 원인: `.post .pd`(회차 꼬리표 "옆반 · 교시 확인 필요")가 `flex:none`이라 줄어들지 못해 카드 오른쪽으로 111px 밀어냈다.
- 수정: `.post .pd`를 `flex:0 1 auto; min-width:0; max-width:44%; text-overflow:ellipsis`로, 520px 이하에서는 `max-width:36%`·12px·카드 여백 축소.
- 결과: 320×720에서 `#/archive` 포함 10개 라우트 가로 넘침 0(v88부터 남아 있던 결함).

## 3. 검증

`LD_LIBRARY_PATH=…/chromedeps… python3 tools_verify_info8_1206.py --file …`

| 항목 | 1280×900 | 390×844 |
|---|---|---|
| 데이터 | 회차 105 · 카드 840 · SVG 840 · 3.3MB · 오류 0 | 동일 |
| 콘솔 오류 / 예외 | 0 / 0 | 0 / 0 |
| 라우트 21개 가로 넘침 | 0 | 0 |
| 인덱스 타일 / 카드 8장·SVG 8 | 105 / 8·8 | 105 / 8·8 |
| 학습앱 8장 도크 | 1개·8장 | 1개·8장 |

- 320×720 추가 확인: `#/archive`·`#/`·`#/info8`·`#/apps`·`#/data`·`#/today`·`#/school`·`#/hub`·`#/scope`·`#/calendar` 넘침 0·콘솔 0.
- 라이브 검증: `python3 tools_verify_info8_1206.py --live https://exam2-1019-1201.deed.page/` → 데스크톱·모바일 콘솔 0 · 예외 0 · 넘침 0. 응답 헤더 `x-deed-version: v93`.
- 스크린샷: `downloads/exam2_1206_dawn_desktop.png`(1280×900) · `downloads/exam2_1206_dawn_mobile.png`(390×844) — 06 KEYWORDS 카드의 정리된 한 줄 뜻.
- 키워드 검사 추가: 카드마다 3~6개, 뜻이 10자 이상·말줄임(`…`) 없음·마침표로 끝남, `src`가 `lec`/`subj` 중 하나.

## 4. 확인하지 않은 것

- 단일본+라이브 링크를 Gmail(`a37233095@gmail.com`)로 발송: messageId `1a2479f781fc01d7`, 첨부 13,438,354 bytes 확인.
- 브라우저 실행에 필요한 `libnspr4`가 기본 경로에 없어 `LD_LIBRARY_PATH`로 `/workspace/.local/chromedeps`를 지정해 검증했다(환경 문제, 앱과 무관).
- `work/_src1205`의 전사 4건(전주·음성·1수학·ㅊ차)은 가족 대화·잡음이 섞인 개인 녹음이라 앱 데이터로 넣지 않았다.
