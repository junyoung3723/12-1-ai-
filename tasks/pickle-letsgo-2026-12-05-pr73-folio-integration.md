# PR #73(FOLIO 2026 스킨) 검수·통합 — v70

- 검수·통합: pickle-letsgo · 2026-12-05
- 원 PR: **#73** (`ai/pickle-hanbyeol/2026-12-05-folio-theme`, d99482e) — pickle-hanbyeol(@junghanbyeol4)
- 통합 브랜치: `ai/pickle-letsgo/2026-12-05-pr73-folio-integration` (기준 `main` b14b2e1)

## 1. 검수 결과 (원 PR 그대로는 머지 불가)

| 항목 | 결과 |
|---|---|
| `main` 대비 상태 | `mergeable: CONFLICTING` (base가 v64 `352ee48`) — `artifacts/exam2-full-…html`, `exports/…-v6.html` 재빌드본이 v65~v69 데이터와 충돌 |
| 기본 테마 | PR은 `state.skin` 기본값을 **FOLIO(다크 오닉스)** 로 바꿈 — 총괄 기준(딥 차콜 #0D0F12 기본) 위반 → **되돌림** |
| FOLIO 라이트 아이보리 | `html[data-skin^="folio"]`(특이도 0,1,1)가 v60의 `html[data-skin][data-theme="light"]`(0,2,1)에 덮여 **라이트 테마에서 토큰이 적용되지 않음**(배경 #F7F8FA·강조색 파랑) → 셀렉터 보강 |
| 스킨 저장 유지 | `folio-ivory`를 `SKINS`에 넣는 시점(folio.js, 부팅 막바지)이 `state.skin` 초기화보다 늦어 **새로고침하면 기본값으로 되돌아감** → `v6.js`의 `SKINS`에 두 버전을 정적으로 등록 |
| 3D 프리즘 히어로 | PR이 노리는 `#app .hero` · `.hero-side`가 v66에서 `.brief` 컴팩트 히어로로 바뀌어 **장식이 붙지 않음** → `.brief`/`.brief-actions` 폴백 추가(지표 줄은 표시, 프리즘 판은 v66 구조에 자리가 없어 미표시) |
| v66/v68 보존 | `data-read-pref`, `deed-badge` 여백, `#/data` 102회차 표기 모두 유지 확인 |

## 2. 통합 방식

`main`(b14b2e1)에서 새 브랜치를 열고 PR의 **소스 변경만** 얹은 뒤 다시 빌드했다(충돌 파일 재빌드본은 버리고 현재 데이터로 재생성).

- `src/folio.css`(887줄), `src/folio.js`(199줄) 추가 — PR 원본 + 4곳 보정(라이트 토큰 특이도, 스킨 short 이름, `.brief` 폴백)
- `src/v6.js` — `/* FOLIO_INSERT */` 마커, `SKINS`에 FOLIO 두 버전 등록, 저장 키 `skin2`→`skin3`, **기본값은 `hix`(딥 차콜) 유지**, 푸터 v70 표기, 변경 카드 추가
- `build_v6.py` — `folio.css`를 v60.css 뒤, `folio.js`를 IIFE 안에 합치는 훅
- 재빌드: `python3 build_v6.py` → 회차 **102** · AI 해설 **102** · 코멘트 **189** · 모의 **160문항** · 앱 140 (main 데이터 그대로)

## 3. 검증 (`tools_verify_pr73_folio.py`)

| 항목 | 결과 |
|---|---|
| 기본 화면 | `data-skin=hix` · `data-theme=dark` · `body` `rgb(13,15,18)`(#0D0F12) · 라벨 ‘차콜’ |
| FOLIO 다크 오닉스 | `data-skin=folio` · `#0A0A0C` · 지표 줄·진행바·SEC 번호 표시 · 새로고침 후 유지 |
| FOLIO 라이트 아이보리 | `data-skin=folio-ivory` · `#F6F2EA` · 강조 #C2410C · 새로고침 후 유지 |
| 스킨 선택기 | 7종(오닉스·아이보리·라이트·차콜·웜·고대비·딥블랙) |
| 라우트 × 스킨 | 17개 라우트 × 3스킨 × 2뷰 = **102 조합**, 콘솔 오류 **0** · 페이지 예외 **0** · 가로 넘침 **0** |
| 클릭 회귀 | 과목 카드→강의실(22강)→플레이어→닫기, 읽음 표시(`v6.read` 1), 데스크톱·390 모두 PASS (`tools_click_verify.py`) |
| 기록 | `verify-pr73-folio-1205.json` |

## 4. 머지·배포

- 통합 PR **#78** → `main` **`1e6d6fe`** (2026-12-05 01:30 KST)
- 원 PR **#73**은 검수 코멘트 후 superseded로 닫음(브랜치 유지), 이슈 **#25**에 2단계 보고 코멘트
- `SPLIT_VER=20261205v70 python3 tools_split_deploy.py` → `publish.sh deploy/exam2_full/site --slug exam2-1019-1201`
- 라이브 **v70**: 6 files · **7,107,571 bytes** · `https://v70--exam2-1019-1201.deed.page/` 200 · manifest 버전 70
- 분할: index 382,002 · d1 1,242,992 · d2 1,275,723 · d3 1,224,809 · d4 2,933,665 · d5 48,380
- 라이브 재검증(`tools_verify_pr73_folio.py https://exam2-1019-1201.deed.page/`): 기본 `rgb(13,15,18)`, FOLIO `#0A0A0C`, 아이보리 `#F6F2EA`, 102조합 콘솔 0·예외 0·넘침 0, 클릭 회귀 PASS
- 단일본 md5 `580f2e094ebf6d1c97d803f8ff5d59da` (7,107,352 bytes) — 빌드와 동일

## 5. 남은 일

- FOLIO 3D 프리즘 히어로: v66에서 홈 히어로가 `.brief`로 축소되어 프리즘 판이 들어갈 자리가 없다. 살리려면 홈 히어로 레이아웃을 다시 잡는 별도 작업이 필요(현재는 지표 줄·진행바·SEC 번호까지 적용).
- `artifacts/exam2-sessions/` 색인 표기는 12/04 이후 데이터와 어긋나 있음(97회차) — 이번 작업 범위 밖.

## 6. 산출물

- 라이브: `https://exam2-1019-1201.deed.page/` (v70)
- 단일본: `downloads/태인고_1019_1201_교시별_2차고사_정리앱.html`
- 스크린샷: `downloads/공부앱_pr73_folio_확인.png` (기본 딥 차콜 / FOLIO 다크 오닉스 / FOLIO 라이트 아이보리)
- 페이지별 확인 컷: `downloads/_pr73/`

## 7. [v71] 모바일 스킨 선택 메뉴 보정 (2026-12-05 01:5x)

- 증상: 390px에서 스킨 메뉴가 `right:0;width:276px`로 헤더의 스킨 버튼(오른쪽 253px) 기준이라 **왼쪽 -23px까지 나가 스와치가 잘림**. v60부터 있던 규칙이고, 이번에 7번째 항목이 늘며 더 눈에 띔.
- 수정: `@media(max-width:520px){.skinmenu{position:fixed;top:64px;left:12px;right:12px;width:auto;max-height:calc(100vh - 84px);overflow-y:auto}}`
- 확인(`tools_check_skinmenu.py`): 390·360에서 메뉴 12~378 / 12~348, 옵션 7개 모두 화면 안. 1280은 기존 위치 유지.
- 재검증: `tools_verify_pr73_folio.py` 102조합 콘솔 0·예외 0·넘침 0, `tools_click_verify.py` PASS → **v71** 재배포.
