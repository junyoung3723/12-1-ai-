#!/usr/bin/env python3
"""2학기 학사일정·수행 기록(data/study_calendar.json) 검사·재후보 뽑기.

2026-12-05 (pickle-letsgo). 만든 경위는 NOTES_studycal.md 참고.

  python3 tools_baze_cal_1205.py --check
      저장소에 넣은 data/study_calendar.json 이 규칙을 지키는지 검사한다(커밋 전·CI 대용).

  python3 tools_baze_cal_1205.py --candidates /경로/api_data_raw.json
      베이즈 올인원 캘린더 추출본에서 '공부 데이터' 후보만 다시 뽑아 표로 보여 준다.
      (원본에는 개인 일기가 섞여 있으므로 저장소에 넣지 않는다. 갱신이 필요할 때만 로컬에서 실행.)

필터 규칙
  · 2026 2학기(2026-08-13 ~ 2026-12-31)만
  · 공부 신호(시험·고사·모의고사·수행·과제·보고서·탐구·독서·수업·교시·시간표·과목명·학사)가 있는 것만
  · 교회·예배·성경구절·가족·생일·일상(날씨·식사·쇼핑·배송·병원·여행)·AI 작업 일지·다른 학년 행사는 제외
  · 급우·교사 실명 금지(AGENTS.md 3조)
"""
import json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(HERE, 'data', 'study_calendar.json')

WIN_START, WIN_END = '2026-08-13', '2026-12-31'
KINDS = {'exam', 'task', 'read', 'class', 'school'}
STUDY = ['시험', '고사', '모의고사', '학평', '수행', '과제', '보고서', '탐구', '독서', '수업',
         '교시', '시간표', '듣기 평가', '개학', '방학식', '문학기행', '진로의 날', '동아리',
         '물리', '생명과학', '미적분', '정치', '법과', '국어', '영어', '수학', '과학',
         '진로독서', '자평', '수능', '체육대회']
NOT_STUDY = ['교회', '예배', '기도', '선교', '성경', '축제', '불꽃', '생일', '할머니', '할아버지',
             '동생', '요엘', '요셉', '하영', '한별', '한나', '엄마', '아빠', '누나', '형',
             '날씨', '조식', '중식', '석식', '급식', '배송', '테무', '쿠팡', '영화', '드라마',
             '병원', '상처', '실밥', '여행', '숙소', '기차', 'KTX', 'BAZE', '베이즈', '퍼플렉시티',
             '메일', 'Drive', 'Gmail', '위치', '사진', '영상', '주식', '환율', '축구', '풋살',
             '청소', '마트', '카페', '초밥', '커피', '게임', '클래시', '웹툰', '유튜브', '쇼츠',
             '출석', '알림', '구매', '결제', '영수증', '배터리', '폰', '노트북 정리', '미용실',
             '트리', '덕담', '하트', '크리스마스', '추석', '설날', '빼빼로']
VERSE = re.compile(r'^[가-힣Ⅰ-ⅿ]{2,6}\s*\d+:\d+')
MARKUP = re.compile(r'^\[(수업앱|앱 폴더|종합 v2|9th KCFF)')
# 커밋 금지어 — 실명·연락처가 섞여 들어오면 잡는다
BANNED = re.compile(r'(010[- ]?\d{3,4}[- ]?\d{4}|@[a-z0-9.]+\.[a-z]{2,}|주민|생년월일)')


def classify(day, title):
    t = (title or '').strip()
    if not (WIN_START <= day <= WIN_END):
        return False, '2026 2학기 범위 밖'
    if VERSE.search(t):
        return False, '매일 성경구절'
    if MARKUP.match(t):
        return False, '앱·자료 링크 모음'
    hard = [w for w in NOT_STUDY if w in t]
    if hard:
        return False, '공부 아님(' + hard[0] + ')'
    hit = [w for w in STUDY if w in t]
    if not hit:
        return False, '공부 신호 없음'
    return True, '/'.join(hit[:3])


def candidates(path):
    d = json.load(open(path, encoding='utf-8'))
    data = d.get('data', d)
    rows = []
    for day in sorted(data['events']):
        for ev in data['events'][day]:
            ok, why = classify(day, ev.get('title', ''))
            rows.append((ok, day, ev.get('time') or '-', ev.get('title', ''), why))
    ok_rows = [r for r in rows if r[0]]
    print(f'일정 {len(rows)}건 · 후보 {len(ok_rows)}건')
    for _, day, t, title, why in ok_rows:
        print(f'{day} {t:>5} {title[:90]}   [{why}]')
    print('\n※ 위 후보에서 개인정보·중복을 사람이 다시 확인해 data/study_calendar.json 에 반영한다.')


def check():
    d = json.load(open(DATA, encoding='utf-8'))
    errs = []
    items = d.get('items') or []
    meta = d.get('meta') or {}
    if not items:
        errs.append('items 가 비었습니다')
    seen_date = ''
    kinds_used = set()
    for i, it in enumerate(items):
        for k in ('date', 'kind', 'title', 'status'):
            if not it.get(k):
                errs.append(f'[{i}] {k} 없음')
        if it.get('kind') not in KINDS:
            errs.append(f"[{i}] kind={it.get('kind')} 는 허용값이 아님")
        kinds_used.add(it.get('kind'))
        if not re.fullmatch(r'\d{4}-\d{2}-\d{2}', it.get('date', '')):
            errs.append(f"[{i}] date 형식: {it.get('date')}")
        if not (WIN_START <= it.get('date', '') <= WIN_END):
            errs.append(f"[{i}] 2학기 범위 밖: {it.get('date')}")
        if it.get('date', '') < seen_date:
            errs.append(f"[{i}] 날짜 정렬이 어긋남: {it.get('date')}")
        seen_date = it.get('date', seen_date)
        if it.get('status') not in ('new', 'existing'):
            errs.append(f"[{i}] status={it.get('status')}")
        if it.get('status') == 'existing' and not it.get('existingHash'):
            errs.append(f"[{i}] existing 인데 existingHash 없음")
        blob = json.dumps(it, ensure_ascii=False)
        if BANNED.search(blob):
            errs.append(f'[{i}] 실명·연락처 의심: {it.get("title")}')
        if not any(w in it.get('title', '') for w in STUDY):
            errs.append(f"[{i}] 공부 신호 없는 제목: {it.get('title')}")
    new = sum(1 for it in items if it.get('status') == 'new')
    old = len(items) - new
    counts = meta.get('counts') or {}
    if counts.get('kept') != len(items):
        errs.append(f"meta.counts.kept={counts.get('kept')} ≠ items {len(items)}")
    if counts.get('new') != new:
        errs.append(f"meta.counts.new={counts.get('new')} ≠ 실제 {new}")
    if counts.get('alreadyInApp') != old:
        errs.append(f"meta.counts.alreadyInApp={counts.get('alreadyInApp')} ≠ 실제 {old}")
    if set(d.get('kinds', {})) != KINDS:
        errs.append(f"kinds 키가 {KINDS} 와 다름: {sorted(d.get('kinds', {}))}")
    print(f'items {len(items)} · new {new} · existing {old} · kinds {sorted(kinds_used)}')
    if errs:
        print('검사 실패:')
        for e in errs:
            print('  -', e)
        return 1
    print('검사 통과')
    return 0


if __name__ == '__main__':
    if '--check' in sys.argv:
        sys.exit(check())
    if '--candidates' in sys.argv:
        p = sys.argv[sys.argv.index('--candidates') + 1]
        candidates(p)
    else:
        print(__doc__)
