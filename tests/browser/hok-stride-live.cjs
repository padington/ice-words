// node tests/browser/hok-stride-live.cjs [URL] — independent feet, not independent routes.
'use strict';
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {chromium,webkit}=require('playwright');
const {answer,prefix}=require('../helpers/hok-input.cjs');
const site=new URL(process.argv[2]||require.resolve('../../index.html'),pathToFileURL(process.cwd()+'/'));
// Seed, moment, contact players, and pilot input where applicable.
const cases=[[1,8,[9],'xxx+++xx'],[2,10,[8],'++xTxxxx+x+'],[2,25,[4]],
  [9,54,[4]],[144,12,[9,4],'xx++xx++xTxxx'],[2,6,[9]]];

function observe(){
  const actors=[...$('figures').children];
  if(actors.length!==12)throw Error('missing team');
  const field=actors.filter(g=>!g.querySelector('.iw-mitt')).map(g=>({
    id:+g.querySelector('.iw-number').textContent,g,
    nodes:['body','foot','lead','core'].map(k=>g.querySelector('.iw-'+k))
  }));
  const start=performance.now(),rows=[];
  let raf;
  function read(){
    const ice=$('ice').getScreenCTM().inverse();
    const point=m=>visuals.unproject(m.e,m.f);
    const skaters={};
    for(const {g,id,nodes} of field){
      if(!g.isConnected)throw Error('replaced skater');
      const m=g.getScreenCTM(),inv=m.inverse();
      const [body,foot,lead,core]=nodes.map(n=>inv.multiply(n.getScreenCTM()));
      const angle=n=>Math.atan2(n.b,n.a*Math.sign(body.a))*180/Math.PI;
      skaters[id]={p:point(ice.multiply(m)),dip:body.f,tilt:angle(core),
        feet:[angle(foot),angle(lead)],support:Math.min(Math.abs(foot.f),Math.abs(lead.f))};
    }
    rows.push({ms:performance.now()-start,skaters,puck:point(ice.multiply($('dribble').getScreenCTM()))});
    raf=requestAnimationFrame(read);
  }
  read();window.finishStride=()=>{cancelAnimationFrame(raf);return rows};
}
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
function check(rows,game,move,rate,reduced,contacts){
  const id=`${game}/${move} ${rate}×`,last=rows.at(-1);
  assert.equal(Object.keys(last.skaters).length,10);
  const free=Object.keys(last.skaters).filter(i=>!contacts.includes(+i));
  const dips=[],pushes=[],starts=[],half=[],tilts=[];
  for(const key of free){
    const samples=rows.map(r=>r.skaters[key]);
    const lengths=samples.map(s=>dist(s.p,samples[0].p));
    const d=samples.map(s=>s.dip),leg=samples.map(s=>Math.max(...s.feet.map(Math.abs)));
    const peak=a=>rows[a.indexOf(Math.max(...a))].ms*rate;
    assert.ok(samples.every(s=>s.support<.001),id+' lost supporting edge '+key);
    assert.ok(Math.abs(d.at(-1))<.001&&leg.at(-1)<.001,id+' failed to settle');
    if(reduced){assert.ok(Math.max(...leg,...d)<.001);continue}
    if(lengths.at(-1)<20)continue;
    assert.ok(Math.max(...leg)>.5&&Math.max(...d)>.1,id+' frozen '+key);
    // Normalize onset to the skater's own amplitude; scaling one shared
    // animation cannot pass the onset or peak checks.
    starts.push(rows[d.findIndex(x=>x>.1*Math.max(...d))].ms*rate);
    dips.push(peak(d));pushes.push(peak(leg));
    half.push(rows[lengths.findIndex(v=>v>=lengths.at(-1)/2)].ms*rate);
    tilts.push(samples.map(s=>s.tilt));
    if(lengths.at(-1)>180){
      const delta=Math.max(...samples.slice(1).flatMap((s,i)=>s.feet.map((v,j)=>Math.abs(v-samples[i].feet[j]))));
      assert.ok(Math.max(...leg)>10&&delta<8,id+' rapid or missing long push '+key+' '+delta);
    }
  }
  if(reduced)return;
  const span=a=>Math.max(...a)-Math.min(...a);
  console.log(id,'moving/start/dip/foot/route half',dips.length,span(starts),span(dips),span(pushes),span(half));
  assert.ok(dips.length>=7&&span(starts)>=64&&span(dips)>=80&&span(pushes)>=64,id+' synchronized');
  for(let i=0;i<tilts.length;i++)for(let j=0;j<i;j++){
    assert.ok(tilts[i].some((x,k)=>Math.abs(x-tilts[j][k])>.05),id+' copied lean');
  }
}
async function run(b,[seed,move,contacts,mask],rate=1,reduced=false,pilot=false){
  const page=await b.newPage({hasTouch:true,viewport:{width:1024,height:768},reducedMotion:reduced?'reduce':'no-preference'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const wait=t=>page.clock.runFor(t),read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('iceWords.hok.pilot.v1')));
  async function gate(n){
    for(let i=0;i<48;i++){
      if(await page.evaluate(n=>!busy&&current===n&&!$('hokBoard').open,n))return;
      await wait(128);
    }
    throw Error('stalled '+n);
  }
  try{
    const now=Date.UTC(2026,11,31);await page.clock.install({time:now});await page.clock.pauseAt(now+60000);
    site.search=pilot?'?play&debug&hok':`?play&debug&watch&match=${seed}&move=${move}`;
    await page.goto(site.href);
    if(process.env.SHA)assert.equal(await page.locator('meta[name=release]').getAttribute('content'),process.env.SHA);
    if(pilot){
      await page.waitForSelector('#hokBoard[open]');await page.selectOption('#hokTheme',{label:'Экипировка'});
      await page.evaluate(seed=>{const old=crypto.getRandomValues;
        try{crypto.getRandomValues=a=>{a[0]=seed;return a};$('hokGo').click()}finally{crypto.getRandomValues=old}
      },seed);await gate(0);
      let n=0;
      for(const c of mask.slice(0,-1)){
        if(c==='T'){await wait(6200);await gate(n);assert.equal((await read()).losses,1)}
        else{await answer(page,{wrong:c==='x',ms:48});await gate(++n)}
      }
      const entry=await prefix(page,{wrong:mask.endsWith('x'),ms:48});await wait(176);
      const saved=await read();assert.equal(saved.draft.typed,entry.expected);assert.equal(saved.answers.length,move-1);
      await entry.finish();
    }else{
      await page.selectOption('#wtSpeed',String(rate));await page.tap('#wtReplay');
    }
    await page.evaluate(observe);await wait(880/rate);
    const rows=await page.evaluate(()=>finishStride());check(rows,seed,move,rate,reduced,contacts);
    if(pilot){
      await gate(move);const before=await read();assert.equal(before.answers.length,move);
      await page.tap('#cupExit');await page.reload();await gate(move);assert.deepEqual((await read()).state,before.state);
      await answer(page,{ms:47});await gate(move+1);
    }else{
      assert.equal(await page.textContent('#wtToggle'),'Продолжить');
      assert.equal(await page.inputValue('#wtRange'),String(move));
      if(seed===144&&rate===1){
        const pose=()=>page.evaluate(()=>[...$('figures').children,$('dribble')].map(g=>{
          const m=g.getScreenCTM();return [m.e,m.f,g.querySelector('.iw-body')?.style.transform];
        }));
        const resting=await pose();
        await page.tap('#wtReplay');await wait(288);await page.tap('#wtToggle');
        const paused=await pose();assert.notDeepEqual(paused,resting);
        await wait(640);assert.deepEqual(await pose(),paused);
        await page.tap('#wtReplay');await wait(192);await page.clock.fastForward(432);await wait(320);
        assert.deepEqual(await pose(),resting);
        assert.equal(await page.textContent('#wtToggle'),'Продолжить');
      }
    }
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
}
(async()=>{
  for(const engine of [chromium,webkit]){
    const b=await engine.launch();
    try{
      for(const row of cases){
        for(const rate of [1,.25])await run(b,row,rate);
        if(row[3])await run(b,row,1,false,true);
      }
      await run(b,cases[0],1,true);
    }finally{await b.close()}
  }
})();
