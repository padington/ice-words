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
  await page.addInitScript(require('./preparation.cjs').mockVoice,true);
  await page.goto(pathToFileURL(require.resolve('../../index.html')).href+'?play');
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
    if(await page.locator('#question .listen:enabled').count())await page.locator('#question .listen:enabled').tap();
    await page.evaluate(()=>{
      const target=queue[current][1];
      if(!Activities.interactive()){for(const c of target)type(c);return}
      for(const word of queue[current][3].kind===4?target.split(' '):[target]){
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
  await answer();const earnedBoth=await stars();assert.ok(earnedBoth>first);
  await page.waitForFunction(()=>!busy);
  await page.evaluate(()=>document.querySelector('header [data-shop]').click());
  await page.tap('.place[data-id="1"]');
  await page.locator('.slot[aria-label="Красная молния · 25 звёзд"]').tap();
  await page.evaluate(()=>{const buy=$('buy');buy.click();buy.click()});
  const both=earnedBoth-25;
  await check(both);
  await page.reload();await check(both);
  assert.equal(await page.evaluate(()=>Equipment.inventory(club.wallet).length),1);
  assert.deepEqual(await page.evaluate(()=>club.wallet.owned),['sticks:0']);
  await mode(0);await check(both);
  await mode(1);await check(both);
  await page.click('#restart');await check(both);
  await page.click('#preview');await check(both);await page.click('#preview');
  await require('../helpers/friendly-entry.cjs')(page);assert.equal(await page.textContent('#cupStars'),`★ ${both}`);
  await page.click('#cupExit');await check(both);
  await page.selectOption('#topic','3');await check(both);
  await mode(2);
  for(let i=0;i<5;i++)await answer();
  await page.waitForSelector('#summary[open]');
  assert.equal(await page.textContent('#resultLevel b'),'Уровень клуба 2');
  assert.equal(await page.textContent('#resultLevel span'),'До уровня 3 ещё 2 тренировки');
  assert.equal(await page.textContent('#clubWallet'),'Уровень клуба 2');
  const earned=await page.evaluate(()=>scoring.summary().total);
  await page.waitForFunction(()=>document.querySelector('.rw-score>div:last-child b')?.textContent===String(scoring.summary().total));
  for(const [width,height] of [[768,1024],[1024,768],[390,844]]){
    await page.setViewportSize({width,height});
    const box=await page.evaluate(()=>{
      const dialog=document.querySelector('#summary');
      const font=selector=>parseFloat(getComputedStyle(dialog.querySelector(selector)).fontSize);
      return {width:dialog.offsetWidth,height:dialog.offsetHeight,overflow:dialog.scrollWidth-dialog.clientWidth,
        title:font('#result'),total:font('.rw-score>div:last-child'),actions:font('.result-actions button')};
    });
    assert.equal(box.overflow,0);
    assert.ok(box.height<=height&&box.width<=width);
    if(width>=768){
      assert.equal(box.width,663);
      assert.equal(box.title,45);
      assert.equal(box.total,31.5);
      assert.equal(box.actions,22.5);
    }
  }
  await page.locator('#summary form button').tap();
  await page.waitForSelector('#summary',{state:'hidden'});
  await check(both+earned);
  await page.reload();await check(both+earned);
  await page.selectOption('#topic','2');await check(both+earned);
  assert.deepEqual(errors,[]);console.log({first,both,earned,total:both+earned});
 } finally {await browser.close()}
})();
