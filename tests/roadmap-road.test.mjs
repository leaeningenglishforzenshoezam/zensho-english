import assert from 'node:assert/strict';
import * as M from '../road-core.mjs';
import {bank,question,item,todayPractice} from '../daily-ten.mjs';
global.window=global;const db=new Map();
global.GOIMONStorage={getItem:k=>db.get(k),setItem:(k,v)=>db.set(k,v)};
for(const level of ['1','2']){
 db.set('zensho_level_v1',level);
 await import('../words_'+level+'kyu.js');
 await import('../sentence_fixed_'+level+'kyu'+(level==='1'?'_b':'')+'.js');
 const words=bank(level);
 let r=M.road();
 for(let n=0;n<M.size(level);n++){
  const area=Math.floor(n/5);
  assert.deepEqual(M.position(r),{n,area,type:'stage'});
  assert.equal(todayPractice().n,n);
  const s=r.stages[n]=M.empty(level,n,'2026-01-01');
  for(const k of [0,3,1,2]){
    const all=new Set();
    for(let j=0;j<10;j++){
      const q=question(s,k,words,j);assert(q.choices.includes(q.answer)&&new Set(q.choices).size===4);
      all.add(q.w.id);
      M.answerStage(s,k,j!==1&&j!==9);
      if(j===1){
        const other=(k+1)%4;
        assert(!M.canAnswer(s,other));
        assert(!M.modeOption(n,s,other).url);
        assert.equal(M.next(s),k);
        assert.throws(()=>M.answerStage(s,other,true),/locked/);
        assert.equal(M.stageLink(n,s),M.route(n,k+1));
      }
    }
    assert.equal(all.size,10);
    const missed=[[M.order(s,k)[1],k],[M.order(s,k)[9],k]];
    assert.deepEqual(s.retry,missed);
    M.save(r);
    assert.equal(todayPractice().url,M.route(n,'retry'));
    assert.equal(M.modeOption(n,s,k).url,M.route(n,'retry'));
    assert(!M.complete(s));
    assert([0,1,2,3].every(j=>!M.canAnswer(s,j)));
    M.repair(s,false);M.repair(s,true);
    M.save(r);
    assert.deepEqual(M.road().stages[n].retry,[missed[0]]);
    assert.equal(M.position(r).n,n);
    assert(!M.complete(s));
    M.repair(s,true);
    assert.equal(s.retry.length,0);
    assert.equal(M.modeOption(n,s,k).status,'✓ 完了');
  }
  assert(M.complete(s));
  assert.equal(s.errors.length,8);
  M.save(r);r=M.road();
  if(n%5===4){
    assert.equal(M.position(r).type,'boss');
    assert(todayPractice().boss);
    const b=r.bosses[area]=M.challenge(r,area);
    const demo=M.challenge(r,area,true);assert.equal(demo.queue.length,4);
    assert.equal(new Set(b.queue.map(v=>v[0])).size,12);
    for(const [id,k] of b.queue){
      assert.equal(Math.floor(id/50),area);
      const q=item(words[id],k,words,111);assert(q.choices.includes(q.answer));
    }
    for(let k=0;k<4;k++)assert.equal(b.queue.filter(v=>v[1]===k).length,3);
    const pair=b.queue[0];M.strike(b,false);
    for(let i=0;i<11;i++)M.strike(b,true);
    assert.equal(b.hits,11);assert.deepEqual(b.queue[0],pair);M.save(r);
    r=M.road();assert.equal(M.position(r).type,'boss');
    M.strike(r.bosses[area],true);M.save(r);
  }
 }
 assert.equal(M.position(r).type,'end');
 assert(todayPractice().complete);
 console.log(level,M.size(level),'stages and',M.size(level)/5,'boss battles passed');
}
db.clear();
const s=M.empty('1',0);
delete s.perMode;
s.rows[1]=[false,...Array(9).fill(true)];
s.errors=[[M.order(s,1)[0],1]];
const writeOld=()=>db.set('goimon_roadmap_v1_1',JSON.stringify({level:'1',rev:1,stages:{0:s},bosses:{}}));
writeOld();
assert.deepEqual(M.road().stages[0].retry,s.errors);
s.rows=s.rows.map(row=>row.length?row:Array(10).fill(true));
writeOld();
assert(M.complete(M.road().stages[0]));
s.retry=s.errors.slice();writeOld();
assert(!M.complete(M.road().stages[0]));
db.clear();
const perfect=M.empty('1',0);
for(let i=0;i<10;i++)M.answerStage(perfect,2,true);
assert(M.canAnswer(perfect,3));
assert.equal(perfect.retry.length,0);
console.log('migration, perfect results and retry-only navigation passed');
