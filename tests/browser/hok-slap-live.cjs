// node tests/browser/hok-slap-live.cjs [index.html or site URL]
'use strict';
const assert = require('node:assert/strict');
const {pathToFileURL} = require('node:url');
const {chromium,webkit} = require('playwright');
const site = new URL(process.argv[2] || require.resolve('../../index.html'),pathToFileURL(process.cwd()+'/'));
site.search = '?play&debug&hok';

// Search the actual site's flow, without editing a checkpoint or feeding scenes to the rink.
function find(dir) {
  const flow = hokFlow();
  let best;
  for (let seed=1;seed<=60;seed++) {
    let state = flow.open(1,undefined,seed);
    for (let index=0;index<(best?.index ?? 19);index++) {
      const turn = flow.complete(state,{period:1,index,wrong:dir<0,hint:false});
      const frame = turn.frames[0];
      if (frame.kind==='shot' && frame.slap===true && frame.direction===dir) {
        best = {seed,index,id:state.ice.puck.owner};
        break;
      }
      state = turn.next;
    }
  }
  return best;
}

function observe({id,dir}) {
  const team = [...document.getElementById('figures').children];
  const actor = team.find(g=>Number(g.querySelector('.iw-number')?.textContent)===id);
  const blade = actor.querySelector('.iw-blade'),body = actor.querySelector('.iw-body');
  const rubber = document.getElementById('dribble');
  const start = performance.now(),trace = [];
  function sample() {
    if (team.length!==12 || !blade.isConnected || !rubber.isConnected || !rubber.querySelector('use')) throw Error('Missing live rig or puck');
    const inv = body.parentNode.getScreenCTM().inverse();
    const tip = new DOMPoint(36,3).matrixTransform(blade.getScreenCTM());
    const hook = tip.matrixTransform(inv),hip = inv.multiply(body.getScreenCTM());
    const p = rubber.getScreenCTM();
    trace.push({ms:performance.now()-start,phase:PuckEngine.snapshot().phase,
      x:dir*p.e,y:p.f,gap:Math.hypot(tip.x-p.e,tip.y-p.f),hx:hook.x,hy:hook.y,hip:hip.e});
    if (performance.now()-start<900) requestAnimationFrame(sample);
  }
  sample();
  return trace;
}

async function play(browser,dir) {
  const page = await browser.newPage({viewport:{width:1024,height:768},reducedMotion:'no-preference'});
  const errors = [];
  page.on('pageerror',e=>errors.push(e.message));
  try {
    const now = new Date('2025-01-01T00:00:00Z');
    await page.clock.install({time:now});
    await page.clock.pauseAt(new Date(+now+60000));
    await page.goto(site.href);
    await page.waitForSelector('#hokBoard[open]');
    const scenario = await page.evaluate(find,dir);
    assert.ok(scenario,`no natural slap for ${dir} among seeds 1..60`);
    const {seed,index,id} = scenario;
    // Only control the fresh draw. All answers go through keyboard events.
    await page.evaluate(seed=>{
      const draw = crypto.getRandomValues;
      crypto.getRandomValues = a=>{ a[0]=seed; return a; };
      try { document.getElementById('hokGo').click(); } finally { crypto.getRandomValues=draw; }
    },seed);
    await page.waitForSelector('#figures .iw-skater');
    let trace;
    for (let i=0;i<=index;i++) {
      const word = await page.evaluate(()=>queue[current][1]);
      if (dir<0) await page.keyboard.press(word.startsWith('x')?'z':'x');
      for (const c of word.slice(0,-1)) {
        await page.keyboard.press(c);
        await page.clock.runFor(48);
      }
      if (i===index) {
        const saved = await page.evaluate(()=>JSON.parse(localStorage.getItem('iceWords.hok.pilot.v1')));
        assert.equal(saved.seed,seed);
        assert.equal(saved.state.ice.puck.owner,id);
        assert.equal(saved.draft.typed,word.slice(0,-1));
        assert.equal(await page.locator('#status').textContent(),dir>0?'Щелчок от синей':'Блокируй щелчок от синей');
        // Settle the typing preview. Align a browser frame with 840*.48 = 403.2 ms.
        await page.clock.runFor(160);
        const frame = await page.evaluateHandle(()=>{
          const stamp = {};
          requestAnimationFrame(now=>{ stamp.now=now; });
          return stamp;
        });
        await page.clock.runFor(16);
        const offset = await frame.evaluate(s=>performance.now()-s.now);
        await page.clock.runFor((12-offset+16)%16);
      }
      await page.keyboard.press(word.at(-1));
      if (i===index) trace = await page.evaluateHandle(observe,{id,dir});
      for (let n=0;n<16;n++) {
        await page.clock.runFor(256);
        if (await page.evaluate(i=>!busy && current===i+1,i)) break;
      }
      assert.deepEqual(errors,[]);
      assert.equal(await page.evaluate(()=>current),i+1);
    }
    const rows = await trace.jsonValue();
    const k = rows.findIndex(r=>r.phase==='shot');
    assert.ok(k>1 && k+12<rows.length,'missing shot flight');
    const rest = rows[0], hit = rows[k], before = rows.slice(0,k);
    const back = before.reduce((a,b)=>a.hx<b.hx?a:b);
    const follow = rows.slice(k,k+12).reduce((a,b)=>a.hy<b.hy?a:b);
    const drift = Math.max(...before.map(r=>Math.hypot(r.x-rest.x,r.y-rest.y)));
    const flight = rows[k+12].x-hit.x;
    console.log(browser.browserType().name(),{dir,seed,index,id,drift,flight,backGap:back.gap,releaseMs:hit.ms,releaseGap:hit.gap,followX:follow.hx});
    assert.ok(rest.gap<1 && drift<1,'puck left the setup point during windup');
    assert.ok(back.hx < -30 && back.hy < -15 && back.hip < -4 && back.gap>20,'missing backswing');
    assert.equal(hit.ms,404,'first shot frame at release');
    assert.ok(Math.hypot(hit.x-rest.x,hit.y-rest.y)<1,'puck jumped on release');
    assert.ok(hit.gap<1 && hit.hip>4,'release off the live blade');
    assert.ok(follow.hx>45 && follow.hy < -18,'missing follow-through');
    assert.ok(flight>6 && rows.slice(k+1,k+13).every((r,i)=>r.x>rows[k+i].x),'no forward flight');
  } finally { await page.close(); }
}
(async()=>{
  for (const engine of [chromium,webkit]) {
    const browser = await engine.launch();
    try { for (const dir of [1,-1]) await play(browser,dir); }
    finally { await browser.close(); }
  }
})();
