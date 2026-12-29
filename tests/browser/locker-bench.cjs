// Run with Playwright: node tests/browser/locker-bench.cjs
const {chromium,webkit}=require('playwright');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
(async()=>{
  for(const engine of [chromium,webkit]){
    const browser=await engine.launch();
    try{
      for(const [width,height] of [[1024,768],[768,1024],[390,844]]){
        const p=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,reducedMotion:width===1024?'no-preference':'reduce'});
        const errors=[];p.on('pageerror',e=>errors.push(e.message));
        await p.goto(pathToFileURL(require.resolve('../../index.html')).href+'#locker');
        const wallet=()=>p.evaluate(()=>JSON.stringify(club.wallet));
        const initial=await wallet();
        const fits=async()=>assert.ok(await p.evaluate(()=>{
          const dialog=document.querySelector('#profile'),stage=document.querySelector('#roomStage');
          return dialog.scrollWidth<=dialog.clientWidth+1&&dialog.scrollHeight<=dialog.clientHeight+1&&stage.scrollWidth<=stage.clientWidth+1;
        }),`${engine.name()} ${width}: ${await p.innerText('#roomSection')}`);
        assert.ok(await p.isDisabled('#clubLocker'));
        assert.ok(await p.isHidden('#locker'));
        await p.tap('#clubInfo [data-shop]');
        await p.tap('#plaza [data-id="0"]');
        assert.ok(await p.isHidden('#arenaLocker'));
        await p.tap('#shopBack');
        await p.tap('#plaza [data-id="3"]');
        await p.tap('[data-section=practice]');
        const shirts=p.locator('#collection button');
        assert.equal(await shirts.count(),12);
        for(let i=0;i<12;i++){
          await shirts.nth(i).tap();
          assert.equal(await p.locator('#fitting .iw-jersey').count(),3);
          assert.equal(await shirts.nth(i).getAttribute('aria-pressed'),'true');
        }
        assert.equal(initial,await wallet());
        await p.tap('#shopBack');
        await p.evaluate(()=>{club.wallet.coins=25});
        await p.tap('#plaza [data-id="1"]');
        assert.ok(await p.isHidden('#purchaseLocker'));
        await p.locator('#equipment .slot').first().tap();
        await p.tap('#equipment #buy');
        await p.tap('#purchaseLocker');
        assert.ok(await p.isVisible('#locker'));
        assert.equal(await p.locator('#roomBench button').count(),1);
        assert.equal(await p.locator('.stickRail button').count(),1);
        assert.ok(await p.isHidden('[data-part=pucks]'));
        assert.equal(JSON.parse(await wallet()).coins,0);
        await p.reload();
        assert.ok(await p.isVisible('#locker'));
        assert.equal(await p.locator('#roomBench button').count(),1);
        await p.evaluate(()=>{
          club.wallet={...Equipment.empty(),owned:['sticks','pucks'].flatMap(k=>Equipment.stock[k].names.map((_,i)=>k+':'+i)),sticks:0};
        });
        await p.tap('[data-bay=sticks]');assert.equal(await p.locator('.stickRail button').count(),10);await fits();
        await p.tap('[data-bay=pucks]');await p.locator('.teamPucks button').nth(1).tap();
        for(let i=0;i<6;i++){
          await p.locator('#roomSquad button').nth(i).tap();
          assert.match(await p.innerText('.teamPucks strong'),/Лайм/);
          assert.doesNotMatch(await p.innerText('#roomKit'),/Лайм/);
          assert.equal(await p.getAttribute('#puckSkin','href'),'#rinkPuck1');
          assert.ok(await p.evaluate(()=>document.querySelector('#roomPlayer .iw-jersey').innerHTML.includes('iw-red')));
          await fits();
        }
        await p.tap('#shop form button');
        for(const mode of [0,4,5]){
          const colors=await p.evaluate(m=>{
            start(m,false,true);
            return [...document.querySelectorAll('#figures .iw-jersey')].map(j=>({home:!!j.closest('.club-skater'),red:j.innerHTML.includes('iw-red')}));
          },mode);
          assert.ok(colors.some(c=>c.home)&&colors.some(c=>!c.home));
          assert.ok(colors.every(c=>c.home===c.red));
        }
        assert.deepEqual(errors,[]);console.log(engine.name(),width,'OK');await p.close();
      }
    }finally{await browser.close()}
  }
})();
