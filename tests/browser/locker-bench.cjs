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
        assert.ok(await p.isVisible('#roomBag'));
        for(const kind of ['helmets','gloves','skates','sticks','pucks']){
          await p.tap(`[data-part=${kind}]`);
          assert.equal(await p.getAttribute(`[data-bay=${kind}]`,'aria-pressed'),'true');
          if(await p.isVisible('#roomSamples'))await p.locator('#roomSamples button').last().tap();
          await fits();
        }
        await p.tap('[data-bay=goalie]');await p.locator('#roomSamples button').last().tap();
        assert.ok(await p.isVisible('#roomPlayer .iw-mitt'));await fits();
        assert.equal(initial,await wallet());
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
