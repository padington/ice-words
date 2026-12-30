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

// Search natural entries with the same successful word completion as hok-match.
// Select the recovered puck by position, not by the action under test.
function find(away,intercept){
  let best;
  for(let seed=1;seed<=120;seed++){
    let state=flow.open(1,undefined,seed);
    for(let index=0;index<(best?.start??14);index++){
      const {ice}=state,owner=ice.puck.owner;
      if(intercept && !ice.rim && owner===9 && flow.steal(state) &&
         ice.players[owner][0]>=510 && ice.players[owner][0]<655){
        best={seed,start:index+1,owner};break;
      }
      const {next}=flow.complete(state,{period:1,index,wrong:away,hint:false,corrected:true});
      if(!intercept && ice.kind!=='intercept' && next.route==='point' && next.build===1 &&
         next.ice.direction===(away?-1:1)){
        best={seed,start:index,owner,point:next.ice.puck.owner};break;
      }
      state=next;
    }
  }
  assert.ok(best,`missing natural entry away=${away}, intercept=${intercept}`);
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
  const {seed,start,owner,point}=find(away,intercept),dir=away?-1:1;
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
  for(let index=0;index<=start+(intercept?0:breakUp?3:4);index++){
    let game=await read();
    const word=game.cards[index][1],step=index-start;
    const timed=breakUp&&!away&&step>=2;
    // An earlier typo must not break our point attack. Only an actual
    // deadline can interrupt it; their return pass is cut by clean input.
    const wrong=away ? !(breakUp&&step>=2) : !intercept && step===2 && !breakUp;
    let prefix='';
    if(intercept&&step===-1){
      await page.clock.runFor(6400);game=await read();
      assert.equal(game.losses,1);assert.equal(game.state.stolen,true);
    }
    if(timed && step===2){
      assert.equal(game.state.route,'point');assert.equal(game.state.ice.possession,'home');
      assert.equal(game.losses,0);
      prefix=word.slice(0,Math.min(1,word.length-1));
      await page.evaluate(record);
      if(prefix)await page.keyboard.press(prefix);
      await page.clock.runFor(6400);
      const cut=await read(),frames=await page.evaluate(()=>stopPointTrace());
      assert.equal(cut.losses,1);assert.equal(cut.answers.length,index);
      assert.equal(cut.state.done,index);assert.equal(cut.cards[index][1],word);
      assert.equal(cut.draft.typed,prefix);
      assert.equal(cut.state.route,null);assert.equal(cut.state.plan,null);
      assert.equal(cut.state.ice.kind,'intercept');assert.equal(cut.state.ice.possession,'away');
      assert.ok(frames.every(f=>f.intact));
      const last=frames.at(-1),winner=cut.state.ice.puck.owner;
      assert.equal(last.kind,'intercept');assert.deepEqual(last.rings,[winner]);
      assert.ok(last.gaps[winner]<1);
      await capture('timed-steal');game=cut;
    }
    const before=game.state.ice;
    assert.equal(game.seed,seed);assert.equal(game.answers.length,index);
    assert.equal(await page.locator('#progress > i').count(),20);
    assert.equal(await page.locator('#progress > i.hit').count(),index);
    if(step===0)assert.equal(before.kind==='intercept',intercept);
    const watch=step>=0 || (intercept&&step===-1);
    if(watch){
      assert.equal(await page.locator('#status').textContent(),flow.task(game.state));
      await page.evaluate(record);
    }
    if(wrong)await page.keyboard.press(word.startsWith('x')?'z':'x');
    for(const c of word.slice(prefix.length,-1))await page.keyboard.press(c);
    await page.clock.runFor(176);
    const draft=await read();assert.equal(draft.draft.typed,word.slice(0,-1));
    assert.deepEqual(draft.state,game.state);
    await page.keyboard.press(word.at(-1));
    const next=await read();assert.equal(next.answers.length,index+1);assert.equal(next.losses,timed||(intercept&&step>=-1)?1:0);
    assert.equal(next.answers[index].wrong,wrong?1:0);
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
        assert.equal(after.kind,'intercept');assert.equal(after.possession,'home');
        assert.equal(before.possession,'away');
        if(timed)assert.equal(after.puck.owner,point);
      }else {
        assert.notEqual(after.kind,'intercept','stuck in turnover loop');
        if(timed)assert.ok(frames.some(f=>f.kind==='shot'),'shoot immediately after recovering at the blue line');
      }
      continue;
    }
    const shooting=intercept||step===4;
    const trace=shooting?frames.slice(0,frames.findIndex(f=>f.kind==='shot')+1):frames;
    assert.ok(trace.length>10,`${name} ${step}: missing motion`);
    samples+=trace.length;minGap=Math.min(minGap,...trace.map(f=>f.clearance));
    screened+=trace.filter(f=>f.heads.length).length;
    assert.ok(trace.every(f=>f.intact&&!f.z&&!(f.front&&f.heads.length)),`${name} ${step}: lost player or puck over head`);
    assert.ok(trace.every(f=>f.clearance>=53.99),`${name} ${step}: players too close ${minGap}`);
    assert.ok(trace[0].gaps[before.puck.owner]<1);
    if(shooting){
      if(intercept){
        assert.equal(before.possession,'home');
        const x=before.players[owner][0];assert.ok(x>=510 && x<655);
        assert.equal(flow.task(game.state),'Бросай по воротам');
        assert.ok(trace.every(f=>f.kind==='intercept'||f.kind==='shot'),'unexpected setup before shot');
        assert.notEqual(next.state.route,'point');
        await capture('slot-shot');
      }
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
  if(!intercept){
    assert.ok(Math.abs(stops[1].xy[0]-(away?229:571))<6);
    assert.ok(dir*(stops[1].feet[owner][0]-stops[0].feet[owner][0])>15);
    if(!breakUp)assert.ok(dir*(stops[3].feet[owner][0]-stops[2].feet[owner][0])>20);
  }
  assert.deepEqual(errors,[]);
  console.log(name,{seed,start,owner,samples,minGap,screened,...(intercept?{}:{point,blue:stops[1].xy[0]})});
  await page.close();
}
(async()=>{
  const browser=await webkit.launch();
  try{for(const away of [false,true]){
    await check(browser,away,false);await check(browser,away,false,true);
    if(!away)await check(browser,false,true);
  }}finally{await browser.close()}
})();
