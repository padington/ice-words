// Run with Playwright: node tests/browser/shop-navigation.cjs
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
async function check(browser,width,height){
  const reducedMotion=width===768?'reduce':'no-preference';
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(4000);
  await page.goto(pathToFileURL(require.resolve('../../index.html')).href+'#shop');
  for(const floor of [3,1,2,4,5,0]){
    await page.tap(`.place[data-id="${floor}"]`);
    if(floor===0||floor===4){
      assert.equal(await page.locator('#homeView button').count(),4);
      await page.tap('#shopBack');assert.ok(await page.isVisible('#plaza'));continue;
    }
    const objects=page.locator('#shopGrid button');
    const n=await objects.count();assert.equal(n,[2,3].includes(floor)?3:2);
    const sizes=await objects.evaluateAll(async buttons=>Promise.all(buttons.map(async b=>{
      const img=b.querySelector('img');await img.decode();
      return [b.clientWidth,b.clientHeight,img.clientHeight,b.scrollWidth-b.clientWidth];
    })));
    for(const [w,h,img,overflow] of sizes){
      assert.ok(w>=44&&h>=44&&img>=50&&overflow<=1,JSON.stringify({width,floor,sizes}));
      assert.ok(Math.abs(w-sizes[0][0])<=1&&h===sizes[0][1]&&img===sizes[0][2]);
    }
    for(let i=n-1;i>=0;i--){
      const object=objects.nth(i);
      if(i===0)await object.press('Enter');else await object.tap();
      assert.equal(await object.getAttribute('aria-pressed'),'true');
      assert.equal(await page.locator('#shopGrid [aria-pressed=true]').count(),1);
      if(floor===1)assert.ok(await page.locator('.slot').first().isVisible());
      else assert.equal(await page.getAttribute('#collection','data-kind'),await object.getAttribute('data-section'));
      if(reducedMotion==='reduce')assert.equal(await page.evaluate(()=>document.getAnimations().some(a=>a.id==='openShelf')),false);
    }
    await page.tap(floor===1?'#plazaBack':'#shopBack');
    assert.ok(await page.isVisible('#plaza'));
  }
  assert.deepEqual(errors,[]);console.log(browser.browserType().name(),width,'OK');await page.close();
}
(async()=>{for(const engine of [webkit,chromium]){
  const browser=await engine.launch();
  try{await Promise.all([[768,1024],[1024,768],[390,844]].map(size=>check(browser,...size)))}finally{await browser.close()}
}})();
