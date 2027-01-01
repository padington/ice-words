// Run with Playwright: node tests/browser/home-arena.cjs
const {chromium,webkit}=require('playwright');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
async function visit(browser,width,height){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:width===768?'reduce':'no-preference'});
  page.setDefaultTimeout(4500);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(pathToFileURL(require.resolve('../../index.html')).href+'#shop');
  const saved=()=>page.evaluate(()=>localStorage.getItem(saveKey));
  const state=await saved();
  await page.tap('[data-id="0"]');
  await page.waitForSelector('#plaza',{state:'hidden'});
  const scene=page.locator('.arenaDrawing');
  const before=await scene.innerHTML();
  const live=()=>page.evaluate(()=>Array.from(document.querySelectorAll('#ice .iw-surface,#ice .iw-signals'),el=>el.outerHTML));
  const original=await live();
  assert.equal(await scene.locator('.iw-net').count(),2);
  assert.equal(await scene.locator('.iw-signals').count(),2);
  assert.ok(await page.evaluate(()=>{
    const logo=document.getElementById('plaza').shadowRoot.getElementById('locoBadge');
    return [...document.querySelectorAll('[data-club=loko]')].every(g=>g.firstElementChild.innerHTML===logo.innerHTML);
  }));
  assert.equal(await page.locator('[data-section=badges]').count(),0);
  // The outer panorama scales; the inner rink retains its own 900 × 306 viewport.
  const checkIce=async()=>assert.ok(await scene.evaluate(el=>{
    const rink=el.querySelector('svg > svg');
    const frame=el.getBoundingClientRect(),surface=rink.querySelector('.iw-surface').getBoundingClientRect();
    return getComputedStyle(rink).height!=='auto'&&surface.bottom<=frame.bottom-2&&
      surface.top<frame.top+frame.height*.48&&surface.bottom>frame.top+frame.height*.92;
  }),'The near edge must fit inside the arena after selecting a variant');
  const checkZones=async()=>assert.ok(await page.evaluate(()=>{
    const view=document.getElementById('homeView');
    const zones=Array.from(view.querySelectorAll('button'),b=>b.getBoundingClientRect());
    const bear=view.querySelector('[data-section=mascot]').getBoundingClientRect();
    const obstacles=view.querySelectorAll('[data-club=loko], .iw-signals');
    const disjoint=(a,b)=>a.right<=b.left+.5||a.left>=b.right-.5||a.bottom<=b.top+.5||a.top>=b.bottom-.5;
    return zones.length===5&&zones.every((a,i)=>a.width>=44&&a.height>=44&&zones.slice(i+1).every(b=>disjoint(a,b)))&&
      [...obstacles].every(o=>disjoint(bear,o.getBoundingClientRect()));
  }));
  await checkZones();
  const detail=page.locator('#arenaDetail');
  async function enlarge(src,keyboard){
    const zoom=page.locator('#homeZoom');
    if(keyboard)await zoom.press('Enter');else await zoom.tap();
    assert.ok(await detail.isVisible());
    const image=detail.locator('img');
    assert.equal(await image.getAttribute('src'),src);
    assert.ok(await image.evaluate(async el=>{await el.decode();return el.naturalWidth>0&&el.getBoundingClientRect().right<=innerWidth}));
    if(width===768)assert.equal(await detail.evaluate(el=>el.getAnimations().length),0);
    if(keyboard)await page.keyboard.press('Escape');else await detail.locator('button').tap();
    await detail.waitFor({state:'hidden'});
    if(keyboard)assert.ok(await zoom.evaluate(el=>el===document.activeElement));
    assert.ok(await page.isVisible('#homeView'));
  }
  const cards=page.locator('#collection .displaySlot');
  assert.equal(await page.getAttribute('#collection','data-kind'),'rink');
  for(const [id,n] of Object.entries({rink:4,fans:4,arena:4,lamps:3})){
    const zone=page.locator(`#homeView [data-section=${id}]`);
    const rect=await zone.boundingBox();assert.ok(rect.width>=44&&rect.height>=44);
    await zone.press('Enter');
    assert.equal(await zone.getAttribute('aria-pressed'),'true');
    assert.equal(await cards.count(),n);
    assert.ok(!await page.isVisible('#checkout'));
    assert.ok(await page.evaluate(()=>profile.scrollWidth<=profile.clientWidth+1));
    for(let i=0;i<n;i++){
      const prev=await scene.innerHTML();
      await cards.nth(i).tap();
      if(id==='fans'){
        const image=scene.locator('image[data-stand]');
        assert.equal(await image.getAttribute('data-stand'),String(i+1));
        assert.ok(await image.evaluate(async el=>{
          const img=new Image();img.src=el.getAttribute('href');await img.decode();
          // Round details on the spectators must remain round in arena coordinates.
          const svg=new DOMParser().parseFromString(decodeURIComponent(img.src.split(',')[1]),'image/svg+xml').documentElement;
          const spot=svg.querySelector('[data-fan] ellipse');
          if(!spot)return false;
          let scale=el.width.baseVal.value/svg.viewBox.baseVal.width/(el.height.baseVal.value/svg.viewBox.baseVal.height);
          for(let node=spot.parentElement;node!==svg;node=node.parentElement){
            const m=node.transform.baseVal.consolidate()?.matrix;
            if(m)scale*=Math.abs(m.a/m.d);
          }
          return Math.abs(scale-1)<.001&&img.naturalWidth>0&&decodeURIComponent(img.src).includes('Я Р О С Л А В Л Ь')=== (el.dataset.stand==='1');
        }));
      }
      await checkIce();
      assert.notEqual(await scene.innerHTML(),prev);
      assert.equal(await scene.locator('[data-club="loko"]').count(),2);
      assert.equal(await page.locator('#collection [aria-pressed=true]').count(),id==='rink'?i+1:1);
      await enlarge(await cards.nth(i).locator('img').getAttribute('src'),i%2===0);
      assert.equal(await cards.nth(i).getAttribute('aria-pressed'),'true');
      assert.equal(await saved(),state);
    }
    if(width===768)assert.equal(await scene.evaluate(el=>el.getAnimations().length),0);
  }
  await page.tap('#homeView [data-section=mascot]');await checkZones();
  await enlarge(await page.getAttribute('#homeView [data-section=mascot] img','src'),true);
  await page.tap('#homeView [data-section=lamps]');await checkZones();
  assert.deepEqual(await live(),original);
  await page.tap('[data-section=rink]');assert.equal(await page.locator('#collection [aria-pressed=true]').count(),4);
  await page.tap('#homeReset');assert.equal(await scene.innerHTML(),before);
  await cards.first().tap();await cards.first().tap();assert.equal(await scene.innerHTML(),before);
  await cards.last().tap();await page.tap('#shopBack');await page.tap('[data-id="4"]');
  await page.waitForSelector('#plaza',{state:'hidden'});
  assert.equal(await page.getAttribute('#collection','data-kind'),'fans');assert.equal(await scene.innerHTML(),before);
  await page.tap('#shopBack');assert.ok(await page.isVisible('#plaza'));
  assert.equal(await saved(),state);assert.deepEqual(errors,[]);
  console.log(browser.browserType().name(),width,'OK');await page.close();
}
(async()=>{for(const engine of [webkit,chromium]){
  const b=await engine.launch();try{await Promise.all([[390,844],[768,1024],[1024,768]].map(([w,h])=>visit(b,w,h)))}finally{await b.close()}
}})();
