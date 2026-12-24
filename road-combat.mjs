// The roadmap keeps its mandatory word queue separate from Quest HP.
import {strike,enemies} from './road-core.mjs';
export const patterns=[
 ['大そろばん',3,2,'3ターンごとに強攻撃。'],
 ['化かし返し',0,1.5,'直前と同じ行動を選ぶと威力が半減。'],
 ['合計の波',0,1,'毎ターン攻撃力が上がる。'],
 ['見切り',0,1,'通常攻撃を軽減。SKILLが有効。'],
 ['四面の構え',0,1,'弱点の問題に正解すると威力が上がる。'],
 ['氷の請求書',4,2.3,'4ターンごとに強攻撃。'],
 ['棚卸し',3,1.8,'3ターンごとに強攻撃。'],
 ['値上がり',0,1,'毎ターン攻撃力が上がる。'],
 ['切り札',2,1.45,'偶数ターンに強攻撃。'],
 ['三連の牙',3,2.15,'3ターンごとに強攻撃。'],
 ['王冠の裁き',2,1.65,'偶数ターンに強攻撃。']
];
export const skillName=s=>s.name.split('／')[0];
export function eligible(catalog,inventory){
  return catalog.skills.filter(s=>!s.giftOnly&&Number.isInteger(inventory.owned.skills[s.id])&&inventory.owned.skills[s.id]>0);
}
export function build(Engine,C,pet,inventory,ids,area,demo){
  const available=eligible(C,inventory);
  const skills=ids.map(id=>available.find(s=>s.id===id));
  if(skills.some(s=>!s)||new Set(ids).size!==ids.length||ids.length>4)throw Error('所持しているSKILLを重複なしで4つまで選んでください。');
  const species=C.species.find(s=>s.id===pet.type)||C.species[0];
  const stats=Object.fromEntries(['chie','onkan','bunmyaku','kotoba'].map(k=>[k,Math.max(0,Number(pet.stats?.[k])||0)]));
  const scale=1+Math.max(0,(C.stages[pet.stage]||1)-.5)*.16;
  const player=Engine.actor(species,scale,stats,null,skills);
  const hp=demo?148+area*6:294+area*15;
  const speeds=[11,19,13,18,21,16,20,18,24,22,25];
  const enemy={id:'guardian',name:enemies[area][0],attr:['metal','mirage','echo'][area%3],hp,maxHp:hp,
    defense:21+area*1.4,attack:20+area*.95,reference:19+area*.85,speed:speeds[area],skillTurns:0,skillPower:1};
  const f=Engine.create(player,enemy);
  f.turnVersion=2;f.demo=demo;f.area=area;f.petId=pet.id;f.stage=pet.stage;f.previous=null;
  return f;
}
export function openBattle(b,f){
  if(!b.original){b.original=b.queue.map(pair=>pair.slice());b.baseOrder=b.order;}
  if(b.fight?.winner==='enemy'){
    b.queue.splice(0,b.queue.length,...b.original.map(pair=>pair.slice()));b.hits=b.baseHits;b.misses=0;b.order=b.baseOrder;
  }
  b.baseHits??=b.hits;
  b.fight=f;b.move=null;b.report='';
}
export function threat(f){
  const [name,period,mult]=patterns[f.area];
  const heavy=period>0&&f.turn%period===0;
  const growth=[2,7].includes(f.area)?Math.min(1.8,1+(f.turn-1)*.09):1;
  return {name:heavy?name: growth>1?'攻撃力 ＋'+Math.round((growth-1)*100)+'%':'通常攻撃',power:heavy?mult:growth,heavy};
}
export function side(b){
  const f=b.fight;
  if(!f||f.ended)return 'ended';
  return f.order[f.index];
}
// Keep the held question, HP, skill uses and progress from older saves.
export function resume(b){
  const f=b.fight;
  if(!f||f.turnVersion===2)return;
  if(!f.ended){
    f.order=['player','enemy'];f.index=0;
    f.enemy.attack=20+f.area*.95;f.enemy.reference=19+f.area*.85;
    if(b.move==='guard')b.move='normal';
  }
  f.turnVersion=2;
}
export function commands(b){
  const f=b.fight;
  if(side(b)!=='player'||!b.queue.length)return [];
  const list=[{id:'normal',name:f.extraAttackPending?'追加攻撃':'通常攻撃',effect:'',mode:0}];
  if(!f.extraAttackPending)for(const [i,s] of f.player.skills.entries()){
    const mode=({q1:2,q3:2,word_meaning:0,audio_word_meaning:2,idiom:1,q9:3,q11:3,q12:3})[s.questionFormat]??0;
    list.push({id:'skill:'+i,name:skillName(s),effect:s.description,mode,skill:s});
  }
  return list.map(c=>{
    const index=Math.max(0,b.queue.findIndex(pair=>pair[1]===c.mode));
    return {...c,index,mode:b.queue[index][1]};
  });
}
export function prepareEnemy(b){
  if(side(b)!=='enemy'||b.move||!b.queue.length)return false;
  const index=Math.max(0,b.queue.findIndex(pair=>pair[1]===1));
  b.queue.unshift(...b.queue.splice(index,1));
  b.move='respond';
  return true;
}
export function choose(b,id){
  if(b.move||side(b)!=='player')throw Error('行動を選べません。');
  const cmd=commands(b).find(c=>c.id===id);
  if(!cmd||cmd.skill?.left===0)throw Error('この技は使用できません。');
  b.queue.unshift(...b.queue.splice(cmd.index,1));
  b.move=id;
}
export function victory(b){
  return b.queue.length===0&&b.fight?.winner==='player'&&b.fight.enemy.hp===0;
}
export function resolve(Engine,b,ok,elapsedMs){
  const f=b.fight;
  if(!f||!b.queue.length||f.winner==='enemy'||typeof ok!=='boolean')throw Error('終了した戦闘です。');
  if(f.winner==='player'){
    strike(b,ok);b.report=ok?'正解！　最終確認を1問クリア':'この問題をもう一度確認しよう。';return;
  }
  const id=b.move,acting=side(b),p=f.player,e=f.enemy,hp=e.hp,before=p.hp;
  if(!id||((acting==='enemy')!==(id==='respond')))throw Error('ターンが一致しません。');
  const parts=[];
  if(acting==='player'){
    const cmd=commands(b).find(c=>c.id===id);
    if(!cmd||cmd.skill?.left===0)throw Error('この技は使用できません。');
    const weak=f.area===4&&(f.turn-1)%4===b.queue[0][1];
    const factor=(f.area===1&&f.previous===id?.5:1)*(f.area===3&&id==='normal'?.65:1)*(weak?1.55:1);
    // Temporarily scale the damage threshold so Quest handles turn order
    // and bonus turns even when a boss resists an otherwise lethal blow.
    const threshold=Math.ceil(hp/factor);
    e.hp=threshold;
    const result=Engine.resolve(f,id,ok,{elapsedMs});
    const raw=threshold-e.hp;
    const dealt=raw?Math.min(hp,Math.max(1,Math.round(raw*factor))):0;
    e.hp=hp-dealt;
    f.previous=id;
    parts.push(cmd.name+'　'+(cmd.skill?.type==='heal'?'HP ＋'+(p.hp-before):dealt+'ダメージ'));
    if(weak&&ok&&dealt)parts.push('弱点！');
    if(factor<1&&ok&&dealt)parts.push('ボスが軽減');
    const details=result.text.split('・').slice(1).join('・');
    if(details)parts.push(details);
  }else{
    const a=threat(f);
    e.skillTurns=f.turn;
    // Six enemy turns at most for a perfect twelve-question run.
    // Preserve mitigation and the 3-second bonus before applying damage.
    const limit=ok?(a.heavy?.177:a.power>1?.154:.115+f.area*.002):a.heavy?.62:.38+f.area*.009;
    const max=Math.max(1,Math.floor(p.maxHp*limit));
    const upper=Engine.damage(e,p,1,ok?.7:1.5,e.attr,1,1,1.05)+.5;
    e.skillPower=Math.min(a.power,max/upper);
    const result=Engine.resolve(f,'defend',ok,{elapsedMs});
    parts.push(a.name+(ok?'を軽減':'が直撃')+'　被ダメージ '+(before-p.hp));
    if(result.quick)parts.push('3秒以内で防御力アップ');
    if(e.hp<hp)parts.push('反撃 '+(hp-e.hp));
  }
  b.move=null;
  if(f.winner!=='enemy'||!ok)strike(b,ok);
  if(!b.queue.length&&e.hp>0){
    parts.push('全問正解の連携攻撃　'+e.hp+'ダメージ！');
    e.hp=0;
  }
  if(e.hp===0){f.ended=true;f.winner='player';f.extraAttackPending=false;}
  f.log=[];
  if(f.winner==='player'&&b.queue.length)parts.push('撃破！　残りは最終確認');
  if(f.winner==='enemy')parts.push('相棒のHPがなくなった…');
  b.report=parts.join('　');
}
