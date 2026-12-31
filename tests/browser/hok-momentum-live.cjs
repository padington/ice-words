'use strict';
// Real SVG positions, not frame destinations. Seek may fall between RAFs. Compare the first
// and last full 16 ms intervals, skipping partial frames.
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {chromium,webkit}=require('playwright');
const {answer,prefix}=require('../helpers/hok-input.cjs');
const site=new URL(process.argv[2]||pathToFileURL(require.resolve('../../index.html')));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function observe(move){
  if(move){
    const range=$('wtRange');
    if(+range.value===move)$('wtReplay').click();
    else {range.value=move;range.dispatchEvent(new Event('input'))}
  }
  const g=[...$('figures').children].find(g=>g.querySelector('.iw-number').textContent===(move>=24?'4':'9'));
  const rows=[];let frame;
  function read(){
    const m=g.getScreenCTM(),p=$('ice').getScreenCTM().inverse().multiply(m);
    const [x,y]=visuals.unproject(p.e,p.f);
    const angle=leg=>m.inverse().multiply(g.querySelector('.iw-'+leg).getScreenCTM()).b;
    rows.push({x,y,lift:angle('foot')-angle('lead')});
    frame=requestAnimationFrame(read);
  }
  read();window.stopTrace=()=>{cancelAnimationFrame(frame);return rows};
}
async function run(engine){
  const browser=await engine.launch();
  try{
    const page=await browser.newPage({hasTouch:true}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    const time=Date.UTC(2026,0,1);await page.clock.install({time});await page.clock.pauseAt(time+60000);
    const wait=ms=>page.clock.runFor(ms);
    const trace=async ms=>{await wait(ms);return page.evaluate(()=>stopTrace())};
    site.search='?play&debug&watch&match=2&move=2';await page.goto(site.href);
    await page.waitForSelector('#wtReplay');await wait(960);
    let last,leg;
    for(const move of [2,3,5,6,24,25]){
      await page.evaluate(observe,move);const rows=await trace(960);
      await page.evaluate(observe,move);assert.deepEqual(await trace(960),rows);
      if(move===3||move===6||move===25)assert.ok(dist(last,rows[0])<.01);
      last=rows.at(-1);
      const speed=rows.slice(1).map((r,i)=>dist(r,rows[i]));
      const peak=Math.max(...speed),mid=move<4?23:16;
      if(move<4){
        assert.ok(peak<6&&speed[1]>2&&speed[45]>2,`wrap ${move}: ${speed}`);
        assert.ok(Math.min(...rows.map(r=>r.lift))<-.2&&Math.max(...rows.map(r=>r.lift))>.2);
      }else if(move>=24){
        // #196: two consecutive curved carries by No. 4, one push each.
        assert.ok(speed[1]>1&&speed[30]>1&&peak<5);
        const push=rows.reduce((a,b)=>Math.abs(a.lift)>Math.abs(b.lift)?a:b).lift;
        assert.ok(Math.abs(push)>.2);
        if(move===25)assert.ok(push*leg<0,'same leg restarted after the checkpoint');
        leg=push;
      }else{
        assert.ok(Math.min(...speed.slice(mid-2,mid+2))>.75*peak,`switch ${move}: ${speed}`);
      }
      console.log(engine.name(),browser.version(),'2/'+move,{first:speed[1],middle:speed[mid],peak,last:speed[move<4?45:30]});
    }
    site.search='?play&debug&hok';await page.goto(site.href);await page.waitForSelector('#hokBoard[open]');
    await page.selectOption('#hokTheme',{label:'Экипировка'});
    await page.evaluate(()=>{
      const old=crypto.getRandomValues;
      try{crypto.getRandomValues=a=>{a[0]=2;return a};$('hokGo').click()}finally{crypto.getRandomValues=old}
    });
    const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('iceWords.hok.pilot.v1')));
    await page.waitForSelector('#figures .iw-skater');await wait(64);
    await answer(page);await wait(1200);
    const before=await read();assert.equal(before.state.done,1);
    const {expected}=await prefix(page,{ms:120});assert.ok(expected);
    await wait(192);await page.evaluate(observe);
    const rest=await trace(400);assert.ok(rest.every(r=>dist(r,rest[0])<.01&&Math.abs(r.lift)<.01));
    assert.deepEqual((await read()).state,before.state);
    await page.reload();await page.waitForSelector('#figures .iw-skater');await wait(240);
    const restored=await read();assert.equal(restored.draft.typed,expected);assert.deepEqual(restored.state,before.state);
    await page.evaluate(observe);await answer(page);const finish=await trace(960);
    const after=await read();assert.equal(after.state.done,2);assert.equal(after.state.ice.rim.k,0);
    assert.deepEqual(after.state.score,before.state.score);assert.equal(after.losses,0);
    assert.ok(dist(finish.at(-1),{x:550,y:138})<.01&&finish.slice(1).every((r,i)=>dist(r,finish[i])<8));
    await answer(page);await wait(960);const fast=await read();
    assert.equal(fast.state.done,3);assert.equal(fast.state.ice.rim.k,1);assert.equal(fast.losses,0);
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
}
(async()=>{for(const engine of [chromium,webkit])await run(engine)})().catch(e=>{console.error(e);process.exitCode=1});
