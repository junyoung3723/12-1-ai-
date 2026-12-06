# v95 — 첫 화면 시험범위·표 3종 · 요약 그래프 3종 · 움직이는 배경 · 스크롤 3D · 글씨체 4종 · 비고정 상단 바 (2026-12-06, pickle-hanbyeol)

| 항목 | 값 |
|---|---|
| 브랜치 | `ai/pickle-hanbyeol/2026-12-06-v95-ui-3d-charts` |
| 베이스 | `origin/main` `11ef306`(v94 라이브) |
| 새 파일 | `src/v95.css` · `src/v95.js` · `tools_verify_v95_1206.py` · `verify-v95-1206.json` · `NOTES_v95.md` |
| 변경 | `src/v6.js`(홈 3곳 삽입·헤더 「가」 메뉴·`v95After` 호출) · `build_v6.py`(v95 레이어 합치기) |
| 단일본 | `artifacts/exam2-full-1019-1201-app.html` = `exports/exam2-6subjects-v6.html` **11,237,709 bytes** (`sha fcc1765f9a9b` → 배포본과 같은 코드) |
| 8단 데이터 | v94 그대로 — 회차 105 · 카드 840 · 3D 그림 1,680장 · 캡션 1,680 · 표지 105장 · 기본 테마 힉스필드(`hix`) |

## 1. 사용자 요청 7가지와 구현

### ① 첫 화면 시험범위 안내 + 표 3종
- **시험범위 보드** (`#v95scope`, 홈 맨 위): 12/07 · 12/08 · 12/09 3일을 열로 두고, 날짜마다 `D-1·D-2·D-3`를 붙였다. 슬롯마다 교시·시각·과목·범위·쪽수, 응시/참고/미응시 배지. 머리줄에 `응시 6과목 + 참고 1과목(법과사회) · 6개 슬롯 · 공지 2026.11.17`, 오른쪽에 국어 5단원 「카메라와 워커」 제외와 시간표 원문 표기(물리학/지구과학 · 정치/법과사회) 안내.
- **표 1 · 시험 시간표·범위 총괄**: 8개 과목 슬롯(지구과학·법과사회 포함) + 구분 배지 + 각주(응시 6 + 참고 1, 「카메라와 워커」 제외, 원문 우선).
- **표 2 · 과목별 학습 자료 현황**: 7과목 × 회차 / 원문 글자(평균) / 모의 문항 / 8단 카드 / 코멘트 / AI 해설 / 읽음·회독 + 합계행(105 · 1,388,416자 · 160 · 840 · 200 · 105).
- **표 3 · D-1 회독 우선순위**: 시험 시각이 이른 순 → 남은 분량이 많은 순. 남은 회차·남은 원문 글자·회독·바로가기(강의/치트/코멘트/실전). 법과사회는 참고라 제외.
- 모바일(≤720px)에서는 표를 `thead` 숨김 + 행 카드(`td::before` = 열 이름)로 접어 **가로 스크롤 없이** 읽힌다.

### ② 총 요약 그래프 3종 (인터랙티브 SVG)
- **① 과목별 학습량**: 가로 막대 7개. 지표 전환(원문 글자 / 수업 회차 / 8단 카드) — 버튼을 누르면 `#v95c1`만 다시 그린다. 호버·탭이면 과목·값·비중·회차가 뜬다(`#v95Tip`, 모바일은 카드 아래 설명 줄).
- **② 수업·자료 누적 추이**: 10/08–12/03 누적 회차 선 + 그 아래 그날 원문 글자 막대 + 오른쪽에 12/07·08·09 시험 타임라인(금색 점, 점선으로 누적선과 연결). 날짜 칸마다 `data-tip`.
- **③ 자료 완성도·내 진척**: 4색 도넛(전사본 105 · AI 해설 105 · 8단 840 · 모의 160 = 1,210항목, 완비 4/4) + 내 읽음/회독/모의 응답 막대 + 읽음 반원 게이지.
- 모바일은 `v95Narrow()`(innerWidth<640)로 viewBox를 360으로 줄이고 글자를 12–12.5px로 키워 다시 그린다(회전·리사이즈 시 180ms 디바운스 재렌더).

### ③ 움직이는 배경
- `#v95-bg` 캔버스(fixed, z-index −1, `#wp` 바로 뒤). 테마 토큰 `--acc`·`--ok`만으로 빛망울 3개 + 입자 26개를 그린다.
- **30fps 상한**(`now - drawn < 32`이면 건너뜀), `visibilitychange`에서 정지, 테마 변경은 MutationObserver로 색만 갱신.
- 상단 「가」 메뉴에서 켜기/끄기(`localStorage v6.motion`). `prefers-reduced-motion`이면 기본 꺼짐 + CSS로 캔버스 숨김.

### ④ 스크롤 3D
- 시험범위 보드 오른쪽 `.v95-stage`(perspective 760px) 안의 6면 큐브. 면마다 과목 색(`--g`) 밑줄과 약칭.
- `v95Progress()`가 `scrollY`를 rAF로 받아 `p = scrollY/760`을 만들고 `translateZ(-p·26) rotateX(-16+26p) rotateY(-26+0.11y+120p) scale(1-0.16p)`, 면 간격 `--ex = p·56px`. 스크롤 600에서 rotateY −26° → 160.7°(검증값).
- 외부 CDN·라이브러리 없음(CSS 3D + 인라인 transform).

### ⑤ 글씨체 4종
- `html[data-font]`가 `--sans`만 바꾼다 → 앱 전체(본문·표·버튼)에 즉시 적용. 기본(산세리프) / 고운바탕(세리프) / 명조·에디토리얼 / 고정폭(모노).
- 세리프는 `line-height 1.72`, 모노는 자간·크기 미세 보정. 저장 키 `v6.font`.

### ⑥ 상단 바 비고정
- `.hdr{position:static}`이 기본(`html[data-hdr="flow"]`). 「가」 메뉴의 `상단 바 고정`을 켜면 `sticky`로 되돌아간다(저장 키 `v6.hdr`).
- sticky 64px을 전제로 하던 `.mock-top{top:64px}`·`.rail{top:80px}`·`.omr-side{top:76px}`를 비고정 기본값(top:0/12px)으로 보정하고, `[data-hdr="sticky"]`에서만 예전 값으로 되돌린다.

## 2. 구조 — 왜 v6.js를 세 군데만 고쳤나
- `build_v6.py`가 `v95.css`를 unslop2·wallpapers **뒤에** 붙이고, `/* V95_INSERT */`(WALLPAPER 뒤)에 `v95.js`를 합친다. 새 규칙은 `.v95-` 접두사 + `html[data-font|data-hdr|data-motion]`에만 걸어 다른 레이어와 충돌하지 않는다.
- 홈 `homeView()`에 `v95ScopeBoard()` · `v95Graphs()` · `v95Tables()` 세 줄, `chrome()` 헤더에 `v95ViewMenu()`, `renderBase()` 끝에 `v95After(h)` 한 줄. 함수 선언은 IIFE 안에서 호이스팅되므로 호출 위치가 앞이어도 된다.
- 라우트가 바뀔 때마다 `v95After()`가 스크롤 진행도·헤더 상태·툴팁을 다시 맞춘다(캔버스는 body에 남아 그대로).

## 3. 검증
`LD_LIBRARY_PATH=/workspace/work/libs/usr/lib/x86_64-linux-gnu python3 tools_verify_v95_1206.py --file …|--live …`

| 항목 | 1280×900 | 390×844 |
|---|---|---|
| 콘솔 오류 / 예외 | 0 / 0 | 0 / 0 |
| 라우트 21개 가로 넘침 | 0px | 0px |
| 시험범위 보드 / 슬롯 / 배지 | 1 / 8 / 8 | 1 / 8 / 8 |
| 그래프 3 · 막대 7 · 시험점 3 · 도넛 호 4 | ✓ | ✓ |
| 표 3 · 행 21 | ✓ | ✓ |
| 상단 바 y (scroll 0 → 600) | 0 → −600 (static) | 0 → −600 |
| 큐브 transform 변화 | ✓ (p=0.789) | ✓ |
| 글씨체 4종(data-font) | batang·myeongjo·mono·sans | 동일 |
| 움직이는 배경 끄기/켜기 | off·캔버스 없음 → on·캔버스 있음 | 동일 |
| 상단 바 고정 토글 | sticky ↔ static | 동일 |
| 8단 그림 로드 / 실패 표시 | 16/16 · 0 | 16/16 · 0 |

- 대상 3곳 동일: 단일본(`artifacts/…app.html`) · 분할본(`work/jarvis-field-notes/exam2/index.html`) · 라이브(`https://junyoung3723.github.io/jarvis-field-notes/exam2/`).
- 스크린샷: `work/v95-home-desktop.png` · `work/v95-home-mobile.png` · `work/v95-scrolled-desktop.png`(라이브 `work/v95-live-*.png`).

## 4. 배포
| 항목 | 값 |
|---|---|
| 저장소 | `junyoung3723/jarvis-field-notes` `main` |
| 커밋 | `3f89654` (exam2 v95) |
| 폴더 | `exam2/` — index.html 866,770 · d1 1,243,181 · d2 2,581,064 · d3 2,974,494 · d4 1,264,125 · d5 53,516 bytes · covers 105 · info8_img 1,680 |
| HTTP | `exam2/index.html` 200 · `d1.js?v=v95` 200 · `info8_img/h20261019kor_1_1.jpg` 200(26,800) |
| 라이브 검증 | 위 표와 동일(데스크톱·모바일) |

## 5. 피클 미니앱 (`c1c3c600-d1df-469b-8259-0d445997228d`)
- `tools_build_miniapp_1206.py`로 표지 105장을 400px q58로 다시 압축 → **10,223,413 bytes**(9.75MB, 여유 262,347). 페이지 갱신 완료, 저장값 1건 유지.
- 기존 경고 2건(`confirm()`·`navigator.clipboard`)은 이번 변경과 무관한 기존 코드.

## 6. 남은 것·주의
- `prefers-reduced-motion` 환경에서는 움직이는 배경이 기본 꺼짐(의도). 메뉴에서 켜도 캔버스는 만들지 않는다(CSS로 숨김).
- 회독률·읽음은 이 기기 `localStorage` 기준이라 새로 연 브라우저에서는 0%로 보인다(자료 완성도 100%와 구분해 표기).
