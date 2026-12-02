# 2차고사 v6 소스 (pickle-letsgo)

`artifacts/exam2-full-1019-1201-app.html`(= `exports/exam2-6subjects-v6.html`, 배포본)을 만드는 소스입니다.
앱은 **단일 HTML**이고 외부 CDN·폰트·이미지를 쓰지 않습니다. 데이터는 전부 파일 안 `const`로 들어갑니다.

## v6에서 바뀐 것

| 영역 | 내용 |
|---|---|
| 디자인 시스템 | 밤티(과한 네온·투박한 다크 박스) 제거. 에디토리얼/SaaS형 절제된 메시 그라데이션, 넉넉한 여백, 라이트 + 소프트 다크 |
| 강의 뷰 | 6과목 커리큘럼(단원 > 강의) → **모든 강의 클릭** → 플레이어(핵심 요약·출제 포인트·학습앱·퀴즈·전사본 원문·원본 링크 6탭) |
| 아카이브 | 10/19~12/01 **날짜 블록 블로그 피드** → 날짜/교시 글 클릭 시 아티클형 읽기 뷰 |
| 원본 연동 | 퍼플렉시티(`www.perplexity.ai/session/…`)·베이즈(`app.baze.co/dashboard/project/…`) 원본 링크 + 전사본 본문을 강의·날짜 글에 연결. 링크 없는 회차는 '원문만' 표기 |
| 도구 | 타이머·플래시카드·랜덤 퀴즈·비교표·치트시트·서술형·플래너·검색·오개념·진도 10종 새 디자인 |
| 원칙 | 응시 6과목만(지구과학·법과사회 제외), 공식 2차고사 범위 유지, 전사 원문 무손실 |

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
