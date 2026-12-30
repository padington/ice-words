// Run with Playwright: node tests/browser/turn.cjs
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const base=pathToFileURL(require.resolve('../../index.html')).href;
async function check(engine,k){
  const browser=await engine.launch();
  try{
    const errors=[];
    const page=await browser.newPage({hasTouch:true,viewport:k===7?{width:1024,height:768}:{width:768,height:1024}});
    page.on('pageerror',e=>errors.push(e.message));
    page.setDefaultTimeout(14000);
    await page.goto(base+'?play');
    const camera=()=>page.evaluate(()=>[$('ice').getScreenCTM().a,$('rail').getBoundingClientRect().top]);
    const before=await camera();
    await page.evaluate(k=>{
      // Pick the route without changing the saved ticket or skipping the keyboard.
      const generate=Attack.generate;
      Attack.generate=()=>generate(k);
      // This scenario reopens the second prompt as keyboard recall, not an audio choice.
      decks.listening={2:6};decks.shortListen={2:true};
      topic=2;start(0,false,true);Attack.generate=generate;
      visuals.setRate(1);
      type('!');
      for(const c of queue[current][1])type(c);
    },k);
    await page.waitForFunction(()=>step===1&&busy);
    await page.waitForFunction(()=>{
      const pos=new DOMMatrix(actors['blue-0'].style.transform);
      return visuals.unproject(pos.e,pos.f)[1]>195;
    });
    if(process.argv.includes('--shots'))await page.locator('#ice').screenshot({path:`/tmp/ice-turn-${engine.name()}-${k}.png`});
    await page.waitForFunction(()=>current===1&&!busy);
    const behind=()=>page.evaluate(()=>{
      const skater=actors['blue-0'];
      const contact=skater.getCTM().inverse().multiply($('dribble').getCTM());
      return skater.dataset.facing==='left'&&contact.e< -10&&contact.e> -50&&contact.f<0&&
        !!document.querySelector('#disk ~ use[href="#iw-turn-hook"]');
    });
    assert.ok(await behind(),'puck behind the blade at the next prompt');
    const saved=await page.evaluate(()=>[attack.k,step,queue[current][1],attack.carriers[step]]);
    assert.equal(saved[0],k);assert.equal(saved[3],0);
    // Save the same word as a typing card before reload. Choice cards start
    // a moving touch in ask(), so their live dribble is not the resting grip.
    await page.evaluate(()=>{queue[current]=queue[current].slice(0,3);ask()});
    await page.reload();
    assert.deepEqual(await page.evaluate(()=>[attack.k,step,queue[current][1],attack.carriers[step]]),saved);
    assert.ok(await behind(),'restored puck behind the blade');
    assert.deepEqual(await camera(),before,'same camera behind the net after reload');
    {
      await page.waitForFunction(()=>stolen);
      assert.equal(await page.locator('use[href="#iw-turn-hook"]').count(),0);
      assert.ok(await page.evaluate(()=>{
        const id=Attack.challenge(attack,step).id;
        const pos=new DOMMatrix(actors['red-'+id].style.transform);
        return visuals.unproject(pos.e,pos.f)[1]>210;
      }),'defender escapes below the net');
      await page.evaluate(()=>type(queue[current][1][0]));
      assert.equal(await page.evaluate(()=>stolen),false);
      await page.waitForFunction(()=>document.querySelector('use[href="#iw-turn-hook"]'));
      await page.evaluate(()=>{for(const c of queue[current][1].slice(1))type(c)});
    }
    await page.waitForFunction(()=>current===2&&!busy||$('summary').open);
    if(k===8){
      assert.equal(await page.evaluate(()=>attack.carriers[step]),1);
      await page.evaluate(()=>Activities.auto());
      await page.waitForFunction(()=>$('summary').open);
    }
    const earned=await page.evaluate(()=>scoring.summary().total);
    assert.ok(earned>0);
    assert.equal(await page.evaluate(()=>starBalance()),earned);
    await page.goto(new URL('animations.html#attacks',base).href);
    await page.locator('#attackLinks a').nth(k).click();
    await page.waitForFunction(()=>step===1);
    await page.click('#sceneReplay');
    assert.equal(await page.evaluate(()=>step),0);
    assert.equal(await page.locator('use[href="#iw-turn-hook"]').count(),0);
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.click('#sceneReplay');
    await page.waitForFunction(()=>$('banner').textContent==='ГОЛ!');
    assert.equal(await page.evaluate(()=>starBalance()),earned,'replay earns no stars');
    assert.deepEqual(errors,[]);console.log(engine.name(),k,'OK');
  }finally{await browser.close()}
}
Promise.all([chromium,webkit].flatMap(e=>[7,8].map(k=>check(e,k)))).catch(e=>{console.error(e);process.exitCode=1});
