// node tests/browser/word-review.cjs [--shots]
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const url=require('node:url').pathToFileURL(require.resolve('../../index.html')).href+'?play';
async function check(browser,width,height){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});
  p.setDefaultTimeout(7000);
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>{const old=setTimeout;window.setTimeout=(f,t,...args)=>old(f,t/60,...args)});
  await p.addInitScript(require('./preparation.cjs').mockVoice,true);
  await p.goto(url);
  const mode=()=>p.locator('#modes button').nth(1).tap();await mode();
  await p.selectOption('#topic','6');
  const ready=i=>p.waitForFunction(i=>!busy&&current===i,i);
  const answer=async i=>{
    await ready(i);
    if(await p.locator('#question .listen:enabled').count())await p.locator('#question .listen:enabled').tap();
    await p.evaluate(()=>{
      const target=queue[current][1];
      if(!Activities.interactive()){for(const c of target)type(c);return}
      for(const word of queue[current][3].kind===4?target.split(' '):[target]){
        [...$('activities').children].find(b=>!b.disabled&&b.textContent.toLowerCase()===word.toLowerCase()).click();
      }
    });
  };
  const finish=async()=>{
    const size=await p.evaluate(()=>queue.length);
    for(let i=0;i<size;i++)await answer(i);
    await p.waitForSelector('#summary[open]');
  };
  const pending=()=>p.evaluate(()=>JSON.parse(localStorage.getItem(saveKey)).wordReview||[]);
  await ready(0);const word=await p.evaluate(()=>queue[0][1]);
  await p.tap('#help');
  await finish();
  await p.tap('#next');
  assert.deepEqual(await pending(),[{word,due:2}]);
  assert.equal(await p.evaluate(()=>queue.some(c=>c[3]?.revisit)),false);
  await finish();
  await p.tap('#next');
  if(await p.evaluate(()=>queue.length<4)){
    assert.equal(await p.evaluate(()=>queue.some(c=>c[3]?.revisit)),false);
    await p.locator('#modes button').nth(2).tap(); // Goalkeeper always has five slots.
  }
  assert.equal(await p.evaluate(()=>queue.filter(c=>c[3]?.revisit).length),1);
  await answer(0);await ready(1);
  assert.equal(await p.evaluate(()=>queue[1][1]),word);
  await p.reload();await ready(1);
  assert.equal(await p.textContent('#action'),'Вспомни слово');
  if(process.argv.includes('--shots'))await p.screenshot({path:`/tmp/iw-word-${width}.png`});
  await answer(1);await ready(2);
  assert.deepEqual(await pending(),[]);
  assert.deepEqual(errors,[]);console.log(browser.browserType().name(),width,word,'help, delay, restore, recall OK');await p.close();
}
(async()=>{for(const engine of [chromium,webkit]){
  const b=await engine.launch();
  try{await Promise.all([check(b,1024,768),check(b,768,1024)])}finally{await b.close()}
}})();
