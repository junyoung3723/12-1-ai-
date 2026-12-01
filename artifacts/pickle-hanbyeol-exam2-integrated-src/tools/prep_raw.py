# -*- coding: utf-8 -*-
"""원문 전사본 · 기존 학습앱 데이터 준비 (개인정보 마스킹 포함)

- 입력: /workspace/work/archive2/data.json (items/texts/appfiles)
         /workspace/exports/sem2-exam2-apps/*.html
- 출력: ../data/raw.json
AGENTS.md 규칙 3·6: 실명·학번·연락처·이메일·다른 학생 식별 정보는 마스킹/제외.
"""
import json, os, re, sys

ROOT = '/workspace'
ARCH = os.path.join(ROOT, 'work/archive2/data.json')
APPDIR = os.path.join(ROOT, 'exports/sem2-exam2-apps')
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'data/raw.json')

SIX = {'독서와 작문': '독서와작문', '물리학': '물리학Ⅰ', '정치': '정치',
       '영어Ⅱ': '영어Ⅱ', '생명과학': '생명과학', '미적분Ⅰ': '미적분Ⅰ'}

# ── 마스킹 ────────────────────────────────────────────────────────────
# 수업 중 호명된 학생 이름(교사가 부르는 이름). 전사본을 직접 확인해 뽑은 목록.
# 일반 명사와 겹치지 않는 이름은 어디서든, 겹치는 이름은 호격·지칭형만 가린다.
NAME_ALWAYS = ['민재', '민수', '예진', '서윤', '경민', '종우', '성준', '준영', '나연', '광진', '도영',
               '도윤', '시우', '헌영', '예성', '민석', '현석', '민성']
NAME_RULES = [
    (r"지우(?=가|야|래|한테|랑|도|를|에게|[(,)\s:’'\"|]|$)", '○○'),   # ‘지우고/지우는(지우다)’와 구분
    (r'(?:소리|현상|유나)(?=야|아)', '○○'),            # 일반 명사와 동음 — 호격만
    (r'지원(?=이|아|야|는|가|랑|한테|도|를|에게)', '○○'),  # ‘지원(지원하다)’과 구분 — 호격·지칭만
    (r'지원(?=\.)', '○○'),                                # 문장 끝 호명(‘이것도 지원.’)
    (r'이석(?=이|랑|한테|도|를|에게|,|\s)', '○○'),
]


def mask(body):
    # 1) 이메일
    body = re.sub(r'[\w.+-]+@[\w-]+\.[\w.]+', '[이메일 삭제]', body)
    # 2) 전화번호(휴대전화·유선)
    body = re.sub(r'\b01[016789][-.\s]?\d{3,4}[-.\s]?\d{4}\b', '[연락처 삭제]', body)
    body = re.sub(r'\b0\d{1,2}[-.\s]\d{3,4}[-.\s]\d{4}\b', '[연락처 삭제]', body)
    # 3) 학생 이름 — 호격·지칭 모두
    for nm in NAME_ALWAYS:
        body = body.replace(nm, '○○')
    for pat, rep in NAME_RULES:
        body = re.sub(pat, rep, body)
    # 4) 학번·출석번호 표기
    body = re.sub(r'\b\d{1,2}\s*번\s*(?:학생|출석)', '○○번 학생', body)
    return body


CLASSMATE = [n for n in NAME_ALWAYS if n not in ('준영',)]


def mask_app(html):
    """학습앱 HTML 안에 남은 급우 이름·연락처도 가린다(코드가 아닌 본문 문자열만 해당)."""
    for nm in CLASSMATE:
        html = html.replace(nm, '○○')
    for pat, rep in NAME_RULES:
        html = re.sub(pat, rep, html)
    html = re.sub(r'[\w.+-]+@[\w-]+\.[\w.]+', '[이메일 삭제]', html)
    return html


def clean_text(t):
    t = t.replace('\r\n', '\n')
    t = re.sub(r'<img[^>]*>', '', t)
    t = re.sub(r'\n{3,}', '\n\n', t)
    return t.strip()


def main():
    d = json.load(open(ARCH, encoding='utf-8'))
    items, texts, appfiles = d['items'], d['texts'], d['appfiles']

    # ── 전사본: 응시 6과목 교시에 연결된 원문 ─────────────────────────
    trs, seen = [], set()
    for it in items:
        if it['subject'] not in SIX:
            continue
        for tid in it['texts']:
            if tid not in texts or tid in seen:
                continue
            seen.add(tid)
            t = texts[tid]
            body = mask(clean_text(t['body']))
            trs.append(dict(id=tid, date=it['date'], period=it['period'], subject=SIX[it['subject']],
                            title=t['title'], source=t['source'], date2=t.get('date', it['date']),
                            chars=len(body), body=body))
    trs.sort(key=lambda x: (x['date'], x['period']))

    # ── 학습앱: 6과목 관련 앱 (교시 연결 + 이름 기반 미연결 앱) ────────
    link = {}
    for it in items:
        if it['subject'] not in SIX:
            continue
        for a in it['apps']:
            link.setdefault(a, dict(date=it['date'], period=it['period'], subject=SIX[it['subject']]))

    extra = {  # 교시 기록에 직접 연결되지 않았지만 6과목 학습앱인 것
        'aunk_정치_대통령제2원집정부제': ('정치', 'out'),
        'aunk_독서와작문_아홉켤레구두': ('독서와작문', 'out'),
        'a1111_국어_타자에대한상상력': ('독서와작문', 'out'),
        'a1118_p1_국어_카메라와워커눈길': ('독서와작문', 'in'),
        'a1118_p1_수학_삼차함수속도가속도': ('미적분Ⅰ', 'in'),
        'a1117_p3_수학_삼차함수정적분': ('미적분Ⅰ', 'in'),
        'a1116_p5_수학_정적분심화예습': ('미적분Ⅰ', 'in'),
        'a1117_p5_생명과학_가타카세포분열': ('생명과학', 'out'),
        'a1110_p6_생명과학_혈액형유전': ('생명과학', 'out'),
    }
    apps = []
    for name, path in appfiles.items():
        meta = link.get(name)
        subj, scope = (meta['subject'], 'in') if meta else (None, None)
        if name in extra and not meta:
            subj, scope = extra[name]
        elif name in extra:
            scope = extra[name][1]
        if not subj:
            continue
        html = mask_app(open(path, encoding='utf-8').read())
        label = name
        apps.append(dict(
            id=name, name=label, subject=subj, scope=scope,
            date=(meta or {}).get('date'), period=(meta or {}).get('period'),
            kb=round(len(html.encode('utf-8')) / 1024, 1), html=html))
    apps.sort(key=lambda a: (a['subject'], a['date'] or '9999', a['period'] or 0, a['name']))

    covered = sorted({(t['date'], t['period']) for t in trs})
    out = dict(
        transcripts=trs, apps=apps,
        coverage=dict(lessons=len(trs), subjects=sorted({t['subject'] for t in trs}),
                      first=trs[0]['date'] if trs else None, last=trs[-1]['date'] if trs else None,
                      chars=sum(t['chars'] for t in trs)),
        masking=dict(names=len(NAME_ALWAYS), rules=['이메일', '전화번호', '학생 이름', '출석번호']))
    json.dump(out, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print('transcripts', len(trs), 'chars', out['coverage']['chars'])
    print('apps', len(apps), 'MB', round(sum(a['kb'] for a in apps) / 1024, 2))
    print('out MB', round(os.path.getsize(OUT) / 1048576, 2))
    for t in trs:
        print(' ', t['date'], t['period'], t['subject'], t['chars'], t['title'][:40])


if __name__ == '__main__':
    main()
