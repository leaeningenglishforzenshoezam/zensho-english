// Exercise the actual quiz handlers with the IDs defined by quiz.html.
// Deliberately no speech, audio or network in this test.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {todayPractice} from '../today-plan.mjs';

const source = path => readFileSync(new URL('../'+path,import.meta.url),'utf8');
const saved = new Map();
globalThis.window = globalThis;
assert.match(source('quiz.html'), /src="english-voice\.js"[\s\S]*src="quiz\.js"/);
window.GoimonVoice = { word(){} };
globalThis.GOIMONStorage = globalThis.localStorage = {
  getItem:key=>saved.get(key) ?? null, setItem:(key,value)=>saved.set(key,String(value)),
  removeItem:key=>saved.delete(key)
};
await import('../learning_categories.js');
await import('../learning_log.js');
const words = Array.from({length:12},(_,i)=>({en:'test'+i,ja:'訳'+i}));
window.WORDS_1KYU = window.WORDS_2KYU = words;

class Element {
  children = [];
  handlers = {};
  value = '';
  dataset = {};
  style = {};
  classList = {add(){},remove(){}};
  set innerHTML(value) { this.children=[]; this.markup=value; }
  addEventListener(name,fn) { this.handlers[name] = fn; }
  appendChild(item) { this.children.push(item); }
  focus() { this.focused = true; }
  click() { if (!this.disabled) this.handlers.click(); }
  querySelectorAll(selector) {
    assert.equal(selector,'input[type="checkbox"]:checked');
    return this.children.flatMap(label => label.children.filter(child=>child.checked));
  }
}

function launch(search) {
  const ids = Object.fromEntries([...source('quiz.html').matchAll(/\bid="([^"]+)"/g)]
    .map(match=>[match[1],new Element()]));
  const document = new Element();
  document.body = new Element();
  document.getElementById = id => ids[id];
  document.querySelectorAll = selector => {
    assert.equal(selector,'#choices button');
    return ids.choices.children;
  };
  document.createElement = () => new Element();
  const context = {window,document,console,GOIMONStorage,URLSearchParams,location:{search}};
  window.WORDS = words;
  window.BLOCKS = [{id:1,start:1,end:words.length}];
  runInNewContext(source('quiz.js'),context);
  document.handlers.DOMContentLoaded();
  return ids;
}
function answer(ids,wordId,correct) {
  assert.equal(ids.question.textContent,words[wordId-1].en);
  assert.equal(ids.choices.children.length,4);
  const button=ids.choices.children.find(el=>el.dataset.correct===(correct?'1':'0'));
  button.click();
  button.click(); // repeated input must not count twice
  ids.nextQ.click();
}

for (const lv of ['1','2']) {
  test(lv+'級: launch, leave after two, finish the remaining three, return home',()=>{
    saved.clear();
    saved.set('zensho_level_v1',lv);
    const initial = todayPractice();
    initial.remember();
    const page = launch(new URL(initial.url,'https://example.org/').search);
    answer(page,initial.ids[0],true);
    answer(page,initial.ids[1],false);
    const resume = todayPractice();
    assert.equal(resume.count,3);
    resume.remember();
    const next = launch(new URL(resume.url,'https://example.org/').search);
    for (const id of initial.ids.slice(2)) answer(next,id,false);
    assert.equal(next.summaryBox.style.display,'block');
    assert.match(next.finalBlockLine.textContent,/ここまででOK/);
    assert.equal(next.todayReturn.focused,true);
    assert.equal(todayPractice().done,5);
    assert.ok(![...saved.keys()].some(k=>k.startsWith('goimon_daily_mission_')));
  });
}
test('ordinary quizzes still open on settings',()=>{
  const page = launch('');
  assert.equal(page.settingsArea.style.display,'block');
  assert.equal(page.question.textContent,'テスト未開始');
});
