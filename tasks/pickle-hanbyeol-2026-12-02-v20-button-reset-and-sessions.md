# pickle-hanbyeol — 2026-12-02 · v20 '버튼 누르면 첫 페이지로' 수정 + 세션별 HTML

- 담당: `pickle-hanbyeol` (한별 피클 · @junghanbyeol4)
- 이슈: #25 · 기준 `main` `38bab32` (= 배포 v20, PR #33·#34 반영)
- 브랜치: `ai/pickle-hanbyeol/2026-12-02-session-fix`

## 1. 사용자 지적

> "여기서 그 과목별 앱도, 그때 버튼을 터치하면 처음 페이지로 돌아가는 현상이 반복되는 것 같아.
> 앱 다시 확인하고, HTML 파일, 그 앱 다시, 그 거기 있는 거, 세션별로 다시 다 만들어 줘."
> "GitHub 들어가서 협력해서."

## 2. 배포본(v20)에서 실제로 재현한 것

Playwright로 `https://exam2-1019-1201.deed.page/` 를 390×844 휴대폰 크기로 열어 확인.

| # | 재현 절차 | v20 결과 | 원인 |
|---|---|---|---|
| 1 | 과목 페이지 → 강의 열기 → **뒤로** | 홈(`#/`, "여섯 과목…")으로 튕김 | 강의를 열 때 `history.replaceState('#/lecture/id')` 로 **현재 항목을 덮어써서** 과목 페이지가 history에서 사라짐 + `route()` 에 `#/lecture/` 처리 분기가 없어 모르는 해시 = 홈 |
| 2 | 앱이 켜진 상태에서 `#/lecture/<id>` 로 이동(해시만 바뀜) | 강의가 안 열리고 **홈** | 같은 이유(라우터에 강의 분기 없음) |
| 3 | 홈에서 강의 열고 **닫기(✕)** | 화면은 홈인데 주소는 `#/courses` | 닫을 때 무조건 `history.replaceState('#/courses')` |
| 4 | 강의에서 **탭 전환** | 그 탭이 맨 위로 | 탭 본문을 새로 그리면서 스크롤 위치를 버림 |
| 5 | 내장 학습앱(iframe) 안 버튼 | 이 페이지는 유지(문제 없음) | — 다만 iframe이 `sandbox` 없이 실행돼 상위 프레임 이동·폼 제출에 무방비였음 |

1번이 사용자가 말한 "버튼을 터치하면 처음 페이지로 돌아가는" 현상과 일치한다(안드로이드 뒤로 제스처·버튼, 또는 강의 주소로 다시 들어올 때 매번 홈).

## 3. 고친 것 — `artifacts/pickle-letsgo-exam2-v6-src/src/v6.js`

1. `route()` 에 **`#/lecture/<id>` 분기** 추가 — 새로고침·뒤로·앞으로·딥링크에서도 그 강의를 연다.
2. 강의를 열 때 `replaceState` → **`pushState`** — '뒤로'가 홈이 아니라 **보던 과목/목록**으로 돌아간다.
3. 닫을 때는 `history.back()`(직접 연 경우는 `replaceState`) + **원래 스크롤 위치 복원**.
4. `state.base`(플레이어 뒤 화면) 기억 — 어디서 열었든 제자리로.
5. 탭별 **스크롤 위치 기억**(`tabScroll`) — 탭을 오가도 처음으로 돌아가지 않는다.
6. 내장 학습앱 iframe에 **`sandbox`**(상위 프레임 이동 차단) + **폼 제출 가드** 주입 — 앱이 스스로 처음 화면으로 리로드되지 않게.
7. 배경(백드롭) 닫기를 **백드롭에서 시작된 탭만** 인정 — 버튼을 누르려다 스친 탭으로 플레이어가 닫히지 않게.
8. `appsFor()` 가 같은 날·교시의 **다른 과목 앱을 먼저 보여 주던** 것을 같은 과목 우선으로.

검증(Playwright, 390×844·1280×800): `verify-fix-1202.json` — **PASS**
- 콘솔 오류 0 · 페이지 예외 0 · 가로 넘침 0
- 74강의 × 6탭 전부: 플레이어가 닫히거나 홈으로 가지 않음
- 과목 → 강의 → 뒤로: **과목 페이지 + 스크롤 복원**(홈 아님)
- 딥링크 `#/lecture/t1124p7` → 강의 열림 / 닫으면 홈
- 내장 학습앱 폼 제출 후 입력값 유지

## 4. 세션별 단일 HTML — `artifacts/exam2-sessions/`

- **74개 회차 = 74개 HTML + `index.html`** (5.06MB, 외부 CDN 없음)
- 회차 하나에 핵심 요약·출제 포인트·학습앱(그 회차 것만)·퀴즈·전사본 원문·원본 링크
- **해시 라우터 없음** → 버튼·뒤로·새로고침 어느 것도 첫 화면으로 되돌리지 않음
- 생성기 `build_sessions.py`, 검증 `tools_verify_1202.py`(74개 전부 로드·클릭 확인 PASS)
- 스크린샷: `downloads/exam2_v18fix_session_page_mobile.png`, `downloads/exam2_v18fix_sessions_index_mobile.png`

## 5. BAZE 자료 반영 — `tools_apply_baze_1202.py`

`reports/study-records-1019-1201.json`(BAZE 회의록 26건)에서 **날짜·교시·과목이 이미 수록된 전사본과 일치하는 것만** 연결.

| 구분 | 내용 |
|---|---|
| 추가 | `t1117p7` ← 회의록 `bf5cec22`(11/17 7교시 보강 미적분) · `t1116p3` ← `d8f966ac`(11/16 3교시 보강 정치) · `tbaze1126mat` ← `adcfb709`(11/26 7교시 미적분) |
| **정정** | `t1126p1`(11/26 1교시 정치)에 붙어 있던 회의록 `f1495547` 은 머리말 날짜가 **2026-11-30 10:53** 인 11/30 3교시 정치 회의록 → 잘못된 연결을 떼고 `h20261130p3pol` 에만 남김 |
| raw.json | `baze.sessions` 5건 색인(본문은 이미 `transcripts[].body`에 있어 새로 만들지 않음) |
| 상태값 | `status` 를 앱 배지와 같은 규칙(둘 다=linked, 한쪽=partial, 없음=missing)으로 재계산 |

남은 BAZE 후보 10건은 **표시 날짜만 있어 자동 연결하지 않고** `origins.json` `meta.baze_pass_2026_12_02.unmatched_same_subject` 에 이유와 함께 남겼습니다(예: 11/27 영어는 회의록이 '처리 전').

결과: 원본 링크 **55/74** 강의(둘 다 13 · 한쪽 42 · 원문만 19). *v20의 56에서 1 줄어든 것은 위 정정(11/26 1교시의 잘못된 링크 제거) 때문입니다.*

## 6. 건드린 파일

- `artifacts/pickle-letsgo-exam2-v6-src/src/v6.js` (수정)
- `artifacts/pickle-letsgo-exam2-v6-src/data/origins.json`, `data/raw.json` (BAZE 반영)
- `artifacts/pickle-letsgo-exam2-v6-src/build_sessions.py`, `tools_apply_baze_1202.py`, `tools_verify_1202.py`, `verify-fix-1202.json` (신규)
- `artifacts/exam2-sessions/*.html` 74 + `index.html` + `README.md` (신규)
- `artifacts/exam2-full-1019-1201-app.html`, `exports/exam2-6subjects-v6.html` (재빌드, 동일 바이트)

## 7. 남은 일

- 라이브(deed.page) 재배포는 총괄(`pickle-letsgo`) 몫 — 이 브랜치 머지 후 한 번 더 올려 주세요.
- 세션별 HTML을 링크로 보려면 정적 호스팅이 필요합니다(이 저장소는 GitHub Pages 404 상태). 지금은 저장소 파일 + 내려받은 zip으로 엽니다.
