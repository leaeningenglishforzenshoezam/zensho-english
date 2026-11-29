const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {pathToFileURL} = require('node:url');

const root = path.join(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'rogue_dungeon1.js'), 'utf8');
const rewardsPromise = import(pathToFileURL(path.join(root, 'shard-rewards.mjs')).href);

class MemoryStorage {
  constructor(){this.values=new Map();}
  getItem(key){return this.values.has(key)?this.values.get(key):null;}
  setItem(key,value){this.values.set(key,String(value));}
  removeItem(key){this.values.delete(key);}
  key(index){return [...this.values.keys()][index]??null;}
  get length(){return this.values.size;}
}

function environment({stars=0,owner='guest'}={}){
  const storage=new MemoryStorage(),wallet={stars,claims:{},history:[]},events=[];
  let lock=Promise.resolve(),commitCount=0;
  const browser={
    GOIMONProfiles:{account:owner,currentAccount:()=>owner,isWriter:()=>true},
    GOIMONStorage:storage,
    GoimonItemStore:{readShared:()=>({state:{shop:wallet}}),commitShared:()=>{commitCount++;}},
    GOIMON_CLOUD_CONFIG:{economyServerEnabled:false},
    navigator:{locks:{request(_name,callback){const next=lock.then(callback);lock=next.catch(()=>{});return next;}}},
    dispatchEvent:event=>events.push(event.type)
  };
  return {browser,storage,wallet,events,get commitCount(){return commitCount;}};
}
const receipt=(dungeon,runId,owner='guest',shards)=>({dungeon,runId,owner,...(shards===undefined?{}:{shards})});

test('each dungeon gives 50 on first clear and 10 on each repeat clear',async()=>{
  const rewards=await rewardsPromise,env=environment();
  const first=receipt(1,'clear-run-000001','guest',50),second=receipt(2,'clear-run-000002','guest',50);
  const firstRepeat=receipt(1,'clear-run-000003','guest',10),secondRepeat=receipt(2,'clear-run-000004','guest',10);
  assert.equal(rewards.FIRST_CLEAR_SHARDS,50);
  assert.equal(rewards.REPEAT_CLEAR_SHARDS,10);
  assert.deepEqual(await rewards.claimDungeonClears(env.browser,[first]),{shards:50,processed:1});
  assert.deepEqual(await rewards.claimDungeonClears(env.browser,[first]),{shards:0,processed:1});
  assert.deepEqual(await rewards.claimDungeonClears(env.browser,[second,second]),{shards:50,processed:1});
  assert.deepEqual(await rewards.claimDungeonClears(env.browser,[firstRepeat,secondRepeat,firstRepeat]),{shards:20,processed:2});
  assert.deepEqual(await rewards.claimDungeonClears(env.browser,[firstRepeat,secondRepeat]),{shards:0,processed:2});
  assert.equal(env.wallet.stars,120);
  assert.equal(Object.keys(env.wallet.claims).length,4);
  assert.equal(env.commitCount,3);
  assert.equal(env.events.length,3);
});

test('old pending clear receipts without an amount preserve 50 shards',async()=>{
  const rewards=await rewardsPromise,env=environment();
  const oldReceipt=receipt(2,'legacy-run-00000001');
  assert.deepEqual(await rewards.claimDungeonClears(env.browser,[oldReceipt]),{shards:50,processed:1});
  assert.deepEqual(await rewards.claimDungeonClears(env.browser,[oldReceipt]),{shards:0,processed:1});
  assert.equal(env.wallet.stars,50);
});

test('simultaneous and retried claims use the shared wallet lock',async()=>{
  const rewards=await rewardsPromise,env=environment();
  const duplicate=receipt(2,'replay-run-000003');
  const results=await Promise.all([
    rewards.claimDungeonClears(env.browser,[duplicate]),
    rewards.claimDungeonClears(env.browser,[duplicate])
  ]);
  assert.deepEqual(results.map(r=>r.shards).sort((a,b)=>a-b),[0,50]);
  assert.equal(env.wallet.stars,50);
  assert.equal(env.commitCount,1);
});

test('invalid, cross-account, server-backed or over-limit claims never change the wallet',async()=>{
  const rewards=await rewardsPromise,env=environment({stars:999980});
  await assert.rejects(rewards.claimDungeonClears(env.browser,[receipt(2,'run-eligible-0004')]),/所持上限/);
  await assert.rejects(rewards.claimDungeonClears(env.browser,[receipt(2,'bad')]),/記録が不正/);
  await assert.rejects(rewards.claimDungeonClears(env.browser,[receipt(2,'foreign-run-0005','other')]),/記録が不正/);
  await assert.rejects(rewards.claimDungeonClears(env.browser,[receipt(2,'invalid-amount01','guest',-10)]),/記録が不正/);
  await assert.rejects(rewards.claimDungeonClears(env.browser,[receipt(1,'conflicting-run-01','guest',50),receipt(1,'conflicting-run-01','guest',10)]),/受取額が一致/);
  assert.equal(env.wallet.stars,999980);
  assert.equal(env.commitCount,0);
  env.storage.setItem('goimon_economy_mode_v1','{"status":"server"}');
  await assert.rejects(rewards.claimDungeonClears(env.browser,[receipt(2,'run-eligible-0004')]),/クラウド共通残高/);
  assert.equal(env.wallet.stars,999980);
});

test('a run receipt is stored under its owner before checkpoint clearing',()=>{
  const begin=source.indexOf('  const newRunRewardId='),end=source.indexOf('  let clearRewardBusy=false;',begin);
  assert(begin>=0&&end>begin);
  const storage=new MemoryStorage(),state={dungeon:2,rewardRunId:null,rewardOwner:null,rewardClearShards:null};
  let completed=0;
  const context=vm.createContext({
    state,localStorage:storage,CLEAR_REWARD_PREFIX:'goimon_dungeon_clear_pending_v1:',
    statsFor:()=>({clears:completed}),
    window:{crypto:{randomUUID:()=> 'run-receipt-00000001'}},
    GoimonDungeonMission:{owner:()=> 'guest'},console,Math,Date,encodeURIComponent
  });
  vm.runInContext(source.slice(begin,end)+'this.queue=queueClearReward;this.pending=pendingClearRewards;',context);
  assert.equal(context.queue(),true);
  assert.equal(context.queue(),true);
  assert.equal(storage.length,1,'same run must use the same pending receipt');
  assert.equal(context.pending().length,1);
  assert.equal(context.pending()[0].receipt.runId,'run-receipt-00000001');
  assert.equal(context.pending()[0].receipt.shards,50);
  completed=1;
  assert.equal(context.queue(),true,'the same receipt keeps its frozen amount after the clear count increments');
  state.rewardRunId='next-run-00000002';
  state.rewardClearShards=null;
  assert.equal(context.queue(),true);
  assert.equal(context.pending().length,2);
  assert.equal(context.pending()[1].receipt.shards,10);
  assert.match(source,/rewardRunId','rewardOwner','rewardClearShards'/,'checkpoint retains run identity and award amount');
  assert.match(source,/state\.rewardRunId \|\|= newRunRewardId\(\)/,'legacy checkpoint receives an id');
  assert.match(source,/if\(state\.act===3\)\{awardBadge\([^\n]*queueClearReward\(\);recordRun\('clear'\);clearCheckpoint\(\);showChoice\('complete'\);syncClearRewards\(\)/);
  assert.doesNotMatch(source,/試遊版・未付与/);
  assert.match(source,/id="clearRewardRetry"/);
  assert.match(source,/window\.addEventListener\('goimon-storage-ready',syncClearRewards\)/);
});
