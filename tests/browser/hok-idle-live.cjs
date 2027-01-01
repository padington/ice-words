// Real wall-clock CSS and RAF. Optional --shots: compare the same hold with and without the layer.
'use strict';
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {chromium,webkit}=require('playwright');
const {answer,miss}=require('../helpers/hok-input.cjs');
const site=new URL(process.argv.slice(2).find(s=>s!=='--shots')||pathToFileURL(require.resolve('../../index.html')));
const shots=process.argv.includes('--shots');
function sample(owner){
  const rows=[];
  return new Promise(resolve=>{
    function frame(now){
      const matrix=g=>{const m=g.getScreenCTM();return [m.a,m.b,m.c,m.d,m.e,m.f]};
      let gap;
      const fixed=matrix($('dribble')),moving={};
      for(const g of $('figures').querySelectorAll('.iw-skater')){
        const joint=k=>g.querySelector('.iw-'+k);
        for(const node of [g,joint('foot'),joint('lead'),joint('blade')])fixed.push(...matrix(node));
        if(+joint('number').textContent===owner){
          const tip=new DOMPoint(36,3).matrixTransform(joint('blade').getScreenCTM());
          gap=Math.hypot(tip.x-fixed[4],tip.y-fixed[5]);
        }
        moving[joint('number').textContent]=['head','core','glove'].map(k=>matrix(joint(k)));
      }
      rows.push({now,fixed,moving,gap});
      if(now-rows[0].now<2200)requestAnimationFrame(frame);else resolve(rows);
    }
    requestAnimationFrame(frame);
  });
}
// No SVG probes or screenshots during timing. Compare the same defensive hold.
async function measure(page){
  const cdp=await page.context().newCDPSession(page);
  await cdp.send('Performance.enable');
  const cpu=async()=>(await cdp.send('Performance.getMetrics')).metrics.find(m=>m.name==='TaskDuration').value;
  for(const enabled of [false,true]){
    await page.evaluate(on=>document.querySelector('link[href*="hockey/match/hok-idle.css"]').disabled=!on,enabled);
    await page.waitForTimeout(200);
    const before=await cpu();
    const frames=await page.evaluate(()=>new Promise(resolve=>{
      const times=[];
      function tick(t){
        times.push(t);
        if(t-times[0]<3000)requestAnimationFrame(tick);
        else resolve(times.slice(1).map((v,i)=>v-times[i]).sort((a,b)=>a-b));
      }
      requestAnimationFrame(tick);
    }));
    const ms=1000*(await cpu()-before)/frames.length;
    console.log({enabled,frames:frames.length,p95:frames[Math.floor(frames.length*.95)],taskMsPerFrame:ms});
  }
  await cdp.detach();
}
async function run(browser,portrait){
  const name=browser.browserType().name(),errors=[];
  const page=await browser.newPage({hasTouch:true,viewport:portrait?{width:768,height:1024}:{width:1024,height:768}});
  page.on('pageerror',e=>errors.push(e.message));
  const read=()=>page.evaluate(()=>JSON.parse(localStorage['iceWords.hok.pilot.v1']));
  const layer=page.locator('[data-stance]');
  const ready=()=>page.waitForSelector('[data-stance="scan"]');
  async function hold(reduced=false){
    await ready();
    const before=await read(),rows=await page.evaluate(sample,before.state.ice.puck.owner);
    assert.ok(rows.every(r=>r.gap<.01),'blade gap '+rows[0].gap);
    assert.deepEqual(await read(),before);
    const first=rows[0];
    const delta=(a,b)=>Math.max(...a.map((x,i)=>Math.abs(x-b[i])));
    const drift=Math.max(...rows.map(r=>delta(r.fixed,first.fixed)));
    assert.ok(drift<.001,'skates / stick / puck drift '+drift);
    const active=[];
    for(const [id,joints] of Object.entries(first.moving)){
      const peaks=joints.map((j,k)=>rows.map(r=>delta(r.moving[id][k],j)));
      if(Math.max(...peaks[0])<.01)continue;
      assert.ok(peaks.every(a=>Math.max(...a)>.01),'incomplete stance '+id);
      active.push([+id,Math.round(rows[peaks[0].indexOf(Math.max(...peaks[0]))].now-first.now)]);
    }
    console.log(name,browser.version(),portrait?'portrait':'landscape',before.state.ice.possession,{reduced,active,drift});
    assert.equal(active.length,reduced?0:2);
    if(!reduced){
      assert.ok(active.some(([id])=>id===before.state.ice.puck.owner));
      assert.ok(Math.abs(active[0][1]-active[1][1])>100);
    }
  }
  try{
    site.search='?play&debug&hok';await page.goto(site.href);
    await page.selectOption('#hokTheme',{label:'Экипировка'});
    await page.evaluate(()=>{
      const old=crypto.getRandomValues;
      try{crypto.getRandomValues=a=>{a[0]=1;return a};$('hokGo').click()}finally{crypto.getRandomValues=old}
    });
    await answer(page);await hold();
    await page.keyboard.press('p');assert.equal(await layer.count(),0);
    await miss(page);await hold();
    assert.equal((await read()).draft.typed,'p');
    await page.waitForFunction(()=>JSON.parse(localStorage['iceWords.hok.pilot.v1']).state.stolen);
    assert.equal(await layer.count(),0);
    await hold();
    if(name==='chromium'&&!portrait)await measure(page);
    if(shots){
      for(const t of [0,500,1150]){
        await page.evaluate(t=>{for(const a of document.getAnimations())if(a.animationName?.startsWith('hok-')){a.pause();a.currentTime=t}},t);
        await page.locator('#ice').screenshot({path:`/tmp/idle205-${name}-${portrait?'portrait':'landscape'}-${t}.png`});
      }
    }
    await page.tap('#cupExit');await page.waitForTimeout(560);assert.equal(await layer.count(),0);
    await page.tap('#hokGo');await ready();await page.emulateMedia({reducedMotion:'reduce'});await hold(true);
    await page.emulateMedia({reducedMotion:'no-preference'});await page.waitForTimeout(800);
    await answer(page);assert.equal(await layer.count(),0);assert.equal((await read()).state.done,2);
    await ready();await page.tap('#cupExit');await page.click('#hokBoard a');await page.waitForTimeout(600);
    assert.equal(await layer.count(),0);
    site.search='?play&debug&watch&match=1&move=2';await page.goto(site.href);await page.waitForSelector('#wtReplay');
    await page.waitForTimeout(1000);assert.equal(await layer.count(),0);assert.deepEqual(errors,[]);
  }finally{await page.close()}
}
(async()=>{
  for(const engine of [chromium,webkit]){
    const browser=await engine.launch();
    try{await run(browser,false);await run(browser,true)}finally{await browser.close()}
  }
})();
