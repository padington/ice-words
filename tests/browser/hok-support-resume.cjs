// #151: node tests/browser/hok-support-resume.cjs [checkout root]
'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium,webkit}=require('playwright');
const root=path.resolve(process.argv[2]||path.join(__dirname,'../..'));
const site=pathToFileURL(path.join(root,'index.html')).href+'?play&debug&hok';

async function check(engine){
  const browser=await engine.launch();
  try{
    const page=await browser.newPage({viewport:{width:1024,height:768},reducedMotion:'no-preference'});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('iceWords.hok.pilot.v1')));
    const now=new Date('2025-01-01T00:00:00Z');
    await page.clock.install({time:now});
    await page.clock.pauseAt(new Date(+now+60000));
    await page.goto(site);
    await page.waitForSelector('#hokBoard[open]');
    // Only seed the match draw. All saved checkpoints are written by the game.
    await page.evaluate(()=>{
      const original=crypto.getRandomValues;
      try{crypto.getRandomValues=a=>{a[0]=35;return a};$('hokGo').click()}
      finally{crypto.getRandomValues=original}
    });
    const initial=await read();
    assert.equal(initial.seed,35);
    async function ready(n){
      for(let i=0;i<32;i++){
        assert.deepEqual(errors,[],`after ${n} answers: ${errors.join('; ')}`);
        if(await page.evaluate(n=>n===20?$('hokBoard').open:!$('hokBoard').open&&!busy&&current===n,n))return;
        await page.clock.runFor(160);
      }
      assert.fail(`after ${n} answers: ${await page.locator('#hokInfo').textContent()}`);
    }
    async function possession(kind,id){
      const game=await read();
      assert.equal(game.state.ice.kind,kind);
      assert.equal(game.state.ice.puck.owner,id);
      const view=await page.evaluate(()=>{
        const actors=[...$('figures').children];
        const rings=actors.filter(g=>g.firstElementChild.getAttribute('opacity')==='1');
        return {count:actors.length,kind:$('ice').dataset.play,owners:rings.map(g=>+g.querySelector('.iw-number').textContent)};
      });
      assert.deepEqual(view,{count:12,kind,owners:[id]});
    }
    await ready(0);
    for(let i=0;i<20;i++){
      if(i===2){
        await possession('pass',7);
        await page.clock.runFor(6400);
        await ready(i);
        const stolen=await read();
        assert.equal(stolen.losses,1);
        assert.equal(stolen.answers.length,2);
        assert.equal(stolen.state.done,2);
        assert.equal(stolen.state.ice.challenged,7);
        assert.equal(stolen.state.ice.possession,'away');
        assert.match(await page.locator('#status').textContent(),/Верни шайбу/);
      }
      const word=initial.cards[i][1];
      assert.equal(await page.evaluate(()=>queue[current][1]),word);
      assert.equal(await page.locator('#progress > i').count(),20);
      for(const letter of word){
        await page.keyboard.press(letter);
        await page.clock.runFor(64);
        assert.deepEqual(errors,[],`word ${i+1} (${word}): ${errors.join('; ')}`);
      }
      await ready(i+1);
      const saved=await read();
      assert.equal(saved.state.done,i+1);
      assert.equal(saved.answers.length,i+1);
      assert.deepEqual(saved.answers[i],{wrong:0,hint:false});
      assert.equal(saved.losses,i>=2?1:0);
      if(i===2)await possession('intercept',7);
      if(i===3){
        // The next preview used to request another support return from #4.
        await possession('pass',4);
        const task=await page.locator('#status').textContent();
        await page.reload();
        await ready(4);
        // pagehide saves the remaining time since the fifth card opened.
        const resumed=await read(),left=resumed.draft.left;
        assert.ok(left>0 && left<=saved.draft.left);
        assert.deepEqual(resumed,{...saved,draft:{...saved.draft,left}});
        await possession('pass',4);
        assert.equal(await page.locator('#status').textContent(),task);
        assert.equal(await page.locator('#progress > i.hit').count(),4);
      }
    }
    const final=await read();
    assert.equal(final.state.period,1);
    assert.equal(final.state.ice.kind,'whistle');
    assert.match(await page.locator('#hokInfo').textContent(),/Самостоятельно: 20 из 20/);
    assert.deepEqual(errors,[]);
    console.log(engine.name(),'seed=35: turnover before #3, reload after #4, 20/20',final.state.score);
  }finally{await browser.close()}
}
(async()=>{
  for(const engine of [chromium,webkit]){
    try{await check(engine)}catch(e){console.error(engine.name(),e);process.exitCode=1}
  }
})();
