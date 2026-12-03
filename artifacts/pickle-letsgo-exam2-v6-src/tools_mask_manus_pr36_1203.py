# -*- coding: utf-8 -*-
"""[pickle-letsgo] 2026-12-03 · PR #36 검수 — 마누스 13개 녹음 전사본 급우 실명 마스킹

공개 저장소 규약(AGENTS.md 2-3) 위반을 보완한다.
PR #36의 전사 TXT·구간 JSON에 남아 있던 동급생 실명(성+이름 전체 포함)을 `○○`로 바꾼다.
문장은 건드리지 않고 이름 토큰만 치환하며, 단어와 겹치는 이름은 호명형만 치환한다.
`11.23...5영어`의 "뉴턴은 그냥 주장만 한 거지만 영은 뭐야?"는 물리학자 영(Young) 발화라 보존한다.

실행: python3 tools_mask_manus_pr36_1203.py [--check]
"""
import json, glob, os, re, sys

ROOT = os.path.dirname(os.path.abspath(__file__))
AUDIO = os.path.abspath(os.path.join(ROOT, '..', '..', 'artifacts', 'manus-q-audio-transcripts-2026-12-03'))

SURNAMES = '김이박최정강조윤장임한오서신권황안송류전홍고문손양배백허유남심노하곽성차주우구민진나지엄채원천방공현함변염여추도소석선설마길연위표명기반왕금옥육인맹제모탁국어은편'

# 호명·지칭으로 확인된 동급생 이름
NAMES = ['종민', '진원', '민재', '서현', '정우', '하민', '민석', '재훈', '현우', '예진',
         '승현', '용운', '준호', '정훈', '예성', '성식', '원종', '민희', '준서', '동민',
         '민성', '예준', '승철', '정호', '영훈', '진호', '현준', '재준', '승국', '관희',
         '민승', '한민', '해찬', '도윤', '재형', '재혁', '재욱', '성준', '의현', '상민',
         '승민', '동준', '효린', '희영', '경호', '강일', '재민', '진혁', '건혁', '현민',
         '종호', '예은', '재경', '재현', '상혁', '희찬', '준형', '유진', '시우', '정현', '미선', '민서', '영현']

# 단어와 겹쳐 호명형만 치환하는 이름
PARTIAL = [
    ('영은이', '○○이'), ('영은아', '○○아'),
    ('지우야', '○○야'), ('지우가', '○○가'), ('우리 지우', '우리 ○○'),
    ('아민아', '○○아'), ('정인아', '○○아'),
    ('광진이', '○○이'), ('광진아', '○○아'),
    ('동동이', '○○이'), ('동동이라고', '○○이라고'),
    ('미라야', '○○야'),
    ('유선이', '○○이'), ('박찬이', '○○이'), ('순환이가', '○○가'), ('문란이', '○○이'),
    ('달빵이', '○○이'),
    ('민하야', '○○야'), ('유영아', '○○아'), ('수경아', '○○아'), ('김수경', '○○'),
    ('문재야', '○○야'), ('조이야', '○○야'), ('바리야', '○○야'), ('브루이', '○○이'),
    ('두두야', '○○야'), ('박예은', '○○'), ('이미선', '○○'), ('이시우', '○○'),
]

# 성+이름(전체) — 먼저 치환
FULLNAMES = [s + n for s in SURNAMES for n in NAMES] + ['김예진', '김민재', '박민재']

KEEP = '뉴턴은 그냥 주장만 한 거지만 영은 뭐야?'

WATCH = ['종민', '진원', '민재', '서현', '하민', '민석', '재훈', '현우', '예진', '승현',
         '용운', '준호', '정훈', '예성', '성식', '원종', '민희', '준서', '동민', '민성',
         '예준', '승철', '영훈', '진호', '지우야', '아민아', '정인아', '광진이', '동동이', '미라야']


def mask(text):
    text = text.replace(KEEP, '\x00KEEP\x00')
    for n in FULLNAMES:
        text = text.replace(n, '○○')
    for n in NAMES:
        text = text.replace(n, '○○')
    for a, b in PARTIAL:
        text = text.replace(a, b)
    return text.replace('\x00KEEP\x00', KEEP)


def main():
    check = '--check' in sys.argv
    n_txt = n_json = 0
    for path in sorted(glob.glob(os.path.join(AUDIO, '*.txt'))):
        s = open(path, encoding='utf-8').read()
        m = mask(s)
        if m != s:
            n_txt += 1
            if not check:
                open(path, 'w', encoding='utf-8').write(m)
    for path in sorted(glob.glob(os.path.join(AUDIO, '*.json'))):
        d = json.load(open(path, encoding='utf-8'))
        before = json.dumps(d, ensure_ascii=False)
        for seg in d.get('segments', []):
            seg['text'] = mask(seg['text'])
        if 'full_text' in d:
            d['full_text'] = mask(d['full_text'])
        if json.dumps(d, ensure_ascii=False) != before:
            n_json += 1
            if not check:
                json.dump(d, open(path, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
    print(f'{"[check] " if check else ""}txt 변경 {n_txt}개 · json 변경 {n_json}개')

    left, personal = [], []
    for path in sorted(glob.glob(os.path.join(AUDIO, '*.txt'))) + sorted(glob.glob(os.path.join(AUDIO, '*.json'))):
        s = open(path, encoding='utf-8').read()
        for w in WATCH:
            if w in s:
                left.append((os.path.basename(path), w, s.count(w)))
        for m in re.finditer(r'(?<![0-9])01[016789][-. ]?\d{3,4}[-. ]?\d{4}|[\w.+-]+@[\w.-]+\.\w{2,}', s):
            personal.append((os.path.basename(path), m.group(0)))
    print('남은 감시 토큰:', left if left else '없음')
    print('전화·메일 패턴:', personal if personal else '없음')
    joined = ''.join(open(p, encoding='utf-8').read() for p in glob.glob(os.path.join(AUDIO, '*.txt')))
    print('남은 성+○○:', sorted(set(re.findall(r'[' + SURNAMES + r']○○', joined))) or '없음')
    print('보존 확인(영은):', joined.count('영은 뭐야'))


if __name__ == '__main__':
    main()
