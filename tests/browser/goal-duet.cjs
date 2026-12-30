// Run with Playwright installed: node tests/browser/goal-duet.cjs
const {chromium,webkit}=require('playwright');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
(async()=>{
  for(const engine of [chromium,webkit]){
    const browser=await engine.launch();
    try{
      const page=await browser.newPage({hasTouch:true,viewport:{width:1024,height:768}});
      const errors=[];
      page.on('pageerror',err=>errors.push(err.message));
      await page.goto(pathToFileURL(require.resolve('../../animations.html')).href+'?scene=goal&speed=1');
      await page.waitForFunction(()=>document.querySelector('.iw-light[opacity="1"]'),null,{timeout:7000});
      for(const end of ['awayGoal','homeGoal']){
        const frames=await page.evaluate(end=>{
          const ice=document.getElementById('ice');
          const target=document.getElementById(end),lights=target.querySelector('.iw-signals');
          visuals.reset();visuals.rink(ice);
          const lamp=lights.querySelector('.iw-light'),reflection=ice.querySelectorAll('.iw-reflection')[end==='homeGoal'?1:0];
          return [0,260,850,1250,1550].map(ms=>{
            visuals.signalAt(target,ms);
            const opacity=node=>Number(node.getAttribute('opacity'));
            return [opacity(lamp),opacity(reflection)>0,opacity(lamp.children[0])>opacity(lamp.children[1])];
          });
        },end);
        assert.deepEqual(frames.map(f=>f.slice(0,2)),[[0,false],[1,true],[1,true],[1,false],[0,false]]);
        assert.equal(frames[1][2],true);assert.equal(frames[2][2],false);
      }
      await page.emulateMedia({reducedMotion:'reduce'});
      const lit=()=>page.locator('.iw-light[opacity="1"]').count();
      await page.evaluate(()=>visuals.goal());assert.equal(await lit(),2);
      await page.waitForFunction(()=>!document.querySelector('.iw-light[opacity="1"]'),null,{timeout:2000});
      await page.evaluate(()=>{visuals.goal();visuals.reset()});assert.equal(await lit(),0);
      assert.deepEqual(errors,[]);
      console.log(engine.name(),'goal duet OK');
    }finally{await browser.close()}
  }
})();
