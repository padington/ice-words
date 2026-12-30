// node tests/browser/club-store.cjs — real arena bindings, disposable browser profiles.
const {webkit,chromium}=require('playwright');
const assert=require('node:assert/strict');
const url=require('node:url').pathToFileURL(require.resolve('../../index.html')).href+'?play';
const raw=p=>p.evaluate(()=>localStorage.getItem(saveKey));
const failWrites=p=>p.evaluate(()=>{
  const set=Storage.prototype.setItem;
  Storage.prototype.setItem=function(key,value){
    if(key===saveKey)throw new DOMException('simulated quota','QuotaExceededError');
    return set.call(this,key,value);
  };
});
async function check(browser){
  const p=await browser.newPage({hasTouch:true,viewport:{width:1024,height:768},reducedMotion:'reduce'});
  p.setDefaultTimeout(7500);
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(url);
  await p.evaluate(()=>{
    const queue=topics[6].items.slice(0,5),score={stats:{total:80,answers:4,base:70,autonomy:10}};
    const match={queue,current:4,step:4,typed:'duc',misses:[],score};
    localStorage.setItem('iceSeason2','{"5:6":10}');
    localStorage.setItem('iceWords.club.v1',JSON.stringify({mode:5,topic:6,stars:70,records:{'5:6':1},best:{},
      wordReview:[{word:'duck',due:2}],matches:{'5:6':match}}));
  });
  await p.reload();
  assert.deepEqual(await p.evaluate(()=>[typed,scoring.snapshot().stats.base,playedGames(),starBalance(),
    Equipment.valid(club.wallet),club.junior===undefined]),['duc',80,1,150,true,true]);
  const draft=await raw(p);
  await failWrites(p);
  await p.keyboard.press('k');
  await p.waitForSelector('#summary[open]');
  assert.match(await p.innerText('#report'),/Не удалось сохранить/);
  assert.deepEqual(await p.evaluate(()=>[revision,JSON.stringify(club),starBalance(),records===club.records]),[draft,draft,150,true]);
  assert.equal(await raw(p),draft);

  await p.reload();
  await p.evaluate(()=>{
    window.gains=[];
    Rewards.gain=()=>gains.push([revision===localStorage.getItem(saveKey),records===club.records,
      records['5:6'],club.topic,!club.matches['5:6'],club.practicedWords,starBalance()===club.stars]);
  });
  await p.keyboard.press('k');
  assert.deepEqual(await p.evaluate(()=>gains),[[true,true,2,7,true,['duck'],true]]);
  await p.reload();
  assert.equal(await p.evaluate(()=>playedGames()),2);

  // The period controller mutates junior before persisting, then rolls back via revision.
  await p.evaluate(()=>{club.junior={unit:0,step:4};persistClub(club)});
  await p.tap('#coachBack');await p.tap('#coachGo');
  await p.waitForFunction(()=>cup?.continuous&&!busy);
  const period=await raw(p);
  await failWrites(p);await p.tap('#help');
  assert.match(await p.innerText('#cupSave'),/Не удалось сохранить/);
  assert.deepEqual(await p.evaluate(()=>[revision,club.junior,records===club.records]),[period,JSON.parse(period).junior,true]);
  assert.equal(await raw(p),period);

  // Restart under quota pressure, then re-enter the same mode. A committed
  // hand cannot also be restored on top of its provisional banked stars.
  const restart=await browser.newPage({hasTouch:true,reducedMotion:'reduce'});
  await restart.goto(url);
  await restart.evaluate(()=>{
    const match={queue:topics[6].items.slice(0,5),current:1,step:1,typed:'',misses:[],
      score:{stats:{total:29,answers:1,base:29,autonomy:0}}};
    localStorage.setItem(saveKey,JSON.stringify({mode:5,topic:6,stars:0,records:{},best:{},matches:{'5:6':match}}));
  });
  await restart.reload();
  const committed=await raw(restart);
  await failWrites(restart);
  await restart.tap('#restart');
  assert.equal(await restart.evaluate(()=>starBalance()),29);
  await restart.locator('#modes button').getByText('Вратарь',{exact:true}).tap();
  assert.deepEqual(await restart.evaluate(()=>[starBalance(),current,club.matches['5:6'].current]),[29,0,1]);
  assert.equal(await raw(restart),committed);
  await restart.reload();
  assert.deepEqual(await restart.evaluate(()=>[starBalance(),current]),[29,1]);
  await restart.close();

  await p.addInitScript(()=>{
    Object.defineProperty(window,'localStorage',{get(){throw new DOMException('blocked','SecurityError')}});
  });
  await p.goto(url+'&fresh'); // New navigation, not a reload of the coach's history entry.
  assert.match(await p.textContent('#saveStatus'),/Сохранение недоступно/);
  assert.equal(await p.evaluate(()=>!busy&&queue.length>0&&revision===null),true);
  assert.deepEqual(errors,[]);
  console.log(browser.browserType().name(),'legacy draft, final recovery, effect order, coach rollback, denied storage OK');
}
(async()=>{
  for(const engine of [webkit,chromium]){
    const browser=await engine.launch();
    try{await check(browser)}finally{await browser.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
