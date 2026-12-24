import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {build,eligible,openBattle,choose,resolve,commands,victory,side,prepareEnemy,resume} from '../road-combat.mjs';
import {challenge,cleared,road,save,position} from '../road-core.mjs';
const require=createRequire(import.meta.url),C=require('../battle-prototype/catalog.js'),E=require('../battle-prototype/core.js');
const pet={id:'friend',stage:'egg'},own={owned:{skills:Object.fromEntries(C.skills.map(s=>[s.id,1]))}},none={owned:{skills:{}}};
const available=eligible(C,own);assert.equal(available.length,51);
assert.throws(()=>build(E,C,pet,none,['N_echo'],0,false));
assert.throws(()=>build(E,C,pet,own,['N_echo','N_echo'],0,false));
assert.throws(()=>build(E,C,pet,own,['N_first_aid_gift'],0,false));
assert.throws(()=>build(E,C,pet,own,available.slice(0,5).map(s=>s.id),0,false));
const battle=(area=0,demo=false,ids=[],partner=pet)=>{
 const b=challenge({stages:{}},area,demo);
 openBattle(b,build(E,C,partner,own,ids,area,demo));return b;
};
for(const s of available){
 const b=battle(0,false,[s.id]);
 const p=b.fight.player;
 p.hp=40;
 choose(b,'skill:0');assert.throws(()=>choose(b,'normal'));
 resolve(E,b,true);
 assert.equal(p.skills[0].left,s.uses-1);
 if(s.type==='heal')assert(p.hp>40);
 if(s.type==='prepare')assert(p.nextPower>1);
 if(s.uses===1)assert.throws(()=>choose(b,'skill:0'));
}
console.log('All 51 skills, locked commands, stock and gift restrictions passed');
function take(b){
 if(side(b)==='enemy'){
   assert.deepEqual(commands(b),[]);assert.throws(()=>choose(b,'normal'));
   assert(prepareEnemy(b));assert(!prepareEnemy(b));
 }else if(side(b)==='player'){
   assert(!commands(b).some(c=>c.id==='guard'));
   assert.throws(()=>choose(b,'guard'));choose(b,'normal');
 }
}
for(const demo of [false,true])for(let area=0;area<11;area++){
 const b=battle(area,demo);
 assert.equal(commands(b).length,side(b)==='enemy'?0:1);
 const answers=[0,0,0,0];
 while(b.queue.length){
   take(b);
   answers[b.queue[0][1]]++;
   resolve(E,b,true);
   assert(!cleared(b)||!b.queue.length);
   assert.notEqual(b.fight.winner,'enemy');
 }
 assert(victory(b));assert.deepEqual(answers,Array(4).fill(demo?1:3));
}
const b=battle(0,false,['N_echo'],{stage:'final',type:'kotonoha'});
choose(b,'normal');const missed=b.queue[0];resolve(E,b,false);
assert(b.queue.includes(missed)); // make the next hit lethal and keep the missed word queued
assert.equal(side(b),'enemy');
const unchanged=b.fight.enemy.hp;
take(b);resolve(E,b,true);
assert.equal(b.fight.enemy.hp,unchanged);
assert.equal(side(b),'player');
b.fight.enemy.hp=1;
choose(b,'normal');resolve(E,b,true);
assert.equal(b.fight.winner,'player');
assert(!cleared(b));assert(b.queue.length>0);assert(b.queue.includes(missed));
while(b.queue.length>1)resolve(E,b,true);
resolve(E,b,false);assert(!victory(b));resolve(E,b,true);assert(victory(b));assert(cleared(b));
const loss=battle();const pack=structuredClone(loss.queue);
for(let j=0;j<40&&!loss.fight.ended;j++){take(loss);resolve(E,loss,false);}
assert.equal(loss.fight.winner,'enemy');assert(!cleared(loss));
openBattle(loss,build(E,C,pet,none,[],0,false));
assert.deepEqual(loss.queue,pack);assert.equal(loss.hits,0);
console.log('22 boss paths, early KO, failed review, defeat and same-set rematch passed');

for(const species of C.species)for(let area=0;area<11;area++){
  for(const action of ['egg','final']){
    const b=battle(area,false,[],{stage:action,type:species.id,stats:{kotoba:action==='final'?610:0}});
    while(b.queue.length){
      take(b);
      resolve(E,b,true);
      assert.notEqual(b.fight.winner,'enemy',species.id+'/'+area+'/'+action);
    }
    assert(cleared(b));
  }
}
console.log('Perfect alternating-turn and bonus-action clears for all partner species');
const saved=battle(0,false,[available[0].id]);
choose(saved,'skill:0');
const resumed=JSON.parse(JSON.stringify(saved));
assert.deepEqual(resumed.queue,saved.queue);
assert.throws(()=>choose(resumed,'normal'));
resolve(E,resumed,true);
assert.equal(resumed.fight.player.skills[0].left,available[0].uses-1);
assert.equal(resumed.hits,1);
console.log('Saved selection, question and skill inventory survived reload');
const lead=battle(10);
assert.equal(side(lead),'enemy');
take(lead);
const again=structuredClone(lead);
const hp=lead.fight.player.hp;
resolve(E,lead,true);resolve(E,again,false);
assert(lead.fight.player.hp<hp&&again.fight.player.hp<lead.fight.player.hp);
assert.equal(side(lead),'player');
const snapshot=lead.fight.player.hp;
take(lead);resolve(E,lead,true);
assert.equal(lead.fight.player.hp,snapshot);
const old=battle();
delete old.fight.turnVersion;
old.move='guard';resume(old);
assert.equal(old.move,'normal');
resolve(E,old,true);
assert.equal(side(old),'enemy');
const swift=battle(0,false,[available[0].id],{type:'hirameki',stage:'final',stats:{kotoba:700}});
for(let i=0;i<3;i++){take(swift);resolve(E,swift,true);}
assert(swift.fight.extraAttackPending);assert.equal(commands(swift).length,1);
console.log('Initiative, mitigation, independent actions, legacy save and bonus turns passed');
const last=battle(10);
last.fight.player.hp=1;last.hits=11;last.queue.length=1;
take(last);resolve(E,last,true);
assert.equal(last.fight.winner,'enemy');
assert(!cleared(last)&&last.queue.length===1);
