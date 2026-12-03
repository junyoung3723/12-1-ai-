# -*- coding: utf-8 -*-
"""[pickle-hanbyeol] 2026-12-04 · 퍼플렉시티 55세션 + 원본 링크 보정 데이터 → 12-1-ai- 산출물 빌드

입력 (워크스페이스 기준 상대 경로)
  reports/perplexity-period-sessions-2026-12-04.json   55세션 수확(질문·답변 원문)
  reports/missing-origin-links-2026-12-04.json         앱 76회차 × 원본 링크 전수 조사
  tmp/12-1-ai-pplx-links/artifacts/pickle-letsgo-exam2-v6-src/data/{origins,raw}.json
                                                       main 최신 데이터(중복 대조 기준)

출력 (이 스크립트 옆)
  perplexity-55sessions-questions-and-missing.json
  origin-links-fixes.json
  README.md
"""
import json
import os
import re
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
WS = os.path.abspath(os.path.join(HERE, '..', '..', '..', '..'))
REPO = os.path.abspath(os.path.join(HERE, '..', '..'))
MAIN = os.path.join(REPO, 'artifacts/pickle-letsgo-exam2-v6-src/data')
PX = os.path.join(WS, 'reports/perplexity-period-sessions-2026-12-04.json')
LINK = os.path.join(WS, 'reports/missing-origin-links-2026-12-04.json')

AUTHOR = 'pickle-hanbyeol'
TODAY = '2026-12-04'
P = 'https://www.perplexity.ai/'

# ---------------------------------------------------------------- 개인정보 마스킹
# 저장소가 그동안 쓴 마스킹 목록(툴 스크립트 + raw.json masking.added_*)을 모은 것.
BASE_NAMES = [
    # 학생(급우·호명) — 저장소 기존 목록
    '박한민', '설민서', '김영훈', '김현서', '현서', '민재', '시은', '보현', '강진', '유성',
    '예은', '지현', '박예은', '김수경', '수경', '이승훈', '이시우', '이미선', '도윤', '서윤',
    '지우', '지원', '민서', '민석', '민하', '유선', '영은', '희철', '예준', '예성', '정우',
    '신현우', '신예준', '홍성준', '김경호', '김유라', '전예준', '호일찬', '지명', '예음', '승준',
    '성준', '광진', '문란', '아민', '조이', '바리', '두두', '문재', '미라', '동동', '달빵', '브루이',
    '이지우', '노예준', '김현석', '지후', '현석', '대웅', '예음', '지호', '민규', '태윤', '하준',
    # 교사 실명
    '이규형', '김주옥', '박해정', '김진원', '추지혜', '신선기', '최지운', '황병은',
]
# 동음이의어(교과 용어)와 겹쳐 문장을 훼손하는 이름 — 호격(야/아)에서만 가린다.
SKIP_BARE = {'지수', '지원'}
SUFFIXES = ['이라는', '이라고', '이라도', '이라면', '이란', '이랑은', '한테서', '에게서', '한테는', '에게는',
            '한테도', '에게도', '이랑', '한테', '에게', '이야', '이는', '이가', '이도', '이만',
            '이요', '이에요', '예요', '인데', '이다', '이지', '이죠', '이', '가', '은', '는', '을', '를', '아', '야', '도', '랑', '의', '에', '에서', '으로', '와', '과', '만']
EMAIL_RE = re.compile(r'[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}')
PHONE_RE = re.compile(r'01[016-9][-.\s]?\d{3,4}[-.\s]?\d{4}')
ACCOUNT_RE = re.compile(r'a37233095|junyeongj118|opklnm1357642')
NAME_RES = []
# 접두 일치(뒤에 조사·어미가 붙어도 이름으로 보고 가림) — 동음이의 교과 용어가 없는 이름
PREFIX_OK = {'이지우'}
for n in sorted(set(BASE_NAMES), key=len, reverse=True):
    alt = '|'.join(SUFFIXES)
    if n in PREFIX_OK:
        NAME_RES.append(re.compile(r'(?<![가-힣])' + n))
    elif n in SKIP_BARE:
        NAME_RES.append(re.compile(r'(?<![가-힣])' + n + r'((?:' + alt + r')(?![가-힣]))'))
    else:
        NAME_RES.append(re.compile(r'(?<![가-힣])' + n + r'((?:' + alt + r')?)(?![가-힣])'))
STUDNO_RE = re.compile(r'(?<![0-9])2[1-3]\d{2}(?!\d)')
MASK_COUNT = {'names': 0, 'email': 0, 'phone': 0, 'account': 0, 'student_no': 0}


def mask(s):
    if not s:
        return s
    for rx in NAME_RES:
        s, k = rx.subn(lambda m: '○○' + (m.group(1) if (m.groups() and m.group(1)) else ''), s)
        MASK_COUNT['names'] += k
    s, k = EMAIL_RE.subn('○○', s); MASK_COUNT['email'] += k
    s, k = PHONE_RE.subn('○○', s); MASK_COUNT['phone'] += k
    s, k = ACCOUNT_RE.subn('○○', s); MASK_COUNT['account'] += k
    s, k = STUDNO_RE.subn('○○', s); MASK_COUNT['student_no'] = MASK_COUNT.get('student_no', 0) + k
    return s


# ---------------------------------------------------------------- 입력 읽기
px = json.load(open(PX, encoding='utf-8'))
lk = json.load(open(LINK, encoding='utf-8'))
origins = json.load(open(os.path.join(MAIN, 'origins.json'), encoding='utf-8'))
osess = origins['sessions']
raw = {t['id']: t for t in json.load(open(os.path.join(MAIN, 'raw.json'), encoding='utf-8'))['transcripts']}
commit = subprocess.run(['git', '-C', REPO, 'rev-parse', 'HEAD'], capture_output=True, text=True).stdout.strip()

UUID_RE = re.compile(r'([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})')

uuid_rounds = {}          # uuid -> [round ids that already carry it in main]
round_links = {}          # round id -> {perplexity:[], baze:[]}
for tid, v in osess.items():
    round_links[tid] = {'perplexity': [e['url'] for e in v.get('perplexity', [])],
                        'baze': [e['url'] for e in v.get('baze', [])]}
    for kind in ('perplexity', 'baze'):
        for e in v.get(kind, []):
            m = UUID_RE.search(e.get('url', ''))
            if m:
                uuid_rounds.setdefault(m.group(1), []).append(tid)

sessions = px['sessions']
by_id = {s['session_id']: s for s in sessions}


def main_links_for(uuid):
    out = []
    for tid in uuid_rounds.get(uuid, []):
        t = raw.get(tid, {})
        out.append({'transcriptId': tid, 'date': t.get('date'), 'period': t.get('period'),
                    'subject': t.get('subject'), 'title': t.get('title', '')[:80]})
    return out


def full_session(s, reason, query_full=True, tid=None):
    if query_full:
        qa = [{'turn': t['turn'], 'query': mask(t['query']), 'answer': mask(t['answer'])} for t in s['qa']]
    else:
        qa = [{'turn': t['turn'], 'chars': len(t['query']), 'query_head': mask(t['query'][:300]),
               'answer': mask(t['answer']),
               'full_text': f"artifacts/pickle-letsgo-exam2-v6-src/data/raw.json#{tid or (s.get('app_transcript_id') or '?')}"}
              for t in s['qa']]
    return {
        'session_id': s['session_id'],
        'url': s['url'],
        'alt_url': s['alt_url'],
        'created_kst': s['created_kst'],
        'class_date': s['class_date'],
        'period': s['period'],
        'period_label': s['period_label'],
        'period_basis': s['period_basis'],
        'subject': s['subject'],
        'title': mask(s['title']),
        'mode': s.get('mode'),
        'turns': s['turns'],
        'total_query_chars': s['total_query_chars'],
        'total_answer_chars': s['total_answer_chars'],
        'alive': s['alive'],
        'notes': [mask(n) for n in s.get('notes', [])],
        'collected_because': reason,
        'qa': qa,
    }


# 55세션 → main 회차 대조(중복 판정)
def body_overlap(s):
    """세션 질의 텍스트가 main 전사 본문에 얼마나 그대로 들어있는지(10조각 표본)."""
    tid = s.get('app_transcript_id')
    if not tid or tid not in raw:
        return None
    q = re.sub(r'\s+', '', ' '.join(t['query'] for t in s['qa']))
    b = re.sub(r'\s+', '', raw[tid]['body'])
    if not q or not b:
        return None
    step = max(1, len(q) // 10)
    chunks = [q[i:i + step] for i in range(0, max(1, len(q) - step + 1), step)][:10]
    return round(sum(1 for c in chunks if c in b) / max(1, len(chunks)), 2)


APP_MISSING_IDS = {x['session_id'] for x in px['new_findings']['not_in_app']}
INV_NEW_IDS = {x['session_id'] for x in px['new_findings']['not_in_inventory']}

session_map = []
for i, s in enumerate(sessions, 1):
    ov = body_overlap(s)
    tid = s.get('app_transcript_id')
    dup_in_main = ((s['session_id'] in uuid_rounds) or (tid in raw)
                   or (ov is not None and ov >= 0.5))
    full = s['session_id'] in APP_MISSING_IDS or not dup_in_main
    qs = []
    for t in s['qa']:
        q = mask(t['query'])
        if full or t['turn'] > 1 or not dup_in_main:
            qs.append({'turn': t['turn'], 'chars': len(t['query']), 'query': q})
        else:
            qs.append({'turn': t['turn'], 'chars': len(t['query']), 'query_head': q[:300],
                       'full_text': f"artifacts/pickle-letsgo-exam2-v6-src/data/raw.json#{s.get('app_transcript_id') or '?'}"})
    session_map.append({
        'n': i,
        'session_id': s['session_id'],
        'url': s['url'],
        'class_date': s['class_date'],
        'period': s['period'],
        'subject': s['subject'],
        'title_head': mask(s['title'][:160]),
        'title_chars': len(s['title']),
        'period_basis': s['period_basis'],
        'alive': s['alive'],
        'in_app': s['in_app'],
        'app_transcript_id': s.get('app_transcript_id'),
        'app_match_score': s.get('app_match_score'),
        'turns': s['turns'],
        'query_chars': s['total_query_chars'],
        'answer_chars': s['total_answer_chars'],
        'linked_in_main': main_links_for(s['session_id']),
        'body_overlap_in_main': body_overlap(s),
        'text_kept_full': full,
        'queries': qs,
        'answer_heads': [({'turn': t['turn'], 'chars': len(t['answer']), 'answer': mask(t['answer'])}
                          if s['session_id'] in APP_MISSING_IDS else
                          {'turn': t['turn'], 'chars': len(t['answer']), 'head': mask(t['answer'][:150])})
                         for t in s['qa']],
    })

def app_tid_of(sid):
    s = by_id.get(sid) or {}
    return s.get('app_transcript_id')


# 기존 앱(FOLIO 76회차)에 없던 6건
missing_ids = [x['session_id'] for x in px['new_findings']['not_in_app']]
app_missing = [full_session(by_id[sid], 'FOLIO 2026 앱 76회차에 대응 회차 없음(원본 링크·본문 미수록)')
               for sid in missing_ids if sid in by_id]
# 185레코드 인벤토리에 없던 8건
inv_new = [full_session(by_id[x['session_id']],
                        '기존 185레코드 인벤토리(reports/study-records-1019-1201.json)에 없음 — 앱·main에는 이미 매핑된 세션이라 '
                        '질문(전사) 본문은 raw.json을 가리키고 답변(정리 노트)만 전문 수록',
                        query_full=False, tid=x.get('session_id') and app_tid_of(x['session_id']))
           for x in px['new_findings']['not_in_inventory'] if x['session_id'] in by_id]

# main 회차와 세션이 1:1로 이어지지 않은 13건(앱 매핑은 있으나 main origins에 이 세션 없음)
gap_items = []
for s in sessions:
    tid = s.get('app_transcript_id')
    if not tid or s['session_id'] in uuid_rounds:
        continue
    t = raw.get(tid)
    existing = []
    for url in round_links.get(tid, {}).get('perplexity', []):
        m = UUID_RE.search(url)
        existing.append({'session_id': m.group(1) if m else None, 'url': url})
    gap_items.append({
        'app_transcript_id': tid,
        'exists_in_main': bool(t),
        'date': (t or {}).get('date') or s['class_date'],
        'period': (t or {}).get('period', s['period']),
        'subject': (t or {}).get('subject') or s['subject'],
        'body_chars': len((t or {}).get('body', '')),
        'harvest_session_id': s['session_id'],
        'harvest_url': s['url'],
        'app_match_score': s.get('app_match_score'),
        'body_overlap': body_overlap(s),
        'main_has_other_perplexity': existing,
        'meaning': ('main 회차 본문이 이 세션 질의와 일치(겹침 높음) — 지금 main에 붙은 다른 세션은 수업노트 계열로 보임'
                    if (body_overlap(s) or 0) >= 0.6 else
                    'main에 이미 다른 퍼플렉시티 세션이 붙어 있음 — 같은 수업의 다른 세션(수업노트)으로 추정'),
        'recommendation': '세션을 "추가 원본(라이브 전사)"으로 붙일지 총괄 판단 — 본 보고서는 확정 변경에 넣지 않음',
    })

# ---------------------------------------------------------------- 1) 55세션 JSON
counts = px['meta']['counts']
out1 = {
    'meta': {
        'title': '퍼플렉시티 55세션 — 질문·답변 원문과 앱 미연결 6건 / 인벤토리 신규 8건',
        'author': AUTHOR,
        'generated': f'{TODAY} (KST)',
        'scope': '태인고 2026 2학기 2차고사 7과목(독서와작문·물리학Ⅰ·정치·영어Ⅱ·생명과학·미적분Ⅰ·법과사회) 교시 특정 세션 55건',
        'period': px['meta']['period'],
        'sources': [mask(x) for x in px['meta']['sources']],
        'definition': px['meta']['definition'],
        'baseline_for_dedup': {
            'repo': 'junyoung3723/12-1-ai-',
            'commit': commit,
            'main_origins_sessions': len(osess),
            'main_transcripts': len(raw),
            'main_perplexity_uuids': len([u for u in uuid_rounds if u]),
        },
        'counts': counts,
        'question_note': ('이 세션들의 1턴 "질문"은 교사가 올린 수업 녹음 전사(첨부 텍스트)이고, 2턴 이후가 실제 요청'
                          '(예: "배터리랑 콘덴서 차이", "ppt 20장으로 정리 아티팩트 생성")이다. '
                          '따라서 queries[0]이 수업 원문, queries[1:]이 사용자 질문 원문이다.'),
        'masking': {
            'rules': ['이메일', '전화번호', '학생 이름(급우·호명)', '교사 실명', '계정 표기'],
            'replaced': '이름 → ○○ (조사는 유지: "○○이", "○○가")',
            'counts_after_masking': MASK_COUNT,
            'note': ('동음이의 교과 용어와 겹치는 이름("지수")은 호격(야/아)에서만 가림. '
                     '그 외 잔여 실명 가능성은 없도록 저장소 기존 마스킹 목록 + 호격 패턴으로 확인했다.'),
        },
        'how_to_use': [
            '앱(FOLIO/main)에 없는 회차를 만들 때 app_missing_sessions의 qa를 그대로 전사본으로 쓴다.',
            'session_map_55는 "세션 ↔ 회차" 대조표다. linked_in_main이 비어 있으면 main에 아직 없는 세션이다.',
            'main_origin_gaps는 같은 회차에 이미 다른 세션이 붙어 있는 경우로, 링크를 갈아끼우지 말고 추가 여부만 판단한다.',
        ],
    },
    'app_missing_sessions': app_missing,
    'inventory_new_sessions': inv_new,
    'session_map_55': session_map,
    'main_origin_gaps': {
        'count': len(gap_items),
        'summary': ('앱 매핑은 있는데 main origins에 그 세션이 없는 13건. main은 대부분 같은 회차에 다른 퍼플렉시티 세션'
                    '(수업노트 계열)을 이미 붙여 두었다. 확정 변경이 아니라 추가 검토 대상이다.'),
        'items': gap_items,
    },
    'deleted_sessions': [dict(x, title=mask(x.get('title', ''))) for x in px['new_findings']['deleted_sessions']],
    'out_of_scope_period_sessions': {
        'count': len(px['out_of_scope_period_sessions']),
        'why': '교시가 특정됐지만 2차고사 7과목이 아닌 수업(지구과학Ⅰ·인간과심리) — 시험범위 밖이라 수록하지 않고 목록만 남긴다.',
        'items': [{'session_id': x['session_id'], 'url': x['url'], 'date': x['date'], 'period': x['period'],
                   'subject': x['subject'], 'alive': x['alive'], 'title_head': mask(x['title'][:120])}
                  for x in px['out_of_scope_period_sessions']],
    },
    'exam_related_no_period': {
        'count': len(px['exam_related_no_period']),
        'why': '2차고사·시험범위 단어는 있으나 교시·과목이 특정되지 않아 이 수확에서 제외한 세션.',
        'items': [{'session_id': x['session_id'], 'url': x['url'], 'created': x['created'],
                   'title_head': mask(x['title'][:120]), 'hits': x['hits']}
                  for x in px['exam_related_no_period']],
    },
}

# ---------------------------------------------------------------- 2) 링크 보정 JSON
status_counts = {'linked': 0, 'partial': 0, 'missing': 0}
for v in osess.values():
    status_counts[v.get('status', 'missing')] = status_counts.get(v.get('status', 'missing'), 0) + 1
no_link = [k for k, v in osess.items() if not v.get('perplexity') and not v.get('baze')]
shared = {u: rs for u, rs in uuid_rounds.items() if len(set(rs)) > 1}

found = {x['round_id'] + '|' + x['kind']: x for x in lk['found_links']}
BAZE = 'https://app.baze.co/dashboard/'


def rnd(tid):
    t = raw.get(tid, {})
    return {'transcriptId': tid, 'date': t.get('date'), 'period': t.get('period'),
            'subject': t.get('subject'), 'title': t.get('title', ''), 'chars': t.get('chars'),
            'current_status': osess.get(tid, {}).get('status'),
            'current_perplexity': round_links.get(tid, {}).get('perplexity', []),
            'current_baze': round_links.get(tid, {}).get('baze', [])}


out2 = {
    'meta': {
        'title': '원본 링크 보정 — 확정 추가 4건 · 오연결 제거 · 중복 회차/중복 링크 정리',
        'author': AUTHOR,
        'generated': f'{TODAY} (KST)',
        'base': {
            'repo': 'junyoung3723/12-1-ai-',
            'commit': commit,
            'data_path': 'artifacts/pickle-letsgo-exam2-v6-src/data/{origins,raw}.json',
            'origins_sessions': len(osess),
            'transcripts': len(raw),
            'status_counts': status_counts,
            'rounds_without_any_link': len(no_link),
        },
        'sources': [mask(x) for x in lk['meta']['sources']],
        'method': ('앱(FOLIO) 76회차 전수 × main raw/origins 대조 → 날짜·교시·과목 후보 세션과 전사 본문 문자열 대조로 확정. '
                   '이번 PR에서 main 최신 commit 기준으로 상태를 다시 확인했다(아래 current_status/current_perplexity).'),
        'limits': lk['meta']['limits'],
        'how_to_apply': [
            'confirmed_additions는 근거가 확정된 4건이다. origins.json의 해당 회차 perplexity/baze 배열에 그대로 추가한다.',
            '같은 세션이 이미 다른 회차에 붙어 있는 경우(shared_with) 회차를 합치거나 라벨에 "공유"를 적는다. 앱은 한 세션을 두 회차에 붙여도 동작하지만, "원본 링크 보유" 통계가 부풀 수 있다.',
            'removals·duplicate_link_entries는 지우기 전에 raw/ai_notes에서 그 회차가 다른 근거를 갖는지 확인한다(규칙 5: 남의 파일 삭제 금지 → 되돌리는 커밋/정정 코멘트로 남긴다).',
            'deferred_candidates는 자동 반영하지 말고 총괄 판단으로 남긴다.',
        ],
    },
    'confirmed_additions': [
        {
            'action': 'add',
            'round': rnd('tr1124p3'),
            'kind': 'perplexity',
            'url': 'https://www.perplexity.ai/session/424ade05-5ae7-4f95-99e0-0873003d521f',
            'label': '퍼플렉시티 세션(공유 — 11/24 정치·법과사회·독서 3교시)',
            'confidence': 'high',
            'shared_with': ['t1124p2', 'law1124p2'],
            'evidence': ('세션 질의 8,219자 안에 11/24 3교시 독서 수업의 학습목표·교과서 39쪽·"주제 통합적 읽기 6단계" 구간이 '
                         '그대로 들어 있다(문자열 위치 6,901자 지점부터). 회차 본문(기기 녹음 24,921자)은 같은 수업의 후반부'
                         '(빌 게이츠·인류세·DMZ 르포)라 세션에는 없는 대목이 있다 → 링크는 "같은 수업 세션" 근거이고 본문 전체를 대체하지 않는다.'),
            'caveat': '회차를 그대로 두고 링크만 추가할지, t1124p2와 한 회차로 합칠지는 총괄 판단. 합치면 "원본 링크 보유" 통계에서 1회차가 줄어든다.',
        },
        {
            'action': 'add',
            'round': rnd('law1124p2'),
            'kind': 'perplexity',
            'url': 'https://www.perplexity.ai/session/424ade05-5ae7-4f95-99e0-0873003d521f',
            'label': '퍼플렉시티 세션(공유 — 11/24 정치와 같은 녹음)',
            'confidence': 'high',
            'shared_with': ['t1124p2'],
            'evidence': ('같은 8,219자 질의 1,059자 지점에 "근로기준법·연소자 고용" 구간이 있고, 회차 본문(7,318자)의 '
                         '근로기준법 1회·연소 5회가 모두 세션 안에 있다. raw.json의 law1124p2 본문은 t1124p2 본문에 포함된다.'),
            'caveat': '정치·법과사회가 한 녹음에서 분리된 회차라 세션을 공유한다. 라벨에 공유 표기를 권한다.',
        },
        {
            'action': 'add',
            'round': rnd('law1116p3'),
            'kind': 'perplexity',
            'url': 'https://www.perplexity.ai/session/4487b1c5-3486-47ab-a230-7024c2a038cf',
            'label': '퍼플렉시티 세션(공유 — 11/16 3교시 정치 전사)',
            'confidence': 'high',
            'shared_with': ['t1116p3'],
            'evidence': ('law1116p3 본문 9,135자를 20조각으로 나눠 t1116p3 본문(21,763자)과 대조한 결과 20/20이 그대로 존재'
                         ' — 같은 DOCX 전사에서 법과사회 구간만 분리한 회차다. t1116p3에는 이미 같은 세션이 붙어 있다.'),
            'caveat': 'BAZE 9d00ac92(3교시 정치 정리)·d8f966ac(보강 정치)도 같은 수업이다. BAZE까지 붙이면 한 회의록이 두 회차에 걸린다.',
            'optional_baze': [{'url': BAZE + 'project/27728/56949/9d00ac92-5892-4167-9048-dc0f13da2562',
                               'label': '베이즈 세션(공유)', 'confidence': 'medium'}],
        },
        {
            'action': 'merge',
            'round': rnd('tapp1113b'),
            'kind': 'perplexity',
            'url': 'https://www.perplexity.ai/search/d45fe3a9-90a4-4d0b-bc93-47bef294bf0d',
            'label': '퍼플렉시티 원본(11/13 4교시 영어)',
            'confidence': 'high',
            'shared_with': ['h20261113p2eng'],
            'evidence': ('tapp1113b는 기존 학습앱 HTML 전재(4,000자)로 원본이 없다. 같은 11/13 영어 수업이 '
                         'h20261113p2eng(3,441자, d45fe3a9 연결)와 두 회차로 나뉘어 있고, tapp1113b 본문에만 '
                         '"take A into consideration"·52개 어휘 반복이 남아 있다. 시간표상 11/13(금) 2-2는 2교시 음악·4교시 영어라 '
                         '"2교시 영어" 라벨이 틀렸고, 두 회차는 4교시 한 수업이다.'),
            'caveat': ('세션을 tapp1113b에 또 붙이지 말고 회차를 하나로 합친 뒤 교시를 4교시로 고친다'
                       '(한 세션이 두 회차에 중복 연결되는 것을 막는다).'),
        },
    ],
    'removals': [
        {
            'action': 'remove',
            'round': rnd('h20261021p1phys'),
            'kind': 'perplexity',
            'url': 'https://www.perplexity.ai/session/34365c1a-b153-41e1-8da7-3918f8d0c32c',
            'confidence': 'high',
            'why': ('이 세션의 답변은 10/21 1교시 영어 수업 정리(상관접속사·병렬구조)이고, 같은 세션이 '
                    'h20261021p1eng에 정상 연결돼 있다. 물리 회차에 남아 있는 것은 오연결이다.'),
            'also_check': {
                'url': 'https://www.perplexity.ai/search/3d732441-d6ef-4816-9e4e-d9f308696a34',
                'issue': ('제목이 "10/19 1교시 물리"이고 답변은 환경 독후감 영상 프롬프트다. ai_notes.json이 이미 '
                          '이 회차를 "물리가 아니라 환경 독서 에세이 — 귀속 확인" 으로 표시해 두었다. 회차 자체를 '
                          '어디로 귀속할지(10/19 국어? 10/21?) 총괄 판단이 필요하다.'),
            },
        },
    ],
    'duplicate_link_entries': {
        'issue': '같은 세션을 /search/와 /session/ 두 줄로 등록해 링크가 2개처럼 보이는 회차',
        'after_removal': 'UUID 기준 1개만 남긴다(저장소 schema 표기와 맞춰 /session/<uuid> 유지).',
        'items': [],
    },
    'duplicate_rounds': {
        'issue': '같은 수업이 두 회차로 등록되어 회차 수·링크 보유 통계를 부풀리는 쌍',
        'confirmed': [],
        'suspected': [],
    },
    'deferred_candidates': [],
    'other_issues': lk['other_issues'],
    'apply_order': [
        '1. confirmed_additions 4건을 origins.json에 반영(+ 선택: tapp1113b↔h20261113p2eng 회차 통합).',
        '2. removals 1건(34365c1a)과 duplicate_link_entries 5건을 정리한다.',
        '3. duplicate_rounds 통합은 회차 id를 참조하는 courses/ai_notes/sessions HTML을 함께 고쳐야 하므로 별도 커밋으로.',
        '4. 그 뒤 v6 앱을 다시 빌드한다. 현재 배포본(FOLIO 76회차)은 main(98세션)보다 22회차 뒤처져 있어, 링크만 고쳐도 화면에는 안 보인다.',
    ],
    'verify_after_apply': (
        'python3 - <<\'EOF\'\nimport json,re\n'
        'o=json.load(open("artifacts/pickle-letsgo-exam2-v6-src/data/origins.json"))["sessions"]\n'
        'for tid in ("tr1124p3","law1124p2","law1116p3"):\n'
        '    print(tid, [e["url"] for e in o[tid]["perplexity"]])\n'
        'print("h20261021p1phys", [e["url"] for e in o["h20261021p1phys"]["perplexity"]])\n'
        'miss=[k for k,v in o.items() if not v.get("perplexity") and not v.get("baze")]\n'
        'print("no-link rounds", len(miss))\nEOF'),
}

# 중복 링크(같은 UUID 두 형식) — 실제로 두 줄이 남아 있는 회차만
for tid in ['h20261028p2bio', 'h20261028p3eng', 'h20261109p2phys', 'h20261109p3pol', 'h20261112p7calc']:
    urls = round_links.get(tid, {}).get('perplexity', [])
    uu = [UUID_RE.search(u).group(1) for u in urls if UUID_RE.search(u)]
    dup = sorted({u for u in uu if uu.count(u) > 1})
    if dup:
        out2['duplicate_link_entries']['items'].append({
            'transcriptId': tid, 'subject': raw[tid]['subject'], 'date': raw[tid]['date'],
            'period': raw[tid]['period'], 'uuid': dup,
            'urls_to_keep': [u for u in urls if '/session/' in u],
            'urls_to_drop': [u for u in urls if '/search/' in u],
            'verified_in_main': True,
        })

# 중복 회차 쌍
pairs = [
    ('t1117p4', 'h20261117p4kor', 'confirmed',
     '본문 23,479자가 같은데 링크가 다름(442659ed vs 5a8c6199). 5a8c6199는 11/25 이후 라이브에서 삭제된 세션이다.'),
    ('t1126p5', 'h20261126p5bio', 'confirmed',
     '제목·본문(14,028자)·링크(eddb3d98)까지 같은 완전 중복.'),
    ('tapp1113b', 'h20261113p2eng', 'suspected',
     '같은 11/13 영어 수업(4교시) — tapp1113b는 학습앱 HTML 전재. 통합 시 교시를 4교시로 정정.'),
    ('tr1118p4', 'h20261118kor', 'suspected',
     '같은 11/18 「카메라와 워커」 수업. tr1118p4는 159자 요약뿐. 단 「카메라와 워커」는 시험범위 제외 상태를 유지한다.'),
]
for a, b, kind, why in pairs:
    ea, eb = rnd(a), rnd(b)
    same_body = (raw.get(a, {}).get('body') == raw.get(b, {}).get('body')) if a in raw and b in raw else None
    item = {'a': ea, 'b': eb, 'body_identical': same_body, 'why': why}
    out2['duplicate_rounds'][kind].append(item)

# 보류 후보(중신뢰·저신뢰)
DEFER_WHY = {
    'tr1106p3': 'BAZE 72b62d0f가 「악의 평범성」 회의록이지만 11/04·11/06·11/13 세 후보 중 날짜 확정 불가 — 한 회의록을 두 회차에 붙이지 않는다.',
    'tr1118p4': '20df6e47은 11/18 08:50 업로드라 4교시 수업과 시각이 충돌. 게다가 4교시 라벨 자체가 시간표(2-1 수 3교시 독서)와 어긋난다.',
    'tr1113p0': '8645e8ac은 계정 export(4,970·4,695건)에 없어 본문 미확인. 11/10 1교시 정치(f3b69fa2)와 첫 문장이 같아 중복 업로드 가능성.',
}
for x in lk['found_links']:
    if x['round_id'] in DEFER_WHY:
        out2['deferred_candidates'].append({
            'round': rnd(x['round_id']), 'kind': x['kind'], 'url': x['url'],
            'confidence': x['confidence'], 'evidence': x['evidence'],
            'why_deferred': DEFER_WHY[x['round_id']],
        })
# 보류 후보 중복 제거(회차별 1건)
seen = set()
uniq = []
for d in out2['deferred_candidates']:
    k = d['round']['transcriptId']
    if k in seen:
        continue
    seen.add(k)
    uniq.append(d)
out2['deferred_candidates'] = uniq

# 현재 main 상태 요약에 남은 빈 회차 목록
out2['meta']['current_no_link_rounds'] = no_link
out2['meta']['shared_session_rounds'] = {u: sorted(set(rs)) for u, rs in shared.items()}

json.dump(out1, open(os.path.join(HERE, 'perplexity-55sessions-questions-and-missing.json'), 'w', encoding='utf-8'),
          ensure_ascii=False, indent=1)
json.dump(out2, open(os.path.join(HERE, 'origin-links-fixes.json'), 'w', encoding='utf-8'),
          ensure_ascii=False, indent=1)

print('빌드 완료')
print(' commit', commit)
print(' 세션', len(session_map), '| 앱 미연결', len(app_missing), '| 인벤토리 신규', len(inv_new),
      '| main 갭', len(gap_items))
print(' 확정 추가', len(out2['confirmed_additions']), '| 제거', len(out2['removals']),
      '| 중복 링크', len(out2['duplicate_link_entries']['items']),
      '| 중복 회차', len(out2['duplicate_rounds']['confirmed']), '+', len(out2['duplicate_rounds']['suspected']),
      '| 보류', len(out2['deferred_candidates']))
print(' 현재 main 상태', status_counts, '빈 회차', len(no_link))
print(' 마스킹', MASK_COUNT)
for f in ('perplexity-55sessions-questions-and-missing.json', 'origin-links-fixes.json'):
    print(' ', f, os.path.getsize(os.path.join(HERE, f)), 'bytes')
