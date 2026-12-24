import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { todayPractice } from '../today-plan.mjs';

const store = new Map();
globalThis.window = globalThis;
globalThis.localStorage = globalThis.GOIMONStorage = {
  getItem: k => store.get(k) ?? null,
  setItem: (k,v) => store.set(k,String(v)),
  removeItem: k => store.delete(k)
};
await import('../learning_categories.js');
await import('../learning_log.js');
const log = window.ZenshoLearningLog;
const words = Array.from({length:24}, (_,i) => ({en:'Word'+(i+1),ja:'訳'+(i+1)}));
window.WORDS_1KYU = window.WORDS_2KYU = words;
window.BLOCKS_1KYU = window.BLOCKS_2KYU = [{id:1,start:1,end:24}];
const level = lv => store.set('zensho_level_v1',lv);
const set = (key,data) => store.set(key,JSON.stringify(data));
const paper = (lv, scores) => set('goimon.exam-records.v1:guest:'+lv, {rounds:{76:
  Object.fromEntries(Object.entries(scores).map(([k,score]) =>
    [k,{first:{day:log.todayKey(),score,order:1}}]))}});
const params = plan => new URL(plan.url,'https://example.org/').searchParams;
beforeEach(() => {
  store.clear();
  delete window.GOIMONProfiles;
});

test('new learners start with five distinct words in the selected grade', () => {
  for (const lv of ['1','2']) {
    level(lv);
    const p = todayPractice();
    assert.equal(p.level,lv);
    assert.equal(p.key,'quiz_enja');
    assert.equal(p.count,5);
    assert.equal(new Set(p.ids).size,5);
    assert.equal(params(p).get('todayIds'),p.ids.join(','));
    assert.equal(params(p).has('reviewIds'),false);
    assert.equal(params(p).get('autostart'),'1');
    assert.equal(store.size,1);
  }
});

test('both weak lists are used and changing them mid-session preserves remaining IDs', () => {
  const manual = 'zensho_quiz_manual_weak_enja_v1_lv1';
  set(manual,{word2:true});
  set('zensho_quiz_weak_points_enja_v2_lv1',{Word10:2});
  paper('1',{12:0});
  const p = todayPractice();
  assert.deepEqual(p.ids.slice(0,2).sort((a,b)=>a-b),[2,10]);
  p.remember();
  set(manual,{word6:true});
  log.addResult('quiz_enja',true);
  log.addResult('quiz_enja',false);
  const next = todayPractice();
  assert.equal(next.count,3);
  assert.equal(params(next).get('todayIds'),p.ids.slice(2).join(','));
});

test('no 25-attempt gate, blank scores and retries do not count as first attempts', () => {
  set('goimon.exam-records.v1:guest:1',{rounds:{76:{
    1:{retry:{score:0}},9:{first:{day:log.todayKey(),score:8},retry:{score:10}},
    11:{first:{day:log.todayKey(),score:10},retry:{score:0}}
  }}});
  assert.equal(todayPractice().key,'sentence');
  paper('1',{1:1,9:4,12:10});
  assert.equal(todayPractice().key,'sentence');
});

test('grade-specific paper routes never trigger a star mission', () => {
  for (const [lv,expected] of [
    ['1',{1:'accent',2:'listening',3:'listening',5:'listening',7:'q7',8:'dialogue8',9:'sentence',10:'q10',11:'paraphrase_quiz',12:'reorder'}],
    ['2',{1:'accent',9:'sentence',11:'q11_grammar',12:'reorder'}]
  ]) {
    level(lv);
    for (const [section,key] of Object.entries(expected)) {
      paper(lv,{[section]:0});
      const p = todayPractice();
      assert.equal(p.key,key,lv+' / '+section);
      assert.equal(params(p).has('dailyMission'),false);
      assert.equal(params(p).get('todayPractice'),'1');
      assert.equal(p.count,['5','7','8','10'].includes(section) ? 1 : 5);
      if (key === 'listening') assert.equal(params(p).get('format'),section);
    }
  }
  paper('2',{2:0,7:0,10:0,12:8});
  assert.equal(todayPractice().key,'reorder');
});

test('listening resumes the same format for the remaining questions', () => {
  paper('1',{3:1});
  todayPractice().remember();
  log.addResult('listening',false);
  assert.equal(params(todayPractice()).get('format'),'3');
  assert.equal(params(todayPractice()).get('goimonCount'),'4');
});

test('an unfinished Q7 set resumes, graded sets and the other grade are ignored', () => {
  set('q7Sessions_v1',{one:{graded:true,answers:{a:2}},two:{answers:{a:1}}});
  const p = todayPractice();
  assert.equal(params(p).get('setId'),'two');
  level('2');
  assert.equal(todayPractice().key,'quiz_enja');
});

test('only graded answers count, even across exercises, wrong answers count too', () => {
  log.addAttempt('study',9);
  assert.equal(todayPractice().done,0);
  log.addResult('accent',true);
  assert.equal(todayPractice().count,4);
  log.addCounts('reorder',{attempt:4,wrong:4,correct:0});
  assert.deepEqual(todayPractice(),{done:5,complete:true});
  level('2');
  assert.equal(todayPractice().done,0);
});

test('yesterday does not finish today and an old score gets a day off', () => {
  log.addCounts('reorder',{attempt:5,wrong:5,correct:0},{dayKey:log.dateKeyByOffset(1)});
  paper('1',{12:0,11:6});
  const p = todayPractice();
  assert.equal(p.done,0);
  assert.equal(p.key,'paraphrase_quiz');
});

test('after 20 graded answers recent weakness takes priority over new categories', () => {
  const options = {dayKey:log.dateKeyByOffset(2)};
  log.addCounts('sentence',{attempt:19,correct:10,wrong:9},options);
  assert.equal(todayPractice().key,'quiz_enja');
  log.addResult('sentence',false,options);
  assert.equal(todayPractice().key,'sentence');
  assert.equal(todayPractice(45).key,'quiz_enja');
});

test('a broken optional paper record is safe and a switched account is never used', () => {
  store.set('goimon.exam-records.v1:guest:1','{');
  assert.equal(todayPractice().key,'quiz_enja');
  window.GOIMONProfiles = {account:null,currentAccount:()=> 'new-account'};
  assert.equal(todayPractice(),null);
});

test('home and recommendations launch the same practice and refresh after navigation',async () => {
  const events = {};
  const listen = (name,fn) => (events[name] ||= []).push(fn);
  const emit = name => events[name].forEach(fn=>fn());
  const elements = {};
  const R = await import('../road-core.mjs');
  const {todayPractice:todayTen} = await import('../daily-ten.mjs');
  const element = id => elements[id] ||= {isConnected:true,dataset:{},classList:{toggle(){}},setAttribute(k,v){this[k]=v;},
    addEventListener:(name,fn)=>listen(id+name,fn)};
  globalThis.document = {getElementById:element,addEventListener:listen};
  globalThis.location = {search:'',href:''};
  window.addEventListener = listen;
  await import('../home-practice.mjs');
  // Home and recommendations have distinct documents with their own practiceHeading.
  const refreshHome = events.pageshow.at(-1);
  await import('../recommended.js');
  emit('DOMContentLoaded');
  assert.equal(element('practiceTitle').textContent,'単語カード');
  const url = todayTen().url;
  assert.match(url,/step=cards$/);
  emit('practiceStartclick');
  assert.equal(location.href,url);
  location.href = '';
  emit('startEnjaclick');
  assert.equal(location.href,url);
  const r=R.road(),stage=r.stages[0]=R.empty('1',0);
  stage.seen=10;
  R.answerStage(stage,0,true);
  R.answerStage(stage,0,false);
  R.save(r);
  emit('pageshow');
  assert.equal(element('practiceTitle').textContent,'英語 → 日本語');
  assert.equal(element('practiceStart').textContent,'残り8問を解く');
  assert.equal(element('pickInfo').textContent,element('practiceTitle').textContent);
  for(let i=2;i<10;i++)R.answerStage(stage,0,true);
  R.save(r);
  refreshHome();
  assert.equal(element('practiceHeading').textContent,'解き直し');
  emit('practiceStartclick');
  assert.match(location.href,/step=retry$/);
  level('2');
  emit('goimon-level-changed');
  assert.equal(element('practiceTitle').textContent,'単語カード');
  assert.equal(element('practiceStart').textContent,'はじめる');
});

test('two graded answers keep the daily target at three even with an old Q7 draft', () => {
  log.addResult('quiz_enja',false);
  log.addResult('quiz_enja',true);
  set('q7Sessions_v1',{prior:{answers:{a:1}}});
  assert.equal(todayPractice().key,'quiz_enja');
  assert.equal(todayPractice().count,3);
});

test('mixing exercises keeps the selected daily exercise and counts both', () => {
  paper('1',{12:2});
  const start = todayPractice();
  assert.match(start.reason,/一緒に使う語/);
  start.remember();
  log.addResult('reorder',true);
  log.addResult('quiz_enja',true);
  const resume = todayPractice();
  assert.equal(resume.key,'reorder');
  assert.equal(params(resume).get('goimonCount'),'3');
});
