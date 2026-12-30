// Force the compositor to trail the game timer at the end of a shootout.
// The release must still see the contact pose, without waiting for a new frame.
const assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const url=require('node:url').pathToFileURL(require.resolve('../../index.html')).href;
async function check(browser,variant){
  const page=await browser.newPage({viewport:{width:390,height:844}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  try{
    const time=new Date('2025-01-01T00:00:00Z');
    await page.clock.install({time});await page.clock.pauseAt(new Date(+time+60000));
    await page.goto(url+'?play&bullit='+variant);
    await page.evaluate(()=>{
      topic=1;
      club.matches['4:1']={queue:[['Лёд','ice'],['Шайба','puck']],current:1,step:1,typed:'',misses:[],score:{}};
      start(4);visuals.setRate(1);
      const release=visuals.releaseSolo,actor=actors.solo,disk=$('disk');
      const stick=actor.querySelector('.iw-stick');
      window.contacts=[];
      visuals.releaseSolo=(...args)=>{
        const local=node=>$('ice').getScreenCTM().inverse().multiply(node.getScreenCTM());
        const x=node=>visuals.unproject(local(node).e,local(node).f)[0];
        const grip=actor.getScreenCTM().inverse().multiply(stick.getScreenCTM());
        contacts.push({actor:x(actor),puck:x(disk),angle:Math.atan2(grip.b,grip.a)});
        release(...args);
      };
      for(const letter of 'puck')type(letter);
      // Leave the last clip 80 ms behind the release. The game clock is independent.
      for(const clip of [...actor.getAnimations({subtree:true}),...disk.getAnimations()]){
        if(clip.effect.getComputedTiming().endTime>340){clip.pause();clip.currentTime=340}
      }
    });
    await page.clock.runFor(419);
    assert.deepEqual(await page.evaluate(()=>contacts),[]);
    await page.clock.runFor(1);
    const rows=await page.evaluate(()=>contacts);
    assert.equal(rows.length,1);
    const {actor,puck,angle}=rows[0];
    console.log(browser.browserType().name(),variant,rows[0]);
    assert.ok(Math.abs(actor-574)<.1&&Math.abs(puck-629)<.1,'release reads the final pose');
    if(variant==='A')assert.ok(Math.abs(angle)<.01,'classic swing reached the puck');
    // Replay the same final word as a blocked shot, holding back only the mitt.
    await page.reload();
    await page.evaluate(()=>{
      topic=1;
      club.matches['4:1']={queue:[['Лёд','ice'],['Шайба','puck']],current:1,step:1,typed:'',misses:[],score:{}};
      start(4);visuals.setRate(1);
      modes[4][4]=args=>solo({...args,blocked:true});
      const place=PuckEngine.place;
      PuckEngine.place=(x,y,req,...args)=>{
        const value=place(x,y,req,...args);
        if(req?.kind==='rebound'){
          const h=actors.rival.querySelector('.iw-mitt');
          const m=$('disk').getCTM().inverse().multiply(h.getCTM());
          const point=new DOMPoint(31,-15).matrixTransform(m);
          window.gap=Math.hypot(point.x,point.y);
        }
        return value;
      };
      for(const c of 'puck')type(c);
    });
    await page.clock.runFor(420);
    const ms=await page.evaluate(()=>{
      for(const a of actors.rival.querySelector('.iw-mitt').getAnimations()){
        a.pause();a.currentTime=0;
      }
      return flight;
    });
    await page.clock.runFor(ms);
    const gap=await page.evaluate(()=>window.gap);
    assert.ok(gap<.1,'rebound before mitt contact: '+gap);
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
}
(async()=>{
  for(const engine of [chromium,webkit]){
    const browser=await engine.launch();
    try{for(const variant of ['fake','A','board'])await check(browser,variant)}finally{await browser.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
