// node tests/browser/auto-words.cjs [--shots]
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const url=require('node:url').pathToFileURL(require.resolve('../../index.html')).href+'?play';
async function check(browser,width,height){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});
  page.setDefaultTimeout(7000);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{const old=setTimeout;window.setTimeout=(f,t,...args)=>old(f,t/60,...args)});
  await page.addInitScript(require('./preparation.cjs').mockVoice,true);
  await page.goto(url);
  const order=await page.evaluate(()=>{
    const initial=topic,route=[];
    do{topic=nextPractice();route.push(topic)}while(topic!==initial&&route.length<20);
    return route;
  });
  assert.deepEqual(order,[6,7,8,9,10,11,12,13,14,0,1,2,3,4,5,15]);
  await page.selectOption('#topic','11');
  await page.locator('#modes button').nth(1).tap();
  async function finish(){
    const size=await page.evaluate(()=>queue.length);
    assert.ok(size>=2&&size<=4);
    for(let i=0;i<size;i++){
      await page.waitForFunction(i=>!busy&&current===i,i);
      if(await page.locator('#question .listen:enabled').count())await page.locator('#question .listen:enabled').tap();
      await page.evaluate(()=>{
        const target=queue[current][1];
        if(!Activities.interactive()){for(const c of target)type(c);return}
        for(const word of queue[current][3].kind===4?target.split(' '):[target]){
          [...$('activities').children].find(b=>!b.disabled&&b.textContent.toLowerCase()===word.toLowerCase()).click();
        }
      });
    }
    await page.waitForSelector('#summary[open]');
    await page.waitForFunction(()=>document.querySelector('.rw-score>div:last-child b')?.textContent===String(scoring.summary().total));
    assert.equal(await page.textContent('#next'),'Дальше: Город и транспорт →');
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem(saveKey)).topic),12);
    if(width>=768)assert.ok(await page.evaluate(()=>$('summary').scrollHeight<=$('summary').clientHeight+1));
  }
  await finish();
  if(process.argv.includes('--shots'))await page.locator('#summary').screenshot({path:`/tmp/auto-words-${width}.png`});
  await page.tap('#repeat');assert.equal(await page.inputValue('#topic'),'11');
  await finish();await page.tap('#next');assert.equal(await page.inputValue('#topic'),'12');
  const saved=await page.evaluate(()=>JSON.parse(JSON.stringify(queue)));
  await page.reload();assert.deepEqual(await page.evaluate(()=>queue),saved);
  assert.deepEqual(errors,[]);
  console.log(browser.browserType().name(),width,'repeat, next, reload OK');await page.close();
}
(async()=>{for(const engine of [chromium,webkit]){
  const browser=await engine.launch();
  try{await Promise.all([check(browser,1024,768),check(browser,768,1024),check(browser,390,844)])}
  finally{await browser.close()}
}})();
