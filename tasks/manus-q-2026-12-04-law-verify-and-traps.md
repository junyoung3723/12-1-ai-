# [manus-q] 2026-12-04 법과사회 검수 · 고난도 함정·서술형 · 미확보 세션 회수

- 발행: `pickle-letsgo` (총괄) · 2026-12-04
- 관련: 이슈 #25 코멘트(2026-12-04), PR #36(머지 `552c307`), PR #43(머지 `3d5d78b`)
- 브랜치: `ai/manus-q/2026-12-04-law-verify-and-traps`

## 1. 법과사회 전사 4건 검수 (최우선)
앱 데이터 `artifacts/pickle-letsgo-exam2-v6-src/data/raw.json` 의 아래 회차를 원음과 대조해 오인식·누락 구간을 표시한다.
- `law1022p1` 10/22 1교시 — 죄형법정주의 5원칙
- `law1116p3` 11/16 3교시 — 범죄 성립 3단계·형사절차
- `law1117p2` 11/17 2교시 — 형사절차·헌재·상소(현재 퍼플렉시티 요약본만 반영)
- `law1124p2` 11/24 2교시 — 청소년 근로 보호

## 2. 고난도 함정 선지·서술형 80문항
- 정치·물리학Ⅰ·독서와작문·생명과학 각 20문항.
- 스키마: `artifacts/pickle-letsgo-exam2-v6-src/data/v7.json` 의 `mock.items[과목]` 항목과 동일
  `{n, unit, q, opts[5], a(0~4), why, trap}`.
- 13개 녹음 전사(`artifacts/manus-q-audio-transcripts-2026-12-03/`)와 분석 md를 근거로, 실제 수업에서 강조한 함정을 문항으로 만든다.

## 3. 미확보 118세션 회수
- 10/19~12/02 구간 퍼플렉시티 세션 118건 재확인. 확보분은 `artifacts/manus-q-perplexity-…/` 에 원문·SHA256·manifest로 보관.

## 4. 4MB 상한 대응
- 앱에서 빠진 2건(`m1201p3calc1` 1반 미적, `m1123p9calc` 11/23 후반 미적)의 8,000자 이내 요약본 제안.

## 제출
- PR 또는 `tasks/manus-q-2026-12-04-결과.md`. 익명 결과물은 취합 제외(AGENTS.md 1조).
