# v78 — 105회차 표지 이미지 통합 (강의 목록·아카이브·홈 카드·플레이어 히어로)

| 항목 | 값 |
|---|---|
| 원본 | `/workspace/work/covers/img/<id>.jpg` 105장 · 480×270(16:9) JPEG · 1,687,801 bytes |
| 베이스 | `origin/main` `71ebeb6`(v82 에디토리얼 3D·v88 히어로 서체) 위로 리베이스 후 재빌드 |
| 1:1 확인 | 105장 ↔ `lectures_105.json` 105개 ID **빠짐·초과 0**(빌드에서 assert) |
| 저장 위치 | `artifacts/pickle-letsgo-exam2-v6-src/data/covers/<id>.jpg` (105장, 레포 1.9MB) |
| 단일본 임베딩 | `build_v6.py` §`load_covers()` — 빌드 시 `data:image/jpeg;base64,…` 맵 → `const COVERS` (2.15MB) |
| 분할본 | `tools_split_deploy.py` — `const COVERS`(base64)를 걷어내고 `covers.js`(상대경로) + `covers/<id>.jpg` 정적 복사 |
| 화면 | ① `#/course/<과목>` 강의 행 88×50 썸네일(회차 번호 칩·hover 재생) ② `#/` 최근 강의 카드 16:9 상단 표지 ③ `#/archive` 날짜 블록 190px 배너 + 글 행 52px 썸네일 ④ `#/day/<날짜>` 글 썸네일 ⑤ `#/lecture/<id>` 상단 히어로 배너(16:9, 최대 300px, 제목·과목·날짜를 이미지 위 흰 글자로) |
| CSS | `src/covers.css` — 토큰(`--surface`·`--line`·`--ink3`)만 사용, 7종 테마 공통. FOLIO는 모서리·테두리만 따로(종이 위 사진) |
| 접근성 | 표지는 `alt="<과목> <월>월 <일>일 수업 표지"`, 장식 썸네일은 `alt=""`. 목록 썸네일은 `loading="lazy" decoding="async"`, 히어로는 즉시 |
| 단일본 크기 | **10,111,949 bytes (9.64MB)** · md5 `bdaa28addf3a` · sha256 `a6f2f3355d86` (v82 에디토리얼 베이스) |
| 분할본 | index 731,358(`67e37635d092`) · d1 1,243,155 · d2 1,287,940 · d3 1,293,124 · d4 2,974,494 · d5 327,375 · covers.js · covers/ 105장 — 전부 4MB 미만 |
| 로컬 검증 | `tools_verify_covers_1205.py` — 1440×900·390×844, 20개 라우트 + 7과목 + **105회차 히어로 전수** + 8종 테마(2026 에디토리얼 포함): 콘솔 오류 0 · 페이지 예외 0 · 가로 넘침 0 · 깨진 이미지 0 · **105/105** (단일본 `verify-covers-1205.json`, 분할본 `verify-covers-1205-split.json`) |
| 라이브 검증 | `https://junyoung3723.github.io/jarvis-field-notes/exam2/` — 같은 스크립트로 1440×900·390×844: 콘솔 0·예외 0·넘침 0·깨진 이미지 0, **105/105** (`verify-covers-1205-live.json`) |
| 스크린샷 | `downloads/v78-desktop-courses.png` · `downloads/v78-mobile-courses.png` · `downloads/v78-desktop-lecture.png` (+ 홈·아카이브·테마 7종) |

## 구현 메모

- 표지는 **한 회차 = 한 장**이고 같은 이미지를 목록·아카이브·홈·히어로가 함께 쓴다(썸네일용 축소본을 따로 만들지 않아 105장 관리가 한 곳이다).
- 기록(BASE.records) 글에는 회차 ID가 없어 `날짜|교시|과목 → 회차` 슬롯 맵으로 잇고, 슬롯이 어긋난 9건은 같은 날짜·같은 과목 → 같은 날짜 순으로 표지를 고른다(`artCover()`).
- 아카이브 날짜 블록 배너는 16:9 그대로 두면 950px 폭에서 534px가 되어 하루 블록이 화면을 다 먹는다. 데스크톱은 190px 고정, 640px 이하만 16:9로 되돌린다.
- 강의 행 썸네일은 88px(≤900px 78px, ≤430px 64px). 상태 배지는 `nowrap`으로 줄바꿈을 막아 행 높이가 들쭉날쭉하지 않게 했다.
- 히어로는 테마와 무관하게 어두운 그라데이션 위 흰 글자라 라이트 테마에서도 대비가 유지된다(검증에서 7종 모두 `rgb(255,255,255)` 확인).
- FOLIO 테마의 강의 행은 `display:grid(38px·1fr·auto)`라 표지 칸을 넣으면 4번째 열이 줄바꿈된다. `tools_verify_covers_1205.py`의 테마 검증에서 잡지 못해 스크린샷으로 발견했고, FOLIO만 `74px·1fr·auto`(모바일 58px)로 다시 잡았다 — 다음에 행 구조를 바꿀 때 이 grid를 같이 봐야 한다.
- 미니앱은 이 단일본(9.64MB)을 그대로 올린다. 페이지가 네트워크에서 차단되므로 `data:` 임베딩이어야 표지가 뜬다.

## 배포 (2026-12-05 완료)

- `junyoung3723/12-1-ai-` **PR #104** → `main` 머지 **`e1c093e`** (브랜치 커밋 `a3ca6c2`). 이슈 #25 코멘트.
- `junyoung3723/jarvis-field-notes` `exam2/` 커밋 **`60dc704`** → `https://junyoung3723.github.io/jarvis-field-notes/exam2/` (index 731,358 B · covers.js · covers/<id>.jpg 105장 **HTTP 200**).
- 피클 미니앱 `c1c3c600-d1df-469b-8259-0d445997228d` → **`2차고사 스튜디오 v78 · 태인고 2-2 · 10/19~12/05`** (9.64MB 단일본, 저장 바이트 검증).
- 앱 내부 `SITE.home`·`#/links`는 아직 `exam2-1019-1201.deed.page`를 가리킨다 — 그 주소는 이번 표지가 반영되지 않았다(v81/v88).
- `deed.page`(`https://exam2-1019-1201.deed.page/`)는 정준영 님 측(pickle-letsgo) 환경에서만 업로드할 수 있어 이번에도 직접 올리지 못했다. `main` 머지분으로 재배포하면 v78이 된다.
