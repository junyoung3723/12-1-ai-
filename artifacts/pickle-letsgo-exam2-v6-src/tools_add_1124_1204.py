# -*- coding: utf-8 -*-
"""[pickle-letsgo] 2026-12-04 · 12/01 4교시 영어Ⅱ 병합 + 11/24(화) 1·2·3교시 원음 3건 추가

1) 12/01 4교시 영어Ⅱ — `bz1201eng`(베이즈 회의록) + `t1201p4`(퍼플렉시티 전사)를 한 회차로 병합.
   두 전사는 같은 수업(29번 생존·사망률 → 32번 대중문화·사법 독립)이고, 베이즈 회의록이 음성 인식이
   깨끗해 본문 기준으로 삼는다. 겹치는 구간은 한 번만 남기고, 편집 구분선(▍)만 넣는다(내용 창작 없음).
2) 11/24(화) 1·2·3교시 — 사용자가 올린 원음 3건(수학·정치·독서)을 날짜·교시 특정 후 추가.
   - 시각 특정: 두 m4a의 tkhd 생성 시각 차 3,540초(59분) → 연속 두 교시(수학 → 정치).
     2026-11-24(화) 시간표가 `1 미적분Ⅰ · 2 정치 · 3 독서와작문`이고, 기존 기록 `tr1124p3`이
     "11/24 3교시 주제 통합적 읽기"를 요약으로 남기고 있어 세 건이 같은 날 1·2·3교시로 맞는다.
   - `tr1124p3`(232자 요약)은 같은 수업의 요약이므로 원음 전문으로 보강하고 요약은 머리에 남긴다.
3) 개인정보: 급우 이름·호명을 `○○`로 마스킹한다(AGENTS.md 2-3).

실행: python3 tools_add_1124_1204.py [--check]
"""
import io, json, os, re, sys

ROOT = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(ROOT, '..', '..'))
RAW = os.path.join(ROOT, 'data', 'raw.json')
ATT = '/workspace/attachments/2026-12-04'
SRC = {
    'calc': os.path.join(ATT, '1 수학_original-955d87ae1e9e408e8d4f214a6bb256f9.txt'),
    'pol': os.path.join(ATT, '2정치_original-c3b0a012ddbb48c6841ab7a993aeefaa.txt'),
    'kor': os.path.join(ATT, '3독서_original-cd10d2a7f21f4ae391c744acf2289f71.txt'),
}
MASK = [
    # 11/24 정치 원음 — 호명된 급우
    ('민석이', '○○이'), ('성준이', '○○이'), ('이승훈', '○○'), ('민재', '○○'),
    # 12/01 영어 원음 — 남아 있던 급우 실명
    ('김현서', '○○'), ('현서야', '○○야'), ('현서가', '○○가'), ('현서', '○○'),
    # 11/24 독서 원음
    ('민서가', '○○가'),
]


def read_txt(path):
    b = open(path, 'rb').read()
    if b[:2] in (b'\xfe\xff', b'\xff\xfe'):
        s = b.decode('utf-16')
    else:
        s = b.decode('utf-8-sig')
    return s


def tidy(s):
    """삼성 녹음기 STT → 앱 본문. 머리말 제거, [MM:SS] 단위 문단으로 묶는다."""
    s = s.replace('\r', '')
    lines = [l.strip() for l in s.split('\n')]
    lines = [l for l in lines if l and l != 'AI로 생성된 콘텐츠입니다']
    out, buf, stamp = [], '', ''
    for l in lines:
        m = re.fullmatch(r'(\d{1,3}:\d{2})', l)
        if m:
            if buf.strip():
                out.append((stamp + ' ' + buf.strip()).strip())
            stamp = '[' + m.group(1) + ']'
            buf = ''
        else:
            buf += ' ' + l
    if buf.strip():
        out.append((stamp + ' ' + buf.strip()).strip())
    # 너무 잘게 나뉜 줄은 300자 안팎으로 다시 묶는다
    merged, cur = [], ''
    for p in out:
        if len(cur) + len(p) < 320:
            cur = (cur + ' ' + p).strip()
        else:
            if cur:
                merged.append(cur)
            cur = p
    if cur:
        merged.append(cur)
    return '\n'.join(merged)


def masking(s):
    for a, b in MASK:
        s = s.replace(a, b)
    return s


def build_eng(T):
    """12/01 4교시 영어Ⅱ — 베이즈 회의록 + 퍼플렉시티 전사를 한 회차로."""
    bz = T['bz1201eng']
    px = T['t1201p4']
    body = bz['body'].replace('\r', '')
    # 편집 구분선 — 32번으로 넘어가는 지점
    body = body.replace('자, 오케이. 32번.', '▍32번 — 대중문화와 사법기관의 독립\n자, 오케이. 32번.', 1)
    body = body.replace('네. 그러면은 다음 시간에는 우리가.', '▍마무리 — 34번 예고 · 문법 3·4과 암기\n네. 그러면은 다음 시간에는 우리가.', 1)
    head = (
        '▍12/01(화) 4교시 영어Ⅱ — 생존·사망률 지문(29번) · 대중문화와 사법 독립(32번)\n'
        '▍출처: 베이즈 AI 회의록 + 퍼플렉시티 전사 — 같은 수업을 잡은 두 녹음을 한 회차로 합쳤습니다.\n'
        '▍퍼플렉시티 전사는 수업 도입(‘완전한 문장’ 확인)부터 잡았지만 음성 인식 오류가 많아'
        '(hurdle→“허들/He owns her world”, baboon→“gecko”, figures→“peaches”), 본문은 베이즈 회의록을 기준으로 하고 '
        '두 전사가 겹치는 구간은 한 번만 남겼습니다. 원본 두 세션 링크는 ‘원본 링크’ 탭에 그대로 있습니다.\n'
    )
    body = head + body.strip()
    body = masking(body)
    bz = dict(bz)
    bz['title'] = '12/01 4교시 영어Ⅱ — 생존·사망률 지문과 대중문화·사법 독립 (베이즈+퍼플렉시티 병합)'
    bz['source'] = 'BAZE 회의록 + 퍼플렉시티 전사(병합·정돈)'
    bz['body'] = body
    bz['chars'] = len(body)
    bz['merged_from'] = ['bz1201eng', 't1201p4']
    return bz


def main():
    check = '--check' in sys.argv
    raw = json.load(open(RAW, encoding='utf-8'))
    tr = raw['transcripts']
    T = {t['id']: t for t in tr}

    # --- 1) 영어 병합 -------------------------------------------------------
    merged = build_eng(T)
    tr = [t for t in tr if t['id'] != 't1201p4']
    for i, t in enumerate(tr):
        if t['id'] == 'bz1201eng':
            tr[i] = merged
    # --- 2) 11/24 원음 3건 --------------------------------------------------
    specs = [
        ('m1124p1calc', '2026-11-24', 1, '미적분Ⅰ', 'calc',
         '11/24 1교시 미적분Ⅰ — 절댓값 함수의 정적분과 넓이 (원음 전사)'),
        ('m1124p2pol', '2026-11-24', 2, '정치', 'pol',
         '11/24 2교시 정치 — 행정부: 대통령의 지위와 권한 (원음 전사)'),
    ]
    for lid, date, period, subj, key, title in specs:
        if lid in T:
            print('SKIP(이미 있음)', lid)
            continue
        body = masking(tidy(read_txt(SRC[key])))
        tr.append({'id': lid, 'date': date, 'period': period, 'subject': subj,
                   'title': title, 'source': '기기 녹음 STT(삼성 녹음기) — 원음 전사',
                   'chars': len(body), 'body': body})
        T[lid] = tr[-1]
    # 독서 11/24 3교시 — 기존 요약(tr1124p3)을 원음 전문으로 보강
    kor_body = masking(tidy(read_txt(SRC['kor'])))
    old = T['tr1124p3']
    stub = old['body'].strip()
    head = ('▍11/24(화) 3교시 독서와작문 — 주제 통합적 읽기(빌 게이츠 · 인류세 · DMZ 르포)\n'
            '▍출처: 기기 녹음(삼성 녹음기 STT) 원음 전사. 아래 머리말은 이전에 남아 있던 수업 기록 요약입니다.\n'
            '▍[기존 요약]\n' + stub + '\n')
    body = head + kor_body
    for i, t in enumerate(tr):
        if t['id'] == 'tr1124p3':
            t = dict(t)
            t['title'] = '11/24 3교시 독서와 작문 — 주제 통합적 읽기(빌 게이츠·인류세·DMZ 르포) (원음 전사)'
            t['source'] = '기기 녹음 STT(삼성 녹음기) — 원음 전사'
            t['body'] = body
            t['chars'] = len(body)
            tr[i] = t
    raw['transcripts'] = tr
    n = len([t for t in tr if t['subject'] in ('독서와작문', '물리학Ⅰ', '정치', '영어Ⅱ', '생명과학', '미적분Ⅰ', '법과사회')])
    chars = sum(t['chars'] for t in tr if t['subject'] in ('독서와작문', '물리학Ⅰ', '정치', '영어Ⅱ', '생명과학', '미적분Ⅰ', '법과사회'))
    print('전사', n, '회차 ·', f'{chars:,}자')
    for lid in ('bz1201eng', 'm1124p1calc', 'm1124p2pol', 'tr1124p3'):
        t = {x['id']: x for x in tr}[lid]
        print(' ', lid, t['date'], t['period'], t['chars'], t['title'][:44])
    if check:
        return
    json.dump(raw, open(RAW, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))


if __name__ == '__main__':
    main()
