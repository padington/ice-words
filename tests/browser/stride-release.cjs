// #90 · node tests/browser/stride-release.cjs [--practice]
const {webkit,chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const url=pathToFileURL(require.resolve('../../index.html')).href+'?play';

async function check(browser,{width=768,rate=1,skin=4,scenario,practice=false}){
  const page=await browser.newPage({viewport:{width,height:width===768?1024:768},hasTouch:true});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  try{
    await page.goto(url);
    await page.evaluate(({rate,skin,practice})=>{
      topic=2;
      const mode=practice?3:0,index=practice?1:2;
      const match={queue:topics[2].items.slice(0,7),current:index,step:index,score:Scoring.create().snapshot(),typed:'',misses:[]};
      if(practice){
        // A saved six-pass drill: #2 has the second prompt, no generated route.
        [match.queue[1],match.queue[2]]=[match.queue[2],match.queue[1]];
        let seed=706;
        const random=Math.random;
        try{
          Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
          match.rush=makeRush(4,7);match.markers=match.rush.markers;
        }finally{Math.random=random}
      }else match.attack={seed:19844,version:2,last:-1,previous:0,finisher:0,force:-1};
      club.matches[mode+':2']=match;
      start(mode);visuals.setRate(rate);
      Equipment.apply({...Equipment.empty(),pucks:skin},$('ice'),true);
    },{rate,skin,practice});
    assert.equal(await page.locator('#puckSkin').getAttribute('href'),skin<0?'#plainPuck':'#rinkPuck4');
    await page.addStyleTag({content:'#ice #dribble *, #ice #figures * {pointer-events:visiblePainted!important}'});
    if(scenario==='interrupted')await page.keyboard.type('he',{delay:170/rate});
    if(scenario==='switch'){
      await page.keyboard.type('helme');
      await page.waitForFunction(()=>!$('dribble').getAnimations().length);
      const state=await page.evaluate(()=>{
        start(5);
        const m=new DOMMatrix(getComputedStyle($('dribble')).transform);
        return [m.m41,m.m42,$('dribble').getAnimations().length];
      });
      assert.deepEqual(state,[0,0,0],'previous stride leaked into keeper mode');
      assert.deepEqual(errors,[]);
      return;
    }
    if(scenario==='warning'){
      await page.keyboard.type('helm');
      await page.waitForFunction(()=>meter.dataset.phase==='warning');
      await page.keyboard.type('e');
      await page.waitForFunction(()=>!$('dribble').getAnimations().length);
    }
    if(scenario==='settled'){
      await page.keyboard.type('helme');
      await page.waitForFunction(()=>!$('dribble').getAnimations().length);
    }
    const {before,frames}=await page.evaluate(({practice,scenario})=>{
      const sender=actors['blue-'+passes.carriers[total][step]],disk=$('dribble'),stride=sender.querySelector('.iw-stride');
      if(Boolean(attack)===practice||sender.dataset.player!=='2'||queue[current][1]!=='helmet')throw Error('expected #2 with helmet');
      const xy=(el,base=$('ice'))=>{
        const m=base.getScreenCTM().inverse().multiply(el.getScreenCTM());
        return [m.e,m.f];
      };
      const pose=()=>({skater:xy(stride),puck:xy(disk)});
      function sample(ms){
        const m=disk.getScreenCTM();let painted=0,covered=0;
        // Probe the painted rear rim, not the puck's shadow. The blade may touch it.
        for(const u of [-14,-11,-8,-5,-2])for(const v of [-4,0,4]){
          const {x,y}=new DOMPoint(u,v).matrixTransform(m),stack=document.elementsFromPoint(x,y);
          const puck=stack.findIndex(n=>n.localName==='use'&&disk.contains(n));
          if(puck<0)continue;
          painted++;
          if(stack.slice(puck+1).some(n=>sender.contains(n)&&n.closest('.iw-lead,.iw-foot,.iw-shaft')))covered++;
        }
        return {...pose(),ms,painted,covered,contact:xy(disk,sender.querySelector('.iw-blade')),phase:PuckEngine.snapshot().phase};
      }
      for(const c of 'helmet'.slice(typed.length,-1))type(c);
      if(scenario==='late'){
        // Interrupt the fifth letter near the end, while its clip still owns both roots.
        for(const node of [sender,disk])for(const a of node.getAnimations({subtree:true}))a.currentTime=visuals.motionMs(175);
      }
      const before=pose();
      // Step the real route and the browser's animations together, including
      // CSS transitions created on cancellation. Do not skip the last letter.
      const raf=requestAnimationFrame,now=performance.now.bind(performance),start=Math.ceil(now());
      const pending=[];
      try{
        window.requestAnimationFrame=fn=>pending.push(fn);
        performance.now=()=>start;
        type('t');
        const moves=sender.getAnimations({subtree:true});
        for(const a of moves)a.pause();
        const frames=[0,19,38,57,76,95].map(ms=>{
          const elapsed=visuals.motionMs(ms);
          for(const a of moves)a.currentTime=elapsed;
          for(const tick of pending.splice(0))tick(start+elapsed);
          return sample(ms);
        });
        return {before,frames};
      }finally{window.requestAnimationFrame=raf;performance.now=now}
    },{practice,scenario});
    const distance=([x,y],[u,v])=>Math.hypot(x-u,y-v);
    const release=frames.at(-1);
    console.log(browser.browserType().name(),width,rate,skin,practice?'practice':'attack',scenario,
      frames.map(f=>`${f.ms}:${f.covered}/${f.painted}`).join(' '),'contact',release.contact);
    assert.deepEqual(errors,[]);
    assert.ok(frames.every(f=>f.painted>0&&!f.covered),'puck missing or covering skate or shaft');
    for(const part of ['skater','puck'])assert.ok(distance(before[part],frames[0][part])<.1,part+' jumped on the last letter');
    if(practice){
      // hockey/modes/passes.js waits for a timer. Just before it fires the puck has not
      // moved, so the toe (47,-1) must still reach its 15-unit radius.
      assert.ok(distance(before.puck,release.puck)<.1,'stationary puck drifted');
      assert.ok(distance(release.contact,[47,-1])<15,'skater pulled away from stationary puck');
    }else{
      assert.equal(release.phase,'pass');
      assert.ok(distance(release.contact,[44,11])<.1,'pass leaves the visible blade');
    }
  }finally{await page.close()}
}
(async()=>{
  for(const engine of [webkit,chromium]){
    const browser=await engine.launch();
    try{
      if(!process.argv.includes('--practice'))for(const rate of [.5,1]){
        await check(browser,{rate,scenario:'interrupted'});
        await check(browser,{rate,width:1024,skin:-1,scenario:'settled'});
      }
      for(const scenario of ['interrupted','late','settled','warning','switch'])await check(browser,{scenario,practice:true});
    }finally{await browser.close()}
  }
})();
