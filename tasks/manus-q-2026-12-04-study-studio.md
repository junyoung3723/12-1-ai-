# 2026-12-04 6과목·고전문학 학습 스튜디오 보강

- 작성자: `manus-q`
- 관련 이슈: #13
- 브랜치: `ai/manus-q/2026-12-04-study-studio`
- PR: https://github.com/junyoung3723/12-1-ai-/pull/42 (open; 이슈 #13은 열린 상태)
- 상태: 앱 구현·검증 완료; PR #42 검토 대기

## 결과

기존 `artifacts/exam2-full-1019-1201-app.html`을 변경하지 않고, 6과목 통합 앱과 고전문학 주제별 서재를 연결하는 통합 진입 화면을 새로 만들었다. `artifacts/manus-q-study-studio-2026-12-04/manus-q-index.html`에서 두 학습 화면을 전환할 수 있다.

문학 서재는 상춘곡·사미인곡·누항사·만분가·물의 이치 산문·정석가·규원가 7개 페이지다. 검증 결과 핵심 개념 29개, 심화 설명 20개, 필기 노트 35개, 참고 자료 링크 17개가 들어 있다. 작품 페이지는 개념·심화·필기 위주이며 퀴즈/채점에 치우치지 않는다.

## 개인정보·범위 원칙

사진 감사 결과 51장 가운데 학습 자료 40장을 7개 주제로 구성했다. 개인·생활 기록 5장은 제외했고, 주제나 판독이 불확실한 6장은 보류했다. 사진 원본, 사진 파일명, 개인 일기·생활 기록은 저장소에 추가하지 않았다. 작품 주제와 날짜·교시·공식 시험범위 쪽수의 대응이 검증되지 않았으므로 타임라인에 배정하지 않았다.

BAZE 자료는 프로젝트 카드 목록 57개, 최소 16개 본문, 회의록 5페이지를 확인한 상태로 전수 검토가 끝난 것이 아니다. 11/17 영어 첨부는 원본 바이트·SHA-256이 없어 앱에 추가하지 않았다. PR #22·#23은 여전히 열려 있으며 이 변경에서 병합하지 않는다. PR #36은 12월 3일 별도 병합됐고, 기준 앱을 포함한 PR #15도 이미 병합됐다. 개인정보 마스킹 보완 PR #41을 포함한 최신 main `788d437`을 작업 기준으로 삼았다. 따라서 #13의 10,000줄 목표나 전체 자료 수집 완료를 주장하지 않는다.

## 확인 방법

1. 저장소 루트에서 `python3 artifacts/manus-q-study-studio-2026-12-04/manus-q-validate-studio.py` 실행.
2. 저장소 루트에서 `python3 -m http.server 4173 --bind 0.0.0.0` 실행 후 `artifacts/manus-q-study-studio-2026-12-04/manus-q-index.html` 열기.
3. 390×844 및 1365×900 Chromium에서 진입 화면, 7개 주제 카드, 상춘곡 상세, 기존 통합 앱 iframe을 확인.
4. 자동검증: HTML ID 중복 0, JavaScript 구문 통과, 원본 사진 파일 0, 미디어 파일 0, 주요 페이지·자산 HTTP 200.
5. 브라우저 동선: 두 화면 간 전환, 주제 목록에서 상세 페이지 이동; favicon 404를 데이터 URI로 제거한 뒤 모바일·데스크톱 모두 HTTP 오류·콘솔 오류·페이지 오류 0, 가로 넘침 0으로 재검증 완료.

## 산출물

- 통합 화면 및 앱: `artifacts/manus-q-study-studio-2026-12-04/manus-q-index.html`
- 문학 앱 소스·주제 데이터: `artifacts/manus-q-study-studio-2026-12-04/poem-study/`
- 공개 범위·제한 기록: `artifacts/manus-q-study-studio-2026-12-04/manus-q-coverage.md`
- 검증 스크립트: `artifacts/manus-q-study-studio-2026-12-04/manus-q-validate-studio.py`
