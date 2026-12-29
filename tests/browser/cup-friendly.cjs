// Regression for the public arena: the new period player must still handle #21 alone.
const {chromium,webkit}=require('playwright');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const url=pathToFileURL(require.resolve('../../index.html')).href+'?play';
async function check(browser,width,height){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(5000);
  await page.goto(url);
  const club=()=>page.evaluate(()=>localStorage.getItem('iceWords.club.v1'));
  const match=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('iceWords.cup.friendly.v1')));
  const original=await club();
  await page.tap('#cupEnter');
  for(const [faults,expected] of [[[],'1:0'],[[3],'1:1'],[[0,1,3,4],'0:2']]){
    const cards=await page.evaluate(()=>queue);
    assert.equal(cards.length,5);
    for(const [i,[,word]] of cards.entries()){
      await page.waitForFunction(i=>current===i&&!busy,i);
      if(i>=3){
        assert.equal(await page.locator('#ice[data-defense] .iw-net').count(),2);
        assert.equal(await page.locator('#homeGoal .iw-light[opacity="1"]').count(),0);
      }
      if(faults.includes(i)){await page.tap('#help');await page.tap('#help')}
      if(i===1){
        const checkpoint=await match();
        await page.reload();await page.tap('#cupEnter');
        assert.deepEqual(await match(),checkpoint);
        assert.deepEqual(await page.evaluate(()=>queue),cards);
      }
      await page.keyboard.type(word);
    }
    await page.waitForSelector('#cupReplay:visible');
    assert.equal(await page.innerText('#cupScore'),expected);
    assert.deepEqual((await match()).faults,faults);
    assert.equal(await club(),original);
    if(expected!=='0:2')await page.tap('#cupReplay');
    else{
      await page.reload();await page.tap('#cupEnter');
      assert.equal(await page.innerText('#cupScore'),expected);
      assert.equal(await page.locator('#figures .iw-mitt').count(),2);
      assert.equal(await page.locator('#homeGoal .iw-light[opacity="1"]').count(),2);
    }
  }
  await page.tap('#cupExit');
  assert.equal(await page.locator('#cupBar').isVisible(),false);
  const prior=JSON.parse(original);
  assert.deepEqual(await page.evaluate(()=>queue),prior.matches[prior.mode+':'+prior.topic].queue);
  assert.equal(await page.evaluate(()=>Object.keys(localStorage).some(k=>k.startsWith('iceWords.course.'))),false);
  assert.deepEqual(errors,[]);console.log(browser.browserType().name(),width,height,'friendly 1:0, 1:1, 0:2, restore, exit OK');
  await page.close();
}
(async()=>{for(const engine of [chromium,webkit]){
  const browser=await engine.launch();
  try{await Promise.all([check(browser,1024,768),check(browser,768,1024),check(browser,375,667)])}
  finally{await browser.close()}
}})();
