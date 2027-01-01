// node tests/browser/stadium.cjs [screenshots] [index URL]; fresh isolated club per viewport.
const {chromium,webkit}=require('playwright');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const url=process.argv[3]||pathToFileURL(require.resolve('../../index.html')).href;
async function check(browser,width,height){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:width===768?'reduce':'no-preference'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(9000);
  const shot=async name=>{
    if(!process.argv[2])return;
    await page.waitForTimeout(name==='locker'?1300:500);
    await page.screenshot({path:`${process.argv[2]}/${browser.browserType().name()}-${width}-${name}.png`});
  };
  const tap=s=>page.tap(s),saved=()=>page.evaluate(()=>localStorage.getItem(saveKey));
  const stage=()=>page.getAttribute('#cupScore','data-stadium');
  const card=i=>`#collection [data-model="${i}"]`;
  const enter=async()=>{await tap('.place[data-id="0"]');await page.press('#homeView [data-section=arena]','Enter')};
  await page.goto(url+'#shop');await enter();await tap(card(3));assert.ok(await page.isDisabled('#buy'));
  await page.evaluate(()=>{
    const state=JSON.parse(localStorage.getItem(saveKey));state.stars=5650;
    localStorage.setItem(saveKey,JSON.stringify(state));
  });
  await page.reload();await enter();const before=await saved();
  assert.ok(await page.locator('#homeView [data-section=arena]').evaluate(el=>
    el===document.activeElement&&getComputedStyle(el.querySelector('span')).outlineStyle==='solid'&&el.getBoundingClientRect().height>=44));
  for(const i of [0,1,2,3]){
    await tap(card(i));assert.equal(await page.getAttribute('#homeView [data-stadium]','data-stadium'),String(i));
    assert.equal((await page.innerText('#buy')).trim(),'Купить · '+[1500,2500,3500,5000][i]);
    assert.equal(await saved(),before);assert.equal(await stage(),null);
    assert.ok(await page.evaluate(()=>profile.scrollWidth<=profile.clientWidth+1));
    await shot('shop'+i);
  }
  await tap('#homeZoom');await page.locator('#arenaDetail img').evaluate(im=>im.decode());
  await shot('zoom');await page.keyboard.press('Escape');
  await tap('#buy');assert.equal(await page.evaluate(()=>starBalance()),650);
  const bought=await saved();assert.equal(await stage(),null);
  await tap('.delivered');await shot('locker');assert.equal(await saved(),bought);
  await tap('#roomStatus button:last-child');assert.equal(await saved(),bought);
  await tap('#roomSamples [data-model="3"]');await page.press('#wear','Enter');assert.equal(await stage(),'3');
  await tap('#roomBack');await tap(card(1));await tap('#homeReset');
  assert.equal(await page.getAttribute('#homeView [data-stadium]','data-stadium'),'3');
  await page.reload();await enter();await tap(card(3));assert.ok(!await page.isVisible('#buy'));
  await tap('#checkout button');
  for(const target of [null,'3']){
    await tap('#roomSamples [data-model="3"]');await tap('#wear');assert.equal(await stage(),target);
    assert.equal(await page.evaluate(()=>starBalance()),650);
  }
  await page.evaluate(()=>start(0,false,true));await tap('#shop form button');await require('../helpers/friendly-entry.cjs')(page);
  assert.equal(await page.innerText('#cupScore'),'0:0');assert.equal(await page.getAttribute('#cupScore','aria-live'),'polite');
  for(let i=0;i<3;i++){
    await page.waitForFunction(i=>cup&&current===i&&!busy,i);
    await page.keyboard.type(await page.evaluate(()=>queue[current][1]));
  }
  await page.waitForFunction(()=>$('cupScore').textContent==='1:0');assert.equal(await stage(),'3');
  await shot('match');
  // A display stress case only, never write this score to a club.
  assert.ok(await page.evaluate(()=>{
    const el=$('cupScore');el.textContent='12:10';el.parentNode.lastChild.textContent=' Полярные волки';
    return getComputedStyle(el).backgroundImage.includes('svg')&&el.scrollWidth<=el.clientWidth+1&&
      el.parentElement.getBoundingClientRect().right<=innerWidth;
  }));await shot('long');
  await page.evaluate(()=>{
    const state=JSON.parse(localStorage.getItem(saveKey));
    const terrace=[0,1,2,3,4,5],rink=[0,1,2,3];
    const owned=[...state.wallet.owned,...terrace.map(i=>'terrace:'+i),...rink.map(i=>'rink:'+i)];
    state.wallet={...state.wallet,terrace,rink,owned};localStorage.setItem(saveKey,JSON.stringify(state));
  });
  await page.reload();await enter();assert.equal(await page.locator('#homeView [data-terrace="5"]').count(),2);
  assert.equal(await page.getAttribute('#homeView [data-rink]','data-rink'),'0 1 2 3');
  await shot('decor');
  // Exercise every purchased plate, including an ID of zero, on the same club.
  await page.evaluate(()=>{
    const state=JSON.parse(localStorage.getItem(saveKey));
    state.wallet.owned.push('arena:0','arena:1','arena:2');
    localStorage.setItem(saveKey,JSON.stringify(state));
  });
  await page.reload();await enter();await tap('#arenaLocker');
  for(const i of [0,1,2,3]){
    await tap(`#roomSamples [data-model="${i}"]`);await tap('#wear');
    assert.equal(await stage(),String(i));
    assert.equal(await page.locator('#roomSamples [aria-pressed=true]').count(),1);
    assert.equal(await page.evaluate(()=>starBalance()),650);
  }
  assert.deepEqual(errors,[]);console.log(browser.browserType().name(),width,'OK');await page.close();
}
(async()=>{for(const engine of [webkit,chromium]){
  const b=await engine.launch();try{await Promise.all([[390,844],[768,1024],[1024,768]].map(size=>check(b,...size)))}finally{await b.close()}
}})();
