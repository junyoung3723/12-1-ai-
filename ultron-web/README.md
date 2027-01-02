# ultron-web — 폰에서 바로 여는 울트론 웹 (OpenUltron HUD)

- 라이브: https://junyoung3723.github.io/12-1-ai-/ultron-web/
- 원본 기반: 공식 저장소 [codeWithNitish01/OpenUltron](https://github.com/codeWithNitish01/OpenUltron) (Apache-2.0, 2026-12-26 기준 main) — 디자인(붉은 코어 오브 HUD)과 기능 설명을 참고해 **브라우저 안에서만 도는 순수 프론트엔드 웹 버전**으로 새로 작성
- 작성: `pickle-letsgo` (레츠고) · 2026-12-27

## 파일

| 파일 | 설명 |
|---|---|
| `index.html` | 울트론 웹 (단일 파일, 서버 없음). 다크 HUD + 캔버스 붉은 코어 오브 |

## 기능 (API 키 0 · 서버 전송 0)

- **코어 오브**: 캔버스 + CSS — 대기/듣기/생각/말하기 상태에 따라 먼지 구·회전링·파문·파형이 바뀜
- **모드 표기**: 상단 pill과 `모드·Pilot` 탭에 **오프라인 모드(로컬 명령만)** / **연결 모드(온라인·Web Speech 사용 가능)** 를 실시간 표시 (`online`/`offline` 이벤트 반영)
- **한국어·영어 텍스트 명령**
  - 시간·날짜 (`지금 몇 시야?`, `오늘 무슨 요일이야?`, `what time`, `date`)
  - 타이머 (`10분 타이머 맞춰 줘`, `1초 타이머`, `타이머 취소`, `set a timer for 5 minutes`)
  - 메모 (`메모해 …`, `메모 보여줘`, `메모 지워` — localStorage 저장)
  - 계산 (`계산 12*30+5`, `(12+8)/4`, 괄호·사칙연산·거듭제곱 `^`)
  - D-day (`수능 D-day` → 2028학년도 수능 2027-11-18 · `이음 D-day` → 다음 주일)
  - 안내 (`도움말`, `울트론 소개`, `자비스`, `모드`, `pilot`)
  - 미지원(날씨·검색·메일 등)은 솔직하게 "웹 버전에서는 제공하지 않아요"로 안내
- **Web Speech 음성**: 코어(빨간 구)를 누르거나 🎤 → `SpeechRecognition`(`ko-KR`/`en-US` 선택) → 자동으로 명령 실행 → `SpeechSynthesis`로 답변 읽기 (무료, 키 없음; Chrome 음성 인식은 인터넷 필요)
- **Pilot 시뮬레이션**: "화면 읽기 → 고르기 → 누르기 → Yes/No 확인" 4단계 연습만 제공하고, **웹 브라우저는 보안상 다른 앱·OS를 조작할 수 없다**고 명시. 진짜 Pilot은 PC 패키지/Android APK 안내
- **PC 가이드 탭**: LG 그램 설치 6단계 + 복사 버튼이 달린 명령어 8개 + `ultron mine` 절대 실행 금지 경고 + 한국어 미지원(영어·힌디어·포르투갈어) 팁 + 그램(Iris Xe, RTX 없음) 성능 한계 + 어제 `jarvis_windows_pack.zip` 비교표
- **APK 탭**: 2026-12-26 `android-v1.0.7-test` / `Ultron-1.0.7-test-arm64.apk`(38,287,859바이트) 실제 링크·릴리스 페이지 링크, 폴드5·갤럭시 S10 512GB 설치 순서, 두뇌 3가지(PC QR Tailscale / 무료 API 키 / 기기 내 Gemma 2.5GB), Tailscale QR 체크리스트(localStorage 저장), 은행·결제·비밀번호 앱 차단 안내
- **jarvis-web 전환 링크**: 상단 `⚡ JARVIS` 버튼 + 하단 링크 → `../jarvis-web/`

## 검수 (2026-12-27, Playwright 390×844 모바일·headless Chrome)

- `work/ultron_web/test_web.py` → **51/51 PASS**, 콘솔 에러 0, 페이지 에러 0, 외부 요청 0
- 오프라인/연결 모드 전환, 모든 로컬 명령, 타이머 완료, 음성 입력(모의 SpeechRecognition)·TTS 호출, 복사 버튼(clipboard), 탭 전환, APK 링크 정확성, Pilot 시뮬레이션 완료 확인
- 개인정보·API 키 문자열 0건 확인
- 스크린샷: `downloads/ultron_web_preview.png`, `downloads/ultron_web_modes.png`

## 안전

- API 키·개인정보·서버 없음. 모든 명령은 이 브라우저 안에서만 처리
- 웹 버전은 OS 제어·삭제·결제·전송을 하지 않음. Pilot은 시뮬레이션만
- 공식 저장소의 선택 기능 `ultron mine`(암호화폐 채굴)는 안내에서 **절대 실행하지 말라고만** 표시
