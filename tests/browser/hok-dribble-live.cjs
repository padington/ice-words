// node tests/browser/hok-dribble-live.cjs [index.html or site URL]
'use strict';
const assert = require('node:assert/strict');
const {pathToFileURL} = require('node:url');
const {chromium,webkit} = require('playwright');
const {prefix} = require('../helpers/hok-input.cjs');
const site = new URL(process.argv[2] || require.resolve('../../index.html'),pathToFileURL(process.cwd()+'/'));
site.search = '?play&debug&hok';

// Look up a short answer path using the site's own flow. No injected state.
function find({dir,kind}) {
  const flow = hokFlow();
  let best;
  for (let seed=1;seed<=60;seed++) {
    let state = flow.open(1,undefined,seed);
    for (let index=0;index<(best?.index ?? 19);index++) {
      const turn = flow.complete(state,{period:1,index,wrong:dir<0,hint:false});
      const to = turn.frames[0];
      if (to.kind==='carry' && !to.rim && to.direction===dir) {
        const plan = HokDribble.plan(HokLines.expand(state.ice),HokLines.expand(to),510);
        if (plan?.kind===kind) {
          best = {seed,index,owner:plan.owner,side:plan.side};
          break;
        }
      }
      state = turn.next;
    }
  }
  return best;
}

// Observe the rendered rubber and both skates, including typing previews.
function observe(owner) {
  const team = [...document.getElementById('figures').children];
  const actor = team.find(g=>Number(g.querySelector('.iw-number')?.textContent)===owner);
  const blade = actor.querySelector('.iw-blade'),stride = actor.querySelector('.iw-body').parentNode;
  const shoes = [...actor.querySelectorAll('.iw-foot path,.iw-lead path')];
  const puck = document.querySelector('#dribble use'),ice = document.getElementById('ice');
  if (team.length!==12 || !shoes.length) throw Error('Missing live roster or skate paths');
  const rows = [];
  let raf;
  function read() {
    if (!blade.isConnected || !puck.isConnected || !stride.isConnected) throw Error('Replaced live nodes');
    const m = puck.getScreenCTM(), p = new DOMPoint(m.e,m.f);
    const tip = new DOMPoint(36,3).matrixTransform(blade.getScreenCTM());
    const rig = stride.getScreenCTM(),local = p.matrixTransform(rig.inverse());
    const onBoot = shoes.some(path=>{
      const q = p.matrixTransform(path.getScreenCTM().inverse());
      return (path.isPointInFill(q) && getComputedStyle(path).fill!=='none') || path.isPointInStroke(q);
    });
    const inv = ice.getScreenCTM().inverse();
    const xy = mat=>{const v=inv.multiply(mat);return visuals.unproject(v.e,v.f)};
    const [x,y] = xy(m),[sx,sy] = xy(rig);
    return {x,y,sx,sy,ahead:local.x,onBoot,gap:Math.hypot(tip.x-p.x,tip.y-p.y)};
  }
  function tick() { rows.push(read()); raf=requestAnimationFrame(tick); }
  tick();
  return {mark:()=>rows.length,stop:()=>{cancelAnimationFrame(raf);rows.push(read());return rows}};
}

async function check(browser,dir,kind) {
  const page = await browser.newPage({viewport:{width:1024,height:768},hasTouch:true,reducedMotion:'no-preference'});
  const errors = [];
  page.on('pageerror',e=>errors.push(e.message));
  try {
    const now = new Date('2025-01-01T00:00:00Z');
    await page.clock.install({time:now});
    await page.clock.pauseAt(new Date(+now+60000));
    await page.goto(site.href);
    await page.waitForSelector('#hokBoard[open]');
    const choice = await page.evaluate(find,{dir,kind});
    assert.ok(choice,`no ${kind} carry dir=${dir}`);
    const {seed,index,owner,side} = choice;
    // Seed only the initial match draw; use real mistakes for the other team.
    await page.evaluate(seed=>{
      const draw = crypto.getRandomValues;
      crypto.getRandomValues = a=>{a[0]=seed;return a};
      try { document.getElementById('hokGo').click(); } finally { crypto.getRandomValues=draw; }
    },seed);
    await page.waitForSelector('#figures .iw-skater');
    let trace,mark;
    for (let i=0;i<=index;i++) {
      if (i===index) {
        const saved = await page.evaluate(()=>JSON.parse(localStorage.getItem('iceWords.hok.pilot.v1')));
        assert.equal(saved.seed,seed);
        assert.equal(saved.state.ice.puck.owner,owner);
        trace = await page.evaluateHandle(observe,owner);
      }
      const {expected,finish} = await prefix(page,{wrong:dir<0,ms:i===index?192:48});
      if (trace) {
        const draft = await page.evaluate(()=>JSON.parse(localStorage.getItem('iceWords.hok.pilot.v1')).draft);
        assert.equal(draft.typed,expected);
        mark = await trace.evaluate(t=>t.mark());
      }
      await finish();
      for (let n=0;n<16;n++) {
        await page.clock.runFor(256);
        if (await page.evaluate(i=>!busy && current===i+1,i)) break;
      }
      assert.deepEqual(errors,[]);
      assert.ok(await page.evaluate(i=>!busy && current===i+1,i),'answer did not settle');
    }
    const rows = await trace.evaluate(t=>t.stop());
    const play = rows.slice(mark-1), start = play[0],end = play.at(-1);
    const peak = a=>Math.max(...a.map(r=>r.gap));
    const lastMove = play.findLastIndex(r=>Math.hypot(r.x-end.x,r.y-end.y)>.1);
    const settled = play.slice(lastMove+2); // allow the last subpixel step
    assert.ok(settled.length>=8,'no sustained stop');
    const preview = peak(rows.slice(0,mark)), stop = peak(settled);
    const ahead = Math.min(...rows.map(r=>r.ahead));
    // Recover the lateral excursion from DOM coordinates, independent of the
    // planned style or the timing of the browser's first animation frame.
    const offset = r=>r.y-r.sy;
    const lane = Math.max(...play.map(r=>side*(offset(r)-offset(start))));
    const push = Math.max(...play.map(r=>dir*((r.x-r.sx)-(start.x-start.sx))));
    console.log(browser.browserType().name(),{dir,kind,seed,index,owner,frames:rows.length,preview,stop,ahead,lane,push});
    assert.ok(rows.every(r=>!r.onBoot) && ahead>25,'puck crossed a carrier skate');
    assert.ok(preview<1 && stop<1,'lost blade contact during typing or at rest');
    assert.ok(dir*(end.x-start.x)>10 && push>1,'no visible forward touch');
    assert.ok(play.slice(1).every((r,i)=>dir*(r.x-play[i].x)>-.1),'puck reversed towards the skates');
    if (kind==='cross') assert.ok(lane>8 && lane<12 && Math.abs(offset(end)-offset(start))<1,'missing out-and-back');
    else {
      assert.ok(play.every(r=>Math.abs(offset(r)-offset(start))<1),'short touch left its lane');
      // A generic long glide also stays in lane, but runs much further ahead.
      assert.ok(push/Math.abs(end.x-start.x)<.24,'long glide instead of short touch');
    }
  } finally { await page.close(); }
}
(async()=>{
  for (const engine of [chromium,webkit]) {
    const browser = await engine.launch();
    try { for (const dir of [1,-1]) for (const kind of ['short','cross']) await check(browser,dir,kind); }
    finally { await browser.close(); }
  }
})();
