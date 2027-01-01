// node tests/browser/practiced-cup.cjs
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const url=require('node:url').pathToFileURL(require.resolve('../../index.html')).href+'?play';
async function check(browser,width,height){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});
  p.setDefaultTimeout(7000);
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>{const old=setTimeout;window.setTimeout=(f,t,...args)=>old(f,t/60,...args)});
  await p.goto(url);
  await p.locator('#modes button').nth(2).tap();
  // Five original words on the recall hand. Listening credits are tested separately.
  await p.evaluate(()=>{decks.listening={6:6}});
  await p.selectOption('#topic','6');
  const words=()=>p.evaluate(()=>queue.map(c=>c[1]));
  const training=await words();assert.equal(training.length,5);
  for(let i=0;i<5;i++){
    await p.waitForFunction(i=>!busy&&current===i,i);
    await p.evaluate(()=>{
      const target=queue[current][1];
      if(!Activities.interactive()){for(const c of target)type(c);return}
      [...$('activities').children].find(b=>!b.disabled&&b.textContent===target).click();
    });
  }
  await p.tap('#next');await p.reload();
  await p.selectOption('#topic','6');
  const club=()=>p.evaluate(()=>localStorage.getItem(saveKey));
  const before=await club();
  assert.deepEqual(JSON.parse(before).practicedWords,training.slice().reverse());
  await require('../helpers/friendly-entry.cjs')(p);const game=await words();
  const match=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('iceWords.cup.friendly.v1')));
  const fixture=await match();
  assert.equal(fixture.game.state.period,1);
  assert.equal(fixture.game.answers.length,0);
  assert.deepEqual(fixture.themes,[6,6,6]);
  assert.deepEqual(game.slice(0,2),training.slice().reverse().slice(0,2));
  assert.ok(training.every(w=>fixture.plan.some(c=>c[1]===w)));
  await p.keyboard.type(game[0]);await p.waitForFunction(()=>current===1&&!busy);
  const played=await match();
  assert.equal(played.game.answers.length,1);
  assert.equal(await club(),before);
  await p.reload();await require('../helpers/friendly-entry.cjs')(p);assert.deepEqual(await words(),game);
  const resumed=await match();
  assert.deepEqual(resumed.plan,fixture.plan);
  assert.deepEqual(resumed.game.state,played.game.state);
  assert.deepEqual(resumed.game.answers,played.game.answers);
  assert.deepEqual(errors,[]);console.log(browser.browserType().name(),width,'5 practiced words, reload OK');await p.close();
}
(async()=>{for(const engine of [chromium,webkit]){
  const b=await engine.launch();
  try{await Promise.all([check(b,1024,768),check(b,768,1024)])}finally{await b.close()}
}})();
