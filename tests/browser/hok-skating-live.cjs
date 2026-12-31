'use strict';
// Real keys/taps and the spectator's seek. Inject only the initial deal seed.
const assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const {prefix}=require('../helpers/hok-input.cjs');
const {pathToFileURL}=require('node:url');
const site=new URL(process.argv[2]||pathToFileURL(require.resolve('../../index.html')));
const distance=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);
function observe(){
  const roster=[...$('figures').children].map(g=>[g,Number(g.querySelector('.iw-number').textContent)]);
  const frames=[];let raf;
  function sample(){
    const inv=$('ice').getScreenCTM().inverse();
    function point(node,x=0,y=0){
      const p=new DOMPoint(x,y).matrixTransform(inv.multiply(node.getScreenCTM()));
      return visuals.unproject(p.x,p.y);
    }
    const feet={},gap={},disk=point($('dribble'));
    let min=Infinity;
    for(const [g,id] of roster){
      const p=point(g),blade=g.querySelector('.iw-blade');
      for(const [x,y] of Object.values(feet))min=Math.min(min,Math.hypot(x-p[0],y-p[1]));
      feet[id]=p;
      if(blade){const [x,y]=point(blade,36,3);gap[id]=Math.hypot(x-disk[0],y-disk[1])}
    }
    frames.push({feet,min,gap,phase:PuckEngine.snapshot()?.phase,play:$('ice').dataset.play,
      intact:roster.length===12&&roster.every(([g])=>g.parentNode===$('figures'))&&$('figures').children.length===12});
    raf=requestAnimationFrame(sample);
  }
  sample();window.stopRecording=()=>{cancelAnimationFrame(raf);return frames};
}
function check(frames,from,to){
  assert.ok(frames.length>15&&frames.every(f=>f.intact));
  let jump=0;
  const min=Math.min(...frames.map(f=>f.min));
  for(let i=1;i<frames.length;i++)for(const id in frames[i].feet)
    jump=Math.max(jump,distance(frames[i-1].feet[id],frames[i].feet[id]));
  assert.ok(min>53.99,`clearance ${min}`);assert.ok(jump<16,`jump ${jump}`);
  assert.ok(frames[0].gap[from]<.1&&frames.at(-1).gap[to]<.1);
  if(from!==to){
    const pass=frames.filter(f=>f.phase==='pass');
    assert.ok(pass.length>10&&pass.some(f=>f.gap[from]<.1),'no release contact');
    assert.ok(frames.some(f=>f.phase==='receive'&&f.gap[to]<.1),'no catch');
  }
  const curves={};
  for(const [id,[x,y]] of Object.entries(frames[0].feet)){
    const [u,v]=frames.at(-1).feet[id],dx=u-x,dy=v-y;
    const depth=Math.max(...frames.map(f=>{
      const [a,b]=f.feet[id];
      const t=Math.max(0,Math.min(1,((a-x)*dx+(b-y)*dy)/(dx*dx+dy*dy||1)));
      return Math.hypot(a-x-t*dx,b-y-t*dy);
    }));
    if(depth>=10)curves[id]=+depth.toFixed(1);
  }
  return {min,jump,curves};
}
async function run(engine){
  const browser=await engine.launch();
  try{
    const page=await browser.newPage({hasTouch:true,viewport:{width:1024,height:768}});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    const time=Date.UTC(2026,0,1);await page.clock.install({time});await page.clock.pauseAt(time+60000);
    const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('iceWords.hok.pilot.v1')).state);
    for(const [seed,wrong,count] of [[16,false,3],[39,true,2],[1,false,2]]){
      site.search='?play&debug&hok';await page.goto(site.href);await page.waitForSelector('#hokBoard[open]');
      await page.evaluate(seed=>{
        const old=crypto.getRandomValues;
        try{crypto.getRandomValues=a=>{a[0]=seed;return a};$('hokGo').click()}finally{crypto.getRandomValues=old}
      },seed);
      await page.waitForSelector('#figures .iw-skater');await page.clock.runFor(80);
      for(let i=0;i<=count;i++){
        const before=await read();assert.equal(before.done,i);
        if(i){assert.ok(before.skate);await page.evaluate(observe)}
        const {finish}=await prefix(page,{wrong,ms:45});await page.clock.runFor(160);await finish();
        await page.clock.runFor(1100);
        if(i){
          const after=await read(),frames=await page.evaluate(()=>stopRecording());
          assert.equal(after.done,i+1);assert.equal(after.build,i);
          const report=check(frames,before.ice.puck.owner,after.ice.puck.owner);
          for(const id in after.ice.players)assert.ok(distance(frames.at(-1).feet[id],after.ice.players[id])<.1);
          console.log(engine.name(),seed,i,after.route,report);
          if(seed===16&&i===1){
            await page.reload();await page.waitForSelector('#figures .iw-skater');
            assert.deepEqual(await read(),after);
          }
        }
      }
      if(seed===16){
        const broken=await page.evaluate(()=>{
          const key='iceWords.hok.pilot.v1',game=JSON.parse(localStorage.getItem(key));
          game.state.skate.frames[1].puck.owner=31;
          localStorage.setItem(key,JSON.stringify(game));return game.state;
        });
        await page.reload();await page.waitForSelector('#hokBoard[open]');
        assert.match(await page.locator('#hokBoard').textContent(),/не перезаписано/i);
        assert.deepEqual(await read(),broken);
      }
      await page.evaluate(()=>localStorage.removeItem('iceWords.hok.pilot.v1'));
    }
    for(const move of [10,15,16]){
      site.search='?play&debug&watch&match=2&move='+move;await page.goto(site.href);await page.waitForSelector('#figures .iw-skater');
      await page.evaluate(observe);await page.clock.runFor(1200);
      const frames=await page.evaluate(()=>stopRecording());
      if(move===10){
        check(frames,8,8);
        const mid=frames.find(f=>f.feet[8][0]<frames[0].feet[8][0]-24);
        const shifts=Object.entries(frames[0].feet).filter(([id])=>!['1','31','8'].includes(id))
          .map(([id,[x]])=>Math.round(mid.feet[id][0]-x));
        for(const [id,[x]] of Object.entries(frames[0].feet))if(!['1','31','8'].includes(id))
          assert.ok(Math.abs(frames.at(-1).feet[id][0]-x+84)<.1);
        assert.equal(new Set(shifts).size,5);console.log(engine.name(),'2/10',shifts);
      }else{
        const pair=move===15?[9,4]:[4,9];
        const report=check(frames,...pair);
        assert.deepEqual(Object.keys(report.curves),move===15?['9']:['2','4']);
        console.log(engine.name(),'2/'+move,report);
        // Sample every RAF offset, including a catch just before a paint.
        // No skater may repay the rounded contact in one double step.
        for(let offset=0;offset<16;offset++){
          await page.evaluate(()=>$('wtReplay').click());await page.evaluate(observe);
          await page.clock.runFor(961);
          const replay=await page.evaluate(()=>stopRecording());
          const {jump}=check(replay,...pair);
          assert.ok(jump<12,'2/'+move+' RAF '+offset+' jump '+jump);
        }
      }
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
}
(async()=>{for(const engine of [chromium,webkit])await run(engine)})();
