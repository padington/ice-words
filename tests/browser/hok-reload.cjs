// Reload behind the net. Keep the second writer real, never substitute localStorage.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {answer}=require('../helpers/hok-input.cjs');
const url=(process.argv[2]||require('node:url').pathToFileURL(require.resolve('../../index.html')).href)+'?play&debug&hok';
(async()=>{
  const browser=await chromium.launch();
  try{
    const context=await browser.newContext({hasTouch:true,viewport:{width:1024,height:768}});
    const page=await context.newPage(),key='iceWords.hok.pilot.v1';
    const ready=n=>page.waitForFunction(i=>cup?.beforeKey&&!busy&&current===i,n);
    const read=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
    await page.goto(url);
    await page.evaluate(()=>{const old=crypto.getRandomValues;try{crypto.getRandomValues=a=>{a[0]=2;return a};$('hokGo').click()}finally{crypto.getRandomValues=old}});
    for(let i=0;i<4;i++){
      await ready(i);await answer(page);
    }
    await ready(4);const before=await read();
    assert.ok(before.state.ice.rim);
    for(let i=0;i<8;i++){
      await page.reload();
      await page.waitForFunction(()=>document.querySelector('#hokBoard[open]')||cup?.beforeKey&&!busy);
      assert.equal(await page.isVisible('#hokBoard[open]'),false,await page.innerText('#hokInfo'));
      await ready(4);assert.deepEqual((await read()).state,before.state);
    }
    // A delayed notification cannot invalidate an unchanged current snapshot.
    await page.evaluate(key=>window.dispatchEvent(new StorageEvent('storage',{key,newValue:'older'})),key);
    assert.equal(await page.isVisible('#hokBoard[open]'),false,'stale event');
    const other=await context.newPage();await other.goto(url.split('?')[0]+'?play');
    await other.evaluate(key=>localStorage.removeItem(key),key);
    await page.waitForSelector('#hokBoard[open]');assert.match(await page.innerText('#hokInfo'),/другой вкладке/);
    assert.equal(await read(),null);console.log('8 reloads, stale event ignored, external deletion blocked');
  }finally{await browser.close()}
})();
