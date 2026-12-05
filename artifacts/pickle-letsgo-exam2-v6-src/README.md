# 2차고사 v6 소스 (pickle-letsgo)

`artifacts/exam2-full-1019-1201-app.html`(= `exports/exam2-6subjects-v6.html`, 배포본)을 만드는 소스입니다.
앱은 **단일 HTML**이고 외부 CDN·폰트·이미지를 쓰지 않습니다. 데이터는 전부 파일 안 `const`로 들어갑니다.

## v6에서 바뀐 것

| 영역 | 내용 |
|---|---|
| 디자인 시스템 | 밤티(과한 네온·투박한 다크 박스) 제거. 에디토리얼/SaaS형 절제된 메시 그라데이션, 넉넉한 여백, 라이트 + 소프트 다크 |
| 강의 뷰 | 6과목 커리큘럼(단원 > 강의) → **모든 강의 클릭** → 플레이어(핵심 요약·AI 해설·출제 포인트·학습앱·퀴즈·전사본 원문·원본 링크·웹 링크 8탭) |
| 아카이브 | 10/19~12/01 **날짜 블록 블로그 피드** → 날짜/교시 글 클릭 시 아티클형 읽기 뷰 |
| 원본 연동 | 퍼플렉시티(`www.perplexity.ai/session/…`)·베이즈(`app.baze.co/dashboard/project/…`) 원본 링크 + 전사본 본문을 강의·날짜 글에 연결. 링크 없는 회차는 '원문만' 표기 |
| 도구 | 타이머·플래시카드·랜덤 퀴즈·비교표·치트시트·서술형·플래너·검색·오개념·진도 10종 새 디자인 |
| 원칙 | 응시 6과목만(지구과학·법과사회 제외), 공식 2차고사 범위 유지, 전사 원문 무손실 |


## AI 선생님 해설 · 세션별 웹 링크 (2026-12-02 추가)

| 영역 | 내용 |
|---|---|
| AI 해설 데이터 | `data/ai/*.py`(과목별 저작) → `python3 build_ai_notes.py` → `data/ai_notes.json`. **76회차 전부**에 `line`(한 줄 정리)·`concept`(개념 풀이 문단)·`points`(출제 포인트)·`traps`(함정)·`memo`(암기·연결 팁) |
| 앱 | 플레이어 탭에 **AI 해설** 추가(핵심 요약 다음). 강의 행에는 `AI 해설` 배지 |
| 세션 HTML | 02번 섹션 ‘AI 선생님 해설’ — 같은 데이터를 그대로 렌더 |
| 웹 링크 | `#/links`(세션 링크) 페이지에서 76개 주소 목록·복사·‘앱에서 열기’. 플레이어 **웹 링크** 탭에서 회차 주소 확인·복사 |
| 주소 | `https://exam2-1019-1201.deed.page/#/lecture/<id>` — 배포본 앱의 플레이어 딥링크, 경고·광고 화면 없이 바로 열림(기본 AI 해설 탭). `#/lecture/<id>/ai`·`?tab=<탭>`도 지원 |
| 검증 | `tools_verify_deed_links_1203.py` — 로컬·라이브 콘솔/페이지 오류 0, 390·1280 가로 넘침 0, `#/lecture/<id>` 직접 진입 시 플레이어 오픈, `#/links` 76행이 모두 deed.page 딥링크 |

## 8단 인포그래픽 105회차 × 8장 = 840장 (v90, 2026-12-06)

| 영역 | 내용 |
|---|---|
| 데이터 | `data/infographics8.json` — 105회차 × 8장(concept·process·matrix·trap_check·compare·keywords·solve_flow·checklist), 카드마다 `svg` 1개. 1~4장은 `infographics4.json` 문구 그대로, 5~8장은 회차별 AI 해설·기존 카드·코멘트에서 새로 씀 |
| 조립 | `python3 tools_build_info8_1206.py` — 대비쌍 사전(`data/info8_pairs.json`)·수동 지정(`data/info8_compare_override.json`)·도메인 사전으로 05~08을 만들고 840장·SVG 840개·문구 불변을 검증 |
| 화면 | 플레이어 `인포 8단 (840장)` 탭, 인덱스 `#/info8`(=`#/info4`) 840장 배지·과목/유형 필터·검색, 학습앱 탭의 8장 도크. 스타일은 `src/info8.css` |
| 검증 | `python3 tools_verify_info8_1206.py --live https://exam2-1019-1201.deed.page/ --shot-dir downloads` — 콘솔·예외 0, 1280/390 가로 넘침 0, 카드 8장·SVG 8개, 인덱스 105타일 |

## 빌드 순서(추가분 반영)
```bash
python3 build_ai_notes.py && python3 tools_build_info8_1206.py && python3 build_v6.py && python3 build_sessions.py
```

## 회차 표지 이미지 105장 (v78)

| 영역 | 내용 |
|---|---|
| 원본 | `data/covers/<id>.jpg` — 105장, 480×270(16:9), 총 1.9MB. `lectures_105.json`의 105개 회차 ID와 1:1(빌드 assert) |
| 단일본 | `build_v6.py`가 base64로 넣어 `const COVERS={id:'data:image/jpeg;base64,…'}` — 외부 요청 0 |
| 분할본 | `tools_split_deploy.py`가 `const COVERS`를 `covers.js`(상대경로)로 바꾸고 `covers/<id>.jpg`를 정적 복사 |
| 화면 | 강의 행 썸네일 · 홈 최근 강의 카드 · 아카이브 날짜 배너/글 썸네일 · 플레이어 히어로 (`src/covers.css`) |
| 검증 | `python3 tools_verify_covers_1205.py [--file <html>] [--live <url>]` — 라우트·7과목·105회차·7테마 |

## 데이터 스키마 (한별 피클 호환)

앱은 아래 세 가지를 읽습니다. **courses/sessions에 없어도 `raw.json`에 전사본만 있으면 자동으로 "추가 회차" 단원에 편성**되므로, 한별 피클이 87교시를 추가할 때는 `raw.json`만 갱신해도 화면에 나타납니다.

1. `data/raw.json` (**v6 자체 보강본**. 없으면 `pickle-hanbyeol-exam2-integrated-src/data/raw.json` 사용)
   - `transcripts[]`: `{id, date, period, subject, title, source, chars, body}`
   - `apps[]`: `{id, name, subject, date, period, kb, html}`
2. `data/courses.json`
   - `courses[]`: `{subj, chapters:[{id, unit, title, lectures:[transcriptId]}]}`
3. `data/origins.json`
   - `sessions[transcriptId] = {status:'linked'|'partial'|'missing', perplexity:[{url,label,title}], baze:[{url,label,title}], note, evidence[]}`

원본 링크를 추가하려면 `origins.json`에 항목을 넣고 다시 빌드하면 됩니다. 상태 배지(`ok/part/miss`)와 홈의 연동 수치는 자동 계산됩니다.

## 빌드·검증

```bash
cd artifacts/pickle-letsgo-exam2-v6-src
python3 build_v6.py --check          # 데이터 검사
python3 build_v6.py                  # artifacts/ + exports/ 쓰기
LD_LIBRARY_PATH=/workspace/.cache/libs/libsroot/usr/lib/x86_64-linux-gnu \
PLAYWRIGHT_BROWSERS_PATH=/workspace/.cache/ms-playwright \
python3 verify_v6.py                 # 콘솔·넘침·동선 검증 + 스크린샷(downloads/) + verify-report.json
python3 build_v6.py                  # verify-report.json을 앱 '데이터' 탭에 반영
```

- 검증 항목: 콘솔 오류 0, 페이지 예외 0, 390×844·1280×800 가로 넘침 0, 홈→과목→강의 6탭→아카이브 글→도구 퀴즈→다크 모드 동선.
- 스크린샷: `downloads/exam2_1019_1201_v6_mobile.png` · `downloads/exam2_1019_1201_v6_desktop.png`(+ `_dark`).

## 개인정보

`AGENTS.md` 3조에 따라 전사본의 급우 이름·연락처는 `○○`로 마스킹된 원본(`raw.json`)을 그대로 사용합니다. 본문 글자 수는 마스킹 전후로 의미 있는 내용 손실이 없습니다(이름만 치환).
