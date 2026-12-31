// node tests/browser/hok-slap-live.cjs [index.html or site URL]
'use strict';
const assert = require('node:assert/strict');
const {pathToFileURL} = require('node:url');
const {chromium,webkit} = require('playwright');
const {prefix} = require('../helpers/hok-input.cjs');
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
    const loaded=trace.length>0;
    const toe=blade.querySelector('.iw-custom').childElementCount?51:47;
    const tip = (loaded?new DOMPoint(toe,-1):new DOMPoint(36,3)).matrixTransform(blade.getScreenCTM());
    const edge=tip.matrixTransform(rubber.querySelector('use').getScreenCTM().inverse());
    const local=body.getScreenCTM().inverse();
    const turns=['glove','grip','blade'].map(k=>{
      const m=local.multiply(actor.querySelector('.iw-'+k).getScreenCTM());
      return Math.atan2(m.b,m.a)*180/Math.PI;
    });
    const hook = tip.matrixTransform(inv),hip = inv.multiply(body.getScreenCTM());
    const p = rubber.getScreenCTM();
    trace.push({ms:performance.now()-start,phase:PuckEngine.snapshot().phase,
      turns,edge:Math.hypot(edge.x+13*dir,edge.y+2),x:dir*p.e,y:p.f,gap:Math.hypot(tip.x-p.e,tip.y-p.f),hx:hook.x,hy:hook.y,hip:hip.e});
    if (performance.now()-start<900) requestAnimationFrame(sample);
  }
  sample();
  return trace;
}

async function play(browser,dir,phase,short=false,suspended=false) {
  const page = await browser.newPage({viewport:{width:1024,height:768},hasTouch:true,reducedMotion:short?'reduce':'no-preference'});
  const errors = [];
  page.on('pageerror',e=>errors.push(e.message));
  try {
    const now = new Date('2025-01-01T00:00:00Z');
    await page.clock.install({time:now});
    await page.clock.pauseAt(new Date(+now+60000));
    await page.goto(site.href);
    await page.waitForSelector('#hokBoard[open]');
    await page.selectOption('#hokTheme',{label:'Экипировка'});
    const scenario = await page.evaluate(find,dir);
    assert.ok(scenario,`no natural slap for ${dir} among seeds 1..60`);
    const {seed,index,id} = scenario;
    // Only control the fresh draw. All answers go through keys and taps.
    await page.evaluate(seed=>{
      const draw = crypto.getRandomValues;
      crypto.getRandomValues = a=>{ a[0]=seed; return a; };
      try { document.getElementById('hokGo').click(); } finally { crypto.getRandomValues=draw; }
    },seed);
    await page.waitForSelector('#figures .iw-skater');
    let trace;
    for (let i=0;i<=index;i++) {
      const {expected,finish} = await prefix(page,{wrong:dir<0,ms:48});
      if (i===index) {
        const saved = await page.evaluate(()=>JSON.parse(localStorage.getItem('iceWords.hok.pilot.v1')));
        assert.equal(saved.seed,seed);
        assert.equal(saved.state.ice.puck.owner,id);
        assert.equal(saved.draft.typed,expected);
        assert.equal(await page.locator('#status').textContent(),dir>0?'Щелчок от синей':'Блокируй щелчок от синей');
        // Settle the typing preview. Vary RAF alignment around 840*.48 = 403.2 ms.
        await page.clock.runFor(160);
        const frame = await page.evaluateHandle(()=>{
          const stamp = {};
          requestAnimationFrame(now=>{ stamp.now=now; });
          return stamp;
        });
        await page.clock.runFor(16);
        const offset = await frame.evaluate(s=>performance.now()-s.now);
        await page.clock.runFor((phase-offset+16)%16);
      }
      await finish();
      if (i===index) trace = await page.evaluateHandle(observe,{id,dir});
      if(i===index&&suspended){
        await page.clock.runFor(128);
        await page.clock.fastForward(544);
      }
      for (let n=0;n<16;n++) {
        await page.clock.runFor(256);
        if (await page.evaluate(i=>!busy && current===i+1,i)) break;
      }
      assert.deepEqual(errors,[]);
      assert.equal(await page.evaluate(()=>current),i+1);
    }
    const rows = await trace.jsonValue();
    const k = rows.findIndex(r=>r.phase==='shot');
    assert.equal(await page.locator('#figures .iw-slap').count(),0,'rig not restored');
    if(suspended){
      assert.ok(k>0&&rows[k].ms>=640&&rows[k].x>rows[0].x+10,'rewound after background pause');
      console.log(browser.browserType().name(),dir,'resumed',rows[k].ms);
      return;
    }
    if(short){
      assert.ok(k>0&&rows[k].ms<55&&rows[k].edge<.03,'missing reduced contact');
      assert.ok(rows.slice(0,k).every(r=>Math.abs(r.turns[2])<45&&Math.abs(r.x-rows[0].x)<1),'reduced wind-up');
      assert.ok(rows[k+1].x>rows[k].x,'no reduced flight');
      console.log(browser.browserType().name(),dir,'reduced',rows[k].ms,rows[k].edge);
      return;
    }
    assert.ok(k>1 && k+12<rows.length,'missing shot flight');
    const rest = rows[0], hit = rows[k], before = rows.slice(0,k);
    const back = before.reduce((a,b)=>a.hx<b.hx?a:b);
    const follow = rows.slice(k,k+12).reduce((a,b)=>a.hy<b.hy?a:b);
    const drift = Math.max(...before.map(r=>Math.hypot(r.x-rest.x,r.y-rest.y)));
    const flight = rows[k+12].x-hit.x;
    console.log(browser.browserType().name(),{dir,seed,index,id,drift,flight,backGap:back.gap,releaseMs:hit.ms,edgeError:hit.edge,followX:follow.hx});
    assert.ok(rest.gap<1 && drift<1,'puck left the setup point during windup');
    assert.ok(back.hx < -30 && back.hy < -15 && back.hip < -4 && back.gap>20,'missing backswing');
    assert.ok(before.some(({turns:[a,b,c]})=>a< -6&&b>6&&Math.abs(c)>130),'rigid stick');
    assert.equal(hit.ms,416-phase+(phase>12?16:0),'first shot frame at release');
    assert.ok(Math.hypot(hit.x-rest.x,hit.y-rest.y)<1,'puck jumped on release');
    assert.ok(hit.edge<.03 && hit.hip-back.hip>10,'release off the live blade');
    assert.ok(follow.hx>45 && follow.hy < -18,'missing follow-through');
    assert.ok(flight>6 && rows.slice(k+1,k+13).every((r,i)=>r.x>rows[k+i].x),'no forward flight');
  } finally { await page.close(); }
}
(async()=>{
  for (const engine of [chromium,webkit]) {
    const browser = await engine.launch();
    try {
      for (const dir of [1,-1]) {
        for(const phase of [12,8,4,0,13,15]) await play(browser,dir,phase);
        await play(browser,dir,0,false,true);
        for(const phase of [0,8])await play(browser,dir,phase,true);
      }
    }
    finally { await browser.close(); }
  }
})();
