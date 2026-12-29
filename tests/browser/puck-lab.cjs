// NODE_PATH=... node tests/browser/puck-lab.cjs [--all]
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
(async()=>{
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({hasTouch:true,viewport:{width:768,height:1024}});
    const errors=[];
    page.on('pageerror',error=>{errors.push(error.message);console.error(error)});
    const root=path.resolve(__dirname,'../..');
    await page.route('**/*',route=>{
      const url=new URL(route.request().url());
      const file=path.join(root,url.pathname);
      return url.hostname==='ice.test' && file.startsWith(root+path.sep) && fs.existsSync(file) ? route.fulfill({path:file}) : route.abort();
    });
    await page.goto('http://ice.test/puck-lab.html');
    const seek=async index=>page.locator('#seek').evaluate((slider,i)=>{
      slider.value=i;
      slider.dispatchEvent(new Event('input'));
    },index);
    const scenes=['shot','pass','save','bullit',...(process.argv.includes('--all')?'012345678':'7')];
    for(const scene of scenes){
      if(scene!=='shot') await page.selectOption('#scene',scene);
      await page.waitForFunction(()=>!document.getElementById('seek').disabled,null,{timeout:22000});
      const count=+await page.getAttribute('#seek','max');
      assert.ok(count>10 && count<900);
      assert.equal(await page.textContent('#state'),'Повтор');
      const middle=Math.round(count*.38);
      await seek(middle);
      const pose=()=>page.evaluate(()=>{
        const ice=document.querySelector('#ice');
        const p=ice.getScreenCTM().inverse().multiply(ice.querySelector('#dribble').getScreenCTM());
        const ring=document.querySelector('#ring');
        return [p.e,p.f,+ring.getAttribute('cx'),+ring.getAttribute('cy')];
      });
      const before=await pose();
      await seek(count);
      await seek(0);
      await seek(middle);
      assert.deepEqual(await pose(),before);
      const points=new Set((await page.getAttribute('#trail','points')).split(' '));
      console.log(scene,count,points.size,before,await page.textContent('#phase'));
      assert.ok(points.size>1);
      assert.ok(Math.hypot(before[0]-before[2],before[1]-before[3])<.1,'mirror follows actual SVG');
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      if(scene!=='shot')continue;
      await page.click('#next');
      assert.equal(+await page.inputValue('#seek'),middle+1);
      await page.click('#prev');
      assert.equal(+await page.inputValue('#seek'),middle);
      await page.selectOption('#pucks','4');
      await page.selectOption('#sticks','2');
      assert.equal(await page.getAttribute('#puckSkin','href'),'#rinkPuck4');
      assert.ok(await page.locator('#ice .club-skater .iw-custom path').count());
      for(const r of ['1','0.5','0.25','0.1'])await page.click(`[data-rate="${r}"]`);
      await page.click('#play');
      await page.waitForFunction(i=>+document.querySelector('#seek').value>i,middle);
      await page.click('#play');
      await page.click('#pathToggle');
      assert.equal(await page.isVisible('#trace'),false);
      await page.click('#pathToggle');
      await page.setViewportSize({width:1024,height:768});
    }
    assert.deepEqual(errors,[]);
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
