// #173: node tests/browser/hok-outlet-live.cjs [checkout root]
'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium,webkit}=require('playwright');
const root=path.resolve(process.argv[2]||path.join(__dirname,'../..'));
const {answer,prefix}=require(path.join(root,'tests/helpers/hok-input.cjs'));
const site=pathToFileURL(path.join(root,'index.html')).href+'?play&debug&hok';
const dist=([x,y],[u,v])=>Math.hypot(x-u,y-v);

// getScreenCTM includes the moving stick and the actual projection. Do not
// infer possession or the path between answers from state coordinates.
function record(){
  const actors=[...$('figures').children].map(g=>({g,id:+g.querySelector('.iw-number').textContent}));
  const frames=[];let raf;
  function sample(){
    const inv=$('ice').getScreenCTM().inverse();
    const point=(g,x=0,y=0)=>{
      const p=new DOMPoint(x,y).matrixTransform(inv.multiply(g.getScreenCTM()));
      return visuals.unproject(p.x,p.y);
    };
    const puck=point($('dribble')),feet={},gaps={},rings=[];
    for(const {g,id} of actors){
      feet[id]=point(g);
      if(g.firstElementChild.getAttribute('opacity')==='1')rings.push(id);
      const joint=g.querySelector(id===1||id===31?'.iw-mitt':'.iw-blade');
      const [x,y]=id===1||id===31?point(joint,31,-15):point(joint,36,3);
      gaps[id]=Math.hypot(x-puck[0],y-puck[1]);
    }
    frames.push({puck,feet,gaps,rings,kind:$('ice').dataset.play,phase:PuckEngine.snapshot().phase,
      intact:actors.length===12&&$('figures').children.length===12&&actors.every(({g})=>g.parentNode===$('figures'))});
    raf=requestAnimationFrame(sample);
  }
  sample();window.sampleCount=()=>frames.length;window.finishTrace=()=>{cancelAnimationFrame(raf);return frames};
}

function contact(frame,ice){
  const id=ice.puck.owner;
  assert.equal(frame.kind,ice.kind);
  assert.deepEqual(frame.rings,id==null?[]:[id]);
  if(id!=null){
    assert.ok(frame.gaps[id]<.1,`#${id} contact ${frame.gaps[id]}`);
    assert.ok(dist(frame.feet[id],ice.players[id])<.1,`#${id} missed landing`);
  }
}

function measure(samples,from,to){
  let gap=Infinity,lane=Infinity,nearest,peak=0;
  for(const [i,f] of samples.entries()){
    assert.ok(f.intact);
    const points=[];
    for(const [id,p] of Object.entries(f.feet)){
      for(const q of points)gap=Math.min(gap,dist(p,q));
      points.push(p);
      if(+id!==from&&+id!==to&&dist(p,f.puck)<lane){lane=dist(p,f.puck);nearest=+id}
    }
    if(i)peak=Math.max(peak,dist(samples[i-1].puck,f.puck));
  }
  return {gap,lane,nearest,peak};
}

async function play(browser,seed,reload){
  const start=seed===540?15:18,short=seed===663;
  const page=await browser.newPage({hasTouch:true,viewport:{width:1024,height:768},reducedMotion:'no-preference'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('iceWords.hok.pilot.v1')));
  async function ready(n){
    for(let i=0;i<36;i++){
      assert.deepEqual(errors,[]);
      if(await page.evaluate(n=>n===20?$('hokBoard').open:!$('hokBoard').open&&!busy&&current===n,n))return;
      await page.clock.runFor(160);
    }
    assert.fail(`stalled at #${n}: ${await page.locator('#hokInfo').textContent()}`);
  }
  const plays=[],stats=[];
  try{
    const now=new Date('2025-01-01T00:00:00Z');
    await page.clock.install({time:now});await page.clock.pauseAt(new Date(+now+60000));
    await page.goto(site);await page.waitForSelector('#hokBoard[open]');
    await page.evaluate(seed=>{
      const random=crypto.getRandomValues;
      try{crypto.getRandomValues=a=>{a[0]=seed;return a};$('hokGo').click()}
      finally{crypto.getRandomValues=random}
    },seed);
    await ready(0);
    for(let n=1;n<=20;n++){
      const i=n-start,watch=i>=0&&i<=4;
      const before=await read();
      assert.equal(before.seed,seed);assert.equal(before.answers.length,n-1);
      assert.equal(await page.locator('#progress > i').count(),20);
      let mark;
      if(watch){
        await page.evaluate(record);
        const partial=await prefix(page,{ms:64});
        assert.equal((await read()).draft.typed,partial.expected);
        mark=await page.evaluate(()=>window.sampleCount());
        await partial.finish();await page.clock.runFor(64);
      }else await answer(page,{ms:64});
      await ready(n);
      const saved=await read(),state=saved.state,ice=state.ice;
      assert.equal(saved.losses,0);assert.equal(state.done,n);assert.equal(saved.answers.length,n);
      assert.deepEqual(saved.answers[n-1],{wrong:0,hint:false});
      if(!watch)continue;
      const frames=await page.evaluate(()=>finishTrace()),a=frames[0],b=frames.at(-1);
      assert.ok(frames.every(f=>f.intact));
      contact(a,before.state.ice);
      const from=before.state.ice.puck.owner,to=ice.puck.owner;
      const kinds=frames.map(f=>f.kind).filter((k,j)=>j&&k!==frames[j-1].kind);
      plays.push([n,from,to,kinds,state.route,state.build]);
      if(i===4){
        assert.equal(from,9);assert.equal(kinds[0],'shot');
        assert.ok(frames.some(f=>f.phase==='shot'&&!f.rings.length));
        continue;
      }
      assert.ok(!kinds.includes('shot'),'premature shot');
      contact(b,ice);
      const metrics=measure(frames,from,to);
      stats.push({n,from,to,...metrics,contact:b.gaps[to]});
      if(i===0){
        assert.equal(from,1);assert.equal(to,4);assert.equal(ice.kind,'outlet');
        assert.equal(ice.players[4][0],245);
      }else if(i===1){
        assert.equal(from,4);assert.equal(to,4);assert.equal(ice.kind,'carry');
        assert.equal(state.route,short?'exitZone':'outlet');assert.equal(state.build,1);
        assert.ok(Math.abs(a.feet[4][0]-245)<.1);
        const skate=dist(a.feet[4],b.feet[4]);
        Object.assign(stats.at(-1),{x:b.feet[4][0],skate,remaining:dist(frames[mark-1].feet[4],b.feet[4])});
        assert.ok(Math.abs(b.feet[4][0]-365)<.1&&skate<=150.1,`#4 displacement ${skate}`);
      }else if(short){
        assert.equal(from,4);assert.equal(to,9);assert.equal(ice.kind,'whistle');
        assert.deepEqual(kinds,['pass','whistle']);
      }else if(i===2){
        assert.equal(from,4);assert.equal(to,7);assert.equal(ice.kind,'pass');
      }else{
        assert.equal(from,plays[i-1][2]);assert.equal(to,9);assert.equal(ice.kind,'pass');
      }
      if(from!==to){
        assert.ok(frames.some(f=>f.phase==='pass'&&!f.rings.length),'missing flight');
        assert.ok(frames.some(f=>f.phase==='receive'&&f.gaps[to]<1),'missing blade reception');
      }
      if(reload&&n<20&&i<=3){
        const task=await page.locator('#status').textContent();
        await page.reload();await ready(n);
        const resumed=await read();
        assert.deepEqual(resumed.state,state);assert.deepEqual(resumed.answers,saved.answers);
        assert.equal(await page.locator('#status').textContent(),task);
        assert.equal(await page.evaluate(()=>queue[current][1]),saved.cards[n][1]);
      }
    }
    assert.match(await page.locator('#hokInfo').textContent(),/Самостоятельно: 20 из 20/);
    assert.deepEqual(errors,[]);
    for(const m of stats){
      assert.ok(m.gap>=53.99,`#${m.n} skaters ${m.gap}`);
      assert.ok(m.lane>=31.99,`#${m.n} puck near #${m.nearest}: ${m.lane}`);
    }
    return plays;
  }finally{
    console.log(browser.browserType().name(),seed,reload?'reload':'direct',JSON.stringify(stats,(_,v)=>typeof v==='number'?+v.toFixed(3):v));
    await page.close();
  }
}
(async()=>{
  for(const engine of [chromium,webkit]){
    const browser=await engine.launch();
    try{for(const seed of [540,663]){
      let direct;
      for(const reload of [false,true])try{
        const plays=await play(browser,seed,reload);
        if(reload)assert.deepEqual(plays,direct);else direct=plays;
      }catch(e){console.error(engine.name(),seed,reload,e);process.exitCode=1}
    }}finally{await browser.close()}
  }
})();
