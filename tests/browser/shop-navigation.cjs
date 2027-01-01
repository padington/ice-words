// Run with Playwright: node tests/browser/shop-navigation.cjs
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const url=pathToFileURL(require.resolve('../../index.html')).href;

async function geometry(page,floor,fromRoom=false){
  const faults=await page.evaluate(({first,fromRoom})=>{
    const problems=[];
    const check=(ok,label)=>{if(!ok)problems.push(label)};
    const find=selector=>document.querySelector(selector);
    const box=el=>el.getBoundingClientRect();
    const close=(a,b)=>Math.abs(a-b)<=1;
    const midX=r=>r.left+r.width/2,midY=r=>r.top+r.height/2;
    const header=find('#shop .line'),back=find(first?'#plazaBack':'#shopBack');
    const title=find('#shopTitle'),stars=find('#shopStars'),ice=header.querySelector('form button');
    const [line,route,balance,exit]=[header,back,stars,ice].map(box);
    check(header.contains(back)&&back.textContent===(fromRoom?'← В раздевалку':'← К арене'),'route in header');
    check(header.querySelectorAll('button:not([hidden])').length===2,'one return and one exit');
    check(close(line.left,route.left)&&close(line.right,exit.right)&&route.right<balance.left&&balance.right<=exit.left,'left and right controls');
    const text=document.createRange();text.selectNodeContents(title);
    check(close(midX(box(text)),midX(line)),'title centred');
    check(close(midY(route),midY(exit))&&close(midY(balance),midY(exit)),'controls on one row');
    if(innerWidth>=768)check(close(midY(box(title)),midY(exit)),'tablet title on controls row');
    const controls=[back,title,stars,ice];
    for(const [index,el] of controls.entries()){
      const a=box(el);
      check(a.width>0&&a.top>=line.top-1&&a.bottom<=line.bottom+1&&el.scrollWidth<=el.clientWidth+1&&el.scrollHeight<=el.clientHeight+1,el.id+' clipped');
      check(controls.slice(index+1).map(box).every(d=>a.right<=d.left||d.right<=a.left||a.bottom<=d.top||d.bottom<=a.top),el.id+' overlap');
      if(el.tagName==='BUTTON')check(a.width>=44&&a.height>=44&&el.contains(document.elementFromPoint(midX(a),midY(a))),'tap '+el.id);
    }
    // Compare the visible product wall, not the outer host of the SVG shelf.
    const grid=find('#shopGrid');
    const rack=first?find('#equipment').shadowRoot.querySelector('section'):find('#collection');
    const shelf=box(grid),products=box(rack);
    check(line.top>=0&&line.bottom<=shelf.top&&shelf.bottom<=products.top&&shelf.bottom<=innerHeight,'vertical order');
    check([line,products].every(r=>close(shelf.left,r.left)&&close(shelf.right,r.right)),
      `edges: shelf ${shelf.left}…${shelf.right}, products ${products.left}…${products.right}`);
    const used=[...grid.querySelectorAll('button')].reduce((width,button)=>width+box(button).width,0);
    check(close(used,grid.clientWidth),'empty columns');
    for(const el of [document.documentElement,find('#profile'),header,grid,rack])check(el.scrollWidth<=el.clientWidth+1,'horizontal overflow '+el.id);
    for(const tag of rack.querySelectorAll(first?'.slot span':'.shelfTag strong,.shelfTag small,.shortfall')){
      const a=box(tag),slot=box(tag.closest(first?'.slot':'.displaySlot'));
      check(a.left>=slot.left-1&&a.right<=slot.right+1&&a.bottom<=slot.bottom+1&&tag.scrollWidth<=tag.clientWidth+1,'label: '+tag.textContent);
    }
    return problems;
  },{first:floor===1,fromRoom});
  assert.deepEqual(faults,[],`${page.viewportSize().width} floor ${floor} fromRoom=${fromRoom}: ${faults.join(', ')}`);
}
async function check(browser,width,height){
  const reducedMotion=width===768?'reduce':'no-preference';
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(4000);
  await page.goto(url+'#shop');
  for(const floor of [3,1,2,4,5,0]){
    await page.tap(`.place[data-id="${floor}"]`);
    await page.waitForSelector('#plaza',{state:'hidden'});
    if(floor===0||floor===4){
      assert.equal(await page.locator('#homeView button').count(),5);
      await page.tap('#shopBack');assert.ok(await page.isVisible('#plaza'));continue;
    }
    const objects=page.locator('#shopGrid button');
    const n=await objects.count();assert.equal(n,[2,3].includes(floor)?3:2);
    const sizes=await objects.evaluateAll(async buttons=>Promise.all(buttons.map(async b=>{
      const img=b.querySelector('img');await img.decode();
      return [b.clientWidth,b.clientHeight,img.clientHeight,b.scrollWidth-b.clientWidth];
    })));
    for(const [w,h,img,overflow] of sizes){
      assert.ok(w>=44&&h>=44&&img>=50&&overflow<=1,JSON.stringify({width,floor,sizes}));
      assert.ok(Math.abs(w-sizes[0][0])<=1&&h===sizes[0][1]&&img===sizes[0][2]);
    }
    for(let i=n-1;i>=0;i--){
      const object=objects.nth(i);
      if(i===0)await object.press('Enter');else await object.tap();
      assert.equal(await object.getAttribute('aria-pressed'),'true');
      assert.equal(await page.locator('#shopGrid [aria-pressed=true]').count(),1);
      if(floor===1)assert.ok(await page.locator('.slot').first().isVisible());
      else assert.equal(await page.getAttribute('#collection','data-kind'),await object.getAttribute('data-section'));
      if(reducedMotion==='reduce')assert.equal(await page.evaluate(()=>document.getAnimations().some(a=>a.id==='openShelf')),false);
      await geometry(page,floor);
      if(i===1&&(floor===1||floor===2)){
        const product=page.locator(floor===1?'.slot':'.displaySlot').first();
        await product.tap();
        assert.ok(await page.isVisible('#checkout'));
        assert.ok(await product.evaluate(el=>el.matches('[data-equipped],[aria-pressed=true]')));
        await geometry(page,floor);
      }else assert.ok(!await page.isVisible('#checkout'));
    }
    await page.tap(floor===1?'#plazaBack':'#shopBack');
    assert.ok(await page.isVisible('#plaza'));
    assert.ok(await page.locator(`.place[data-id="${floor}"]`).evaluate(el=>el.getRootNode().activeElement===el));
    assert.equal(await page.locator('#shopBack:visible,#plazaBack:visible').count(),0);
  }
  // A saved locker opens without first visiting the square. Test both racks with a non-zero balance.
  await page.evaluate(()=>{
    const state=JSON.parse(localStorage.getItem(saveKey));state.stars=123456;
    for(const kind of ['pucks','visors'])state.wallet=Equipment.purchase(state.wallet,state.stars-(state.wallet.spentStars||0),kind,0);
    localStorage.setItem(saveKey,JSON.stringify(state));
  });
  await page.goto('about:blank');await page.goto(url+'#locker');
  const saved=()=>page.evaluate(()=>localStorage.getItem(saveKey));
  const before=await saved();
  for(const [floor,kind] of [[1,'pucks'],[2,'visors']]){
    const bay=page.locator(`[data-bay=${kind}]`);
    await bay.tap();await page.tap('#roomShop');
    const objects=page.locator('#shopGrid button');
    assert.equal(await objects.nth(1).getAttribute('aria-pressed'),'true');
    await geometry(page,floor,true);
    await objects.first().tap();await objects.nth(1).press('Enter');
    await geometry(page,floor,true);
    await page.locator(floor===1?'#plazaBack':'#shopBack').press('Enter');
    assert.ok(await page.isVisible('#locker'));
    assert.equal(await bay.getAttribute('aria-pressed'),'true');
    assert.equal(await page.locator('#shopBack:visible,#plazaBack:visible').count(),0);
    assert.equal(await saved(),before);
  }
  await page.tap('#roomShop');await page.tap('#shop form button');
  assert.ok(!await page.isVisible('#profile'));
  assert.deepEqual(errors,[]);console.log(browser.browserType().name(),width,'OK');await page.close();
}
(async()=>{for(const engine of [webkit,chromium]){
  const browser=await engine.launch();
  try{for(const size of [[1024,768],[768,1024],[390,844],[1440,900]])await check(browser,...size)}finally{await browser.close()}
}})();
