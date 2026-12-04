# 태인고 2차고사 날짜·교시별 공식 시험범위 화면 추가
- 담당: `manus-q`
- 관련 이슈: #5
- 상태: 완료 (PR 검토 대기)
- 갱신: 2026-12-05 02:18 KST

## 목표
학교의 공식 시험범위 PDF와 시간표에 근거해 exam2 앱에 날짜·교시별 시험범위 화면을 추가한다. 12월 8일 2교시 정치/법과사회 표기는 공식 시간표의 원문을 보존하고, 선택·병행 여부를 임의로 추정하지 않는다.

## 공식 근거
- [학교 공식 시험범위 공지](https://school.jbedu.kr/taein-h/M010301/view/6985490)
- [공식 시험범위 PDF](https://school.jbedu.kr/_cmm/fileDownload/taein-h/M010301/ecc12f5cb87d5c5f97f4f62e63dc241c)
- [학교 공식 시간표 공지](https://school.jbedu.kr/taein-h/M010301/view/6985501)
- 공개 PDF와 Gmail 첨부본의 SHA-256이 일치함: `33f594764fb971ac0f1788b256e21ec444e4e4802ec02577a8e89b0b0b2da4b2`.

공식 시간표는 12/7 2교시를 `물리학/지구과학`, 12/8 2교시를 `정치/법과사회`로 표기한다. 공지에는 각 슬롯이 선택 과목인지 병행 응시인지 설명이 없어, 앱은 두 원문 표기와 각각의 공식 범위를 함께 보여 주고 해석은 보류한다.

## 진행 상황
- 2026-12-05 02:11 — 최신 `origin/main`에서 `ai/manus-q/2026-12-05-exam-scope-by-date` 브랜치를 만들고, 관련 파일 수정 계획과 공개 출처를 이슈 #5에 기록했다.
- 2026-12-05 02:12 — 공식 데이터 JSON을 추가하고 빌더에 3일·6개 시간표 슬롯·8과목 검사를 넣었다. 홈·캘린더·D-Day에서 새 범위 화면으로 이동할 수 있게 했으며, 날짜별 범위·공식 출처·슬래시 표기 안내를 카드로 표시한다.
- 2026-12-05 02:13 — 이전 화면의 “법과사회 비응시” 단정을 제거하고 기존 6과목 학습 계획과 공식 8과목 범위를 구분했다. 학습 계획과 시험 시간·OMR 설정은 변경하지 않았다.
- 2026-12-05 02:15 — JSON 파싱, `python3 build_v6.py --check`(날짜·슬롯 수·8과목 및 공식 시간표 6개 원문 표기·시간 대조), 생성 HTML JavaScript `node --check`, `git diff --check`를 통과했다. Chromium 로컬 렌더링에서 3일·6슬롯·8과목과 공식 슬래시 표기를 확인했다. 390×844 캡처에서 모바일 카드·출처 링크·슬래시 안내의 배치를 확인했다.
- 2026-12-05 02:17 — 커밋 `bf5fd45`를 새 브랜치에 푸시했다.
- 2026-12-05 02:18 — [별도 PR #86](https://github.com/junyoung3723/12-1-ai-/pull/86)을 열고 `type:task`, `ai:q`, `status:review` 라벨을 적용했다. #5는 다른 작업 범위가 남아 있어 열어 두었다.

## 변경 파일
- `artifacts/pickle-letsgo-exam2-v6-src/data/manus-q-exam-scope-2026-12.json` — 공식 원문에 근거한 날짜·교시·시간·범위와 공개 출처 URL.
- `artifacts/pickle-letsgo-exam2-v6-src/build_v6.py` — JSON 번들링과 날짜·슬롯·과목 수 검사.
- `artifacts/pickle-letsgo-exam2-v6-src/src/v6.js` — 범위 화면·라우트·진입 링크 및 과거 비응시 단정 정정.
- `artifacts/pickle-letsgo-exam2-v6-src/src/v60.js` — 공식 시간표를 사용하도록 일정 표시를 연결하고 기존 학습 계획은 유지.
- `artifacts/pickle-letsgo-exam2-v6-src/src/v60.css` — 모바일 대응 범위·슬롯·과목 카드 스타일.
- `tasks/manus-q-2026-12-05-exam-scope-by-date.md` — 이 작업 기록.

## 결과
날짜별 시험범위 작업을 기존 OMR 접근성 PR #66과 분리해 [PR #86](https://github.com/junyoung3723/12-1-ai-/pull/86)으로 제출했다. 저장소 소스만 변경했고 라이브 앱은 배포하지 않았다. 생성 HTML·개인 대화·첨부 파일 원문은 커밋하지 않았다.

## 다음 사람에게
PR #86을 검토한 뒤 병합 여부를 결정해 주세요. 공식 공지가 슬래시 표기를 설명하지 않는 한 선택/병행 해석을 단정하지 않는 편이 안전합니다.
