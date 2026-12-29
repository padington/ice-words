// Run with Playwright: node tests/browser/shop-tour.cjs
const {webkit}=require('playwright');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await webkit.launch();
  try{
    const page=await browser.newPage({viewport:{width:768,height:1024},hasTouch:true,reducedMotion:'reduce'});
    page.setDefaultTimeout(4000);
    const errors=[];page.on('pageerror',err=>{errors.push(err.message);console.error(err.message)});
    await page.goto(pathToFileURL(require.resolve('../../index.html')).href+'#shop');
    const tap=selector=>page.locator(selector).first().tap();
    const door=id=>tap(`.place[data-id="${id}"]`);
    await door(1);await tap('.slot');assert.ok(await page.isDisabled('#buy'));
    await page.locator('.slot').nth(3).tap();assert.match(await page.innerText('#buy'),/Уровень/);
    await page.evaluate(()=>{
      const state=JSON.parse(localStorage.getItem(saveKey));
      state.stars=100000;state.records={other:200};localStorage.setItem(saveKey,JSON.stringify(state));
    });
    await page.reload();
    const shops=[['rink','arena'],['sticks','pucks'],['helmets','goalie'],['skates','gloves','practice'],['fans','badges'],['goals','legends']];
    let total=0,spent=0,previews=0;
    for(const [id,departments] of shops.entries()){
      await door(id);
      for(const kind of departments){
        await tap(id===1?`[data-kind=${kind}]`:`[data-section=${kind}]`);
        const cards=page.locator(id===1?'.slot':'.displaySlot');
        const n=await cards.count();assert.ok(n>0);
        if(![1,2,3].includes(id)||kind==='practice'){
          assert.ok(!await page.isVisible('#practiceHook'));
          assert.ok(await cards.evaluateAll(async nodes=>{await Promise.all(nodes.map(n=>n.querySelector('img').decode()));return true}));
          assert.equal(await page.locator('article.displaySlot').count(),n);
          assert.ok(!await page.isVisible('#checkout'));previews+=n;continue;
        }
        for(let index=0;index<n;index++){
          await cards.nth(index).tap();
          const item=await page.evaluate(([k,i])=>{const {name,price}=Equipment.product(k,i);return {name,price}},[kind,index]);
          assert.ok((await page.innerText('#checkout')).includes(item.name));
          assert.equal(await page.locator('#fitting').count(),0);
          if(id!==1)assert.ok(await cards.nth(index).locator('img').first().evaluate(async img=>{await img.decode();return img.naturalWidth>0}));
          await tap('#buy');total++;spent+=item.price;
          assert.equal(await page.evaluate(()=>starBalance()),100000-spent);
          assert.equal(await page.evaluate(()=>Equipment.levelFor(playedGames())),20);
          assert.equal(await page.evaluate(()=>Equipment.inventory(club.wallet).length),total);
          assert.equal(await page.locator('#roomSamples button,#roomGear button').count(),index+1);
          assert.equal(await page.locator('.delivered').count(),1);
          await tap('.delivered');assert.ok(await page.isVisible('#wear'));
          await tap('#wear');
          assert.equal(await page.evaluate(()=>starBalance()),100000-spent);
          await tap('#roomBack');
        }
        console.log(kind,n);
      }
      await tap(id===1?'#plazaBack':'#shopBack');
    }
    assert.equal(total,48);assert.equal(previews,38);
    await page.reload();assert.equal(await page.evaluate(()=>Equipment.inventory(club.wallet).length),total);
    assert.equal(await page.evaluate(()=>starBalance()),100000-spent);
    assert.deepEqual(errors,[]);console.log({total,spent,previews});
  }finally{await browser.close()}
})();
