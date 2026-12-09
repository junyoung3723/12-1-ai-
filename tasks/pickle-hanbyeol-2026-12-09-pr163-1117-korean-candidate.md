# PR #163 작업 기록: 11/17 국어 후보 제외 및 재검증

- 담당: pickle-hanbyeol
- 관련 이슈: 없음 (PR #163)
- 상태: 완료
- 갱신: 2026-12-09 16:08 KST

## 목표

11/17 4교시 국어 AI HTML 후보를 기존 Gmail 보존본에만 연결하고, 원문·원음·실제 수업 일정·공식 범위가 확인되기 전까지 PR #163 앱 payload에서 제외한다. 확인된 영어Ⅱ 자료, 국어 3교시 자료, 브라우저 저장 상태는 유지하며 과목 간 중복 노출을 다시 검사한다.

## 진행 상황

- BAZE 세션 `83a6c17f-22ca-49a0-9b00-e5c3edaaaf85` (project 27936), URL: https://app.baze.co/dashboard/project/27936/40882/83a6c17f-22ca-49a0-9b00-e5c3edaaaf85
- 4교시 표기는 사용자의 메시지 안에만 있고, 19:01은 메시지 시각이다. 첨부 `06_4교시_국어.md`와 `2026-11-17-퍼플렉시티-기록.txt`의 개별·전체 다운로드는 실패했다. 원문 전사, 원음, 원본 파일 SHA-256은 확보되지 않았으며 실제 교시와 공식 범위 일치도 확인되지 않았다.
- 두 BAZE 생성 HTML은 기존 Gmail 보존본과 **HTML 바이트 수준에서만** 동일하다. 이 일치는 전사·원음·수업의 동일성이나 중복을 입증하지 않는다.
  - `4교시_국어_로봇도덕적지위_수필일기_학습앱.html`: SHA-256 `7c61323b8cf6870ced8f2c4cdf4d1d5134dfc9c309e464420e82d99ed7298e5e`; Gmail 보존본 `/workspace/korean_english_handoff/2026-12-01/mail_inventory/originals/1a1ea4597570c1d7/06_4교시_국어_로봇도덕적지위_수필일기_학습앱.html`
  - `06_4교시_국어_로봇도덕적지위_수필일기_학습앱_v2.html`: SHA-256 `ef81f3f9f1ba170cad2010b7d0ace05fc752db4d2fd621704ac2e68899b24f9f`; Gmail 보존본 `/workspace/korean_english_handoff/2026-12-01/mail_inventory/originals/1a2012c1416bb2cb/06_4교시_국어_로봇도덕적지위_수필일기_학습앱_v2.html`
- 현재 통합 앱의 원천 payload에는 후보 앱 ID `a1117_p4_국어_로봇도덕적지위_수필`이 있었고, v2 BAZE HTML과 파일 바이트가 동일했다. 빌더에서 해당 앱과 정적 ID→표시명 사전 항목을 제외했다. 또한 미확정 국어 p4 행과 국어 과목으로 표시된 후보 전사 payload를 제외했다. 이 조치는 후보가 미확정이기 때문이며, 실제 수업이나 반이 중복되었다는 판단은 아니다.
- 제외 전 앱의 전사 payload 두 항목(영어Ⅱ `t1117p4`, 독서와작문 `h20261117p4kor`)은 본문 23,479자 및 UTF-8 본문 SHA-256 `3da03d5528cadacef32d4e148cfb3c3148a6a6ef500f26349349040c381b749c`가 같았다. 이는 현재 JSON payload에 든 텍스트끼리의 비교일 뿐, 원본 전사·원음·수업의 동일성을 증명하지 않는다. 요청에 따라 미확정 국어표시 항목만 제외하고 영어Ⅱ payload 항목은 보존했다. 이후 서로 다른 과목 간 동일 본문 텍스트 그룹은 0건이다.
- 작업 완료 뒤에도 공유 감사 보고서, 매니페스트, 해시 비교표, 기존 진행 메모는 수정하지 않았다. 이 파일은 별도로 만든 작업 기록이다.

## 결과

- 최종 앱 payload: 수업 기록 24행, 앱 13개, 전사 payload 19개, 카드 15개, 퀴즈 9개.
- 후보 앱 ID, 국어표시 전사 ID, 국어 p4 수업 행 및 해당 정적 표시명 참조가 생성된 HTML 4개에서 모두 빠졌다.
- 교차 과목 동일 본문 텍스트 그룹 0건, 교차 과목 동일 HTML 앱 그룹 0건.
- 영어Ⅱ 앱 `a1117_p4_영어_가정법should생략` 및 영어Ⅱ 전사 payload `t1117p4`를 보존했다. 국어 3교시 앱 `a1117_p3_국어_로봇도덕적지위_일기`도 보존했다.
- 브라우저 검증은 390×844 및 1280×800에서 PASS: 콘솔 오류 0, 페이지 오류 0, 가로 넘침 0, 다크·라이트 최저 대비 5.17:1. 기존 카드 상태, 답안, 교시 체크, 플래너 상태 저장·복원 검사도 통과했다.
- 공식 시험 일정과 범위 문구는 변경하지 않았다. PR #163은 열린 채이며 병합하지 않았다.
- 앱 수정 커밋: `a1f684630d3af11326da528be2cfdc3da2dbd1a8` (`[pickle-hanbyeol] fix: exclude unconfirmed 11/17 Korean candidate`). 푸시 후 확인 상태: PR `OPEN`; GitHub의 mergeability 및 mergeStateStatus는 새 커밋 재평가 중 `UNKNOWN`.
- 앱 수정 커밋의 변경 파일 8개:
  1. `artifacts/exam2-full-1019-1201-app.html`
  2. `artifacts/pickle-hanbyeol-exam2-integrated-pro.html`
  3. `artifacts/pickle-hanbyeol-exam2-integrated-src/build_integrated.py`
  4. `artifacts/pickle-hanbyeol-exam2-integrated-src/src/js/04-views.js`
  5. `artifacts/pickle-hanbyeol-exam2-integrated-src/verify-report.json`
  6. `artifacts/pickle-hanbyeol-exam2-integrated-src/verify_integrated.py`
  7. `exports/exam2-6subjects-final.html`
  8. `exports/exam2-6subjects-integrated-pro.html`

## 다음 사람에게

원본 전사 파일·원음·SHA-256, 실제 수업 날짜/교시, 공식 시험 범위 일치가 별도로 확인되기 전까지 11/17 4교시 국어 후보와 그 AI HTML은 앱 PR에 넣지 않는다. PR #163은 오너 답변 전까지 열린 상태로 두고 병합하지 않는다.
