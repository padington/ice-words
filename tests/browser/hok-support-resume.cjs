// #151: node tests/browser/hok-support-resume.cjs [checkout root]
'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium,webkit}=require('playwright');
const {answer,prefix}=require('../helpers/hok-input.cjs');
const root=path.resolve(process.argv[2]||path.join(__dirname,'../..'));
const site=pathToFileURL(path.join(root,'index.html')).href+'?play&debug&hok';

async function check(engine,seed){
  const lossAt=seed===35?2:4,receiver=seed===247?9:4;
  const browser=await engine.launch();
  try{
    const page=await browser.newPage({hasTouch:true,viewport:{width:1024,height:768},reducedMotion:'no-preference'});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('iceWords.hok.pilot.v1')));
    const now=new Date('2025-01-01T00:00:00Z');
    await page.clock.install({time:now});
    await page.clock.pauseAt(new Date(+now+60000));
    await page.goto(site);
    await page.waitForSelector('#hokBoard[open]');
    // Only seed the match draw. All saved checkpoints are written by the game.
    await page.evaluate(seed=>{
      const original=crypto.getRandomValues;
      try{crypto.getRandomValues=a=>{a[0]=seed;return a};$('hokGo').click()}
      finally{crypto.getRandomValues=original}
    },seed);
    const initial=await read();
    assert.equal(initial.seed,seed);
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
      if(i===lossAt){
        if(seed!==247)await possession('pass',7);
        const partial=await prefix(page,{ms:64});
        if(seed!==35)assert.ok(partial.expected.length>0,'expected a partial answer');
        await page.clock.runFor(6400);
        await ready(i);
        const stolen=await read();
        assert.equal(stolen.draft.typed,partial.expected);
        assert.equal(stolen.losses,1);
        assert.equal(stolen.answers.length,i);
        assert.equal(stolen.state.done,i);
        if(seed!==247)assert.equal(stolen.state.ice.challenged,7);
        assert.equal(stolen.state.ice.possession,'away');
        assert.match(await page.locator('#status').textContent(),/Верни шайбу/);
      }
      const word=initial.cards[i][1];
      assert.equal(await page.evaluate(()=>queue[current][1]),word);
      assert.equal(await page.locator('#progress > i').count(),20);
      const wrong=seed!==35&&i<2;
      await answer(page,{wrong,ms:64});
      assert.deepEqual(errors,[],`task ${i+1} (${word}): ${errors.join('; ')}`);
      await ready(i+1);
      const saved=await read();
      assert.equal(saved.state.done,i+1);
      assert.equal(saved.answers.length,i+1);
      assert.deepEqual(saved.answers[i],{wrong:Number(wrong),hint:false});
      assert.equal(saved.losses,i>=lossAt?1:0);
      if(i===lossAt)await possession('intercept',seed===247?4:7);
      if(i===lossAt+1){
        // The next preview used to request another support return from #4.
        await possession('pass',receiver);
        const task=await page.locator('#status').textContent();
        await page.reload();
        await ready(i+1);
        // pagehide saves the remaining time since the next card opened.
        const resumed=await read(),left=resumed.draft.left;
        assert.ok(left>0 && left<=saved.draft.left);
        assert.deepEqual(resumed,{...saved,draft:{...saved.draft,left}});
        await possession('pass',receiver);
        assert.equal(await page.locator('#status').textContent(),task);
        assert.equal(await page.locator('#progress > i.hit').count(),i+1);
      }
    }
    const final=await read();
    assert.equal(final.state.period,1);
    assert.equal(final.state.ice.kind,'whistle');
    assert.match(await page.locator('#hokInfo').textContent(),seed===35?/Самостоятельно: 20 из 20/:/Самостоятельно: 18 из 20/);
    assert.deepEqual(errors,[]);
    console.log(engine.name(),`seed=${seed}: timer before #${lossAt+1}, reload after #${lossAt+2}, 20 answers`,final.state.score);
  }finally{await browser.close()}
}
(async()=>{
  for(const engine of [chromium,webkit]){
    for(const seed of [35,40,247])try{await check(engine,seed)}catch(e){console.error(engine.name(),e);process.exitCode=1}
  }
})();
