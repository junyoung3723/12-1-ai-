# v83 — /unslop 2단계 9패스 디자인 정리 (2026-12-05, pickle-hanbyeol)

| 항목 | 값 |
|---|---|
| 기반 | `origin/main` `e1c093e`(PR #104 105회차 표지 통합) 위로 재적용 → 머지 `bee1c98` |
| 승인 방향 | 1단계 `/unslop` 진단안 — 차분하고 정확한, 시험 직전 수험생용 에디토리얼 학습 스튜디오 |
| 기본 스킨 | **힉스필드(원장)** — 사용자 확정(2026-12-04~05). v82가 남긴 `skin4='editorial'`을 한 번 덮는 `skin5` 키 |
| 테마 | 8종 유지: 힉스필드 · 2026 에디토리얼 3D · 스튜디오 · 새벽 · 고대비 · 미드나잇 · FOLIO 오닉스/아이보리. 각 스킨 고유 팔레트·재질은 그대로 |
| 새 파일 | `src/unslop2.css`(디자인 토큰·원장 규칙), `tools_unslop2_tokens.py`(기계적 정리), `tools_split_jarvis.py`(Pages 분할 + 표지 정적 파일) |
| 패스 1 여백 | padding·margin·gap px → 4px 배수 · 372곳 |
| 패스 2 색 | `#0B0C10`/`#ECEEF2`/강조 1색 `#7C6AF6`. `--mesh` radial·네온 글로우·`backdrop-filter` 제거. 과목색은 단색(흰 글자 4.97:1~6.38:1) |
| 패스 3 아이콘 | 장식 글리프·이모지 없음 확인(⚠/💡은 SVG), 1.5px 선 유지 |
| 패스 4 문구 | 과장 표현 없음 확인. 모의고사 과목 카드·세션 링크 105행의 주 버튼 강조색 제거 |
| 패스 5 타이포 | `--t1 24 / --t2 18 / --t3 15 / --t4 13`, `--w1 400 / --w2 600` · 491곳. `clamp()`·인라인 크기 정리 |
| 패스 6 레이아웃 | 카드 속 카드 → 헤어라인 행(응시범위 3단, 오늘·복습·진도, v67 박스), 목록은 행+구분선 |
| 패스 7 디테일 | `border-radius` 2/4/6px · 220곳, `box-shadow` 48곳 제거, 테두리 1px. 오버레이만 최소 그림자 |
| 패스 8 비주얼 | 표지 88px 썸네일·2px 반경·아카이브 배너 192px·호버 확대 제거, 표는 헤어라인 행, 읽기 폭 70ch, 수치 JetBrains Mono |
| 패스 9 모션 | 장식 `transform`/`box-shadow`/`filter` 전환 제거 · 23곳. 시트·⌘K 팔레트 페이드만, `prefers-reduced-motion` 존중 |
| 헤더 | 헤더·D-3 바 wrap 1360px(본문 1120px) → 메뉴 20개 한 줄. 브랜드는 아이콘+`2차고사` 워드마크 |
| 폰트 | `head.html`의 Google Fonts 링크 제거(README '외부 CDN·폰트 없음' + 미니앱 호환). 에디토리얼 히어로 세리프는 v88 내장 Gowun Hero 사용 |
| 검증 | 단일본 8개 핵심 라우트 × 1440×900·390×844 × 3스킨 — 콘솔 0·예외 0·가로 넘침 0·깨진 이미지 0. 상호작용(⌘K·강의 9탭·읽음·모의고사 채점·스킨 8종·플랜 체크) 정상, `v6.*` 키 불변 |
| 대비 | 본문 16.8:1 · 보조 10.6:1 · 흐린 글자 4.9:1 · 강조 버튼 4.9:1 · 과목 칩 5.0~6.4:1 (AA 이상) |
| 배포 | GitHub Pages `jarvis-field-notes` `90b2df9`(index+d1~d4+covers.js+covers/ 105장) · 피클 미니앱 `c1c3c600…` md5 `1eb4e76f…`(빌드와 일치) |
| 라이브 검증 | 표지 141장 0 깨짐 · `/covers/<id>.jpg` 200 · 콘솔 0 · 가로 넘침 0 |
| 스크린샷 | `work/unslop2-before-desktop.png` · `work/unslop2-after-desktop.png` · `work/unslop2-after-mobile.png` |

## 메모

- v82(PR #98)가 기본 스킨을 `editorial`로 바꾸고 외부 웹폰트를 넣었으나, 사용자가 확정한 기본은 힉스필드다. `editorial`은 8번째 선택지로 남기고, 그 홈 히어로는 `edOn()`일 때만 그린다.
- 기계적 정리는 `tools_unslop2_tokens.py`가 담당한다. 다음에 CSS가 늘면 이 스크립트를 새 파일까지 넓혀 다시 돌리면 같은 규칙으로 맞출 수 있다(테마 고유 파일 `themes.css`·`folio.css`·`editorial.css`는 제외).
- 토큰 우선순위 주의: v60의 `:root, html[data-skin]`(0,1,1)이 `:root`(0,1,0)보다 세다. 그래서 `unslop2.css`의 토큰도 `:root, html[data-skin]`에 둔다.
