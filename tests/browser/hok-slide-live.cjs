// node tests/browser/hok-slide-live.cjs [file:///path/to/index.html]
const {webkit} = require('playwright');
const assert = require('node:assert/strict');
const {answer} = require('../helpers/hok-input.cjs');
const url = (process.argv[2]||require('node:url').pathToFileURL(require.resolve('../../index.html')).href)+'?play&debug&hok';

// Keeper, seed, answers through the save (x = corrected, + = clean), pass direction, contact.
// For #31, win the puck back with #4 for the 4 → 9 → 4 entry; a clean draw starts with #9.
const cases = [
  [1,1,'xxxx+',1,'pad'], [31,14,'xx++++',1,'pad'], [1,7,'xxxx+',1,'mitt'], [31,47,'xx++++',1,'mitt'],
  [1,60,'xxxxx+',-1,'pad'], [31,108,'++++',-1,'pad'], [1,16,'xxxxxx+',-1,'mitt'], [31,20,'++++',-1,'mitt']
];

async function match(browser,[id,seed,answers,side,joint],reduced=false) {
  const count=answers.length;
  const page=await browser.newPage({hasTouch:true,viewport:{width:1024,height:768},reducedMotion:reduced?'reduce':'no-preference'});
  const errors=[];
  const label=`#${id} seed=${seed} ${joint} ${reduced?'reduced':'normal'}`;
  page.on('pageerror',e=>errors.push(e.message));
  try {
    const now=new Date('2025-01-01T00:00:00Z');
    await page.clock.install({time:now});
    await page.clock.pauseAt(new Date(+now+60000));
    await page.goto(url);
    await page.waitForSelector('#hokBoard[open]');
    // Only randomise the initial match draw. All subsequent actions use keys and taps.
    await page.evaluate(seed=>{
      const original=crypto.getRandomValues;
      crypto.getRandomValues=a=>{a[0]=seed;return a};
      try { $('hokGo').click(); } finally { crypto.getRandomValues=original; }
    },seed);
    const ready=()=>page.waitForSelector('#figures .iw-mitt');
    const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('iceWords.hok.pilot.v1')).state.ice);
    await ready();
    const home=id===1;
    for(let i=0;i<count;i++) {
      if(i===count-(home?2:1)) {
        const pass=await state();
        assert.equal(pass.kind,'pass',label);
        assert.equal(pass.slide,side,label);
      }
      if(i===count-1) {
        if(home) {
          const shot=await state();
          assert.equal(shot.kind,'shot',label);
          assert.equal(shot.slide,side,label);
          if(seed===16) {
            await page.reload();await ready();
            assert.deepEqual(await state(),shot,label);
          }
        }
        await page.evaluate(id=>{
          const g=[...$('figures').children].find(g=>g.querySelector('.iw-mitt')&&g.querySelector('.iw-number').textContent===String(id));
          const samples=window.slideSamples=[];
          function record(ms) {
            const inverse=$('ice').getScreenCTM().inverse();
            function point(node,x=0,y=0) {
              const screen=new DOMPoint(x,y).matrixTransform(node.getScreenCTM());
              const p=screen.matrixTransform(inverse);
              return [...visuals.unproject(p.x,p.y),screen.x,screen.y];
            }
            samples.push({ms,play:$('ice').dataset.play,phase:PuckEngine.snapshot().phase,
              base:point(g),puck:point($('dribble')),mitt:point(g.querySelector('.iw-mitt'),31,-15),
              pad:point(g.querySelector('.iw-right-pad'),12,-5)});
            requestAnimationFrame(record);
          }
          requestAnimationFrame(record);
        },id);
        await page.clock.runFor(32);
      }
      await answer(page,{wrong:answers[i]==='x',ms:40});
      for(let n=0;n<16;n++) {
        await page.clock.runFor(240);
        if(await page.evaluate(n=>!busy&&current===n,i+1)) break;
      }
      assert.deepEqual(errors,[],label);
      assert.ok(await page.evaluate(n=>!busy&&current===n,i+1),label);
    }
    const result=await state(), frames=await page.evaluate(()=>slideSamples);
    assert.equal(result.kind,joint==='mitt'?'save':'rebound',label);
    assert.equal(result.puck.owner,joint==='mitt'?id:null,label);
    const start=frames.findIndex(f=>f.play==='shot');
    assert.ok(start>=0,label);
    const y0=frames[start].base[1];
    assert.ok(Math.abs(y0-(reduced?140:side>0?118:176))<.05,label);
    if(reduced) {
      assert.ok(frames.every(f=>Math.abs(f.base[1]-140)<29),label);
      console.log(label,'no slide');return;
    }
    const first=frames.findIndex(f=>f.phase===(joint==='mitt'?'save':'rebound'));
    assert.ok(first>start,label);
    const gap=f=>Math.hypot(f.puck[2]-f[joint][2],f.puck[3]-f[joint][3]);
    const before=frames[first-1],hit=frames[first],near=gap(before)<gap(hit)?before:hit;
    assert.ok(hit.ms-before.ms<=17,label);
    assert.ok(gap(near)<1.5,`${label} gap ${gap(near)}`);
    const dy=near.base[1]-y0;
    assert.ok(Math.abs(dy-44*side)<1,`${label} shift ${dy}`);
    assert.ok(near[joint][1]>=92 && near[joint][1]<=188,label);
    for(let n=start+1;n<first;n++) {
      const step=(frames[n].base[1]-frames[n-1].base[1])*side;
      assert.ok(step>=-.05 && step<4,`${label} discontinuity ${step}`);
    }
    if(joint==='mitt') assert.ok(frames.slice(first).every(f=>gap(f)<.05),label);
    assert.ok(Math.abs(frames.at(-1).base[1]-result.players[id][1])<.05,label);
    console.log(label,`shift=${dy.toFixed(2)} screen=${(near.base[3]-frames[start].base[3]).toFixed(2)}px gap=${gap(near).toFixed(2)}px targetY=${near[joint][1].toFixed(2)}`);
  } finally { await page.close(); }
}
(async()=>{
  const browser=await webkit.launch();
  try {
    for(const item of cases) await match(browser,item);
    await match(browser,cases[0],true);
    await match(browser,cases[7],true);
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});
