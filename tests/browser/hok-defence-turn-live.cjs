// node tests/browser/hok-defence-turn-live.cjs [checkout root]
'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium,webkit}=require('playwright');
const root=path.resolve(process.argv[2]||path.join(__dirname,'../..'));
const site=pathToFileURL(path.join(root,'index.html')).href+'?play&debug&hok';
const flow=require(path.join(root,'hok-flow.js')).hokFlow();
const drills=require(path.join(root,'training/drills.js')).list;
const play=(state,wrong=false)=>flow.complete(state,{period:1,index:state.done,wrong,hint:false,corrected:true});

// Probe ordinary clean prefixes. Only the rebound and post-goal draw are
// deliberately lost. A keeper's outlet is already the last step of #11.
function search(){
  const found=new Map();
  for(let seed=1;seed<=240;seed++){
    let s=flow.open(1,undefined,seed),prior=[];
    for(let i=0;i<15;i++){
      const {ice}=s;
      const source=ice.kind==='save'&&ice.puck.owner===31?'keeper':
        ice.kind==='rebound'&&prior.includes('save')?'rebound':
        ice.kind==='faceoff'&&prior.includes('goal')?'draw':null;
      const clean=play(s);
      if(source && (!found.has(source)||found.get(source).index>i)){
        const entry=source==='keeper'?clean:play(s,true);
        const plan=play(entry.next).next.plan;
        if(plan?.episode===(source==='draw'?14:12)){
          found.set(source,{source,seed,index:i,episode:plan.episode});
        }
      }
      prior=clean.frames.map(f=>f.kind);s=clean.next;
    }
    if(found.size===3&&[...found.values()].every(c=>c.index<=4))break;
  }
  assert.equal(found.size,3,'missing natural keeper, rebound or post-goal draw');
  return [...found.values()];
}

function observe(){
  const actors=[...$('figures').children];
  const number=g=>Number(g.querySelector('.iw-number').textContent);
  window.trace=[];
  function sample(){
    const inv=$('ice').getScreenCTM().inverse();
    const point=(g,x=0,y=0)=>{
      const p=new DOMPoint(x,y).matrixTransform(inv.multiply(g.getScreenCTM()));
      return visuals.unproject(p.x,p.y);
    };
    const puck=point($('dribble')),feet={},gaps={},rings=[];
    let min=Infinity;
    for(const g of actors){
      const id=number(g),[x,y]=point(g);
      for(const [u,v] of Object.values(feet))min=Math.min(min,Math.hypot(x-u,y-v));
      feet[id]=[x,y];
      if(g.firstElementChild.getAttribute('opacity')==='1')rings.push(id);
      const blade=g.querySelector('.iw-blade');
      if(blade){const [u,v]=point(blade,36,3);gaps[id]=Math.hypot(u-puck[0],v-puck[1])}
    }
    trace.push({play:$('ice').dataset.play,phase:PuckEngine.snapshot().phase,min,gaps,rings,puck,feet,
      intact:actors.length===12&&$('figures').children.length===12&&actors.every(g=>g.parentNode===$('figures'))});
    requestAnimationFrame(sample);
  }
  sample();
}

async function run(browser,{source,seed,index,episode}){
  const page=await browser.newPage({viewport:{width:1024,height:768},reducedMotion:'no-preference'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('iceWords.hok.pilot.v1')));
  try{
    const now=new Date('2025-01-01T00:00:00Z');
    await page.clock.install({time:now});await page.clock.pauseAt(new Date(+now+60000));
    await page.goto(site);await page.waitForSelector('#hokBoard[open]');
    await page.evaluate(seed=>{
      const original=crypto.getRandomValues;
      try{crypto.getRandomValues=a=>{a[0]=seed;return a};$('hokGo').click()}
      finally{crypto.getRandomValues=original}
    },seed);
    await page.waitForSelector('#figures .iw-blade');
    await page.evaluate(observe);
    async function answer(wrong=false){
      const before=await read(),n=before.answers.length,word=before.cards[n][1];
      await page.evaluate(()=>trace.length=0);
      if(wrong)await page.keyboard.press(word[0]==='x'?'z':'x');
      for(const c of word){await page.keyboard.press(c);await page.clock.runFor(96)}
      for(let i=0;i<24;i++){
        await page.clock.runFor(200);
        assert.deepEqual(errors,[]);
        if(await page.evaluate(i=>current===i&&!busy,n+1))break;
        assert.ok(i<23,`stalled at ${source} ${seed} #${n+1}`);
      }
      const game=await read(),s=game.state,frames=await page.evaluate(()=>trace.slice()),last=frames.at(-1);
      assert.equal(s.done,n+1);assert.equal(game.answers.length,n+1);
      assert.deepEqual(game.answers[n],{wrong:wrong?1:0,hint:false});
      assert.ok(frames.every(f=>f.intact));assert.equal(last.play,s.ice.kind);
      if(s.ice.puck.anchor==='blade'){
        const id=s.ice.puck.owner;
        assert.deepEqual(last.rings,[id]);assert.ok(last.gaps[id]<.1,`${source} ${id} missed blade`);
      }
      return {s,frames,losses:game.losses};
    }
    let prev;
    for(let i=0;i<index;i++)prev=await answer();
    if(source==='opening'||source==='timer'){
      if(source==='timer'){
        await page.clock.runFor(6400);
        const loss=await read();
        assert.equal(loss.losses,1);assert.equal(loss.state.done,index);
        assert.equal(loss.state.stolen,true);assert.match(await page.locator('#status').textContent(),/Верни шайбу/);
      }else{
        const draw=await answer(true);
        assert.equal(draw.s.ice.kind,'draw');assert.equal(draw.s.ice.puck.owner,8);
      }
      const recovery=await answer();
      assert.notEqual(recovery.s.route,'defend');
      if(source==='timer')assert.equal(recovery.s.ice.possession,'home');
      console.log(browser.browserType().name(),source,seed,recovery.s.ice.kind);return;
    }
    const seen=kind=>prev.frames.some(f=>f.play===kind);
    if(source==='keeper'){
      assert.equal(prev.s.ice.puck.owner,31);assert.ok(seen('save'));
      assert.equal(await page.locator('#status').textContent(),drills[10].steps[1].task);
    }else if(source==='rebound')assert.ok(seen('save')&&seen('rebound'));
    else assert.ok(seen('goal')&&seen('faceoff'));
    const entry=await answer(source!=='keeper');
    assert.equal(entry.s.ice.kind,{keeper:'pass',rebound:'pickup',draw:'draw'}[source]);
    assert.equal(entry.s.ice.puck.owner,episode===12?5:8);
    const steps=drills[episode-1].steps;
    let min=Infinity,lane=Infinity,gap=0,from=entry.s.ice;
    for(const [i,step] of steps.entries()){
      assert.equal(await page.locator('#status').textContent(),step.task);
      const {s,frames,losses}=await answer();
      assert.equal(losses,0);assert.deepEqual(s.score,entry.s.score);
      assert.equal(s.ice.kind,step.frames[0].kind);assert.deepEqual(s.ice.puck,step.frames[0].puck);
      const receiver=s.ice.puck.owner;
      gap=Math.max(gap,frames.at(-1).gaps[receiver]);
      for(const frame of frames){
        min=Math.min(min,frame.min);
        for(const [id,[x,y]] of Object.entries(frame.feet))if(+id!==from.puck.owner&&+id!==receiver)
          lane=Math.min(lane,Math.hypot(x-frame.puck[0],y-frame.puck[1]));
      }
      if(i+1<steps.length){
        assert.equal(s.route,'defend');assert.equal(s.plan.episode,episode);assert.equal(s.build,i+1);
      }else{
        assert.equal(s.route,null);assert.equal(s.plan,null);assert.equal(receiver,9);
        assert.equal(s.ice.possession,'home');
      }
      if(s.ice.kind==='pass')assert.ok(frames.some(f=>f.phase==='pass'&&!f.rings.length));
      from=s.ice;
    }
    assert.equal(await page.locator('#railLabel').textContent(),'Атака');
    const attack=await answer();
    assert.notEqual(attack.s.route,'defend');assert.notEqual(attack.s.ice.kind,'intercept');
    console.log(browser.browserType().name(),{source,seed,index,episode,min,lane,gap,next:attack.s.ice.kind});
    assert.ok(min>=53.99&&lane>=31.99,'crowded defence or blocked puck');
  }finally{await page.close()}
}
(async()=>{
  const cases=[...search(),{source:'opening',seed:1,index:0},{source:'timer',seed:1,index:1}];
  for(const engine of [webkit,chromium]){
    const browser=await engine.launch();
    try{for(const c of cases){
      try{await run(browser,c)}catch(e){console.error(engine.name(),c,e);process.exitCode=1}
    }}finally{await browser.close()}
  }
})();
