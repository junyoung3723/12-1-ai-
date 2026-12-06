#!/usr/bin/env python3
"""v6 빌더 — base + 과목 카드/퀴즈 + raw + extras + courses + sessions → 단일 HTML.

사용:
  python3 build_v6.py            # artifacts/ + exports/ 에 쓰기
  python3 build_v6.py --check    # 검사만
"""
import json, glob, os, sys, hashlib, base64, re

ROOT = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(ROOT, '..', '..'))
INCLUDE = os.path.join(REPO, 'artifacts', 'pickle-hanbyeol-exam2-integrated-src')
ORDER = ['독서와작문', '물리학Ⅰ', '정치', '영어Ⅱ', '생명과학', '미적분Ⅰ', '법과사회']
OUTS = [
    os.path.join(REPO, 'artifacts', 'exam2-full-1019-1201-app.html'),
    os.path.join(REPO, 'exports', 'exam2-6subjects-v6.html'),
]


def js_json(obj):
    s = json.dumps(obj, ensure_ascii=False, separators=(',', ':'))
    return s.replace('</', '<\\/').replace('\u2028', '\\u2028').replace('\u2029', '\\u2029')


def load():
    base = json.load(open(os.path.join(INCLUDE, 'base.json'), encoding='utf-8'))
    ov_path = os.path.join(ROOT, 'data', 'base_overlay.json')   # 총괄 보강분(법과사회 등)을 base에 덮어 병합
    if os.path.exists(ov_path):
        for _s, _v in json.load(open(ov_path, encoding='utf-8')).items():
            base.setdefault('subjects', {})[_s] = _v
    subs = []
    for f in sorted(glob.glob(os.path.join(INCLUDE, 'data', '*.json'))):
        n = os.path.basename(f)
        if n in ('raw.json', 'extras.json'):
            continue
        subs.append(json.load(open(f, encoding='utf-8')))
    # 총괄 추가 과목(법과사회) 카드·퀴즈 — 다른 에이전트 원본을 건드리지 않고 여기서 합친다
    for extra_f in sorted(glob.glob(os.path.join(ROOT, 'data', 'subject_cards_*.json'))):
        d = json.load(open(extra_f, encoding='utf-8'))
        if not any(x['subj'] == d['subj'] for x in subs):
            subs.append(d)
    subs.sort(key=lambda d: ORDER.index(d['subj']))
    assert [d['subj'] for d in subs] == ORDER, [d['subj'] for d in subs]
    pro = {'subjects': subs,
           'stats': {'cards': sum(len(d['cards']) for d in subs), 'quiz': sum(len(d['quiz']) for d in subs)}}
    raw_path = os.path.join(ROOT, 'data', 'raw.json')          # v6 자체 보강본 우선
    if not os.path.exists(raw_path):
        raw_path = os.path.join(INCLUDE, 'data', 'raw.json')   # 한별 피클 원본
    raw = json.load(open(raw_path, encoding='utf-8'))
    extra = json.load(open(os.path.join(INCLUDE, 'data', 'extras.json'), encoding='utf-8'))
    courses = json.load(open(os.path.join(ROOT, 'data', 'courses.json'), encoding='utf-8'))
    sessions = json.load(open(os.path.join(ROOT, 'data', 'origins.json'), encoding='utf-8'))
    ai_path = os.path.join(ROOT, 'data', 'ai_notes.json')
    ai = json.load(open(ai_path, encoding='utf-8')) if os.path.exists(ai_path) else {}
    cpath = os.path.join(ROOT, 'data', 'concepts.json')
    concepts = json.load(open(cpath, encoding='utf-8')) if os.path.exists(cpath) else {'subjects': {}}
    tpath = os.path.join(ROOT, 'data', 'comments.json')
    teach = json.load(open(tpath, encoding='utf-8')) if os.path.exists(tpath) else {'comments': [], 'types': {}, 'forecast': {}}
    sappath = os.path.join(ROOT, 'data', 'apps97.json')
    sapp = json.load(open(sappath, encoding='utf-8')) if os.path.exists(sappath) else []
    qpath = os.path.join(ROOT, 'data', 'questions.json')
    questions = json.load(open(qpath, encoding='utf-8')) if os.path.exists(qpath) else {'prompts': {}, 'unlinked': []}
    hpath = os.path.join(ROOT, 'data', 'harvest.json')
    harvest = json.load(open(hpath, encoding='utf-8')) if os.path.exists(hpath) else {'chat': [], 'baze': []}
    ppath = os.path.join(ROOT, 'data', 'pplx_study.json')
    pplx = json.load(open(ppath, encoding='utf-8')) if os.path.exists(ppath) else {'meta': {}, 'sessions': []}
    v7path = os.path.join(ROOT, 'data', 'v7.json')
    v7 = json.load(open(v7path, encoding='utf-8')) if os.path.exists(v7path) else {'mock': {'subjects': [], 'items': {}, 'prep': {}}, 'cheat': {'subjects': [], 'items': {}}, 'meta': {}}
    # 4단 인포그래픽 106회차 × 4장 = 424장 (data/infographics4.json → const INFO4)
    # 2학기 학사일정·수행 기록 — 베이즈 올인원 캘린더 추출본(공부 데이터만) → const STUDYCAL
    sc_path = os.path.join(ROOT, 'data', 'study_calendar.json')
    studycal = json.load(open(sc_path, encoding='utf-8')) if os.path.exists(sc_path) else {'meta': {}, 'kinds': {}, 'items': []}
    i8_path = os.path.join(ROOT, 'data', 'infographics8.json')
    assert os.path.exists(i8_path), '8단 인포그래픽 데이터(data/infographics8.json)가 없습니다'
    info8 = json.load(open(i8_path, encoding='utf-8'))
    n_lec = len([t for t in raw['transcripts'] if t['subject'] in ORDER])
    assert len(info8['cards']) == n_lec, '8단 인포그래픽: 회차 %d개 확인(현재 %d)' % (n_lec, len(info8['cards']))
    assert sum(len(v) for v in info8['cards'].values()) == n_lec * 8, '8단 인포그래픽: 카드 %d장 확인' % (n_lec * 8)
    assert all(len(v) == 8 and [c['card_no'] for c in v] == list(range(1, 9)) for v in info8['cards'].values()), '8단 인포그래픽: 회차당 8장·번호 확인'
    assert all([c['type'] for c in v] == ['concept', 'process', 'matrix', 'trap_check', 'compare', 'keywords', 'solve_flow', 'checklist'] for v in info8['cards'].values()), '8단 인포그래픽: 카드 유형 순서 확인'
    # v94 — 카드마다 3D 구체화 그림 2장(fig1·fig2) + 한국어 캐션. v90의 SVG 키는 없다.
    assert not any('svg' in c for v in info8['cards'].values() for c in v), '8단 인포그래픽: v94에서 SVG 키를 걸어냈습니다'
    assert all(c.get('fig1') and c.get('fig2') for v in info8['cards'].values() for c in v), '8단 인포그래픽: 그림 2장(fig1·fig2) 확인'
    assert all(len((c.get('fig1_caption') or '').strip()) >= 15 and len((c.get('fig2_caption') or '').strip()) >= 15
               for v in info8['cards'].values() for c in v), '8단 인포그래픽: 그림 케션(국어 한 줄) 확인'
    img_dir = os.path.join(ROOT, 'data', 'info8_img')
    assert os.path.isdir(img_dir), '8단 3D 그림 폴더(data/info8_img)가 없습니다'
    img_files = set(f for f in os.listdir(img_dir) if f.lower().endswith('.jpg'))
    assert len(img_files) == n_lec * 16, '8단 카드 그림 %d장 확인(현재 %d장)' % (n_lec * 16, len(img_files))
    fig_missing = [c[k] for v in info8['cards'].values() for c in v for k in ('fig1', 'fig2')
                   if c[k].split('/', 1)[-1] not in img_files]
    assert not fig_missing, '8단 3D 그림 파일 없음: %s' % fig_missing[:3]
    i4_path = os.path.join(ROOT, 'data', 'infographics4.json')
    assert os.path.exists(i4_path), '4단 인포그래픽 데이터(data/infographics4.json)가 없습니다'
    info4 = json.load(open(i4_path, encoding='utf-8'))
    assert len(info4['cards']) == n_lec, '4단 인포그래픽: 회차 %d개 확인' % n_lec
    assert sum(len(v) for v in info4['cards'].values()) == n_lec * 4, '4단 인포그래픽: 카드 %d장 확인' % (n_lec * 4)
    assert all(len(v) == 4 and [c['card_no'] for c in v] == [1, 2, 3, 4] for v in info4['cards'].values()), '4단 인포그래픽: 회차당 카드 4장·번호 확인'
    assert all(c['type'] == t for v in info4['cards'].values() for c, t in zip(v, ['concept', 'process', 'matrix', 'trap_check'])), '4단 인포그래픽: 카드 유형 순서 확인'
    scope_path = os.path.join(ROOT, 'data', 'manus-q-exam-scope-2026-12.json')
    scope = json.load(open(scope_path, encoding='utf-8'))
    assert len(scope['days']) == 3, '공식 시험범위: 날짜 3일 확인'
    assert sum(len(day['slots']) for day in scope['days']) == 6, '공식 시험범위: 시간표 슬롯 6개 확인'
    scope_subjects = {subject['name'] for day in scope['days'] for slot in day['slots'] for subject in slot['subjects']}
    assert len(scope_subjects) == 8, '공식 시험범위: 과목 8개 확인'
    scope_taken = {subject['name'] for day in scope['days'] for slot in day['slots'] for subject in slot['subjects'] if subject.get('exam')}
    assert len(scope_taken) == 6, '공식 시험범위: 응시 6과목 확인(지구과학·법과사회 비응시)'
    assert {'지구과학', '법과 사회'} == scope_subjects - scope_taken, '공식 시험범위: 비응시 2과목 확인'
    expected_schedule = [
        ('2026-12-07', 1, '독서와작문', '09:10–10:00'),
        ('2026-12-07', 2, '물리학/지구과학', '10:30–11:20'),
        ('2026-12-08', 2, '정치/법과사회', '10:30–11:20'),
        ('2026-12-08', 3, '영어Ⅱ', '11:50–12:40'),
        ('2026-12-09', 1, '생명과학', '09:10–10:00'),
        ('2026-12-09', 2, '미적분Ⅰ', '10:30–11:20'),
    ]
    actual_schedule = [
        (day['date'], slot['period'], slot['label'], slot['time'])
        for day in scope['days'] for slot in day['slots']
    ]
    assert actual_schedule == expected_schedule, '공식 시험범위: 학교 시간표 원문 대조'

    # 전사본은 6과목만 (지구과학·법과사회 제외)
    raw['transcripts'] = [t for t in raw['transcripts'] if t['subject'] in ORDER]
    # v109 — 시험범위 밖 회차는 '삭제'하지 않고 기본 화면에서 '묵음(비노출)'한다.
    #   데이터는 MUTED에 요약으로 남겨 #/muted 보관함에서 펼쳐 볼 수 있다.
    HIDDEN_IDS = {'h20261118kor', 'px1020p3kor', 'bz1023p3kor', 'h20261021p1phys', 'h20261021p2kor', 'tr1118p4', 't1120p5'}
    HIDDEN_IDS |= {t['id'] for t in raw['transcripts'] if t['subject'] == '법과사회'}
    HIDDEN_REASON = {}
    for t in raw['transcripts']:
        if t['id'] not in HIDDEN_IDS:
            continue
        rs = '법과사회 참고 회차(비응시)' if t['subject'] == '법과사회' else (
            '5단원 「카메라와 워커」' if '카메라' in t['title'] else '수행평가·비시험범위 활동')
        HIDDEN_REASON[t['id']] = rs
    muted = []
    for t in raw['transcripts']:
        if t['id'] in HIDDEN_IDS:
            muted.append({'id': t['id'], 'date': t['date'], 'p': t['period'], 'subj': t['subject'],
                          'title': t['title'], 'reason': HIDDEN_REASON.get(t['id'], '비시험범위'),
                          'comments': sum(1 for c in teach.get('comments', []) if c.get('lec') == t['id'])})
    # 지구과학(옆반) 병합 부분 — 물리학Ⅰ에서 분리해 묵음 보관함으로 보낸다.
    ES = re.compile('H-R|허블|적색편이|주계열|별의 진화|은하|우주의 나이|천체|지구과학|성간')
    for t in raw['transcripts']:
        if t['subject'] == '물리학Ⅰ' and re.search('지구과학', t['title']):
            muted.append({'id': t['id'], 'date': t['date'], 'p': t['period'], 'subj': '지구과학',
                          'title': t['title'] + ' (지구과학 부분)', 'reason': '지구과학(옆반) 병합 — 물리학Ⅰ 시험범위 아님',
                          'comments': 0})
    _es_comments = [c for c in teach.get('comments', []) if ES.search(str(c.get('topic', '')) + str(c.get('clean', '')) + str(c.get('quote', '')))]
    teach['comments'] = [c for c in teach.get('comments', []) if c not in _es_comments]
    for _m in muted:
        if _m['subj'] == '지구과학':
            _m['comments'] = sum(1 for c in _es_comments if c.get('lec') == _m['id'])
    teach.setdefault('meta', {})['count'] = len(teach['comments'])
    # AI 해설에서도 지구과학 문장·포인트를 뺀다(물리 부분만 남긴다).
    for _k, _v in list(ai.items()):
        if not isinstance(_v, dict):
            continue
        for _f in ('points', 'traps'):
            if isinstance(_v.get(_f), list):
                _v[_f] = [x for x in _v[_f] if not ES.search(str(x))]
        if _v.get('line') and ES.search(str(_v['line'])):
            _cand = [_v.get('concept', '')] + (_v.get('points') or [])
            _v['line'] = next((str(x) for x in _cand if x and not ES.search(str(x))), '')
        if _v.get('concept'):
            _sent = [x for x in str(_v['concept']).split('. ') if x and not ES.search(x)]
            _v['concept'] = '. '.join(_sent)
    # 8단·4단 카드에서도 지구과학 카드 제외
    for _box in (info4, info8):
        for _k, _cards in list((_box.get('cards') or {}).items()):
            if not isinstance(_cards, list):
                continue
            _box['cards'][_k] = [c for c in _cards if not (_k.startswith('t1116') and ES.search(json.dumps(c, ensure_ascii=False)))]
    # 지구과학이 섞인 물리 학습앱은 기본 목록에서 뺀다(보관함에 회차로 남아 있음).
    raw['apps'] = [a for a in (raw.get('apps') or []) if not ('물리' in str(a.get('subject', '')) and ES.search(json.dumps(a, ensure_ascii=False)))]
    sapp = [a for a in sapp if not ES.search(json.dumps(a, ensure_ascii=False)) or '물리' not in str(a.get('subj', ''))]
    # 물리학Ⅰ 회차 제목에서 지구과학 병합 표기를 걷어낸다(내용은 위에서 이미 분리).
    _TITLE_FIX = {'t1116p1': '11/16 1교시 물리 — 특수상대성', 't1116p2': '11/16 2교시 물리 — 빛시계와 시간 팽창', 't1116p4': '11/16 4교시 물리 — 상대성 정리'}
    for t in raw['transcripts']:
        if t['id'] in _TITLE_FIX:
            t['title'] = _TITLE_FIX[t['id']]
            # 전사본 본문에서도 지구과학(옆반) 문장을 걷어낸다 — 물리 문장만 남긴다.
            _parts = re.split(r'(?<=[.!?])\s+|\n', t['body'])
            _keep = [x for x in _parts if x.strip() and not ES.search(x)]
            t['body'] = '\n'.join(_keep)
            t['chars'] = len(t['body'])
    for _k, _v in list(ai.items()):
        pass
    DROP = 'h20261118kor'
    raw['transcripts'] = [t for t in raw['transcripts'] if t['id'] not in HIDDEN_IDS]
    raw['apps'] = [a for a in (raw.get('apps') or []) if a.get('id') != 'a1118_p1_국어_카메라와워커눈길' and '카메라' not in str(a.get('name', ''))]
    for _h in HIDDEN_IDS:
        ai.pop(_h, None)
    if isinstance(sessions, dict) and isinstance(sessions.get('sessions'), dict):
        for _h in HIDDEN_IDS:
            sessions['sessions'].pop(_h, None)
    teach['comments'] = [c for c in teach.get('comments', []) if c.get('lec') not in HIDDEN_IDS]
    teach.setdefault('meta', {})['count'] = len(teach['comments'])
    sapp = [a for a in sapp if a.get('lectid') not in HIDDEN_IDS]
    for _box in (info4, info8):
        if isinstance(_box, dict):
            for _k in ('cards', 'lectures'):
                if isinstance(_box.get(_k), dict):
                    for _h in HIDDEN_IDS:
                        _box[_k].pop(_h, None)
            if isinstance(_box.get('order'), list):
                _box['order'] = [x for x in _box['order'] if x != DROP]
    if isinstance(pplx, dict):
        for _k in ('sessions', 'lectures'):
            if isinstance(pplx.get(_k), dict):
                for _h in HIDDEN_IDS:
                    pplx[_k].pop(_h, None)
            elif isinstance(pplx.get(_k), list):
                pplx[_k] = [x for x in pplx[_k] if (x.get('lectid') if isinstance(x, dict) else '') != DROP]
    known = {t['id'] for t in raw['transcripts']}
    for c in courses['courses']:
        for ch in c['chapters']:
            ch['lectures'] = [i for i in ch['lectures'] if i in known]
    # 커리큘럼 누락 회차 점검
    placed = {i for c in courses['courses'] for ch in c['chapters'] for i in ch['lectures']}
    missing = sorted(known - placed)
    if missing:
        print('NOTE: courses에 없는 회차는 앱에서 "추가 회차" 단원에 자동 편성:', missing)
    for _c in courses['courses']:
        _c['chapters'] = [ch for ch in _c.get('chapters', []) if ch.get('lectures')]
    courses['courses'] = [c for c in courses['courses'] if c.get('chapters')]
    covers = load_covers([t['id'] for t in raw['transcripts']])
    # v110 — 나노바나나 프로 실사 인포그래픽: 완성된 (회차, 슬롯) 카드에만 표지를 붙인다.
    #   data/nanobanana.json은 tools_v110_images_1206.py가 manifest.json(읽기 전용)에서 만든다.
    nb = attach_nanobanana(info8)
    hw = load_handwrite()
    split_map = info8_split_map(info8)
    return base, pro, raw, extra, courses, sessions, ai, concepts, v7, teach, sapp, harvest, questions, pplx, scope, info4, studycal, covers, info8, split_map, muted, nb, hw


def attach_nanobanana(info8):
    """완성된 나노바나나 프로 이미지가 있는 카드에 c['nb']=경로를 단다(없으면 손대지 않는다).

    그림이 아직 없는 슬롯은 예전 3D 그림 2장(fig1·fig2)을 그대로 쓰고, 화면(if8Visual)이
    c['nb']가 있으면 실사 인포그래픽을 먼저 보여 주고 로드 실패 시 3D 그림으로 돌아간다.
    """
    p = os.path.join(ROOT, 'data', 'nanobanana.json')
    if not os.path.exists(p):
        return {'meta': {'images': 0, 'lectures': 0, 'cards': 0}, 'slots': {}, 'base': ''}
    d = json.load(open(p, encoding='utf-8'))
    cards = 0
    lecs = set()
    for lec, slots in d.get('slots', {}).items():
        for c in info8['cards'].get(lec, []):
            if c['card_no'] in slots:
                c['nb'] = 'nb/%s_%d.webp' % (lec, c['card_no'])
                cards += 1
                lecs.add(lec)
    d['meta']['cards'] = cards
    d['meta']['lectures_inapp'] = len(lecs)
    print('나노바나나 인포그래픽: 생성 %d장 · 앱 반영 %d장(%d회차)' % (d['meta'].get('images', 0), cards, len(lecs)))
    return d


def load_handwrite():
    """v110 — 손필기 6장(내일 1교시 독서와작문 4장 · 2교시 물리학Ⅰ 2장)을 base64로 품는다.

    단일본(내려받은 HTML)은 인터넷 없이도 6장이 바로 떠야 하므로 CSS 글꼴·표지와 같은 방식으로
    HTML 안에 박는다. 분할 배포본은 tools_split_deploy.py가 정적 파일(hw/*.webp)로 바꾼다.
    """
    p = os.path.join(ROOT, 'data', 'handwrite.json')
    if not os.path.exists(p):
        return {'meta': {'count': 0}, 'items': []}
    d = json.load(open(p, encoding='utf-8'))
    for it in d['items']:
        fp = os.path.join(ROOT, 'data', it['file'])
        assert os.path.exists(fp), '손필기 그림 없음: ' + fp
        with open(fp, 'rb') as fh:
            it['src'] = 'data:image/webp;base64,' + base64.b64encode(fh.read()).decode('ascii')
        it['bytes'] = os.path.getsize(fp)
    print('손필기 %d장 · %.2fMB(base64)' % (len(d['items']), sum(i['bytes'] for i in d['items']) / 1048576))
    return d


def info8_split_map(info8):
    """v96 — 8단 3D 그림 1,680장을 deed.page 3개 사이트에 나누는 맵.

    v110 — 회차를 정렬해 35개씩 자르는 계산 대신, **이미 배포된 그림 사이트의 실제 배치**
    (data/info8_split.json = deploy/exam2_full/img_sites/split_map.json의 앱 회차 부분)를 쓴다.
    v109까지는 계산식(35·35·나머지)과 앱 회차 목록이 서로 달라져 t1117p1 등 7회차의
    그림 주소가 404가 났다(다른 사이트를 가리킴). 실제 배치를 읽어 그 어긋남을 없앤다.
    """
    p = os.path.join(ROOT, 'data', 'info8_split.json')
    if os.path.exists(p):
        m = json.load(open(p, encoding='utf-8'))
        assert set(m) == set(info8['cards']), 'info8_split.json과 회차 목록 불일치: %s' % sorted(set(info8['cards']) - set(m))[:3]
        assert set(m.values()) <= {1, 2, 3}, 'info8_split.json 사이트 번호 확인'
        return m
    lecs = sorted(info8['cards'])
    # 회차가 늘어도 사이트 1·2의 구성이 바뀌지 않도록 35회차 고정으로 자른다(나머지는 3번).
    per = 35 if len(lecs) >= 105 else len(lecs) // 3
    m = {}
    for i in range(3):
        group = lecs[i * per:(i + 1) * per] if i < 2 else lecs[2 * per:]
        for l in group:
            m[l] = i + 1
    assert [sum(1 for v in m.values() if v == i) for i in (1, 2, 3)] == [per, per, len(lecs) - 2 * per], '분산 맵 확인'
    return m


def load_covers(ids, expect_ids=None):
    """회차별 표지 이미지 105장 — data/covers/<id>.jpg → data:image/jpeg;base64,...

    단일본은 외부 의존 없이 바로 뜨도록 base64로 넣는다. 분할본은 같은 맵을
    tools_split_deploy.py가 상대경로(covers/<id>.jpg)로 바꿔 내보낸다.
    """
    d = os.path.join(ROOT, 'data', 'covers')
    assert os.path.isdir(d), '표지 이미지 폴더(data/covers)가 없습니다'
    files = sorted(f for f in os.listdir(d) if f.lower().endswith('.jpg'))
    cov = {}
    for f in files:
        with open(os.path.join(d, f), 'rb') as fh:
            cov[f[:-4]] = 'data:image/jpeg;base64,' + base64.b64encode(fh.read()).decode('ascii')
    # v109 — 앱에서 제외한 회차의 표지 파일은 남아 있을 수 있으므로 ids 기준으로만 담는다.
    keep = set(ids)
    cov = {k: v for k, v in cov.items() if k in keep}
    assert len(cov) == len(ids), '표지 이미지 %d장 확인(현재 %d장)' % (len(ids), len(cov))
    missing = sorted(set(ids) - set(cov))
    assert not missing, '표지 이미지-회차 불일치: 없음=%s' % (missing,)
    if expect_ids is not None:
        assert set(cov) == set(expect_ids), '표지 이미지가 회차 ID와 다릅니다'
    return cov


def raw_block(raw, target=1300000):
    """RAW 를 4MB 상한에 걸리지 않게 여러 const 로 나눠 내보낸다.

    deed.page 요청 본문 상한이 4MB라, 전사가 늘면 `const RAW=` 한 덩어리가 4MB를 넘는다.
    껍데기(RAW) + 전사 묶음(RAWP1..n)으로 쪼개고 마지막에 concat 으로 이어 붙인다.
    (클래식 스크립트는 최상위 const 를 공유하므로 뒤 파일에서 이어 붙여도 그대로 보인다.)
    """
    skel = {k: v for k, v in raw.items() if k != 'transcripts'}
    skel['transcripts'] = []
    groups, cur, size = [], [], 0
    for t in raw['transcripts']:
        b = len(json.dumps(t, ensure_ascii=False).encode())
        if cur and size + b > target:
            groups.append(cur)
            cur, size = [], 0
        cur.append(t)
        size += b
    if cur:
        groups.append(cur)
    out = 'const RAW=' + js_json(skel) + ';\n'
    for n, g in enumerate(groups, 1):
        out += 'const RAWP%d=' % n + js_json(g) + ';\n'
    out += 'RAW.transcripts=[].concat(' + ','.join('RAWP%d' % n for n in range(1, len(groups) + 1)) + ');\n'
    return out, [len(g) for g in groups]


def _biox():
    """PR #96(manus-q) 생명과학Ⅰ 파이널 13개 앱 인포그래픽 카드 — 회차(lectid)별 4장.

    기존 105회차 4단 인포그래픽(INFO4)은 그대로 두고, 플레이어 '4단 인포그래픽'
    탭 아래에 '심화 카드'로 덧붙인다(같은 회차 카드를 덮어쓰지 않는다).
    """
    p = os.path.join(ROOT, 'data', 'bio_final_cards.json')
    if not os.path.exists(p):
        return {'meta': {}, 'cards': {}}
    d = json.load(open(p, encoding='utf-8'))
    assert len(d['cards']) == 13, '생명과학Ⅰ 심화 카드: 앱 13개 확인'
    assert sum(len(v['cards']) for v in d['cards'].values()) == 52, '생명과학Ⅰ 심화 카드: 52장 확인'
    for k, v in d['cards'].items():
        assert [c['type'] for c in v['cards']] == ['concept', 'process', 'matrix', 'trap_check'], '심화 카드 유형 순서: ' + k
    return d


def font_css():
    """v96 — 둥근 글씨체(NanumSquareRound) woff2 3종을 base64로 CSS에 박는다.

    단일본(다운로드 HTML)·deed.page 분할본 모두 외부 CDN 없이 같은 글꼴로 뜨게 하려면
    글꼴도 HTML 안에 있어야 한다. 파일이 없으면 네이버 CDN 주소로 떨어진다(폴백).
    """
    p = os.path.join(ROOT, 'src', 'round.css')
    assert os.path.exists(p), 'src/round.css가 없습니다'
    css = open(p, encoding='utf-8').read()
    for key, name in (('__FONT_ROUND_R__', 'NanumSquareRoundR.woff2'),
                      ('__FONT_ROUND_B__', 'NanumSquareRoundB.woff2'),
                      ('__FONT_ROUND_EB__', 'NanumSquareRoundEB.woff2')):
        fp = os.path.join(ROOT, 'src', 'fonts', name)
        if os.path.exists(fp):
            with open(fp, 'rb') as fh:
                css = css.replace(key, 'data:font/woff2;base64,' + base64.b64encode(fh.read()).decode('ascii'))
        else:
            css = css.replace(key, 'https://hangeul.pstatic.net/hangeul_static/webfont/NanumSquareRound/' + name)
    assert '__FONT_ROUND' not in css, '글꼴 자리표시자가 남았습니다'
    return css


def build(base, pro, raw, extra, courses, sessions, verify, ai, concepts, v7, teach, sapp, harvest, questions, pplx, scope, info4, studycal, covers, info8, split_map, muted=None, nb=None, hw=None):
    nb = nb or {'meta': {}, 'slots': {}, 'base': ''}
    hw = hw or {'meta': {'count': 0}, 'items': []}
    rawjs, raw_parts = raw_block(raw)
    css = font_css() + '\n' + open(os.path.join(ROOT, 'src', 'v6.css'), encoding='utf-8').read()
    css_extra = os.path.join(ROOT, 'src', 'v60.css')
    if os.path.exists(css_extra):
        css = css + '\n' + open(css_extra, encoding='utf-8').read()
    # 테마 정체성 레이어 — v60 뒤에 붙여 테마별 토큰(힉스필드·스튜디오·새벽·고대비·미드나잇)을 되돌린다.
    themes_css = os.path.join(ROOT, 'src', 'themes.css')
    if os.path.exists(themes_css):
        css = css + '\n' + open(themes_css, encoding='utf-8').read()
    # FOLIO 2026 스킨 레이어 — v6·v60 뒤에 덧붙여 html[data-skin^="folio"] 에만 적용한다.
    folio_css = os.path.join(ROOT, 'src', 'folio.css')
    if os.path.exists(folio_css):
        css = css + '\n' + open(folio_css, encoding='utf-8').read()
    # JELLYKIT 레이어 — 찾기(⌘K)·이어보기·실전 도구. 모든 스킨 공통(.jk- 접두사만 사용).
    jelly_css = os.path.join(ROOT, 'src', 'jelly.css')
    if os.path.exists(jelly_css):
        css = css + '\n' + open(jelly_css, encoding='utf-8').read()
    # INFO4 레이어 — 4단 인포그래픽 카드 + 모바일 하단바 15개. 마지막에 붙여 스킨 위에서도 이긴다.
    info4_css = os.path.join(ROOT, 'src', 'info4.css')
    if os.path.exists(info4_css):
        css = css + '\n' + open(info4_css, encoding='utf-8').read()
    # INFO8 레이어 — 8단 인포그래픽(848장) 카드·인덱스·앱 도크. INFO4 뒤, v67 앞.
    info8_css = os.path.join(ROOT, 'src', 'info8.css')
    if os.path.exists(info8_css):
        css = css + '\n' + open(info8_css, encoding='utf-8').read()
    # v67 레이어 — 새 기능 10가지의 화면 스타일(모든 스킨 공통).
    v67_css = os.path.join(ROOT, 'src', 'v67.css')
    if os.path.exists(v67_css):
        css = css + '\n' + open(v67_css, encoding='utf-8').read()
    # 2026 에디토리얼 3D — 새 기본 테마. 마지막에 붙여 html[data-skin="editorial"]에만 적용한다.
    ed_css = os.path.join(ROOT, 'src', 'editorial.css')
    if os.path.exists(ed_css):
        css = css + '\n' + open(ed_css, encoding='utf-8').read()
    # STUDY CAL 레이어 — 학사일정(.scal-) 전용. 다른 규칙과 겹치지 않게 마지막에 붙인다.
    scal_css = os.path.join(ROOT, 'src', 'studycal.css')
    if os.path.exists(scal_css):
        css = css + '\n' + open(scal_css, encoding='utf-8').read()
    # COVERS 레이어 — 회차 표지 이미지(강의 목록·아카이브·홈 카드·플레이어 히어로).
    # 새 기본 테마(editorial)까지 포함해 모든 스킨 위에서 같은 규칙이 이기도록 마지막에 붙인다.
    covers_css = os.path.join(ROOT, 'src', 'covers.css')
    if os.path.exists(covers_css):
        css = css + '\n' + open(covers_css, encoding='utf-8').read()
    # UNSLOP2 레이어 — 9패스 디자인 정리(여백·색·타이포·원장형 그리드·모션). 항상 가장 마지막.
    unslop_css = os.path.join(ROOT, 'src', 'unslop2.css')
    if os.path.exists(unslop_css):
        css = css + '\n' + open(unslop_css, encoding='utf-8').read()
    # WALLPAPER 레이어 — 배경화면 10종(#wp). 테마 위에 낮은 농도로만 깔리도록 항상 마지막.
    wp_css = os.path.join(ROOT, 'src', 'wallpapers.css')
    if os.path.exists(wp_css):
        css = css + '\n' + open(wp_css, encoding='utf-8').read()
    # V95 레이어 — 시험범위 보드·표 3종·그래프 3종·스크롤 3D·글씨체·비고정 상단 바.
    v95_css = os.path.join(ROOT, 'src', 'v95.css')
    if os.path.exists(v95_css):
        css = css + '\n' + open(v95_css, encoding='utf-8').read()
    # V97 레이어 — 스크롤 연동 120프레임 배경(#scroll-bg-canvas)·배경 3모드·프레임 배지 (pickle-hanbyeol).
    #   v96(둥근 글씨체) 규칙을 덮지 않도록 뒤에 붙이고, 규칙은 #v97-/.v97-/html[data-bg]에만 건다.
    v97_css = os.path.join(ROOT, 'src', 'v97.css')
    if os.path.exists(v97_css):
        css = css + '\n' + open(v97_css, encoding='utf-8').read()
    # V98 레이어 — 글씨 크기 5단계(html[data-fsize]·--fscale) · 글씨체 15종 · 「가」 메뉴 (pickle-letsgo).
    v98_css = os.path.join(ROOT, 'src', 'v98.css')
    if os.path.exists(v98_css):
        css = css + '\n' + open(v98_css, encoding='utf-8').read()
    # V99 레이어 — 배너 10개·기능 10종 허브·그라데이션 UI·터치 UX (pickle-hanbyeol).
    #   v95/v97/v98 규칙을 덮지 않도록 v98 뒤에 붙이고, 규칙은 .v99-와 html[data-grad]/[data-mask]에만 건다.
    v99_css = os.path.join(ROOT, 'src', 'v99.css')
    if os.path.exists(v99_css):
        css = css + '\n' + open(v99_css, encoding='utf-8').read()
    # V100 레이어 — 전체 UX 다듬기: 푸터 원장형 카드·빠른 이동·맨 위로, 플로팅 배지 접기,
    #   통일 토스트, 빈 상태 다음 행동, 포커스 링, [hidden] 버그 수정 (pickle-hanbyeol).
    v100_css = os.path.join(ROOT, 'src', 'v100.css')
    if os.path.exists(v100_css):
        css = css + '\n' + open(v100_css, encoding='utf-8').read()
    # FSIZE — 각 레이어의 px 글자를 calc(px * --fscale)로 다시 쓴 자동 생성 파일(tools_gen_fsize_1206.py).
    #   맨 마지막에 실려야 스킨·레이어의 고정 px보다 세다.
    #   (v103 레이어는 fsize 생성 뒤에도 살아 있도록 그 직전에 끼운다.)
    v103_css = os.path.join(ROOT, 'src', 'v103.css')
    if os.path.exists(v103_css):
        css = css + '\n' + open(v103_css, encoding='utf-8').read()
    v108_css = os.path.join(ROOT, 'src', 'v108.css')
    if os.path.exists(v108_css):
        css = css + '\n' + open(v108_css, encoding='utf-8').read()
    # V110 레이어 — 손필기 6장(#/handwrite)·나노바나나 실사 인포그래픽 카드 스타일. 항상 뒤(스킨 위).
    v110_css = os.path.join(ROOT, 'src', 'v110.css')
    if os.path.exists(v110_css):
        css = css + '\n' + open(v110_css, encoding='utf-8').read()
    # v111 — 상단 넘침·전체 메뉴·플레이어 스크롤·좁은 칸 글자 겹침 방지 (2026-12-06, pickle-letsgo)
    v111_css = os.path.join(ROOT, 'src', 'v111.css')
    if os.path.exists(v111_css):
        css = css + '\n' + open(v111_css, encoding='utf-8').read()
    v112_css = os.path.join(ROOT, 'src', 'v112.css')
    if os.path.exists(v112_css):
        css = css + '\n' + open(v112_css, encoding='utf-8').read()
    v113_css = os.path.join(ROOT, 'src', 'v113.css')
    if os.path.exists(v113_css):
        css = css + '\n' + open(v113_css, encoding='utf-8').read()
    v107_css = os.path.join(ROOT, 'src', 'v107.css')
    if os.path.exists(v107_css):
        css = css + '\n' + open(v107_css, encoding='utf-8').read()
    v106_css = os.path.join(ROOT, 'src', 'v106.css')
    if os.path.exists(v106_css):
        css = css + '\n' + open(v106_css, encoding='utf-8').read()
    v104_css = os.path.join(ROOT, 'src', 'v104.css')
    if os.path.exists(v104_css):
        css = css + '\n' + open(v104_css, encoding='utf-8').read()
    fsize_css = os.path.join(ROOT, 'src', 'fsize.gen.css')
    if os.path.exists(fsize_css):
        css = css + '\n' + open(fsize_css, encoding='utf-8').read()
    # v129 — 상단 헤더 높이 자동(메뉴 줄이 D-DAY 띠 위로 겹치던 문제) · 폰 상단 한 줄 (2026-12-07, pickle-letsgo)
    v129_css = os.path.join(ROOT, 'src', 'v129.css')
    if os.path.exists(v129_css):
        css = css + '\n' + open(v129_css, encoding='utf-8').read()
    head = open(os.path.join(ROOT, 'src', 'head.html'), encoding='utf-8').read().replace('/*STYLE*/', css)
    js = open(os.path.join(ROOT, 'src', 'v6.js'), encoding='utf-8').read()
    # v60 추가 블록(D-3·30기능·OMR·힌트)을 IIFE 안 마커 위치에 합친다.
    v60 = os.path.join(ROOT, 'src', 'v60.js')
    if os.path.exists(v60):
        js = js.replace('  /* V60_INSERT */', open(v60, encoding='utf-8').read())
    # FOLIO 2026 스킨 레이어 — 같은 IIFE 안(v60 블록 뒤)에 합친다. 기능 코드는 건드리지 않는다.
    fj = os.path.join(ROOT, 'src', 'folio.js')
    if os.path.exists(fj) and '  /* FOLIO_INSERT */' in js:
        js = js.replace('  /* FOLIO_INSERT */', open(fj, encoding='utf-8').read())
    # JELLYKIT 레이어 — FOLIO 뒤(부팅 직전)에 합친다. 기존 함수·상태는 읽기만 한다.
    jj = os.path.join(ROOT, 'src', 'jelly.js')
    if os.path.exists(jj) and '  /* JELLY_INSERT */' in js:
        jelly = open(jj, encoding='utf-8').read()
        # STUDY CAL 레이어 — jelly 뒤(부팅 직전)에 합친다. route()를 감싸 화면을 덧붙이기만 하고
        # 기존 뷰 함수는 건드리지 않는다. (V67·EDITORIAL 마커보다 먼저 실행되므로 두 레이어의
        #  route() 호출은 이 래퍼를 그대로 통과한다.)
        scal_js = os.path.join(ROOT, 'src', 'studycal.js')
        if os.path.exists(scal_js):
            jelly += '\n' + open(scal_js, encoding='utf-8').read()
        js = js.replace('  /* JELLY_INSERT */', jelly)
    # v67 레이어 — 시험 당일 타이머·자동 배정·간격 반복·진도·백업·집중 모드·학습 도구 50.
    v67 = os.path.join(ROOT, 'src', 'v67.js')
    if os.path.exists(v67) and '  /* V67_INSERT */' in js:
        js = js.replace('  /* V67_INSERT */', open(v67, encoding='utf-8').read())
    # 2026 에디토리얼 3D — 히어로·스크롤 3D 캔버스·인포그래픽 위젯·미니 주석.
    edj = os.path.join(ROOT, 'src', 'editorial.js')
    if os.path.exists(edj) and '  /* EDITORIAL_INSERT */' in js:
        js = js.replace('  /* EDITORIAL_INSERT */', open(edj, encoding='utf-8').read())
    # WALLPAPER 레이어 — 배경화면 10종. 테마·기능 코드는 읽기만 하고 #wp 레이어만 다룬다.
    wj = os.path.join(ROOT, 'src', 'wallpapers.js')
    if os.path.exists(wj) and '  /* WALLPAPER_INSERT */' in js:
        js = js.replace('  /* WALLPAPER_INSERT */', open(wj, encoding='utf-8').read())
    # V95 레이어 — 2026-12-06(pickle-hanbyeol): 시험범위 보드·표 3종·그래프 3종·
    #   스크롤 3D·글씨체 4종·움직이는 배경·비고정 상단 바. 부팅 직전(마지막)에 합친다.
    v95 = os.path.join(ROOT, 'src', 'v95.js')
    if os.path.exists(v95) and '  /* V95_INSERT */' in js:
        js = js.replace('  /* V95_INSERT */', open(v95, encoding='utf-8').read())
    # V97 레이어 — 2026-12-06(pickle-hanbyeol): 스크롤 연동 120프레임 배경(12컷 12초 영상).
    #   v95·v96 뒤(부팅 직전)에 합치고, 기존 함수는 읽기만 한다.
    v97 = os.path.join(ROOT, 'src', 'v97.js')
    if os.path.exists(v97) and '  /* V97_INSERT */' in js:
        js = js.replace('  /* V97_INSERT */', open(v97, encoding='utf-8').read())
    # V99 레이어 — 2026-12-06(pickle-hanbyeol): 배너 10개·신규 기능 10종·그라데이션·터치 UX.
    #   v95·v97 뒤(부팅 직전)에 합치고 기존 함수·데이터는 읽기만 한다.
    v99 = os.path.join(ROOT, 'src', 'v99.js')
    if os.path.exists(v99) and '  /* V99_INSERT */' in js:
        js = js.replace('  /* V99_INSERT */', open(v99, encoding='utf-8').read())
    # V100 레이어 — 2026-12-06(pickle-hanbyeol): 푸터·빠른 이동·맨 위로·배지 접기·통일 토스트·빈 상태.
    #   v99 뒤(부팅 직전)에 합치고, v99After를 감싸 뒤처리만 덧붙인다.
    v100 = os.path.join(ROOT, 'src', 'v100.js')
    if os.path.exists(v100) and '  /* V100_INSERT */' in js:
        js = js.replace('  /* V100_INSERT */', open(v100, encoding='utf-8').read())
    # V108 레이어 — 추가 기능 20가지·교과서 7개·강의 영상 7편.
    v108 = os.path.join(ROOT, 'src', 'v108.js')
    if os.path.exists(v108) and '  /* V108_INSERT */' in js:
        js = js.replace('  /* V108_INSERT */', open(v108, encoding='utf-8').read())
    # V110 레이어 — 손필기 6장 뷰·홈 D-1 손필기 띠·확대 보기. v108 뒤(부팅 직전)에 합친다.
    v110 = os.path.join(ROOT, 'src', 'v110.js')
    if os.path.exists(v110) and '  /* V110_INSERT */' in js:
        js = js.replace('  /* V110_INSERT */', open(v110, encoding='utf-8').read())
    # V111 레이어 — 전체 메뉴(모든 라우트·기능 검색·이동). v110 뒤(부팅 직전)에 합친다.
    v111 = os.path.join(ROOT, 'src', 'v111.js')
    if os.path.exists(v111) and '  /* V111_INSERT */' in js:
        js = js.replace('  /* V111_INSERT */', open(v111, encoding='utf-8').read())
    # V112 레이어 — #/concept 개념 손노트 20장(독서와작문 10 · 물리학Ⅰ 10).
    v112 = os.path.join(ROOT, 'src', 'v112.js')
    if os.path.exists(v112) and '  /* V112_INSERT */' in js:
        js = js.replace('  /* V112_INSERT */', open(v112, encoding='utf-8').read())
    # V113 레이어 — #/lectures 강의 모아보기(영상+회차 전수) + 전체 요약.
    v113 = os.path.join(ROOT, 'src', 'v113.js')
    if os.path.exists(v113) and '  /* V113_INSERT */' in js:
        js = js.replace('  /* V113_INSERT */', open(v113, encoding='utf-8').read())
    # V107 레이어 — 암기 가림막 7모드·2028 5등급 계산기·정밀 카운트다운·한 페이지 5버전.
    v107 = os.path.join(ROOT, 'src', 'v107.js')
    if os.path.exists(v107) and '  /* V107_INSERT */' in js:
        js = js.replace('  /* V107_INSERT */', open(v107, encoding='utf-8').read())
    # V106 레이어 — 시험 신호 316건·과목별 AI 블로그·인포 모달.
    v106 = os.path.join(ROOT, 'src', 'v106.js')
    if os.path.exists(v106) and '  /* V106_INSERT */' in js:
        js = js.replace('  /* V106_INSERT */', open(v106, encoding='utf-8').read())
    # V103 레이어 — 2026-12-06(pickle-letsgo): D-1 실전 센터 10가지(#/d1).
    #   v100 뒤(부팅 직전)에 합치고, 기존 함수·데이터는 읽기만 한다.
    v103 = os.path.join(ROOT, 'src', 'v103.js')
    if os.path.exists(v103) and '  /* V103_INSERT */' in js:
        js = js.replace('  /* V103_INSERT */', open(v103, encoding='utf-8').read())
    # v97 — 고해상도 3D 다크 배경은 사진·영상 없이 기기에서 직접 그린다.
    #   (v103에서 책상 사진 120프레임·12초 MP4를 걷어냈다 — 배포 용량 8MB 절약)
    payload = (
        # v96 — 8단 3D 그림 기본 주소(끝에 info8_img/를 붙이지 않는다: 카드 경로가 이미 info8_img/…다).
        # GitHub Pages 대신 deed.page 그림 사이트 3곳을 쓰고, 회차별 담당 사이트는
        # window.INFO8_IMG_SPLIT이 정한다(v6.js if8ImgUrl). 맵에 없는 회차만 이 기본 주소를 쓴다.
        # 분할 배포본(tools_split_deploy.py IMG_MODE=local)은 이 값을 빈 문자열로 바꿔 상대경로로 받는다.
        'window.INFO8_IMG_BASE="https://exam2-img-1.deed.page/";\n'
        # v105 — 시네마틱 배경 영상 4편(1080p·8초 루프)은 전용 사이트에서 받는다.
        #   분할 배포본도 같은 주소를 쓴다(영상 15.8MB는 본 사이트 25MB 한도 밖).
        'window.BG_VIDEO_BASE="https://exam2-bg-video.deed.page/";\n'
        # v106 — 시험 신호 인포그래픽 316장은 전용 사이트에서 받는다.
        'window.SIG_IMG_BASE="https://exam2-sig-img.deed.page/sig/";\n'
        # v109 — 비시험범위 보관함(묵음). 기본 화면에는 나오지 않고 #/muted에서만 펼쳐 본다.
        'const MUTED=' + js_json(muted) + ';\n'
        # v112 — 개념 손노트 20장 목록(이미지는 사이트의 concept/*.webp)
        'const CONCEPT20=' + js_json(json.load(open(os.path.join(ROOT, 'data', 'concept20.json'), encoding='utf-8'))) + ';\n'
        'window.INFO8_IMG_SPLIT=' + js_json(split_map) + ';\n'
        # v101 — 새 회차(10/13 생명과학) 16장은 아직 deed.page 그림 사이트에 없다.
        #   크롬 웹(jarvis-field-notes) 주소에서 받게 하고, 분할 배포본은 값을 비워 상대경로로 쓴다.
        # v110 — 12/07 신규 7회차(112장)도 같은 방식으로 크롬 웹에서 받는다.
        'window.INFO8_IMG_OVERRIDE=' + js_json({k: 'https://junyoung3723.github.io/jarvis-field-notes/exam2/'
                                                for k in ('h20261013p4bio', 'uxengdespite', 'uxengcolloc',
                                                          'uxbiosupply', 'uxbioorgans', 'uxphys12',
                                                          'uxpolgrass', 'uxpolelect')}) + ';\n'
        'const BASE=' + js_json(base) + ';\n'
        'const PRO=' + js_json(pro) + ';\n'
        + rawjs +
        'const EXTRA=' + js_json(extra) + ';\n'
        'const COURSES=' + js_json(courses) + ';\n'
        'const SESS=' + js_json(sessions) + ';\n'
        'const AINOTE=' + js_json(ai) + ';\n'
        'const CONCEPTS=' + js_json(concepts) + ';\n'
        'const V7=' + js_json(v7) + ';\n'
        'const VERIFY=' + js_json(verify) + ';\n'
        'const TEACH=' + js_json(teach) + ';\n'
        'const SAPP=' + js_json(sapp) + ';\n'
        'const HARVEST=' + js_json(harvest) + ';\n'
        'const QUESTIONS=' + js_json(questions) + ';\n'
        'const PPLXQ=' + js_json(pplx) + ';\n'
        'const EXAM_SCOPE=' + js_json(scope) + ';\n'
        'const INFO4=' + js_json(info4) + ';\n'
        'const INFO8=' + js_json(info8) + ';\n'
        'const STUDYCAL=' + js_json(studycal) + ';\n'
        'const BIOX=' + js_json(_biox()) + ';\n'
        'const COVERS=' + js_json(covers) + ';\n'
        # v110 — 나노바나나 프로 실사 인포그래픽(회차·슬롯별 WebP, deed.site 호스팅) + 손필기 6장.
        'window.NB_IMG_BASE=' + js_json(nb.get('base') or '') + ';\n'
        'const NBMETA=' + js_json(nb.get('meta', {})) + ';\n'
        'const HW=' + js_json(hw) + ';\n'
    )
    out = head.replace('/*DATA*/', payload + js)
    # 5단원 「카메라와 워커」 흔적 완전 제거 — 남은 참조는 중립 표기로 바꾼다.
    out = out.replace('옆반 지구과학', '옆반').replace('12초 영상', '짧은 영상')
    out = out.replace('「카메라와 워커」', '5단원 문학').replace('카메라와 워커', '5단원 문학').replace('카메라와워커', '5단원문학')
    assert '카메라와 워커' not in out and '카메라와워커' not in out, '카메라와 워커 흔적이 남았습니다'
    return out


def main():
    base, pro, raw, extra, courses, sessions, ai, concepts, v7, teach, sapp, harvest, questions, pplx, scope, info4, studycal, covers, info8, split_map, muted, nb, hw = load()
    vpath = os.path.join(ROOT, 'verify-report.json')
    verify = json.load(open(vpath, encoding='utf-8')) if os.path.exists(vpath) else None
    html = build(base, pro, raw, extra, courses, sessions, verify, ai, concepts, v7, teach, sapp, harvest, questions, pplx, scope, info4, studycal, covers, info8, split_map, muted, nb, hw)
    print('v6: records', len(base['records']), '| lectures', len(raw['transcripts']), '| apps', len(raw['apps']) + len(sapp),
          '| cards', pro['stats']['cards'], '| quiz', pro['stats']['quiz'], '| ai', len(ai), '| concepts', sum(len(v['concepts']) for v in concepts.get('subjects', {}).values()))
    mkm = v7.get('mock', {})
    print('comments', teach.get('meta', {}).get('count'))
    print('v7: 모의고사', sum(x['count'] for x in mkm.get('subjects', [])), '문항 |',
          '치트시트', len(v7.get('cheat', {}).get('items', {})), '과목')
    print('4단 인포그래픽', len(info4['cards']), '회차', sum(len(v) for v in info4['cards'].values()), '장 (1회차 4장)')
    print('8단 인포그래픽', len(info8['cards']), '회차', sum(len(v) for v in info8['cards'].values()), '장 (1회차 8장, 3D 그림 %d장 + 케션 %d개)'
          % (sum(len(v) for v in info8['cards'].values()) * 2, sum(len(v) for v in info8['cards'].values()) * 2))
    print('표지 이미지', len(covers), '장 ·', round(sum(len(v) for v in covers.values()) / 1048576, 2), 'MB(base64)')
    print('8단 그림 분산 맵', len(split_map), '회차 →', [sum(1 for v in split_map.values() if v == i) for i in (1, 2, 3)], '장씩 3사이트')
    print('bytes', len(html.encode()), 'MB', round(len(html.encode()) / 1048576, 2), '| verify', bool(verify))
    scripts = html.count('</script')
    if scripts != 1:
        print('WARN: </script count', scripts)
    if '--check' in sys.argv:
        return
    for out in OUTS:
        os.makedirs(os.path.dirname(out), exist_ok=True)
        with open(out, 'w', encoding='utf-8') as f:
            f.write(html)
        print('wrote', os.path.relpath(out, REPO), hashlib.sha256(html.encode()).hexdigest()[:12])


if __name__ == '__main__':
    main()
