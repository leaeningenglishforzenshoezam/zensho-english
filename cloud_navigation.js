// Shared navigation. Uses the existing pages and GOIMON dialogs.
(() => {
 'use strict';
 let bar=document.getElementById('goimon-account-bar');if(!bar){bar=document.createElement('div');bar.id='goimon-account-bar';const label=document.createElement('span');label.textContent='GOIMON';bar.append(label);document.body.prepend(bar);}
 const paths={menu:'M4 6h16M4 12h16M4 18h16',close:'m6 6 12 12M6 18 18 6',user:'M20 21v-2a7 7 0 0 0-14 0v2M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0',home:'m3 10 9-7 9 7M5 9v12h14V9M9 21v-7h6v7',book:'M12 5v16M3 4c4-1 6 0 9 2 3-2 5-3 9-2v15c-4-1-6 0-9 2-3-2-5-3-9-2Z',egg:'M12 3c-4 0-8 8-8 12a8 8 0 0 0 16 0c0-4-4-12-8-12ZM8 14h.01M16 14h.01m-6 3q2 2 4 0',grid:'M3 3h7v7H3ZM14 3h7v7h-7ZM3 14h7v7H3ZM14 14h7v7h-7Z',history:'M3 11a9 9 0 1 1 2 7M3 4v7h7M12 7v6l4 2',star:'m12 3 3 6 6 1-4.5 4.5 1 6.5-5.5-3-5.5 3 1-6.5L3 10l6-1Z'};
 const icon=name=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`;
 const button=document.createElement('button');button.id='goimon-menu-toggle';button.type='button';button.setAttribute('aria-label','メニューを開く');button.setAttribute('aria-expanded','false');button.setAttribute('aria-controls','goimon-navigation');button.innerHTML=icon('menu');bar.prepend(button);
 // A single wordmark in the sticky save bar, including non-home learning pages.
 const navScriptUrl=document.currentScript.src;
 const homeLogo=document.querySelector('body.homePage .homeHeroLogo');
 const logo=homeLogo||document.createElement('img');
 if(!homeLogo){
  logo.src=new URL('images/goimon/goimon-logo.webp',navScriptUrl).href;
  logo.alt='GOIMON（ゴイモン）のロゴ';
  logo.width=1000;
  logo.height=336;
 }
 const brand=document.createElement('a');
 brand.className='goimon-top-brand';
 brand.href=new URL('index.html#homeLearningTitle',navScriptUrl).href;
 brand.setAttribute('aria-label','GOIMON（ゴイモン）学習メニューへ');
 brand.append(logo);
 bar.append(brand);
 bar.classList.add('goimon-branded-bar');
 const dialog=document.createElement('dialog');dialog.id='goimon-navigation';dialog.setAttribute('aria-labelledby','goimon-menu-title');
 const link=(href,label,name,extra='')=>`<a class="gn-link" href="${href}" ${extra}>${icon(name)}<span>${label}</span><span class="gn-arrow" aria-hidden="true">›</span></a>`;
 const lessons=[['list.html','単語一覧'],['study.html','単語を覚える'],['quiz.html','単語クイズ｜英語 → 日本語'],['quiz_jaen.html','単語クイズ｜日本語 → 英語'],['audio_quiz.html','単語クイズ｜音声 → 意味'],['expression_study.html','まとまりで覚える英語表現集'],['idiom_quiz.html','イディオムクイズ（従来版）'],['listening.html','リスニング'],['accent.html','大問1｜アクセント'],['q7.html','大問7｜要約空所補充'],['dialogue.html','大問8｜会話文空欄補充'],['sentence.html','大問9｜短文空欄補充'],['q10.html','大問10｜長文空欄補充'],['paraphrase_quiz.html','大問11｜言い換え'],['reorder.html','大問12｜語句整序']];
 const lessonLabel=label=>{
  const parts=label.includes('｜')?label.split('｜'):label==='まとまりで覚える英語表現集'?['まとまりで覚える','英語表現集']:label==='イディオムクイズ（従来版）'?['イディオムクイズ','（従来版）']:[label];
  return parts.length===1?label:parts.map((part,i)=>`<span class="gn-lesson-phrase">${i&&label.includes('｜')?'｜':''}${part}</span>`).join('<wbr>');
 };
 function renderLessons() {
  let level = '1';
  try { if (window.GOIMONStorage?.getItem('zensho_level_v1') === '2') level = '2'; } catch {}
  const list = dialog.querySelector('#gn-lesson-list');
  if (list.dataset.grade === level) return;
  const groups = [
   ['語彙を鍛える', lessons.slice(0,7)],
   ['リスニング', lessons.slice(7,8)],
   ['大問別演習', lessons.slice(8)]
  ];
  const advanced = new Set(['idiom_quiz.html','listening.html','q7.html','dialogue.html','q10.html']);
  list.innerHTML = groups.map(([title, items]) => {
   const links = items.filter(([href]) => level === '1' || !advanced.has(href));
   if (!links.length) return '';
   return `<h3>${title}</h3>` + links.map(([href,label]) => {
    if (level === '2' && href === 'paraphrase_quiz.html') {
     href = 'g2q11.html';
     label = '大問11｜文法・語法';
    }
    const current = new URL(href,location.href).pathname === location.pathname;
    return `<a href="${href}"${current ? ' aria-current="page"' : ''}>${lessonLabel(label)}</a>`;
   }).join('');
  }).join('');
  list.dataset.grade = level;
 }
 dialog.innerHTML=`<div class="gn-head"><div><span class="gn-kicker">GOIMON</span><h2 id="goimon-menu-title">メニュー</h2></div><button type="button" class="gn-close" aria-label="メニューを閉じる" autofocus>${icon('close')}</button></div>
 <a class="gn-profile" href="cloud.html"><span class="gn-avatar">${icon('user')}</span><span><strong>${window.GOIMON_CLOUD_CONFIG?.loginEnabled===false?'記録・保存の確認':'ログイン・プロフィール'}</strong><small id="gn-account">アカウント・保存の確認</small></span><span class="gn-arrow" aria-hidden="true">›</span></a>
 <a class="gn-wallet" href="gacha.html"><img src="images/gacha/star.png" alt=""><span>ほしのかけら<small id="gn-wallet-level"></small></span><strong id="gn-wallet-balance">—</strong><span aria-hidden="true">›</span></a><nav aria-label="GOIMONメインメニュー">
 ${link('index.html','ホーム','home')} <details class="gn-lessons"><summary>${icon('book')}<span>学習メニュー</span><span class="gn-arrow" aria-hidden="true">⌄</span></summary><div id="gn-lesson-list"></div></details>${link('recommended.html','今日のおすすめ','star')}
 <div class="gn-section">冒険</div>
 ${link('quest_home.html','クエスト','star')}${link(new URL('dungeon/',navScriptUrl).href,'ダンジョン','grid')}
 <div class="gn-section">相棒</div>
 ${link('quest_loadout.html','技・装備をセット','grid')}${link('gacha.html','ガチャ','star')}
 ${link('index.html?panel=goimon&manage=1','育成・ニックネーム・進化・保存箱','egg','data-panel="goimon"')}${link('index.html?panel=dex&manage=1','ゴイモン図鑑','grid','data-panel="dex"')}
 <div class="gn-section">記録</div>
 ${link('learning-records.html','学習履歴','history')}${link('progress.html','演習の進捗','history')}${link(new URL('past-exam.html',navScriptUrl).href,'過去問記録','book')}${link('assignments.html','先生からの課題','history')}

 <button type="button" class="gn-link" id="gn-bgm" style="width:100%;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer">♪ <span>BGM</span></button></nav><div class="gn-footer"><a href="privacy.html">プライバシーポリシー</a><a href="mailto:goimon.admin@gmail.com">お問い合わせ</a></div>`;
 paths.bell='M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4';
 dialog.querySelector('nav').insertAdjacentHTML('afterbegin',link('announcements.html','お知らせ','bell','id="gn-news"'));
 dialog.querySelector('nav').insertAdjacentHTML('afterbegin',link(window.GOIMON_CLOUD_CONFIG?.missionsEnabled===true?'mission_play.html':'missions.html','ほしのかけらミッション','star','id="gn-missions"'));
 document.body.append(dialog);
 renderLessons();
 async function missionLinks(){
  await window.GoimonReleaseReady;
  const enabled=window.GOIMON_CLOUD_CONFIG?.missionsEnabled===true&&window.GOIMONProfiles?.currentAccount();
  for(const a of document.querySelectorAll('a[href]')){
   const u=new URL(a.href,location.href);
   if(u.origin!==location.origin||!/(?:^|\/)(missions|mission_play)\.html$/.test(u.pathname))continue;
   u.pathname=u.pathname.replace(/(missions|mission_play)\.html$/,enabled?'mission_play.html':'missions.html');
   if (!u.searchParams.has('level') || a.dataset.followGrade === '1') {
    u.searchParams.set('level',window.GOIMONStorage?.getItem('zensho_level_v1')==='2'?'2':'1');
    a.dataset.followGrade = '1';
   }
   a.href=u.href;
  }
 }
 for(const event of ['goimon-storage-ready','goimon-auth-changed','pageshow','goimon-level-changed'])window.addEventListener(event,missionLinks);
 missionLinks();
 let audioReady;
 dialog.querySelector('#gn-bgm').onclick=()=>{close();setTimeout(async()=>{try{if(!window.GoimonQuestAudio){audioReady ||= new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='battle-prototype/quest_audio.js';s.onload=resolve;s.onerror=()=>{audioReady=null;reject(Error('BGM設定を読み込めませんでした'));};document.head.append(s);});await audioReady;}window.GoimonQuestAudio.openSettings();}catch(e){alert(e.message);}},0);};
 if(window.GOIMONAvatarUI)window.GOIMONAvatarUI.refresh();else {
  const catalog=document.createElement('script');catalog.src='cloud_avatar_catalog.js';catalog.onload=()=>{const ui=document.createElement('script');ui.src='cloud_avatar.js';document.head.append(ui);};document.head.append(catalog);
 }
 const newsScript=document.createElement('script');newsScript.src='cloud_news.js';document.head.append(newsScript);
 let previousOverflow='';
 const home=location.pathname.endsWith('/index.html')||location.pathname.endsWith('/');
 function panel(name){const id={goimon:'openGoimonSheetBtn',dex:'openGoimonDexBtn'}[name];document.getElementById(id)?.click();}
 function close(){dialog.close();}
 function wallet(){try{const storage=window.GOIMONStorage,raw=storage?.getItem('goimon_item_shared_v2');let n=0;const modeRaw=storage?.getItem('goimon_economy_mode_v1');if(modeRaw){const mode=JSON.parse(modeRaw),account=window.GOIMONProfiles?.currentAccount();if(mode.status!=='server'||mode.account!==account||mode.apiBase!==window.GOIMON_CLOUD_CONFIG?.apiBase)throw Error('wallet_unavailable');const key='goimon_wallet_migration_v1:'+encodeURIComponent(mode.apiBase)+':'+encodeURIComponent(account)+':cache',cached=JSON.parse(storage.getItem(key)||'null');if(!Number.isSafeInteger(cached?.revision)||cached.revision<0)throw Error('wallet_unavailable');n=cached.state.shards;}else if(raw){const s=JSON.parse(raw);if(s.schemaVersion!==2||['1','2'].some(level=>s.legacy?.[level]!==storage.getItem('goimon_item_state_v1_lv'+level)))throw Error('wallet_changed');n=s.shop.stars;}else{for(const level of ['1','2']){const old=storage?.getItem('goimon_item_state_v1_lv'+level),value=old?JSON.parse(old).shop?.stars||0:0;if(!Number.isSafeInteger(value)||value<0)throw Error('wallet_invalid');n+=value;}}document.getElementById('gn-wallet-balance').textContent=Number.isSafeInteger(n)&&n>=0?n:'—';document.getElementById('gn-wallet-level').textContent='全級共通 · ガチャへ';}catch{document.getElementById('gn-wallet-balance').textContent='—';}}
 for(const event of ['goimon-wallet-changed','storage','goimon-storage-ready','goimon-auth-changed'])window.addEventListener(event,wallet);
 button.onclick=()=>{if(dialog.open)return;renderLessons();wallet();previousOverflow=document.body.style.overflow;document.body.style.overflow='hidden';document.getElementById('gn-account').textContent=bar.querySelector('a')?.textContent.replace(/^[●○]\s*/,'')||'アカウント・保存の確認';button.setAttribute('aria-expanded','true');dialog.showModal();};
 dialog.querySelector('.gn-close').onclick=close;
 dialog.addEventListener('keydown',e=>{if(e.key!=='Tab')return;const items=[...dialog.querySelectorAll('button,a[href],summary')].filter(el=>!el.disabled&&el.getClientRects().length);const first=items[0],last=items[items.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}});
 dialog.addEventListener('close',()=>{document.body.style.overflow=previousOverflow;button.setAttribute('aria-expanded','false');button.focus({preventScroll:true});});
 dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();}});
 for(const a of dialog.querySelectorAll('a[data-panel]'))a.addEventListener('click',e=>{if(home&&new URLSearchParams(location.search).get('manage')==='1'){e.preventDefault();close();setTimeout(()=>panel(a.dataset.panel),0);}});
 for(const a of dialog.querySelectorAll('a[href]')){const url=new URL(a.href);if(url.pathname===location.pathname&&!url.search)a.setAttribute('aria-current','page');}
 function initialPanel(){const url=new URL(location.href),name=url.searchParams.get('panel');if(home&&['goimon','dex'].includes(name)){setTimeout(()=>{panel(name);url.searchParams.delete('panel');history.replaceState(null,'',url.pathname+url.search+url.hash);},0);}}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initialPanel,{once:true});else initialPanel();
})();
