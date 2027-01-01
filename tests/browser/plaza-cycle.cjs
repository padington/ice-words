// Playwright clock: verify the actual plaza, not a second implementation of its sky.
const assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const url=require('node:url').pathToFileURL(require.resolve('../../index.html')).href;

async function check(browser,width,height){
  const p=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,reducedMotion:'no-preference'});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  const state=()=>p.evaluate(()=>{
    const root=document.querySelector('#plaza').shadowRoot;
    const orb=id=>{
      const node=root.getElementById(id),{e,f}=node.transform.baseVal.getItem(0).matrix;
      return [e,f,+node.style.opacity];
    };
    return {sun:orb('sun'),moon:orb('moon'),stars:+root.getElementById('stars').style.opacity,
      stops:[...root.querySelectorAll('#sky stop,#snow stop,#window stop')].map(s=>s.getAttribute('stop-color')),
      lamp:+root.querySelector('#spill stop').getAttribute('stop-opacity')};
  });
  // WebKit can quantize the first synthetic frame by a few milliseconds.
  function near(a,b){
    for(const key of ['sun','moon']){
      assert.ok(Math.abs(a[key][0]-b[key][0])<1&&Math.abs(a[key][1]-b[key][1])<1);
      assert.ok(Math.abs(a[key][2]-b[key][2])<.01);
    }
    assert.ok(Math.abs(a.lamp-b.lamp)<.005&&Math.abs(a.stars-b.stars)<.005);
  }
  const click=selector=>p.locator(selector).evaluate(b=>b.click());
  try{
    const epoch=new Date('2025-01-01T00:00:00Z');
    await p.clock.install({time:epoch});
    await p.clock.pauseAt(new Date(+epoch+60000));
    await p.goto(url);
    const select=p.locator('#plaza select');
    assert.match(await select.innerText(),/Авто · 60 с/);
    await p.clock.runFor(16);
    const first=await state();
    assert.ok(first.sun[2]===1&&first.sun[0]<300);
    const snapshots=[];
    for(let step=1;step<=120;step++){
      await p.clock.fastForward(1000);
      const s=await state();
      const [x,y]=s.sun;
      assert.ok(Math.abs(x+s.moon[0]-1200)<.01&&Math.abs(y+s.moon[1]-260)<.01);
      const prev=snapshots.at(-1)||first;
      assert.ok(Math.hypot(x-prev.sun[0],y-prev.sun[1])<50,'no jump at the seam');
      assert.ok(Math.abs(s.lamp-prev.lamp)<.13);
      snapshots.push(s);
    }
    const noon=snapshots[9],midnight=snapshots[39];
    assert.ok(noon.sun[1]<40&&noon.sun[2]===1&&noon.moon[2]===0);
    assert.ok(midnight.moon[1]<40&&midnight.moon[2]===1&&midnight.sun[2]===0);
    assert.ok(midnight.stars>noon.stars&&midnight.lamp>noon.lamp);
    for(const i of [0,3,6])assert.notEqual(noon.stops[i+1],midnight.stops[i+1]);
    near(snapshots[59],first);
    for(let i=0;i<60;i++)near(snapshots[i],snapshots[i+60]);

    await click('#plazaPause');
    await p.clock.fastForward(90000);
    near(await state(),first);
    await click('#plazaPause');
    await p.clock.runFor(16);
    near(await state(),first);
    await click('#plaza [data-id="1"]');
    await p.waitForSelector('#plaza',{state:'hidden'});
    await p.clock.fastForward(90000);
    near(await state(),first);
    await click('#plazaBack');
    await p.clock.runFor(16);
    near(await state(),first);
    await select.selectOption('3');
    await p.clock.fastForward(5000);
    near(await state(),midnight);
    await select.selectOption('auto');
    near(await state(),midnight);
    await p.clock.fastForward(1000);
    assert.ok(Math.abs((await state()).moon[0]-midnight.moon[0])>30);
    // A burst of pointer events must not push plaza paints up to display rate.
    const drift=()=>p.locator('#plaza #drift2').getAttribute('transform');
    await p.clock.runFor(32);
    let last=await drift(),paints=0;
    for(let i=0;i<12;i++){
      await p.mouse.move(width*(i+1)/14,height/2);
      await p.clock.runFor(16);
      const next=await drift();
      if(next!==last)paints++;
      last=next;
    }
    assert.ok(paints>=4&&paints<=6,'expected 4–6 plaza paints over 12 frames, got '+paints);
    await p.emulateMedia({reducedMotion:'reduce'});
    await p.waitForSelector('#plazaPause[aria-pressed=true]',{state:'attached'});
    const still=await state();
    await p.clock.fastForward(12000);
    assert.deepEqual(await state(),still);
    assert.deepEqual(errors,[]);
    console.log(browser.browserType().name(),width,'two cycles, pause, return and manual selection OK');
  }finally{await p.close()}
}
(async()=>{
  for(const engine of [chromium,webkit]){
    const b=await engine.launch();
    try{for(const [w,h] of [[390,844],[768,1024],[1024,768]])await check(b,w,h)}
    finally{await b.close()}
  }
})();
