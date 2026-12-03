# -*- coding: utf-8 -*-
"""[pickle-hanbyeol] 2026-12-04 · 빠진 날 추가 발굴분을 앱 데이터에 반영

사용법(저장소 루트):
    python3 artifacts/pickle-hanbyeol-missing-days-harvest/apply_to_app.py --data artifacts/pickle-letsgo-exam2-v6-src/data

하는 일
  1) harvest-records.json 의 kind=new 항목을 data/raw.json transcripts 에 새 회차로 추가
  2) kind=append 항목은 기존 회차 본문 뒤에 원음 전사를 덧붙임(이미 붙어 있으면 건너뜀)
  3) data/origins.json sessions 의 해당 회차에 퍼플렉시티/베이즈 링크 추가
  4) chars·coverage.chars 재계산, masking 기록 갱신
  5) 이미 적용된 항목은 건너뛰므로 여러 번 실행해도 안전
"""
import json, os, argparse, datetime

HERE = os.path.dirname(os.path.abspath(__file__))
MARK = '[추가 발굴 원음 전사'   # append 중복 방지 표식

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--data', default='artifacts/pickle-letsgo-exam2-v6-src/data')
    a = ap.parse_args()
    recs = json.load(open(os.path.join(HERE, 'harvest-records.json'), encoding='utf-8'))
    rp = os.path.join(a.data, 'raw.json')
    op = os.path.join(a.data, 'origins.json')
    raw = json.load(open(rp, encoding='utf-8'))
    origins = json.load(open(op, encoding='utf-8'))
    by_id = {t['id']: t for t in raw['transcripts']}
    added, appended, linked = [], [], []

    for r in recs:
        if r['kind'] == 'new':
            if r['id'] in by_id:
                continue
            raw['transcripts'].append({
                'id': r['id'], 'date': r['date'], 'period': r['period'], 'subject': r['subject'],
                'title': r['title'], 'source': r['source_label'], 'chars': len(r['text']), 'body': r['text'],
            })
            added.append(r['id'])
        else:
            t = by_id.get(r['id'])
            if not t:
                continue
            if MARK in t['body']:
                continue
            t['body'] = t['body'].rstrip() + (
                f"\n\n{MARK} — {r['source_label']}]\n\n" + r['text'])
            t['chars'] = len(t['body'])
            appended.append(r['id'])
        # origins 연결 (sessions 는 {회차ID: {status, perplexity[], baze[], note}} 형태)
        sess = origins.get('sessions')
        if isinstance(sess, list):
            sess = {x.get('id') or x.get('transcript'): x for x in sess}
            origins['sessions'] = sess
        ent = sess.get(r['id'])
        if ent is None:
            ent = sess[r['id']] = {'status': 'linked', 'perplexity': [], 'baze': [], 'note': ''}
        key = 'baze' if 'baze.co' in r['url'] else 'perplexity'
        arr = ent.setdefault(key, [])
        if not any(x.get('url') == r['url'] for x in arr):
            arr.append({'url': r['url'], 'label': '베이즈 회의록' if key == 'baze' else '퍼플렉시티 세션',
                        'title': r['title']})
            linked.append(r['id'])

    cov = raw.get('coverage') or {}
    cov['lessons'] = sum(1 for t in raw['transcripts'])
    cov['chars'] = sum(len(t['body']) for t in raw['transcripts'] if not t['id'].startswith('tapp'))
    cov['note'] = 'chars = 앱 HTML 전재(tapp*) 제외 전사 본문 합계(2026-12-04 빠진 날 추가 발굴 반영)'
    cov['last'] = max(cov.get('last', '2026-12-03'), '2026-12-03')
    raw['coverage'] = cov
    mk = raw.setdefault('masking', {})
    mk['added_2026_12_04_missing_days'] = [
        '빠진 날 추가 발굴 5건(10/19 법과사회·10/20 독서·10/23 독서 BAZE·11/17 법과사회 원음·11/10 독서 원음)의 급우·교사 실명 ○○ 처리'
    ]

    json.dump(raw, open(rp, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    json.dump(origins, open(op, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(json.dumps({'added': added, 'appended': appended, 'origins_linked': linked,
                      'transcripts': len(raw['transcripts']), 'coverage': cov}, ensure_ascii=False, indent=1))

if __name__ == '__main__':
    main()
