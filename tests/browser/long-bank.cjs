// Real keyboard, visible Puck Engine coordinates, no virtual clock.
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const base=require('node:url').pathToFileURL(require.resolve('../../index.html')).href;
async function check(browser,width){
  const p=await browser.newPage({viewport:{width,height:width===390?844:768}});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(13000);
  try{
    await p.goto(base+'?play&bullit=board');
    const start=()=>p.evaluate(()=>{
      topic=1;start(4,false,true);visuals.setRate(1);
      queue=[['Фраза','one two three four',''],['Гол','goal','']];total=2;ask();
    });
    await start();
    await p.keyboard.type('one two three fou');
    await p.waitForTimeout(330);
    const hold=()=>p.evaluate(()=>{
      const {x,y}=PuckEngine.snapshot();return [typed,Math.round(x),Math.round(y),step];
    });
    const before=await hold();assert.equal(before[0],'one two three fou');
    await p.waitForTimeout(350);assert.deepEqual(await hold(),before);
    await p.reload();assert.deepEqual(await hold(),before);
    await p.evaluate(()=>{
      visuals.setRate(1);
      window.samples=[];
      const t0=performance.now();
      function sample(){
        const {x,y,phase}=PuckEngine.snapshot();
        const t=performance.now()-t0;
        samples.push({x,y,t,phase});
        if(current===0)requestAnimationFrame(sample);
      }
      sample();
    });
    await p.keyboard.press('r');
    await p.waitForFunction(()=>current===1&&!busy);
    const rows=await p.evaluate(()=>samples);
    const free=rows.filter(r=>r.y>149);
    const peak=rows.reduce((a,b)=>b.y>a.y?b:a);
    assert.ok(peak.y>248&&peak.y<=261,JSON.stringify(peak));
    assert.ok(free.at(-1).t-free[0].t>480);
    assert.ok(free.every(r=>r.phase==='carry'));
    assert.ok(rows.at(-1).x-rows[0].x>260);
    assert.ok(rows.every((r,i)=>!i||r.x>=rows[i-1].x-.1));
    await p.keyboard.type('goal');
    await p.waitForFunction(()=>PuckEngine.snapshot().phase==='goal');
    assert.deepEqual(await p.evaluate(()=>[step,scoring.summary().answers]),[2,2]);
    // Interrupt the bank, then repeat with motion disabled. No delayed flare,
    // stale timer or extra wait from the previous round.
    await start();await p.keyboard.type('one two three four');
    await p.waitForFunction(()=>PuckEngine.snapshot().y>190);
    await p.emulateMedia({reducedMotion:'reduce'});await start();
    await p.waitForTimeout(950);
    assert.deepEqual(await p.evaluate(()=>[step,current,typed,solo.bankDuration(1,2)]),[0,0,'',0]);
    await p.keyboard.type('one two three four');
    assert.ok(await p.evaluate(()=>flight<=460&&PuckEngine.snapshot().y<160));
    await p.waitForFunction(()=>current===1&&!busy);await p.keyboard.type('goal');
    await p.waitForFunction(()=>PuckEngine.snapshot().phase==='goal');
    assert.deepEqual(errors,[]);
    console.log(browser.browserType().name(),width,'peak',peak.y,'free sample ms',Math.round(free.at(-1).t-free[0].t));
  }finally{await p.close()}
}
(async()=>{
  for(const engine of [chromium,webkit]){
    const browser=await engine.launch();
    try{await Promise.all([390,1024].map(w=>check(browser,w)))}finally{await browser.close()}
  }
})();
