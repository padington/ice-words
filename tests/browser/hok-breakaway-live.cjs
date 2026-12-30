// node tests/browser/hok-breakaway-live.cjs [checkout root]; OUT=existing-directory for visual review.
'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {webkit}=require('playwright');
const root=path.resolve(process.argv[2]||path.join(__dirname,'../..'));
const flow=require(path.join(root,'hok-flow.js')).hokFlow();
const site=pathToFileURL(path.join(root,'index.html')).href+'?play&debug&hok';
const phases=['fake','commit','deke','shot'];

function find(wrong,shirt){
  for(let seed=1;seed<=500;seed++){
    let s=flow.open(1,undefined,seed),start=-1;
    for(let index=0;index<14;index++){
      const turn=flow.complete(s,{period:1,index,wrong,hint:false});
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
  const frames=[];
  let raf;
  function sample(){
    const p=point(rubber),tip=point(stick,36,3),inv=ice.getScreenCTM().inverse();
    const feet=g=>{const q=point(g).matrixTransform(inv);return visuals.unproject(q.x,q.y)};
    const pose=PuckEngine.snapshot();
    const front=!!(by('figures').compareDocumentPosition(by('disk'))&Node.DOCUMENT_POSITION_FOLLOWING);
    const heads=team.filter(g=>{
      const local=p.matrixTransform(g.querySelector('.iw-head').getScreenCTM().inverse());
      return Math.hypot(local.x,local.y)<20;
    }).map(shirt);
    const blade=tip.matrixTransform(player.getScreenCTM().inverse());
    frames.push({kind:ice.dataset.play,phase:pose.phase,z:pose.z||0,front,heads,
      gap:Math.hypot(p.x-tip.x,p.y-tip.y),bladeY:blade.y,rubberY:p.matrixTransform(player.getScreenCTM().inverse()).y,feet:feet(player),keeper:feet(goalie),
      intact:team.length===12&&team.every(g=>g.parentNode===by('figures'))&&ice.querySelectorAll('#disk').length===1,
      rings:team.filter(g=>Number(g.firstElementChild.getAttribute('opacity'))===1).map(shirt)});
    raf=requestAnimationFrame(sample);
  }
  sample();window.endEpisodeTrace=()=>{cancelAnimationFrame(raf);return frames};
}

async function run(browser,wrong,shirt){
  const {seed,start,owner}=find(wrong,shirt),dir=wrong?-1:1,keeper=wrong?1:31;
  const page=await browser.newPage({viewport:{width:1024,height:768},reducedMotion:'no-preference'});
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
  const stops=[];
  for(let index=0;index<=start+3;index++){
    const game=await read(),word=game.cards[index][1],kind=phases[index-start];
    assert.equal(game.seed,seed);assert.equal(game.answers.length,index);
    if(kind){
      assert.equal(game.state.ice.puck.owner,owner);
      await page.evaluate(record,{owner,keeper});
    }
    if(wrong)await page.keyboard.press(word.startsWith('x')?'z':'x');
    for(const c of word.slice(0,-1))await page.keyboard.press(c);
    await page.clock.runFor(176);
    assert.equal((await read()).draft.typed,word.slice(0,-1));
    await page.keyboard.press(word.at(-1));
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
    const maxGap=Math.max(...trace.map(f=>f.gap));
    console.log({dir,seed,start,owner,kind,samples:trace.length,maxGap,feet:stop.feet,keeper:stop.keeper,
      bladeY:[Math.min(...trace.map(f=>f.bladeY)),Math.max(...trace.map(f=>f.bladeY))],
      heads:trace.flatMap(f=>f.heads)});
    assert.ok(trace.every(f=>f.intact && !f.z && !f.heads.length),'airborne puck or head overlap');
    if(held){
      await capture(kind);
      assert.equal(next.state.ice.kind,kind);assert.equal(stop.kind,kind);
      assert.deepEqual(next.state.ice.puck,{owner,anchor:'blade'});
      assert.ok(trace.every(f=>f.rings.length===1&&f.rings[0]===owner));
      // On the false swing only the stick moves away; the rubber stays low.
      assert.ok(stop.gap<1 && trace[0].gap<1,'missing blade contact at checkpoint');
      if(kind==='fake'){
        assert.ok(maxGap>5 && maxGap<36,'missing or excessive backswing');
        assert.ok(trace.every(f=>Math.abs(f.rubberY-3)<5),'rubber followed backswing');
      } else assert.ok(maxGap<1,'rubber detached from blade');
      const reach=Math.max(...trace.map(f=>f.bladeY));
      if(kind==='fake')assert.ok(reach>12,'no visible fake');
      else assert.ok(reach<10,'fake repeated during preview');
      stops.push(stop);
    }else assert.ok(trace.some(f=>f.phase==='shot' && !f.rings.length));
  }
  const [fake,commit,deke]=stops;
  assert.ok((fake.feet[1]-140)*(commit.keeper[1]-140)>0);
  assert.ok((fake.keeper[0]-commit.keeper[0])*dir>15);
  assert.ok((deke.feet[1]-140)*(deke.keeper[1]-140)<0);
  assert.deepEqual(errors,[]);await page.close();
}
(async()=>{
  const browser=await webkit.launch();
  try{for(const shirt of [9,8,4,5])await run(browser,[8,5].includes(shirt),shirt)}finally{await browser.close()}
})();
