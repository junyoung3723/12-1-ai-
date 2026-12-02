# Perplexity 공부 기록 — 부분 확보 및 앱 안내

- 작성자 ID: `manus-q`
- 상태: 일부 완료. 전체 기간 원문 확보와 지속 공개 배포는 미완료.
- 관련 작업: [이슈 #25](https://github.com/junyoung3723/12-1-ai-/issues/25), [이슈 #5](https://github.com/junyoung3723/12-1-ai-/issues/5)

## 한 일

- 최신 6과목 v6 앱을 원본 그대로 두고, 범위 경고·부분 원본 링크를 표시하는 별도 진입 페이지 `exports/manus-q-exam2-v6-perplexity-partial.html`을 만들었다. 이 페이지는 기존 `exports/exam2-6subjects-v6.html`을 iframe으로 불러온다.
- 기존 Perplexity 자료 후보 8개를 원본 바이트 그대로 `artifacts/manus-q-perplexity-partial-2026-12-02/`에 보존했다. 파일별 바이트 수와 SHA-256은 `manus-q-manifest.csv`, `manus-q-SHA256SUMS.txt`에서 확인한다. 확인 가능한 원래 세션 링크, 파일별 날짜·과목 확실성은 `manus-q-SOURCES.md`에 원문과 분리해 기록했다.
- 이전 세 원본 폴더에서 이름이 일치하는 후보 29개를 SHA-256으로 대조해 24개 고유 해시와 5개 중복 그룹을 확인했다. 이 패키지에는 바이트 동일 원본을 중복 수록하지 않았다.
- 기존 206개 아카이브에는 총 206개 자료가 있으며, 156개에 날짜가 있고(2026-10-06~11-30), 50개는 날짜가 없다. 최신 앱 `raw.json`은 6과목 전사 74개와 앱 항목 38개를 포함한다. 이 숫자들은 Perplexity 전체 대화 수를 뜻하지 않는다.

## 확보 상태와 한계

A 계정 세션 색인 4,970건에서 최신 날짜·시각은 2026-11-26 00:35 KST였다. 이 색인은 전체 원문이 아니다. 따라서 2026-11-26 00:35 이후부터 2026-12-02까지의 전체 기록은 확보되지 않았다. Perplexity export 요청의 완료 상태도 확인하지 못했고, Gmail 확인에서도 완료 안내를 찾지 못했다.

보존 후보 중 일부는 날짜가 파일명으로만 표시되어 날짜를 확정하지 않았다. 11/23 물리와 11/26 한국어 후보는 사용자 입력만 있고 답변 원문이 확인되지 않았다. Anthropocene 및 J 계정 JSON은 날짜 또는 과목 관련성이 미확인이라 미분류했다. 수업 교시는 어떤 항목에도 추가하지 않았다. 전체 원문을 확보하기 전에는 부분 자료를 전체본이라고 제시하거나 전체본 이메일을 보내지 않는다.

## 배포

새 Worker 배포는 계정 이메일 인증 요구로 HTTP 403 / Cloudflare 오류 10034를 반환해 완료되지 않았다. 계정 인증 또는 확인 메일 열기는 사용자 지시에 따라 진행하지 않았고, 기존 Worker는 변경하지 않았다. GitHub Pages는 비활성이다. 임시 미리보기 서버(포트 8000)에서는 아래 경로로 응답을 확인했다.

- 미리보기: `https://8000-i9ylsl3sf05x4mp9gu6hv-cd38ce5d.sg3.manus.computer/exports/manus-q-exam2-v6-perplexity-partial.html`

## 검증 방법

1. `(cd artifacts/manus-q-perplexity-partial-2026-12-02 && sha256sum -c manus-q-SHA256SUMS.txt)`
2. `git diff --check`
3. 로컬 정적 서버에서 새 진입 페이지와 iframe 원본, 출처 문서 링크가 응답하는지 확인한다.
4. 새 진입 페이지의 문구에서 전체 기간 자료라고 오인할 수 있는 표현이 없는지 확인한다.

## 파일

- `exports/manus-q-exam2-v6-perplexity-partial.html`
- `artifacts/manus-q-perplexity-partial-2026-12-02/manus-q-SOURCES.md`
- `artifacts/manus-q-perplexity-partial-2026-12-02/manus-q-manifest.csv`
- `artifacts/manus-q-perplexity-partial-2026-12-02/manus-q-SHA256SUMS.txt`
- `artifacts/manus-q-perplexity-partial-2026-12-02/`의 8개 원본 후보
- `tasks/manus-q-2026-12-02-perplexity-partial-coverage.md`
