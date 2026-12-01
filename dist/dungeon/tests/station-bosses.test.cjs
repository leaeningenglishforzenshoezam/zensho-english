const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '../rogue_dungeon1.js'), 'utf8');
function section(start, end) {
  const a = source.indexOf(start), b = source.indexOf(end, a);
  assert(a >= 0 && b > a, `Missing ${start}`);
  return source.slice(a, b);
}

const state = {dungeon: 1, act: 1, turn: 1, turnUsedNames: [], block: 0, enemies: []};
const context = vm.createContext({state, BOSS_SERIOUS_TURN: 15, random: items => items[0]});
vm.runInContext(
  section('  const bossMonsters={', '  const ENEMY_ROLES=') +
  section('  function baseIntent(', '  function alive(){') +
  'this.getBoss=bossForAct;this.move=baseIntent;this.d1=bossMonsters;this.d2=stationBossMonsters;',
  context
);
assert.equal(Object.keys(context.d1).length, 3);
assert.equal(Object.keys(context.d2).length, 3);
assert.deepEqual(Object.values(context.d1).map(b => b.name),
  ['ラーメン魔人HODAKA', '熱血簿記RIKI', '女社長MIKA']);
assert.deepEqual(Object.values(context.d2).map(b => b.name),
  ['LOST & FOUND NAKAJIMA', '冷酷検札官REI', '忘却車掌YOSHI']);
assert.deepEqual(Object.values(context.d2).map(b => [b.hp,b.attack]),
  [[184,12],[195,13],[266,16]], 'phase 08 proposal A changes HP only for station bosses');
assert.deepEqual(Object.values(context.d2).map((boss,i) =>
  [boss.hp+8*2+i*9,boss.attack+1+i]),
  [[200,13],[220,15],[300,19]], 'actual boss-floor stats include ACT and floor progression');
assert.match(section('  function chooseRoute(lane)', '  function startAct()'),
  /const hp=Math\.round\(\(e\.hp\+state\.stage\*2\+\(state\.act-1\)\*9\)/);

for (const dungeon of [1, 2]) {
  state.dungeon = dungeon;
  for (const act of [1, 2, 3]) {
    state.act = act;
    assert.equal(context.getBoss().bossId, (dungeon === 1 ? context.d1 : context.d2)[act].bossId);
  }
}

const enemy = (act, hpFraction = 1) => {
  const boss = context.d2[act];
  return {...boss, hp: boss.hp * hpFraction, maxHp: boss.hp, id: 0};
};
function move(foe, turn) {
  state.turn = turn;
  state.enemies = [foe];
  return context.move(foe, turn);
}

const nakajima = enemy(1);
assert.equal(move(nakajima, 1).shield, 18);
assert.match(move(nakajima, 3).label, /次ターン大問3で回避/);
assert.deepEqual(Array.from(move(nakajima, 4).quizFormats), ['q3']);
assert.equal(move(nakajima, 4).quizAttack, 34);
assert.equal(move(enemy(1, 0.49), 4).quizAttack, 40);

const rei = enemy(2);
assert.deepEqual(Array.from(move(rei, 1).multiHit), [8, 8]);
assert.deepEqual(Array.from(move(rei, 2).multiHit), [7, 7, 7]);
assert.match(move(rei, 3).label, /次ターン大問11で回避/);
assert.deepEqual(Array.from(move(rei, 4).quizFormats), ['q11','q11']);
assert.equal(move(rei, 4).quizAttack, rei.attack + 11);
assert.deepEqual(Array.from(move(enemy(2, 0.49), 1).multiHit), [11,11]);
assert.deepEqual(Array.from(move(enemy(2, 0.49), 2).multiHit), [10,10,10]);
assert.equal(move(enemy(2, 0.49), 4).quizAttack, rei.attack + 16);

const yoshi = enemy(3);
assert.equal(move(yoshi, 1).shield, 16);
assert.equal(move(yoshi, 3).heal, 12);
assert.match(move(yoshi, 4).label, /次ターン大技/);
assert.deepEqual(Array.from(move(yoshi, 5).quizFormats), ['q9','q11','q12']);
assert.equal(move(yoshi, 5).quizAttack, yoshi.attack + 14);
assert.deepEqual(Array.from(move(enemy(3, 0.49), 1).multiHit), [11, 11]);
assert.equal(move(enemy(3, 0.49), 3).heal, 6);
assert.equal(move(enemy(3, 0.49), 3).shield, 8);
assert.equal(move(enemy(3, 0.49), 5).quizAttack, yoshi.attack + 22);
assert.deepEqual(Array.from(move(enemy(3, 0.49), 6).multiHit), [14,14]);

// Lore, guide and dialogue are separate for the two dungeon rosters.
assert.match(source, /const BOSS_GUIDE=\{/);
const bossGuide=section('  const BOSS_GUIDE={', '  \/\/ In-world profiles');
assert.match(bossGuide, /nakajima:\[[^\n]*大問3を1問正解で回避/);
assert.match(bossGuide, /rei:\[[^\n]*大問11を2問とも正解で回避/);
assert.match(bossGuide, /yoshi:\[[^\n]*大問9・11・12を各1問正解で回避/);
assert.doesNotMatch(bossGuide, /3連撃。予告ターン/);
assert.match(source, /'忘却車掌YOSHI':'[^']*大型モール[^']*賑わいを戻せば駅は復活する[^']*怨念[^']*乗っ取った[^']*じゃかあしい[^']*かんぺち/);
assert.match(source, /nakajima:\{opening:'いらっしゃいませ/);
assert.match(source, /rei:\{opening:'はい！ 乗車券！/);
assert.match(source, /yoshi:\{opening:'よう来たのう/);
assert.match(source, /const bestiaryRoster=\(\)=>state\.dungeon===2\?\[\.\.\.stationMonsters,\.\.\.stationElites,\.\.\.Object\.values\(stationBossMonsters\)\]/);

const artCode = fs.readFileSync(path.join(__dirname, '../enemy-art.js'), 'utf8');
const artContext = {window: {}};
vm.runInNewContext(artCode, artContext);
for (const boss of Object.values(context.d2)) {
  const markup = artContext.window.enemyArt(boss.kind, boss.name);
  assert.match(markup, /<img/);
  assert.match(markup, /enemy-sprite/);
}
assert.match(artContext.window.enemyArt('boss', context.d2[1].name), /bosses\/nakajima\.png/);
assert.match(artContext.window.enemyArt('boss', context.d2[2].name), /bosses\/rei\.png/);
assert.match(artContext.window.enemyArt('boss', context.d2[3].name), /bosses\/yoshi-angry\.png/);
assert.match(artContext.window.enemyArt('boss', context.d1[3].name), /mika\.webp/);

console.log('Dungeon 2 bosses, distinct portraits, lore and D1 isolation: OK');
