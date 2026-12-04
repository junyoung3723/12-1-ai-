# pickle-letsgo · 2026-12-05 · 2차고사 공부앱 v67 다듬기 + 새 기능 10가지

- 작성자: `pickle-letsgo`
- 관련 이슈: #2, #5
- 대상: `artifacts/exam2-full-1019-1201-app.html` (= `exports/exam2-6subjects-v6.html`, 배포본 https://exam2-1019-1201.deed.page 와 같은 원본)
- 상태: 완료 (배포는 아직 — 머지 후 `tools_split_deploy.py`로 재배포 필요)

## 한 일
- 처음엔 v64 위에서 v65로 만들었으나, 그사이 main이 v66(딥 차콜 디자인)·102회차로 바뀌어 **main을 병합하고 v67로 다시 얹었다.** main의 `v6.js`·`v60.js`·`v60.css`·`head.html`·데이터는 main 그대로 가져오고, 우리 변경은 `tools_v67_patch_1205.py`(제자리 hook 패치) + `src/v67.js`·`src/v67.css`·`src/sw.js` 추가분으로만 둔다.
- v66 팔레트 글자 대비 보정(WCAG AA 4.5:1)은 `v67.css` 끝에서 덮어쓴다(main 파일은 건드리지 않음).
- 버그·다듬기, 새 기능 10가지 — PR 본문 참고.

## 확인 방법
- `python3 tools_v67_patch_1205.py && python3 build_v6.py` → 두 출력 파일 md5 동일.
- 기능 스모크 `tools_verify_v67_1205.py` 51/51 (가짜 시계 12/05 10:00, 12/07 09:20 KST, localStorage 차단 포함).
- headless Chromium: 17개 화면 × 280/344/360/717/1280px — 콘솔·페이지 오류 0, 가로 넘침 0. axe(WCAG 2 A/AA) 360·1280 × 다크/라이트 위반 0.
- 글자 대비(axe color-contrast): 6개 테마 9가지 조합 × 17개 화면 위반 0 (보정 전 차콜 다크 241건, 라이트 357건).
- 로컬 http 서버에서 오프라인 저장 → 네트워크 끊고 새로 고침 → 앱 정상 표시.

## 남은 일
- 머지 후 deed.page 재배포(`sw.js` 포함). 배포 전까지 오프라인 저장 버튼은 "아직 배포되지 않았습니다"로 안내한다.
- 시험 교시 시작 시각은 저장소에 확인값이 없어 기본값(1교시 09:00·2교시 10:00·3교시 11:00, 50분)을 '미확인'으로 두었다.
- 360px 터치 영역 44px 미만으로 잡히는 것은 본문 문장 속 링크·44px 라벨 안의 체크박스·숨김 '본문으로' 링크뿐.
