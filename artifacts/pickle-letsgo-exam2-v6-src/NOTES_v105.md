# v105 — 스크롤 연동 시네마틱 영상 배경 4편 (2026-12-06, pickle-letsgo)

| 항목 | 값 |
|---|---|
| 브랜치 | `ai/pickle-letsgo/2026-12-06-v105-bg-video` |
| 베이스 | `origin/main` `2aa1e60` (PR #137 머지 · 앱 v104 · deed v109) |
| 앱 표기 | **v105** |
| 영상 사이트 | https://exam2-bg-video.deed.page/ (deed v1 · 9파일 · 16.6MB · 무료 25MB 이내) |
| 빌드 | `python3 build_v6.py` → `artifacts/exam2-full-1019-1201-app.html` |

## 1. 영상 4편

| # | 장면 | 파일 | 규격 | 용량 |
|---|---|---|---|---|
| 01 | 서재 · 새벽 (도입) | `scene1.mp4` | 1920×1080 · H.264 High · 8.0s · 24fps · 무음 | 3.9MB |
| 02 | 유리 프리즘 (집중) | `scene2.mp4` | 동일 | 3.2MB |
| 03 | 성운 · 심연 (심화) | `scene3.mp4` | 동일 | 5.4MB |
| 04 | 비 오는 밤 (마무리) | `scene4.mp4` | 동일 | 3.5MB |

- 생성: `videos` (8초 · 16:9) → ffmpeg로 **끝 1초를 첫 1초와 크로스페이드**해 이음매 없는 루프로 만들고, 1920×1080 lanczos 업스케일 + crf 19 + `-movflags +faststart` + `-an`(오디오 제거).
- 포스터: 각 편 첫 프레임 `sceneN.webp` (1280폭, 12~45KB, `poster`로 즉시 표시).
- 호스팅 확인: `content-type: video/mp4` · `accept-ranges: bytes` · `access-control-allow-origin: *` · Range 요청 `206`.

## 2. 앱 — `src/v97.js`·`v97.css` 다시 씀

- `#v97-vids`(fixed, z-index −2) 안에 `<video muted loop playsinline>` **4개**를 겹치고, 스크롤 진행률 p(0~1)로 **삼각 가중치**를 준다.
  `w_i = max(0, 1 − |p − (i+0.5)/4| × 4)` → 이웃 두 편의 합이 항상 1이라 25% 경계에서 opacity 1↔0이 끊김 없이 교차한다.
- 화면에 가장 크게 보이는 편만 재생하고 나머지는 pause. 다음 편은 첫 편 `canplay` 뒤·스크롤 접근 시 미리 받는다(모바일 데이터 절약, `preload=none` → 필요할 때 `src` 부여).
- **가독성 보호**: 영상에 `brightness(.82) saturate(.94)`, 위에 딥 다크 베일 `rgba(5,8,16,.58~.74)` + 상·하 스크림 + 비네트 그라데이션. 카드·표·타일에는 `backdrop-filter: blur(7px)` 유리.
- 「가」 메뉴 3모드 유지: **영상(자동 전환, 기본)** / 입자 캔버스 / 끄기 — 저장 키 `v6.bgMode`, 예전 값 `aurora`는 `video`로 마이그레이션.
- 배경화면 10종(`data-wp`)·라이트 테마·인쇄에서는 영상 숨김. 라이트 테마는 배지도 숨김(v104 규칙).
- **오프라인 폴백**: 영상 주소가 없거나 7초 안에 첫 프레임이 뜨지 않거나 2편 이상 오류면 v103의 3D 오로라 캔버스로 자동 후퇴(`data-bgfb="1"`). `prefers-reduced-motion`이면 영상을 멈추고 첫 프레임만 보여 준다.
- 우하단 배지: `01/04 · 서재` + D-1 링크(접기 로직 v100 그대로).

## 3. 검증 (`tools_verify_v105_1206.py`)

| 항목 | 1280×900 | 390×844 |
|---|---|---|
| 콘솔 오류 / 예외 | 0 / 0 | 0 / 0 |
| 라우트 25개 가로 넘침 | 0px | 0px |
| 씬 전환 (0→100%) | 1 → 2 → 3 → 4 | 1 → 2 → 3 → 4 |
| 현재 씬 `readyState` / `paused` | 4 / false | 4 / false |

결과: `verify-v105-1206.json` · 스크린샷 `downloads/exam2_v105_*`(top/p25/p50/p75/end).
