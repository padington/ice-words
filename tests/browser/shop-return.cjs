// Run with Playwright: node tests/browser/shop-return.cjs
const {chromium,webkit}=require('playwright');
const {pathToFileURL}=require('node:url');
const {test}=require('node:test');
const assert=require('node:assert/strict');
const url=pathToFileURL(require.resolve('../../index.html')).href;

async function visit(browser,viewport,reducedMotion,entry,owned,scenario){
  const page=await browser.newPage({viewport,hasTouch:true,reducedMotion});
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  page.setDefaultTimeout(4500);
  const tap=selector=>page.locator(selector).first().tap();
  const press=selector=>page.locator(selector).press('Enter');
  const saved=()=>page.evaluate(()=>localStorage.getItem(saveKey));
  async function focused(selector){
    assert.ok(await page.locator(selector).evaluate(el=>el===el.getRootNode().activeElement),'focus: '+selector);
  }
  async function room(kind){
    assert.ok(await page.isVisible(`#roomBench [data-bay=${kind}][aria-pressed=true]`));
    await focused('#shopTitle');
  }
  async function shelf(kind){
    const state=await page.evaluate(()=>({
      kind:document.querySelector('#collection').dataset.kind,
      selected:[...document.querySelectorAll('#shopGrid [aria-pressed=true],#homeView [aria-pressed=true]')]
        .filter(el=>el.getClientRects().length).map(el=>el.dataset.section)
    }));
    assert.deepEqual({...state,errors},{kind,selected:[kind==='terrace'?'fans':kind],errors:[]});
    assert.ok(await page.isVisible('#collection .displaySlot:first-child'));
    await focused('#shopTitle');
  }
  try{
    // Seed a temporary save outside the shop. #locker must work in a fresh document.
    await page.goto(url+'?play');
    await page.evaluate(kinds=>{
      const state=JSON.parse(localStorage.getItem(saveKey));state.stars=50000;
      for(const kind of kinds)state.wallet=Equipment.purchase(state.wallet,state.stars-(state.wallet.spentStars||0),kind,0);
      localStorage.setItem(saveKey,JSON.stringify(state));
    },owned);
    await page.goto(url+'#'+entry);
    const before=await saved();
    await scenario({page,tap,press,focused,room,shelf,errors});
    assert.equal(await saved(),before);
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
}

async function otherFloor({page,tap,press,focused,room,shelf}){
  const door='.place[data-id="3"]';
  await tap(door);
  await page.waitForSelector('#plaza',{state:'hidden'});
  const title=await page.innerText('#shopTitle');
  for(const kind of ['skates','gloves']){
    await tap(`#shopGrid [data-section=${kind}]`);
    await tap('.displaySlot[data-model="0"]');await tap('#checkout button');await room(kind);
    await tap('[data-bay=visors]');await tap('#roomShop');await shelf('visors');
    if(kind==='skates')await press('#shopBack');
    else {await tap('.displaySlot[data-model="0"]');await tap('#checkout button')}
    await room('visors');await tap('#roomBack');
    assert.equal(await page.innerText('#shopTitle'),title);await shelf(kind);
  }
  await tap('#shopBack');await focused(door);
}

async function equipment({tap,press,room,focused}){
  await tap('[data-bay=pucks]');await tap('#roomShop');await tap('#shopGrid [data-kind=sticks]');
  await press('#plazaBack');await room('pucks');
  await tap('#roomShop');await tap('#shopGrid [data-kind=sticks]');
  await tap('.slot[aria-label^="Красная молния ·"]');await press('#checkout button');await room('sticks');
  await press('#roomBack');await focused('#clubLocker');
}

function directLocker(kind){
  return async({page,tap,press,focused,room,shelf})=>{
    await tap(`[data-bay=${kind}]`);await press('#roomShop');await shelf(kind);
    assert.ok(!await page.isVisible('#plaza'));
    assert.equal(await page.locator('#homeView [data-club=loko]').count(),2);
    assert.equal(await page.innerText('#shopBack'),'← В раздевалку');
    if(kind==='mascot')await tap('#shopBack');
    else {await tap('.displaySlot[data-model="0"]');await press('#checkout button')}
    await room(kind);await tap('#roomBack');await focused('#clubLocker');
  };
}

async function nestedArena({page,tap,press,room,shelf,focused,errors}){
  const door='.place[data-id="4"]';
  await tap(door);await tap('#arenaLocker');await tap('[data-bay=mascot]');
  await tap('#roomShop');await shelf('mascot');
  await press('#arenaLocker');await focused('#shopTitle');
  const bay=await page.getAttribute('#roomBench [aria-pressed=true]','data-bay');
  await tap('#roomBack');await shelf('mascot');
  const route=await page.innerText('#shopBack');await tap('#shopBack');
  assert.deepEqual({route,bay,errors},{route:'← В раздевалку',bay:'mascot',errors:[]});
  await room('mascot');await press('#roomBack');await shelf('fans');
  assert.equal(await page.innerText('#shopBack'),'← На площадь');
  await press('#shopBack');await focused(door);
}

for(const engine of [webkit,chromium])test(engine.name(),async t=>{
  const browser=await engine.launch();
  try{
    for(const [width,height,motion] of [[1024,768,'no-preference'],[768,1024,'reduce'],[390,844,'no-preference']]){
      const run=(name,...args)=>t.test(`${width} ${motion}: ${name}`,()=>visit(browser,{width,height},motion,...args));
      await run('skates and gloves via visors','shop',['skates','gloves','visors'],otherFloor);
      await run('back vs owned stick','locker',['sticks','pucks'],equipment);
      for(const kind of ['mascot','terrace','rink','arena'])await run('direct locker: '+kind,'locker',[kind],directLocker(kind));
      await run('arena locker inside another visit','shop',['skates','mascot'],nestedArena);
    }
  }finally{await browser.close()}
});
