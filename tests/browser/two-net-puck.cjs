// node tests/browser/two-net-puck.cjs [site-root] — fresh profile, no real saves.
const {webkit,chromium}=require('playwright');
const assert=require('node:assert/strict');
const url=process.argv[2]||require('node:url').pathToFileURL(require.resolve('../../index.html')).href;
async function check(engine,width){
  const b=await engine.launch();
  try{
    const p=await b.newPage({viewport:{width,height:1792-width},hasTouch:true,reducedMotion:'reduce'});
    const errors=[];p.on('pageerror',e=>errors.push(e.message));
    await p.goto(url+'?play');
    const results=await p.evaluate(async()=>{
      resetArena(0,false);$('figures').replaceChildren();
      Equipment.apply({...Equipment.empty(),pucks:4},$('ice'));
      const disk=$('disk'),plane=disk.parentNode,figures=$('figures');
      function checkPose(){
        const s=PuckEngine.snapshot(),m=$('ice').getCTM().inverse().multiply(disk.getCTM());
        const [x,y]=visuals.project(s.x,s.y,s.z);
        const behind=!!(plane.compareDocumentPosition(figures)&Node.DOCUMENT_POSITION_FOLLOWING);
        if(!s.full||!(Math.hypot(m.e-x,m.f-y)<.01)||behind!==(s.layer!=='front')||
           plane!==disk.parentNode||plane.getAttribute('mask')!=='url(#iw-screen)'||
           document.querySelectorAll('.iw-threads').length!==2||$('puckSkin').getAttribute('href')!=='#rinkPuck4'){
          throw Error('render/snapshot mismatch '+JSON.stringify(s));
        }
        return s;
      }
      for(let seed=0;seed<13;seed++){
        figures.replaceChildren();
        const session=Defense.open(seed,0,()=>{});
        session.progress(.45,true);checkPose();session.result(false);checkPose();session.result(true);
        const goal=checkPose();
        if(goal.phase!=='goal'||goal.layer!=='net'||goal.x!==104)throw Error('defence '+seed);
        session.cancel();
      }
      visuals.singleRink();
      const events=[];
      for(const faults of [[],[0,1,2],[0,1]]){
        figures.replaceChildren();
        const flow=coachFlow(),opening=flow.open(1);
        let state=opening.state;
        const rink=coachIce(state.ice,frame=>{
          const s=checkPose();events.push([frame.kind,s.phase,s.layer,Math.round(s.x)]);
        });
        for(let index=0;index<3;index++){
          const turn=flow.complete(state,{period:1,index,wrong:faults.includes(index),hint:false});
          state=turn.next;
          await new Promise(resolve=>rink.play(turn.frames,resolve));
          PuckEngine.ready();checkPose();
        }
        rink.cancel();
      }
      // Halfway from the right net to the dot, the puck crosses #5's helmet.
      // Seek a single frame instead of hoping the browser paints it in 55 ms.
      figures.replaceChildren();
      const flow=coachFlow(),{state}=flow.open(1,undefined,{done:1,faults:[]});
      const {frames}=flow.complete(state,{period:1,index:1,wrong:false,hint:false});
      const rink=coachIce(frames[0],()=>{});
      const raf=window.requestAnimationFrame,clock=performance.now;
      let tick;
      try{
        window.requestAnimationFrame=fn=>{tick=fn;return 0};
        performance.now=()=>0;
        rink.play([frames[1]]);
        tick(27.5);
        const s=checkPose();
        const helmet=[...figures.children].find(g=>g.querySelector('.iw-number').textContent==='5')
          .querySelector('.iw-helmet').getBoundingClientRect();
        const puck=$('dribble').querySelector('use').getBoundingClientRect();
        if(s.phase!=='faceoff'||s.layer!=='field'||puck.left>=helmet.right||puck.right<=helmet.left||
           puck.top>=helmet.bottom||puck.bottom<=helmet.top)throw Error('missed #5 on return to centre: '+JSON.stringify({s,helmet,puck}));
      }finally{
        window.requestAnimationFrame=raf;performance.now=clock;rink.cancel();
      }
      start(4,false,true);
      return {events,exit:[!!PuckEngine.snapshot().full,plane.hasAttribute('mask'),document.querySelectorAll('.iw-threads').length]};
    });
    const has=(...args)=>results.events.some(row=>args.every((x,i)=>row[i]===x));
    assert(has('goal','goal','net',695)&&has('goal','goal','net',105));
    assert(has('shot','shot')&&has('save','save','front')&&has('faceoff','faceoff'));
    assert.deepEqual(results.exit,[false,false,1]);assert.deepEqual(errors,[]);
    console.log(engine.name(),width,'13 defence scenes, both goals, save, faceoff, exit OK');
  }finally{await b.close()}
}
(async()=>{for(const engine of [chromium,webkit])await Promise.all([768,1024].map(width=>check(engine,width)))})();
