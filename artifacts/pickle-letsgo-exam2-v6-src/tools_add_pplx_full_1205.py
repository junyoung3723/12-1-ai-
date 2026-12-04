#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""[pickle-hanbyeol] 퍼플렉시티 10/19~12/05 전수 재조사 결과를 앱 데이터에 넣는다.

하는 일
  1) data/pplx_study.json  : 새로 찾은 공부 세션 5건(질문·AI답변 전문)
  2) data/raw.json         : 11/17 4교시 영어Ⅱ 회차(h20261117p4eng) 추가 + coverage 갱신
  3) data/origins.json     : 그 회차의 퍼플렉시티 원본 링크
  4) data/questions.json   : 올린 첫 질문 원문
  5) data/ai_notes.json    : AI 해설(핵심·포인트·함정·메모)
  6) data/courses.json     : 영어Ⅱ 11월 단원에 편성
  7) data/apps97.json      : 회차 맞춤 학습앱 1개(1:1 유지)

실행: python3 tools_add_pplx_full_1205.py
"""
import json, os, re

ROOT = os.path.dirname(os.path.abspath(__file__))
HARVEST = os.path.join(ROOT, '..', 'pickle-hanbyeol-pplx-study-full-2026-12-05', 'pplx-study-full.json')
ID = 'h20261117p4eng'
DATE = '2026-11-17'
TITLE = '11/17 4교시 영어Ⅱ — 가정법 should 생략(주·요·명·제·필·권)과 with 분사구문'
SOURCE = '퍼플렉시티 세션 9132ff5b(2026-11-17 12:22 업로드) — 수업 녹음 STT 전문'
URL = 'https://www.perplexity.ai/search/9132ff5b-8b21-4968-a315-a0380a5273f6'


def app_obj():
    """회차 맞춤 학습앱(자가 포함 HTML). 카드 6 · 빈칸 6 · O/X 6."""
    cards = [
        ('주·요·명·제·필·권', '주장 insist · 요구 demand/request · 명령 order/command · 제안 suggest/propose · 필요 require · 권장 recommend'),
        ('that절 공식', '요구·제안 동사 + that + 주어 + (should) + 동사원형. should가 사라지면 동사원형만 남는다.'),
        ('수동이면', '(should) be + p.p. — The director insisted that the play (should) be performed again.'),
        ('insist 두 얼굴', '“~해야 한다고 주장” = 가정법(동사원형) / “~라고 주장” = 사실이므로 보통 시제(was).'),
        ('with 분사구문', 'with + 목적어 + 분사. 목적어가 스스로 하면 -ing, 당하면 p.p.'),
        ('시험 처리 순서', '동사 확인 → that절 → 주·요·명·제·필·권인가 → 수동인가 → (should) + 원형/be+p.p.'),
    ]
    blanks = [
        ('The manager requested that the weekly report (should) ___ submitted by Friday.', 'be'),
        ('The professor recommended that every student (should) ___ the chapter before class.', 'read'),
        ('The mother demanded that the child (should) ___ the toys away.', 'put'),
        ('She was jogging with her dog ___ alongside.', 'running'),
        ('The TV was still on, with his favorite show ___.', 'playing'),
        ('He insisted that he ___ innocent. (사실 주장)', 'was'),
    ]
    ox = [
        ('request 뒤 that절에서 should는 생략할 수 있다.', True),
        ('insist는 항상 가정법이라 that절에 동사원형만 온다.', False),
        ('수동 자리에서는 (should) be + p.p.가 된다.', True),
        ('with + 목적어 뒤에는 항상 -ing만 쓴다.', False),
        ('recommend는 “권장하다”라서 주·요·명·제·필·권에 들어간다.', True),
        ('should가 생략된 자리에는 과거형을 써야 한다.', False),
    ]
    import html as _h
    e = lambda s: _h.escape(s)
    card_html = ''.join(f'<div class="flip" data-f><div class="in"><div class="face"><div class="kw">{e(k)}</div><div class="mut">눌러서 뒤집기</div></div><div class="face b"><div class="ans">{e(v)}</div></div></div></div>' for k, v in cards)
    blank_html = ''.join(f'<div class="card"><div class="q">{i+1}. {e(q)}</div><div class="row"><input class="it" data-b="{i}" placeholder="답 입력"><button class="btn pri" data-bc="{i}">확인</button></div><div class="mut" data-br="{i}" style="margin-top:6px"></div></div>' for i, (q, a) in enumerate(blanks))
    ox_html = ''.join(f'<div class="card"><div class="q">{i+1}. {e(q)}</div><div class="row"><button class="btn" data-o="{i}" data-v="1">O</button><button class="btn" data-o="{i}" data-v="0">X</button></div><div class="mut" data-or="{i}" style="margin-top:6px"></div></div>' for i, (q, a) in enumerate(ox))
    js = '''<script>
const B=%s,O=%s;
document.querySelectorAll('[data-f]').forEach(x=>x.onclick=()=>x.classList.toggle('f'));
document.querySelectorAll('[data-bc]').forEach(b=>b.onclick=()=>{const i=+b.dataset.bc,v=(document.querySelector('[data-b="'+i+'"]').value||'').trim().toLowerCase();const r=document.querySelector('[data-br="'+i+'"]');const ok=v===B[i].toLowerCase();r.className='mut '+(ok?'ok':'no');r.textContent=ok?'정답 — '+B[i]:'다시: 정답은 '+B[i];});
document.querySelectorAll('[data-o]').forEach(b=>b.onclick=()=>{const i=+b.dataset.o,v=b.dataset.v==='1';const r=document.querySelector('[data-or="'+i+'"]');const ok=v===O[i];r.className='mut '+(ok?'ok':'no');r.textContent=ok?'정답':'다시: 정답은 '+(O[i]?'O':'X');});
</script>''' % (json.dumps([a for _, a in blanks], ensure_ascii=False), json.dumps([a for _, a in ox]))
    html = f'''<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>영어Ⅱ · 11/17 4교시 — 가정법 should 생략·with 분사구문</title>
<style>:root{{--bg:#0e1116;--card:#161c24;--line:#26303c;--ink:#e8eef6;--mut:#93a1b3;--acc:#0e7490}}*{{box-sizing:border-box}}html,body{{margin:0;background:var(--bg);color:var(--ink);font:14px/1.6 -apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Pretendard",system-ui,sans-serif}}body{{padding:14px 12px 40px}}.hd{{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:6px}}.bdg{{font-size:10.5px;font-weight:800;padding:3px 8px;border-radius:6px;background:var(--acc);color:#fff}}.ti{{font-size:16px;font-weight:800;margin:2px 0 4px}}.sub{{font-size:11.5px;color:var(--mut)}}.bar{{position:sticky;top:0;z-index:5;display:flex;gap:6px;overflow:auto;padding:10px 0 8px;background:linear-gradient(var(--bg) 70%,transparent)}}.bar button{{flex:0 0 auto;font:inherit;font-size:12px;font-weight:700;padding:6px 11px;border-radius:999px;border:1px solid var(--line);background:var(--card);color:var(--mut);cursor:pointer}}.bar button.on{{background:var(--acc);border-color:var(--acc);color:#fff}}.pane{{display:none}}.pane.on{{display:block}}.card{{border:1px solid var(--line);border-radius:14px;background:var(--card);padding:13px 14px;margin-bottom:10px}}.q{{font-size:14px;font-weight:650;line-height:1.6}}.mut{{color:var(--mut);font-size:12.5px}}.btn{{font:inherit;font-size:13px;font-weight:700;padding:8px 13px;border-radius:10px;border:1px solid var(--line);background:#1d2530;color:var(--ink);cursor:pointer}}.btn.pri{{background:var(--acc);border-color:var(--acc);color:#fff}}.row{{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}}input.it{{flex:1;min-width:0;font:inherit;padding:9px 11px;border-radius:10px;border:1px solid var(--line);background:#0b0f14;color:var(--ink)}}.flip{{perspective:1000px;cursor:pointer;min-height:120px;margin-bottom:10px}}.flip .in{{position:relative;transform-style:preserve-3d;transition:transform .45s;min-height:120px}}.flip.f .in{{transform:rotateY(180deg)}}.face{{position:absolute;inset:0;backface-visibility:hidden;border:1px solid var(--line);border-radius:14px;background:var(--card);padding:14px;display:flex;flex-direction:column;justify-content:center;gap:6px}}.face.b{{transform:rotateY(180deg)}}.kw{{font-size:19px;font-weight:800}}.ans{{font-size:13.5px;line-height:1.65}}.ok{{color:#34d399}}.no{{color:#fb7185}}</style></head><body>
<div class="hd"><span class="bdg">영어Ⅱ · 4교시</span><span class="sub">2026-11-17 · 퍼플렉시티 세션 9132ff5b</span></div>
<div class="ti">가정법 should 생략(주·요·명·제·필·권)과 with 분사구문</div>
<div class="bar"><button class="on" data-t="c">개념 카드</button><button data-t="b">빈칸</button><button data-t="o">O/X</button></div>
<div class="pane on" data-p="c">{card_html}</div><div class="pane" data-p="b">{blank_html}</div><div class="pane" data-p="o">{ox_html}</div>
{js}
<script>document.querySelectorAll('.bar button').forEach(b=>b.onclick=()=>{{document.querySelectorAll('.bar button').forEach(x=>x.classList.toggle('on',x===b));document.querySelectorAll('.pane').forEach(p=>p.classList.toggle('on',p.dataset.p===b.dataset.t));}});</script>
</body></html>'''
    return {'id': 'sapp_' + ID, 'name': '영어Ⅱ · 4교시 맞춤 학습앱', 'subject': '영어Ⅱ', 'date': DATE, 'period': 4,
            'lectid': ID, 'kb': round(len(html.encode()) / 1024, 1), 'html': html}


def load(name):
    return json.load(open(os.path.join(ROOT, 'data', name), encoding='utf-8'))


def dump(obj, name):
    json.dump(obj, open(os.path.join(ROOT, 'data', name), 'w', encoding='utf-8'),
              ensure_ascii=False, separators=(',', ':'))


H = json.load(open(HARVEST, encoding='utf-8'))
sess = {s['id'][:8]: s for s in H['sessions']}
eng = sess['9132ff5b']
body = eng['qa'] and None
# 전사본 = 첫 질문(h20261117p4eng) 전문. 수확물에는 후속 질문만 실었으므로 원본에서 다시 읽는다.
raw_q = json.load(open('/workspace/work/pplx-full/new_9132ff5b.json', encoding='utf-8'))['qa'][0]['q']
body = raw_q.replace('\r\n', '\n')
for b in ['성준', '지우']:
    body = body.replace(b + '아', '○○아').replace(b, '○○')
body = re.sub(r'\n{3,}', '\n\n', body).strip()

# 1) pplx_study.json -------------------------------------------------------
dump({'meta': H['meta'], 'sessions': H['sessions']}, 'pplx_study.json')

# 2) raw.json --------------------------------------------------------------
raw = load('raw.json')
order = ['독서와작문', '물리학Ⅰ', '정치', '영어Ⅱ', '생명과학', '미적분Ⅰ', '법과사회']
rec = {'id': ID, 'date': DATE, 'period': 4, 'subject': '영어Ⅱ', 'title': TITLE,
       'source': SOURCE, 'chars': len(body), 'body': body}
tr = [t for t in raw['transcripts'] if t['id'] != ID]
tr.append(rec)
raw['transcripts'] = sorted(tr, key=lambda t: (t['date'], str(t['period']), t['id']))
tr = raw['transcripts']
chars = sum(len(t['body']) for t in tr if not t['id'].startswith('tapp'))
cov = raw.setdefault('coverage', {})
cov.update({'lessons': len(tr), 'first': min(t['date'] for t in tr), 'last': max(t['date'] for t in tr), 'chars': chars})
cov['note'] = ('chars = 앱 HTML 전재(tapp*) 제외 전사 본문 합계(2026-12-05 퍼플렉시티 전수 재조사: '
               '11/17 4교시 영어Ⅱ 1회차 추가)')
dump(raw, 'raw.json')

# 3) origins.json ----------------------------------------------------------
ori = load('origins.json')
ori['sessions'][ID] = {
    'status': 'linked',
    'perplexity': [{'url': URL, 'label': '퍼플렉시티 수업 세션', 'title': '11/17 4교시 영어Ⅱ — 가정법 should 생략·with 분사구문'}],
    'baze': [],
    'evidence': ['reports/perplexity-study-full-2026-12-05.md', 'artifacts/pickle-hanbyeol-pplx-study-full-2026-12-05/pplx-study-full.json'],
    'note': '2026-12-05 퍼플렉시티 전수 재조사에서 새로 붙인 회차. 첫 질문이 수업 전사본 전문이다.',
}
ori['meta']['updated'] = '2026-12-05'
dump(ori, 'origins.json')

# 4) questions.json --------------------------------------------------------
qs = load('questions.json')
qs['prompts'][ID] = {
    'url': URL, 'alt': None, 'date': DATE, 'period': 4, 'subject': '영어Ⅱ',
    'prompt': body[:900] + ('…' if len(body) > 900 else ''),
    'turns': len(json.load(open('/workspace/work/pplx-full/new_9132ff5b.json', encoding='utf-8'))['qa']),
    'query_chars': eng['q_chars'], 'answer_chars': eng['a_chars'],
    'followups': [x['q'][:300] for x in eng['qa']],
}
qs['meta']['count'] = len(qs['prompts'])
dump(qs, 'questions.json')

# 5) ai_notes.json ---------------------------------------------------------
ai = load('ai_notes.json')
ai[ID] = {
    'line': '요구·제안 동사 뒤 that절은 (should) + 동사원형, with 분사구문은 능동이면 -ing·수동이면 p.p.',
    'concept': ('이 수업은 두 문법을 시험용 빈칸 문제로 다룹니다. 첫째, request·demand·insist·recommend·suggest·propose·require 같은 '
                '요구·제안 동사 뒤 that절에는 “~해야 한다”는 뜻으로 should + 동사원형이 오고, should는 생략될 수 있어 동사원형만 남습니다. '
                '수동이면 (should) be + p.p.가 됩니다. 둘째, with + 목적어 + 분사는 부대상황을 덧붙이는 표현으로, 목적어가 스스로 하는 동작이면 -ing, '
                '당하는 동작이면 p.p.를 씁니다.\n\n'
                'insist는 뜻에 따라 갈립니다. “~해야 한다고 주장하다”(요구)이면 가정법으로 동사원형이 오고, “~라고 굳게 주장하다”(사실)이면 보통 시제를 씁니다. '
                '선생님은 주·요·명·제·필·권(주장·요구·명령·제안·필요·권장) 앞 글자로 동사를 묶어 외우게 했고, 문제에서 should가 사라진 자리를 찾으라고 했습니다.'),
    'points': [
        '요구·제안 동사 + that + 주어 + <b>(should) 동사원형</b> — should가 없으면 동사원형이 답',
        '수동태 자리면 <b>(should) be + p.p.</b> (예: the play (should) be performed again)',
        '<b>insist</b>가 “주장하다(사실)”면 가정법이 아니다 — was/were 등 보통 시제',
        'with 분사구문: 목적어가 <b>능동</b>이면 -ing, <b>수동</b>이면 p.p.',
    ],
    'traps': [
        'should가 생략된 자리에 과거형을 넣는 실수 — 동사원형이 와야 한다.',
        'insist를 무조건 가정법으로 처리해 “He insisted that he was innocent”를 틀리게 고치는 것.',
        'with + 목적어 뒤에서 능동/수동을 가리지 않고 -ing만 쓰는 것.',
    ],
    'memo': [
        '시험장에서는 동사 뒤 that절을 보고 먼저 <b>주·요·명·제·필·권</b>인지 확인한다.',
        '수동이면 be동사가 남는지까지 확인 — “be performed”처럼 두 단어가 답인 경우가 있다.',
    ],
}
dump(ai, 'ai_notes.json')

# 6) courses.json ----------------------------------------------------------
co = load('courses.json')
for c in co['courses']:
    if c['subj'] != '영어Ⅱ':
        continue
    target = None
    for ch in c['chapters']:
        if ID in ch['lectures']:
            target = ch
    if target is None:
        for ch in c['chapters']:
            if '11월' in ch.get('unit', ''):
                target = ch
                break
    if target is None:
        target = {'id': '영어Ⅱ-11', 'unit': '11월 수업', 'title': '11월 회차', 'lectures': []}
        c['chapters'].append(target)
    if ID not in target['lectures']:
        target['lectures'].append(ID)
co['meta']['updated'] = '2026-12-05'
dump(co, 'courses.json')

# 7) apps97.json -----------------------------------------------------------
apps = load('apps97.json')
if not any(a.get('lectid') == ID for a in apps):
    apps.append(app_obj())
dump(apps, 'apps97.json')

print('ok: lesson', ID, len(body), 'chars; pplx_study', len(H['sessions']), 'sessions; apps', len(apps))
