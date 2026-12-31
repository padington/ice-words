// #202: measure local joints on real plays; never infer rhythm from card duration.
'use strict';
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {chromium,webkit}=require('playwright');
const {prefix}=require('../helpers/hok-input.cjs');
const url=process.argv[2]||pathToFileURL(require.resolve('../../index.html')).href;
function observe(ids){
  const players=ids.map(id=>[...$('figures').children].find(g=>+g.querySelector('.iw-number').textContent===id));
  const rows=[];
  let raf;
  function read(){
    const row={phase:PuckEngine.snapshot().phase};
    players.forEach((g,i)=>{
      const angle=k=>{
        const j=g.querySelector('.iw-'+k),m=j.parentNode.getScreenCTM().inverse().multiply(j.getScreenCTM());
        return Math.round(Math.atan2(m.b,m.a)*180/Math.PI);
      };
      row[ids[i]]={stick:angle('stick'),core:angle('core'),foot:angle('foot')};
    });
    rows.push(row);raf=requestAnimationFrame(read);
  }
  read();window.stopTrace=()=>{cancelAnimationFrame(raf);return rows};
}
async function run(engine){
  const b=await engine.launch();
  try{
    const p=await b.newPage({hasTouch:true,viewport:{width:1024,height:768}});
    const errors=[];p.on('pageerror',e=>errors.push(e.message));
    const time=Date.UTC(2026,0,1);await p.clock.install({time});await p.clock.pauseAt(time+60000);
    async function trace(ms){await p.clock.runFor(ms);return p.evaluate(()=>stopTrace())}
    await p.goto(url+'?play&debug&watch&match=2&move=7');await p.waitForSelector('#wtReplay');
    for(const rate of [1,.25]){
      await p.selectOption('#wtSpeed',String(rate));
      for(const move of [7,8]){
        await p.evaluate(n=>{$('wtRange').value=n;$('wtRange').dispatchEvent(new Event('input'))},move);
        await p.evaluate(observe,[9,4]);
        const rows=await trace((move===7?864:448)/rate);
        const ms=16*rate;
        if(move===7){
          const send=rows.map(r=>r[9].stick),receive=rows.filter(r=>r.phase==='receive');
          const swing=(send.indexOf(Math.min(...send))-send.indexOf(Math.max(...send)))*ms;
          assert.ok(swing>=55&&swing<=110,`pass sweep ${swing} ms`);
          assert.ok(Math.max(...send)>=12&&Math.min(...send)<=-17);
          assert.ok(send.slice(Math.ceil(340/ms)).every(a=>!a),'pass follows through like a shot');
          assert.ok(receive[0][4].stick<=-5&&receive.some(r=>r[4].stick>=5&&r[4].core<=-4));
          assert.equal(rows.at(-1)[4].stick,0);
        }else{
          const hold=rows.filter(r=>r.phase==='shot'&&r[4].stick<=-40).length*ms;
          assert.ok(hold>=80,`raised blade only ${hold} ms`);
          assert.ok(rows.some(r=>r[4].stick>=36));
          assert.equal(rows.at(-1)[4].stick,0);
        }
      }
    }
    await p.goto(url+'?play&debug&hok');await p.waitForSelector('#hokBoard[open]');
    await p.evaluate(()=>{
      const old=crypto.getRandomValues;
      try{crypto.getRandomValues=a=>{a[0]=21;return a};$('hokGo').click()}finally{crypto.getRandomValues=old}
    });
    await p.waitForSelector('#figures .iw-skater');await p.clock.runFor(64);
    for(const kind of ['draw','carry','shield','pin','loose']){
      const {finish}=await prefix(p,{ms:64});
      await finish();await p.evaluate(observe,[9,8]);const rows=await trace(1200);
      assert.equal(await p.evaluate(()=>$('ice').dataset.play),kind);
      if(kind==='pin'||kind==='loose'){
        for(const id of [9,8]){
          const samples=rows.map(r=>r[id]);
          if(kind==='pin')assert.ok(samples.some(r=>r.core>=12&&r.foot<=-15),'no brace');
          else assert.ok(samples.some(r=>r.core<=-12&&r.foot>=8),'no recoil');
          assert.deepEqual(samples.at(-1),{core:0,foot:0,stick:0});
        }
      }
    }
    assert.deepEqual(errors,[]);console.log(engine.name(),b.version());
  }finally{await b.close()}
}
(async()=>{for(const engine of [chromium,webkit])await run(engine)})().catch(e=>{console.error(e);process.exitCode=1});
