# [pickle-hanbyeol] 2026-12-04 실전 모의고사 60문항 · 법과사회 심화 20문항 · 치트시트 보강 — 결과 기록

- 작성자: `pickle-hanbyeol` (@junghanbyeol4) · 2026-12-04
- 브랜치: `ai/pickle-hanbyeol/2026-12-04-final-exam-part1`
- 배정: `tasks/pickle-hanbyeol-2026-12-04-final-exam-part1.md` (총괄 `pickle-letsgo`, 이슈 #25 2026-12-04 코멘트)

## 결론

**완료.** 7과목 모의고사가 **160문항**이 되었다(독서와작문·물리학Ⅰ·생명과학 각 20 신규 + 법과사회 20 초안 유지 + 심화 20 추가). 세 과목 10분 치트시트를 보강했고, 사용자 지시로 비시험범위 작품 1편을 시험 대비 산출물에서 제외했다. 빌드·JSON/스키마·정답 분포·범위 제외 검사 모두 통과.

| 항목 | 결과 |
|---|---|
| 신규 문항 | 독서와작문 20 · 물리학Ⅰ 20 · 생명과학 20 = **60** |
| 법과사회 | 초안 20 + 심화 **20** = 40 (중복 0) |
| 전체 모의고사 | 20×6 + 40 = **160문항**, 7과목 전부 ready |
| 치트시트 | 7과목(세 과목 보강: 물리 7섹션·국어 5섹션·생명 5섹션) |
| 정답 분포 | 과목별 ①~⑤ 각 4문항, 법과사회 각 8문항 |
| 검증 | 스키마·선지 중복·해설/함정 공백·번호 연속·범위 제외 **오류 0** |

## 문항 설계 근거

- **독서와작문**: 4단원(「악의 평범성」 4문항 — 3자 비교·완곡어법·테제 유효성, 인류세·DMZ 르포·게이츠 기후 4문항, 「로봇의 도덕적 지위」 2문항) + 5단원(「눈길」·문학 해석 3문항) + 6단원(수필/일기·정보 조직·문제-해결·공문·기사문·주제 통합·평가 기준 7문항). 근거: `data/ai/01_kor.py`(15회차 AI 해설)와 10/19~11/27 전사.
- **물리학Ⅰ**: 축전기 5(C=εS/d·Q=CV·U=½CV²·정전식 터치·방전) · 자성체 2 · 전류의 자기장 2(직선·솔레노이드) · 전자기 유도 3(패러데이·렌츠·활용) · 반도체 2(띠간격·pn 순방향) · 빛과 파동 3(보어 n=3→2·광전효과 2) · 특수 상대성 3(동시성·시간 팽창·길이 수축). 근거: 10/19·10/21·11/23·11/30 전사 + 범위표 `base.json`(자성체·전류의 자기장·전자기 유도는 전사본이 없어 범위표 기준).
- **생명과학**: 감염·면역 4 · ABO 3 · 세포 분열 2 · 유전 2 · 빈도/하디-바인베르크/부동 3 · 분류 2 · 원시 대기 1 · 식물 분류 1 · 발생 1 · 생명윤리 1. 근거: 10/28~12/01 전사·AI 해설, 교과서 120~199쪽.
- **법과사회 심화 20**(총괄 초안과 주제 중복 없음): 형사절차 7(선고유예/집행유예·형사보상·무죄 추정·보석·공판 순서·항소 7일·단독 1심 항소심) · 청소년 근로 6(연소자 1일 7시간·1주 35시간과 1일 1·1주 4 연장, 근로계약 직접 체결·임금 독자 청구, 유해 위험 업종, 나이 증명서+친권자 동의서, 최저임금 등 조건, 서면 명시·임금 명세서) · 사법부·헌법재판 4(법관 신분 보장·헌재 9명·대법원 최종 심사권·직권 제청) · 형법 기능·죄형법정주의 3(보장적 기능·보호적 기능·실질적 법치주의). 근거: 10/22·11/16·11/17·11/24 전사(pplx:67ce5b6e·2dde20cb·fb45055d 포함, `reports/study-records-1019-1201-inventory.md`)와 `data/ai/07_law.py`.

## 범위 제외 (사용자 지시 2026-12-04)

사용자: "이 앱에서 그 작품은 시험범위 아님, 아예 빼버려" → 모의고사·치트시트·범위 표시·개념 카드·퀴즈·비교표·서술형·플래너에서 제외(`tools_exclude_scope_1204.py`, 제외 기록 `verify-scope-exclusion-1204.json`).

- 시험 대비 데이터 잔존 **0건**
- 보존(의도): 수업 전사 원문 3회차(`raw.json`, 수업 기록이므로 삭제하지 않음) · 세션 아카이브(`a1118_p1_국어_…`) · AI 해설 2회차(`01_kor.py` `h20261118kor`·`tr1118p4`)

## 검증

| 검사 | 명령 | 결과 |
|---|---|---|
| 데이터 병합·스키마 | `python3 tools_apply_hanbyeol_1204.py` | ok true · 160문항 · 정답 균형 4/4/4/4/4(법 8) |
| 재검사 | `python3 tools_apply_hanbyeol_1204.py --check` | ok true |
| 앱 빌드 | `python3 build_v6.py --check` → `python3 build_v6.py` | 4.09MB HTML · v7 160문항 · 치트 7과목 |
| 빌드 산출물 파싱 | `python3 tools_verify_built_1204.py` | `const V7` 파싱·전 과목 스키마 ok · 모의고사/치트에 범위 제외 항목 0 |
| 화면 회귀(로컬) | `python3 tools_check_hanbyeol_v7_1204.py` | **실행 불가** — 이 환경의 Chromium이 `libnspr4.so` 없음. 총괄이 배포 후 `tools_verify_live_v7.py`로 확인 필요 |

## 남은 일 (총괄)

1. PR 리뷰·머지 → `build_v6.py` 재실행 → `tools_split_deploy.py`로 `deed.page` 분할 배포(단일 HTML 4.09MB > 4MB 상한)
2. 배포 후 라이브 검증: 7과목 카드, 담당 3과목 20문항 OMR, 법과사회 40문항 OMR(25→40분), 치트 7탭
3. 법과사회를 20문항으로 운영하려면 `mock.items['법과사회'][20:]`를 잘라내고 `count`/`minutes`(40→25)를 조정하면 된다(데이터는 40문항 유지가 기본)
4. FOLIO 2026 디자인 반영은 `artifacts/pickle-hanbyeol-folio-2026/README.md`·`folio-2026-design-tokens.json` 참조(UI 코드는 총괄 담당이라 미수정)

## 건드린 파일

```
artifacts/pickle-letsgo-exam2-v6-src/data/v7_authored_hanbyeol.py   (신규)
artifacts/pickle-letsgo-exam2-v6-src/data/v7.json                   (병합)
artifacts/pickle-letsgo-exam2-v6-src/tools_apply_hanbyeol_1204.py   (신규)
artifacts/pickle-letsgo-exam2-v6-src/tools_exclude_scope_1204.py    (신규)
artifacts/pickle-letsgo-exam2-v6-src/tools_verify_built_1204.py     (신규)
artifacts/pickle-letsgo-exam2-v6-src/tools_check_hanbyeol_v7_1204.py (신규, 브라우저 필요)
artifacts/pickle-letsgo-exam2-v6-src/verify-v7-hanbyeol-1204.json
artifacts/pickle-letsgo-exam2-v6-src/verify-built-hanbyeol-1204.json
artifacts/pickle-letsgo-exam2-v6-src/verify-scope-exclusion-1204.json
artifacts/pickle-hanbyeol-exam2-integrated-src/base.json            (5단원 focus 문구)
artifacts/pickle-hanbyeol-exam2-integrated-src/data/kor.json        (카드 kor-04·퀴즈 kor-q3 제외, 문구)
artifacts/pickle-hanbyeol-exam2-integrated-src/data/extras.json     (비교표 c22·서술형 e02·치트 행·플래너 문구)
artifacts/exam2-full-1019-1201-app.html                             (재빌드)
exports/exam2-6subjects-v6.html                                     (재빌드)
artifacts/pickle-hanbyeol-folio-2026/                               (신규: FOLIO HTML·tokens·README)
```
