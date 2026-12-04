# pickle-letsgo · 2026-12-05 · 2차고사 공부앱 v67 다듬기 + 새 기능 10가지

- 작성자: `pickle-letsgo`
- 관련 이슈: #2, #5
- 대상: `artifacts/exam2-full-1019-1201-app.html` (= `exports/exam2-6subjects-v6.html`, 배포본 https://exam2-1019-1201.deed.page 와 같은 원본)
- 상태: 완료 (배포는 아직 — 머지 후 `tools_split_deploy.py`로 재배포 필요)

## 한 일
- 처음엔 v64 위에서 v65로 만들었으나, 그사이 main이 v66(딥 차콜 디자인)·102회차로 바뀌어 **main을 병합하고 v67로 다시 얹었다.** main의 `v6.js`·`v60.js`·`v60.css`·`head.html`·데이터는 main 그대로 가져오고, 우리 변경은 `tools_v67_patch_1205.py`(제자리 hook 패치) + `src/v67.js`·`src/v67.css`·`src/sw.js` 추가분으로만 둔다.
- v66 팔레트 글자 대비 보정(WCAG AA 4.5:1)은 `v67.css` 끝에서 덮어쓴다(main 파일은 건드리지 않음).
- 버그·다듬기, 새 기능 10가지 — PR 본문 참고.

## 학습 도구 50 (jellykit) — 2026-12-05 추가
- 그사이 main이 v70(FOLIO 2026 스킨 두 버전·skin3 키)·104회차로 바뀌어 **main을 다시 병합**했다. `v6.js`·`head.html`·`folio.*`·데이터는 main 그대로, `tools_v67_patch_1205.py`만 고쳐(메뉴 항목, `skin3` 키, FOLIO 오닉스↔아이보리 라이트·다크 짝, `V67_INSERT` 위치) 다시 적용. CSS 순서 v60 → v67 → folio(FOLIO 스킨은 자기 팔레트 유지).
- 새 화면 `#/study-tools` (머리글·탭바 메뉴 "학습 도구"): https://jellykit.site 무료 브라우저 도구 547개 중 시험 공부·노트 정리용 50개. 분류 칩 9개·과목별 추천(미적분·물리·생명과학·정치·영어·독서와 작문·공통)·검색·★즐겨찾기(`v6.v67.jkfav`, 저장 막히면 메모리). 카드는 새 탭(`target=_blank rel="noopener noreferrer"`). 데이터는 `src/v67.js`의 `JK_TOOLS` 한 곳, slug로 중복 제거. 50개 URL 모두 HTTP 200 확인(2026-12-05).
- 기존 `#/tools`(앱 내장 도구)는 그대로 두고 경로를 따로 썼다.

## 확인 방법
- `python3 tools_v67_patch_1205.py && python3 build_v6.py` → 두 출력 파일 md5 동일.
- 기능 스모크 `tools_verify_v67_1205.py` 80/80 (학습 도구 50·FOLIO 전환 포함, 결과 `verify-v67-tools50-1205.json`; 병합 전 51/51) (가짜 시계 12/05 10:00, 12/07 09:20 KST, localStorage 차단 포함).
- headless Chromium: 17개 화면 × 280/344/360/717/1280px — 콘솔·페이지 오류 0, 가로 넘침 0. axe(WCAG 2 A/AA) 360·1280 × 다크/라이트 위반 0.
- 글자 대비(axe color-contrast): 6개 테마 9가지 조합 × 17개 화면 위반 0 (보정 전 차콜 다크 241건, 라이트 357건).
- 로컬 http 서버에서 오프라인 저장 → 네트워크 끊고 새로 고침 → 앱 정상 표시.

## 남은 일
- 머지 후 deed.page 재배포(`sw.js` 포함). 배포 전까지 오프라인 저장 버튼은 "아직 배포되지 않았습니다"로 안내한다.
- 시험 교시 시작 시각은 저장소에 확인값이 없어 기본값(1교시 09:00·2교시 10:00·3교시 11:00, 50분)을 '미확인'으로 두었다.
- 360px 터치 영역 44px 미만으로 잡히는 것은 본문 문장 속 링크·44px 라벨 안의 체크박스·숨김 '본문으로' 링크뿐.
