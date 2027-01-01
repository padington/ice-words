// Run with Playwright installed: node tests/browser/attack-scenes.cjs
const {webkit}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
(async()=>{
  const browser=await webkit.launch();
  const base=pathToFileURL(require.resolve('../../index.html')).href;
  const errors=[];
  try {
    const page=await browser.newPage({hasTouch:true,viewport:{width:768,height:1024}});
    page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
    page.setDefaultTimeout(12000);
    await page.goto(new URL('animations.html#attacks',base).href);
    assert.equal(await page.locator('#attackLinks a').count(),9);
    await page.locator('#attackLinks a').nth(7).click();
    await page.waitForSelector('#sceneReplay');
    assert.equal(await page.textContent('#title'),'Объезд ворот');
    await page.waitForFunction(()=>$('banner').textContent==='ГОЛ!');
    await page.click('#sceneReplay');
    assert.equal(await page.evaluate(()=>localStorage.getItem(saveKey)),null);
    await page.goto(base+'?play');
    const key='test.lesson.attack';
    const club=()=>page.evaluate(()=>localStorage.getItem(saveKey));
    const before=await club();
    for(const k of [7,8,4,6,3]){
      await page.evaluate(({key,k})=>{
        visuals.setRate(3);
        for(let seed=0;seed<2000;seed++){
          const ticket={force:-1,version:2,seed,last:-1,finisher:0,previous:0};
          if(Attack.generate(-1,ticket).k!==k)continue;
          localStorage.setItem(key,JSON.stringify({ticket,ids:[1,2,3,4,5],done:0,faults:[]}));return;
        }
        throw Error('no seed for '+k);
      },{key,k});
      await page.evaluate(require('../helpers/scenario-period.cjs'),key);
      assert.equal(await page.evaluate(()=>attack.k),k);
      for(let i=0;i<5;i++){
        await page.evaluate(miss=>{
          if(miss)$('help').click();
          for(const c of queue[current][1])type(c);
        },k===8&&(i===0||i===1||i===4));
        await page.waitForFunction(i=>current===i+1,i);
        if(i===1&&k===7){
          await page.reload();await page.evaluate(require('../helpers/scenario-period.cjs'),key);
          assert.deepEqual(await page.evaluate(()=>[attack.k,current,step,actors['blue-0'].dataset.facing]),[7,2,2,'left']);
          assert.equal(await page.locator('#disk ~ use[href="#iw-turn-hook"]').count(),1);
        }
        if(i===0&&k===7){
          await page.reload();await page.evaluate(require('../helpers/scenario-period.cjs'),key);
          assert.deepEqual(await page.evaluate(()=>[attack.k,current,step]),[7,1,1]);
        }
      }
      const score=await page.textContent('#cupScore');
      assert.equal(score,k===8?'0:1':'1:0');
      assert.equal(await page.getAttribute('#ice','viewBox'),'-100 0 1000 280');
      await page.click('#cupExit');assert.equal(await club(),before);
      console.log({k,score});
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
})();
