// node tests/browser/hok-save-live.cjs [file:///path/to/index.html]
const {webkit} = require('playwright');
const assert = require('node:assert/strict');
const url = (process.argv[2] || require('node:url').pathToFileURL(require.resolve('../../index.html')).href)+'?play&debug&hok';

async function play(browser,seed,mode) {
  const page = await browser.newPage({viewport:{width:1024,height:768},reducedMotion:'no-preference'});
  const errors = [];
  page.on('pageerror',e=>errors.push(e.message));
  try {
    const now = new Date('2025-01-01T00:00:00Z');
    await page.clock.install({time:now});
    await page.clock.pauseAt(new Date(+now+60000));
    await page.goto(url);
    await page.waitForSelector('#hokBoard[open]');
    // Only the initial draw is seeded. No synthetic plays, poses or storage writes.
    await page.evaluate(seed=>{
      const draw = crypto.getRandomValues;
      crypto.getRandomValues = a=>{a[0]=seed;return a};
      try { $('hokGo').click(); } finally { crypto.getRandomValues=draw; }
    },seed);
    await page.waitForSelector('#figures .iw-mitt');
    const state = ()=>page.evaluate(()=>JSON.parse(localStorage.getItem('iceWords.hok.pilot.v1')).state);
    async function answer(wrong) {
      const {index,word} = await page.evaluate(()=>({index:current,word:queue[current][1]}));
      if (wrong) await page.keyboard.press(word[0]==='x'?'z':'x');
      for (const c of word) { await page.keyboard.press(c); await page.clock.runFor(40); }
      for (let i=0;i<16;i++) {
        await page.clock.runFor(240);
        assert.deepEqual(errors,[]);
        if (await page.evaluate(n=>!busy&&current===n,index+1)) return;
      }
      assert.fail(`seed ${seed}, answer ${index+1} stalled`);
    }
    // Lose the draw, then let the visitors shoot. Defend with a clean answer.
    for (let n=0;n<10 && (await state()).ice.kind!=='shot';n++) await answer(true);
    assert.equal((await state()).ice.kind,'shot');
    await page.evaluate(()=>{
      const keeper = document.querySelector('#figures [data-player="keeper"]');
      const joint = name=>keeper.querySelector('.iw-'+name);
      const base = joint('body').parentNode;
      const frames = window.saveFrames = [];
      function sample(ms) {
        const inverse = base.getScreenCTM().inverse();
        const point = (node,x,y)=>new DOMPoint(x,y).matrixTransform(inverse.multiply(node.getScreenCTM()));
        const puck = point($('dribble'),0,0), mitt = point(joint('mitt'),31,-15);
        const left = point(joint('left-pad'),-13,0), right = point(joint('right-pad'),13,0);
        const pad = point(joint('right-pad'),12,-5);
        const dist = p=>Math.hypot(puck.x-p.x,puck.y-p.y);
        const xy = p=>[p.x,p.y];
        frames.push({ms,phase:PuckEngine.snapshot().phase,play:$('ice').dataset.play,
          puck:xy(puck),mitt:xy(mitt),pad:xy(pad),gap:dist(mitt),padGap:dist(pad),
          spread:right.x-left.x,blade:xy(point(joint('blade'),36,3)),torso:xy(point(joint('core'),0,-18)),
          foot:xy(point(joint('foot'),-15,4)),lead:xy(point(joint('lead'),15,4))});
        requestAnimationFrame(sample);
      }
      requestAnimationFrame(sample);
    });
    await page.clock.runFor(32);
    await answer(false);
    const result = (await state()).ice;
    assert.equal(result.kind,mode==='catch'?'save':'rebound');
    if (mode==='catch') assert.equal(result.puck.owner,1);
    const frames = await page.evaluate(()=>saveFrames.slice());
    const rest = frames[0], first = frames.findIndex(f=>f.phase===(mode==='catch'?'save':'rebound'));
    assert.ok(first>0,'missing save or deflection');
    const hit = frames[first], before = frames[first-1], end = frames.at(-1);
    // Contact lies between the last shot sample and the first catch/rebound.
    const gap = f=>mode==='catch'?f.gap:f.padGap;
    const closest = gap(before)<gap(hit)?before:hit;
    const peak = frames.reduce((a,b)=>a.spread>b.spread?a:b);
    const final = frames.find(f=>f.play==='save');
    assert.ok(final,'missing arrival');
    await answer(false);
    const next = (await state()).ice;
    const {after,receiverGap,maxSpread} = await page.evaluate(({id,start})=>{
      const receiver = [...$('figures').children].find(g=>g.querySelector('.iw-number')?.textContent===String(id));
      const tip = receiver.querySelector('.iw-blade').getScreenCTM().inverse().multiply($('dribble').getScreenCTM());
      return {after:saveFrames.at(-1),receiverGap:Math.hypot(tip.e-36,tip.f-3),
        maxSpread:Math.max(...saveFrames.slice(start).map(f=>f.spread))};
    },{id:next.puck.owner,start:frames.length});
    assert.equal(next.kind,mode==='catch'?'outlet':'pickup');
    const describe = f=>({ms:f.ms-hit.ms,phase:f.phase,puck:f.puck,mitt:f.mitt,pad:f.pad,
      gap:gap(f),spread:f.spread});
    console.log(JSON.stringify({seed,mode,before:describe(before),contact:describe(hit),peak:describe(peak),
      closestMs:closest.ms-hit.ms,closestGap:gap(closest),arrival:describe(final),end:describe(end),
      after:next.kind,receiverGap,maxSpread}, (_,v)=>typeof v==='number'?+v.toFixed(2):v));
    assert.equal(before.phase,'shot');
    assert.ok(hit.ms-before.ms<=17);
    assert.ok(gap(closest)<1.5,'missed live contact');
    assert.ok(Math.abs(closest.spread-peak.spread)<1,'pads recovered before impact');
    assert.ok(Math.abs(final.spread-rest.spread)<.01);
    assert.ok(Math.abs(maxSpread-rest.spread)<.01,'save replayed while typing');
    assert.ok(receiverGap<.05,'puck missed receiving blade');
    assert.ok(peak.spread-rest.spread>(mode==='catch'?26:40));
    assert.ok(Math.abs(end.spread-rest.spread)<.01);
    for (const key of ['mitt','pad','blade','torso','foot','lead']) {
      assert.ok(after[key].every((v,i)=>Math.abs(v-rest[key][i])<.01),`residual ${key} after ${next.kind}: ${after[key]} vs ${rest[key]}`);
    }
    if (mode==='catch') {
      assert.ok(frames.slice(first).every(f=>f.gap<.05),'puck slipped out of mitt');
      assert.ok(hit.mitt[1]<end.mitt[1]-2);
    } else {
      assert.ok(frames.some(f=>f.phase==='rebound'));
      assert.equal(result.puck.owner,null);
    }
    assert.deepEqual(errors,[]);
  } finally { await page.close(); }
}
(async()=>{
  const browser = await webkit.launch();
  try { await play(browser,1,'pad'); await play(browser,7,'catch'); }
  finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});
