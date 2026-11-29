const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

const root=path.join(__dirname,'..');
const code=fs.readFileSync(path.join(root,'rogue_dungeon1.js'),'utf8');
function section(start,end){
  const a=code.indexOf(start),b=code.indexOf(end,a);
  assert(a>=0&&b>a,`missing source section: ${start}`);
  return code.slice(a,b);
}
const catalog=section('  const skills = {','  const COMMON_SKILLS=')+
  section('  const STAGE_SKILLS={','  const availableSkills=')+
  section('  const baseName =','  function onCardExhausted()');
const cardEffects=section('  function applyCard(', '  function endTurn(');

function setup(overrides={}){
  const state={dungeon:2,phase:'battle',hp:60,maxHp:100,ap:3,apTotal:3,block:0,guardPriceCut:0,
    hand:[],handDiscounts:[],handBoosts:[],used:[],deck:[],enemies:[{id:0,hp:400,maxHp:400,shield:0}],turn:1,
    type:'nagomi',typeBattleUses:new Set(),artifactBattleUses:new Set(),artifactTurnUses:new Set(),
    nextPlus:0,buff:1,growUses:0,discardedTurn:0,recoveredTurn:0,correctFormats:[],turnUsedNames:[],
    artifactAttacks:0,artifactCompound:0,attackSkillCount:0,shieldPierce:0,chainApGained:0,
    momentumActive:false,momentumAttackCount:0,nextGuardBlock:0,attackGuardCap:0,nextAttackApCut:0,
    battleFormatCorrect:{},battleFormatsSeen:[],battleMistakes:{},...overrides};
  let draws=0;
  const retrieved=[];
  const context=vm.createContext({state,MAX_HAND:9,hasArtifact:()=>false,
    alive:()=>state.enemies.filter(e=>e.hp>0),draw:n=>{draws+=n;},
    pickCard(){},takeUsed:(count,apCut)=>retrieved.push({count,apCut}),discardHand(){},replayUsed(){},onCardExhausted(){},
  });
  vm.runInContext(catalog+cardEffects,context);
  return {state,context,run:source=>vm.runInContext(source,context),retrieved,get draws(){return draws;}};
}

test('old Dungeon 2 checkpoint cards migrate to spellboost, preserving + and reward offers',()=>{
  const saved={version:2,dungeon:2,act:2,phase:'battle',owned:['RetryStrike','ResilienceBurst+'],hand:['CorrectionGuard+'],deck:['ReviewNotes'],used:['RecoveryWall'],sealed:['ComebackHeal'],choiceOffer:['LessonLearned','RecoverySurge'],handDiscounts:[0]};
  const t=setup();
  Object.assign(t.context,{localStorage:{getItem:key=>key==='run'?JSON.stringify(saved):null},RUN_SAVE_KEY:'run',SAVE_KEY:'old',stage2Unlocked:()=>true});
  t.run(section('  function readCheckpoint()', '  function clearCheckpoint()'));
  const migrated=t.run('readCheckpoint()');
  assert.deepEqual(Array.from(migrated.owned),['ArcaneShot','GrandArcanum+']);
  assert.deepEqual(Array.from(migrated.hand),['MagicShield+']);
  assert.deepEqual(Array.from(migrated.deck),['QuickNote']);
  assert.deepEqual(Array.from(migrated.used),['AetherWall']);
  assert.deepEqual(Array.from(migrated.sealed),['HealingChant']);
  assert.deepEqual(Array.from(migrated.choiceOffer),['HexBreak','SpellCure']);
});

test('player-facing vocabulary consistently uses GOIMON ことだまブースト',()=>{
  assert.match(code,/【ことだまブースト】/);
  assert.match(code,/'ことだまブースト':\['ArcaneShot'/);
  assert.match(code,/ことだまブースト Lv\.\$\{boost\}/);
  assert.match(code,/ことだまLv\.\$\{boost\}\/2/);
  assert.doesNotMatch(code,/スペルブースト/);
  const css=fs.readFileSync(path.join(root,'station-skills.css'),'utf8');
  assert.match(css,/ことだまブースト Lv\.2\/2/);
});

test('five event-only rewards keep their powerful, distinct one-AP effects',()=>{
  const verse=setup({hp:40});
  verse.run("applyCard(getSkill('LastVerse'),'LastVerse',0)");
  assert.equal(verse.state.block,8);
  assert.equal(verse.draws,1);
  const passage=setup({hp:50});
  passage.run("applyCard(getSkill('SafePassage'),'SafePassage',0)");
  assert.equal(passage.state.block,10);
  assert.equal(passage.state.hp,60);
  const healthy=setup({hp:51});
  healthy.run("applyCard(getSkill('SafePassage'),'SafePassage',0)");
  assert.equal(healthy.state.hp,51,'above half HP does not heal');
  const clear=setup({ap:1,apTotal:3});
  clear.run("applyCard(getSkill('AllClear'),'AllClear',0)");
  assert.equal(clear.state.block,6);
  assert.equal(clear.state.ap,2);
  assert.equal(clear.state.apTotal,4);
  const home=setup();
  home.run("applyCard(getSkill('Homebound'),'Homebound',0)");
  assert.deepEqual(home.retrieved,[{count:1,apCut:1}]);
  const homePlus=setup();
  homePlus.run("applyCard(getSkill('Homebound+'),'Homebound+',0)");
  assert.deepEqual(homePlus.retrieved,[{count:1,apCut:2}]);
  const meal=setup({hp:60});
  meal.run("applyCard(getSkill('PerfectRecipe'),'PerfectRecipe',0)");
  assert.equal(meal.state.hp,70);
  assert.equal(meal.draws,1);
  const mealPlus=setup({hp:96});
  mealPlus.run("applyCard(getSkill('PerfectRecipe+'),'PerfectRecipe+',0)");
  assert.equal(mealPlus.state.hp,100,'upgraded heal never exceeds max HP');
  assert.equal(mealPlus.draws,1);
});

test('HOMEBOUND cannot recover itself and discounted cards enter the hand at correct AP',()=>{
  const ctx=vm.createContext({state:{used:['Homebound','Homebound+','Attack','Guard'],hand:[],handDiscounts:[],handBoosts:[],recoveredTurn:0},MAX_HAND:9,
    skills:{Attack:{label:'Attack'},Guard:{label:'Guard'}},
    baseName:name=>name.replace(/\+$/,''),getSkill:()=>({label:'SKILL'}),hasArtifact:()=>false,
    pickCard:(title,description,candidates,choose)=>{ctx.lastCandidates=candidates;choose(candidates[0].name,candidates[0].index);},
  });
  vm.runInContext(section('  function usedChoices()', '  function discardHand('),ctx);
  vm.runInContext('takeUsed(1,1)',ctx);
  assert.deepEqual(Array.from(ctx.lastCandidates.map(x=>x.name)),['Attack','Guard']);
  assert.deepEqual(Array.from(ctx.state.hand),['Attack']);
  assert.deepEqual(Array.from(ctx.state.handDiscounts),[1]);
  assert.deepEqual(Array.from(ctx.state.handBoosts),[0]);
  assert.equal(ctx.state.recoveredTurn,1);
  assert.deepEqual(Array.from(ctx.state.used),['Homebound','Homebound+','Guard']);
});

test('36 unique skills: 4 archetypes × 9, N15/R16/SR5, D1 unchanged',()=>{
  const t=setup(),pool=Array.from(t.run('STAGE_SKILLS[2]'));
  assert.equal(pool.length,36);
  assert.equal(new Set(pool).size,36);
  for(const family of ['adversity','accumulate','complete','spellboost']){
    assert.equal(pool.filter(name=>t.run(`skills.${name}.d2Family`)==family).length,9);
  }
  assert.deepEqual(['N','R','SR'].map(rank=>pool.filter(name=>t.run(`skills.${name}.rank`)==rank).length),[15,16,5]);
  assert.deepEqual([1,2,3].map(ap=>pool.filter(name=>t.run(`skills.${name}.ap`)==ap).length),[22,11,3]);
  assert.deepEqual(['q9','q11','q12'].map(fmt=>pool.filter(name=>t.run(`skills.${name}.format`)==fmt).length),[8,8,8]);
  assert(Array.from(t.run('STAGE_SKILLS[1]')).includes('Absolute'));
  assert(Array.from(t.run('STAGE_SKILLS[1]')).every(name=>!pool.includes(name)));
  assert(pool.every(name=>t.run(`!!skills.${name}.plus`)));
  assert(!pool.includes('TicketPunch'));
  assert(!/乗継ポイント|発車予約|TP \d/.test(code));
  assert.match(fs.readFileSync(path.join(root,'index.html'),'utf8'),/id="stationTacticsToggle"[^>]*hidden/);
});

test('upgrade policy: AP1 strengthens effect, AP2→1 and AP3→2 without extra power',()=>{
  const t=setup();
  for(const name of Array.from(t.run('STAGE_SKILLS[2]'))){
    const before=t.run(`getSkill('${name}')`),after=t.run(`getSkill('${name}+')`);
    assert.equal(after.ap,Math.max(1,before.ap-1),name);
    if(before.ap>1)for(const field of ['dmg','block','heal','draw','hpCost','dmgPerCorrect','dmgPerUnique']){
      assert.equal(after[field],before[field],`${name}: ${field} changed unexpectedly`);
    }
    assert.equal(t.run(`cardCost('${name}+',getSkill('${name}+'))`),after.ap,name);
  }
  assert.equal(t.run("getSkill('BloodContract+').hpCost"),4);
  assert.equal(t.run("getSkill('BloodEdge+').dmg"),24);
});

test('adversity checks HP AFTER its cost and rounds 1.5× damage / block',()=>{
  const at55=setup({hp:55});
  at55.run("applyCard(getSkill('BloodEdge'),'BloodEdge',0)");
  assert.equal(at55.state.hp,50);
  assert.equal(at55.state.enemies[0].hp,370); // 20 × 1.5

  const at56=setup({hp:56});
  at56.run("applyCard(getSkill('BloodEdge'),'BloodEdge',0)");
  assert.equal(at56.state.hp,51);
  assert.equal(at56.state.enemies[0].hp,380);

  const barrier=setup({hp:55});
  barrier.run("applyCard(getSkill('PainBarrier'),'PainBarrier',0)");
  assert.equal(barrier.state.block,30);
  assert.equal(barrier.state.hp,50);

  const round=setup({hp:55});
  round.run("applyCard(getSkill('SurvivalInstinct'),'SurvivalInstinct',0)");
  assert.equal(round.state.block,32); // 21 × 1.5 → rounded

  const tooLow=setup({hp:5});
  tooLow.run("applyCard(getSkill('BloodEdge'),'BloodEdge',0)");
  assert.equal(tooLow.state.hp,5);
  assert.equal(tooLow.state.enemies[0].hp,400);
  assert.match(code,/\(s\.hpCost&&state\.hp<=s\.hpCost\)/); // UI/play guard

  const moon=setup({hp:56,enemies:[{id:0,hp:200,maxHp:200,shield:0},{id:1,hp:200,maxHp:200,shield:0}]});
  moon.run("applyCard(getSkill('BloodMoon'),'BloodMoon',0)");
  assert.equal(moon.state.hp,50);
  assert.deepEqual(moon.state.enemies.map(e=>e.hp),[143,143]);
});

test('Crimson Drain restores up to half maximum HP, never deals damage',()=>{
  const low=setup({hp:17});
  low.run("applyCard(getSkill('CrimsonDrain'),'CrimsonDrain',0)");
  assert.equal(low.state.hp,50);
  assert.equal(low.state.enemies[0].hp,400);
  const high=setup({hp:75});
  high.run("applyCard(getSkill('CrimsonDrain'),'CrimsonDrain',0)");
  assert.equal(high.state.hp,75);
  assert.equal(high.run("getSkill('CrimsonDrain+').ap"),1);
});

test('accumulation counts are battle-scoped: N caps at 5 while R/SR keep growing',()=>{
  const t=setup();
  t.run("recordD2CardAnswer('q9',true,1)");
  assert.equal(t.run("d2SkillValues(getSkill('ContextStrike')).dmg"),11);
  for(let i=0;i<8;i++)t.run("recordD2CardAnswer('q9',true,1)");
  assert.equal(t.state.battleFormatCorrect.q9,9);
  assert.equal(t.run("d2SkillValues(getSkill('ContextStrike')).dmg"),23);
  assert.equal(t.run("d2SkillValues(getSkill('ContextWall')).block"),23);
  assert.match(t.run("d2SkillDescription(getSkill('ContextStrike'))"),/最大5/);
  assert.match(t.run("d2SkillDescription(getSkill('ContextWall'))"),/上限なし/);
  assert.equal(t.run("d2SkillValues(getSkill('AccentFocus')).draw"),undefined);
  t.run("recordD2CardAnswer('accent',true,1);recordD2CardAnswer('accent',true,1);recordD2CardAnswer('accent',true,1)");
  assert.equal(t.run("d2SkillValues(getSkill('AccentFocus')).draw"),1);
  for(let i=0;i<20;i++)t.run("recordD2CardAnswer('q12',true,1)");
  assert.equal(t.run("d2SkillValues(getSkill('SyntaxNova')).dmg"),116);
  assert.equal(t.run("d2SkillValues(getSkill('SyntaxCannon+')).dmg"),90);
  assert.equal(t.run("d2SkillValues(getSkill('SyntaxCannon+')).ap"),1);
  assert.match(t.run("d2SkillDescription(getSkill('SyntaxNova'))"),/上限なし/);
});

test('complete counts distinct correct formats, with 3/4-format thresholds and all-target scaling',()=>{
  const t=setup();
  for(const fmt of ['word','word','audio','accent'])t.run(`recordD2CardAnswer('${fmt}',true,1)`);
  assert.deepEqual(Array.from(t.state.battleFormatsSeen),['word','audio','accent']);
  assert.equal(t.run("d2SkillValues(getSkill('Survey')).dmg"),12);
  assert.equal(t.run("d2SkillValues(getSkill('PrismSpark')).draw"),1);
  assert.equal(t.run("d2SkillValues(getSkill('AllRounder')).dmg"),8);
  t.run("recordD2CardAnswer('q9',true,1)");
  assert.equal(t.run("d2SkillValues(getSkill('AllRounder')).dmg"),12);
  assert.equal(t.run("d2SkillValues(getSkill('GrandMastery')).dmg"),38);
  for(const fmt of ['jaen','q11','q12'])t.run(`recordD2CardAnswer('${fmt}',true,1)`);
  assert.equal(t.run("d2SkillValues(getSkill('GrandMastery')).dmg"),53);
});

test('spellboost: all nine have their agreed B0/B1/B2 effects and AP discounts',()=>{
  const t=setup();
  const agreed=[
    ['ArcaneShot',[[1,8,0,0,0,0],[1,11,0,0,0,0],[1,14,0,0,0,0]]],
    ['MagicShield',[[1,0,6,0,0,0],[1,0,9,0,0,0],[1,0,12,0,0,0]]],
    ['HealingChant',[[1,0,0,5,0,0],[1,0,0,7,0,0],[1,0,0,9,0,0]]],
    ['QuickNote',[[1,8,0,0,0,0],[1,8,0,0,1,0],[1,12,0,0,1,0]]],
    ['ArcaneBlade',[[2,14,0,0,0,0],[2,18,0,0,0,0],[1,22,0,0,0,0]]],
    ['AetherWall',[[2,0,14,0,0,0],[1,0,16,0,0,0],[0,0,18,0,0,0]]],
    ['HexBreak',[[1,8,0,0,0,0],[1,10,0,0,0,2],[0,12,0,0,0,4]]],
    ['SpellCure',[[2,0,5,8,0,0],[2,0,6,10,0,0],[1,0,8,12,0,0]]],
    ['GrandArcanum',[[3,16,0,0,0,0],[2,20,0,0,0,0],[1,24,0,0,0,0]]],
  ];
  for(const [name,stages] of agreed){
    for(let boost=0;boost<=2;boost++){
      const s=t.run(`d2SkillValues(getSkill('${name}'),${boost})`);
      assert.deepEqual([s.ap,s.dmg||0,s.block||0,s.heal||0,s.draw||0,s.weaken||0],stages[boost],`${name} B${boost}`);
      const plus=t.run(`d2SkillValues(getSkill('${name}+'),${boost})`);
      assert(plus.ap<=s.ap,`${name}+ B${boost} never costs more AP`);
    }
    assert.match(t.run(`d2SkillDescription(getSkill('${name}'))`),/Lv\.0：.*Lv\.1：.*Lv\.2：/);
  }
  assert.equal(t.run("d2SkillValues(getSkill('ArcaneShot+'),2).dmg"),16);
  assert.equal(t.run("d2SkillValues(getSkill('MagicShield+'),2).block"),14);
  assert.equal(t.run("d2SkillValues(getSkill('GrandArcanum+'),2).ap"),1);
  assert.equal(t.run("getSkill('GrandArcanum').range"),3);
});

test('only selected R spellboost cards reach 0 AP at Lv.2, also when upgraded',()=>{
  const t=setup({ap:0});
  for(const name of ['AetherWall','HexBreak']){
    const raw=t.run(`getSkill('${name}')`);
    const boosted=t.run(`d2SkillValues(getSkill('${name}'),2)`);
    assert.equal(t.run(`cardCost('${name}',d2SkillValues(getSkill('${name}'),2))`),0,`${name} can play at 0 AP`);
    assert.equal(boosted.ap,0);
    assert.equal(t.run(`d2SkillValues(getSkill('${name}+'),2).ap`),0,`${name}+ also free`);
    assert.match(t.run(`d2SkillDescription(getSkill('${name}'))`),/Lv\.2：0AP/);
    assert(raw.ap>0,`${name} costs AP before boosting`);
  }
  for(const name of ['ArcaneShot','MagicShield','HealingChant','QuickNote','ArcaneBlade','SpellCure','GrandArcanum']){
    assert(t.run(`d2SkillValues(getSkill('${name}'),2).ap`)>0,`${name} stays paid at Lv.2`);
  }
});

test('spellboost: correct other SKILLs boost held copies separately up to 2; mistakes do not',()=>{
  const t=setup({hand:['ArcaneBlade','MagicShield','ArcaneBlade+','Attack'],handBoosts:[0,1,2,0],handDiscounts:[0,0,0,0]});
  t.run("recordD2CardAnswer('word',false,1)");
  assert.deepEqual(Array.from(t.state.handBoosts),[0,1,2,0],'incorrect answers do not increase BOOST');
  t.run('boostHandSkills()');
  assert.deepEqual(Array.from(t.state.handBoosts),[1,2,2,0]);
  assert.equal(t.run("cardCost('MagicShield',d2SkillValues(getSkill('MagicShield'),state.handBoosts[1]),1)"),1);
  assert.equal(t.run("cardCost('ArcaneBlade',d2SkillValues(getSkill('ArcaneBlade'),state.handBoosts[0]),0)"),2);
  t.run('boostHandSkills()');
  assert.deepEqual(Array.from(t.state.handBoosts),[2,2,2,0]);
  assert.equal(t.run("cardCost('ArcaneBlade',d2SkillValues(getSkill('ArcaneBlade'),state.handBoosts[0]),0)"),1);
  t.run('boostHandSkills()');
  assert.deepEqual(Array.from(t.state.handBoosts),[2,2,2,0]);
  assert.equal(t.state.battleMistakes.word,undefined,'old mistake mechanic no longer used');
});

test('Blood Contract is the only D2 pool AP generator and costs HP',()=>{
  const t=setup({hp:40});
  t.run("applyCard(getSkill('BloodContract'),'BloodContract',0)");
  assert.equal(t.state.hp,35);
  assert.equal(t.state.ap,5);
  const pool=Array.from(t.run('STAGE_SKILLS[2]'));
  assert.deepEqual(pool.filter(n=>t.run(`!!skills.${n}.gainAp`)),['BloodContract']);
});

test('turn boundary leaves battle answer history intact and draws five normally',()=>{
  const t=setup({hand:['Attack','Guard'],handDiscounts:[0,0],handBoosts:[2,1],deck:['Aid','Burst','Shade','FirstAid','Flash'],
    battleFormatCorrect:{q9:2},battleFormatsSeen:['q9'],battleMistakes:{q11:true},
    hp:60,ap:1,enemies:[{id:0,hp:120,maxHp:120,shield:0,kind:'ordinary',weak:0,canceled:false}],
    artifactNextGuard:0,artifactUniqueCards:[],artifactTurnUses:new Set(),typeTurnUses:new Set(),typeCorrectNames:new Set(),
    reserveAp:0,reserveUsed:false,carry:0,carryAll:false,turnUsedNames:[]});
  const state=t.state;
  const ctx=vm.createContext({state,MAX_HAND:9,$:()=>({hidden:false}),hasArtifact:()=>false,
    alive:()=>state.enemies.filter(e=>e.hp>0),intent:()=>({attack:0,label:'待機'}),
    giveEnemyShield(){},giveEnemyHealing(){},maxHp:()=>state.maxHp,
    draw:n=>{for(let i=0;i<n&&state.deck.length;i++){state.hand.push(state.deck.pop());state.handDiscounts.push(0);state.handBoosts.push(0);}},
    renderBattle(){},flashNotice(){},showBattleFx(){},playSfx(){},winBattle(){},
    GoimonDungeonMission:{recordDefeat(){}},showChoice(){},openBossChallenge(){},
  });
  vm.runInContext(section('  function endTurn(', '  // Rarity is rolled'),ctx);
  vm.runInContext('endTurn()',ctx);
  assert.equal(state.turn,2);
  assert.equal(state.hand.length,5);
  assert.deepEqual(Array.from(state.handBoosts),[0,0,0,0,0],'turn reset removes held BOOST');
  assert.equal(state.battleFormatCorrect.q9,2);
  assert.deepEqual(Array.from(state.battleFormatsSeen),['q9']);
  assert.equal(state.battleMistakes.q11,true);
});
