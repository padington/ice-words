// node tests/browser/hok-cross-live.cjs [index.html or site URL]
'use strict';
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {chromium,webkit}=require('playwright');
const {answer,prefix}=require('../helpers/hok-input.cjs');
const site=new URL(process.argv[2]||require.resolve('../../index.html'),pathToFileURL(process.cwd()+'/'));
site.search='?play&debug&hok';

// Measure the physical toe, not the idle anchor (36,3). Face the attacking
// direction in X, but leave the rink's Y and the observed lane unchanged.
function observe({id,dir,custom}){
  const team=[...$('figures').children];
  const actor=team.find(g=>+g.querySelector('.iw-number').textContent===id);
  const blade=actor.querySelector('.iw-blade'),disk=$('dribble');
  const boots=[...actor.querySelectorAll('.iw-foot path,.iw-lead path')];
  if(custom)visuals.fitStick(actor,2);
  const kit=!!blade.querySelector('.iw-custom path');
  if(kit!==custom||!boots.length||team.length!==12)throw Error('wrong rig');
  const hands=[['glove',-20,-27],['grip',16,-9]].map(([k,x,y])=>{
    const node=actor.querySelector('.iw-'+k);
    return {node,initial:node.getAttribute('transform'),centre:new DOMPoint(x,y)};
  });
  const four=team.find(g=>+g.querySelector('.iw-number').textContent===4);
  window.originalHands=()=>hands.every(h=>h.initial===h.node.getAttribute('transform'));
  const start=performance.now(),rows=[];
  function sample(){
    const pm=disk.getScreenCTM(),bm=blade.getScreenCTM(),inv=$('ice').getScreenCTM().inverse();
    const m=pm.inverse().multiply(bm),tip=new DOMPoint(kit?51:47,-1).matrixTransform(m);
    const anchor=new DOMPoint(36,3).matrixTransform(m);
    const pos=node=>{const p=inv.multiply(node.getScreenCTM());return visuals.unproject(p.e,p.f)};
    const boot=boots.some(n=>{
      const p=new DOMPoint(pm.e,pm.f).matrixTransform(n.getScreenCTM().inverse());
      return (getComputedStyle(n).fill!=='none'&&n.isPointInFill(p))||n.isPointInStroke(p);
    });
    const solid=hands.every(({node,centre})=>{
      const hand=node.getScreenCTM(),local=actor.getScreenCTM().inverse().multiply(hand);
      const p=centre.matrixTransform(hand),q=centre.matrixTransform(bm);
      return Math.abs(Math.hypot(local.a,local.b)-1)<.001&&Math.hypot(p.x-q.x,p.y-q.y)<.001;
    });
    const behindFour=!!(actor.compareDocumentPosition(four)&Node.DOCUMENT_POSITION_FOLLOWING);
    rows.push({solid,behindFour,ms:performance.now()-start,x:dir*tip.x,y:tip.y,lane:pos(disk)[1]-pos(actor)[1],
      boot,gap:Math.hypot(anchor.x,anchor.y),ready:!busy,phase:PuckEngine.snapshot().phase,
      stable:blade.isConnected&&disk===$('dribble')&&team.every(g=>g.isConnected)});
  }
  sample();
  window.traceCross=()=>{
    function frame(){sample();if(busy&&rows.length<60)requestAnimationFrame(frame)}
    requestAnimationFrame(frame);return rows;
  };
}

async function run(browser,[seed,mask,id,side,kind='cross'],mode){
  const reduced=mode==='reduced',fast=mode==='fast',custom=mode==='kit';
  const page=await browser.newPage({hasTouch:true,viewport:{width:1024,height:768},reducedMotion:reduced?'reduce':'no-preference'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('iceWords.hok.pilot.v1')));
  async function gate(n){
    for(let i=0;i<40;i++){
      if(await page.evaluate(n=>!busy&&current===n&&!$('hokBoard').open,n))return;
      await page.clock.runFor(128);
    }
    throw Error('not ready '+n);
  }
  try{
    const now=Date.UTC(2026,11,31),n=mask.length;
    await page.clock.install({time:now});await page.clock.pauseAt(now+60000);
    await page.goto(site.href);await page.waitForSelector('#hokBoard[open]');
    if(process.env.SHA)assert.equal(await page.locator('meta[name=release]').getAttribute('content'),process.env.SHA);
    await page.selectOption('#hokTheme',{label:'Экипировка'});
    await page.evaluate(seed=>{
      const old=crypto.getRandomValues;
      try{crypto.getRandomValues=a=>{a[0]=seed;return a};$('hokGo').click()}finally{crypto.getRandomValues=old}
    },seed);await gate(0);
    for(let i=0;i<n-1;i++){await answer(page,{wrong:mask[i]==='x',ms:42});await gate(i+1)}
    let entry=await prefix(page,{wrong:mask.at(-1)==='x',ms:fast?0:47});
    if(!fast)await page.clock.runFor(165);
    const before=await read();assert.equal(before.seed,seed);assert.equal(before.draft.typed,entry.expected);
    assert.equal(before.state.ice.puck.owner,id);
    if(custom){
      await page.tap('#cupExit');await page.reload();await gate(n-1);
      const restored=await read();assert.deepEqual(restored.state,before.state);assert.equal(restored.draft.typed,entry.expected);
      entry=await prefix(page,{ms:0});
    }
    const stamp=await page.evaluateHandle(()=>{const s={};requestAnimationFrame(t=>s.t=t);return s});
    await page.clock.runFor(16);const lag=await stamp.evaluate(s=>performance.now()-s.t);
    await page.clock.runFor(((custom?25:16)-lag)%16);
    await page.evaluate(observe,{id,dir:id===9?1:-1,custom});await entry.finish();
    const trace=await page.evaluateHandle(()=>window.traceCross());
    if(mode==='interrupt'){
      await page.clock.runFor(224);await page.tap('#cupExit');
      assert.ok(await page.evaluate(()=>originalHands()),'cancel leaked a grip');
      await page.tap('#hokGo');await gate(n);
    }else{
      await page.clock.runFor(800);const rows=await trace.jsonValue(),end=rows.at(-1);
      assert.ok(end.ready&&end.gap<.001&&rows[0].gap<.001);
      assert.equal(end.ms,(reduced?176:672)+(custom?7:0));
      assert.ok(rows.every(r=>r.stable&&!r.boot&&(!r.ms||r.phase==='carry')));
      assert.ok(await page.evaluate(()=>originalHands()),'finish leaked a grip');
      if(kind==='cross'&&!reduced){
        assert.ok(rows.every(r=>r.solid),'compressed or detached gloves');
        if(seed===2)assert.ok(rows.every(r=>r.behindFour),'stick above No. 4');
      }
      const lane=Math.max(...rows.map(r=>side*(r.lane-rows[0].lane)));
      const first=rows.findIndex(r=>side*r.y < -8),last=rows.findLastIndex(r=>side*r.y>8);
      const swap=first>=0&&last>first&&rows.slice(first,last).some(r=>Math.abs(r.y)<4&&r.x< -15);
      console.log(browser.browserType().name(),seed,mask,mode,kind,{swap,lane,ms:end.ms});
      if(kind==='cross'&&!reduced){
        assert.ok(lane>8&&lane<12&&Math.abs(end.lane-rows[0].lane)<1);
        assert.ok(swap,'toe did not change sides behind the puck');
      }else assert.ok(!swap&&rows.every(r=>Math.abs(r.lane-rows[0].lane)<1),'unexpected cross');
    }
    const after=await read();assert.equal(after.answers.length,n);assert.equal(after.losses,0);
    assert.deepEqual(after.state.score,before.state.score);assert.equal(after.state.ice.puck.owner,id);
    await answer(page,{ms:42});await gate(n+1);assert.equal((await read()).answers.length,n+1);
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
}
(async()=>{
  for(const engine of [webkit,chromium]){
    const b=await engine.launch();
    try{
      for(const row of [[1,'++',9,-1],[1,'xx',8,-1],[2,'xx++',9,1],[72,'xx++xx',8,1]]){
        for(const mode of ['typed','fast','kit','reduced','interrupt'])await run(b,row,mode);
      }
      await run(b,[1,'+++',9,1,'short'],'typed');await run(b,[17,'xxx',8,-1,'long'],'typed');
    }finally{await b.close()}
  }
})();
