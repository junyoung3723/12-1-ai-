# 다섯 개발·에이전트 도구 분석

다섯 도구는 경쟁 제품이라기보다 AI 개발의 서로 다른 부분을 다룹니다. 아래 기능 설명은 각 프로젝트의 공식 문서를 바탕으로 하며, 독립적인 성능 검증은 아닙니다. 설치·실행·호환성 테스트는 수행하지 않았습니다.

## 빠른 비교: 무엇을 바꾸는 도구인가

| 도구 | 주된 대상 | 사용자가 얻으려는 것 | 핵심 구분 |
|---|---|---|---|
| [Superpowers](https://github.com/obra/superpowers) | 코딩 에이전트의 작업 과정 | 요구사항·설계·계획·테스트·리뷰 절차 | 코드를 직접 생성하는 제품이라기보다 에이전트 작업 방식을 보강하는 스킬 프레임워크 |
| [CLI-Anything](https://github.com/HKUDS/CLI-Anything) | 데스크톱 소프트웨어·코드베이스 | 에이전트가 실제 백엔드 기능을 명령으로 호출하는 CLI 하네스 | 작업 절차가 아니라 소프트웨어 기능에 접근하는 인터페이스를 생성·탐색 |
| [MiniMind](https://github.com/jingyaogong/minimind) | 작은 언어모델 학습 코드 | 모델 구조와 학습을 직접 실습하는 기반 | 에이전트 플러그인·웹 수집기가 아니라 교육·연구용 PyTorch 모델 프로젝트 |
| [Cursor Plugins](https://github.com/cursor/plugins) | Cursor 편집기와 에이전트 | 규칙·스킬·MCP 연결 등 확장 | 특정 Cursor 환경에 붙이는 확장 모음·마켓플레이스 |
| [Firecrawl](https://github.com/firecrawl/firecrawl) | 공개 웹페이지와 웹 수집 파이프라인 | 페이지 내용·검색 결과를 Markdown·구조화 데이터로 수집 | 코딩 워크플로가 아니라 웹 데이터 수집 서비스/도구 |

따라서 이 다섯 항목은 한 가지 과제의 순위표처럼 비교하기 어렵습니다. Superpowers는 **어떻게 개발할지**, CLI-Anything은 **에이전트가 프로그램을 어떻게 조작할지**, MiniMind는 **모델을 어떻게 만들고 배울지**, Cursor Plugins는 **Cursor에 무엇을 추가할지**, Firecrawl은 **웹 정보를 어떻게 가져올지**를 각각 다룹니다.

---

## 1. Superpowers — 코딩 에이전트의 작업 절차

### 무엇이며 언제 쓸까

[프로젝트 README](https://github.com/obra/superpowers)는 Superpowers를 여러 코딩 에이전트에 결합하는 오픈소스 개발 방법론·스킬 프레임워크로 설명합니다. 단순 코드 생성기라기보다 에이전트가 관련 스킬을 확인하고, 요구사항을 정리한 뒤 설계·계획·구현·검증을 따르도록 안내하는 구성이 핵심입니다. README는 Claude Code, Codex, Cursor, Gemini CLI 등 여러 에이전트의 설치 경로를 안내하지만, 모든 환경에서 같은 동작이나 결과를 보장하지는 않습니다.

요구가 모호하거나 여러 단계의 구현·디버깅·리뷰가 있는 작업에 특히 적합합니다. 반면 한 줄 수정처럼 작은 작업은 절차가 과할 수 있고, 자동 스킬 호출을 기대한다면 해당 에이전트에 맞는 별도 설치·설정이 필요합니다.

### 구체적인 사용 흐름

README가 안내하는 기본 과정은 다음과 같습니다.

1. **Brainstorming**으로 목표·요구사항을 묻고 설계를 확인받습니다. 관련 안내는 [brainstorming 스킬](https://github.com/obra/superpowers/blob/main/skills/brainstorming/SKILL.md)을 참고합니다.
2. 승인된 설계 뒤 **git worktree**를 사용해 격리된 작업공간과 브랜치를 마련합니다.
3. **Writing-plans**로 파일 경로, 작업, 검증 방법을 담은 작은 단계 계획을 만듭니다.
4. 작업별 새 하위 에이전트와 리뷰를 활용하는 **subagent-driven-development** 또는 현재 세션에서 실행하는 **executing-plans**를 고릅니다.
5. **Test-driven-development**의 RED-GREEN-REFACTOR를 적용합니다. 관련 설명은 [TDD 스킬](https://github.com/obra/superpowers/blob/main/skills/test-driven-development/SKILL.md)에 있습니다.
6. 단계 사이 코드 리뷰를 진행하고, 테스트를 검증한 뒤 병합·PR·유지·폐기 중 다음 조치를 선택합니다.

설치 명령은 에이전트별로 다릅니다. README의 예로 Claude Code에서 `/plugin install superpowers@claude-plugins-official`을 제시하지만, 이는 설명된 예시일 뿐 이번 조사에서 설치하거나 동작을 확인한 것은 아닙니다. 지원 에이전트의 하위 에이전트 병렬 실행 등은 해당 에이전트 기능과 설정에 좌우될 수 있습니다.

### 제한과 책임 있는 확인

저장소 README는 여러 환경에서 각각 따로 설치하도록 안내하므로, 사용 중인 도구에 맞는 설치 절을 먼저 확인해야 합니다. 이 워크플로가 프로젝트 설명상 필수 절차라는 점을 실제 도구가 항상 강제한다고 오해하지 말아야 합니다. 비용도 저장소가 코딩 에이전트·모델 요금을 보장하거나 포함하는 것은 아닙니다. 별도 상업 지원·도구·관리형 지출 문의가 언급되더라도 실행 비용은 사용하는 서비스에 따라 따로 발생할 수 있습니다.

README는 선택형 원격 로고 요청에 Superpowers 버전이 포함되며 프로젝트·프롬프트·에이전트 상세는 포함하지 않는다고 설명하고, `SUPERPOWERS_DISABLE_TELEMETRY`로 비활성화할 수 있다고 안내합니다. 이는 저자의 설명이며 전체 코드에 대한 보안 감사가 아닙니다. 저장소는 [MIT License](https://github.com/obra/superpowers/blob/main/LICENSE)로 표시되어 있으나, 실제 사용·재배포 전 원문 조건을 확인해야 합니다.

---

## 2. CLI-Anything — 실제 프로그램 기능을 CLI로 연결

### 무엇이며 언제 쓸까

[CLI-Anything README](https://github.com/HKUDS/CLI-Anything#readme)는 전문 데스크톱 소프트웨어와 기타 코드베이스를 AI 에이전트가 다루기 쉬운 명령줄 인터페이스로 연결·생성하는 프로젝트로 소개합니다. 두 진입점은 CLI-Hub에서 이미 만들어진 CLI를 찾아 설치하는 것과, 에이전트 플러그인·스킬의 생성 파이프라인을 이용해 새 하네스를 만드는 것입니다. README가 앱별 `agent-harness/`를 열거하더라도 모든 앱·기능의 완전한 호환성을 뜻하지는 않습니다.

GUI 픽셀 클릭보다 반복 가능하고 구조화된 호출이 필요한 경우에 유용할 수 있습니다. 예를 들어 문서·이미지·영상·3D 작업에서 내용을 흉내 내어 재구현하기보다 LibreOffice, GIMP, Blender 같은 실제 백엔드에 명령을 전달하는 것이 목표입니다. 전제는 대상 앱과 환경이 갖춰져 있고, 하네스가 원하는 기능을 실제로 노출하며, 에이전트에 명령 실행 권한이 있다는 점입니다.

### 생성·호출의 구체적 단계

README에 제시된 생성 과정은 (1) 대상 소스 분석 및 GUI 동작/API 매핑, (2) 명령 그룹·상태 모델·출력 형식 설계, (3) Click 기반 CLI 구현(REPL, JSON, undo/redo 등), (4) 테스트 계획, (5) 테스트 작성, (6) 문서화, (7) 패키지 구성·PATH 설치입니다. README의 원칙은 생성 명령이 모조 구현이 아니라 실제 대상 앱·백엔드를 호출하는 것입니다. 생성된 하네스의 사용 예는 다음과 같습니다.

```bash
pip install -e .
cli-anything-<software> --help
cli-anything-<software> --json <command>
```

이는 생성된 하네스의 사용 예이며, 여기서 설치·실행한 결과가 아닙니다. CLI-Hub 설치 방법으로 README는 `pip install cli-anything-hub`를 안내합니다. 구체적 생성 절차는 [하네스 안내](https://github.com/HKUDS/CLI-Anything/blob/main/cli-anything-plugin/HARNESS.md)를 확인합니다.

### 제한·보안·라이선스

README는 생성에 Python 3.10 이상, 대상 소스(로컬 또는 온라인), 지원되는 AI 코딩 에이전트가 필요하고 대상 앱이 로컬 설치를 요구할 수 있다고 설명합니다. 고성능 모델이 더 나은 하네스를 만든다는 것은 프로젝트의 주장입니다. 약한 모델이나 소스 코드가 없는 바이너리 대상에서는 품질·커버리지가 떨어질 수 있어 반복 개선이 필요할 수 있습니다.

특히 [SECURITY.md](https://github.com/HKUDS/CLI-Anything/blob/main/SECURITY.md)는 프롬프트 인젝션 등 신뢰할 수 없는 입력으로 에이전트가 백엔드 명령을 구성할 위험을 명시합니다. 생성 CLI를 무검토로 실행하지 마세요. 명령 인수, 파일 경로, 하위 프로세스가 가진 권한을 검토하고 최소 권한·테스트 자료로 확인해야 합니다. 특정 하네스 보안 문서의 완화 예가 모든 생성물에 자동 적용되는 것은 아닙니다.

저장소는 [Apache-2.0](https://github.com/HKUDS/CLI-Anything/blob/main/LICENSE)으로 표시됩니다. 대상 앱·의존성별 라이선스는 별도 확인 대상이며, 저장소 자료만으로 모델/API 요금, 앱 비용, 운영비가 없다고 단정할 수 없습니다.

---

## 3. MiniMind — 소형 언어모델 학습을 배우는 프로젝트

### 무엇이며 언제 쓸까

[MiniMind README](https://github.com/jingyaogong/minimind/blob/master/README.md)는 개인 GPU에서도 작은 언어모델을 처음부터 학습해 구조와 과정을 실습하도록 만든 오픈소스 코드·교육 프로젝트라고 설명합니다. README가 현재 메인 계열로 소개하는 규모는 Dense 약 64M 및 MoE 약 198M(A64M)이며, 모델 구조·토크나이저·데이터·사전학습·SFT뿐 아니라 LoRA/DPO/RLAIF, 도구 호출, 에이전트 학습 예제를 포함한다고 합니다. 이는 제작자 설명이지 성능·학습 시간에 대한 독립 보증이 아닙니다.

모델을 호출하는 대신 PyTorch 구현을 읽고 학습 파이프라인을 재현·수정하며 LLM 구성요소를 배우려는 학습자·연구자에게 적합합니다. 범용 고정밀 지식 모델이나 대형 모델의 대체재로 보기보다 실습·프로토타이핑에 맞습니다.

### 구체적인 실행·학습 흐름

README의 기본 경로는 저장소 복제와 의존성 설치, ModelScope 데이터셋을 내려받아 `dataset`에 배치, `trainer/train_pretrain.py`로 사전학습, `trainer/train_full_sft.py`로 지시 미세조정, `eval_llm.py`로 평가·추론하는 순서입니다. README가 제시한 시작 예시는 다음과 같습니다.

```bash
git clone --depth 1 https://github.com/jingyaogong/minimind
cd minimind
pip install -r requirements.txt
```

이후 문서에 지정된 데이터와 호환되는 PyTorch 실행 환경이 추가로 필요합니다. README는 단일 GPU 및 DDP·DeepSpeed 등을 포함한 멀티 GPU를 설명하며, 참조 환경은 Ubuntu 20.04, Python 3.10.16, CUDA 12.2, NVIDIA RTX 3090입니다. 이는 예시 환경이지 필수 최소 사양은 아닙니다. 데이터 출처는 [ModelScope 데이터셋](https://www.modelscope.cn/datasets/gongjy/minimind_dataset/files), 관련 모델 파일은 [ModelScope 모델](https://www.modelscope.cn/models/gongjy/minimind-3-pytorch/files) 및 [Hugging Face 컬렉션](https://huggingface.co/collections/jingyaogong/minimind-66caf8d999f5c7fa64f399e5)에서 확인할 수 있습니다.

### 제한·비용·라이선스

README의 빠른 시작은 CUDA 가능 여부를 확인하도록 안내하고 CPU/MPS도 선택할 수 있지만 속도·호환성 차이가 매우 크다고 경고합니다. GPU 종류·메모리와 선택한 데이터에 따라 시간과 비용이 달라집니다. 초소형 모델은 지식 정확성·실사용 성능이 제한될 수 있으므로 중요한 사실 판단에 그대로 의존하지 말고 평가해야 합니다.

영상 캡션의 “MiniMind 64M” 및 “RTX 3090 단일 카드에서 SFT 1 epoch 2시간·3위안”은 제작자 주장으로 날짜가 붙은 정보이며 독립 검증 수치가 아닙니다. 제공된 프로젝트 설명은 2시간·3위안 표현을 RTX 3090의 SFT 1 epoch와 해당 GPU 대여 비용으로 한정하며, 전체 학습 파이프라인 비용이나 시간을 보증하지 않습니다.

저장소는 [Apache License 2.0](https://github.com/jingyaogong/minimind/blob/master/LICENSE)으로 표시됩니다. 재배포 조건을 원문에서 확인하고, 데이터셋·외부 의존성·다운로드한 가중치의 권리는 각각 별도 점검해야 합니다. 코드 라이선스가 포함 자산의 권리까지 자동으로 해결하지 않습니다.

---

## 4. Cursor Plugins — Cursor에 규칙·도구 연결 추가

### 무엇이며 언제 쓸까

[Cursor Plugins 저장소](https://github.com/cursor/plugins)와 [공식 플러그인 문서](https://cursor.com/docs/plugins)는 개발 도구·프레임워크·SaaS 연동을 Cursor에 추가하는 Git 저장소 기반 마켓플레이스로 설명합니다. 플러그인은 독립 디렉터리의 `.cursor-plugin/plugin.json` 매니페스트를 사용하며 필요에 따라 `skills/`, `rules/`, `mcp.json` 등을 포함할 수 있습니다. 스킬은 에이전트의 작업 지침, MCP 구성은 외부 도구·서비스 연결을 제공할 수 있습니다.

Cursor 에이전트에 반복 가능한 작업 지침·규칙이나 외부 서비스 연결을 더하고 싶을 때 적합합니다. README는 GitHub 플러그인을 저장소·이슈·PR·Actions 관리용으로, Playwright 플러그인을 브라우저 조작·스크린샷·테스트용으로 소개하지만, 이는 마켓플레이스 설명이지 개별 환경에서 검증한 결과나 품질 보증이 아닙니다.

### 구체적인 사용 흐름

공식 문서의 기본 흐름은 Cursor의 Customize에서 플러그인을 찾고 **Install**을 선택한 뒤 프로젝트 또는 사용자 범위를 고르는 것입니다. Cursor 플러그인 스키마와 구성 요소는 [공식 문서](https://cursor.com/docs/plugins)에서 확인하고, 이용 가능한 항목은 [마켓플레이스](https://cursor.com/marketplace)에서 확인합니다. 이 분석에서는 설치·계정 연결·실행을 하지 않았습니다.

### 제한·보안·비용

Cursor는 공식 [마켓플레이스 보안 안내](https://cursor.com/help/security-and-privacy/marketplace-security.md)에서 마켓플레이스 등록 전 플러그인을 수동 검토한다고 밝힙니다. 사전 검토는 무위험 보증이 아닙니다. 외부 서비스 연동은 실제 매니페스트와 플러그인 문서에서 권한·데이터 접근 범위를 확인하고 최소 권한을 부여해야 합니다. 연결 서비스에 로그인이나 토큰이 필요할 수 있으며 서비스 비용과 Cursor 요금은 각각 확인해야 합니다. 제공된 자료는 모든 플러그인의 무료 이용이나 API·서비스 비용 부재를 보장하지 않습니다.

저장소 README의 License 항목은 [MIT](https://github.com/cursor/plugins)로 표시하지만, 개별 플러그인·포함 파일·제3자 의존성의 라이선스는 대상별로 확인해야 합니다. 설치에는 Cursor 앱 및 마켓플레이스 접근이 필요하고, 일부 조직용 팀 마켓플레이스 기능은 공식 문서상 Teams 또는 Enterprise 요금제에 한정됩니다. 현재 설치 여부·호환성·개별 플러그인의 작동은 확인하지 않았습니다.

---

## 5. Firecrawl — 웹페이지 수집·변환

### 무엇이며 언제 쓸까

[Firecrawl README](https://github.com/firecrawl/firecrawl/blob/main/README.md)는 웹페이지를 에이전트가 활용하기 쉬운 Markdown·구조화 데이터·스크린샷 등으로 수집하고, 검색·크롤링·페이지 상호작용 기능을 제공한다고 설명합니다. 공식 문서는 Local, Cloud, self-hosting 경로를 구분합니다. “에이전트를 더 똑똑하게” 같은 제품 문구는 제공자 설명이지 독립 검증된 성능 보증이 아닙니다.

단일 URL 수집은 `scrape`, 사이트 여러 페이지 수집은 `crawl`, 사이트 URL 목록은 `map`, 키워드 웹 검색은 `search`에 해당합니다. Local은 한 컴퓨터에서 로컬 수집을 원할 때, Cloud는 운영 부담을 줄이고 규모·추가 기능을 원할 때, self-host는 인프라·데이터 통제와 자체 운영 역량이 중요할 때 검토할 수 있습니다. 실제 적합성은 필요한 페이지와 기능이 해당 실행 경로에서 작동하는지에 달려 있습니다.

### 구체적인 호출 방식

Cloud API 예시는 `POST https://api.firecrawl.dev/v2/scrape`에 Bearer API 키와 URL을 JSON으로 보내는 형태입니다. 호출 시 비밀 키는 코드·로그·공유 문서에 노출하지 않도록 안전하게 보관해야 합니다. Local은 페이지를 로컬에서 처리하고, JavaScript가 필요한 페이지는 컴퓨터의 Chrome/Chromium으로 렌더링하며 PDF·Office 문서도 로컬 파싱한다고 README가 설명합니다. self-host의 Docker Compose 구성과 요건은 [공식 가이드](https://docs.firecrawl.dev/contributing/self-host)에서 확인합니다. 이는 문서에 적힌 사용 형태이며 모든 사이트에서 성공한다는 보장은 아닙니다.

### 운영·비용·정책·라이선스

공식 self-host 안내의 명시적 사전 요건은 Git, Docker Engine/Desktop, Docker Compose v2, curl, 3002 포트 사용 가능 여부입니다. 검증된 최소 서버 사양은 공개하지 않는다고 합니다. 가이드의 빠른 시작은 인증을 끈 로컬 평가용이며 TLS·영속 저장·고가용성이 없으므로 외부 공개에 사용하면 안 됩니다. 자체 운영자는 업그레이드, 비밀정보, 저장·백업, 모니터링, 복구, 보안과 사고 대응을 책임집니다. 타깃 웹사이트 및 선택한 외부 제공자에 요청·데이터가 전달될 수 있습니다. 기본 self-host 구성에는 Cloud 전용 기능 전부가 포함되지 않으며, 기본 구성의 스크린샷·페이지 조작은 지원되지 않는다고 문서화되어 있습니다.

README는 `robots.txt`를 기본적으로 존중한다고 하고, 사이트 정책·개인정보·이용약관 준수 책임을 사용자에게 둡니다. 수집 전에 대상 사이트 권한과 데이터 취급을 확인해야 합니다. 저장소의 주 라이선스는 [AGPL-3.0](https://github.com/firecrawl/firecrawl/blob/main/LICENSE)이며 SDK와 일부 UI는 MIT라고 README가 설명하므로, 배포나 네트워크 서비스 제공 전 구성요소별 조건을 검토합니다.

[공식 가격 페이지](https://www.firecrawl.dev/pricing)는 조사에 제공된 시점에 Cloud Free 월 1,000 크레딧, Hobby 월 $19부터를 안내했습니다. 기능·요청별 차감은 다르고 가격은 변동될 수 있으며, self-host 인프라 운영비는 별도입니다. 가격과 보안 설명은 제공자 안내이지 독립 검증이 아닙니다.

---

## 영상에서 제시된 순위·수치의 취급

제공된 Instagram 원문은 [reel 링크](https://www.instagram.com/reel/DgeA789gnF2/)이며 계정은 `git_jandi`로 주어졌습니다. 캡션은 “2026-12-03 기준”이라고 하며 일일 별 증가량을 Superpowers +973, CLI-Anything +577, MiniMind +557, Cursor plugins +232, Firecrawl +839로 제시합니다. 이 순위는 제작자 선택 순서이며 절대 증가량 순으로 정렬한 것이 아닙니다. 숫자는 캡션의 날짜 표기된 주장으로 처리하며 현재 수치나 독립 확인 사실처럼 인용하면 안 됩니다.

캡션에는 Superpowers 총 330k, MiniMind 64M, RTX 3090 한 장에서 SFT 1 epoch 2시간·3위안이라는 주장도 있습니다. 이 역시 제작자의 날짜가 붙은 주장이지 독립 확인된 수치가 아닙니다. Instagram 화면에 표시된 날짜는 12월 2일이고 캡션은 12월 3일을 언급하므로 게시일을 단정하지 않았습니다. 캡션은 확인됐지만 영상 프레임 하나만 관찰했고 전체 영상·음성은 검토하지 않았습니다. 협찬 여부는 확인되지 않았으며 AI 생성 장면이 포함됩니다.

## 책임 있는 첫 단계: 공통 체크리스트

1. **목표와 범위 정하기:** 절차 관리, 앱 조작, 모델 학습, Cursor 확장, 웹 수집 가운데 실제 문제를 특정합니다. 작은 변경에는 무거운 워크플로가 필요하지 않을 수 있습니다.
2. **공식 근거 확인:** README와 필요한 보안 문서·설치 안내·라이선스를 읽습니다. 지원 환경 및 기능이 설명에 그치는지, 별도 전제 조건이 있는지 구분합니다.
3. **권한·데이터 최소화:** 에이전트의 파일·프로세스 권한, 플러그인의 외부 서비스 권한, API 키, 웹 수집 데이터 경로를 확인하고 꼭 필요한 권한만 허용합니다. CLI 생성 명령·경로·하위 프로세스는 검토 전 실행하지 않습니다.
4. **안전한 소규모 시험:** 격리된 작업공간이나 중요하지 않은 입력으로 먼저 시험하고, 변경 결과·테스트·실제 백엔드 호출을 확인합니다. 성능이나 호환성을 프로젝트 문구만으로 추정하지 않습니다.
5. **비용·정책·권리 확인:** 에이전트 모델/API, 연결 서비스, Cloud 요청, GPU·인프라 등 별도 비용을 확인합니다. 저장소 라이선스 외에 앱·데이터셋·가중치·의존성·수집 대상 사이트 조건을 따로 확인합니다.
6. **운영 책임 수용:** self-host는 백업·업그레이드·보안·복구를 직접 맡을 수 있을 때만 선택합니다. 공개 서비스에 평가용 무인증 구성을 올리지 않습니다.
