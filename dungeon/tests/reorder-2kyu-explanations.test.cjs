const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

const source=fs.readFileSync(path.resolve(__dirname,'../reorder_2kyu.js'),'utf8');
const scope={window:{}};
vm.runInNewContext(source,scope);
const questions=scope.window.REORDER_2KYU;

test('2級大問12は100問、問題・答え・訳・解説の構成を保つ',()=>{
  assert.equal(questions.length,100);
  assert.equal(new Set(questions.map(q=>q.id)).size,100);
  for(const [i,q] of questions.entries()){
    assert.ok(q.stemBefore&&q.stemAfter!==undefined,`No.${i+1} has a stem`);
    assert.equal(q.chunks.length,4,`No.${i+1} has four choices`);
    assert.equal([...q.answer].sort().join(','),q.chunks.map(c=>c.id).sort().join(','),`No.${i+1} uses each chunk once`);
    assert.ok(q.completed&&q.ja&&q.grammarFocus.length,`No.${i+1} has solution, translation and explanation`);
  }
});

test('重要な熟語・構文には語順だけでなく日本語の意味もある',()=>{
  const essential={
    5:['in favor of','賛成'],
    8:['turn out to be','結局'],
    9:['remind','思い出させる'],
    18:['比較級','すればするほど'],
    23:['cannot help doing','せずにはいられない'],
    25:['a number of','多く'],
    27:["won't be long before",'まもなく'],
    30:['prevent','妨げる'],
    43:['not only','だけでなく'],
    51:['by no means','決して','as easy as'],
    56:['might as well','したほうがよい'],
    61:['All you have to do','するだけでよい'],
    67:['I wish I were','だったらよいのに'],
    73:['比較級','すればするほど'],
    76:['so as to','するために','in order to','so as not to','動詞の原形'],
    84:['since','経った'],
    87:['cannot thank','感謝してもしきれない'],
    93:['as soon as possible','できるだけ早く'],
    94:['known to','知られている','known for','有名'],
    95:['a chance to do','機会を与える'],
  };
  for(const [number,words] of Object.entries(essential)){
    const explanation=questions[Number(number)-1].grammarFocus.join(' ');
    for(const word of words)assert.ok(explanation.includes(word),`No.${number} explains ${word}`);
  }
});
