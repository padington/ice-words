// node tests/browser/coach-paths.cjs [staged site URL]
// A fresh browser context, then a new tab in that same profile, without seeding storage.
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const {mockVoice,listen}=require('./preparation.cjs');
const site=process.argv[2]||require('node:url').pathToFileURL(require.resolve('../../index.html')).href;
async function check(engine){
  const browser=await engine.launch();
  try{
    const context=await browser.newContext({viewport:{width:1024,height:768},hasTouch:true,reducedMotion:'reduce'});
    await context.addInitScript(mockVoice,false);
    const errors=[];
    const open=async label=>{
      const p=await context.newPage();
      p.on('pageerror',err=>errors.push(err.message));
      p.setDefaultTimeout(8000);
      await p.goto(site);
      const arena=p.locator('#plaza [data-id="0"]');
      assert.match(await arena.innerText(),label);
      await arena.tap();
      await p.waitForSelector('#coach[open]');
      return p;
    };
    let p=await open(/На лёд/);
    assert.equal(await p.locator('#coachTips').count(),0);
    assert.ok(await p.evaluate(()=>!window.LokoLeague.unlocked()));
    assert.equal(await p.locator('#coachFree,#coachLeague,#leagueHint').count(),0);
    await p.evaluate(()=>window.LokoLeague.open(()=>{}));
    assert.equal(await p.locator('#league[open]').count(),0);
    const ready=n=>p.waitForFunction(n=>career.training&&!busy&&current===n&&!$('coach').open,n);
    const snapshot=()=>p.evaluate(()=>[club.junior,queue,current,typed,step,[...misses],starBalance()]);
    assert.match(await p.innerText('#coachGo'),/1 из 4/);
    await p.tap('#coachGo');await ready(0);
    const answer=await p.evaluate(()=>queue[0][1]);
    await p.locator('#activities button').getByText(answer,{exact:true}).tap();
    await ready(1);
    const saved=await snapshot();
    await p.close();
    p=await open(/Продолжить/);
    assert.match(await p.innerText('#coachNote'),/2 из 8/);
    await p.tap('#coachPlan');await p.waitForSelector('#coachSchedule');await p.tap('#coachPlanBack');
    await p.tap('#coachGo');await ready(1);
    assert.deepEqual(await snapshot(),saved);
    await p.tap('#coachBack');await p.tap('#coachSquare');
    const door=id=>p.locator('#plaza [data-id="'+id+'"]');
    await door(7).tap();await p.waitForSelector('#matchHall[open]');
    assert.ok(await p.isDisabled('#leagueEnter'));
    assert.match(await p.innerText('#leagueEnter'),/Заверши/);
    await p.tap('#cupEnter');await p.waitForSelector('#cupBar');
    assert.deepEqual(await p.evaluate(()=>[cup.continuous,$('figures').children.length,queue.length]),[true,12,5]);
    await p.tap('#cupExit');await p.tap('#matchBack');
    await door(6).tap();
    await p.waitForSelector('#modes button');
    const drills=['Атака','Буллит','Вратарь','Защита'];
    assert.deepEqual(await p.locator('#modes button').allInnerTexts(),drills);
    for(const name of drills)await p.getByRole('button',{name,exact:true}).tap();
    await p.reload();await p.waitForSelector('#modes button');
    assert.deepEqual(await p.locator('#modes button').allInnerTexts(),drills);
    assert.ok(await p.isHidden('#cupEnter'));
    assert.match(await p.innerText('#rinkSquare'),/На площадь/);
    await p.tap('#rinkSquare');await door(0).tap();
    assert.ok(await p.evaluate(()=>!window.LokoLeague.unlocked()));
    await p.tap('#coachGo');await ready(1);
    assert.deepEqual(await snapshot(),saved);
    const cards=await p.evaluate(()=>queue);
    for(let i=1;i<cards.length;i++){
      await ready(i);
      const [,key,,meta]=cards[i];
      if(meta.spoken)await listen(p,meta,false);
      for(const word of meta.kind===4?key.split(' '):[key]){
        await p.locator('#activities button:enabled').getByText(word,{exact:true}).first().tap();
      }
    }
    await p.waitForSelector('#coach[open]');
    assert.ok(await p.evaluate(()=>window.LokoLeague.unlocked()));
    assert.equal(await p.locator('#coachFree,#coachLeague,#leagueHint').count(),0);
    await p.close();p=await open(/Продолжить|На лёд/);
    assert.ok(await p.evaluate(()=>window.LokoLeague.unlocked()));
    await p.tap('#coachGo');await ready(0);
    const next=await snapshot();
    await p.tap('#coachBack');await p.tap('#coachSquare');await door(7).tap();await p.tap('#leagueEnter');
    await p.tap('#league [data-action="play"]');
    await p.waitForFunction(()=>cup?.continuous&&!busy&&current===0);
    assert.equal(await p.locator('#figures > g').count(),12);
    assert.equal(await p.evaluate(()=>queue.length),20);
    await p.reload();await door(7).tap();await p.tap('#leagueEnter');await p.tap('#league [data-action="play"]');
    await p.waitForFunction(()=>cup?.continuous&&!busy&&current===0);
    await p.tap('#cupExit');await p.tap('#league [data-action="back"]');await p.tap('#matchBack');await door(0).tap();
    await p.tap('#coachGo');await ready(0);
    assert.deepEqual(await snapshot(),next);
    assert.deepEqual(errors,[]);
    console.log(engine.name(),'first visit, resume, training, 5v5 and return OK');
  }finally{await browser.close()}
}
(async()=>{for(const engine of [chromium,webkit])await check(engine)})();
