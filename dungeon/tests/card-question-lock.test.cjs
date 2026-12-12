const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, '..', 'rogue_dungeon1.js'), 'utf8');
const section = (start, end) => {
  const a = source.indexOf(start), b = source.indexOf(end, a);
  assert(a >= 0 && b > a, start);
  return source.slice(a, b);
};

const state = {phase:'battle', hand:['Attack','Attack','Guard'], handQuestions:[null,null,null],
  handBoosts:[0,0,0], handDiscounts:[0,0,0], ap:3, examGrade:2, deck:[], used:[],
  sealed:[], pending:null, cardSelection:null, battleOpeningDraw:true};
let draws = 0, saved, pickIndex = 0;
const elements = new Map();
const $ = id => {
  if (!elements.has(id)) elements.set(id, {classList:{remove(){}}, appendChild(){}});
  return elements.get(id);
};
const context = vm.createContext({
  state, $, document:{createElement:()=>({})}, MAX_HAND:9,
  FMT:{word:'word', jaen:'jaen'}, getSkill:name=>({label:name,format:name==='Guard'?'jaen':'word'}),
  cardCost:()=>1, chosenTarget:()=>({id:1}), baseName:s=>s, effects:()=>'', 
  makeQuestion:format=>({format,stem:'Question '+(++draws),options:['A','B','C','D'],answer:'A'}),
  saveCheckpoint:()=>{saved=JSON.parse(JSON.stringify(state.handQuestions));},
  hasArtifact:()=>false, shuffled:a=>a,
  pickCard:(title,detail,candidates,choose)=>choose(candidates[pickIndex].name,candidates[pickIndex].index),
  onCardExhausted:()=>{}
});
vm.runInContext(
  section('  function getHandQuestion(', '  // Boss quizzes') +
  section('  function closeQuestion()', '  function finishQuestion()') +
  section('  function draw(n)', '  function pickCard(') +
  section('  function handChoices()', '  function usedChoices()') +
  section('  function discardHand(', '  function replayUsed()'), context);
const run = code => vm.runInContext(code, context);

run('openQuestion(0)');
const first = state.question;
assert.equal(draws,1);
assert.deepEqual(saved[0],JSON.parse(JSON.stringify(first)));
run('closeQuestion(); openQuestion(0)');
assert.equal(state.question,first);
assert.equal(draws,1);
assert.equal(state.ap,3);
run('closeQuestion(); openQuestion(1)');
const second = state.question;
assert.notEqual(second.stem,first.stem);
assert.equal(draws,2);
run('closeQuestion(); openQuestion(2)');
assert.equal(state.question.format,'jaen');
assert.equal(draws,3);
run('closeQuestion()');
const savedQuestions=JSON.parse(JSON.stringify(saved));
state.handQuestions=savedQuestions;
run('openQuestion(1)');
assert.deepEqual(state.question,savedQuestions[1]);
assert.equal(draws,3);
run('closeQuestion()');

// Discard an earlier hand slot; the other copy must keep its own question.
run('discardHand(1)');
run('openQuestion(0)');
assert.equal(state.question.stem,second.stem);
assert.equal(draws,3);
run('closeQuestion()');
// A newly drawn card never inherits a discarded slot's question.
state.deck.push('Attack');
run('draw(1); openQuestion(2)');
assert.equal(draws,4);
run('closeQuestion()');
// The saved turn's cards are reset when the hand is cleared.
assert.match(source,/state\.used\.push\(\.\.\.state\.hand\.splice\(0\)\);state\.handDiscounts=\[\];state\.handBoosts=\[\];state\.handQuestions=\[\]/);
assert.match(source,/state\.handBoosts\.splice\(p\.index,1\);\(state\.handQuestions\|\|=\[\]\)\.splice\(p\.index,1\)/);
assert.match(source,/'hand','handDiscounts','handBoosts','handQuestions','deck'/);
assert.match(source,/state\.handQuestions=Array\.isArray\(data\.handQuestions\)/);
console.log('Per-card question locking, cancellation, hand shifts, draws and checkpoint fields: OK');
