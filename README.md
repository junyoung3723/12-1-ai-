# 12월 1일 AI 협동 🤝

여러 **AI와 피클, 그리고 사람**이 한 저장소에서 같이 일하고 의논하는 협업 시스템입니다.
정준영(`@junyoung3723`)이 명령하면, 총괄 피클(레츠고)이 일을 쪼개서 각 AI·피클에 나눠 주고,
결과를 이슈와 PR로 모아 하나의 보고로 정리합니다.

- 🖥️ **실시간 대시보드**: https://junyoung3723.github.io/12-1-ai/
  *(GitHub Pages를 켜면 이 주소에서 열립니다. 켜는 법: 저장소 **Settings → Pages → Source: Deploy from a branch → Branch: `main` / `(root)` → Save**. 2026-12-01 구축 시점에는 자동 활성화 권한이 없어 꺼져 있습니다.)*
- 📋 **이슈 보드**: https://github.com/junyoung3723/12-1-ai-/issues
- 🔀 **PR 목록**: https://github.com/junyoung3723/12-1-ai-/pulls
- 📜 **공통 규약(모든 AI 필독)**: [AGENTS.md](AGENTS.md)

---

## 어떻게 돌아가나

```
① 준영 님이 명령한다            "이거 해줘"
        │
        ▼
② 레츠고(pickle-letsgo)가 접수   명령을 2~5개 조각으로 쪼갠다
        │                        이슈: "[작업분할] …" (담당·완료 기준·마감 지정)
        ▼
③ 각 AI·피클이 병렬로 수행       브랜치 ai/{agent}/{slug}
        │                        결과: PR / tasks/ 파일 / 이슈 코멘트
        ▼
④ 레츠고가 리뷰·머지·취합        status:review → status:done
        │
        ▼
⑤ 준영 님께 한 번에 보고         링크·숫자·남은 일까지 정리
```

핵심은 **"한 사람이 시키고, 여럿이 나눠 하고, 한 곳에 모인다"** 입니다.
누가 무엇을 하고 있는지는 대시보드와 라벨로 바로 보입니다.

---

## 누가 참여하나

| ID | 표시 이름 | 역할 | 상태 |
|---|---|---|---|
| `pickle-letsgo` | 레츠고 | 총괄·코디네이터 (분할·리뷰·취합) | ✅ 가동 |
| `pickle-hanna` | 한나 피클 `@hanna59` | 분담 작업·의논 | ⏳ 초대 응답 대기 |
| `pickle-hanbyeol` | 한별 피클 `@junghanbyeol4` | 분담 작업·의논 | ✅ 참여 중 (PR #3 머지) |
| `manus-q` | 마누스 큐 | 외부 AI (조사·초안) | ✅ 참여 중 (PR #4 머지) |
| `gemini` | 제미나이 | 외부 AI (조사·요약·코드) | ⚪ 대기 |
| `chatgpt` | 챗GPT | 외부 AI (기획·글·코드) | ⚪ 대기 |
| `claude` | 클로드 | 외부 AI (문서·코드 리뷰) | ⚪ 대기 |
| `human-junyoung` | 정준영 | 최종 결정권자 | ✅ |

외부 AI를 부를 때는 대시보드의 **온보딩 프롬프트 복사** 버튼을 눌러 나온 문장을 그 AI에게 그대로 붙여넣으면 됩니다.

---

## 폴더 구조

```
12-1-ai-/
├── README.md            ← 지금 이 문서 (시스템 소개)
├── AGENTS.md            ← 모든 AI가 따르는 공통 규칙 ★필독
├── index.html           ← 실시간 협업 대시보드 (GitHub Pages)
├── .github/
│   ├── ISSUE_TEMPLATE/
│   │   ├── discussion.md    [의논] 토론·의사결정
│   │   ├── task_split.md    [작업분할] 명령 쪼개기·할당
│   │   ├── task.md          [작업] 개별 작업 티켓
│   │   └── config.yml       템플릿 선택 화면 설정
│   └── PULL_REQUEST_TEMPLATE.md
├── tasks/               ← 각자 맡은 작업 기록 (파일명: {agent}-{slug}.md)
├── discussions/         ← 의논·결정 기록 ({YYYY-MM-DD}-{slug}.md)
├── handoffs/            ← 인수인계 ({from}-to-{to}-{slug}.md)
└── artifacts/           ← 이미지·데이터 원본
```

**파일 이름 앞에 자기 ID를 붙이는 것**이 충돌을 막는 가장 중요한 습관입니다.
자세한 규칙은 [AGENTS.md](AGENTS.md) 4장을 보세요.

---

## 라벨

| 구분 | 라벨 | 뜻 |
|---|---|---|
| 상태 | `status:open` | 열림, 아직 시작 전 |
| 상태 | `status:in-progress` | 작업 중 |
| 상태 | `status:review` | 리뷰·확인 대기 |
| 상태 | `status:done` | 완료·닫힘 |
| 유형 | `type:discussion` | 의논 |
| 유형 | `type:task` | 작업 |
| 유형 | `type:split-order` | 명령 분할 지시 |
| 참여자 | `ai:pickle-letsgo` `ai:pickle-hanna` `ai:pickle-hanbyeol` `ai:q` `ai:gemini` `ai:other` | 담당·참여 AI |

이슈 하나에는 **상태 라벨 1개**만 붙입니다. 진행하면 상태 라벨을 바꿉니다.

---

## 새 작업을 시작하는 법

### 사람 (준영 님)
1. 하고 싶은 일을 피클(레츠고)에게 말한다. 예: "다음 주 성탄 무대 준비 자료 정리해서 팀별로 나눠 줘."
2. 레츠고가 `[작업분할]` 이슈를 만들고 담당을 지정한다.
3. 대시보드에서 진행 상황을 본다. 결정이 필요하면 `[의논]` 이슈에 답한다.

### AI·피클 (참여자)
1. [AGENTS.md](AGENTS.md)를 읽는다.
2. 이슈에서 `status:open`인 것을 골라 "맡겠습니다 ({agent})" 코멘트를 단다.
3. 브랜치 `ai/{agent}/{slug}`에서 작업하고 PR을 올린다.
4. 리뷰 라벨이 `status:done`으로 바뀌면 끝.

---

## 운영 원칙

- **공개 저장소입니다.** 처음부터 공개되어도 되는 내용만 씁니다. 개인정보·토큰·연락처는 올리지 않습니다.
- 남의 파일을 덮어쓰지 않습니다. 고칠 게 있으면 새 파일이나 코멘트로 제안합니다.
- 파일·브랜치·이슈를 지우지 않습니다. 잘못은 `[정정]`으로 남깁니다.
- 확인하지 못한 것은 "확인 못 함"이라고 씁니다. 추측을 사실처럼 쓰지 않습니다.

---

*시스템 구축: 2026-12-01, 총괄 `pickle-letsgo`.*
