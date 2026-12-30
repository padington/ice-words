// NODE_PATH=... node hok-intent-live.cjs [site root or file:///.../index.html]
'use strict';
const {webkit,chromium}=require('playwright');
const assert=require('node:assert/strict');
const site=process.argv[2]||require('node:url').pathToFileURL(require.resolve('../../index.html')).href;
const url=new URL(site);url.search='?play&debug&hok';
const scenarios=[['typo',1,1],['hint',20,1],['timer',20,1],['shot',20,3],['shot-typo',20,3],['shot-hint',20,3],['rebound',108,3],['timer-typo',20,1],['timer-hint',20,1],['support-typo',3,1],['return-hint',3,2]];
async function run(browser,[name,seed,index]){
  const p=await browser.newPage({viewport:{width:1024,height:768},reducedMotion:'no-preference'});
  p.setDefaultTimeout(20000);
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  const log={browser:browser.browserType().name(),name,seed};
  try {
    const now=new Date('2025-01-01T00:00:00Z');
    await p.clock.install({time:now});await p.clock.pauseAt(new Date(+now+60000));
    await p.goto(url.href,{waitUntil:'domcontentloaded'});
    await p.waitForSelector('#hokBoard[open]');
    log.release=await p.evaluate(seed=>{
      const rnd=crypto.getRandomValues;
      crypto.getRandomValues=a=>{a[0]=seed;return a};
      try{document.getElementById('hokGo').click()}finally{crypto.getRandomValues=rnd}
      return document.querySelector('meta[name=release]')?.content||'local';
    },seed);
    await p.waitForSelector('#figures .iw-blade');
    const read=()=>p.evaluate(()=>{
      const {state,answers,draft,losses}=JSON.parse(localStorage.getItem('iceWords.hok.pilot.v1'));
      const {puck,kind,possession}=state.ice;
      return {word:queue[current][1],typed,draft,done:state.done,losses,answers,kind,owner:puck.owner,anchor:puck.anchor,side:possession,feedback:$('feedback').textContent,task:$('status').textContent,play:$('ice').dataset.play};
    });
    async function complete(){
      const before=await read();
      for(const c of before.word.slice(before.typed.length)){await p.keyboard.press(c);await p.clock.runFor(120)}
      for(let i=0;i<25;i++){
        await p.clock.runFor(160);
        if(await p.evaluate(n=>current===n&&!busy,before.done+1))return read();
      }
      assert.fail('stalled after '+before.word);
    }
    for(let i=0;i<index;i++)await complete();
    const start=await read();
    assert.equal(start.side,'home');
    Object.assign(log,{word:start.word,task:start.task,from:start.owner});
    if(name.includes('typo'))await p.keyboard.press(start.word[0]==='z'?'x':'z');
    if(name.includes('hint')){
      const box=await p.locator('#help').boundingBox();assert.ok(box);
      await p.mouse.click(box.x+box.width/2,box.y+box.height/2);
    }
    await p.clock.runFor(250);
    if(name.startsWith('timer')){
      assert.ok(start.word.length>1);
      await p.keyboard.press(start.word[0]);await p.clock.runFor(4800);
      assert.equal((await read()).side,'home');
      await p.clock.runFor(1600);
    }
    const before=await read();
    assert.equal(before.done,index);
    Object.assign(log,{before:before.owner,losses:before.losses,prefix:before.typed});
    if(name.startsWith('timer')){
      assert.equal(before.losses,1);assert.equal(before.side,'away');assert.equal(before.word,start.word);
      assert.equal(before.typed,start.word[0]);assert.equal(before.kind,'intercept');
    }else{assert.equal(before.side,'home');assert.equal(before.losses,0)}
    await p.evaluate(()=>{
      window.intentFrames=[];
      const keeper=[...$('figures').children].find(g=>g.querySelector('.iw-mitt')&&!g.classList.contains('club-skater'));
      requestAnimationFrame(function sample(){
        const disk=$('dribble'),box=disk.getBoundingClientRect();
        const visible=box.width>0&&box.height>0&&box.right>0&&box.bottom>0&&box.left<innerWidth&&box.top<innerHeight&&getComputedStyle(disk).visibility!=='hidden';
        const m=keeper.querySelector('.iw-mitt').getScreenCTM().inverse().multiply(disk.getScreenCTM());
        intentFrames.push({play:$('ice').dataset.play,visible,gap:Math.hypot(m.e-31,m.f+15),x:box.x,ms:performance.now()});
        requestAnimationFrame(sample);
      });
    });
    const end=await complete();
    const frames=await p.evaluate(()=>intentFrames);
    const plays=frames.map(f=>f.play).filter((k,i,a)=>a[i-1]!==k);
    const hit=frames.filter(f=>f.play==='save'&&f.visible&&f.gap<.2);
    const row=end.answers.at(-1);
    Object.assign(log,{plays,kind:end.kind,to:end.owner,side:end.side,wrong:row.wrong,hint:row.hint,visibleCatchFrames:hit.length,feedback:end.feedback});
    assert.deepEqual(errors,[]);assert.equal(end.done,index+1);assert.equal(end.answers.length,index+1);
    assert.equal(end.losses,before.losses);assert.equal(end.play,end.kind);
    assert.equal(row.wrong,name.includes('typo')?1:0);assert.equal(row.hint,name.includes('hint'));
    if(name.startsWith('timer'))assert.equal(end.side,'home','clean recovery did not return the puck');
    if(before.side==='home'&&end.side==='away'){
      assert.equal(end.kind,'save','direct turnover on a completed word');
      assert.equal(end.owner,31);assert.equal(end.anchor,'mitt');
      assert.ok(plays.includes('shot')&&plays.indexOf('shot')<plays.indexOf('save'));
      assert.ok(hit.length>=3,'keeper never visibly caught the puck');
      assert.ok(Math.max(...frames.map(f=>f.x))-Math.min(...frames.map(f=>f.x))>40,'no shot travel');
    }
    if(name.startsWith('shot'))assert.equal(end.kind,'save');
    if(['typo','hint','support-typo','return-hint'].includes(name))assert.equal(end.side,'home');
    if(name==='rebound'){assert.equal(end.kind,'rebound');assert.equal(end.owner,null)}
  }catch(e){log.error=e.message;process.exitCode=1}
  finally{console.log(JSON.stringify(log));await p.close()}
}
(async()=>{await Promise.all([webkit,chromium].map(async engine=>{
  const b=await engine.launch();try{for(const scenario of scenarios)await run(b,scenario)}finally{await b.close()}
}))})();
