export const enemies = [
 ['そろばん小僧','abacus-kid','そろばん通り','正解の数、きっちり数えさせてもらうよ！'],
 ['イフキツネ','if-fox','分かれ道の森','もしも、意味がそっくりだったら？'],
 ['サムガッパ','sum-kappa','河童の船着き場','ここまで覚えた言葉を、足し合わせてみよう！'],
 ['ルックアップテング','vlookup-tengu','見晴らし峠','探している言葉を見つけられるかな？'],
 ['SWOT四面鬼','swot-oni','四つ角広場','読む、思い出す、聞く、使う。全部得意かな？'],
 ['クーリングオフ雪女','cooling-off-yukionna','雪の商店街','焦らずに、頭を冷やして考えてね。'],
 ['棚卸ぬらりひょん','inventory-nurarihyon','夕暮れの倉庫街','覚えたつもりの言葉、棚卸しといこうか。'],
 ['インフレ入道','inflation-nyudo','雲の上の市場','ずいぶん語彙が増えたようだな！'],
 ['等価交換ジョーカー','equal-exchange-joker','仮面の取引所','君の一手に、切り札で応えよう。'],
 ['独禁法の番犬','antitrust-cerberus','金色の大門','行く手を阻む、最後の難問に挑め！'],
 ['ランビトクイーン','randbetween-queen','王冠の丘','どの言葉が来ても、もう迷わないね？']
];
export const bossImage=i=>'dungeon/images/enemies/'+enemies[i][1]+'.png';
export const grade=()=>GOIMONStorage.getItem('zensho_level_v1')==='2'?'2':'1';
export const dayKey=(now=Date.now())=>new Date(now+9*3600000).toISOString().slice(0,10);
export const size=level=>level==='2'?55:50;
export const pad=n=>String(n).padStart(2,'0');
export const range=(n,m=1)=>'No. '+(n*10+1)+'〜'+(n+m)*10;
export const total=s=>s.rows.reduce((n,r)=>n+r.length,0);
export const complete=s=>!!s&&!s.retry?.length&&(s.passed===true||total(s)===40);
export const cleared=b=>b?.hits===12&&(!b.fight||(b.queue.length===0&&b.fight.enemy.hp===0&&b.fight.winner==='player'));
// The roadmap uses only saved, fully cleared battles. A demo has no unlock state.
export function mapBoss(i,b){
  const won=cleared(b);
  return {won,name:won?enemies[i][0]:'？？？'};
}
const key=l=>'goimon_roadmap_v1_'+l;
export function empty(level,n,day=dayKey()){
  return {level,day,start:n*10,perMode:true,rows:[[],[],[],[]],retry:[],errors:[],seen:0};
}
export function road(level=grade()){
  const raw=GOIMONStorage.getItem(key(level));
  if(raw){
    const data=JSON.parse(raw);
    data.reviews??={};
    // Preserve existing clears and any partly resolved 40-question queue.
    for(const s of Object.values(data.stages)){
      if(s.perMode)continue;
      if(!s.passed&&total(s)<40)s.retry=s.errors.filter(([,k])=>s.rows[k].length===10);
      s.perMode=true;
    }
    return data;
  }
  const data={level,rev:0,stages:{},bosses:{},reviews:{}};
  // Bring across only actual answers, never infer passes from a daily range.
  let old;
  try{old=JSON.parse(GOIMONStorage.getItem('goimon_daily_ten_v1_lv'+level));}catch{}
  if(old?.level===level&&Number.isInteger(old.start/10)&&old.start>=0&&old.start<size(level)*10&&
    /^\d{4}-\d\d-\d\d$/.test(old.day)&&Array.isArray(old.rows)&&old.rows.length===4&&
    old.rows.every(r=>Array.isArray(r)&&r.length<=10&&r.every(a=>typeof a==='boolean'))){
    const n=old.start/10;
    const s=data.stages[n]={...empty(level,n),...old};
    old.rows.forEach((r,k)=>r.forEach((ok,i)=>{
      if(!ok)s.errors.push([order(s,k)[i],k]);
    }));
    s.retry=s.errors.filter(([,k])=>s.rows[k].length===10);
  }
  return data;
}
export function save(r){
  if(grade()!==r.level||road(r.level).rev!==r.rev)throw Error('stale');
  const rev=r.rev+1;
  GOIMONStorage.setItem(key(r.level),JSON.stringify({...r,rev}));
  r.rev=rev;
}
export function position(r){
  const max=size(r.level);
  for(let n=0;n<max;n++){
    const area=Math.floor(n/5);
    if(!complete(r.stages[n]))return {n,area,type:'stage'};
    if(n%5===4&&!cleared(r.bosses[area]))return {n,area,type:'boss'};
  }
  return {n:max-1,area:max/5-1,type:'end'};
}
export function shuffled(items,seed){
  const result=items.slice();
  for(let i=result.length-1;i>0;i--){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const j=Math.floor(seed/4294967296*(i+1));
    [result[i],result[j]]=[result[j],result[i]];
  }
  return result;
}
export const seed=s=>Number(s.day.replaceAll('-',''))+s.start;
export function order(s,k){
  return shuffled(Array.from({length:10},(_,i)=>i+s.start),seed(s)+k*10103);
}
// A miss locks this stage to the current ten. Once graded, only retries
// are open until every missed word has been recalled in its original mode.
export function required(s){
  if(s.retry.length)return s.retry[0][1];
  return s.rows.findIndex(row=>row.length<10&&row.includes(false));
}
export function canAnswer(s,k){
  const must=required(s);
  return !complete(s)&&!s.retry.length&&s.rows[k]?.length<10&&(must<0||must===k);
}
export function modeOption(n,s,k){
  const len=s?.rows[k].length||0;
  if(s?.retry.length&&required(s)===k)return {url:route(n,'retry'),status:'解き直し'};
  if(len===10)return {status:s.retry.some(([,mode])=>mode===k)?'解き直し待ち':'✓ 完了'};
  if(s&&!canAnswer(s,k))return {status:'ロック中'};
  return {url:route(n,k+1),status:len+' / 10'};
}
export function next(s){
  const must=required(s);
  if(must>=0)return must;
  if(s.rows[s.recent]?.length>0 && s.rows[s.recent].length<10)return s.recent;
  const partial=s.rows.findIndex(row=>row.length>0&&row.length<10);
  return partial>=0?partial:s.rows.findIndex(row=>row.length<10);
}
export function answerStage(s,k,ok){
  const row=s.rows[k];
  if(!canAnswer(s,k))throw Error('locked');
  delete s.exam;
  if(!ok)remember(s,[order(s,k)[row.length],k]);
  row.push(ok);s.recent=k;
  if(row.length===10){
    // Keep the first-attempt history for the boss and spaced review.
    row.forEach((right,i)=>{if(!right)s.retry.push([order(s,k)[i],k]);});
  }
  if(complete(s))s.finished=dayKey();
}
export function repair(s,ok){
  const item=s.retry.shift();
  if(!item)throw Error('empty');
  if(!ok)s.retry.push(item);
  if(complete(s))s.finished=dayKey();
}
export function challenge(r,area,demo=false){
  const start=area*50;
  const missed=Array.from({length:5},(_,i)=>r.stages[5*area+i]?.errors||[]).flat();
  const ids=shuffled(Array.from({length:50},(_,i)=>start+i),seed({start,day:dayKey()}));
  const queue=[],used=new Set(),capacity=[3,3,3,3];
  if(!demo){
    for(const [id,k] of shuffled(missed,start+51)){
      if(used.has(id)||!capacity[k])continue;
      queue.push([id,k]);used.add(id);capacity[k]--;
    }
  }
  for(let k=0;k<4;k++){
    for(let j=0;j<(demo?1:capacity[k]);j++){
      const id=ids.find(i=>!used.has(i)&&missed.some(([w])=>i===w))??ids.find(i=>!used.has(i));
      used.add(id);queue.push([id,k]);
    }
  }
  return {queue:demo?queue:shuffled(queue,start+331),hits:0,misses:0,order:0};
}
export function strike(b,ok){
  const item=b.queue.shift();
  if(!item)throw Error('empty');
  if(ok){
    b.hits++;
    if(b.hits===12&&!b.queue.length)b.finished=dayKey();
  }else{
    remember(b,item);b.misses++;b.queue.push(item);
  }
  b.order++;
}
export function route(n,mode){
  return 'daily-ten.html?stage='+(n+1)+'&step='+mode;
}
export function stageLink(n,s){
  if(s?.retry.length)return route(n,'retry');
  if(s?.exam?.length&&!total(s)&&!complete(s))return route(n,'test');
  if(!s||s.seen<10&&!total(s)&&!complete(s))return route(n,'cards');
  if(complete(s))return route(n,'study');
  return route(n,next(s)+1);
}
export const bossLink=(i,demo=false)=>'daily-ten.html?area='+(i+1)+'&step='+(demo?'demo':'boss');
export function due(r){
  return reviewPlan(r).filter(item=>item.ready&&!item.isBoss).map(item=>item.index);

}

// Each optional run owns its queue. A wrong placement answer immediately
// moves into the stage's compulsory retry queue, including on page reload.
export function questionRun(s,kind){
  if(kind==='test'){
    if(total(s)||complete(s)||s.retry.length)throw Error('test locked');
    return s.exam??=order(s,1).map((id,j)=>[id,j%4]);
  }
  if(kind==='practice'&&complete(s)){
    return s.practice??=[0,1,2,3].flatMap(k=>order(s,k).map(id=>[id,k]));
  }
  throw Error('run locked');
}
export function gradeRun(s,kind,ok){
  const queue=questionRun(s,kind),pair=queue.shift();
  if(kind==='test'&&!ok){
    s.examScore=9-queue.length;
    queue.length=0;
    s.retry.push(pair);
    remember(s,pair);
  }else if(!ok)queue.push(pair);
  else if(!queue.length&&kind==='test'){
    s.passed=true;s.finished=dayKey();s.examScore=10;
  }
  if(!queue.length)delete s[kind==='test'?'exam':'practice'];
}
function remember(target,pair){
  const [id,k]=pair;
  target.errors??=[];
  if(!target.errors.some(([w,m])=>w===id&&k===m))target.errors.push(pair.slice());
}

// Delay recall until the third Japanese calendar day after clearing.
// Boss errors are kept separate from the ten-word stage histories.
export function reviewPlan(r,day=dayKey()){
  const plan=[];
  const add=(t,index,isBoss)=>{
    if(!(isBoss?cleared(t):complete(t))||!t.errors?.length||t.reviewed||!t.finished)return;
    const time=Date.parse(t.finished)+3*86400000;
    if(!Number.isFinite(time))return;
    const pending=isBoss?t.recall:r.reviews?.[index];
    plan.push({isBoss,index,when:new Date(time).toISOString().slice(0,10),ready:time<=Date.parse(day),
      label:isBoss?enemies[index][0]+'戦':'ステージ '+pad(index+1),
      href:isBoss?'daily-ten.html?area='+(index+1)+'&step=recap':route(index,'recall'),
      left:pending?.length??t.errors.length,total:t.errors.length});
  };
  Object.entries(r.stages).forEach(([i,s])=>add(s,Number(i),false));
  Object.entries(r.bosses).forEach(([i,b])=>add(b,Number(i),true));
  return plan.sort((a,b)=>a.when.localeCompare(b.when)||a.index-b.index);
}
export function getRecall(r,index,isBoss){
  if(!reviewPlan(r).some(item=>item.index===index&&item.isBoss===isBoss&&item.ready))throw Error('not due');
  if(isBoss){
    const b=r.bosses[index];
    return b.recall??=b.errors.slice();
  }
  r.reviews??={};
  return r.reviews[index]??=r.stages[index].errors.slice();
}
export function gradeRecall(target,queue,ok){
  if(!queue.length)throw Error('review empty');
  const pair=queue.shift();
  if(!ok)queue.push(pair);
  if(!queue.length)target.reviewed=true;
}
