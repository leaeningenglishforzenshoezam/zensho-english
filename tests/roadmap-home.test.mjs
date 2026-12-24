import assert from 'node:assert/strict';
import {homeView} from '../home-route.mjs';
import {todayPractice} from '../daily-ten.mjs';
import {road,empty,answerStage,repair,save,size,challenge,mapBoss,enemies} from '../road-core.mjs';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
assert.equal(html.match(/href="roadmap.html"/g).length,1);
assert.doesNotMatch(html,/class="ten-steps"|id="practiceReason"|id="routeStage"/);
const db=new Map();
global.window=global;
global.GOIMONStorage={getItem:k=>db.get(k),setItem:(k,v)=>db.set(k,v)};
for(const level of ['1','2']){
 db.set('zensho_level_v1',level);
 const r=road(),s=r.stages[0]=empty(level,0);
 const view=()=>{save(r);return homeView(todayPractice())};
 assert.deepEqual(view(),{heading:'今日の10問',label:'単語カード',action:'はじめる',icon:'cards'});
 assert.match(todayPractice().url,/step=cards$/);
 s.seen=5;assert.equal(view().action,'続きから');
 s.exam=[[1,1],[2,2]];assert.equal(view().label,'飛び級テスト');assert.match(todayPractice().url,/step=test$/);
 delete s.exam;
 s.seen=10;assert.equal(view().action,'はじめる');
 assert.equal(view().label,'英語 → 日本語');
 answerStage(s,0,false);assert.equal(view().action,'残り9問を解く');
 for(let j=0;j<9;j++)answerStage(s,0,true);
 assert.equal(view().heading,'解き直し');
 assert.equal(view().action,'1問を解き直す');
 assert.match(todayPractice().url,/step=retry$/);
 repair(s,true);assert.equal(view().label,'日本語 → 英語');
 for(const [k,icon] of ['en','ja','listen','sentence'].entries()){
   const lesson=empty(level,0);lesson.seen=10;
   for(let j=0;j<k;j++)lesson.rows[j]=Array(10).fill(true);
   r.stages[0]=lesson;
   const v=view();
   assert.equal(v.icon,icon);assert(html.includes('id="daily-'+icon+'"'));
   assert.equal(todayPractice().url,'daily-ten.html?stage=1&step='+(k+1));
   assert(!Object.values(v).join('').includes('ステップ'));
 }
 for(let n=0;n<size(level);n++){
  r.stages[n]={...empty(level,n),passed:true};
  if(n%5!==4)continue;
  const area=Math.floor(n/5);
  assert.equal(view().action,'ボスに挑む');
  const name=enemies[area][0];
  const hidden=()=>{
    assert.deepEqual(mapBoss(area,r.bosses[area]),{won:false,name:'？？？'});
    assert(!JSON.stringify(view()).includes(name));
    assert(!todayPractice().label.includes(name));
  };
  hidden();
  const b=r.bosses[area]=challenge(r,area);
  b.fight={winner:null,enemy:{hp:22}};
  assert.equal(view().action,'続きから');
  hidden();
  b.fight.winner='enemy';assert.equal(view().action,'再挑戦する');
  hidden();
  b.fight.winner='player';b.fight.enemy.hp=0;
  assert.equal(view().action,'続きから');
  hidden();
  b.hits=12;b.queue=[];
  save(r);
  assert.deepEqual(mapBoss(area,road().bosses[area]),{won:true,name});
  assert.deepEqual(mapBoss(area,{hits:12}),{won:true,name});
 }
 assert.equal(view().label,'全ステージクリア');assert.equal(view().action,'ロードマップを見る');
 console.log(level+'級: dashboard states passed');
}
