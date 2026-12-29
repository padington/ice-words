// Read the browser's actual transform at equal intervals, not the CSS string.
const {webkit,chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const url=pathToFileURL(require.resolve('../../animations.html')).href;
(async()=>{
  for(const engine of [webkit,chromium]){
    const b=await engine.launch();
    try{
      const p=await b.newPage({viewport:{width:1100,height:840}});
      const errors=[];p.on('pageerror',e=>errors.push(e.message));
      for(const [scene,power] of [['shot','0.45'],['shot','1'],['pass','0.45'],['save','1'],['bullit','1']]){
        await p.goto(url+'?scene='+scene+'&speed=1');
        await p.selectOption('#power',power);
        await p.waitForFunction(()=>{
          const disk=document.getElementById('disk');
          return disk.querySelector('.iw-wake')&&disk.getAnimations().some(a=>a.transitionProperty==='transform');
        },null,{timeout:10000});
        const distances=await p.evaluate(()=>{
          const disk=document.getElementById('disk');
          const a=disk.getAnimations().find(a=>a.transitionProperty==='transform');
          a.pause();
          const points=[0,.25,.5,.75,1].map(t=>{
            a.currentTime=t*a.effect.getTiming().duration;
            const m=new DOMMatrix(getComputedStyle(disk).transform);
            return [m.e,m.f];
          });
          return points.slice(1).map(([x,y],i)=>Math.hypot(x-points[i][0],y-points[i][1]));
        });
        console.log(engine.name(),scene,power,distances.map(Math.round));
        assert.ok(Math.min(...distances)>0&&Math.max(...distances)-Math.min(...distances)<.1);
      }
      assert.deepEqual(errors,[]);
    }finally{await b.close()}
  }
})();
