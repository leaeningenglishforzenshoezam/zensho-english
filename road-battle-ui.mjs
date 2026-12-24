import {modes} from './daily-ten.mjs';
import {enemies,bossImage,road,grade,save} from './road-core.mjs';
import {build,eligible,openBattle,choose,resolve,commands,patterns,threat,side,prepareEnemy,resume,victory} from './road-combat.mjs';
const $=id=>document.getElementById(id);
function el(tag,text,cls){
  const a=document.createElement(tag);a.textContent=text;if(cls)a.className=cls;return a;
}
function btn(text,style,fn){
  const a=el('button',text,style);a.type='button';a.onclick=fn;return a;
}
export async function mount(r,b,area,demo,render){
  await import('./battle-prototype/catalog.js');
  await Promise.all([import('./battle-prototype/core.js'),import('./goimon-items/store.js')]);
  const C=window.GoimonBattleCatalog,E=window.GoimonBattlePrototype;
  const pet=GoimonUI.ensureCurrent(),read=()=>GoimonItemStore.readState(GOIMONStorage,r.level);
  resume(b);
  const name=GoimonUI.getGoimonPrimaryName(pet)||'相棒';
  const title=enemies[area][0],max=demo?4:12;
  const arena=$('arena'),foe=$('foe');
  function identify(visible){
    arena.classList.toggle('identified',!!visible);
    $('bossTitle').textContent=visible?title:'？？？';
    document.title=(visible?title+'との':'')+'ボス戦｜ゴイモン';
  }
  document.body.className='boss';
  identify(b.fight && b.fight.winner!=='enemy');
  foe.src=bossImage(area);
  arena.hidden=false;
  $('friend').onerror=()=>{$('friend').onerror=null;$('friend').src='images/goimon/goimon_egg.png';};
  const update=()=>{
    if(r.level!==grade()||road().rev!==r.rev){location.replace('roadmap.html');return false;}
    if(!demo){
      r.bosses[area]=b;
      try{save(r);}catch{
        $('controls').hidden=true;
        $('notice').hidden=false;$('notice').textContent='戦闘を保存できませんでした。マップから開き直してください。';return false;
      }
    }
    return true;
  };
  function bar(id,actor){
    $(id+'Hp').textContent='HP '+actor.hp+' / '+actor.maxHp;
    $(id+'Fill').style.width=(100*actor.hp/actor.maxHp)+'%';
  }
  function paint(){
    const f=b.fight||preview;
    if(!f)return;
    $('partnerTitle').textContent=f.petName||name;
    const im=f.petImage||pet.imageKey||'images/goimon/goimon_egg.png';
    if($('friend').getAttribute('src')!==im)$('friend').src=im;
    bar('ally',f.player);bar('enemy',f.enemy);
    $('score').textContent='正解 '+b.hits+' / '+max+' 問';
    $('foe').classList.toggle('down',f.enemy.hp===0);
    $('friend').classList.toggle('down',f.player.hp===0);
    if(!f.winner&&!$('battleResult').hidden)return;
    $('turn').textContent=f.winner==='enemy'?'敗北':f.winner==='player'?(victory(b)?'勝利':'最終確認'):b.fight?'TURN '+f.turn:'VS';
    const intent=threat(f),enemyTurn=side(b)==='enemy';
    $('arena').dataset.side=side(b);
    $('intent').classList.toggle('heavy',enemyTurn&&intent.heavy);
    $('intent').textContent=f.winner==='enemy'?'同じ問題で再挑戦できます。':f.winner==='player'?
      (victory(b)?'ボス撃破・全問正解！':'ボス撃破！　残り'+b.queue.length+'問に正解しよう。'):
      !b.fight?patterns[area][3]:
      enemyTurn?'ボスのターン　'+intent.name:
      (f.extraAttackPending?'追加攻撃！':'相棒のターン')+(area===4?'　弱点 '+modes[(f.turn-1)%4].short:'');
  }
  const panel=$('controls');
  const key='road_skills_v1_'+r.level+'_'+pet.id;
  let preview,selection=[],available=[],inventory,inventoryError=false;
  function inventoryNow(){
    try{return read();}catch{inventoryError=true;return {owned:{skills:{}},loadouts:{}};}
  }
  // Finish the entrance before rendering any question, including a boss first turn.
  // Resuming an existing fight goes straight to controls without another entrance.
  async function enter(){
    panel.hidden=true;
    $('title').textContent='';
    paint();
    arena.dataset.side='entrance';
    $('intent').classList.remove('heavy');
    $('intent').textContent='ボスが姿を現す…';
    $('turn').textContent='VS';
    window.scrollTo(0,0);
    if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches){
      const wait=ms=>new Promise(done=>setTimeout(done,ms));
      if(!foe.complete && foe.decode)await Promise.race([foe.decode().catch(()=>{}),wait(700)]);
      arena.classList.add('revealing');
      await wait(340);
      identify(true);
      $('intent').textContent=title+'が現れた！';
      await wait(1080);
      arena.classList.remove('revealing');
    }else identify(true);
    render();
  }
  function setup(){
    identify(false);
    inventory=inventoryNow();
    available=eligible(C,inventory);
    let preferred;
    try{preferred=JSON.parse(sessionStorage.getItem(key));}catch{}
    const saved=b.fight?.player.skills.map(x=>x.id)??preferred??inventory.loadouts[pet.id]?.skillIds??[];
    selection=available.filter(s=>saved.includes(s.id)).slice(0,4).map(s=>s.id);
    if(!selection.length&&!preferred)selection=available.slice(0,4).map(s=>s.id);
    preview=build(E,C,pet,inventory,[],area,demo);
    const lost=b.fight?.winner==='enemy';
    $('title').textContent=lost?'もう一度挑戦しよう':'相棒のSKILLを選ぶ';
    panel.replaceChildren();
    const heading=el('div','','pick-count');
    const note=el('p',lost?'HPと使用回数を戻して、同じ問題で再挑戦します。':
      demo?'4形式を1問ずつ体験。学習記録には残りません。':'4形式を3問ずつ出題。ボスを倒し、解き直しも含めて12問すべてに正解するとクリア！');
    panel.append(note,el('p','すばやさで先攻が決まります。相棒の番は攻撃、ボスの番は正解でダメージ軽減。','help'));
    const list=el('div','','picks');
    const start=btn(lost?'再挑戦する':'バトル開始','primary',()=>{
      try{
        const now=inventoryNow();
        const f=build(E,C,pet,now,selection,area,demo);
        f.petName=name;f.petImage=pet.imageKey;
        openBattle(b,f);
        if(!update())return;
        try{if(available.length)sessionStorage.setItem(key,JSON.stringify(selection));}catch{}
        start.disabled=true;
        enter().catch(e=>{console.error(e);arena.classList.remove('revealing');identify(true);render();});
      }catch(e){$('notice').hidden=false;$('notice').textContent=e.message;}
    });
    if(available.length){
      const sync=()=>{
        heading.textContent='装着中　'+selection.length+' / 4';
        for(const button of list.children){
          const on=selection.includes(button.value);
          button.setAttribute('aria-pressed',String(on));button.disabled=!on&&selection.length>=4;
        }
      };
      for(const skill of available){
        const option=btn('','pick',()=>{
          if(selection.includes(skill.id))selection=selection.filter(id=>id!==skill.id);
          else if(selection.length<4)selection.push(skill.id);
          sync();
        });
        option.value=skill.id;
        option.append(el('b',skill.rarity+'　'+skill.name),el('span',skill.description));
        list.append(option);
      }
      sync();panel.append(heading,list);
    }else{
      panel.append(el('p',inventoryError?'所持品を読み込めません。通常攻撃で挑戦できます。':
        'ガチャで入手したSKILLはまだありません。通常攻撃だけでも戦えます。','empty'));
    }
    const draw=el('a','星のガチャを開く','shoplink');
    draw.href='gacha.html?battle='+encodeURIComponent(location.search);
    panel.append(start,draw);
    panel.hidden=false;
    paint();
  }
  function controls(){
    paint();
    panel.hidden=true;$('exercise').hidden=true;$('feedback').hidden=true;
    if(!b.fight||b.fight.winner==='enemy'){setup();return true;}
    if(b.fight.winner==='player')return false;
    if(side(b)==='enemy'){
      if(prepareEnemy(b)&&!update())return true;
      $('picked').hidden=false;
      $('picked').textContent='正解してダメージを軽減しよう';
      return false;
    }
    const list=commands(b);
    if(b.move){
      $('picked').hidden=false;
      $('picked').textContent=list.find(c=>c.id===b.move).name+' を選択中';
      return false;
    }
    $('picked').hidden=true;panel.hidden=false;panel.replaceChildren();
    $('title').textContent=b.fight.extraAttackPending?'追加攻撃のチャンス！':'攻撃を選ぼう';
    if(b.report)panel.append(el('p',b.report,'last'));
    const grid=el('div','','commands');
    for(const c of list){
      const button=btn('',c.skill?'skill':c.id,()=>{
        choose(b,c.id);if(update())render();
      });
      button.disabled=c.skill?.left===0;
      button.append(el('b',c.name),...(c.skill?[el('span',c.skill.rarity+'　残り'+c.skill.left+'回')]:[]),
        el('strong',modes[c.mode].short));
      if(c.skill)button.append(el('small',c.skill.description.split('使用可能回数')[0]));
      grid.append(button);
    }
    panel.append(grid,el('p','正解で攻撃成功。3秒以内の正解で威力アップ！（音声問題を除く）','help'));
    window.scrollTo(0,0);return true;
  }
  function answer(ok,elapsedMs){
    const fight=b.fight,active=!fight.ended,enemyTurn=side(b)==='enemy';
    resolve(E,b,ok,elapsedMs);
    $('picked').hidden=true;
    if(active){
      $('arena').classList.add(enemyTurn?'hurt':ok?'strike':'miss');
      $('battleResult').textContent=b.report;
      $('battleResult').hidden=false;
    }
    if(!demo)r.bosses[area]=b;
    if(fight.winner==='enemy')return '再挑戦の準備';
    if(fight.winner==='player')return '最終確認へ';
    return side(b)==='enemy'?'ボスの攻撃へ':fight.extraAttackPending?'追加攻撃へ':'相棒の攻撃へ';
  }
  function reset(){
    $('arena').classList.remove('hurt','strike','miss');
    $('battleResult').hidden=$('picked').hidden=true;
    $('controls').hidden=true;
  }
  return {paint,controls,answer,reset};
}
