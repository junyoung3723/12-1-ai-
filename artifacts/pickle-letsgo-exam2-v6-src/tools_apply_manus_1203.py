# -*- coding: utf-8 -*-
"""[pickle-letsgo] 2026-12-03 · PR #36 마누스 원음 전사 10건 → v6 앱 데이터(raw.json) 통합

- 응시 6과목만 반영(심리 1반 제외).
- 기존 회차와 같은 날짜·교시면 본문을 합쳐 한 회차로 유지하고, 비어 있던 회차는 본문을 채운다.
- 새 회차는 raw.json의 transcripts에 추가하면 앱이 '추가 회차' 단원으로 자동 편성한다.
- 원문 링크(origins.json)에는 새 회차의 상태·근거를 남긴다.

실행: python3 tools_apply_manus_1203.py [--check]
"""
import json, os, re, sys

ROOT = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(ROOT, '..', '..'))
AUDIO = os.path.join(REPO, 'artifacts', 'manus-q-audio-transcripts-2026-12-03')
RAW = os.path.join(ROOT, 'data', 'raw.json')
ORIG = os.path.join(ROOT, 'data', 'origins.json')

TS = re.compile(r'^\[(\d+):(\d+)\.\d+ - (\d+):(\d+)\.\d+\]\s*')

SRC_AUDIO = '원음 전사(마누스 큐 · whisper, 2026-12-03)'


def read_body(path, max_sec=None):
    """전사 TXT → 앱 본문. 타임스탬프를 떼고 3~4문장씩 한 줄로 묶는다."""
    out, buf, n = [], [], 0
    for line in open(path, encoding='utf-8'):
        line = line.strip()
        if not line:
            continue
        m = TS.match(line)
        if m:
            sec = int(m.group(1)) * 60 + int(m.group(2))
            if max_sec is not None and sec > max_sec:
                break
            line = line[m.end():]
        if not line:
            continue
        buf.append(line)
        n += len(line)
        if n >= 260:
            out.append(' '.join(buf))
            buf, n = [], 0
    if buf:
        out.append(' '.join(buf))
    return '\n'.join(out)


# (파일 접두, id, date, period, subject, title, source_note, max_sec, append_to)
PLAN = [
    ('manus-q-transcript-11.6...3독서.txt', 'tr1106p3', '2026-11-06', '3', '독서와작문',
     '11/06 3교시 독서와작문 — 「악의 평범성」 아이히만·아렌트 원음 전사', None, None, None),
    ('manus-q-transcript-11.6...4영어.txt', 'm1106p4eng', '2026-11-06', '4', '영어Ⅱ',
     '11/06 4교시 영어Ⅱ — 원음 전사(과제 안내·문법)', None, None, None),
    ('manus-q-transcript-11.23...5영어.txt', 'm1123p5phys', '2026-11-23', '5', '물리학Ⅰ',
     '11/23 5교시 물리학Ⅰ — 파동의 간섭·이중 슬릿(파일명은 영어)', '파일명과 전사 내용 불일치 — 내용은 물리학Ⅰ', 36 * 60, None),
    ('manus-q-transcript-11.23...5영어-offset7200.txt', 'm1123p9calc', '2026-11-23', '0', '미적분Ⅰ',
     '11/23 녹음 후반부 — 두 곡선 사이의 넓이(미적분)', '같은 녹음 파일의 2시간 이후 구간 — 교시 미상', None, None),
    ('manus-q-transcript-11.30...1물리.txt', 'm1130p1phys', '2026-11-30', '1', '물리학Ⅰ',
     '11/30 1교시 물리학Ⅰ — 수행평가 안내·문항 풀이', None, None, None),
    ('manus-q-transcript-11.30...1물리1.txt', 'm1130p1phys', '2026-11-30', '1', '물리학Ⅰ', '', None, None, None),
    ('manus-q-transcript-11.30...1물리2.txt', 'm1130p1phys', '2026-11-30', '1', '물리학Ⅰ', '', None, None, None),
    ('manus-q-transcript-11.30...2물리.txt', 'tr1130p2', '2026-11-30', '2', '물리학Ⅰ', '', None, None, 'append'),
    ('manus-q-transcript-11.30...3정치.txt', 'h20261130p3pol', '2026-11-30', '3', '정치', '', None, None, 'append'),
    ('manus-q-transcript-11.30...4물리.txt', 'm1130p4phys', '2026-11-30', '4', '물리학Ⅰ',
     '11/30 4교시 물리학Ⅰ — 빛의 이중성 정리·문제 풀이', None, None, None),
    ('manus-q-transcript-11.30...7독서.txt', 'm1130p7kor', '2026-11-30', '7', '독서와작문',
     '11/30 7교시 독서와작문 — DMZ·인류세 지문 문항 풀이', None, None, None),
    ('manus-q-transcript-12.1...3미적(1반).txt', 'm1201p3calc1', '2026-12-01', '3', '미적분Ⅰ',
     '12/01 3교시(옆반 1반) 미적분 — 시험 대비 참고', '옆반(1반) 자료 — 본인 시간표 아님', None, None),
    ('manus-q-transcript-12.2...2생과.txt', 'm1202p2bio', '2026-12-02', '2', '생명과학',
     '12/02 2교시 생명과학 — 동물 발생·분류 정리', None, None, None),
]

SEP = '\n\n── 원음 전사 추가(2026-12-03, 마누스 큐) ──\n\n'


def main():
    check = '--check' in sys.argv
    raw = json.load(open(RAW, encoding='utf-8'))
    orig = json.load(open(ORIG, encoding='utf-8'))
    by_id = {t['id']: t for t in raw['transcripts']}
    created, appended, filled = [], [], []

    # 같은 id로 여러 파일을 이어 붙이는 경우 순서대로 처리
    acc = {}
    for fname, tid, date, period, subj, title, note, max_sec, mode in PLAN:
        body = read_body(os.path.join(AUDIO, fname), max_sec)
        acc[tid] = (acc[tid] + '\n\n' + body) if tid in acc else body

    seen = set()
    for fname, tid, date, period, subj, title, note, max_sec, mode in PLAN:
        if tid in seen:
            continue
        seen.add(tid)
        body = acc[tid]
        t = by_id.get(tid)
        if t and mode == 'append':
            t['body'] = t['body'].rstrip() + SEP + body
            t['chars'] = len(t['body'])
            t['source'] = t['source'] + ' + ' + SRC_AUDIO
            appended.append(tid)
        elif t:
            before = t['chars']
            t['body'] = body
            t['chars'] = len(body)
            t['title'] = title or t['title']
            t['source'] = SRC_AUDIO
            if note:
                t['note'] = note
            filled.append((tid, before, t['chars']))
        else:
            nt = {'id': tid, 'date': date, 'period': period, 'subject': subj,
                  'title': title, 'source': SRC_AUDIO, 'chars': len(body), 'body': body}
            if note:
                nt['note'] = note
            raw['transcripts'].append(nt)
            by_id[tid] = nt
            created.append(tid)

    raw['transcripts'].sort(key=lambda x: (x['date'], str(x['period']), x['id']))
    body_only = [t for t in raw['transcripts'] if not t['id'].startswith('tapp')]
    cov = raw.setdefault('coverage', {})
    cov['lessons'] = len(raw['transcripts'])
    cov['chars'] = sum(t['chars'] for t in body_only)
    cov['last'] = max(t['date'] for t in raw['transcripts'])
    cov['note'] = 'chars = 앱 HTML 전재(tapp*) 제외 전사 본문 합계(2026-12-03 마누스 원음 전사 통합 후 재계산)'
    mk = raw.setdefault('masking', {})
    mk['added_2026_12_03'] = ['마누스 원음 전사 10건의 급우 실명 ○○ 처리(2차 포함)']

    s = orig['sessions']
    for fname, tid, date, period, subj, title, note, max_sec, mode in PLAN:
        if tid in s:
            if mode == 'append':
                s[tid]['note'] = (s[tid].get('note', '') + ' / 2026-12-03 마누스 원음 전사 추가').strip(' /')
            continue
        s[tid] = {'status': 'missing', 'perplexity': [], 'baze': [],
                  'note': (note or '원음 전사만 확보 — 퍼플렉시티·베이즈 원본 링크 미확인'),
                  'evidence': ['artifacts/manus-q-audio-transcripts-2026-12-03/']}
    orig['meta']['updated'] = '2026-12-03'

    print('created', created)
    print('appended', appended)
    print('filled', filled)
    print('coverage', cov['lessons'], cov['chars'], cov['last'])
    if not check:
        json.dump(raw, open(RAW, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
        json.dump(orig, open(ORIG, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
        print('wrote raw.json · origins.json')


if __name__ == '__main__':
    main()
