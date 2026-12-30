// node tests/browser/turn-acceptance.cjs — joint and puck geometry, not a motion review.
// turn.cjs exercises the actual input clock, turnover, reload and replay.
// Reduced motion still has a continuous skate. Removing the poses must not
// teleport the puck from the right of the skater to the left in one frame.
const {chromium,webkit}=require('playwright');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const url=pathToFileURL(require.resolve('../../index.html')).href;

async function check(page,k,reduced){
  const result=await page.evaluate(({k,reduced})=>{
    // Freeze only this preview. Sample its real carrier at exact play times,
    // including the edge-on frame, which a wall-clock poll can miss entirely.
    playScene(k);
    timers.forEach(clearTimeout);
    const g=actors['blue-0'],joint=name=>g.querySelector('.iw-'+name);
    const route={...attack.wrap,hold:attack.holds[1]};
    const {entry,peak,hold}=route;
    const models=reduced?[-1,9]:[-1,...Equipment.stock.sticks.models.map(m=>m.id),-1];
    const phases=[route.catch,entry+.16,peak-.32,peak,peak+.16,peak+.32,peak+.48,hold];
    const times=reduced?[route.catch,entry+.16,...Array.from({length:73},(_,i)=>peak+(i-36)/60),hold]:phases;
    const jumps=[];
    const surface=$('ice').querySelector('.iw-surface path:last-child');
    const toIce=surface.getCTM().inverse();
    const inside=(node,x,y)=>{
      const pt=new DOMPoint(x,y).matrixTransform(toIce.multiply(node.getCTM()));
      // Project the actual right-hand turn and its mirror through the same
      // playing surface, including the rounded shoulders at both ends.
      for(const u of [pt.x,800-pt.x]){
        const p=new DOMPoint(u,pt.y);
        if(!surface.isPointInFill(p)||surface.isPointInStroke(p))throw Error(`outside ice: ${u},${pt.y}`);
      }
    };
    const hook=()=>$('ice').querySelectorAll('use[href="#iw-turn-hook"]');
    // Measure each requested pose without the reduced CSS transition (10 ms).
    for(const node of [g,$('disk')])node.style.setProperty('transition','none','important');
    for(const model of models){
      visuals.fitStick(g,model);
      const custom=model>=0;
      for(const name of ['shaft','blade']){
        if(!!joint(name).querySelector('.iw-custom').childElementCount!==custom)throw Error(`Wrong ${name}: ${model}`);
      }
      let last,rest,maxDx=0,maxStep=0;
      const trace=Array.from({length:121},(_,i)=>route.catch+(hold-route.catch)*i/120);
      for(const t of model===-1?[...new Set([...times,...trace])].sort((a,b)=>a-b):times){
        visuals.place(g,...route.path(t),visuals.playerScale);
        PuckEngine.place(...RinkTurn.sample(g,route,t),{phase:'carry'},visuals.playerScale);
        if(model===-1){
          for(const dx of [-26,26])inside(g,dx,0);
          for(const [x,y] of [[-15,0],[15,0],[0,11],[0,-11]])inside($('dribble'),x,y);
          if(!times.includes(t))continue;
        }
        const fail=why=>{throw Error(`attack ${k}, stick ${model}, ${t}s: ${why}`)};
        // Compare visible SVG joints in one skater space. Never invert the
        // shaft matrix: its width legitimately goes through zero at the apex.
        const inv=g.getCTM().inverse();
        const point=(node,x,y)=>new DOMPoint(x,y).matrixTransform(inv.multiply(node.getCTM()));
        const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
        const shaft=(x,y)=>point(joint('shaft'),x,y);
        const blade=(x,y)=>point(joint('blade'),x,y);
        // V1 shared the joint at (19,-5), but rotated the blade around
        // that joint independently. Check a second point on the plane.
        if(gap(shaft(19,-5),blade(19,-5))>.02 || gap(shaft(36,3),blade(36,3))>.02)fail('blade twisted away');
        if(!(joint('number').getCTM().a>0))fail('mirrored number');
        const fan=joint('spray').nextElementSibling;
        const spray=Number(fan.getAttribute('opacity'))>0;
        if(reduced){
          if(spray||Number(joint('spray').getAttribute('opacity'))>0)fail('spray in reduced motion');
          // The facing can reverse; the torso and skates should stay at rest.
          const pose=['core','foot','lead'].map(name=>point(joint(name),10,-10));
          rest??=pose;
          if(pose.some(({x,y},i)=>Math.abs(y-rest[i].y)>.02 ||
            Math.abs(Math.abs(x)-Math.abs(rest[i].x))>.02))fail('stride or dip in reduced motion');
        }else if(t>route.catch&&t<hold){
          if(gap(shaft(-20,-28.4),point(joint('glove'),-20,-27))>.02 ||
             gap(shaft(15,-7.4),point(joint('grip'),16,-9))>.02)fail('grip slipped');
          if(spray!==(t<entry+.46))fail('braking spray');
        }
        const puck=point($('dribble'),0,0);
        // From the forward contact to the heel. A custom blade is thicker.
        const reach=Math.min(gap(puck,blade(36,2.75)),gap(puck,blade(31,2.35)));
        if(!(reach<=(custom?9.1:7.1)))fail('puck left the blade');
        if(t===route.catch&&puck.x<30 || t===hold&&(puck.x>=-30||puck.y>=0))fail('wrong side');
        if(reduced&&last){
          maxDx=Math.max(maxDx,Math.abs(puck.x-last.x));
          maxStep=Math.max(maxStep,gap(puck,last));
        }
        last=puck;
        if(t>=peak+.32){
          if(hook().length!==1||gap(point(hook()[0],0,0),point(joint('stick'),0,0))>.02)fail('blade overlay');
        }else if(t<peak-.32&&hook().length)fail('premature overlay');
      }
      if(reduced)jumps.push({model,maxDx,maxStep});
    }
    RinkTurn.reset();
    return {scene:attack.k,disks:$('ice').querySelectorAll('#disk').length,hooks:hook().length,flipped:!!g.dataset.facing,jumps};
  },{k,reduced});
  const {jumps,...state}=result;
  assert.deepEqual(state,{scene:k,disks:1,hooks:0,flipped:false});
  return jumps.map(({model,maxDx,maxStep})=>({k,model,maxDx:+maxDx.toFixed(3),maxStep:+maxStep.toFixed(3)}));
}
(async()=>{
  const jumps=[];
  for(const engine of [chromium,webkit]){
    const browser=await engine.launch();
    try{
      for(const reducedMotion of ['no-preference','reduce']){
        // Set the preference before the module captures its MediaQueryList.
        const page=await browser.newPage({hasTouch:true,reducedMotion,viewport:{width:1024,height:768}});
        const errors=[];page.on('pageerror',e=>errors.push(e.message));
        await page.goto(url+'?play');
        for(const k of [7,8]){
          const measured=await check(page,k,reducedMotion==='reduce');
          if(measured.length)console.log(engine.name(),'reduced',measured);
          jumps.push(...measured);
        }
        assert.deepEqual(errors,[]);await page.close();
      }
    }finally{await browser.close()}
  }
  // Half a puck radius in local skater units per frame. A discrete
  // facing swap used to move the puck 67 units in X in a single frame.
  assert.ok(jumps.every(j=>j.maxStep<=7.5),'reduced motion: puck jumped during turn');
})().catch(e=>{console.error(e);process.exitCode=1});
