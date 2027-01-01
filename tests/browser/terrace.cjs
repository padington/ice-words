// Run with Playwright: node tests/browser/terrace.cjs
const {chromium,webkit}=require('playwright');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
async function check(browser,width,height){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:width===768?'reduce':'no-preference'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(5000);
  await page.goto(pathToFileURL(require.resolve('../../index.html')).href+'#shop');
  const tap=s=>page.locator(s).first().tap();
  const enter=async()=>{await tap('.place[data-id="4"]');await page.press('#fanStand','Enter')};
  const cards=page.locator('#collection .displaySlot');
  const card=id=>page.locator(`#collection .displaySlot[data-model="${id}"]`);
  const balance=()=>page.evaluate(()=>starBalance());
  const saved=()=>page.evaluate(()=>localStorage.getItem(saveKey));
  const live=()=>page.evaluate(()=>[...new Set([...document.querySelectorAll('#clubTerrace image')].map(im=>Number(im.dataset.terrace)))].sort());
  assert.deepEqual(await live(),[]);
  await enter();
  assert.equal(await cards.count(),6);
  assert.equal(await page.locator('#collection .shortfall').count(),6);
  await card(5).tap();assert.ok(await page.isDisabled('#buy'));
  assert.equal(await page.innerText('#checkout strong'),'Чемпионская фан-зона');
  assert.match(await page.innerText('#buy'),/10000/);
  await tap('#homeZoom');await page.locator('#arenaDetail img').evaluate(im=>im.decode());
  await page.keyboard.press('Escape');
  await page.evaluate(()=>{
    const state=JSON.parse(localStorage.getItem(saveKey));state.stars=31500;
    localStorage.setItem(saveKey,JSON.stringify(state));
  });
  await page.reload();await enter();
  let left=31500;
  for(const i of [5,4,3,2,1,0]){
    const start=await saved();
    await card(i).tap();
    assert.equal(await saved(),start);
    await card(i).locator('img').evaluate(im=>im.decode());
    await tap('#buy');left-=[2000,3000,4000,5000,7500,10000][i];
    assert.equal(await balance(),left);
    const bought=await saved();
    assert.equal(JSON.parse(bought).wallet.owned.at(-1),'terrace:'+i);
    assert.ok(!(await live()).includes(i));
    await tap('.delivered');await tap('#roomStatus button:last-child');
    assert.equal(await saved(),bought);
    assert.ok(!(await live()).includes(i));
    await tap(`#roomSamples [data-model="${i}"]`);await tap('#wear');
    assert.ok((await live()).includes(i));
    await tap('#roomBack');
    assert.ok(await page.locator(`#homeView [data-terrace="${i}"]`).count());
    assert.equal(await balance(),left);
  }
  await page.reload();await enter();
  const decor=()=>page.evaluate(()=>new Set(Array.from(document.querySelectorAll('#homeView [data-terrace]'),el=>el.dataset.terrace)).size);
  assert.equal(await decor(),6);
  assert.ok(await page.evaluate(()=>profile.scrollWidth<=profile.clientWidth+1));
  await card(0).tap();assert.ok(!await page.isVisible('#buy'));
  await tap('#checkout button');await tap('#roomSamples [data-model="0"]');await tap('#wear');await tap('#roomBack');
  assert.deepEqual(await live(),[1,2,3,4,5]);
  assert.equal(await decor(),5);assert.equal(await balance(),0);
  await card(0).tap();await tap('#checkout button');
  await tap('#roomSamples [data-model="0"]');await tap('#wear');await tap('#roomBack');
  assert.equal(await decor(),6);assert.equal(await balance(),0);
  await tap('#fanStand');await cards.filter({hasText:'Полные трибуны'}).tap();
  assert.equal(await page.getAttribute('#homeView [data-stand]','data-stand'),'4');
  assert.equal(await page.locator('#homeView [data-terrace="1"]').count(),1);
  assert.ok(await page.evaluate(()=>{
    const box=s=>document.querySelector('#homeView '+s).getBoundingClientRect();
    const label=box('[data-section=fans] span'),logo=box('[data-club="loko"]');
    const name=box('[data-terrace="3"] text');
    return name.left>=label.right+1&&name.right<=box('[data-section=arena] span').left&&
      box('[data-terrace="4"]').right<logo.left;
  }));
  await tap('#homeReset');assert.equal(await decor(),6);
  assert.equal(await page.getAttribute('#collection','data-kind'),'fans');
  await page.reload();
  const checkRail=async()=>{
    assert.deepEqual(await live(),[0,1,2,3,4,5]);
    assert.ok(await page.evaluate(()=>{
      const rail=$('clubTerrace'),bear=$('clubMascot').parentNode;
      const fieldY=visuals.project(400,12)[1];
      return getComputedStyle(rail).pointerEvents==='none'&&
        ['figures','disk'].every(id=>rail.compareDocumentPosition($(id))&Node.DOCUMENT_POSITION_FOLLOWING)&&
        [...rail.children].every(el=>{
          const {x,y,width,height}=el.getBBox();
          return y>=0&&y+height<fieldY&&(x+width<=bear.x.baseVal.value||x>=bear.x.baseVal.value+bear.width.baseVal.value);
        });
    }));
  };
  await page.evaluate(()=>start(0,false,true));
  await tap('#shop form button');await checkRail();
  await require('../helpers/friendly-entry.cjs')(page);await checkRail();
  assert.deepEqual(errors,[]);console.log(browser.browserType().name(),width,'OK');await page.close();
}
(async()=>{for(const engine of [webkit,chromium]){
  const b=await engine.launch();try{await Promise.all([[390,844],[768,1024],[1024,768]].map(size=>check(b,...size)))}finally{await b.close()}
}})();
