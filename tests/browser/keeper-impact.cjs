// Run with Playwright: node tests/browser/keeper-impact.cjs [index.html URL]
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const url=process.argv[2]||require('node:url').pathToFileURL(require.resolve('../../index.html')).href+'?play';
async function check(browser,reduce){
  const page=await browser.newPage({viewport:reduce?{width:1024,height:768}:{width:390,height:844},
    hasTouch:true,reducedMotion:reduce?'reduce':'no-preference'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(8000);
  const select=name=>page.getByRole('button',{name,exact:true}).tap();
  const snapshot=()=>page.evaluate(()=>[$('count').textContent,$('progress').querySelectorAll('.hit').length,
    $('status').textContent,!!$('layer').querySelector('path[stroke-dasharray]'),$('banner').textContent]);
  const answer=()=>page.evaluate(()=>{
    if(Activities.interactive())return Activities.auto();
    for(const c of queue[current][1])type(c);
  });
  await page.addInitScript(require('./preparation.cjs').mockVoice,true);
  await page.goto(url);await select('Вратарь');await page.selectOption('#topic','6');
  const lanes=await page.evaluate(()=>order.map(i=>['Верхний угол','По центру','Нижний угол'][i]));
  for(let i=0;i<5;i++){
    await page.waitForFunction(i=>!busy&&current===i,i);
    if(i===4)await page.reload();
    const state=[`Сейвы: ${i}/5`,i,lanes[i],true,''];
    assert.deepEqual(await snapshot(),state);
    if(!i){await page.keyboard.type('!');assert.deepEqual(await snapshot(),state)}
    if(await page.locator('#question .listen:enabled').count())await page.locator('#question .listen:enabled').tap();
    await answer();
    await page.waitForFunction(reduce=>busy&&!$('layer').childElementCount&&(reduce||$('disk').querySelector('.iw-wake')),reduce);
    assert.deepEqual(await snapshot(),[...state.slice(0,3),false,'']);
    await page.waitForFunction(()=>$('banner').textContent);
    assert.deepEqual(await snapshot(),[`Сейвы: ${i+1}/5`,i+1,i===4?'Ворота на замке!':lanes[i],false,i===4?'5 ИЗ 5!':'СЕЙВ!']);
    if(i<4){
      await page.waitForFunction(()=>$('layer').querySelector('path[stroke-dasharray]'));
      assert.equal((await snapshot())[2],lanes[i+1]);
    }
  }
  await page.tap('#repeat');await answer();await page.waitForFunction(()=>busy);
  await select('Буллит');await page.waitForTimeout(1400);
  assert.equal(await page.evaluate(()=>mode),4);
  assert.match((await snapshot())[0],/^Шаги: 0\//);assert.deepEqual(errors,[]);
  console.log(browser.browserType().name(),reduce?'reduced':'normal','5 saves, restore, repeat, interrupt OK');
  await page.close();
}
(async()=>{for(const engine of [chromium,webkit]){
  const browser=await engine.launch();
  try{await Promise.all([false,true].map(reduce=>check(browser,reduce)))}finally{await browser.close()}
}})();
