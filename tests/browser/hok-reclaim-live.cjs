// node tests/browser/hok-reclaim-live.cjs [checkout root]
'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium,webkit}=require('playwright');
const input=require('../helpers/hok-input.cjs');
const root=path.resolve(process.argv[2]||path.join(__dirname,'../..'));
const site=pathToFileURL(path.join(root,'index.html')).href+'?play&debug&hok';
const flow=require(path.join(root,'hockey/match/hok-flow.js')).hokFlow();
const distance=([x,y],[u,v])=>Math.hypot(x-u,y-v);
const complete=(s,wrong=false)=>flow.complete(s,{period:s.period,index:s.done,wrong,hint:false,corrected:true}).next;

// Pick reachable starts, never write match state or force the selected cut.
function find(prefix,zone,episode){
  for(let seed=1;seed<=128;seed++){
    let state=flow.open(1,undefined,seed);
    for(const key of prefix)state=complete(state,key==='x');
    const stolen=flow.steal(state)?.next;
    if(!stolen||stolen.ice.zone!==zone||stolen.ice.challenged)continue;
    const result=complete(stolen);
    if(result.ice.episode===episode)return {seed,prefix,zone,episode};
  }
  assert.fail(`no ${zone} entry for #${episode} after ${prefix}`);
}

function traceRink(){
  const actors=[...$('figures').children].map(g=>({g,id:+g.querySelector('.iw-number').textContent}));
  let raf;const frames=[];
  function sample(){
    const inverse=$('ice').getScreenCTM().inverse();
    function point(g,x=0,y=0){
      const p=new DOMPoint(x,y).matrixTransform(inverse.multiply(g.getScreenCTM()));
      return visuals.unproject(p.x,p.y);
    }
    const puck=point($('dribble')),feet={},gaps={},rings=[];
    for(const {g,id} of actors){
      feet[id]=point(g);
      if(g.firstElementChild.getAttribute('opacity')==='1')rings.push(id);
      const blade=g.querySelector('.iw-blade');
      if(blade){const [x,y]=point(blade,36,3);gaps[id]=Math.hypot(x-puck[0],y-puck[1])}
    }
    frames.push({puck,feet,gaps,rings,kind:$('ice').dataset.play,
      intact:actors.length===12&&$('figures').children.length===12&&actors.every(({g})=>g.parentNode===$('figures'))});
    raf=requestAnimationFrame(sample);
  }
  sample();window.finishTrace=()=>{cancelAnimationFrame(raf);return frames};
}

function geometry(frames,sender,receiver){
  const start=frames[0],end=frames.at(-1);
  assert.deepEqual(start.rings,[sender]);assert.deepEqual(end.rings,[receiver]);
  assert.ok(start.gaps[sender]<.1&&end.gaps[receiver]<.1,'missing contact at blade');
  let gap=Infinity,lane=Infinity;
  for(const frame of frames){
    assert.ok(frame.intact);
    const points=[];
    for(const [id,p] of Object.entries(frame.feet)){
      for(const q of points)gap=Math.min(gap,distance(p,q));
      if(+id!==sender&&+id!==receiver)lane=Math.min(lane,distance(frame.puck,p));
      points.push(p);
    }
  }
  return {gap,lane,travel:distance(start.puck,end.puck),skate:distance(start.feet[receiver],end.feet[receiver])};
}

async function run(browser,{seed,prefix,zone,episode}){
  const page=await browser.newPage({hasTouch:true,viewport:{width:1024,height:768},reducedMotion:'no-preference'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('iceWords.hok.pilot.v1')));
  const now=new Date('2025-01-01T00:00:00Z');
  try{
    await page.clock.install({time:now});await page.clock.pauseAt(new Date(+now+60000));
    await page.goto(site);await page.waitForSelector('#hokBoard[open]');
    // Exercise a partial phrase as well as a partial word, never an atomic choice.
    if(prefix.length===6)await page.selectOption('#hokTheme',{label:'Глагол to be'});
    await page.evaluate(seed=>{
      const random=crypto.getRandomValues;
      try{crypto.getRandomValues=a=>{a[0]=seed;return a};$('hokGo').click()}
      finally{crypto.getRandomValues=random}
    },seed);
    await page.waitForSelector('#figures .iw-blade');
    async function answer(wrong=false){
      const before=await read(),n=before.answers.length;
      await input.answer(page,{wrong,ms:160});
      for(let i=0;i<32;i++){
        assert.deepEqual(errors,[]);
        if(await page.evaluate(n=>!busy&&current===n,n+1))break;
        await page.clock.runFor(160);assert.ok(i<31,'input stalled');
      }
      const after=await read();
      assert.equal(after.answers.length,n+1);assert.equal(after.state.done,n+1);
      assert.deepEqual(after.answers[n],{wrong:wrong?1:0,hint:false});
      return after;
    }
    for(const key of prefix)await answer(key==='x');
    const before=await read(),n=prefix.length,word=before.cards[n][1];
    assert.equal(before.state.ice.possession,'home');assert.equal(before.losses,0);
    assert.ok(word.length>1);
    const part=before.cards[n][3]?.kind===4?word.split(' ')[0]+' ':word[0];
    assert.ok(part.length<word.length);
    if(part.endsWith(' '))await page.locator('#activities').getByRole('button',{name:part.trim(),exact:true}).first().tap();
    else await page.keyboard.press(part);
    await page.clock.runFor(4800);
    assert.equal((await read()).losses,0);
    await page.clock.runFor(1650);
    const lost=await read(),ice=lost.state.ice;
    assert.equal(lost.losses,1);assert.equal(ice.possession,'away');assert.equal(ice.zone,zone);
    assert.equal(lost.state.done,n);assert.deepEqual(lost.answers,before.answers);
    assert.equal(lost.draft.typed,part);
    const expected=complete(lost.state);
    await page.reload();await page.waitForSelector('#figures .iw-blade');
    const resumed=await read();
    assert.deepEqual(resumed.state,lost.state);assert.deepEqual(resumed.draft,lost.draft);
    assert.deepEqual(await page.evaluate(()=>[current,queue[current][1],typed]),[n,word,part]);
    await page.clock.runFor(200);
    await page.evaluate(traceRink);
    const result=await answer(),frames=await page.evaluate(()=>finishTrace());
    const recovered=result.state.ice,id=recovered.puck.owner;
    assert.equal(result.losses,1);assert.equal(recovered.kind,'intercept');
    assert.equal(recovered.possession,'home');assert.equal(recovered.episode,episode);
    assert.deepEqual(recovered,expected.ice);
    assert.equal(id,episode===12?9:episode===14?4:ice.challenged);
    const metrics=geometry(frames,ice.puck.owner,id);
    console.log(browser.browserType().name(),zone,seed,prefix,episode||'support',metrics);
    if(episode){
      assert.ok(metrics.gap>=53.99&&metrics.lane>=31.99,'blocked reclaim lane');
      assert.ok(metrics.travel>=47.99&&metrics.skate>=35.99,'static recovery');
    }else assert.equal(id,3,'do not replace the challenged winger');
    const slot=zone==='rival';
    if(slot){
      const x=recovered.players[id][0];
      assert.ok(x>=510&&x<655);
      assert.match(await page.locator('#status').textContent(),/Бросай/);
    }
    if(episode===14||slot)await page.evaluate(traceRink);
    const next=await answer();
    assert.equal(next.losses,1);
    if(slot){
      const follow=await page.evaluate(()=>finishTrace());
      assert.equal(follow.find(f=>f.kind!=='intercept')?.kind,'shot');
      assert.ok(follow.every(f=>f.intact));
    }else if(episode===14){
      assert.equal(next.state.ice.kind,'pass');assert.equal(next.state.ice.puck.owner,9);
      const onward=geometry(await page.evaluate(()=>finishTrace()),4,9);
      console.log(browser.browserType().name(),zone,'release',onward);
      assert.ok(onward.gap>=53.99&&onward.lane>=31.99,'blocked return pass');
    }
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
}
(async()=>{
  const cases=[find('+','middle',12),find('+','middle',14),find('+++','rival',12),
    find('xx+x++','own',12),find('xx+x++','own',14),{seed:1,prefix:'xx++++',zone:'own'}];
  for(const engine of [chromium,webkit]){
    const browser=await engine.launch();
    try{for(const c of cases){
      try{await run(browser,c)}catch(e){console.error(engine.name(),c,e);process.exitCode=1}
    }}finally{await browser.close()}
  }
})();
