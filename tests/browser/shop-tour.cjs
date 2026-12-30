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
    const stockCard=name=>page.locator(`.slot[aria-label^="${name} ·"]`);
    const modelCard=id=>page.locator(`#collection .displaySlot[data-model="${id}"]`);
    await door(1);await stockCard('Красная молния').tap();assert.ok(await page.isDisabled('#buy'));
    await stockCard('Карбон').tap();assert.match(await page.innerText('#buy'),/Не хватает 150/);
    assert.ok(await page.isDisabled('#buy'));
    assert.equal(await page.evaluate(()=>Equipment.inventory(club.wallet).length),0);
    assert.equal(await page.locator('.slot .shortfall').count(),10);
    await page.evaluate(()=>{
      const state=JSON.parse(localStorage.getItem(saveKey));state.stars=45;
      localStorage.setItem(saveKey,JSON.stringify(state));
    });
    await page.reload();await door(1);
    assert.equal(await page.locator('.slot .shortfall').count(),8);
    await stockCard('Красная молния').tap();await tap('#buy');await tap('#roomBack');
    assert.match(await stockCard('Красная молния').getAttribute('aria-label'),/Куплено/);
    assert.equal(await stockCard('Красная молния').locator('.shortfall').count(),0);
    assert.match(await stockCard('Синий лёд').getAttribute('aria-label'),/25 звёзд · Ещё 5 звёзд/);
    await tap('#plazaBack');await door(3);await tap('[data-section=practice]');
    assert.equal(await page.locator('.displaySlot .shortfall').count(),12);
    assert.match(await modelCard(0).getAttribute('aria-label'),/Красная команда · 50 звёзд · Ещё 30 звёзд/);
    await modelCard(0).tap();assert.match(await page.innerText('#buy'),/Не хватает 30/);
    assert.ok(await page.isDisabled('#buy'));
    await page.evaluate(()=>{
      const state=JSON.parse(localStorage.getItem(saveKey));state.wallet=Equipment.empty();
      state.stars=86750;state.records={};localStorage.setItem(saveKey,JSON.stringify(state));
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
        if(kind!=='arena'&&kind!=='rink'&&kind!=='mascot'&&kind!=='terrace'&&![1,2,3].includes(id)){
          assert.equal(await page.locator(id===5?'article.displaySlot':'button.displaySlot').count(),n);
          assert.ok(!await page.isVisible('#checkout'));previews+=n;continue;
        }
        // Visit every model by its permanent ID (bear before accessories), regardless of display order.
        const models=await page.evaluate(k=>{
          const rows=Equipment.stock[k]?.byId||Collection.byId[k];
          return rows.map(({id,name,price})=>({id,name,price}));
        },kind);
        assert.equal(models.length,n);
        for(const [index,item] of models.entries()){
          const card=id===1?stockCard(item.name):modelCard(item.id);
          assert.equal(await card.count(),1);
          await card.tap();
          assert.equal(await page.innerText('#checkout strong'),item.name);
          assert.equal((await page.innerText('#buy')).trim(),'Купить · '+item.price);
          assert.equal(await page.locator('#fitting,.shortfall,[data-locked]').count(),0);
          if(id!==1)assert.ok(await card.locator('img').first().evaluate(async img=>{await img.decode();return img.naturalWidth>0}));
          assert.doesNotMatch(await page.innerText('#checkout'),/Уровень|Ур\.|🔒/);
          assert.ok(await page.isEnabled('#buy'));
          await tap('#buy');total++;spent+=item.price;
          assert.equal(await page.evaluate(()=>club.wallet.owned.at(-1)),kind+':'+item.id);
          assert.equal(await page.evaluate(()=>starBalance()),86750-spent);
          assert.equal(await page.evaluate(()=>Equipment.levelFor(playedGames())),1);
          assert.equal(await page.evaluate(()=>Equipment.inventory(club.wallet).length),total);
          assert.equal(await page.locator('#roomSamples button,#roomGear button').count(),index+1);
          assert.equal(await page.locator('.delivered').count(),1);
          await tap('.delivered');assert.ok(await page.isVisible('#wear'));
          await tap('#wear');
          assert.equal(await page.evaluate(()=>starBalance()),86750-spent);
          await tap('#roomBack');
        }
        console.log(kind,n);
      }
      await tap(id===1?'#plazaBack':'#shopBack');
    }
    assert.equal(spent,86750);assert.equal(total,86);assert.equal(previews,15);
    await page.reload();assert.equal(await page.evaluate(()=>Equipment.inventory(club.wallet).length),total);
    assert.equal(await page.evaluate(()=>starBalance()),86750-spent);
    assert.deepEqual(errors,[]);console.log({total,spent,previews});
  }finally{await browser.close()}
})();
