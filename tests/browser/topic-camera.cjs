// Run with Playwright installed: node tests/browser/topic-camera.cjs
const {webkit,chromium,devices}=require('playwright');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const url=pathToFileURL(require.resolve('../../index.html')).href+'?play';

async function check(browser,width,height){
  const viewport={width,height};
  const p=await browser.newPage({...devices['iPad (gen 7)'],viewport,screen:viewport});
  p.setDefaultTimeout(7000);
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(url);
  // Pin the draw only; let #topic deal and restore the real series.
  await p.evaluate(()=>{
    const draw=Attack.generate;
    Attack.generate=(force,saved)=>draw(force,saved??{
      version:2,seed:112233,last:-1,previous:0,finisher:0,force:topic-1
    });
  });
  const geometry=()=>p.evaluate(()=>{
    const ice=$('ice');
    const rect=node=>{
      const {x,y,width,height}=node.getBoundingClientRect();
      return [x,y,width,height];
    };
    return {ice:rect(ice),scale:ice.getScreenCTM().a,zoom:visualViewport.scale,
      net:rect(ice.querySelector('.iw-net')),rail:rect($('rail')),task:rect($('challenge'))[1]};
  });
  let reference;
  for(const k of [0,7,8,1,2,3,4,5,6,7,0]){
    await p.selectOption('#topic',String(k+1));
    assert.equal(await p.evaluate(()=>attack.k),k);
    const frame=await geometry();
    assert.equal(await p.getAttribute('#ice','viewBox'),'-100 0 1000 280');
    reference??=frame;
    assert.deepEqual(frame,reference,`camera on play ${k}`);
    if((k===0||k===7)&&await p.evaluate(()=>current===0)){
      await p.keyboard.type(await p.evaluate(()=>queue[current][1]));
      await p.waitForFunction(()=>current===1&&!busy);
      assert.equal(await p.getAttribute('#challenge','data-exercise'),'choice');
      assert.deepEqual(await geometry(),reference);
    }
  }
  assert.equal(await p.evaluate(()=>current),1);
  assert.equal(reference.zoom,1);
  // Restart the same topic with a wraparound instead of a counterattack.
  await p.evaluate(()=>{
    const draw=Attack.generate;
    Attack.generate=()=>draw(-1,{version:2,seed:112233,last:-1,previous:0,finisher:0,force:8});
  });
  await p.tap('#restart');
  assert.deepEqual(await p.evaluate(()=>[topic,attack.k,current]),[1,8,0]);
  assert.deepEqual(await geometry(),reference);
  for(const name of ['Буллит','Вратарь']){
    await p.getByRole('button',{name,exact:true}).tap();
    assert.equal(await p.getAttribute('#ice','viewBox'),'-100 0 1000 280');
  }
  assert.deepEqual(errors,[]);
  console.log(browser.browserType().name(),width,reference);
  await p.close();
}
(async()=>{
  for(const engine of [webkit,chromium]){
    const browser=await engine.launch();
    try{for(const [w,h] of [[1024,768],[768,1024]])await check(browser,w,h)}
    finally{await browser.close()}
  }
})();
