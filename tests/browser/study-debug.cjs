// node tests/browser/study-debug.cjs [URL]. The normal debug tools retain the
// real club. Entering the study index must be a hard boundary, even on reload.
const {chromium,webkit}=require('playwright');
const {mockVoice}=require('./preparation.cjs');
const assert=require('node:assert/strict');
const root=process.argv[2]||require('node:url').pathToFileURL(require.resolve('../../index.html')).href;
async function check(browser,width,height){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});
  const voice=width!==390,errors=[];
  p.setDefaultTimeout(10000);
  p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(mockVoice,voice);
  await p.addInitScript(()=>{
    const old=setTimeout;
    window.setTimeout=(f,t,...args)=>old(f,t/32,...args);
    if(!location.search.includes('debug&lessons'))return;
    for(const name of ['getItem','setItem','clear','removeItem']){
      Storage.prototype[name]=()=>{throw Error('unexpected storage call: '+name)};
    }
  });
  // WebKit may enumerate the same keys in a different order after a reload.
  const storage=()=>p.evaluate(()=>[localStorage,sessionStorage].map(store=>
    JSON.stringify(Object.keys(store).sort().map(key=>[key,store[key]]))));
  const ready=i=>p.waitForFunction(i=>!busy&&current===i&&queue[i]&&!$('challenge').hidden&&$('studyIndex').hidden,i);
  const active=()=>p.evaluate(()=>queue[current]);
  const list=()=>p.waitForSelector('#studyIndex:not([hidden])');
  try{
    await p.goto(new URL('?lessons',root).href);
    assert.equal(await p.locator('#studyIndex,#debugTools').count(),0);
    await p.tap('#plaza [data-id="0"]');await p.waitForSelector('#coach[open]');
    await p.tap('#coachGo');
    await p.waitForFunction(()=>!busy&&current===0&&career.training);
    await p.tap('#help');await p.tap('#coachBack');

    await p.evaluate(()=>{
      for(const key of ['iceWords.cup.friendly.v1','iceWords.league.v1','iceWords.course.v1:unrelated:1'])
        localStorage.setItem(key,JSON.stringify({touch:false}));
      sessionStorage.setItem('other','leave this tab alone');
    });
    const before=await storage();
    await p.goto(new URL('?debug',root).href);
    await p.tap('#debugTools summary');
    assert.deepEqual(await storage(),before);
    await p.tap('#debugTools a[href="?debug&lessons"]');await list();
    assert.match(await p.innerText('#studyStats'),/10 разделов.*156 тренировок.*42 матча.*10 кубков.*1029 разных/);
    assert.equal(await p.locator('#studySection option').count(),10);
    assert.equal(await p.locator('#studyTheme option').count(),6);
    assert.equal(await p.locator('.study-open').count(),8);
    for(const [n,count] of [[2,5],[3,5],[4,5],[5,5],[6,5],[7,5],[8,5],[9,5],[10,6]]){
      await p.selectOption('#studySection',String(n));
      assert.equal(await p.locator('#studyTheme option').count(),count);
      assert.equal(await p.locator('[data-round^=p]').count(),3);
      assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth&&$('studySection').offsetHeight>=44));
    }
    await p.fill('#studySearch','u03-recall1-1');
    assert.equal(await p.locator('.study-open').count(),1);
    await p.tap('.study-row summary');
    assert.match(await p.innerText('.study-row details'),/Ответ: camera/);
    await p.tap('.study-open');await ready(1);
    assert.equal((await active())[1],'camera');
    await p.tap('#keyC');await p.tap('#help');
    assert.equal(await p.evaluate(()=>typed),'c');
    await p.tap('#studyReveal');assert.match(await p.innerText('#studyAnswer'),/Ответ: camera/);
    await p.tap('#studyNext');await ready(2);
    assert(!(await p.isVisible('#studyAnswer')));
    const audio=await active();assert.equal(audio[3].skill,'listen');
    const direct=p.url();
    await p.tap('#question .listen');
    if(voice)assert.equal(await p.evaluate(()=>window.lastSpoken),audio[3].spoken);
    else assert.match(await p.innerText('#feedback'),/Нет звука/);
    await p.locator('#activities button').getByText(audio[1],{exact:true}).tap();
    await ready(3);
    await p.tap('#studyBack');await list();
    assert.equal(await p.inputValue('#studySearch'),'u03-recall1-1');
    assert.deepEqual(await storage(),before);
    await p.goto(direct);await ready(2);assert.deepEqual(await active(),audio);
    await p.reload({waitUntil:'load'});await ready(2);assert.deepEqual(await active(),audio);
    await p.tap('#studyPrev');await ready(1);await p.tap('#studyBack');await list();
    await p.selectOption('#studySection','10');
    await p.selectOption('#studyTheme','51');
    assert.equal(await p.locator('[data-round^=t]').count(),0);
    await p.tap('[data-round=p3]');
    assert.equal(await p.locator('.study-open').count(),7);
    const ids=()=>p.locator('.study-open small').allTextContents();
    const first=await ids();
    await p.tap('#studyReroll');assert.notDeepEqual(await ids(),first);
    const second=await ids();await p.reload();await list();assert.deepEqual(await ids(),second);
    await p.locator('.study-open').last().tap();await ready(6);
    assert.equal(await p.innerText('#count'),'Период 3 из 3');
    const last=await active();
    await p.reload();await ready(6);assert.deepEqual(await active(),last);
    await p.evaluate(()=>{
      const [,key,,m]=queue[current];
      if(m.spoken)$('question').querySelector('button').click();
      if(!m.kind){for(const c of key.toUpperCase())$('key'+c).click();return}
      for(const word of m.kind===4?key.split(' '):[key])
        [...$('activities').children].find(b=>!b.disabled&&b.textContent===word).click();
    });
    await list();
    await p.tap('[data-round=review]');assert.equal(await p.locator('.study-open').count(),5);
    await p.locator('.study-open').nth(3).tap();await ready(3);
    await p.goBack();await list();assert.deepEqual(await storage(),before);
    await p.tap('.study-test');await p.waitForSelector('#coach[open]');
    await p.tap('#coachPlan');
    assert.match(await p.innerText('#coachTotals'),/0\/156.*0\/52/);
    await p.tap('#coachPlanBack');await p.tap('#coachGo');
    await p.waitForFunction(()=>!busy&&career.training&&queue.length===8);
    await p.tap('#help');await p.reload();
    await p.waitForFunction(()=>misses.has(0)&&!busy);
    assert.equal((await storage())[0],before[0]);
    assert.notEqual((await storage())[1],before[1]);
    await p.tap('#coachBack');await p.tap('#studyReturn');await list();
    assert.equal((await storage())[0],before[0]);
    assert.deepEqual(errors,[]);
    console.log(browser.browserType().name(),width,'search, training, reading/voice, cup finish, history, isolated profile OK');
  }catch(e){
    console.error(browser.browserType().name(),width,p.url(),errors);throw e;
  }finally{await p.close()}
}
(async()=>{
  for(const engine of [chromium,webkit]){
    const b=await engine.launch();
    try{
      for(const [w,h] of [[1024,768],[768,1024],[390,844]])await check(b,w,h);
    }finally{await b.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
