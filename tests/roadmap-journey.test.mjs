import assert from 'node:assert/strict';
import * as R from '../road-core.mjs';
import {todayPractice} from '../daily-ten.mjs';
import {homeView} from '../home-route.mjs';
import {readFileSync,existsSync} from 'node:fs';
const db=new Map();
global.window=global;
global.GOIMONStorage={getItem:k=>db.get(k),setItem:(k,v)=>db.set(k,v)};
const day=R.dayKey(),ago=R.dayKey(Date.now()-3*86400000);
for(const level of ['1','2']){
 db.set('zensho_level_v1',level);
 let r=R.road(),s=r.stages[0]=R.empty(level,0);
 const reload=()=>{R.save(r);r=R.road();s=r.stages[0];};
 for(let n=0;n<R.size(level);n++){
   const clips=JSON.parse(readFileSync(new URL('../audio/daily-ten/'+level+'-'+n*10+'.json',import.meta.url),'utf8'));
   assert.equal(clips.length,10);
   assert(clips.every(x=>typeof x==='string'&&Buffer.from(x,'base64').length>100));
   if(n%5===0)assert(existsSync(new URL('../'+R.bossImage(n/5),import.meta.url)));
 }
 const first=R.questionRun(s,'test').map(p=>p.slice());
 for(let i=0;i<6;i++){
   R.gradeRun(s,'test',true);reload();
   assert.deepEqual(s.exam,first.slice(i+1));
   assert.equal(todayPractice().url,R.route(0,'test'));
   assert.equal(homeView(todayPractice()).action,'残り'+(9-i)+'問を解く');
 }
 R.gradeRun(s,'test',false);reload();
 assert.equal(s.examScore,6);assert.deepEqual(s.retry,[first[6]]);assert(!R.complete(s));
 assert.throws(()=>R.questionRun(s,'test'));
 assert.equal(todayPractice().url,R.route(0,'retry'));
 R.repair(s,false);reload();assert.equal(s.retry.length,1);
 R.repair(s,true);reload();
 for(let j=0;j<10;j++){R.gradeRun(s,'test',true);reload();}
 assert(R.complete(s));assert.equal(R.position(r).n,1);
 assert(!R.reviewPlan(r)[0].ready);
 assert.throws(()=>R.getRecall(r,0,false));
 s.finished=ago;reload();
 assert(R.reviewPlan(r)[0].ready);
 R.gradeRecall(s,R.getRecall(r,0,false),false);reload();
 assert.deepEqual(R.getRecall(r,0,false),[first[6]]);
 R.gradeRecall(s,R.getRecall(r,0,false),true);reload();
 assert.equal(R.reviewPlan(r).length,0);
 const before=structuredClone(s.rows);
 const run=R.questionRun(s,'practice'),miss=run[0];
 R.gradeRun(s,'practice',false);reload();
 assert.deepEqual(s.practice.at(-1),miss);
 for(let i=0;i<40;i++){R.gradeRun(s,'practice',true);reload();}
 assert.equal(s.practice,undefined);assert.deepEqual(s.rows,before);
 for(let n=1;n<R.size(level);n++){
   const st=r.stages[n]=R.empty(level,n);
   for(let j=0;j<10;j++)R.gradeRun(st,'test',true);
   if(n%5!==4)continue;
   const a=Math.floor(n/5),b=r.bosses[a]=R.challenge(r,a),pair=b.queue[0];
   R.strike(b,false);
   while(b.queue.length>1)R.strike(b,true);
   R.strike(b,false);
   assert(!R.cleared(b));
   R.strike(b,true);b.finished=ago;reload();
   assert.deepEqual(r.bosses[a].errors,[pair]);
   assert.equal(R.reviewPlan(r).length,1);
   assert.equal(R.reviewPlan(r)[0].when,day);
   R.gradeRecall(r.bosses[a],R.getRecall(r,a,true),false);reload();
   R.gradeRecall(r.bosses[a],R.getRecall(r,a,true),true);reload();
   assert.equal(R.reviewPlan(r).length,0);
 }
 assert.equal(R.position(r).type,'end');
 console.log(level+'級 passed: audio, exam, retry gates, resume, day 3 stage and boss recall, final completion');
}
