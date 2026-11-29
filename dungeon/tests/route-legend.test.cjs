const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

const root=path.resolve(__dirname,'..');
const js=fs.readFileSync(path.join(root,'rogue_dungeon1.js'),'utf8');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const css=fs.readFileSync(path.join(root,'route.css'),'utf8');
const landscape=fs.readFileSync(path.join(root,'landscape-final.css'),'utf8');
function sourceBetween(start,end){
  const a=js.indexOf(start),b=js.indexOf(end,a);
  assert.ok(a>=0&&b>a,`missing route section: ${start}`);
  return js.slice(a,b);
}
const definitions=sourceBetween('  const NODE=', '  function makeRoute()');
const render=sourceBetween('  function showRoute()', '  function chooseRoute(');

function renderMap(dungeon){
  const elements=Object.fromEntries(['routeActLabel','routeWordRange','routeLegend','routeMap','routeOptions']
    .map(id=>[id,{hidden:true,innerHTML:'',textContent:'',querySelectorAll:()=>[]}]));
  const state={dungeon,act:1,stage:0,examGrade:2,phase:'route',routePath:[],
    route:Array.from({length:9},(_,i)=>i===8?[null,'boss',null]:['battle','elite','event']),
    routeEdges:Array.from({length:8},()=>[[0,0],[1,1],[2,2]]),
    artifactMapUsedActs:[],mapEditMode:false};
  const context=vm.createContext({state,$:id=>elements[id],setScreen(){},saveCheckpoint(){},
    actWordLabel:()=> '68〜122',reachableLane:()=>true,mapCanEdit:()=>false,hasArtifact:()=>false});
  vm.runInContext(definitions+render,context);
  vm.runInContext('showRoute()',context);
  return elements;
}

test('Dungeon 2 shows every route icon meaning in its own visible legend',()=>{
  const {routeLegend,routeWordRange}=renderMap(2);
  assert.equal(routeLegend.hidden,false);
  for(const [symbol,label] of [['⚔','通常戦'],['☠','強敵'],['？','イベント'],['✚','休憩'],['✦','宝箱'],['▣','SHOP'],['🐉','ボス']]){
    assert.ok(routeLegend.innerHTML.includes(symbol)&&routeLegend.innerHTML.includes(label),`${symbol} ${label}`);
  }
  assert.equal((routeLegend.innerHTML.match(/role="listitem"/g)||[]).length,7);
  assert.ok(!routeWordRange.textContent.includes('⚔'),'legend is no longer crammed into the header');
});

test('Dungeon 1 keeps its original inline key without a second legend',()=>{
  const {routeLegend,routeWordRange}=renderMap(1);
  assert.equal(routeLegend.hidden,true);
  assert.ok(routeWordRange.textContent.includes('⚔ 通常戦'));
});

test('route legend stays visible independently of compact header hiding',()=>{
  assert.match(html,/id="routeLegend"[^>]*aria-label="マップのアイコンの意味"/);
  assert.match(css,/\.route-legend\{display:flex;/);
  assert.match(css,/\.route-legend\[hidden\]\{display:none!important\}/);
  assert.match(css,/#routeScreen \.route-legend\{gap:3px 12px;min-height:20px\}/);
  assert.match(landscape,/#routeScreen \.route-head p\{display:none\}/);
  assert.doesNotMatch(landscape,/#routeScreen \.route-legend\{display:none/);
});
