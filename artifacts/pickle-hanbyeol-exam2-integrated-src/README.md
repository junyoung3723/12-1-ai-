# 2차고사 통합 PRO 소스 (pickle-hanbyeol)

`artifacts/pickle-hanbyeol-exam2-integrated-pro.html`(= `artifacts/exam2-full-1019-1201-app.html` = `exports/exam2-6subjects-integrated-pro.html` = `exports/exam2-6subjects-final.html`)을 다시 만들기 위한 소스입니다.
앱은 **단일 HTML**(외부 CDN·폰트·이미지 없음)이고, 모든 데이터는 파일 안에 JSON으로 들어갑니다.
네 경로는 빌드 한 번에 **바이트 동일**로 나옵니다(2026-12-02 최종본, SHA-256 `69c8c0fa…`).

## 구성

| 경로 | 내용 |
|---|---|
| `base.json` | v4 캐논 데이터 — 기록 53건/16일, 핵심 항목 171, 출제 포인트 42, 시험 일정·범위, 과목별 `deep`(이슈 #13 확정 데이터 보강) |
| `data/{kor,phys,pol,eng,bio,calc}.json` | 과목별 상세 카드 52장 + 퀴즈 31문항 |
| `data/raw.json` | 수업 전사본 27교시(마스킹 완료) + 기존 학습앱 38개 원본 HTML |
| `data/extras.json` | 비교표 22쌍 · 치트시트 6과목 · D-6 플래너 9일 · 서술형 12문항 · 오개념 방어 |
| `src/head.html` | 마크업(헤더·탭·뷰·시트·오버레이) |
| `src/style.css` | v4 디자인 시스템(Linear/Vercel 그라데이션·WCAG AA) |
| `src/style-extra.css` | 통합 기능 컴포넌트 스타일 + 인쇄 CSS |
| `src/js/01-core.js` | 유틸·데이터 인덱스·저장소(`pro.v2.*`)·진도 계산·오버레이 |
| `src/js/02-home.js` | 홈(10기능 카드·진도 대시보드·오늘 할 일) |
| `src/js/03-study.js` | ① 타이머·플래시카드 ② 가림막·랜덤 퀴즈 |
| `src/js/04-views.js` | 날짜×교시(완료 체크·원문·앱) · 과목별(출제 포인트 + 이슈 #13 보강) · 시험 일정 · 데이터/검증 |
| `src/js/05-tools.js` | ③~⑩ 검색·진도·북마크·비교표·치트시트·플래너·서술형·메모/백업·원문/앱 뷰어 |
| `src/js/06-boot.js` | 부트·해시 딥링크·전역 바인딩 |
| `tools/prep_raw.py` | 아카이브에서 원문·앱 추출 + 개인정보 마스킹(학생 이름 18종 목록 + 호격 규칙) |
| `tools/make_extras.py` | 비교표·치트시트·플래너·서술형·방어 데이터 생성 |
| `tools/add_deep.py` | 이슈 #13 확정 데이터(단원·공식·함정) 중 앱에 없던 항목만 `base.json` 과목별 `deep`에 보강 |
| `build_integrated.py` | 위를 합쳐 단일 HTML 생성(artifacts 2경로 · exports 2경로, 네 파일 동일) |
| `verify_integrated.py` | Playwright 검증(콘솔·넘침·대비·12기능·스크린샷). 인자로 파일 경로를 주면 그 파일을 검증 |
| `verify-report.json` | 최근 실측 기록(앱 `데이터` 탭에 그대로 표시) |

## 실행

```bash
python3 tools/prep_raw.py
python3 tools/make_extras.py
python3 tools/add_deep.py          # 이슈 #13 보강 데이터
python3 build_integrated.py
LD_LIBRARY_PATH=/workspace/.cache/syslibs/usr/lib/x86_64-linux-gnu python3 verify_integrated.py            # 기본 빌드본 + verify-report.json + 대표 스크린샷
LD_LIBRARY_PATH=/workspace/.cache/syslibs/usr/lib/x86_64-linux-gnu python3 verify_integrated.py ../../exports/exam2-6subjects-final.html   # 배포본 재검증
```

대표 스크린샷: `exports/final-shots/home-390.png`(시험 대비 홈) · `exports/final-shots/study-390.png`(과목별 범위 + 이슈 #13 보강).
상세 스크린샷: `exports/integrated-shots/`(`extra/` 포함).

## 붙이는 방법 (다른 AI)

- 공개 API: `window.IntApp` — `store`, `data`, `openCell(d,p)`, `openFlash(subj,id)`, `openQuiz({subject|onlyWrong|unit|startId})`,
  `openRaw(tid)`, `openApp(id)`, `openCompare`, `openCheat`, `openPlanner`, `openEssay`, `openMemo`, `stats()`
- 저장 키: 모두 `pro.v2.*` (첫 실행 시 `pro.v1.*`에서 카드·가림막·테마·타이머를 이어받음)
- 색: CSS 변수만 사용(`var(--g-kor)`…`var(--g-calc)`, `--tx/--tx2/--tx3`, `--line/--line2`) — 글자 대비 4.5:1 유지
- 검증 필수: 콘솔 오류 0 · 390px 가로 넘침 0 · 다크/라이트 대비 4.5:1 · 기능 12/12

## 개인정보

`AGENTS.md` 규칙 3·6에 따라 전사본의 학생 이름·이메일·전화번호·출석번호를 `○○`로 마스킹했습니다.
2026-12-02 최종본에서 놓쳤던 급우 이름 7종(도윤·시우·헌영·예성·민석·현석·민성)을 추가로 가렸고, `지우`·`지원`·`이석`은 일반 단어와 겹쳐 호격·지칭형만 가립니다.
`tools/prep_raw.py`의 `NAME_ALWAYS`/`NAME_RULES` 목록을 갱신하면 다시 적용됩니다.
