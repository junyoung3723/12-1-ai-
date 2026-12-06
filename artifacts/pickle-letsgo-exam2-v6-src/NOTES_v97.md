# v97 — 스크롤 연동 120프레임 배경 · 12컷 공부 영상 (2026-12-06, pickle-hanbyeol)

| 항목 | 값 |
|---|---|
| 브랜치 | `ai/pickle-hanbyeol/2026-12-06-v97-scroll-bg` |
| 베이스 | `origin/main` `4d7157c` (v96 — 둥근 글씨체 기본 · 8단 그림 3사이트 분산, PR #119·#120) |
| 새 파일 | `src/v97.js` · `src/v97.css` · `assets/bg_frames/frame_001~120.jpg`(120장) · `assets/study-scroll-video-12cuts.mp4` · `tools_verify_v97_1206.py` · `verify-v97-1206.json` · `NOTES_v97.md` |
| 변경 | `src/v6.js`(「가」 메뉴 옆 배경 3모드 렌더 뒤 처리·`v97After` 호출·바닥 버전 표기 v97·데이터 화면 v97 카드) · `build_v6.py`(v97 레이어 합치기·`BG_FRAME_BASE`/`BG_VIDEO_URL` 주입·프레임 120장 확인) · `tools_split_jarvis.py`·`tools_split_deploy.py`(bg_frames 120장 + mp4 복사·상대경로 전환) · `tools_build_miniapp_1206.py`(굵은 글꼴 2벌 CDN화·표지 압축 자동 하향) |
| v96 보존 | 둥근 글씨체 기본(400 base64 유지)·8단 그림 3사이트 분산 맵·INFO8_IMG_SPLIT 로직 그대로. v97은 CSS를 맨 뒤에 덧붙이고 `#v97-`/`.v97-`/`html[data-bg]` 접두사만 쓴다 |

## 1. 12컷 → 120프레임 영상

| 항목 | 값 |
|---|---|
| 컷 | 12장(`work/scroll_bg_120/cuts/cut_01~12.png`, 1672×941, 다크 + 보라·청록·금색) |
| 제작 | 컷당 1.229167s(= (12 + 11×0.25)/12), 이웃 컷 0.25초 크로스디졸브, 컷마다 줌 1.04→1.12 + 번갈아 패닝 |
| 영상 | `downloads/study-scroll-video-12cuts.mp4` · 1280×720 · H.264 · **12.000s · 10fps · 120프레임** · 3,747,545 bytes |
| 프레임 | `work/scroll_bg_120/frames/frame_001~120.jpg` · 960×540 · q7 · **120장 4.22MB** |

- 12컷 주제: ① 새벽 책상·스탠드 ② 책장과 램프 ③ 물리 파동 홀로그램 ④ 대리석 기둥·저울·의사당 ⑤ 영문 원서·형광펜 ⑥ DNA·뉴런 ⑦ 미적분 글래스 그래프 ⑧ 포모도로·커피 ⑨ 비 오는 밤 창가 ⑩ 요약 카드·태블릿 ⑪ 교실 아침 햇살 ⑫ 은하수·북극성.

## 2. 앱 — 스크롤 120프레임 배경
- `#scroll-bg-canvas`(fixed, inset 0, z-index −1, dpr 최대 1.6). `p = scrollY / maxScroll` → `frame = ceil(p×120)`:
  **p=0 → 001 / p=0.5 → 060 / p=1 → 120**. 프레임 사이는 다음 프레임을 `frac` 만큼 덧그려 이어 붙인다.
- 프리로더: 앞 12장 → 10장 간격 → 나머지, 동시 6장. 아직 없는 프레임은 가장 가까운 로드된 프레임으로 대신한다.
- 가독성: 그림 위에 `rgba(11,12,16,0.72)` 베일.
- 「가」 메뉴 → **배경**: `스크롤 영상 (120프레임)`(기본) · `입자 캔버스`(v95 캔버스) · `끄기`. 저장 키 **`v6.bgMode`**. v95의 '움직이는 배경' 토글은 이 3모드가 대신한다(숨김).
- 우하단 배지 `🎬 001 / 120` + `▶ 12초 영상`(MP4 새 창). 모바일은 하단 탭바 위로 올린다.
- 네트워크가 막힌 화면(피클 앱 내부 등)에서 프레임 3장 실패 & 0장 성공이면 입자 캔버스로 자동 후퇴.
- 배경화면 10종(`html[data-wp]`)을 고른 기기에서는 캔버스를 숨긴다.

## 3. 검증 (`tools_verify_v97_1206.py`, 로컬 http + Playwright)

| 항목 | 1280×900 | 390×844 |
|---|---|---|
| 콘솔 오류 / 페이지 예외 | 0 / 0 | 0 / 0 |
| 라우트 21개 가로 넘침 | 0px | 0px |
| 배지 (상단→중간→끝) | 001 → 060 → 120 | 001 → 060 → 120 |
| 캔버스 크기 | 1280×900 | 390×844 |
| 캔버스 픽셀 서명 (3지점) | 3개 모두 다름 | 3개 모두 다름 |
| 배경 3모드 · `v6.bgMode` | video/particles/off 저장 확인 | 동일 |
| frame_120.jpg HTTP | 200 | 200 |

- 스크린샷: `work/v97-scroll-top-desktop.png` · `work/v97-scroll-mid.png` · `work/v97-scroll-mobile.png`

## 4. 배포 결과 (2026-12-06)

| 항목 | 값 |
|---|---|
| PR | `junyoung3723/12-1-ai-` **#121** → merge **`eac1175`** |
| 크롬 웹 | `junyoung3723/jarvis-field-notes` **`6e2fd99`** · https://junyoung3723.github.io/jarvis-field-notes/exam2/ |
| 크롬 웹 파일 | index.html 1,830,322 · d1 1,244,941 · d2 2,581,064 · d3 2,974,494 · d4 1,264,125 · d5 53,516 bytes · covers 105 · info8_img 1,680 · **bg_frames 120** · MP4 3,747,545 |
| 라이브 HTTP | index.html 200(1,830,322) · bg_frames/frame_001.jpg 200(26,422) · frame_120.jpg 200(49,375) · MP4 200(3,747,545) |
| 라이브 검증 | 위 표와 동일 — 배지 001 → 060 → 120(양쪽 뷰포트) · 콘솔 0 · 넘침 0 · 바닥 표기 `v97 · 2026-12-06` · 둥근글씨체 `document.fonts.check` true |
| 피클 미니앱 | `c1c3c600-d1df-469b-8259-0d445997228d` **10,326,440 bytes**(9.85MB, 여유 159,320) · 새 `seen` 마커 발급 · 저장값 1건 유지 |
| 미니앱 대책 | 앱 화면은 네트워크 차단 → 프레임 3장 실패·0장 성공이면 입자 캔버스 자동 후퇴(예외 0·넘침 0 확인). 700·800 글꼴 CDN 화 + 표지 360px q55 |
| deed.page | `tools_split_deploy.py`(split) 검증 — 6파트 · 폴더 전체 18.9MB / 25MB OK (업로드는 안 함) |

- 스크린샷: `work/v97-scroll-top-desktop.png` · `work/v97-scroll-mid.png` · `work/v97-scroll-mobile.png` · 라이브 `work/v97-live-menu.png` · `work/v97-live-40.png`

