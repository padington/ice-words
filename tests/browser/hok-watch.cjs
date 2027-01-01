// node tests/browser/hok-watch.cjs [index.html or URL]
'use strict';
const assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const {webkit,chromium}=require('playwright'),{watchGame}=require('../../hockey/match/hok-watch.js');
const site=new URL(process.argv[2]||require.resolve('../../index.html'),pathToFileURL(process.cwd()+'/'));
const game=watchGame(2);
async function run(engine){
  const browser=await engine.launch();
  try{
    const page=await browser.newPage({hasTouch:true,viewport:engine===webkit?{width:768,height:1024}:{width:1024,height:768}});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    const start=Date.UTC(2026,0,1);await page.clock.install({time:start});await page.clock.pauseAt(start+60000);
    const wait=ms=>page.clock.runFor(ms),tap=id=>page.tap('#wt'+id);
    const read=()=>page.evaluate(()=>({score:$('wtScore').textContent,button:$('wtToggle').textContent,
      id:$('wtId').textContent,frame:$('ice').dataset.play,period:$('wtPeriod').textContent,
      step:+$('wtRange').value,players:$('figures').children.length,width:document.body.scrollWidth<=innerWidth,
      visible:!$('keys').getClientRects().length&&!!$('ice').getClientRects().length}));
    const board=()=>page.evaluate(()=>$('ice').outerHTML);
    site.search='?play&debug&watch&match=2';await page.goto(site.href);
    if(process.env.SHA)assert.equal(await page.locator('meta[name=release]').getAttribute('content'),process.env.SHA);
    const store=()=>page.evaluate(()=>JSON.stringify(localStorage));
    const original=await store();
    await wait(100);await tap('Toggle');const still=await board();await wait(1500);assert.equal(await board(),still);
    await tap('Toggle');await wait(1200);assert.ok((await read()).step>1);
    await tap('Replay');await wait(4500);const saved=await read();assert.equal(saved.button,'Продолжить');
    await tap('Prev');await wait(4500);assert.equal((await read()).step,saved.step-1);
    await tap('Next');await wait(4500);assert.deepEqual(await read(),saved);
    await tap('New');const fresh=await read();assert.equal(fresh.step,1);assert.notEqual(fresh.id,saved.id);
    await page.locator('#wtSpeed').selectOption('0.25');await wait(300);assert.equal((await read()).step,1);
    site.searchParams.set('move',39);await page.goto(site.href);await wait(5000);
    const shared=await read();assert.equal(shared.step,39);assert.equal(shared.button,'Продолжить');
    await page.goto(site.href.replace('&move=39',''));await page.locator('#wtSpeed').selectOption('2');
    const seen=new Set();
    for(let i=0;i<700;i++){
      const s=await read();seen.add(s.step);assert.ok(s.width&&s.visible);assert.equal(s.players,12);
      if(s.button==='Сначала')break;
      await wait(120);
    }
    const end=await read();assert.equal(end.button,'Сначала');assert.equal(end.frame,'whistle');
    assert.equal(seen.size,60);assert.equal(end.period,'3-й период');
    const {home,away}=game.at(-1).turn.next.score;assert.equal(end.score,home+' : '+away);
    await tap('Toggle');assert.equal((await read()).score,'0 : 0');
    assert.equal(await store(),original);assert.deepEqual(errors,[]);
    console.log(engine.name(),seen.size,end.score,'pause, seek, replay, restart, storage OK');
  }finally{await browser.close()}
}
(async()=>{for(const engine of [chromium,webkit])await run(engine)})();
