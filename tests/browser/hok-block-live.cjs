// node tests/browser/hok-block-live.cjs [site URL or index.html]
'use strict';
const assert=require('node:assert/strict');
const {prefix}=require('../helpers/hok-input.cjs');
const {chromium,webkit}=require('playwright');
const {pathToFileURL}=require('node:url');
const url=new URL(process.argv[2]||require.resolve('../../index.html'),pathToFileURL(process.cwd()+'/'));
url.search='?play&debug&hok';

function watch(sender){
  const ice=document.getElementById('ice'),disk=document.getElementById('dribble');
  const team=[...document.getElementById('figures').children];
  const player=n=>team.find(g=>+g.querySelector('.iw-number').textContent===n);
  const angle=node=>{const m=new DOMMatrix(getComputedStyle(node).transform);return Math.atan2(m.b,m.a)*180/Math.PI};
  const frames=[];
  let raf;
  function tick(){
    const p=disk.getScreenCTM(),actors={};
    for(const id of [4,9,sender]){
      const part=k=>player(id).querySelector('.iw-'+k);
      const tip=new DOMPoint(36,3).matrixTransform(part('blade').getScreenCTM());
      const m=part('body').getScreenCTM().inverse().multiply(part('blade').getScreenCTM());
      const toe=new DOMPoint(47,-1).matrixTransform(disk.querySelector('use').getScreenCTM().inverse().multiply(part('blade').getScreenCTM()));
      actors[id]={edge:Math.hypot(toe.x-13,toe.y+2),blade:Math.atan2(m.b,m.a)*180/Math.PI,gap:Math.hypot(tip.x-p.e,tip.y-p.f),foot:angle(part('foot')),core:angle(part('core')),stick:angle(part('stick'))};
    }
    frames.push({phase:PuckEngine.snapshot().phase,kind:ice.dataset.play,actors});
    raf=requestAnimationFrame(tick);
  }
  tick();window.stopBlockTrace=()=>{
    cancelAnimationFrame(raf);
    if(team.length!==12||team.some(g=>!g.isConnected))throw Error('lost a figure');
    return frames;
  };
}
async function check(browser,reduced,seed,mask,blocker){
  const page=await browser.newPage({hasTouch:true,viewport:{width:1024,height:768},reducedMotion:reduced?'reduce':'no-preference'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('iceWords.hok.pilot.v1')));
  async function ready(index){
    for(let i=0;i<45;i++){
      if(await page.evaluate(i=>!busy&&current===i&&!document.getElementById('hokBoard').open,index))return;
      await page.clock.runFor(96);
    }
    throw Error('stalled at '+index);
  }
  try{
    const now=Date.UTC(2026,9,10);await page.clock.install({time:now});await page.clock.pauseAt(now+60000);
    await page.goto(url.href);await page.waitForSelector('#hokBoard[open]');
    await page.selectOption('#hokTheme',{label:'Экипировка'});
    await page.evaluate(seed=>{
      const random=crypto.getRandomValues;
      try{crypto.getRandomValues=a=>{a[0]=seed;return a};document.getElementById('hokGo').click()}
      finally{crypto.getRandomValues=random}
    },seed);
    await ready(0);
    for(const [i,key] of [...mask].entries()){
      const before=await read(),sender=before.state.ice.puck.owner;
      const {expected,finish}=await prefix(page,{wrong:key==='x',ms:62});
      await page.clock.runFor(176);assert.equal((await read()).draft.typed,expected);
      if(i===3)await page.evaluate(watch,sender);
      await finish();await ready(i+1);
      if(i!==3)continue;
      const frames=await page.evaluate(()=>stopBlockTrace()),after=await read();
      assert.equal(after.seed,seed);assert.equal(after.answers.length,4);assert.equal(after.losses,0);
      assert.deepEqual(after.state.score,before.state.score);
      assert.equal(after.state.ice.kind,'rebound');assert.equal(after.state.ice.puck.owner,null);
      const hit=frames.find(f=>f.phase==='block'&&f.kind==='block');
      if(blocker){
        assert.ok(hit,'missing field block');
        const at=hit.actors[blocker];
        assert.ok(at.gap<4&&at.foot<-45&&at.core>16,`#${blocker} did not brace at contact: ${JSON.stringify(at)}`);
        const other=blocker===9?4:9;
        assert.ok(frames.every(f=>f.actors[other].foot>-35),'another player kneels');
        if(reduced&&seed===36){
          const release=frames.find(f=>f.phase==='shot');
          assert.ok(release&&release.actors[sender].edge<.03,'lost reduced slap');
        }
        if(!reduced){
          const angles=frames.map(f=>f.actors[sender][seed===36?'blade':'stick']),peak=Math.max(...angles);
          assert.ok(seed===36?peak>125:peak>23&&peak<55,'wrong wind-up '+peak);
          assert.ok(seed===36?frames.some(f=>f.phase==='shot'&&f.actors[sender].blade< -18):Math.min(...angles)<-33,'no follow-through');
          const release=frames.find(f=>f.phase==='shot');
          assert.ok(release&&(seed===36?release.actors[sender].edge<.03:release.actors[sender].gap<.1),'lost release');
        }
      }else{
        assert.ok(!hit&&frames.some(f=>f.kind==='save'));
        assert.ok(frames.every(f=>f.actors[4].foot>-35),'phantom block after pad');
      }
      assert.ok([4,9].every(id=>Math.abs(frames.at(-1).actors[id].foot)<1),'brace leaked into pickup');
      if(seed===36){
        await page.reload();await ready(4);assert.deepEqual(await read(),after);
        await page.evaluate(watch,sender);
        const [rest]=await page.evaluate(()=>stopBlockTrace());
        assert.equal(rest.kind,'rebound');assert.ok([4,9].every(id=>Math.abs(rest.actors[id].foot)<1));
      }
      console.log(browser.browserType().name(),reduced,seed,mask,blocker,hit?.actors[blocker]);
    }
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
}
(async()=>{
  for(const engine of [chromium,webkit]){
    const browser=await engine.launch();
    try{for(const reduced of [false,true])for(const c of [[1,'xx++',9],[1,'xxx+',4],[7,'xx++',9],[36,'xxx+',9],[108,'++++',null]])await check(browser,reduced,...c)}
    finally{await browser.close()}
  }
})();
