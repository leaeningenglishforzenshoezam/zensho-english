const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const dungeon = path.resolve(__dirname, '..');
const landscape = fs.readFileSync(path.join(dungeon, 'landscape-final.css'), 'utf8');
const route = fs.readFileSync(path.join(dungeon, 'route.css'), 'utf8');
const html = fs.readFileSync(path.join(dungeon, 'index.html'), 'utf8');

test('compact landscape route reserves viewport height for the map and choices', () => {
  assert.match(landscape, /\.game-shell:has\(#routeScreen:not\(\[hidden\]\)\)\{[^}]*height:100dvh;[^}]*overflow:hidden/);
  assert.match(landscape, /#routeScreen:not\(\[hidden\]\)\{[^}]*flex:1 1 auto;height:auto;min-height:0/);
  assert.match(landscape, /#routeScreen \.route-map\{[^}]*flex:1 1 auto;min-height:0/);
  assert.match(landscape, /#routeScreen \.route-options\{[^}]*flex:none;min-height:40px/);
  assert.match(landscape, /#routeScreen \.route-lanes button\{min-height:40px/);
});

test('narrow route keeps navigable node hit areas and real route actions', () => {
  assert.match(landscape, /#routeScreen \.route-map \.route-node\.available,[\s\S]*?width:42px;height:42px/);
  assert.match(route, /\.route-lanes button[^}]*min-height:44px/);
  assert.match(html, /id="routeMap"[^>]*aria-label="迷宮のルートマップ"/);
  assert.match(html, /id="routeOptions"/);
});
