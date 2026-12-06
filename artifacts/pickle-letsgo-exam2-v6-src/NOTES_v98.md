# v98 — 글씨 크기 5단계 · 글씨체 15종 (v97 스크롤 배경과 통합)
2026-12-06, pickle-letsgo

| 항목 | 값 |
|---|---|
| 베이스 | `origin/main` **`47de4c0`** (PR #121 한별 피클 v97 스크롤 120프레임 배경 + PR #122 배포 기록) |
| v97과의 관계 | 한별 피클이 이미 `src/v97.css`·`src/v97.js`(배경 3모드·프레임 배지)를 썼으므로 **이번 레이어는 v98**로 올렸다. v97 레이어는 그대로 두고 뒤에 얹는다 |
| 새 파일 | `src/v98.css`(크기·글꼴·메뉴) · `src/fsize.gen.css`(자동 생성) · `tools_gen_fsize_1206.py` · `tools_verify_v98_1206.py` · `verify-v98-1206.json` |
| 변경 | `src/v95.js`(글꼴 15종·크기 5단계·동적 글꼴 로드·「가」 메뉴) · `build_v6.py`(v98.css·fsize.gen.css 합치기) · `src/v6.js`(바닥 버전 v98·데이터 화면 v98 카드) |

## 1. 글씨 크기 5단계

| 항목 | 내용 |
|---|---|
| 단계 | **작게 88% · 보통 100%(기본) · 크게 110% · 아주 크게 120% · 최대 132%** |
| 방식 | `html[data-fsize]` → `--fscale` → ①`--t1..--t4` 토큰 ②각 레이어의 고정 px 글자(`src/fsize.gen.css`) |
| 저장 | `localStorage` **`v6.fsize`** (기본 `m`) |
| 적용 범위 | 본문·제목·카드·표·8단 인포그래픽·AI 해설·선생님 코멘트 목록·v97 프레임 배지까지. 코멘트 본문은 자체 글씨 크기(`--fs`, 3단계)를 그대로 존중해 건드리지 않는다 |

`tools_gen_fsize_1206.py`가 `src/*.css`의 `font-size: Npx` 선언을 모아 같은 선택자에
`html[data-fsize]`를 붙인 규칙(`calc(Npx * var(--fscale))`, 특이도 0,2,1)을 만든다. `@media` 문맥은 그대로 유지한다.
새 레이어에 px 글자를 추가하면 이 스크립트를 다시 돌려 `src/fsize.gen.css`를 갱신한다(직접 고치지 않는다).

## 2. 글씨체 15종

| 묶음 | 글꼴 | 싣는 법 |
|---|---|---|
| 기본 5 | 둥근(나눔스퀘어라운드 · 앱 내장) · 고딕 · 고운바탕 · 명조 · 고정폭 | 앱 안/기기 글꼴 — 내려받지 않음 |
| 추가 10 | **프리텐다드**(Pretendard) · **도현**(Do Hyeon) · **블랙한산스**(Black Han Sans) · **주아**(Jua) · **개구**(Gaegu) · **나눔펜**(Nanum Pen Script) · **나눔붓**(Nanum Brush Script) · **송명**(Song Myung) · **연성**(Yeon Sung) · **해바라기**(Sunflower) | **고를 때만** `<link>` 주입 — Google Fonts css2(한글은 유니코드 구간별 woff2) · 프리텐다드는 jsDelivr 동적 서브셋 |

- 메뉴를 처음 열 때 `text=가나다Aa` 조각(수 KB)을 한 번 받아 10종 이름을 **제 글꼴로 미리 보여 준다**(`a` 배지).
- 글꼴이 아직 안 왔거나 오프라인이면 `var(--round)`(나눔스퀘어라운드)로 떨어진다 — 글자가 사라지지 않는다.
- 선택은 `html[data-font]` + `localStorage v6.font`. 기본값은 계속 `round`.
- 단일 굵기 글꼴은 `font-synthesis-weight:none`으로 굵은 획을 합성하지 않는다(제목이 뭉개지지 않게).

## 3. v97(스크롤 배경)과의 공존

- 「가」 메뉴 구조: **글씨 크기 5** → **글씨체 15종** → **배경 3모드**(v97가 라우트 뒤 `v95vmenu`에 주입) → **상단 바 고정**.
  v97의 `[data-v95-motion-toggle]` 숨김 규칙과 겹치지 않는다(그 규칙은 입자 캔버스 토글만 숨긴다).
- `#scroll-bg-canvas`·프레임 배지·`html[data-bg]`는 v97 그대로. v98은 배경 코드를 건드리지 않는다.
- v97 배경 위에서도 글씨 크기·글꼴이 함께 바뀐다(배지 `font-size`도 `--t4` 토큰).

## 4. 검증 (`tools_verify_v98_1206.py`)

`LD_LIBRARY_PATH=/workspace/.cache/libs/libsroot/usr/lib/x86_64-linux-gnu:/workspace/.local/chromedeps/usr/lib/x86_64-linux-gnu`

| 대상 | 결과 |
|---|---|
| 분할본 로컬 1280·390·320 | 콘솔 0 · 예외 0 · 라우트 21개 넘침 0 |
| 크기 5단계 | `--fscale` 0.88/1/1.1/1.2/1.32 · 본문 13.2→15→16.5→18→19.8px · 모든 단계 넘침 0 |
| 글씨체 15종 | 15개 모두 `data-font` 적용 · 추가 10종은 실제 글꼴 로드(가족별 20~40 face) + 캔버스 폭이 둥근체와 다름 · 넘침 0 |
| 테마 8종 | 넘침 0 · 콘솔 0 |
| v97 배경 | 캔버스 존재 · 모드 3종 · 배지 **001 → 060 → 120** · `frame_120.jpg` 960×540 로드 |

## 5. 배포

- 분할 배포본 `deploy/exam2_full/site`: index 1,866,038 · d1~d6 · covers 105 · info8_img는 3사이트 · **bg_frames 120** · MP4 1개
  → **폴더 전체 18.9MB / 25MB**(deed.page 무료 한도 OK). v98 추가분은 index +36KB뿐이다.
