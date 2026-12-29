// Run with Playwright: node tests/browser/home-arena.cjs
const {chromium,webkit}=require('playwright');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
async function visit(browser,width,height){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:width===768?'reduce':'no-preference'});
  page.setDefaultTimeout(4500);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(pathToFileURL(require.resolve('../../index.html')).href+'#shop');
  const saved=()=>page.evaluate(()=>localStorage.getItem(saveKey));
  const state=await saved();
  await page.tap('[data-id="0"]');
  const scene=page.locator('.arenaDrawing');
  const before=await scene.innerHTML();
  assert.equal(await page.locator('[data-section=badges]').count(),0);
  const cards=page.locator('#collection .displaySlot');
  assert.equal(await page.getAttribute('#collection','data-kind'),'rink');
  for(const [id,n] of Object.entries({rink:4,fans:4,arena:4})){
    const zone=page.locator(`#homeView [data-section=${id}]`);
    const rect=await zone.boundingBox();assert.ok(rect.width>=44&&rect.height>=44);
    await zone.press('Enter');
    assert.equal(await zone.getAttribute('aria-pressed'),'true');
    assert.equal(await cards.count(),n);
    assert.ok(!await page.isVisible('#checkout'));
    assert.ok(await page.evaluate(()=>profile.scrollWidth<=profile.clientWidth+1));
    for(let i=0;i<n;i++){
      const prev=await scene.innerHTML();
      await cards.nth(i).tap();
      assert.notEqual(await scene.innerHTML(),prev);
      assert.equal(await scene.locator('[data-club="loko"]').count(),2);
      assert.equal(await page.locator('#collection [aria-pressed=true]').count(),id==='rink'?i+1:1);
      assert.equal(await saved(),state);
    }
    if(width===768)assert.equal(await scene.evaluate(el=>el.getAnimations().length),0);
  }
  await page.tap('[data-section=rink]');assert.equal(await page.locator('#collection [aria-pressed=true]').count(),4);
  await page.tap('#homeReset');assert.equal(await scene.innerHTML(),before);
  await cards.first().tap();await cards.first().tap();assert.equal(await scene.innerHTML(),before);
  await cards.last().tap();await page.tap('#shopBack');await page.tap('[data-id="4"]');
  assert.equal(await page.getAttribute('#collection','data-kind'),'fans');assert.equal(await scene.innerHTML(),before);
  await page.tap('#shopBack');assert.ok(await page.isVisible('#plaza'));
  assert.equal(await saved(),state);assert.deepEqual(errors,[]);
  console.log(browser.browserType().name(),width,'OK');await page.close();
}
(async()=>{for(const engine of [webkit,chromium]){
  const b=await engine.launch();try{await Promise.all([[390,844],[768,1024],[1024,768]].map(([w,h])=>visit(b,w,h)))}finally{await b.close()}
}})();
