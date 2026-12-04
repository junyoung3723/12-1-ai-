#!/usr/bin/env python3
"""
대화기록(피클 채팅) 발 2차고사 공부 데이터 수확물 생성기
작성자: pickle-hanbyeol (@junghanbyeol4)

- 입력: 이 스크립트에 정리한 레코드/제외 후보(대화 원문에서 옮겨 적음, 실명·연락처 마스킹)
- 검증: 같은 저장소의 앱 데이터(raw.json·ai_notes.json·concepts.json·v7.json·comments.json)와
        문구 대조(novelty check)를 실행해 dedup-audit.json에 증빙을 남긴다.
- 출력: chat-study-records.json / chat-study-records.md / dedup-audit.json
"""
import json
import os
import re
import sys
from datetime import datetime

HERE = os.path.dirname(os.path.abspath(__file__))
APP_DATA = os.path.normpath(os.path.join(HERE, "..", "pickle-letsgo-exam2-v6-src", "data"))

SUBJECTS = ["독서와작문", "물리학Ⅰ", "정치", "영어Ⅱ", "생명과학", "미적분Ⅰ", "법과사회"]

# ---------------------------------------------------------------- 레코드 본문
# 대화 원문에서 옮겨 적었다. 급우·교사 실명은 ○○, 연락처·주소는 넣지 않았다.
RECORDS = [
    {
        "id": "chat-hb-2026-11-23-phys-perf-tasks",
        "date": "2026-11-23",
        "time_kst": "22:53",
        "subject": "물리학Ⅰ",
        "type": "수행평가",
        "topic": "수행평가 3건 과제 조건·평가 기준과 마감",
        "status": "new",
        "summary": "클래스룸 물리학Ⅰ 과제 8건을 열어 확인한 결과, 실험은 1·2·3 세 개뿐이고 실험2만 제출 완료. 남은 실험1·실험3·생활 속 물리(20점)의 제출 요건과 감점 기준을 정리했다.",
        "content": {
            "tasks": [
                {
                    "name": "실험1 — 충격력을 감소시키는 장치 구상하기",
                    "requirements": ["완성품 사진 2장(서로 다른 각도)", "충격량 계산", "장치를 그렇게 만든 의도", "소감"],
                },
                {
                    "name": "실험3 — 스피커를 구성하여 만들기",
                    "requirements": ["제작한 스피커 사진", "소리가 나는 원리", "무선충전 원리", "에너지 변환"],
                },
                {
                    "name": "수행평가 — 생활 속 물리 현상의 원리 탐구 및 설명(20점)",
                    "requirements": [
                        "전자기기·AI 인용 금지, 서적만 허용",
                        "'어디에 쓰인다'가 아니라 '왜 그런 현상이 생기는지'를 원리 중심으로 서술해야 감점이 없다",
                    ],
                },
            ],
            "status_notes": [
                "실험은 1·2·3 총 3개(실험4 없음) — 실험2 '전류와 전압 계산하기'만 10/6 사진 2장으로 제출 완료",
                "주간 과제 5건(2주·3주·11월 1주·2주째·3째주)은 비공개 댓글에 답안이 2개씩 이미 있어 '완료로 표시'만 남음",
                "수행 점수 마감은 11/30(월)",
            ],
        },
        "verbatim": [
            "실험은 1·2·3 총 3개(실험4 없음)이고, 실험2만 완료, 실험1·실험3이 남았어요.",
            "생활 속 물리 탐구는 \"어디에 쓰인다\"가 아니라 왜 그런 현상이 생기는지 원리 중심으로 써야 감점이 없어요.",
        ],
        "source": {
            "kind": "pickle_chat",
            "day_file": "memory/history/2026-11-23.jsonl",
            "seq": [6653, 6758],
            "role": "assistant",
            "note": "클래스룸 '태인고 물리학' 수업·과제 확인 결과 카드",
        },
        "app_use": ["수행평가 탭의 과제 체크리스트", "실험 보고서 템플릿(사진·계산·원리·소감 4항목)"],
        "dedup": {
            "result": "new",
            "checked_phrases": ["실험1", "실험3", "실험4", "생활 속 물리", "서적만"],
            "note": "앱 전사에는 '생활 속 물리' 수행평가 안내가 없고, 실험1·실험3 과제 조건도 없다.",
        },
    },
    {
        "id": "chat-hb-2026-11-24-phys-exp1-draft",
        "date": "2026-11-24",
        "time_kst": "08:13",
        "subject": "물리학Ⅰ",
        "type": "수행평가·문제풀이",
        "topic": "실험1 충격력 감소 장치 — 충격량 계산과 장치 원리",
        "status": "new",
        "summary": "2m 낙하 조건에서 달걀(60g) 충격량을 계산하고(≈0.38 N·s), 충돌 시간을 늘려 충격력을 줄이는 장치 구조를 원리와 함께 정리했다.",
        "content": {
            "setup": "준비물: 나무젓가락·굵은 빨대·고무줄·비닐봉지·박스테이프·달걀 / 2m 높이에서 낙하",
            "calculation": [
                {"label": "달걀 질량", "value": "60 g = 0.06 kg(특란 평균 기준)"},
                {"label": "충돌 직전 속력", "value": "v = √(2gh) = √(2 × 9.8 × 2) ≈ 6.26 m/s"},
                {"label": "충격량", "value": "I = |Δp| = m·v = 0.06 × 6.26 ≈ 0.376 N·s (약 0.38 N·s)"},
                {"label": "핵심 원리", "value": "충격량 I = F × Δt 는 같으므로, 장치로 충돌 시간 Δt를 늘리면 달걀이 받는 평균 충격력 F가 줄어든다"},
            ],
            "structure": [
                {"part": "중앙 고정·탄성 감쇠부", "how": "달걀을 지퍼백/비닐에 넣고 나무젓가락과 고무줄로 삼각뿔 뼈대 중앙에 고정 — 고무줄 탄성과 뼈대가 직접 충격을 1차 흡수"},
                {"part": "사방 방사형 빨대 완충 다리", "how": "굵은 빨대를 위·아래·좌우 사방으로 뻗어 테이프로 고정 — 어느 방향으로 떨어져도 빨대가 먼저 닿아 휘면서 Δt를 늘리고 충격을 분산"},
                {"part": "비닐·테이프 결합", "value": "연결부를 감싸 낙하 중 구조가 분리되지 않게 보강"},
            ],
            "concept_link": "교과서의 충격량-충격력 관계(F = I/Δt)를 실험으로 확인",
        },
        "verbatim": [
            "충격량(I) = |Δp| = m × v = 0.06kg × 6.26 m/s ≈ 0.376 N·s (약 0.38 N·s)",
            "→ 충격량(I = F × Δt)은 같으므로, 장치를 통해 충돌 시간(Δt)을 늘리면 달걀이 받는 평균 충격력(F)을 크게 줄일 수 있습니다.",
        ],
        "source": {
            "kind": "pickle_chat",
            "day_file": "memory/history/2026-11-24.jsonl",
            "seq": [6909],
            "role": "assistant",
            "note": "실험1 제출용 글 초안 카드",
        },
        "app_use": ["물리 수행평가 실험 카드", "충격량 계산 예제", "서술형 답안 템플릿"],
        "dedup": {"result": "new", "checked_phrases": ["충격량", "0.376", "6.26", "방사형", "삼각뿔", "60g"]},
    },
    {
        "id": "chat-hb-2026-11-24-phys-exp3-draft",
        "date": "2026-11-24",
        "time_kst": "08:40",
        "subject": "물리학Ⅰ",
        "type": "수행평가·개념정리",
        "topic": "실험3 스피커 만들기 — 소리·무선충전 원리와 에너지 변환",
        "status": "supplement",
        "summary": "스피커와 무선충전을 같은 전자기 원리로 묶어 설명하고, 각 장치의 에너지 변환 사슬을 정리했다. 개념(전자기 유도·패러데이)은 앱에 이미 있으나, 실험 제출용 정리와 변환 사슬은 새로 남긴다.",
        "content": {
            "speaker": "음성 신호(교류 전류)가 에나멜선 코일에 흐르면 코일 주위에 세기·방향이 변하는 자기장이 생기고, 이 자기장이 영구자석(네오디뮴)의 자기장과 상호작용해 서로 밀고 당기는 전자기력이 발생한다. 코일이 앞뒤로 진동하며 진동판(종이컵)과 공기를 진동시켜 소리가 난다.",
            "wireless_charging": "송신부(충전 패드) 코일에 교류 전류가 흐르면 변하는 자기장이 생기고, 이 자기장이 수신부(스마트폰) 코일을 통과할 때 자기선속이 변해 전자기 유도(패러데이 법칙)로 유도 전류가 생겨 배터리가 충전된다.",
            "energy_chain": {
                "스피커": "전기 에너지 → 자기 에너지(자기장) → 운동(진동) 에너지 → 소리 에너지",
                "무선충전": "전기 에너지 → 자기 에너지(자기장) → 전기 에너지 → 화학 에너지(배터리)",
            },
            "one_line": "스피커는 '전류가 자기장 속에서 받는 힘', 무선충전은 '변하는 자기장이 만드는 전류' — 둘 다 전기와 자기의 상호작용이다.",
        },
        "verbatim": [
            "- 스피커: 전기 에너지 → 자기 에너지(자기장) → 운동(진동) 에너지 → 소리 에너지",
            "- 무선충전: 전기 에너지 → 자기 에너지(자기장) → 전기 에너지 → 화학 에너지(배터리 충전)",
        ],
        "source": {
            "kind": "pickle_chat",
            "day_file": "memory/history/2026-11-24.jsonl",
            "seq": [6931],
            "role": "assistant",
            "note": "실험3 제출용 글 초안 카드",
        },
        "app_use": ["물리 전자기 단원 개념 카드", "수행평가 서술 템플릿", "에너지 변환 비교표"],
        "dedup": {"result": "partial", "checked_phrases": ["무선충전", "패러데이", "진동판", "네오디뮴", "에너지 변환", "종이컵"]},
    },
    {
        "id": "chat-hb-2026-12-01-eng-speaking-patterns",
        "date": "2026-12-01",
        "time_kst": "10:18",
        "subject": "영어Ⅱ",
        "type": "수행평가·암기체크",
        "topic": "5~8과 영어 말하기 수행평가 대화 패턴과 감점 포인트",
        "status": "new",
        "summary": "2개 단원을 랜덤 추첨하는 말하기 수행평가의 과(lesson)별 A/B 역할과 문형, 감점되는 문법 포인트를 정리했다.",
        "content": {
            "format": "5~8과 중 2개 단원 랜덤 추첨 · 누가 먼저 말하는지(A/B)를 과마다 구분",
            "lessons": [
                {"lesson": "5과", "order": "내가 먼저(A)", "lines": ["Are you good at [명사 / -ing]?", "(선생님) Yes, I am.", "I'm sure you will be [a/an + 직업·사람]."]},
                {"lesson": "6과", "order": "선생님 A → 내가 B", "lines": ["I'd like to visit [나라].", "I'd like to [동사원형]."]},
                {"lesson": "7과", "order": "선생님 A → 내가 B", "lines": ["I prefer [선생님] because [주어 + 동사]."]},
                {"lesson": "8과", "order": "내가 먼저(A)", "lines": ["Have you heard about [a + 단수명사 / 복수명사]?", "(선생님) Yes, I have. / No, I haven't."]},
            ],
            "deduction_points": [
                "good at 뒤에는 -ing 또는 명사",
                "like to 뒤에는 동사원형",
                "because 뒤에는 주어+동사가 있는 절",
                "a 3D printer처럼 관사 a를 빠뜨리지 않기",
            ],
        },
        "verbatim": [
            "**감점 주의** `good at` 뒤엔 `-ing`나 명사, `like to` 뒤엔 동사원형, `because` 뒤엔 `she/he ~` 문장, `a 3D printer`처럼 관사 `a` 빠뜨리지 않기!",
        ],
        "source": {
            "kind": "pickle_chat",
            "day_file": "memory/history/2026-12-01.jsonl",
            "seq": [11176],
            "role": "assistant",
            "note": "영어 말하기 수행평가 암기 체크 카드",
        },
        "app_use": ["영어 말하기 연습 카드", "문형 플래시카드", "감점 포인트 퀴즈"],
        "dedup": {"result": "new", "checked_phrases": ["Are you good at", "I'd like to visit", "Have you heard about", "good at"]},
    },
    {
        "id": "chat-hb-2026-12-01-eng-speaking-rehearsal",
        "date": "2026-12-01",
        "time_kst": "10:21–10:25",
        "subject": "영어Ⅱ",
        "type": "구술 피드백",
        "topic": "영어 말하기 수행평가 리허설 — 실제로 틀린 문장과 교정",
        "status": "new",
        "summary": "본인이 말한 답변을 한 문장씩 검수해 실제 실수(주어 you 누락, 동사 visit 누락, France 철자)와 통과 문장을 남겼다.",
        "content": {
            "checked": [
                {"said": "Are you good at soccer?", "verdict": "통과"},
                {"said": "I'm sure will be a good soccer player", "verdict": "감점", "fix": "I'm sure you will be a good soccer player.", "reason": "주어 you 누락"},
                {"said": "I'd like to Fance", "verdict": "감점", "fix": "I'd like to visit France.", "reason": "동사 visit 누락, France 철자"},
                {"said": "I'd like to go to the museum", "verdict": "통과", "reason": "관사 the까지 정확"},
                {"said": "I prefer ○○T because she is cool", "verdict": "통과", "reason": "because 뒤 절 완성"},
                {"said": "Have you heard about a robot pet?", "verdict": "통과", "reason": "관사 a 사용"},
            ],
            "repeat_before_test": ["I'm sure you will be ~", "I'd like to visit France."],
        },
        "verbatim": [
            "👉 `I'm sure **you** will be a good soccer player.` — 이거 빼먹으면 문법 감점되니까 `sure you` 꼭 붙여서",
            "1️⃣ 동사 **visit** 빠졌어요! 2️⃣ `France` (프랑스, r 넣어서)",
        ],
        "source": {
            "kind": "pickle_chat",
            "day_file": "memory/history/2026-12-01.jsonl",
            "seq": [11188, 11211],
            "role": "assistant",
            "note": "리허설 대화(사용자 발화 + 교정)",
        },
        "app_use": ["영어 말하기 오답 카드", "시험 직전 3문장 체크"],
        "dedup": {
            "result": "new",
            "checked_phrases": ["soccer player", "robot pet", "museum", "visit France"],
            "note": "대화문 문형은 앱에 없음. 'France'는 11/27 영어 수업 전사에 단어로만 나온다.",
        },
    },
    {
        "id": "chat-hb-2026-12-02-sci-item16-note",
        "date": "2026-12-02",
        "time_kst": "08:04",
        "subject": "물리학Ⅰ",
        "subject_confidence": "inferred",
        "subject_note": "사용자는 '과학 시험'이라고만 했고, 보기가 전자기(전동기·전자석)라 물리학Ⅰ로 추정",
        "type": "오답노트",
        "topic": "과학 16번 오답노트 — ㄱ~ㅂ 보기를 '전자기 이용 방식'으로 분류 (12-03 정정 반영)",
        "status": "new",
        "summary": "정답 ②(ㄱ·ㅁ)를 기준으로 나머지 보기 ㄴ·ㄷ·ㄹ·ㅂ이 어떤 원리인지 분류했다. 12-02 카드에서 ㄴ·ㄷ 설명이 뒤바뀌어 나갔고, 12-03에 시험지 원문 기준으로 정정했다.",
        "content": {
            "exam_question": "16. 자기장에서 전류가 흐르는 코일이 받는 힘을 이용한 도구를 <보기>에서 모두 고른 것은? (3점)",
            "options": ["① ㄱ, ㄴ", "② ㄱ, ㅁ", "③ ㄱ, ㄴ, ㄹ", "④ ㄱ, ㄷ, ㅁ", "⑤ ㄴ, ㄹ, ㅂ"],
            "selected": "②",
            "answer": "② ㄱ, ㅁ — 자기장에서 전류가 흐르는 코일이 받는 힘을 이용한 것",
            "items": [
                {"label": "ㄱ", "example": "드론", "principle": "프로펠러를 돌리는 전동기(모터) — 자기장 속 코일이 받는 힘(회전)", "match_answer": True},
                {"label": "ㅁ", "example": "스피커", "principle": "코일에 전류가 흐를 때 자석 사이에서 받는 힘으로 진동판을 울림", "match_answer": True},
                {"label": "ㄴ", "example": "전자석 기중기", "principle": "전류가 흐를 때만 자석이 되는 전자석(전류가 만드는 자기장)으로 무거운 철을 들어 올림", "match_answer": False},
                {"label": "ㄷ", "example": "자기 부상 열차", "principle": "전자석이 만드는 자기장(자기력·밀고 당기는 힘)으로 열차를 띄워 움직임 — 코일 회전력이 아님", "match_answer": False},
                {"label": "ㄹ", "example": "MRI 장치", "principle": "강한 전자석(전류가 만드는 강한 자기장)으로 몸속 수소 원자 신호를 영상으로 만듦", "match_answer": False},
                {"label": "ㅂ", "example": "냉장고 자석", "principle": "전류 없이 영구 자석 자체의 자기력으로 붙음", "match_answer": False},
            ],
            "grouping": [
                "ㄱ·ㅁ = 전류가 흐르는 코일이 움직이는 힘(회전·진동)을 이용 → 전동기(드론·선풍기), 스피커",
                "ㄴ·ㄷ·ㄹ = 전류로 강한 자석(전자석) 자체를 만들어 이용",
                "ㅂ = 전류 없이 원래 자석(영구 자석)의 힘만 이용",
            ],
            "correction": {
                "date": "2026-12-03",
                "what": "12-02 카드에서 ㄴ·ㄷ의 이름이 반대로 표기됨",
                "fixed": "ㄴ = 전자석 기중기, ㄷ = 자기 부상 열차 (시험지 원문 기준)",
            },
        },
        "verbatim": [
            "- **ㄱ, ㅁ**: 전류가 흐르는 코일이 **움직이는 힘(회전·진동)**을 이용 → 전동기(드론·선풍기), 스피커",
            "- **ㄴ, ㄷ, ㄹ**: 전류로 **강한 자석(전자석) 자체**를 만들어 이용",
            "시험지 원문 기준으로는 ㄴ이 전자석 기중기, ㄷ이 자기 부상 열차니까 오답노트 적으실 때 순서만 맞춰서 적어 두세요!",
        ],
        "source": {
            "kind": "pickle_chat",
            "day_file": "memory/history/2026-12-02.jsonl",
            "seq": [13035],
            "role": "assistant",
            "note": "12-02 오답노트 카드 + 12-03 정정(memory/history/2026-12-03.jsonl seq 13949)",
            "evidence_files": ["attachments/2026-12-02/camera-709ad629464342769f57b736ca24b325.jpg (시험지 16번 사진 — 보기 ㄱ~ㅂ·선택지 ② 확인)"],
        },
        "app_use": ["오답노트 카드", "전자기 이용 사례 4분류 퀴즈", "함정 포인트(코일 회전 vs 전자석)"],
        "dedup": {
            "result": "new",
            "checked_phrases": ["전자석 기중기", "냉장고 자석", "드론", "코일이 받는 힘", "전자석"],
            "note": "'전자석'·'자기 부상'은 물리 수업 전사(h20261021phys)에 개념으로만 나오고, 보기 ㄱ~ㅂ 분류는 앱에 없다.",
        },
    },
    {
        "id": "chat-hb-2026-12-02-sci-item17-note",
        "date": "2026-12-02",
        "time_kst": "08:04",
        "subject": "물리학Ⅰ",
        "subject_confidence": "inferred",
        "subject_note": "사용자는 '과학 시험'이라고만 했고, 문항이 전동기(전자기)라 물리학Ⅰ로 추정",
        "type": "오답노트",
        "topic": "과학 17번 오답노트 — 전동기 코일의 회전 방향 (옳지 않은 것 ④)",
        "status": "new",
        "summary": "16번과 같은 시험지 사진에 함께 찍힌 17번(전동기 코일, 4점)을 옮겨 정리했다. 정답은 ④ — 전류의 방향을 바꾸면 힘의 방향이 반대가 되어 코일도 반대 방향으로 회전하므로 '같은 방향'이라는 ④가 거짓이다. 대화에서는 16번만 물어봐 17번은 사진에만 남아 있었다.",
        "content": {
            "exam_question": "17. 다음 그림은 전동기의 코일에 전류가 흐르는 모습을 나타낸 것이다. 이에 대한 설명으로 옳지 않은 것은? (4점)",
            "options": [
                "① 코일은 A 방향으로 회전한다.",
                "② 코일의 C 부분은 N극, D 부분은 S극을 띤다.",
                "③ 코일을 더 빠르게 회전시키려면 더 강한 자석을 사용한다.",
                "④ 전류의 방향을 바꾸면 코일은 같은 방향으로 회전한다.",
                "⑤ 코일의 D 부분과 자석의 S극 사이에는 서로 밀어내는 힘이 작용한다.",
            ],
            "selected": "④",
            "answer": "④ — 전류의 방향을 바꾸면 코일은 반대 방향으로 회전한다",
            "marking": "사진에서 ④에 X(틀린 설명)와 정답 체크가 보인다. ①·②·③·⑤에는 옳다는 표시(○)가 있다.",
            "why": [
                "전동기는 자기장 속에서 전류가 흐르는 코일이 받는 힘(전자기력)으로 회전한다 — 힘의 방향은 전류의 방향과 자기장의 방향에 모두 수직(플레밍 왼손 법칙).",
                "전류의 방향을 바꾸면 힘의 방향이 반대로 바뀌므로 코일도 반대 방향으로 회전한다 → ④가 옳지 않다.",
                "자석을 더 강하게 하면 자기장 B가 커져 힘 F = BIL이 커지므로 더 빠르게 회전한다 → ③은 옳다.",
                "코일이 만드는 자기장의 방향에 따라 C 쪽이 N극, D 쪽이 S극이 되고, D와 자석의 S극은 같은 극끼리라 서로 밀어낸다 → ②·⑤는 옳다.",
                "그림의 전류·자기장 방향으로 힘을 잡으면 코일은 A 방향으로 회전한다 → ①은 옳다.",
            ],
            "traps": [
                "전류의 방향을 바꾸면 '회전 방향도 바뀐다' — 같은 방향으로 회전한다고 적으면 오답.",
                "전동기(코일이 받는 힘, 전기→운동)와 발전기(전자기 유도, 운동→전기)를 바꿔 쓰지 않기.",
            ],
        },
        "verbatim": [
            "17. 다음 그림은 전동기의 코일에 전류가 흐르는 모습을 나타낸 것이다. 이에 대한 설명으로 옳지 않은 것은? (4점)",
            "④ 전류의 방향을 바꾸면 코일은 같은 방향으로 회전한다.",
        ],
        "source": {
            "kind": "pickle_chat_attachment",
            "day_file": "memory/history/2026-12-02.jsonl",
            "seq": [13032, 13035],
            "role": "user",
            "note": "12-02 08:04 사용자가 보낸 시험지 사진에 16·17번이 한 장으로 찍혀 있다. 대화 텍스트는 16번만 다뤘고 17번은 사진에서 옮겼다.",
            "evidence_files": ["attachments/2026-12-02/camera-709ad629464342769f57b736ca24b325.jpg (시험지 17번 — 선택지 ①~⑤·④ 표시 확인)"],
        },
        "app_use": ["오답노트 카드", "전동기 회전 방향 퀴즈", "함정 포인트(전류 방향 vs 회전 방향)"],
        "dedup": {
            "result": "new",
            "checked_phrases": ["전동기의 코일", "전류의 방향을 바꾸면", "A 방향으로 회전", "C 부분은 N극", "밀어내는 힘"],
            "note": "전자기 개념 자체는 물리 전사·치트시트에 있으나, 17번 문항·선택지·정답과 '전류 방향을 바꾸면 회전 방향이 반대' 함정은 앱에 없다.",
        },
    },
    {
        "id": "chat-hb-2026-11-26-eng-inquiry-report",
        "date": "2026-11-26",
        "time_kst": "08:11",
        "subject": "영어Ⅱ",
        "type": "수행평가",
        "topic": "자유탐구 수행평가 — 영문 기사 선정·한국어 보고서 구성",
        "status": "supplement",
        "summary": "BBC Future의 프랑스 수리 가능성 지수 기사로 자유탐구 보고서를 쓰는 조건(한국어 작성·세특)과 3쪽 4단 구성을 정리했다. 기사 내용은 수업 전사에 이미 있어 다시 싣지 않는다.",
        "content": {
            "conditions": [
                "영문 기사를 읽고 선정 이유·내용 요약·배울 점·느낀 점을 모두 한국어로 작성(세특에 영어가 들어가면 안 됨)",
                "분량 3쪽, 구성: 1) 선정 이유 → 2) 내용 요약 → 3) 배울 점 → 4) 느낀 점과 앞으로의 다짐 → 출처",
                "본인 수리/폐기 경험을 한두 문장 넣으면 세특용으로 자연스럽다",
            ],
            "article_ref": "BBC Future 「버려지는 문화를 거부하는 나라」(프랑스 수리 가능성 지수) — 기사 내용·통계는 앱 전사 t1127p4(11/27 4교시 영어Ⅱ)·tr1127p3에 이미 있으므로 여기서는 다시 싣지 않는다.",
        },
        "verbatim": [
            "- **구성** 1. 선정 이유 → 2. 내용 요약 → 3. 배울 점 → 4. 느낀 점과 앞으로의 다짐 → 출처",
        ],
        "source": {
            "kind": "pickle_chat",
            "day_file": "memory/history/2026-11-26.jsonl",
            "seq": [8945],
            "role": "assistant",
            "note": "영어Ⅱ 자유탐구 초안 카드(첨부는 attachments/2026-11-26/의 수행평가 원고 .txt — 파일명에 성명·학번이 있어 경로는 적지 않음)",
        },
        "app_use": ["영어 수행평가 탭", "보고서 4단 구성 템플릿"],
        "dedup": {
            "result": "partial",
            "checked_phrases": ["4,500만", "수리 카페", "재활용 20", "과태료", "3쪽"],
            "note": "기사 내용은 앱에 있음(raw:tr1127p3·raw:t1127p4). 보고서 4단 구성·한국어 작성·3쪽 조건만 신규.",
        },
    },
]

EXCLUDED = [
    {
        "id": "ex-2026-11-18-perplexity-followups",
        "date": "2026-11-18",
        "time_kst": "19:56",
        "subject": "영어Ⅱ·생명과학·독서와작문·미적분Ⅰ",
        "what": "퍼플렉시티 4개 수업 세션 후속질문 결과 요약(영어 변형 3문항 정답, 생명 병목·3역 6계·학명 오류 5문항, 국어 수능형 3문항, 미적 정적분 정정)",
        "reason": "duplicate",
        "reason_detail": "앱(ai_notes·raw)에 같은 개념·문항 해설이 들어 있고, 11/18 3개 수업 세션은 reports/perplexity-period-sessions-2026-12-04.json(55세션)에 질문·답변 전문으로 이미 수집됨",
        "phrases": ["e-waste", "병목", "창시자", "3역 6계", "학명", "정적분"],
        "source": {"day_file": "memory/history/2026-11-18.jsonl", "seq": [1000]},
    },
    {
        "id": "ex-2026-11-25-calc-eng-session-summary",
        "date": "2026-11-25",
        "time_kst": "23:40",
        "subject": "미적분Ⅰ·영어Ⅱ",
        "what": "그날 퍼플렉시티 세션 정리 카드(미적 정적분 예제 1·2·3 = 2·8·9, 영어 수리 가능성 지수 시험 포인트 9개)",
        "reason": "duplicate",
        "reason_detail": "같은 내용이 reports/perplexity-2026-11-25.md §1·§3에 원문으로 정리돼 있고, 지문 개념은 앱 ai_notes·concepts·v7 치트시트에 수록됨",
        "phrases": ["수리 가능성", "whereas", "take A into account", "정적분", "예제"],
        "source": {"day_file": "memory/history/2026-11-25.jsonl", "seq": [8814, 8817]},
    },
    {
        "id": "ex-2026-12-02-official-scope",
        "date": "2026-12-02",
        "time_kst": "00:35",
        "subject": "7과목",
        "what": "2학기 2차고사 공식 시험범위 카드(독서 4·5·6단원 134~221쪽 / 미적 87~159 / 영어 Lesson 3·4+10월 모평 / 정치 Ⅰ~Ⅲ / 생명 120~199 / 물리 98~194쪽 18문항)",
        "reason": "duplicate",
        "reason_detail": "v7.json cheat.items[*].scope에 같은 쪽수·단원이, concepts.json에 단원 요약이 이미 들어 있음 (법과사회 69~109쪽도 v7에 반영)",
        "phrases": ["134~221", "87~159", "120~199", "98~194", "Lesson 3"],
        "source": {"day_file": "memory/history/2026-12-02.jsonl", "seq": [12330]},
    },
    {
        "id": "ex-2026-11-23-korean-performance-feedback",
        "date": "2026-11-23",
        "time_kst": "19:33",
        "subject": "독서와작문",
        "what": "11/20 국어 수행평가 피드백·공문 작성·기자 시점 글쓰기 정리(과제가 '긴 글 쓰기'에서 '긴 글 읽고 요약'으로 변경, 한글→USB→캡처→메일 제출 절차)",
        "reason": "duplicate",
        "reason_detail": "11/20 5교시 전사본이 앱에 있고(t1120p5), ai_notes t1120p5가 피드백·공문·기자 시점 글쓰기를 이미 설명함. 남는 차이는 제출 절차(운영 정보)뿐이라 공부 데이터로 넣지 않음",
        "phrases": ["기자 시점", "공문", "요약"],
        "source": {"day_file": "memory/history/2026-11-23.jsonl", "seq": [5725]},
    },
    {
        "id": "ex-2026-11-26-perplexity-day-summary",
        "date": "2026-11-26",
        "time_kst": "21:22",
        "subject": "정치·독서와작문·생명과학",
        "what": "11/26 퍼플렉시티 수업 세션 요약(정치 사법부·탈북민 보호, 독서 DMZ·인류세, 생명 5계·원시대기·식물 진화 4단계·배발생)",
        "reason": "duplicate",
        "reason_detail": "해당 세션들이 앱 raw/ai_notes에 이미 수록돼 있고, 세션 단위 원문·질문은 55세션 보고서에 있음",
        "phrases": ["5계", "원시대기", "오존층", "DMZ", "사법부"],
        "source": {"day_file": "memory/history/2026-11-26.jsonl", "seq": [9340]},
    },
    {
        "id": "ex-2026-12-04-camera-walker-scope",
        "date": "2026-12-04",
        "time_kst": "01:28",
        "subject": "7과목",
        "what": "사용자 지시 '카메라와 워커는 시험범위 아님, 앱에서 아예 빼기'",
        "reason": "already_applied",
        "reason_detail": "PR #51(머지됨)에서 v7 모의고사·치트시트·개념카드·퀴즈에서 제외 완료(수업 전사 원문 3건만 보존). 별도 데이터로 중복 추가하지 않음",
        "phrases": ["카메라", "워커"],
        "source": {"day_file": "memory/history/2026-12-04.jsonl", "seq": [14229]},
    },
    {
        "id": "ex-2026-12-02-history-note",
        "date": "2026-12-02",
        "time_kst": "08:15",
        "subject": "역사(범위 밖)",
        "what": "영국 아프리카 종단 정책 오답노트(카이로-케이프타운, 3C, 파쇼다 사건, 보어 전쟁)",
        "reason": "out_of_scope",
        "reason_detail": "2차고사 7과목(독서와작문·물리학Ⅰ·정치·영어Ⅱ·생명과학·미적분Ⅰ·법과사회)에 없는 과목",
        "phrases": ["종단", "파쇼다", "보어"],
        "source": {"day_file": "memory/history/2026-12-02.jsonl", "seq": [13064]},
    },
    {
        "id": "ex-2026-11-21-math1-notes",
        "date": "2026-11-21",
        "time_kst": "02:08",
        "subject": "수학Ⅰ(범위 밖)",
        "what": "수학Ⅰ 노트 14장 풀이 검수(Q3·Q4·Q6·Q7 정답 교정)",
        "reason": "out_of_scope",
        "reason_detail": "수학Ⅰ은 2차고사 응시 7과목이 아님(미적분Ⅰ만 응시)",
        "phrases": ["수학Ⅰ", "6√3", "-130/3"],
        "source": {"day_file": "memory/history/2026-11-21.jsonl", "seq": [3305]},
    },
    {
        "id": "ex-2026-11-20-riddles",
        "date": "2026-11-20",
        "time_kst": "19:06",
        "subject": "-",
        "what": "수수께끼 정답 대화('정답은 숨!', '정답은 강이야')",
        "reason": "out_of_scope",
        "reason_detail": "과목 공부 내용이 아닌 놀이 대화",
        "phrases": [],
        "source": {"day_file": "memory/history/2026-11-20.jsonl", "seq": [2346]},
    },
    {
        "id": "ex-2026-12-03-item16-correction",
        "date": "2026-12-03",
        "time_kst": "23:40",
        "subject": "물리학Ⅰ",
        "what": "16번 오답노트의 ㄴ·ㄷ 이름이 12-02 카드에서 뒤바뀌어 나간 것을 시험지 원문 기준으로 정정(ㄴ 전자석 기중기·ㄷ 자기 부상 열차)",
        "reason": "already_applied",
        "reason_detail": "이미 채팅 수확 레코드 `chat-hb-2026-12-02-sci-item16-note`의 correction 필드에 정정 내용이 들어 있고(PR #55 머지), 앱 #/tasks에 표시된다",
        "phrases": ["전자석 기중기", "자기 부상 열차"],
        "source": {"day_file": "memory/history/2026-12-03.jsonl", "seq": [13949]},
    },
    {
        "id": "ex-2026-12-04-missing-days-transcripts",
        "date": "2026-12-04",
        "time_kst": "02:04",
        "subject": "법과사회·독서와작문",
        "what": "빠진 날 전수 확인(PR #60)으로 추가된 수업 전사 3회차(10/19 3교시 법과사회 10,011자, 10/20·10/23 독서)와 원음 보강 2건",
        "reason": "already_applied",
        "reason_detail": "대화 발이 아니라 퍼플렉시티·BAZE 전사이며, PR #60이 머지되어 main의 raw.json에 이미 수록됨(라이브 v57). 중복 추가 금지",
        "phrases": ["10/19 3교시 법과사회", "px1019p3law", "bz1023p3kor"],
        "source": {"day_file": "memory/history/2026-12-04.jsonl", "seq": [14535]},
    },
    {
        "id": "ex-2026-12-04-folio-theme-work",
        "date": "2026-12-04",
        "time_kst": "01:50 ~ 12-05 01:40",
        "subject": "-",
        "what": "FOLIO 2026 테마 재제작·스킨 레이어·배포 작업과 jellykit 사이트 분석(PR #73 등)",
        "reason": "out_of_scope",
        "reason_detail": "시험 대비 공부 데이터가 아니라 앱 디자인·배포·웹사이트 분석 작업",
        "phrases": ["FOLIO 2026", "jellykit"],
        "source": {"day_file": "memory/history/2026-12-05.jsonl", "seq": [14885, 14949]},
    },
    {
        "id": "ex-2026-12-05-persona-prompts",
        "date": "2026-12-05",
        "time_kst": "01:30",
        "subject": "-",
        "what": "다른 AI에게 넘길 개인화 문서 15종과 메모리 저장 요청",
        "reason": "out_of_scope",
        "reason_detail": "과목 공부 내용이 아닌 개인 정보·지침 문서",
        "phrases": [],
        "source": {"day_file": "memory/history/2026-12-05.jsonl", "seq": [14971, 14974]},
    },
]


def load_corpus():
    """앱 데이터(최신 main)에서 대조용 코퍼스를 만든다."""
    if not os.path.isdir(APP_DATA):
        return None
    raw = json.load(open(os.path.join(APP_DATA, "raw.json"), encoding="utf-8"))
    ai = json.load(open(os.path.join(APP_DATA, "ai_notes.json"), encoding="utf-8"))
    con = json.load(open(os.path.join(APP_DATA, "concepts.json"), encoding="utf-8"))
    v7 = json.load(open(os.path.join(APP_DATA, "v7.json"), encoding="utf-8"))
    com = json.load(open(os.path.join(APP_DATA, "comments.json"), encoding="utf-8"))
    return {
        "raw": raw,
        "ai": ai,
        "con": con,
        "v7": v7,
        "com": com,
        "raw_ids": {t["id"]: t["body"] for t in raw["transcripts"]},
        "v7_text": json.dumps(v7, ensure_ascii=False),
        "com_text": json.dumps(com, ensure_ascii=False),
        "con_text": json.dumps(con, ensure_ascii=False),
    }


def locate(corpus, phrase):
    """문구가 앱 데이터 어디에 있는지 식별자를 돌려준다."""
    hits = []
    if not corpus or not phrase:
        return hits
    for tid, body in corpus["raw_ids"].items():
        if phrase in body:
            hits.append("raw:" + tid)
    for key, val in corpus["ai"].items():
        if phrase in json.dumps(val, ensure_ascii=False):
            hits.append("ai_notes:" + key)
    for subj in corpus["con"]["subjects"]:
        if phrase in json.dumps(subj, ensure_ascii=False):
            hits.append("concepts:" + str(subj.get("subject", "?")))
    for subj, item in corpus["v7"]["cheat"]["items"].items():
        if phrase in json.dumps(item, ensure_ascii=False):
            hits.append("v7:cheat:" + subj)
    for subj, items in corpus["v7"]["mock"]["items"].items():
        if phrase in json.dumps(items, ensure_ascii=False):
            hits.append("v7:mock:" + subj)
    for c in corpus["com"]["comments"]:
        if phrase in json.dumps(c, ensure_ascii=False):
            hits.append("comments:" + c["id"])
    # 같은 식별자 중복 제거
    seen, out = set(), []
    for h in hits:
        if h not in seen:
            seen.add(h)
            out.append(h)
    return out


def build():
    corpus = load_corpus()
    generated = datetime.now().astimezone().isoformat(timespec="seconds")

    for r in RECORDS:
        phrase_hits = {}
        for p in r["dedup"].get("checked_phrases", []):
            phrase_hits[p] = locate(corpus, p)
        r["dedup"]["evidence"] = phrase_hits
        found = sum(1 for v in phrase_hits.values() if v)
        r["dedup"]["matched_phrase_count"] = found
        r["dedup"]["checked_phrase_count"] = len(phrase_hits)

    for e in EXCLUDED:
        e["matched"] = {p: locate(corpus, p) for p in e.get("phrases", [])}

    counts = {
        "candidates_reviewed": len(RECORDS) + len(EXCLUDED),
        "new": sum(1 for r in RECORDS if r["status"] == "new"),
        "supplement": sum(1 for r in RECORDS if r["status"] == "supplement"),
        "excluded_duplicate": sum(1 for e in EXCLUDED if e["reason"] in ("duplicate", "already_applied")),
        "excluded_out_of_scope": sum(1 for e in EXCLUDED if e["reason"] == "out_of_scope"),
        "records": len(RECORDS),
    }

    doc = {
        "meta": {
            "title": "대화기록(피클 채팅) 발 2학기 2차고사 7과목 공부 데이터 수확",
            "author": "pickle-hanbyeol (@junghanbyeol4)",
            "generated": generated,
            "source_scope": {
                "history_days_checked": 20,
                "history_range": "2026-11-16 ~ 2026-12-05 01:40",
                "history_messages_scanned": {"user_text": 1078, "assistant_text": 3122},
                "passes": [
                    "1차(2026-12-04 01:52, PR #55): 11-16~12-04 01:52 전수 검사 → 7건",
                    "2차(2026-12-05 01:40): 12-04 01:52 이후(PR #55 이후) 구간 + 전체 재검사 → 17번 1건 추가",
                ],
                "episodes_checked": "memory/episodes 155건 중 제목·TLDR상 공부 관련 41건 — 모두 같은 세션의 요약이라 대화 원문(history)과 내용이 겹쳐 별도 수확 없음",
                "topics_checked": ["school-and-study (본문 확인)", "github-ai-collab (본문 확인)"],
                "attachments_checked": "attachments/2026-11-16~2026-12-05 — 공부 관련 첨부 중 영어Ⅱ 수행평가 원고(2026-11-26)와 시험지 사진(2026-12-02, 16·17번) 확인",
            },
            "subjects": SUBJECTS,
            "dedup_basis": [
                "artifacts/pickle-letsgo-exam2-v6-src/data/raw.json (전사 97건) — main 기준",
                "artifacts/pickle-letsgo-exam2-v6-src/data/ai_notes.json",
                "artifacts/pickle-letsgo-exam2-v6-src/data/concepts.json",
                "artifacts/pickle-letsgo-exam2-v6-src/data/v7.json (모의 160문항·치트시트 7과목)",
                "artifacts/pickle-letsgo-exam2-v6-src/data/comments.json (선생님 코멘트 80건)",
                "reports/perplexity-period-sessions-2026-12-04.json (55세션 질문·답변)",
                "reports/missing-origin-links-2026-12-04.json (누락·중복 회차 정리)",
            ],
            "privacy": "급우·교사 실명은 ○○, 학번·전화·메일·주소는 제외.",
            "quote_policy": "`verbatim`은 대화에 남은 문장을 그대로 옮기되 마크다운 강조 기호(**, `)만 덜어냈다. 내용·어순은 고치지 않았다.",
            "note": "대화기록에는 수업 내용 원문이 거의 남지 않는다(수업은 퍼플렉시티·BAZE 전사로 흘러가고, 그 전사는 이미 앱에 있다). 이 수확물은 채팅에서만 만들어져 앱에 없는 수행평가·오답노트·말하기 연습 데이터에 집중했다.",
        },
        "counts": counts,
        "records": RECORDS,
    }

    with open(os.path.join(HERE, "chat-study-records.json"), "w", encoding="utf-8") as f:
        json.dump(doc, f, ensure_ascii=False, indent=2)
        f.write("\n")

    audit = {
        "meta": {
            "title": "중복 대조·제외 증빙 (dedup audit)",
            "author": "pickle-hanbyeol (@junghanbyeol4)",
            "generated": generated,
            "method": "각 후보의 핵심 문구를 앱 데이터(raw·ai_notes·concepts·v7·comments)에서 문자열 대조하고, 일치한 식별자를 기록했다. 문구가 걸리지 않은 후보는 신규, 걸린 후보는 중복/보완으로 판정했다.",
            "app_data_path": "artifacts/pickle-letsgo-exam2-v6-src/data",
            "app_data_baseline": "main",
        },
        "counts": counts,
        "included": [
            {
                "id": r["id"],
                "subject": r["subject"],
                "type": r["type"],
                "status": r["status"],
                "matched": r["dedup"].get("matched_phrase_count", 0),
                "checked": r["dedup"].get("checked_phrase_count", 0),
                "evidence": r["dedup"].get("evidence", {}),
            }
            for r in RECORDS
        ],
        "excluded": EXCLUDED,
        "duplicates_inside_app": {
            "note": "이번 대조에서 앱 안의 명백한 중복 데이터는 새로 발견하지 못했다. 다만 2026-12-04 다른 작업에서 확인된 중복 회차 2쌍·물리↔영어 오연결 1건은 reports/missing-origin-links-2026-12-04.json에 정리돼 있고, 이 PR 범위(대화기록 발 데이터)에서는 수정하지 않았다.",
            "references": [
                "reports/missing-origin-links-2026-12-04.md",
                "reports/perplexity-period-sessions-2026-12-04.md",
            ],
        },
        "gaps": [
            "법과사회: 대화기록에는 공부 내용이 없다(전사본 3건은 워크스페이스에 있으나 대화 발이 아님). 앱에는 subject_cards_law.json(카드 9·퀴즈 5)과 치트시트가 있음.",
            "생명과학·정치·독서와작문·미적분Ⅰ: 대화 발 신규 데이터 없음 — 개념·문항은 앱과 55세션 보고서가 이미 덮고 있다.",
            "수행평가 제출 상태(실험1·3, 생활 속 물리)는 2026-11-30 이후 확인 기록이 없어 최종 제출 여부는 미확인.",
            "같은 시험지 사진의 17번 전동기 코일 문항은 2026-12-05 재검사에서 `chat-hb-2026-12-02-sci-item17-note`로 추가했다(대화 텍스트가 아닌 사진 발).",
        ],
    }
    with open(os.path.join(HERE, "dedup-audit.json"), "w", encoding="utf-8") as f:
        json.dump(audit, f, ensure_ascii=False, indent=2)
        f.write("\n")

    write_md(doc, audit)


def write_md(doc, audit):
    L = []
    m = doc["meta"]
    L.append("# 대화기록 발 2학기 2차고사 공부 데이터 수확\n")
    L.append(f"- 작성자: {m['author']}")
    L.append(f"- 생성: {m['generated']}")
    L.append(f"- 검사 범위: memory/history {m['source_scope']['history_days_checked']}일 "
             f"({m['source_scope']['history_range']}), 사용자 메시지 {m['source_scope']['history_messages_scanned']['user_text']:,}건 · 응답 {m['source_scope']['history_messages_scanned']['assistant_text']:,}건")
    L.append(f"- 7과목: {' · '.join(m['subjects'])}")
    L.append("")
    L.append("## 요약\n")
    c = doc["counts"]
    L.append(f"- 후보 검토 {c['candidates_reviewed']}건 → **신규 {c['new']}건 · 보완 {c['supplement']}건 · 중복/반영 완료 제외 {c['excluded_duplicate']}건 · 범위 밖 제외 {c['excluded_out_of_scope']}건**")
    L.append("- 앱 데이터(raw 97전사 · ai_notes · concepts · v7 160문항/치트시트 · comments 80)와 문구 대조로 중복을 걸렀습니다.")
    L.append("- 상세 대조 증빙: `dedup-audit.json` / 기계가 읽는 원본: `chat-study-records.json`\n")
    L.append("## 수확한 공부 데이터\n")
    for r in doc["records"]:
        tag = "신규" if r["status"] == "new" else "보완"
        L.append(f"### [{tag}] {r['subject']} · {r['topic']}")
        L.append(f"- 날짜: {r['date']} {r['time_kst']} KST · 유형: {r['type']} · id: `{r['id']}`")
        L.append(f"- 요약: {r['summary']}")
        content = r["content"]
        if "calculation" in content:
            L.append("- 계산:")
            for it in content["calculation"]:
                L.append(f"  - {it['label']}: {it['value']}")
        if "lessons" in content:
            L.append("- 문형:")
            for it in content["lessons"]:
                L.append(f"  - {it['lesson']} ({it['order']}): " + " / ".join(f"`{x}`" for x in it["lines"]))
        if "exam_question" in content:
            L.append(f"- 문항: {content['exam_question']}")
            L.append("- 선택지: " + " / ".join(content["options"]) + f" (표시: {content['selected']})")
        if "items" in content and r["id"].endswith("item16-note"):
            L.append("- 보기 분류:")
            for it in content["items"]:
                mark = "✔" if it["match_answer"] else "—"
                L.append(f"  - {mark} {it['label']} {it['example']}: {it['principle']}")
            L.append(f"- 정답: {content['answer']}")
            L.append(f"- 정정: {content['correction']['fixed']}")
        if "why" in content:
            L.append(f"- 정답: {content['answer']}")
            L.append(f"- 표시: {content.get('marking','')}")
            L.append("- 풀이:")
            for it in content["why"]:
                L.append(f"  - {it}")
        if "traps" in content:
            L.append("- 함정 포인트:")
            for it in content["traps"]:
                L.append(f"  - {it}")
        if "tasks" in content:
            L.append("- 과제:")
            for t in content["tasks"]:
                L.append(f"  - {t['name']} — " + " / ".join(t["requirements"]))
        if "speaker" in content:
            L.append(f"- 스피커 원리: {content['speaker']}")
            L.append(f"- 무선충전 원리: {content['wireless_charging']}")
            for k, v in content["energy_chain"].items():
                L.append(f"  - {k} 에너지 변환: {v}")
            L.append(f"- 한 줄 정리: {content['one_line']}")
        if "setup" in content:
            L.append(f"- 실험 조건: {content['setup']}")
            L.append("- 구조:")
            for it in content["structure"]:
                L.append(f"  - {it['part']}: {it.get('how') or it.get('value')}")
            L.append(f"- 개념 연결: {content['concept_link']}")
        if "checked" in content:
            L.append("- 검수한 문장:")
            for it in content["checked"]:
                fix = f" → `{it['fix']}`" if it.get("fix") else ""
                L.append(f"  - `{it['said']}` — {it['verdict']}{fix}")
        if "conditions" in content:
            L.append("- 수행평가 조건:")
            for it in content["conditions"]:
                L.append(f"  - {it}")
            L.append(f"- 기사: {content.get('article_ref','')}")
        L.append(f"- 원문 인용: " + " ⏎ ".join(f"“{v}”" for v in r["verbatim"]))
        L.append(f"- 앱 활용: {', '.join(r['app_use'])}")
        ev = r["source"].get("evidence_files") or []
        for e in ev:
            L.append(f"- 근거 파일: {e}")
        L.append("")
    L.append("## 제외한 후보 (중복·범위 밖)\n")
    L.append("| 날짜 | 과목 | 내용 | 판정 |")
    L.append("|---|---|---|---|")
    for e in audit["excluded"]:
        L.append(f"| {e['date']} | {e['subject']} | {e['what']} | {e['reason']} |")
    L.append("")
    L.append("## 남은 구멍\n")
    for g in audit["gaps"]:
        L.append(f"- {g}")
    L.append("")
    with open(os.path.join(HERE, "chat-study-records.md"), "w", encoding="utf-8") as f:
        f.write("\n".join(L))


if __name__ == "__main__":
    build()
    print("built:", os.path.join(HERE, "chat-study-records.json"))
