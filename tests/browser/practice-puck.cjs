// node tests/browser/practice-puck.cjs [--depth]
// --depth adds the integration gate for the independent puck renderer.
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const url=pathToFileURL(require.resolve('../../index.html')).href+'?play';
const depth=process.argv.includes('--depth');
async function check(browser,width,reduce){
  const page=await browser.newPage({viewport:{width,height:width===390?844:768},reducedMotion:reduce?'reduce':'no-preference'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  try{
    await page.goto(url);
    // Only enable hit testing. Probe painted shapes, not a named layer or its implementation.
    await page.addStyleTag({content:'#ice #figures *, #ice #dribble * {pointer-events:visiblePainted!important}'});
    for(let drill=0;drill<4;drill++){
      const opening=await page.evaluate(m=>{
        topic=1;
        const [,,n,size]=modes[m];
        const r=makeRush(n,size);
        // Include a pre-two-net save that opened at the left post.
        if(m===0){const shift=r[0][0][0]-64;for(const point of r[0])point[0]-=shift;}
        club.matches[m+':1']={queue:Array.from({length:size},()=>['Буква','a','']),current:0,step:0,typed:'',
          misses:[],score:Scoring.create().snapshot(),rush:r,markers:r.markers};
        start(m);stopPressure();
        const disk=$('dribble'),carrier=actors['blue-0'];
        const local=carrier.getScreenCTM().inverse().multiply(disk.getScreenCTM());
        const right=$('homeGoal').getBoundingClientRect().right;
        // The skater group also contains invisible spray extending 72 units back.
        const bodies=document.querySelectorAll("#figures .iw-body,#figures .iw-stride > ellipse");
        return {mode,step,n:Object.keys(actors).length,expected:n*2+1,away:!!$('awayGoal'),
          threads:document.querySelectorAll('#iw-screen .iw-threads').length,
          gap:Math.min(...[...bodies,disk].map(el=>el.getBoundingClientRect().left-right)),
          error:Math.hypot(local.e-44,local.f-11)};
      },drill);
      assert.equal(opening.mode,drill);
      assert.equal(opening.step,0);
      assert.equal(opening.n,opening.expected);
      assert.ok(opening.away&&opening.threads===2);
      assert.ok(opening.gap>0&&opening.error<.1,JSON.stringify(opening));
    }
    const layout=await page.evaluate(()=>{
      topic=1;
      let seed=706;
      const random=Math.random;
      try{
        Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
        const r=makeRush(4,5);
        // Old saved combination (also used by review); not the coach's defence phase.
        club.matches['2:1']={queue:Array.from({length:5},()=>['Буква','a','']),current:3,step:3,typed:'',
          misses:[],score:Scoring.create().snapshot(),rush:r,markers:r.markers};
      }finally{Math.random=random}
      start(2);stopPressure();
      if(attack||mode!==2||step!==3)throw Error('Expected a restored combination without Attack');
      window.practiceProbe=()=>{
        const disk=$('dribble'),m=disk.getScreenCTM(),front=actors['blue-3'];
        const local=g=>{const v=g.getScreenCTM().inverse().multiply(m);return [v.e,v.f]};
        const [x,y]=local(front);
        const hit=Math.hypot(x,y+24)<13;
        let order=null;
        if(hit){
          const stack=document.elementsFromPoint(m.e,m.f);
          const body=stack.findIndex(el=>front.contains(el)&&el.closest('.iw-jersey,.iw-number'));
          const puck=stack.findIndex(el=>disk.contains(el)&&el.localName==='use');
          if(body>=0&&puck>=0)order=body<puck?'behind':'above';
        }
        return {receiver:local(actors['blue-2']),opponent:local(actors['red-2']),front:[x,y],order,mask:!!disk.closest('[mask]'),
          x:$('ice').getScreenCTM().inverse().multiply(m).e};
      };
      window.practicePlay=async()=>{
        const rows=[],start=performance.now();type('a');
        do{
          await new Promise(requestAnimationFrame);
          rows.push(practiceProbe());
          if(performance.now()-start>3500)throw Error('Stalled play');
        }while(step===5?!$('banner').textContent:busy);
        return rows;
      };
      return [rush,rush.markers];
    });
    assert.deepEqual(layout[0][4],[[213,125],[330,192],[447,135],[564,172]]);
    const contact=([x,y],dx=44)=>assert.ok(Math.hypot(x-dx,y-11)<.1,`expected (${dx},11), got (${x},${y})`);
    contact(await page.evaluate(()=>practiceProbe().front));
    const pass=await page.evaluate(()=>practicePlay());
    assert.ok(pass.every(f=>!f.mask));
    await page.waitForTimeout(180);
    contact(await page.evaluate(()=>practiceProbe().receiver));
    // Let the real pressure clock run. The final letter must return the puck
    // to #3 before the shot, even when the answer finishes on that letter.
    await page.waitForTimeout(700);
    contact(await page.evaluate(()=>practiceProbe().receiver));
    await page.waitForFunction(()=>stolen,null,{timeout:8000});
    await page.waitForTimeout(1200);
    contact(await page.evaluate(()=>practiceProbe().opponent),-44);
    const shot=await page.evaluate(()=>practicePlay());
    const release=shot.findIndex(f=>f.mask);
    assert.ok(release>0,'missing shot release');
    contact(shot[release-1].receiver);
    assert.equal(await page.evaluate(()=>stolen),false);
    const crossing=shot.filter(f=>f.order);
    const end=await page.evaluate(async()=>{
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
      const p=practiceProbe();
      const result={layout:[rush,rush.markers],goal:$('banner').textContent,x:p.x,target:visuals.project(755,162)[0],mask:p.mask};
      resetArena(2,false);
      return {...result,reset:!!$('dribble').closest('[mask]')};
    });
    assert.deepEqual(end.layout,layout);
    assert.equal(end.goal,'ГОЛ!');
    assert.ok(end.mask&&!end.reset,'goal mask must survive the flight and clear on reset');
    assert.ok(Math.abs(end.x-end.target)<1,'puck reached the net');
    assert.deepEqual(errors,[]);
    console.log(browser.browserType().name(),width,reduce?'reduced':'normal','pass/shot frames',pass.length,shot.length,'#4',crossing.map(f=>f.order));
    if(!reduce){
      assert.ok(new Set(shot.filter(f=>f.mask).map(f=>Math.round(f.x))).size>5,'live shot, not teleport');
      assert.ok(crossing.length,'no hit-test sample on #4');
    }
    if(depth)assert.ok(crossing.every(f=>f.order==='behind'),'puck covers #4');
  }finally{await page.close()}
}
(async()=>{
  for(const engine of [chromium,webkit]){
    const browser=await engine.launch();
    try{
      for(const width of [390,1024])for(const reduced of [false,true])await check(browser,width,reduced);
    }finally{await browser.close()}
  }
})();
