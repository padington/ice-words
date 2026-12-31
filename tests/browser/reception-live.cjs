// V3 — measure both the blade and the rubber in the receiver's local space.
// node tests/browser/reception-live.cjs [index.html or site URL]
'use strict';
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const url=new URL(process.argv[2]||pathToFileURL(require.resolve('../../index.html')));
url.search='?play';
function run({power,rate,index,force}){
  topic=2;
  const ticket={force,seed:42,version:2,last:-1,previous:0,finisher:0};
  const route=Attack.generate(-1,ticket);
  club.matches['0:2']={attack:ticket,queue:topics[2].items.slice(0,route.turns.length),
    current:index,step:index,score:Scoring.create().snapshot(),typed:'',misses:[]};
  start(0);stopPressure();visuals.setRate(rate);
  const event=attack.turns[index],g=actors['blue-'+event.to];
  const joint=name=>g.querySelector('.iw-'+name);
  const old=requestAnimationFrame,now=performance.now.bind(performance),startAt=now(),pending=[];
  try{
    window.requestAnimationFrame=fn=>pending.push(fn);performance.now=()=>startAt;
    step++;launchPuck(power);
    const clips=$('ice').getAnimations({subtree:true});
    for(const a of clips)a.pause();
    const samples=[];
    for(const t of [-80,0,46,92,138,184]){
      const ms=visuals.motionMs(95+flight+t);
      for(const a of clips)a.currentTime=ms;
      for(const tick of pending.splice(0))tick(startAt+ms);
      const inv=g.getScreenCTM().inverse();
      const pos=(node,x=0,y=0)=>{
        const p=new DOMPoint(x,y).matrixTransform(inv.multiply(node.getScreenCTM()));
        return [p.x,p.y];
      };
      samples.push({t,blade:pos(joint('blade'),44,11),disk:pos($('dribble')),
        core:getComputedStyle(joint('core')).rotate,feet:pos(joint('stride'))});
    }
    resetArena(0,false);
    return {samples,dir:Math.sign(event.q[0]-event.p[0]),clean:getComputedStyle($('dribble')).translate};
  }finally{window.requestAnimationFrame=old;performance.now=now}
}
(async()=>{
  for(const engine of [chromium,webkit]){
    const b=await engine.launch();
    try{
      const p=await b.newPage({viewport:{width:1024,height:768}}),errors=[];
      p.on('pageerror',e=>errors.push(e.message));await p.goto(url.href);
      for(const power of [.45,1])for(const index of [0,1])for(const rate of [1,.5]){
        const {samples,dir,clean}=await p.evaluate(run,{power,index,rate,force:4});
        const [,impact,,peak,,end]=samples;
        const give=dir*(peak.disk[0]-44);
        const gap=Math.max(...samples.slice(1).map(r=>Math.hypot(r.blade[0]-r.disk[0],r.blade[1]-r.disk[1])));
        console.log(engine.name(),power,dir,rate,{give,gap});
        assert.equal(dir,index===0?1:-1);
        assert.ok(Math.abs(impact.feet[0]+8)<.05&&Math.abs(end.feet[0])<.05);
        assert.ok(Math.abs(give-(power===1?10:4))<.01&&gap<.001);
        assert.ok(Math.abs(end.disk[0]-44)<.05&&Math.abs(end.disk[1]-11)<.05);
        if(power===1)assert.ok(dir*parseFloat(peak.core)>6.9);
        else assert.equal(peak.core,'none');
        assert.equal(clean,'none');
      }
      // The one-touch setup and the wrap own their own grips.
      for(const force of [5,7]){
        const {samples}=await p.evaluate(run,{power:1,index:0,rate:1,force});
        assert.ok(samples.every(r=>r.core==='none'&&Math.abs(r.feet[0])<.01));
      }
      await p.emulateMedia({reducedMotion:'reduce'});
      const {samples}=await p.evaluate(run,{power:1,index:0,rate:1,force:4});
      assert.ok(samples.every(r=>r.core==='none'&&Math.abs(r.feet[0])<.01));
      assert.deepEqual(errors,[]);
    }finally{await b.close()}
  }
})();
