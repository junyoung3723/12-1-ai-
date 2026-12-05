# 10/08 6교시 생명과학 — 별도 PR로 추가·정제 (2026-12-05, pickle-letsgo)

- 브랜치: `ai/pickle-letsgo/2026-12-05-bio-1008-p6`
- 원본: 사용자 업로드 `work/bio_1008_p6.txt` (20,961바이트, 2026-10-08 15:21 시작, 끝 `화9`에서 잘림)
- 대상: `artifacts/pickle-letsgo-exam2-v6-src/` → `artifacts/exam2-full-1019-1201-app.html` / `exports/exam2-6subjects-v6.html`

## 1. 중복 검사

- `main`(`96a1aa8`, PR #74 머지 후) 최신에서 시작.
- 기존 101회차의 `date` 전수 확인: `2026-10-19`~`2026-12-03` 27개 날짜. `2026-10-08` 없음.
- 내용 기준 확인: 생명과학 회차 9개(`h20261028p2bio`·`h20261103bio`·`h20261104p2bio`·`tapp1110b`·`tr1111p2`·`tapp1112`·`t1117p56`·`h20261126p5bio`·`h20261201p6bio`·`m1202p2bio`)의 제목·본문에 `항상성`·`자율신경`·`교감신경`·`체온` 키워드 없음.
- 결론: **겹치는 회차 없음. 신규 1회차(102번째)로 추가.**

## 2. 성격 확인 — 2차고사 범위 밖 복습 회차

- `base.json` 생명과학 범위: `교과서 120~199쪽`, `fnote`: "항상성·자율신경은 120~199쪽 범위 밖(이전 단원)이라 뺐습니다."
- 이 회차 본문은 항상성·자율신경·체온 조절·호르몬이 전부. 즉 **2차고사 출제 범위가 아닌 복습 회차**다.
- 그래서 생명과학 커리큘럼에 `2차 범위 밖 복습` 단원으로 따로 넣고, 플레이어에 그 단원명이 칩으로 보이게 했다. 시험 범위·출제 유추 데이터(`v7.json`·`forecast`)는 건드리지 않았다.
- 전사본의 "화요일날" 시험 안내는 10/08 시점의 다음 시험을 가리킨다. 2차고사(12/07~09) 예고가 아니므로, 코멘트 `note`에 그 사실을 적었다.

## 3. 1차 정제·마스킹

- 머리말(`**2026년 10월 8일 목요일 오후 3시 21분(KST)** 6교시 생명과학과 잡담`)은 메타데이터(date·period·title)로 옮기고 본문에서 제거.
- 저장소 기존 마스킹 목록에 있는 이름 중 이 전사본에 나온 것: 급우 호명 `지우` 1건, 교사 이름 `혜정` 1건 → `○○`.
- 이름 여부가 불확실한 호격 `유아야` 1건도 `○○야`로 가림(과잉 마스킹 쪽을 택함).
- 전화번호·이메일·학번 없음(`2[1-3]\d{2}` 패턴 0건).
- 오타·잡담·군더더기·잘린 끝은 그대로 둠. 끝은 `…시험 문제를 조금 더 쉽게 내기 위해서 화9`에서 끊긴다. 없는 내용은 채우지 않았다.

## 4. 데이터 반영 (스키마 준수)

| 파일 | 내용 |
|---|---|
| `data/raw.json` | `transcripts[]`에 `h20261008p6bio`(date 2026-10-08, period 6, 생명과학, 9,010자) 추가. `coverage` lessons 101→102, first `2026-10-08`, chars 재계산 1,322,434. `masking.added_2026_12_05` 기록 |
| `data/ai/11_bio1008_1205.py` | 새 회차 AI 해설(`line`·`concept` 5문단·`points` 4·`traps` 4·`memo` 3). 전사본과 범위표만 근거 |
| `data/ai_notes.json` | `build_ai_notes.py`로 병합 — 102/102 |
| `data/comments.json` | 선생님 코멘트 9건(`c181`~`c189`, scope 1·key 5·exam 3·task 1). 각 항목에 원문 `quote`(전사본 부분 문자열 검증)와 정제문 `clean`, `note` |
| `data/origins.json` | `h20261008p6bio` = `status: missing`(사용자 업로드 원음만, 원본 세션 링크 없음) |
| `data/courses.json` | 생명과학 `2차 범위 밖 복습` 단원에 편성 |
| `data/apps97.json` | `tools_session_apps_1205.py` 재실행 — 1:1 내장 학습앱 102개(기존 101개는 `random.seed(tid)`로 동일) |
| `src/head.html`·`src/v6.js` | 회차·앱·코멘트 수 표기 101→102, 180→189 |

## 5. 빌드·검증

- `python3 build_ai_notes.py` → 해설 102 / 강의 102
- `python3 build_v6.py --check` → lectures 102, ai 102, comments 189, 6.7MB
- `python3 tools_verify_bio1008_1205.py` (로컬, 390×844·1280×900)
  - `#/lecture/h20261008p6bio/ai` 직접 진입 → 플레이어 열림, 제목·`10월 8일 (목) 6교시`·`원문만` 배지
  - AI 해설 5문단, 학습앱 탭 `이 회차 전용 학습앱` + iframe, 전사본 9,010자·끝 `화9`·`○○` 마스킹
  - 코멘트 화면 189건 중 10/08 회차 필터 9건
  - 콘솔 오류 0 · 페이지 예외 0 · 가로 넘침 0
- `tools_click_verify.py`(로컬) — 홈·과목·강의·플레이어·탭·읽음 표시 전 항목 PASS, 콘솔 0·넘침 0
- 스크린샷: `downloads/공부앱_bio1008_확인.png`

## 6. 배포 (2026-12-05)

- PR #75 → main `b14b2e1` 머지.
- `SPLIT_VER=20261205v69 python3 tools_split_deploy.py` → `tar -czf site_v69.tar.gz -C site .` → `POST /v1/sites?slug=exam2-1019-1201` → **HTTP 200, v69, 6 files, 7,028,183 bytes**.
- 라이브 `tools_verify_bio1008_1205.py https://exam2-1019-1201.deed.page/` — 390·1280 모두 PASS(콘솔 0·예외 0·넘침 0, 코멘트 9건, 전사본 `화9`).
- 단일본 `downloads/태인고_1019_1201_교시별_2차고사_정리앱.html` md5 `818ffac8…` 빌드와 동일.
- 상세: `deploy/exam2_full/NOTES_v69.md`.

## 7. 참고

- `artifacts/exam2-sessions/`(회차별 단일 HTML)는 12/04 이후 데이터와 어긋나 있어(색인 97회차 표기 등) 이번 PR에서 재생성하지 않았다. 앱·deed.page 배포본에는 영향이 없다. 필요하면 `python3 build_sessions.py`로 따로 정리한다.
