// An input can arrive after the deadline but before the next animation frame.
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const {answer,prefix}=require('../helpers/hok-input.cjs');
const site=new URL(process.argv[2]||require('node:url').pathToFileURL(require.resolve('../../index.html')));
site.search='?play&debug&hok';

async function check(browser,action){
  const page=await browser.newPage({hasTouch:true,viewport:{width:1024,height:768},reducedMotion:'reduce'});
  page.setDefaultTimeout(5000);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('iceWords.hok.pilot.v1')));
  try{
    const now=Date.UTC(2025,0,1);
    await page.clock.install({time:now});await page.clock.pauseAt(now+60000);
    await page.goto(site.href);await page.waitForSelector('#hokBoard[open]');
    await page.evaluate(()=>{
      const draw=crypto.getRandomValues;
      try{crypto.getRandomValues=a=>{a[0]=2;return a};document.getElementById('hokGo').click()}
      finally{crypto.getRandomValues=draw}
    });
    const index=action==='key'||action==='repeat'?1:action==='tile'||action==='drag'?3:2;
    for(let i=0;i<index;i++){await answer(page);await page.clock.runFor(1200)}
    const before=await read();
    assert.equal(before.answers.length,index);assert.equal(before.state.ice.possession,'home');
    assert.ok(await page.isVisible('#pressure'));
    if(action==='visibility'){
      // Restore the actual paused draft in a hidden document. Resume its remainder, not a fresh 5 s.
      await page.tap('#cupExit');const saved=await read();
      assert.ok(saved.draft.left>1000&&saved.draft.left<4900);
      await page.addInitScript(()=>Object.defineProperty(document,'hidden',{value:true,configurable:true}));
      await page.reload();await page.waitForSelector('#activities button');
      await page.clock.runFor(6100);assert.deepEqual(await read(),saved);
      await page.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'))});
      assert.ok(await page.isVisible('#pressure'));
      await page.clock.runFor(saved.draft.left-50);assert.equal((await read()).losses,0);
      await page.clock.runFor(100);
    }else if(action==='repeat'){
      const letter=before.cards[index][1][0];
      await page.keyboard.press(letter);
      await page.clock.runFor(2700);await page.keyboard.press('Backspace');
      await page.clock.runFor(500);await page.keyboard.press(letter);
      await page.tap('#help');
      const retry=await read();
      assert.equal(retry.draft.high,1);assert.equal(retry.draft.typed,letter);
      assert.ok(retry.draft.left>1750&&retry.draft.left<=1800);
      await page.clock.runFor(1900);
    }else{
      const {kind,expected,finish}=await prefix(page);
      assert.equal(kind,index===1?0:index===3?4:1);
      assert.equal((await read()).draft.typed,expected);
      if(action==='drag'){
        const tile=await page.locator('#activities .tile:enabled').boundingBox();
        const box=await page.locator('#answer').boundingBox();
        await page.mouse.move(tile.x+tile.width/2,tile.y+tile.height/2);await page.mouse.down();
        await page.mouse.move(box.x+box.width/2,box.y+box.height/2,{steps:5});
        assert.ok(await page.isVisible('.wordGhost'));
      }
      // Move only the monotonic clock. RAF remains paused until after the real UI event.
      await page.evaluate(()=>{const now=performance.now.bind(performance);performance.now=()=>now()+5000});
      if(action==='hint')await page.tap('#help');
      else if(action==='drag')await page.mouse.up();
      else await finish();
      assert.equal((await read()).draft.typed,expected);
    }
    const lost=await read();
    assert.equal(lost.losses,1);assert.equal(lost.state.done,index);assert.equal(lost.state.ice.possession,'away');
    assert.deepEqual(lost.answers,before.answers);assert.deepEqual(lost.state.score,before.state.score);
    assert.equal(lost.draft.hint,action==='repeat');assert.equal(lost.draft.wrong,0);assert.deepEqual(errors,[]);
  }finally{await page.close()}
}
(async()=>{
  for(const engine of [chromium,webkit]){
    const browser=await engine.launch();
    try{
      for(const action of ['visibility','key','choice','tile','hint','drag','repeat'])await check(browser,action);
      console.log(engine.name(),'background restore, late key/choice/tile/drag/hint and repeated input OK');
    }finally{await browser.close()}
  }
})();
