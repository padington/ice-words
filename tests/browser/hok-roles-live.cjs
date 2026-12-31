// node tests/browser/hok-roles-live.cjs [URL]
'use strict';
const assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const {pathToFileURL}=require('node:url');
const {prefix}=require('../helpers/hok-input.cjs');
const site=new URL(process.argv[2]||require.resolve('../../index.html'),pathToFileURL(process.cwd()+'/'));
site.search='?play&debug&hok';
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);

// Watch the projected ice without setting the playhead or replacing the rig.
function observe(){
  const ice=document.getElementById('ice'),figures=document.getElementById('figures');
  const disk=document.getElementById('dribble'),view=ice.getAttribute('viewBox');
  const team=[...figures.children].map(g=>({g,id:+g.querySelector('.iw-number').textContent,
    head:g.querySelector('.iw-head'),blade:g.querySelector('.iw-blade')}));
  const rows=[];let raf;
  function sample(){
    const inv=ice.getScreenCTM().inverse(),p=disk.getScreenCTM(),q=inv.multiply(p);
    const feet={},heads={},gaps={};
    for(const {g,id,head,blade} of team){
      const m=inv.multiply(g.getScreenCTM()),h=head.getScreenCTM().inverse().multiply(p);
      feet[id]=visuals.unproject(m.e,m.f);heads[id]=[h.e,h.f];
      if(blade){
        const tip=new DOMPoint(36,3).matrixTransform(blade.getScreenCTM());
        gaps[id]=Math.hypot(tip.x-p.e,tip.y-p.f);
      }
    }
    rows.push({feet,heads,gaps,puck:visuals.unproject(q.e,q.f),phase:PuckEngine.snapshot().phase,
      intact:team.length===12&&team.every(({g})=>g.parentNode===figures)&&figures.children.length===12&&view===ice.getAttribute('viewBox')});
    raf=requestAnimationFrame(sample);
  }
  sample();window.stopRoles=()=>{cancelAnimationFrame(raf);return rows};
}

// Minimum distance on the relative segment, not just its sampled ends.
function gap(a,b,c,d){
  const x=a[0]-b[0],y=a[1]-b[1],u=c[0]-d[0]-x,v=c[1]-d[1]-y;
  const t=Math.max(0,Math.min(1,-(x*u+y*v)/(u*u+v*v||1)));
  return Math.hypot(x+t*u,y+t*v);
}
function inspect(rows,from,to,mode){
  const first=rows[0],last=rows.at(-1),ids=Object.keys(first.feet).map(Number);
  assert.ok(rows.every(r=>r.intact));assert.ok(last.gaps[to]<.001);
  const off=ids.filter(i=>![1,31,from,to].includes(i)&&distance(first.feet[i],last.feet[i])>10);
  const span=r=>off.map(i=>distance(first.feet[i],r.feet[i])/distance(first.feet[i],last.feet[i]));
  const delta=Math.max(...rows.map(r=>Math.max(...span(r))-Math.min(...span(r))));
  if(mode==='triangle'){assert.ok(delta>.07&&delta<.17);return delta}
  if(mode==='reduced'||mode==='fallback'){assert.ok(delta<.001);return delta}
  assert.ok(mode==='half'?delta>.21&&delta<.24:delta>.42&&delta<.45,'unexpected phase spread '+delta);
  const receive=rows.findIndex((r,i)=>i>0&&r.phase==='receive'&&r.gaps[to]<.001);
  assert.ok(receive>0);
  const coast=off.filter(i=>distance(rows[receive].feet[i],last.feet[i])>.05);
  assert.ok(coast.length>0&&coast.length<=2,'missing coast');
  for(let k=1;k<rows.length;k++){
    const a=rows[k-1],b=rows[k];
    for(const i of off)assert.ok(distance(b.feet[i],last.feet[i])<=distance(a.feet[i],last.feet[i])+.001,'reversed stride');
    if(k>=receive){
      assert.ok(b.gaps[to]<.001,'lost live blade during give');
      for(const i of coast){
        assert.ok(gap(a.heads[i],[0,0],b.heads[i],[0,0])>=20,'head during coast');
        assert.ok(gap(a.feet[i],a.puck,b.feet[i],b.puck)>=32,'puck during coast');
      }
    }
    for(const i of ids)for(const j of ids)if(i<j)
      assert.ok(gap(a.feet[i],a.feet[j],b.feet[i],b.feet[j])>=54,`spacing ${i}/${j}`);
  }
  return delta;
}
async function play(browser,seed,mask,mode,reload,offset){
  const page=await browser.newPage({hasTouch:true,viewport:{width:1024,height:768},reducedMotion:mode==='reduced'?'reduce':'no-preference'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('iceWords.hok.pilot.v1')));
  async function ready(i){
    for(let n=0;n<36;n++){
      if(await page.evaluate(i=>!busy&&current===i&&!document.getElementById('hokBoard').open,i))return;
      await page.clock.runFor(128);
    }
    throw Error('stalled '+i);
  }
  try{
    const now=Date.UTC(2026,11,30);await page.clock.install({time:now});await page.clock.pauseAt(now+60000);
    await page.goto(site.href);await page.waitForSelector('#hokBoard[open]');
    await page.selectOption('#hokTheme',{label:'Экипировка'});
    await page.evaluate(seed=>{
      const old=crypto.getRandomValues;
      try{crypto.getRandomValues=a=>{a[0]=seed;return a};document.getElementById('hokGo').click()}
      finally{crypto.getRandomValues=old}
    },seed);await ready(0);
    for(let i=0;i<mask.length;i++){
      const before=await read(),watch=i===mask.length-1;
      const {finish,expected}=await prefix(page,{wrong:mask[i]==='x',ms:64});await page.clock.runFor(176);
      if(watch){
        if([114,17].includes(seed)||mode==='fallback')assert.ok(expected.length);
        if(reload){
          await page.tap('#cupExit');const saved=await read();await page.reload();
          await page.waitForSelector('#figures .iw-skater');await ready(i);assert.deepEqual(await read(),saved);
          await page.clock.runFor(176);
        }
        const checkpoint=await read();assert.equal(checkpoint.draft.typed,expected);assert.deepEqual(checkpoint.state,before.state);
        const stamp=await page.evaluateHandle(()=>{const s={};requestAnimationFrame(t=>s.t=t);return s});
        await page.clock.runFor(16);
        const elapsed=await stamp.evaluate(s=>performance.now()-s.t);await page.clock.runFor((16+offset-elapsed)%16);
        await page.evaluate(observe);
      }
      await finish();await ready(i+1);assert.deepEqual(errors,[]);
      if(!watch)continue;
      const rows=await page.evaluate(()=>stopRoles()),after=await read();
      assert.equal(after.seed,seed);assert.equal(after.losses,0);assert.equal(after.state.ice.kind,'pass');
      // #196 routes own their timing. These are the remaining ordinary passes.
      assert.ok(!after.state.ice.skating);
      const spread=inspect(rows,before.state.ice.puck.owner,after.state.ice.puck.owner,mode);
      console.log(browser.browserType().name(),seed,mask,mode,reload,offset,spread.toFixed(4));
    }
  }finally{await page.close()}
}
(async()=>{for(const engine of [webkit,chromium]){
  const browser=await engine.launch();
  try{
    for(const [seed,mask,mode] of [[11,'+++','full'],[18,'xxx','full'],[17,'++','full'],[114,'xx+xx+','half'],[4,'xx+xx','fallback']]){
      await play(browser,seed,mask,mode,false,0);await play(browser,seed,mask,mode,true,9);
    }
    for(const [seed,mask] of [[11,'+++'],[18,'xxx']])await play(browser,seed,mask,'reduced',false,0);
    for(const mask of ['+++','++++'])await play(browser,3,mask,'triangle',false,0);
  }finally{await browser.close()}
}})();
