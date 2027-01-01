// Run with Playwright: node tests/browser/mascot.cjs
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
async function check(browser,width,height){
  const page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,reducedMotion:width===768?'reduce':'no-preference'});
  page.setDefaultTimeout(4500);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const tap=s=>page.locator(s).first().tap();
  await page.goto(pathToFileURL(require.resolve('../../index.html')).href+'#shop');
  await page.evaluate(()=>{club.stars=1000});
  await tap('[data-id="4"]');await page.press('[data-section=mascot]','Enter');
  const card=id=>page.locator(`#collection .displaySlot[data-model="${id}"]`);
  await card(2).tap();assert.ok(!await page.isVisible('#buy'));
  assert.equal(await page.innerText('#checkout strong'),'Шарф');
  await tap('#checkout button');
  assert.equal(await page.innerText('#checkout strong'),'Медведь');
  for(let i=0;i<6;i++){
    if(i)await card(i).tap();
    await tap('#buy');
    assert.equal(await page.evaluate(()=>club.wallet.owned.at(-1)),'mascot:'+i);
    assert.ok(await page.isVisible('#roomPlayer image'));
    const saved=()=>page.evaluate(()=>localStorage.getItem(saveKey));
    const old=await saved();
    await tap('.delivered');await tap('#roomStatus button:last-child');assert.equal(await saved(),old);
    await tap(`#roomSamples [data-model="${i}"]`);await tap('#wear');
    if(i<5)await tap('#roomBack');
  }
  assert.equal(await page.evaluate(()=>starBalance()),0);
  assert.deepEqual(await page.evaluate(()=>club.wallet.mascot),[0,1,3,4,5]);
  await tap('#roomBack');
  assert.ok(await page.evaluate(()=>decodeURIComponent(document.querySelector('#homeView [data-section=mascot] img').src.split(',')[1])===Collection.mascot([0,1,3,4,5])));
  await page.reload();
  await page.evaluate(()=>start(0,false,true));
  const checkBear=()=>page.evaluate(()=>decodeURIComponent($('clubMascot').getAttribute('href').split(',')[1])===Collection.mascot([0,1,3,4,5]));
  assert.ok(await checkBear());
  await tap('#shop form button');await require('../helpers/friendly-entry.cjs')(page);assert.ok(await checkBear());
  assert.deepEqual(errors,[]);console.log(browser.browserType().name(),width,'OK');await page.close();
}
(async()=>{for(const engine of [chromium,webkit]){
  const browser=await engine.launch();
  try{await Promise.all([[390,844],[768,1024],[1024,768]].map(size=>check(browser,...size)))}finally{await browser.close()}
}})();
