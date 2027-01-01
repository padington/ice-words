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
        // Buy the same eight original models even if another model now opens the shelf.
        const originals={
          sticks:[1,'Красная молния',25],pucks:[1,'Апельсин',25],helmets:[2,'Красный',150],visors:[2,'Ледник',700],
          gloves:[3,'Красный старт',50],skates:[3,'Красные шнурки',100],goalie:[2,'Красная стена',250],practice:[3,'Красная команда',50]
        };
        for(const [kind,[floor,name,cost]] of Object.entries(originals)){
          if(kind!=='sticks'){
            assert.ok(!await page.isVisible(kind==='practice'?'#practiceHook':'[data-bay='+kind+']'));
            await tap('#roomBack');await tap(['pucks','helmets'].includes(kind)?'#plazaBack':'#shopBack');
          }
          const before=await balance();
          await tap('.place[data-id="'+floor+'"]');
          const firstFloor=floor===1;
          await tap(firstFloor?'[data-kind='+kind+']':'[data-section='+kind+']');
          if(kind==='visors')assert.equal(await page.locator('.displaySlot').count(),6);
          await page.tap(firstFloor?`.slot[aria-label^="${name} ·"]`:'.displaySlot[data-model="0"]');
          assert.equal(await page.innerText('#checkout strong'),name);
          assert.equal(await page.evaluate(k=>Equipment.product(k,0).price,kind),cost);
          assert.equal(await balance(),before);
          assert.equal(await page.locator('#buy .goldStar').count(),1);
          await tap('#buy');
          assert.equal(await balance(),before-cost);
          assert.equal(await page.locator('#roomGear button,#roomSamples button').count(),1);
          assert.equal(await page.locator('.delivered').count(),1);
          const delivered=await page.evaluate(k=>Equipment.inventory(club.wallet).find(x=>x.kind===k),kind);
          assert.deepEqual([delivered.index,delivered.name,delivered.equipped],[0,name,false]);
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
          if(friendly)await require('../helpers/friendly-entry.cjs')(page);
          else await page.evaluate(()=>start(0,false,true));
          await page.waitForSelector('#figures .club-skater[data-player="1"]',{state:'attached'});
          assert.ok(await page.evaluate(()=>{
            const g=document.querySelector('#figures .club-skater[data-player="1"]');
            const expected=document.createElementNS('http://www.w3.org/2000/svg','g');
            visuals.player(expected,'blue','1',true);
            const original=rows=>rows.find(item=>item.id===0),c=Collection.items;
            visuals.fitUniform(expected,cup?null:original(Collection.practice).field,original(c.skates).field,original(c.gloves),original(c.helmets).field);
            expected.querySelector('[data-glass]').outerHTML=original(c.visors).field;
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
          expected.innerHTML=Collection.items.goalie.find(item=>item.id===0).field;
          return g.querySelector('.iw-legs>g>g').innerHTML===expected.innerHTML;
        }));
        assert.deepEqual(errors,[]);console.log(engine.name(),width,'OK');await page.close();
      }
    }finally{await browser.close()}
  }
})();
