const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const dungeon = path.resolve(__dirname, '..');
const js = fs.readFileSync(path.join(dungeon, 'rogue_dungeon1.js'), 'utf8');
const html = fs.readFileSync(path.join(dungeon, 'index.html'), 'utf8');
const rewardCss = fs.readFileSync(path.join(dungeon, 'reward-upgrade.css'), 'utf8');
const layoutCss = fs.readFileSync(path.join(dungeon, 'landscape-final.css'), 'utf8');

test('rewards render as compact candidates with full descriptions still in their accessible preview', () => {
  assert.match(js, /const rewardShortEffect = s =>/);
  assert.match(js, /if\(choice\)return `<button type="button" class="skill-card reward-skill-card/);
  assert.match(js, /data-reward="\$\{escapeHtml\(name\)\}" aria-label="\$\{escapeHtml\(s.label\)\}、\$\{cost\}AP、\$\{escapeHtml\(effects\(s\)\)\}"/);
  assert.match(js, /<span class="reward-card-heading">/);
  assert.match(rewardCss, /#choiceScreen\.reward-scene #choiceCards>\.reward-skill-card/);
  assert.match(rewardCss, /\.reward-card-heading strong\{[\s\S]*?text-overflow:ellipsis/);
  assert.match(rewardCss, /#choiceScreen\.reward-scene #rewardPreviewEffect\{font-size:16px/);
});

test('Dungeon 2 progress is hidden until requested, and Dungeon 1 retains its normal counters', () => {
  assert.match(html, /id="stationTacticsToggle"[^>]*hidden/);
  assert.match(js, /\$\('stationTacticsToggle'\)\.hidden=state\.dungeon!==2/);
  assert.match(js, /\$\('correctStatRow'\)\.hidden=state\.dungeon===2/);
  assert.match(js, /\$\('questionStatRow'\)\.hidden=state\.dungeon===2/);
  assert.match(js, /\$\('stationRecordOverlay'\)\.hidden=false/);
  assert.match(html, /id="stationRecordDescription"/);
  assert.match(layoutCss, /\.battle-stats-trigger\[hidden\][^{]*\{display:none!important\}/);
});
