const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const dungeon = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(dungeon, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(dungeon, 'landscape-final.css'), 'utf8');

test('iPhone landscape uses safe areas and loads last-resort layout rules last', () => {
  assert.match(html, /name="viewport"[^>]*viewport-fit=cover/);
  assert.ok(html.indexOf('landscape-final.css') > html.indexOf('terms.css'));
  assert.match(css, /env\(safe-area-inset-right\)/);
  assert.match(css, /@media \(orientation:landscape\) and \(max-height:650px\)/);
});

test('D2 battle shows stats on demand without reserving a permanent progress row', () => {
  assert.match(html, /id="stationTacticsToggle"[^>]*hidden/);
  assert.doesNotMatch(html, /id="stationTactics"/);
  assert.doesNotMatch(css, /#battle:has\(#stationTactics/);
  assert.match(css, /\.station-record-overlay\[hidden\]\{display:none!important\}/);
});

test('long story, station event and question text retain reachable actions', () => {
  assert.match(html, /<div class="story-content">[\s\S]*id="storyText"/);
  assert.match(html, /class="question-scroll"/);
  assert.match(css, /#storyOverlay \.story-content\{[\s\S]*?overflow-y:auto/);
  assert.match(css, /#storyOverlay \.story-continue\{min-height:44px/);
  assert.match(css, /#choiceScreen\.station-event-scene \.choice-cards\{[\s\S]*?overflow-y:auto/);
  assert.match(css, /#questionModal #continueQuestion,#reviewModal #reviewNext\{min-height:44px/);
});
