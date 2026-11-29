const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

const code=fs.readFileSync(path.join(__dirname,'../rogue_dungeon1.js'),'utf8');
function section(from,to){
  const begin=code.indexOf(from),end=code.indexOf(to,begin);
  assert(begin>=0&&end>begin,`missing ${from}`);
  return code.slice(begin,end);
}

test('ACT 1–3: every step is reachable, rewards advance, interludes and final reveal trigger',()=>{
  const logs={battles:[],choices:[],omen:[],interludes:[],dawns:0,clears:0,rewardReceipts:0,rewardSyncs:0};
  const elements=new Map();
  const $=id=>{
    if(!elements.has(id))elements.set(id,{innerHTML:'',textContent:'',querySelectorAll:()=>[]});
    return elements.get(id);
  };
  const state={dungeon:2,act:1,stage:0,actFight:0,examGrade:2,phase:'intro',hp:80,maxHp:100,
    coins:0,block:0,route:[],routePath:[],routeEdges:[],artifacts:[],artifactMapUsedActs:[],
    currentEncounter:null,owned:[],specialBoosts:[],specialSkillOffer:null,typeBoost:false,
    battleWrongQuestions:[],choiceMode:null};
  const monsters=[{name:'A',hp:50,attack:5},{name:'B',hp:60,attack:6}];
  const context=vm.createContext({state,$,NODE:{},Math,Set,
    shuffled:arr=>[...arr],random:arr=>arr[0],
    hasArtifact:()=>false,actWordLabel:()=>'(テスト)',
    setScreen:screen=>{state.phase=screen;},saveCheckpoint:()=>true,
    playSfx:()=>{},recordRun:()=>{},awardBadge:()=>{},
    queueClearReward:()=>{logs.rewardReceipts++;return true;},syncClearRewards:()=>{logs.rewardSyncs++;},
    wordRangeForFight:()=>[0,30],stationMonsters:monsters,stationElites:[{name:'Elite',hp:100,attack:8}],
    stationForbiddenPairs:new Set(),bossForAct:()=>({name:`Boss ${state.act}`,hp:300,attack:12}),
    startBattle:()=>{state.phase='battle';logs.battles.push({act:state.act,stage:state.stage,kind:state.currentEncounter.nodeType});},
    showStationBossOmen:()=>logs.omen.push(state.act),
    showChoice:mode=>{state.choiceMode=mode;state.phase='choice';logs.choices.push({act:state.act,mode});},
    openShop:()=>{state.choiceMode='shop';},
    artifactRoll:()=>null,acquireArtifact:()=>{},
    showStationActInterlude:act=>logs.interludes.push(act),
    showStationDawnSequence:()=>logs.dawns++,clearCheckpoint:()=>logs.clears++,maxHp:()=>state.maxHp,
    SPECIAL_BOOSTS:{maxHp:true,purify:true},removeBasicCard:()=>{},
  });
  vm.runInContext(section('  const NODE=', '  function start()')+
    section('  function winBattle()', '  function selectUpgrade(')+
    section('  function chooseSpecial(', '  function eliteArtifactPicked(')+
    section('  function advance()', '  function skipChoice('),context);
  vm.runInContext('startAct()',context);
  for(let act=1;act<=3;act++){
    assert.equal(state.act,act);
    assert.equal(state.stage,0);
    assert.equal(state.route.length,9);
    for(let stage=0;stage<9;stage++){
      assert.equal(state.stage,stage);
      assert.equal(vm.runInContext('reachableLane(1)',context),true,`ACT ${act}, stage ${stage}`);
      vm.runInContext('chooseRoute(1)',context);
      if(state.currentEncounter.nodeType==='boss'){
        assert.equal(state.phase,'battle');
        vm.runInContext('winBattle()',context);
        if(act<3){
          assert.equal(state.choiceMode,'special');
          vm.runInContext(act===1?"chooseSpecial('maxHp')":"chooseSpecial('type')",context);
          assert.equal(state.choiceMode,'actReady');
          vm.runInContext('startAct()',context);
        }else assert.equal(state.choiceMode,'complete');
      }else{
        if(['battle','elite'].includes(state.currentEncounter.nodeType))vm.runInContext('winBattle()',context);
        vm.runInContext('advance()',context);
      }
    }
  }
  const grouped=[1,2,3].map(act=>logs.battles.filter(b=>b.act===act));
  assert.deepEqual(grouped.map(list=>list.length),[6,6,6]);
  assert.deepEqual(grouped.map(list=>list.filter(b=>b.kind==='boss').length),[1,1,1]);
  assert.deepEqual(logs.omen,[3], 'ACT3 station boss foreshadowing must run on the dungeon2 route');
  assert.deepEqual(logs.interludes,[1,2]);
  assert.equal(logs.dawns,1);
  assert.equal(logs.clears,1);
  assert.equal(logs.rewardReceipts,1,'ACT3 clear creates exactly one reward receipt');
  assert.equal(logs.rewardSyncs,1,'ACT3 clear tries to credit the shared wallet');
  assert.equal(state.act,3);
  assert.equal(state.maxHp,115);
  assert.equal(state.typeBoost,true);
});
