const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const script=fs.readFileSync(path.join(__dirname,'..','terms.js'),'utf8');

test('obvious battle labels are not turned into underlined translation controls',()=>{
  assert.match(script,/const obvious=new Set\('USE STRIKE GUARD HAND TURN AREA NEXT HP/);
  assert.match(script,/Object\.keys\(terms\)\.filter\(word=>!obvious\.has\(word\)\)/);
  assert.doesNotMatch(script,/const obvious=new Set\('[^']*USED/);
  assert.doesNotMatch(script,/const obvious=new Set\('[^']*AP /);
});

test('the glossary never hijacks a clickable card, confirmation or navigation action',()=>{
  assert.match(script,/const excluded='button,a,summary,label,input,textarea,select,option,\[role="button"\]/);
  assert.match(script,/if\(node\.nodeType===1&&node\.closest\(excluded\)\)return/);
  assert.match(script,/if\(!parent\?\.closest\(scope\)\|\|parent\.closest\(excluded\)\)return/);
});
