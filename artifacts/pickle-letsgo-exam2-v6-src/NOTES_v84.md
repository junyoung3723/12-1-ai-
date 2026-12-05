# v84 — 2학기 학사일정·수행 기록 추가·배포 (2026-12-05 12:1x, pickle-letsgo)

> 배포 직후 PR #100(`v84-polish`)이 **v85**로 재배포했습니다. v85에도 `STUDYCAL`·`#/school`·홈 카드가 그대로 살아 있는 것을 라이브에서 확인했습니다(29항목 · 콘솔 0 · 넘침 0).

| 항목 | 값 |
|---|---|
| 브랜치 | `ai/pickle-letsgo/2026-12-05-baze-cal-study` (PR **#95**, head `a3ae8f0`) |
| 베이스 | `main` `88b2f6d` (PR #98 v82 · PR #99 v83) |
| 머지 | `cf9283f` (Merge pull request #95), 충돌 0 (rebase로 사전 해소) |
| 데이터 | `data/study_calendar.json` 신규 — 올인원 캘린더 1,539건 → 공부 데이터 **29건**(새 24 · existing 5) |
| 화면 | `#/school` 학사일정·수행 기록 + 홈 맨 아래 요약 카드 |
| 빌드 | `artifacts/exam2-full-1019-1201-app.html` **7,831,886 bytes** (`md5 a2d81a9a6ef4d03f620a948d70bb90e4`) |
| 배포 | `SPLIT_VER=20261205v84 python3 tools_split_deploy.py` → `sh /workspace/tmp/publish.sh site --slug exam2-1019-1201 --client pickle-letsgo` |
| 배포 응답 | **v84** · bytes 7,832,105 · files 6 · `https://v84--exam2-1019-1201.deed.page/` |
| 분할 | index 706,017 · d1 1,243,155 · d2 1,287,940 · d3 1,293,124 · d4 2,974,494 · d5 327,375 (모두 4MB 미만) |
| 라이브 검증 | 1280×900·390×844 — 콘솔 오류 0 · 페이지 오류 0 · 가로 넘침 0 · `#/school` 29항목 5개월 · 홈 카드 1 · `#/scope` 3일 · `#/calendar` 7주 · `#/tasks` 11 · `#/info4` 105타일 · `#/today` OK |
| 단일본 | `downloads/태인고_1019_1201_교시별_2차고사_정리앱.html` (빌드와 md5 동일, 이전본 `_pre_v84.html`) |
| 스크린샷 | `downloads/exam2_v84_school_desktop.png` · `_school_mobile.png` · `_home_card_desktop.png` · `_home_card_mobile.png` (라이브) |

## 메모

- v82·v83과 같은 파일(`build_v6.py`, 빌드 HTML)에서 충돌 → **rebase로 미리 풀고** 올렸다. `build_v6.py`는 `v67.css`·`editorial.css` 뒤에 `studycal.css`, `JELLY` 뒤에 `studycal.js`를 붙이는 형태(레이어 순서 V67·EDITORIAL 유지).
- 원본 캘린더에는 개인 일기(교회·가족·날씨·AI 작업 일지)가 섞여 있어 **저장소에 넣지 않았다**. 원본은 `work/baze_cal_extract/`에만 있고, 커밋은 공부 데이터 29건뿐이다.
- 캘린더 API(`/api/data`)는 로그인 없이 열린다(응답 헤더 `x-robots-tag: noindex`). 추출 시점 revision 24 · updatedAt 2026-11-23 22:30.
- 기존 결함(이번 변경과 무관, v77부터): 1280px에서 `.brand` 박스가 y=-67·높이 198px로 잡혀 브랜드 글자가 세로로 쪼개져 본문을 덮는다. v82·v83 디자인 개편에서도 남아 있다.
