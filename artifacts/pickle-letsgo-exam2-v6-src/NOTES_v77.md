# v77 — 105회차 4단 인포그래픽 420장 제작·내장·배포 (2026-12-05, pickle-letsgo)

| 항목 | 값 |
|---|---|
| 데이터 | `data/infographics4.json` — **105회차 × 4장 = 420장** (250,436 bytes, sha `369591bd08ba`) |
| 베이스 | `origin/main` `b0aad98`(v75)에서 시작해 v76 `4db096e` 위로 리베이스 후 재빌드·재배포 |
| 집필 근거 | 전사본 105회차 · AI 해설 105회차 · 선생님 코멘트 200건 (회차별 전사·해설을 읽고 카드마다 새로 씀) |
| 원본(과목별) | `data/info4/{독서와작문·물리학Ⅰ·정치·영어Ⅱ·생명과학·미적분Ⅰ·법과사회}.json` → `tools_build_infographic4_1205.py`가 조립·검증 |
| 카드 규격 | ① concept(개념 정의·관계 구조·시각 심볼+`symbol`) ② process(`steps` 3단계) ③ matrix(`quadrants` Q1~Q4) ④ trap_check(`traps` ⚠️/💡) |
| 화면 | 플레이어 탭 **4단 인포그래픽**(`#/lecture/<ID>/info4`) · 인덱스 `#/info4`(105타일) · `#/apps` 배너·카드에 ‘인포 4장’ 표기 |
| UI | `src/v6.js` `info4Body()`/`info4IndexView()` · `src/info4.css` — 2×2 매트릭스, 3단 화살표 흐름, 과목별 SVG 글리프(책·원자·정부·말풍선·DNA·곡선·저울), 함정/꿀팁 배지(⚠/💡은 SVG로 대체해 기기별 폰트 누락 방지) |
| 모바일 하단바 | 누락 6개(`calendar`·`archive`·`apps`·`cheat`·`tasks`·`links`) 복구 — 16개를 좌우 스크롤 바로, 앞쪽 7개(홈·강의·D-2·앱·일정·과제·치트)는 스크롤 없이 보임 |
| 딥링크 수정 | `route()` 정규식 `([a-z]+)` → `([a-z0-9]+)` — `info4`처럼 숫자가 든 탭이 딥링크로 열리지 않던 문제 |
| 빌더 | `build_v6.py` — `INFO4` 로드 + **105회차·420장·카드번호 1~4·유형 순서 assert** |
| 빌드 | `artifacts/exam2-full-1019-1201-app.html` **7,642,268 bytes** (`md5 fc31ffeb21a3…`, v76 `4db096e` 위에 재적용) |
| 분할 | index 523,323 · d1 1,243,155 · d2 1,287,940 · d3 1,293,124 · d4 2,974,494 · d5 320,451 (모두 4MB 미만) |
| 배포 | deed v77 → v78(표기 정정) → v79(⚠/💡 SVG 배지) → v80(v76 통합 리베이스) → **v81**(main `545007d` 최종 빌드 7,642,554 bytes) — `https://exam2-1019-1201.deed.page/` |
| 라이브 검증 | `tools_verify_info4_1205.py` — 1280×900·390×844에서 카드 4장·steps 3·quadrants 4·traps 3, 인덱스 105, 하단바 16(누락 6개 포함)·캘린더 클릭 정상, 콘솔 0·페이지 예외 0·가로 넘침 0 |
| 전수 검증 | `tools_check_info4_all_1205.py` — 모바일에서 **105회차 전부** 카드 4장·steps 3·Q1~Q4·traps≥2, 내부 넘침 0·빈 필드 0 |
| 단일본 | `downloads/태인고_1019_1201_교시별_2차고사_정리앱.html` (빌드와 md5 동일, 이전본 `_pre_v77.html`) |
| 스크린샷 | `downloads/exam2_infographic4_mobile.png` · `_desktop.png` · `_mobile_cards34.png` · `_desktop_cards34.png` · `_mobile_physics.png` · `_tabbar_mobile.png` |
| 기록 | `verify-info4-1205_live.json` · `verify-info4-1205_local.json` · `verify-info4-all-1205.json` |

## 메모

- 카드 내용은 회차별로 다르게 썼다. 예: `law1022p1`은 죄형법정주의 5원칙을 관·소·명·적·유 사례(도로사용료·복도 뛰기·알몸·뺑소니·염소)로 4분면에 배치했고, `t1116p2`는 빛시계 사고실험으로 시간 팽창을 유도하는 3단계를 썼다. 같은 문장을 재사용한 카드가 없는지 빌드 검증에서 해시로 확인한다.
- 비시험범위 회차(`px1020p3kor`·`bz1023p3kor`)와 기록 귀속이 틀린 회차(`h20261021p1phys` = 환경 독서 에세이)도 그 사실을 카드 1에 명시해 시험 대비에 잘못 쓰지 않게 했다.
- 함정·꿀팁 문구의 ⚠️·💡는 데이터에 그대로 두고, 화면에서는 SVG 아이콘으로 바꿔 그렸다(헤드리스·일부 기기에서 이모지가 두부로 보이는 문제 회피).
- 모바일 하단바는 16개라 한 줄에 다 들어가지 않는다. 스크롤 바로 두되 앞쪽 7개를 자주 쓰는 탭으로 재배열했고, 현재 탭은 자동으로 가운데로 스크롤된다(`mobTabSync()`).
