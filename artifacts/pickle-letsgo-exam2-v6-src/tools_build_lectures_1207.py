#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v108 — 과목별 강의 영상 7편(1분 30초~3분) 생성.

· 슬라이드: data/v7.json 치트시트(범위·섹션·공식·함정)에서 뽑아 PIL로 1920×1080 PNG.
· 내레이션: edge-tts(ko-KR-SunHiNeural)로 슬라이드별 mp3 → 길이에 맞춰 화면 전환.
· 합성: ffmpeg segment concat → H.264 + AAC + faststart.
출력: /workspace/deploy/exam2_lec_vid/{site1,site2}/lecN.mp4 · lecN.jpg
"""
import json
import os
import subprocess
import sys
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.abspath(__file__))
FD = '/workspace/.fonts'
OUT = '/workspace/deploy/exam2_lec_vid'
W, H = 1920, 1080
VOICE = 'ko-KR-SunHiNeural'

SUBJ_COLOR = {'독서와작문': (56, 189, 248), '물리학Ⅰ': (129, 140, 248), '정치': (251, 191, 36),
              '영어Ⅱ': (52, 211, 153), '생명과학': (45, 212, 191), '미적분Ⅰ': (244, 114, 182),
              '전체': (227, 178, 91)}

NARR = {
    '독서와작문': [
        '독서와작문, 이차고사 첫날 일교시입니다. 이 영상 하나로 범위와 출제 포인트를 정리합니다.',
        '범위는 사사오육 단원, 백삼십사쪽부터 이백이십일쪽까지와 학습지입니다. 이차 범위 지문이 일차보다 어렵다고 선생님이 못 박았습니다.',
        '첫째, 악의 평범성. 아렌트는 아이히만의 악행이 사유하지 않음과 말하지 않음의 무능력에서 나온다고 봅니다. 악한 사람이 평범하다는 뜻이 아닙니다.',
        '둘째, 로봇의 도덕적 지위. 속성론이 아니라 관계론으로 읽어야 합니다. 로봇을 대하는 태도가 우리의 윤리의식을 드러낸다는 관점입니다.',
        '셋째, 환경과 인류세. 소비에서 생산, 노동, 생태로 이어지는 흐름과 책임 논의를 정리하세요.',
        '넷째, 문학과 쓰기. 인물의 태도 변화와 서술자의 시선을 분리해서 읽고, 주제 통합 육단계 가운데 재구성이 핵심입니다.',
        '숫자와 틀. 주제 통합 육단계, 정보 조직 육방법은 순서까지 외우세요. 실제 시험에서는 순서가 뒤바뀐 선지가 나옵니다.',
        '마지막으로 제목과 주제는 글 전체를 덮는가로 판정합니다. 부분만 담은 제목은 오답입니다. 시험 전 이 한 줄만 기억하세요.',
        '오늘 밤에는 지문 세 개만 골라 문단마다 역할을 적어 보세요. 내일 아침에는 제목과 주제 문항만 다시 확인하면 됩니다.',
    ],
    '물리학Ⅰ': [
        '물리학 일, 이차고사 첫날 이교시입니다. 이 영상 하나로 전기와 자기, 파동과 빛을 정리합니다.',
        '범위는 구팔쪽부터 백구십사쪽까지, 축전기의 활용부터 시간 팽창과 길이 수축까지입니다.',
        '첫째, 전기용량. 전기용량은 전하량을 전압으로 나눈 값이고, 평행판에서는 면적에 비례하고 간격에 반비례합니다. 간격을 면적으로 착각하게 만드는 함정이 있습니다.',
        '둘째, 자성체와 전류의 자기장. 직선 도선은 동심원, 원형 도선은 중심 방향, 솔레노이드는 내부가 균일하다는 세 가지를 구분하세요.',
        '셋째, 전자기 유도. 자속의 변화가 유도 전류를 만들고, 렌츠 법칙으로 방향을 정합니다. 이때 자속을 방해하는 방향이라는 말을 정확히 쓰세요.',
        '넷째, 파동과 빛. 굴절과 전반사, 렌즈 공식, 경로차에 의한 간섭을 한 묶음으로 봅니다. 경로차가 보강인지 상쇄인지가 갈립니다.',
        '숫자. 시감도는 사백 마흔나노미터에서 오백오십오나노미터 사이에서 최대입니다. 공식은 단위까지 함께 외우세요.',
        '마지막으로 광전효과. 빛의 세기가 아니라 진동수가 전자를 튀어나오게 합니다. 문턱 진동수 아래에서는 세기를 높여도 전자가 나오지 않습니다.',
        '오늘 밤에는 공식 카드 열 장을 소리 내어 읽고, 내일 아침에는 단위와 조건만 다시 보세요.',
    ],
    '정치': [
        '정치와 법, 이차고사 둘째 날 이교시입니다. 이 영상 하나로 헌법부터 정부 형태까지 정리합니다.',
        '범위는 일 단원 시민 생활과 정치부터 삼 단원 민주 국가의 정부 형태까지입니다. 사미, 유구, 사오로 이어지는 연결고리를 먼저 잡으세요.',
        '첫째, 민주주의와 헌법. 입헌주의는 헌법으로 국가 권력을 제한한다는 원리이고, 마그나 카르타는 그 역사적 출발점입니다.',
        '둘째, 기본권. 국가 권력의 한계를 정하는 방어권과, 국가에 요구하는 청구권을 구분하세요. 기본권 제한의 요건도 함께 나옵니다.',
        '셋째, 정부 형태. 대통령제와 의원내각제를 권력 분립, 의회 해산권, 불신임권 세 축으로 비교하는 문제가 가장 잘 나옵니다.',
        '넷째, 국회와 헌법재판. 국회의 권한은 입법, 예산, 국정 통제로 나누고, 헌법재판소는 위헌법률심판과 헌법소원 두 가지를 중심으로 보세요.',
        '숫자. 국회는 임기 사 년에 삼백 명, 지역구 이백오십사 명과 비례 사십육 명입니다. 교섭단체는 이십 인입니다.',
        '마지막으로 함정. 재의결 정족수를 출석 과반으로 쓰거나, 조례를 법률 층에 놓는 선지가 나옵니다. 주체와 효력 순서를 확인하세요.',
        '오늘 밤에는 별표가 붙은 표 두 개를 그려 보고, 내일 아침에는 정부 형태 비교표만 확인하세요.',
    ],
    '영어Ⅱ': [
        '영어투, 이차고사 둘째 날 삼교시입니다. 이 영상 하나로 어법과 독해 포인트를 정리합니다.',
        '범위는 레슨 삼, 라이프 이즈 썸 오브 초이시스와 레슨 사, 크리에이트 어 그리너 투모로우, 그리고 시월 모의고사입니다.',
        '첫째, 어법 밑줄형. 밑줄 친 표현의 문법적 역할을 먼저 판단하세요. 같은 용법의 문장을 고르는 유형이 반복됩니다.',
        '둘째, 간접 의문문. 중요한 이유는 어순입니다. 의문사 다음에 주어, 그다음 동사가 옵니다.',
        '셋째, 가정법. 주, 요, 명, 제, 필, 권 뒤에는 동사원형이 옵니다. 서술형으로도 나올 수 있으니 직접 써 보세요.',
        '넷째, 빈칸 추론. 빈칸이 있으면 바로 감점입니다. 모르는 문항도 반드시 채워서 제출하세요.',
        '수행평가 규정이 바뀌었습니다. 조기 제출 가산점이 없어지고, 지각 제출은 최대 십 점 감점입니다. 마감 시간을 지키세요.',
        '마지막으로 어휘. widen, instantly, destroy처럼 본문의 동사와 부사를 밑줄로 표시하고, 문장 구조와 함께 외우세요.',
        '오늘 밤에는 어법 밑줄 문장 다섯 개를 직접 써 보고, 내일 아침에는 가정법 동사원형만 확인하세요.',
    ],
    '생명과학': [
        '생명과학, 이차고사 마지막 날 일교시입니다. 이 영상 하나로 항상성부터 분류까지 정리합니다.',
        '범위는 백이십쪽부터 백구십구쪽, 항상성과 몸의 조절, 세포 분열, 유전입니다. 분류 단원은 별도로 표시된 부분까지입니다.',
        '첫째, 항상성. 신경계와 내분비계 두 기작으로 조절합니다. 교감신경과 부교감신경의 작용을 표로 대조하세요.',
        '둘째, 세포 분열. 체세포 분열과 감수분열의 차이, 감수분열의 의의 두 가지를 정확히 쓰는 것이 핵심입니다.',
        '셋째, 유전. 유전자 빈도 계산이 시험에 나온다고 직접 강조했습니다. 하디 바인베르크 식을 문제로 풀어 보세요.',
        '넷째, 분류. 팔단계 분류, 삼역 육계, 학명 이명법을 그림을 그려 가며 외우세요. 계통수는 직접 그려도 된다고 했습니다.',
        '숫자와 표시. 칠백이십칠쪽 그림에 별표 세 개, 연체동물, 환형동물, 절지동물에 동그라미가 붙었습니다.',
        '마지막으로 함정. 강 아래 세부 분류는 범위가 아니고, 완전 변태와 불완전 변태도 세부 구분은 빠집니다. 큰 틀만 확실히 잡으세요.',
        '오늘 밤에는 분류 계통수를 한 번 그려 보고, 내일 아침에는 유전자 빈도 공식만 다시 쓰세요.',
    ],
    '미적분Ⅰ': [
        '미적분 일, 이차고사 마지막 날 이교시입니다. 이 영상 하나로 극한부터 정적분의 활용까지 정리합니다.',
        '범위는 이 단원 함수의 극한과 연속, 미분, 적분, 정적분의 활용입니다. 교과서 범위를 벗어나지 않는다고 했습니다.',
        '첫째, 극한과 연속. 극한값 계산에서 분모가 영이 되는 경우를 인수분해로 처리하고, 연속의 정의 세 조건을 확인하세요.',
        '둘째, 미분. 미분계수와 접선의 방정식, 최대 최소입니다. 삼차함수의 그래프 개형과 함께 봅니다.',
        '셋째, 적분. 부정적분과 정적분의 성질, 그리고 기함수와 우함수입니다. 대칭 구간에서 기함수의 정적분은 영입니다.',
        '넷째, 활용. 넓이와 부피, 속도와 거리입니다. 구간을 먼저 표시하고 계산하세요.',
        '숫자. 적분 상수는 부정적분에서만 붙습니다. 정적분에서는 상수가 사라지므로 혼동하지 마세요.',
        '마지막으로 실수. 분수와 거듭제곱, 음수 대입에서 계산 실수가 많습니다. 중간 과정을 반드시 적으세요.',
        '오늘 밤에는 계산 문제 다섯 개를 과정까지 쓰고, 내일 아침에는 기함수와 적분 상수만 확인하세요.',
    ],
    '전체': [
        '이차고사 전체 총정리입니다. 사흘, 여섯 교시를 한 번에 정리합니다.',
        '첫날은 독서와작문, 물리학 일입니다. 국어는 제목과 주제의 판정, 물리는 공식의 조건을 먼저 확인하세요.',
        '둘째 날은 정치와 법, 영어투입니다. 정치의 별표와 영어의 어법 밑줄을 마지막에 훑으세요.',
        '마지막 날은 생명과학, 미적분 일입니다. 생명은 분류와 유전자 빈도, 미적분은 적분 계산입니다.',
        '공통 원칙 하나. 시험은 아는 것부터 풉니다. 막힌 문항은 표시하고 넘어가 마지막 오 분을 검토에 남기세요.',
        '공통 원칙 둘. 빈칸과 무응답은 감점입니다. 모르더라도 소거해서 반드시 표시하세요.',
        '공통 원칙 셋. 별표와 밑줄이 붙은 곳이 출제 지점입니다. 316개의 시험 신호 가운데 중요 표시가 붙은 것부터 보세요.',
        '마지막으로 컨디션. 오늘은 일시 전 취침, 칠시 전 기상, 카페인은 취침 여덟 시간 전까지. 준비물을 미리 싸 두고 편히 쉬세요.',
        '오늘 밤에는 준비물을 싸고 열한 시 전에 눕습니다. 내일 아침에는 첫 과목 신호 세 개만 보고 입실하세요.',
    ],
}


def font(size, bold=True):
    f = ImageFont.truetype(os.path.join(FD, 'Hahmlet.ttf'), size)
    try:
        f.set_variation_by_name('Bold' if bold else 'Regular')
    except Exception:
        pass
    return f


def wrap(dr, text, fnt, maxw):
    lines, cur = [], ''
    for w in text.split(' '):
        t = (cur + ' ' + w).strip()
        if dr.textlength(t, font=fnt) <= maxw or not cur:
            cur = t
        else:
            lines.append(cur); cur = w
    if cur:
        lines.append(cur)
    return lines


def slide(path, subj, kicker, title, bullets, idx, total, accent):
    img = Image.new('RGB', (W, H), (7, 10, 17))
    dr = ImageDraw.Draw(img)
    for y in range(H):
        k = y / H
        dr.line([(0, y), (W, y)], fill=(int(7 + accent[0] * .07 * (1 - k)), int(10 + accent[1] * .07 * (1 - k)), int(17 + accent[2] * .10 * (1 - k))))
    dr.rectangle([0, 0, 14, H], fill=accent)
    dr.text((110, 90), subj.replace('Ⅰ', 'I'), font=font(40), fill=(240, 246, 252))
    dr.text((110, 152), kicker, font=font(26, False), fill=accent)
    ty = 220
    for ln in wrap(dr, title, font(64), W - 220)[:2]:
        dr.text((110, ty), ln, font=font(64), fill=(255, 255, 255)); ty += 86
    by = ty + 30
    for b in bullets[:4]:
        dr.ellipse([116, by + 12, 128, by + 24], fill=accent)
        lines = wrap(dr, b, font(34, False), W - 300)
        for j, ln in enumerate(lines[:2]):
            dr.text((164, by), ln, font=font(34, False), fill=(210, 222, 236))
            by += 44
        by += 26
    dr.line([(110, H - 110), (W - 110, H - 110)], fill=(40, 52, 68), width=2)
    dr.text((110, H - 86), '태인고 2학년 2학기 2차고사 · 과목별 강의', font=font(24, False), fill=(120, 136, 156))
    dr.text((W - 300, H - 86), '%02d / %02d' % (idx, total), font=font(26), fill=accent)
    # 진행 바
    dr.rectangle([110, H - 40, W - 110, H - 34], fill=(24, 32, 44))
    dr.rectangle([110, H - 40, 110 + int((W - 220) * idx / total), H - 34], fill=accent)
    img.save(path, 'PNG')


def tts(text, path):
    cmd = [sys.executable, '-m', 'edge_tts', '--voice', VOICE, '--text', text, '--write-media', path]
    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    out = subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', path])
    return float(out.strip())


def main():
    cheat = json.load(open(os.path.join(ROOT, 'data', 'v7.json'), encoding='utf-8'))['cheat']['items']
    cm = json.load(open(os.path.join(ROOT, 'data', 'comments.json'), encoding='utf-8'))['comments']
    os.makedirs(os.path.join(OUT, 'work'), exist_ok=True)
    only = sys.argv[sys.argv.index('--only') + 1].split(',') if '--only' in sys.argv else None
    subs = [s for s in NARR if not only or s in only]
    for si, subj in enumerate(subs):
        name = 'lec%d' % (list(NARR).index(subj) + 1)
        site = 'site1' if list(NARR).index(subj) < 4 else 'site2'
        od = os.path.join(OUT, site); os.makedirs(od, exist_ok=True)
        wd = os.path.join(OUT, 'work', name); os.makedirs(wd, exist_ok=True)
        parts = NARR[subj]
        it = cheat.get(subj if subj != '전체' else '독서와작문', {})
        accent = SUBJ_COLOR.get(subj, (45, 212, 191))
        total = len(parts)
        seg_files = []
        for i, text in enumerate(parts, 1):
            if i == 1:
                title = '%s 시험 정리' % (subj if subj != '전체' else '2차고사 전체')
                bullets = ['이 영상 하나로 범위와 출제 포인트를 정리합니다.',
                           '시험: 12/07 ~ 12/09 · 6교시',
                           '중요 표시는 선생님 시험 신호에서 뽑았습니다.']
                kicker = 'INTRO'
            elif i == 2:
                title = '출제 범위'
                bullets = [it.get('scope', ''), '교과서 범위를 벗어나지 않습니다.']
                kicker = 'SCOPE'
            elif 3 <= i <= 6:
                secs = it.get('secs', [])
                sec = secs[i - 3] if i - 3 < len(secs) else None
                title = (sec or {}).get('t', '핵심 개념')
                bullets = ['%s — %s' % (r[0], r[1]) for r in (sec or {}).get('rows', [])[:4]] or ['핵심 개념을 정리합니다.']
                kicker = 'POINT %d' % (i - 2)
            elif i == 7:
                title = '숫자 · 공식 · 함정'
                bullets = (it.get('numbers', [])[:3] + it.get('traps', [])[:2]) or ['숫자와 함정을 확인하세요.']
                kicker = 'NUMBERS'
            elif i == total:
                title = '오늘 밤 · 내일 아침'
                bullets = ['오늘 밤: 핵심 3개만 다시', '내일 아침: 첫 과목 신호 3개', '취침 23시 전 · 기상 7시 전']
                kicker = 'NIGHT'
            else:
                title = '마지막 한 줄'
                hi = [c for c in cm if c['subj'] == subj and c.get('importance') == 'high'][:2]
                bullets = [c['clean'] for c in hi] or ['아는 것부터, 빈칸 없이.']
                kicker = 'CLOSE'
            png = os.path.join(wd, 's%02d.png' % i)
            slide(png, subj, kicker, title, bullets, i, total, accent)
            mp3 = os.path.join(wd, 's%02d.mp3' % i)
            dur = tts(text, mp3)
            seg = os.path.join(wd, 's%02d.mp4' % i)
            subprocess.run(['ffmpeg', '-y', '-v', 'error', '-loop', '1', '-i', png, '-i', mp3,
                            '-c:v', 'libx264', '-preset', 'medium', '-tune', 'stillimage', '-crf', '23',
                            '-r', '25', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '96k', '-ar', '44100',
                            '-t', '%.2f' % (dur + 0.35), seg], check=True)
            seg_files.append(seg)
            print(name, i, '%.1fs' % dur)
        lst = os.path.join(wd, 'list.txt')
        open(lst, 'w').write(''.join("file '%s'\n" % f for f in seg_files))
        final = os.path.join(od, '%s.mp4' % name)
        subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', lst,
                        '-c', 'copy', '-movflags', '+faststart', final], check=True)
        subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', final, '-ss', '1', '-frames:v', '1',
                        '-vf', 'scale=1280:-2', '-q:v', '4', os.path.join(od, '%s.jpg' % name)], check=True)
        d = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', final]).strip())
        print('done', name, subj, '%.1fs' % d, os.path.getsize(final) // 1024, 'KB')


if __name__ == '__main__':
    main()
