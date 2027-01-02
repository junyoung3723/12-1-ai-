# 🤖 자비스 1~4일차 풀 패키지 — 윈도우 11 설치 가이드

LG 그램(윈도우 11)에서 **"Hey, Jarvis"** 하고 부르면 대답하고, 한국어로 말하면 받아 적어 뇌(클로드·코덱스·OpenAI 호환·오프라인)에 물어보고, 목소리로 답하고, 정해 둔 안전한 일(볼륨·타이머·앱 열기·집중 모드·음악)만 대신 해 주는 프로그램입니다.

손안대 자료실 「자비스 만들기」 1~4일차를 **한 폴더에서 바로 돌아가게** 합친 패키지예요.

| 일차 | 무엇을 | 이 패키지에서 |
|---|---|---|
| 1일차 | 호출 | `wake.py` — openWakeWord `hey_jarvis` 감지 → `yes_sir.wav` 재생(없으면 기본 영어 음성 "Yes, sir.") |
| 2일차 | 뇌 | `stt.py` + `brain.py` — faster-whisper 한국어 받아쓰기 → `offline` / `claude` / `codex` / `openai_compat` |
| 3일차 | 목소리 | `tts.py` — edge-tts(무료 기본) → pyttsx3(완전 오프라인) → 선택 ElevenLabs |
| 4일차 | PC 조작 | `actions.py` — 응답 끝 `@@ {"do": ...}` → 화이트리스트 작업만 실행 (시험 모드 기본 안내) |

---

## ✅ 초간단 5단계

1. **압축 풀기** — `jarvis_windows_pack.zip`을 풀어 `C:\Jarvis` 같은 **영문·짧은 경로**에 둡니다. (바탕화면·다운로드 폴더도 괜찮아요. 한글 경로가 길면 가끔 문제가 생겨요.)
2. **Python 3 설치 확인** — `run.bat`을 더블클릭했을 때 Python이 없다고 하면 [python.org/downloads/windows](https://www.python.org/downloads/windows/) 에서 **Python 3.11 또는 3.12**를 받아 설치합니다. 설치 첫 화면의 **"Add python.exe to PATH"** 를 꼭 체크하세요.
3. **`run.bat` 더블클릭 → 처음 한 번 설치를 기다리기** — `.venv` 가상환경을 만들고 필요한 패키지를 자동으로 받습니다(5~10분, 인터넷 필요). 처음에는 받아쓰기 모델(약 460MB)도 자동으로 내려받아서 조금 더 걸려요.
4. **메뉴에서 `[1] 시험 모드로 켜기` 선택** — 실제로는 아무것도 하지 않고 "무엇을 할지"만 보여 줍니다. `'Hey, Jarvis'` 라고 **영어처럼 또박또박** 부르고, `"Yes, sir"` 가 들리면 `"10분 타이머 맞춰 줘"` 처럼 말해 보세요.
5. **이제 `[2] 진짜로 켜기`** — 시험 모드에서 할 일이 맞게 나오면 진짜로 켜면 됩니다. 뇌를 바꾸고 싶으면 `config.json` 의 `"provider"` 를 고치세요(아래 「뇌 고르기」).

> 💡 마이크가 없거나 소리가 안 들릴 때는 `run.bat --text "10분 타이머 맞춰 줘"` (한 번만 글자로 실행), `run.bat --repl --dry-run` (키보드로 계속 시험) 으로도 확인할 수 있어요.

---

## 🧠 뇌 고르기 (`config.json`)

`config.json` 을 메모장으로 열고 `"brain"` 안의 `"provider"` 한 줄만 바꾸면 됩니다.

| provider | 준비물 | 특징 |
|---|---|---|
| `offline` (기본) | 없음 | 키·구독 없이 **시간·날짜 안내, 타이머, 볼륨, 앱·사이트 열기, 집중 모드, 음악** 즉시 동작 |
| `claude` | 클로드 CLI 설치 + `claude` 로그인 | `claude -p` 로 대화. 유료 요금제 필요 |
| `codex` | 챗GPT/코덱스 CLI 설치 + `codex` 로그인 | `codex exec` 로 대화. 챗GPT 유료 요금제 포함(API 키는 별도 과금) |
| `openai_compat` | `.env` 에 키 입력 | OpenAI 호환 Chat Completions API. **Base URL·모델·키는 `.env` 에서만** 읽습니다 |

**뇌 CLI 설치 예시(파워셸 또는 명령 프롬프트):**

```bat
:: 클로드 CLI (한 번만)
npm install -g @anthropic-ai/claude-code
claude auth login

:: 코덱스 CLI (한 번만) — Node.js 가 먼저 있어야 합니다
npm install -g @openai/codex
codex login
```

**`openai_compat` 로 연결할 때** — `.env` 파일(첫 실행 때 자동 생성)에 적습니다.

```dotenv
OPENAI_COMPAT_API_KEY=여기에_본인_키
OPENAI_COMPAT_BASE_URL=여기에_서비스가_안내한_주소
OPENAI_COMPAT_MODEL=여기에_모델_이름
```

- OpenAI 를 쓸 때는 `OPENAI_COMPAT_BASE_URL`·`OPENAI_COMPAT_MODEL` 을 비워 두면 `config.json` 기본값(`https://api.openai.com/v1`, `gpt-4o-mini`)을 씁니다.
- 베이즈 같은 다른 호환 서비스는 그 서비스가 안내한 **Base URL**(보통 `.../v1`), **모델 이름**, **API 키**를 넣으면 돼요.
- 키는 **`.env` 파일에만** 넣고, GitHub·채팅·스크린샷에 올리지 마세요. 이 패키지에는 키가 하나도 들어 있지 않습니다.

---

## 🔊 목소리 고르기 (`config.json` > `"tts"`)

| engine | 설명 |
|---|---|
| `auto` (기본) | `.env` 에 `ELEVENLABS_API_KEY` 가 있으면 ElevenLabs → 없으면 edge-tts(무료) → 실패하면 pyttsx3(오프라인) |
| `edge` | **edge-tts 무료**. 인터넷 필요. `edge_voice` 로 목소리 변경 (`ko-KR-InJoonNeural` 남성, `ko-KR-SunHiNeural` 여성) |
| `elevenlabs` | 내 ElevenLabs 키로 원하는 목소리. 쓰는 만큼 요금. `.env` 에 `ELEVENLABS_VOICE_ID` 도 넣으세요 |
| `pyttsx3` | 윈도우 기본 음성. **인터넷 없이 완전 오프라인**, 목소리는 조금 투박 |

- 말이 너무 빠르거나 느리면 `edge_rate` 를 `"+10%"` / `"-10%"` 처럼 바꿔 보세요.
- `yes_sir.wav` 파일을 이 폴더에 넣으면 호출 응답이 그 목소리로 나옵니다. 없으면 기본 영어 음성으로 "Yes, sir." 라고 말해요.

---

## 🎙️ 호출이 안 될 때 — 민감도 조정

한국어 억양의 "헤이 자비스" 는 openWakeWord 가 잘 못 알아듣습니다. **영어처럼 "Hey, Jarvis" 를 또박또박** 불러 보세요.

그래도 반응이 약하면 민감도를 낮춥니다(숫자가 작을수록 더 예민하게 듣습니다):

```bat
run.bat --threshold 0.3
```

계속 쓰려면 `config.json` 의 `"wake_threshold"` 값을 `0.3` 으로 바꿔 두면 됩니다. (값을 너무 낮추면 주변 소리에도 반응할 수 있어요.)

- 호출어 없이 쓰고 싶으면 `run.bat --no-wake` → Enter 를 누르고 말하면 됩니다.
- 마이크가 여러 개면 `run.bat --list-mics` 로 목록을 보고, 윈도우 설정 → 시스템 → 소리 → 입력에서 사용할 마이크를 기본 장치로 고르세요.

---

## 🛠️ 문제 해결

| 증상 | 해결 |
|---|---|
| `Python 3 을 찾지 못했어요` | python.org 에서 Python 3.11/3.12 설치, **"Add python.exe to PATH"** 체크 후 새 창에서 `run.bat` |
| 패키지 설치가 멈추거나 실패 | 인터넷을 확인하고 `run.bat` 다시 실행. 계속 실패하면 `.venv` 폴더를 지우고 다시 실행 |
| `openWakeWord` 모델을 못 받음 | 첫 실행 때 인터넷이 필요합니다. 잠시 뒤 다시 실행. 안 되면 `run.bat --no-wake` |
| 마이크가 안 잡힘 | 윈도우 설정 → 개인정보 보호 및 보안 → 마이크 → "데스크톱 앱이 마이크에 액세스하도록 허용" 켜기 |
| 받아쓰기가 엉뚱함 | `config.json` > `"stt": {"model": "small"}` 을 `"medium"` 으로 바꾸면 더 정확하지만 느려요 |
| 대답이 길어요 | 뇌에게 짧게 말하라고 적혀 있지만, 더 짧게 원하면 `brain.py` 의 `SYSTEM_PROMPT` 의 `"두세 문장 이내"` 를 `"한 문장"` 으로 |
| "목소리 모델을 못 불러왔어요" | 인터넷 확인 후 다시 실행. edge-tts 가 계속 실패하면 `run.bat --tts pyttsx3` (오프라인) |
| 대답이 늦어요 | 첫 문장은 받아쓰기·뇌 응답 때문에 10초 안팎 걸려요(정상). 그다음부터 빨라집니다 |
| `config.json` 을 잘못 고쳐서 안 켜짐 | `config.example.json` 을 복사해 `config.json` 을 덮어쓰면 처음 상태로 돌아옵니다 |

점검이 필요하면:

```bat
run.bat --check
```

→ Python 버전, 패키지 설치 여부, `.env` 키 설정 여부(값은 표시 안 함), 마이크 목록, claude/codex 명령 유무를 보여 줍니다.

---

## 🛡️ 안전 규칙 (코드 레벨 차단)

- 뇌가 대답 끝에 `@@ {"do": ...}` 한 줄을 붙이면, 프로그램은 **허용 목록에 있는 것만** 실행합니다.
  - 허용: `volume`(볼륨), `timer`(타이머), `open`(config.json 의 `apps` 목록만), `focus`(집중 모드), `music`(음악), `say`(말로 읽기)
- **삭제·송금·결제·구매·메일/메시지 전송·셸 명령 실행·종료/재부팅**은 뇌가 시켜도 `actions.py` 가 거부합니다(`BLOCKED_WORDS`).
- 목록에 없는 앱/사이트·파일 경로는 열지 않습니다. `apps` 에 없는 것은 `config.json` 에 직접 추가해야 열립니다.
- **`--dry-run`(시험 모드)** 에서는 실제로 아무 일도 하지 않고 "무엇을 할지"만 터미널에 보여 줍니다.
- 열 수 있는 앱·사이트를 늘리려면 `config.json` 의 `"apps"` 에 항목을 추가하세요:

```json
"notion": { "type": "url", "target": "https://www.notion.so/", "label": "노션" }
```

- 타이머는 켜 둔 동안 백그라운드 스레드로 알림을 울립니다(최대 24시간).
- 집중 모드는 기존 볼륨을 기억했다가 끌 때 되돌리고, 재생/일시정지 키로 음악을 멈춥니다. `focus.music_url` 을 비우면 음악 없이 볼륨만 낮춥니다.

---

## 📁 파일 구성

```
jarvis_windows_pack/
├─ run.bat                ← 더블클릭해서 실행 (Python 확인·.venv·설치·메뉴)
├─ jarvis.py              ← 메인 실행 파일 (모드·파이프라인·환경 점검)
├─ wake.py                ← 1일차 openWakeWord 호출어 감지
├─ stt.py                 ← 2일차 마이크 녹음 + faster-whisper 받아쓰기
├─ brain.py               ← 2일차 뇌 (offline / claude / codex / openai_compat)
├─ tts.py                 ← 3일차 목소리 (edge-tts / pyttsx3 / ElevenLabs + Yes, sir)
├─ actions.py             ← 4일차 화이트리스트 실행기 + 차단 목록
├─ platform_win.py        ← 윈도우 볼륨(pycaw)·앱/URL 열기·미디어 키·알림음
├─ config.example.json    ← 설정 예시 (첫 실행 때 config.json 으로 복사)
├─ .env.example           ← 비밀 키 칸 (비어 있음, 첫 실행 때 .env 로 복사)
├─ requirements.txt       ← 필요한 파이썬 패키지
├─ tests/test_actions.py  ← 안전 차단·화이트리스트 단위 테스트
└─ README_설치가이드.md   ← 이 파일
```

---

## 📱 보너스 — 자비스로 핸드폰 움직이기 (손안대 자료실 「자비스로 핸드폰을 움직일 때 쓴 앱」)

폰으로 자비스 같은 AI에게 핸드폰을 조종하게 하는 방법이에요. 폰에 앱 하나, 폰과 PC를 이어 주는 앱 하나를 쓰면 됩니다.

- **DroidPod** — 폰 안에서 명령을 받아 실행하게 해 주는 앱 *(무료 오픈소스, 구글 플레이)* → <https://github.com/HyunSeob/droidpod>
- **Tailscale** — 집 PC와 폰을 같은 사설망으로 이어 주는 앱 *(무료 요금제 있음)* → <https://tailscale.com/download>
- 만든 분 소개 영상 — 유튜브 「허드 AI」 → <https://www.youtube.com/watch?v=57wGPSrlNj0>

> ⚠️ DroidPod 은 폰에서 **AI가 시키는 대로 눌리고 입력되는** 구조라 권한이 셉니다. 본인 폰·본인 계정에서만, 휴대폰 잠금화면·결제 앱·은행 앱 권한은 주지 말고 써 주세요. 설정법은 DroidPod 저장소의 안내를 그대로 따라가세요.

---

## 📚 원문 출처 (손안대 자료실)

- 1일차: <https://sonandae.vercel.app/lib/jarvisday1>
- 2일차: <https://sonandae.vercel.app/lib/jarvisday2>
- 3일차: <https://sonandae.vercel.app/lib/jarvisday3>
- 4일차: <https://sonandae.vercel.app/lib/jarvisday4>
- 보너스(핸드폰): <https://sonandae.vercel.app/lib/jarvisphone>

5일차(메일·일정 챙기기)는 다음 편 예고만 있어서 이 패키지에는 들어 있지 않습니다.
