// Run with Playwright installed: node tests/browser/shared-stars.cjs
const {webkit}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
(async()=>{
 const browser=await webkit.launch();
 try {
  const page=await browser.newPage({hasTouch:true,viewport:{width:768,height:1024},reducedMotion:process.argv.includes('--motion')?'no-preference':'reduce'});
  page.setDefaultTimeout(6000);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(pathToFileURL(require.resolve('../../index.html')).href);
  await page.evaluate(()=>{
    const saved=JSON.parse(localStorage.getItem(saveKey));
    saved.stars=500;
    localStorage.setItem(saveKey,JSON.stringify(saved));
  });
  await page.reload();
  await page.selectOption('#topic','2');
  const mode=i=>page.locator('#modes button').nth(i).click();
  const answer=async()=>{
    await page.waitForFunction(()=>!busy);
    await page.evaluate(()=>{
      const target=queue[current][1];
      if(!Activities.interactive()){for(const c of target)type(c);return}
      for(const word of target.split(' ')){
        [...$('activities').children].find(b=>!b.disabled&&b.textContent.toLowerCase()===word.toLowerCase()).click();
      }
    });
  };
  const stars=()=>page.evaluate(()=>Number($('points').textContent.replace('★','').trim()));
  const check=async n=>{
    assert.equal(await stars(),n);
    assert.equal(await page.textContent('#clubStars'),String(n));
  };
  await mode(1); await answer();
  const first=await stars();assert.ok(first>500);
  await mode(2);await check(first);
  await answer();const both=await stars();assert.ok(both>first);
  await page.reload();await check(both);
  await mode(0);await check(both);
  await mode(1);await check(both);
  await page.click('#restart');await check(both);
  await page.click('#preview');await check(both);await page.click('#preview');
  await page.click('#cupEnter');assert.equal(await page.textContent('#cupStars'),`★ ${both}`);
  await page.click('#cupExit');await check(both);
  await page.selectOption('#topic','3');await check(both);
  await mode(2);
  for(let i=0;i<5;i++)await answer();
  await page.waitForSelector('#summary[open]');
  const earned=await page.evaluate(()=>scoring.summary().total);
  await page.waitForFunction(()=>document.querySelector('.rw-score>div:last-child b')?.textContent===String(scoring.summary().total));
  await check(both+earned);
  await page.reload();await check(both+earned);
  await page.selectOption('#topic','2');await check(both+earned);
  assert.deepEqual(errors,[]);console.log({first,both,earned,total:both+earned});
 } finally {await browser.close()}
})();
