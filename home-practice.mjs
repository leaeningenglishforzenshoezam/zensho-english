import {homeView} from './home-route.mjs';
import {pad,position,size,modeOption} from './road-core.mjs';
import {todayPractice,modes} from './daily-ten.mjs';
const panel=document.getElementById('todayPractice');
const start=document.getElementById('practiceStart');
let displayed;
function render(){
  if(!panel?.isConnected)return;
  displayed=todayPractice();
  const {s,i,complete,n,boss,r}=displayed;
  const link=document.getElementById('homeRoute');
  panel.hidden=false;
  panel.classList.toggle('is-complete',complete);
  const view=link?homeView(displayed):displayed;
  document.getElementById('practiceTitle').textContent=view.label;
  start.textContent=view.action;
  if(link){
    link.hidden=complete;
    document.getElementById('practiceHeading').textContent=view.heading;
    document.getElementById('practiceSymbol').setAttribute('href','#daily-'+view.icon);
    return;
  }
  // The mission page still offers all four formats.
  if(panel.querySelector('.ten-kind'))panel.querySelector('.ten-kind').innerHTML='<a class="roadlink" href="roadmap.html">単語ロードマップ<span>'+(complete?'全エリア突破':boss?'ボス戦':'ステージ '+pad(n+1)+' / '+size(s.level))+'</span></a>';
  document.getElementById('practiceHeading').textContent=(boss?'50語の総復習':complete?'全ステージ完了':'今日の10問');
  document.getElementById('practiceProgress').textContent=(boss?'エリア '+pad(position(r).area+1):complete?'4 / 4 完了':s.level+'級　No. '+(s.start+1)+'〜'+(s.start+10));
  const tabs=panel.querySelector('.ten-steps');
  tabs.hidden=boss||complete;
  tabs.replaceChildren(...modes.map((mode,k)=>{
    const a=document.createElement('a'), {url,status}=modeOption(n,s,k);
    if(url)a.href=url;
    else a.setAttribute('aria-disabled','true');
    a.textContent=mode.short;
    const small=document.createElement('span');
    small.textContent=status;
    a.append(small);
    if(k===i)a.setAttribute('aria-current','step');
    if(status==='✓ 完了')a.className='finished';
    return a;
  }));
  document.getElementById('practiceReason').textContent=view.reason;
}
if(panel && new URLSearchParams(location.search).get('manage')!=='1'){
  start.addEventListener('click',()=>{
    const prev=displayed; render();
    if(prev.url===displayed.url && prev.level===displayed.level)location.href=displayed.url;
  });
  for(const event of ['pageshow','storage','goimon-storage-ready','goimon-auth-changed','goimon-level-changed'])window.addEventListener(event,render);
  document.getElementById('missionLevel')?.addEventListener('change',()=>queueMicrotask(render));
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)render();});
  render();
}
