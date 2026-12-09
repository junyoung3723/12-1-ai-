#!/usr/bin/env python3
"""독서와 작문·영어Ⅱ 통합 앱 검증기."""
import asyncio, json, os, sys
from datetime import datetime
from playwright.async_api import async_playwright

ROOT = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(ROOT, '..', '..'))
HTML = os.path.join(REPO, 'artifacts', 'pickle-hanbyeol-exam2-integrated-pro.html')
EXPECTED = {
    '독서와작문': ['12/07(월)', '1교시', '09:10~10:00'],
    '영어Ⅱ': ['12/08(화)', '3교시', '11:50~12:40'],
}
FORBIDDEN = ['물리학Ⅰ', '정치', '생명과학', '미적분Ⅰ', '스포츠과학', '음악감상과비평', '인간과심리', '진로활동']

CONTRAST_JS = r"""() => {
  const parse=s=>{const m=String(s).match(/rgba?\(([^)]+)\)/);if(!m)return null;const p=m[1].split(/[ ,\/]+/).filter(Boolean).map(Number);return{r:p[0],g:p[1],b:p[2],a:p.length>3?p[3]:1}};
  const lin=c=>{c/=255;return c<=.03928?c/12.92:Math.pow((c+.055)/1.055,2.4)};
  const lum=c=>.2126*lin(c.r)+.7152*lin(c.g)+.0722*lin(c.b);
  const ratio=(a,b)=>{const x=lum(a),y=lum(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
  const over=(t,b)=>({r:t.r*t.a+b.r*(1-t.a),g:t.g*t.a+b.g*(1-t.a),b:t.b*t.a+b.b*(1-t.a),a:1});
  const stops=img=>{const out=[];const re=/(rgba?\([^)]*\))/g;let m;while((m=re.exec(img))){const c=parse(m[1]);if(c)out.push(c)}return out};
  const body=getComputedStyle(document.body),theme=document.documentElement.dataset.theme||'dark';
  const fallback=theme==='light'?{r:238,g:241,b:247,a:1}:{r:7,g:10,b:16,a:1};let roots=[];
  const bb=parse(body.backgroundColor);if(bb&&bb.a>=.99)roots.push({...bb,a:1});for(const s of stops(body.backgroundImage))if(s.a>=.99)roots.push({...s,a:1});if(!roots.length)roots=[fallback];
  const backgrounds=el=>{const chain=[];for(let n=el;n&&n!==document.documentElement;n=n.parentElement)chain.push(n);chain.reverse();let c=roots;for(const n of chain){const cs=getComputedStyle(n),bg=parse(cs.backgroundColor),st=cs.backgroundImage&&cs.backgroundImage!=='none'?stops(cs.backgroundImage):[];c=c.flatMap(base=>{const b=bg&&bg.a>0?over(bg,base):base;return st.length?st.map(s=>over(s,b)):[b]});if(c.length>10)c=c.slice(0,10)}return c};
  let min=99,fail=0,checked=0;for(const el of document.querySelectorAll('body *')){if(el.closest('#toast:not(.on)')||el.closest('#overlay')&&!el.closest('#overlay.on')||el.closest('svg,iframe'))continue;const cs=getComputedStyle(el);if(cs.display==='none'||cs.visibility==='hidden'||parseFloat(cs.opacity)<.5||!el.getClientRects().length)continue;let text='';for(const n of el.childNodes)if(n.nodeType===3)text+=n.nodeValue;if(!text.trim())continue;const fg=parse(cs.color);if(!fg||fg.a<.3)continue;const large=parseFloat(cs.fontSize)>=24||(parseFloat(cs.fontSize)>=18.66&&(parseFloat(cs.fontWeight)||400)>=700),need=large?3:4.5;let worst=99;for(const bg of backgrounds(el))worst=Math.min(worst,ratio(fg,bg));checked++;min=Math.min(min,worst);if(worst<need-.01)fail++}return{min:Math.round(min*100)/100,fail,checked};
}"""

OVERFLOW_JS = """() => ({vw:innerWidth, doc:Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)})"""


def ok(name, cond, note=''):
    return {'name': name, 'ok': bool(cond), 'note': note}


async def run():
    report = {'at': datetime.now().astimezone().strftime('%Y-%m-%d'), 'consoleErrors': 0,
              'pageerrors': [], 'overflow': 0, 'contrastDark': 0, 'contrastLight': 0,
              'features': [], 'views': {}}
    errors, pageerrors = [], []
    async with async_playwright() as p:
        browser = await p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH', '/usr/bin/chromium'))
        for label, width, height in [('390', 390, 844), ('1280', 1280, 800)]:
            context = await browser.new_context(viewport={'width': width, 'height': height}, timezone_id='Asia/Seoul')
            page = await context.new_page()
            page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
            page.on('pageerror', lambda e: pageerrors.append(str(e)))
            await page.goto('file://' + HTML)
            await page.wait_for_timeout(350)
            seed = await page.evaluate("""() => {
              const card = ALLCARDS.find(c => c.subj === '독서와작문');
              const essay = ESSAY.find(e => e.s === '독서와작문') || ESSAY[0];
              const oldPlanKey = PLAN.days[0].d + '|0';
              localStorage.setItem('pro.v2.cards', JSON.stringify({[card.id]: 'know'}));
              localStorage.setItem('pro.v2.essay', JSON.stringify({[essay.id]: {answer: '기존 답안 보존', score: 1}}));
              localStorage.setItem('pro.v2.done', JSON.stringify({'2026-12-07|1': 1}));
              localStorage.setItem('pro.v2.plan', JSON.stringify({[oldPlanKey]: 1}));
              return {cardId: card.id, essayId: essay.id, oldPlanKey};
            }""")
            await page.reload()
            await page.wait_for_timeout(350)
            v, features = {}, []

            preserved = await page.evaluate("""seed => {
              const cards = JSON.parse(localStorage.getItem('pro.v2.cards') || '{}');
              const essay = JSON.parse(localStorage.getItem('pro.v2.essay') || '{}');
              const done = JSON.parse(localStorage.getItem('pro.v2.done') || '{}');
              const plan = JSON.parse(localStorage.getItem('pro.v2.plan') || '{}');
              return {card: cards[seed.cardId] === 'know', essay: essay[seed.essayId]?.answer === '기존 답안 보존',
                      period: done['2026-12-07|1'] === 1, oldPlan: plan[seed.oldPlanKey] === 1};
            }""", seed)
            features.append(ok('기존 카드·답안·교시 체크·플래너 상태 보존', all(preserved.values()), str(preserved)))

            payload = await page.evaluate("""() => ({
              subjects:Object.keys(BASE.subjects), pro:PRO.subjects.map(x=>x.subj),
              recordSubjects:[...new Set(BASE.records.map(x=>x.s))],
              transcriptSubjects:[...new Set(RAW.transcripts.map(x=>x.subject))],
              appSubjects:[...new Set(RAW.apps.map(x=>x.subject))],
              plannerSubjects:[...new Set(PLAN.days.flatMap(d=>d.tasks.map(t=>t.s)))],
              exam:BASE.exam.flatMap(d=>d.rows.map(r=>[d.day,...r])),
              template:[...new Set(Object.values(BASE.template).flat().filter(Boolean))],
              eventLabels:Object.values(BASE.events).map(e=>e.label||''),
              featureCount:document.querySelectorAll('#v-home .feat').length,
              subjectCards:document.querySelectorAll('#subjects .scard').length,
              plannerDays:PLAN.days.length, plannerTasks:PLAN.days.reduce((n,d)=>n+d.tasks.length,0),
              candidate:document.documentElement.outerHTML.includes('555242ef')||document.documentElement.outerHTML.includes('BAZE_화면이미지_0'),
              excludedCandidateApp:RAW.apps.some(a=>a.id==='a1117_p4_국어_로봇도덕적지위_수필'),
              excludedKoreanTranscript:RAW.transcripts.some(t=>t.id==='h20261117p4kor'),
              excludedKoreanRecord:BASE.records.some(r=>r.d==='2026-11-17'&&r.p===4&&r.s==='독서와작문'&&r.t==='「로봇의 도덕적 지위」 수필 쓰기(국어 2차시)'),
              crossSubjectDuplicateGroups:(()=>{const m=new Map();for(const t of RAW.transcripts){if(typeof t.body!=='string'||!t.body)continue;const g=m.get(t.body)||[];g.push(t);m.set(t.body,g)}return[...m.values()].filter(g=>g.length>1&&new Set(g.map(t=>t.subject)).size>1).map(g=>g.map(t=>t.id))})(),
              retainedEnglishApp:RAW.apps.some(a=>a.id==='a1117_p4_영어_가정법should생략'),
              retainedEnglishTranscript:RAW.transcripts.some(t=>t.id==='t1117p4')
            })""")
            subjects = ['독서와작문', '영어Ⅱ']
            exact_exams = [
                ['12/07(월)', '1교시', '09:10~10:00', '독서와작문'],
                ['12/08(화)', '3교시', '11:50~12:40', '영어Ⅱ']]
            clean = all(set(payload[k]).issubset(set(subjects)) for k in
                        ('subjects','pro','recordSubjects','transcriptSubjects','appSubjects','plannerSubjects','template'))
            clean = clean and set(payload['subjects']) == set(subjects) and payload['exam'] == exact_exams
            clean = clean and not any(any(name in label for name in FORBIDDEN) for label in payload['eventLabels'])
            clean = clean and not payload['candidate']
            clean = clean and not payload['excludedCandidateApp'] and not payload['excludedKoreanTranscript']
            clean = clean and not payload['excludedKoreanRecord'] and not payload['crossSubjectDuplicateGroups']
            clean = clean and payload['retainedEnglishApp'] and payload['retainedEnglishTranscript']
            features.append(ok('payload 범위·공식 시간표·후보 제외', clean,
                               f"과목 {payload['subjects']} · 시험 {payload['exam']} · 11/17 후보 앱/국어표시 전사 payload/국어 수업행 제외 · 교차과목 동일 본문 텍스트 {len(payload['crossSubjectDuplicateGroups'])}건 · 영어Ⅱ 앱/전사 payload 보존 {payload['retainedEnglishApp'] and payload['retainedEnglishTranscript']}"))
            v['payload'] = payload

            # 홈, 메뉴, 모바일 레이아웃
            home = await page.locator('#v-home').inner_text()
            features.append(ok('홈 화면 두 과목 일정', '독서와 작문' in home and '영어Ⅱ' in home and
                               '09:10' in home and '11:50' in home and '물리학Ⅰ' not in home,
                               f"기능 카드 {payload['featureCount']}개 · 오늘 상태 {await page.locator('#dday').inner_text()}"))
            features.append(ok('과목 화면 두 과목만 표시', payload['subjectCards'] == 2,
                               f"과목 카드 {payload['subjectCards']}개"))
            v['overflow_home'] = await page.evaluate(OVERFLOW_JS)
            report['overflow'] = max(report['overflow'], v['overflow_home']['doc'] - width)
            dark = await page.evaluate(CONTRAST_JS)
            report['contrastDark'] = min(report['contrastDark'] or 99, dark['min'])
            features.append(ok('다크 화면 대비', dark['fail'] == 0 and dark['checked'] > 0,
                               f"최저 {dark['min']}:1 · 확인 {dark['checked']}개"))

            # 공식 시험표 및 미확보 안내
            await page.click('.tab[data-v="exam"]')
            exam_text = await page.locator('#exam').inner_text()
            exact_display = all(x in exam_text for x in ('독서와 작문','영어Ⅱ','12/07','12/08','1교시','3교시','09:10~10:00','11:50~12:40'))
            missing_note = '원문·문항·해설은 현재 자료에서 확인되지 않았습니다' in exam_text and '임의로 만들지 않았습니다' in exam_text
            korean_source = 'BAZE 감사 정정' in exam_text and '학습지 쪽수' in exam_text and '교과서 쪽수' in exam_text
            features.append(ok('공식 시험표·쪽수 출처·영어 모의고사 미확보 안내', exact_display and missing_note and korean_source,
                               '공식 두 시험 행·학습지 쪽수 근거·미확보 문항 생성 금지 안내 확인'))
            v['exam'] = exam_text
            v['overflow_exam'] = await page.evaluate(OVERFLOW_JS)
            report['overflow'] = max(report['overflow'], v['overflow_exam']['doc'] - width)

            # 검색 및 실제 학습 기능
            await page.click('.tab[data-v="search"]')
            await page.fill('#searchInput', 'Lesson 3')
            await page.wait_for_timeout(220)
            hits = await page.locator('#searchRes .res').count()
            features.append(ok('영어Ⅱ 범위 검색', hits > 0, f'Lesson 3 검색 결과 {hits}건'))

            card_id = await page.evaluate("ALLCARDS.find(c=>c.subj==='독서와작문')?.id||''")
            await page.evaluate("id=>openFlash('독서와작문',id)", card_id)
            flash_ok = await page.locator('#overlay.on').count() == 1 and await page.locator('#ovBody').inner_text() != ''
            features.append(ok('독서와 작문 카드 열기', bool(card_id) and flash_ok, f'카드 {card_id} 열림'))
            await page.keyboard.press('Escape')
            await page.evaluate("openQuiz({subject:'영어Ⅱ'})")
            quiz_text = await page.locator('#ovBody').inner_text()
            quiz_ok = await page.locator('#overlay.on').count() == 1 and bool(quiz_text.strip())
            features.append(ok('영어Ⅱ 퀴즈 실행', quiz_ok, '영어Ⅱ 문제 오버레이 표시'))
            await page.keyboard.press('Escape')

            # 두 과목만 있는 플래너 및 비교/치트시트
            await page.evaluate('openPlanner()')
            tasks = await page.locator('#ovBody .task').count()
            task_text = await page.locator('#ovBody').inner_text()
            planner_ok = tasks == payload['plannerTasks'] and tasks > 0 and all(s in task_text for s in subjects)
            features.append(ok('두 과목 플래너 체크', planner_ok, f"{payload['plannerDays']}일 · {tasks}개 블록"))
            if tasks:
                first_task = page.locator('#ovBody .task').first
                new_key = await first_task.get_attribute('data-plan')
                first_was_on = await first_task.evaluate("e => e.classList.contains('on')")
                await first_task.click()
                plan_after = await page.evaluate("() => JSON.parse(localStorage.getItem('pro.v2.plan')||'{}')")
                separate = (new_key != seed['oldPlanKey'] and not first_was_on
                            and plan_after.get(seed['oldPlanKey']) == 1 and plan_after.get(new_key) == 1)
                features.append(ok('새 플래너 체크 키 분리·저장', separate,
                                   f"기존 키 유지 {bool(plan_after.get(seed['oldPlanKey']))} · 신규 키 {new_key}"))
            else:
                features.append(ok('새 플래너 체크 키 분리·저장', False, '표시할 과제가 없습니다'))
            await page.keyboard.press('Escape')
            await page.evaluate('openCompare()')
            pairs = await page.locator('#ovBody .cmp').count()
            cmpnames = await page.locator('#ovTitle').inner_text()
            features.append(ok('두 과목 비교표', pairs > 0 and '두 과목' in cmpnames, f'{pairs}쌍'))
            await page.keyboard.press('Escape')
            await page.evaluate('openCheat()')
            cheat_tabs = await page.locator('#cheatSeg button').count()
            features.append(ok('치트시트 과목 탭', cheat_tabs == 2, f'{cheat_tabs}개 과목 탭'))
            await page.keyboard.press('Escape')

            # 공식 지정 범위와 학습 기록·시험 종료 상태 표기
            await page.click('.tab[data-v="subject"]')
            scope_text = await page.locator('#subjects').inner_text()
            required_ranges = ('교과서 4~6단원', '학습지 134–221쪽', 'Lesson 3', 'Lesson 4', '10월 모의고사(고2)')
            ranges_ok = all(term in scope_text for term in required_ranges)
            ranges_ok = ranges_ok and '교과서 134–221쪽' not in scope_text and 'BAZE 감사 정정' in scope_text
            features.append(ok('두 과목 공식 지정 범위 표시', ranges_ok,
                               ' · '.join(term for term in required_ranges if term in scope_text)))
            await page.click('.tab[data-v="info"]')
            info = await page.locator('#info').inner_text()
            info_ok = ('영어Ⅱ' in info and 'Lesson 3' in info and 'Lesson 4' in info and '10월 모의고사' in info
                       and '학습지 134–221쪽' in info and 'BAZE 감사 정정' in info and '교과서 쪽수' in info
                       and payload['subjectCards'] == 2)
            features.append(ok('범위 및 쪽수 출처 표시', info_ok, '공식 범위·학습지 쪽수 출처·자료 미확보 안내 확인'))
            v['overflow_info'] = await page.evaluate(OVERFLOW_JS)
            report['overflow'] = max(report['overflow'], v['overflow_info']['doc'] - width)
            light = await page.evaluate("document.documentElement.dataset.theme==='light'")
            await page.click('#themeBtn')
            await page.wait_for_timeout(120)
            contrast_light = await page.evaluate(CONTRAST_JS)
            report['contrastLight'] = min(report['contrastLight'] or 99, contrast_light['min'])
            features.append(ok('라이트 화면 대비', contrast_light['fail'] == 0 and contrast_light['checked'] > 0,
                               f"최저 {contrast_light['min']}:1 · 확인 {contrast_light['checked']}개"))
            v['features'] = features
            v['featOk'] = sum(1 for f in features if f['ok'])
            v['totalFeatures'] = len(features)
            report['features'].extend(features)
            report['views'][label] = v
            await context.close()
        await browser.close()

    report['consoleErrors'] = len(errors)
    report['console'] = errors[:10]
    report['pageerrors'] = pageerrors
    report['contrastDark'] = 0 if report['contrastDark'] == 99 else report['contrastDark']
    report['contrastLight'] = 0 if report['contrastLight'] == 99 else report['contrastLight']
    passed = report['consoleErrors'] == 0 and not pageerrors and report['overflow'] <= 1 and all(f['ok'] for f in report['features'])
    os.makedirs(ROOT, exist_ok=True)
    with open(os.path.join(ROOT, 'verify-report.json'), 'w', encoding='utf-8') as f:
        json.dump(report, f, ensure_ascii=False, indent=1)
    print(json.dumps({'consoleErrors': report['consoleErrors'], 'pageerrors': pageerrors[:3],
                      'overflow': report['overflow'], 'contrastDark': report['contrastDark'],
                      'contrastLight': report['contrastLight'],
                      'features': [(f['name'], f['ok'], f['note']) for f in report['features']]},
                     ensure_ascii=False, indent=1))
    print('RESULT', 'PASS' if passed else 'FAIL')
    return 0 if passed else 1


if __name__ == '__main__':
    sys.exit(asyncio.run(run()))
