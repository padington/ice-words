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
        // Capture only the free-flight clock. Keep the real release, skins,
        // movement, projection and CSS. No trail needed to move the puck.
        await p.evaluate(power=>{
          const place=PuckEngine.place;
          PuckEngine.place=(x,y,request,...rest)=>{
            if(!request?.kind)return place(x,y,request,...rest);
            let tick;
            const raf=window.requestAnimationFrame;
            const capture=fn=>{
              window.requestAnimationFrame=next=>{tick=next;return 0};
              try{fn()}finally{window.requestAnimationFrame=raf}
            };
            const duration=visuals.motionMs(request.ms);
            const realNow=performance.now.bind(performance),start=realNow();
            performance.now=()=>start;
            try{capture(()=>place(x,y,request,...rest))}finally{performance.now=realNow}
            const disk=document.getElementById('disk');
            disk.querySelector('.iw-wake')?.remove();
            const points=[0,.25,.5,.75,1].map(t=>{
              capture(()=>tick(start+duration*t));
              const m=new DOMMatrix(getComputedStyle(disk).transform);
              const {x,y,z}=PuckEngine.snapshot();
              const [px,py]=visuals.project(x,y,z);
              if(Math.hypot(m.e-px,m.f-py)>.02)throw Error('puck drift');
              return [x,y];
            });
            window.distances=points.slice(1).map(([x,y],i)=>Math.hypot(x-points[i][0],y-points[i][1]));
          };
          document.getElementById('power').value=power;
          document.getElementById('replay').click();
        },power);
        const distances=await (await p.waitForFunction(()=>window.distances,null,{timeout:10000})).jsonValue();
        console.log(engine.name(),scene,power,distances.map(Math.round));
        assert.ok(Math.min(...distances)>0&&Math.max(...distances)-Math.min(...distances)<.1);
      }
      assert.deepEqual(errors,[]);
    }finally{await b.close()}
  }
})();
