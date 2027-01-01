// node tests/browser/visor-preview.cjs [screenshot-directory] — synthetic profiles only.
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const url=pathToFileURL(require.resolve('../../index.html')).href;
const door='.place[data-id="2"]',visors='#shopGrid [data-section=visors]';
const card=i=>`#collection [data-model="${i}"]`;
const sample='#roomSamples [data-model="2"]';

// Compare the face, shell, glass (including opacity), number and the rest of the
// kit at match scale. Ignore animation transforms, not the artwork inside them.
function drawing(actor){
  const part=s=>actor.querySelector(s).innerHTML;
  return ['.iw-head','.iw-number','.iw-jersey','.iw-glove > g','.iw-grip > g',
    '.iw-shaft','.iw-blade','.iw-foot > g','.iw-lead > g'].map(part);
}
function trackWrites(){
  window.writes=[];
  const set=Storage.prototype.setItem;
  Storage.prototype.setItem=function(key,value){
    if(this===localStorage)window.writes.push(key);
    return set.call(this,key,value);
  };
}
// A sticky offer used to replace the helmet's price under a second tap in landscape.
async function helmetAndStock(page){
  const price=page.locator(card(2)+' small');
  const {x,y}=await price.evaluate(async tag=>{
    await Promise.all($('collection').getAnimations().map(a=>a.finished));
    const r=tag.getBoundingClientRect();
    return {x:Math.round(r.left+r.width/2),y:Math.round(r.top+r.height/2)};
  });
  const onPrice=()=>price.evaluate((tag,{x,y})=>tag.contains(document.elementFromPoint(x,y)),{x,y});
  const state=()=>page.evaluate(()=>[JSON.stringify(club.wallet),starBalance(),localStorage.getItem(saveKey)]);
  const before=await state();
  assert.deepEqual(await page.evaluate(()=>club.wallet.owned),[]);
  assert.ok(await onPrice());
  await page.touchscreen.tap(x,y);await page.touchscreen.tap(x,y);
  assert.deepEqual(await state(),before);assert.ok(await onPrice());
  assert.equal(await page.innerText('#checkout strong'),'Чёрный матовый');
  assert.ok(await page.locator('#buy').evaluate(button=>{
    const {x,y,width,height}=button.getBoundingClientRect();
    return !button.disabled&&y>=0&&y+height<=innerHeight&&button.contains(document.elementFromPoint(x+width/2,y+height/2));
  }),'purchase stays visible');
  await page.tap(visors);assert.match(await page.innerText('.visorCaption'),/Чёрный матовый/);
  await page.tap('#shopBack');await page.tap(door);await page.tap(visors);
  assert.match(await page.innerText('.visorCaption'),/«Локо»/);
  const head=()=>page.locator('#visorPlayer .iw-head').innerHTML();
  const stock=await head();assert.match(stock,/data-glass/);
  await page.tap(card(2));assert.match(await head(),/data-tint="2"/);
  await page.tap('#visorCancel');assert.equal(await head(),stock);
  assert.ok(!await page.isVisible('#checkout'));assert.deepEqual(await state(),before);
}
// A locator would follow a moving button. A second finger contact does not.
async function doubleTap(browser,width,height){
  const page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  page.setDefaultTimeout(5000);
  try{
    await page.goto(url);
    await page.evaluate(()=>localStorage.setItem(saveKey,JSON.stringify({...club,stars:9000})));
    await page.reload();await page.tap(door);
    await page.evaluate(trackWrites);
    await helmetAndStock(page);
    assert.deepEqual(await page.evaluate(()=>window.writes),[]);
    const saved=()=>page.evaluate(()=>localStorage.getItem(saveKey));
    const before=await saved();
    for(const id of [2,0,1,3,4,5])for(const edge of ['centre','top','bottom','left','right']){
      await page.tap(visors);
      const {x,y}=await page.locator(card(id)).evaluate(async(button,edge)=>{
        await Promise.all($('collection').getAnimations().map(a=>a.finished));
        const panel=$('profile');
        const below=button.getBoundingClientRect().bottom-panel.getBoundingClientRect().bottom;
        if(below>0)panel.scrollTop+=below+6;
        const {left,top,width,height,right,bottom}=button.getBoundingClientRect();
        const x=Math.round(edge==='left'?left+5:edge==='right'?right-5:left+width/2);
        const y=Math.round(edge==='top'?top+5:edge==='bottom'?bottom-5:top+height/2);
        if(!button.contains(document.elementFromPoint(x,y)))throw Error('Sample not reachable');
        window.sampleTaps=0;
        button.addEventListener('touchstart',event=>{if(event.isTrusted)window.sampleTaps++},{passive:true});
        return {x,y};
      },edge);
      await page.touchscreen.tap(x,y);await page.touchscreen.tap(x,y);
      const message=`${width} visors:${id} ${edge} (${x},${y})`;
      assert.equal(await page.evaluate(()=>club.wallet.spentStars??0),0,message);
      assert.equal(await saved(),before,message);
      assert.equal(await page.evaluate(()=>window.sampleTaps),2,message);
      assert.equal(await page.getAttribute('#collection [aria-pressed=true]','data-model'),String(id),message);
      assert.ok(await page.isEnabled('#buy'),message);
      if(process.argv[2]&&id===2&&edge==='centre')await page.screenshot({path:`${process.argv[2]}/${browser.browserType().name()}-${width}-double-tap.png`});
    }
    assert.deepEqual(await page.evaluate(()=>window.writes),[]);
    console.log(browser.browserType().name(),width,'30 double taps, no charges or writes');
  }finally{await page.close()}
}
async function check(browser,width,height){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,
    reducedMotion:width===768?'reduce':'no-preference'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(5000);
  const shot=async name=>{
    if(process.argv[2])await page.screenshot({path:`${process.argv[2]}/${browser.browserType().name()}-${width}-${name}.png`,animations:'disabled'});
  };
  const tap=selector=>page.locator(selector).tap();
  const wallet=()=>page.evaluate(()=>JSON.parse(localStorage.getItem(saveKey)).wallet);
  const snapshot=()=>page.evaluate(()=>[JSON.stringify(club),starBalance(),localStorage.getItem(saveKey),window.writes]);
  async function watch(){
    await page.evaluate(trackWrites);
    return snapshot();
  }
  async function inspect(helmet,tint,number){
    const issues=await page.evaluate(async({helmet,tint,number})=>{
      // A tap may already reach one sample while the shelf is still revealing the others.
      await Promise.all($('collection').getAnimations().map(a=>a.finished));
      const faults=[];
      const check=(ok,label)=>{if(!ok)faults.push(label)};
      const views=$('visorViews'),actor=$('visorPlayer');
      const [body,clear,colour]=views.querySelectorAll('svg');
      const product=Equipment.product('visors',tint);
      check($('checkout').querySelector('strong').textContent===product.name,'model name');
      check(actor.querySelector('.iw-number').textContent===number,'skater');
      check(actor.querySelector('.iw-jersey').innerHTML.includes('iw-red'),'match jersey');
      check(!visuals.checkRig(actor,'blue').length,'rig');
      check(clear.querySelector('[data-glass]')&&!clear.querySelector('[data-tint]'),'stock glass');
      check(colour.querySelector('[data-tint]')?.dataset.tint===String(tint),'tint ID');
      check(actor.querySelector('.iw-head').innerHTML===colour.querySelector('.iw-head').innerHTML,'magnification');
      const expected=clear.querySelector('.iw-head').cloneNode(true);
      expected.querySelector('[data-glass]').outerHTML=product.field;
      check(expected.innerHTML===colour.querySelector('.iw-head').innerHTML,'only the glass changes');
      const shell=document.createElementNS(body.namespaceURI,'g');shell.innerHTML=Equipment.product('helmets',helmet).field;
      check(clear.querySelector('.iw-helmet').innerHTML===shell.innerHTML,'shell and markings');
      const box=el=>el.getBoundingClientRect();
      check(box(clear).width>=100&&box(body).right<=box(clear).left&&box(clear).right<=box(colour).left&&
        box(colour).right<=box(views).right,'three unclipped views');
      const buttons=document.querySelectorAll('#collection button,#checkout button,#shopBack');
      for(const button of buttons){
        const b=box(button);
        check(b.width>=44&&b.height>=44&&b.top>=0&&b.bottom<=innerHeight&&
          button.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)),button.id||button.dataset.model);
      }
      const panel=$('profile');
      check(panel.scrollWidth<=panel.clientWidth+1&&panel.scrollHeight<=panel.clientHeight+1&&box(views).bottom<=innerHeight,'overflow');
      return faults;
    },{helmet,tint,number});
    assert.deepEqual(issues,[]);
  }
  async function match(number,preview){
    await tap('#shop form button');await require('../helpers/friendly-entry.cjs')(page);
    const player=page.locator(`#figures .club-skater[data-player="${number}"]`);
    assert.deepEqual(await player.evaluate(drawing),preview);
    assert.equal(await page.locator('#figures [data-tint="2"]').count(),1);
    assert.equal(await page.innerText('#cupScore'),'0:0');
    await shot('match-'+number);
  }
  try{
    // First visit, no save and no stars. A helmet on the adjacent shelf is a sample, not an unlock.
    await page.goto(url);const empty=await watch();
    await tap(door);await tap(card(2));await tap(visors);await tap(card(5));
    await inspect(2,5,'1');assert.ok(await page.isDisabled('#buy'));
    assert.ok(await page.locator('#visorPlayer-iw-red').count(),'rink hidden: local jersey paint');
    assert.equal(await page.locator('#visorPlayer [stroke="url(#visorPlayer-iw-red)"]').count(),1,'sleeve paint');
    await shot('no-stars');await tap('#visorCancel');
    assert.ok(await page.locator(card(5)).evaluate(b=>b===document.activeElement));
    assert.equal(await page.locator('#visorViews [data-tint]').count(),0);
    assert.ok(!await page.isVisible('#checkout'));
    await tap('#shopGrid [data-section=helmets]');await tap(card(6));await tap(visors);await tap(card(2));
    await inspect(6,2,'1');assert.equal(await page.innerText('#visorViews > span:nth-child(2)'),'Штатный');
    await shot('mirror');await tap('#shopBack');
    assert.deepEqual(await snapshot(),empty);

    // V2 seed 822 gives both skaters in the same friendly, without changing game functions.
    await page.evaluate(()=>{
      let w=Equipment.empty();
      for(const [kind,id,who] of [['helmets',3,'1'],['helmets',2,'2'],['visors',4,'1'],
        ['skates',1,'1'],['gloves',4,'1'],['sticks',9,'1'],['pucks',3,'1'],['practice',3,'1']]){
        w=Equipment.purchase(w,10000,kind,id);
        w=kind==='sticks'?Equipment.issue(w,0,who):Equipment.wear(w,kind,id,who);
      }
      localStorage.setItem(saveKey,JSON.stringify({...club,mode:0,topic:2,wallet:w,stars:10000}));
      localStorage.setItem('iceWords.cup.friendly.v1',JSON.stringify({ids:Array.from({length:15},(_,i)=>i),
        faults:[],done:0,ticket:{version:2,force:-1,seed:822,last:-1,previous:0,finisher:0}}));
    });
    await page.goto(url+'#shop');await page.reload();
    await page.evaluate(()=>Collection.items.visors.reverse().length);
    const before=await watch(),initial=await wallet();
    await tap(door);await page.press(visors,'Enter');await shot('shelf');
    const top=await page.locator(card(2)).boundingBox();
    for(const tint of [0,1,3,4,5,2]){
      await tap(card(tint));await inspect(3,tint,'1');
      assert.ok(Math.abs((await page.locator(card(2)).boundingBox()).y-top.y)<1,'stable targets');
      assert.equal(await page.isVisible('#buy'),tint!==4);
    }
    await shot('light');await page.keyboard.press('Escape');
    assert.ok(!await page.isVisible('#checkout'));
    assert.equal(await page.getAttribute('#visorPlayer [data-tint]','data-tint'),'4');
    assert.deepEqual(await snapshot(),before);
    await page.press(card(2),'Enter');
    const light=await page.locator('#visorPlayer').evaluate(drawing);
    const buy=await page.locator('#buy').elementHandle();
    assert.match(await buy.innerText(),/Купить · 900/);
    await tap('#buy');await buy.evaluate(button=>button.click());
    const delivered=await wallet();
    assert.deepEqual(delivered,{...initial,owned:[...initial.owned,'visors:2'],spentStars:initial.spentStars+900});
    await tap(sample);await tap('#roomStatus button:last-child');
    assert.deepEqual((await snapshot())[3],['iceWords.club.v1']);assert.deepEqual(await wallet(),delivered);
    await tap(sample);await tap('#wear');await match('1',light);

    // Reload into the locker; use another skater's own helmet. Owned glass has no Buy action.
    await page.goto(url+'?play#locker');assert.equal((await wallet()).kit['1'].visors,2);
    const paid=await watch();
    await tap('[data-bay=visors]');await tap('#roomSquad button:nth-child(2)');await tap('#roomShop');
    await tap(card(2));await inspect(2,2,'2');await shot('dark');
    const dark=await page.locator('#visorPlayer').evaluate(drawing);
    assert.equal(await page.locator('#buy').count(),0);
    await tap('#checkout button:first-of-type');await tap(sample);
    assert.match(await page.innerText('#wear'),/Передать/);assert.deepEqual(await snapshot(),paid);
    await tap('#wear');await page.reload();
    const moved=await wallet();
    assert.equal(moved.kit['1'].visors,undefined);assert.equal(moved.kit['2'].visors,2);
    assert.equal(moved.spentStars,delivered.spentStars);await match('2',dark);
    await page.goto(url+'#locker');await tap('[data-bay=visors]');await tap('#roomSquad button:nth-child(2)');
    await tap(sample);assert.equal(await page.innerText('#wear'),'Снять');await tap('#wear');await page.reload();
    const removed=await wallet();delete moved.kit['2'].visors;assert.deepEqual(removed,moved);
    assert.deepEqual(errors,[]);console.log(browser.browserType().name(),width,'preview, single purchase, match, transfer, removal OK');
  }finally{await page.close()}
}
(async()=>{for(const engine of [webkit,chromium]){
  const browser=await engine.launch();
  try{
    for(const size of [[844,390],[390,844]])await doubleTap(browser,...size);
    for(const size of [[1024,768],[768,1024],[390,844]])await check(browser,...size);
  }finally{await browser.close()}
}})();
