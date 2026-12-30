// node tests/browser/hok-one-touch-live.cjs [site URL or index.html]
'use strict';
const assert=require('node:assert/strict');
const {prefix}=require('../helpers/hok-input.cjs');
const {chromium,webkit}=require('playwright');
const {pathToFileURL}=require('node:url');
const url=new URL(process.argv[2]||require.resolve('../../index.html'),pathToFileURL(process.cwd()+'/'));
url.search='?play&debug&hok';

function record(shirt){
  const by=id=>document.getElementById(id),team=[...by('figures').children];
  const shooter=team.find(g=>+g.querySelector('.iw-number').textContent===shirt);
  const blade=shooter.querySelector('.iw-blade'),stick=shooter.querySelector('.iw-stick');
  const disc=by('dribble').querySelector('use'),top=by('plainPuck').querySelector('ellipse');
  const line=blade.querySelector('.iw-standard path');
  const points=Array.from({length:65},(_,i)=>line.getPointAtLength(line.getTotalLength()*i/64));
  points.push(...[[19,-5],[24,-2],[30,2],[34,2.8],[38,2.4],[41,1.8],[44,.3],[47,-1]].map(([x,y])=>new DOMPoint(x,y)));
  const frames=[];let raf;
  function tick(){
    const p=disc.getScreenCTM(),b=blade.getScreenCTM(),m=p.inverse().multiply(b);
    const tip=new DOMPoint(36,3).matrixTransform(b),s=new DOMMatrix(getComputedStyle(stick).transform);
    frames.push({kind:by('ice').dataset.play,phase:PuckEngine.snapshot().phase,x:p.e,y:p.f,
      gap:Math.hypot(tip.x-p.e,tip.y-p.f),angle:Math.atan2(s.b,s.a)*180/Math.PI,
      hit:points.some(q=>top.isPointInFill(q.matrixTransform(m)))});
    raf=requestAnimationFrame(tick);
  }
  tick();window.finishTouchTrace=()=>{
    cancelAnimationFrame(raf);
    if(team.length!==12||team.some(g=>!g.isConnected))throw Error('lost the live team');
    return frames;
  };
}
async function check(browser,reduced,seed,shirt,concede=false){
  const away=seed>100;
  const p=await browser.newPage({hasTouch:true,viewport:{width:1024,height:768},reducedMotion:reduced?'reduce':'no-preference'});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  const read=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('iceWords.hok.pilot.v1')));
  async function ready(index){
    for(let i=0;i<40;i++){
      if(await p.evaluate(i=>!busy&&current===i&&!document.getElementById('hokBoard').open,index))return;
      await p.clock.runFor(96);
    }
    throw Error('stalled at '+index);
  }
  try{
    const now=Date.UTC(2026,9,10);await p.clock.install({time:now});await p.clock.pauseAt(now+60000);
    await p.goto(url.href);await p.waitForSelector('#hokBoard[open]');
    await p.selectOption('#hokTheme',{label:'Экипировка'});
    await p.evaluate(seed=>{
      const random=crypto.getRandomValues;
      try{crypto.getRandomValues=a=>{a[0]=seed;return a};document.getElementById('hokGo').click()}
      finally{crypto.getRandomValues=random}
    },seed);
    await ready(0);
    for(let i=0;i<6;i++){
      const {finish}=await prefix(p,{wrong:away,ms:62});await p.clock.runFor(176);
      if(i===5){
        const s=await read();assert.equal(s.seed,seed);assert.equal(s.state.ice.puck.owner,shirt);
        assert.match(await p.innerText('#status'),/в касание/i);
        await p.evaluate(record,shirt);
      }
      await finish();await ready(i+1);
    }
    if(away)await p.clock.runFor(1472);
    const rows=await p.evaluate(()=>finishTouchTrace());
    const launch=rows.findIndex(f=>f.phase==='shot'),stop=rows.findIndex(f=>f.kind==='shot');
    assert.ok(launch>0&&stop>launch,'missing flight');
    const flight=rows.slice(launch,stop),free=flight.filter(f=>!f.hit);
    console.log(browser.browserType().name(),reduced,seed,shirt,concede,free.length,flight.length,rows[stop].gap);
    assert.ok(!rows[stop].hit&&rows[stop].gap>16,'blade covers the stopped puck');
    if(reduced)assert.ok(free.length>=1,'reduced shot never separated');
    else{
      assert.ok(rows[launch].gap<.05,'no release contact');
      assert.ok(Math.max(...rows.slice(0,launch).map(f=>f.angle))>24,'pass instead of shot');
      assert.ok(free.length>=6&&flight.slice(-5).every(f=>!f.hit),'no distinct free flight');
      assert.ok(Math.abs(free[0].x-free.at(-1).x)>5,'no progress after release');
    }
    const saved=await read();assert.equal(saved.answers.length,6);assert.equal(saved.losses,0);
    if(away){
      assert.equal(saved.state.ice.puck.owner,null);assert.equal(saved.state.ice.kind,'shot');
      assert.ok(rows.slice(stop).every(f=>!f.hit&&f.kind==='shot'));
      await p.reload();await ready(6);assert.deepEqual(await read(),saved);
      await p.evaluate(record,shirt);
      const {finish}=await prefix(p,{wrong:concede,ms:62});await p.clock.runFor(176);
      const restored=await p.evaluate(()=>finishTouchTrace());
      assert.ok(restored.every(f=>!f.hit&&Math.abs(f.angle-rows[stop].angle)<.1&&Math.hypot(f.x-rows[stop].x,f.y-rows[stop].y)<.1),'drift on reload/input');
      assert.deepEqual((await read()).state,saved.state);
      await finish();await ready(7);
      const end=await read();assert.equal(end.answers.length,7);
      assert.equal(end.state.score.away,saved.state.score.away+Number(concede));
      assert.equal(end.state.ice.kind,concede?'faceoff':'save');
    }else assert.ok(rows.some(f=>f.kind==='goal'));
    assert.deepEqual(errors,[]);
  }finally{await p.close()}
}
(async()=>{
  for(const engine of [chromium,webkit]){
    const browser=await engine.launch();
    try{for(const reduced of [false,true])for(const c of [[128,8],[150,5],[150,5,true],[33,9],[72,4]])await check(browser,reduced,...c)}
    finally{await browser.close()}
  }
})();
