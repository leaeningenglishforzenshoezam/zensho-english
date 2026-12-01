const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');

const dir=path.join(__dirname,'..');
const read=name=>fs.readFileSync(path.join(dir,name),'utf8');
const html=read('index.html'),js=read('rogue_dungeon1.js'),css=read('story-trail.css');

test('every D2 question-mark event has extra lore in a readable card',()=>{
  assert.match(html,/id="stationStoryCard"[^>]*hidden/);
  assert.match(html,/id="stationStoryText"/);
  assert.match(js,/const storyLines=event\.scene\.split\('。'\)/);
  assert.match(js,/class="story-note"/);
  assert.match(css,/#choiceScreen\.station-event-scene \.station-story-card\{[\s\S]*overflow-y:auto/);
  assert.match(css,/#choiceScreen\.station-event-scene \.choice-cards\{[\s\S]*overflow-y:auto/);
  const notes=js.match(/storyNote:/g)||[];
  assert.equal(notes.length,8,'Each station event needs a lore clue.');
});

test('the story log stays accessible in the run, with spoiler gates and unlocked journal',()=>{
  for(const id of ['storyQuickOpen','storyLogOverlay','storyLogEntries','storyLogMenuOpen','storyJournalOpen'])assert.match(html,new RegExp(`id="${id}"`));
  assert.match(js,/storyQuickOpen'\)\.hidden=name==='intro'\|\|state\.dungeon!==2/);
  assert.match(js,/number>reached/);
  assert.match(js,/number<reached\|\|\(number===3&&cleared\)/);
  assert.match(js,/showStoryLog\(\)/);
  assert.match(js,/closeStoryLog\(\);showJournal\(\)/);
});

test('discovered story events survive checkpoint restoration across ACTs',()=>{
  assert.match(js,/storyDiscoveries:\[\]/);
  assert.match(js,/'eventHistory','storyDiscoveries'/);
  assert.match(js,/state\.storyDiscoveries=Array\.isArray\(data\.storyDiscoveries\)/);
  assert.match(js,/state\.eventHistory=\[\];state\.storyDiscoveries=\[\]/);
  assert.match(js,/state\.storyDiscoveries\.push\(\{id,act:state\.act\}\)/);
  assert.match(js,/const seen=new Set\(\)/);
});

test('the short landscape view keeps the event choices on-screen',()=>{
  assert.match(css,/@media \(orientation:landscape\) and \(max-height:650px\)/);
  assert.match(css,/#choiceScreen\.station-event-scene:not\(\[hidden\]\)/);
  assert.match(css,/#choiceScreen\.station-event-scene\{[\s\S]*height:auto;min-height:0;max-height:none;margin:0/);
  assert.match(css,/\.station-story-card\{[\s\S]*max-height:clamp\(50px,19dvh,90px\)/);
});
