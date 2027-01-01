// node tests/browser/coach-calendar.cjs [--shots]
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const url=require('node:url').pathToFileURL(require.resolve('../../index.html')).href;
async function check(b,width,height){
  const p=await b.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(7000);
  const active='#coachList [aria-current=step]';
  const board=async()=>{
    await p.waitForSelector('#coach[open] #coachGo');
    assert.equal(await p.isVisible('#coachSchedule'),false);
    assert.equal(await p.isVisible('#coachWords'),false);
    await p.tap('#coachPlan');
    await p.waitForSelector('#coach[open] #coachList details[open]');
  };
  const saved=()=>p.evaluate(()=>localStorage.getItem(saveKey));
  const shot=async tag=>{if(process.argv.includes('--shots'))await p.screenshot({path:`/tmp/coach-${width}-${tag}.png`})};
  await p.goto(url+'?play');await p.tap('#coachBack');
  await shot('compact');
  const draft=await saved();
  assert.equal(await p.innerText('#coachTitle'),'Давай знакомиться!');
  assert.equal(await p.innerText('#coachGo'),'Начать тренировку 1 из 4 →');
  assert.equal((await p.textContent('#coachPlan')).trim(),'Учебная программа');
  for(const button of await p.locator('#coachFront button:visible').all()){
    assert(await button.evaluate(el=>el.scrollWidth<=el.clientWidth&&el.offsetHeight>=44),await button.innerText());
  }
  assert.equal(await p.locator('#coachTrack .next').innerText(),'1');
  assert.equal(await p.isVisible('#coachNote'),false);
  assert(await p.locator('#coach').evaluate(el=>el.scrollHeight<=el.clientHeight));
  await p.tap('#coachPlan');assert.match(await p.innerText('#coachWords'),/My name is/);
  await p.keyboard.press('Escape');assert.equal(await p.evaluate(()=>document.activeElement.id),'coachPlan');
  await p.locator('#coachPlan').press('Enter');await p.tap('#coachSchedule .coach-return');
  assert.equal(await p.evaluate(()=>document.activeElement.id),'coachPlan');
  assert.equal(await saved(),draft);await board();
  const end=await p.evaluate(()=>CoachBook.limit);
  const [lessons,fixtures]=[[34,11],[48,16],[62,21],[76,26],[92,31],[108,36],[124,41],[138,46],[156,52]][end-2];
  const totals=(played,passed)=>new RegExp(played+'/'+lessons+'.*'+passed+'/'+fixtures);
  assert.equal(await p.locator('#coachList details').count(),fixtures);
  assert.equal(await p.locator('#coachList li').count(),lessons+fixtures);
  assert.equal(await p.locator(active).count(),1);
  assert.match(await p.innerText(active),/Давай знакомиться/);
  assert.match(await p.innerText('#coachTotals'),totals(0,0));
  assert.ok(await p.locator('#coach').evaluate(el=>el.scrollWidth<=el.clientWidth));
  await shot('first');
  const before=await saved();
  await p.tap('#coachList [data-unit="9"] summary');
  assert.equal(await p.locator('#coachList [data-unit="9"] li').count(),6);
  assert.equal(await p.locator('#coachList [data-unit="9"] button').count(),0);
  assert.equal(await saved(),before);
  await p.tap(active);await p.waitForFunction(()=>!busy&&current===0&&!$('coach').open);
  await p.tap('#coachBack');
  assert.equal(await p.innerText('#coachGo'),'Продолжить тренировку 1 из 4 →');
  assert.match(await p.innerText('#coachNote'),/^Задание 1 из /);
  await p.keyboard.press('Escape');await p.tap('#coachBack');
  assert.equal(await p.innerText('#coachGo'),'Продолжить тренировку 1 из 4 →');
  await board();assert.match(await p.innerText(active),/Продолжить/);
  await p.reload();await board();assert.match(await p.innerText(active),/Продолжить/);
  async function restore(junior){
    await p.evaluate(junior=>{
      const old=JSON.parse(localStorage.getItem(saveKey));old.junior=junior;old.matches={};
      localStorage.setItem(saveKey,JSON.stringify(old));
    },junior);
    await p.reload();await board();
  }
  await restore({unit:3,step:5,score:{home:1,away:0}});
  assert.match(await p.innerText('#coachList details[open] summary'),/Период 2 из 3/);
  assert.match(await p.innerText('#coachTotals'),totals(15,3));
  await restore({unit:5,step:2,finished:true,cupResult:{clean:18,hard:[],score:{home:3,away:1}}});
  assert.match(await p.innerText(active),/К разделу/);
  await p.tap(active);await p.waitForFunction(()=>$('coachTitle').textContent.includes('Дни недели'));
  await board();assert.match(await p.innerText('#coachTotals'),totals(18,6));
  await restore({unit:9,step:5,review:[0,1,2,3,4],scores:{8:{home:3,away:0}}});
  assert.match(await p.innerText(active),/Разбор/);
  assert.equal(await p.locator('#coachList details').first().getAttribute('data-unit'),'9');
  assert.equal(await p.locator(active).count(),1);await shot('review');
  await p.tap('#coachList [data-unit="8"] summary');
  assert.match(await p.innerText('#coachList [data-unit="8"]'),/3:0/);
  await restore({unit:10,step:2,finished:true,cupResult:{clean:20,hard:[],score:{home:5,away:0}}});
  assert.equal(await p.locator(active).count(),Number(end>2));
  assert.match(await p.innerText('#coachTotals'),totals(34,11));
  if(end>2){
    assert.match(await p.innerText(active),/К разделу/);
    await restore({unit:fixtures-1,step:2,finished:true,cupResult:{clean:21,hard:[],score:{home:5,away:0}}});
    assert.equal(await p.locator(active).count(),0);
    assert.match(await p.innerText('#coachTotals'),totals(lessons,fixtures));
  }
  assert.deepEqual(errors,[]);console.log(b.browserType().name(),width,'calendar OK');await p.close();
}
(async()=>{for(const engine of [chromium,webkit]){
  const b=await engine.launch();try{await Promise.all([[1024,768],[768,1024],[390,844]].map(([w,h])=>check(b,w,h)))}finally{await b.close()}
}})();
