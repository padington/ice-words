// node tests/browser/coach-recall.cjs [staged or live URL] [optional screenshot directory]
const {webkit,chromium}=require('playwright');
const assert=require('node:assert/strict');
const {juniorIds,checkQueue,mockVoice,listen}=require('./preparation.cjs');
const url=process.argv[2]||require('node:url').pathToFileURL(require.resolve('../../index.html')).href;
async function check(browser,width,height){
  const engine=browser.browserType().name();
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});
  p.setDefaultTimeout(14000);
  await p.addInitScript(mockVoice,false);
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  const shot=async tag=>{if(process.argv[3])await p.screenshot({path:`${process.argv[3]}/${engine}-${width}-${tag}.png`})};
  const ready=(i,size=7)=>p.waitForFunction(([n,size])=>!busy&&current===n&&!$('coach').open&&queue.length===size,[i,size]);
  async function type(text){for(const c of text.toUpperCase())await p.tap('#key'+c)}
  const pick=word=>p.locator('#activities button:enabled').getByText(word,{exact:true}).tap();
  async function hear(i){
    await ready(i);const [,word,,meta]=await p.evaluate(()=>queue[current]);
    await listen(p,meta,false);await pick(word);
  }
  const read=()=>p.evaluate(()=>JSON.parse(localStorage.getItem(saveKey)));
  const ask=async(word,slots)=>{
    assert.equal((await p.innerText('#question')).trim(),word);
    assert.equal(await p.locator('#answer .flap').count(),slots);
    assert.ok(await p.isVisible('#keys'));
  };
  await p.goto(url+'?play');
  await p.evaluate(()=>{
    const club=JSON.parse(localStorage.getItem(saveKey));
    club.junior={unit:1,step:1,program:'animals'};
    localStorage.setItem(saveKey,JSON.stringify(club));
  });
  await p.reload();await p.tap('#coachBack');await p.waitForSelector('#coach[open]');
  await p.tap('#coachPlan');assert.match(await p.innerText('#coachWords'),/elephant — слон/);await p.tap('#coachSchedule .coach-return');
  await p.tap('#coachGo');await ready(0);
  checkQueue(await p.evaluate(()=>queue),7,juniorIds(1,1));
  await ask('лев',4);await type('lion');
  await ready(1);await pick('tiger');await hear(2);await ready(3);
  await ask('слон',8);assert.equal(await p.locator('#answer .filled').count(),0);
  await shot('recall');await type('el');
  const before=(await read()).matches['junior:1:1'];
  // Simulate an update while on the exact old card with a partial answer.
  await p.evaluate(()=>{
    const club=JSON.parse(localStorage.getItem(saveKey));
    for(const card of club.matches['junior:1:1'].queue){
      if(card[3].taskId.startsWith('ear:'))continue;
      if(!card[3].kind)card[0]+=' · '+card[1];
      card[2]='Ответ: '+card[1];
    }
    localStorage.setItem(saveKey,JSON.stringify(club));
  });
  await p.reload();await ready(3);await ask('слон',8);
  assert.deepEqual((await read()).matches['junior:1:1'],before);
  const played=await p.evaluate(()=>playedTracks.length);
  await p.tap('#help');assert.match(await p.innerText('#feedback'),/^ele_____/);
  assert.equal(await p.evaluate(()=>playedTracks.length),played);
  await p.tap('#help');assert.match(await p.innerText('#feedback'),/^ele_____ · Нет звука/);
  assert.deepEqual(await p.evaluate(n=>playedTracks.slice(n),played),['elephant']);
  await type('x');assert.doesNotMatch(await p.innerText('#feedback'),/elephant/i);
  await shot('hint');assert.deepEqual(await p.evaluate(()=>[typed,[...misses]]),['el',[3]]);
  await p.tap('#coachBack');await p.tap('#coachGo');await ready(3);await ask('слон',8);
  assert.equal(await p.evaluate(()=>typed),'el');await type('ephant');
  await ready(4);assert.equal(await p.evaluate(()=>scoring.summary().hinted),1);await pick('monkey');
  await hear(5);await ready(6);await ask('зебра',5);await p.tap('#help');
  assert.doesNotMatch(await p.innerText('#feedback'),/zebra/i);await type('zebra');
  await p.waitForSelector('#coach[open]');const done=await read();
  assert.equal(done.junior.step,2);assert.equal(done.records['junior:1:1'],1);

  // The same word in a saved match must retain the original draw, partial input and score.
  await p.evaluate(()=>{
    const club=JSON.parse(localStorage.getItem(saveKey));
    club.junior={unit:1,step:4,program:'animals',matchRules:2,draw:[9,0,1,2,3,4,5,6,7,8,10,11,12,13,14]};
    localStorage.setItem(saveKey,JSON.stringify(club));
  });
  await p.reload();await p.tap('#coachGo');await ready(0,5);await ask('зебра',5);await type('z');
  const match=await read();
  checkQueue(match.junior.period.cards,5,['junior:1:1:4',...juniorIds(1,0).slice(0,4)]);
  await p.evaluate(()=>{
    const club=JSON.parse(localStorage.getItem(saveKey));
    club.junior.period.cards[0][2]='Ответ: zebra';
    localStorage.setItem(saveKey,JSON.stringify(club));
  });
  await p.reload();await ready(0,5);assert.deepEqual((await read()).junior,match.junior);
  await p.tap('#help');await p.tap('#help');await type('x');
  assert.match(await p.innerText('#feedback'),/алфавита/);
  assert.deepEqual((await read()).junior.period.faults,[0]);await type('ebra');await ready(1,5);
  assert.equal((await read()).junior.period.done,1);
  assert.deepEqual(errors,[]);
  console.log(engine,width,'recall, help, saved training and period OK',await p.locator('meta[name=release]').count()?await p.locator('meta[name=release]').getAttribute('content'):'local');
  await p.close();
}
(async()=>{for(const engine of [webkit,chromium]){
  const b=await engine.launch();
  try{await Promise.all([[1024,768],[768,1024],[390,844]].map(([w,h])=>check(b,w,h)))}finally{await b.close()}
}})().catch(e=>{console.error(e);process.exitCode=1});
