// Run with Playwright installed: node tests/browser/arena-entry.cjs
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const base=process.argv[2]||pathToFileURL(require.resolve('../../index.html')).href;
async function check(browser,width,height,reducedMotion){
  const page=await browser.newPage({hasTouch:true,viewport:{width,height},reducedMotion});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(5000);
  const gate=page.locator('#plaza [data-id="0"]');
  const saved=()=>page.evaluate(()=>localStorage.getItem(saveKey));
  await page.goto(base);
  await gate.waitFor();
  assert.equal(await page.locator('main').isVisible(),false);
  const rect=await page.locator('#plaza').boundingBox();
  assert(rect.x>=-1&&rect.y>=-1&&rect.x+rect.width<=width+1&&rect.y+rect.height<=height+1);
  await page.keyboard.press('t');
  assert.equal(await saved(),null);
  assert.equal(await page.evaluate(()=>queue.length),0);
  await page.locator('#plaza [data-id="4"]').tap();
  await page.locator('#shopBack').tap();
  assert.equal(await saved(),null);
  assert.match(await gate.innerText(),/На лёд/);
  if(reducedMotion==='reduce')await gate.press('Enter');else await gate.tap();
  await page.waitForSelector('#coach[open]');
  assert.equal(await saved(),null);
  assert.equal(await page.locator('#coachFree,#coachLeague,#leagueHint').count(),0);
  await page.keyboard.press('Escape');
  await page.waitForFunction(()=>queue.length>0&&!$('profile').open);
  assert.deepEqual(await page.locator('#modes button').allInnerTexts(),['Атака','Буллит','Вратарь','Защита']);
  await page.tap('#coachBack');
  await page.keyboard.press('Escape');
  await page.waitForSelector('#modes');
  const checkpoint=await saved();
  assert(checkpoint);
  await page.reload();
  await page.waitForSelector('#ice');
  await page.click('header [data-shop]');
  assert.equal(await gate.innerText(),'Арена');
  await gate.click();
  await page.waitForSelector('#shopShelf');
  assert.equal(await page.isVisible('#arenaLocker'),false);
  await page.goto(base+'?visit=2');
  await gate.waitFor();
  assert.match(await gate.innerText(),/Продолжить/);
  const previous=await saved();
  await gate.tap();
  await page.waitForSelector("#coach[open]");
  await page.keyboard.press('Escape');
  await page.waitForFunction(()=>queue.length>0);
  assert.deepEqual(await page.evaluate(()=>queue),Object.values(JSON.parse(previous).matches)[0].queue);
  // A direct URL must offer the same real square, not just the shop overlay.
  await page.goto(base+'?play');
  const exit=page.locator('#rinkSquare');
  const square=page.locator('#plaza [data-id="6"]');
  await page.selectOption('#topic','12');
  await page.locator('#modes button').filter({hasText:'Вратарь'}).tap();
  await page.waitForFunction(()=>!busy&&mode===5&&queue.length);
  const read=()=>page.evaluate(()=>JSON.stringify([current,queue,typed,mode,topic]));
  await page.keyboard.press(await page.evaluate(()=>queue[current][1][0].toLowerCase()));
  assert.equal(await page.evaluate(()=>typed.length),1);
  const before=await read();
  for(const action of ['keyboard','touch']){
    const box=await exit.boundingBox();
    assert(box.x<40&&box.y<40&&box.width>=44&&box.height>=44,JSON.stringify(box));
    if(action==='keyboard')await exit.press('Space');else await exit.tap();
    await square.waitFor();
    assert(await page.isVisible('#plaza [data-id="7"]'));
    await square.tap();await page.waitForFunction(()=>!busy&&!$('profile').open&&mode===5);
    assert.equal(await read(),before);
  }
  await exit.tap();await gate.tap();await page.tap('#coachSquare');await square.waitFor();
  assert.deepEqual(errors,[]);
  console.log(browser.browserType().name(),width,height,reducedMotion,'OK');
  await page.close();
}
(async()=>{
  for(const engine of [chromium,webkit]){
    const browser=await engine.launch();
    try{await Promise.all([check(browser,1024,768,'no-preference'),check(browser,768,1024,'reduce'),check(browser,390,844,'reduce')])}
    finally{await browser.close()}
  }
})();
