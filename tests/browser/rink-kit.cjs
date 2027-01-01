// Run with Playwright: node tests/browser/rink-kit.cjs [screenshot directory]
const {chromium,webkit}=require('playwright');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
async function check(browser,width,height){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:width===768?'reduce':'no-preference'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(5000);
  async function shot(name){
    if(!process.argv[2])return;
    await page.waitForTimeout(1300);
    await page.screenshot({path:`${process.argv[2]}/${browser.browserType().name()}-${width}-${name}.png`});
  }
  const tap=s=>page.tap(s),enter=()=>tap('.place[data-id="0"]');
  const saved=()=>page.evaluate(()=>localStorage.getItem(saveKey));
  const model=i=>`#collection [data-model="${i}"]`;
  await page.goto(pathToFileURL(require.resolve('../../index.html')).href+'#shop');
  await enter();await tap(model(0));assert.ok(await page.isDisabled('#buy'));
  await page.evaluate(()=>{
    const state=JSON.parse(localStorage.getItem(saveKey));state.stars=4400;
    localStorage.setItem(saveKey,JSON.stringify(state));
  });
  await page.reload();await enter();
  const current=()=>page.getAttribute('#ice','data-rink');
  let installed='';
  for(const i of [0,1,2,3]){
    const before=await saved();await tap(model(i));
    assert.equal(await saved(),before);assert.equal(await current(),installed);
    if(i===3){
      assert.ok(!decodeURIComponent(await page.getAttribute(model(i)+' img','src')).includes('ЛОКО'));
      await shot('shop');
    }
    await tap('#buy');assert.equal(await current(),installed);
    const bought=await saved();await tap('.delivered');
    assert.equal(await saved(),bought);assert.equal(await current(),installed);
    if(i===3){
      assert.equal(await page.innerText('#roomKit'),'Лёд · В эскизе: 4');
      const goal=page.locator('#roomSamples [data-model="1"]');
      assert.equal(await goal.innerText(),'Ворота');
      assert.equal(await goal.getAttribute('aria-label'),'Профессиональные ворота');
      await shot('locker');
    }
    await tap('#roomStatus button:last-child');assert.equal(await saved(),bought);
    await tap(`#roomSamples [data-model="${i}"]`);await page.press('#wear','Enter');
    installed=(installed+' '+i).trim();assert.equal(await current(),installed);
    await tap('#roomBack');await tap('#homeReset');
    assert.equal(await page.getAttribute('#homeView [data-rink]','data-rink'),installed);
  }
  await page.reload();assert.equal(await current(),installed);await enter();
  await tap(model(3));assert.ok(!await page.isVisible('#buy'));await tap('#checkout button');
  for(const expected of ['0 1 2',installed]){
    await tap('#roomSamples [data-model="3"]');await tap('#wear');assert.equal(await current(),expected);
    assert.equal(await page.evaluate(()=>starBalance()),0);
  }
  await page.evaluate(()=>start(0,false,true));await tap('#shop form button');
  await shot('training');assert.equal(await current(),installed);
  await require('../helpers/friendly-entry.cjs')(page);assert.equal(await current(),installed);await shot('match');
  if(process.argv[2]){
    await page.evaluate(()=>{
      const terrace=[0,1,2,3,4,5];
      const owned=[...club.wallet.owned,'mascot:0',...terrace.map(id=>'terrace:'+id)];
      Equipment.apply({...club.wallet,owned,terrace,mascot:[0]},$('ice'));
    });
    assert.equal(await page.locator('#clubTerrace image').count(),10);
    await shot('decor');
    await page.evaluate(()=>Equipment.apply(club.wallet,$('ice')));
  }
  const failures=await page.evaluate(()=>{
    const ice=$('ice'),fail=[];
    const paths=()=>Array.from(ice.querySelectorAll('.iw-surface path,.iw-net path,.iw-net + g path,.iw-markings path,#iw-screen path'),p=>p.getAttribute('d')).join('|');
    const css=s=>getComputedStyle(ice.querySelector(s));
    for(const mode of ['single','double']){
      if(mode==='double')visuals.fullRink();else visuals.singleRink();
      if(ice.getAttribute('viewBox')!=='-100 0 1000 280')fail.push(mode+' camera');
      const base=paths();
      const band=ice.querySelector('#dots .iw-club-print rect').getBBox();
      for(const text of ice.querySelectorAll('#dots .iw-club-print text')){
        const box=text.getBBox();
        if(box.x<band.x||box.x+box.width>band.x+band.width)fail.push(mode+' clipped wordmark');
      }
      for(let mask=0;mask<16;mask++){
        const rink=[0,1,2,3].filter(i=>mask&(1<<i));
        Equipment.apply({...club.wallet,rink},ice);
        const flags=[css('.iw-club-print').display!=='none',css('.iw-post').stroke==='rgb(255, 24, 55)',
          css('.iw-inner-ring').display!=='none',css('.iw-surface path:last-child').stroke==='rgb(67, 239, 255)'];
        if(flags.some((v,i)=>v!==rink.includes(i))||paths()!==base||ice.querySelectorAll('.iw-post').length!==2)fail.push([mode,mask,flags]);
      }
    }
    return fail;
  });
  assert.deepEqual(failures,[]);assert.deepEqual(errors,[]);console.log(browser.browserType().name(),width,'OK');await page.close();
}
(async()=>{for(const engine of [webkit,chromium]){
  const b=await engine.launch();try{await Promise.all([[390,844],[768,1024],[1024,768]].map(size=>check(b,...size)))}finally{await b.close()}
}})();
