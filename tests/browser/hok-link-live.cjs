// #159: node tests/browser/hok-link-live.cjs [checkout root]
'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium,webkit}=require('playwright');
const root=path.resolve(process.argv[2]||path.join(__dirname,'../..'));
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
  sample();window.finishLink=()=>{cancelAnimationFrame(raf);return frames};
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

async function play(browser,seed,reload){
  const page=await browser.newPage({viewport:{width:1024,height:768},reducedMotion:'no-preference'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('iceWords.hok.pilot.v1')));
  const now=new Date('2025-01-01T00:00:00Z');
  const plays=[];
  try{
    await page.clock.install({time:now});await page.clock.pauseAt(new Date(+now+60000));
    await page.goto(site);await page.waitForSelector('#hokBoard[open]');
    await page.evaluate(seed=>{
      const random=crypto.getRandomValues;
      try{crypto.getRandomValues=a=>{a[0]=seed;return a};$('hokGo').click()}
      finally{crypto.getRandomValues=random}
    },seed);
    await page.waitForSelector('#figures .iw-blade');
    for(let n=1;n<=14;n++){
      const game=await read(),word=game.cards[n-1][1],before=game.state.ice;
      assert.equal(game.seed,seed);assert.equal(game.state.done,n-1);
      assert.equal(await page.locator('#progress > i').count(),20);
      if(n>=11)await page.evaluate(record);
      if(n===8)await page.keyboard.press(word[0]==='x'?'z':'x');
      for(const c of word){await page.keyboard.press(c);await page.clock.runFor(120)}
      for(let j=0;j<32;j++){
        assert.deepEqual(errors,[]);
        if(await page.evaluate(n=>!busy&&current===n,n))break;
        await page.clock.runFor(160);assert.ok(j<31,`stalled at #${n}`);
      }
      const saved=await read(),s=saved.state,ice=s.ice;
      assert.equal(saved.answers.length,n);assert.equal(saved.losses,0);
      assert.deepEqual(saved.answers[n-1],{wrong:n===8?1:0,hint:false});
      if(n===9||n===10)assert.equal(s.plan?.episode,14);
      if(n<11)continue;
      const frames=await page.evaluate(()=>finishLink()),first=frames[0],last=frames.at(-1);
      assert.ok(frames.every(f=>f.intact));contact(first,before);contact(last,ice);
      const from=before.puck.owner,to=ice.puck.owner;
      if(ice.kind==='pass'){
        assert.notEqual(from,to);
        assert.ok(frames.some(f=>f.phase==='pass'&&!f.rings.length),'no puck in flight');
        assert.ok(frames.some(f=>f.phase==='receive'&&f.gaps[to]<1),'missing reception');
      }
      if(ice.kind==='carry')assert.equal(from,to);
      const kind=frames.some(f=>f.kind==='shot')?'shot':ice.kind;
      const gap=Math.min(...frames.map(f=>dist(f.feet[8],f.feet[9])));
      const lane=Math.min(...frames.map(f=>dist(f.puck,f.feet[8])));
      let other=Infinity,nearest,shirtGap=Infinity;
      for(const f of frames){
        const points=[];
        for(const [id,feet] of Object.entries(f.feet)){
          for(const p of points)shirtGap=Math.min(shirtGap,dist(feet,p));
          points.push(feet);
          if(+id===from||+id===to)continue;
          const d=dist(f.puck,feet);
          if(d<other){other=d;nearest=+id}
        }
      }
      const four=Math.min(...frames.map(f=>dist(f.puck,f.feet[4])));
      plays.push({n,kind,from,to,route:s.route,build:s.build,gap,lane,four,other,nearest,shirtGap,blade:last.gaps[to]});
      if(n===11){
        assert.equal(kind,'pass');assert.equal(from,4);assert.equal(to,9);
        assert.equal(ice.possession,'home');
        if(reload){
          await page.reload();await page.waitForSelector('#figures .iw-blade');
          const resumed=await read();
          assert.deepEqual(resumed.state,s);assert.deepEqual(resumed.answers,saved.answers);
          assert.deepEqual(await page.evaluate(()=>[current,queue[current][1]]),[11,saved.cards[11][1]]);
        }
      }
    }
    return plays;
  }finally{await page.close()}
}

function verify(plays,seed){
  const route=seed===6?'switch':'wall';
  const owners=seed===6?[4,9,3,4,9]:[4,9,7,9,9];
  for(const [i,p] of plays.entries()){
    assert.equal(p.from,owners[i]);assert.equal(p.to,owners[i+1]);
    assert.equal(p.kind,p.from===p.to?'carry':'pass');
    if(i){assert.equal(p.route,route);assert.equal(p.build,i)}
    assert.ok(p.gap>=53.99 && p.shirtGap>=53.99,'#'+p.n+' skater collision');
    assert.ok(p.other>=31.99,'#'+p.n+' puck near #'+p.nearest+': '+p.other);
  }
}
(async()=>{
  for(const engine of [chromium,webkit]){
    const browser=await engine.launch();
    try{for(const seed of [6,9]){
      let direct;
      for(const reload of [false,true])try{
        const plays=await play(browser,seed,reload);
        console.log(engine.name(),seed,reload?'reload':'direct',JSON.stringify(plays,(_,v)=>typeof v==='number'?+v.toFixed(4):v));
        const path=plays.map(({n,kind,from,to,route,build})=>({n,kind,from,to,route,build}));
        if(reload)assert.deepEqual(path,direct);else direct=path;
        verify(plays,seed);
      }catch(e){console.error(engine.name(),seed,reload,e.message);process.exitCode=1}
    }}finally{await browser.close()}
  }
})();
