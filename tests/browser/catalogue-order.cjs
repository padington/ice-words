// Run with Playwright: node tests/browser/catalogue-order.cjs [screenshot-directory]
const {webkit,chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
async function checkGallery(page,shot){
  await page.goto(pathToFileURL(require.resolve('../../animations.html')).href+'#shop');
  assert.equal(await page.inputValue('#filter'),'shop');
  for(const [name,group,caption] of [
    ['Медведь','Талисман','250 ★'],['Шапка','Талисман','100 ★'],['Красная молния','Клюшки','25 ★'],
    ['Клубные шарфы','Фан-зона','2000 ★'],['Клубные шарфы','Болельщики','Только просмотр']
  ]){
    await page.getByRole('button',{name:name+' '+group,exact:true}).tap();
    assert.equal(await page.innerText('#assetName'),name);
    assert.equal(await page.innerText('#assetGroup'),group+' · '+caption);
    if(group==='Талисман'||group==='Болельщики')await shot('gallery-'+name);
    await page.tap('#detail button[aria-label="Закрыть"]');
  }
  // The three lighthouse previews are only in the arena, not in the workshop.
  const captions=await page.locator('#tiles button').evaluateAll(buttons=>buttons.map(button=>{
    button.click();
    const caption=document.getElementById('assetGroup').textContent;
    document.getElementById('detail').close();
    return caption;
  }));
  const prices=captions.map(text=>text.match(/ · (\d+) ★$/)).filter(Boolean);
  assert.equal(captions.length,98);
  assert.equal(prices.length,78);
  assert.equal(prices.reduce((sum,m)=>sum+Number(m[1]),0),69850);
  assert.equal(captions.filter(text=>/^(Болельщики|Празднования|Ледовая площадка|Арена|Легендарная коллекция) · Только просмотр$/.test(text)).length,20);
}
async function check(engine){
  const browser=await engine.launch();
  try{
    const page=await browser.newPage({viewport:{width:768,height:1024},hasTouch:true,reducedMotion:'reduce'});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    page.setDefaultTimeout(5000);
    const tap=s=>page.locator(s).first().tap();
    const door=i=>tap(`.place[data-id="${i}"]`);
    const wallet=()=>page.evaluate(()=>JSON.parse(localStorage.getItem(saveKey)).wallet);
    const shot=name=>process.argv[2]&&page.screenshot({path:`${process.argv[2]}/${engine.name()}/${name}.png`});
    const cards=page.locator('#collection .displaySlot');
    const glacier=page.locator('#collection .displaySlot[data-model="0"]');
    // Set a known noncanonical order even when the source was already rearranged.
    const reorder=()=>page.evaluate(()=>{
      for(const rows of [Collection.items.visors,Equipment.stock.sticks.models,Equipment.stock.pucks.models,
        Collection.jerseys,Collection.items.mascot,Collection.items.terrace])rows.sort((a,b)=>b.id-a.id);
    });
    await page.goto(pathToFileURL(require.resolve('../../index.html')).href+'#shop');
    await page.evaluate(()=>{
      const state=JSON.parse(localStorage.getItem(saveKey));state.stars=5000;
      localStorage.setItem(saveKey,JSON.stringify(state));
    });
    await page.reload();
    await reorder();
    await door(2);await tap('[data-section=visors]');
    assert.match(await cards.first().innerText(),/Закат/);
    assert.match(await cards.last().innerText(),/Ледник/);
    await cards.last().tap();await shot('shelf');
    assert.equal(await page.innerText('#checkout strong'),'Ледник');
    assert.match(await page.innerText('#buy'),/700/);
    await tap('#buy');
    const bought=await wallet();
    assert.equal(bought.spentStars,700);
    assert.deepEqual(bought.owned,['visors:0']);
    assert.equal(bought.kit,undefined);
    await tap('.delivered');assert.deepEqual(await wallet(),bought);
    await tap('#wear');await shot('locker');
    assert.equal((await wallet()).kit['1'].visors,0);
    assert.equal(await page.getAttribute('#visorMirror [data-tint]','fill'),'#00bfff');
    await tap('#roomBack');
    assert.match(await cards.last().innerText(),/Куплено/);
    assert.doesNotMatch(await cards.first().innerText(),/Куплено/);
    await cards.last().tap();assert.ok(!await page.isVisible('#buy'));
    const worn=await wallet();
    await page.reload();assert.deepEqual(await wallet(),worn);
    await door(2);await tap('[data-section=visors]');
    assert.match(await glacier.innerText(),/Ледник[\s\S]*Куплено/);
    await glacier.tap();await tap('#checkout button');
    assert.equal(await page.getAttribute('#visorMirror','aria-label'),'Крупный план: Ледник');
    assert.equal(await page.getAttribute('#visorMirror [data-tint]','data-tint'),'0');
    console.log(engine.name(),'visors:0 bought from the last shelf position and worn after reload');
    await tap('#roomBack');await tap('#shopBack');

    await reorder();
    async function buyAndWear(name){
      assert.equal(await page.innerText('#checkout strong'),name);
      await tap('#buy');await tap('.delivered');await tap('#wear');
    }
    await door(1);
    const slots=page.locator('.slot');
    assert.equal(await page.getAttribute('#equipment #item-9','transform'),'translate(112 124)');
    await slots.first().tap();await buyAndWear('Золотая');
    assert.deepEqual((await wallet()).stickRack,[{model:9,player:'1'}]);
    await tap('#roomBack');assert.ok(await slots.first().evaluate(b=>b.hasAttribute('data-owned')));
    await tap('[data-kind=pucks]');await slots.last().tap();await buyAndWear('Апельсин');
    assert.equal((await wallet()).pucks,0);
    await tap('#roomBack');await tap('#plazaBack');
    await door(3);await tap('[data-section=practice]');await cards.last().tap();await buyAndWear('Красная команда');
    assert.equal((await wallet()).practice,0);
    await tap('#roomBack');await tap('#shopBack');

    await door(4);await page.press('[data-section=mascot]','Enter');
    assert.equal(await page.getAttribute('#homeView [data-section=mascot] img','src'),await cards.last().locator('img').getAttribute('src'));
    await cards.first().tap();await tap('#checkout button'); // The bear is required, but no longer first.
    await buyAndWear('Медведь');assert.deepEqual((await wallet()).mascot,[0]);
    await tap('#roomBack');await page.press('[data-section=fans]','Enter');await tap('#fanStand');
    const scarf=await cards.last().locator('img').getAttribute('src');
    assert.equal(await page.getAttribute('#fanStand img','src'),scarf);
    await cards.last().tap();await buyAndWear('Клубные шарфы');
    assert.equal(await page.getAttribute('#roomPlayer image','href'),scarf);
    assert.equal(await page.getAttribute('#clubTerrace image','href'),scarf);
    await tap('#roomBack');assert.equal(await page.getAttribute('#homeView [data-terrace="0"]','href'),scarf);
    await shot('stands');
    const all=await wallet();
    assert.deepEqual(all.owned,['visors:0','sticks:9','pucks:0','practice:0','mascot:0','terrace:0']);
    assert.deepEqual(all.terrace,[0]);assert.equal(all.spentStars,4625);
    await page.reload();assert.deepEqual(await wallet(),all);
    await tap('#shop form button');
    await reorder();
    await page.evaluate(()=>{
      // Ensure the four-player training scene contains the recipient, no matter the random draw.
      const generate=Attack.generate;
      Attack.generate=()=>generate(4);
      try{start(0,false,true)}finally{Attack.generate=generate}
    });
    assert.equal(await page.getAttribute('#figures .club-skater[data-player="1"] [data-tint]','fill'),'#00bfff');
    assert.equal(await page.getAttribute('#puckSkin','href'),'#rinkPuck0');
    assert.equal(await page.getAttribute('#clubTerrace image','href'),scarf);
    await shot('ice');
    console.log(engine.name(),'stock artwork, jersey, bear prerequisite, scarf in locker, stands and training; 4625 stars');
    await checkGallery(page,shot);
    assert.deepEqual(errors,[]);
    console.log(engine.name(),'gallery: 78 prices at 69850 stars, 20 previews without prices');
  }finally{await browser.close()}
}
(async()=>{for(const engine of [webkit,chromium])await check(engine)})();
