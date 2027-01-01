// #166: node tests/browser/hok-after-loss.cjs [checkout root]
'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium,webkit}=require('playwright');
const root=path.resolve(process.argv[2]||path.join(__dirname,'../..'));
const {answer,prefix}=require(path.join(root,'tests/helpers/hok-input.cjs'));
const flow=require(path.join(root,'hockey/match/hok-flow.js')).hokFlow();
const site=pathToFileURL(path.join(root,'index.html')).href+'?play&debug&hok';

// Use the model only to locate reachable deals. Expectations below describe
// the actions on the ice, not a second replay of complete() as an oracle.
const routes={
  fast9:[['intercept',9]],
  fast4:[['intercept',4],['pass',9]],
  14:[['carry',8],['intercept',4],['pass',9]],
  20:[['carry',8],['save',1],['outlet',4]]
};
function examples(){
  const cases=new Map();
  const clean=s=>flow.complete(s,{period:1,index:s.done,wrong:false,hint:false,corrected:true}).next;
  for(let seed=1;seed<=512&&cases.size<Object.keys(routes).length;seed++){
    const draw=clean(flow.open(1,undefined,seed)),lost=flow.steal(draw)?.next;
    if(!lost)continue;
    const key=lost.route==='defend'?String(lost.plan.episode):`fast${clean(lost).ice.puck.owner}`;
    if(Object.hasOwn(routes,key)&&!cases.has(key))cases.set(key,seed);
  }
  assert.deepEqual([...cases.keys()].sort(),Object.keys(routes).sort(),'missing post-loss branch');
  return cases;
}

async function check(browser,seed,key,reload){
  const page=await browser.newPage({hasTouch:true,viewport:{width:1024,height:768},reducedMotion:'no-preference'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('iceWords.hok.pilot.v1')));
  async function ready(n){
    for(let i=0;i<32;i++){
      assert.deepEqual(errors,[]);
      if(await page.evaluate(n=>!$('hokBoard').open&&!busy&&current===n,n)){
        assert.equal(await page.locator('#progress > i').count(),20);
        assert.equal(await page.locator('#progress > i.hit').count(),n);
        return;
      }
      await page.clock.runFor(160);
    }
    assert.fail(`stalled after ${n}: ${await page.locator('#hokInfo').textContent()}`);
  }
  async function view(kind,id){
    const rendered=await page.evaluate(()=>{
      const actors=[...$('figures').children];
      const rings=actors.filter(g=>g.firstElementChild.getAttribute('opacity')==='1');
      return [actors.length,$('ice').dataset.play,rings.map(g=>+g.querySelector('.iw-number').textContent)];
    });
    assert.deepEqual(rendered,[12,kind,[id]]);
  }
  async function protectedTurn(saved){
    assert.ok(saved.state.ice.possession==='away'||saved.state.immune);
    assert.equal(await page.evaluate(()=>$('pressure').hidden),true);
    await page.clock.runFor(6000);
    assert.deepEqual(await read(),saved,'another loss or automatic action');
    assert.deepEqual(errors,[]);
  }
  async function restore(saved){
    const task=await page.locator('#status').textContent();
    await page.reload();await ready(saved.state.done);
    assert.deepEqual(await read(),saved);
    assert.equal(await page.locator('#status').textContent(),task);
    assert.equal(await page.evaluate(()=>queue[current][1]),saved.cards[saved.answers.length][1]);
    await view(saved.state.ice.kind,saved.state.ice.puck.owner);
  }
  try{
    const now=new Date('2025-01-01T00:00:00Z');
    await page.clock.install({time:now});await page.clock.pauseAt(new Date(+now+60000));
    await page.goto(site);await page.waitForSelector('#hokBoard[open]');
    await page.evaluate(seed=>{
      const random=crypto.getRandomValues;
      try{crypto.getRandomValues=a=>{a[0]=seed;return a};$('hokGo').click()}
      finally{crypto.getRandomValues=random}
    },seed);
    await ready(0);await answer(page,{ms:64});await ready(1);await view('draw',9);
    const draw=await read();assert.equal(draw.seed,seed);
    // Reload cases also retain a corrected miss made before the timer.
    const partial=await prefix(page,{wrong:reload,ms:64});
    assert.ok(partial.expected.length>0);
    const input=await read();
    assert.equal(input.draft.typed,partial.expected);assert.equal(input.draft.wrong,Number(reload));
    assert.equal(await page.evaluate(()=>$('pressure').hidden),false);
    await page.clock.runFor(4800);assert.equal((await read()).losses,0);
    await page.clock.runFor(1600);await ready(1);
    const lost=await read(),s=lost.state,plan=s.plan;
    assert.equal(lost.losses,1);assert.equal(s.done,1);assert.equal(s.stolen,true);
    assert.deepEqual(lost.answers,draw.answers);assert.deepEqual(lost.cards,draw.cards);
    assert.deepEqual(lost.draft,{...input.draft,left:5000});assert.deepEqual(s.score,draw.state.score);
    assert.equal(s.ice.possession,'away');await view('intercept',8);
    assert.equal(s.build,0);
    if(key.startsWith('fast')){
      assert.equal(s.route,null);assert.equal(plan,null);
    }else{
      assert.equal(s.route,'defend');assert.equal(plan.episode,Number(key));
      assert.equal(plan.frames.length,routes[key].length);
      assert.doesNotMatch(await page.locator('#feedback').textContent(),/верни шайбу/i);
    }
    if(reload)await restore(lost);
    assert.equal(await page.evaluate(()=>typed),partial.expected);
    await protectedTurn(lost);
    const played=[];
    for(const [i,[kind,id]] of routes[key].entries()){
      if(plan)assert.equal(await page.locator('#status').textContent(),plan.frames[i].hint);
      await page.evaluate(()=>{
        const kinds=[];
        const observer=new MutationObserver(()=>kinds.push($('ice').dataset.play));
        observer.observe($('ice'),{attributes:true,attributeFilter:['data-play']});
        window.endLossTrace=()=>{observer.disconnect();return kinds};
      });
      await answer(page,{ms:64});await ready(i+2);
      const kinds=await page.evaluate(()=>endLossTrace());
      assert.deepEqual(kinds.filter(k=>k==='shot'||k==='goal'),kind==='save'?['shot']:[]);
      const saved=await read(),state=saved.state,ice=state.ice;
      assert.equal(saved.losses,1);assert.equal(saved.answers.length,i+2);assert.equal(state.done,i+2);
      assert.deepEqual(saved.answers[i+1],{wrong:Number(reload&&i===0),hint:false});
      assert.deepEqual(state.score,draw.state.score);
      assert.equal(ice.kind,kind);assert.equal(ice.puck.owner,id);
      assert.equal(ice.possession,id===8?'away':'home');await view(kind,id);
      if(plan){
        assert.deepEqual(ice.players,plan.frames[i].players);assert.deepEqual(ice.puck,plan.frames[i].puck);
        if(i+1<plan.frames.length){
          assert.equal(state.route,'defend');assert.equal(state.build,i+1);assert.deepEqual(state.plan,plan);
        }else{assert.notEqual(state.route,'defend');assert.equal(state.plan,null)}
      }
      if(i===0&&reload)await restore(saved);
      if(plan||i===0)await protectedTurn(saved);
      played.push(ice);
    }
    return {draw:draw.state.ice,lost:s.ice,played};
  }finally{await page.close()}
}

(async()=>{
  const cases=examples();
  for(const engine of [chromium,webkit]){
    const browser=await engine.launch();let common;
    try{for(const [key,seed] of cases){
      let direct;
      for(const reload of [false,true])try{
        const result=await check(browser,seed,key,reload);
        const entry=[result.draw,result.lost];
        common??=entry;assert.deepEqual(entry,common,'different starting ice');
        if(reload)assert.deepEqual(result.played,direct);else direct=result.played;
        console.log(engine.name(),seed,key,reload?'reload + corrected':'clean',routes[key]);
      }catch(e){console.error(engine.name(),seed,key,reload,e);process.exitCode=1}
    }}finally{await browser.close()}
  }
})();
