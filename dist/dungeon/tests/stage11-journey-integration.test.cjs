const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {pathToFileURL}=require('node:url');

const root=path.join(__dirname,'..');
const source=fs.readFileSync(path.join(root,'rogue_dungeon1.js'),'utf8');
const rewardsPromise=import(pathToFileURL(path.join(root,'shard-rewards.mjs')).href);
function section(start,end){
  const a=source.indexOf(start),b=source.indexOf(end,a);
  assert(a>=0&&b>a,`Missing runtime section: ${start}`);
  return source.slice(a,b);
}
class MemoryStorage{
  constructor(){this.items=new Map();}
  getItem(key){return this.items.has(key)?this.items.get(key):null;}
  setItem(key,value){this.items.set(key,String(value));}
  removeItem(key){this.items.delete(key);}
  key(i){return [...this.items.keys()][i]??null;}
  get length(){return this.items.size;}
}
function journeyHarness(){
  const storage=new MemoryStorage(),wallet={stars:0,claims:{},history:[]};
  const progress={},awards=[],screens=[],chronicle=[],badges=new Set();
  const elements=new Map();
  const $=id=>{
    if(!elements.has(id))elements.set(id,{innerHTML:'',textContent:'',hidden:false,querySelectorAll:()=>[]});
    return elements.get(id);
  };
  let id=0,commitCount=0;
  const state={dungeon:1,companionId:'test-pet',examGrade:2,act:1,stage:0,actFight:0,
    phase:'intro',hp:90,maxHp:90,fight:0,coins:0,block:0,artifacts:[],artifactMapUsedActs:[],
    route:[],routePath:[],routeEdges:[],currentEncounter:null,battleWrongQuestions:[],
    specialBoosts:[],owned:[],typeBoost:false,choiceMode:null,seenWords:[],wrongWords:[],
    rewardRunId:null,rewardOwner:null,rewardClearShards:null};
  const common={name:'Test',hp:90,attack:10,kind:'test'};
  const context=vm.createContext({
    state,$,Math,Set,window:{crypto:{randomUUID:()=>`journey-run-${String(++id).padStart(12,'0')}`}},
    GoimonDungeonMission:{owner:()=> 'guest'},localStorage:storage,console,Date,encodeURIComponent,
    RUN_STATS_KEY:'records',CLEAR_REWARD_PREFIX:'goimon_dungeon_clear_pending_v1:',
    runStats:progress,storeJson:(key,value)=>storage.setItem(key,JSON.stringify(value)),
    renderJournalSummary:()=>{},shuffled:arr=>[...arr],random:arr=>arr[0],
    hasArtifact:()=>false,actWordLabel:()=>'(QA)',
    setScreen:screen=>{state.phase=screen;},saveCheckpoint:()=>true,
    playSfx:()=>{},awardBadge:key=>badges.add(key),
    syncClearRewards:()=>{},wordRangeForFight:()=>[0,30],
    normalMonsters:[{...common,kind:'support'},{...common,name:'Normal other',kind:'sentinel'}],
    eliteMonsters:[{...common,name:'Elite'}],
    stationMonsters:[common,{...common,name:'Station other'}],
    stationElites:[{...common,name:'Station elite'}],stationForbiddenPairs:new Set(),
    bossForAct:()=>({...common,name:`Boss ${state.act}`}),
    startBattle:()=>{state.phase='battle';screens.push(`battle:${state.dungeon}:${state.act}`);},
    showStationBossOmen:()=>chronicle.push('station-boss-omen'),
    showFinalBossOmen:()=>chronicle.push('department-boss-omen'),
    showChoice:mode=>{state.phase='choice';state.choiceMode=mode;screens.push(`choice:${mode}`);},
    openShop:()=>{state.phase='choice';state.choiceMode='shop';},
    artifactRoll:()=>null,acquireArtifact:()=>{},
    showStationActInterlude:act=>chronicle.push(`station-act:${act}`),
    showActInterlude:act=>chronicle.push(`department-act:${act}`),
    showStationDawnSequence:()=>chronicle.push('station-dawn'),
    showDawnSequence:()=>chronicle.push('department-dawn'),
    clearCheckpoint:()=>{},maxHp:()=>state.maxHp,
    SPECIAL_BOOSTS:{maxHp:true,purify:true},removeBasicCard:()=>{}
  });
  vm.runInContext(section('  function statsFor(', '  let clearRewardBusy=false;')+
    section('  const stage2Unlocked=', '\n',)+
    section('  const NODE=', '  function start()')+
    section('  function winBattle()', '  function selectUpgrade(')+
    section('  function chooseSpecial(', '  function eliteArtifactPicked(')+
    section('  function advance()', '  function skipChoice('),context);
  const run=code=>vm.runInContext(code,context);
  const browser={
    GOIMONProfiles:{currentAccount:()=> 'guest'},GOIMONStorage:storage,
    GoimonItemStore:{readShared:()=>({state:{shop:wallet}}),commitShared:()=>{commitCount++;}},
    GOIMON_CLOUD_CONFIG:{economyServerEnabled:false},
    navigator:{locks:{request:(_name,callback)=>Promise.resolve().then(callback)}},
    dispatchEvent:()=>{}
  };
  return {state,storage,wallet,progress,awards,screens,chronicle,badges,run,browser,
    get commitCount(){return commitCount;}};
}

test('D1 twice unlocks D2; each full 3-ACT journey pays 50, then 10, without a second wallet claim',async()=>{
  const h=journeyHarness(),rewards=await rewardsPromise;
  assert.equal(h.run('stage2Unlocked()'),false);
  // A failed attempt increments attempts, not clears or reward claims.
  h.state.dungeon=1;
  h.run("recordRun('start')");
  h.run("recordRun('depth')");
  assert.equal(h.progress[1].clears||0,0);
  assert.equal(h.wallet.stars,0);
  const expected=[
    {dungeon:1,clear:1,amount:50,unlocked:false},
    {dungeon:1,clear:2,amount:10,unlocked:true},
    {dungeon:2,clear:1,amount:50,unlocked:true},
    {dungeon:2,clear:2,amount:10,unlocked:true}
  ];
  for(const visit of expected){
    h.state.dungeon=visit.dungeon;
    h.state.act=1;h.state.stage=0;h.state.actFight=0;h.state.fight=0;
    h.state.hp=90;h.state.maxHp=90;h.state.coins=0;
    h.state.artifacts=[];h.state.owned=[];h.state.battleWrongQuestions=[];
    h.state.specialBoosts=[];h.state.typeBoost=false;
    h.state.rewardRunId=null;h.state.rewardOwner=null;h.state.rewardClearShards=null;
    h.run("recordRun('start')");
    h.run('startAct()');
    let battles=0,bosses=0;
    for(let act=1;act<=3;act++){
      assert.equal(h.state.act,act);
      for(let step=0;step<9;step++){
        assert.equal(h.state.stage,step);
        assert.equal(h.run('reachableLane(1)'),true);
        h.run('chooseRoute(1)');
        const kind=h.state.currentEncounter.nodeType;
        if(['battle','elite','boss'].includes(kind)){
          battles++;
          h.run('winBattle()');
          if(kind==='boss'){
            bosses++;
            if(act<3){
              assert.equal(h.state.choiceMode,'special');
              h.run(act===1?"chooseSpecial('maxHp')":"chooseSpecial('type')");
              assert.equal(h.state.choiceMode,'actReady');
              h.run('startAct()');
            }else assert.equal(h.state.choiceMode,'complete');
          }else h.run('advance()');
        }else{
          assert.equal(h.state.phase,'choice');
          h.run('advance()');
        }
      }
    }
    assert.equal(battles,18,`Dungeon ${visit.dungeon} has 18 fights per complete journey`);
    assert.equal(bosses,3);
    assert.equal(h.progress[visit.dungeon].clears,visit.clear);
    assert.equal(h.run('stage2Unlocked()'),visit.unlocked);
    assert.equal(h.state.rewardClearShards,visit.amount);
    const pending=Array.from(h.run('pendingClearRewards()'));
    assert.equal(pending.length,1);
    assert.equal(pending[0].receipt.shards,visit.amount);
    assert.deepEqual(await rewards.claimDungeonClears(h.browser,[pending[0].receipt]),
      {shards:visit.amount,processed:1});
    assert.deepEqual(await rewards.claimDungeonClears(h.browser,[pending[0].receipt]),
      {shards:0,processed:1});
    h.storage.removeItem(pending[0].key);
    assert.equal(h.run('pendingClearRewards().length'),0);
    h.awards.push(visit.amount);
  }
  assert.deepEqual(h.awards,[50,10,50,10]);
  assert.equal(h.wallet.stars,120);
  assert.equal(h.commitCount,4);
  assert.equal(Object.keys(h.wallet.claims).length,4);
  assert.equal(h.chronicle.filter(x=>x==='department-dawn').length,2);
  assert.equal(h.chronicle.filter(x=>x==='station-dawn').length,2);
  assert.equal(h.chronicle.filter(x=>x==='station-boss-omen').length,2);
  assert(h.badges.has('firstClear'));
  assert(h.badges.has('secondClear'));
});

test('cloud-wallet blockage retains the clear receipt; local retry credits the wallet exactly once',async()=>{
  const rewardModule=await rewardsPromise,storage=new MemoryStorage();
  const wallet={stars:0,claims:{},history:[]};
  let completed=0,commits=0;
  const elements={
    clearRewardStatus:{textContent:''},
    clearRewardRetry:{hidden:true}
  };
  const state={phase:'choice',choiceMode:'complete',dungeon:2,
    rewardRunId:'retry-run-00000001',rewardOwner:'guest',rewardClearShards:null};
  const browser={
    crypto:{randomUUID:()=> 'unused-run-00000001'},
    GOIMONProfiles:{currentAccount:()=> 'guest'},GOIMONStorage:storage,
    GoimonItemStore:{readShared:()=>({state:{shop:wallet}}),commitShared:()=>{commits++;}},
    GOIMON_CLOUD_CONFIG:{economyServerEnabled:false},
    navigator:{locks:{request:(_key,fn)=>Promise.resolve().then(fn)}},
    dispatchEvent:()=>{}
  };
  const context=vm.createContext({
    state,localStorage:storage,window:browser,console:{warn:()=>{}},Math,Date,encodeURIComponent,
    rewardModule,statsFor:()=>({clears:completed}),
    CLEAR_REWARD_PREFIX:'goimon_dungeon_clear_pending_v1:',
    GoimonDungeonMission:{owner:()=> 'guest'},
    $:id=>elements[id]||null
  });
  const clearFlow=section('  const newRunRewardId=', '  const BADGES=[')
    .replace("const rewards=await import('./shard-rewards.mjs');",'const rewards=rewardModule;');
  vm.runInContext(clearFlow+'this.sync=syncClearRewards;this.pending=pendingClearRewards;',context);
  storage.setItem('goimon_economy_mode_v1','{"status":"server"}');
  await context.sync();
  assert.equal(wallet.stars,0);
  assert.equal(context.pending().length,1,'failed transfer must retain the receipt');
  assert.equal(elements.clearRewardRetry.hidden,false);
  assert.match(elements.clearRewardStatus.textContent,/クラウド残高.*保留/);

  storage.removeItem('goimon_economy_mode_v1');
  await context.sync();
  assert.equal(wallet.stars,50);
  assert.equal(context.pending().length,0);
  assert.equal(elements.clearRewardRetry.hidden,true);
  assert.match(elements.clearRewardStatus.textContent,/反映済み/);
  await context.sync();
  assert.equal(wallet.stars,50,'rechecking the complete screen must not mint more shards');
  assert.equal(commits,1);

  completed=1;
  state.rewardRunId='retry-run-00000002';
  state.rewardClearShards=null;
  await context.sync();
  assert.equal(wallet.stars,60,'the next completed run earns 10 shards');
  assert.equal(commits,2);
});
