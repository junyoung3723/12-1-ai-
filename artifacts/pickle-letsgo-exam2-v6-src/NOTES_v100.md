# v100 — 전체 UX 다듬기 · 마지막 부분(푸터) · PR (2026-12-06, pickle-hanbyeol)

| 항목 | 값 |
|---|---|
| 브랜치 | `ai/pickle-hanbyeol/2026-12-06-v100-ux-polish` |
| 베이스 | `origin/main` `e2702ab` (PR #127 · v99 병합) |
| 새 파일 | `src/v100.css` · `src/v100.js` · `tools_verify_v100_1206.py` · `verify-v100-1206.json` · `NOTES_v100.md` |
| 변경 | `src/v6.js`(푸터 카드·v100 표기·라우트 스크롤·데이터 화면 v100 카드) · `src/v99.css`(`[hidden]` 버그 수정) · `build_v6.py`(v100 레이어 합치기) · `src/head.html`(`app-version` v100) |
| 보존 | v99 배너 10·기능 10·그라데이션·터치, v98 글씨 크기 5단계·글씨체 15종, v97 120프레임 배경·12초 영상, v96 둥근 글씨체, v95 시험범위 보드·표 3·그래프 3·스크롤 3D, v94 8단 3D 그림 1,680장 — 데이터·코드 그대로, v100은 맨 뒤에 덧붙이는 레이어만 쓴다 |

## 1. 푸터(마지막 부분) — 원장형 카드 + 맨 위로

모든 화면 맨 아래에 `.v100-fx` 카드를 둔다. `footer()`가 만드는 HTML에 `${v100Footer()}`를 넣어 20개 뷰·studycal 뷰까지 한 번에 적용된다.

| 요소 | 내용 |
|---|---|
| 머리줄 | `빠른 이동 · QUICK NAV` (mono 대문자) + 오른쪽 `맨 위로 ↑` (min-height 40px) |
| 칩 6 | `01 홈` `#/` · `02 시험범위` `#/scope` · `03 기능10` `#/plus10` · `04 모의고사` `#/mock` · `05 인포8단` `#/info8` · `06 치트` `#/cheat` |
| 현재 화면 | 해당 칩에 `.on` + `aria-current="page"` + 윗선 2px |
| 반응형 | 6열 → 760px 이하 3열 → 340px 이하 2열. 칸 경계는 1px 실선(원장형), 둥근 박스·그림자 없음 |
| 안전 여백 | 데스크톱 `padding-bottom 46px`, 모바일 `112px + env(safe-area-inset-bottom)` — 탭바(59px)와 배지가 글자를 덮지 않는다 |
| 가독성 | 푸터에 `linear-gradient(transparent → var(--paper) 10%)` 스크림 + `backdrop-filter: blur(3px)`, 본문 색 `--ink2` |

라우트 이동은 `v100RouteScroll()`이 380ms 감속 애니메이션으로 맨 위까지 올린다(거리 무관). `html{scroll-behavior:smooth}`의 네이티브 스크롤은 2만 px 페이지에서 10초 넘게 걸려 직접 rAF로 구현했다. 스크롤 복원(`state.restore`)·`#rules` 앵커·`prefers-reduced-motion`은 기존처럼 즉시 이동.

## 2. 우하단 🎬 플로팅 배지

| 상태 | 동작 |
|---|---|
| 기본 | 작은 원형(38~40px, inline SVG ▶). `localStorage v6.v100badge`가 없으면 접힘으로 시작 |
| 펼침 | `🎬 001 / 120` + `12초 영상` 링크 + 접기(`−`) 버튼. 누르면 `v6.v100badge=false` 저장 |
| 자동 회피 | 배지 사각형이 푸터 카드·문구와 8px 이내로 닿으면 `html[data-v100-ft="1"]` → `opacity 0`·`pointer-events none`. 키보드 포커스(`:focus-within`)면 다시 보인다 |
| 위치 | 데스크톱 `right 18 / bottom 18`, 모바일 `right 12 / bottom calc(72px + safe-area)` — 탭바 위 |

## 3. 통일 토스트 · 빈 상태 · ESC · 포커스

- **토스트**: 기존 `toast()`(v67)를 그대로 쓰고 `.v67-toast`를 v100.css에서 다시 칠한다. 화면 하단 중앙, 모바일 `bottom 78px`(탭바 위), 데스크톱 `82px`, 점 인디케이터 + 1px 테두리.
  - 연결: 테마(`data-set-skin`) · 밝기 · 글씨 크기(`data-v95-size`) · 글씨체 · 움직이는 배경 · 상단 바 · 그라데이션 · 촉각 진동 · 가림막 · 준비물 체크 · 외움 표시 · 교시/범위 체크 · 즐겨찾기 · 컨디션 · 복사(`data-copy*`, `#copyAllLinks`).
- **빈 상태**: `#app > main .empty`에 다음 행동 버튼(`.v100-empty-act`)을 붙인다. 화면별로 다르게(오답 → 모의고사 풀기 · 시험범위 보기), 검색·필터로 나중에 생기는 빈 상태는 `MutationObserver`(160ms 디바운스)가 따라붙인다.
- **ESC**: `details[open]`(테마 메뉴·「가」 메뉴)을 닫고 summary로 포커스를 돌린다. 강의 시트는 기존 `closeLecture()`가 닫는다.
- **포커스 링**: `:focus-visible`에 2px `--acc` 링 + offset 2px. 스킵 링크(`.skip:focus`)는 화면에 나타난다.
- **터치 영역**: `.btn·.chip·.tool·.nav a·.tabbar a·.v100-chip·.v100-top` 최소 40px, 860px 이하 44px.

## 4. v99 배너 `[hidden]` 버그 수정

`.v99-bn-strip{display:flex}`가 `hidden` 속성을 덮어 「전체 10개」를 열어도 스트립이 남아 20장이 보이던 문제.

```css
[hidden]{display:none!important}
.v99-bn-strip[hidden],.v99-bn-grid[hidden]{display:none!important}
```

`src/v99.css`(규칙 바로 아래)와 `src/v100.css`(맨 위, 방어) 두 곳에 넣었고, `v100After()`에서 그리드가 열려 있으면 스트립 `hidden`을 한 번 더 세운다. Playwright 결과: 스트립 `display:none`, 보이는 배너 **10장**(스트립 카드 10 + 그리드 카드 10이 DOM에 있어도 화면에는 10장).

## 5. 검증 (`tools_verify_v100_1206.py`, Playwright · `verify-v100-1206.json`)

| 항목 | 1280×900 | 390×844 | 320×700 |
|---|---|---|---|
| 콘솔 오류 / 페이지 예외 | 0 / 0 | 0 / 0 | 0 / 0 |
| 라우트 23개 가로 넘침 | 0px | 0px | 0px |
| 푸터 카드 · 칩 6 · 맨 위로(40px) | OK | OK | OK |
| 맨 위로 클릭 → `scrollY` | 0 (9131→0) | 0 (20204→0) | 0 (20935→0) |
| 배지 ↔ 푸터 카드/문구/탭바 겹침 | 0/0/0 | 0/0/0 | 0/0/0 |
| 배지 접기 → 저장 → 새로고침 유지 | 1 · true · 38px | 1 · true · 38px | 동일 |
| 배너 「전체 10개」 스트립 | `display:none` · 보이는 배너 10 | 동일 | 동일 |
| 토스트(글씨 크기·테마·복사) | `글씨 크기 · 110%` / `테마 · 힉스필드 원장` / `클립보드에 복사했습니다` | 동일 | 동일 |
| ESC 메뉴/시트 | 닫힘 · 포커스 SUMMARY | 동일 | 동일 |
| 빈 상태 다음 행동 | 오답 2 · 검색 2 | 동일 | 동일 |
| 활성 탭 `#/practice` | `#/mock` 하나 · `aria-current` 1 | 동일 | 동일 |
| `.btn` 최소 높이 | 40px · 40 미만 0 | 44px | 44px |
| 회귀 | 배너 10 · 닷 10 · 크기 5 · 글씨체 15 · 보드 OK · 배지 001 · info8 105타일/8장·16그림 · 기능 10 | 동일 | 동일 |

- 스크린샷: `work/v100-home-desktop.png` · `work/v100-footer-desktop.png` · `work/v100-footer-mobile.png`

## 6. 배포 (2026-12-06)

| 항목 | 값 |
|---|---|
| PR | `junyoung3723/12-1-ai-` **#128** → merge **`82ff0c9`** (2026-12-06T03:43:27Z) |
| 크롬 웹 | `junyoung3723/jarvis-field-notes` **`23eeaf1`** · https://junyoung3723.github.io/jarvis-field-notes/exam2/ · index.html **1,976,926 bytes** · HTTP 200 |
| 크롬 웹 파일 | d1 1,244,941 · d2 1,287,940 · d3 1,293,124 · d4 2,974,494 · d5 1,264,125 · d6 53,516 · covers 105 · info8_img 1,680 · bg_frames 120 · MP4 3,747,545 · 폴더 73MB |
| 라이브 검증 | 위 5장과 동일 — 콘솔 0 · 예외 0 · 넘침 0 · 푸터/배지/토스트/ESC/빈 상태/활성 탭/회귀 전부 PASS |
| 피클 미니앱 | `c1c3c600-d1df-469b-8259-0d445997228d` **10,350,709 bytes**(9.87MB, 여유 135,051 / 10MiB) · 새 `seen` `pwcPGANHfRpuCWQ1EWZcijQFuM4cYtku5r5mf3B672oA` · 저장값 1건 유지 |
| 미니앱 표지 | 105장 base64 1.61MB → 0.62MB(340px q52) · 굵은 글꼴 700/800은 CDN 주소로 대체(v96 방식 유지) |
| deed.page 분할 | `tools_split_deploy.py` split 모드 산출 검증 (6파트, 폴더 19MB 대 / 25MB OK) — 업로드는 하지 않음 |
