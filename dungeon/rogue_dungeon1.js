/* GOIMON Roguelike - independent three-ACT prototype. Saves only to this browser. */
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const playSfx = name => window.GoimonDungeonSfx?.play(name);
  const START_HP = 90;
  const MAX_HAND = 9;
  let selectedHandIndex = -1;
  let upgradeSelectionIndex = null;
  let rewardSelection = null;
  const SAVE_KEY='goimon_rogue_dungeon01_act_checkpoint_v1';
  const RUN_SAVE_KEY='goimon_rogue_dungeon01_run_v2';
  const BADGE_SAVE_KEY='goimon_rogue_badges_v1';
  const RUN_STATS_KEY='goimon_dungeon_records_v1';
  const CLEAR_REWARD_PREFIX='goimon_dungeon_clear_pending_v1:';
  const BESTIARY_KEY='goimon_dungeon_bestiary_v1';
  const SETUP_KEY='goimon_dungeon_departure_v1';
  const RETURN_STORY_KEY='goimon_dungeon01_return_after_clear_seen_v2';
  const JOURNAL_SEEN_KEY='goimon_dungeon_journal_seen_v1';
  const DEPARTMENT_ART='images/dungeons/night-department-';
  const STATION_ART=window.GOIMON_D2_ASSETS?.backgrounds||{};
  const STATION_EVENTS=window.GOIMON_D2_ASSETS?.events||{};
  const STATION_BOSSES=window.GOIMON_D2_ASSETS?.bosses||{};
  // `art` is the destination thumbnail; `departureArt` is the departure scene.
  const DUNGEONS={
    1:{title:'真夜中の百貨店',lead:'英語 → 日本語',art:DEPARTMENT_ART+'exterior.jpg',departureArt:DEPARTMENT_ART+'entrance.jpg',battleArt:[DEPARTMENT_ART+'act1.jpg',DEPARTMENT_ART+'act2.jpg',DEPARTMENT_ART+'act3.jpg'],clearVaultArt:DEPARTMENT_ART+'vault-open.jpg',dawnArt:DEPARTMENT_ART+'dawn.jpg'},
    2:{title:'帰らずの終着駅',lead:'単語・音声・アクセント・大問9/11/12',art:STATION_ART.exterior,departureArt:STATION_ART.concourse,battleArt:[STATION_ART.act1,STATION_ART.act2,STATION_ART.act3],cargoArt:STATION_ART.cargo,gateArt:STATION_ART.gates,dawnArt:STATION_ART.dawn}
  };
  const DUNGEON_PAGE_SIZE=4;
  let dungeonMapPage=0;
  function readJson(key,fallback){try{return JSON.parse(localStorage.getItem(key)||'null')||fallback;}catch(e){return fallback;}}
  function storeJson(key,value){try{localStorage.setItem(key,JSON.stringify(value));}catch(e){}}
  const runStats=readJson(RUN_STATS_KEY,{});
  const journalSeen=new Set(readJson(JOURNAL_SEEN_KEY,[]));
  const LEGACY_ENEMY_NAMES={'IF分岐狐':'イフキツネ','VLOOKUP天狗':'ルックアップテング','SUMカッパ':'サムガッパ','RANDBETWEENクイーン':'ランビトクイーン'};
  function readBestiary(key){
    const names=readJson(key,[]);
    return new Set((Array.isArray(names)?names:[]).map(name=>LEGACY_ENEMY_NAMES[name]||name));
  }
  const bestiaryKey=dungeon=>dungeon===1?BESTIARY_KEY:BESTIARY_KEY+'_'+dungeon;
  const discoveries={1:readBestiary(bestiaryKey(1)),2:readBestiary(bestiaryKey(2))};
  const LEARNING_LEVEL_KEY='zensho_level_v1';
  const learningStorage=window.GOIMONStorage || localStorage;
  function learningGrade(){return learningStorage.getItem(LEARNING_LEVEL_KEY)==='2'?2:1;}
  const savedSetup=readJson(SETUP_KEY,{});
  function statsFor(dungeon){return runStats[dungeon]||{attempts:0,clears:0,bestDepth:0};}
  function renderRunStats(){const s=statsFor(state.dungeon);$('dungeonAttempts').textContent=s.attempts||0;$('dungeonClears').textContent=s.clears||0;const p=s.bestDepth||0;$('dungeonBest').textContent=p?`ACT ${Math.ceil(p/9)} · ${((p-1)%9)+1}/9`:'―';renderJournalSummary();}
  function recordRun(event){const d=state.dungeon,s={...statsFor(d)};if(event==='start')s.attempts=(s.attempts||0)+1;if(event==='boss1')s.act1Bosses=(s.act1Bosses||0)+1;if(event==='boss2')s.act2Bosses=(s.act2Bosses||0)+1;if(event==='boss3')s.act3Bosses=(s.act3Bosses||0)+1;if(event==='clear'){s.clears=(s.clears||0)+1;s.clearedCompanions=[...new Set([...(s.clearedCompanions||[]),state.companionId])];}if(event==='depth')s.bestDepth=Math.max(s.bestDepth||0,(state.act-1)*9+state.stage+1);runStats[d]=s;storeJson(RUN_STATS_KEY,runStats);renderRunStats();}
  const newRunRewardId=()=>window.crypto?.randomUUID?.()||`${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
  const clearRewardPendingKey=(owner,runId)=>CLEAR_REWARD_PREFIX+encodeURIComponent(owner)+':'+runId;
  function queueClearReward(){
    state.rewardRunId ||= newRunRewardId();
    state.rewardOwner ||= GoimonDungeonMission.owner();
    // Freeze the award before recordRun('clear') increments the clear count.
    state.rewardClearShards ??= (statsFor(state.dungeon).clears||0)===0?50:10;
    const key=clearRewardPendingKey(state.rewardOwner,state.rewardRunId);
    const receipt=JSON.stringify({owner:state.rewardOwner,dungeon:state.dungeon,runId:state.rewardRunId,shards:state.rewardClearShards});
    try{
      const existing=localStorage.getItem(key);
      if(existing&&existing!==receipt)throw Error('クリア報酬の記録が一致しません。');
      localStorage.setItem(key,receipt);
      return localStorage.getItem(key)===receipt;
    }catch(error){console.warn('クリア報酬の受取記録を保存できませんでした。',error);return false;}
  }
  function pendingClearRewards(){
    const owner=GoimonDungeonMission.owner(),prefix=CLEAR_REWARD_PREFIX+encodeURIComponent(owner)+':',found=[];
    for(let i=0;i<localStorage.length;i++){
      const key=localStorage.key(i);
      if(!key?.startsWith(prefix))continue;
      try{
        const receipt=JSON.parse(localStorage.getItem(key)||'null');
        if(receipt?.owner===owner&&[1,2].includes(receipt.dungeon)&&typeof receipt.runId==='string'&&key===clearRewardPendingKey(owner,receipt.runId))found.push({key,receipt});
      }catch(error){console.warn('クリア報酬の保存記録を確認できません。',error);}
    }
    return found;
  }
  let clearRewardBusy=false;
  async function syncClearRewards(){
    if(clearRewardBusy)return;
    clearRewardBusy=true;
    const status=$('clearRewardStatus'),retry=$('clearRewardRetry');
    if(status)status.textContent='共通残高へ反映中…';
    if(retry)retry.hidden=true;
    try{
      if(state.phase==='choice'&&state.choiceMode==='complete'&&state.rewardOwner===GoimonDungeonMission.owner()&&!queueClearReward())throw Error('受取記録の保存に失敗しました。');
      const pending=pendingClearRewards();
      if(!pending.length){if(status)status.textContent='✓ 共通残高へ反映済み';return;}
      const rewards=await import('./shard-rewards.mjs');
      const result=await rewards.claimDungeonClears(window,pending.map(item=>item.receipt));
      if(result.processed!==pending.length)throw Error('受取件数を確認できません。');
      for(const item of pending)localStorage.removeItem(item.key);
      if(status)status.textContent='✓ 共通残高へ反映済み';
    }catch(error){
      console.warn('クリア報酬を反映できませんでした。',error);
      if(status)status.textContent=error.message.includes('クラウド')?'クラウド残高への受取は保留中':'受取保留：再試行できます';
      if(retry)retry.hidden=false;
    }finally{clearRewardBusy=false;}
  }
  const BADGES=[
    {id:'firstWin',group:'common',icon:'⚔',name:'はじめの一勝',description:'初めて敵に勝つ'},
    {id:'perfectFight',group:'common',icon:'✦',name:'ノーミス勝利',description:'1戦闘を全問正解で勝つ'},
    {id:'correct20',group:'common',icon:'📖',name:'ことばの探究者',description:'累計20問正解する',target:20},
    {id:'correct100',group:'common',icon:'⭐',name:'百問の達人',description:'累計100問正解する',target:100},
    {id:'correct500',group:'common',icon:'✧',name:'五百問の賢者',description:'累計500問正解する',target:500},
    {id:'correct1000',group:'common',icon:'✺',name:'千問の伝説',description:'累計1000問正解する',target:1000},
    {id:'actBoss',group:'common',icon:'♛',name:'番人を突破',description:'ACTのボスを倒す'},
    {id:'collector',group:'tactics',icon:'◇',name:'秘宝収集家',description:'1回の冒険でARTIFACTを10個獲得する'},
    {id:'stage1Boss',group:'stage1',icon:'🛡',name:'夜の番人',description:'真夜中の百貨店でACTのボスに勝つ'},
    {id:'stage1Perfect',group:'stage1',icon:'☀',name:'深夜の優等生',description:'真夜中の百貨店でノーミス勝利'},
    {id:'firstClear',group:'stage1',icon:'🏆',name:'夜明けの踏破者',description:'真夜中の百貨店を完全クリアする'},
    {id:'stage2Win',group:'stage2',icon:'🎫',name:'はじめての検札',description:'帰らずの終着駅で初勝利'},
    {id:'stage2Perfect',group:'stage2',icon:'✦',name:'迷わぬ乗客',description:'帰らずの終着駅で全問正解の勝利'},
    {id:'stage2Boss',group:'stage2',icon:'🔔',name:'番人を越えた切符',description:'帰らずの終着駅でACTのボスに勝つ'},
    {id:'secondClear',group:'stage2',icon:'🚉',name:'夜明けの終着駅',description:'帰らずの終着駅を完全クリアする'},
    {id:'burst30',group:'tactics',icon:'ϟ',name:'一撃の連携',description:'1ターンに合計50ダメージを与える'},
    {id:'guard15',group:'tactics',icon:'⬡',name:'鉄壁の守り',description:'1ターンに防御を30以上獲得する'},
    {id:'clutchWin',group:'tactics',icon:'♡',name:'逆境からの勝利',description:'HP10以下の状態で戦闘に勝つ'}
  ];
  function readBadges(){try{const raw=JSON.parse(localStorage.getItem(BADGE_SAVE_KEY)||'null');return {earned:Array.isArray(raw?.earned)?raw.earned:[],shards:Number.isFinite(raw?.shards)?raw.shards:0,totalCorrect:Number.isFinite(raw?.totalCorrect)?raw.totalCorrect:0};}catch(e){return {earned:[],shards:0,totalCorrect:0};}}
  const badgeProgress=readBadges();
  function writeBadges(){try{localStorage.setItem(BADGE_SAVE_KEY,JSON.stringify(badgeProgress));}catch(e){}renderBadgeSummary();}
  function awardBadge(id){if(!BADGES.some(b=>b.id===id)||badgeProgress.earned.includes(id))return;badgeProgress.earned.push(id);badgeProgress.shards+=5;writeBadges();syncBadgeRewards();}
  function recordCorrectAnswer(){badgeProgress.totalCorrect++;for(const b of BADGES)if(b.target&&badgeProgress.totalCorrect>=b.target)awardBadge(b.id);writeBadges();}
  const stage2Unlocked=()=>(statsFor(1).clears||0)>=2;
  function renderBadgeSummary(){if(!$('badgeSummary'))return;$('badgeSummary').textContent=`${badgeProgress.earned.length} / ${BADGES.length}`;if($('badgeStarSummary'))$('badgeStarSummary').textContent=`✦ ${badgeProgress.shards}`;
    if($('helpBadges'))$('helpBadges').textContent=`獲得 ${badgeProgress.earned.length}/${BADGES.length}個 ・ バッジ報酬累計 ✦ ${badgeProgress.shards}`;
    renderDungeonPicker();}
  const BADGE_GROUPS={common:'共通',stage1:'DUNGEON 01',stage2:'DUNGEON 02',tactics:'戦術'};
  let badgeFilter='all';
  function renderBadges(){
    $('badgeTotal').textContent=`${badgeProgress.earned.length} / ${BADGES.length} 達成 · 報酬累計 ✦ ${badgeProgress.shards}`;
    $('badgeLifetime').textContent=`累計 ${badgeProgress.totalCorrect}問正解`;
    $('badgeFilters').querySelectorAll('[data-badge-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.badgeFilter===badgeFilter)));
    const groups=Object.entries(BADGE_GROUPS).filter(([group])=>badgeFilter==='all'||badgeFilter===group);
    $('badgeGrid').innerHTML=groups.map(([group,label])=>{
      const entries=BADGES.filter(b=>b.group===group),count=entries.filter(b=>badgeProgress.earned.includes(b.id)).length;
      const cards=entries.map(b=>{const got=badgeProgress.earned.includes(b.id);const progress=b.target?`<span class="badge-progress">${Math.min(badgeProgress.totalCorrect,b.target)} / ${b.target}</span>`:'';
        return `<div class="badge-item ${got?'earned':'locked'}"><span class="badge-icon">${b.icon}</span><div class="badge-copy"><strong>${escapeHtml(b.name)}</strong><small>${escapeHtml(b.description)}</small>${progress}</div><span class="badge-value">${got?'✓':'✦ 5'}</span></div>`;}).join('');
      return `<section class="badge-group"><div class="badge-group-head"><strong>${label}</strong><span>${count} / ${entries.length}</span></div><div class="badge-group-grid">${cards}</div></section>`;
    }).join('');
  }
  function showBadges(){renderBadges();$('badgeOverlay').hidden=false;}
  let badgeRewardsBusy=false,badgeRewardsSynced=-1;
  async function syncBadgeRewards(){
    if(badgeRewardsBusy||badgeRewardsSynced===badgeProgress.earned.length)return;
    badgeRewardsBusy=true;
    const notice=$('badgeRewardStatus');
    if(notice)notice.textContent='ガチャ共通のほしのかけらに反映しています…';
    try{
      const rewards=await import('./shard-rewards.mjs');
      do{
        const count=badgeProgress.earned.length;
        const amount=await rewards.claimEarnedBadges(window,badgeProgress.earned);
        badgeRewardsSynced=count;
        if(notice)notice.textContent=amount>0?`ガチャ共通の残高に ✦ ${amount} を追加しました。`:'バッジ報酬はガチャ共通の残高に反映済みです。';
      }while(badgeRewardsSynced!==badgeProgress.earned.length);
    }catch(error){if(notice)notice.textContent='報酬の反映を保留しています。再度この画面を開くと再試行します。';console.warn('ダンジョンのバッジ報酬を反映できませんでした。',error);}
    finally{badgeRewardsBusy=false;}
  }
  const banks=new Map();
  function questionBank(){
    const grade=state.examGrade;
    if(banks.has(grade))return banks.get(grade);
    const suffix=grade+'KYU';
    const words=(window['WORDS_'+suffix]||[]).filter(x=>x.en&&x.ja);
    const accentChoices=(window['ACCENT_'+suffix]||[]).filter(x=>{
      const count=x.sylRaw?.replace(/[ˈˌ]/g,'').split('-').filter(Boolean).length;
      return x.en&&count>=2&&x.stress>=1&&x.stress<=count;
    });
    const q9s=(window['SENTENCE_FIXED_'+suffix]||[]).filter(x=>x.en&&x.answer&&x.choices?.length===4&&new Set(x.choices).size===4);
    const paraphrases=grade===1?(window.PARAPHRASE_DATA_1KYU||[]).map(x=>({
      stem:x.a+'\n'+x.b,answer:x.answer,distractors:x.choices.filter(v=>v!==x.answer),
      ja:x.ja,explanation:x.pointNote, notes:Object.fromEntries(x.choices.map((v,i)=>[v,x.choiceJa[i]]))
    })):window.GOIMON_G2_Q11_SET1||[];
    const q11s=paraphrases.filter(x=>x.stem&&x.answer&&x.distractors?.length>=2);
    const q12s=(window['REORDER_'+suffix]||[]).filter(x=>typeof x.stemBefore==='string'&&typeof x.stemAfter==='string'&&x.chunks?.length===4&&x.answer?.length===4&&x.answer.every(id=>x.chunks.some(c=>c.id===id)));
    const wordNumber=new Map(words.map((w,i)=>[w.en.toLowerCase(),i+1]));
    const wordMeaning=new Map(words.map(w=>[w.en.toLowerCase(),w.ja]));
    // Listening Part 3 uses the same Grade 1 question set for both exam levels.
    const q3s=window.LISTENING_TYPE3_1KYU||[];
    const bank={words,accentChoices,q3s:q3s.filter(x=>x.script&&x.choices?.length===4&&x.choices.some(c=>c.id===x.answerId)),q9s,q11s,q12s,wordNumber,wordMeaning};
    banks.set(grade,bank);
    return bank;
  }
  const inEncounter=(number)=>Number.isInteger(number)&&number>state.encounterWordRange[0]&&number<=state.encounterWordRange[1];
  const random = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const shuffled = (input) => {
    const a = [...input];
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };
  const escapeHtml = (s) => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const skills = {
    Attack: { label:'通常攻撃',ap:1,format:'word',dmg:10,icon:'⚔',type:'attack',rank:'BASIC',plus:{dmg:14} },
    Guard: { label:'通常防御',ap:1,format:'word',block:5,icon:'⬡',type:'guard',rank:'BASIC',plus:{block:8} },
    FirstAid:{label:'First Aid',ap:1,format:'audio',heal:3,icon:'✚',type:'heal',rank:'N',plus:{heal:5}},
    Burst:{label:'Burst',ap:1,format:'word',dmg:15,icon:'✦',type:'attack',rank:'N',plus:{dmg:20}},
    Scream:{label:'Scream',ap:2,format:'accent',dmg:14,range:3,icon:'◈',type:'attack',rank:'R',plus:{dmg:19}},
    Encourage:{label:'Encourage',ap:1,format:'word',block:5,encourageHeal:3,encourageLimit:2,icon:'☘',type:'guard',rank:'N',plus:{block:7,encourageHeal:4}},
    Remind:{label:'Remind',ap:1,format:'word',retrieve:1,icon:'↶',type:'tactic',rank:'N',plus:{ap:0}},
    Aid:{label:'Aid',ap:1,format:'word',heal:6,icon:'✚',type:'heal',rank:'N',plus:{heal:9}},
    Pronounce:{label:'Pronounce',ap:1,format:'accent',dmg:10,block:3,icon:'✧',type:'attack',rank:'N',plus:{dmg:14,block:4}},
    Rhythm:{label:'Rhythm',ap:1,format:'accent',buff:2,icon:'♫',type:'tactic',rank:'N',plus:{draw:1}},
    Comfort:{label:'Comfort',ap:1,format:'word',heal:4,block:4,icon:'♡',type:'heal',rank:'N',plus:{heal:7,block:6}},
    Whisper:{label:'Whisper',ap:1,format:'word',dmg:8,draw:1,icon:'❖',type:'attack',rank:'N',plus:{dmg:12}},
    Flash:{label:'Flash',ap:1,format:'accent',dmg:15,icon:'✺',type:'attack',rank:'N',plus:{dmg:20}},
    Angle:{label:'Angle',ap:1,format:'accent',dmg:12,weaken:3,icon:'⌁',type:'attack',rank:'R',plus:{dmg:16,weaken:5}},
    Shade:{label:'Shade',ap:1,format:'accent',block:8,icon:'⬡',type:'guard',rank:'N',plus:{block:13}},
    Press:{label:'Press',ap:1,format:'word',dmg:8,nextPlus:5,icon:'✹',type:'attack',rank:'N',plus:{dmg:12,nextPlus:7}},
    Slice:{label:'Slice',ap:1,format:'accent',dmg:12,pierce:true,icon:'⚔',type:'attack',rank:'N',plus:{dmg:17}},
    Lock:{label:'Lock',ap:1,format:'accent',block:5,weaken:5,icon:'⌑',type:'guard',rank:'N',plus:{block:8,weaken:8}},
    Repair:{label:'Repair',ap:2,format:'word',heal:8,block:8,icon:'✚',type:'heal',rank:'R',plus:{ap:1}},
    Shock:{label:'Shock',ap:2,format:'q9',dmg:16,nextAttackApCut:1,icon:'ϟ',type:'attack',rank:'R',plus:{ap:1}},
    Cure:{label:'Cure',ap:2,format:'q11',heal:9,block:5,icon:'✚',type:'heal',rank:'R',plus:{heal:12,block:8}},
    Command:{label:'Command',ap:0,format:'q9',buff:2,icon:'✷',type:'tactic',rank:'R',plus:{block:5}},
    Surround:{label:'Surround',ap:2,format:'q9',dmg:22,range:3,icon:'☄',type:'attack',rank:'R',plus:{ap:1}},
    Disturb:{label:'Disturb',ap:2,format:'q9',cancel:true,icon:'⊘',type:'tactic',rank:'R',plus:{ap:1}},
    Pretend:{label:'Pretend',ap:1,format:'q11',draw:2,discard:1,icon:'↝',type:'tactic',rank:'N',plus:{draw:3}},
    Protect:{label:'Protect',ap:2,format:'q11',block:22,icon:'⬡',type:'guard',rank:'R',plus:{block:30}},
    Extend:{label:'Extend',ap:1,format:'q11',retrieve:2,icon:'↶',type:'tactic',rank:'R',plus:{gainAp:1}},
    Disappear:{label:'Disappear',ap:2,format:'q11',dmg:18,cancel:true,icon:'☾',type:'tactic',rank:'SR',plus:{dmg:27}},
    Broadcast:{label:'Broadcast',ap:3,format:'q9',dmg:25,range:3,icon:'☄',type:'attack',rank:'R',plus:{dmg:33}},
    Absolute:{label:'Absolute',ap:2,format:'q11',block:18,carry:5,icon:'◈',type:'guard',rank:'SR',plus:{carryAll:true}},
    Echo:{label:'Echo',ap:1,format:'audio',dmg:15,icon:'♫',type:'attack',rank:'N',plus:{dmg:20}},
    Melody:{label:'Melody',ap:1,format:'audio',block:8,icon:'♪',type:'guard',rank:'N',plus:{block:13}},
    Pulse:{label:'Pulse',ap:1,format:'audio',dmg:8,draw:1,icon:'◉',type:'attack',rank:'N',plus:{dmg:12}},
    Resonance:{label:'Resonance',ap:1,format:'audio',buff:2,icon:'♬',type:'tactic',rank:'R',plus:{draw:1}},
    Harmony:{label:'Harmony',ap:2,format:'audio',heal:12,block:5,icon:'♡',type:'heal',rank:'N',plus:{heal:19,block:7}},
    Crescendo:{label:'Crescendo',ap:3,format:'audio',dmg:25,range:3,icon:'✺',type:'attack',rank:'R',plus:{dmg:33}},
    Assemble:{label:'Assemble',ap:1,format:'q12',dmg:18,icon:'⚔',type:'attack',rank:'N',plus:{dmg:24}},
    Pattern:{label:'Pattern',ap:1,format:'q12',block:6,nextGuardBlock:8,icon:'⬡',type:'guard',rank:'N',plus:{block:8,nextGuardBlock:10}},
    Link:{label:'Link',ap:1,format:'q12',dmg:10,draw:1,icon:'❖',type:'attack',rank:'N',plus:{dmg:15}},
    Sequence:{label:'Sequence',ap:2,format:'q12',dmg:30,icon:'✦',type:'attack',rank:'R',plus:{dmg:39}},
    Rebuild:{label:'Rebuild',ap:2,format:'q12',heal:13,block:8,icon:'✚',type:'heal',rank:'N',plus:{heal:19,block:11}},
    Symphony:{label:'Symphony',ap:2,format:'q12',dmg:22,range:3,icon:'☄',type:'attack',rank:'R',plus:{dmg:29}},
    SavingsPlan:{label:'Savings Plan',ap:1,format:'accent',block:6,seedAtBlock:8,icon:'✿',type:'guard',rank:'N',plus:{block:9}},
    ReturnSlip:{label:'Return Slip',ap:1,format:'jaen',block:6,recoveryBlock:6,icon:'↶',type:'guard',rank:'N',plus:{block:9}},
    Spark:{label:'Spark',ap:1,format:'accent',dmg:15,icon:'ϟ',type:'attack',rank:'N',plus:{dmg:20}},
    Shelter:{label:'Shelter',ap:1,format:'accent',block:8,icon:'⬡',type:'guard',rank:'N',plus:{block:13}},
    Tempo:{label:'Tempo',ap:1,format:'accent',draw:2,discard:1,icon:'↝',type:'tactic',rank:'N',plus:{draw:3}},
    Chorus:{label:'Chorus',ap:2,format:'accent',dmg:18,range:3,icon:'♫',type:'attack',rank:'R',plus:{dmg:25}},
    Insight:{label:'Insight',ap:1,format:'q11',dmg:15,icon:'✧',type:'attack',rank:'N',plus:{dmg:21}},
    Resolve:{label:'Resolve',ap:1,format:'q11',heal:7,icon:'✚',type:'heal',rank:'N',plus:{heal:11}},
    Reform:{label:'Reform',ap:2,format:'q11',dmg:27,icon:'⚔',type:'attack',rank:'R',plus:{dmg:36}},
    Fortress:{label:'Fortress',ap:2,format:'q11',block:25,icon:'◈',type:'guard',rank:'R',plus:{block:34}},
    Counter:{label:'Counter',ap:1,format:'word',blockStrike:1.2,pierce:true,icon:'⚔',type:'attack',rank:'N',plus:{blockStrike:1.5}},
    GuardShift:{label:'Guard Shift',ap:1,format:'accent',block:10,attackGuardCap:20,icon:'◈',type:'guard',rank:'SR',plus:{block:15,attackGuardCap:25}},
    Replay:{label:'Replay',ap:1,format:'q9',replay:1,icon:'↻',type:'tactic',rank:'R',plus:{block:5}},
    Grow:{label:'Grow',ap:1,format:'word',dmg:6,grow:3,icon:'✿',type:'attack',rank:'N',plus:{dmg:8,grow:4}},
    Harvest:{label:'Harvest',ap:2,format:'q11',dmg:12,scaleGrow:5,icon:'✺',type:'attack',rank:'R',plus:{ap:1}},
    Select:{label:'Select',ap:1,format:'jaen',discardChoose:1,draw:2,icon:'↝',type:'tactic',rank:'N',plus:{draw:3}},
    Trigger:{label:'Trigger',ap:1,format:'audio',dmg:12,scaleDiscard:10,icon:'✹',type:'attack',rank:'SR',plus:{dmg:17,scaleDiscard:12}},
    Sacrifice:{label:'Sacrifice',ap:1,format:'jaen',sealChoose:1,block:12,icon:'✧',type:'guard',rank:'N',plus:{block:16}},
    Focus:{label:'Focus',ap:1,format:'q11',sealChoose:1,draw:2,icon:'◉',type:'tactic',rank:'SR',plus:{draw:3}},
    Finale:{label:'Finale',ap:2,format:'q12',dmg:12,formatCount:3,bonusDmg:18,icon:'☄',type:'attack',rank:'SR',plus:{dmg:18,bonusDmg:22}},
    ResonantField:{label:'Resonant Field',ap:1,format:'accent',block:8,formatCount:2,bonusBlock:6,icon:'♫',type:'guard',rank:'N',plus:{block:11,bonusBlock:8}},
    Purify:{label:'Purify',ap:1,format:'q12',sealChoose:1,heal:7,icon:'✚',type:'heal',rank:'R',plus:{heal:11}},
    Archive:{label:'Archive',ap:2,format:'q11',retrieve:2,icon:'↻',type:'tactic',rank:'SR',plus:{retrievedApCut:1}},
    Overgrowth:{label:'Overgrowth',ap:2,format:'q12',dmg:20,scaleGrow:8,icon:'✿',type:'attack',rank:'SR',plus:{scaleGrow:10}},
    Recast:{label:'Recast',ap:1,format:'q9',dmg:12,scaleRetrieve:8,icon:'↻',type:'attack',rank:'R',plus:{dmg:16,scaleRetrieve:10}},
    Afterimage:{label:'Afterimage',ap:1,format:'jaen',dmg:12,scaleDiscard:8,icon:'✹',type:'attack',rank:'R',plus:{dmg:16,scaleDiscard:10}}
    ,Chain:{label:'Chain',ap:1,format:'accent',dmg:10,killAp:1,chainAp:1,icon:'⚔',type:'attack',rank:'N',plus:{dmg:15}}
    ,Seed:{label:'Seed',ap:1,format:'word',block:6,growGain:2,icon:'✿',type:'guard',rank:'R',plus:{block:10}}
    ,Sweep:{label:'Sweep',ap:2,format:'q9',dmg:15,range:3,sweepKillAp:1,icon:'☄',type:'attack',rank:'R',plus:{dmg:20,sweepKillAp:2}}
    ,Momentum:{label:'Momentum',ap:1,format:'q12',momentum:1,icon:'✦',type:'tactic',rank:'SR',plus:{draw:1}}
    ,Reserve:{label:'Reserve',ap:0,format:'q11',reserveAp:2,icon:'◷',type:'tactic',rank:'R',plus:{gainAp:1}}
    ,Ignition:{label:'Ignition',ap:1,format:'q9',dmg:8,nextPlus:12,icon:'ϟ',type:'attack',rank:'R',plus:{dmg:12,nextPlus:16}}
    ,Finisher:{label:'Finisher',ap:2,format:'q12',dmg:24,executeHalf:16,icon:'⚔',type:'attack',rank:'SR',plus:{dmg:30,executeHalf:20}}
    // New tactical choices: trade safety for damage, reward diverse plays, or reward patient defense.
    ,Clearance:{label:'Clearance',ap:2,format:'word',dmg:13,scaleBlock:1,icon:'⇄',type:'attack',rank:'R',plus:{ap:1}}
    ,LedgerCut:{label:'Ledger Cut',ap:1,format:'q11',dmg:7,scaleUsed:1,icon:'▤',type:'attack',rank:'N',plus:{scaleUsed:2}}
    ,TwinGuard:{label:'Twin Guard',ap:1,format:'word',block:5,bonusBlockPerEnemy:4,icon:'⬡',type:'guard',rank:'N',plus:{block:7,bonusBlockPerEnemy:5}}
    ,NightShift:{label:'Night Shift',ap:1,format:'accent',block:5,perPriorAttackBlock:3,icon:'◷',type:'guard',rank:'R',plus:{block:7,perPriorAttackBlock:4}}
    ,Overtime:{label:'Overtime',ap:2,format:'q12',dmg:10,scaleTurn:2,icon:'ϟ',type:'attack',rank:'R',plus:{ap:1}}
    ,Teamwork:{label:'Teamwork',ap:1,format:'q9',dmg:6,scaleUnique:4,icon:'✣',type:'attack',rank:'N',plus:{dmg:8,scaleUnique:5}}
    ,Index:{label:'Index',ap:1,format:'jaen',dmg:7,scaleUnique:3,icon:'⌗',type:'attack',rank:'N',plus:{dmg:10,scaleUnique:4}}
    ,AfterHours:{label:'After Hours',ap:2,format:'audio',dmg:17,lowHpBonus:15,icon:'☾',type:'attack',rank:'R',plus:{dmg:22,lowHpBonus:19}}
    ,SafeExit:{label:'Safe Exit',ap:1,format:'audio',block:8,healIfGuard:12,icon:'✚',type:'guard',rank:'N',plus:{block:11,healIfGuard:12}}
    ,OpenBook:{label:'Open Book',ap:1,format:'q11',block:4,draw:2,icon:'▣',type:'tactic',rank:'R',plus:{block:7,draw:2}}
    ,Closeout:{label:'Closeout',ap:2,format:'q12',dmg:15,scaleUsed:2,icon:'✦',type:'attack',rank:'R',plus:{dmg:21,scaleUsed:3}}
    ,LastCall:{label:'Last Call',ap:2,format:'q12',dmg:18,scaleUnique:5,icon:'♛',type:'attack',rank:'SR',plus:{dmg:23,scaleUnique:6}}
    // 12 extra Q12-only cards. The new pool rewards card cycling, defense and finishers.
    ,NightMarket:{label:'Night Market',ap:1,format:'q12',dmg:12,scaleUsed:1,icon:'☾',type:'attack',rank:'N',plus:{dmg:16,scaleUsed:2}}
    ,StockReserve:{label:'Stock Reserve',ap:1,format:'q12',block:10,carry:6,icon:'▦',type:'guard',rank:'N',plus:{block:14,carry:9}}
    ,Cashback:{label:'Cashback',ap:1,format:'q12',heal:6,draw:1,icon:'↶',type:'heal',rank:'R',plus:{heal:9,draw:1}}
    ,MarginCall:{label:'Margin Call',ap:1,format:'q12',exchangeBlockAp:4,icon:'⇄',type:'tactic',rank:'R',plus:{exchangeBlockAp:3}}
    ,QuickAudit:{label:'Quick Audit',ap:1,format:'q12',tutor:1,icon:'▤',type:'tactic',rank:'R',plus:{block:5}}
    ,LastMinute:{label:'Last Minute',ap:2,format:'q12',dmg:20,perPriorAttackDmg:8,icon:'ϟ',type:'attack',rank:'SR',plus:{ap:1}}
    ,BalanceSheet:{label:'Balance Sheet',ap:2,format:'q12',block:20,healIfGuard:20,icon:'▣',type:'guard',rank:'N',plus:{block:27,healIfGuard:20}}
    ,Reorder:{label:'Reorder',ap:1,format:'q12',draw:2,discard:1,icon:'↝',type:'tactic',rank:'N',plus:{draw:3}}
    ,BulkSale:{label:'Bulk Sale',ap:2,format:'q12',dmg:15,range:2,bonusDmg:8,formatCount:2,icon:'☄',type:'attack',rank:'R',plus:{dmg:20,bonusDmg:11}}
    ,PriceMatch:{label:'Price Match',ap:1,format:'q12',dmg:12,scaleDiscard:7,icon:'◇',type:'attack',rank:'R',plus:{dmg:16,scaleDiscard:9}}
    ,ChainReaction:{label:'Chain Reaction',ap:2,format:'q12',dmg:16,scaleRetrieve:9,icon:'✣',type:'attack',rank:'R',plus:{dmg:22,scaleRetrieve:12}}
    ,FinalInvoice:{label:'Final Invoice',ap:3,format:'q12',dmg:34,executeHalf:16,icon:'♛',type:'attack',rank:'SR',plus:{dmg:43,executeHalf:21}}
    ,BadStock:{label:'不良在庫',ap:1,format:'word',exhaustOnCorrect:true,icon:'▣',type:'tactic',rank:'BASIC'}
    // Dungeon 2: four readable archetypes × nine SKILLs. Scaling always uses THIS battle.
    ,BloodEdge:{label:'Blood Edge',ap:1,format:'word',dmg:20,hpCost:5,halfBoost:true,d2Family:'adversity',icon:'⚔',type:'attack',rank:'N',plus:{dmg:24}}
    ,PainBarrier:{label:'Pain Barrier',ap:1,format:'jaen',block:20,hpCost:5,halfBoost:true,d2Family:'adversity',icon:'⬡',type:'guard',rank:'N',plus:{block:24}}
    ,BloodMend:{label:'Blood Mend',ap:1,format:'audio',heal:5,d2Family:'adversity',icon:'✚',type:'heal',rank:'N',plus:{heal:7}}
    ,FuryGlimpse:{label:'Fury Glimpse',ap:1,format:'accent',dmg:8,hpCost:2,halfBoost:true,draw:1,d2Family:'adversity',icon:'ϟ',type:'attack',rank:'N',plus:{dmg:10}}
    ,SurvivalInstinct:{label:'Survival Instinct',ap:1,format:'q9',block:21,hpCost:5,halfBoost:true,d2Family:'adversity',icon:'◈',type:'guard',rank:'R',plus:{block:25}}
    ,BloodContract:{label:'Blood Contract',ap:1,format:'q11',hpCost:5,gainAp:2,d2Family:'adversity',icon:'✦',type:'tactic',rank:'R',plus:{hpCost:4}}
    ,CrimsonBreak:{label:'Crimson Break',ap:2,format:'q12',dmg:36,hpCost:5,halfBoost:true,d2Family:'adversity',icon:'⚔',type:'attack',rank:'R',plus:{ap:1}}
    ,CrimsonDrain:{label:'Crimson Drain',ap:2,format:'q12',healToHalf:true,d2Family:'adversity',icon:'♡',type:'heal',rank:'R',plus:{ap:1}}
    ,BloodMoon:{label:'Blood Moon',ap:3,format:'q12',dmg:38,hpCost:6,halfBoost:true,range:3,d2Family:'adversity',icon:'☾',type:'attack',rank:'SR',plus:{ap:2}}
    ,WordStrike:{label:'Word Strike',ap:1,format:'word',dmg:8,dmgPerCorrect:2,d2Family:'accumulate',icon:'⚔',type:'attack',rank:'N',plus:{dmg:10}}
    ,TranslationGuard:{label:'Translation Guard',ap:1,format:'jaen',block:4,blockPerCorrect:1,d2Family:'accumulate',icon:'⬡',type:'guard',rank:'N',plus:{block:6}}
    ,AccentFocus:{label:'Accent Focus',ap:1,format:'accent',dmg:8,drawAtCorrect:3,d2Family:'accumulate',icon:'✧',type:'attack',rank:'N',plus:{dmg:10}}
    ,ContextStrike:{label:'Context Strike',ap:1,format:'q9',dmg:8,dmgPerCorrect:3,d2Family:'accumulate',icon:'⚔',type:'attack',rank:'N',plus:{dmg:10}}
    ,ContextWall:{label:'Context Wall',ap:1,format:'q9',block:5,blockPerCorrect:2,d2Family:'accumulate',icon:'▦',type:'guard',rank:'R',plus:{block:7}}
    ,ParaphraseSlash:{label:'Paraphrase Slash',ap:1,format:'q11',dmg:9,dmgPerCorrect:3,d2Family:'accumulate',icon:'✦',type:'attack',rank:'R',plus:{dmg:12}}
    ,RephraseRelief:{label:'Rephrase Relief',ap:2,format:'q11',heal:10,healPerCorrect:2,d2Family:'accumulate',icon:'✚',type:'heal',rank:'R',plus:{ap:1}}
    ,SyntaxCannon:{label:'Syntax Cannon',ap:2,format:'q12',dmg:10,dmgPerCorrect:4,draw:1,d2Family:'accumulate',icon:'☄',type:'attack',rank:'R',plus:{ap:1}}
    ,SyntaxNova:{label:'Syntax Nova',ap:2,format:'q12',dmg:16,dmgPerCorrect:5,d2Family:'accumulate',icon:'✺',type:'attack',rank:'SR',plus:{ap:1}}
    ,Survey:{label:'Survey',ap:1,format:'word',dmg:8,dmgPerUnique:2,uniqueOffset:-1,d2Family:'complete',icon:'⌕',type:'attack',rank:'N',plus:{dmg:10}}
    ,RainbowGuard:{label:'Rainbow Guard',ap:1,format:'audio',block:4,blockPerUnique:1,d2Family:'complete',icon:'⬡',type:'guard',rank:'N',plus:{block:6}}
    ,PrismSpark:{label:'Prism Spark',ap:1,format:'accent',dmg:8,drawAtUnique:3,d2Family:'complete',icon:'✧',type:'attack',rank:'N',plus:{dmg:10}}
    ,VersatileStrike:{label:'Versatile Strike',ap:1,format:'q9',dmg:8,dmgPerUnique:3,d2Family:'complete',icon:'⚔',type:'attack',rank:'R',plus:{dmg:11}}
    ,BalanceShield:{label:'Balance Shield',ap:2,format:'q11',block:9,blockPerUnique:3,d2Family:'complete',icon:'◈',type:'guard',rank:'R',plus:{ap:1}}
    ,AllRounder:{label:'All-Rounder',ap:1,format:'q11',dmg:8,draw:1,dmgAtUnique:4,bonusAtUnique:4,d2Family:'complete',icon:'✦',type:'attack',rank:'R',plus:{dmg:10}}
    ,KnowledgeFlow:{label:'Knowledge Flow',ap:2,format:'q12',heal:10,healPerUnique:2,d2Family:'complete',icon:'✚',type:'heal',rank:'R',plus:{ap:1}}
    ,FullSpectrum:{label:'Full Spectrum',ap:2,format:'q9',block:8,blockPerUnique:3,draw:1,d2Family:'complete',icon:'▣',type:'guard',rank:'SR',plus:{ap:1}}
    ,GrandMastery:{label:'Grand Mastery',ap:3,format:'q12',dmg:18,dmgPerUnique:5,range:3,d2Family:'complete',icon:'♛',type:'attack',rank:'SR',plus:{ap:2}}
    // Kotodama Boost grows while the specific card is held; levels are independent of mistakes.
    ,ArcaneShot:{label:'Arcane Shot',ap:1,format:'jaen',dmg:8,boostStages:[{dmg:3},{dmg:6}],d2Family:'spellboost',icon:'✧',type:'attack',rank:'N',plus:{dmg:10}}
    ,MagicShield:{label:'Magic Shield',ap:1,format:'audio',block:6,boostStages:[{block:3},{block:6}],d2Family:'spellboost',icon:'⬡',type:'guard',rank:'N',plus:{block:8}}
    ,HealingChant:{label:'Healing Chant',ap:1,format:'q9',heal:5,boostStages:[{heal:2},{heal:4}],d2Family:'spellboost',icon:'✚',type:'heal',rank:'N',plus:{heal:7}}
    ,QuickNote:{label:'Quick Note',ap:1,format:'q9',dmg:8,boostStages:[{draw:1},{dmg:4,draw:1}],d2Family:'spellboost',icon:'▣',type:'attack',rank:'N',plus:{dmg:10}}
    ,ArcaneBlade:{label:'Arcane Blade',ap:2,format:'q9',dmg:14,boostStages:[{dmg:4},{dmg:8,ap:1}],d2Family:'spellboost',icon:'⚔',type:'attack',rank:'R',plus:{ap:1}}
    ,AetherWall:{label:'Aether Wall',ap:2,format:'q11',block:14,boostStages:[{block:2,ap:1},{block:4,ap:0}],d2Family:'spellboost',icon:'◈',type:'guard',rank:'R',plus:{ap:1}}
    ,HexBreak:{label:'Hex Break',ap:1,format:'q11',dmg:8,boostStages:[{dmg:2,weaken:2},{dmg:4,weaken:4,ap:0}],d2Family:'spellboost',icon:'⌁',type:'attack',rank:'R',plus:{dmg:10}}
    ,SpellCure:{label:'Spell Cure',ap:2,format:'q12',heal:8,block:5,boostStages:[{heal:2,block:1},{heal:4,block:3,ap:1}],d2Family:'spellboost',icon:'♡',type:'heal',rank:'R',plus:{ap:1}}
    ,GrandArcanum:{label:'Grand Arcanum',ap:3,format:'q11',dmg:16,range:3,boostStages:[{dmg:4,ap:2},{dmg:8,ap:1}],d2Family:'spellboost',icon:'✺',type:'attack',rank:'SR',plus:{ap:2}}
    // Dungeon 2 story rewards are earned only from their dedicated ? events.
    ,LastVerse:{label:'LAST VERSE',ap:1,format:'audio',block:8,draw:1,icon:'♫',type:'guard',rank:'R',eventOnly:true,plus:{block:11}}
    ,SafePassage:{label:'SAFE PASSAGE',ap:1,format:'jaen',block:10,healIfLow:10,icon:'✦',type:'guard',rank:'R',eventOnly:true,plus:{block:13}}
    ,AllClear:{label:'ALL CLEAR',ap:1,format:'q9',block:6,gainAp:1,icon:'🔔',type:'guard',rank:'R',eventOnly:true,plus:{block:9}}
    ,Homebound:{label:'HOMEBOUND',ap:1,format:'jaen',retrieve:1,retrievedApCut:1,icon:'↶',type:'tactic',rank:'R',eventOnly:true,plus:{retrievedApCut:2}}
    ,PerfectRecipe:{label:'PERFECT RECIPE',ap:1,format:'audio',heal:10,draw:1,icon:'🍲',type:'heal',rank:'R',eventOnly:true,plus:{heal:13}}
  };
  const COMMON_SKILLS=['Attack','Guard','FirstAid','Burst','Aid','Comfort','Flash','Shock','Cure','Protect','Echo','Shade'];
  const BUILD_FAMILIES={
    REFLECT:['Counter','GuardShift','Pattern','Protect','Fortress','Absolute','Lock','Shelter','Shade'],
    RECYCLE:['ReturnSlip','Replay','Remind','Extend','Whisper','Pulse','Link','Archive','Recast'],
    EVOLUTION:['SavingsPlan','Grow','Harvest','Press','Rhythm','Command','Spark','Overgrowth','Seed'],
    CHAIN:['Chain','Sweep','Momentum','Burst','Command','Reserve','Ignition','Finisher'],
    RESONANCE:['Resonance','ResonantField','Finale','Harmony','Crescendo','Chorus'],
    DISCARD:['Select','Trigger','Pretend','Tempo','Melody','Afterimage'],
    SACRIFICE:['Sacrifice','Focus','Purify','Rebuild'],
    COMMERCE:['NightMarket','StockReserve','Cashback','MarginCall','QuickAudit','LastMinute','BalanceSheet','Reorder','BulkSale','PriceMatch','ChainReaction','FinalInvoice']
    ,ADVERSITY:['BloodEdge','PainBarrier','BloodMend','FuryGlimpse','SurvivalInstinct','BloodContract','CrimsonBreak','CrimsonDrain','BloodMoon']
    ,ACCUMULATE:['WordStrike','TranslationGuard','AccentFocus','ContextStrike','ContextWall','ParaphraseSlash','RephraseRelief','SyntaxCannon','SyntaxNova']
    ,COMPLETE:['Survey','RainbowGuard','PrismSpark','VersatileStrike','BalanceShield','AllRounder','KnowledgeFlow','FullSpectrum','GrandMastery']
    ,'ことだまブースト':['ArcaneShot','MagicShield','HealingChant','QuickNote','ArcaneBlade','AetherWall','HexBreak','SpellCure','GrandArcanum']
  };
  const buildFamily=name=>Object.entries(BUILD_FAMILIES).find(([,list])=>list.includes(baseName(name)))?.[0]||'';
  const rewardWeight=name=>{
    const family=buildFamily(name);
    if(!family)return 1;
    const matching=state.owned.filter(owned=>buildFamily(owned)===family);
    if(!matching.length)return 1;
    const attacking=matching.filter(owned=>skills[baseName(owned)]?.type==='attack').length;
    const supporting=matching.length-attacking;
    // Favor the missing half of a build; avoid flooding the deck with support cards.
    if(skills[name].type==='attack'&&supporting>attacking)return 5;
    if(skills[name].type!=='attack'&&attacking>supporting+1)return 4;
    if(skills[name].type!=='attack'&&supporting>=2)return 1;
    return 3;
  };
  // Dungeon 1 keeps a small synergy bonus while leaving other builds competitive.
  const cardRewardWeight=name=>state.dungeon===1?1+(rewardWeight(name)-1)*0.1:rewardWeight(name);
  const weightedReward=pool=>{
    const total=pool.reduce((sum,name)=>sum+cardRewardWeight(name),0);
    let roll=Math.random()*total;
    for(const name of pool){roll-=cardRewardWeight(name);if(roll<0)return name;}
    return pool[pool.length-1];
  };
  const STAGE_SKILLS={
    1:['Scream','Encourage','Remind','Pronounce','Rhythm','Whisper','Angle','Press','Slice','Lock','Repair','Command','Surround','Disturb','Extend','Absolute','Pattern','SavingsPlan','ReturnSlip','Counter','GuardShift','Replay','Grow','Harvest','Archive','Overgrowth','Recast','Chain','Seed','Sweep','Momentum','Reserve','Ignition','Finisher','Clearance','LedgerCut','TwinGuard','NightShift','Overtime','Teamwork','NightMarket','StockReserve','Cashback','MarginCall','QuickAudit','LastMinute'],
    2:['BloodEdge','PainBarrier','BloodMend','FuryGlimpse','SurvivalInstinct','BloodContract','CrimsonBreak','CrimsonDrain','BloodMoon','WordStrike','TranslationGuard','AccentFocus','ContextStrike','ContextWall','ParaphraseSlash','RephraseRelief','SyntaxCannon','SyntaxNova','Survey','RainbowGuard','PrismSpark','VersatileStrike','BalanceShield','AllRounder','KnowledgeFlow','FullSpectrum','GrandMastery','ArcaneShot','MagicShield','HealingChant','QuickNote','ArcaneBlade','AetherWall','HexBreak','SpellCure','GrandArcanum']
  };
  const availableSkills=()=>[...COMMON_SKILLS,...STAGE_SKILLS[state.dungeon]||[]];
  const availableRewardSkills=()=>availableSkills().filter(x=>!['Attack','Guard','FirstAid'].includes(x));
  const maxCopies=name=>skills[name]?.rank==='SR'?2:skills[name]?.rank==='R'?3:4;
  const ownedCount=name=>state.owned.filter(x=>baseName(x)===name).length;
  const canAddSkill=name=>!!skills[name]&&ownedCount(name)<maxCopies(name);
  const FMT = {word:'単語 英→日',jaen:'単語 日→英',audio:'音声→意味',accent:'アクセント',q3:'大問3 · リスニング',q9:'大問9',q11:'大問11',q12:'大問12 · 語句整序'};
  const LOADOUTS = [
    {label:'はじめて編成',desc:'STRIKEとGUARDだけ。報酬で強くなる。',cards:[]},
    {label:'STRIKE・連携編成',desc:'Command / Shock / Rhythm',cards:['Command','Shock','Rhythm']},
    {label:'守り・回復編成',desc:'FirstAid / Shade / Lock',cards:['FirstAid','Shade','Lock']}
  ];
  const RANKS = ['N','R','SR'];
  const artifacts = {
    IronShield:{name:'Safety Helmet',rank:'N',icon:'⛑',effect:'戦闘開始時、防御＋5'},
    PowerFang:{name:'Golden Abacus',rank:'N',icon:'🧮',effect:'各戦闘の最初の攻撃のダメージ＋4'},
    LifeSeed:{name:'Health Insurance',rank:'N',icon:'♥',effect:'戦闘勝利時、HP＋3'},
    LuckyHand:{name:'Lucky Calculator',rank:'N',icon:'🖩',effect:'戦闘開始時、手札＋1枚'},
    EchoBell:{name:'Accent Tuner',rank:'N',icon:'♫',effect:'アクセント正解のたびに防御＋3'},
    WordLens:{name:'Word Scanner',rank:'N',icon:'⌕',effect:'英→日の単語正解のたびに次の攻撃＋3'},
    SoundShell:{name:'Audio Recorder',rank:'N',icon:'🎙',effect:'音声問題正解でHP＋3（各戦闘1回）'},
    GrammarStar:{name:'Grammar Notebook',rank:'N',icon:'📓',effect:'大問9正解で1枚ドロー（毎ターン1回）'},
    StoneCharm:{name:'Insurance Policy',rank:'N',icon:'📜',effect:'各戦闘で最初に受けるHPダメージを10軽減'},
    PowerLeaf:{name:'Receipt Bundle',rank:'N',icon:'🧾',effect:'各ショップの最初の購入が80％オフ'},
    VitalDrop:{name:'First Aid Kit',rank:'N',icon:'✚',effect:'戦闘開始時、HP＋3'},
    CoinCharm:{name:'Petty Cash Book',rank:'N',icon:'🪙',effect:'勝利時、コイン＋5'},
    CompoundInterest:{name:'Compound Interest',rank:'R',icon:'📈',effect:'攻撃正解ごとにそのターン中の以降の攻撃＋2（最大＋8）'},
    FIFOBox:{name:'FIFO Box',rank:'R',icon:'📦',effect:'USEDから回収・再使用した強化可能なスキルを、この戦闘中＋に強化（回数制限なし）'},
    ReserveVault:{name:'Reserve Vault',rank:'R',icon:'🔒',effect:'ターン終了時の余りAP1につき次ターン防御＋2（最大＋4）'},
    ForecastAI:{name:'Forecast AI',rank:'R',icon:'◉',effect:'戦闘の最初のターンに2枚追加ドロー'},
    BadDebtReserve:{name:'Bad Debt Reserve',rank:'R',icon:'⬡',effect:'HPが半分以下になったとき防御＋15（各戦闘1回）'},
    MarketReport:{name:'Market Report',rank:'R',icon:'📊',effect:'戦闘中、敵の次ターンの行動予告も確認できる'},
    InventoryManager:{name:'Inventory Manager',rank:'R',icon:'▤',effect:'1ターンに4枚使用すると1枚引く（毎ターン1回）'},
    SalesBooster:{name:'Sales Booster',rank:'R',icon:'↗',effect:'異なる2形式で正解すると次の攻撃＋6（毎ターン1回）'},
    CashFlow:{name:'Cash Flow',rank:'R',icon:'💵',effect:'1ターンに追加で2枚引くと防御＋3（毎ターン1回）'},
    TaxDeduction:{name:'Tax Deduction',rank:'R',icon:'📑',effect:'邪魔カードを正解して消滅させるたびにHP＋3'},
    ShareholderTicket:{name:'Shareholder Ticket',rank:'R',icon:'🎟',effect:'ショップのすべての買い物が20％引き'},
    QualityControl:{name:'Quality Control',rank:'R',icon:'✓',effect:'2問連続正解で防御＋5（毎ターン1回）'},
    GoldenLedger:{name:'Golden Ledger',rank:'SR',icon:'📔',effect:'異なる3種類のカードで正解するとAP＋1（毎ターン1回）'},
    MonopolyCrown:{name:'Monopoly Crown',rank:'SR',icon:'♛',effect:'各戦闘の最初の攻撃のダメージが2倍'},
    InfiniteWarehouse:{name:'Infinite Warehouse',rank:'SR',icon:'🏭',effect:'カード消滅時に1枚ドロー・防御＋5（毎ターン1回）'},
    MasterAbacus:{name:'Master Abacus',rank:'SR',icon:'🏅',effect:'1ターンに5枚使用するとAP＋3（毎ターン1回）'},
    InnovationPlan:{name:'Innovation Plan',rank:'SR',icon:'💡',effect:'強敵撃破後、報酬候補に「手持ちSKILL1枚を＋強化」を追加（この挑戦中ずっと有効）'},
    FinalBalanceSheet:{name:'Final Balance Sheet',rank:'SR',icon:'📒',effect:'防御10以上で戦闘勝利すると最大HP＋6'},
    // D1-exclusive items are obtained only from their corresponding ? events.
    LostChildTicket:{name:'迷子札の半券',rank:'R',icon:'🎫',eventOnly:true,file:'GOIMON_Lost_Child_Ticket_256.png',effect:'各戦闘で最初のスキル誤答を、次ターンの再挑戦用に山札へ戻す（APは返らない）'},
    CrackedMirror:{name:'ひび割れた姿見',rank:'R',icon:'🪞',eventOnly:true,file:'GOIMON_Cracked_Mirror_256.png',effect:'攻撃を初めて完全防御したとき、攻撃した敵へ6ダメージ（各戦闘1回）'},
    NoReturnStamp:{name:'返品不可の朱印',rank:'R',icon:'🔏',eventOnly:true,file:'GOIMON_No_Return_Stamp_256.png',effect:'各戦闘で敵が最初に得る防御を8減らす'},
    SecurityBell:{name:'防犯ゲートの鈴',rank:'R',icon:'🔔',eventOnly:true,file:'GOIMON_Security_Bell_256.png',effect:'敵のHP回復量を半減（1回あたり最大8減少）'},
    VanishingFloorMap:{name:'消えたフロア案内図',rank:'R',icon:'🗺',eventOnly:true,file:'GOIMON_Vanishing_Floor_Map_256.png',effect:'各ACT1回、未訪問の非戦闘マスを別の種類へランダム変更'},
    FinalSettlementSeal:{name:'最後の精算印',rank:'SR',icon:'♥',eventOnly:true,file:'GOIMON_Final_Settlement_Seal_256.png',effect:'敗北するダメージを一度だけHP1で耐える（挑戦中1回）'},
    TomorrowClaimSlip:{name:'明日の引取札',rank:'R',icon:'☂',eventOnly:true,effect:'各戦闘の2ターン目開始時に防御＋7'},
    UndeliveredReply:{name:'届かなかった返事',rank:'R',icon:'✉',eventOnly:true,effect:'各戦闘1回、HP半分以下でターンを終えたら次ターンHP＋8'},
    ClosingTicketHole:{name:'塞がる切符穴',rank:'SR',icon:'🎟',eventOnly:true,effect:'各戦闘1回、最初に正解して使った特殊SKILLを山札の一番上に戻す'}
  };
  function artifactPicture(id){
    const item=artifacts[id];if(!item)return '';
    if(!item.file&&item.eventOnly&&state.dungeon===2)return `<span class="artifact-symbol station-artifact-icon" aria-hidden="true">${item.icon}</span>`;
    const file=item.file||(id==='FIFOBox'?'GOIMON_FIFO_Box_v2_256.png':`GOIMON_${item.name.replace(/\s+/g,'_')}_256.png`);
    return `<img class="artifact-symbol artifact-image" src="images/artifacts/${file}" width="64" height="64" alt="" decoding="async">`;
  }
  const artifactRanks={treasure:[65,30,5],elite:[50,45,5],boss:[0,80,20],shop:[50,40,10],event:[50,40,10]};
  const artifactPrice=id=>({N:40,R:75,SR:120})[artifacts[id]?.rank]||60;
  function artifactRoll(source,exclude=[]){
    const available=Object.keys(artifacts).filter(id=>!artifacts[id].eventOnly&&!hasArtifact(id)&&!exclude.includes(id));
    if(!available.length)return null;
    const weights=artifactRanks[source]||artifactRanks.treasure;const roll=Math.random()*100;
    const rank=roll<weights[0]?'N':roll<weights[0]+weights[1]?'R':'SR';
    const candidates=available.filter(id=>artifacts[id].rank===rank);
    const allowed=available.filter(id=>weights[['N','R','SR'].indexOf(artifacts[id].rank)]>0);
    return random(candidates.length?candidates:allowed);
  }
  const enemySets = [
    [{kind:'attacker',name:'石ころファング',hp:45,attack:7,icon:'🐺'}],
    [{kind:'tank',name:'岩甲のまもり手',hp:59,attack:8,icon:'🪨'}],
    [{kind:'attacker',name:'森のツメ',hp:38,attack:6,icon:'🐾'},{kind:'support',name:'いやしの芽',hp:29,attack:4,icon:'🌱'}],
    [{kind:'charger',name:'雷角のけもの',hp:68,attack:10,icon:'⚡'}],
    [{kind:'attacker',name:'石ころファング',hp:42,attack:7,icon:'🐺'},{kind:'tank',name:'岩甲のまもり手',hp:50,attack:7,icon:'🪨'}]
  ];
  // Each ACT has one named boss.
  // Encounter scaling adds 16 HP and 1 attack at the boss floor, plus 9 HP / 1 attack per ACT after the first.
  const bossMonsters={
    1:{kind:'boss',bossId:'hodaka',name:'ラーメン魔人HODAKA',hp:147,attack:12,icon:'🍜'},
    2:{kind:'boss',bossId:'riki',name:'熱血簿記RIKI',hp:180,attack:14,icon:'📒'},
    3:{kind:'boss',bossId:'mika',name:'女社長MIKA',hp:220,attack:17,icon:'👑'}
  };
  // A separate boss roster ensures the station never reuses the department-store bosses.
  const stationBossMonsters={
    1:{kind:'boss',bossId:'nakajima',name:'LOST & FOUND NAKAJIMA',hp:184,attack:12,icon:'🧳'},
    2:{kind:'boss',bossId:'rei',name:'冷酷検札官REI',hp:195,attack:13,icon:'🎫'},
    3:{kind:'boss',bossId:'yoshi',name:'忘却車掌YOSHI',hp:266,attack:16,icon:'🚂'}
  };
  const bossForAct=()=>state.dungeon===2?stationBossMonsters[state.act]:bossMonsters[state.act];
  const ENEMY_ROLES={attacker:'突撃',tank:'鉄壁',support:'回復',charger:'蓄力',sentinel:'守護',conductor:'指揮',counter:'反応',inflator:'増幅',breaker:'取締',disruptor:'妨害',trickster:'変則',variable:'変化',swarm:'連打',leech:'吸収',inventory:'在庫',sapper:'防御値下げ',exchange:'等価交換',taxer:'徴収',boss:'ボス'};
  Object.assign(ENEMY_ROLES,{d2_gate:'改札',d2_stock:'在庫',d2_slip:'連撃',d2_change:'釣銭',d2_settle:'精算',d2_delivery:'守護',d2_speaker:'拡声',d2_clock:'蓄力',d2_drunk:'変則',d2_interest:'利息',d2_guillotine:'切断',d2_auction:'競売',d2_kiosk:'終売',d2_bump:'反射'});
  const encounterPool = [
    {type:'突撃',icon:'⚔',desc:'攻撃が中心。短期決戦向き',enemies:[{kind:'attacker',name:'石ころファング',hp:45,attack:7,icon:'🐺'}]},
    {type:'鉄壁',icon:'⬡',desc:'防御を固める敵。貫通や連続攻撃が有効',enemies:[{kind:'tank',name:'岩甲のまもり手',hp:55,attack:8,icon:'🪨'}]},
    {type:'連携',icon:'✚',desc:'回復役と攻撃役の2体。狙う順番が重要',enemies:[{kind:'attacker',name:'森のツメ',hp:36,attack:6,icon:'🐾'},{kind:'support',name:'いやしの芽',hp:28,attack:4,icon:'🌱'}]},
    {type:'溜め',icon:'ϟ',desc:'大技を予告。防御のタイミングが鍵',enemies:[{kind:'charger',name:'雷角のけもの',hp:60,attack:9,icon:'⚡'}]},
    {type:'群れ',icon:'☄',desc:'2体が攻撃。全体攻撃が有効',enemies:[{kind:'attacker',name:'森のツメ',hp:37,attack:6,icon:'🐾'},{kind:'attacker',name:'石ころファング',hp:37,attack:6,icon:'🐺'}]},
    {type:'守護連携',icon:'🛡',desc:'守護役が仲間に防御を付与。先に守護役を倒すか考えよう',enemies:[{kind:'sentinel',name:'苔のガーディアン',hp:44,attack:6,icon:'🛡️'},{kind:'attacker',name:'森のツメ',hp:39,attack:7,icon:'🐾'}]},
    {type:'指揮連携',icon:'✷',desc:'指揮役がいる間、味方の攻撃が強くなる',enemies:[{kind:'conductor',name:'森の指揮者',hp:34,attack:4,icon:'🎼'},{kind:'charger',name:'雷角のけもの',hp:47,attack:8,icon:'⚡'}]},
    {type:'反応',icon:'◉',desc:'こちらの防御が厚いと攻撃方法を変える',enemies:[{kind:'counter',name:'見透かすフクロウ',hp:49,attack:7,icon:'🦉'}]},
    {type:'防御突破',icon:'⚔',desc:'守護役と反応役。守るだけでは危険',enemies:[{kind:'sentinel',name:'苔のガーディアン',hp:39,attack:5,icon:'🛡️'},{kind:'counter',name:'見透かすフクロウ',hp:41,attack:7,icon:'🦉'}]}
  ];
  // The 11 normal monsters and six elites are the actual generated encounter roster.
  // These role tags are intentionally reusable: mixed formations use the same AI.
  const normalMonsters=[
    {kind:'attacker',name:'そろばん小僧',hp:42,attack:8,icon:'🧮'},
    {kind:'conductor',name:'仕訳じじい',hp:37,attack:5,icon:'📒'},
    {kind:'tank',name:'減価償却ゾンビ',hp:56,attack:7,icon:'🧟'},
    {kind:'variable',name:'イフキツネ',hp:38,attack:6,icon:'🦊'},
    {kind:'charger',name:'ルックアップテング',hp:54,attack:8,icon:'👺'},
    {kind:'sentinel',name:'SWOT四面鬼',hp:46,attack:6,icon:'👹'},
    {kind:'support',name:'クーリングオフ雪女',hp:34,attack:5,icon:'❄'},
    {kind:'counter',name:'デフレガリガリ',hp:43,attack:7,icon:'💀'},
    {kind:'swarm',name:'サムガッパ',hp:39,attack:5,icon:'🥒'},
    {kind:'leech',name:'貸し倒れ幽霊',hp:44,attack:7,icon:'👻'},
    {kind:'inventory',name:'棚卸ぬらりひょん',hp:42,attack:5,icon:'▣'}
  ];
  const eliteMonsters=[
    {kind:'inflator',name:'インフレ入道',hp:118,attack:10,icon:'👹'},
    {kind:'breaker',name:'独禁法の番犬',hp:105,attack:11,icon:'🐕'},
    {kind:'trickster',name:'ランビトクイーン',hp:110,attack:9,icon:'♛'},
    {kind:'sapper',name:'値下げオーガ',hp:124,attack:12,icon:'👹'},
    {kind:'exchange',name:'等価交換ジョーカー',hp:114,attack:10,icon:'🃏'},
    {kind:'taxer',name:'悪徳税理士',hp:110,attack:9,icon:'📜'}
  ];
  // Dungeon 2 is intentionally independent of the department-store encounter roster.
  const stationMonsters=[
    {kind:'d2_gate',name:'改札ノッペラ',hp:56,attack:8,icon:'🚉'},
    {kind:'d2_stock',name:'棚卸百目',hp:54,attack:7,icon:'👁'},
    {kind:'d2_slip',name:'伝票ヒトダマ',hp:42,attack:5,icon:'🧾'},
    {kind:'d2_change',name:'ツリセンカラクリ',hp:58,attack:7,icon:'⚙'},
    {kind:'d2_settle',name:'精算ノロイ',hp:58,attack:8,icon:'♧'},
    {kind:'d2_delivery',name:'納品バコ',hp:66,attack:6,icon:'📦'},
    {kind:'d2_speaker',name:'コダマラッパ',hp:48,attack:6,icon:'📢'},
    {kind:'d2_clock',name:'終電ドケイ',hp:64,attack:8,icon:'⏱'}
  ];
  const stationElites=[
    {kind:'d2_drunk',name:'泥酔サラリーマン',hp:122,attack:9,icon:'🍶'},
    {kind:'d2_interest',name:'遅延利息板',hp:130,attack:9,icon:'▤'},
    {kind:'d2_guillotine',name:'切符ギロチン',hp:140,attack:10,icon:'✂'},
    {kind:'d2_auction',name:'忘れ物競売師',hp:120,attack:9,icon:'⚖'},
    {kind:'d2_kiosk',name:'終売キオスク',hp:136,attack:9,icon:'▣'},
    {kind:'d2_bump',name:'ぶつかりおばさん',hp:132,attack:10,icon:'💥'}
  ];
  const stationForbiddenPairs=new Set([
    '遅延利息板|コダマラッパ','切符ギロチン|精算ノロイ','終売キオスク|棚卸百目',
    'ぶつかりおばさん|改札ノッペラ','忘れ物競売師|納品バコ','忘れ物競売師|コダマラッパ','精算ノロイ|終電ドケイ'
  ]);
  const state = {phase:'intro',examGrade:learningGrade(),loadout:0,companionId:savedSetup.companionId||null,selectedCarrySkills:Array.isArray(savedSetup.skills)?savedSetup.skills:null,hp:START_HP,maxHp:START_HP,ap:3,apTotal:3,block:0,guardPriceCut:0,carry:0,carryOver:0,buff:1,nextPlus:0,turn:1,
    fight:0,hand:[],handDiscounts:[],handBoosts:[],handQuestions:[],deck:[],used:[],owned:[],enemies:[],selected:0,questions:0,correct:0,commandUsed:false,rewardRunId:null,rewardOwner:null,rewardClearShards:null,
    notice:'',pending:null,question:null,choiceMode:null,campNext:false,postChoice:null,route:[],routeEdges:[],routePath:[],stage:0,currentEncounter:null,
    coins:0,artifacts:[],artifactTurnUses:new Set(),artifactBattleUses:new Set(),shopStock:[],basicAttack:5,basicGuard:3,upgradeFromEvent:false,upgradeSource:null,removeOrigin:'shop',
    act:1,actFight:0,type:'nagomi',typeBoost:false,typeTurnUses:new Set(),typeBattleUses:new Set(),typeCorrectNames:new Set(),shieldPierce:0,
    dungeon:savedSetup.dungeon===2&&stage2Unlocked()?2:1,specialBoosts:[],wordQueue:[],encounterWordRange:[0,30],seenWords:[],wrongWords:[],choiceOffer:null,eliteArtifactOffer:null,choiceEvent:null,choiceSpecialOptions:null,storyDiscoveries:[],
    battleWrongQuestions:[],runWrongQuestions:[],battleReviewUsed:false,battleReviewRevived:false,reviewIndex:0,turnDamage:0,turnGuardGained:0,lastBattleArtifact:null,
    sealed:[],growUses:0,discardedTurn:0,recoveredTurn:0,correctFormats:[],turnUsedNames:[],replayUsed:false,freeReplayCard:null,cardSelection:null,chainApGained:0,momentumActive:false,momentumAttackCount:0,reserveAp:0,reserveUsed:false,
    carryAll:false,encourageHeal:0,encourageCount:0,nextGuardBlock:0,attackGuardCap:0,nextAttackApCut:0,marginCallUsed:false,attackSkillCount:0,
    artifactAttacks:0,artifactCardUses:0,artifactDraws:0,artifactCorrectStreak:0,artifactUniqueCards:[],artifactNextGuard:0,artifactCompound:0,artifactDiscountUsed:false,artifactFreeShopUsed:false,artifactActUpgrades:[],artifactMapUsedActs:[],mapEditMode:false,delayedRetryCard:null,finalSettlementUsed:false,
    battleFormatCorrect:{},battleFormatsSeen:[],battleMistakes:{}};
  const TYPE_LABELS={nagomi:'なごみ',hirameki:'ひらめき',tsumugi:'つむぎ',yomitoki:'よみとき',shirabe:'しらべ',hibiki:'ひびき',kotonoha:'ことのは'};
  const TYPE_EFFECTS={nagomi:'防御カード正解でHP＋2（1ターン1回）',hirameki:'毎戦闘最初の攻撃スキルのAP−1',tsumugi:'1ターンに異なる2種類を正解すると防御＋5',yomitoki:'大問9正解で次の攻撃は防御を5無視',shirabe:'単語正解で次の攻撃＋3',hibiki:'アクセント正解で次の攻撃＋4',kotonoha:'大問11正解で防御＋6'};
  const TYPE_BOOST_EFFECTS={nagomi:'防御カード正解でHP＋4（1ターン1回）',hirameki:'毎戦闘最初の攻撃スキルのAP−2',tsumugi:'1ターンに異なる2種類を正解すると防御＋8',yomitoki:'大問9正解で次の攻撃は防御を8無視',shirabe:'単語正解で次の攻撃＋5',hibiki:'アクセント正解で次の攻撃＋6',kotonoha:'大問11正解で防御＋9'};
  const SPECIAL_BOOSTS={maxHp:{name:'MAX HP UP',icon:'♡',effect:'最大HP＋15・HP＋15'},purify:{name:'DECK PURIFY',icon:'↶',effect:'STRIKEとGUARDを1枚ずつ削除'}};
  const maxHp=()=>state.maxHp;
  function actWordRange(act){
    const count=questionBank().words.length;
    // Preserve the original 180 / 180 / 190 distribution for the 550-word bank.
    const bounds=[0,Math.round(count*180/550),Math.round(count*360/550),count];
    return bounds.slice(act-1,act+1);
  }
  const actWordLabel=()=>{const [from,to]=actWordRange(state.act);return `No.${from+1}〜${to}`;};
  const wordRangeForFight=(act,completed,isBoss)=>{
    const [from,to]=actWordRange(act);
    const size=Math.round((to-from)/(act===3?190:180)*30);
    // Neighboring fights share about half their vocabulary; all ranges stay inside this ACT.
    const overlap=Math.round(size/2);
    if(isBoss)return [Math.max(from,from+5*size-overlap),to];
    if(completed>=5)return [from,from+5*size];
    return [Math.max(from,from+completed*size-overlap),Math.min(to,from+(completed+1)*size+overlap)];
  };
  function saveCheckpoint(){
    if(state.phase==='intro'||state.choiceMode==='complete')return;
    const keys=['battleStartHp','missionOwner','missionRecorded','rewardRunId','rewardOwner','rewardClearShards','phase','examGrade','dungeon','act','actFight','stage','route','routeEdges','routePath','currentEncounter','encounterWordRange','wordQueue','loadout','companionId','selectedCarrySkills','type','hp','maxHp','owned','coins','artifacts','basicAttack','basicGuard','typeBoost','specialBoosts','questions','correct','fight','seenWords','wrongWords','ap','apTotal','block','guardPriceCut','carry','carryOver','carryAll','buff','nextPlus','turn','hand','handDiscounts','handBoosts','handQuestions','deck','used','enemies','selected','commandUsed','shieldPierce','shopStock','shopRemoveIndex','removeOrigin','choiceMode','choiceOffer','eliteArtifactOffer','eventHistory','storyDiscoveries','choiceEvent','choiceSpecialOptions','specialSkillOffer','upgradeFromEvent','upgradeSource','battleWrongQuestions','runWrongQuestions','battleReviewUsed','battleReviewRevived','turnDamage','turnGuardGained','lastBattleArtifact','sealed','growUses','discardedTurn','recoveredTurn','correctFormats','turnUsedNames','replayUsed','freeReplayCard','chainApGained','momentumActive','momentumAttackCount','reserveAp','reserveUsed','encourageHeal','encourageCount','nextGuardBlock','attackGuardCap','marginCallUsed','attackSkillCount','artifactAttacks','artifactCardUses','artifactDraws','artifactCorrectStreak','artifactUniqueCards','artifactNextGuard','artifactCompound','artifactDiscountUsed','artifactFreeShopUsed','artifactActUpgrades','artifactMapUsedActs','delayedRetryCard','finalSettlementUsed','battleFormatCorrect','battleFormatsSeen','battleMistakes'];
    const data=Object.fromEntries(keys.map(k=>[k,state[k]]));
    data.nextAttackApCut=state.nextAttackApCut;
    for(const key of ['artifactTurnUses','artifactBattleUses','typeTurnUses','typeBattleUses','typeCorrectNames'])data[key]=[...state[key]];
    data.version=2;
    try{localStorage.setItem(RUN_SAVE_KEY,JSON.stringify(data));}catch(e){return false;}
    $('resumeBtn').hidden=false;
    return true;
  }
  function readCheckpoint(){try{const run=JSON.parse(localStorage.getItem(RUN_SAVE_KEY)||'null');if(run?.dungeon===2){
      for(const key of ['owned','hand','deck','used','sealed','selectedCarrySkills','choiceOffer'])if(Array.isArray(run[key]))run[key]=run[key].map(migrateD2SkillName);
      if(Array.isArray(run.shopStock))run.shopStock.forEach(item=>{if(item&&typeof item.key==='string')item.key=migrateD2SkillName(item.key);});
      for(const key of ['delayedRetryCard','freeReplayCard','specialSkillOffer'])if(typeof run[key]==='string')run[key]=migrateD2SkillName(run[key]);
    }
    if(run?.version===2&&Array.isArray(run.owned)&&[1,2,3].includes(run.act)&&['route','battle','choice'].includes(run.phase)&&!(run.dungeon===2&&!stage2Unlocked())&&(!run.dungeon||run.dungeon!==2||[...run.owned,...(run.hand||[]),...(run.deck||[]),...(run.used||[])].every(name=>skills[name?.replace(/\+$/,'')])) )return run;
    const old=JSON.parse(localStorage.getItem(SAVE_KEY)||'null');return old&&[2,3].includes(old.act)&&Array.isArray(old.owned)?old:null;}catch(e){return null;}}
  function clearCheckpoint(){try{localStorage.removeItem(RUN_SAVE_KEY);localStorage.removeItem(SAVE_KEY);}catch(e){}$('resumeBtn').hidden=true;}
  function resumeCheckpoint(){const data=readCheckpoint();if(!data)return;
    state.battleStartHp=data.battleStartHp??0;
    state.missionOwner=data.missionOwner??GoimonDungeonMission.owner();state.missionRecorded=!!data.missionRecorded;
    refreshCompanions();
    const pet=companions.find(c=>c.id===data.companionId)||selectedCompanion();
    if(!pet){renderSelectedCompanion();return;}
    if(data.type!==pet.type){
      data.choiceSpecialOptions=null;
      if(!TYPE_EFFECTS[pet.type])data.typeBoost=false;
    }
    data.companionId=pet.id;data.type=pet.type;
    state.companionId=pet.id;
    data.examGrade=data.examGrade===1?1:2;state.examGrade=data.examGrade;
    if(data.version!==2){const keys=['act','loadout','type','hp','maxHp','owned','coins','artifacts','basicAttack','basicGuard','typeBoost','specialBoosts','questions','correct','fight','seenWords','wrongWords'];
      for(const key of keys)if(data[key]!==undefined)state[key]=data[key];startAct();return;}
    for(const [key,value] of Object.entries(data)){if(key==='version'||key==='phase')continue;state[key]=value;}
    state.rewardRunId ||= newRunRewardId();state.rewardOwner ||= GoimonDungeonMission.owner();
    for(const group of [state.enemies,state.currentEncounter?.enemies]){
      if(Array.isArray(group))group.forEach(enemy=>{if(LEGACY_ENEMY_NAMES[enemy.name])enemy.name=LEGACY_ENEMY_NAMES[enemy.name];});
    }
    for(const key of ['artifactTurnUses','artifactBattleUses','typeTurnUses','typeBattleUses','typeCorrectNames'])state[key]=new Set(data[key]||[]);
    state.sealed=state.sealed||[];state.correctFormats=state.correctFormats||[];state.turnUsedNames=state.turnUsedNames||[];state.growUses=state.growUses||0;state.discardedTurn=state.discardedTurn||0;state.recoveredTurn=state.recoveredTurn||0;state.replayUsed=!!state.replayUsed;state.chainApGained=state.chainApGained||0;state.momentumActive=!!state.momentumActive;state.momentumAttackCount=state.momentumAttackCount||0;state.reserveAp=state.reserveAp||0;state.reserveUsed=!!state.reserveUsed;state.cardSelection=null;
    state.handDiscounts=Array.isArray(data.handDiscounts)&&data.handDiscounts.length===state.hand.length?data.handDiscounts:state.hand.map(()=>0);
    state.handBoosts=Array.isArray(data.handBoosts)&&data.handBoosts.length===state.hand.length?data.handBoosts.map(value=>Number.isInteger(value)?Math.max(0,Math.min(2,value)):0):state.hand.map(()=>0);
    state.handQuestions=Array.isArray(data.handQuestions)&&data.handQuestions.length===state.hand.length?data.handQuestions.map(q=>q&&typeof q==='object'?q:null):state.hand.map(()=>null);
    for(const key of ['encourageHeal','encourageCount','nextGuardBlock','attackGuardCap','nextAttackApCut','attackSkillCount'])state[key]=state[key]||0;
    state.carryAll=!!state.carryAll;state.marginCallUsed=!!state.marginCallUsed;
    state.runWrongQuestions=Array.isArray(data.runWrongQuestions)?data.runWrongQuestions:[...(data.battleWrongQuestions||[])];
    for(const q of [...(state.battleWrongQuestions||[]),...state.runWrongQuestions]){
      if(q.format!=='q9'||q.options?.length===4)continue;
      const {q9s,wordMeaning}=questionBank();
      const row=q9s.find(x=>x.en===q.stem&&x.answer===q.answer);
      if(row)Object.assign(q,sentenceQuestion(row,wordMeaning));
    }
    state.eventHistory=Array.isArray(data.eventHistory)?data.eventHistory:(data.choiceEvent?[data.choiceEvent]:[]);
    state.storyDiscoveries=Array.isArray(data.storyDiscoveries)?data.storyDiscoveries:state.eventHistory.map(id=>({id,act:state.act}));
    state.removeOrigin=data.removeOrigin||(data.currentEncounter?.nodeType==='rest'?'camp':'shop');
    state.guardPriceCut=state.guardPriceCut||0;
    state.apTotal=Math.max(3,state.ap,Number(state.apTotal)||0);
    for(const key of ['artifactAttacks','artifactCardUses','artifactDraws','artifactCorrectStreak','artifactNextGuard','artifactCompound'])state[key]=state[key]||0;
    state.artifactUniqueCards=state.artifactUniqueCards||[];state.artifactActUpgrades=state.artifactActUpgrades||[];state.artifactMapUsedActs=state.artifactMapUsedActs||[];state.mapEditMode=false;state.delayedRetryCard=state.delayedRetryCard||null;state.finalSettlementUsed=!!state.finalSettlementUsed;state.artifactDiscountUsed=!!state.artifactDiscountUsed;state.artifactFreeShopUsed=!!state.artifactFreeShopUsed;
    state.battleFormatCorrect=state.battleFormatCorrect||{};state.battleFormatsSeen=state.battleFormatsSeen||[];state.battleMistakes=state.battleMistakes||{};
    state.dungeon=state.dungeon===2?2:1;renderDungeonPicker();renderSelectedCompanion();renderLoadouts();state.pending=null;state.question=null;state.notice='';$('questionModal').hidden=true;$('reviewModal').hidden=true;
    if(data.phase==='battle'){setScreen('battle');renderBattle();}
    else if(data.phase==='choice')showChoice(data.choiceMode);
    else showRoute();}
  const hasArtifact=id=>state.artifacts.includes(id);
  function renderResources(){
    $('coinCount').textContent=state.coins;$('artifactCount').textContent=state.artifacts.length;
    const inventory=state.artifacts.length?state.artifacts.filter(id=>artifacts[id]).map(id=>`<div class="artifact-entry">${artifactPicture(id)}<div><strong>${artifacts[id].name} · ${artifacts[id].rank}${id==='FinalSettlementSeal'&&state.finalSettlementUsed?'（使用済み）':''}</strong><small>${artifacts[id].effect}</small></div></div>`).join(''):'<div class="artifact-empty">ARTIFACTはまだありません。</div>';
    $('artifactInventory').innerHTML=inventory+(state.typeBoost?`<div class="artifact-entry"><span class="artifact-symbol">◈</span><div><strong>TYPE BOOST：${TYPE_LABELS[state.type]}</strong><small>${TYPE_BOOST_EFFECTS[state.type]}</small></div></div>`:'');
  }
  function acquireArtifact(id){if(!artifacts[id]||hasArtifact(id))return;state.artifacts.push(id);if(state.artifacts.length>=10)awardBadge('collector');renderResources();}
  const originalSkillLabels = new Map(Object.entries(skills).map(([id,skill])=>[id,skill.label]));
  for (const [id,skill] of Object.entries(skills)) {
    skill.label = ({Attack:'STRIKE',Guard:'GUARD'})[id] || (skill.label==='不良在庫'?'JUNK':skill.label.toUpperCase());
  }
  const baseName = name => name.endsWith('+') ? name.slice(0,-1) : name;
  const getSkill = name => {const raw = skills[baseName(name)];return name.endsWith('+') ? {...raw,...raw.plus,label:raw.label+'+'} : raw;};
  const LEGACY_D2_SKILL_IDS={RetryStrike:'ArcaneShot',CorrectionGuard:'MagicShield',ComebackHeal:'HealingChant',ReviewNotes:'QuickNote',ReboundBlow:'ArcaneBlade',RecoveryWall:'AetherWall',LessonLearned:'HexBreak',RecoverySurge:'SpellCure',ResilienceBurst:'GrandArcanum'};
  const migrateD2SkillName=name=>typeof name==='string'?(LEGACY_D2_SKILL_IDS[baseName(name)]||baseName(name))+(name.endsWith('+')?'+':''):name;
  if(Array.isArray(state.selectedCarrySkills))state.selectedCarrySkills=state.selectedCarrySkills.map(migrateD2SkillName);
  // Dungeon 2 has no extra points or per-turn counters. Only actual card-question results count.
  const D2_FORMATS=['word','jaen','audio','accent','q9','q11','q12'];
  function d2SkillValues(s,boost=0){
    if(!s.d2Family)return s;
    if(s.d2Family==='spellboost'){
      const stage=s.boostStages?.[Math.min(2,Math.max(0,boost))-1];
      if(!stage)return s;
      const boosted={...s};
      for(const field of ['dmg','block','heal','draw','weaken'])if(stage[field])boosted[field]=(boosted[field]||0)+stage[field];
      if(stage.ap!==undefined)boosted.ap=Math.min(s.ap,stage.ap);
      return boosted;
    }
    const correctCount=Math.max(0,state.battleFormatCorrect?.[s.format]||0);
    // Rare/super-rare accumulation keeps growing for the whole battle; N remains capped.
    const k=s.d2Family==='accumulate'&&s.rank!=='N'?correctCount:Math.min(5,correctCount);
    const u=Math.max(1,state.battleFormatsSeen?.length||0);
    const n={...s};
    for(const field of ['dmg','block','heal']){
      n[field]=(s[field]||0)+(s[field+'PerCorrect']||0)*k+(s[field+'PerUnique']||0)*(u+(s.uniqueOffset||0));
    }
    if(s.dmgAtUnique&&u>=s.dmgAtUnique)n.dmg+=s.bonusAtUnique||0;
    if(s.halfBoost&&state.hp<=state.maxHp/2){n.dmg=Math.round(n.dmg*1.5);n.block=Math.round(n.block*1.5);}
    if((s.drawAtCorrect&&k>=s.drawAtCorrect)||(s.drawAtUnique&&u>=s.drawAtUnique))n.draw=(n.draw||0)+1;
    return n;
  }
  function recordD2CardAnswer(format,success,apCost){
    if(state.dungeon!==2||!D2_FORMATS.includes(format))return;
    if(success){
      state.battleFormatCorrect[format]=(state.battleFormatCorrect[format]||0)+1;
      if(!state.battleFormatsSeen.includes(format))state.battleFormatsSeen.push(format);
    }
  }
  function boostHandSkills(){
    if(state.dungeon!==2)return;
    state.hand.forEach((name,i)=>{
      if(skills[baseName(name)]?.d2Family==='spellboost')state.handBoosts[i]=Math.min(2,(state.handBoosts[i]||0)+1);
    });
  }
  function d2SkillDescription(s){
    if(s.d2Family==='spellboost'){
      const stageSummary=(values)=>{
        const parts=[];
        if(values.dmg)parts.push(`${values.range>=3?'全体':''}${values.dmg}ダメージ`);
        if(values.block)parts.push(`防御${values.block}`);
        if(values.heal)parts.push(`HP${values.heal}回復`);
        if(values.draw)parts.push(`${values.draw}枚ドロー`);
        if(values.weaken)parts.push(`敵の攻撃−${values.weaken}`);
        return `${values.ap}AP ${parts.join('・')}`;
      };
      return `【ことだまブースト】手札にある間、ほかのSKILLの問題に正解するたびこのカードが1段階強化（最大Lv.2） · Lv.0：${stageSummary(s)} · Lv.1：${stageSummary(d2SkillValues(s,1))} · Lv.2：${stageSummary(d2SkillValues(s,2))} · 手札を離れるとLv.0に戻る`;
    }
    const labels={adversity:'逆境',accumulate:'正解蓄積',complete:'形式コンプリート'};
    const parts=[`【${labels[s.d2Family]}】`];
    if(s.hpCost)parts.push(`自分のHP−${s.hpCost}（HP1未満にはできない）`);
    if(s.healToHalf)parts.push('HPを最大HPの半分まで回復（すでに半分以上なら回復なし）');
    for(const [field,label] of [['dmg','ダメージ'],['block','防御'],['heal','HP回復']]){
      if(!s[field]&&!s[field+'PerCorrect']&&!s[field+'PerUnique'])continue;
      let formula=String(s[field]||0);
      if(s[field+'PerCorrect'])formula+=`＋同形式正解数×${s[field+'PerCorrect']}（${s.d2Family==='accumulate'&&s.rank!=='N'?'上限なし':'最大5'}、今回含む）`;
      if(s[field+'PerUnique'])formula+=`＋${s.uniqueOffset===-1?'(正解済み形式数−1)':'正解済み形式数'}×${s[field+'PerUnique']}`;
      parts.push(`${s.range>=3&&field==='dmg'?'敵全体に':''}${formula} ${label}`);
    }
    if(s.dmgAtUnique)parts.push(`${s.dmgAtUnique}形式以上正解でダメージ＋${s.bonusAtUnique}`);
    if(s.halfBoost)parts.push(`HP半分以下なら${s.dmg&&s.block?'ダメージ・防御':s.dmg?'ダメージ':'防御'}×1.5（HP消費後に判定、四捨五入。敵のシールドは通常どおり先に減少）`);
    if(s.gainAp)parts.push(`AP＋${s.gainAp}`);
    if(s.draw)parts.push(`${s.draw}枚ドロー`);
    if(s.drawAtCorrect)parts.push(`同形式${s.drawAtCorrect}回正解で1枚ドロー`);
    if(s.drawAtUnique)parts.push(`${s.drawAtUnique}形式正解で1枚ドロー`);
    return parts.join(' · ');
  }
  const cardCost=(name,s,index=-1)=>Math.max(0,s.ap
    -(state.type==='hirameki'&&s.type==='attack'&&!['Attack','Guard'].includes(baseName(name))&&!state.typeBattleUses.has('hirameki')?(state.typeBoost?2:1):0)
    -(s.type==='attack'?state.nextAttackApCut:0)-(state.handDiscounts[index]||0));
  function onCardExhausted(){if(hasArtifact('InfiniteWarehouse')&&!state.artifactTurnUses.has('InfiniteWarehouse')){state.artifactTurnUses.add('InfiniteWarehouse');state.block+=5;draw(1);}}
  const effects = s => {if(s.d2Family)return d2SkillDescription(s);const out=[];
    if(s.dmg)out.push(`${s.range>=3?'敵全体に':s.range===2?'敵2体に':''}${s.dmg}ダメージ${s.pierce?'（防御無視）':''}`);
    if(s.block)out.push(`防御 +${s.block}`);if(s.heal)out.push(`HPを${s.heal}回復`);if(s.healPct)out.push(`最大HPの${s.healPct}%回復`);
    if(s.seedAtBlock)out.push(`使用前の防御${s.seedAtBlock}以上でSEED＋1`);
    if(s.recoveryBlock)out.push(`このターンにUSEDからカードを回収していれば防御＋${s.recoveryBlock}`);
    if(s.cancel)out.push('敵の次の攻撃を無効化');if(s.weaken)out.push(`敵の攻撃 −${s.weaken}`);
    if(s.buff)out.push('次の攻撃 ×2');if(s.nextPlus)out.push(`次の攻撃 +${s.nextPlus}`);
    if(s.draw)out.push(`${s.draw}枚ドロー`);if(s.discard)out.push(`${s.discard}枚捨てる`);
    if(s.retrieve)out.push(`USEDから${s.retrieve}枚回収${s.retrievedApCut?`・回収したカードの次の使用AP−${s.retrievedApCut}`:''}`);
    if(s.carryAll)out.push('TURNOVER：敵の攻撃後、残った防御をすべて次のターンへ');else if(s.carry)out.push(`TURNOVER：残った防御を最大${s.carry}、次のターンへ`);
    if(s.replay)out.push('USEDから1枚AP0で再使用');if(s.blockStrike)out.push(`現在の防御×${s.blockStrike}ダメージ${s.pierce?'（防御無視）':''}`);
    if(s.grow)out.push(`SEED×${s.grow}ダメージ追加・使用後にSEED＋1`);if(s.scaleGrow)out.push(`SEED×${s.scaleGrow}ダメージ追加`);
    if(s.growGain)out.push(`SEED＋${s.growGain}（この戦闘中）`);if(s.killAp)out.push('撃破時AP＋1（ターン1回）');if(s.chainAp)out.push('このターン2回目以降の攻撃でもAP＋1（撃破時と共通でターン1回）');if(s.killSplash)out.push(`撃破時、残りの敵全員に${s.killSplash}ダメージ`);
    if(s.sweepKillAp)out.push(`このスキルで1体以上撃破するとAP＋${s.sweepKillAp}（使用1回につき1回）`);
    if(s.momentum)out.push('このターン、発動後に攻撃スキルで2回正解するたびにAPを1回復。基本カードのSTRIKE・STRIKE+は対象外。');
    if(s.encourageHeal)out.push(`このターン、以降の大問12のスキルに正解するたびHP＋${s.encourageHeal}（最大${s.encourageLimit}回）`);
    if(s.nextGuardBlock)out.push(`このターン、次の防御スキルの防御＋${s.nextGuardBlock}`);
    if(s.attackGuardCap)out.push(`このターン、次の攻撃スキルで与えたHPダメージの50％を防御に変換（最大${s.attackGuardCap}）`);
    if(s.nextAttackApCut)out.push(`このターン、次の攻撃スキルのAP−${s.nextAttackApCut}`);
    if(s.gainAp)out.push(`AP＋${s.gainAp}`);
    if(s.tutor)out.push('山札からスキルを1枚選んで手札へ（そのカードの次の使用AP−1）');
    if(s.exchangeBlockAp)out.push(`防御${s.exchangeBlockAp}につきAP＋1に変換（上限なし・ターン1回）`);
    if(s.reserveAp)out.push(`TURNOVER：ターン終了時の残APを最大${s.reserveAp}、次ターンに持ち越す（ターン1回）`);
    if(s.executeHalf)out.push(`HP半分以下の敵への攻撃＋${s.executeHalf}ダメージ`);
    if(s.exhaustOnCorrect)out.push('正解でSEAL（不正解ならUSEDへ）');
    if(s.discardChoose)out.push('手札を1枚選んで捨てる');if(s.scaleDiscard)out.push(`このターン捨てた枚数×${s.scaleDiscard}ダメージ追加`);if(s.scaleRetrieve)out.push(`このターン回収した枚数×${s.scaleRetrieve}ダメージ追加`);
    if(s.sealChoose)out.push('手札1枚をSEAL（この戦闘中だけ除外）');if(s.bonusDmg)out.push(`異なる${s.formatCount}形式正解で＋${s.bonusDmg}ダメージ`);
    if(s.bonusBlock)out.push(`異なる${s.formatCount}形式正解で防御＋${s.bonusBlock}`);
    if(s.scaleUnique)out.push(`このターン使った異なるスキル数（最大5）×${s.scaleUnique}ダメージ追加`);
    if(s.scaleUsed)out.push(`USEDの枚数（最大10）×${s.scaleUsed}ダメージ追加`);
    if(s.scaleBlock)out.push('現在の防御と同じダメージを追加（防御は減らない）');
    if(s.scaleTurn)out.push(`経過ターン数×${s.scaleTurn}ダメージ追加（1ターン目は追加なし）`);
    if(s.perPriorAttackDmg)out.push(`このターン先に正解した攻撃スキル数（最大3）×${s.perPriorAttackDmg}ダメージ追加`);
    if(s.perPriorAttackBlock)out.push(`このターン先に正解した攻撃スキル数（最大3）×${s.perPriorAttackBlock}防御追加`);
    if(s.consumeBlock)out.push(`自分の防御を最大${s.consumeBlock}消費し、その2倍をダメージに追加`);
    if(s.lowHpBonus)out.push(`自分のHPが半分以下なら＋${s.lowHpBonus}ダメージ`);
    if(s.bonusBlockPerEnemy)out.push(`生存する敵1体につき防御＋${s.bonusBlockPerEnemy}`);
    if(s.drawIfGuard)out.push(`使用後に防御${s.drawIfGuard}以上なら1枚ドロー`);
    if(s.healIfGuard)out.push(`使用後に防御${s.healIfGuard}以上ならHP＋5`);
    if(s.drawIfLow)out.push('HP半分以下なら1枚ドロー');
    if(s.healIfLow)out.push(`HP半分以下ならHP＋${s.healIfLow}`);
    return out.join(' ＋ ');
  };
  // Hand cards intentionally use short labels. The question panel shows the full effect.
  const briefEffect = s => {if(s.d2Family&&s.d2Family!=='spellboost')return d2SkillDescription(s);
    const parts=[];
    if(s.dmg)parts.push(`${s.range>=3?'全体に':s.range===2?'2体に':''}${s.dmg}ダメージ${s.pierce?'（防御無視）':''}`);
    if(s.heal)parts.push(`HPを${s.heal}回復`);
    if(s.healPct)parts.push(`最大HPの${s.healPct}%回復`);
    if(s.block)parts.push(`防御 +${s.block}`);
    if(s.seedAtBlock)parts.push(`防御${s.seedAtBlock}以上でSEED＋1`);
    if(s.recoveryBlock)parts.push(`回収済みなら防御 +${s.recoveryBlock}`);
    if(s.cancel)parts.push('次の敵の攻撃を無効化');
    if(s.weaken)parts.push(`敵の攻撃 −${s.weaken}`);
    if(s.buff)parts.push('次の攻撃 ×2');
    if(s.nextPlus)parts.push(`次の攻撃 +${s.nextPlus}`);
    if(s.draw)parts.push(`${s.draw}枚引く`);
    if(s.retrieve)parts.push(`USEDから${s.retrieve}枚回収${s.retrievedApCut ? " · AP −"+s.retrievedApCut : ""}`);
    if(s.discard)parts.push(`${s.discard}枚捨てる`);
    if(s.carryAll)parts.push("TURNOVER：残り防御すべて");else if(s.carry)parts.push(`TURNOVER：防御を最大${s.carry}`);
    if(s.replay)parts.push('USEDから1枚をAP0で再使用');if(s.blockStrike)parts.push(`防御 ×${s.blockStrike}ダメージ${s.pierce?'（防御無視）':''}`);
    if(s.grow)parts.push(`追加ダメージ：SEED×${s.grow} · SEED +1`);if(s.scaleGrow)parts.push(`追加ダメージ：SEED×${s.scaleGrow}`);
    if(s.growGain)parts.push(`SEED +${s.growGain}`);if(s.killAp)parts.push('撃破でAP +1');if(s.chainAp)parts.push('2回目以降の攻撃でAP +1');if(s.killSplash)parts.push(`撃破で全体に${s.killSplash}ダメージ`);if(s.killDraw)parts.push('撃破で1枚引く');
    if(s.reserveAp)parts.push(`TURNOVER：残りAPを最大${s.reserveAp}`);
    if(s.executeHalf)parts.push(`敵HP半分以下で追加ダメージ＋${s.executeHalf}`);
    if(s.exhaustOnCorrect)parts.push('正解でSEAL');
    if(s.discardChoose)parts.push('1枚選んで捨てる');if(s.scaleDiscard)parts.push(`追加ダメージ：捨てた枚数×${s.scaleDiscard}`);if(s.scaleRetrieve)parts.push(`追加ダメージ：回収枚数×${s.scaleRetrieve}`);
    if(s.sealChoose)parts.push('手札1枚をSEAL');if(s.bonusDmg)parts.push(`${s.formatCount}形式正解で+${s.bonusDmg}ダメージ`);if(s.bonusBlock)parts.push(`${s.formatCount}形式正解で防御 +${s.bonusBlock}`);
    if(s.scaleUnique)parts.push(`追加ダメージ：使った技の種類×${s.scaleUnique}`);
    if(s.scaleUsed)parts.push(`追加ダメージ：USEDの枚数×${s.scaleUsed}`);
    if(s.consumeBlock)parts.push(`防御を最大${s.consumeBlock}消費・消費量の2倍のダメージを追加`);
    if(s.lowHpBonus)parts.push(`自分のHP半分以下で追加ダメージ＋${s.lowHpBonus}`);
    if(s.bonusBlockPerEnemy)parts.push(`敵1体につき防御 +${s.bonusBlockPerEnemy}`);
    if(s.drawIfGuard)parts.push(`防御${s.drawIfGuard}以上で1枚引く`);
    if(s.healIfGuard)parts.push(`防御${s.healIfGuard}以上でHPを5回復`);
    if(s.sweepKillAp)parts.push(`撃破でAP +${s.sweepKillAp}`);
    if(s.momentum)parts.push('攻撃スキルで2回正解 → AP +1');
    if(s.encourageHeal)parts.push(`並べ替え正解でHPを${s.encourageHeal}回復（最大${s.encourageLimit}回）`);
    if(s.nextGuardBlock)parts.push(`次の防御スキルの防御 +${s.nextGuardBlock}`);
    if(s.attackGuardCap)parts.push(`次の攻撃ダメージの半分を防御に（最大${s.attackGuardCap}）`);
    if(s.nextAttackApCut)parts.push(`次の攻撃のAP −${s.nextAttackApCut}`);
    if(s.gainAp)parts.push(`AP +${s.gainAp}`);
    if(s.tutor)parts.push('山札から1枚選ぶ・使用AP−1');
    if(s.exchangeBlockAp)parts.push(`防御${s.exchangeBlockAp}をAP1に変換`);
    if(s.scaleBlock)parts.push('現在の防御分のダメージを追加');
    if(s.scaleTurn)parts.push(`経過ターン数×${s.scaleTurn}ダメージ`);
    if(s.perPriorAttackDmg)parts.push(`先に成功した攻撃1回につき+${s.perPriorAttackDmg}ダメージ（最大3回）`);
    if(s.perPriorAttackBlock)parts.push(`先に成功した攻撃1回につき防御 +${s.perPriorAttackBlock}（最大3回）`);
    if(s.drawIfLow)parts.push('HP半分以下で1枚ドロー');
    if(s.healIfLow)parts.push(`HP半分以下でHP＋${s.healIfLow}`);
    return parts.join(' · ');
  };
  let deckFilter='all';
  const DECK_TYPES={attack:'攻撃系',guard:'防御系',heal:'回復系',tactic:'戦術系'};
  const basicCount=id=>state[id==='Attack'?'basicAttack':'basicGuard']+state.owned.filter(name=>name===id+'+').length;
  function removeBasicCard(id,upgraded=false){
    const key=id==='Attack'?'basicAttack':'basicGuard';
    if(upgraded){const index=state.owned.indexOf(id+'+');if(index>=0){state.owned.splice(index,1);return true;}}
    if(state[key]>0){state[key]--;return true;}
    const index=state.owned.indexOf(id+'+');if(index>=0){state.owned.splice(index,1);return true;}
    return false;
  }
  function deckInventory(){
    const preparing=state.phase==='intro';
    const cards=[...Array(preparing?5:state.basicAttack).fill('Attack'),...Array(preparing?3:state.basicGuard).fill('Guard'),...(preparing?LOADOUTS[state.loadout].cards:state.owned)];
    const counts=new Map();for(const name of cards)counts.set(name,(counts.get(name)||0)+1);
    return {preparing,cards,entries:[...counts].map(([name,count])=>({name,count,skill:getSkill(name)}))};
  }
  function renderDeck(){
    const {preparing,cards,entries}=deckInventory();
    const counts=Object.fromEntries(Object.keys(DECK_TYPES).map(type=>[type,cards.filter(name=>getSkill(name).type===type).length]));
    const avg=cards.length?(cards.reduce((sum,name)=>sum+getSkill(name).ap,0)/cards.length).toFixed(1):'0';
    $('deckSummary').innerHTML=`<div><strong>${cards.length}</strong><small>総枚数</small></div><div><strong>${avg}</strong><small>平均AP</small></div><div><strong>${entries.length}</strong><small>種類</small></div>`;
    $('deckTypes').innerHTML=Object.entries(DECK_TYPES).map(([type,label])=>`<span class="deck-type-count ${type}"><b>${counts[type]}</b> ${label}</span>`).join('');
    $('deckFilters').querySelectorAll('[data-deck-filter]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.deckFilter===deckFilter)));
    const visible=entries.filter(({skill})=>deckFilter==='all'||skill.type===deckFilter).sort((a,b)=>{
      const rank={SR:0,R:1,N:2,BASIC:3},type={attack:0,guard:1,heal:2,tactic:3};
      return (type[a.skill.type]-type[b.skill.type])||(rank[a.skill.rank]-rank[b.skill.rank])||a.name.localeCompare(b.name);
    });
    $('deckCards').innerHTML=visible.map(({name,count,skill:s})=>`<details class="deck-entry ${s.type}"><summary><span class="deck-ap">${s.ap}</span><span class="deck-entry-name"><strong>${escapeHtml(s.label)}</strong><small>${DECK_TYPES[s.type]} · ${s.rank}${buildFamily(name)?' · '+buildFamily(name):''}</small></span><span class="deck-entry-count">×${count}</span><span class="deck-entry-chevron">⌄</span></summary><div class="deck-entry-detail">${escapeHtml(effects(s))}<span>${escapeHtml(FMT[s.format])}</span></div></details>`).join('')||'<div class="deck-empty">該当するカードはありません。</div>';
    $('deckHint').textContent=preparing?'出撃後に獲得したSKILLもここで確認できます。':'カードをタップすると効果と問題形式を確認できます。';
  }
  function showDeck(){deckFilter='all';renderDeck();$('deckOverlay').hidden=false;}
  // Reward cards summarize one effect; the existing confirmation preview contains every condition.
  const rewardShortEffect = s => {
    // A preview should communicate the mechanic, not repeat the full formula.
    // The full, unabridged effect remains available on the confirmation screen.
    if(s.d2Family==='spellboost')return '手札で他のSKILLに正解するたび強化（最大Lv.2）';
    if(s.d2Family==='accumulate'){
      const action=s.dmg?'ダメージ':s.block?'防御':s.heal?'回復':'効果';
      return `同形式の正解を蓄積して${action}増加${s.draw?'・1枚ドロー':''}`;
    }
    if(s.d2Family==='complete'){
      const action=s.dmg?'ダメージ':s.block?'防御':s.heal?'回復':'効果';
      return `正解した問題形式が増えるほど${action}強化`;
    }
    if(s.d2Family==='adversity'&&s.halfBoost){
      const action=s.dmg?'ダメージ':'防御';
      return `HP−${s.hpCost}・HP半分以下で${action}×1.5`;
    }
    const main=[];
    if(s.dmg)main.push(`${s.range>=3?'全体 ':''}${s.dmg}ダメージ`);
    if(s.block)main.push(`防御 ${s.block}`);
    if(s.heal)main.push(`HP ${s.heal}回復`);
    if(s.healToHalf)main.push('HPを半分まで回復');
    if(s.gainAp)main.push(`AP +${s.gainAp}`);
    if(s.draw)main.push(`${s.draw}枚ドロー`);
    if(s.hpCost)main.push(`HP −${s.hpCost}`);
    return main.slice(0,2).join(' · ') || briefEffect(s).split(' ＋ ')[0];
  };
  const cardHtml = (name,idx,choice=false) => {const raw=getSkill(name),boost=choice?0:(state.handBoosts[idx]||0),s=!choice&&raw.d2Family==='spellboost'?d2SkillValues(raw,boost):raw,cost=choice?s.ap:state.freeReplayCard===name?0:cardCost(name,s,idx);const canPlay=choice || (cost<=state.ap && (!s.hpCost||state.hp>s.hpCost) && !(baseName(name)==='Command'&&state.commandUsed) && !(s.replay&&state.replayUsed) && !(s.reserveAp&&state.reserveUsed) && !(s.exchangeBlockAp&&state.marginCallUsed));
    if(choice)return `<button type="button" class="skill-card reward-skill-card ${s.type} ${s.rank==='R'||s.rank==='SR'?'rare':''}" data-reward="${escapeHtml(name)}" aria-label="${escapeHtml(s.label)}、${cost}AP、${escapeHtml(effects(s))}">
      <span class="cost">${cost}</span><span class="rank">${s.rank}</span>
      <span class="reward-card-heading"><span class="reward-card-icon" aria-hidden="true">${escapeHtml(s.icon)}</span><strong>${escapeHtml(s.label)}</strong></span>
      <span class="effect" title="${escapeHtml(effects(s))}">${escapeHtml(rewardShortEffect(s))}</span>
      <span class="format">✦ ${escapeHtml(buildFamily(name)?buildFamily(name)+' · ':'')}${escapeHtml(state.dungeon===2&&s.format==='word'?'日→英 / 音声':FMT[s.format])}</span></button>`;
    return `<button type="button" class="skill-card ${s.type} ${s.rank==='R'||s.rank==='SR'?'rare':''} ${!canPlay?'unplayable':''} ${idx===selectedHandIndex?'hand-selected':''} ${s.d2Family==='spellboost'?'spellboost-card':''}" data-card="${idx}" data-playable="${canPlay}" aria-pressed="${idx===selectedHandIndex}" aria-label="${escapeHtml(s.label)}、${cost}AP、${s.d2Family==='spellboost'?`ことだまブースト Lv.${boost}、`:''}${escapeHtml(briefEffect(s))}">
      <span class="cost">${cost}</span><span class="rank">${s.rank}</span>${s.d2Family==='spellboost'?`<span class="spell-boost-level" title="ことだまブースト Lv.${boost}/2">✦${boost}</span>`:''}<span class="glyph">${s.icon}</span><strong>${escapeHtml(s.label)}</strong>
      <span class="effect" title="${escapeHtml(briefEffect(s))}">${escapeHtml(briefEffect(s))}</span><span class="format">✦ ${state.dungeon===2&&s.format==='word'?'日→英 / 音声':FMT[s.format]}</span></button>`;};
  function renderDungeonPicker(){
    $('examGrade').value=String(state.examGrade);
    const checkpoint=readCheckpoint();
    $('resumeBtn').hidden=!checkpoint;
    if(checkpoint){
      const title=(DUNGEONS[checkpoint.dungeon]||DUNGEONS[1]).title;
      const area=Number.isInteger(checkpoint.stage)?' · エリア '+(checkpoint.stage+1):'';
      $('resumeBtn').textContent=title+'を再開（'+(checkpoint.examGrade===1?1:2)+'級 · ACT '+checkpoint.act+area+'）';
    }
    const pageCount=Math.ceil(Math.max(4,...Object.keys(DUNGEONS).map(Number))/DUNGEON_PAGE_SIZE);
    dungeonMapPage=Math.min(dungeonMapPage,pageCount-1);
    const entries=Array.from({length:DUNGEON_PAGE_SIZE},(_,i)=>dungeonMapPage*DUNGEON_PAGE_SIZE+i+1);
    $('dungeonMapPager').hidden=pageCount<=1;$('dungeonMapPage').textContent=`${dungeonMapPage+1} / ${pageCount}`;
    $('dungeonMapPrev').disabled=dungeonMapPage===0;$('dungeonMapNext').disabled=dungeonMapPage>=pageCount-1;
    $('dungeonPicker').innerHTML=entries.map(stage=>{
      const d=DUNGEONS[stage],ready=!!d&&(stage===1||stage2Unlocked());
      const active=stage===state.dungeon&&ready,number=String(stage).padStart(2,'0');
      const status=!d?'COMING SOON':!ready?'LOCKED':(statsFor(stage).clears||0)>0?'CLEARED':'OPEN';
      const statusLabel=status==='LOCKED'?`百貨店を2回クリアで解放（${statsFor(1).clears||0}/2）`:status==='COMING SOON'?'COMING SOON':status;
      const artStyle=d?.art?` style="--dungeon-image:url('${escapeHtml(d.art)}')"`:'';
      return `<button type="button" class="dungeon-map-card stage-${stage} ${active?'selected':''} ${!ready?'locked':''}" data-dungeon="${stage}" aria-pressed="${active}" aria-label="${d?escapeHtml(d.title):'未公開のダンジョン'} ${statusLabel}" ${!ready?'disabled':''}>
        <span class="map-card-art ${d?.art?'has-art':''}"${artStyle}><span class="map-card-gate" aria-hidden="true"></span><span class="map-card-art-note" aria-hidden="true">ARTWORK ${number}</span><span class="map-card-index">${number}</span></span>
        <span class="map-card-copy"><span class="map-card-headline"><strong>${d?escapeHtml(d.title):'？？？'}</strong><span class="map-card-status">${statusLabel}</span></span><small>${d?escapeHtml(d.lead):'未公開'}</small></span>
      </button>`;
    }).join('');
    const d=DUNGEONS[state.dungeon];$('dungeonEyebrow').textContent=`DUNGEON ${String(state.dungeon).padStart(2,'0')}`;$('dungeonTitle').textContent=d.title;$('dungeonLead').textContent=d.lead;
    const scene=$('intro').querySelector?.('.dungeon-scene');if(scene)scene.dataset.dungeon=String(state.dungeon);
    const sceneArt=$('dungeonSceneArt'),departureArt=d.departureArt||d.art;
    sceneArt.style?.setProperty?.('--dungeon-image',departureArt?`url("${departureArt}")`:'none');sceneArt.classList?.toggle?.('has-art',!!departureArt);
    renderRunStats();
    renderBestiarySummary();
  }
  let companions=[];
  function refreshCompanions(){
    companions=window.readDungeonCompanions?.()||[];
  }
  refreshCompanions();
  let ownedSkillIds=new Set();
  let skillInventoryReady=false;
  function refreshCarryInventory(){
    ownedSkillIds.clear();
    skillInventoryReady=false;
    const profiles=window.GOIMONProfiles;
    if(!profiles||profiles.currentAccount()!==profiles.account)return;
    try{
      const storage=window.GOIMONStorage;
      const level=String(learningGrade());
      const inventory=window.GoimonItemStore.readState(storage,level);
      const ownedNames=new Set(window.GoimonBattleCatalog.skills
        .filter(item=>inventory.owned.skills[item.id]>0)
        .map(item=>item.name.split('／')[0]));
      ownedSkillIds=new Set(Object.keys(skills).filter(id=>ownedNames.has(originalSkillLabels.get(id))));
      skillInventoryReady=true;
    }catch{ /* An unreadable inventory offers no carry-in cards. */ }
  }
  refreshCarryInventory();
  const carryChoices=()=>[...availableSkills(),...(state.dungeon===1?['Spark','Shelter']:[])].filter(id=>ownedSkillIds.has(id));
  const selectedCompanion=()=>companions.find(c=>c.id===state.companionId)||companions[0];
  const selectedCarry=()=>state.selectedCarrySkills??LOADOUTS[state.loadout].cards;
  const carryNames=()=>[...new Set(selectedCarry())].filter(id=>carryChoices().includes(id)).slice(0,3);
  function saveSetup(){storeJson(SETUP_KEY,{companionId:state.companionId,skills:state.selectedCarrySkills,dungeon:state.dungeon});}
  function companionArt(c,small=false){return c.image?`<img src="${escapeHtml(c.image)}" alt="" loading="lazy">`:`<span class="goimon-sigil ${small?'small':''}" aria-hidden="true">${escapeHtml(c.sigil||'✧')}</span>`;}
  function renderSelectedCompanion(){
    const c=selectedCompanion();
    state.companionId=c?.id||null;
    $('startBtn').disabled=!c;
    $('resumeBtn').disabled=!c;
    $('companionPickOpen').disabled=!c;
    $('signatureDetailOpen').disabled=!TYPE_EFFECTS[c?.type];
    if(!c){
      $('companionSmallArt').innerHTML='';
      $('companionName').textContent='出撃できるゴイモンがいません';
      $('companionForm').textContent='ホームで育成を始めてください。';
      $('signatureName').textContent='';
      $('introCompanionImage').hidden=true;
      $('battleCompanionImage').hidden=true;
      return;
    }
    $('companionSmallArt').innerHTML=companionArt(c,true);
    $('companionName').textContent=c.name;$('companionForm').textContent=`${TYPE_LABELS[c.type]||c.species} · ${c.form||'成長体'}`;
    $('signatureName').textContent=TYPE_EFFECTS[c.type]?`${TYPE_LABELS[c.type]}の固有特性`:'ダンジョン固有特性なし';
    const introImg=$('introCompanionImage'),battleImg=$('battleCompanionImage');
    for(const img of [introImg,battleImg]){if(c.image){img.src=c.image;img.hidden=false;}else{img.hidden=true;}}
    const stage=$('heroUnit');stage?.setAttribute?.('data-companion-type',c.type);stage?.setAttribute?.('data-sigil',c.image?'':c.sigil||'✧');stage?.classList?.toggle?.('without-art',!c.image);
    const pet=$('intro').querySelector?.('.intro-pet');if(pet){pet.setAttribute('data-sigil',c.image?'':c.sigil||'✧');pet.classList.toggle('without-art',!c.image);}
  }
  function openCompanions(){
    refreshCompanions();renderSelectedCompanion();
    $('companionRoster').innerHTML=companions.map(c=>`<button type="button" class="companion-choice ${c.id===state.companionId?'chosen':''}" data-companion="${escapeHtml(c.id)}" aria-pressed="${c.id===state.companionId}"><span class="roster-art">${companionArt(c,true)}</span><span><strong>${escapeHtml(c.name)}</strong><small>${escapeHtml(c.form)} · ${escapeHtml(TYPE_LABELS[c.type]||c.species)}</small></span><span class="choice-tick">${c.id===state.companionId?'✓':'›'}</span></button>`).join('');
    $('companionSourceNote').textContent='育成中・保存箱のゴイモン（1級・2級）';
    $('companionRoster').querySelectorAll('[data-companion]').forEach(b=>b.onclick=()=>{state.companionId=b.dataset.companion;renderSelectedCompanion();saveSetup();$('companionOverlay').hidden=true;});
    $('companionOverlay').hidden=false;
  }
  function showSignature(){const c=selectedCompanion();$('signatureTitle').textContent=c.signatureSkill?.name||`${TYPE_LABELS[c.type]}の固有SKILL`;
    $('signatureEffect').textContent=c.signatureSkill?.effect||TYPE_EFFECTS[c.type];
    $('signatureUnlockNote').textContent=c.signatureSkill?.unlockNote||`固有特性は初戦から発動します。ACTボスの報酬「TYPE BOOST」でさらに強化：${TYPE_BOOST_EFFECTS[c.type]}`;
    $('signatureOverlay').hidden=false;
  }
  function renderLoadouts(){
    const selected=carryNames();
    $('loadouts').innerHTML=[0,1,2].map(i=>{const id=selected[i],s=id&&getSkill(id);return `<button type="button" class="carry-slot ${s?'filled':'empty'}" data-carry-slot="${i}">${s?`<span class="carry-glyph">${s.icon}</span><span><strong>${escapeHtml(s.label)}</strong><small>${s.ap}AP · ${escapeHtml(FMT[s.format])}</small></span>`:`<span class="carry-plus">＋</span><span>SKILL ${String(i+1).padStart(2,'0')}</span>`}</button>`;}).join('');
    $('skillPickCount').textContent=`${selected.length}/3`;
    $('loadouts').querySelectorAll('[data-carry-slot]').forEach(b=>b.onclick=openSkills);
  }
  function renderSkillPool(){
    const selected=carryNames();$('skillSelectedCount').textContent=`${selected.length} / 3`;
    $('carryPool').innerHTML=carryChoices().map(id=>{const s=getSkill(id),active=selected.includes(id);return `<button type="button" data-carry="${escapeHtml(id)}" class="carry-option ${active?'chosen':''}" aria-pressed="${active}"><span class="carry-icon">${s.icon}</span><span><strong>${escapeHtml(s.label)} <em class="carry-ap">${s.ap} AP</em></strong><small>${escapeHtml(effects(s))}</small><span class="carry-format">${escapeHtml(FMT[s.format])} · ${s.rank}</span></span><span class="choice-tick">${active?'✓':'＋'}</span></button>`;}).join('')||'<p>持ち込めるSKILLはまだありません。</p>';
    $('carryPool').querySelectorAll('[data-carry]').forEach(b=>b.onclick=()=>{const id=b.dataset.carry,now=carryNames();if(now.includes(id))state.selectedCarrySkills=now.filter(x=>x!==id);else if(now.length<3)state.selectedCarrySkills=[...now,id];renderSkillPool();renderLoadouts();saveSetup();});
  }
  function openSkills(){refreshCarryInventory();renderLoadouts();renderSkillPool();$('skillSourceNote').textContent=skillInventoryReady?'所持しているSKILLのうち、このダンジョンに対応するものを3種類まで選べます。':'所持品を読み込めませんでした。本体の「技・装備」で所持品を確認してから開き直してください。';$('skillOverlay').hidden=false;}
  const ENEMY_GUIDE={
    attacker:['通常攻撃が中心','攻撃予告を確認して、防御か速攻を選ぼう。'],
    conductor:['仲間の攻撃を強化','複数戦なら指揮役を先に倒すと被害を抑えやすい。'],
    tank:['防御と通常攻撃を交互に使用','防御を積む前に攻めるか、防御無視のSKILLが有効。'],
    variable:['防御と強い攻撃を交互に使用','次の行動を見てターンごとに戦術を変えよう。'],
    charger:['力をためた次のターンに大技','ためるターンに攻め、次ターンに防御を用意。'],
    sentinel:['仲間へ防御を配る','守護役を先に倒して敵の連携を崩そう。'],
    support:['仲間への回復・防御支援','先に回復役を倒すと長期戦を避けられる。'],
    counter:['こちらの防御が10以上になると防御崩し','守りを積みすぎると攻撃が変化。予告を確認。'],
    swarm:['連続攻撃を織り交ぜる','連打のターンに備え、防御を残そう。'],
    leech:['定期的なHP吸収攻撃','吸収のターンは防御でダメージを止めたい。'],
    inventory:['不良在庫カードを山札に混ぜる','追加されるのは一度に最大2枚。正解して除外しよう。'],
    inflator:['ターン経過で攻撃が強くなる','戦闘が長引くほど危険。短期決戦を意識。'],
    breaker:['同じカードを2回使うと追撃','予告が出ているターンは異なるカードを使おう。'],
    trickster:['3ターンに一度、強い攻撃','強攻撃の予告に合わせて防御を組み立てよう。'],
    sapper:['3ターンごとに次ターンの防御を弱める','値下げ中は防御カードの獲得値が1枚につき−4。攻撃・回復へ切り替えるのも有効。'],
    exchange:['強い攻撃の代わりに自身にも同じダメージ','防御で耐えれば、自滅のダメージを利用できる。'],
    taxer:['定期的に強力な徴収攻撃','予告に合わせて防御するか、大技までに倒そう。']
  };
  Object.assign(ENEMY_GUIDE,{
    d2_gate:['防御を固め、同じカードの連続使用を検知','3ターン目の重複検知に注意。異なるSKILLで攻めよう。'],
    d2_stock:['不良在庫を山札に追加','不良在庫の追加ターンに一気に攻めよう。'],
    d2_slip:['二連撃と防御を切り替える','連撃は防御を用意して受けよう。'],
    d2_change:['自身のHPも消費する強い反撃','自傷するターンは守りを固めるのが有効。'],
    d2_settle:['次の防御カードの効果を減らす','防御低下中は早めに攻めるか回復を優先。'],
    d2_delivery:['味方に防御を配る','先に守護役を倒すと他の敵への攻撃が通りやすい。'],
    d2_speaker:['仲間の攻撃を常時強化','放置すると全員の攻撃が強くなる。優先して倒そう。'],
    d2_clock:['ためた後に大きな一撃','3ターン目の終電突進までに防御を準備。'],
    d2_drunk:['連撃・強打・転倒をランダムに使う','行動予告はターン中変わらない。予告を見て対応しよう。'],
    d2_interest:['利息が積み重なるほど攻撃が強化','利息は最大5段階。長期戦を避けよう。'],
    d2_guillotine:['準備の後に防御貫通攻撃','切断準備を見たら防御だけに頼らずHPも確保。'],
    d2_auction:['仲間の攻撃力と防御を支援','混成戦で必ず現れる。競売師を先に倒して連携を断とう。'],
    d2_kiosk:['防御と不良在庫の追加','カードが汚れる前に防御を削りたい。'],
    d2_bump:['防御と一時的な反射を使う','反射の予告後は攻撃カードの枚数に注意。']
  });
  const BOSS_GUIDE={
    nakajima:['忘れ物を守り、4ターン周期で大合唱を仕掛ける','「合唱の準備」の次は大問3を1問正解で回避。失敗時は34ダメージ（HP半分以下では40）。防御で軽減できる。'],
    rei:['2連撃・3連撃で圧迫し、加速後に大問11を出題する','「加速準備」の次は大問11を2問とも正解で回避。普段の連撃にも防御を用意しよう。'],
    yoshi:['防御と回復で粘り、HP半分以下で攻勢を強める','「発車ベル」「最終案内」の次は大問9・11・12を各1問正解で回避。HP半分以下では威力も上がる。']
  };
  // In-world profiles are distinct from combat advice: the monster book is
  // also a collection of characters, not just a list of enemy mechanics.
  const ENEMY_PROFILES={
    'ラーメン魔人HODAKA':'全国津々浦々のラーメンを食べ歩く、博学なラーメン魔人。旅先では郷土資料館にも足を運び、その土地の歴史を調べるのが楽しみ。おすすめの一杯を尋ねると、なぜその町にその味が根づいたのかまで教えてくれる。',
    '熱血簿記RIKI':'野球と簿記の二刀流を貫く熱血教師。グラウンドではバットを振り、教室では赤ペンを握る。ノックの最後の一球にも、放課後に生徒が持ってきた仕訳の一問にも、いつだって全力で付き合う。',
    '女社長MIKA':'世界を股にかける、やり手の国際経営者。海外の取引先との商談をまとめると、間髪入れずに各売り場へ指示を飛ばす。百貨店の最上階に決裁待ちの書類がたまらないのは、彼女の判断がとにかく速いからだ。',
    'そろばん小僧':'使い込まれたそろばんに魂が宿った、ちょっと生意気な計算妖怪。珠をはじく音が聞こえたら、今日も誰かの帳簿を勝手に検算している。',
    '仕訳じじい':'何百年も帳簿をつけ続ける、経理の世界の古参妖怪。借方と貸方がぴたりと合う瞬間だけ、こわばった顔が満足そうにゆるむ。',
    '減価償却ゾンビ':'長く働きすぎて、すっかりくたびれた元経理担当。服も体もボロボロなのに、電卓だけは決して手放さない。',
    'イフキツネ':'「もしも」を考えるのが大好きな、ずる賢いキツネ。正解と不正解の札を使い分け、相手の選択をこっそり試してくる。',
    'ルックアップテング':'巨大な一覧表を持ち歩く、調べもの好きの天狗。長い鼻で表をなぞれば、どんな数字もたちまち見つけ出すという。',
    'SWOT四面鬼':'強み・弱み・機会・脅威をそれぞれ別の顔で語る四面の鬼。四つの意見がまとまる日はめったにないが、そのぶん観察眼は鋭い。',
    'クーリングオフ雪女':'冷たい風と一緒に現れる、契約書を抱えた雪女。熱くなって交わした約束も、彼女の息がかかれば一気に冷静になる。',
    'デフレガリガリ':'値札が下がるたびに少しずつやせてしまった、景気の妖怪。小さな値札を大切に持ち、安くなったものを寂しそうに見つめる。',
    'サムガッパ':'数字を集めるのが趣味の、几帳面なカッパ。川辺で拾った珠を袋にため込み、合計が増えるたびに得意げに数え直す。',
    '貸し倒れ幽霊':'返ってこないお金への未練から生まれた、帳簿を抱える幽霊。古い台帳のページをめくっては、消えた売掛金の行方を探している。',
    '棚卸ぬらりひょん':'閉店後の倉庫にいつの間にか現れる、在庫調査の妖怪。棚の奥の売れ残りまで見逃さず、静かにチェックをつけて回る。',
    'インフレ入道':'物の値段が上がるほど体まで膨らむ、巨大な赤い入道。大きな腹はすでに限界に見えるが、本人はまだまだ成長するつもりらしい。',
    '独禁法の番犬':'市場の門を守る三つ首の番犬。三つの頭がそれぞれ別の方向を見張り、ひとりじめをたくらむ者を決して見逃さない。',
    'ランビトクイーン':'大きなサイコロで運命を決める、気まぐれな女王。次に何が起こるかは女王自身にもわからず、その偶然さえ楽しんでいる。',
    '値下げオーガ':'巨大な値札のこん棒を振り回す、乱暴な赤鬼。「もっと安く！」が口ぐせで、手にした値札は叩くたびにぼろぼろになる。',
    '等価交換ジョーカー':'赤いハートと青い盾を天秤のように扱う道化師。何かを得るには何かを差し出すという独自のルールで、危険な取引を持ちかける。',
    '悪徳税理士':'口のうまさと計算の速さを自慢する、うさんくさい税理士の妖怪。立派な電卓と重そうな金貨袋を見せびらかし、怪しい話を持ちかける。'
  };
  Object.assign(ENEMY_PROFILES,{
    '改札ノッペラ':'顔のない改札妖怪。通り抜けた客の動きを静かに見張り、同じ手順を踏む者を捕まえる。',
    '棚卸百目':'たくさんの目で列車と店の在庫を数え続ける、歩く棚。数え終わらない品物を押しつける。',
    '伝票ヒトダマ':'伝票の束に宿る小さな火の玉。ホームを飛び回り、矢継ぎ早に体当たりする。',
    'ツリセンカラクリ':'釣銭のための機械が妖怪になったもの。自身を削ってでも勘定を合わせようとする。',
    '精算ノロイ':'閉まった精算窓口に残った呪い。手続きを遅らせ、守りの価値まで下げてしまう。',
    '納品バコ':'荷物を守り続ける箱の妖怪。仲間へ次々と頑丈な梱包を施す。',
    'コダマラッパ':'終着駅の古いスピーカーに宿った妖怪。声を響かせて他の敵を勢いづける。',
    '終電ドケイ':'最後の発車時刻だけを刻む時計妖怪。針が揃うと猛烈な勢いで突進する。',
    '泥酔サラリーマン':'昔の終電風景から生まれた、酔いどれの怪異。足取りも攻撃も予測がつかない。',
    '遅延利息板':'延滞するほど数字を増やす時刻表示板。利息の数字はいつまでも消えない。',
    '切符ギロチン':'切符を切り続けた巨大な鋏の妖怪。力をためて防御ごと断ち切る。',
    '忘れ物競売師':'持ち主のいない忘れ物を売りさばく怪異。仲間を競り上げ、戦う力を高める。',
    '終売キオスク':'シャッターの下りた売店に宿る怪物。売れ残りを押しつけながら身を守る。',
    'ぶつかりおばさん':'混雑したホームを突き進む謎の乗客。ぶつかった相手の攻撃を跳ね返す。'
  });
  Object.assign(ENEMY_PROFILES,{
    'LOST & FOUND NAKAJIMA':'かつて地下駅の忘れ物取扱所で働いた、合唱好きの管理人。今ここにいるのは、YOSHIの怨念が思い出から生み出した生霊だ。廃止されたことを忘れ、誰も来ない保管所で仕事を繰り返している。',
    '冷酷検札官REI':'かつて旧駅で働いた俊敏な男性検札官の生霊。検札鋏と改札機が一体化した姿で、最終日の検札を繰り返す。切符が何度元に戻っても、仕事を終えることができない。',
    '忘却車掌YOSHI':'旧駅を心から愛した老車掌。海外での経験があり、英語の車内放送や料理も得意だった。郊外の大型モールに客を奪われ、駅が廃止されたことを受け入れられない。「賑わいを戻せば駅は復活する」という執着が怨念となり、YOSHI本人を乗っ取った。口癖は「じゃかあしい！」と「かんぺち！」。'
  });
  const bestiaryRoster=()=>state.dungeon===2?[...stationMonsters,...stationElites,...Object.values(stationBossMonsters)]:[...normalMonsters,...eliteMonsters,...Object.values(bossMonsters)];
  let inspectedEnemy=null;
  function renderBestiarySummary(){const roster=bestiaryRoster(),seenEnemyKinds=discoveries[state.dungeon],seen=roster.filter(e=>seenEnemyKinds.has(e.name)).length;if($('bestiarySummary'))$('bestiarySummary').textContent=`${seen}/${roster.length}`;if($('bestiaryTotal'))$('bestiaryTotal').textContent=`${seen} / ${roster.length}`;}
  function showBestiary(openDetail=false){
    const seenEnemyKinds=discoveries[state.dungeon];
    const roster=bestiaryRoster(),revealed=roster.filter(e=>seenEnemyKinds.has(e.name));
    const normalCount=state.dungeon===2?stationMonsters.length:normalMonsters.length;
    const eliteCount=state.dungeon===2?stationElites.length:eliteMonsters.length;
    if(!inspectedEnemy||!seenEnemyKinds.has(inspectedEnemy))inspectedEnemy=revealed[0]?.name||null;
    const list=$('bestiaryList'),previousScroll=list.scrollTop;
    list.innerHTML=roster.map((e,i)=>{const met=seenEnemyKinds.has(e.name),elite=i>=normalCount;
      const heading=i===0?`<div class="bestiary-group-heading"><span>通常モンスター</span><small>${normalCount}種</small></div>`:i===normalCount?`<div class="bestiary-group-heading"><span>強敵モンスター</span><small>${eliteCount}種</small></div>`:i===normalCount+eliteCount?'<div class="bestiary-group-heading"><span>ボス</span><small>3種</small></div>':'';
      const art=met?(window.enemyArt?window.enemyArt(e.kind,e.name):escapeHtml(e.icon)):'<span class="bestiary-question-mark">?</span>';
      return `${heading}<button type="button" class="bestiary-entry ${met?'met':'unknown'} ${elite?'elite':''} ${inspectedEnemy===e.name?'active':''}" aria-pressed="${met&&inspectedEnemy===e.name}" ${met?`data-bestiary="${escapeHtml(e.name)}"`:'disabled'}><span class="bestiary-thumb">${art}</span><span class="bestiary-entry-copy"><small>No.${String(i+1).padStart(2,'0')} · ${met?escapeHtml(ENEMY_ROLES[e.kind]):'未発見'}</small><strong>${met?escapeHtml(e.name):'？？？'}</strong></span><span class="bestiary-entry-chevron" aria-hidden="true">${met?'›':'·'}</span></button>`;
    }).join('');
    list.scrollTop=previousScroll;
    list.querySelectorAll('[data-bestiary]').forEach(b=>b.onclick=()=>{inspectedEnemy=b.dataset.bestiary;showBestiary(true);});
    const e=roster.find(m=>m.name===inspectedEnemy);
    if(!e){$('bestiaryDetail').innerHTML='<div class="bestiary-locked"><span>◇</span><strong>まだ出会っていない</strong><p>探索でモンスターに出会うと図鑑に記録されます。</p></div>';}
    else{const [pattern,tip]=(e.bossId&&BOSS_GUIDE[e.bossId])||ENEMY_GUIDE[e.kind]||['行動パターンを確認','敵のNEXTを見てカードを選ぼう。'];
      const number=roster.indexOf(e)+1,elite=number>normalCount;
      $('bestiaryDetail').innerHTML=`<button type="button" class="bestiary-back">〈 モンスター一覧に戻る</button><div class="bestiary-identity"><span class="bestiary-category">No.${String(number).padStart(2,'0')} · ${e.kind==='boss'?'BOSS':elite?'ELITE':'MONSTER'} · ${escapeHtml(ENEMY_ROLES[e.kind])}</span><h3>${escapeHtml(e.name)}</h3></div><div class="bestiary-profile"><div class="bestiary-portrait" role="img" aria-label="${escapeHtml(e.name)}の姿">${window.enemyArt?window.enemyArt(e.kind,e.name):escapeHtml(e.icon)}</div><section class="bestiary-lore"><h4>どんなモンスター？</h4><p>${escapeHtml(ENEMY_PROFILES[e.name]||'商業の世界からやってきた、不思議なモンスター。')}</p></section></div><div class="bestiary-guides"><section class="bestiary-guide-card"><span>行動パターン</span><p>${escapeHtml(pattern)}</p></section><section class="bestiary-guide-card tip"><span>攻略のコツ</span><p>${escapeHtml(tip)}</p></section></div>`;
      $('bestiaryDetail').querySelector('.bestiary-back').onclick=()=>{$('bestiaryOverlay').querySelector('.bestiary-dialog').classList.remove('show-detail');};
    }
    $('bestiaryOverlay').querySelector('.bestiary-dialog').classList.toggle('show-detail',openDetail);
    $('bestiaryDetail').scrollTop=0;
    renderBestiarySummary();$('bestiaryOverlay').hidden=false;
  }
  function showUsed(){
    const counts=new Map();for(const id of state.used)counts.set(id,(counts.get(id)||0)+1);
    $('usedTotal').textContent=`${state.used.length}枚`;
    $('usedList').innerHTML=[...counts].map(([name,count])=>{const s=getSkill(name);if(!s)return '';return `<details class="used-card ${s.type}"><summary><span class="used-ap">${s.ap}</span><span><strong>${escapeHtml(s.label)}</strong><small>${escapeHtml(FMT[s.format])}</small></span><b>×${count}</b><span>⌄</span></summary><p>${escapeHtml(effects(s))}</p></details>`;}).join('')||'<div class="used-empty">USEDはまだありません</div>';
    $('usedOverlay').hidden=false;
  }
  function setScreen(name){state.phase=name;if(name==='intro')refreshDeparture();$('intro').hidden=name!=='intro';$('battle').hidden=name!=='battle';$('choiceScreen').hidden=name!=='choice';$('routeScreen').hidden=name!=='route';$('runResources').hidden=name==='intro';$('storyQuickOpen').hidden=name==='intro'||state.dungeon!==2;renderResources();
    const kind=state.currentEncounter?.nodeType;
    // Map/rewards/rest use exploration music. A mixed fight with any elite uses the elite cue.
    const battleCue=kind==='boss'||state.enemies?.some(e=>e.hp>0&&e.kind==='boss')?'boss'
      :kind==='elite'||state.enemies?.some(e=>e.hp>0&&eliteMonsters.some(elite=>elite.name===e.name))?'elite':'normal';
    window.GoimonDungeonBgm?.setMode(name==='intro'?'silent':name==='battle'?battleCue:'map');
    window.scrollTo({top:0,behavior:'smooth'});}
  // Cinematics are presentation-only: gameplay and checkpoint state are committed first.
  // Players can always dismiss the current sequence, including on reduced-motion devices.
  let activeStory=null;
  function endStory(){const run=activeStory;if(!run)return;activeStory=null;if(run.timer)clearTimeout(run.timer);$('storyOverlay').hidden=true;run.onDone?.();}
  function playStory(frames,onDone){if(activeStory)endStory();
    // Lightweight test harnesses and older embeds may not include the presentation layer.
    if(!$('storyOverlay')?.dataset){onDone?.();return;}
    const run={frames,index:0,timer:null,onDone};activeStory=run;
    const paint=()=>{
      if(activeStory!==run)return;
      const frame=frames[run.index],art=$('storyArt');
      $('storyOverlay').hidden=false;$('storyOverlay').dataset.moment=frame.moment;
      art.style.setProperty('--story-image',`url("${frame.image}")`);
      $('storyEyebrow').textContent=frame.eyebrow||'GOIMON DUNGEON';
      $('storyTitle').textContent=frame.title;
      $('storyText').innerHTML=frame.lines.map(line=>`<p>${escapeHtml(line)}</p>`).join('');
      const character=$('storyCharacter');
      if(character){character.hidden=!frame.character;if(frame.character){character.src=frame.character;character.alt=frame.characterAlt||'駅で出会った人物';}}
      $('storyContinue').textContent=frame.button||(run.index===frames.length-1?'閉じる':'次へ');
      const pet=$('storyCompanion'),companion=selectedCompanion();
      pet.hidden=!frame.companion||!companion?.image;
      if(!pet.hidden){pet.src=companion.image;pet.alt=`${companion.name}と夜明け`;}
      if(frame.duration&&run.index<frames.length-1){run.timer=setTimeout(()=>{run.index++;paint();},frame.duration);}
      else if(frame.duration){run.timer=setTimeout(endStory,frame.duration);}
    };
    run.advance=()=>{
      if(activeStory!==run)return;
      if(run.timer){clearTimeout(run.timer);run.timer=null;}
      if(run.index<frames.length-1){run.index++;paint();}
      else endStory();
    };
    paint();
  }
  function showFirstNight(){
    const d=DUNGEONS[1];
    playStory([
      {moment:'prologue',image:d.art,eyebrow:'THE FIRST NIGHT',title:'真夜中の百貨店',lines:[
        '午前0時。閉店したはずの百貨店に、ぽつりと明かりがともった。',
        'ショーウィンドウの奥から、小さな声がする。「……たすけて」'
      ],button:'次へ',tapToAdvance:true},
      {moment:'prologue',image:d.departureArt,eyebrow:'THE FIRST NIGHT',title:'閉じたシャッター',lines:[
        '足を踏み入れた途端、背後のシャッターが大きな音を立てて閉まる。',
        '三つの音が、誰もいない売り場に響いた。',
        '「非常シャッターの鍵は、最上階の管理室にございます」'
      ],button:'冒険を始める',tapToAdvance:true}
    ]);
  }
  function showUnclearedEntry(attempt){
    if(attempt<=1){showFirstNight();return;}
    let lines;
    if(attempt<=4){
      lines=['三つの音。「非常シャッターの鍵は……」','この声、どこで聞いたんだろう。背後では、まだシャッターが細かく震えていた。'];
    }else if(attempt<=9){
      lines=['「最上階の管理室にございます」','口にしたのは、自分のほうだった。一拍遅れて、スピーカーの女の人が同じことを言った。'];
    }else{
      lines=['二つ目の音が鳴る。相棒がこちらを見た。','三つ目を一緒に口ずさむと、天井から同じ音が追いかけてきた。'];
    }
    playStory([{moment:'prologue',image:DUNGEONS[1].departureArt,eyebrow:'午前0時',title:'閉じたシャッター',
      lines,button:'売り場へ進む',tapToAdvance:true}]);
  }
  function showReturnNight(){
    const d=DUNGEONS[1];
    playStory([
      {moment:'prologue',image:d.dawnArt,eyebrow:'THE SECOND NIGHT',title:'お忘れ物引換票',lines:[
        '一度は朝を迎え、百貨店から脱出した。',
        'けれど、拾った「お忘れ物引換票」には、引取予定「翌日 午前0時」とある。',
        '引取場所は、どこにも書かれていない。'
      ],button:'次へ',tapToAdvance:true},
      {moment:'prologue',image:d.departureArt,eyebrow:'THE SECOND NIGHT',title:'もう一度、午前0時へ',lines:[
        '翌日の午前0時。百貨店にはまた明かりがついていた。',
        '今度は出口を探すだけでは終われない。引換票が指す「忘れ物」の正体を確かめよう。'
      ],button:'百貨店へ入る',tapToAdvance:true}
    ],()=>{
      try{localStorage.setItem(RETURN_STORY_KEY,'1');}catch(e){}
    });
  }
  function showActInterlude(act){
    const secondVisit=(statsFor(1).clears||0)===1;
    const frame=act===1?
      {moment:'act-clear',image:DUNGEONS[1].battleArt[0],eyebrow:'ACT 1 CLEAR',title:'眠らない売り場',lines:secondVisit?[
        'ラーメン魔人HODAKAが、古い地図を指さした。',
        '「昔、この百貨店の下に駅があったそうだ。郷土資料館の地図で見たんだよ」',
        '館内には、その駅へ続く道が残っているのだろうか。'
      ]:[
        'ラーメン魔人HODAKAが、道をあけた。',
        '「シャッターの非常鍵なら、最上階の管理室にあるはずだよ」',
        '売り場の明かりが、地下倉庫への階段を照らす。'
      ],button:'次へ',tapToAdvance:true}:
      {moment:'act-clear',image:DUNGEONS[1].battleArt[1],eyebrow:'ACT 2 CLEAR',title:'地下の秘密倉庫',lines:secondVisit?[
        '熱血簿記RIKIを退けると、積まれた荷物の下から古い見取り図が現れた。',
        '「旧駅貨物通路」――地下倉庫の奥へ、一本の線が伸びている。',
        '図面の端には「封鎖鍵：最上階管理室」と記されていた。'
      ]:[
        '熱血簿記RIKIが、奥の扉の前から退いた。',
        '「行くなら最後まで行け！ 非常鍵は上の管理室だ！」',
        '地下倉庫の奥には、開かない大きな鉄扉がある。今は先を急ごう。'
      ],button:'次へ',tapToAdvance:true};
    playStory([frame]);
  }
  function showFinalBossOmen(){
    const secondVisit=(statsFor(1).clears||0)===1;
    playStory([{moment:'boss-omen',image:DUNGEONS[1].battleArt[2],eyebrow:'ACT 3 · THE FINAL VAULT',title:'最上階の管理室',lines:secondVisit?[
      '女社長MIKAは、こちらの手にある引換票を見て、わずかに表情を変えた。',
      '「また、お会いしましたね。……あちらへ行くおつもりですか」',
      '「でしたら、ここで止めなければなりません」'
    ]:[
      '金庫室の扉は、触れる前にひとりでに開いた。',
      '女社長MIKAが、静かに頭を下げる。',
      '「お待ちしておりました。どうしても、とおっしゃるなら……決算を始めましょう」'
    ],button:'決戦へ進む',tapToAdvance:true}]);
  }
  function showStationEntry(){
    playStory([
      {moment:'prologue',image:STATION_ART.cargo,eyebrow:'MIDNIGHT RECORD 05',title:'扉の先の旧駅',lines:[
        '百貨店の地下倉庫で見つけた鍵が、錆びた貨物搬入口を開けた。',
        '階段の下から、もう走っていないはずの列車の音がする。',
        '「お忘れ物のお引き取りですね」――誰もいない改札から、古い構内放送が聞こえた。'
      ],button:'次へ',tapToAdvance:true},
      {moment:'prologue',image:STATION_ART.concourse,eyebrow:'THE LAST STATION',title:'帰らずの終着駅',lines:[
        '大時計は午前0時。廃止された駅の改札も売店も、今夜だけは灯っている。',
        '客の足音と発車ベルが響く。だが、振り返ってもホームに人影はなかった。',
        'あの百貨店と同じ夜が、この駅でも繰り返されている。'
      ],button:'駅へ進む',tapToAdvance:true}
    ]);
  }
  function showStationActInterlude(act){
    if(act===1)playStory([
      {moment:'station-character',image:STATION_ART.act1,character:STATION_BOSSES.nakajima?.human,characterAlt:'かつての管理人NAKAJIMA',eyebrow:'ACT 1 CLEAR',title:'忘れ物保管所の管理人',lines:[
        '傘と鞄がほどけ、怪物の中から古い制服の男が姿を現した。',
        '「私はナカジマ。……そうだ、駅はもう閉まったんでしたね」',
        '「なのに毎晩、誰かが忘れ物を取りに来ると思い込んでいました」'
      ],button:'次へ',tapToAdvance:true},
      {moment:'record-intro',image:STATION_EVENTS.lastDayPhoto,eyebrow:'THE LAST DAY',title:'笑顔の記念写真',lines:[
        'NAKAJIMAが残した写真には、若い検札係と、満面の笑顔の老車掌が写っていた。',
        '背後には百貨店の従業員たち。駅と店が、かつて賑わっていた頃の一枚だ。',
        '「ヨシさんは、駅がなくなると聞いてから、ずっと元気がありませんでした」'
      ],button:'ホームへ進む',tapToAdvance:true}
    ]);
    else if(act===2)playStory([
      {moment:'station-character',image:STATION_ART.act2,character:STATION_BOSSES.rei?.human,characterAlt:'かつての検札官REI',eyebrow:'ACT 2 CLEAR',title:'終わらない検札',lines:[
        '検札機の装甲が崩れ、眼鏡の男が鋏をおろした。',
        '「私はレイ。最後の運行の日も、検札をしていました」',
        '「切符は切っても元に戻る。……この駅が、終わった時刻に戻されているんですね」'
      ],button:'次へ',tapToAdvance:true},
      {moment:'record-intro',image:STATION_EVENTS.closureRecords,eyebrow:'THE TOWN LEFT BEHIND',title:'二つの閉鎖記事',lines:[
        '駅員室で、古い新聞と百貨店の閉店通知を発見した。',
        '郊外に大型ショッピングモールが開業し、人の流れは駅前から移っていった。',
        '客を失った百貨店と、利用者の減った駅。やがて二つとも閉鎖された。'
      ],button:'最終列車へ',tapToAdvance:true}
    ]);
  }
  function showStationBossOmen(){
    playStory([{moment:'station-character',image:STATION_ART.act3,character:STATION_BOSSES.yoshi?.battle,characterAlt:'異形の忘却車掌YOSHI',eyebrow:'ACT 3 · FINAL TRAIN',title:'忘却車掌 YOSHI',lines:[
      '午前0時。発車ベルに重なって、存在しないはずの歓声が響く。',
      '「じゃかあしい！ まだ駅は終わっとらん！ 客を呼び戻せば、また動き出すんじゃ！」',
      '老車掌の背後で黒い影が膨れ上がり、時計の針が逆回転を始めた。'
    ],button:'最後の検札へ',tapToAdvance:true}]);
  }
  function showStationDawnSequence(){
    playStory([
      {moment:'station-character',image:STATION_ART.act3,character:STATION_BOSSES.yoshi?.human,characterAlt:'満面の笑顔の老車掌YOSHI',eyebrow:'THE FINAL DEPARTURE',title:'かんぺち！',lines:[
        '黒い怨念がほどけ、YOSHIの目に静かな光が戻った。',
        '「わしは、あの賑わいさえ戻れば、駅も戻ってくると……」',
        '「なくなったものは、無理に戻さんでもええんじゃな。最後の仕事も、かんぺちにせんとのう」'
      ],button:'次へ',tapToAdvance:true},
      {moment:'dawn',image:STATION_ART.dawn,eyebrow:'THE FIRST MORNING',title:'終わった午前0時',lines:[
        '時計の針が午前0時を越える。幻の列車も、ホームの人影も、ゆっくり薄れていった。',
        '怪異が生み出していた百貨店の灯りも消える。そこに残るのは、静かな閉鎖後の街だけ。',
        '再現された賑わいが消えても、駅で過ごした日々の記憶は消えない。'
      ],button:'次へ',tapToAdvance:true},
      {moment:'complete',image:STATION_ART.dawn,eyebrow:'DUNGEON 2 · CLEAR',title:'終着駅のその先へ',lines:[
        '引換票には、いつの間にか「返却済」の朱印が押されていた。',
        '預けられていたのは、誰も手放せずにいた、駅と百貨店の最後の一日。',
        '相棒と地上へ出る。あの街に、本当の朝が訪れた。'
      ],button:'結果を見る',companion:true,tapToAdvance:true}
    ]);
  }
  function showDawnSequence(){const d=DUNGEONS[1];
    const clears=statsFor(1).clears;
    const vault=d.clearVaultArt||d.battleArt[2];
    if(clears===1){
      playStory([
        {moment:'vault',image:vault,eyebrow:'THE FINAL VAULT',title:'非常シャッターの鍵',lines:[
          '女社長MIKAが膝をつく。「……お忘れ物には、お気をつけて」',
          '開いた金庫には、非常シャッターの鍵が一本。これで外へ出られる。'
        ],button:'次へ',tapToAdvance:true},
        {moment:'dawn',image:d.dawnArt||d.art,eyebrow:'THE FIRST DAWN',title:'朝が来た',lines:[
          'シャッターを開けると、外は本物の朝だった。',
          '相棒と無事に脱出した――そのはずなのに、背後でレジの音が鳴る。'
        ],button:'次へ',tapToAdvance:true},
        {moment:'vault',image:vault,eyebrow:'LOST PROPERTY',title:'お忘れ物引換票',lines:[
          '足もとに、一枚の紙が落ちている。',
          '「お忘れ物引換票／お預かり品：1点」',
          '「引取予定：翌日 午前0時／引取場所：記載なし」',
          '「またのご来店をお待ちしております」'
        ],button:'次へ',tapToAdvance:true},
        {moment:'complete',image:d.dawnArt||d.art,eyebrow:'DUNGEON 1 · FIRST CLEAR',title:'終わらなかった夜',lines:[
          '引換票を手に入れた。もう一度百貨店をクリアすれば、忘れ物の手がかりを追える。',
          'ダンジョン2の解放まで、あと1回クリア。'
        ],button:'結果を見る',companion:true,tapToAdvance:true}
      ]);
    }else if(clears===2){
      playStory([
        {moment:'vault',image:vault,eyebrow:'THE SECOND VAULT',title:'もう一本の鍵',lines:[
          '金庫の奥で、古びた鍵が見つかった。札には「旧駅貨物搬入口」。',
          '女社長MIKAが小さく言う。「気をつけて。あの駅は、もう存在しないはずなのです」'
        ],button:'次へ',tapToAdvance:true},
        {moment:'act-clear',image:d.battleArt[1],eyebrow:'BACK TO THE BASEMENT',title:'地下倉庫へ引き返す',lines:[
          '最上階の管理室を出て、地下倉庫へ戻った。',
          '見取り図の示す場所には、錆びた貨物用の鉄扉がある。'
        ],button:'次へ',tapToAdvance:true},
        {moment:'vault',image:d.battleArt[1],eyebrow:'OLD STATION GATE',title:'封鎖された搬入口',lines:[
          '鍵を差し込むと、長い間動かなかった扉が開いた。',
          '暗闇の向こうで、列車の汽笛が響く。',
          '「お忘れ物のお引き取りですね。……ずいぶん、お待ちしておりました」'
        ],button:'次へ',tapToAdvance:true},
        {moment:'complete',image:d.departureArt,eyebrow:'DUNGEON 2 UNLOCKED',title:'帰らずの終着駅',lines:[
          'ダンジョン2への入口が開いた！',
          '次はダンジョン選択画面から向かえる。百貨店の異変の答えは、その先にある。'
        ],button:'結果を見る',companion:true,tapToAdvance:true}
      ]);
    }else{
      playStory([{moment:'complete',image:d.dawnArt||d.art,eyebrow:'DUNGEON CLEAR',title:'百貨店・追想挑戦',lines:[
        '真夜中の百貨店を再び踏破した。',
        '引換票と貨物搬入口の鍵は、すでに手に入れている。'
      ],button:'結果を見る',companion:true,tapToAdvance:true}]);
    }
  }
  const JOURNAL=[
    {id:'claim-ticket',number:'01',title:'お忘れ物引換票',condition:'百貨店を1回クリアする',unlocked:s=>(s.clears||0)>=1,
      image:DEPARTMENT_ART+'dawn.jpg',leadLines:['最初の脱出後、誰もいないレジの音が聞こえた。','足もとに落ちていたのは、見覚えのない引換票だった。'],lines:['お忘れ物引換票／お預かり品：1点','引取予定：翌日 午前0時','引取場所：記載なし','またのご来店をお待ちしております。']},
    {id:'emergency-key',number:'02',title:'非常シャッターの鍵',condition:'百貨店を1回クリアする',unlocked:s=>(s.clears||0)>=1,
      image:DEPARTMENT_ART+'vault-open.jpg',leadLines:['女社長MIKAの金庫に、非常シャッターの鍵が保管されていた。','鍵を回すとシャッターは開き、本物の朝を迎えられた。'],lines:['初めて持ち帰れたのは、引換票だけ。','金庫の奥には、ほかにも鍵を掛けた場所があるらしい。']},
    {id:'old-station-map',number:'03',title:'旧駅貨物通路の見取り図',condition:'百貨店を2回クリアする',unlocked:s=>(s.clears||0)>=2,
      image:DEPARTMENT_ART+'act2.jpg',leadLines:['二度目の調査で、地下倉庫から古い見取り図を発見した。','「旧駅貨物通路」の文字が、埃の下から浮かび上がる。'],lines:['地下倉庫の奥には、使われていない貨物搬入口がある。','図面の注記は「封鎖鍵：最上階管理室」。','百貨店の地下に、かつて駅があったのだ。']},
    {id:'cargo-gate',number:'04',title:'開いた貨物搬入口',condition:'百貨店を2回クリアする',unlocked:s=>(s.clears||0)>=2,
      image:DEPARTMENT_ART+'act2.jpg',leadLines:['二度目の金庫で手に入れた鍵は、非常シャッターの鍵ではなかった。','「旧駅貨物搬入口」の札がついている。'],lines:['地下倉庫へ戻り、錆びた鉄扉を開けた。','奥から聞こえてきたのは、列車の汽笛と誰かの声。','「お忘れ物のお引き取りですね」','扉の先は、ダンジョン2「帰らずの終着駅」へ続く。']}
  ];
  // Eight records continue the department-store records; each ACT reveals a deeper layer.
  const STATION_JOURNAL=[
    {id:'station-entry',number:'05',title:'扉の先の旧駅',condition:'ダンジョン2に初めて入る',unlocked:s=>(s.attempts||0)>=1,
      image:STATION_ART.cargo,leadLines:['百貨店で見つけた鍵は、旧駅の貨物搬入口を開けた。','引換票を握ると、誰もいない改札から古い案内放送が聞こえた。'],lines:['地図には「廃止」と記された地下駅。なのに、午前0時になると売店の灯りと発車ベルが戻る。','足音は聞こえるのに、ホームには一人もいない。','百貨店と駅は、同じ不思議な夜につながっている。']},
    {id:'station-photo',number:'06',title:'最後の日の記念写真',condition:'ダンジョン2のACT1ボスを倒す',unlocked:s=>(s.act1Bosses||0)>=1,
      image:STATION_EVENTS.lastDayPhoto,leadLines:['怪物を倒すと、忘れ物保管所の管理人NAKAJIMAの姿が現れた。','彼は最後の営業日に撮られた記念写真を差し出した。'],lines:['管理人NAKAJIMA、若い眼鏡の検札係、そして満面の笑顔の老車掌。','後ろには、百貨店の従業員たちも写っている。','「ヨシさんは、駅がなくなると聞いてから、ずっと元気がありませんでした」']},
    {id:'station-ridership',number:'07',title:'減り続けた乗客',condition:'ダンジョン2のACT1ボスを倒す',unlocked:s=>(s.act1Bosses||0)>=1,
      image:STATION_ART.concourse,leadLines:['保管所の奥に、古い駅の利用記録が残っていた。','毎月の乗客数が、少しずつ小さくなっていく。'],lines:['かつては通勤客と買い物客であふれていたホーム。','やがて昼間の列車は空席が増え、駅前の売店も営業時間を短くした。','記録の最後には「廃止決定」の朱印があった。']},
    {id:'station-punch',number:'08',title:'戻ってくる切符',condition:'ダンジョン2のACT2ボスを倒す',unlocked:s=>(s.act2Bosses||0)>=1,
      image:STATION_EVENTS.uncuttableTicket,leadLines:['検札官REIの姿に戻った男が、穴の塞がった切符を差し出した。','「最後の日の検札を、何度も繰り返していたようです」'],lines:['切符だけでなく、出発時刻も駅の明かりも、午前0時に戻されている。','ここにいる駅員たちは、過去の仕事をなぞる生霊だった。','誰かが駅の終わりを受け入れず、最後の夜を再現している。']},
    {id:'station-mall-news',number:'09',title:'駅前から消えた賑わい',condition:'ダンジョン2のACT2ボスを倒す',unlocked:s=>(s.act2Bosses||0)>=1,
      image:STATION_EVENTS.closureRecords,leadLines:['駅員室で、新聞の切り抜きと百貨店の閉店通知を見つけた。','そこには、かつての駅前の衰退が記されていた。'],lines:['郊外に大型ショッピングモールが開業し、買い物客は駅前から離れていった。','百貨店の客足が遠のき、駅の利用者も減少した。','売上も乗降客数も戻らず、やがて百貨店は閉店し、地下駅も廃止された。']},
    {id:'station-midnight',number:'10',title:'老車掌の賑わい計画',condition:'ダンジョン2のACT3ボスを倒す',unlocked:s=>(s.act3Bosses||0)>=1,
      image:STATION_EVENTS.closureRecords,leadLines:['車掌室に、YOSHIが何度も書き直した手帳が残っていた。','廃止の文字の上には、震える字で「まだ終わらん」とある。'],lines:['「百貨店に客が戻れば、駅にも人が戻る」','「もう一度賑わいを作れば、きっと駅は復活する」','駅を愛する思いは強すぎる執着になり、ついには本人を飲み込む怨念へ変わった。']},
    {id:'station-phantom',number:'11',title:'写し取られた百貨店',condition:'ダンジョン2のACT3ボスを倒す',unlocked:s=>(s.act3Bosses||0)>=1,
      image:DEPARTMENT_ART+'exterior.jpg',leadLines:['怨念は老車掌YOSHIを乗っ取り、駅の最終日を何度も再現していた。','失われた賑わいを作るために、駅前の百貨店まで写し取った。'],lines:['忘れ物保管所のNAKAJIMAも、検札官REIも、YOSHIの怨念が生み出したかつての仲間の生霊だった。','百貨店で出会った人影や妖怪も、あの夜の記憶が形になったもの。','最初に百貨店で聞こえた「たすけて」は、怨念に飲まれたYOSHI自身の声だったのかもしれない。']},
    {id:'station-morning',number:'12',title:'終わった午前0時',condition:'ダンジョン2をクリアする',unlocked:s=>(s.clears||0)>=1,
      image:STATION_ART.dawn,leadLines:['黒い影が消えると、YOSHIはかつての穏やかな老車掌に戻った。','止まっていた時計の針が、初めて午前0時を越える。'],lines:['幻の列車も、再現された百貨店の灯りも静かに消えていった。','駅も百貨店も、現実にはもう営業していない。それでも、あの日々の思い出は失われない。','「お忘れ物引換票」には、いつの間にか「返却済」の朱印が押されていた。']}
  ];
  const dungeonJournal=()=>state.dungeon===1?JOURNAL:STATION_JOURNAL;
  function journalUnlocked(){const stats=statsFor(state.dungeon);return dungeonJournal().filter(entry=>entry.unlocked(stats));}
  function renderJournalSummary(){const unlocked=journalUnlocked();const total=dungeonJournal().length;
    const summary=$('journalSummary');if(summary)summary.textContent=`${unlocked.length}/${total}`;
    const open=$('journalOpen');if(open){const unread=unlocked.some(entry=>!journalSeen.has(entry.id));open.classList?.toggle?.('has-unread',unread);open.setAttribute?.('aria-label',unread?'夜の記録：新しい物語があります':'夜の記録');}
  }
  function showJournal(){const unlocked=journalUnlocked(),stats=statsFor(state.dungeon);
    $('journalCount').textContent=`${unlocked.length} / ${dungeonJournal().length}`;
    if($('journalIntro'))$('journalIntro').textContent=state.dungeon===2
      ?'旧駅に残る8つの記録。かつての賑わいが失われた理由と、午前0時の怪異の真相をACTごとに追います。'
      :'百貨店で見つかる4つの記録。挑戦と踏破を重ねると、止まった時計の秘密が少しずつ明らかになります。';
    $('journalEntries').innerHTML=dungeonJournal().map(entry=>{const ready=entry.unlocked(stats),newItem=ready&&!journalSeen.has(entry.id);
      return `<button type="button" class="journal-entry ${ready?'unlocked':'locked'} ${newItem?'unread':''}" data-journal="${entry.id}" ${ready?'':'disabled'}><span class="journal-entry-number">${entry.number}</span><span class="journal-entry-main"><strong>${escapeHtml(ready?entry.title:'？？？？？？')}</strong><small>${escapeHtml(ready?'記録を読む':entry.condition)}</small></span><span class="journal-entry-badge">${newItem?'NEW':ready?'読む':'LOCK'}</span></button>`;
    }).join('')||'<p>このダンジョンには、まだ夜の記録がありません。</p>';
    $('journalEntries').querySelectorAll('[data-journal]').forEach(btn=>btn.onclick=()=>openJournalEntry(btn.dataset.journal));
    $('journalOverlay').hidden=false;
  }
  function openJournalEntry(id){const entry=dungeonJournal().find(item=>item.id===id&&item.unlocked(statsFor(state.dungeon)));if(!entry)return;
    journalSeen.add(id);storeJson(JOURNAL_SEEN_KEY,[...journalSeen]);renderJournalSummary();
    $('journalOverlay').hidden=true;
    playSfx('journal');
    playStory([{moment:'record-intro',image:entry.image,eyebrow:`MIDNIGHT RECORD ${entry.number}`,title:'閉店後に残されたもの',lines:entry.leadLines,button:'次へ',tapToAdvance:true},
      {moment:'record',image:entry.image,eyebrow:`MIDNIGHT RECORD ${entry.number}`,title:entry.title,lines:entry.lines,button:'記録を閉じる',tapToAdvance:true}]);
  }
  function showLatestJournalIfNew(){const unread=journalUnlocked().filter(entry=>!journalSeen.has(entry.id));if(unread.length)openJournalEntry(unread[unread.length-1].id);}
  $('storyContinue').onclick=()=>activeStory?.advance();
  $('storyOverlay').onclick=()=>{};
  const NODE={battle:['⚔','通常戦'],elite:['☠','強敵'],event:['？','未知'],rest:['✚','休憩'],treasure:['✦','宝箱'],shop:['▣','SHOP'],boss:['🐉','ボス']};
  function makeRoute(){
    // Every complete path has 6 or 7 battles including the boss, regardless of lane.
    // SHOP is placed after the player has had time to earn COIN; other utilities stay shuffled.
    const shopFloor=random([5,6,7]);
    const remaining=shuffled([1,2,3,4,5,6,7].filter(x=>x!==shopFloor));
    const flexFloor=remaining[0],utilityFloors=new Set([shopFloor,remaining[1]]);
    const route=Array.from({length:9},(_,i)=>{
      if(i===0)return ['battle','battle','battle'];
      if(i===8)return [null,'boss',null];
      if(i===flexFloor)return shuffled(['battle','rest','event']);
      if(utilityFloors.has(i))return shuffled(i===shopFloor?['rest','treasure','shop']:['rest','treasure','event']);
      return shuffled(['battle','battle','elite']);
    });
    const edges=Array.from({length:8},(_,i)=>{
      if(i===7)return [[0,1],[1,1],[2,1]];
      return [[0,0],[1,1],[2,2],random([[1,0],[1,2]]),random([[0,1],[2,1]])];
    });
    return {route,edges};
  }
  const reachableLane=lane=>state.stage===0||state.routeEdges[state.stage-1].some(([from,to])=>from===state.routePath[state.stage-1]&&to===lane);
  const mapCanEdit=(stage,lane)=>state.phase==='route'&&stage>=state.stage&&stage<8&&['event','rest','treasure','shop'].includes(state.route[stage]?.[lane]);
  function rerollRouteNode(stage,lane){
    if(!state.mapEditMode||!hasArtifact('VanishingFloorMap')||state.artifactMapUsedActs.includes(state.act)||!mapCanEdit(stage,lane))return;
    const previous=state.route[stage][lane];
    const pool=['event','rest','treasure',...(stage>=5?['shop']:[])].filter(kind=>kind!==previous);
    state.route[stage][lane]=random(pool);
    state.artifactMapUsedActs.push(state.act);state.mapEditMode=false;
    playSfx('artifact');showRoute();flashNotice(`${artifacts.VanishingFloorMap.name}：${NODE[previous][1]} → ${NODE[state.route[stage][lane]][1]}`);
  }
  function showRoute(){setScreen('route');
    $('routeActLabel').textContent=`YOUR PATH / ACT ${state.act} / 3`;
    $('routeWordRange').textContent=state.dungeon===2
      ?`${state.examGrade}級 · 7形式の英語問題 · 単語 ${actWordLabel()}`
      :`${state.examGrade}級 · 英→日 · 単語 ${actWordLabel()}　｜　⚔ 通常戦　☠ 強敵　？ 未知　✚ 休憩　✦ 宝箱　▣ SHOP`;
    const legend=$('routeLegend');
    legend.hidden=state.dungeon!==2;
    if(!legend.hidden)legend.innerHTML=[['battle','通常戦'],['elite','強敵'],['event','イベント'],['rest','休憩'],['treasure','宝箱'],['shop','SHOP'],['boss','ボス']]
      .map(([kind,label])=>`<span class="route-legend-item" role="listitem"><span class="route-legend-icon" aria-hidden="true">${NODE[kind][0]}</span>${label}</span>`).join('');
    const pos=(i,lane)=>({x:50+100*i,y:45+75*lane});const lines=[];
    for(let i=0;i<8;i++)for(const [lane,next] of state.routeEdges[i]){const a=pos(i,lane),b=pos(i+1,next);lines.push(`<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" class="${i<state.stage&&state.routePath[i]===lane&&state.routePath[i+1]===next?'traveled':''}"/>`);}
    $('routeMap').innerHTML=`<svg class="route-lines" viewBox="0 0 900 240" preserveAspectRatio="none" aria-hidden="true">${lines.join('')}</svg>`+state.route.flatMap((col,i)=>col.map((kind,lane)=>{if(!kind)return '';const p=pos(i,lane),active=!state.mapEditMode&&i===state.stage&&reachableLane(lane),target=state.mapEditMode&&mapCanEdit(i,lane),picked=state.routePath[i]===lane&&i<state.stage;
      return `<button class="route-node ${active?'available':''} ${target?'map-edit-target':''} ${picked?'picked':''} ${i<state.stage&&!picked?'faded':''}" type="button" style="left:${p.x/9}%;top:${p.y/2.4}%" data-stage="${i}" data-lane="${lane}" ${active||target?'':'disabled'} aria-label="${i+1}段目 ${NODE[kind][1]}${target?'を変更':active?'へ進む':''}"><span>${NODE[kind][0]}</span></button>`;})).join('');
    const lanes=['上段','中段','下段'];
    const choices=state.route[state.stage].map((kind,lane)=>{
      if(!kind||!reachableLane(lane))return '';
      return `<button type="button" data-lane="${lane}">${lanes[lane]} · ${NODE[kind][1]}</button>`;
    }).join('');
    const canUseMap=hasArtifact('VanishingFloorMap')&&!state.artifactMapUsedActs.includes(state.act)&&state.route.some((col,i)=>col.some((_,lane)=>mapCanEdit(i,lane)));
    $('routeOptions').innerHTML=state.mapEditMode?`<strong>🗺 変更する「？」・休憩・宝箱・SHOPをマップから選ぼう</strong><div class="route-lanes"><button type="button" id="cancelMapEdit">変更をやめる</button></div>`:`<strong>AREA ${state.stage+1} / 9</strong><div class="route-lanes" role="group" aria-label="進める道">${choices}${canUseMap?'<button type="button" id="useFloorMap">🗺 案内図を使う · ACT1回</button>':''}</div>`;
    if(state.mapEditMode)$('cancelMapEdit').onclick=()=>{state.mapEditMode=false;showRoute();};
    else if(canUseMap)$('useFloorMap').onclick=()=>{state.mapEditMode=true;showRoute();};
    for(const container of [$('routeMap'),$('routeOptions')]){
      container.querySelectorAll('button[data-lane]:not(:disabled)').forEach(button=>{
        button.onclick=()=>state.mapEditMode?rerollRouteNode(Number(button.dataset.stage),Number(button.dataset.lane)):chooseRoute(Number(button.dataset.lane));
      });
    }
    saveCheckpoint();
  }
  function chooseRoute(lane){if(!reachableLane(lane))return;playSfx('confirm');const kind=state.route[state.stage][lane];state.routePath[state.stage]=lane;
    recordRun('depth');
    state.choiceOffer=null;state.choiceEvent=null;state.choiceSpecialOptions=null;
    state.currentEncounter={nodeType:kind};
    if(kind==='rest'){showChoice('camp');return;}
    if(kind==='treasure'){showChoice('treasure');return;}
    if(kind==='shop'){openShop();return;}
    if(kind==='event'){showChoice('event');return;}
    if(state.dungeon===2){
      const first=random(stationMonsters);
      const second=random(stationMonsters.filter(e=>e.name!==first.name&&
        !stationForbiddenPairs.has(`${first.name}|${e.name}`)&&!stationForbiddenPairs.has(`${e.name}|${first.name}`)));
      const normalPair=state.stage>=2&&Math.random()<(state.act===1?.45:state.act===2?.75:.85);
      const elite=random(stationElites);
      const elitePair=elite.kind==='d2_auction'||(state.act>=2&&Math.random()<(state.act===2?.50:.65));
      const partners=stationMonsters.filter(e=>!stationForbiddenPairs.has(`${elite.name}|${e.name}`));
      const partner=random(partners);
      const mixed=kind==='elite'&&elitePair;
      const template=kind==='boss'?[bossForAct()]:kind==='elite'?(mixed?[elite,partner]:[elite]):normalPair?[first,second]:[first];
      state.currentEncounter.wordRange=wordRangeForFight(state.act,state.actFight,kind==='boss');
      state.currentEncounter.enemies=template.map((e,i)=>{
        // ACT1 remains introductory; ACT2/3 require more of the growing deck.
        const hpScale=state.act===1?1:state.act===2?1.35:1.55;
        const attackBonus=state.act===1?0:state.act===2?4:5;
        const hp=Math.round((e.hp+state.stage*2+(state.act-1)*9)*(mixed?(i===0?.78:.85):normalPair&&kind==='battle'?.82:1)*hpScale);
        const attack=Math.max(1,Math.round((e.attack+(state.stage>=5?1:0)+(state.act-1)+attackBonus)*(mixed?(i===0?.82:.78):normalPair&&kind==='battle'?.80:1)));
        return {...e,hp,attack};
      });
      startBattle();
      if(kind==='boss'&&state.act===3)showStationBossOmen();
      return;
    }
    // Teach single-target tactics first; introduce synergistic pairs as the run advances.
    const returnVisit=state.dungeon===1 && (statsFor(1).clears||0)===1;
    const pairsAllowed=state.dungeon!==1 || returnVisit || state.act>2 || (state.act===2 && state.stage>=4);
    const mixedEligible=pairsAllowed&&state.act>=2&&(state.act===3||state.stage>=4);
    const mixedChance=state.act===3?(state.stage>=5?(kind==='elite'?.70:.25):(kind==='elite'?.38:.12)):(kind==='elite'?.45:.12);
    const mixed=mixedEligible&&kind!=='boss'&&Math.random()<mixedChance;
    const normalPool=state.act===1&&state.stage<2?normalMonsters.slice(0,5):normalMonsters;
    const first=random(normalPool);
    const second=random(normalPool.filter(e=>e.name!==first.name));
    const normalPair=pairsAllowed&&state.stage>=2&&Math.random()<(state.act===1?.55:state.act===2?.70:.80);
    const supportKinds=['support','conductor'];
    const lone=normalPair?first:supportKinds.includes(first.kind)?random(normalPool.filter(e=>!supportKinds.includes(e.kind))):first;
    const mixedMinions=normalMonsters.filter(e=>['support','sentinel','conductor','counter','inventory'].includes(e.kind));
    const hardMix=(a,b)=>(a.kind==='exchange'&&b.kind==='support')||(a.kind==='inflator'&&['support','sentinel','counter'].includes(b.kind))||(a.kind==='sapper'&&b.kind==='counter');
    const pairCandidates=eliteMonsters.flatMap(a=>mixedMinions.map(b=>({a,b}))).filter(({a,b})=>state.act===3&&state.stage>=5||!hardMix(a,b));
    const {a:elitePartner,b:normalPartner}=random(pairCandidates);
    const template=kind==='boss'?{enemies:[bossForAct()]}:mixed?{enemies:[elitePartner,normalPartner]}:kind==='elite'?{enemies:[random(eliteMonsters)]}:{enemies:normalPair?[first,second]:[lone]};
    state.currentEncounter.wordRange=wordRangeForFight(state.act,state.actFight,kind==='boss');
    const actStrength=state.act-1;
    state.currentEncounter.enemies=template.enemies.map((e,i)=>{
      const hp=Math.round((e.hp+(kind==='elite'&&!mixed?8:0)+state.stage*2+actStrength*9)*(mixed?(i===0?.78:.85):normalPair&&kind==='battle'?.82:1));
      const attack=Math.max(1,Math.round((e.attack+(kind==='elite'&&!mixed?1:0)+(state.stage>=5?1:0)+actStrength)*(mixed?(i===0?.82:.78):normalPair&&kind==='battle'?.80:1)));
      // ACT3 normal foes, including the normal half of mixed encounters, need an extra step up.
      // Elite and boss stats are intentionally unchanged by this normal-only adjustment.
      const act3Normal=state.act===3&&normalMonsters.some(m=>m.name===e.name);
      const encounterHp=act3Normal?Math.round(hp*1.18):hp;
      return {...e,hp:returnVisit?Math.round(encounterHp*1.05):encounterHp,attack:act3Normal?Math.round(attack*1.12):attack};
    });
    startBattle();
    if(state.dungeon===1&&kind==='boss'&&state.act===3)showFinalBossOmen();
  }
  function startAct(){state.stage=0;state.actFight=0;state.mapEditMode=false;const map=makeRoute();state.route=map.route;state.routeEdges=map.edges;state.routePath=[];showRoute();}
  function start(){syncDepartureGrade();refreshCarryInventory();renderLoadouts();refreshCompanions();renderSelectedCompanion();if(!selectedCompanion())return;if(state.dungeon===2&&!stage2Unlocked())return;playSfx('confirm');clearCheckpoint();state.missionOwner=GoimonDungeonMission.owner();state.missionRecorded=false;state.rewardRunId=newRunRewardId();state.rewardOwner=GoimonDungeonMission.owner();state.rewardClearShards=null;state.hp=START_HP;state.maxHp=START_HP;state.act=1;state.type=selectedCompanion().type;state.typeBoost=false;state.specialBoosts=[];
    state.owned=[...carryNames()];state.specialSkillOffer=null;state.choiceSpecialOptions=null;state.questions=0;state.correct=0;state.fight=0;state.coins=0;state.artifacts=[];state.artifactActUpgrades=[];state.artifactMapUsedActs=[];state.mapEditMode=false;state.delayedRetryCard=null;state.finalSettlementUsed=false;
    state.eventHistory=[];state.storyDiscoveries=[];state.choiceEvent=null;state.battleFormatCorrect={};state.battleFormatsSeen=[];state.battleMistakes={};
    recordRun('start');
    state.basicAttack=5;state.basicGuard=3;state.seenWords=[];state.wrongWords=[];state.battleWrongQuestions=[];state.runWrongQuestions=[];state.artifactTurnUses=new Set();state.artifactBattleUses=new Set();state.artifactDiscountUsed=false;state.artifactFreeShopUsed=false;startAct();
    if(state.dungeon===2&&statsFor(2).attempts===1)showStationEntry();
    if(state.dungeon===1){
      if(!statsFor(1).clears)showUnclearedEntry(statsFor(1).attempts);
      else if(statsFor(1).clears===1&&localStorage.getItem(RETURN_STORY_KEY)!=='1')showReturnNight();
    }}
  function draw(n){for(let i=0;i<n&&state.hand.length<MAX_HAND;i++){if(!state.deck.length){state.deck=shuffled(state.used.splice(0));}if(!state.deck.length)break;state.hand.push(state.deck.pop());state.handDiscounts.push(0);state.handBoosts.push(0);(state.handQuestions||=[])[state.hand.length-1]=null;
      if(state.phase==='battle'&&!state.battleOpeningDraw){state.artifactDraws++;if(hasArtifact('CashFlow')&&state.artifactDraws>=2&&!state.artifactTurnUses.has('CashFlow')){state.block+=3;state.artifactTurnUses.add('CashFlow');}}}}
  function pickCard(title,detail,candidates,choose,skip){
    if(!candidates.length){skip?.();return;}
    state.cardSelection={title};$('cardPickTitle').textContent=title;$('cardPickDetail').textContent=detail;
    $('cardPickOptions').innerHTML='';
    candidates.forEach(({name,index})=>{const s=getSkill(name),b=document.createElement('button');b.type='button';
      b.innerHTML=`<strong>${escapeHtml(s.label)}</strong><small>${escapeHtml(effects(s))} · ${FMT[s.format]}</small>`;
      b.onclick=()=>{state.cardSelection=null;$('cardPickModal').hidden=true;choose(name,index);renderBattle();};$('cardPickOptions').appendChild(b);});
    $('cardPickSkip').onclick=()=>{state.cardSelection=null;$('cardPickModal').hidden=true;skip?.();renderBattle();};
    $('cardPickModal').hidden=false;
  }
  function handChoices(){return state.hand.map((name,index)=>({name,index}));}
  function usedChoices(){return state.used.map((name,index)=>({name,index}));}
  // Upgraded cards stay upgraded while cycling through this battle's hand/USED/deck.
  // The next battle is rebuilt from state.owned, so FIFO never permanently upgrades a SKILL.
  const fifoUpgrade=card=>hasArtifact('FIFOBox')&&!card.endsWith('+')&&skills[baseName(card)]?.plus?card+'+':card;
  function takeUsed(count,apCut=0){
    const candidates=usedChoices().filter(x=>!['Remind','Extend','Replay','Homebound',...(apCut?['Archive']:[])].includes(baseName(x.name)));
    if(!count||!candidates.length)return;
    pickCard('USEDから回収',hasArtifact('FIFOBox')?'FIFO Box：強化可能なSKILLは、この戦闘中＋に強化':'回収するカードを選ぼう',candidates,(name,index)=>{
      const currentIndex=state.used[index]===name?index:state.used.indexOf(name);
      if(currentIndex<0)return;
      if(state.hand.length<MAX_HAND){const card=state.used.splice(currentIndex,1)[0];state.hand.push(fifoUpgrade(card));(state.handDiscounts||=[]).push(apCut);state.handBoosts.push(0);(state.handQuestions||=[])[state.hand.length-1]=null;state.recoveredTurn++;}
      if(count>1&&state.hand.length<MAX_HAND)takeUsed(count-1,apCut);
    });
  }
  function discardHand(count,drawAfter=0,seal=false){
    if(!count||!state.hand.length){if(drawAfter)draw(drawAfter);return;}
    pickCard(seal?'SEALするカード':'捨てるカード',seal?'この戦闘では戻りません':'選んだカードをUSEDに送ります',handChoices(),(name,index)=>{
      const currentIndex=state.hand[index]===name?index:state.hand.indexOf(name);
      if(currentIndex<0){if(drawAfter)draw(drawAfter);return;}
      const removed=state.hand.splice(currentIndex,1)[0];state.handDiscounts.splice(currentIndex,1);state.handBoosts.splice(currentIndex,1);(state.handQuestions||=[]).splice(currentIndex,1);if(seal){state.sealed.push(removed);onCardExhausted();}else{state.used.push(removed);state.discardedTurn++;}
      if(count>1)discardHand(count-1,drawAfter,seal);else if(drawAfter)draw(drawAfter);
    },()=>{if(drawAfter)draw(drawAfter);});
  }
  function replayUsed(){
    if(state.replayUsed)return;
    const candidates=usedChoices().filter(x=>!['Replay','Command','Remind','Extend'].includes(baseName(x.name)));
    pickCard('AP0で再使用','再使用するSKILLの問題にもう一度正解しよう',candidates,(name,index)=>{
      if(state.hand.length>=MAX_HAND)return;
      const currentIndex=state.used[index]===name?index:state.used.indexOf(name);
      if(currentIndex<0)return;
      const card=fifoUpgrade(state.used.splice(currentIndex,1)[0]);state.hand.push(card);(state.handDiscounts||=[]).push(0);state.handBoosts.push(0);(state.handQuestions||=[])[state.hand.length-1]=null;state.freeReplayCard=card;state.replayUsed=true;
      openQuestion(state.hand.length-1);
    });
  }
  const BOSS_SERIOUS_TURN=15;
  const bossLines={
    hodaka:{opening:'へい、一丁！',lowHp:'いい汗かいてきたな！',serious:'ここからは強火だ！',special:'麺がのびる前に食らいな！'},
    riki:{opening:'全力で来い！',lowHp:'ナイスバッティング！',serious:'延長戦だ。ギア上げるぞ！',special:'赤ペン一本、真剣勝負！'},
    mika:{opening:'では、商談を始めます。',lowHp:'その一手、買いましょう。',serious:'ここからは私が仕切ります。',special:'これにて、決算。'},
    nakajima:{opening:'いらっしゃいませ！ お忘れ物ですね？',lowHp:'……あれ？ 駅は、まだ開いていましたか？',serious:'みなさん、声を揃えましょう！',special:'ほら、こんなに賑やかでしょう？ お客様はまだいらっしゃいます！'},
    rei:{opening:'はい！ 乗車券！ すぐに提示してください！',lowHp:'何度でも検札します！ それが私の仕事です！',serious:'ここから一気にいくぞ！',special:'止まらない！ この駅の最終日は終わらない！'},
    yoshi:{opening:'よう来たのう！ この駅もまだ賑わっとるじゃろ！',lowHp:'もうええ！ わしが全部やったる！',serious:'じゃかあしい！ この駅は終わらせん！',special:'客を呼び戻すんじゃ！ あの百貨店も、何度でも開ける！'}
  };
  const speechLabels={opening:'開戦',lowHp:'HP残り1/3以下',serious:'本気',special:'特殊技'};
  function showBossLine(box,boss,cue){
    const key=boss.bossId+'-'+cue;
    if(box.dataset.line!==key){box.dataset.line=key;box.innerHTML=`<small>${escapeHtml(boss.name)} · ${speechLabels[cue]}</small><strong>${bossLines[boss.bossId][cue]}</strong>`;}
    box.hidden=false;
  }
  function renderBossSpeech(){
    const box=$('bossSpeech'),boss=alive().find(e=>bossLines[e.bossId]);
    if(!boss){box.hidden=true;return;}
    let cue;
    if(state.turn===1&&!boss.openingSpoken){boss.openingSpoken=true;cue='opening';}
    const stationPhase=boss.bossId==='nakajima'||boss.bossId==='rei'||boss.bossId==='yoshi';
    const serious=stationPhase?boss.hp*2<=boss.maxHp:state.turn>=BOSS_SERIOUS_TURN;
    if(serious&&!boss.seriousTurn15Spoken){boss.seriousTurn15Spoken=true;cue='serious';}
    if(!cue&&boss.hp*3<=boss.maxHp&&!boss.lowHpSpoken){boss.lowHpSpoken=true;cue='lowHp';}
    if(!cue&&((boss.bossId==='nakajima'&&(state.turn-1)%6===2)||
      (boss.bossId==='rei'&&(state.turn-1)%5===2)||
      (boss.bossId==='yoshi'&&(state.turn-1)%6===3)))cue='special';
    if(cue){boss.speechTurn=state.turn;boss.speechCue=cue;}
    if(boss.speechTurn===state.turn&&speechLabels[boss.speechCue]&&(boss.speechCue!=='serious'||serious))showBossLine(box,boss,boss.speechCue);
    else box.hidden=true;
  }
  const retryHp=()=>Math.min(state.maxHp,(state.battleStartHp||0)+10);
  function startBattle(retry=false){if(!retry){state.battleWrongQuestions=[];state.battleReviewUsed=false;state.battleReviewRevived=false;state.lastBattleArtifact=null;state.eliteArtifactOffer=null;}
    selectedHandIndex=-1;
    state.enemies=state.currentEncounter.enemies.map((e,i)=>({...e,id:i,maxHp:e.hp,shield:0,canceled:false,weak:0}));
    state.encounterWordRange=state.currentEncounter.wordRange;
    state.wordQueue=shuffled(questionBank().words.slice(...state.encounterWordRange));
    state.selected=0;state.deck=shuffled([...Array(state.basicAttack).fill('Attack'),...Array(state.basicGuard).fill('Guard'),...state.owned.map(name=>state.artifactActUpgrades?.includes(baseName(name))&&!name.endsWith('+')?name+'+':name)]);
    state.used=[];state.hand=[];state.delayedRetryCard=null;state.handDiscounts=[];state.handBoosts=[];state.handQuestions=[];state.turn=1;state.carryOver=0;state.carryAll=false;state.block=0;state.guardPriceCut=0;state.ap=3;state.apTotal=3;state.buff=1;state.nextPlus=0;state.commandUsed=false;state.turnDamage=0;state.turnGuardGained=0;
    const seenEnemyKinds=discoveries[state.dungeon];
    for(const enemy of state.enemies){if(bestiaryRoster().some(m=>m.kind===enemy.kind&&m.name===enemy.name))seenEnemyKinds.add(enemy.name);}
    storeJson(bestiaryKey(state.dungeon),[...seenEnemyKinds]);renderBestiarySummary();
    state.sealed=[];state.growUses=0;state.discardedTurn=0;state.recoveredTurn=0;state.correctFormats=[];state.turnUsedNames=[];state.replayUsed=false;state.freeReplayCard=null;state.chainApGained=0;state.momentumActive=false;state.momentumAttackCount=0;state.reserveAp=0;state.reserveUsed=false;state.battleFormatCorrect={};state.battleFormatsSeen=[];state.battleMistakes={};state.cardSelection=null;$('cardPickModal').hidden=true;
    state.encourageHeal=0;state.encourageCount=0;state.nextGuardBlock=0;state.attackGuardCap=0;state.nextAttackApCut=0;state.marginCallUsed=false;state.attackSkillCount=0;
    state.artifactAttacks=0;state.artifactCardUses=0;state.artifactDraws=0;state.artifactCorrectStreak=0;state.artifactUniqueCards=[];state.artifactCompound=0;state.artifactNextGuard=0;
    state.artifactTurnUses=new Set();state.artifactBattleUses=new Set();state.typeTurnUses=new Set();state.typeBattleUses=new Set();state.typeCorrectNames=new Set();state.shieldPierce=0;
    if(hasArtifact('IronShield'))state.block+=5;
    if(!retry){
      if(hasArtifact('VitalDrop'))state.hp=Math.min(state.maxHp,state.hp+3);
      state.battleStartHp=state.hp;
    }
    state.notice='';state.phase='battle';state.battleOpeningDraw=true;draw(5+(hasArtifact('LuckyHand')?1:0)+(hasArtifact('ForecastAI')?2:0));state.battleOpeningDraw=false;state.artifactDraws=0;setScreen('battle');renderBattle();}
  function intent(e,turn=state.turn){
    const result=baseIntent(e,turn);
    // Long fights should demand more than repeatedly playing guard/heal cards.
    const lateStation=state.dungeon===2&&state.act>=2;
    const pressure=lateStation
      ?Math.min(state.act===2?12:15,Math.max(0,turn-(state.act===2?5:4))*(state.act===2?2:3))
      :Math.min(8,Math.max(0,turn-6));
    if(!pressure)return result;
    const replaceDamage=(label,original,boosted)=>label.replace(new RegExp(`(^|\\D)${original}(?!\\d)`),(_,prefix)=>prefix+boosted);
    if(result.attack){
      const attack=result.attack+pressure;
      return {...result,attack,label:replaceDamage(result.label,result.attack,attack)};
    }
    // ACT2/3 boss specials and multi-hit moves must also become dangerous in long fights.
    if(lateStation&&result.quizAttack){
      const quizAttack=result.quizAttack+pressure;
      return {...result,quizAttack,label:replaceDamage(result.label,result.quizAttack,quizAttack)};
    }
    if(lateStation&&result.multiHit?.length){
      const hitBonus=Math.ceil(pressure/result.multiHit.length);
      const multiHit=result.multiHit.map(hit=>hit+hitBonus);
      return {...result,multiHit,label:replaceDamage(result.label,result.multiHit[0],multiHit[0])};
    }
    return result;
  }
  function baseIntent(e,turn=state.turn){
    const t=turn;
    const boosted=state.enemies.some(x=>x.hp>0&&x!==e&&x.kind==='conductor');
    const stationBoost=state.enemies.some(x=>x.hp>0&&x!==e&&x.kind==='d2_speaker')?3:0;
    const auctionBoost=state.enemies.reduce((total,x)=>total+(x.hp>0&&x!==e&&x.kind==='d2_auction'?(x.allyBoost||0):0),0);
    const a=e.attack+(boosted?4:0)+(stationBoost+auctionBoost);
    const cycle=(t-1)%3;
    if(e.kind==='d2_gate'){const duplicate=state.turnUsedNames.length>new Set(state.turnUsedNames).size;return cycle===0?{shield:8,label:'⬡ 改札封鎖：防御＋8'}:cycle===1?{attack:a,label:`⚔ 攻撃 ${a}`}:{attack:a+1+(duplicate?6:0),label:`⚔ 重複検知 ${a+1+(duplicate?6:0)}（同名カード2回で＋6）`};}
    if(e.kind==='d2_stock')return cycle===0?{junk:1,label:'▣ 不良在庫＋1枚'}:{attack:a+(cycle===1?1:3),label:`⚔ 攻撃 ${a+(cycle===1?1:3)}`};
    if(e.kind==='d2_slip')return cycle===0?{multiHit:[4,4],label:'⚔ 連撃 4×2'}:cycle===1?{shield:7,label:'⬡ 防御＋7'}:{attack:a+4,label:`⚔ 攻撃 ${a+4}`};
    if(e.kind==='d2_change')return cycle===0?{attack:a+1,label:`⚔ 攻撃 ${a+1}`}:cycle===1?{attack:a+3,selfDamage:10,shield:5,label:`♻ 攻撃${a+3}・自身HP−10・防御＋5`}:{attack:a,label:`⚔ 攻撃 ${a}`};
    if(e.kind==='d2_settle')return cycle===0?{attack:a,label:`⚔ 攻撃 ${a}`}:cycle===1?{shield:6,guardPriceCut:3,label:'▼ 防御＋6・次ターン防御−3/枚'}:{attack:a+5,label:`⚔ 精算攻撃 ${a+5}`};
    if(e.kind==='d2_delivery')return t%2?{guardAlly:12,label:'⬡ 仲間に防御＋12'}:{attack:a+2,label:`⚔ 攻撃 ${a+2}`};
    if(e.kind==='d2_speaker')return cycle===0?{shield:5,label:'📢 味方攻撃＋3・自身防御＋5'}:{attack:a+(cycle===1?1:3),label:`📢 攻撃 ${a+(cycle===1?1:3)}・味方攻撃＋3`};
    if(e.kind==='d2_clock')return cycle===0?{attack:a,label:`⚔ 攻撃 ${a}`}:cycle===1?{shield:5,label:'ϟ 終電準備：防御＋5'}:{attack:a+10,label:`ϟ 終電突進 ${a+10}`};
    if(e.kind==='d2_drunk'){
      if(t===1)return {multiHit:[5,5],label:'🍶 ふらつき連撃 5×2'};
      if(e.drunkMoveTurn!==t){const options=['multi','strong','stumble'].filter(move=>move!==e.drunkLastMove);e.drunkNextMove=random(options);e.drunkMoveTurn=t;}
      if(e.drunkNextMove==='multi')return {multiHit:[5,5],label:'🍶 ふらつき連撃 5×2'};
      if(e.drunkNextMove==='stumble')return {selfDamage:8,label:'🍶 転倒：自身HP−8・攻撃なし'};
      return {attack:a+8,label:`🍶 強打 ${a+8}`};
    }
    if(e.kind==='d2_interest'){const factor=state.act===3?3:2;return cycle===0?{interest:1,label:'⌛ 延滞利息＋1'}:cycle===1?{attack:a+factor*(e.interest||0),label:`⌛ 利息攻撃 ${a+factor*(e.interest||0)}`}:{shield:10,interest:1,label:'⌛ 防御＋10・延滞利息＋1'};}
    if(e.kind==='d2_guillotine')return cycle===0?{attack:a,label:`✂ 攻撃 ${a}`}:cycle===1?{shield:14,label:'✂ 切断準備：防御＋14'}:{attack:a+12,pierceBlock:7,label:`✂ 切符断裁 ${a+12}・防御−7`};
    if(e.kind==='d2_auction')return cycle===0?{allyBoost:2,label:'⚖ 味方攻撃＋2'}:cycle===1?{guardAlly:12,label:'⚖ 味方に防御＋12'}:{attack:a,label:`⚔ 攻撃 ${a}`};
    if(e.kind==='d2_kiosk'){const junk=state.act===3?2:1;return cycle===0?{shield:16,label:'▣ 防御＋16'}:cycle===1?{junk,attack:a-2,label:`▣ 不良在庫＋${junk}・攻撃 ${a-2}`}:{junk,attack:a+5,label:`▣ 不良在庫＋${junk}・攻撃 ${a+5}`};}
    if(e.kind==='d2_bump')return cycle===0?{shield:10,thorns:2,label:'💥 防御＋10・反射2（次ターンまで）'}:cycle===1?{attack:a+5,label:`💥 突進 ${a+5}`}: {attack:a,shield:6,label:`⚔ 攻撃 ${a}・防御＋6`};
    if(e.kind==='support'){
      if(t%2){
        const partner=state.enemies.find(x=>x.hp>0&&x.id!==e.id);
        if(!partner)return {attack:a,label:`⚔ 攻撃 ${a}`};
        const wounded=alive().some(x=>x.hp<x.maxHp);
        return wounded?{heal:16,label:'✚ 味方を回復 16'}:{guardAlly:6,label:'🛡 味方の防御 +6'};
      }
      return {attack:a,label:`⚔ 攻撃 ${a}`};
    }
    if(e.kind==='sentinel')return t%2?{guardAlly:12,label:'🛡 味方の防御 +12'}:{attack:a,label:`⚔ 攻撃 ${a}`};
    if(e.kind==='conductor')return t%2?{label:'✷ 味方の攻撃 +4（常時）'}:{attack:a,label:`⚔ 攻撃 ${a}・指揮中`};
    if(e.kind==='tank')return t%2?{shield:11,label:'⬡ 防御 +11'}:{attack:a,label:`⚔ 攻撃 ${a}`};
    if(e.kind==='charger')return t%2?{label:'ϟ 力をためる'}:{attack:a*2,label:`ϟ 強攻撃 ${a*2}`};
    if(e.kind==='counter')return state.block>=10?{attack:a+5,pierceBlock:5,label:`◉ 防御崩し ${a+5}（防御 −5）`}:{attack:a,label:`⚔ 攻撃 ${a}（防御 10以上で変化）`};
    if(e.kind==='inflator')return {attack:a+Math.min(15,3*Math.floor((t-1)/2)),label:`⚔ 増幅攻撃 ${a+Math.min(15,3*Math.floor((t-1)/2))}`};
    // Antitrust Cerberus punishes repeating one successful card, not stacking damage with block removal.
    if(e.kind==='breaker')return t%3===0?{repeatStrike:a+9,label:`⚖ 同名2回発動で攻撃 ${a+9}`}:{attack:a,...(t%3===1?{shield:5}:{}),label:t%3===1?`⚔ 攻撃 ${a}・防御 +5`:`⚔ 攻撃 ${a}`};
    if(e.kind==='disruptor')return t%3===1?{shield:10,label:'⬡ 防御 +10'}:{attack:a,label:`⚔ 攻撃 ${a}`};
    if(e.kind==='trickster')return t%3===0?{attack:a+10,label:`⚠ 強攻撃 ${a+10}`}:{attack:a,...(t%3===1?{shield:5}:{}),label:t%3===1?`⚔ 攻撃 ${a}・防御 +5`:`⚔ 攻撃 ${a}`};
    if(e.kind==='variable')return t%2?{shield:7,label:'⬡ 分岐：防御 +7'}:{attack:a+5,label:`⚔ 分岐：攻撃 ${a+5}`};
    if(e.kind==='swarm')return t%2?{attack:a,label:`⚔ 攻撃 ${a}`}:{attack:a*2,label:`⚔ 連続攻撃 ${a*2}`};
    if(e.kind==='leech')return t%3===0?{attack:a+3,lifeSteal:5,label:`♡ 吸収攻撃 ${a+3}・HP＋5`}:{attack:a,label:`⚔ 攻撃 ${a}`};
    if(e.kind==='inventory')return t%3===1?{junk:1+(t%2),label:`▣ 不良在庫＋${1+(t%2)}枚`}:{attack:a,label:`⚔ 攻撃 ${a}`};
    // No immediate damage: the next player turn's defense cards earn four less guard each.
    if(e.kind==='sapper')return t%3===0?{guardPriceCut:4,shield:6,label:'▼ 次ターン防御 −4/枚・防御 +6'}:{attack:a,label:`⚔ 攻撃 ${a}`};
    // The Joker pays exactly the same HP as the damage it attempts to deal; block can stop only the player's loss.
    if(e.kind==='exchange'){const trade=a+6;return t%3===2?{attack:trade,selfDamage:trade,shield:6,label:`♠ 等価交換 ${trade}・自身HP−${trade}・防御 +6`}:{attack:a,label:`⚔ 攻撃 ${a}`};}
    if(e.kind==='taxer')return t%3===0?{attack:a+9,label:`⚠ 徴税攻撃 ${a+9}`}:{attack:a,label:`⚔ 攻撃 ${a}`};
    if(e.kind==='boss'){
      const stationPhase2=e.hp*2<=e.maxHp;
      if(e.bossId==='nakajima'){
        const cycle=(t-1)%6;
        if(cycle===0)return {shield:18,label:'🧳 笑顔の受付：防御＋18'};
        if(cycle===1)return {attack:a,label:`🎫 忘れ物のお呼び出し ${a}`};
        if(cycle===2)return {shield:12,label:'♫ 合唱の準備：防御＋12（次ターン大問3で回避）'};
        if(cycle===3){const damage=stationPhase2?40:34;return {quizFormats:['q3'],quizAttack:damage,label:`♫ 忘却の大合唱：大問3を1問正解で回避／失敗${damage}ダメージ`};}
        if(cycle===4)return {shield:12,label:'▣ 保管棚の整理：防御＋12'};
        return {attack:a+5+(stationPhase2?3:0),label:`🔒 お返しできません ${a+5+(stationPhase2?3:0)}`};
      }
      if(e.bossId==='rei'){
        const cycle=(t-1)%5;
        if(cycle===0){const hit=8+(stationPhase2?3:0);return {multiHit:[hit,hit],label:`🎫 切符拝見！ ${hit}×2`};}
        if(cycle===1){const hit=7+(stationPhase2?3:0);return {multiHit:[hit,hit,hit],label:`⚡ 急行検札 ${hit}×3`};}
        if(cycle===2)return {shield:9,label:'⇧ 加速準備：防御＋9（次ターン大問11で回避）'};
        if(cycle===3){const damage=a+11+(stationPhase2?5:0);return {quizFormats:['q11','q11'],quizAttack:damage,label:`🚆 ノンストップ特急：大問11を2問正解で回避／失敗${damage}ダメージ`};}
        return {attack:a-4,shield:6,label:`⬡ 姿勢を立て直す：攻撃${a-4}・防御＋6`};
      }
      if(e.bossId==='yoshi'){
        const cycle=(t-1)%6;
        if(cycle===0)return stationPhase2?{multiHit:[a-5,a-5],label:`🚂 急停車 ${a-5}×2`}:{shield:16,label:'☕ お席へどうぞ：防御＋16'};
        if(cycle===1)return {attack:a+(stationPhase2?3:-2),label:`🍱 車内販売 ${a+(stationPhase2?3:-2)}`};
        if(cycle===2)return stationPhase2?{heal:6,shield:8,label:'🍶 おもてなし：HP＋6・防御＋8'}:{heal:12,label:'🍶 おもてなし：HP＋12'};
        if(cycle===3)return {shield:stationPhase2?4:9,label:stationPhase2?'🔔 最終案内：防御＋4（次ターン大技）':'🔔 発車ベル：防御＋9（次ターン大技）'};
        if(cycle===4){const damage=a+(stationPhase2?22:14);return {quizFormats:['q9','q11','q12'],quizAttack:damage,label:`🚂 ${stationPhase2?'終着なき列車':'定刻出発'}：大問9・11・12を各1問正解で回避／失敗${damage}ダメージ`};}
        return stationPhase2?{multiHit:[a-2,a-2],label:`🚂 急停車 ${a-2}×2`}:{attack:a+3,label:`🚃 車両点検 ${a+3}`};
      }
      const phase2=t>=BOSS_SERIOUS_TURN,phaseText=phase2?'【本気】':'';
      const cycle=(t-1)%4;
      const thirdStrike=phase2?18:15;
      if(e.bossId==='hodaka'){
        if(cycle===0){const strike=Math.round((a+(phase2?3:0))*.8);return {attack:strike,label:`🍜 ${phaseText}麺打ち ${strike}`};}
        if(cycle===1)return {attack:7+(phase2?3:0),shield:10+(phase2?4:0),label:`♨ ${phaseText}湯気の壁：防御 +${10+(phase2?4:0)}・攻撃 ${7+(phase2?3:0)}`};
        if(cycle===2)return {attack:thirdStrike,label:`🔥 ${phaseText}熱湯スープ ${thirdStrike}`};
        return {quizFormat:'q12',quizCount:1,quizAttack:30,label:`🍜 ${phaseText}ラーメンアタック：大問12正解で回避／失敗30ダメージ`};
      }
      if(e.bossId==='riki'){
        if(cycle===0){const strike=Math.round((a+(phase2?4:0))*.8);return {attack:strike,label:`📘 ${phaseText}確認テスト ${strike}`};}
        if(cycle===1)return {attack:10+(phase2?4:0),shield:14+(phase2?6:0),label:`📒 ${phaseText}仕訳指導：防御 +${14+(phase2?6:0)}・攻撃 ${10+(phase2?4:0)}`};
        if(cycle===2)return {attack:thirdStrike,label:`🔥 ${phaseText}熱血追試 ${thirdStrike}`};
        return {quizFormat:'q11',quizCount:2,quizAttack:9+(phase2?4:0),apTax:1,label:`🖍 ${phaseText}赤ペン指導：大問11を2問とも正解で回避／失敗時攻撃 ${9+(phase2?4:0)}・次AP−1`};
      }
      if(e.bossId==='mika'){
        if(cycle===0){const strike=Math.round((a+(phase2?5:0))*.8);return {attack:strike,label:`💼 ${phaseText}業績命令 ${strike}`};}
        if(cycle===1)return {heal:12+(phase2?4:0),shield:20+(phase2?6:0),label:`💎 ${phaseText}資本増強：HP＋${12+(phase2?4:0)}・防御 +${20+(phase2?6:0)}`};
        if(cycle===2)return {attack:thirdStrike,junk:phase2?2:1,label:`📉 ${phaseText}不採算処理：攻撃 ${thirdStrike}・不良在庫＋${phase2?2:1}枚`};
        return {quizFormat:'q12',quizCount:3,quizAttack:a+15+(phase2?6:0),label:`👑 ${phaseText}最終決済：大問12を3問すべて正解で回避／失敗${a+15+(phase2?6:0)}ダメージ`};
      }
      return {attack:a,label:`⚔ 攻撃 ${a}`};
    }
    return {attack:a,label:`⚔ 攻撃 ${a}`};}
  function alive(){return state.enemies.filter(e=>e.hp>0);}
  function chosenTarget(){return state.enemies[state.selected]?.hp>0?state.enemies[state.selected]:alive()[0];}
  function showHandCard(index){
    if(state.phase!=='battle'||state.pending||state.cardSelection)return;
    playSfx('select');
    // A readable five-card hand goes straight to the question with one tap.
    if(state.hand.length<6){selectedHandIndex=-1;openQuestion(index);return;}
    // In a crowded hand, first lift the card to inspect it; tapping again plays it.
    if(selectedHandIndex===index){selectedHandIndex=-1;openQuestion(index);return;}
    selectedHandIndex=index;renderBattle();
  }
  function renderHandPreview(){
    const preview=$('handCardPreview'),name=state.hand[selectedHandIndex];
    if(!name){preview.hidden=true;return;}
    const boost=state.handBoosts[selectedHandIndex]||0,raw=getSkill(name),skill=raw.d2Family==='spellboost'?d2SkillValues(raw,boost):raw,cost=state.freeReplayCard===name?0:cardCost(name,skill,selectedHandIndex);
    const usable=cost<=state.ap&&(!skill.hpCost||state.hp>skill.hpCost)&&!(baseName(name)==='Command'&&state.commandUsed)&&!(skill.replay&&state.replayUsed)&&!(skill.reserveAp&&state.reserveUsed)&&!(skill.exchangeBlockAp&&state.marginCallUsed);
    $('handPreviewName').textContent=`${skill.label} · ${cost}AP${skill.d2Family==='spellboost'?` · ことだまLv.${boost}/2`:''}`;
    $('handPreviewEffect').textContent=`${skill.d2Family==='spellboost'?briefEffect(skill):effects(skill)} · ${FMT[skill.format]||''}`;
    $('handPreviewUse').disabled=!usable;
    $('handPreviewUse').textContent=usable?'USE':skill.hpCost&&state.hp<=skill.hpCost?'HP不足・使用不可':'AP不足・使用不可';
    $('handPreviewUse').onclick=()=>{const index=selectedHandIndex;selectedHandIndex=-1;preview.hidden=true;openQuestion(index);};
    $('handPreviewClose').onclick=()=>{selectedHandIndex=-1;renderBattle();};
    preview.hidden=false;
  }
  function heroStatuses(){
    const items=[];
    if(state.block>0)items.push({icon:`🛡️${state.block}`,label:`防御 ${state.block}`,description:'敵の攻撃ダメージを防御値の分だけ軽減します。'});
    if(state.buff>1)items.push({icon:`🗡️×${state.buff}`,label:`攻撃 ×${state.buff}`,description:'次に使用する攻撃SKILLの威力が倍になります。'});
    if(state.nextPlus>0)items.push({icon:`🗡️+${state.nextPlus}`,label:`次の攻撃 ＋${state.nextPlus}`,description:'次の攻撃SKILLに追加ダメージが加わります。'});
    if(state.shieldPierce>0)items.push({icon:`🎯${state.shieldPierce}`,label:`防御貫通 ${state.shieldPierce}`,description:'次の攻撃で敵の防御値をこの数値まで無視します。'});
    if(state.guardPriceCut>0)items.push({icon:`🛡️−${state.guardPriceCut}`,label:`防御カード −${state.guardPriceCut}`,description:'防御カード1枚で得られる防御値が、このターン中は表示量だけ減少します。',negative:true});
    if(state.growUses>0)items.push({icon:`🌱${state.growUses}`,label:`芽 ${state.growUses}`,description:'成長効果が残っています。'});
    return items;
  }
  function enemyStatuses(e){
    const items=[];
    if(e.shield>0)items.push({icon:`🛡️${e.shield}`,label:`防御 ${e.shield}`,description:'攻撃を受けると防御値から先に減ります。'});
    if(e.thorns>0)items.push({icon:`💥${e.thorns}`,label:`反撃 ${e.thorns}`,description:`この敵を攻撃してHPが残ると、攻撃ごとにこちらが${e.thorns}ダメージを受けます。`});
    if(e.weak>0)items.push({icon:`🗡️−${e.weak}`,label:`攻撃弱体 −${e.weak}`,description:'この敵の次の攻撃ダメージが、攻撃1回ごとに表示量だけ減少します。',negative:true});
    if(e.canceled)items.push({icon:'🚫',label:'行動封じ',description:'この敵の次の行動は無効化されています。',negative:true});
    if(e.interest>0)items.push({icon:`⏳${e.interest}`,label:`延滞利息 ${e.interest}`,description:'利息攻撃の威力が増加しています。'});
    if(e.allyBoost>0)items.push({icon:`📣+${e.allyBoost}`,label:`競売の号令：味方攻撃＋${e.allyBoost}`,description:'競売役が生存する間、ほかの敵の攻撃力を上げます。'});
    if(e.kind==='conductor')items.push({icon:'📣+4',label:'指揮の号令：味方攻撃＋4',description:'この敵が生存する間、ほかの敵の攻撃力が4上がります。'});
    if(e.kind==='d2_speaker')items.push({icon:'📣+3',label:'拡声支援：味方攻撃＋3',description:'この敵が生存する間、ほかの敵の攻撃力が3上がります。'});
    if(state.enemies.some(x=>x!==e&&x.hp>0&&x.kind==='conductor'))items.push({icon:'🗡️+4',label:'指揮強化：攻撃＋4',description:'指揮役が生存しているため、この敵の攻撃力が4上がっています。'});
    if(state.enemies.some(x=>x!==e&&x.hp>0&&x.kind==='d2_speaker'))items.push({icon:'🗡️+3',label:'拡声強化：攻撃＋3',description:'スピーカー役が生存しているため、この敵の攻撃力が3上がっています。'});
    const auctionSupport=state.enemies.reduce((total,x)=>total+(x!==e&&x.hp>0&&x.kind==='d2_auction'?(x.allyBoost||0):0),0);
    if(auctionSupport>0)items.push({icon:`🗡️+${auctionSupport}`,label:`競売の支援：攻撃＋${auctionSupport}`,description:`競売役の号令により、この敵の攻撃力が${auctionSupport}上がっています。`});
    return items;
  }
  function statusButtons(statuses,owner,id){
    return statuses.map((x,i)=>`<button type="button" class="battle-status-mark${x.negative?' negative':''}" data-status-owner="${owner}" data-status-id="${id}" data-status-index="${i}" aria-label="${escapeHtml(x.label)}：詳細を表示" title="${escapeHtml(x.label)}">${escapeHtml(x.icon)}</button>`).join('');
  }
  function wireStatusButtons(){
    document.querySelectorAll('[data-status-owner]').forEach(button=>button.onclick=event=>{
      event.stopPropagation();
      const statuses=button.dataset.statusOwner==='hero'?heroStatuses():enemyStatuses(state.enemies.find(e=>e.id===Number(button.dataset.statusId))||{});
      const status=statuses[Number(button.dataset.statusIndex)];if(!status)return;
      $('battleStatusPopover').classList.remove('station-summary-open');
      $('battleStatusTitle').textContent=status.label;$('battleStatusDescription').textContent=status.description;
      $('battleStatusPopover').hidden=false;
    });
  }
  function renderBattle(){if(state.phase!=='battle')return;
    renderBossSpeech();
    $('battleActLabel').textContent=`ACT ${state.act} / 3`;
    $('battleDungeonName').textContent=DUNGEONS[state.dungeon].title;
    const background=DUNGEONS[state.dungeon].battleArt?.[state.act-1]||'';
    const arena=$('combatStage').closest?.('.arena');
    if(arena){arena.classList.toggle('dungeon-illustrated',!!background);
      arena.classList.toggle('station-dungeon',state.dungeon===2);
      arena.classList.toggle('boss-encounter',state.currentEncounter.nodeType==='boss');
      arena.style.setProperty('--battle-scene',background?`url("${background}")`:'none');}
    $('floorLabel').textContent=`AREA ${state.stage+1} / 9 · 単語 No.${state.encounterWordRange[0]+1}〜${state.encounterWordRange[1]} · TURN ${state.turn}`;
    $('floorPips').innerHTML=state.route.map((_,i)=>`<span class="${i<state.stage?'done':i===state.stage?'current':''}">${i===8?'★':i+1}</span>`).join('');
    $('enemyLine').className=`enemy-line enemy-count-${alive().length}`;
    $('enemyLine').innerHTML=alive().map(e=>`<div class="enemy ${chosenTarget()?.id===e.id?'selected':''}">
      <div class="enemy-vitals"><div class="enemy-title">${escapeHtml(e.name)}</div><div class="enemy-hp"><i style="width:${100*e.hp/e.maxHp}%"></i></div><div class="enemy-values"><div class="enemy-hp-line"><span>HP ${e.hp} / ${e.maxHp}</span></div></div>
      <div class="enemy-intent"><span class="intent-kicker">NEXT</span><span class="intent-action">${escapeHtml(e.canceled?'⊘ 攻撃封じ':intent(e).label)}</span></div>${hasArtifact('MarketReport')?`<div class="enemy-future-intent">その次：${escapeHtml(intent(e,state.turn+1).label)}</div>`:''}<span class="battle-status-badges enemy-side-status" aria-label="${escapeHtml(e.name)}の状態効果">${statusButtons(enemyStatuses(e),'enemy',e.id)}</span></div>
      <button type="button" class="enemy-portrait" data-enemy="${e.id}" aria-pressed="${chosenTarget()?.id===e.id}" aria-label="攻撃対象に${escapeHtml(e.name)}を選ぶ">${window.enemyArt?window.enemyArt(e.kind,e.name):escapeHtml(e.icon)}${chosenTarget()?.id===e.id&&alive().length>1?'<span class="target-marker" aria-hidden="true">TARGET</span>':''}</button><div class="enemy-role">${ENEMY_ROLES[e.kind]||'敵'}${state.enemies.some(x=>x.hp>0&&x!==e&&x.kind==='conductor')?' · 指揮強化中':''}</div></div>`).join('');
    $('enemyLine').querySelectorAll('[data-enemy]').forEach(b=>b.onclick=()=>{state.selected=Number(b.dataset.enemy);playSfx('select');renderBattle();});
    $('enemyLine').querySelectorAll('.enemy').forEach((unit,index)=>unit.onclick=event=>{
      if(event.target.closest('button'))return;
      state.selected=alive()[index].id;playSfx('select');renderBattle();
    });
    $('intentList').innerHTML=alive().map(e=>`<div class="intent-row"><b>${escapeHtml(e.name)}</b><strong>${escapeHtml(e.canceled?'⊘ 攻撃封じ':intent(e).label)}${hasArtifact('MarketReport')?`<small>次ターン：${escapeHtml(intent(e,state.turn+1).label)}</small>`:''}</strong></div>`).join('');
    $('heroHpFill').style.width=`${Math.max(0,100*state.hp/state.maxHp)}%`;$('heroHpText').textContent=`HP ${state.hp} / ${state.maxHp}`;
    $('heroStatusBadges').innerHTML=statusButtons(heroStatuses(),'hero','0');
    $('heroDebuff').hidden=true;
    $('battleStatusPopover').hidden=true;wireStatusButtons();$('stationRecordOverlay').hidden=true;
    $('apDisplay').textContent=`AP ${state.ap}/${Math.max(state.ap,Number(state.apTotal)||3)}`;
    $('stationTacticsToggle').hidden=state.dungeon!==2;
    $('correctStatRow').hidden=state.dungeon===2;
    $('questionStatRow').hidden=state.dungeon===2;
    if(state.dungeon===2){
      const formats=(state.battleFormatsSeen||[]).filter(x=>D2_FORMATS.includes(x));
      const total=Object.values(state.battleFormatCorrect||{}).reduce((a,b)=>a+b,0);
      $('stationTacticsToggle').onclick=()=>{
        $('stationRecordDescription').textContent=[
          `✓ この戦闘の正解数：${total}回`,
          '正解蓄積：同じ形式の正解数に応じてSKILLが強化。形式別の正解は最大5回分まで参照します。',
          '',
          `◈ 正解した形式：${formats.length}/7`,
          formats.map(x=>`${FMT[x]} ${state.battleFormatCorrect[x]||0}回`).join('・')||'まだなし',
          '',
          '✦ ことだまブースト：ほかのSKILLに正解するたび、手札の対象カードが1段階強化（最大Lv.2）。',
          '強化段階はカードごとに保持。手札を離れるとLv.0に戻ります。'
        ].join('\n');
        $('stationRecordOverlay').hidden=false;
        $('stationRecordClose').focus();
      };
    }
    $('growthDisplay').hidden=state.growUses<=0;
    $('growthDisplay').textContent=`🌱 SEED ${state.growUses}`;
    $('drawCount').textContent=state.deck.length;$('usedCount').textContent=state.used.length;$('usedPoolCount').textContent=state.used.length;$('correctCount').textContent=state.correct;$('questionCount').textContent=state.questions;
    $('handCount').textContent=`${state.hand.length}`;$('battleNotice').textContent=state.notice;
    if(selectedHandIndex>=state.hand.length)selectedHandIndex=-1;
    $('hand').className=state.hand.length>=6?'card-hand stacked':'card-hand';
    $('hand').style.setProperty('--hand-columns',Math.max(1,Math.min(5,state.hand.length)));
    $('hand').innerHTML=state.hand.map((name,i)=>cardHtml(name,i)).join('')||'<p style="color:#c8d8dc">手札がありません。ターン終了で5枚補充します。</p>';
    $('hand').querySelectorAll('[data-card]').forEach(b=>b.onclick=()=>showHandCard(Number(b.dataset.card)));
    renderHandPreview();
    $('endTurnBtn').disabled=!!state.pending;
    if(!state.pending)saveCheckpoint();
  }
  let fxTimer,noticeTimer;
  function flashNotice(message){
    clearTimeout(noticeTimer);
    state.notice=message;
    $('battleNotice').textContent=message;
    noticeTimer=setTimeout(()=>{
      if(state.notice===message){state.notice='';if(state.phase==='battle')$('battleNotice').textContent='';}
    },1500);
  }
  function showBattleFx(kind,message){
    const stage=$('combatStage'),fx=$('battleFx');
    clearTimeout(fxTimer);
    stage.classList.remove('hero-strike','enemy-strike','hero-hurt','enemy-hurt','hero-guard');
    fx.className='battle-fx';
    void stage.offsetWidth;
    stage.classList.add(kind==='attack'?'hero-strike':kind==='enemy'?'enemy-strike':kind==='guard'?'hero-guard':kind==='hit'?'hero-hurt':'enemy-hurt');
    fx.textContent=message;fx.className='battle-fx show '+(kind==='enemy'||kind==='attack'?'hit':kind==='guard'?'guard':'miss');
    fxTimer=setTimeout(()=>{stage.classList.remove('hero-strike','enemy-strike','hero-hurt','enemy-hurt','hero-guard');fx.className='battle-fx';},850);
  }
  function sentenceQuestion(row,wordMeaning){
    // The vocabulary headword may differ from the inflected answer in the sentence.
    const headword=(row.lemma||row.answer).toLowerCase();
    const answer=row.choices.find(choice=>choice.toLowerCase()===row.answer.toLowerCase())||row.choices[0];
    const options=shuffled(row.choices);
    const optionNotes=Object.fromEntries(options.map(choice=>[choice,wordMeaning.get(choice.toLowerCase())||(choice===answer&&wordMeaning.get(headword))||'']));
    return {format:'q9',stem:row.en,answer,options,optionNotes,
      explanation:`日本語訳：${row.ja||'（訳データなし）'}${row.note?'\nポイント：'+row.note:''}`};
  }
  function drawEncounterWord(words,wordNumber){
    const pool=words.slice(...state.encounterWordRange);
    if(!state.wordQueue.length)state.wordQueue=shuffled(pool);
    const seen=new Set(state.seenWords);
    const unseen=[],review=[];
    state.wordQueue.forEach((word,i)=>{
      const index=wordNumber.get(word.en.toLowerCase())-1;
      (seen.has(index)?review:unseen).push(i);
    });
    // Prefer vocabulary not yet asked in this run (70%), while keeping 30% for review.
    // Fall back to whichever group still has words; avoid repeats until the queue empties.
    const preferred=Math.random()<.7?unseen:review;
    const candidates=preferred.length?preferred:preferred===unseen?review:unseen;
    if(!candidates.length)return random(pool)||random(words);
    const queueIndex=candidates[Math.floor(Math.random()*candidates.length)];
    return state.wordQueue.splice(queueIndex,1)[0];
  }
  function makeQuestion(format,excludeStems=[]){
    const {words,accentChoices,q3s,q9s,q11s,q12s,wordMeaning,wordNumber}=questionBank();
    if(format==='word'||format==='audio'||format==='jaen'){
    const pool=words.slice(...state.encounterWordRange);
    const x=drawEncounterWord(words,wordNumber);
    const incorrect=shuffled(pool.filter(w=>w.en!==x.en&&w.ja!==x.ja)).filter((w,i,a)=>a.findIndex(y=>format==='jaen'?y.en===w.en:y.ja===w.ja)===i).slice(0,3);
    const optionNotes=Object.fromEntries([x,...incorrect].map(w=>format==='jaen'?[w.en,w.ja]:[w.ja,w.en]));
    return {format,stem:format==='audio'?'英語を聞いて、意味を選ぼう':format==='jaen'?`「${x.ja}」に当てはまる英語は？`:`「${x.en}」の意味は？`,answer:format==='jaen'?x.en:x.ja,options:shuffled([format==='jaen'?x.en:x.ja,...incorrect.map(w=>format==='jaen'?w.en:w.ja)]),optionNotes,speak:x.en,wordIndex:wordNumber.get(x.en.toLowerCase())-1,explanation:`${x.en}：${x.ja}${x.pos?`（${x.pos}）`:''}`};}
    if(format==='accent'){const available=accentChoices.filter(x=>inEncounter(x.no));const x=random(available.length?available:accentChoices),plain=x.sylRaw.replace(/ˈ/g,'').replace(/ˌ/g,'');
      const syllables=plain.split('-').filter(Boolean);const max=Math.max(syllables.length,x.stress);
      return {format,stem:`${x.en}\n${plain}\n最も強く読む音節は？`,answer:`第${x.stress}音節`,options:Array.from({length:max},(_,i)=>`第${i+1}音節`),speak:x.en,explanation:`${x.en}（${x.ja}）\n強勢：${x.sylRaw}。第${x.stress}音節を強く発音します。${x.note?'\n'+x.note:''}`};}
    if(format==='q3'){
      const x=random(q3s),options=shuffled(x.choices.map(c=>c.text));
      return {format,stem:'音声を聞いて、最も適切な応答を選ぼう。',answer:x.choices.find(c=>c.id===x.answerId).text,options,
        optionNotes:Object.fromEntries(x.choices.map(c=>[c.text,c.ja])),speak:x.script,
        explanation:`放送：${x.script}\n日本語訳：${x.scriptJa||'（訳データなし）'}\n${x.explanation||''}`};
    }
    if(format==='q9'){
      const available=q9s.filter(x=>inEncounter(wordNumber.get((x.lemma||x.answer).toLowerCase())));
      return sentenceQuestion(random(available.length?available:q9s),wordMeaning);
    }
    if(format==='q12'){
      const x=random(q12s);
      const ordered=x.answer.map(id=>x.chunks.find(c=>c.id===id).text);
      const explanation=`完成英文：${x.completed||[x.stemBefore,...ordered,x.stemAfter].join(' ')}\n日本語訳：${x.ja||'（訳データなし）'}${x.note?'\nポイント：'+x.note:''}${x.grammarFocus?.length?'\n解説：'+x.grammarFocus.join(' / '):''}`;
      return {format,stem:`${x.stemBefore} ＿＿＿＿ ${x.stemAfter}`,answer:x.answer.join('|'),options:[],chunks:shuffled(x.chunks.map(c=>({...c}))),explanation};
    }
    const fresh=q11s.filter(x=>!excludeStems.includes(x.stem)),x=random(fresh.length?fresh:q11s),options=shuffled([...new Set([x.answer,...x.distractors])]);return {format,stem:x.stem,answer:x.answer,options,optionNotes:Object.fromEntries(options.map(v=>[v,x.notes?.[v]||wordMeaning.get(v.toLowerCase())||''])),explanation:`日本語訳：${x.ja||'（訳データなし）'}${x.explanation?'\n解説：'+x.explanation:''}${x.comparison?'\n比較：'+x.comparison:''}`};
  }
  function renderOrderChoices(containerId,q,onSubmit){
    const box=$(containerId);box.classList.add('order-grid');box.innerHTML='';
    const chosen=[];
    const sequence=document.createElement('div');sequence.className='order-selected';sequence.setAttribute('aria-live','polite');
    const choices=document.createElement('div');choices.className='order-choices';
    const refresh=()=>{
      sequence.textContent=chosen.length?chosen.map(id=>q.chunks.find(c=>c.id===id).text).join('　'):'ここに語句が並びます';
      choices.innerHTML='';q.chunks.forEach((c)=>{const b=document.createElement('button');b.type='button';b.className='answer-btn';b.textContent=c.text;b.disabled=chosen.includes(c.id);b.onclick=()=>{chosen.push(c.id);refresh();};choices.appendChild(b);});
      submit.disabled=chosen.length!==q.chunks.length;
    };
    const controls=document.createElement('div');controls.className='order-controls';
    const undo=document.createElement('button');undo.type='button';undo.className='order-undo';undo.textContent='1つ戻す';undo.onclick=()=>{chosen.pop();refresh();};
    const submit=document.createElement('button');submit.type='button';submit.className='order-submit';submit.textContent='この順番で回答';submit.onclick=()=>onSubmit(chosen.join('|'));
    controls.append(undo,submit);box.append(sequence,choices,controls);refresh();
  }
  // Each current hand slot owns its first question until the card leaves the hand.
  // Keep the full question (including shuffled options/chunks) across cancel and resume.
  function getHandQuestion(index,format){
    const questions=state.handQuestions||=[];
    return questions[index]||(questions[index]=makeQuestion(format));
  }
  function openQuestion(index){if(state.pending||state.cardSelection||state.phase!=='battle')return;const name=state.hand[index];if(!name)return;const boost=state.handBoosts[index]||0,raw=getSkill(name),s=raw.d2Family==='spellboost'?d2SkillValues(raw,boost):raw,isFreeReplay=state.freeReplayCard===name,cost=isFreeReplay?0:cardCost(name,s,index);
    if(cost>state.ap||(s.hpCost&&state.hp<=s.hpCost)||(baseName(name)==='Command'&&state.commandUsed)||(s.replay&&state.replayUsed)||(s.reserveAp&&state.reserveUsed)||(s.exchangeBlockAp&&state.marginCallUsed))return;
    const format=s.format;
    state.pending={name,index,boost,targetId:chosenTarget()?.id,cost,usesAttackDiscount:s.type==='attack'&&state.nextAttackApCut>0};state.question=getHandQuestion(index,format);saveCheckpoint();
    const q=state.question;$('bossQuizSpeech').hidden=true;$('questionModal').hidden=false;$('questionModal').classList.remove('answered','answered-correct','answered-wrong');$('closeQuestion').hidden=false;$('questionTitle').textContent='英語でSKILLを発動';$('questionType').textContent=state.examGrade+'級 · '+FMT[format];$('questionSkill').textContent=`${s.label} · ${cost}AP${s.d2Family==='spellboost'?` · ことだまLv.${boost}/2`:''} · ${s.d2Family==='spellboost'?briefEffect(s):effects(s)}`;
    $('questionStem').textContent=q.stem;$('questionResult').textContent='';$('questionResult').className='question-result';$('questionExplanation').hidden=true;$('questionExplanation').textContent='';$('continueQuestion').hidden=true;
    $('listenBtn').hidden=format!=='audio';$('answers').innerHTML='';
    $('answers').classList.remove('order-grid');
    if(format==='q12')renderOrderChoices('answers',q,answer);
    else q.options.forEach((v,i)=>{const b=document.createElement('button');b.type='button';b.className='answer-btn';b.textContent=`${i+1}. ${v}`;b.onclick=()=>answer(v);$('answers').appendChild(b);});
    if(format==='audio')speak(q.speak);
  }
  // Boss quizzes interrupt the enemy phase. All required answers must be correct to avoid the move.
  // No skill cards/AP are spent; wrong answers are recorded like ordinary learning questions.
  const bossChallengeFormats=move=>move?.quizFormats|| (move?.quizFormat?Array(move.quizCount||1).fill(move.quizFormat):[]);
  function openBossChallenge(){
    const boss=alive().find(e=>!e.canceled&&bossChallengeFormats(intent(e)).length),move=boss&&intent(boss);
    if(!move)return;
    const formats=bossChallengeFormats(move),bank=questionBank();
    if(formats.some(format=>!(bank[format+'s']||[]).length)){flashNotice('特殊技の問題データがないため攻撃を回避');endTurn(true);return;}
    const title={hodaka:'ラーメンアタック',riki:'赤ペン指導',mika:'最終決済',nakajima:'忘却の大合唱',rei:'ノンストップ特急',yoshi:'終着なき列車'}[boss.bossId]||'ボスの特殊技';
    state.pending={bossChallenge:true,resolved:false,formats,total:formats.length,completed:0,missed:false,title,damage:move.quizAttack||0,apTax:move.apTax||0,seenStems:[]};
    showBossLine($('bossQuizSpeech'),boss,'special');
    renderBossChallengeQuestion();
  }
  function renderBossChallengeQuestion(){
    const p=state.pending;if(!p?.bossChallenge)return;
    p.resolved=false;p.format=p.formats[p.completed];state.question=makeQuestion(p.format,p.seenStems);
    const q=state.question;
    p.seenStems.push(q.stem);
    $('questionModal').hidden=false;$('questionModal').classList.remove('answered','answered-correct','answered-wrong');
    $('closeQuestion').hidden=true;$('questionTitle').textContent=`${p.title}を回避せよ！`;
    $('questionType').textContent=`${p.format==='q3'?'1級問題':state.examGrade+'級'} · ボス特殊技 · ${FMT[p.format]} · ${p.completed+1}/${p.total}問`;
    $('questionSkill').textContent=`${p.total}問すべて正解で回避 · 失敗時${p.damage}ダメージ${p.apTax?'＋次ターンAP−1':''}（防御で軽減可） · AP消費なし`;
    $('questionStem').textContent=q.stem;$('questionResult').textContent='';$('questionResult').className='question-result';
    $('questionExplanation').hidden=true;$('questionExplanation').textContent='';$('continueQuestion').hidden=true;
    $('listenBtn').hidden=p.format!=='q3';$('answers').innerHTML='';$('answers').classList.remove('order-grid');
    if(p.format==='q12')renderOrderChoices('answers',q,answerBossChallenge);
    else q.options.forEach((value,i)=>{const b=document.createElement('button');b.type='button';b.className='answer-btn';b.textContent=`${i+1}. ${value}`;b.onclick=()=>answerBossChallenge(value);$('answers').appendChild(b);});
    if(p.format==='q3')speak(q.speak);
  }
  function answerBossChallenge(value){
    const p=state.pending,q=state.question;if(!p?.bossChallenge||p.resolved||!q)return;
    const correct=value===q.answer;p.resolved=true;p.completed++;if(!correct)p.missed=true;
    playSfx(correct?'correct':'wrong');
    state.questions++;if(correct){state.correct++;recordCorrectAnswer();}
    else recordWrongQuestion(q);
    $('answers').querySelectorAll('button').forEach(b=>b.disabled=true);
    $('questionResult').className='question-result '+(correct?'ok':'ng');
    $('questionResult').textContent=p.completed<p.total?`${correct?'✓ 正解！':'不正解'} ${p.completed}/${p.total}問完了`:p.missed?`全${p.total}問終了 · ${p.title}が発動します`:`✓ 全${p.total}問正解！ ${p.title}を完全回避`;
    $('questionExplanation').textContent=q.explanation||'';$('questionExplanation').hidden=false;
    $('continueQuestion').hidden=false;$('continueQuestion').textContent=p.completed<p.total?'次の問題へ':'敵の行動を確認';
    $('questionModal').classList.add('answered',correct?'answered-correct':'answered-wrong');
  }
  function finishBossChallenge(){
    const p=state.pending;if(!p?.bossChallenge||!p.resolved)return;
    if(p.completed<p.total){renderBossChallengeQuestion();return;}
    const avoided=!p.missed;state.pending=null;state.question=null;$('questionModal').hidden=true;
    $('closeQuestion').hidden=false;$('continueQuestion').textContent='戦闘に戻る';endTurn(avoided);
  }
  function speak(word){if(!('speechSynthesis' in window)){const stem=$('reviewModal').hidden?$('questionStem'):$('reviewStem');stem.textContent=`音声非対応の端末です。「${word}」の意味は？`;return;}
    window.speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(word);u.lang='en-US';u.rate=.85;window.speechSynthesis.speak(window.GoimonVoice.tune(u));}
  function recordWrongQuestion(q){
    const entry={format:q.format,stem:q.stem,answer:q.answer,options:[...(q.options||[])],chunks:q.chunks||[],optionNotes:q.optionNotes||{},explanation:q.explanation||'',speak:q.speak||''};
    state.battleWrongQuestions.push(entry);
    state.runWrongQuestions.push({...entry});
  }
  function answer(value){if(!state.pending||state.pending.resolved)return;const q=state.question,p=state.pending,s=getSkill(p.name),correct=value===q.answer;
    playSfx(correct?'correct':'wrong');
    p.resolved=true;state.questions++;if(correct){state.correct++;recordCorrectAnswer();}
    if(!correct)recordWrongQuestion(q);
    if(Number.isInteger(q.wordIndex)){
      state.seenWords.push(q.wordIndex);
      if(!correct)state.wrongWords.push(q.wordIndex);
    }
    const buttons=q.format==='q12'?[]:[...$('answers').querySelectorAll('button')];buttons.forEach((b,i)=>{
      b.disabled=true;const option=q.options[i];if(option===q.answer)b.classList.add('correct');else if(option===value)b.classList.add('wrong');
      const note=q.optionNotes?.[option];if(note){const caption=document.createElement('span');caption.className='answer-translation';caption.textContent=note;b.appendChild(caption);}
    });
    if(q.format==='q12')$('answers').querySelectorAll('button').forEach(b=>b.disabled=true);
    $('questionResult').className='question-result '+(correct?'ok':'ng');$('questionResult').textContent=correct?'✓ 正解！ SKILL発動':q.format==='q12'?'不正解 · 正しい語順を確認しよう':`不正解 · 正解：${q.answer}`;
    $('questionExplanation').textContent=q.explanation||`正解：${q.answer}`;
    $('questionExplanation').hidden=false;
    $('continueQuestion').hidden=false;
    $('questionModal').classList.add('answered',correct?'answered-correct':'answered-wrong');
  }
  function closeQuestion(){if(state.pending?.resolved||state.pending?.bossChallenge)return;state.pending=null;state.question=null;$('questionModal').hidden=true;}
  function finishQuestion(){const p=state.pending;if(!p?.resolved)return;const name=state.hand.splice(p.index,1)[0];state.handDiscounts.splice(p.index,1);state.handBoosts.splice(p.index,1);(state.handQuestions||=[]).splice(p.index,1);state.freeReplayCard=null;const s=getSkill(name);
    selectedHandIndex=-1;
    state.ap-=p.cost;state.used.push(name);if(baseName(name)==='Command')state.commandUsed=true;
    if(p.usesAttackDiscount)state.nextAttackApCut=0;
    if(state.type==='hirameki'&&s.type==='attack'&&baseName(name)!=='Attack')state.typeBattleUses.add('hirameki');
    // A resolved question is correct iff the result element has the success class.
    const success=$('questionResult').classList.contains('ok');
    let retryTicket=false;
    if(!success&&hasArtifact('LostChildTicket')&&!state.artifactBattleUses.has('LostChildTicket')&&!['Attack','Guard','BadStock'].includes(baseName(name))){
      const usedIndex=state.used.lastIndexOf(name);
      if(usedIndex>=0){
        state.used.splice(usedIndex,1);
        state.delayedRetryCard=name;
        state.artifactBattleUses.add('LostChildTicket');
        retryTicket=true;
      }
    }
    const hpBefore=state.enemies.reduce((sum,e)=>sum+e.hp,0),heroBefore=state.hp,blockBefore=state.block;
    const triggered=[];state.breakMessage='';let cardImpact=null;
    state.artifactCardUses++;state.artifactCorrectStreak=success?state.artifactCorrectStreak+1:0;
    if(success){state.turnUsedNames.push(baseName(name));if(!state.correctFormats.includes(state.question.format))state.correctFormats.push(state.question.format);
      recordD2CardAnswer(state.question.format,true,p.cost);
      boostHandSkills(); // Only cards already in hand gain BOOST; cards drawn by this effect start at zero.
      cardImpact=applyCard(s,name,p.targetId,p.boost);
      if(hasArtifact('ClosingTicketHole')&&!state.artifactBattleUses.has('ClosingTicketHole')&&s.rank!=='BASIC'){
        const index=state.used.lastIndexOf(name);
        if(index>=0){state.deck.push(...state.used.splice(index,1));state.artifactBattleUses.add('ClosingTicketHole');triggered.push(artifacts.ClosingTicketHole.name);}
      }
      if(state.question.format==='q12'&&state.encourageHeal&&state.encourageCount<2){state.hp=Math.min(state.maxHp,state.hp+state.encourageHeal);state.encourageCount++;}
      if(s.exhaustOnCorrect){const idx=state.used.lastIndexOf(name);if(idx>=0){state.sealed.push(...state.used.splice(idx,1));onCardExhausted();}}triggered.push(...applyAnswerArtifacts(s),...applyTypeBoost(s,name));}else{
      recordD2CardAnswer(state.question.format,false,p.cost);
      if(s.dmg){state.buff=1;state.nextPlus=0;}}
    if(success&&hasArtifact('TaxDeduction')&&baseName(name)==='BadStock'){state.hp=Math.min(maxHp(),state.hp+3);}
    if(hasArtifact('InventoryManager')&&state.artifactCardUses>=4&&!state.artifactTurnUses.has('InventoryManager')){state.artifactTurnUses.add('InventoryManager');draw(1);}
    if(hasArtifact('MasterAbacus')&&state.artifactCardUses>=5&&!state.artifactTurnUses.has('MasterAbacus')){state.artifactTurnUses.add('MasterAbacus');state.ap+=3;state.apTotal+=3;}
    if(success&&hasArtifact('QualityControl')&&state.artifactCorrectStreak>=2&&!state.artifactTurnUses.has('QualityControl')){state.artifactTurnUses.add('QualityControl');state.block+=5;}
    if(success&&!state.artifactUniqueCards.includes(baseName(name)))state.artifactUniqueCards.push(baseName(name));
    if(hasArtifact('GoldenLedger')&&state.artifactUniqueCards.length>=3&&!state.artifactTurnUses.has('GoldenLedger')){state.artifactTurnUses.add('GoldenLedger');state.ap++;state.apTotal++;}
    const dealt=hpBefore-state.enemies.reduce((sum,e)=>sum+e.hp,0);
    if(success){state.turnDamage=(state.turnDamage||0)+Math.max(0,dealt);state.turnGuardGained=(state.turnGuardGained||0)+Math.max(0,state.block-blockBefore);
      if(state.turnDamage>=50)awardBadge('burst30');if(state.turnGuardGained>=30)awardBadge('guard15');}
    const damageResult=dealt?`敵HP−${dealt}${cardImpact?.shieldAbsorbed?`／敵防御−${cardImpact.shieldAbsorbed}`:''}`:cardImpact?.shieldAbsorbed?`敵防御−${cardImpact.shieldAbsorbed}（敵HP減少なし）`:state.block>blockBefore?`防御＋${state.block-blockBefore}`:state.hp>heroBefore?`HP＋${state.hp-heroBefore}`:'発動';
    const actionNotice=success?`${s.label}：${damageResult}${cardImpact?.halfBoost?' · HP半分以下 ×1.5':''}${triggered.length?' · '+triggered.join(' / '):''}${state.breakMessage?' ・ '+state.breakMessage:''}`:`${s.label}：不発${retryTicket?' · 迷子札：次ターン再挑戦':''}`;
    state.pending=null;state.question=null;$('questionModal').hidden=true;
    if(!alive().length){winBattle();return;}
    if(success)playSfx(dealt?'attack':s.type==='guard'?'guard':s.type==='heal'||state.hp>heroBefore?'heal':'confirm');
    renderBattle();flashNotice(actionNotice);
    showBattleFx(!success?'miss':dealt||cardImpact?.shieldAbsorbed?'attack':state.block>blockBefore?'guard':'support',success?cardImpact?.shieldAbsorbed?`敵防御 −${cardImpact.shieldAbsorbed} / HP −${dealt}`:dealt?`⚔ ${dealt}ダメージ！`:state.block>blockBefore?`🛡 防御 +${state.block-blockBefore}`:state.hp>heroBefore?`✚ HP +${state.hp-heroBefore}`:`✦ ${s.label}`:'MISS');
  }
  function applyAnswerArtifacts(s){const triggered=[];
    const onceTurn=(id,format,action)=>{if(hasArtifact(id)&&s.format===format&&!state.artifactTurnUses.has(id)){action();state.artifactTurnUses.add(id);triggered.push(artifacts[id].name);}};
    const onceBattle=(id,format,action)=>{if(hasArtifact(id)&&s.format===format&&!state.artifactBattleUses.has(id)){action();state.artifactBattleUses.add(id);triggered.push(artifacts[id].name);}};
    if(hasArtifact('EchoBell')&&s.format==='accent'){state.block+=3;triggered.push(artifacts.EchoBell.name);}
    if(hasArtifact('WordLens')&&s.format==='word'){state.nextPlus+=3;triggered.push(artifacts.WordLens.name);}
    onceBattle('SoundShell','audio',()=>{state.hp=Math.min(state.maxHp,state.hp+3);});
    onceTurn('GrammarStar','q9',()=>draw(1));
    if(hasArtifact('SalesBooster')&&state.correctFormats.length>=2&&!state.artifactTurnUses.has('SalesBooster')){state.nextPlus+=6;state.artifactTurnUses.add('SalesBooster');}
    return triggered;
  }
  function applyTypeBoost(s,name){
    const triggered=[],id=state.type;
    const once=(check,action)=>{if(check&&!state.typeTurnUses.has(id)){action();state.typeTurnUses.add(id);triggered.push(`${TYPE_LABELS[id]}の特性${state.typeBoost?'強化':''}`);}};
    if(id==='nagomi')once(s.type==='guard',()=>{state.hp=Math.min(maxHp(),state.hp+(state.typeBoost?4:2));});
    if(id==='tsumugi'){
      state.typeCorrectNames.add(baseName(name));
      once(state.typeCorrectNames.size>=2,()=>{state.block+=state.typeBoost?8:5;});
    }
    if(id==='yomitoki')once(s.format==='q9',()=>{state.shieldPierce=state.typeBoost?8:5;});
    if(id==='shirabe')once(s.format==='word',()=>{state.nextPlus+=state.typeBoost?5:3;});
    if(id==='hibiki')once(s.format==='accent',()=>{state.nextPlus+=state.typeBoost?6:4;});
    if(id==='kotonoha')once(s.format==='q11',()=>{state.block+=state.typeBoost?9:6;});
    return triggered;
  }
  function applyCard(s,name,targetId,boost=0){const candidates=alive();const target=state.enemies.find(e=>e.id===targetId&&e.hp>0)||candidates[0];let halfBoostActive=false;
    if(s.d2Family){
      if(s.hpCost){if(state.hp<=s.hpCost)return null;state.hp-=s.hpCost;}
      // A self-HP cost is paid before checking the 50% threshold.
      halfBoostActive=Boolean(s.halfBoost&&state.hp<=state.maxHp/2);
      s=d2SkillValues(s,boost);
    }
    const impact={halfBoost:halfBoostActive,shieldAbsorbed:0};
    const spentBlock=s.consumeBlock?Math.min(state.block,s.consumeBlock):0;
    const priorAttacks=Math.min(3,state.attackSkillCount||0);
    const strike=(s.dmg||0)+(s.blockStrike?Math.min(36,Math.floor(state.block*s.blockStrike)):0)+(s.scaleGrow?state.growUses*s.scaleGrow:0)+(s.scaleDiscard?state.discardedTurn*s.scaleDiscard:0)+(s.scaleRetrieve?state.recoveredTurn*s.scaleRetrieve:0)+(s.bonusDmg&&state.correctFormats.length>=s.formatCount?s.bonusDmg:0)+(s.grow?state.growUses*s.grow:0)+(s.scaleUnique?Math.min(5,new Set(state.turnUsedNames).size)*s.scaleUnique:0)+(s.scaleUsed?Math.min(10,state.used.length)*s.scaleUsed:0)+(s.scaleBlock?state.block*s.scaleBlock:0)+(s.scaleTurn?(state.turn-1)*s.scaleTurn:0)+(s.perPriorAttackDmg?priorAttacks*s.perPriorAttackDmg:0)+spentBlock*2+(s.lowHpBonus&&state.hp<=state.maxHp/2?s.lowHpBonus:0);
    if(spentBlock)state.block-=spentBlock;
    if(state.momentumActive && s.type==='attack' && s.rank!=='BASIC'){
      state.momentumAttackCount++;
      if(state.momentumAttackCount%2===0){state.ap++;state.apTotal++;}
    }
    if(strike){const victims=s.range>=3?candidates:s.range===2?[target,...candidates.filter(x=>x!==target)].slice(0,2):[target];
      const firstAttackBonus=!state.artifactBattleUses.has('FirstAttack')?(hasArtifact('PowerFang')?4:0):0;
      const firstAttackMultiplier=!state.artifactBattleUses.has('MonopolyCrown')&&hasArtifact('MonopolyCrown')?2:1;
      const raw=((strike+state.nextPlus+(state.artifactCompound||0))*state.buff+firstAttackBonus)*firstAttackMultiplier;
      if(firstAttackMultiplier>1)state.artifactBattleUses.add('MonopolyCrown');
      const defeated=[];let hpDamage=0;
      victims.forEach(e=>{const beforeHp=e.hp;let amount=raw+(s.executeHalf&&e.hp<=e.maxHp/2?s.executeHalf:0);if(!s.pierce){const bypass=Math.min(e.shield,state.shieldPierce);const absorbed=Math.min(Math.max(0,e.shield-bypass),amount);e.shield-=absorbed;impact.shieldAbsorbed+=absorbed;amount-=absorbed;}e.hp=Math.max(0,e.hp-amount);hpDamage+=beforeHp-e.hp;if(e.hp===0)defeated.push(e);if(e.hp>0&&e.thorns)state.hp=Math.max(1,state.hp-e.thorns);});
      if(defeated.length){
        if(s.killAp&&!state.chainApGained){state.ap+=1;state.apTotal+=1;state.chainApGained=1;}
        if(s.killSplash){for(const e of alive()){const absorbed=Math.min(e.shield,s.killSplash);e.shield-=absorbed;e.hp=Math.max(0,e.hp-(s.killSplash-absorbed));}}
        if(s.sweepKillAp){state.ap+=s.sweepKillAp;state.apTotal+=s.sweepKillAp;}
      }
      if(s.chainAp&&state.artifactAttacks>=1&&!state.chainApGained){state.ap+=s.chainAp;state.apTotal+=s.chainAp;state.chainApGained=1;}
      if(s.type==='attack'&&state.attackGuardCap){state.block+=Math.min(state.attackGuardCap,Math.floor(hpDamage/2));state.attackGuardCap=0;}
      if(s.type==='attack')state.attackSkillCount++;
      state.artifactAttacks=(state.artifactAttacks||0)+1;
      if(defeated.some(e=>e.kind==='conductor')&&alive().length)state.breakMessage='指揮を断った！ 味方強化が消滅';
      else if(defeated.some(e=>e.kind==='sentinel')&&alive().length)state.breakMessage='守護を突破！ 味方への防御支援が消滅';
      else if(defeated.some(e=>e.kind==='support')&&alive().length)state.breakMessage='回復役を撃破！ 回復支援が消滅';
      if(firstAttackBonus)state.artifactBattleUses.add('FirstAttack');
      if(hasArtifact('CompoundInterest'))state.artifactCompound=Math.min(8,state.artifactCompound+2);
      state.buff=1;state.nextPlus=0;state.shieldPierce=0;}
    if(s.seedAtBlock&&state.block>=s.seedAtBlock)state.growUses++;
    if(s.block){
      const recoveryBonus=state.recoveredTurn>0?(s.recoveryBlock||0):0;
      const guardBonus=s.type==='guard'?state.nextGuardBlock:0;
      state.block+=Math.max(0,s.block+recoveryBonus+guardBonus+(s.perPriorAttackBlock?priorAttacks*s.perPriorAttackBlock:0)-(state.guardPriceCut||0));
      if(s.type==='guard')state.nextGuardBlock=0;
    }
    if(s.bonusBlock&&state.correctFormats.length>=s.formatCount)state.block+=s.bonusBlock;
    if(s.bonusBlockPerEnemy)state.block+=candidates.length*s.bonusBlockPerEnemy;
    if(s.drawIfGuard&&state.block>=s.drawIfGuard)draw(1);
    if(s.healIfGuard&&state.block>=s.healIfGuard)state.hp=Math.min(state.maxHp,state.hp+5);
    if(s.drawIfLow&&state.hp<=state.maxHp/2)draw(s.drawIfLow);
    if(s.healIfLow&&state.hp<=state.maxHp/2)state.hp=Math.min(state.maxHp,state.hp+s.healIfLow);
    if(s.grow)state.growUses++;
    if(s.growGain)state.growUses+=s.growGain;
    if(s.momentum){state.momentumActive=true;state.momentumAttackCount=0;}
    if(s.encourageHeal){state.encourageHeal=s.encourageHeal;state.encourageCount=0;}
    if(s.nextGuardBlock)state.nextGuardBlock=s.nextGuardBlock;
    if(s.attackGuardCap)state.attackGuardCap=s.attackGuardCap;
    if(s.nextAttackApCut)state.nextAttackApCut=s.nextAttackApCut;
    if(s.gainAp){state.ap+=s.gainAp;state.apTotal+=s.gainAp;}
    if(s.exchangeBlockAp&&!state.marginCallUsed){const gained=Math.floor(state.block/s.exchangeBlockAp);state.block-=gained*s.exchangeBlockAp;state.ap+=gained;state.apTotal+=gained;state.marginCallUsed=true;}
    if(s.reserveAp){state.reserveAp=s.reserveAp;state.reserveUsed=true;}
    if(s.heal)state.hp=Math.min(state.maxHp,state.hp+s.heal);
    if(s.healToHalf)state.hp=Math.max(state.hp,Math.floor(state.maxHp/2));
    if(s.healPct)state.hp=Math.min(state.maxHp,state.hp+Math.round(state.maxHp*s.healPct/100));
    if(s.cancel&&target&&target.hp>0)target.canceled=true;
    if(s.weaken&&target&&target.hp>0)target.weak+=s.weaken;
    if(s.buff)state.buff=2;if(s.nextPlus)state.nextPlus+=s.nextPlus;
    if(s.carry)state.carry=Math.max(state.carry,s.carry);
    if(s.carryAll)state.carryAll=true;
    if(s.draw&&!s.discardChoose&&!s.sealChoose&&!s.discard)draw(s.draw);
    if(s.retrieve)takeUsed(s.retrieve,s.retrievedApCut||0);
    if(s.tutor&&state.hand.length<MAX_HAND)pickCard('山札からSKILLを選ぶ','選んだカードは、このターン次の使用AP−1',state.deck.map((card,index)=>({name:card,index})),(card,index)=>{
      const actual=state.deck[index]===card?index:state.deck.indexOf(card);
      if(actual>=0&&state.hand.length<MAX_HAND){state.hand.push(state.deck.splice(actual,1)[0]);state.handDiscounts.push(1);state.handBoosts.push(0);(state.handQuestions||=[])[state.hand.length-1]=null;}
    });
    if(s.replay)replayUsed();
    if(s.discardChoose)discardHand(s.discardChoose,s.draw||0);
    else if(s.sealChoose)discardHand(s.sealChoose,s.draw||0,true);
    else if(s.discard)discardHand(s.discard,s.draw||0);
    return impact;
  }
  function giveEnemyShield(enemy,amount){
    if(!enemy||amount<=0)return;
    let gained=amount;
    if(hasArtifact('NoReturnStamp')&&!state.artifactBattleUses.has('NoReturnStamp')){
      gained=Math.max(0,amount-8);
      state.artifactBattleUses.add('NoReturnStamp');
    }
    enemy.shield+=gained;
  }
  function giveEnemyHealing(enemy,amount){
    if(!enemy||amount<=0)return;
    const reduction=hasArtifact('SecurityBell')?Math.min(8,Math.ceil(amount/2)):0;
    enemy.hp=Math.min(enemy.maxHp,enemy.hp+Math.max(0,amount-reduction));
  }
  function endTurn(bossAnswer){if(state.phase!=='battle'||state.pending||state.cardSelection)return;
    const hasQuizChallenge=it=>Boolean(it.quizFormat||(typeof bossChallengeFormats==='function'&&bossChallengeFormats(it).length));
    if(alive().some(e=>!e.canceled&&hasQuizChallenge(intent(e)))&&typeof bossAnswer!=='boolean'){openBossChallenge();return;}
    selectedHandIndex=-1;$('handCardPreview').hidden=true;
    const repeatedCard=state.turnUsedNames.length>new Set(state.turnUsedNames).size;
    state.enemies.forEach(e=>{if(e.kind==='d2_bump')e.thorns=0;});
    let total=0,junkAdded=0,nextGuardPriceCut=0,nextApTax=0,bossEvaded=false;const lifeStealers=[],attackers=[];const actions=[];for(const e of alive()){
      const it=intent(e);
      if(e.canceled){actions.push(`${e.name}：行動封じ`);e.canceled=false;e.weak=0;continue;}
      actions.push(`${e.name}：${it.label}`);
      if(hasQuizChallenge(it)&&bossAnswer===true){bossEvaded=true;e.weak=0;continue;}
      if(it.shield)giveEnemyShield(e,it.shield);
      if(it.thorns)e.thorns=it.thorns;
      if(it.interest)e.interest=Math.min(5,(e.interest||0)+it.interest);
      if(it.allyBoost)e.allyBoost=(e.allyBoost||0)+it.allyBoost;
      if(it.guardAlly){const ally=alive().find(x=>x.id!==e.id);giveEnemyShield(ally||e,it.guardAlly);}
      if(it.heal){const ally=alive().slice().sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp)[0];giveEnemyHealing(ally,it.heal);}
      if(it.junk)junkAdded+=it.junk;
      if(it.guardPriceCut)nextGuardPriceCut=Math.max(nextGuardPriceCut,it.guardPriceCut);
      if(it.apTax)nextApTax=Math.max(nextApTax,it.apTax);
      if(it.lifeSteal)lifeStealers.push({enemy:e,amount:it.lifeSteal});
      if(it.pierceBlock)state.block=Math.max(0,state.block-it.pierceBlock);
      const beforeAttack=total;
      if(it.repeatStrike&&repeatedCard)total+=Math.max(0,it.repeatStrike-e.weak);
      if(it.quizAttack&&bossAnswer===false)total+=Math.max(0,it.quizAttack-e.weak);
      if(it.attack)total+=Math.max(0,it.attack-e.weak);
      if(it.multiHit)for(const hit of it.multiHit)total+=Math.max(0,hit-e.weak);
      if(total>beforeAttack&&!attackers.includes(e))attackers.push(e);
      if(it.selfDamage)e.hp=Math.max(0,e.hp-it.selfDamage);
      if(e.kind==='d2_drunk'){e.drunkLastMove=e.drunkNextMove||(state.turn===1?'multi':null);e.drunkMoveTurn=0;}
      e.weak=0;}
    let taken=Math.max(0,total-state.block);
    if(taken&&hasArtifact('StoneCharm')&&!state.artifactBattleUses.has('StoneCharm')){taken=Math.max(0,taken-10);state.artifactBattleUses.add('StoneCharm');}
    if(total>0&&state.block>=total&&hasArtifact('CrackedMirror')&&!state.artifactBattleUses.has('CrackedMirror')&&attackers.length){
      const target=attackers[0];target.hp=Math.max(0,target.hp-6);
      state.artifactBattleUses.add('CrackedMirror');
    }
    let sealActivated=false;
    if(taken>=state.hp&&hasArtifact('FinalSettlementSeal')&&!state.finalSettlementUsed){
      state.hp=1;state.finalSettlementUsed=true;sealActivated=true;renderResources();
    }else state.hp=Math.max(0,state.hp-taken);
    if(hasArtifact('BadDebtReserve')&&state.hp>0&&state.hp<=maxHp()/2&&!state.artifactBattleUses.has('BadDebtReserve')){state.artifactNextGuard+=15;state.artifactBattleUses.add('BadDebtReserve');}
    if(taken>0)for(const {enemy,amount} of lifeStealers)giveEnemyHealing(enemy,amount);
    state.carryOver=state.carryAll?Math.max(0,state.block-total):Math.min(state.carry||0,Math.max(0,state.block-total));state.used.push(...state.hand.splice(0));state.handDiscounts=[];state.handBoosts=[];state.handQuestions=[];state.freeReplayCard=null;
    if(state.delayedRetryCard){state.deck.push(state.delayedRetryCard);state.delayedRetryCard=null;}
    // At most two junk cards are added in a turn. Correct answers exhaust them; wrong answers recycle through USED.
    for(let j=0;j<Math.min(2,junkAdded);j++)state.deck.splice(Math.floor(Math.random()*(state.deck.length+1)),0,'BadStock');
    if(state.hp<=0){GoimonDungeonMission.recordDefeat(state);playSfx('defeat');showChoice('defeat');return;}
    if(!alive().length){winBattle();return;}
    const bonusAp=Math.min(state.ap,state.reserveAp);const reserveGuard=hasArtifact('ReserveVault')?Math.min(2,state.ap)*2:0;state.turn++;state.apTotal=3+bonusAp;state.ap=Math.max(1,state.apTotal-nextApTax);state.reserveAp=0;state.reserveUsed=false;state.block=state.carryOver+reserveGuard+state.artifactNextGuard;state.guardPriceCut=nextGuardPriceCut;state.artifactNextGuard=0;state.carry=0;state.carryAll=false;state.buff=1;state.nextPlus=0;state.shieldPierce=0;state.commandUsed=false;state.discardedTurn=0;state.recoveredTurn=0;state.correctFormats=[];state.turnUsedNames=[];state.replayUsed=false;state.chainApGained=0;state.momentumActive=false;state.momentumAttackCount=0;state.encourageHeal=0;state.encourageCount=0;state.nextGuardBlock=0;state.attackGuardCap=0;state.nextAttackApCut=0;state.marginCallUsed=false;state.attackSkillCount=0;state.turnDamage=0;state.turnGuardGained=0;state.artifactTurnUses.clear();state.typeTurnUses.clear();state.typeCorrectNames.clear();state.artifactAttacks=0;state.artifactCardUses=0;state.artifactDraws=0;state.artifactCorrectStreak=0;state.artifactUniqueCards=[];state.artifactCompound=0;
    if(state.turn===2&&hasArtifact('TomorrowClaimSlip'))state.block+=7;
    if(hasArtifact('UndeliveredReply')&&!state.artifactBattleUses.has('UndeliveredReply')&&state.hp<=state.maxHp/2){state.hp=Math.min(state.maxHp,state.hp+8);state.artifactBattleUses.add('UndeliveredReply');}
    if(!alive().length){winBattle();return;}
    state.battleOpeningDraw=true;
    draw(5);
    state.battleOpeningDraw=false;renderBattle();
    const turnNotice=sealActivated?'最後の精算印：HP1で踏みとどまった！':bossEvaded?'全問正解！ 特殊技を完全回避':junkAdded?`不良在庫＋${Math.min(2,junkAdded)}枚`:taken?`HP −${taken}`:total?'防御成功':'敵が行動した';
    flashNotice(turnNotice);
    showBattleFx(total>0?'enemy':'guard',sealActivated?'✦ 最後の精算印！':bossEvaded?'✦ 完全回避！':taken?`💥 ${taken}ダメージ！`:total>0?'🛡 防御!':'✦ 敵が行動した');if(total>0)playSfx(taken>0?'hurt':'guard');}
  // Rarity is rolled separately for each of the three offered cards.
  function rewardRank(mode,roll){
    if(mode==='eliteReward')return roll<.95?'R':'SR';
    if(mode==='bossReward')return roll<.20?'R':'SR';
    if(mode==='treasure')return roll<.80?'N':'R';
    return roll<.95?'N':'R';
  }
  function rewardOptions(mode){const possible=availableRewardSkills().filter(canAddSkill);
    const offered=[];for(let i=0;i<3&&possible.length;i++){
      const rank=rewardRank(mode,Math.random());const pool=possible.filter(x=>skills[x].rank===rank);
      // If all cards of a rarity are already owned/offered, substitute an available card.
      const chosen=weightedReward(pool.length?pool:possible);offered.push(chosen);possible.splice(possible.indexOf(chosen),1);
    }return offered;}
  function openShop(){
    state.artifactDiscountUsed=false;
    const available=availableRewardSkills().filter(canAddSkill);
    const n=random(available.filter(x=>skills[x].rank==='N'));
    const r=random(available.filter(x=>skills[x].rank==='R'));
    const a=artifactRoll('shop');
    state.shopStock=[
      {type:'skill',key:n,price:25,name:n?skills[n].label:'N-SKILL',detail:n?briefEffect(skills[n]):'売り切れ',icon:'⚔',sold:!n},
      {type:'skill',key:r,price:65,name:r?skills[r].label:'R-SKILL',detail:r?briefEffect(skills[r]):'売り切れ',icon:'✷',sold:!r},
      {type:'artifact',key:a,price:artifactPrice(a),name:a?`${artifacts[a].name} · ${artifacts[a].rank}`:'ARTIFACT',detail:a?artifacts[a].effect:'売り切れ',icon:a?artifacts[a].icon:'◈',sold:!a},
      {type:'heal',price:25,name:'HP＋25',detail:'最大HPまで回復',icon:'✚',sold:false},
      {type:'remove',price:35,name:'カード削除',detail:'STRIKEかGUARDを1枚削除',icon:'↶',sold:false}
    ];
    showChoice('shop');
  }
  function renderShop(){
    $('choiceEyebrow').textContent='SHOP';$('choiceTitle').textContent=`SHOP　◉ ${state.coins} COIN`;
    $('choiceDescription').textContent='商品をタップして効果を確認。購入は確認画面で決定できます。各商品1回限り。';
    $('choiceCards').innerHTML=state.shopStock.map((x,i)=>{
      const price=shopPrice(x),canAfford=state.coins>=price;
      const icon=x.type==='artifact'&&x.key?artifactPicture(x.key):`<span class="shop-icon">${x.icon}</span>`;
      const short=x.type==='skill'&&x.key?rewardShortEffect(getSkill(x.key)):x.detail.replace(/（[^）]*）/g,'');
      return `<button class="shop-item ${x.sold?'sold':''} ${!canAfford?'unaffordable':''}" type="button" data-buy="${i}" ${x.sold?'disabled':''} aria-label="${escapeHtml(x.name)}、${price} COIN。タップして詳細を確認">${icon}<strong>${escapeHtml(x.name)}</strong><small>${escapeHtml(short)}</small><span class="shop-more">${x.sold?'購入済み':'詳細を見る'}</span><b>${x.sold?'SOLD':price?price+' COIN':'FREE'}</b></button>`;
    }).join('');
    $('choiceCards').querySelectorAll('[data-buy]').forEach(b=>b.onclick=()=>selectShopItem(Number(b.dataset.buy)));
    $('skipChoice').textContent='SHOPを出る';
  }
  function selectShopItem(index){
    if(state.choiceMode!=='shop')return;
    const item=state.shopStock[index];if(!item||item.sold)return;
    playSfx('select');rewardSelection={kind:'shop',key:index};
    const price=shopPrice(item),enough=state.coins>=price;
    $('rewardPreviewRank').textContent=item.type==='artifact'?'ARTIFACT':item.type==='skill'?'SHOP · SKILL':'SHOP';
    $('rewardPreviewName').textContent=item.name;
    $('rewardPreviewAp').textContent=`${price} COIN`;
    $('rewardPreviewEffect').textContent=item.type==='skill'&&item.key?effects(getSkill(item.key)):item.detail;
    $('rewardPreviewFormat').textContent=item.type==='skill'&&item.key?`問題形式：${FMT[getSkill(item.key).format]||getSkill(item.key).format}`:item.type==='remove'?'STRIKEまたはGUARDを選択して削除します。':item.type==='heal'?'最大HPを超えて回復することはありません。':'この冒険中ずっと有効です。';
    $('rewardPreview').hidden=false;
    $('confirmRewardBtn').hidden=false;
    $('confirmRewardBtn').disabled=!enough;
    $('confirmRewardBtn').textContent=enough?'この商品を購入する':'COINが足りません';
    $('rewardPreviewClose').focus?.();
  }
  function shopPrice(item){if(!item)return Infinity;
    const half=hasArtifact('ShareholderTicket') ? 0.8 : 1;
    const firstPurchase=hasArtifact('PowerLeaf')&&!state.artifactDiscountUsed ? 0.2 : 1;
    return Math.ceil(item.price*half*firstPurchase);
  }
  function buyShop(index){const item=state.shopStock[index];if(!item||item.sold||state.coins<shopPrice(item))return;
    if(item.type==='remove'){state.shopRemoveIndex=index;state.removeOrigin='shop';showChoice('removeCard');return;}
    state.coins-=shopPrice(item);item.sold=true;
    if(hasArtifact('PowerLeaf'))state.artifactDiscountUsed=true;
    if(item.type==='skill')state.owned.push(item.key);
    if(item.type==='artifact'){playSfx('artifact');acquireArtifact(item.key);}else playSfx('confirm');
    if(item.type==='heal')state.hp=Math.min(state.maxHp,state.hp+25);
    showChoice('shop');
  }
  function winBattle(){playSfx('victory');state.fight++;
    state.actFight++;
    awardBadge('firstWin');
    if(state.dungeon===2)awardBadge('stage2Win');
    if(!state.battleWrongQuestions?.length){awardBadge('perfectFight');awardBadge(state.dungeon===2?'stage2Perfect':'stage1Perfect');}
    if(state.hp<=10)awardBadge('clutchWin');
    state.choiceOffer=null;state.eliteArtifactOffer=null;state.choiceEvent=null;state.choiceSpecialOptions=null;
    if(hasArtifact('LifeSeed'))state.hp=Math.min(state.maxHp,state.hp+3);
    if(hasArtifact('CoinCharm'))state.coins+=5;
    if(hasArtifact('FinalBalanceSheet')&&state.block>=10)state.maxHp+=6;
    state.lastBattleArtifact=null;
    if(state.currentEncounter.nodeType==='elite')state.eliteArtifactOffer=artifactRoll('elite');
    if(state.currentEncounter.nodeType==='boss'){
      const drop=artifactRoll('boss');
      if(drop){acquireArtifact(drop);state.lastBattleArtifact=drop;}
    }
    if(state.currentEncounter.nodeType==='boss'){
      awardBadge('actBoss');
      awardBadge(state.dungeon===2?'stage2Boss':'stage1Boss');
      if(state.dungeon===2)recordRun('boss'+state.act);
      else if(state.act===2)recordRun('boss2');
      if(state.act===3){awardBadge(state.dungeon===2?'secondClear':'firstClear');queueClearReward();recordRun('clear');clearCheckpoint();showChoice('complete');syncClearRewards();if(state.dungeon===1)showDawnSequence();else showStationDawnSequence();}
      else {showChoice('special');if(state.dungeon===1)showActInterlude(state.act);else showStationActInterlude(state.act);}
      return;
    }
    state.coins+=state.currentEncounter.nodeType==='elite'?25:12;
    showChoice(state.currentEncounter.nodeType==='elite'?'eliteReward':'reward');}
  function selectUpgrade(index,silent=false){
    const basicName=index===-1?'Attack':index===-2?'Guard':null;
    if(state.choiceMode!=='upgrade'||!Number.isInteger(index)||!(basicName?state[basicName==='Attack'?'basicAttack':'basicGuard']>0:state.owned[index]&&!state.owned[index].endsWith('+')))return;
    if(!silent)playSfx('select');
    upgradeSelectionIndex=index;
    const name=basicName||state.owned[index],before=getSkill(name),after=getSkill(name+'+');
    $('choiceCards').querySelectorAll('[data-upgrade-index]').forEach(button=>{
      const selected=Number(button.dataset.upgradeIndex)===index;
      button.classList.toggle('selected',selected);
      button.setAttribute('aria-pressed',String(selected));
    });
    $('upgradePreview').innerHTML=`<div class="upgrade-preview-heading"><span class="upgrade-preview-icon">${escapeHtml(after.icon)}</span><div><small>強化内容を比較</small><h3>${escapeHtml(before.label)} <span>→ ${escapeHtml(after.label)}</span></h3></div></div>
      <div class="upgrade-compare"><div class="upgrade-compare-card"><span class="upgrade-state-label">強化前</span><strong>${before.ap} AP</strong><p>${escapeHtml(effects(before))}</p><small>${escapeHtml(FMT[before.format]||'問題形式なし')}</small></div>
      <div class="upgrade-compare-card upgraded"><span class="upgrade-state-label">強化後</span><strong>${after.ap} AP</strong><p>${escapeHtml(effects(after))}</p><small>${escapeHtml(FMT[after.format]||'問題形式なし')}</small></div></div>
      <p class="upgrade-hint">確認して「このSKILLを強化する」を押すと、1枚だけ強化します。</p>`;
    $('confirmUpgradeBtn').hidden=false;
    $('confirmUpgradeBtn').textContent=`${after.label} に強化する`;
  }
  function confirmUpgrade(){
    if(state.choiceMode!=='upgrade'||upgradeSelectionIndex===null)return;
    const index=upgradeSelectionIndex;
    const basicName=index===-1?'Attack':index===-2?'Guard':null;
    if(!(basicName?state[basicName==='Attack'?'basicAttack':'basicGuard']>0:state.owned[index]&&!state.owned[index].endsWith('+')))return;
    playSfx('confirm');
    if(basicName){state[basicName==='Attack'?'basicAttack':'basicGuard']--;state.owned.push(basicName+'+');}
    else state.owned[index]+='+';
    upgradeSelectionIndex=null;
    state.upgradeSource=null;
    state.upgradeFromEvent=false;
    advance();
  }
  function selectRewardSkill(name){
    if(!['reward','eliteReward'].includes(state.choiceMode)||!state.choiceOffer?.includes(name)||!canAddSkill(name))return;
    playSfx('select');
    rewardSelection={kind:'skill',key:name};
    const s=getSkill(name);
    $('rewardPreviewRank').textContent=`${s.rank} · ${DECK_TYPES[s.type]||'SKILL'}`;
    $('rewardPreviewName').textContent=s.label;
    $('rewardPreviewAp').textContent=`${s.ap} AP`;
    $('rewardPreviewEffect').textContent=effects(s);
    $('rewardPreviewFormat').textContent=`問題形式：${FMT[s.format]||s.format}`;
    $('rewardPreview').hidden=false;
    $('rewardPreviewClose').focus?.();
    $('confirmRewardBtn').hidden=false;$('confirmRewardBtn').disabled=false;
    $('confirmRewardBtn').textContent='TAKE SKILL';
    $('choiceCards').querySelectorAll('[data-reward]').forEach(btn=>{const active=btn.dataset.reward===name;btn.setAttribute('aria-pressed',String(active));btn.classList?.toggle?.('reward-selected',active);});
    $('choiceCards').querySelectorAll('[data-elite-artifact]').forEach(btn=>btn.classList?.remove?.('reward-selected'));
  }
  function selectSpecialReward(id){
    if(state.choiceMode!=='special')return;
    const option=state.choiceSpecialOptions?.find(option=>option.id===id&&!option.disabled);
    if(!option)return;
    playSfx('select');
    rewardSelection={kind:'special',key:id};
    $('rewardPreviewRank').textContent=option.label;
    $('rewardPreviewName').textContent=option.title;
    $('rewardPreviewAp').textContent='ACT報酬';
    $('rewardPreviewEffect').textContent=option.detail;
    $('rewardPreviewFormat').textContent='獲得を決定すると次のACTに進みます。';
    $('rewardPreview').hidden=false;
    $('rewardPreviewClose').focus?.();
    $('confirmRewardBtn').hidden=false;$('confirmRewardBtn').disabled=false;
    $('confirmRewardBtn').textContent='この報酬を獲得する';
    $('choiceCards').querySelectorAll('[data-special]').forEach(btn=>{const active=btn.dataset.special===id;btn.setAttribute('aria-pressed',String(active));btn.classList?.toggle?.('reward-selected',active);});
  }
  $('rewardPreviewClose').onclick=()=>{
    rewardSelection=null;
    $('rewardPreview').hidden=true;
    $('confirmRewardBtn').hidden=true;
    $('confirmRewardBtn').disabled=true;
    $('choiceCards').querySelectorAll('.reward-selected').forEach(button=>{
      button.classList.remove('reward-selected');
      button.setAttribute('aria-pressed','false');
      button.focus();
    });
  };
  function confirmReward(){
    const selection=rewardSelection;if(!selection)return;
    playSfx('confirm');
    rewardSelection=null;
    if(selection.kind==='skill'&&['reward','eliteReward'].includes(state.choiceMode)&&state.choiceOffer?.includes(selection.key))rewardPicked(selection.key);
    else if(selection.kind==='special'&&state.choiceMode==='special')chooseSpecial(selection.key);
    else if(selection.kind==='shop'&&state.choiceMode==='shop')buyShop(selection.key);
  }
  const storeEvents={
    register:{
      title:'釣り銭の合わないレジ',
      scene:'客のいないレジが開き、昨日と同じ時刻のレシートが印刷される。釣り銭の数字だけが毎回違う。',
      choices:[
        {label:'奥の硬貨まで拾う',effect:'HP−7 ／ COIN＋22',hp:-7,coins:22},
        {label:'受け皿の硬貨だけ拾う',effect:'COIN＋6',coins:6}
      ]
    },
    cafe:{
      title:'二人分の夜食',
      scene:'閉店した食堂に、あなたと相棒の名前で予約が入っている。二つの椅子はまだ温かい。',
      choices:[
        {label:'相棒と定食を分ける',effect:'COIN−12 ／ HP＋25',coins:-12,hp:25},
        {label:'無料のお茶を飲む',effect:'HP＋7',hp:7}
      ]
    },
    tailor:{
      title:'試着室の仕立屋',
      scene:'カーテンの向こうから採寸の声がする。隙間に見える足は、相棒と同じ形をしている。',
      choices:[
        {label:'相棒の外套を仕立てる',effect:'COIN−20 ／ この挑戦の最大HPと現在HP＋8',coins:-20,maxHp:8,hp:8},
        {label:'ほつれだけ直す',effect:'HP＋6',hp:6}
      ]
    },
    exchange:{
      title:'返品専用カウンター',
      scene:'「お帰りのお客様は、一品お返しください」。カウンターの奥では、閉店のはずのない日付を何度も書き直している。',
      choices:[
        {label:'通常攻撃を返品する',effect:'基本の攻撃カード−1枚 ／ COIN＋10',card:'basicAttack',coins:10},
        {label:'通常防御を返品する',effect:'基本の防御カード−1枚 ／ COIN＋10',card:'basicGuard',coins:10}
      ]
    },
    clock:{
      title:'止まった大時計',
      scene:()=>statsFor(1).clears>=1?'昨日も午前0時だった。止まった秒針に触れると、一瞬だけ昨日の自分の足音が聞こえる。':'大時計は午前0時を指したまま。針を動かしても、目を離すと元の位置に戻っている。',
      choices:[
        {label:'針を戻して別の可能性を探す',effect:'別の「？」イベントを引き直す',action:'reroll'},
        {label:'時計のそばで休む',effect:'HP＋12',hp:12}
      ]
    },
    broadcast:{
      title:'途切れる館内放送',
      scene:()=>statsFor(1).clears>=1?'「営業を続行してください」ザザッ……昨日、MIKAが話したときと同じ雑音だ。「……上へ。お願い……」':'「本日もご来店ありがとうございます」ザザッ……「……たすけて」。放送はすぐにいつもの接客案内へ戻った。',
      choices:[
        {label:'放送に従って保管棚を探す',effect:'RランクのSKILLを1枚受け取る',action:'skill'},
        {label:'相棒と耳を澄ませる',effect:'HP＋10',hp:10}
      ]
    },
    sale:{
      title:'終わらない閉店セール',
      scene:'「閉店特価・60% OFF！」の札が並ぶ。何年も前に閉まった売り場には、今でも特別な品が届き続けている。',
      discountArtifacts:true
    },
    passage:{
      title:'従業員専用通路',onlyReturn:true,
      scene:'昨日は閉まっていた扉が、わずかに開いている。奥の古い案内板には「百貨店前駅・貨物口」。だが、その先は錆びた鍵で閉ざされていた。',
      choices:[
        {label:'古い整備道具でSKILLを磨く',effect:'SKILLを1枚＋強化',action:'upgrade'},
        {label:'残された備品を回収する',effect:'COIN＋14',coins:14}
      ]
    }
  };
  // Eight fixed illustrated encounters. The contents match the prepared prop-only artwork.
  const stationEvents={
    umbrella:{title:'返却されない傘',image:STATION_EVENTS.unclaimedUmbrellas,scene:'忘れ物保管所に、何年も前の引取札が付いた傘が並ぶ。古い制服の男が、同じ一本を何度も磨いていた。「明日にはきっと、駅に人が戻りますから」男の声だけが、がらんとした部屋に響いた。',storyNote:'傘には雨の跡すらない。ここで繰り返されているのは、誰かの帰りではなく、かつての仕事の記憶なのかもしれない。',choices:[
      {label:'明日の引取札を結び直す',effect:'HP−10 ／ 限定ARTIFACT「明日の引取札」',hp:-10,artifact:'TomorrowClaimSlip'},
      {label:'濡れた傘を乾かす',effect:'HP＋12',hp:12}
    ]},
    song:{title:'途中で止まった歌',image:STATION_EVENTS.unfinishedSong,scene:'古びた楽譜に「駅の開業記念合唱」と書かれている。かつて管理人と駅員たちが歌ったらしい。棚の奥から楽しげな歌声が響くが、最後の一節だけが途切れてしまう。',storyNote:'楽譜の余白には「次の記念日にも、みんなで」とある。その記念日は、もう何年も前に過ぎていた。',choices:[
      {label:'途切れた旋律を歌い継ぐ',effect:'限定SKILL「LAST VERSE」を獲得',skill:'LastVerse'},
      {label:'今は静かに楽譜を閉じる',effect:'HP＋10',hp:10}
    ]},
    postcard:{title:'子どもの絵はがき',image:STATION_EVENTS.childPostcard,scene:'赤い列車と大きな百貨店が、同じ絵はがきに描かれている。裏には子どもの字で「また駅前に買い物に行こうね」。返事を書くための余白は、真っ白なままだった。',storyNote:'消印は、まだ駅前に買い物客があふれていた頃の日付。いま、絵はがきに描かれた二つの場所はどちらも閉ざされている。',choices:[
      {label:'書けなかった返事を届ける',effect:'HP−8 ／ 限定ARTIFACT「届かなかった返事」',hp:-8,artifact:'UndeliveredReply'},
      {label:'絵をそっと持ち帰る',effect:'COIN＋12',coins:12}
    ]},
    childTicket:{title:'古い子ども用切符',image:STATION_EVENTS.childTicket,scene:'ホームの長椅子に、昔の子ども用切符が置かれている。色あせた紙なのに、印字だけが妙に新しい。発行日は、駅が廃止された翌日になっていた。',storyNote:'改札の外には誰もいない。使われるはずのなかった切符まで、この駅は作り続けている。',choices:[
      {label:'改札を通れるよう道を開く',effect:'限定SKILL「SAFE PASSAGE」を獲得',skill:'SafePassage'},
      {label:'駅員室へ届ける',effect:'COIN＋15',coins:15}
    ]},
    timetable:{title:'午前0時の時刻表',image:STATION_EVENTS.midnightTimetable,scene:'古い時刻表には、最終列車の欄だけ何度も同じ時刻が記されている。眼鏡の検札係が出発印を押すと、紙の上からその印が消えた。大時計は、また午前0時を指している。',storyNote:'列車が戻るのではない。駅そのものが「最後の運行前」へ巻き戻されているようだ。',choices:[
      {label:'「次の発車」を確認する',effect:'限定SKILL「ALL CLEAR」を獲得',skill:'AllClear'},
      {label:'次の便まで身を休める',effect:'HP＋15',hp:15}
    ]},
    punch:{title:'切れない検札鋏',image:STATION_EVENTS.uncuttableTicket,scene:'机に古い検札鋏と切符がある。確かに開けた穴が、青白い光とともにふさがった。鋏を握る眼鏡の男は「検札は、まだ終わっていません」と繰り返す。',storyNote:'男の指先には、長年鋏を使った痕が残っている。姿だけでなく、仕事への執着までも写し取られているようだった。',choices:[
      {label:'切符の穴をもう一度確かめる',effect:'HP−12 ／ 限定ARTIFACT「塞がる切符穴」',hp:-12,artifact:'ClosingTicketHole'},
      {label:'鋏を元の場所に戻す',effect:'SKILLを1枚＋強化',action:'upgrade'}
    ]},
    seat:{title:'誰もいない指定席',image:STATION_EVENTS.emptyReservedSeat,scene:'無人の車内で、指定席のランプだけが赤く灯る。座面は誰かが座ったようにへこんでいるのに、車窓には何も映らない。席の下には、最終営業日の乗車案内が落ちていた。',storyNote:'いない乗客の席まで、駅はあの日の賑わいを再現している。まるで空席を認めたくないかのように。',choices:[
      {label:'空席の帰り道を探す',effect:'限定SKILL「HOMEBOUND」を獲得',skill:'Homebound'},
      {label:'席を空けたまま見送る',effect:'防具を整える ／ 最大HP＋5・HP＋5',maxHp:5,hp:5}
    ]},
    meal:{title:'車掌のまかない',image:STATION_EVENTS.conductorMeal,scene:'誰もいない車掌室で、クリームシチューが湯気を立てている。使い込まれたレシピ帳には、大勢の駅員へ振る舞った日の献立が並ぶ。遠くから「かんぺち！」と陽気な声が聞こえた。',storyNote:'最後のページには「次はもっと大勢で食べる」とある。しかし、その次の日に駅はもう開かなかった。',choices:[
      {label:'温かいシチューを分け合う',effect:'HP＋25',hp:25},
      {label:'レシピを覚えておく',effect:'限定SKILL「PERFECT RECIPE」を獲得',skill:'PerfectRecipe'}
    ]}
  };
  const STATION_ACT_STORIES=[
    {title:'忘れ物保管所',lead:'廃止されたはずの地下駅が、午前0時だけ賑わいを取り戻す。忘れ物を磨き続ける管理人や、姿のない客の声。これは誰の記憶なのだろう。',reveal:'怪物はかつての管理人NAKAJIMAの生霊だった。最後の日の写真には、検札係と老車掌、そして百貨店の従業員も写っていた。'},
    {title:'こだまのホーム',lead:'切ったはずの切符が元に戻り、最終列車は発車前に巻き戻される。眼鏡の検札係も同じ仕事を繰り返している。誰がこの夜を終わらせないのか。',reveal:'検札係REIも、駅の記憶から生まれた生霊だった。郊外の大型ショッピングモールへ人が流れ、駅前の百貨店と地下駅が相次いで閉鎖されたと分かった。'},
    {title:'最終列車',lead:'駅と百貨店が閉じた後も、幻の賑わいだけが続いている。老車掌はなぜ午前0時を繰り返すのか。駅の再現と百貨店の怪異をつなぐ正体に迫る。',reveal:'駅の廃止を受け入れられなかったYOSHIは、賑わいを戻せば駅も復活すると信じた。その怨念が本人を乗っ取り、仲間の生霊と百貨店の幻まで生み出していた。怨念が解け、初めて本当の朝が来た。'}
  ];
  let storyLogOrigin=null;
  function renderStoryLog(){
    const reached=Math.max(1,Math.min(3,state.act));
    const cleared=state.choiceMode==='complete';
    const place=state.choiceMode==='actReady'?'次のACTへ出発前':`AREA ${Math.min(9,(state.stage||0)+1)} / 9`;
    $('storyLogIntro').textContent=`ACT ${reached} / 3 · ${place}　｜　この挑戦で見つけた手がかりを振り返ろう。`;
    const acts=STATION_ACT_STORIES.map((act,i)=>{
      const number=i+1,locked=number>reached,done=number<reached||(number===3&&cleared);
      const status=locked?'未到達':done?'調査済み':'調査中';
      if(locked)return `<div class="story-trail-locked"><span>ACT ${number}</span><strong>？？？？？</strong><small>進むと物語が開きます</small></div>`;
      return `<details class="story-trail-card" ${number===reached?'open':''}><summary><span class="story-trail-number">ACT ${number}</span><span class="story-trail-heading"><strong>${escapeHtml(act.title)}</strong><small>${status}</small></span><span class="story-trail-chevron" aria-hidden="true">⌄</span></summary><div class="story-trail-body"><p>${escapeHtml(act.lead)}</p>${done?`<p class="story-trail-reveal">${escapeHtml(act.reveal)}</p>`:''}</div></details>`;
    }).join('');
    const discoveries=Array.isArray(state.storyDiscoveries)?state.storyDiscoveries:[];
    const seen=new Set();
    const eventCards=discoveries.filter(item=>{const id=typeof item==='string'?item:item?.id;if(!stationEvents[id]||seen.has(id))return false;seen.add(id);return true;}).map(item=>{
      const id=typeof item==='string'?item:item.id,act=stationEvents[id],chapter=typeof item==='string'?reached:item.act||reached;
      return `<details class="story-trail-card event"><summary><span class="story-trail-thumb"><img src="${escapeHtml(act.image)}" alt=""></span><span class="story-trail-heading"><strong>${escapeHtml(act.title)}</strong><small>ACT ${chapter} · ？で発見</small></span><span class="story-trail-chevron" aria-hidden="true">⌄</span></summary><div class="story-trail-body"><p>${escapeHtml(act.scene)}</p><p class="story-trail-reveal">${escapeHtml(act.storyNote)}</p></div></details>`;
    }).join('');
    $('storyLogEntries').innerHTML=`<div class="story-trail-section"><h3>物語の現在地</h3><div class="story-act-grid">${acts}</div></div><div class="story-trail-section"><h3>この挑戦で見つけた出来事 <small>${seen.size} / 8</small></h3>${eventCards||'<p class="story-trail-empty">まだ「？」イベントで記憶を見つけていません。探索で出会った出来事がここに残ります。</p>'}</div>`;
    $('storyJournalOpen').textContent=`⌁ 解放済みの「夜の記録」を読む（${journalUnlocked().length} / ${STATION_JOURNAL.length}）`;
  }
  function showStoryLog(){
    if(state.dungeon!==2)return;
    storyLogOrigin=document.activeElement;
    renderStoryLog();$('storyLogOverlay').hidden=false;
    $('storyLogClose').focus?.();
  }
  function closeStoryLog(){
    $('storyLogOverlay').hidden=true;
    storyLogOrigin?.focus?.();storyLogOrigin=null;
  }
  function drawMapEvent(){
    // The first visit features seven distinct department-store events.
    // The employee passage is an additional second-visit story event.
    const pool=state.dungeon===1
      ? Object.keys(storeEvents).filter(id=>!storeEvents[id].onlyReturn||statsFor(1).clears>=1)
      : Object.keys(stationEvents);
    let remaining=pool.filter(id=>!state.eventHistory?.includes(id));
    if(!remaining.length){
      const previous=state.eventHistory.at(-1);
      state.eventHistory=[];
      remaining=pool.filter(id=>id!==previous);
    }
    const id=random(remaining);
    state.eventHistory=[...(state.eventHistory||[]),id];
    if(state.dungeon===2){state.storyDiscoveries||=[];state.storyDiscoveries.push({id,act:state.act});}
    return id;
  }
  function storeEventLimit(option){
    if(state.coins+(option.coins||0)<0)return 'COIN不足';
    if(state.hp+(option.hp||0)<=0)return 'HP不足';
    if(option.card&&!basicCount(option.card==='basicAttack'?'Attack':'Guard'))return '対象カードなし';
    if(option.action==='upgrade'&&!state.owned.some(name=>!name.endsWith('+')&&skills[name]?.plus))return '強化できるSKILLなし';
    if(option.action==='skill'&&!eventBroadcastSkill())return 'SKILL候補なし';
    if(option.skill&&(!canAddSkill(option.skill)||state.owned.some(name=>baseName(name)===option.skill)))return '獲得済み';
    if(option.artifact&&hasArtifact(option.artifact))return '獲得済み';
    return '';
  }
  function eventSkillOffer(eventId,rank){
    if(state.choiceEvent!==eventId)return null;
    if(!state.choiceOffer){
      const available=availableRewardSkills().filter(name=>canAddSkill(name)&&skills[name].rank===rank);
      const chosen=random(available);
      state.choiceOffer=chosen?[chosen]:[];
    }
    return state.choiceOffer[0]&&canAddSkill(state.choiceOffer[0])?state.choiceOffer[0]:null;
  }
  const eventBroadcastSkill=()=>eventSkillOffer('broadcast','R');
  const saleArtifactPrice=id=>Math.ceil(artifactPrice(id)*.4);
  // Fixed, thematic sources; these six items are never in generic drops or SHOP stock.
  const eventArtifactOffers={
    broadcast:{artifact:'LostChildTicket',coins:-18},
    tailor:{artifact:'CrackedMirror',coins:-25},
    exchange:{artifact:'NoReturnStamp',hp:-12},
    register:{artifact:'SecurityBell',coins:-20},
    passage:{artifact:'VanishingFloorMap',coins:-30},
    clock:{artifact:'FinalSettlementSeal',coins:-15,hp:-22}
  };
  function storeEventChoices(id){
    const offer=state.dungeon===1?eventArtifactOffers[id]:null;
    if(!offer||hasArtifact(offer.artifact))return storeEvents[id].choices||[];
    const item=artifacts[offer.artifact];
    const cost=[offer.coins?`COIN−${-offer.coins}`:'',offer.hp?`HP−${-offer.hp}`:''].filter(Boolean).join(' ／ ');
    return [...(storeEvents[id].choices||[]),{...offer,label:`限定ARTIFACT：${item.name}`,effect:`${cost} ／ ${item.effect}`}];
  }
  function renderStoreEvent(id){
    const event=storeEvents[id];
    $('choiceTitle').textContent=event.title;
    $('choiceDescription').textContent=typeof event.scene==='function'?event.scene():event.scene;
    if(event.discountArtifacts){
      if(!state.choiceOffer){
        state.choiceOffer=Array.from({length:3}).reduce((list)=>{
          const next=artifactRoll('event',list);if(next)list.push(next);return list;
        },[]);
      }
      $('choiceCards').innerHTML=state.choiceOffer.map(art=>{
        const price=saleArtifactPrice(art),item=artifacts[art];
        return `<button type="button" class="artifact-choice" data-sale-artifact="${art}" ${state.coins<price?'disabled':''}>${artifactPicture(art)}<strong>${escapeHtml(item.name)} · ${item.rank}</strong><small>通常 ${artifactPrice(art)} → 特価 ${price} COIN${state.coins<price?'（COIN不足）':''}</small></button>`;
      }).join('')||'<p>売り場の商品はすべて売り切れていた。</p>';
      $('choiceCards').querySelectorAll('[data-sale-artifact]').forEach(btn=>btn.onclick=()=>{
        if(state.phase!=='choice'||state.choiceEvent!==id)return;
        const art=btn.dataset.saleArtifact,price=saleArtifactPrice(art);
        if(!state.choiceOffer.includes(art)||hasArtifact(art)||state.coins<price)return;
        state.coins-=price;playSfx('artifact');acquireArtifact(art);advance();
      });
      return;
    }
    const options=storeEventChoices(id);
    $('choiceCards').innerHTML=options.map((option,index)=>{
      const limit=storeEventLimit(option);
      const earned=option.action==='skill'?eventBroadcastSkill():null;
      const detail=earned?`${skills[earned].label}：${briefEffect(skills[earned])}`:option.effect;
      return `<button type="button" class="choice-action ${option.artifact?'event-only-artifact':''}" id="storeEvent${index}" ${limit?'disabled':''}>${option.artifact?artifactPicture(option.artifact):''}<strong>${escapeHtml(option.label)}</strong><small>${escapeHtml(detail)}${limit?'（'+limit+'）':''}</small></button>`;
    }).join('');
    options.forEach((option,index)=>{
      $('storeEvent'+index).onclick=()=>{
        if(state.phase!=='choice'||state.choiceEvent!==id||storeEventLimit(option))return;
        if(option.action==='reroll'){
          state.choiceOffer=null;state.choiceEvent=drawMapEvent();playSfx('confirm');showChoice('event');return;
        }
        if(option.action==='upgrade'){
          state.upgradeFromEvent=true;playSfx('confirm');showChoice('upgrade');return;
        }
        if(option.action==='skill'){
          const name=eventBroadcastSkill();if(!name)return;
          state.owned.push(name);playSfx('confirm');advance();return;
        }
        state.coins+=option.coins||0;
        state.maxHp+=option.maxHp||0;
        state.hp=Math.min(state.maxHp,state.hp+(option.hp||0));
        if(option.card)removeBasicCard(option.card==='basicAttack'?'Attack':'Guard');
        if(option.artifact)acquireArtifact(option.artifact);
        playSfx(option.artifact?'artifact':'confirm');
        advance();
      };
    });
  }
  function renderStationEvent(id){
    const event=stationEvents[id];if(!event)return;
    $('choiceEyebrow').textContent='THE LAST STATION · ?';
    $('choiceTitle').textContent=event.title;
    $('choiceDescription').textContent='この場所に残された記憶を読んでから、どうするか選ぼう。';
    const artwork=$('stationEventImage');if(artwork){artwork.src=event.image;artwork.alt=event.title+'の挿絵';artwork.hidden=false;}
    const storyLines=event.scene.split('。').map(line=>line.trim()).filter(Boolean).map(line=>line+'。');
    $('stationStoryText').innerHTML=[...storyLines.map(line=>`<p>${escapeHtml(line)}</p>`),`<p class="story-note">${escapeHtml(event.storyNote)}</p>`].join('');
    $('stationStoryCard').hidden=false;
    $('stationStoryCard').scrollTop=0;
    $('choiceCards').innerHTML=event.choices.map((option,index)=>{
      const limit=storeEventLimit(option);
      const item=option.artifact?artifacts[option.artifact]:null;
      const special=option.skill?skills[option.skill]:null;
      const detail=special?`${option.effect} · ${effects(special)}`:item?`${option.effect} · ${item.effect}`:option.effect;
      return `<button type="button" class="choice-action station-event-option" data-station-option="${index}" ${limit?'disabled':''}><strong>${escapeHtml(option.label)}</strong><small>${escapeHtml(detail)}${limit?'（'+limit+'）':''}</small></button>`;
    }).join('');
    $('choiceCards').querySelectorAll('[data-station-option]').forEach(button=>button.onclick=()=>{
      const option=event.choices[Number(button.dataset.stationOption)];
      if(state.phase!=='choice'||state.choiceEvent!==id||storeEventLimit(option))return;
      if(option.action==='upgrade'){state.upgradeFromEvent=true;state.upgradeSource='event';showChoice('upgrade');return;}
      state.coins+=option.coins||0;state.maxHp+=option.maxHp||0;
      state.hp=Math.min(state.maxHp,state.hp+(option.hp||0));
      if(option.skill)state.owned.push(option.skill);
      if(option.artifact)acquireArtifact(option.artifact);
      playSfx(option.artifact?'artifact':'confirm');advance();
    });
  }
  function showChoice(mode){state.choiceMode=mode;upgradeSelectionIndex=null;rewardSelection=null;setScreen('choice');$('choiceScreen').classList?.toggle?.('complete-scene',mode==='complete');$('choiceScreen').classList?.toggle?.('upgrade-scene',mode==='upgrade');$('choiceScreen').classList?.toggle?.('reward-scene',['reward','eliteReward','special'].includes(mode));$('choiceScreen').classList?.toggle?.('shop-scene',mode==='shop');$('choiceCards').innerHTML='';$('choiceCards').className=mode==='eliteReward'?'choice-cards elite-offers':'choice-cards';$('skipChoice').hidden=false;$('confirmUpgradeBtn').hidden=true;$('confirmRewardBtn').hidden=true;$('confirmRewardBtn').disabled=true;$('rewardPreview').hidden=true;
    $('choiceScreen').classList?.toggle?.('station-event-scene',mode==='event'&&state.dungeon===2);
    if($('stationEventImage'))$('stationEventImage').hidden=true;
    $('stationStoryCard').hidden=true;
    if(mode==='special'){
      const preferredRank=rewardRank('bossReward',Math.random());
      const eligible=availableRewardSkills().filter(canAddSkill);
      const skill=state.specialSkillOffer||random(eligible.filter(x=>skills[x].rank===preferredRank))||random(eligible.filter(x=>skills[x].rank===(preferredRank==='SR'?'R':'SR')));
      const boost=random(Object.keys(SPECIAL_BOOSTS).filter(id=>!state.specialBoosts.includes(id)));
      const alternate=random(Object.keys(SPECIAL_BOOSTS).filter(id=>id!==boost&&!state.specialBoosts.includes(id)));
      $('choiceEyebrow').textContent=`ACT ${state.act} BOSS DEFEATED`;$('choiceTitle').textContent=`${bossForAct().name} を撃破！`;
      $('choiceDescription').textContent=`3つの報酬から1つ選択。タップして詳細を確認。${state.lastBattleArtifact?'ARTIFACT「'+artifacts[state.lastBattleArtifact].name+'」を獲得。':''}`;
      const options=state.choiceSpecialOptions||[{id:'skill',label:'SPECIAL SKILL',title:skill?skills[skill].label:'SKILL',detail:skill?effects(skills[skill]):'候補なし',icon:'✦',className:'skill',disabled:!skill},
        !state.typeBoost&&TYPE_EFFECTS[state.type]?{id:'type',label:'TYPE BOOST',title:`${TYPE_LABELS[state.type]}の特性強化`,detail:TYPE_BOOST_EFFECTS[state.type],icon:'◈',className:'type'}:{id:alternate||boost,label:'SPECIAL BOOST',title:SPECIAL_BOOSTS[alternate||boost]?.name||'強化済み',detail:SPECIAL_BOOSTS[alternate||boost]?.effect||'候補なし',icon:'✧',className:'boost',disabled:!(alternate||boost)},
        {id:boost,label:'SPECIAL BOOST',title:SPECIAL_BOOSTS[boost]?.name||'強化済み',detail:SPECIAL_BOOSTS[boost]?.effect||'候補なし',icon:'✧',className:'boost',disabled:!boost}];
      state.choiceSpecialOptions=options;
      if(!state.specialSkillOffer)state.specialSkillOffer=skill;
      $('choiceCards').innerHTML=options.map(x=>{
        const short=x.id==='skill'&&state.specialSkillOffer?rewardShortEffect(getSkill(state.specialSkillOffer)):x.detail.replace(/（[^）]*）/g,'');
        return `<button type="button" class="special-choice ${x.className}" data-special="${x.id||''}" ${x.disabled?'disabled':''} aria-label="${escapeHtml(x.title)}、詳細を確認"><span class="special-label">${x.label}</span><span class="special-icon" aria-hidden="true">${x.icon}</span><strong>${escapeHtml(x.title)}</strong><small>${escapeHtml(short)}</small><span class="choice-more">詳細を見る</span></button>`;
      }).join('');
      $('choiceCards').querySelectorAll('[data-special]').forEach(b=>b.onclick=()=>selectSpecialReward(b.dataset.special));
      $('skipChoice').hidden=true;
    } else if(mode==='actReady'){
      $('choiceEyebrow').textContent='ACT CHECKPOINT';$('choiceTitle').textContent=`ACT ${state.act} に進もう！`;
      $('choiceDescription').textContent=`ここで中断可能。HP ${state.hp}/${maxHp()}、SKILL ${state.owned.length}種類、ARTIFACT ${state.artifacts.length}個、COIN ${state.coins}。このブラウザに再開データを保存しました。`;
      $('choiceCards').innerHTML=`<div class="choice-action"><strong>次の単語範囲</strong><small>${actWordLabel()}</small></div>`;
      $('skipChoice').textContent=`ACT ${state.act} を始める`;
    } else if(mode==='treasure'){
      $('choiceEyebrow').textContent='TREASURE';$('choiceTitle').textContent='ARTIFACTを発見！';
      $('choiceDescription').textContent='探索中ずっと有効。3つのARTIFACTから1つ選ぼう。';
      const offered=state.choiceOffer||Array.from({length:3}).reduce((acc)=>{const id=artifactRoll(state.choiceEvent?'event':'treasure',acc);if(id)acc.push(id);return acc;},[]);
      state.choiceOffer=offered;
      $('choiceCards').innerHTML=offered.map(id=>`<button class="artifact-choice" type="button" data-artifact="${id}">${artifactPicture(id)}<strong>${artifacts[id].name} · ${artifacts[id].rank}</strong><small>${artifacts[id].effect}</small></button>`).join('')||'<p>すべてのARTIFACTを入手済みです。</p>';
      $('choiceCards').querySelectorAll('[data-artifact]').forEach(b=>b.onclick=()=>{playSfx('artifact');acquireArtifact(b.dataset.artifact);advance();});
      $('skipChoice').textContent='獲得せずに進む';
    } else if(mode==='shop'){
      renderShop();
    } else if(mode==='removeCard'){
      const atCamp=state.removeOrigin==='camp';
      $('choiceEyebrow').textContent='DECK EDIT';$('choiceTitle').textContent='削除するカードを選ぼう';
      $('choiceDescription').textContent=atCamp?'基本カードを1枚削除して、デッキを整えよう。':'COINは削除確定時に消費します。';
      const removeChoices=[['Attack',state.basicAttack],['Attack+',state.owned.filter(x=>x==='Attack+').length],['Guard',state.basicGuard],['Guard+',state.owned.filter(x=>x==='Guard+').length]];
      $('choiceCards').innerHTML=removeChoices.filter(([,count])=>count>0).map(([id,count])=>`<button class="choice-action" data-remove="${id}"><strong>${getSkill(id).label}</strong><small>現在 ${count}枚 → 1枚削除</small></button>`).join('');
      $('choiceCards').querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{
        if(!atCamp){const item=state.shopStock[state.shopRemoveIndex];if(!item||item.sold||state.coins<shopPrice(item))return;state.coins-=shopPrice(item);item.sold=true;if(hasArtifact('PowerLeaf'))state.artifactDiscountUsed=true;}
        removeBasicCard(baseName(b.dataset.remove),b.dataset.remove.endsWith('+'));
        if(atCamp){state.removeOrigin='shop';advance();}else showChoice('shop');
      });
      $('skipChoice').textContent=atCamp?'回復所へ戻る':'購入をやめる';
    } else if(mode==='reward'||mode==='eliteReward'){
      $('choiceEyebrow').textContent=mode==='bossReward'?'BOSS DEFEATED':'BATTLE CLEARED';
      $('choiceTitle').textContent=mode==='bossReward'?'番人を倒した！':mode==='treasure'?'宝箱を発見！':mode==='eliteReward'?'強敵を撃破！':'VICTORY';
      const canInnovate=mode==='eliteReward'&&hasArtifact('InnovationPlan')&&state.owned.some(name=>!name.endsWith('+')&&skills[name]?.plus);
      $('choiceDescription').textContent=mode==='eliteReward'?`${canInnovate?'ARTIFACT・SKILL・SKILL＋強化から':'ARTIFACTまたはSKILLから'}1つ選択。SKILLは効果を確認して決定 · COIN＋25`:'SKILLを選択 → 効果を確認 → 獲得を決定 · COIN＋12';
      state.choiceOffer=state.choiceOffer||rewardOptions(mode);
      const artifactId=mode==='eliteReward'?state.eliteArtifactOffer:null;
      $('choiceCards').innerHTML=(canInnovate?'<button class="choice-action innovation-reward" type="button" id="innovationReward"><span class="innovation-reward-icon">💡 SR ARTIFACT</span><strong>Innovation Plan · SKILL＋</strong><small>手持ちのSKILL1枚を、この挑戦中ずっと＋に強化する。通常報酬との選択です。</small></button>':'')+(artifactId?`<button class="artifact-choice elite-artifact" type="button" data-elite-artifact="${artifactId}">${artifactPicture(artifactId)}<strong>${artifacts[artifactId].name} · ${artifacts[artifactId].rank}</strong><small>${artifacts[artifactId].effect}</small></button>`:'')+state.choiceOffer.map(x=>cardHtml(x,0,true)).join('');
      if(canInnovate)$('innovationReward').onclick=()=>{state.upgradeSource='innovation';showChoice('upgrade');};
      $('choiceCards').querySelectorAll('[data-elite-artifact]').forEach(b=>b.onclick=()=>eliteArtifactPicked(b.dataset.eliteArtifact));
      $('choiceCards').querySelectorAll('[data-reward]').forEach(b=>b.onclick=()=>selectRewardSkill(b.dataset.reward));
      $('skipChoice').textContent='獲得せずに進む';
    } else if(mode==='event'){
      const event=state.choiceEvent||drawMapEvent();state.choiceEvent=event;$('choiceEyebrow').textContent='UNKNOWN EVENT';
      if(state.dungeon===2&&stationEvents[event]){
        renderStationEvent(event);
      } else if(storeEvents[event]){
        renderStoreEvent(event);
      } else if(event==='altar'){
        $('choiceTitle').textContent='不思議な祭壇';$('choiceDescription').textContent='淡く光る祭壇。力を捧げれば、何かが得られるという。';
        $('choiceCards').innerHTML=`<button type="button" class="choice-action" id="eventRisk" ${state.hp<=20?'disabled':''}>✦<strong>力を捧げる</strong><small>HP−20 / ARTIFACT候補${state.hp<=20?'（HP不足）':''}</small></button><button type="button" class="choice-action" id="eventSafe">♡<strong>祈る</strong><small>HP＋12</small></button>`;
        $('eventRisk').onclick=()=>{if(state.hp<=20)return;state.hp-=20;showChoice('treasure');};
        $('eventSafe').onclick=()=>{state.hp=Math.min(state.maxHp,state.hp+12);advance();};
      } else if(event==='spring'){
        $('choiceTitle').textContent='夜更けの休憩室';$('choiceDescription').textContent='静かな休憩室。回復するか、力を磨くか。';
        $('choiceCards').innerHTML='<button type="button" class="choice-action" id="eventRisk">✦<strong>技を磨く</strong><small>SKILLを1枚強化</small></button><button type="button" class="choice-action" id="eventSafe">♡<strong>泉で休む</strong><small>HP＋18</small></button>';
        $('eventRisk').onclick=()=>{state.upgradeFromEvent=true;state.upgradeSource='event';showChoice('upgrade');};
        $('eventSafe').onclick=()=>{state.hp=Math.min(state.maxHp,state.hp+18);advance();};
      } else {
        $('choiceTitle').textContent='旅の商人';$('choiceDescription').textContent='道端にSKILLを扱う商人がいる。HPと引き換えにカードを見せてくれる。';
        $('choiceCards').innerHTML=`<button type="button" class="choice-action" id="eventRisk" ${state.hp<=18?'disabled':''}>✦<strong>取引する</strong><small>HP−18 / ARTIFACT候補${state.hp<=18?'（HP不足）':''}</small></button><button type="button" class="choice-action" id="eventSafe">↶<strong>通り過ぎる</strong><small>何も失わない</small></button>`;
        $('eventRisk').onclick=()=>{if(state.hp<=18)return;state.hp-=18;showChoice('treasure');};
        $('eventSafe').onclick=advance;
      }
      $('skipChoice').textContent='何もせず進む';
    } else if(mode==='camp'){
      $('choiceEyebrow').textContent='REST SITE';$('choiceTitle').textContent='静かな回復所';
      $('choiceDescription').textContent='次の戦いに備えて、1つ選ぼう。';
      $('choiceCards').innerHTML='<button type="button" class="choice-action" id="campHeal">✚<strong>HP +25</strong><small>回復する</small></button><button type="button" class="choice-action" id="campUpgrade">✦<strong>SKILL+</strong><small>1枚強化</small></button><button type="button" class="choice-action" id="campRemove" '+(basicCount('Attack')+basicCount('Guard')===0?'disabled':'')+'>↶<strong>デッキ整理</strong><small>基本カードを1枚削除</small></button>';
      $('campHeal').onclick=()=>{state.hp=Math.min(state.maxHp,state.hp+25);advance();};$('campUpgrade').onclick=()=>{state.upgradeFromEvent=false;state.upgradeSource='camp';showChoice('upgrade');};$('campRemove').onclick=()=>{state.removeOrigin='camp';showChoice('removeCard');};$('skipChoice').hidden=true;
    } else if(mode==='upgrade'){
      $('choiceEyebrow').textContent='UPGRADE';$('choiceTitle').textContent='どのSKILLを強化する？';
      $('choiceDescription').textContent=`${state.upgradeSource==='innovation'?'💡 Innovation Plan：強敵撃破の報酬として、この挑戦中ずっと1枚を＋に強化します。':'SKILLを選んで強化前後を比較。'}確定するまでは変更されません。`;
      const choices=[
        ...(state.upgradeSource==='innovation'?[]:[...(state.basicAttack>0?[{name:'Attack',index:-1,count:state.basicAttack}]:[]),...(state.basicGuard>0?[{name:'Guard',index:-2,count:state.basicGuard}]:[])]),
        ...state.owned.map((name,index)=>({name,index,count:1})).filter(({name})=>!name.endsWith('+')&&skills[name]?.plus)
      ];
      const groups=new Map();
      choices.forEach(({name,index,count})=>{if(!groups.has(name))groups.set(name,{name,index,count:0});groups.get(name).count+=count;});
      $('choiceCards').innerHTML=choices.length?`<div class="upgrade-layout"><div class="upgrade-list-panel"><div class="upgrade-list-heading">強化できるSKILL <span>${[...groups.values()].reduce((sum,item)=>sum+item.count,0)}枚</span></div><div class="upgrade-list">${[...groups.values()].map(({name,index,count})=>{const s=getSkill(name);return `<button type="button" class="upgrade-item" data-upgrade-index="${index}" aria-pressed="false"><span class="upgrade-item-icon ${s.type}">${escapeHtml(s.icon)}</span><span class="upgrade-item-copy"><strong>${escapeHtml(s.label)}</strong><small>${escapeHtml(briefEffect(s))}</small></span><span class="upgrade-item-meta"><b>${s.ap} AP</b>${count>1?`<small>×${count}</small>`:''}</span></button>`;}).join('')}</div></div><section class="upgrade-preview" id="upgradePreview" aria-live="polite"></section></div>`:'<div class="upgrade-empty">すべてのSKILLを強化済みです。代わりにHPを25回復できます。</div>';
      $('choiceCards').querySelectorAll('[data-upgrade-index]').forEach(button=>button.onclick=()=>selectUpgrade(Number(button.dataset.upgradeIndex)));
      if(choices.length)selectUpgrade(choices[0].index,true);
      $('skipChoice').textContent=state.upgradeSource==='innovation'?'報酬一覧へ戻る':choices.length?(state.upgradeFromEvent?'強化せず進む':'回復所へ戻る'):'HPを25回復して進む';
    } else if(mode==='defeat'){
      $('choiceEyebrow').textContent='RUN ENDED';$('choiceTitle').textContent='挑戦はここまで';
      $('choiceDescription').textContent=`ACT${state.act}・エリア${state.stage+1}で敗北。${state.questions}問に挑戦し、${state.correct}問正解しました。次はルートを変えてみよう。`;
      $('choiceCards').innerHTML='';
      $('skipChoice').textContent='最初から再挑戦';
    } else if(mode==='complete'){
      $('choiceEyebrow').textContent='DUNGEON CLEAR';$('choiceTitle').textContent=state.dungeon===1?'夜明けの百貨店':`${DUNGEONS[state.dungeon].title} 制覇！`;
      $('choiceDescription').textContent=`ACT 3 / 3 踏破 · ${state.fight}戦 · ${state.correct}/${state.questions}問正解`;
      $('choiceCards').innerHTML=`${state.dungeon===1?'<div class="clear-sunrise-art" role="img" aria-label="真夜中の百貨店に朝が訪れる"></div>':''}<div class="clear-stats"><div><small>冒険の記録</small><strong>${state.correct} / ${state.questions}</strong><span>正解 / 出題</span></div><div><small>残りHP</small><strong>${state.hp} / ${state.maxHp}</strong><span>3 ACT CLEAR</span></div><div><small>クリア報酬（${state.rewardClearShards===50?'初回':'周回'}）</small><strong>✦ ${state.rewardClearShards??10}</strong><span id="clearRewardStatus" role="status">共通残高へ反映中…</span><button type="button" id="clearRewardRetry" hidden>報酬の受取を再試行</button></div></div><p class="clear-word-record">学んだ単語 ${new Set(state.seenWords).size}語 · 誤答 ${new Set(state.wrongWords).size}語</p>`;
      $('clearRewardRetry').onclick=syncClearRewards;
      $('skipChoice').textContent=state.dungeon===1&&statsFor(1).clears===1?'もう一度、百貨店へ（出撃準備）':'ダンジョンホームへ';
    }
    const battleReviewCount=uniqueWrongQuestions(state.battleWrongQuestions).length;
    const reviewAvailable=['reward','eliteReward','special','defeat'].includes(mode)&&!state.battleReviewUsed&&battleReviewCount>0;
    $('reviewWrongBtn').hidden=!reviewAvailable;
    if(reviewAvailable){$('reviewWrongBtn').textContent=mode==='defeat'?`✚ 間違えた問題を復習して HP${retryHp()}で再挑戦`:`✚ 間違えた問題を復習して HP＋10（${battleReviewCount}問）`;}
    saveCheckpoint();
  }
  function beginWrongReview(){
    if(state.battleReviewUsed||!state.battleWrongQuestions?.length)return;
    exitReviewQuestions=null;
    battleReviewQuestions=uniqueWrongQuestions(state.battleWrongQuestions);
    $('reviewMode').textContent='REVIEW BONUS';$('reviewTitle').textContent='間違えた問題を復習';$('reviewExitSkip').hidden=true;
    state.reviewIndex=0;$('reviewModal').hidden=false;renderWrongReview();
  }
  let runExitAction=null;
  let exitReviewQuestions=null;
  let battleReviewQuestions=[];
  const reviewQuestions=()=>exitReviewQuestions||battleReviewQuestions;
  // Audio prompts share a generic stem; their spoken text identifies the actual question.
  // Ordering IDs can be reused between unrelated items: include the actual chunk texts.
  function reviewQuestionKey(q){
    const spoken=['audio','q3'].includes(q.format)?(q.speak||''):'';
    const chunks=q.format==='q12'?(q.chunks||[]).map(c=>[String(c.id),String(c.text)]).sort((a,b)=>a[0].localeCompare(b[0])):[];
    return JSON.stringify([q.format,q.stem,q.answer,spoken,chunks]);
  }
  function uniqueWrongQuestions(questions){
    const seen=new Set();
    return (questions||[]).filter(q=>{
      if(!q||typeof q!=='object')return false;
      const key=reviewQuestionKey(q);
      if(seen.has(key))return false;
      seen.add(key);return true;
    });
  }
  function uniqueRunWrongQuestions(){return uniqueWrongQuestions(state.runWrongQuestions);}
  function renderWrongReview(){
    const questions=reviewQuestions(),q=questions[state.reviewIndex];if(!q)return;
    $('reviewProgress').textContent=`${state.reviewIndex+1} / ${questions.length}`;
    $('reviewStem').textContent=q.stem;
    $('reviewResult').textContent='';$('reviewResult').className='question-result';
    $('reviewExplanation').hidden=true;$('reviewExplanation').textContent='';$('reviewNext').hidden=true;
    $('reviewNext').textContent=state.reviewIndex===questions.length-1?(exitReviewQuestions?'総復習を完了する':state.choiceMode==='defeat'?'復習完了 · 再挑戦':'復習完了 · HP＋10'):'次の問題へ';
    const audioQuestion=['audio','q3'].includes(q.format)&&!!q.speak;
    $('reviewListen').hidden=!audioQuestion;
    $('reviewAnswers').innerHTML='';
    $('reviewAnswers').classList.remove('order-grid');
    if(q.format==='q12')renderOrderChoices('reviewAnswers',q,answerWrongReview);
    else q.options.forEach((option,i)=>{const b=document.createElement('button');b.type='button';b.className='answer-btn';b.textContent=`${i+1}. ${option}`;b.onclick=()=>answerWrongReview(option);$('reviewAnswers').appendChild(b);});
    if(audioQuestion)speak(q.speak);
  }
  function answerWrongReview(value){
    const q=reviewQuestions()[state.reviewIndex];if(!q||!$('reviewNext').hidden)return;
    if(value!==q.answer){playSfx('wrong');$('reviewResult').className='question-result ng';$('reviewResult').textContent='もう一度考えてみよう。';return;}
    playSfx('correct');
    $('reviewResult').className='question-result ok';$('reviewResult').textContent='正解！';
    $('reviewExplanation').textContent=q.explanation||`正解：${q.answer}`;$('reviewExplanation').hidden=false;
    [...$('reviewAnswers').querySelectorAll('button')].forEach((b,i)=>{b.disabled=true;if(q.format==='q12')return;const option=q.options[i];if(option===q.answer)b.classList.add('correct');const note=q.optionNotes?.[option];if(note){const span=document.createElement('span');span.className='answer-translation';span.textContent=note;b.appendChild(span);}});
    $('reviewNext').hidden=false;
  }
  function nextWrongReview(){
    if($('reviewNext').hidden)return;
    if(state.reviewIndex<reviewQuestions().length-1){state.reviewIndex++;renderWrongReview();return;}
    $('reviewModal').hidden=true;
    if(exitReviewQuestions){exitReviewQuestions=null;finishRunExit();return;}
    state.battleReviewUsed=true;
    if(state.choiceMode==='defeat'){
      state.hp=retryHp();state.battleReviewRevived=true;startBattle(true);
    }else{
      state.hp=Math.min(state.maxHp,state.hp+10);showChoice(state.choiceMode);
    }
  }
  function openRunExit(action){
    const terminal=action==='finish';
    if(terminal? !['defeat','complete'].includes(state.choiceMode):(!['route','battle','choice'].includes(state.phase)||state.choiceMode==='complete'))return;
    const unique=uniqueRunWrongQuestions(),all=(state.runWrongQuestions||[]).length;
    if(terminal&&!unique.length){finishTerminalRun();return;}
    runExitAction=action;exitReviewQuestions=null;closeHelp();
    $('runExitCount').textContent=all?`この挑戦の誤答 ${all}回 · 復習対象 ${unique.length}問`:'この挑戦の誤答 0問';
    $('runExitDetail').textContent=all?`${action==='pause'?'復習後に進行を保存して中断します。':'復習後に挑戦を終了します。'} 同じ問題はまとめて出題します。`:`まだ間違えた問題はありません。${action==='pause'?'進行を保存して中断できます。':'挑戦を終了できます。'}`;
    $('runExitYes').disabled=!unique.length;
    $('runExitNo').textContent=action==='pause'?'NO · 保存して中断':terminal?'NO · ホームへ戻る':'NO · 挑戦を終了';
    $('runExitCancel').textContent=terminal?'結果に戻る':'冒険に戻る';
    $('runExitOverlay').hidden=false;
  }
  function finishRunExit(){
    $('reviewModal').hidden=true;$('runExitOverlay').hidden=true;
    if(runExitAction==='finish'){
      runExitAction=null;exitReviewQuestions=null;finishTerminalRun();return;
    }
    if(runExitAction==='pause'&&saveCheckpoint()===false){
      $('runExitOverlay').hidden=false;
      $('runExitDetail').textContent='この端末に保存できませんでした。保存を再試行するか、冒険に戻ってください。';
      return;
    }
    else if(runExitAction==='abandon')clearCheckpoint();
    runExitAction=null;exitReviewQuestions=null;
    state.pending=null;state.question=null;state.cardSelection=null;state.choiceMode=null;
    $('questionModal').hidden=true;$('cardPickModal').hidden=true;
    setScreen('intro');renderDungeonPicker();renderSelectedCompanion();renderLoadouts();
  }
  function beginRunExitReview(){
    if(!runExitAction)return;
    const questions=uniqueRunWrongQuestions();
    if(!questions.length){finishRunExit();return;}
    exitReviewQuestions=questions;state.reviewIndex=0;
    $('runExitOverlay').hidden=true;
    $('reviewMode').textContent='RUN REVIEW';$('reviewTitle').textContent='この挑戦の誤答を総復習';$('reviewExitSkip').hidden=false;
    $('reviewModal').hidden=false;renderWrongReview();
  }
  function chooseSpecial(id){if(state.choiceMode!=='special')return;
    if(id==='skill'){if(!state.specialSkillOffer)return;state.owned.push(state.specialSkillOffer);}
    else if(id==='type'){if(state.typeBoost)return;state.typeBoost=true;}
    else if(SPECIAL_BOOSTS[id]&&!state.specialBoosts.includes(id)){
      state.specialBoosts.push(id);
      if(id==='maxHp'){state.maxHp+=15;state.hp=Math.min(maxHp(),state.hp+15);}
      if(id==='purify'){removeBasicCard('Attack');removeBasicCard('Guard');}
    }else return;
    state.specialSkillOffer=null;state.choiceSpecialOptions=null;
    state.act++;state.artifactActUpgrades=[];saveCheckpoint();showChoice('actReady');
  }
  function eliteArtifactPicked(id){if(state.choiceMode!=='eliteReward'||!id||id!==state.eliteArtifactOffer)return;playSfx('artifact');acquireArtifact(id);advance();}
  function rewardPicked(name){if(canAddSkill(name))state.owned.push(name);advance();}
  function advance(){state.stage++;state.choiceOffer=null;state.eliteArtifactOffer=null;state.choiceEvent=null;state.choiceSpecialOptions=null;showRoute();}
  function finishTerminalRun(){clearCheckpoint();setScreen('intro');renderLoadouts();renderDungeonPicker();showLatestJournalIfNew();}
  function skipChoice(){if(state.choiceMode==='defeat'||state.choiceMode==='complete'){openRunExit('finish');return;}
    if(state.choiceMode==='actReady'){startAct();return;}
    if(state.choiceMode==='removeCard'){showChoice(state.removeOrigin==='camp'?'camp':'shop');return;}
    if(state.choiceMode==='shop'){advance();return;}
    if(state.choiceMode==='upgrade'){
      if(state.upgradeSource==='innovation'){state.upgradeSource=null;showChoice('eliteReward');return;}
      if(!state.basicAttack&&!state.basicGuard&&!state.owned.some(x=>!x.endsWith('+')&&skills[x]?.plus)){state.hp=Math.min(state.maxHp,state.hp+25);advance();return;}
      if(state.upgradeFromEvent){advance();return;}showChoice('camp');return;
    }
    if(['reward','eliteReward','treasure','event'].includes(state.choiceMode))advance();}
  function closeDungeonMap(){$('dungeonMap').hidden=true;}
  function refreshDeparture(){
    if(state.phase!=='intro')return;
    state.examGrade=learningGrade();
    $('examGrade').value=String(state.examGrade);
    refreshCompanions();refreshCarryInventory();renderSelectedCompanion();renderLoadouts();
    if(!$('skillOverlay').hidden)openSkills();
  }
  function syncDepartureGrade(){
    if(state.phase==='intro' && state.examGrade!==learningGrade())refreshDeparture();
  }
  $('examGrade').onchange=e=>{
    if(state.phase!=='intro')return;
    try{learningStorage.setItem(LEARNING_LEVEL_KEY,e.target.value==='2'?'2':'1');}
    finally{refreshDeparture();}
  };
  $('dungeonMapOpen').onclick=()=>{dungeonMapPage=Math.floor((state.dungeon-1)/DUNGEON_PAGE_SIZE);renderDungeonPicker();$('dungeonMap').hidden=false;};
  $('dungeonMapClose').onclick=closeDungeonMap;
  $('dungeonMapPrev').onclick=()=>{dungeonMapPage=Math.max(0,dungeonMapPage-1);renderDungeonPicker();};
  $('dungeonMapNext').onclick=()=>{dungeonMapPage++;renderDungeonPicker();};
  $('dungeonMap').onclick=e=>{if(e.target===$('dungeonMap'))closeDungeonMap();};
  $('dungeonPicker').onclick=e=>{const b=e.target.closest?.('[data-dungeon]');if(!b||b.disabled)return;
    const picked=Number(b.dataset.dungeon);if(!DUNGEONS[picked]||(picked===2&&!stage2Unlocked()))return;
    state.dungeon=picked;saveSetup();renderDungeonPicker();renderLoadouts();closeDungeonMap();};
  $('companionPickOpen').onclick=openCompanions;$('signatureDetailOpen').onclick=showSignature;$('skillPickOpen').onclick=openSkills;
  $('bestiaryOpen').onclick=()=>showBestiary();$('usedPoolOpen').onclick=showUsed;
  $('journalOpen').onclick=showJournal;
  $('journalClose').onclick=()=>{$('journalOverlay').hidden=true;};
  $('journalOverlay').onclick=e=>{if(e.target===$('journalOverlay'))$('journalOverlay').hidden=true;};
  $('skillConfirm').onclick=()=>{$('skillOverlay').hidden=true;};
  for(const [overlayId,closeId] of [['companionOverlay','companionClose'],['signatureOverlay','signatureClose'],['skillOverlay','skillClose'],['bestiaryOverlay','bestiaryClose'],['usedOverlay','usedClose']]){
    $(closeId).onclick=()=>{$(overlayId).hidden=true;};
    $(overlayId).onclick=e=>{if(e.target===$(overlayId))$(overlayId).hidden=true;};
  }
  $('badgeFilters').querySelectorAll('[data-badge-filter]').forEach(b=>b.onclick=()=>{badgeFilter=b.dataset.badgeFilter;renderBadges();});
  $('badgeOpen').onclick=showBadges;$('badgeMenuOpen').onclick=()=>{closeHelp();showBadges();};
  $('badgeClose').onclick=()=>{$('badgeOverlay').hidden=true;};
  $('badgeOverlay').onclick=e=>{if(e.target===$('badgeOverlay'))$('badgeOverlay').hidden=true;};
  $('startBtn').onclick=()=>{
    if(readCheckpoint())$('restartDialog').showModal();
    else start();
  };
  $('restartCancel').onclick=()=>$('restartDialog').close();
  $('restartConfirm').onclick=()=>{
    $('restartDialog').close();
    start();
  };
  $('endTurnBtn').onclick=endTurn;$('skipChoice').onclick=skipChoice;$('confirmUpgradeBtn').onclick=confirmUpgrade;$('confirmRewardBtn').onclick=confirmReward;
  $('reviewWrongBtn').onclick=beginWrongReview;$('reviewNext').onclick=nextWrongReview;
  $('reviewListen').onclick=()=>{const q=reviewQuestions()[state.reviewIndex];if(q?.speak)speak(q.speak);};
  $('reviewExitSkip').onclick=()=>{if(exitReviewQuestions)finishRunExit();};
  $('pauseRunBtn').onclick=()=>openRunExit('pause');
  $('abandonRunBtn').onclick=()=>openRunExit('abandon');
  $('runExitYes').onclick=beginRunExitReview;
  $('runExitNo').onclick=finishRunExit;
  $('runExitCancel').onclick=()=>{runExitAction=null;exitReviewQuestions=null;$('runExitOverlay').hidden=true;};
  $('resumeBtn').onclick=resumeCheckpoint;
  $('artifactButton').onclick=()=>{renderResources();$('artifactOverlay').hidden=false;};
  $('closeArtifacts').onclick=()=>{$('artifactOverlay').hidden=true;};
  $('artifactOverlay').onclick=e=>{if(e.target===$('artifactOverlay'))$('artifactOverlay').hidden=true;};
  const guidePages = new Map();
  const menuPanel = $('helpOverlay').querySelector('.help-panel');
  function leaveGuide(){
    if ($('guidePanel').hidden) return;
    const last = Number($('guideFrame').contentWindow.location.hash.slice(1));
    if (last >= 1 && last <= 6) guidePages.set(state.phase,last);
    $('guidePanel').hidden=true;
    menuPanel.hidden=false;
    $('guideOpen').focus();
  }
  function closeHelp(){
    leaveGuide();
    $('helpOverlay').hidden=true;
    $('menuToggle').setAttribute('aria-expanded','false');
    $('menuToggle').focus();
  }
  $('guideOpen').onclick=()=>{
    const page=guidePages.get(state.phase) || (state.phase==='battle' ? 4 : 1);
    $('guideFrame').src='guide.html#'+page;
    menuPanel.hidden=true;
    $('guidePanel').hidden=false;
    $('guideBack').focus();
  };
  $('guideBack').onclick=leaveGuide;
  $('guideClose').onclick=closeHelp;
  window.addEventListener('message',e=>{
    if(e.origin!==location.origin || e.source!==$('guideFrame').contentWindow || $('guidePanel').hidden)return;
    if(e.data==='guide-menu')leaveGuide();
  });
  $('menuToggle').onclick=()=>{
    if(!$('helpOverlay').hidden){closeHelp();return;}
    $('menuRunActions').hidden=!['route','battle','choice'].includes(state.phase)||state.choiceMode==='complete';
    $('storyLogMenuOpen').hidden=state.dungeon!==2;
    $('helpStats').innerHTML=[['ACT',`${state.act}/3`],['戦闘',`${state.fight}回`],['正解',`${state.correct}/${state.questions}問`],['HP',`${state.hp}/${state.maxHp}`],['山札',`${state.deck.length}枚`],['USED',`${state.used.length}枚`],['COIN',`${state.coins}`]].map(([label,value])=>`<span><small>${label}</small><strong>${value}</strong></span>`).join('');
    $('helpOverlay').hidden=false;$('menuToggle').setAttribute('aria-expanded','true');
  };
  $('deckMenuOpen').onclick=()=>{closeHelp();showDeck();};
  $('storyLogMenuOpen').onclick=()=>{closeHelp();showStoryLog();};
  $('storyQuickOpen').onclick=showStoryLog;
  $('storyLogClose').onclick=closeStoryLog;
  $('storyLogOverlay').onclick=e=>{if(e.target===$('storyLogOverlay'))closeStoryLog();};
  $('storyJournalOpen').onclick=()=>{closeStoryLog();showJournal();};
  $('deckClose').onclick=()=>{$('deckOverlay').hidden=true;};
  $('deckOverlay').onclick=e=>{if(e.target===$('deckOverlay'))$('deckOverlay').hidden=true;};
  $('deckFilters').querySelectorAll('[data-deck-filter]').forEach(button=>button.onclick=()=>{deckFilter=button.dataset.deckFilter;renderDeck();});
  $('closeHelp').onclick=closeHelp;
  $('helpOverlay').onclick=e=>{if(e.target===$('helpOverlay'))closeHelp();};
  document.addEventListener?.('keydown',e=>{if(e.key==='Escape'){if(!$('storyLogOverlay').hidden)closeStoryLog();else if(!$('dungeonMap').hidden)closeDungeonMap();else if(!$('guidePanel').hidden)leaveGuide();else if(!$('helpOverlay').hidden)closeHelp();}});
  $('closeQuestion').onclick=closeQuestion;$('continueQuestion').onclick=()=>state.pending?.bossChallenge?finishBossChallenge():finishQuestion();
  $('listenBtn').onclick=()=>{if(state.question?.speak)speak(state.question.speak);};
  window.addEventListener('pageshow',refreshDeparture);
  window.addEventListener('focus',syncDepartureGrade);
  window.addEventListener('storage',syncDepartureGrade);
  $('battleStatusClose').onclick=()=>{$('battleStatusPopover').hidden=true;};
  const closeStationRecord=()=>{$('stationRecordOverlay').hidden=true;$('stationTacticsToggle').focus();};
  $('stationRecordClose').onclick=closeStationRecord;
  $('stationRecordOverlay').onclick=e=>{if(e.target===$('stationRecordOverlay'))closeStationRecord();};
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('stationRecordOverlay').hidden)closeStationRecord();});
  renderSelectedCompanion();renderBestiarySummary();
  renderLoadouts();renderDungeonPicker();renderBadgeSummary();$('resumeBtn').hidden=!readCheckpoint();
  syncBadgeRewards();
  syncClearRewards();
  window.addEventListener('focus',syncBadgeRewards);
  window.addEventListener('focus',syncClearRewards);
  window.addEventListener('goimon-storage-ready',syncBadgeRewards);
  window.addEventListener('goimon-storage-ready',syncClearRewards);
})();
