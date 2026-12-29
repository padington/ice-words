// Run with Playwright: node tests/browser/star-delivery.cjs
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
(async()=>{
  for(const engine of [webkit,chromium]){
    const browser=await engine.launch();
    try{
      for(const width of [768,1024,390]){
        const page=await browser.newPage({viewport:{width,height:width===390?844:1792-width},isMobile:true,hasTouch:true,reducedMotion:width===768?'reduce':'no-preference'});
        page.setDefaultTimeout(3500);
        const errors=[];page.on('pageerror',err=>{errors.push(err.message);console.error(err.message)});
        const tap=selector=>page.locator(selector).first().tap();
        const wallet=()=>page.evaluate(()=>JSON.stringify(club.wallet));
        const balance=()=>page.evaluate(()=>starBalance());
        await page.goto(pathToFileURL(require.resolve('../../index.html')).href+'#locker');
        await page.evaluate(()=>{
          const state=JSON.parse(localStorage.getItem(saveKey));
          state.stars=5000;state.records={};localStorage.setItem(saveKey,JSON.stringify(state));
        });
        await page.reload();
        assert.ok(!await page.isVisible('#locker'));
        for(const [kind,floor] of Object.entries({sticks:1,pucks:1,helmets:2,visors:2,gloves:3,skates:3,goalie:2,practice:3})){
          if(kind!=='sticks'){
            assert.ok(!await page.isVisible(kind==='practice'?'#practiceHook':'[data-bay='+kind+']'));
            await tap('#roomBack');await tap(['pucks','helmets'].includes(kind)?'#plazaBack':'#shopBack');
          }
          const before=await balance();
          await tap('.place[data-id="'+floor+'"]');
          const firstFloor=floor===1;
          await tap(firstFloor?'[data-kind='+kind+']':'[data-section='+kind+']');
          if(kind==='visors')assert.equal(await page.locator('.displaySlot').count(),6);
          await tap(firstFloor?'.slot':'.displaySlot');
          const cost=await page.evaluate(k=>Equipment.product(k,0).price,kind);
          assert.equal(await balance(),before);
          assert.equal(await page.locator('#buy .goldStar').count(),1);
          await tap('#buy');
          assert.equal(await balance(),before-cost);
          assert.equal(await page.locator('#roomGear button,#roomSamples button').count(),1);
          assert.equal(await page.locator('.delivered').count(),1);
          assert.equal(await page.evaluate(k=>Equipment.inventory(club.wallet).find(x=>x.kind===k).equipped,kind),false);
          const saved=await wallet();
          await tap('.delivered');assert.equal(await wallet(),saved);
          if(kind==='visors')assert.ok(await page.isVisible('#visorMirror [data-tint]'));
          await tap('#roomStatus button:last-child');assert.equal(await wallet(),saved);
          await tap('#roomGear button,#roomSamples button');await tap('#wear');
          assert.notEqual(await wallet(),saved);assert.equal(await balance(),before-cost);
          assert.equal(await page.evaluate(()=>profile.scrollWidth<=profile.clientWidth+1),true);
        }
        const saved=await wallet(),remaining=await balance();
        await page.reload();assert.equal(await wallet(),saved);assert.equal(await balance(),remaining);
        await tap('#shop form button');
        // Both modes draw 2–4 random players. Request a real four-player play.
        await page.evaluate(()=>{
          const generate=Attack.generate;
          Attack.generate=()=>generate(4);
        });
        for(const friendly of [false,true]){
          if(friendly)await tap('#cupEnter');
          else await page.evaluate(()=>start(0,false,true));
          await page.waitForSelector('#figures .club-skater[data-player="1"]',{state:'attached'});
          assert.ok(await page.evaluate(()=>{
            const g=document.querySelector('#figures .club-skater[data-player="1"]');
            const expected=document.createElementNS('http://www.w3.org/2000/svg','g');
            visuals.player(expected,'blue','1',true);
            const c=Collection.items;
            visuals.fitUniform(expected,cup?null:Collection.practice[0].field,c.skates[0].field,c.gloves[0],c.helmets[0].field);
            expected.querySelector('[data-glass]').outerHTML=c.visors[0].field;
            return ['.iw-jersey','.iw-helmet','.iw-glove > g','.iw-lead > g'].every(sel=>g.querySelector(sel).innerHTML===expected.querySelector(sel).innerHTML)&&
              g.querySelector('.iw-shaft .iw-custom rect')&&$('puckSkin').getAttribute('href')==='#rinkPuck0';
          }));
          if(friendly)await tap('#cupExit');
        }
        await page.evaluate(()=>start(5,false,true));
        await page.waitForSelector('#figures .club-skater[data-player="keeper"]',{state:'attached'});
        assert.ok(await page.evaluate(()=>{
          const g=document.querySelector('#figures .club-skater[data-player="keeper"]');
          const expected=document.createElementNS('http://www.w3.org/2000/svg','g');
          expected.innerHTML=Collection.items.goalie[0].field;
          return g.querySelector('.iw-legs>g>g').innerHTML===expected.innerHTML;
        }));
        assert.deepEqual(errors,[]);console.log(engine.name(),width,'OK');await page.close();
      }
    }finally{await browser.close()}
  }
})();
