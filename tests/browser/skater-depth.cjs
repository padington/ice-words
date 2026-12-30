// node tests/browser/skater-depth.cjs
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const url=pathToFileURL(require.resolve('../../index.html')).href+'?play';

async function check(engine){
  const browser=await engine.launch();
  try{
    const page=await browser.newPage({viewport:{width:1024,height:768},reducedMotion:'no-preference'});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    // #90: blue-0 wears #4, #2 or #3. Replay the same phases, not wall-clock screenshots.
    for(const ticket of [[1744335785,2,2,5.86],[40540440,5,2,5.77,false],[2924356913,0,0,5.44],[178424099,2,3,6.39]]){
      await page.goto(url);
      const result=await page.evaluate(([seed,previous,finisher,target])=>{
        const generate=Attack.generate;
        Attack.generate=()=>generate(-1,{seed,previous,finisher,version:2,last:6,force:-1});
        topic=2;start(0,false,true);stopPressure();
        step=attack.holds.filter(t=>t<target).length-1;
        for(const g of Object.values(actors))g.style.transitionDuration='0ms';
        draw(true);step++;
        const origin=performance.now(),event=attack.turns[step-1];
        let tick;
        window.requestAnimationFrame=fn=>{if(fn.name==='tick')tick=fn;return 0};
        performance.now=()=>origin;
        launchPuck(1);
        const release=step===total?155:95;
        const ms=target<event.b ? visuals.motionMs(release+flight*(target-event.a)/(event.b-event.a))
          : visuals.motionMs(release+flight)+(target-event.b)*1000;
        tick(origin+ms);
        const near=actors['blue-0'],far=actors['red-0'];
        return [near.getCTM().f>far.getCTM().f,!!(far.compareDocumentPosition(near)&Node.DOCUMENT_POSITION_FOLLOWING)];
      },ticket);
      const front=ticket[4]??true;
      assert.deepEqual(result,[front,front],`${engine.name()} #90 ${ticket[0]}`);
    }
    await page.goto(url);
    const live=await page.evaluate(async()=>{
      const generate=Attack.generate;
      Attack.generate=()=>generate(-1,{seed:64649,version:2,last:-1,previous:0,finisher:0,force:-1});
      topic=1;start(0,false,true);visuals.setRate(1);queue[0]=['Четыре','four'];ask();
      const plane=$('figures'),red=actors['red-'+Attack.challenge(attack,0).id];
      const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
      const phases=new Set(),transitions=new Set();
      // The 5 s possession clock can interrupt the last frame of charge.
      // A restarted transition would produce an extra object in the same phase.
      let returned=0,wrong=0;
      const startTime=performance.now();
      while(performance.now()-startTime<8000){
        await frame();
        const field=Array.from(plane.children).filter(g=>g!==actors.goalie);
        const ys=field.map(g=>g.getCTM().f);
        if(ys.some((y,i)=>y<ys[i-1]-.1))wrong++;
        for(const a of red.getAnimations())if(a.transitionProperty==='transform'){
          transitions.add(a);phases.add(returned?'return':stolen?'carry':'charge');
        }
        if(stolen&&performance.now()-startTime>5800){type('f');returned=performance.now()}
        if(returned&&performance.now()-returned>600)break;
      }
      return {phases:[...phases],transitions:transitions.size,wrong,stolen};
    });
    console.log(engine.name(),live);
    assert.deepEqual(live,{phases:['charge','carry','return'],transitions:3,wrong:0,stolen:false});
    const stable=await page.evaluate(async()=>{
      const plane=$('figures'),field=Array.from(plane.children).filter(g=>g!==actors.goalie);
      const last=field.at(-1),head=last.querySelector('.iw-head');
      const animation=head.animate([{opacity:1},{opacity:.9}],1000);
      await animation.ready;
      const start=animation.startTime;
      const depth=new Map(field.map(g=>[g,1]));
      depth.set(last,0);orderSkaters(depth);
      depth.set(last,1);
      const observer=new MutationObserver(()=>{});observer.observe(plane,{childList:true});
      orderSkaters(depth);orderSkaters(depth);
      const changes=observer.takeRecords().length;observer.disconnect();
      await new Promise(resolve=>requestAnimationFrame(resolve));
      return [plane.firstElementChild===last,changes,head.getAnimations().includes(animation),animation.startTime===start];
    });
    assert.deepEqual(stable,[true,0,true,true]);
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
}
Promise.all([chromium,webkit].map(check));
