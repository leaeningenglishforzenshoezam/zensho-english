import {road,grade,position,size,complete,total,enemies,bossImage,mapBoss,cleared,stageLink,route,bossLink,range,pad,reviewPlan,next,modeOption,required} from './road-core.mjs';
import {modes} from './daily-ten.mjs';
const $=id=>document.getElementById(id);
const r=road(),p=position(r),max=size(r.level);
const current=p.n,final=p.type==='end',count=max/5;
const spots=[[48,10],[28.25,27.75],[68.25,43.1],[29.75,60.5],[65,76]];
const avatar=window.GoimonUI?.ensureCurrent()?.imageKey||'images/goimon/goimon_egg.png';
const plan=reviewPlan(r),ready=plan.filter(v=>v.ready);
const initial=Number(new URLSearchParams(location.search).get('area'))-1;
let area=Number.isInteger(initial)&&initial>=0&&initial<count?initial:p.area;
const areaUrl=i=>i===p.area?'roadmap.html':'roadmap.html?area='+(i+1);
function details(content,label){
  $('content').innerHTML=content;
  $('details').setAttribute('aria-label',label);
  $('details').showModal();
  $('details').scrollTop=0;
}
const primary=(url,text)=>'<a class="primary" href="'+url+'">'+text+'</a>';
const alt=(url,text)=>'<a class="alt" href="'+url+'">'+text+'</a>';
const stageCount=i=>Array.from({length:5},(_,k)=>complete(r.stages[i*5+k])).filter(Boolean).length;
function areaMenu(){
  const choices=enemies.slice(0,count).map((e,i)=>{
    const done=cleared(r.bosses[i]);
    const state=done?'✓ 撃破':p.area===i?p.type==='boss'?'ボス戦':'現在地':'未開放';
    return '<a class="entry '+(p.area===i?'selected':'')+'" href="'+areaUrl(i)+'"><em>'+pad(i+1)+'</em><span>'+e[2]+'<small>'+range(i*5,5)+'　'+stageCount(i)+' / 5</small></span><b>'+state+'</b></a>';
  }).join('');
  details('<small>'+r.level+'級　全'+count+'エリア</small><h2>エリア一覧</h2><div class="entries">'+choices+'</div>','エリア一覧');
}
function reviews(){
  const section=(title,list)=>!list.length?'':'<h3>'+title+'</h3>'+list.map(t=>{
    const text='<span>'+t.label+'<small>'+(t.isBoss?'ボス戦':range(t.index))+'</small></span><b>'+(t.ready?'残り'+t.left+'問　›':Number(t.when.slice(5,7))+'月'+Number(t.when.slice(8))+'日')+'</b>';
    return t.ready?'<a class="entry" href="'+t.href+'">'+text+'</a>':'<div class="entry">'+text+'</div>';
  }).join('');
  const runs=Object.entries(r.stages).filter(([,s])=>s.practice?.length&&complete(s));
  const practice=runs.length?'<h3>自主練習の続き</h3>'+runs.map(([n,s])=>'<a class="entry" href="'+route(Number(n),'practice')+'">ステージ '+pad(Number(n)+1)+'<b>残り'+s.practice.length+'問　›</b></a>').join(''):'';
  details('<small>'+r.level+'級</small><h2>復習ノート</h2><p>ステージやボス戦で間違えた問題が、クリアの3日後にもう一度出てきます。</p>'+
    section('今できる復習',ready)+practice+section('これからの予定',plan.filter(t=>!t.ready))+
    (!plan.length&&!runs.length?'<p>今のところ予定はありません。クリア済みのステージはいつでも復習できます。</p>':''),'復習ノート');
}
function stageAction(n,s){
  if(complete(s))return '10語を見直す';
  if(s?.retry.length)return '残り'+s.retry.length+'問を解き直す';
  if(s?.exam?.length)return '飛び級テストを続ける';
  if(!s||(!total(s)&&s.seen<10))return s?.seen?'カードの続きから':'単語カードを開く';
  const k=next(s);
  return modes[k].short+'　'+(s.rows[k].length?'残り'+(10-s.rows[k].length)+'問を解く':'10問を始める');
}
function stage(n){
  const s=r.stages[n],done=complete(s),locked=n>current&&!done,started=s&&total(s);
  const heading='<small>ステージ '+pad(n+1)+'</small><h2>'+range(n)+'</h2>';
  if(locked)return heading+'<p>ここはまだ開いていません。現在地から順番に進もう。</p>'+primary('roadmap.html','現在地に戻る');
  if(done)return heading+'<p>'+(s.passed?'飛び級テスト合格':'4形式クリア')+'　'+(s.errors.length?'解き直し済み '+s.errors.length+'問':'全問正解')+'</p>'+
    primary(stageLink(n,s),'10語を見直す')+alt(route(n,'practice'),s.practice?.length?'自主練習を続ける（残り'+s.practice.length+'問）':'4形式で復習する（40問）');
  const retry=s?.retry.length,exam=s?.exam?.length;
  const desc=retry?'間違えた問題だけがもう一度出ます。すべて正解すると次に進めます。':
    exam?'飛び級テストは残り'+exam+'問。通常練習に解答するとテストの途中経過はリセットされます。':
    !started?'同じ10語を4形式で練習しよう。間違えた問題は10問ごとに解き直します。':
    required(s)>=0?'この形式の残りを解いてから、間違えた問題を解き直そう。':
    '4形式のうち'+s.rows.filter(row=>row.length===10).length+'つをクリア。続きから始めよう。';
  const rows='<div class="rows">'+modes.map((m,k)=>{
    const {url,status}=modeOption(n,s,k);
    const left=s?.retry.filter(([,mode])=>mode===k).length;
    const state=left?'残り'+left+'問':status;
    return '<a '+(url?'href="'+url+'"':'aria-disabled="true"')+(left?' class="redo"':started&&k===next(s)&&!exam?' aria-current="step"':'')+'>'+m.short+'<b>'+state+'</b></a>';
  }).join('')+'</div>';
  return heading+'<p>'+desc+'</p>'+rows+primary(stageLink(n,s),stageAction(n,s))+
    (!started&&!retry&&!exam?alt(route(n,'test'),'飛び級テスト（10問全問正解で通過）'):'')+
    (started||exam||retry?alt(route(n,'cards'),'単語カードを見直す'):'');
}
function bossAction(i){
  const b=r.bosses[i];
  if(b?.fight?.winner==='enemy')return '同じ問題で再挑戦する';
  if(b?.fight?.winner==='player')return '最終確認へ（残り'+b.queue.length+'問）';
  return b?'戦いを続ける（残り'+b.queue.length+'問）':'バトルの準備へ';
}
function boss(i){
  const active=i===p.area&&p.type==='boss',{name,won}=mapBoss(i,r.bosses[i]);
  return '<small>ボス戦　'+range(i*5,5)+'</small><h2>'+name+'</h2><p>50語から苦手な語を優先して、4形式を各3問。ボスを倒し、解き直しを含めて12問すべてに正解すると突破です。</p>'+
    (active?primary(bossLink(i),bossAction(i))+'<p>所持SKILLは4つまで。ボスのターンは正解で被ダメージを軽減できます。</p>':
      won?'<p>✓ 撃破済み　正解 12 / 12</p>':'<p>このエリアの5ステージを終えると、ボス戦が開きます。</p>')+
      alt(bossLink(i,true),'体験バトル（4問・記録なし）');
}
function draw(){
  const i=area,enemy=enemies[i],here=i===p.area,{name,won}=mapBoss(i,r.bosses[i]),active=here&&p.type==='boss';
  $('unit').textContent='エリア '+pad(i+1)+'　'+range(i*5,5);
  $('town').textContent=enemy[2];
  document.querySelector('.board').dataset.area=i;
  $('nodes').replaceChildren(...spots.map(([x,y],j)=>{
    const n=i*5+j,s=r.stages[n],done=complete(s),currentNode=n===p.n&&p.type==='stage';
    const b=document.createElement('button');
    b.className='node '+(j%2?'west ':'east ')+(currentNode?'current':done?'done':'');
    b.style.left=x+'%';b.style.top=y+'%';
    const status=currentNode?'現在地':done?s.passed?'飛び級':'クリア':'未開放';
    b.setAttribute('aria-label','ステージ'+(n+1)+'　'+range(n)+'　'+status);
    b.innerHTML=(currentNode?pad(n+1):done?'✓':'<span class="lock"></span>')+
      '<span class="tag"><em>'+(currentNode?(s?.retry.length?'解き直し':'現在地'):done?'✓ '+pad(n+1):'STAGE '+pad(n+1))+'</em><small>'+range(n)+'</small></span>';
    if(currentNode){
      const im=new Image();im.alt='相棒';im.className='friend';im.src=avatar;
      im.onerror=()=>{im.onerror=null;im.src='images/goimon/goimon_egg.png';};b.append(im);
    }
    b.onclick=()=>details(stage(n),'ステージ '+pad(n+1));
    return b;
  }));
  document.body.classList.toggle('boss-cleared',won);
  $('beast').src=$('monster').src=bossImage(i);
  $('enemy').textContent=$('bossName').textContent=name;
  $('speech').textContent=enemy[3];$('test').href=bossLink(i,true);
  $('gateState').textContent=won?'✓ 撃破済み':active?bossAction(i):'あと'+(5-stageCount(i))+'ステージ';
  $('gate').classList.toggle('active',active);
  $('gate').onclick=()=>details(boss(i),won?name:'エリアボス');
  const records='<small>全エリア制覇</small><h2>'+max*10+'語の旅をクリア！</h2><p>'+max+'ステージ、ボス'+count+'体を突破しました。復習したいステージを選んでみよう。</p>';
  $('focus').innerHTML=!here?'<small>エリア '+pad(i+1)+'</small><h2>'+enemy[2]+'</h2><p>'+(won?'このエリアはクリア済みです。好きなステージを選んで復習しよう。':'前のエリアのボスを倒すと開きます。')+'</p>'+primary('roadmap.html',final?'最終エリアへ':'現在地に戻る'):
    active?boss(i):final?records:stage(p.n);
  $('preview').hidden=active;
  $('hint').hidden=active;
  $('hint').textContent='体験バトルは学習記録に残りません。';
  const quick=$('quick'),s=r.stages[current];
  quick.innerHTML=!here?primary('roadmap.html',final?'最終エリアへ':'現在地に戻る'):final?records:active?primary(bossLink(i),bossAction(i)):primary(stageLink(current,s),stageAction(current,s))+'<button type="button">詳細</button>';
  if(quick.querySelector('button'))quick.querySelector('button').onclick=()=>details(stage(current),'ステージ '+pad(current+1));
}
const done=Object.values(r.stages).filter(complete).length;
const wins=Object.values(r.bosses).filter(cleared).length;
$('progress').textContent=done+' / '+max+' ステージ　ボス '+wins+' / '+count;
$('total').max=max+count;$('total').value=done+wins;
$('total').setAttribute('aria-label','ステージとボスの進捗');
$('areas').onclick=areaMenu;
for(const b of document.querySelectorAll('[data-grade]')){
  b.setAttribute('aria-pressed',String(r.level===b.dataset.grade));
  b.onclick=()=>{if(b.dataset.grade!==r.level){GOIMONStorage.setItem('zensho_level_v1',b.dataset.grade);location.replace('roadmap.html');}};
}
$('reviews').onclick=$('review').onclick=reviews;
if(ready.length){
  $('pending').textContent=ready.length;
  $('review').hidden=false;$('review').textContent='復習ノート　今日できる復習 '+ready.length+'件';
}
$('details').onclick=e=>{if(e.target===$('details'))$('details').close();};
function refresh(){
  if(grade()!==r.level||r.rev!==road().rev||JSON.stringify(plan)!==JSON.stringify(reviewPlan(r)))location.reload();
}
window.addEventListener('pageshow',refresh);
window.addEventListener('storage',refresh);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});
draw();
if(location.hash==='#reviews'){history.replaceState(null,'',location.pathname+location.search);reviews();}
