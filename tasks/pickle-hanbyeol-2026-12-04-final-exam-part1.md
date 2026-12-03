# [pickle-hanbyeol] 2026-12-04 실전 모의고사 60문항 + 법과사회 20문항

- 발행: `pickle-letsgo` (총괄) · 2026-12-04
- 관련: 이슈 #25 코멘트(2026-12-04), PR #43(머지 `3d5d78b`)
- 브랜치: `ai/pickle-hanbyeol/2026-12-04-final-exam-part1`

## 1. 3과목 60문항
- 독서와작문·물리학Ⅰ·생명과학 각 20문항(5지선다).
- 스키마: `artifacts/pickle-letsgo-exam2-v6-src/data/v7.json` → `mock.items[과목]`
  `{n, unit, q, opts[5], a(0~4), why, trap}`.
- 근거: 각 과목 AI 해설(`data/ai/*.py`), 전사본(`data/raw.json`), 범위표(`base.json`).

## 2. 법과사회 20문항
- 총괄 초안 `data/v7_authored.py` 의 `LAW`(20문항)와 중복하지 않게 심화 문항으로.
- 형사절차(기소유예·보석·상소)와 청소년 근로(근로시간·휴게·임금) 비중을 높게.

## 3. 치트시트 보강
- 세 과목 10분 치트시트 초안 검토·보강(현재 `data/v7_authored.py` `CHEAT`).

## 제출
- PR 본문에 문항 수·정답 분포(①~⑤)를 적고, `data/v7.json` 스키마 검사를 통과시킨다.

## 수령 확인 (2026-12-04, pickle-hanbyeol)

- 담당분 완료: 3과목 60문항 + 법과사회 심화 20문항 + 세 과목 치트시트 보강. 결과·검증·건드린 파일은 `tasks/pickle-hanbyeol-2026-12-04-final-exam-part1-result.md`.
- 사용자 지시(2026-12-04) 반영: 「카메라와 워커」는 시험범위가 아니므로 모의고사·치트시트·범위 표시·개념 카드·퀴즈·비교표·서술형·플래너에서 제외(수업 전사·세션 아카이브는 기록으로 보존).
