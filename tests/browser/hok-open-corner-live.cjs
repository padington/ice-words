// node tests/browser/hok-open-corner-live.cjs [checkout root, index.html or site URL]
'use strict';
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
const {chromium,webkit}=require('playwright');
const raw=process.argv[2]||resolve(__dirname,'../..');
const site=/^(https?|file):/.test(raw)?new URL(raw):pathToFileURL(resolve(raw,raw.endsWith('.html')?'':'index.html'));
site.search='?play&debug&hok';

// Find the earliest natural route on each wing, with the same correction rule
// as the keyboard. No injected frames, checkpoints or animation overrides.
function find() {
  const flow=hokFlow(),found={};
  for(const wrong of [false,true])for(let seed=1;seed<=180;seed++) {
    let s=flow.open(1,undefined,seed);
    for(let index=0;index<15;index++) {
      const turn=flow.complete(s,{period:1,index,wrong,hint:false,corrected:true});
      s=turn.next;
      if(s.route!=='corner'||s.build!==1||s.ice.direction!==(wrong?-1:1))continue;
      const {owner,receiver,direction:dir}=s.plan;
      if(!found[owner]||found[owner].index>index)found[owner]={seed,index,owner,receiver,dir};
    }
  }
  return Object.values(found);
}

function observe({owner,receiver,dir}) {
  const by=id=>document.getElementById(id),ice=by('ice'),figures=by('figures');
  const team=[...figures.children],rubber=by('dribble').querySelector('use');
  const player=id=>team.find(g=>Number(g.querySelector('.iw-number').textContent)===id);
  const keeper=player(dir===1?31:1);
  const blades=[owner,receiver].map(id=>player(id).querySelector('.iw-blade'));
  let raf,rows=[],start;
  function sample(){
    const inv=ice.getScreenCTM().inverse();
    const rink=m=>{const p=inv.multiply(m);return visuals.unproject(p.e,p.f)};
    const p=rubber.getScreenCTM(),[x,y]=rink(p),[kx,ky]=rink(keeper.getScreenCTM());
    const gaps=blades.map(b=>{
      const tip=new DOMPoint(36,3).matrixTransform(b.getScreenCTM());
      return Math.hypot(tip.x-p.e,tip.y-p.f);
    });
    const intact=team.length===12&&figures.childElementCount===12&&team.every(g=>g.parentNode===figures)&&
      blades.every(b=>b.isConnected)&&rubber.isConnected&&ice.querySelectorAll('#disk').length===1;
    rows.push({ms:performance.now()-start,x,y,kx,ky,gaps,intact,phase:PuckEngine.snapshot().phase,kind:ice.dataset.play});
    raf=requestAnimationFrame(sample);
  }
  return {
    start(){rows=[];start=performance.now();sample()},
    stop(){cancelAnimationFrame(raf);return rows}
  };
}

async function play(browser,scenario) {
  const {seed,index,dir,owner,receiver}=scenario;
  const page=await browser.newPage({viewport:{width:1024,height:768},reducedMotion:'no-preference'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('iceWords.hok.pilot.v1')));
  try {
    const now=new Date('2025-01-01T00:00:00Z');
    await page.clock.install({time:now});await page.clock.pauseAt(new Date(+now+60000));
    await page.goto(site.href);await page.waitForSelector('#hokBoard[open]');
    // Only fix the initial random draw. The extra wrong key keeps the visitors attacking.
    await page.evaluate(seed=>{
      const draw=crypto.getRandomValues;
      crypto.getRandomValues=a=>{a[0]=seed;return a};
      try{document.getElementById('hokGo').click()}finally{crypto.getRandomValues=draw}
    },seed);
    await page.waitForSelector('#figures .iw-skater');
    const trace=await page.evaluateHandle(observe,scenario),parts=[];
    const last=index+(dir===1?2:3);
    for(let i=0;i<=last;i++) {
      const game=await read(),step=i-index,word=game.cards[i][1];
      assert.equal(game.seed,seed);assert.equal(game.state.done,i);
      if(step>=0) {
        const prompt=await page.locator('#status').textContent();
        assert.match(prompt,[/ближн/i,/диагонал/i,/в касание/i,/отрази бросок/i][step]);
        assert.equal(game.state.ice.puck.owner,[owner,owner,receiver,null][step]);
        if(step===1||step===2){
          assert.equal(game.state.route,'corner');assert.equal(game.state.build,step);
        }
      }
      if(dir<0)await page.keyboard.press(word.startsWith('x')?'z':'x');
      for(const c of word.slice(0,-1))await page.keyboard.press(c);
      await page.clock.runFor(176);
      const draft=await read();
      assert.equal(draft.draft.typed,word.slice(0,-1));assert.deepEqual(draft.state,game.state);
      await page.keyboard.press(word.at(-1));
      if(step>=0)await trace.evaluate(t=>t.start());
      for(let n=0;n<18;n++) {
        await page.clock.runFor(224);
        if(await page.evaluate(i=>!busy&&current===i+1,i))break;
      }
      assert.deepEqual(errors,[]);
      assert.ok(await page.evaluate(i=>!busy&&current===i+1,i),'answer did not settle');
      const after=await read();
      assert.equal(after.answers.length,i+1);assert.equal(after.losses,0);
      assert.equal(after.answers[i].wrong,Number(dir<0));
      if(step>=0) {
        const rows=await trace.evaluate(t=>t.stop());
        assert.ok(rows.every(r=>r.intact),'live nodes replaced');
        parts.push(rows);
        if(i<last)assert.deepEqual(after.state.score,game.state.score);
      }
    }
    const [draw,pass,shot]=parts,near=Math.sign(draw.at(-1).y-140);
    const held=draw.at(-1),received=pass.at(-1);
    assert.ok((held.ky-140)*near>=25 && (draw[0].kx-held.kx)*dir>6,'keeper did not commit');
    assert.ok(held.gaps[0]<1 && pass[0].gaps[0]<1 && received.gaps[1]<1,'lost blade contact');
    const flight=pass.filter(r=>r.phase==='pass');
    assert.ok(flight.length>=15 && flight.some(r=>Math.abs(r.y-140)<5),'no diagonal crossing');
    const dx=(received.x-held.x)*dir,dy=(held.y-received.y)*near;
    assert.ok(dx>45 && dy>80 && pass.every(r=>(r.ky-140)*near>18),'closed passing lane');
    assert.ok(!pass.some(r=>r.phase==='shot') && shot[0].gaps[1]<1,'shot before next answer');
    const launch=shot.find(r=>r.phase==='shot'),target=shot.find(r=>r.kind==='shot');
    assert.ok(launch && launch.ms<100 && target && target.ms<305,'not a one-touch finish');
    assert.ok((target.x-received.x)*dir>12 && (140-target.y)*near>20 && (target.ky-140)*near>=20,'not aimed at open corner');
    const result=parts.at(-1),end=result.find(r=>['goal','save','post','miss'].includes(r.kind));
    assert.ok(end,'missing outcome');
    const line=result.find(r=>(r.x-(dir>0?730:70))*dir>=0);
    console.log(browser.browserType().name(),{seed,dir,owner,receiver,dx,dy,gap:received.gaps[1],release:launch.ms,
      targetY:target.y,keeperY:target.ky,outcome:end.kind,lineY:line?.y});
    if(end.kind==='goal')assert.ok(line && (140-line.y)*near>0,`seed ${seed}: goal crossed at y=${line?.y}, opposite to shot y=${target.y}`);
  } finally {await page.close()}
}
(async()=>{
  const failed=[];
  for(const engine of [chromium,webkit]) {
    const browser=await engine.launch();
    try {
      const search=await browser.newPage();await search.goto(site.href);
      const scenarios=await search.evaluate(find);await search.close();
      assert.deepEqual(scenarios.map(s=>s.owner).sort(),[4,5,8,9]);
      for(const scenario of scenarios) {
        try {await play(browser,scenario)}
        catch(e){failed.push(`${engine.name()} seed ${scenario.seed}: ${e.stack}`)}
      }
    } finally {await browser.close()}
  }
  assert.equal(failed.length,0,failed.join('\n'));
})();
