// node tests/browser/hok-response.cjs [site-root]; optional OUT=existing-directory
'use strict';
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const {prefix}=require('../helpers/hok-input.cjs');
const url=(process.argv[2]||require('node:url').pathToFileURL(require.resolve('../../index.html')).href)+'?play&debug&hok';

function observe({goalie,field}){
  const team=[...$('figures').children];
  const actor=id=>team.find(g=>+g.querySelector('.iw-number').textContent===id);
  const goalieNode=actor(goalie),skater=actor(field),disk=$('dribble');
  const angle=(g,key)=>{
    const joint=g.querySelector('.iw-'+key);
    const m=joint.parentNode.getCTM().inverse().multiply(joint.getCTM());
    return Math.atan2(m.b,m.a)*180/Math.PI;
  };
  const frames=[];
  function sample(){
    const m=disk.getScreenCTM();
    const distance=(g,key,x,y)=>{
      const p=new DOMPoint(x,y).matrixTransform(g.querySelector('.iw-'+key).getScreenCTM());
      return Math.hypot(m.e-p.x,m.f-p.y);
    };
    frames.push({phase:PuckEngine.snapshot().phase,play:$('ice').dataset.play,x:m.e,y:m.f,
      blade:distance(skater,'blade',36,3),mitt:distance(goalieNode,'mitt',31,-15),
      stick:angle(skater,'stick'),body:angle(skater,'core'),pad:angle(goalieNode,'right-pad'),
      glove:angle(goalieNode,'mitt'),core:angle(goalieNode,'core')});
    raf=requestAnimationFrame(sample);
  }
  let raf;sample();
  window.finishTrace=()=>{cancelAnimationFrame(raf);return {frames,intact:team.length===12&&team.every(g=>g.isConnected)}};
}
async function check(b,seed,reduced,concede=false){
  const p=await b.newPage({viewport:{width:1024,height:768},hasTouch:true,reducedMotion:reduced?'reduce':'no-preference'});
  const engine=b.browserType().name(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  const away=seed===7,goal=seed===1||concede;
  const last=away?(goal?5:6):(goal?4:5);
  const read=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('iceWords.hok.pilot.v1')));
  try{
    const now=new Date('2025-01-01T00:00:00Z');
    await p.clock.install({time:now});await p.clock.pauseAt(new Date(+now+60000));
    await p.goto(url);await p.waitForSelector('#hokBoard[open]');
    await p.evaluate(seed=>{
      const draw=crypto.getRandomValues;
      try{crypto.getRandomValues=a=>{a[0]=seed;return a};$('hokGo').click()}finally{crypto.getRandomValues=draw}
    },seed);
    await p.waitForSelector('#figures .iw-skater');
    for(let n=1;n<=last;n++){
      const before=await read();
      const {expected,finish}=await prefix(p,{wrong:away&&(n<=4||concede)});
      await p.clock.runFor(176);
      assert.equal((await read()).draft.typed,expected);
      const outlet=n===last&&!goal, shot=n===4, miss=n===last&&goal;
      const field=outlet?(away?4:5):shot?before.state.ice.puck.owner:5;
      if(shot||miss||outlet)await p.evaluate(observe,{goalie:away?1:31,field});
      await finish();
      for(let j=0;j<50;j++){
        await p.clock.runFor(64);
        if(process.env.OUT&&!reduced&&(shot||outlet||miss)&&[0,1,2,4,5,6,9,11,16].includes(j)){
          const file=`${engine}-${seed}-${concede?'against':'play'}-${n}-${(j+1)*64}.png`;
          await p.screenshot({path:require('node:path').join(process.env.OUT,file),clip:await p.locator('#ice').boundingBox()});
        }
        if(await p.evaluate(n=>!busy&&current===n,n))break;
      }
      assert.deepEqual(errors,[]);assert.equal(await p.evaluate(()=>current),n);
      const after=await read();assert.equal(after.answers.length,n);assert.equal(after.losses,0);
      if(!shot&&!outlet&&!miss)continue;
      const {frames:r,intact}=await p.evaluate(()=>finishTrace());assert.ok(intact);
      const peak=(key,frames=r)=>Math.max(...frames.map(f=>Math.abs(f[key])));
      const first=r.findIndex(f=>f.phase==='shot');
      if(shot){
        assert.ok(first>0);
        const stroke=r.slice(0,first+10);
        const back=Math.max(...stroke.map(f=>f.stick)),follow=Math.min(...stroke.map(f=>f.stick));
        console.log(engine,seed,n,reduced,'shot',back,follow,'gap',r[first].blade);
        assert.ok(peak('pad',r.slice(0,first))<.01,'keeper gives away the result');
        if(!reduced){
          assert.ok(back>33&&follow< -43,'ordinary shot replaced by a pass');
          assert.ok(r[first].blade<.05,'release misses the blade');
        }else assert.ok(peak('stick',stroke)<1);
      }
      if(miss){
        assert.equal(after.state.score[away?'away':'home'],1);
        const net=r.filter(f=>f.phase==='goal');assert.ok(net.length);
        console.log(engine,seed,n,reduced,'goal',peak('pad',net),peak('core',net),peak('glove',net));
        if(!reduced)assert.ok(peak('pad',net)>55&&peak('core',net)>12&&peak('glove',net)>15);
        else assert.ok(peak('pad',net)<.01);
        assert.ok(peak('pad',r.slice(-2))<.01,'reaction did not reset');
      }
      if(outlet){
        assert.equal(before.state.ice.puck.anchor,'mitt');assert.equal(after.state.ice.puck.owner,field);
        assert.deepEqual(after.state.score,before.state.score);
        const flight=r.findIndex(f=>f.phase==='pass'),received=r.filter(f=>f.phase==='receive');
        assert.ok(flight>0&&received.length&&r.at(-1).blade<1);
        const give=Math.max(...received.map(f=>f.stick));
        console.log(engine,seed,n,reduced,'outlet',r[0].glove,r[flight].glove,received[0].stick,give,peak('blade',received));
        if(!reduced){
          assert.ok(r[flight].glove-r[0].glove>30&&peak('mitt',r.slice(0,flight))<1);
          assert.ok(received[0].stick< -4&&give>3&&peak('body',received)>2,'no cushioning');
          assert.ok(peak('blade',received)<1&&Math.abs(r.at(-1).stick)<.01);
        }else assert.ok(peak('stick',received)<1);
      }
    }
  }finally{await p.close()}
}
(async()=>{
  for(const engine of [chromium,webkit]){
    const b=await engine.launch();
    try{for(const reduced of [false,true]){
      for(const seed of [20,1,7])await check(b,seed,reduced);
      await check(b,7,reduced,true);
    }}finally{await b.close()}
  }
})();
