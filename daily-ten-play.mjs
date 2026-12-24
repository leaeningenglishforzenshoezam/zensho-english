import {modes,bank,question,item} from './daily-ten.mjs';
import {grade,dayKey,road,save,position,empty,total,complete,canAnswer,order,answerStage,repair,challenge,range,pad,enemies,route,bossLink,stageLink,due,next,questionRun,gradeRun,reviewPlan,getRecall,gradeRecall,size} from './road-core.mjs';
const $=id=>document.getElementById(id), q=new URLSearchParams(location.search);
const r=road(),p=position(r),level=r.level,kind=q.get('step');
const n=q.has('stage')?Number(q.get('stage'))-1:p.n;
const area=q.has('area')?Number(q.get('area'))-1:Math.floor(n/5);
const s=r.stages[n]||empty(level,n);
const demo=kind==='demo',boss=demo||kind==='boss',test=kind==='test',cards=kind==='cards',retry=kind==='retry',recall=kind==='recall',study=kind==='study',practice=kind==='practice';
const recap=kind==='recap',reviewing=recall||recap;
const normal=/^[1-4]$/.test(kind);
let step=normal?Number(kind)-1:0,words,current,answered=false,clips=[],token=0;
let shownAt=0;
let battle,b,queue,initial,round=0,card=cards&&s.seen<10?s.seen:0;
const player=new Audio();
const back='roadmap.html';
const reviewBack='roadmap.html#reviews';
const again=()=>{location.replace(back);};
const name=()=>level+'級　ステージ '+pad(n+1);
function valid(){
  if(recap)return reviewPlan(r).some(item=>item.isBoss&&item.ready&&item.index===area);
  if(boss)return Number.isInteger(area)&&area>=0&&area<(level==='1'?10:11)&&(demo||p.type==='boss'&&p.area===area);
  if(!Number.isInteger(n)||n<0||n>p.n&&!complete(s))return false;
  if(recall)return due(r).includes(n);
  if(study||practice)return complete(s);
  if(cards)return true;
  if(complete(s))return false;
  if(s.retry.length)return retry;
  return normal&&canAnswer(s,step)||test&&total(s)===0;
}
function persist(){
  try{if(!boss&&!recap)r.stages[n]=s;save(r);return true;}
  catch{message('進み具合が変わったか保存できませんでした。マップに戻って開き直してください。');return false;}
}
const stop=()=>{
  token++;player.pause();$('sound').removeAttribute('data-playing');window.GoimonVoice.stop();
};
function speak(){
  stop();
  const request=token;
  $('error').hidden=true;
  const playing=()=>{if(request===token)$('sound').dataset.playing='true';};
  const ended=()=>{if(request===token)$('sound').removeAttribute('data-playing');};
  player.onplaying=playing;
  player.onended=ended;
  const unavailable=()=>{
    if(token!==request)return;
    $('error').textContent='音声を再生できません。端末の音量と設定を確認するか、ホームから別の形式を選んでください。';
    $('error').hidden=false;
  };
  const local=()=>{
    if(request!==token)return;
    const data=clips[current.w.id];
    if(!data)return unavailable();
    player.src='data:audio/mpeg;base64,'+data;
    player.playbackRate=window.GoimonVoice.rate;
    player.play().catch(unavailable);
  };
  window.GoimonVoice.play(current.w.en,{start:playing,end:ended,fail:local});
}
const stress=new Map();
function showStress(){
  const hint=$('stressHint'),en=current.w.en,entry=stress.get(en);
  hint.replaceChildren();
  if(entry){
    const text=document.createElement('span');text.lang='en';
    entry.sylRaw.replaceAll('ˈ','').split('-').forEach((syllable,i)=>{
      if(i)text.append('·');
      const part=document.createElement(i+1===entry.stress?'strong':'span');
      part.textContent=syllable;text.append(part);
    });
    hint.append(text);
  }
  window.GoimonVoice.example(hint,en);
  hint.hidden=!hint.childElementCount;
}
function message(text){
  $('exercise').hidden=$('summary').hidden=true;
  $('notice').hidden=false;$('notice').textContent=text;
}

function meter(){
  $('course').textContent=retry?'解き直し':test?'飛び級テスト':boss?(demo?'体験戦・記録なし':'ボス戦')+'　'+range(area*5,5):name();
  if(boss){battle.paint();return;}
  if(reviewing)$('course').textContent=recap?'復習　'+enemies[area][0]:'復習　ステージ '+pad(n+1);
  if(practice)$('course').textContent='自主練習　ステージ '+pad(n+1);
  const results=normal?s.rows[step]:[],done=normal?results.length:cards?Math.min(10,card+Number(!$('advance').hidden)):study?10:initial-queue.length;
  const length=normal||cards||study?10:initial;
  $('score').textContent=done+' / '+length+(cards||study?' 語':normal?' 問　正解 '+results.filter(Boolean).length:' 問');
  if(test&&s.retry.length)$('score').textContent=s.examScore+' / 10 問正解';
  if(retry||reviewing)$('score').textContent=queue.length?'残り '+queue.length+' 問':'全問正解';
  document.querySelector('.meter').replaceChildren(...Array.from({length},(_,i)=>{
    const el=document.createElement('span');
    el.className=test&&s.retry.length?(i<s.examScore?'yes':i===s.examScore?'no':''):i<done?results[i]===false?'no':'yes':i===done?'now':'';
    return el;
  }));
}
function finished(){return normal?s.rows[step].length===10:!queue.length;}
function answer(value){
  if(answered)return;
  if(grade()!==level||road().rev!==r.rev)return again();
  const ok=value===current.answer;
  answered=true;stop();
  if(normal)answerStage(s,step,ok);
  if(retry)repair(s,ok);
  const nextTurn=boss?battle.answer(ok,step===2?undefined:performance.now()-shownAt):null;
  if(test||practice)gradeRun(s,kind,ok);
  if(reviewing)gradeRecall(recap?r.bosses[area]:s,queue,ok);
  round++;
  if(!demo&&!persist())return;
  if(!demo){
    try{
      window.ZenshoLearningLog.addResult(modes[step].key,ok,{level,dayKey:dayKey()});
      if(ok&&!test&&!boss&&!practice&&!(retry&&total(s)===0))window.GoimonUI?.[modes[step].growth]?.();
    }catch(e){console.warn(e);}
  }
  for(const button of $('options').children){
    button.disabled=true;
    if(button.value===current.answer)button.className='right';
    else if(button.value===value)button.className='wrong';
  }
  $('skip').hidden=true;$('advance').hidden=false;
  $('advance').textContent=finished()?'結果を見る':retry&&!ok&&queue.length===1?'もう一度解く':'次の問題';
  $('feedback').hidden=false;
  $('feedback').classList.toggle('miss',!ok);
  $('mark').textContent=ok?'正解！':(value===null?'答えは':'不正解。正解は')+'「'+current.answer+'」';
  $('pair').textContent=current.w.en+'　'+current.w.ja;
  $('explanation').textContent=current.note||'';
  $('sound').hidden=false;$('sound').className='';$('sound').textContent='発音を聞く';
  if(step===2)$('prompt').textContent=current.w.en;
  showStress();

  if((retry||reviewing)&&ok)$('mark').textContent='正解！　この問題はクリア';
  if(boss&&!finished())$('advance').textContent=nextTurn;
  meter();$('advance').focus({preventScroll:true});
  $('mark').scrollIntoView({block:'nearest'});
}
function flip(){
  if(card>=10)return summary();
  current={w:words[s.start+card]};showStress();
  $('exercise').hidden=false;$('skip').hidden=true;$('advance').hidden=true;
  $('title').textContent='単語カード　'+(card+1)+' / 10';
  $('prompt').textContent=current.w.en;
  const button=document.createElement('button');
  button.textContent='意味を見る';
  button.onclick=()=>{
    button.textContent=current.w.ja;button.disabled=true;
    $('advance').hidden=false;$('advance').textContent=card===9?'練習に進む':'次の単語';
    if(s.seen<card+1){s.seen=card+1;persist();}meter();
  };
  $('options').replaceChildren(button);
}
function render(){
  stop();battle?.reset();
  $('stressHint').replaceChildren();$('stressHint').hidden=$('error').hidden=true;
  if(cards){flip();meter();return;}
  meter();
  if(study)return summary();
  if(finished())return summary();
  if(boss&&battle.controls())return;
  if(normal)current=question(s,step,words,s.rows[step].length);
  else{
    const [id,k]=queue[0];step=k;
    current=item(words[id],k,words,Number((boss?b.day:test||practice?s.day:dayKey()).replaceAll('-',''))+(boss?b.order:test||practice?initial-queue.length:round)*917+357);
  }
  answered=false;shownAt=performance.now();
  $('exercise').hidden=false;
  $('title').textContent=modes[step].label;
  $('feedback').hidden=$('advance').hidden=$('error').hidden=true;
  $('skip').hidden=false;
  $('sound').hidden=step===1||step===3;
  $('sound').textContent=step===2?'音声を聞く':'発音を聞く';
  $('sound').className=step===2?'listen':'';
  $('prompt').textContent=current.prompt||'聞こえた単語の意味は？';
  $('prompt').className=step===3?'sentence':'';
  $('options').replaceChildren(...current.choices.map((choice,i)=>{
    const b=document.createElement('button'), num=document.createElement('span');
    num.textContent=String(i+1);b.value=choice;b.append(num,choice);
    b.onclick=()=>answer(choice);return b;
  }));
  $('prompt').focus({preventScroll:true});
  window.scrollTo(0,0);
}

function summary(){
  $('exercise').hidden=true;$('summary').hidden=false;
  $('feedback').hidden=true;
  window.scrollTo(0,0);
  document.querySelector('.pause').hidden=true;
  $('results').previousElementSibling.hidden=true;
  const title=$('title'),msg=$('message'),link=$('next');
  link.textContent='マップに戻る';link.href=back;
  if(boss){
    title.textContent=enemies[area][0]+'を撃破！';
    if(demo){
      msg.textContent='体験戦クリア！　通常の進み具合には影響しません。';
      extra('もう一度試す',bossLink(area,true));
    }else{
      const pos=position(r),end=pos.type==='end';
      title.textContent=end?level+'級　全エリア制覇！':enemies[area][0]+'を撃破！';
      msg.textContent=(end?size(level)*10+'語、'+size(level)/5+'体のボスをクリア！':
        'エリア '+pad(area+1)+' を突破！　次は「'+enemies[pos.area][2]+'」です。')+
        (b.errors?.length?' 間違えた'+b.errors.length+'問は3日後に復習できます。':'');
      link.textContent=end?'達成記録を見る':'次のエリアへ';
      if(b.errors?.length)extra('復習の予定を見る',reviewBack);
    }
    return;
  }
  if(test&&!s.passed){
    title.textContent='飛び級テストはここまで';
    msg.textContent='間違えた1問を解き直そう。飛び級には改めて10問全問正解が必要です。';
    link.href=route(n,'retry');link.textContent='1問を解き直す';return;
  }
  if(practice||reviewing){
    title.textContent=practice?'4形式の復習完了！':'解き直した問題をもう一度クリア！';
    msg.textContent=initial+'問すべてに正解しました。';
    const pending=reviewPlan(r).find(t=>t.ready);
    if(reviewing&&pending){
      link.textContent='次の復習へ　'+pending.label;
      link.href=pending.href;extra('マップに戻る',back);
    }
    return;
  }
  if(complete(s)){
    title.textContent=study?'10語を見直す':test?'飛び級成功！':'ステージ '+pad(n+1)+' クリア！';
    const pos=position(r);
    msg.textContent=study?range(n):'10語の練習が終わりました。';
    if(!study){
      if(s.errors.length)msg.textContent+=' 苦手な'+s.errors.length+'問は3日後に復習できます。';
      if(pos.type==='boss'){link.textContent='エリアボスに挑む';link.href=bossLink(pos.area);}
      if(pos.type==='stage'){link.textContent='ステージ '+pad(pos.n+1)+' へ進む';link.href=stageLink(pos.n,r.stages[pos.n]);}
      extra('マップに戻る',back);
    }else extra(s.practice?.length?'自主練習の続き（残り'+s.practice.length+'問）':'4形式で復習する',route(n,'practice'));
  }else{
    const k=next(s);
    if(s.retry.length){
      title.textContent='解き直しが'+s.retry.length+'問あります';
      msg.textContent='間違えた問題と「わからない」を選んだ問題だけを解き直します。すべて正解すると次に進めます。';
      link.href=route(n,'retry');link.textContent=s.retry.length+'問を解き直す';
    }else{
      title.textContent=cards?'10語を確認しました':retry?'解き直し完了！':modes[step].label+'　全問正解！';
      msg.textContent=retry?'すべて正解しました。次の練習に進めます。':'ここまでの進み具合を保存しました。';
      link.href=route(n,k+1);
      link.textContent=modes[k].label+(s.rows[k].length?'を続ける':'を始める');
    }
    const pause=$('summary').querySelector('.pause');pause.hidden=false;pause.href=back;pause.textContent='マップに戻る';
    if(cards&&s.exam?.length){
      link.href=route(n,'test');link.textContent='飛び級テストに戻る';
    }
    if(retry&&!total(s)&&!s.retry.length){
      link.textContent='飛び級テストに再挑戦';link.href=route(n,'test');
      extra('通常の練習に進む',stageLink(n,s));
    }
  }
  if(!cards){
    $('results').previousElementSibling.hidden=false;
    $('results').previousElementSibling.textContent='ステージの10語';
    for(const w of words.slice(s.start,s.start+10)){
      const row=document.createElement('div'),pair=document.createElement('div'),en=document.createElement('strong'),ja=document.createElement('small'),score=document.createElement('b');
      row.className='result';en.textContent=w.en;ja.textContent=w.ja;pair.append(en,ja);
      const misses=s.retry.filter(([id])=>id===w.id).map(([,k])=>modes[k].short);
      const fixed=s.errors.some(([id])=>id===w.id);
      const answers=modes.map((_,k)=>s.rows[k][order(s,k).indexOf(w.id)]).filter(v=>typeof v==='boolean');
      score.textContent=s.passed?'飛び級':misses.length?'解き直し　'+misses.join('・'):fixed?'解き直し済み':answers.length?answers.filter(Boolean).length+' / '+answers.length+' 正解':'未解答';
      if(misses.length&&!complete(s))score.className='miss';
      row.append(pair,score);$('results').append(row);
    }
  }
  window.scrollTo(0,0);
}
function extra(label,url){
  const a=document.createElement('a');a.href=url;a.textContent=label;a.className='pause';$('next').after(a);
}
$('skip').onclick=()=>answer(null);
$('advance').onclick=()=>{if(cards)card++;render();};
$('sound').onclick=speak;
$('voiceOpen').addEventListener('click',stop);
window.addEventListener('pagehide',stop);
function check(){if(grade()!==level||road().rev!==r.rev)again();}
window.addEventListener('pageshow',check);window.addEventListener('storage',check);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else check();});
async function init(){
  if(!valid()){
    if(n===p.n&&p.type==='stage'&&s.retry.length)return location.replace(route(n,'retry'));
    return again();
  }
  if(boss){
    b=demo?challenge(r,area,true):r.bosses[area]||challenge(r,area);
    b.day??=dayKey();
    queue=b.queue;
    const {mount}=await import('./road-battle-ui.mjs');
    battle=await mount(r,b,area,demo,render);
  }else if(cards){document.body.className='cards';}
  else if(test||practice)queue=questionRun(s,kind);
  else if(retry)queue=s.retry;
  else if(reviewing)queue=getRecall(r,recap?area:n,recap);
  initial=test?10:practice?40:reviewing?(recap?r.bosses[area]:s).errors.length:queue?.length||0;
  const blocks=boss||recap?Array.from({length:5},(_,i)=>area*50+i*10):[s.start];
  await Promise.all([import('./accent_'+level+'kyu.js').catch(()=>{}),import('./words_'+level+'kyu.js'),level==='1'?import('./sentence_fixed_1kyu_b.js'):import('./sentence_fixed_2kyu.js'),
    ...blocks.map(async start=>{
      try{const data=await (await fetch('audio/daily-ten/'+level+'-'+start+'.json')).json();
        data.forEach((clip,i)=>{clips[start+i]=clip;});
      }catch{}
    })]);
  for(const entry of window['ACCENT_'+level+'KYU']||[])stress.set(entry.en,entry);
  words=bank(level);render();
  if(test)$('course').textContent='飛び級テスト';
}
init().catch(e=>{console.error(e);message('読み込めませんでした。マップから開き直してください。');});
