# v66 — 공부앱 클릭 버그 수정 + 딥 차콜 다크 2단계(/unslop) 개선

- 작업자: pickle-letsgo · 2026-12-05
- 브랜치: `ai/pickle-letsgo/2026-12-05-fix-unslop`
- 대상: `artifacts/pickle-letsgo-exam2-v6-src/` (v6.js·v60.js·v60.css·v6.css) → `artifacts/exam2-full-1019-1201-app.html`

## 1. 클릭 버그 (치명)

**증상** — 홈·과목 카드·탭·강의 카드를 눌러도 이동하지 않고 ‘읽음’만 토글.

**원인** — `v60.js`의 읽기 설정이 문서 루트 `<html>`에 `data-read="1"|"cols"`를 붙였고, `v6.js`의 전역 클릭 위임이 `closest('[data-read]')`로 가장 가까운 요소를 찾을 때 `<html>`이 잡혔다. 모든 클릭이 `<html>`의 읽음 토글로 가로채였다.

**수정**
1. `v60.js` — `document.documentElement.setAttribute('data-read-pref', …)`로 속성 이름 분리, `v60.css` 선택자도 `html[data-read-pref="1"|"cols"]`로 변경.
2. `v6.js` — 클릭 핸들러를 `closest('button[data-read]')`로 한정. 읽음 버튼만 반응한다.
3. `applyPref()`·`saveRead()`·localStorage 키(`v6.read`, `v6.pref`)는 그대로.

**검증** — `tools_click_verify.py` (Playwright, 1280×900·390×844, file://):
D-2 CTA→`#/d3`, 네비 탭→`#/courses`, 과목 카드→`#/course/…`, 강의 카드→플레이어(`#/lecture/…`), 탭 전환→AI 해설, 읽음 표시→`읽음`+`v6.read` 1건, 닫기→이전 화면, 브랜드→홈. 전부 PASS, 콘솔 오류 0, 가로 넘침 0.
결과 파일: `verify-click-v66-1205.json`.

## 2. /unslop 2단계 (패스 1~9)

| 패스 | 적용 |
|---|---|
| 1 여백 | 4px 배수 스케일(`--s1…--s12`) 도입. 섹션 32px, 카드 16px, 그리드 16px. 인라인 6/10/14/18/20/22px 값을 8/12/16/24px로 정리 |
| 2 색 | 딥 차콜 `#0D0F12` · 카드 `#14171C` · 구분선 `#232830` · 본문 `#EAECEF` · 보조 `#9CA3AF` · 단일 강조 `#3B82F6`. 보라·청록 그라데이션, 네온 글로우, `backdrop-filter` 블러 제거. 라이트 모드도 같은 규칙(화이트·잉크 블루) |
| 3 아이콘 | `☑ ⚠ ⏱ ★ ▤ ◉ ◔ ▣ ✎ ⇄ ✕ ✕ ◈ ⚑ ⚐ ⛶ ⌕ ▶ ☀ ☾ ○ × ①~⑤` 등 장식 기호 제거. 기능 아이콘은 24px 그리드·1.5px 선 인라인 SVG(`ic()` 34종)로 통일. 선택지 번호는 숫자로 |
| 4 문구 | 랜딩형 히어로(“7과목, 101개의 수업을 한 곳에서…”) 삭제 → `태인고 2-2 · 2차고사` + `D-2 · 12/07 (월) 1교시 독서와작문 · 응시 6과목 · 101회차 · 원본 연동 82/101 · 회독 0회`. 도구·허브·최근 강의 안내문을 실무 문구로 축약. 테마 이름/설명도 새 팔레트에 맞춤 |
| 5 타이포 | Pretendard + JetBrains Mono, 12/15/20/28px 4단계, 400/600 2굵기. 숫자(진도·D-day·OMR)는 모노/표정렬 |
| 6 레이아웃 | 히어로 축소. 최상단 컴팩트 D-2 시험 시간표 스트립(3일) + 7과목 회독 진도 바. 3일 플랜은 카드 3장 → 1px 구분선 패널 1장. 중복된 홈 ‘시험 시간표’ 섹션 제거(집중 모드에 유지) |
| 7 디테일 | 1px 테두리, 모서리 8/12px, 그림자 최소(호버 그림자 제거), 호버는 테두리·배경색만 |
| 8 비주얼 | 수치·시간표·진도 중심. 이미지 생성 없음 |
| 9 모션 | 무한 `pulse`·`translateY` 부유 호버 제거. 시트 열림/전환만 유지, `prefers-reduced-motion` 대응 |

- 테마 6종은 스위처 그대로 동작하고 모두 같은 팔레트를 쓴다(서체·대비·명도만 차이). 기존 퍼플/코랄 토큰 블록(v6.css)은 제거.
- 기능 유지: D-2 플랜·기능 30·실전 160문항 OMR·학습앱 101·코멘트 180·테마 6종·읽기 설정·형광펜·회독·localStorage 키(`v6.*`)·44px 터치·포커스 링.
- 기능 재검증: 읽기 설정 19px → AI 본문 19px, 형광펜 모드 on/off, 회독 +1 저장(`v6.rounds`), 스킨 저장·재로드 유지(`v6.skin2`). 14개 라우트 × 1280/390 콘솔 오류 0·가로 넘침 0.

## 3. 산출물

- 단일본 `downloads/태인고_1019_1201_교시별_2차고사_정리앱.html`
- 스크린샷 `downloads/공부앱_unslop_홈.png`(390), `downloads/공부앱_unslop_상세.png`(1280, 플레이어 AI 해설)
- 검증 도구 `tools_click_verify.py`, `tools_shot_pages.py`, `tools_shot_final.py`, `tools_unslop_patch.py`

## 4. 배포 결과

- PR **#68** → main 머지 **`04e00cd`** (2026-12-05 01:04 KST).
- `https://exam2-1019-1201.deed.page/` = **v66**, 5 files, **6,969,345 bytes** (배포 응답 HTTP 200). 고정 주소 `https://v66--exam2-1019-1201.deed.page/` 도 200.
- 단일본 `downloads/태인고_1019_1201_교시별_2차고사_정리앱.html` = 빌드와 md5 동일(`1e67a97b2d6d7b49fa5962f90c815ec8`), 6,969,170 bytes.
- 라이브 검증: `tools_click_verify.py https://exam2-1019-1201.deed.page/` — 1280×900·390×844 모두 네비·과목 카드·강의 카드→플레이어·탭→AI 해설·읽음 표시(`v6.read` 1건)·닫기·홈 복귀 PASS, 콘솔 0·예외 0·가로 넘침 0.
- 배포 기록: `deploy/exam2_full/NOTES_v66.md`, 응답 `deploy/exam2_full/up_v66.json`.

> [정정] 2026-12-05 01:08 (pickle-letsgo) — 배포 후 라이브 390px에서 deed.page 무료 배지가 하단 탭바의 ‘코멘트·데이터’와 시트 하단 버튼을 덮어 클릭을 막는 것을 확인했습니다. 모바일 탭바 아래 40px·시트 푸터 40px 여백으로 띄우는 수정을 PR **#70**(main `e033597`)으로 넣고 **v67**로 재배포했습니다(5 files, 6,969,347 bytes, `https://v67--exam2-1019-1201.deed.page/`). 앱 내부 표기는 v66 그대로이며, 기능·데이터 변경은 없습니다. 라이브 클릭 검증은 1280/390 모두 PASS.

> [정정] 2026-12-05 01:12 (pickle-letsgo) — v67의 고정 여백이 배지 없는 로컬 단일본에 빈 띠를 남겨, `[data-deed-badge]`가 감지될 때만 여백을 늘리는 방식으로 PR **#72**(main `65083fb`)에서 고쳤습니다. 최종 라이브는 **v68**(5 files, 6,970,017 bytes, `https://v68--exam2-1019-1201.deed.page/`), 단일본 md5 `c11354a300ad…`. 앱 내부 표기 v66·기능·데이터 변경 없음.
