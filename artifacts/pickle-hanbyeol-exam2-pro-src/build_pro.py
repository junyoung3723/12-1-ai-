#!/usr/bin/env python3
"""2차고사 PRO 빌더 — head + BASE/PRO 데이터 + app.js → 단일 HTML.

사용:
  python3 build_pro.py            # 데이터 검증 후 산출물 3곳에 쓰기
  python3 build_pro.py --check    # 쓰지 않고 검증만
"""
import json, glob, os, sys, hashlib

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(ROOT, 'src')
REPO = os.path.abspath(os.path.join(ROOT, '..', '..'))
OUTS = [
    os.path.join(REPO, 'artifacts', 'pickle-hanbyeol-exam2-6subjects-enriched.html'),
    os.path.join(REPO, 'exports', 'pickle-hanbyeol-exam2-6subjects-enriched.html'),
    os.path.join(REPO, 'exports', 'exam2-6subjects-pro.html'),
]

def load_data():
    base = json.load(open(os.path.join(ROOT, 'base.json'), encoding='utf-8'))
    subs = []
    for f in sorted(glob.glob(os.path.join(ROOT, 'data', '*.json'))):
        subs.append(json.load(open(f, encoding='utf-8')))
    order = ['독서와작문', '물리학Ⅰ', '정치', '영어Ⅱ', '생명과학', '미적분Ⅰ']
    subs.sort(key=lambda d: order.index(d['subj']))
    assert [d['subj'] for d in subs] == order, [d['subj'] for d in subs]
    ids = set()
    for d in subs:
        for c in d['cards']:
            assert c['id'] not in ids, c['id']; ids.add(c['id'])
            for k in ('unit', 'src', 'q', 'a', 'trap', 'keys'):
                assert c.get(k), (c['id'], k)
        for q in d['quiz']:
            assert q['id'] not in ids, q['id']; ids.add(q['id'])
            assert q['type'] in ('mcq', 'ox', 'short'), q
            assert q.get('why') and q.get('trap') and q.get('unit'), q['id']
            if q['type'] == 'mcq':
                assert len(q['opts']) == 4 and 0 <= q['a'] < 4, q['id']
    pro = {'subjects': subs, 'stats': {'cards': sum(len(d['cards']) for d in subs),
                                       'quiz': sum(len(d['quiz']) for d in subs)}}
    return base, pro

def build(base, pro):
    head = open(os.path.join(SRC, 'head.html'), encoding='utf-8').read()
    js = open(os.path.join(SRC, 'app.js'), encoding='utf-8').read()
    tail = open(os.path.join(SRC, 'tail.html'), encoding='utf-8').read()
    payload = 'const BASE = ' + json.dumps(base, ensure_ascii=False, separators=(',', ':')) + ';\n' \
              'const PRO = ' + json.dumps(pro, ensure_ascii=False, separators=(',', ':')) + ';\n'
    return head + '<script>\n' + payload + js + '\n</script>' + tail

def main():
    base, pro = load_data()
    html = build(base, pro)
    n_cards = pro['stats']['cards']; n_quiz = pro['stats']['quiz']
    print('records', len(base['records']), 'days', len({r['d'] for r in base['records']}),
          'k-items', sum(len(r['k']) for r in base['records']))
    print('cards', n_cards, 'quiz', n_quiz, 'bytes', len(html.encode()))
    if '--check' in sys.argv:
        return
    for out in OUTS:
        os.makedirs(os.path.dirname(out), exist_ok=True)
        with open(out, 'w', encoding='utf-8') as f:
            f.write(html)
        print('wrote', out, hashlib.sha1(html.encode()).hexdigest()[:10])

if __name__ == '__main__':
    main()
