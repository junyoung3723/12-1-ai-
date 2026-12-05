#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""8단 인포그래픽(105회차 × 8장 = 840장) 조립기 — data/infographics8.json

1~4장은 기존 data/infographics4.json의 저작 카드(문구 그대로)에 SVG 도식을 더하고,
5~8장(COMPARE·KEYWORDS·SOLVE FLOW·CHECKLIST)은 회차별 AI 해설·기존 카드·선생님 코멘트·
전사본에서 뽑은 실제 문장으로 새로 쓴다.

사용:
  python3 tools_build_info8_1206.py            # 조립 + 검증 + 쓰기
  python3 tools_build_info8_1206.py --check    # 검증만
  python3 tools_build_info8_1206.py --sample h20261019kor   # 한 회차 카드 미리보기
"""
import json, os, re, sys, hashlib, unicodedata

ROOT = os.path.dirname(os.path.abspath(__file__))
D = os.path.join(ROOT, 'data')
OUT = os.path.join(D, 'infographics8.json')
PAIRS_PATH = os.path.join(D, 'info8_pairs.json')
OVERRIDE_PATH = os.path.join(D, 'info8_compare_override.json')
OVERRIDE = json.load(open(OVERRIDE_PATH, encoding='utf-8')) if os.path.exists(OVERRIDE_PATH) else {}

TYPES = ['concept', 'process', 'matrix', 'trap_check', 'compare', 'keywords', 'solve_flow', 'checklist']
TITLES = {
    'concept': '개념 정의 및 핵심 심볼',
    'process': '3단계 인과 메커니즘 흐름도',
    'matrix': '시험 출제 4분면 매트릭스',
    'trap_check': '함정 방지 체크리스트 & 꿀팁',
    'compare': '핵심 개념 비교·대비표',
    'keywords': '빈출 서술형·필수 키워드 네트워크',
    'solve_flow': '1분 실전 풀이 알고리즘·판단 순서도',
    'checklist': '시험 직전 30초 최종 암기·자가점검 스코어카드',
}

# ---------------------------------------------------------------- text helpers
STOP = set('''그리고 그래서 그런데 하지만 그러나 우리 저는 제가 이거 그거 저거 여기 거기 때로 때문 경우
사람 친구 선생님 학생 수업 시험 문제 정답 오답 내용 부분 다음 이번 지금 오늘 내일 어제 시간 공부
그것 이것 저것 어떻게 무엇 왜 어떤 이런 그런 저런 하나 둘 셋 것 수 등 및 밑 줄 글자 말 표현 문장
때문에 그러면 그렇게 이렇게 저렇게 아주 매우 정말 진짜 조금 많이 다시 또한 그리고서'''.split())

SENT_SPLIT = re.compile(r'(?<=[.!?])\s+|\n+')


def strip_tags(s):
    s = re.sub(r'<[^>]+>', '', str(s or ''))
    s = s.replace('&lt;', '<').replace('&gt;', '>').replace('&amp;', '&')
    return re.sub(r'\s+', ' ', s).strip()


def sentences(text):
    out = []
    for part in SENT_SPLIT.split(strip_tags(text)):
        p = part.strip(' .,·—')
        p = re.sub(r'^[-•·\s]+', '', p)
        if len(p) >= 8:
            out.append(p if p.endswith(('.', '?', '!', '다', '요')) else p + '.')
    return out


def clip(s, n, ellipsis='…'):
    """문장을 단어/구 경계에서 자른다."""
    s = re.sub(r'\s+', ' ', strip_tags(s)).strip()
    if len(s) <= n:
        return s
    cut = s[:n]
    for sep in [' — ', ' · ', ', ', ' → ', ' ']:
        i = cut.rfind(sep)
        if i >= n * 0.45:
            return cut[:i].rstrip(' ,—·') + ellipsis
    return cut.rstrip() + ellipsis


def clause(s, n=30):
    """첫 절만 — 쉼표·대시·괄호 앞."""
    s = re.sub(r'\s+', ' ', strip_tags(s)).strip()
    for sep in [' — ', ' · ', ', ', ' → ', ' (']:
        i = s.find(sep)
        if 6 <= i <= n:
            return s[:i].strip()
    return clip(s, n)


def ko_len(s):
    return len(re.sub(r'<[^>]+>', '', s or ''))


def wrap(text, width):
    """SVG용 2줄 줄바꿈(한글 폭 기준)."""
    text = re.sub(r'\s+', ' ', strip_tags(text)).strip()
    if len(text) <= width:
        return [text]
    mid = min(width, len(text))
    cut = text.rfind(' ', int(width * 0.4), mid)
    if cut < 0:
        cut = mid
    a, b = text[:cut].strip(), text[cut:].strip()
    if len(b) > width:
        b = b[:width - 1].rstrip() + '…'
    return [a, b]


def svg_text(x, y, s, cls='', size=11, anchor='start', weight=None, extra=''):
    st = 'font-size:%dpx' % size
    if weight:
        st += ';font-weight:%s' % weight
    return ('<text x="%d" y="%d" text-anchor="%s" class="%s" style="%s" fill="%s"%s>%s</text>'
            % (x, y, anchor, cls, st, 'var(--ink)' if 'muted' not in cls else 'var(--ink3)', extra, esc(s)))


def josa(word, kind):
    """받침에 따라 조사를 고른다 — kind: '와과' | '은는' | '이가' | '을를'."""
    w = re.sub(r'[^가-힣A-Za-z0-9]', '', str(word))
    bat = False
    if w:
        ch = w[-1]
        if '가' <= ch <= '힣':
            bat = (ord(ch) - 0xAC00) % 28 != 0
        elif ch.isdigit():
            bat = int(ch) in (0, 1, 3, 6, 7, 8)
    if kind == '와과':
        return '과' if bat else '와'
    if kind == '은는':
        return '은' if bat else '는'
    if kind == '이가':
        return '이' if bat else '가'
    if kind == '을를':
        return '을' if bat else '를'
    return ''


def esc(s):
    return (str(s or '').replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')
            .replace('"', '&quot;'))


def seed_of(*parts):
    h = hashlib.sha1(('|'.join(str(p) for p in parts)).encode('utf-8')).hexdigest()
    return int(h[:8], 16), int(h[8:12], 16)


# ------------------------------------------------------------------ 입력 로드
def load():
    raw = json.load(open(os.path.join(D, 'raw.json'), encoding='utf-8'))
    ai = json.load(open(os.path.join(D, 'ai_notes.json'), encoding='utf-8'))
    cm = json.load(open(os.path.join(D, 'comments.json'), encoding='utf-8'))['comments']
    i4 = json.load(open(os.path.join(D, 'infographics4.json'), encoding='utf-8'))
    pairs = json.load(open(PAIRS_PATH, encoding='utf-8'))
    return raw, ai, cm, i4, pairs


def lecture_material(tid, raw, ai, cm, i4):
    """회차별 텍스트 묶음 — 카드 1~8의 재료."""
    t = next(x for x in raw['transcripts'] if x['id'] == tid)
    a = ai.get(tid, {}) or {}
    cards = i4['cards'].get(tid, [])
    texts = []
    for key in ('line', 'concept'):
        if a.get(key):
            texts.append(a[key])
    for key in ('points', 'traps', 'memo'):
        texts.extend(a.get(key) or [])
    for c in cards:
        for v in c.values():
            if isinstance(v, str):
                texts.append(v)
            elif isinstance(v, list):
                texts.extend(x for x in v if isinstance(x, str))
            elif isinstance(v, dict):
                texts.extend(str(x) for x in v.values())
    body = strip_tags(a.get('concept') or '') or ''
    sents = []
    for x in texts:
        sents.extend(sentences(x))
    comments = [c for c in cm if c.get('lec') == tid]
    return t, a, cards, sents, comments


# ------------------------------------------------------------------ 05 COMPARE
def pick_pair(tid, t, a, cards, pairs):
    corpus = ' '.join([t['title'], a.get('line', ''), a.get('concept', '')]
                      + (a.get('points') or []) + (a.get('traps') or []) + (a.get('memo') or [])
                      + [json.dumps(c, ensure_ascii=False) for c in cards])
    cands = pairs.get(t['subject'], [])
    best, bs = None, -1
    for p in cands:
        ca = corpus.count(p['a'])
        cb = corpus.count(p['b'])
        if ca == 0 or cb == 0:
            continue
        s = min(ca, 3) + min(cb, 3) + (2 if p['a'] in t['title'] else 0) + (2 if p['b'] in t['title'] else 0)
        s += 0.5 * min(ca + cb, 6)
        if s > bs:
            best, bs = p, s
    return best, bs


def scene_for(sents, term, avoid=''):
    """term이 실제로 등장하는 회차 문장 하나 — 너무 길거나 딱딱한 문장, 이미 쓴 문장은 뒤로."""
    best, bi = None, 1e9
    for s in sents:
        if term not in s or len(s) < 14 or s == avoid or (avoid and avoid[:30] in s):
            continue
        i = s.find(term)
        score = i + (0 if 25 <= len(s) <= 120 else 60) + (40 if s.startswith('이 ') else 0)
        if score < bi:
            best, bi = s, score
    if not best:
        return ''
    best = re.sub(r'^Step\s*\d+:\s*', '', best)
    return clip(best, 74)


def compare_card(tid, t, a, cards, sents, pairs, override=None):
    p, score = pick_pair(tid, t, a, cards, pairs)
    if override:
        A, B = override
        found = next((x for x in pairs.get(t['subject'], []) if x['a'] == A and x['b'] == B), None)
        found = found or next((x for x in pairs.get(t['subject'], []) if {x['a'], x['b']} == {A, B}), None)
        if found:
            p = dict(found)
            if found['a'] != A:   # 순서만 뒤집힌 경우
                p = {'a': A, 'b': B, 'a_def': found['b_def'], 'b_def': found['a_def'],
                     'a_cond': found['b_cond'], 'b_cond': found['a_cond']}
        else:
            p = {'a': A, 'b': B, 'a_def': '%s — 이 회차에서 먼저 설명한 쪽' % A,
                 'b_def': '%s — 이 회차에서 대비해 설명한 쪽' % B,
                 'a_cond': '%s 쪽 조건인가' % A, 'b_cond': '%s 쪽 조건인가' % B}
    if not p:
        # 대비쌍이 없으면 카드 1의 두 키워드로 만든다 — 그래도 회차 고유 문장을 쓴다.
        kw = keywords_of(tid, t, a, cards, sents, 2)
        if len(kw) < 2:
            kw = [{'k': '핵심 개념', 'd': ''}, {'k': '예외 조건', 'd': ''}]
        p = {'a': kw[0]['k'], 'b': kw[1]['k'], 'a_def': kw[0]['d'] or '이 회차의 중심 개념',
             'b_def': kw[1]['d'] or '중심 개념과 갈리는 조건', 'a_cond': '중심 개념에 해당하는가',
             'b_cond': '조건이 달라지는가'}
    A, B = p['a'], p['b']
    def scene_any(term, avoid=''):
        cands = [term] + [t for t in re.split(r'\s+|·|/|-', term) if len(t) >= 2]
        if len(term) >= 4:
            cands.append(term[:2])
        for t in cands:
            got = scene_for(sents, t, avoid=avoid)
            if got:
                return got
        return ''
    scene_a = scene_any(A) or p['a_def']
    scene_b = scene_any(B, avoid=scene_a) or p['b_def']
    pts = (a.get('points') or []) + (a.get('traps') or [])
    exam = ''
    for s in pts:
        if A in s or B in s:
            exam = clip(s, 70)
            break
    if not exam:
        exam = clip(a.get('line') or (pts[0] if pts else p['a_cond']), 70)
    hook = (a.get('line') or '').rstrip('.')
    rows = [
        {'k': '정의', 'a': p['a_def'], 'b': p['b_def']},
        {'k': '갈림 기준', 'a': p['a_cond'], 'b': p['b_cond']},
        {'k': '이 수업의 장면', 'a': scene_a, 'b': scene_b},
    ]
    content = ('‘%s’%s ‘%s’%s 반대말이 아니라 판단 기준이 다른 두 개념이다. 이 회차는 “%s”로 요약된다. '
               '표의 ‘갈림 기준’ 한 줄로 두 개념을 가르고, ‘이 수업의 장면’으로 실제 문장에 붙여 확인한다. %s'
               % (A, josa(A, '와과'), B, josa(B, '은는'), hook, exam))
    return {
        'card_no': 5, 'type': 'compare', 'title': TITLES['compare'],
        'a': A, 'b': B, 'rows': rows, 'content': content, 'exam': exam,
        'verdict': '%s%s %s%s 바꿔 놓은 선택지가 이 회차의 대표 오답이다.' % (A, josa(A, '와과'), B, josa(B, '을를')),
        'svg': svg_compare(A, B, rows, tid),
    }


# ----------------------------------------------------------------- 06 KEYWORDS
GEN = set('시험 문제 정답 오답 수업 내용 부분 다음 이번 오늘 지금 우리 여러 가지 경우 때로 이것 그것 저것 하는 반드시 관계 비교 설명 예시 속성 2가지 대안의 당하는 보통 정도'.split())


VOCAB = None


def build_vocab(ai, i4, pairs):
    """105회차 <b> 강조어 + 대비쌍 이름 + 작품명 — 과목 도메인 용어 사전."""
    terms = {}
    for tid, a in ai.items():
        blob = a.get('concept', '') + ' ' + ' '.join(a.get('points') or []) + ' ' + ' '.join(a.get('traps') or [])
        for b in re.findall(r'<b>(.*?)</b>', blob):
            t = strip_tags(b).strip(' .,:;·')
            if 2 <= len(t) <= 14 and t.count(' ') <= 1 and not re.search(r'(다|요|는데|지만)$', t):
                terms[t] = 1
    for subj, ps in pairs.items():
        if not isinstance(ps, list):
            continue
        for pr in ps:
            for k in (pr['a'], pr['b']):
                if 2 <= len(k) <= 14:
                    terms[k] = 1
    for tid, m in i4['lectures'].items():
        for q in re.findall(r'[「『](.*?)[」』]', m['title']):
            if 2 <= len(q) <= 14:
                terms[q] = 1
    return terms


def keyword_candidates(t, a, cards, pairs, vocab=None):
    cand = {}
    texts = [a.get('line', ''), a.get('concept', '')] + (a.get('points') or []) + (a.get('traps') or []) + (a.get('memo') or [])
    cardtext = ' '.join(json.dumps(c, ensure_ascii=False) for c in cards)
    corpus = ' '.join(texts) + ' ' + cardtext

    def add(term, bonus=0):
        term = strip_tags(term).strip(' .,:;·「」[]()‘’“”')
        term = re.sub(r'\s+', ' ', term)
        if not (2 <= len(term) <= 14) or term in GEN or term in STOP:
            return
        if term.count(' ') > 1 or re.search(r'(다|요|는데|지만|면서|면)$', term):
            return
        if ' ' in term and re.search(r'(하는|되는|한|된|인|던|할|될)$', term):
            return
        c = corpus.count(term)
        if c == 0:
            return
        cand[term] = max(cand.get(term, 0), c * 2 + bonus)

    for b in re.findall(r'<b>(.*?)</b>', corpus):
        add(b, 4)
    for q in re.findall(r'[「『](.*?)[」』]', corpus):
        add(q, 2)
    for pr in pairs.get(t['subject'], []):
        for k in (pr['a'], pr['b']):
            add(k, 5)
    for c in cards[:1]:
        for q in re.findall(r"['‘’\"](.*?)['‘’\"]", c.get('symbol', '')):
            add(q, 1)
    # 과목 도메인 사전 — 회차에 실제로 나온 전문용어
    for term in (vocab or {}):
        if term in GEN or term in STOP or len(term) < 2:
            continue
        if re.search(r'(다|요|는데|지만|면서|면)$', term) or term.count(' ') > 1:
            continue
        if term in corpus:
            cand[term] = max(cand.get(term, 0), corpus.count(term) * 2 + 3 + len(term) * 0.4
                             + (5 if term in t['title'] else 0))
    # 마지막 보충: 같은 회차의 명사 후보(조사로 끝나는 조각 제외)
    for w in re.findall(r'[가-힣]{3,8}', corpus):
        if w in STOP or w in GEN or re.search(r'(가|이|은|는|을|를|에|의|로|와|과|도|만|서|며|고|다|요|면)$', w):
            continue
        cand[w] = cand.get(w, 0) + 1
    return cand


def gloss_for(term, sents, used):
    """키워드 한 줄 뜻 — term이 단어 경계로 들어간 회차 문장에서 잘라 쓴다. 같은 문장 재사용 금지."""
    pat = re.compile(r'(?<![가-힣A-Za-z])' + re.escape(term))
    best, bs = '', -1e9
    for s in sents:
        m = pat.search(s)
        if not m or s in used:
            continue
        i = m.start()
        tail = s[i:]
        tail = re.split(r'(?<=[다요])\.|,\s|;\s', tail)[0]
        if len(tail.strip(' .,')) < len(term):
            continue
        score = 14 - abs(len(tail) - 32) / 8
        if i == 0:
            score += 4
        if re.match(r'^' + re.escape(term) + r'(은|는|이|가|이란|란|라는|의|:|=)', tail):
            score += 5
        score -= len(tail) * 0.03
        if score > bs:
            best, bs = tail, score
    if not best:
        for s in sents:
            m = pat.search(s)
            if m and s not in used:
                best = s[m.start():]
                break
    best = clip(best, 44)
    # 괄호·따옴표가 잘린 경우 정리
    for op, cl in [('(', ')'), ('[', ']'), ('“', '”'), ('‘', '’')]:
        if best.count(op) > best.count(cl):
            best = best[:best.rfind(op)].strip()
    best = best.strip(' “”‘’()[]·,')
    return best or term


def keywords_of(tid, t, a, cards, sents, n=6):
    _, pairs = load_pairs()
    cand = keyword_candidates(t, a, cards, pairs, VOCAB)
    ranked = sorted(cand.items(), key=lambda kv: (-kv[1], -len(kv[0])))
    picked, used = [], set()

    def take(strict=True):
        for term, sc in ranked:
            if len(picked) >= n:
                break
            if sc < (2 if strict else 1):
                break
            if any(p['k'] == term or term in p['k'] or p['k'] in term for p in picked):
                continue
            if any(p['k'] == term for p in picked):
                continue
            d = gloss_for(term, sents, used)
            d = d.strip(' “”‘’()[]·,')
            if strict and len(d) <= len(term) + 3:
                continue
            if len(d) <= len(term):
                continue
            picked.append({'k': term, 'd': d})
            for s2 in sents:
                if term in s2 and s2 not in used:
                    used.add(s2)
                    break
    take(True)
    if len(picked) < n:
        take(False)
    return picked


def keywords_card(tid, t, a, cards, sents):
    kws = keywords_of(tid, t, a, cards, sents, 6)
    center = OVERRIDE.get(tid, [None])[0] or (kws[0]['k'] if kws else t['subject'])
    links = [[i, i + 1, ['→', '⇒', '↔'][i % 3]] for i in range(len(kws) - 1)]
    chain = ' → '.join(k['k'] for k in kws[:4])
    return {
        'card_no': 6, 'type': 'keywords', 'title': TITLES['keywords'],
        'keywords': kws, 'links': links, 'chain': chain,
        'content': ('이 회차에서 서술형에 바로 쓸 수 있는 말 %d개를 골랐다. 답안에는 %s 순서로 넣고, '
                    '각 말은 정의 한 줄과 함께 외운다.' % (len(kws), chain or '중심 개념')),
        'svg': svg_keywords(kws, center, tid),
    }


# ---------------------------------------------------------------- 07 SOLVE FLOW
def flow_card(tid, t, a, cards, c3, c4, c2):
    q = c3.get('quadrants') or {}
    traps = [clean_trap(x) for x in (c4.get('traps') or [])]
    memo = [strip_tags(x) for x in (a.get('memo') or [])]
    pts = [strip_tags(x) for x in (a.get('points') or [])]
    mech = [re.sub(r'^Step\s*\d+:\s*', '', strip_tags(x)) for x in (c2.get('steps') or [])]
    steps = [
        {'k': '유형', 't': clause(q.get('Q1', pts[0] if pts else '문항 유형 확인'), 30)},
        {'k': '조건', 't': clause(q.get('Q2', traps[0] if traps else '조건 표시'), 30)},
        {'k': '적용', 't': clause(mech[1] if len(mech) > 1 else (pts[1] if len(pts) > 1 else ''), 30)},
        {'k': '검산', 't': clause(traps[0] if traps else (memo[0] if memo else ''), 30)},
        {'k': '답안', 't': clause(memo[0] if memo else (q.get('Q4') or ''), 30)},
    ]
    if not steps[2]['t']:
        steps[2]['t'] = clause(q.get('Q3', ''), 30) or '개념 적용'
    decision = {'q': '함정 신호?', 'yes': '검산 칸으로', 'no': '답안 확정'}
    return {
        'card_no': 7, 'type': 'solve_flow', 'title': TITLES['solve_flow'],
        'steps': steps, 'decision': decision, 'limit': '1분',
        'content': ('시험에서 이 회차 문제를 만나면 위에서부터 1분 안에 훑는다. 유형 → 조건 → 적용에서 '
                    '멈추지 말고, 함정 신호가 보이면 검산으로 내려가 한 번 더 확인한다.'),
        'svg': svg_flow(steps, decision, tid),
    }


# ---------------------------------------------------------------- 08 CHECKLIST
def checklist_card(tid, t, a, c4, comments):
    items = []
    for x in (a.get('memo') or []):
        s = strip_tags(x)
        if len(s) > 4:
            items.append({'t': clip(s, 54), 'src': '암기'})
    for x in (c4.get('traps') or []):
        s = clean_trap(x)
        if len(s) > 4:
            items.append({'t': clip('확인: ' + s, 54), 'src': '함정'})
    for c in comments[:2]:
        if c.get('clean'):
            items.append({'t': clip(c['clean'], 54), 'src': '선생님'})
    for x in (a.get('points') or []):
        if len(items) >= 6:
            break
        s = strip_tags(x)
        if len(s) > 4:
            items.append({'t': clip(s, 54), 'src': '포인트'})
    items = items[:6]
    while len(items) < 5:
        items.append({'t': '이 회차 전사본에서 헷갈린 문장 다시 읽기', 'src': '복습'})
    return {
        'card_no': 8, 'type': 'checklist', 'title': TITLES['checklist'],
        'items': items,
        'note': '30초 요약: ' + clip(a.get('line') or t['title'], 58),
        'content': ('시험 직전 이 카드만 보고 넘긴다. %d개 중 5개 이상에 체크되면 이 회차는 마무리, '
                    '3개 이하면 1번(개념) 카드로 돌아간다.' % len(items)),
        'svg': svg_checklist(items, tid),
    }


# ================================================================== SVG (8종)
def svg_open(w, h, label, tid):
    return ('<svg class="if8-svg" viewBox="0 0 %d %d" role="img" aria-label="%s" '
            'preserveAspectRatio="xMidYMid meet" data-t="%s">' % (w, h, esc(label), esc(tid)))


def arrow_defs(mid):
    return ('<defs><marker id="a%s" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" '
            'orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="var(--ink3)"/></marker></defs>' % mid)


def svg_concept(term, keyword_names, symbol, tid):
    s1, s2 = seed_of(tid, 'concept')
    W, H = 640, 214
    cx, cy = (306, 96) if s2 % 2 else (320, 96)
    variant = s1 % 3
    pts = {
        0: [(96, 92), (544, 92), (320, 26), (320, 166)],
        1: [(118, 40), (522, 40), (118, 150), (522, 150)],
        2: [(92, 96), (548, 48), (548, 144), (320, 22)],
    }[variant]
    out = [svg_open(W, H, '%s 개념 도식' % term, tid)]
    out.append('<circle cx="%d" cy="%d" r="30" fill="var(--g)" opacity=".07"/>' % (cx, cy))
    out.append('<circle cx="%d" cy="%d" r="46" fill="var(--surface2)" stroke="var(--g)" stroke-width="1.8"/>' % (cx, cy))
    for i, line in enumerate(wrap(term, 6)[:2]):
        out.append(svg_text(cx, cy - 2 + i * 15, line, 'if8-svg-c', 13.5, 'middle', '700'))
    out.append(svg_text(cx, cy + 32, '중심 개념', 'muted', 8))
    for i, (x, y) in enumerate(pts):
        if i >= len(keyword_names):
            break
        out.append('<line x1="%d" y1="%d" x2="%d" y2="%d" stroke="var(--line2)" stroke-width="1.2" stroke-dasharray="4 4"/>'
                   % (cx, cy, x, y))
        w = 122
        out.append('<rect x="%d" y="%d" width="%d" height="30" rx="9" fill="var(--surface)" stroke="var(--line)"/>'
                   % (x - w // 2, y - 15, w))
        for j, line in enumerate(wrap(keyword_names[i], 9)[:2]):
            out.append(svg_text(x + 6, y - 3 + j * 11, line, 'if8-svg-k', 9.4, 'middle'))
        out.append('<circle cx="%d" cy="%d" r="2.8" fill="var(--g)"/>' % (x - w // 2 + 8, y))
    if symbol:
        for j, line in enumerate(wrap(symbol, 54)[:2]):
            out.append(svg_text(16, H - 22 + j * 12, line, 'if8-svg-m', 8.6))
    out.append('</svg>')
    return ''.join(out)


def svg_process(steps, tid):
    s1, _ = seed_of(tid, 'process')
    W, H = 640, 178
    labels = []
    for s in steps[:3]:
        body = re.sub(r'^Step\s*\d+:\s*', '', strip_tags(s))
        labels.append(wrap(clause(body, 32), 18))
    out = [svg_open(W, H, '3단계 메커니즘', tid), arrow_defs('p')]
    xs = [16, 231, 446]
    for i, x in enumerate(xs):
        out.append('<rect x="%d" y="44" width="178" height="86" rx="12" fill="var(--surface2)" stroke="var(--line)"/>' % x)
        out.append('<rect x="%d" y="44" width="178" height="4" rx="2" fill="var(--g)" opacity="%s"/>'
                   % (x, ['.95', '.7', '.45'][(i + s1) % 3]))
        out.append('<circle cx="%d" cy="66" r="11" fill="var(--g)"/>' % (x + 20))
        out.append(svg_text(x + 20, 70, str(i + 1), 'if8-svg-n', 11, 'middle', '700'))
        for j, line in enumerate(labels[i][:2]):
            out.append(svg_text(x + 38, 70 + j * 15, line, 'if8-svg-t', 10.2))
        if i < 2:
            out.append('<line x1="%d" y1="87" x2="%d" y2="87" stroke="var(--ink3)" stroke-width="1.6" marker-end="url(#ap)"/>'
                       % (x + 179, xs[i + 1] - 4))
    out.append(svg_text(16, H - 10, '세 칸을 순서대로 — 원인 → 작용 → 결과', 'if8-svg-m', 8.6))
    out.append('</svg>')
    return ''.join(out)


def svg_matrix(q, tid):
    s1, _ = seed_of(tid, 'matrix')
    W, H = 640, 236
    out = [svg_open(W, H, '출제 4분면 매트릭스', tid)]
    x0, x1, y0, y1 = 104, 556, 32, 190
    xm, ym = 330, 111
    out.append('<rect x="%d" y="%d" width="%d" height="%d" rx="10" fill="var(--surface2)" stroke="var(--line)"/>'
               % (x0, y0, x1 - x0, y1 - y0))
    out.append('<line x1="%d" y1="%d" x2="%d" y2="%d" stroke="var(--line2)"/>' % (xm, y0, xm, y1))
    out.append('<line x1="%d" y1="%d" x2="%d" y2="%d" stroke="var(--line2)"/>' % (x0, ym, x1, ym))
    out.append(svg_text(x0, y1 + 20, '재인·암기', 'muted', 8.8))
    out.append(svg_text(x1, y1 + 20, '적용·추론', 'muted', 8.8, 'end'))
    out.append(svg_text(x0 - 8, y0 + 10, '서술', 'muted', 8.8, 'end'))
    out.append(svg_text(x0 - 8, y1 - 2, '단답', 'muted', 8.8, 'end'))
    cells = [('Q4', x0 + 10, y0 + 18), ('Q3', xm + 10, y0 + 18),
             ('Q1', x0 + 10, ym + 18), ('Q2', xm + 10, ym + 18)]
    for i, (qk, x, y) in enumerate(cells):
        lab = wrap(clause(q.get(qk, ''), 26), 23)
        out.append('<circle cx="%d" cy="%d" r="3" fill="var(--g)" opacity="%s"/>'
                   % (x + 4 + (s1 % 4), y - 4, ['.95', '.8', '.65', '.5'][i]))
        out.append(svg_text(x + 12, y, qk, 'if8-svg-q', 9.6, 'start', '700'))
        for j, line in enumerate(lab[:2]):
            out.append(svg_text(x, y + 15 + j * 12, line, 'if8-svg-t', 9.2))
    out.append(svg_text(16, H - 10, 'Q1 기초 확인 · Q2 사례 적용 · Q3 오답 함정 · Q4 서술 비교', 'if8-svg-m', 8.4))
    out.append('</svg>')
    return ''.join(out)


def svg_traps(pairs, tid):
    W = 640
    rows = pairs[:3]
    H = 54 + 50 * len(rows)
    out = [svg_open(W, H, '오답·정답 대비 도식', tid), arrow_defs('tr')]
    out.append(svg_text(16, 18, '✗ 오답 신호', 'if8-svg-bad', 9.6, 'start', '700'))
    out.append(svg_text(340, 18, '✓ 정답 처리', 'if8-svg-ok', 9.6, 'start', '700'))
    for i, (bad, good) in enumerate(rows):
        y = 26 + i * 50
        out.append('<rect x="16" y="%d" width="286" height="42" rx="9" fill="rgba(190,18,60,.06)" stroke="var(--bad)"/>' % y)
        for j, line in enumerate(wrap(bad, 29)[:2]):
            out.append(svg_text(26, y + 17 + j * 12, line, 'if8-svg-bad', 9.2))
        out.append('<line x1="306" y1="%d" x2="332" y2="%d" stroke="var(--ink3)" stroke-width="1.4" marker-end="url(#atr)"/>'
                   % (y + 21, y + 21))
        out.append('<rect x="338" y="%d" width="286" height="42" rx="9" fill="rgba(15,118,110,.07)" stroke="var(--ok)"/>' % y)
        for j, line in enumerate(wrap(good, 29)[:2]):
            out.append(svg_text(348, y + 17 + j * 12, line, 'if8-svg-ok', 9.2))
    out.append('</svg>')
    return ''.join(out)


def svg_compare(A, B, rows, tid):
    W = 640
    rh = 36
    H = 58 + rh * len(rows) + 6
    out = [svg_open(W, H, '%s와 %s 비교표' % (A, B), tid)]
    out.append('<rect x="16" y="10" width="196" height="28" rx="8" fill="var(--g)" opacity=".14"/>')
    out.append(svg_text(114, 29, clip(A, 12), 'if8-svg-a', 11.5, 'middle', '700'))
    out.append(svg_text(320, 29, '기준', 'muted', 9, 'middle', '700'))
    out.append('<rect x="428" y="10" width="196" height="28" rx="8" fill="var(--acc)" opacity=".12"/>')
    out.append(svg_text(526, 29, clip(B, 12), 'if8-svg-b', 11.5, 'middle', '700'))
    for i, r in enumerate(rows):
        y = 44 + i * rh
        if i % 2 == 0:
            out.append('<rect x="16" y="%d" width="608" height="%d" fill="var(--surface2)" opacity=".55"/>' % (y, rh))
        out.append(svg_text(320, y + 21, r['k'], 'muted', 8.8, 'middle'))
        for j, line in enumerate(wrap(r['a'], 23)[:2]):
            out.append(svg_text(24, y + 15 + j * 12, line, 'if8-svg-a', 9))
        for j, line in enumerate(wrap(r['b'], 21)[:2]):
            out.append(svg_text(428, y + 15 + j * 12, line, 'if8-svg-b', 9))
    out.append('</svg>')
    return ''.join(out)


def svg_keywords(kws, center, tid):
    import math
    s1, s2 = seed_of(tid, 'kw')
    W, H = 640, 240
    cx, cy = 320, 120
    nodes = [k['k'] for k in kws if k['k'] != center][:6]
    n = max(3, len(nodes))
    out = [svg_open(W, H, '키워드 네트워크', tid)]
    rx, ry = 232, 82
    base = -math.pi / 2 + ((s2 % 40) - 20) * math.pi / 180
    pos = [(cx + rx * math.cos(base + i * 2 * math.pi / n),
            cy + ry * math.sin(base + i * 2 * math.pi / n)) for i in range(n)]
    for i in range(n):
        j = (i + 1) % n
        out.append('<line x1="%d" y1="%d" x2="%d" y2="%d" stroke="var(--line2)" stroke-width="1"/>'
                   % (pos[i][0], pos[i][1], pos[j][0], pos[j][1]))
    for x, y in pos:
        out.append('<line x1="%d" y1="%d" x2="%d" y2="%d" stroke="var(--line2)" stroke-width="1" stroke-dasharray="3 5"/>'
                   % (cx, cy, x, y))
    out.append('<circle cx="%d" cy="%d" r="36" fill="var(--g)" opacity=".12"/>' % (cx, cy))
    for j, line in enumerate(wrap(center, 6)[:2]):
        out.append(svg_text(cx, cy + 4 + j * 12, line, 'if8-svg-c', 10.5, 'middle', '700'))
    for i, (x, y) in enumerate(pos):
        if i >= len(nodes):
            break
        out.append('<rect x="%d" y="%d" width="118" height="28" rx="14" fill="var(--surface)" stroke="var(--line)"/>'
                   % (x - 59, y - 14))
        out.append(svg_text(x + 5, y + 3.5, clip(nodes[i], 10), 'if8-svg-k', 9.4, 'middle', '600'))
        out.append('<circle cx="%d" cy="%d" r="2.6" fill="var(--acc)"/>' % (x - 51, y))
    out.append('</svg>')
    return ''.join(out)


def svg_flow(steps, decision, tid):
    W, H = 640, 306
    out = [svg_open(W, H, '풀이 순서도', tid), arrow_defs('f')]
    ys = [14, 82, 150, 236]
    keys = ['유형', '조건', '적용', '답안']
    for i, (k, y) in enumerate(zip(keys, ys)):
        h = 50 if i < 3 else 46
        out.append('<rect x="16" y="%d" width="248" height="%d" rx="10" fill="var(--surface2)" stroke="var(--line)"/>' % (y, h))
        out.append(svg_text(28, y + 15, k, 'if8-svg-q', 8.6, 'start', '700'))
        t = clip(next((s['t'] for s in steps if s['k'] == k), ''), 30)
        for j, line in enumerate(wrap(t, 27)[:2]):
            out.append(svg_text(28, y + 29 + j * 11, line, 'if8-svg-t', 8.8))
        if i < 2:
            out.append('<line x1="140" y1="%d" x2="140" y2="%d" stroke="var(--ink3)" stroke-width="1.4" marker-end="url(#af)"/>'
                       % (y + 52, ys[i + 1] - 3))
    # 적용 → 다이아몬드
    dy = 174
    out.append('<line x1="266" y1="%d" x2="300" y2="%d" stroke="var(--ink3)" stroke-width="1.4" marker-end="url(#af)"/>' % (dy, dy))
    out.append('<path d="M366 %d L414 %d L366 %d L318 %d Z" fill="var(--surface)" stroke="var(--acc)" stroke-width="1.5"/>'
               % (dy - 32, dy, dy + 32, dy))
    out.append(svg_text(366, dy + 4, decision['q'], 'if8-svg-a', 9.4, 'middle', '700'))
    out.append('<line x1="416" y1="%d" x2="450" y2="%d" stroke="var(--ink3)" stroke-width="1.4" marker-end="url(#af)"/>' % (dy, dy))
    out.append(svg_text(433, dy - 8, '예', 'muted', 8, 'middle'))
    out.append('<rect x="454" y="%d" width="170" height="50" rx="10" fill="var(--surface2)" stroke="var(--line)"/>' % (dy - 25))
    out.append(svg_text(466, dy - 9, '검산', 'if8-svg-q', 8.6, 'start', '700'))
    for j, line in enumerate(wrap(clip(next((s['t'] for s in steps if s['k'] == '검산'), ''), 26), 17)[:2]):
        out.append(svg_text(466, dy + 5 + j * 11, line, 'if8-svg-t', 8.8))
    out.append('<path d="M539 %d C539 232, 340 250, 268 256" fill="none" stroke="var(--ink3)" stroke-width="1.3" marker-end="url(#af)"/>' % (dy + 26))
    out.append(svg_text(316, 246, '검산 통과 → 답안', 'muted', 8))
    out.append(svg_text(140, 232 - 6, '아니면 바로', 'muted', 8, 'middle') if False else '')
    out.append('</svg>')
    return ''.join(out)


def svg_checklist(items, tid):
    import math
    W, H = 640, 232
    out = [svg_open(W, H, '자가점검 스코어카드', tid)]
    n = min(6, len(items))
    for i in range(n):
        y = 26 + i * 32
        out.append('<circle cx="26" cy="%d" r="7.5" fill="none" stroke="var(--line2)" stroke-width="1.4"/>' % (y - 4))
        out.append(svg_text(42, y, clip(items[i]['t'], 36), 'if8-svg-t', 9.4))
        out.append(svg_text(388, y, items[i].get('src', ''), 'muted', 7.8, 'end'))
    cx, cy, r = 512, 124, 60
    a0, a1 = math.radians(150), math.radians(390)
    x0, y0 = cx + r * math.cos(a0), cy + r * math.sin(a0)
    x1, y1 = cx + r * math.cos(a1), cy + r * math.sin(a1)
    out.append('<path d="M%.1lf %.1lf A%d %d 0 1 1 %.1lf %.1lf" fill="none" stroke="var(--line2)" stroke-width="9" stroke-linecap="round"/>'
               % (x0, y0, r, r, x1, y1))
    out.append('<path d="M%.1lf %.1lf A%d %d 0 1 1 %.1lf %.1lf" fill="none" stroke="var(--g)" stroke-width="9" stroke-linecap="round" opacity=".55"/>'
               % (x0, y0, r, r, x1, y1))
    for i in range(n):
        a = a0 + (a1 - a0) * i / max(1, n - 1)
        tx, ty = cx + (r + 9) * math.cos(a), cy + (r + 9) * math.sin(a)
        out.append('<circle cx="%.1lf" cy="%.1lf" r="2.2" fill="var(--ink3)" opacity=".7"/>' % (tx, ty))
    out.append(svg_text(cx, cy + 8, '%d/%d' % (n, n), 'if8-svg-c', 19, 'middle', '700'))
    out.append(svg_text(cx, cy + 24, '자가점검', 'muted', 8, 'middle'))
    out.append('</svg>')
    return ''.join(out)


# ------------------------------------------------------------------ 조립
_pairs_cache = None


def load_pairs():
    global _pairs_cache
    if _pairs_cache is None:
        _pairs_cache = json.load(open(PAIRS_PATH, encoding='utf-8'))
    return None, _pairs_cache


def clean_trap(x):
    s = strip_tags(x).replace('\ufe0f', '').replace('\u200d', '')
    s = re.sub(r'^[⚠💡]\s*', '', s)
    s = re.sub(r'^(오답 함정|판별 꿀팁|판별 팁)\s*:\s*', '', s)
    return s.strip()


def trap_pairs(c4, a=None):
    """(오답 신호, 정답 처리) — 왼쪽은 함정 문장, 오른쪽은 교사가 준 암기·꿀팁(memo/tip)."""
    raw = [clean_trap(x) for x in (c4.get('traps') or [])]
    raw = [x for x in raw if x]
    bads = [x for x in raw if not re.match(r'^(판별|꿀팁|팁)', x)]
    goods = [x for x in raw if re.match(r'^(판별|꿀팁|팁)', x)]
    goods += [strip_tags(x) for x in ((a or {}).get('memo') or [])]
    goods = [g for g in goods if g]
    rows, used = [], set()
    for bad in bads[:3]:
        pick = ''
        for g in goods:
            if g in used or g == bad or bad[:24] in g or g[:24] in bad:
                continue
            pick = g
            break
        if not pick:
            continue
        used.add(pick)
        rows.append((bad, pick))
    return rows[:3]


def build_lecture(tid, t, a, cards, sents, comments, pairs):
    c1, c2, c3, c4 = cards[0], cards[1], cards[2], cards[3]
    kws = keywords_of(tid, t, a, cards, sents, 6)
    new = [
        compare_card(tid, t, a, cards, sents, pairs, override=OVERRIDE.get(tid)),
        keywords_card(tid, t, a, cards, sents),
        flow_card(tid, t, a, cards, c3, c4, c2),
        checklist_card(tid, t, a, c4, comments),
    ]
    # 1~4장: 문구 그대로 + SVG
    first = []
    center = OVERRIDE.get(tid, [None])[0] or (kws[0]['k'] if kws else t['subject'])
    first.append(dict(c1, svg=svg_concept(center, [k['k'] for k in kws if k['k'] != center][:4],
                                          c1.get('symbol', ''), tid)))
    first.append(dict(c2, svg=svg_process(c2.get('steps') or [], tid)))
    first.append(dict(c3, svg=svg_matrix(c3.get('quadrants') or {}, tid)))
    first.append(dict(c4, svg=svg_traps(trap_pairs(c4, a), tid)))
    return first + new


def main():
    raw, ai, cm, i4, pairs = load()
    global VOCAB
    VOCAB = build_vocab(ai, i4, pairs)
    order = i4['order']
    cards = {}
    for tid in order:
        t, a, old, sents, comments = lecture_material(tid, raw, ai, cm, i4)
        cards[tid] = build_lecture(tid, t, a, old, sents, comments, pairs)

    # ---- 검증
    errs = []
    seen = {}
    for tid in order:
        cs = cards[tid]
        if len(cs) != 8:
            errs.append('%s: 카드 %d장' % (tid, len(cs)))
            continue
        for i, c in enumerate(cs):
            if c.get('card_no') != i + 1 or c.get('type') != TYPES[i]:
                errs.append('%s/%d: 번호·유형 %s %s' % (tid, i + 1, c.get('card_no'), c.get('type')))
            if c.get('title') != TITLES[TYPES[i]]:
                errs.append('%s/%d: 제목 %r' % (tid, i + 1, c.get('title')))
            svg = c.get('svg') or ''
            if not svg.startswith('<svg') or len(svg) < 300 or '</svg>' not in svg:
                errs.append('%s/%d: SVG 없음/짧음' % (tid, i + 1))
            body = json.dumps({k: v for k, v in c.items() if k != 'svg'}, ensure_ascii=False, sort_keys=True)
            if body in seen:
                errs.append('%s/%d 복붙(%s)' % (tid, i + 1, seen[body]))
            seen[body] = '%s/%d' % (tid, i + 1)
        # 1~4장 문구는 기존과 같아야 한다
        for i in range(4):
            old = {k: v for k, v in i4['cards'][tid][i].items()}
            got = {k: v for k, v in cards[tid][i].items() if k != 'svg'}
            if old != got:
                errs.append('%s/%d: 기존 카드 문구 변경됨' % (tid, i + 1))
        for i in range(4, 8):
            c = cards[tid][i]
            txt = json.dumps({k: v for k, v in c.items() if k != 'svg'}, ensure_ascii=False)
            if len(txt) < 220:
                errs.append('%s/%d: 내용 빈약(%d자)' % (tid, i + 1, len(txt)))
        # SVG 고유성
    svgs = {}
    for tid in order:
        for c in cards[tid]:
            svgs.setdefault(c['svg'], []).append('%s/%d' % (tid, c['card_no']))
    dup_svg = {k: v for k, v in svgs.items() if len(v) > 1}
    if dup_svg:
        errs.append('동일 SVG %d건: %s' % (len(dup_svg), list(dup_svg.values())[:3]))

    n = sum(len(v) for v in cards.values())
    print('회차 %d / 카드 %d장 / SVG %d / 오류 %d' % (len(cards), n, len(svgs), len(errs)))
    for e in errs[:40]:
        print(' -', e)
    if errs or '--check' in sys.argv:
        return 1 if errs else 0

    out = {
        'meta': {
            'title': '105회차 8단 인포그래픽 — 개념·메커니즘·4분면·함정·대비·키워드·풀이·체크',
            'author': 'pickle-letsgo (@letsgo)',
            'built': '2026-12-06',
            'source': '전사본 105회차 · AI 해설 105 · 선생님 코멘트 200건 · 기존 4단 카드 420장',
            'lectures': len(cards), 'cards': n, 'per_lecture': 8,
            'types': TYPES,
            'sha': hashlib.sha256(json.dumps(cards, ensure_ascii=False, sort_keys=True).encode()).hexdigest()[:12],
        },
        'subjects': {k: sum(1 for i in cards if i4['lectures'][i]['subject'] == k)
                     for k in sorted(set(v['subject'] for v in i4['lectures'].values()))},
        'order': order,
        'lectures': i4['lectures'],
        'cards': cards,
    }
    with open(OUT, 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
    print('wrote', os.path.relpath(OUT, ROOT), '{:,}'.format(os.path.getsize(OUT)), 'bytes', out['meta']['sha'])
    return 0


if __name__ == '__main__':
    if '--sample' in sys.argv:
        tid = sys.argv[sys.argv.index('--sample') + 1]
        raw, ai, cm, i4, pairs = load()
        t, a, old, sents, comments = lecture_material(tid, raw, ai, cm, i4)
        cs = build_lecture(tid, t, a, old, sents, comments, pairs)
        for c in cs[4:]:
            print('=' * 90)
            print(json.dumps({k: v for k, v in c.items() if k != 'svg'}, ensure_ascii=False, indent=1))
        sys.exit(0)
    sys.exit(main())
