// node tests/browser/hok-triangle-live.cjs [checkout root]; OUT=existing-directory for screenshots.
'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {webkit}=require('playwright');
const root=path.resolve(process.argv[2]||path.join(__dirname,'../..'));
const site=pathToFileURL(path.join(root,'index.html')).href+'?play&debug&hok';
const flow=require(path.join(root,'hok-flow.js')).hokFlow();
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);

function witnesses(away){
  const found=new Map();
  for(let seed=1;seed<=500&&found.size<2;seed++){
    let state=flow.open(1,undefined,seed);
    for(let index=0;index<2;index++)state=flow.complete(state,{period:1,index,wrong:away,hint:false,corrected:true}).next;
    if(state.route==='triangle'&&!found.has(state.ice.puck.owner))found.set(state.ice.puck.owner,seed);
  }
  assert.equal(found.size,2,'need both natural orders of receivers');
  return found.values();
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

async function run(browser,away,seed){
  const dir=away?-1:1,name=(away?'away':'home')+'-'+seed;
  const page=await browser.newPage({viewport:{width:1024,height:768},reducedMotion:'no-preference'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('iceWords.hok.pilot.v1')));
  const picture=async tag=>{
    if(process.env.OUT)await page.screenshot({clip:await page.locator('#ice').boundingBox(),path:path.join(process.env.OUT,`${name}-${tag}.png`)});
  };
  const now=new Date('2025-01-01T00:00:00Z');
  await page.clock.install({time:now});await page.clock.pauseAt(new Date(+now+60000));
  await page.goto(site);await page.waitForSelector('#hokBoard[open]');
  // Seed only the initial draw. Every ownership change comes from the keyboard.
  await page.evaluate(seed=>{
    const old=crypto.getRandomValues;
    try{crypto.getRandomValues=a=>{a[0]=seed;return a};document.getElementById('hokGo').click()}
    finally{crypto.getRandomValues=old}
  },seed);
  await page.waitForSelector('#figures .iw-skater');await page.clock.runFor(64);
  const owners=[],stops=[],passes=[];
  let samples=0,gap=Infinity,screened=0,bend=0,maxStep=0;
  for(let index=0;index<=4;index++){
    const game=await read(),word=game.cards[index][1],before=game.state.ice;
    assert.equal(game.seed,seed);assert.equal(game.answers.length,index);
    assert.equal(await page.locator('#status').textContent(),flow.task(game.state));
    if(index)await page.evaluate(record);
    if(away)await page.keyboard.press(word.startsWith('x')?'z':'x');
    for(const c of word.slice(0,-1)){
      await page.keyboard.press(c);await page.clock.runFor(80);
    }
    await page.clock.runFor(160);
    const draft=await read();assert.equal(draft.draft.typed,word.slice(0,-1));
    assert.deepEqual(draft.state,game.state);
    await page.keyboard.press(word.at(-1));
    const next=await read(),after=next.state.ice;
    assert.equal(next.answers.length,index+1);assert.equal(next.losses,0);
    for(let k=0;k<40;k++){
      await page.clock.runFor(144);
      if(index&&k===1)await picture(index+'-moving');
      if(await page.evaluate(i=>!busy&&current===i+1,index))break;
      assert.ok(k<39,'keyboard did not unlock');
    }
    if(!index){assert.equal(after.kind,'draw');owners.push(after.puck.owner);continue}
    const frames=await page.evaluate(()=>stopPointTrace());
    const trace=index===4?frames.slice(0,frames.findIndex(f=>f.kind==='shot')+1):frames;
    assert.ok(trace.length>15,`${name} missing animation ${index}`);
    const first=trace[0],last=trace.at(-1);
    samples+=trace.length;gap=Math.min(gap,...trace.map(f=>f.clearance));
    screened+=trace.filter(f=>f.heads.length).length;
    assert.ok(trace.every(f=>f.intact&&!f.z),`${name}: missing skater or lifted puck`);
    assert.ok(trace.every(f=>!(f.front&&f.heads.length)),`${name} ${index}: foreground puck on helmet`);
    assert.ok(gap>50,`${name} clearance ${gap}`);
    assert.deepEqual(first.rings,[before.puck.owner]);assert.ok(first.gaps[before.puck.owner]<1);
    if(index===4){
      assert.ok(trace.some(f=>f.phase==='shot'&&!f.rings.length));
      assert.ok(Math.abs(last.xy[0]-(away?146:654))<1);
      assert.equal(next.state.plan,null);assert.notEqual(next.state.route,'triangle');
      break;
    }
    await picture(index+'-settled');
    assert.equal(next.state.route,'triangle');assert.equal(next.state.build,index);
    assert.equal(after.kind,'pass');assert.equal(last.kind,'pass');assert.equal(after.direction,dir);
    const receiver=after.puck.owner;
    assert.equal(after.puck.anchor,'blade');assert.notEqual(receiver,before.puck.owner);
    assert.deepEqual(last.rings,[receiver]);assert.ok(last.gaps[receiver]<1);
    const flight=trace.filter(f=>f.phase==='pass'&&!f.rings.length);
    assert.ok(flight.length>=12);
    assert.ok(trace.some(f=>f.phase==='receive'&&f.gaps[receiver]<1));
    const length=distance(flight[0].xy,last.xy);
    assert.ok(length>48,`${name}: short pass ${length}`);
    passes.push(Math.round(length));
    owners.push(receiver);
    // Independent visible positions, not cached plan data. A straight chord
    // between stops has zero perpendicular deviation for every skater.
    for(const [id,b] of Object.entries(last.feet)){
      const a=first.feet[id],d=distance(a,b);
      assert.ok(distance(b,after.players[id])<.1);
      assert.ok(d>.01,`${name}: frozen shirt ${id}`);
      for(let k=1;k<trace.length;k++){
        const p=trace[k].feet[id];
        maxStep=Math.max(maxStep,distance(p,trace[k-1].feet[id]));
        if(next.state.plan.shirts.includes(Number(id))&&d>20){
          const cross=(p[0]-a[0])*(b[1]-a[1])-(p[1]-a[1])*(b[0]-a[0]);
          bend=Math.max(bend,Math.abs(cross)/d);
        }
      }
    }
    if(index===1)stops.push(first.feet[owners[0]][0]);
    stops.push(last.feet[owners[0]][0]);
  }
  console.log(name,{owners,passes,stops,samples,gap,bend,maxStep,screened});
  assert.equal(new Set(owners.slice(1)).size,3);assert.equal(owners[0],owners[3]);
  assert.ok(dir*(stops[3]-stops[0])>200);
  assert.ok(stops.every((x,i)=>!i||dir*(x-stops[i-1])>0));
  assert.ok(bend>2,'no opening off the chord');assert.ok(maxStep<32,'jump during preview or pass');
  assert.deepEqual(errors,[]);await page.close();
}
(async()=>{
  const browser=await webkit.launch();
  try{for(const away of [false,true])for(const seed of witnesses(away))await run(browser,away,seed)}
  finally{await browser.close()}
})();
