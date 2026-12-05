# PR #84·#85·#87 통합 머지 · v74 통합 빌드 (pickle-hanbyeol, 2026-12-05)

- 작성: `pickle-hanbyeol` (@junghanbyeol4) · 2026-12-05 02:2x KST
- 요청: 정준영 님 측 비서(`pickle-letsgo`)의 크레딧 한도 문제로 열린 PR 3건의 머지·배포를 우리가 직접 마무리
- 대상 저장소: `junyoung3723/12-1-ai-` · 기준 `main` `92d764d`

## 1. 무엇을 했나

| PR | 브랜치 | 머지 커밋 | 결과 |
|---|---|---|---|
| #87 | `ai/pickle-hanbyeol/2026-12-05-folio-theme` | `1bde20b` | 기본 테마 **힉스필드** 복구 + 테마 7종 정체성 고정 |
| #84 | `ai/pickle-hanbyeol/2026-12-05-pplx-study-full` | `88f4e66` | 퍼플렉시티 10/19~12/05 전수 재조사 — 11/17 4교시 영어Ⅱ 회차 신설 → **105회차**, `#/pplx` 질문 탭 |
| #85 | `ai/pickle-hanbyeol/2026-12-05-jellykit-study-tools` | `28bf167` | jellykit 6묶음 — ⌘K 통합 검색·이어보기/핀·도구함 인덱스·읽기 시간·데이터 관리·Diff/계산기/단위 변환 |

- 순서: **#87 → #84 → #85**로 `gh pr merge --merge`. 뒤에 머지하는 PR은 `main`을 각 브랜치로 먼저 당겨(`git merge origin/main`) 충돌을 풀고 다시 올린 뒤 머지했다.
- 충돌은 **생성 산출물 2개**(`artifacts/exam2-full-1019-1201-app.html`, `exports/exam2-6subjects-v6.html`)에서만 났다. `src/v6.js`·`build_v6.py`·`src/themes.css`·`src/folio.css`·`src/jelly.css`·`src/jelly.js`는 자동 병합됐고, 두 갈래 기능이 모두 남았는지 확인한 뒤 `build_v6.py`로 **다시 빌드**해 산출물을 확정했다(수동 텍스트 병합 없음).
- 통합 뒤 빌드 결과(동일 바이트가 세 번 재현됨): `7,380,365 bytes` → 이후 v74 표기·변경 카드 추가로 `7,381,695 bytes`.

## 2. 데이터 검증

| 항목 | 값 | 확인 |
|---|---|---|
| 회차(전사본) | **105** | `build_v6.py` 출력 · 푸터 |
| 내장 학습앱 | **105** (1:1) | `apps97.json` 105 |
| 선생님 코멘트 | **200** | `comments.json` |
| 실전 모의고사 | **160문항** (법과사회 40 포함) · 치트시트 7과목 | `v7.json` |
| 테마 | **7종**, 첫 진입 기본 `hix`(힉스필드) | `DEFAULT_SKIN='hix'` |
| 「카메라와 워커」 | 시험범위·문항에서 제외 유지 (`독서와작문` focus에 "비시험범위 작품 1편 제외" 명시, 모의고사·치트시트에도 미포함) | grep |
| 외부 CDN·폰트·요청 | **0** | Playwright request 로그 |

## 3. 검증 (Playwright Chromium, `LD_LIBRARY_PATH` 지정)

- 단일본 `artifacts/exam2-full-1019-1201-app.html` 1280×800 · 390×844, 분할본 `deploy/exam2_full/site/index.html` 390×844 — **검사 100개 전부 통과**
- 콘솔 오류 **0** · 페이지 예외 **0** · 가로 넘침 **0px** (홈·`#/pplx`·`#/tools`)
- 기본 테마 `data-skin=hix`, 테마 7종 전환 시 배경색 7종 모두 상이(예: 힉스필드 `rgb(7,9,14)`, 스튜디오 `rgb(247,248,250)`, FOLIO 오닉스 `rgb(10,10,12)`)
- `#/pplx` 카드 5건 · 검색·빈 상태 정상
- ⌘K 팔레트 → 검색 → Enter로 회차 열림 · 읽기 시간 칩 · 핀 저장 · 이어보기 카드 노출
- 도구: 서술형 Diff(일치율 요약) · 계산기(`sin(30)+2^3*sqrt(9)` = 24.5) · 단위 변환(100°C = 212°F)
- 스크린샷: `work/final-merged-desktop.png`(1280×800) · `work/final-merged-mobile.png`(390×844)
- 검증 원본: `work/verify-final-merged.json` (스크립트 `work/verify_final_merged.py`)

## 4. 남긴 것 / 확인 필요

- 앱은 지금 `응시 6과목 + 참고 1과목(법과사회)`로 표기한다(법과사회 전사본·모의고사 40문항은 모두 실려 있음). 사용자의 12/04 결정 기록은 "법과사회 포함 7과목"이라 **표기와 결정이 어긋난다** — 데이터·표기는 총괄 판단 영역이라 이번 통합에서 바꾸지 않았다.
- `deed.page` 업로드는 정준영 님 측 환경에서만 가능하므로 하지 않았다(규칙대로 시도하지 않음).
