'use strict';
const assert = require('node:assert/strict');
const { adapt, validate, build, search, resolveTarget } = require('./search-index.js');

const mock = {
  records:[{d:'2026-11-16',p:2,s:'물리학Ⅰ',t:'축전기 기록',k:['전기 용량'],src:'수업자료'}],
  cards:[{id:'phy-card-1',subj:'물리학Ⅰ',q:'축전기',a:'전하와 전압',unit:'전자기'}],
  quizzes:[{id:'phy-q-1',subj:'물리학Ⅰ',q:'축전기 확인',why:'용량 관계',opts:['전압']}],
  points:[{subject:'물리학Ⅰ',index:0,label:'핵심 포인트',text:'축전기 에너지'}],
  transcripts:[{id:'raw-1',subject:'물리학Ⅰ',title:'수업 기록',date:'2026-11-16',period:2,body:'축전기 수업 설명'}],
  apps:[{id:'app-1',subject:'물리학Ⅰ',name:'학습 앱',scope:'수업'}],
  compares:[{id:'cmp-1',s:'물리학Ⅰ',t:'비교 주제',v:'축전기 비교',trap:'주의'}],
  cheats:[{s:'물리학Ⅰ',secs:[{t:'공식',rows:[['C','Q/V']]}]}],
  essays:[{id:'essay-1',s:'물리학Ⅰ',q:'축전기 설명',model:'정의',keys:['전하'],unit:'전자기'}]
};
const { index, report } = build(mock);
assert.equal(report.ok, true, JSON.stringify(report));
assert.equal(report.total, 9, 'nine source categories represented');
assert.deepEqual(Object.keys(report.counts).sort(), ['기록','카드','퀴즈','포인트','원문','학습앱','비교','치트','서술형'].sort());
assert.ok(search(index, '축전기').length >= 5, 'cross-category retrieval');
assert.equal(search(index, '축전기', {kind:'원문'}).length, 1, 'kind filter');
assert.equal(resolveTarget(search(index, '축전기', {kind:'카드'})[0].item).id, 'phy-card-1');
assert.ok(search(index, '용량 축전기').length >= 1, 'AND semantics across terms');
assert.equal(search(index, 'absent').length, 0);

const broken = index.concat([{...index[1]}]);
assert.ok(validate(broken).errors.some(e => e.startsWith('duplicate')));
const invalid = index.concat([{kind:'기록', id:'bad', subject:'물리학Ⅰ',label:'누락된 점프',text:'키워드',target:{view:'matrix',date:'',period:-1}}]);
assert.ok(validate(invalid).errors.some(e => e.includes('invalid record target')));
assert.equal(resolveTarget({label:'no target'}), null);

// Exercise the adapter against the real checkout's public app data without printing or copying source text.
const fs = require('node:fs');
const path = process.env.EXAM2_SRC;
if (path) {
  const read = f => JSON.parse(fs.readFileSync(`${path}/${f}`, 'utf8'));
  const base=read('base.json'), raw=read('data/raw.json'), extras=read('data/extras.json');
  const proFiles=['kor','phys','pol','eng','bio','calc'].map(x=>read(`data/${x}.json`));
  const proCards=proFiles.flatMap(s=>s.cards.map(c=>({...c,subj:s.subj})));
  const proQuizzes=proFiles.flatMap(s=>s.quiz.map(q=>({...q,subj:s.subj})));
  const actual = adapt({records:base.records,cards:proCards,quizzes:proQuizzes,
    transcripts:raw.transcripts,apps:raw.apps,compares:extras.compare,cheats:extras.cheat,essays:extras.essay,
    points:Object.entries(base.subjects).flatMap(([subject,s])=>(s.focus||[]).map((text,index)=>({subject,index,text}))) });
  const actualReport=validate(actual);
  assert.equal(actualReport.ok, true, JSON.stringify(actualReport.errors.slice(0,10)));
  assert.equal(actualReport.counts['기록'],base.records.length);
  assert.equal(actualReport.counts['원문'],raw.transcripts.length);
  assert.equal(actualReport.counts['학습앱'],raw.apps.length);
  assert.ok(search(actual,'정족수').length > 0, 'actual six-subject corpus query');
  assert.ok(actualReport.total > 100, 'substantial existing corpus indexed');
  console.log(`PASS synthetic=9 categories; checkout items=${actualReport.total}; records=${actualReport.counts['기록']}; transcripts=${actualReport.counts['원문']}; apps=${actualReport.counts['학습앱']}; validation=ok`);
} else console.log('PASS synthetic=9 categories; checkout integration skipped (set EXAM2_SRC)');
