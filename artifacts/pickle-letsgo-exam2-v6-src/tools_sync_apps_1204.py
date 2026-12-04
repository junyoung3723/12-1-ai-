# -*- coding: utf-8 -*-
"""[pickle-letsgo] 2026-12-04 · 통합 회차 학습앱의 해설면을 통합 AI 해설로 맞춘다.

tools_dedup_1204.py가 카드·빈칸·대조·재조립·시험신호를 합집합으로 합친 뒤,
build_ai_notes.py가 만든 통합 해설(line·concept·points·traps·memo)을 앱 안내문에 반영한다.
(카드·빈칸 등 연습 데이터는 그대로 두고 설명면만 갱신)

실행: python3 build_ai_notes.py && python3 tools_sync_apps_1204.py
"""
import json, os, re

ROOT = os.path.dirname(os.path.abspath(__file__))
PAIRS = ['h20261126p5bio', 'h20261117p4kor']
DRE = re.compile(r'const D=(\{.*?\});\n', re.S)


def main():
    p = os.path.join(ROOT, 'data', 'apps97.json')
    apps = json.load(open(p, encoding='utf-8'))
    notes = json.load(open(os.path.join(ROOT, 'data', 'ai_notes.json'), encoding='utf-8'))
    by = {a['lectid']: a for a in apps}
    for lid in PAIRS:
        a, n = by[lid], notes[lid]
        m = DRE.search(a['html'])
        D = json.loads(m.group(1))
        D['line'] = n['line']
        D['concept'] = n['concept']
        D['points'], D['traps'], D['memo'] = n['points'], n['traps'], n['memo']
        body = json.dumps(D, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
        start = m.start(1) - len('const D=')
        a['html'] = a['html'][:start] + 'const D=' + body + a['html'][m.end(1):]
        a['kb'] = round(len(a['html'].encode()) / 1024, 1)
        print('synced', lid, '| kb', a['kb'], '| concept', len(D['concept']))
    json.dump(apps, open(p, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print('apps', len(apps), '| bytes', os.path.getsize(p))


if __name__ == '__main__':
    main()
