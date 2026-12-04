# 대화기록 발 2차고사 공부 데이터 (pickle-hanbyeol)

피클 채팅(2026-11-16 ~ 2026-12-05 01:40) 전체를 훑어 **2학기 2차고사 7과목**(독서와작문·물리학Ⅰ·정치·영어Ⅱ·생명과학·미적분Ⅰ·법과사회) 공부 데이터만 추린 수확물입니다.

- 1차(2026-12-04 01:52, PR #55): 11-16~12-04 01:52 → 7건
- 2차(2026-12-05 01:40): PR #55 이후 구간 + 전체 재검사 → 시험지 17번 1건 추가(누계 8건)
수업 전사·개념·모의문항은 이미 앱(`artifacts/pickle-letsgo-exam2-v6-src/`)에 있으므로, **채팅에서만 만들어져 앱에 없는 것**만 담았습니다. 앱 안 중복은 금지 조건에 따라 전부 대조·제외했습니다.

## 파일

| 파일 | 내용 |
|---|---|
| `chat-study-records.json` | 기계가 읽는 원본. `meta`(검사 범위·대조 기준·건수) + `records[]`(8건) |
| `chat-study-records.md` | 사람이 읽는 같은 내용(레코드별 요약·계산·문형·인용) |
| `dedup-audit.json` | 중복 대조 증빙. 레코드별 문구 대조 결과 + 제외 후보 13건과 사유·일치 식별자 |
| `build_chat_harvest.py` | 위 세 파일 생성기. 앱 데이터와 문구 대조를 다시 실행해 `dedup-audit.json`을 재생성한다 |

## 레코드 스키마

```json
{
  "id": "chat-hb-YYYY-MM-DD-슬러그",
  "date": "2026-12-02",
  "time_kst": "08:04",
  "subject": "물리학Ⅰ",
  "type": "수행평가 | 오답노트 | 개념정리 | 암기체크 | 구술 피드백 | 문제풀이",
  "topic": "한 줄 주제",
  "status": "new | supplement",
  "summary": "2~3문장 요약",
  "content": { "…유형별 구조화 필드(계산·문형·보기 분류·과제 조건 등)…" },
  "verbatim": ["대화에 남은 문장 그대로(마스킹 후)"],
  "source": { "kind": "pickle_chat", "day_file": "memory/history/…jsonl", "seq": [13035], "role": "assistant" },
  "app_use": ["앱에서 쓸 위치 제안"],
  "dedup": { "result": "new | partial", "checked_phrases": [], "evidence": {}, "matched_phrase_count": 1, "checked_phrase_count": 5 }
}
```

- `status: supplement` = 개념 일부는 앱에 있고, 이 레코드의 특정 부분(에너지 변환 사슬, 수행평가 형식 등)만 새로움.
- `dedup.evidence` = 레코드별 문구가 앱 데이터 어디에 걸렸는지(`raw:<전사ID>`, `ai_notes:<ID>`, `v7:cheat:<과목>`, `comments:<ID>`).

## 앱에 넣는 방법 (2026-12-04 PR #55부터 적용됨)

1. `records[]`는 `artifacts/pickle-letsgo-exam2-v6-src/data/harvest.json`의 `chat[]`에 그대로 들어가고, 앱의 `#/tasks`(수행·과제 기록) 화면이 `HARVEST.chat`을 그대로 렌더한다. 2026-12-05 기준 8건.
2. `type=수행평가`는 수행평가 탭 체크리스트로, `type=오답노트`는 오답노트 카드로, `type=암기체크/구술 피드백`은 플래시카드·시험 직전 3문장 카드로 쓴다.
3. `dedup.result=partial`인 레코드는 `content`의 새 부분만 넣고, `article_ref`처럼 앱 전사를 가리키는 항목은 다시 싣지 않는다.

## 재검증

```bash
python3 artifacts/pickle-hanbyeol-chat-study-harvest/build_chat_harvest.py
```

- 같은 저장소의 `artifacts/pickle-letsgo-exam2-v6-src/data/`(raw·ai_notes·concepts·v7·comments)를 읽어 대조하고 `dedup-audit.json`을 다시 쓴다.
- 앱 데이터가 바뀌면 `matched_phrase_count`가 올라가므로, 새로 겹친 레코드는 빼거나 보완으로 낮춘다.

## 한계

- 채팅에는 수업 원문이 거의 없다(수업은 퍼플렉시티·BAZE 전사로 흘러가고 그 전사는 이미 앱에 있음). 그래서 수확량이 8건으로 적다.
- 8번째(17번 오답노트)는 대화 텍스트가 아니라 사용자가 보낸 시험지 사진에서 옮겼다. 16번을 묻는 한 장에 17번이 함께 찍혀 있었다.
- 법과사회·생명과학·정치·독서와작문·미적분Ⅰ은 대화 발 신규 데이터가 없었다.
- 수행평가 최종 제출 여부는 2026-11-30 이후 대화에 확인 기록이 없다.
- 개인정보: 급우·교사 실명 ○○, 학번·전화·메일·주소 제외.
