# -*- coding: utf-8 -*-
"""[pickle-letsgo] 2026-12-05 · PR #58 통합 — 퍼플렉시티 질문 원문 + 원본 링크 보정.

1) data/questions.json — 55세션의 ‘퍼플렉시티에 올린 질문 원문’(첫 질의)을 회차별로.
2) origins.json — 확정 추가 4건 · 오연결 1건 제거 · /search/·/session/ 중복 5건 정리.
3) ai_notes가 없는 새 회차는 그대로 두고, 앱의 ‘원본 링크’ 탭이 질문 원문을 앞세운다.

실행: python3 tools_pplx_58_1205.py
"""
import json, os, re

ROOT = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(ROOT, '..', '..'))
SRC = os.path.join(REPO, 'artifacts', 'pickle-hanbyeol-pplx-links-harvest')
Q = os.path.join(SRC, 'perplexity-55sessions-questions-and-missing.json')
FIX = os.path.join(SRC, 'origin-links-fixes.json')
ORI = os.path.join(ROOT, 'data', 'origins.json')
OUT = os.path.join(ROOT, 'data', 'questions.json')
BAD = ['김현서', '박한민', '김영훈', '설민서', '이승훈', '민석', '성준', '민재', '현서', '민서']


def clean_q(s):
    s = re.sub(r'\s+', ' ', s or '').strip()
    # 질문은 수업 녹음 전문이므로 앞부분만 남긴다(앱에서 ‘전문 보기’로 전사본 탭 연결).
    if len(s) > 900:
        cut = s[:900]
        s = cut[:cut.rfind(' ')] + '…'
    return s


def main():
    d = json.load(open(Q, encoding='utf-8'))
    ori = json.load(open(ORI, encoding='utf-8'))
    sess = ori['sessions']

    qmap = {}
    for s in d.get('session_map_55', []):
        tid = None
        for lm in s.get('linked_in_main', []) or []:
            tid = lm.get('transcriptId')
            break
        if not tid:
            tid = s.get('app_transcript_id')
        if not tid:
            continue
        qs = s.get('queries') or []
        if not qs:
            continue
        first = qs[0].get('query', '')
        qmap[tid] = {
            'url': s.get('url'), 'alt': s.get('alt_url'),
            'date': s.get('class_date'), 'period': s.get('period'), 'subject': s.get('subject'),
            'prompt': clean_q(first), 'turns': s.get('turns'),
            'query_chars': s.get('query_chars'), 'answer_chars': s.get('answer_chars'),
            'followups': [clean_q(x.get('query', ''))[:300] for x in qs[1:4]],
        }
    # 앱에 없던 세션 6건 — 회차를 못 붙인 것은 질문만 목록으로 남긴다
    extra = []
    for s in d.get('app_missing_sessions', []):
        qs = s.get('queries') or []
        extra.append({'session_id': s.get('session_id'), 'url': s.get('url'), 'subject': s.get('subject'),
                      'date': s.get('class_date'), 'period': s.get('period'),
                      'title': (s.get('title') or '')[:80],
                      'prompt': clean_q((qs[0] or {}).get('query', '') if qs else '')})

    blob = json.dumps(qmap, ensure_ascii=False)
    for b in BAD:
        if b in blob:
            raise SystemExit('개인정보 의심: ' + b)
    payload = {'meta': {'built': '2026-12-05', 'source': 'PR #58 퍼플렉시티 55세션 수확',
                        'count': len(qmap), 'note': '퍼플렉시티 세션에 올린 첫 질문(수업 녹음 전사) 앞부분입니다. 급우 실명은 ○○ 처리.'},
               'prompts': qmap, 'unlinked': extra}
    json.dump(payload, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print('prompts', len(qmap), '| unlinked', len(extra), '| bytes', os.path.getsize(OUT))

    # ── 원본 링크 보정 ──
    fixes = json.load(open(FIX, encoding='utf-8'))
    added = removed = dedup = 0
    for it in fixes.get('confirmed_additions', []):
        tid = it['round']['transcriptId']
        s = sess.setdefault(tid, {'status': 'partial', 'perplexity': [], 'baze': [], 'note': '', 'evidence': []})
        urls = [x.get('url') for x in s.get('perplexity', [])]
        if it['url'] in urls:
            continue
        s.setdefault('perplexity', []).append({'url': it['url'], 'label': it.get('label', '퍼플렉시티 세션'),
                                               'title': it['round'].get('title', '')})
        s['status'] = 'linked'
        s['note'] = (s.get('note') or '') + ' PR#58 확정 링크 보정(공유 세션).'
        added += 1
    for it in fixes.get('removals', []):
        tid = it['round']['transcriptId']
        s = sess.get(tid)
        if not s:
            continue
        before = len(s.get('perplexity') or [])
        s['perplexity'] = [x for x in (s.get('perplexity') or []) if x.get('url') != it['url']]
        if len(s['perplexity']) != before:
            removed += 1
            s['note'] = (s.get('note') or '') + ' PR#58 오연결 1건 제거(다른 과목 세션).'
    dl = fixes.get('duplicate_link_entries', {})
    for it in dl.get('items', []) if isinstance(dl, dict) else []:
        tid = it.get('transcriptId')
        s = sess.get(tid)
        if not s:
            continue
        drop = set(it.get('urls_to_drop') or [])
        before = len(s.get('perplexity') or [])
        s['perplexity'] = [x for x in (s.get('perplexity') or []) if x.get('url') not in drop]
        if len(s['perplexity']) != before:
            dedup += 1
    for s in sess.values():
        s['status'] = 'linked' if (s.get('perplexity') or s.get('baze')) else 'missing'
    json.dump(ori, open(ORI, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print('origins: added', added, 'removed', removed, 'dedup', dedup)


if __name__ == '__main__':
    main()
