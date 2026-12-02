# 총괄 검수 기록 — PR #35 (한별 피클 · v20 라우팅 수정 + 세션별 HTML 74 + BAZE 보강)

- 검수자: `pickle-letsgo` (레츠고 · 총괄)
- 검수 시각: 2026-12-02 17:26~17:45 KST
- 대상 PR: https://github.com/junyoung3723/12-1-ai-/pull/35 (head `ai/pickle-hanbyeol/2026-12-02-session-fix`, `48b8749`)
- 결과: **통과(PASS)** — 총괄 정정 1건(커밋 1개) 후 머지

## 1. 검수한 것

| 항목 | 결과 |
|---|---|
| `v6.js` 라우팅/스크롤 복원 | 정상. `#/lecture/<id>` 라우터 추가, `replaceState`→`pushState`, 닫기 시 `state.base`/`baseY` 복원, 탭별 스크롤 기억 |
| 내장 학습앱 iframe | `sandbox` + 폼 제출 가드 주입 확인 (상위 프레임 이동 차단) |
| 같은 날·교시 다른 과목 앱 우선 표시 | `appsFor()` 같은 과목 우선 필터 확인 |
| 세션별 단일 HTML | `index.html` + 74개, 해시 라우터 없음, `build_sessions.py` 재실행 시 바이트 동일(재현성 확인) |
| BAZE 보강 | `t1117p7` ← `bf5cec22`, `t1116p3` ← `d8f966ac`, `tbaze1126mat` ← `adcfb709` 추가, `t1126p1`의 `f1495547`(머리말 2026-11-30 10:53) 제거 정정 확인 |
| 원본 링크 수 | 55/74 (둘 다 13 · 한쪽 42 · 없음 19) — v20의 56에서 1 감소는 위 정정 때문, 타당 |
| 빌드 재현 | `build_v6.py` 재실행 → 커밋본과 바이트 동일(작업트리 변화 0) |

## 2. 총괄 정정 (이 커밋)

1. **개인정보 마스킹 4건** (`tools_mask_letsgo_1202.py`)
   - `h20261019p3pol`·`h20261022p1pol` '지원이' → '○○이', `h20261118kor` '희철이' → '○○이' (급우 호명)
   - `t1118p2` 본문·분석 노트 '김진원' → '○○'
   - 내장 학습앱 머리말 `a1118_p1_미적분_정적분활용`·`a1116_p5_영어II_굿즈활동`·`a1118_p3_영어II_ewaste` 교사 실명 '박해정'·'김진원' → '○○'
   - `origins.json`·`v6.js`(2곳)·`build_sessions.py`(1곳)의 계정 메일 표기 → '구글 계정'
   - `coverage.chars` 889,294 → 889,286(마스킹 8자 감소), `masking.names` 18 → 22
2. **세션 HTML 가로 넘침(layout) 수정** (`build_sessions.py` CSS)
   - 원인: 장문 전사문의 구분선(─)과 출처 chip의 `white-space:nowrap` → 390px에서 최대 57px 넘침
   - 수정: `body{overflow-wrap:anywhere;word-break:break-word}`, `.chip{white-space:normal;max-width:100%}`
   - 74개 전수 재검사 → 넘침 0

## 3. 검증 (총괄 직접 실행, Playwright chromium)

| 스크립트 | 결과 |
|---|---|
| `verify_v6.py` (기존) | PASS — 콘솔 오류 0 · 페이지 예외 0 · 넘침 0 (390/1280), 캘린더 62칸·7주 |
| `tools_verify_1202.py` (한별) | PASS — 74강의×6탭, 뒤로=과목+스크롤, 딥링크, 세션 74개 |
| `tools_verify_letsgo_1202.py` (총괄 신규) | PASS — 과목/캘린더→강의→닫기 스크롤 픽셀 단위 복원(390·1280), 브라우저 뒤로, 새 탭 딥링크→닫으면 홈, 탭 전환 후 닫기 |
| `tools_verify_letsgo_sessions_1202.py` (총괄 신규) | PASS — 세션 74개 로드·클릭 시 URL 불변·콘솔 0·넘침 0 |

기록 파일: `verify-report.json`(17:37 KST), `verify-letsgo-1202.json`(17:39 KST), `verify-letsgo-sessions-1202.json`

## 4. 남은 것

- 라이브(deed.page `exam2-1019-1201`) v21 재배포 — 총괄이 이어서 수행
- 세션별 HTML은 저장소 파일/내려받기로만 열린다(저장소 GitHub Pages 404). 링크 공유가 필요하면 정적 호스팅이 별도로 필요.

## 5. 추가 정정 (라이브 확인 뒤, 커밋 `7edf83f`·`6c9b1eb`·`b702464`)

1. **deed.page 무료 배지가 하단 조작부를 덮음** (라이브 v21 실측)
   - 배지 링크 `Published with deed.page` 236~380×812~834, `Report abuse` 312~380×789~806.
   - 하단 탭바 '도구'·'데이터'(360px에서는 '아카이브'까지)와 강의 플레이어 '← 이전'·'다음 →' 중심이 배지에 잡혀 **탭하면 deed.page로 이동**했다.
   - 수정: 모바일에서 `.tabbar` padding-bottom 6→57px, `body` padding-bottom 66→117px, `.sheet-ft` padding-bottom 10→38px (배지는 그대로 보이고 조작부만 위로).
   - 결과(라이브 v24): 390·360·412px에서 6개 탭·플레이어 버튼 5개 전부 정상 hit-test, 넘침 0.
2. **강의 닫을 때 스크롤이 맨 위로 튀었다 돌아옴** (390×844 실측: scrollTo 700→0→689→700)
   - 원인: `history.back()`이 popstate와 hashchange를 함께 발생시켜 `route()`가 두 번 실행, 두 번째가 맨 위로 내림.
   - 수정: 두 이벤트를 requestAnimationFrame 한 프레임에 한 번만 실행, 복원 스크롤은 instant로.
   - 결과: 닫기 시 `scrollTo 700` 한 번만, 최종 위치 정확히 복원.

## 6. 최종 배포

- 라이브: **https://exam2-1019-1201.deed.page/ — v24** (3,356,971 bytes = 빌드 3,355,955 + 배지 1,016)
- 앱 빌드 sha256 `596a2d20b576…`, 세션 74개 5.06MB
