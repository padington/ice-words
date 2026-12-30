// node tests/browser/hok-cycle-live.cjs [checkout root]; OUT=existing-directory for rink PNGs.
'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {webkit}=require('playwright');
const root=path.resolve(process.argv[2]||path.join(__dirname,'../..'));
const site=pathToFileURL(path.join(root,'index.html')).href+'?play&debug&hok';
const flow=require(path.join(root,'hok-flow.js')).hokFlow();
const phases=['pass','carry','pass','carry','shot'];

// Search ordinary answer sequences, allowing one change of possession on
// the way into the episode. Never write a checkpoint into the browser.
function find(away,intercept){
  let best;
  for(let seed=1;seed<=120;seed++)for(let flip=-1;flip<8;flip++){
    let state=flow.open(1,undefined,seed);
    for(let index=0;index<(best?.start??14);index++){
      const wrong=away!==(index===flip);
      const {next}=flow.complete(state,{period:1,index,wrong,hint:false});
      if((!intercept||state.ice.puck.owner===(away?8:9))&&next.route==='point'&&next.build===1&&next.ice.direction===(away?-1:1)&&
         (state.ice.kind==='intercept')===intercept && flip<index){
        best={seed,flip,start:index,owner:state.ice.puck.owner,point:next.ice.puck.owner};
        break;
      }
      state=next;
    }
  }
  assert.ok(best,`missing natural point entry away=${away}, intercept=${intercept}`);
  return best;
}

function record(){
  const by=id=>document.getElementById(id),ice=by('ice'),figures=by('figures'),rubber=by('dribble');
  const roster=[...figures.children].map(g=>({g,id:Number(g.querySelector('.iw-number').textContent),
    head:g.querySelector('.iw-head'),blade:g.querySelector('.iw-blade')}));
  const pt=(g,x=0,y=0)=>new DOMPoint(x,y).matrixTransform(g.getScreenCTM());
  const frames=[];let raf;
  function sample(){
    const inv=ice.getScreenCTM().inverse();
    const rink=p=>{const q=p.matrixTransform(inv);return visuals.unproject(q.x,q.y)};
    const p=pt(rubber),snap=PuckEngine.snapshot(),xy=rink(p),feet={},gaps={},rings=[],heads=[];
    let clearance=Infinity;
    for(const {g,id,head,blade} of roster){
      const [x,y]=rink(pt(g));
      for(const [u,v] of Object.values(feet))clearance=Math.min(clearance,Math.hypot(x-u,y-v));
      feet[id]=[x,y];
      if(g.firstElementChild.getAttribute('opacity')==='1')rings.push(id);
      const q=pt(blade,36,3);gaps[id]=Math.hypot(q.x-p.x,q.y-p.y);
      const h=p.matrixTransform(head.getScreenCTM().inverse());
      if(Math.hypot(h.x,h.y)<20)heads.push(id);
    }
    const front=!!(figures.compareDocumentPosition(by('disk'))&Node.DOCUMENT_POSITION_FOLLOWING);
    frames.push({xy,feet,gaps,rings,heads,front,clearance,phase:snap.phase,z:snap.z||0,kind:ice.dataset.play,
      intact:figures.children.length===12&&roster.every(({g})=>g.parentNode===figures)&&ice.querySelectorAll('#disk').length===1});
    raf=requestAnimationFrame(sample);
  }
  sample();window.stopPointTrace=()=>{cancelAnimationFrame(raf);return frames};
}

async function check(browser,away,intercept,breakUp=false){
  const {seed,start,flip,owner,point}=find(away,intercept),dir=away?-1:1;
  const name=[away?'away':'home',intercept?'recovery':'attack',breakUp?'cut':'finish'].join('-');
  const page=await browser.newPage({viewport:{width:1024,height:768},reducedMotion:'no-preference'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('iceWords.hok.pilot.v1')));
  const capture=async tag=>{
    if(process.env.OUT)await page.screenshot({clip:await page.locator('#ice').boundingBox(),path:path.join(process.env.OUT,`${name}-${tag}.png`)});
  };
  const now=new Date('2025-01-01T00:00:00Z');
  await page.clock.install({time:now});await page.clock.pauseAt(new Date(+now+60000));
  await page.goto(site);await page.waitForSelector('#hokBoard[open]');
  await page.evaluate(seed=>{
    const original=crypto.getRandomValues;
    try{crypto.getRandomValues=a=>{a[0]=seed;return a};document.getElementById('hokGo').click()}
    finally{crypto.getRandomValues=original}
  },seed);
  await page.waitForSelector('#figures .iw-skater');await page.clock.runFor(64);
  const stops=[];let samples=0,minGap=Infinity,screened=0;
  for(let index=0;index<=start+(breakUp?3:4);index++){
    const game=await read(),word=game.cards[index][1],step=index-start;
    const wrong=away!==(index===flip || (breakUp&&step>=2));
    const before=game.state.ice;
    assert.equal(game.seed,seed);assert.equal(game.answers.length,index);
    if(step===0)assert.equal(before.kind==='intercept',intercept);
    const watch=step>=0 || (intercept&&step===-1);
    if(watch){
      assert.equal(await page.locator('#status').textContent(),flow.task(game.state));
      await page.evaluate(record);
    }
    if(wrong)await page.keyboard.press(word.startsWith('x')?'z':'x');
    for(const c of word.slice(0,-1))await page.keyboard.press(c);
    await page.clock.runFor(176);
    const draft=await read();assert.equal(draft.draft.typed,word.slice(0,-1));
    assert.deepEqual(draft.state,game.state);
    await page.keyboard.press(word.at(-1));
    const next=await read();assert.equal(next.answers.length,index+1);assert.equal(next.losses,0);
    for(let k=0;k<40;k++){
      await page.clock.runFor(144);
      if(watch && k===1)await capture(`${step}-moving`);
      if(await page.evaluate(i=>!busy&&current===i+1,index))break;
      assert.ok(k<39,'keyboard did not unlock');
    }
    if(!watch)continue;
    const frames=await page.evaluate(()=>stopPointTrace()),last=frames.at(-1),after=next.state.ice;
    if(step===-1 || (breakUp&&step>=2)){
      // Actual contact on recovery and the first live answer after the cut.
      assert.ok(frames.every(f=>f.intact));
      assert.equal(last.kind,after.kind);
      if(after.puck.anchor==='blade'){
        assert.deepEqual(last.rings,[after.puck.owner]);assert.ok(last.gaps[after.puck.owner]<1);
      }
      await capture(step+'-settled');
      if(step===-1){
        assert.equal(after.kind,'intercept');assert.equal(after.puck.owner,owner);
        continue;
      }
      assert.notEqual(next.state.route,'point');assert.equal(next.state.plan,null);
      if(step===2){
        assert.equal(after.kind,'intercept');assert.notEqual(after.possession,before.possession);
      }else assert.notEqual(after.kind,'intercept','stuck in turnover loop');
      continue;
    }
    const trace=step===4?frames.slice(0,frames.findIndex(f=>f.kind==='shot')+1):frames;
    assert.ok(trace.length>10,`${name} ${step}: missing motion`);
    samples+=trace.length;minGap=Math.min(minGap,...trace.map(f=>f.clearance));
    screened+=trace.filter(f=>f.heads.length).length;
    assert.ok(trace.every(f=>f.intact&&!f.z&&!(f.front&&f.heads.length)),`${name} ${step}: lost player or puck over head`);
    assert.ok(trace.every(f=>f.clearance>=53.99),`${name} ${step}: players too close ${minGap}`);
    assert.ok(trace[0].gaps[before.puck.owner]<1);
    if(step===4){
      assert.ok(trace.some(f=>f.phase==='shot'&&!f.rings.length));
      assert.equal(next.state.plan,null);continue;
    }
    await capture(`${step}-settled`);
    assert.equal(next.state.route,'point');assert.equal(next.state.build,step+1);
    const receiver=step<2?point:owner;
    assert.equal(after.kind,phases[step]);assert.equal(last.kind,after.kind);
    assert.deepEqual(after.puck,{owner:receiver,anchor:'blade'});
    assert.deepEqual(last.rings,[receiver]);assert.ok(last.gaps[receiver]<1);
    if(step%2===0){
      assert.ok(trace.some(f=>f.phase==='pass'&&!f.rings.length));
      assert.ok(trace.some(f=>f.phase==='receive'&&f.gaps[receiver]<1));
    }else assert.ok(trace.every(f=>f.rings.length===1&&f.rings[0]===receiver));
    for(const [id,[x,y]] of Object.entries(after.players)){
      const [u,v]=last.feet[id];assert.ok(Math.hypot(x-u,y-v)<.1);
    }
    stops.push(last);
  }
  assert.ok(Math.abs(stops[1].xy[0]-(away?229:571))<6);
  assert.ok(dir*(stops[1].feet[owner][0]-stops[0].feet[owner][0])>15);
  if(!breakUp)assert.ok(dir*(stops[3].feet[owner][0]-stops[2].feet[owner][0])>20);
  assert.deepEqual(errors,[]);
  console.log(name,{seed,start,flip,owner,point,samples,minGap,screened,blue:stops[1].xy[0]});
  await page.close();
}
(async()=>{
  const browser=await webkit.launch();
  try{for(const away of [false,true]){
    await check(browser,away,false);await check(browser,away,true);await check(browser,away,false,true);
  }}finally{await browser.close()}
})();
