// node tests/browser/hok-breakaway-live.cjs [checkout root]; OUT=existing-directory for visual review.
'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const engine=require('playwright')[process.env.ENGINE||'webkit'];
const {prefix}=require('../helpers/hok-input.cjs');
const root=path.resolve(process.argv[2]||path.join(__dirname,'../..'));
const flow=require(path.join(root,'hockey/match/hok-flow.js')).hokFlow();
const site=pathToFileURL(path.join(root,'index.html')).href+'?play&debug&hok';
const phases=['fake','commit','deke','shot'];

function find(wrong,shirt){
  for(let seed=1;seed<=500;seed++){
    let s=flow.open(1,undefined,seed),start=-1;
    for(let index=0;index<14;index++){
      const turn=flow.complete(s,{period:1,index,wrong,hint:false,corrected:true});
      const frame=turn.frames[0];
      if(frame.kind==='fake' && frame.direction===(wrong?-1:1))start=index;
      if(start>=0 && frame.kind!==phases[index-start])break;
      if(start>=0 && index===start+3 && s.ice.puck.owner===shirt)return {seed,start,owner:s.ice.puck.owner};
      s=turn.next;
    }
  }
  assert.fail('No natural '+(wrong?'away':'home')+' breakaway in '+root);
}

// Measure the rendered rubber and actual joints, not the model's planned anchors.
function record({owner,keeper}){
  const by=id=>document.getElementById(id),ice=by('ice'),rubber=by('dribble');
  const team=[...by('figures').children];
  const shirt=g=>Number(g.querySelector('.iw-number').textContent);
  const player=team.find(g=>shirt(g)===owner),goalie=team.find(g=>shirt(g)===keeper);
  const stick=player.querySelector('.iw-blade');
  const point=(node,x=0,y=0)=>new DOMPoint(x,y).matrixTransform(node.getScreenCTM());
  const bladePath=stick.querySelector((stick.querySelector('.iw-standard').style.display==='none'?'.iw-custom':'.iw-standard')+' path');
  const arc=Array.from({length:49},(_,i)=>bladePath.getPointAtLength(bladePath.getTotalLength()*i/48));
  const faces=[by('plainPuck').querySelector('path'),by('plainPuck').querySelector('ellipse')];
  const frames=[];
  let raf;
  function sample(){
    const p=point(rubber),inv=ice.getScreenCTM().inverse();
    const feet=g=>{const q=point(g).matrixTransform(inv);return visuals.unproject(q.x,q.y)};
    const pose=PuckEngine.snapshot();
    const heads=team.filter(g=>{
      const local=p.matrixTransform(g.querySelector('.iw-head').getScreenCTM().inverse());
      return Math.hypot(local.x,local.y)<20;
    }).map(shirt);
    const local=rubber.getScreenCTM().inverse().multiply(bladePath.getScreenCTM());
    // Require the blade centreline itself inside the actual rubber fill,
    // excluding the shadow and both stroke widths. Rim is diagnostic only.
    const contact=arc.some(q=>faces.some(face=>face.isPointInFill(q.matrixTransform(local))));
    const width=parseFloat(getComputedStyle(bladePath).strokeWidth)*Math.hypot(local.a,local.b)/2;
    const rim=Math.min(...arc.map(q=>{
      const {x,y}=q.matrixTransform(local);
      return (Math.hypot(x/(15.6+width),(y-.7)/(10.6+width))-1)*(10.6+width);
    }));
    const k=goalie.getScreenCTM().inverse().multiply(goalie.querySelector('.iw-body').getScreenCTM());
    const bladeLocal=player.getScreenCTM().inverse().multiply(stick.getScreenCTM());
    const toe=new DOMPoint(47,-1).matrixTransform(bladeLocal);
    frames.push({contact,rim,weight:k.f,toeY:toe.y,toeX:toe.x,kind:ice.dataset.play,phase:pose.phase,z:pose.z||0,heads,
      feet:feet(player),
      intact:team.length===12&&team.every(g=>g.parentNode===by('figures'))&&ice.querySelectorAll('#disk').length===1,
      rings:team.filter(g=>Number(g.firstElementChild.getAttribute('opacity'))===1).map(shirt)});
    raf=requestAnimationFrame(sample);
  }
  sample();window.endEpisodeTrace=()=>{cancelAnimationFrame(raf);return frames};
}

async function run(browser,wrong,shirt){
  const {seed,start,owner}=find(wrong,shirt),dir=wrong?-1:1,keeper=wrong?1:31;
  const page=await browser.newPage({hasTouch:true,viewport:{width:1024,height:768},reducedMotion:'no-preference'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('iceWords.hok.pilot.v1')));
  async function capture(tag){
    if(process.env.OUT)await page.screenshot({clip:await page.locator('#ice').boundingBox(),path:path.join(process.env.OUT,`${dir}-${shirt}-${tag}.png`),timeout:3000});
  }
  const now=new Date('2025-01-01T00:00:00Z');
  await page.clock.install({time:now});await page.clock.pauseAt(new Date(+now+60000));
  await page.goto(site);await page.waitForSelector('#hokBoard[open]');
  // Only seed the draw. No state writes, synthetic game actions or cue injections.
  await page.evaluate(seed=>{
    const orig=crypto.getRandomValues;
    try{crypto.getRandomValues=a=>{a[0]=seed;return a};document.getElementById('hokGo').click()}
    finally{crypto.getRandomValues=orig}
  },seed);
  await page.waitForSelector('#figures .iw-skater');await page.clock.runFor(64);
  const stops=[];let worst=-Infinity;
  for(let index=0;index<=start+3;index++){
    const game=await read(),kind=phases[index-start];
    assert.equal(game.seed,seed);assert.equal(game.answers.length,index);
    if(kind){
      assert.equal(game.state.ice.puck.owner,owner);
      await page.evaluate(record,{owner,keeper});
    }
    const {expected,finish}=await prefix(page,{wrong});
    await page.clock.runFor(176);
    const partial=await read();
    assert.equal(partial.draft.typed,expected);
    assert.equal(partial.draft.wrong,Number(wrong));
    assert.deepEqual(partial.state,game.state);
    await finish();
    const next=await read();assert.equal(next.answers.length,index+1);assert.equal(next.losses,0);
    for(let i=0;i<40;i++){
      await page.clock.runFor(144);
      if(kind && i===1)await capture(kind+'-motion');
      if(await page.evaluate(i=>!busy&&current===i+1,index))break;
      assert.ok(i<39,'animation stalled');
    }
    if(!kind)continue;
    const frames=await page.evaluate(()=>endEpisodeTrace());
    const stop=frames.at(-1),held=kind!=='shot';
    const trace=held?frames:frames.slice(0,frames.findIndex(f=>f.kind==='shot')+1);
    assert.ok(trace.length>10,kind+' not shown');
    const carry=held?trace:trace.slice(0,trace.findIndex(f=>f.phase==='shot'));
    const range=key=>[Math.min(...carry.map(f=>f[key])),Math.max(...carry.map(f=>f[key]))];
    assert.ok(carry.length && carry.every(f=>f.contact),'blade outside rubber: '+kind);
    worst=Math.max(worst,range('rim')[1]);
    console.log({dir,seed,start,owner,kind,samples:trace.length,rim:range('rim'),weight:range('weight'),
      toe:range('toeY'),feet:carry.at(-1).feet,heads:trace.flatMap(f=>f.heads)});
    assert.ok(trace.every(f=>f.intact && !f.z && !f.heads.length),'airborne puck or head overlap');
    if(held){
      await capture(kind);
      assert.equal(next.state.ice.kind,kind);assert.equal(stop.kind,kind);
      assert.deepEqual(next.state.ice.puck,{owner,anchor:'blade'});
      assert.ok(trace.every(f=>f.rings.length===1&&f.rings[0]===owner));
      if(kind==='fake')assert.ok(range('weight')[1]>5&&range('toeY')[1]>9,'no feint or keeper read');
      if(kind==='commit')assert.ok(range('toeY')[0]<-11,'no transfer');
      stops.push(stop);
    }else{
      assert.ok(trace.some(f=>f.phase==='shot' && !f.rings.length));
      const release=stops.at(-1);
      assert.ok(carry.every(f=>Math.hypot(f.toeX-release.toeX,f.toeY-release.toeY)<.1),'second wind-up');
    }
  }
  assert.ok(worst<=0,'visible gap: '+worst);
  assert.deepEqual(errors,[]);await page.close();
}
(async()=>{
  const browser=await engine.launch();
  try{for(const shirt of [9,8,4,5])await run(browser,[8,5].includes(shirt),shirt)}finally{await browser.close()}
})();
