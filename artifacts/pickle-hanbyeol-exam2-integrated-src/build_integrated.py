#!/usr/bin/env python3
"""2차고사 통합 PRO 빌더 — style + head + 데이터(BASE/PRO/RAW/EXTRA/VERIFY) + js → 단일 HTML.

사용:
  python3 build_integrated.py            # 검증 후 artifacts·exports에 쓰기
  python3 build_integrated.py --check    # 쓰지 않고 검사만
"""
import json, glob, os, sys, hashlib

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(ROOT, 'src')
REPO = os.path.abspath(os.path.join(ROOT, '..', '..'))
OUTS = [
    os.path.join(REPO, 'artifacts', 'pickle-hanbyeol-exam2-integrated-pro.html'),
    os.path.join(REPO, 'artifacts', 'exam2-full-1019-1201-app.html'),
    os.path.join(REPO, 'exports', 'exam2-6subjects-integrated-pro.html'),
    os.path.join(REPO, 'exports', 'exam2-6subjects-final.html'),
]
ORDER = ['독서와작문', '물리학Ⅰ', '정치', '영어Ⅱ', '생명과학', '미적분Ⅰ']


def js_json(obj):
    s = json.dumps(obj, ensure_ascii=False, separators=(',', ':'))
    return s.replace('</', '<\\/').replace('\u2028', '\\u2028').replace('\u2029', '\\u2029')


def load_data():
    base = json.load(open(os.path.join(ROOT, 'base.json'), encoding='utf-8'))
    subs = [json.load(open(f, encoding='utf-8')) for f in sorted(glob.glob(os.path.join(ROOT, 'data', '*.json')))
            if os.path.basename(f) not in ('raw.json', 'extras.json')]
    subs.sort(key=lambda d: ORDER.index(d['subj']))
    assert [d['subj'] for d in subs] == ORDER, [d['subj'] for d in subs]
    ids = set()
    for d in subs:
        for c in d['cards']:
            assert c['id'] not in ids, c['id']; ids.add(c['id'])
            for k in ('unit', 'src', 'q', 'a', 'trap', 'keys'):
                assert c.get(k), (c['id'], k)
        for q in d['quiz']:
            assert q['id'] not in ids, q['id']; ids.add(q['id'])
            assert q['type'] in ('mcq', 'ox', 'short'), q
            if q['type'] == 'mcq':
                assert len(q['opts']) == 4 and 0 <= q['a'] < 4, q['id']
    pro = {'subjects': subs, 'stats': {'cards': sum(len(d['cards']) for d in subs),
                                       'quiz': sum(len(d['quiz']) for d in subs)}}
    raw = json.load(open(os.path.join(ROOT, 'data', 'raw.json'), encoding='utf-8'))
    extra = json.load(open(os.path.join(ROOT, 'data', 'extras.json'), encoding='utf-8'))
    return base, pro, raw, extra


def build(base, pro, raw, extra, verify):
    css = open(os.path.join(SRC, 'style.css'), encoding='utf-8').read()
    css += '\n' + open(os.path.join(SRC, 'style-extra.css'), encoding='utf-8').read()
    head = open(os.path.join(SRC, 'head.html'), encoding='utf-8').read().replace('<!--STYLE-->', '<style>\n' + css + '</style>')
    js = '\n'.join(open(p, encoding='utf-8').read() for p in sorted(glob.glob(os.path.join(SRC, 'js', '*.js'))))
    payload = ('const BASE = ' + js_json(base) + ';\n'
               'const PRO = ' + js_json(pro) + ';\n'
               'const RAW = ' + js_json(raw) + ';\n'
               'const EXTRA = ' + js_json(extra) + ';\n'
               'const VERIFY = ' + js_json(verify) + ';\n')
    return head + '<script>\n' + payload + js + '\n</script>\n</body>\n</html>\n'


def main():
    base, pro, raw, extra = load_data()
    vpath = os.path.join(ROOT, 'verify-report.json')
    verify = json.load(open(vpath, encoding='utf-8')) if os.path.exists(vpath) else None
    html = build(base, pro, raw, extra, verify)
    print('records', len(base['records']), 'cards', pro['stats']['cards'], 'quiz', pro['stats']['quiz'],
          'raw', len(raw['transcripts']), 'apps', len(raw['apps']),
          'compare', len(extra['compare']), 'essay', len(extra['essay']))
    print('bytes', len(html.encode()), 'MB', round(len(html.encode()) / 1048576, 2),
          'verify', bool(verify))
    for bad in ('</script', 'undefined'):
        if bad == '</script' and html.count('</script') != 1:
            print('WARN: </script count', html.count('</script'))
    if '--check' in sys.argv:
        return
    for out in OUTS:
        os.makedirs(os.path.dirname(out), exist_ok=True)
        with open(out, 'w', encoding='utf-8') as f:
            f.write(html)
        print('wrote', out, hashlib.sha1(html.encode()).hexdigest()[:10])


if __name__ == '__main__':
    main()
