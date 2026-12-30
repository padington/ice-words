// Normal motion, failure on the last letter and a second window sharing this match.
const {webkit}=require('playwright');
const assert=require('node:assert/strict');
const {answer}=require('../helpers/hok-input.cjs');
const url=process.argv[2]||require('node:url').pathToFileURL(require.resolve('../../index.html')).href;
(async()=>{
  const browser=await webkit.launch();
  try{
    const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true});
    const page=await context.newPage();
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    const ready=n=>page.waitForFunction(n=>cup?.beforeKey&&!busy&&current===n,n);
    const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('iceWords.hok.pilot.v1')));
    await page.goto(url+'?play&debug&hok');await page.tap('#hokGo');await ready(0);
    assert.ok(await page.evaluate(()=>document.body.scrollWidth<=innerWidth&&$('keys').getBoundingClientRect().bottom<=innerHeight));
    if(await page.evaluate(()=>!!navigator.locks)){
      const second=await page.context().newPage();
      await second.goto(url+'?play&debug&hok');await second.waitForSelector('#hokBoard[open]');
      assert.match(await second.innerText('#hokInfo'),/другую вкладку/);
      await second.close();await page.bringToFront();
      if(await page.isVisible('#hokBoard[open]'))await page.tap('#hokGo');
    }
    for(let i=0;i<4;i++){
      await ready(i);
      await answer(page);
    }
    const shot=await read();assert.equal(shot.answers.length,4);
    await page.reload();await ready(4);
    assert.deepEqual((await read()).state,shot.state);
    const word=shot.cards[4][1];await page.keyboard.type(word.slice(0,-1));
    const confirmed=await read();
    await page.evaluate(()=>{Storage.prototype.setItem=()=>{throw Error('test quota')}});
    await page.keyboard.type(word.at(-1));await page.waitForSelector('#hokBoard[open]');
    assert.match(await page.innerText('#hokInfo'),/сохранить ход/);assert.deepEqual(await read(),confirmed);
    await page.reload();await ready(4);
    assert.equal(await page.evaluate(()=>typed),word.slice(0,-1));
    await page.keyboard.type(word.at(-1));await ready(5);assert.equal((await read()).answers.length,5);
    assert.deepEqual(errors,[]);console.log('WebKit 390: reload, storage failure, retry OK');
  }finally{await browser.close()}
})();
