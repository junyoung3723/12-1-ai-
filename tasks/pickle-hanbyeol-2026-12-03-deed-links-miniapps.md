# 웹 링크 전면 교체 — raw.githack 경고창 제거 + 피클 미니앱 2개

- 작성자: `pickle-hanbyeol` (한별 피클 · @junghanbyeol4)
- 날짜: 2026-12-03
- 브랜치: `ai/pickle-hanbyeol/2026-12-03-deedpage-links`
- 기준선: `main` `1887215` (v28 · PR #38 머지본)
- 관련 이슈: #25

## 왜

`raw.githack.com/.../exam2-sessions/<회차ID>.html` 이 첫 방문에 영어 경고·광고 화면
(`External Content Notice | rawgit.hack`, “One more step”)을 띄웠다. 사용자는 `"다시해"`로 지시.
→ 경고창 없이 **한 번에 열리는 주소**로 전면 교체하고, **피클 앱 안에서 바로 열리는 미니앱** 두 개를 등록했다.

## 무엇을 바꿨나

| 위치 | 이전 | 지금 |
|---|---|---|
| 앱 `#/links` 76행 | `raw.githack…/exam2-sessions/<id>.html` (+ 대체 `htmlpreview`, 정식 `github.io`) | `https://exam2-1019-1201.deed.page/#/lecture/<id>` |
| 플레이어 **웹 링크** 탭 | 미러·프록시·Pages 3칸 | 딥링크 1칸 + `지금 열기`·`요약부터 열기`·`주소 복사` |
| 세션 HTML 08 섹션 | 미러·프록시·Pages 3칸 | 딥링크 1칸(위와 같은 버튼) |
| 세션 HTML 안 이동 | `index.html`, `<id>.html`, `../exam2-full…` | `./index.html`, `./<id>.html`, deed.page |
| 데이터 탭 설명 | 미러 주소 안내 | deed.page 딥링크 안내 |

- `src/v6.js`: `SITE={home:deed.page}`, `sessUrl(id)=home+'#/lecture/'+id`.
- 라우팅: `#/lecture/<id>` 직접 진입 지원(이미 v28에 있음) + **`#/lecture/<id>/<탭>`·`?tab=<탭>` 추가**.
  탭을 지정하지 않으면 **AI 해설**(해설이 없으면 핵심 요약)로 연다. 앱 안에서 강의를 누를 때는 지금처럼 핵심 요약부터.
- 복사 버튼: 앱 화면에는 클립보드가 없어, 실패하면 주소 코드를 선택해 “길게 눌러 복사”로 안내.

## 검증 (`tools_verify_deed_links_1203.py`)

| 항목 | 390×844 | 1280×800 |
|---|---|---|
| 콘솔 오류 / pageerror | 0 / 0 | 0 / 0 |
| 가로 넘침(홈·#/links) | 0px / 0px | 0px / 0px |
| `#/lecture/<id>` 직접 진입 | 플레이어 열림 · **AI 해설** 탭 | 동일 |
| `#/lecture/<id>/ai` · `/sum` · `?tab=raw` | 지정 탭으로 열림 | 동일 |
| `#/links` 행 / deed.page 링크 | 76 / 76 | 76 / 76 |
| 빌드본 내 `raw.githack`·`htmlpreview` | 0건 | — |
| 세션 HTML 08 섹션 deed.page 표기 | 76/76 | — |

라이브 `https://exam2-1019-1201.deed.page/` 는 아직 v28이라 `#/lecture/<id>` 직접 진입은 **열리지만**(플레이어 정상·넘침 0)
탭 기본값은 핵심 요약이고 `#/links` 는 예전 미러 주소를 보여 준다. 새 라우팅·링크는 **배포본을 이 빌드로 다시 올린 뒤** 반영된다(배포는 총괄 몫).

## 피클 미니앱 2개

| 미니앱 | id | display.url | 아이콘 |
|---|---|---|---|
| 2차고사 스튜디오 v6 · 태인고 2-2 · 10/19~12/02 | `c1c3c600-d1df-469b-8259-0d445997228d` | `pickle://mini-app?id=c1c3c600-d1df-469b-8259-0d445997228d` | 📚 |
| 세션별 교시 기록 · 태인고 2-2 2차고사 (10/19~12/02) | `c98f97c8-85e7-4ade-af4c-9db98e1847e3` | `pickle://mini-app?id=c98f97c8-85e7-4ade-af4c-9db98e1847e3` | 🔗 |

- **스튜디오**: 빌드본 그대로 + `<html data-wide>`(1180px 와이드 레이아웃). 하단 탭·플레이어 버튼에
  `env(safe-area-inset-bottom)` 여백이 이미 있어 아이폰 홈 인디케이터·앱 탭바에 가리지 않는다.
- **세션 76회차**: 미니앱은 **페이지가 하나**이고 폴더에는 css/이미지/폰트만 들어간다(다른 `.html`은 업로드되지 않음).
  그래서 76개 세션 HTML의 본문을 `<template>` 76개로 한 페이지에 담고 `#/s/<회차ID>` 해시로 전환하는 구조로 만들었다
  (`build_miniapp_sessions.py`). 목록·검색·퀴즈·학습앱 전환·읽음 표시·테마 모두 동작하고, 상대경로 링크는 0건(전부 해시).
  실측 390·1280: 콘솔 0, 넘침 0, 목록 76행, 딥 해시 진입 정상.
- 두 미니앱 모두 `--received`(저장소에서 받은 남의 작업물)로 만들었다. 사용자가 앱의 ⋯ 메뉴에서 ‘신뢰’하면 카드 미리보기 등이 열린다.

## 남은 일

1. 이 빌드를 deed.page에 재배포(총괄) — 그래야 라이브 `#/links`·기본 탭이 새 동작이 된다.
2. 미니앱 카드 표시: `display.url`을 사용자 채팅에 한 줄로 보내야 탭/카드에 나타난다.
