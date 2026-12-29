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
    await page.locator('.slot').nth(3).tap();assert.match(await page.innerText('#buy'),/Не хватает 150/);
    assert.ok(await page.isDisabled('#buy'));
    assert.equal(await page.evaluate(()=>Equipment.inventory(club.wallet).length),0);
    assert.equal(await page.locator('.slot .shortfall').count(),10);
    await page.evaluate(()=>{
      const state=JSON.parse(localStorage.getItem(saveKey));state.stars=45;
      localStorage.setItem(saveKey,JSON.stringify(state));
    });
    await page.reload();await door(1);
    assert.equal(await page.locator('.slot .shortfall').count(),8);
    await tap('.slot');await tap('#buy');await tap('#roomBack');
    assert.equal(await page.locator('.slot').first().locator('.shortfall').count(),0);
    assert.match(await page.locator('.slot').nth(1).getAttribute('aria-label'),/25 звёзд · Ещё 5 звёзд/);
    await tap('#plazaBack');await door(3);await tap('[data-section=practice]');
    assert.equal(await page.locator('.displaySlot .shortfall').count(),12);
    assert.match(await page.locator('.displaySlot').first().getAttribute('aria-label'),/50 звёзд · Ещё 30 звёзд/);
    await tap('.displaySlot');assert.match(await page.innerText('#buy'),/Не хватает 30/);
    assert.ok(await page.isDisabled('#buy'));
    await page.evaluate(()=>{
      const state=JSON.parse(localStorage.getItem(saveKey));state.wallet=Equipment.empty();
      state.stars=69850;state.records={};localStorage.setItem(saveKey,JSON.stringify(state));
    });
    await page.reload();
    const shops=[['rink','arena','lamps'],['sticks','pucks'],['helmets','visors','goalie'],['skates','gloves','practice'],['fans','terrace','mascot'],['goals','legends']];
    let total=0,spent=0,previews=0;
    for(const [id,departments] of shops.entries()){
      await door(id);
      for(const kind of departments){
        await tap(kind==='terrace'?'#fanStand':id===1?`[data-kind=${kind}]`:`[data-section=${kind}]`);
        const cards=page.locator(id===1?'.slot':'.displaySlot');
        const n=await cards.count();assert.ok(n>0);
        if(kind!=='mascot'&&kind!=='terrace'&&![1,2,3].includes(id)){
          assert.equal(await page.locator(id===5?'article.displaySlot':'button.displaySlot').count(),n);
          assert.ok(!await page.isVisible('#checkout'));previews+=n;continue;
        }
        for(let index=0;index<n;index++){
          await cards.nth(index).tap();
          const item=await page.evaluate(([k,i])=>{const {name,price}=Equipment.product(k,i);return {name,price}},[kind,index]);
          assert.ok((await page.innerText('#checkout')).includes(item.name));
          assert.equal(await page.locator('#fitting,.shortfall,[data-locked]').count(),0);
          if(id!==1)assert.ok(await cards.nth(index).locator('img').first().evaluate(async img=>{await img.decode();return img.naturalWidth>0}));
          assert.doesNotMatch(await page.innerText('#checkout'),/Уровень|Ур\.|🔒/);
          assert.ok(await page.isEnabled('#buy'));
          await tap('#buy');total++;spent+=item.price;
          assert.equal(await page.evaluate(()=>starBalance()),69850-spent);
          assert.equal(await page.evaluate(()=>Equipment.levelFor(playedGames())),1);
          assert.equal(await page.evaluate(()=>Equipment.inventory(club.wallet).length),total);
          assert.equal(await page.locator('#roomSamples button,#roomGear button').count(),index+1);
          assert.equal(await page.locator('.delivered').count(),1);
          await tap('.delivered');assert.ok(await page.isVisible('#wear'));
          await tap('#wear');
          assert.equal(await page.evaluate(()=>starBalance()),69850-spent);
          await tap('#roomBack');
        }
        console.log(kind,n);
      }
      await tap(id===1?'#plazaBack':'#shopBack');
    }
    assert.equal(spent,69850);assert.equal(total,78);assert.equal(previews,23);
    await page.reload();assert.equal(await page.evaluate(()=>Equipment.inventory(club.wallet).length),total);
    assert.equal(await page.evaluate(()=>starBalance()),69850-spent);
    assert.deepEqual(errors,[]);console.log({total,spent,previews});
  }finally{await browser.close()}
})();
