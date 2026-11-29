/* Phone-landscape regression: enemy art remains prominent without covering UI. */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const {chromium}=require('playwright');

(async()=>{
  const root=path.resolve(__dirname,'../..');
  const css=fs.readFileSync(path.join(root,'dungeon/landscape-final.css'),'utf8');
  assert.match(css,/On phone landscape, a vertical stack of HP/, 'phone-specific art layout rule exists');
  assert.match(css,/\.arena\.station-dungeon:not\(\.boss-encounter\).*\.enemy-line\.enemy-count-2 \.enemy-portrait/, 'two enemies retain full-size art in D2 only');
  const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
  const server=http.createServer((req,res)=>{
    const file=path.resolve(root,`.${decodeURIComponent(new URL(req.url,'http://localhost').pathname)}`);
    if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}
    fs.readFile(file,(err,data)=>{
      if(err){res.writeHead(404).end();return;}
      res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'}).end(data);
    });
  });
  let browser;
  try{
    if(!process.env.GOIMON_CHROMIUM_PATH&&!fs.existsSync('/usr/lib/chromium/chromium')&&!fs.existsSync(chromium.executablePath())){
      console.log('Phone art CSS contract: OK (browser check skipped; Chromium is not installed)');
      return;
    }
    await new Promise((resolve,reject)=>{server.once('listening',resolve);server.once('error',reject);server.listen(0,'127.0.0.1');});
    const localChromium=fs.existsSync('/usr/lib/chromium/chromium')?'/usr/lib/chromium/chromium':undefined;
    browser=await chromium.launch({headless:true,...(process.env.GOIMON_CHROMIUM_PATH||localChromium?{executablePath:process.env.GOIMON_CHROMIUM_PATH||localChromium}:{}),args:['--no-sandbox']});
    const page=await browser.newPage({viewport:{width:852,height:393},deviceScaleFactor:2,isMobile:true,hasTouch:true});
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.addInitScript(()=>{
      localStorage.setItem('goimon_dungeon_records_v1',JSON.stringify({1:{clears:2}}));
      localStorage.setItem('goimon_dungeon_departure_v1',JSON.stringify({dungeon:2}));
    });
    await page.route('**/dungeon/owned-companions.js',route=>route.fulfill({status:200,contentType:'application/javascript',body:"window.readDungeonCompanions=()=>[{id:'test',name:'テスト相棒',type:'nagomi',form:'成長体',image:'images/goimon/nagomi_growth.png',sigil:'✧'}];"}));
    await page.route('**/dungeon/rogue_dungeon1.js',route=>{
      const source=fs.readFileSync(path.join(root,'dungeon/rogue_dungeon1.js'),'utf8');
      route.fulfill({status:200,contentType:'application/javascript',body:source.replace('  function startBattle(retry=false)','  window.__d2test={state,stationMonsters,stationElites,stationBossMonsters,startBattle};\n  function startBattle(retry=false)')});
    });
    await page.goto(`http://127.0.0.1:${server.address().port}/dungeon/index.html`);
    await page.waitForFunction(()=>Boolean(window.__d2test));

    for(const count of [1,2]){
      await page.evaluate(count=>{
        const t=window.__d2test;
        t.state.dungeon=2;t.state.act=2;t.state.stage=5;t.state.actFight=0;
        const kiosk=t.stationElites.find(e=>e.name==='終売キオスク');
        t.state.currentEncounter={nodeType:'elite',wordRange:[67,122],enemies:count===1?[kiosk]:[kiosk,t.stationElites[0]]};
        t.startBattle();
      },count);
      await page.locator('#battleFx.show').waitFor({state:'hidden'});
      const geometry=await page.evaluate(()=>{
        const rect=el=>{const r=el.getBoundingClientRect();return {top:r.top,right:r.right,bottom:r.bottom,left:r.left,width:r.width,height:r.height};};
        const arena=rect(document.querySelector('#battle .arena'));
        const hand=rect(document.querySelector('#battle .hand-area'));
        const enemies=[...document.querySelectorAll('#battle .enemy')].map(el=>({
          portrait:rect(el.querySelector('.enemy-portrait')),
          image:rect(el.querySelector('img.enemy-sprite')),
          vitals:rect(el.querySelector('.enemy-vitals')),
          intent:rect(el.querySelector('.enemy-intent')),
        }));
        return {arena,hand,enemies,viewport:{width:innerWidth,height:innerHeight},cards:[...document.querySelectorAll('#cardHand .skill-card')].length};
      });
      for(const [index,enemy] of geometry.enemies.entries()){
        assert.ok(enemy.portrait.height>=geometry.arena.height*.68,`enemy ${index+1} art occupies most of phone arena: ${JSON.stringify(geometry)}`);
        assert.ok(enemy.image.height>=enemy.portrait.height*.95,'image fills portrait');
        assert.ok(enemy.portrait.right<=enemy.vitals.left+2,'portrait and HP/intent use separate columns');
        assert.ok(enemy.portrait.bottom<=geometry.arena.bottom+2,'portrait stays inside arena');
        assert.ok(enemy.intent.right<=geometry.arena.right+2,'intent stays inside arena');
      }
      assert.ok(geometry.hand.bottom<=geometry.viewport.height+2,'card hand fits the phone screen');
      const outDir=process.env.GOIMON_D2_SCREENSHOT_DIR;
      if(outDir){fs.mkdirSync(outDir,{recursive:true});await page.screenshot({path:path.join(outDir,`mobile-${count}-enemy.png`),fullPage:true});}
    }
    assert.deepEqual(errors,[],'no runtime errors');
    console.log('Dungeon 2 phone landscape: one and two enemies remain large with readable side vitals');
  }finally{await browser?.close();server.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
