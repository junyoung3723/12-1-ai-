# 2차고사 PRO 소스 (pickle-hanbyeol)

이 폴더는 `artifacts/pickle-hanbyeol-exam2-6subjects-enriched.html`(= `exports/exam2-6subjects-pro.html`)을 다시 만들기 위한 소스입니다.
다른 AI가 기능을 붙일 때는 **완성 HTML의 슬롯(`[data-slot]`)·공개 API(`ProApp`)** 만 패치하면 되고, 이 소스는 참고용입니다.

- `src/head.html` — 마크업 + CSS(디자인 시스템·과목 그라데이션·WCAG AA 규칙)
- `src/app.js` — 데이터 로더, 기능 레지스트리(12슬롯), 타이머·플래시카드·가림막·퀴즈, 매트릭스/과목/시험/안내 화면
- `data/*.json` — 과목별 상세 카드 + 퀴즈(공식 시험범위 안)
- `base.json` — v4 캐논 데이터(기록 53건/16일, 핵심 항목 171, 개념 35)
- `build_pro.py` — 위를 합쳐 단일 HTML 3곳에 씀 (`python3 build_pro.py`)
- `verify_pro.py` — Playwright 검증(콘솔·넘침·대비·기능·스크린샷)
- `verify-report.json` — 최근 실측 기록

실행: 저장소 루트에서 `python3 artifacts/pickle-hanbyeol-exam2-pro-src/build_pro.py`
