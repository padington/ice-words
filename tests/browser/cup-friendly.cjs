// node tests/browser/cup-friendly.cjs [URL]
// Play from the public square on a fresh profile, then upgrade a CUP-01 save.
const {chromium,webkit}=require('playwright');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const url=process.argv[2]||pathToFileURL(require.resolve('../../index.html')).href;
const key='iceWords.cup.friendly.v1';
// Each row: missed cards, period score, running score. The last period alone
// would give the wrong verdict for both the draw and the loss.
const scenarios=[
  [1024,768,'Победа!',[[[],'1:0','1:0'],[[],'1:0','2:0'],[[],'1:0','3:0']]],
  [768,1024,'Ничья',[[[3],'1:1','1:1'],[[],'1:0','2:1'],[[0,1,4],'0:1','2:2']]],
  [375,667,'Поражение',[[[0,1,3,4],'0:2','0:2'],[[0,3,4],'1:2','1:4'],[[0],'1:0','2:4']]]
];
async function check(browser,width,height,verdict,rounds){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(10000);
  const club=()=>page.evaluate(()=>localStorage.getItem('iceWords.club.v1'));
  const match=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
  const score=()=>page.innerText('#cupScore');
  const ready=i=>page.waitForFunction(i=>cup&&current===i&&!busy,i);
  const cards=()=>page.evaluate(()=>queue);
  await page.goto(url);
  assert.equal(await match(),null);
  await page.tap('#plaza [data-id="0"]');
  await page.tap('#coachFree');
  await page.waitForFunction(()=>queue.length>0);
  const original=await club(),practice=await cards();
  await page.tap('#cupEnter');
  const {ids,rest}=await match();
  assert.equal(ids.length,15);
  assert.equal(new Set(ids).size,15);
  const plan=await page.evaluate(ids=>{const pool=friendlyPool(topics);return ids.map(i=>pool[i])},ids);
  assert.ok(plan.every(c=>c[1].length<=4));
  const past=[];
  for(const [period,[faults,local,total]] of rounds.entries()){
    const hand=plan.slice(period*5,period*5+5);
    assert.deepEqual(await cards(),hand);
    assert.equal(await score(),period?rounds[period-1][2]:'0:0');
    assert.equal(await page.innerText('#count'),`Период ${period+1} из 3`);
    assert.equal(await page.isVisible('#cupReplay'),false);
    for(const [i,[,word]] of hand.entries()){
      await ready(i);
      if(i>=3){
        assert.equal(await page.locator('#ice[data-defense] .iw-net').count(),2);
        assert.equal(await page.locator('#figures .iw-mitt').count(),2);
      }
      assert.equal(await page.innerText('#number'),`${i+1} / 5`);
      if(faults.includes(i)){
        await page.keyboard.press(word[0]==='z'?'x':'z');
        await page.tap('#help');await page.tap('#help');
      }
      if((period===0&&i===1)||(period===1&&i===3)){
        await page.keyboard.type(word[0]);
        const saved=await match();
        assert.equal(saved.typed,word[0]);
        assert.deepEqual(saved.draft,{wrong:faults.includes(i),hint:faults.includes(i)});
        const position=await page.evaluate(()=>[current,step,typed]);
        await page.reload();await ready(i);
        assert.deepEqual(await match(),saved);
        assert.deepEqual(await cards(),hand);
        assert.deepEqual(await page.evaluate(()=>[current,step,typed]),position);
        await page.keyboard.press('Backspace');
        assert.equal((await match()).typed,'');
      }
      await page.keyboard.type(word);
      // A refresh during a shot or the final save must see the completed answer.
      if((period===1&&i===2)||(period===2&&i===4)){
        const saved=await match();
        assert.equal(saved.done,i+1);assert.equal(saved.typed,'');
        await page.reload();
        assert.deepEqual(await match(),saved);
      }
    }
    const final=period===2;
    await page.waitForSelector(final?'#cupReplay:visible':'#cupContinue:visible');
    const saved=await match();
    assert.deepEqual(saved.ids,ids);assert.deepEqual(saved.rest,rest);
    assert.deepEqual(saved.past,past);assert.deepEqual(saved.faults,faults);
    assert.equal(saved.done,5);assert.equal(await score(),total);
    assert.equal(await club(),original);
    await page.keyboard.type('x');
    await page.reload();
    assert.deepEqual(await match(),saved);assert.equal(await score(),total);
    assert.equal(await page.isVisible('#cupReplay'),final);
    assert.equal(await page.isVisible('#cupContinue'),!final);
    assert.equal(await page.isVisible('#challenge'),false);
    if(final){
      assert.equal(await page.innerText('#action'),verdict);
      assert.match(await page.innerText('#explain'),/из 9 .*из 6/);
      break;
    }
    assert.equal(await page.innerText('#status'),'Перерыв');
    assert.equal(await page.innerText('#action'),`Счёт периода — ${local}`);
    const next=page.locator('#cupContinue');
    assert.match(await next.innerText(),new RegExp(`${period+2}-й период`));
    const box=await next.boundingBox();
    assert.ok(box.height>=44&&box.x>=0&&box.x+box.width<=width&&box.y+box.height<=height);
    if(period===0)await next.press('Enter');
    else{
      await page.tap('#cupExit');assert.deepEqual(await cards(),practice);
      await page.tap('#cupEnter');assert.deepEqual(await match(),saved);
      await page.evaluate(()=>{const button=$('cupContinue');button.click();button.click()});
    }
    past.push(faults);
    assert.deepEqual((await match()).past,past);assert.equal((await match()).done,0);
  }
  await page.tap('#cupReplay');
  assert.equal(await score(),'0:0');assert.deepEqual(new Set((await match()).ids),new Set(rest.slice(0,15)));
  await page.tap('#cupExit');await page.reload();
  assert.equal(await page.isVisible('#cupBar'),false);
  assert.deepEqual(await cards(),practice);

  // Old games have no past, rest, draft or ticket. Keep their five-card finish
  // and their original outcome instead of turning them into an intermission.
  const [faults,expected]=rounds[0];
  const legacy={ids:[0,1,2,3,4],done:3,faults:faults.filter(i=>i<3)};
  await page.evaluate(({key,legacy})=>localStorage.setItem(key,JSON.stringify(legacy)),{key,legacy});
  await page.tap('#cupEnter');
  for(const i of [3,4]){
    await ready(i);
    if(faults.includes(i)){await page.tap('#help');await page.tap('#help')}
    await page.keyboard.type((await cards())[i][1]);
  }
  await page.waitForSelector('#cupReplay:visible');
  assert.equal(await score(),expected);
  await page.reload();await page.tap('#cupEnter');
  assert.equal(await score(),expected);assert.deepEqual((await match()).faults,faults);
  await page.tap('#cupReplay');assert.equal((await match()).ids.length,15);
  await page.tap('#cupExit');
  assert.deepEqual(await cards(),practice);assert.equal(await club(),original);
  assert.equal(await page.evaluate(()=>Object.keys(localStorage).some(k=>k.startsWith('iceWords.course.'))),false);
  assert.deepEqual(errors,[]);
  console.log(browser.browserType().name(),width,height,rounds.map(r=>r[2]).join(' → '),verdict,'legacy',expected,'reload, replay, exit OK');
  await page.close();
}
(async()=>{for(const engine of [chromium,webkit]){
  const browser=await engine.launch();
  try{await Promise.all(scenarios.map(args=>check(browser,...args)))}
  finally{await browser.close()}
}})();
