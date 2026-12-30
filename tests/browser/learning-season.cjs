// node tools/season.cjs && node tests/browser/learning-season.cjs
const {chromium,webkit}=require('playwright');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const url=pathToFileURL(require.resolve('../../season.local.html')).href;
async function check(browser,width,height,withVoice){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});
  p.setDefaultTimeout(6000);
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(voice=>{
    // Test the playback protocol only, not the quality of the voice on an iPad.
    Object.defineProperty(window,'speechSynthesis',{value:{
      getVoices:()=>voice?[{lang:'en-US',localService:true}]:[],
      speak:msg=>msg.onend(),cancel(){}
    }});
    window.SpeechSynthesisUtterance=class {constructor(text){this.text=text}};
    const old=setTimeout;window.setTimeout=(f,t,...args)=>old(f,t/100,...args);
  },withVoice);
  await p.goto(url);
  const ledger=()=>p.evaluate(()=>[club.stars,club.records,club.wallet]);
  const progress=()=>p.evaluate(()=>[topic,current,typed,queue,club.icePeriod,$('cupScore').textContent]);
  const ready=i=>p.waitForFunction(i=>queue.length&&!busy&&current===i&&!course.intro.open,i);
  let dragged=false,typedAgain=false,quotaChecked=false;
  async function restoreInput(index){
    const before=await progress();assert(before[2].length>0);
    await p.reload();await ready(index);
    assert.deepEqual(await progress(),before);
  }
  async function play(faults=[],expected,restore=false){
    if(await p.locator('#courseIntro[open]').count())await p.tap('#courseIntro button');
    await ready(0);
    const cards=await p.evaluate(()=>queue);
    if(expected)assert(await p.locator('#cupBar').isVisible());
    for(const [i,[,key,,meta]] of cards.entries()){
      await ready(i);
      const phase=await p.evaluate(()=>topics[topic].phase);
      if(['training','period'].includes(phase)&&i>=cards.length-2){
        assert.equal(await p.locator('#ice[data-defense] .iw-net').count(),2);
        assert.equal(await p.locator('#homeGoal .iw-light[opacity="1"]').count(),0);
      }
      // Exercise the actual committing input twice: with storage disabled,
      // then again after recovery from the last persisted draft.
      async function submit(control,final){
        if(!final||width!==1024||!expected||quotaChecked||i!==cards.length-1)return control.tap();
        const before=await p.evaluate(()=>JSON.parse(localStorage.getItem(saveKey)));
        await p.evaluate(()=>{
          const set=Storage.prototype.setItem;
          Storage.prototype.setItem=function(key,value){
            if(key===saveKey)throw new DOMException('quota','QuotaExceededError');
            return set.call(this,key,value);
          };
        });
        await control.tap();
        await p.waitForSelector('#summary[open]');
        assert.equal(await p.evaluate(()=>club.season.cursor),before.season.cursor);
        assert.match(await p.innerText('#report'),/Не удалось сохранить/);
        assert.equal(await p.innerText('#next'),'Обновить страницу');
        assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem(saveKey))),before);
        await p.tap('#next');await ready(i);
        assert.equal(await p.evaluate(()=>topic),before.topic);
        quotaChecked=true;
        // A restored reading fallback is already unlocked and cannot be replayed.
        if(meta.spoken&&await p.locator('#question button').isEnabled())await p.tap('#question button');
        await control.tap();
      }
      if(meta.spoken){
        assert.equal(await p.locator('#activities button:enabled').count(),0);
        await p.tap('#question button');
        if(withVoice)await p.tap('#question button');
        else assert((await p.locator('#question').innerText()).includes(meta.spoken));
      }
      if(faults.includes(i)){
        if(i===0){
          if(meta.kind===0)await p.tap('#keyZ');
          else{
            const target=meta.kind===4?key.split(' ')[0]:key;
            const other=meta.options.find(word=>word.toLowerCase()!==target.toLowerCase());
            await p.locator('#activities button').getByText(other,{exact:true}).first().tap();
          }
        }
        await p.tap('#help');await p.tap('#help');
      }
      if(!meta.kind){
        for(const [index,letter] of [...key.toUpperCase()].entries()){
          await submit(p.locator('#key'+letter),index===key.length-1);
          if(expected&&!index&&!typedAgain){
            await restoreInput(i);typedAgain=true;
            const before=await progress();
            await p.tap('#cupExit');await p.tap('#courseIntro button');
            await p.tap('#routeBack');await ready(i);
            assert.deepEqual(await progress(),before);
          }
        }
      }else for(const [index,word] of (meta.kind===4?key.split(' '):[key]).entries()){
        const tile=p.locator('#activities button:enabled').getByText(word,{exact:true}).first();
        if(expected&&!dragged&&meta.kind===4){
          await tile.dragTo(p.locator('#answer'));dragged=true;await restoreInput(i);
        }else await submit(tile,meta.kind!==4||index===key.split(' ').length-1);
      }
    }
    await p.waitForSelector('#summary[open]');
    if(expected){
      assert.equal(await p.locator('#cupScore').innerText(),expected);
      assert((await p.locator('#report').innerText()).includes(expected));
      if(restore){
        const checkpoint=await p.evaluate(()=>localStorage.getItem(saveKey));
        await p.reload();await p.waitForSelector('#summary[open]');
        assert.equal(await p.locator('#cupScore').innerText(),expected);
        assert.equal(await p.evaluate(()=>localStorage.getItem(saveKey)),checkpoint);
      }
    }
    const step=await p.evaluate(()=>({phase:topics[topic].phase,period:topics[topic].period,
      games:playedGames(),level:$('resultLevel').hidden,report:$('report').textContent}));
    if(step.phase==='training')assert.ok(step.report.includes(`Подготовка к матчу: ${step.games} из 4`));
    if(step.period)assert.equal(step.level,step.period<3);
    const cursor=await p.evaluate(()=>club.season.cursor);
    await p.tap('#next');
    await p.waitForFunction(i=>topic===i&&(course.intro.open||(!busy&&current===0&&cup)),cursor);
    return cursor;
  }
  for(let i=1;i<=4;i++)assert.equal(await play(),i);
  const games=()=>p.evaluate(()=>playedGames());
  assert.equal(await games(),4);
  const balance=await ledger();
  assert.equal(await play([0,3],'1:1',true),5);
  assert.equal(await games(),4);
  const snapshot=await p.evaluate(()=>club.season.match);await p.reload();
  assert.deepEqual(await p.evaluate(()=>club.season.match),snapshot);
  assert.equal(await play([0],'2:1'),6);assert.equal(await play([0],'3:1',true),7);
  assert.deepEqual(await ledger(),balance);
  assert.equal(await games(),5);
  assert.equal(await p.evaluate(()=>topics[topic].phase),'retry');
  const result=await p.evaluate(()=>club.season.results[4]);
  assert.equal(result.clean,11);assert.equal(result.reading,withVoice?0:2);
  assert.equal(result.review.filter(q=>q.wrong&&q.hint).length,3);
  assert.equal(result.review.filter(q=>!q.wrong&&q.hint).length,1);
  assert.equal(await play(),4);
  assert.equal(await games(),6);
  assert.equal(await play([3],'1:1'),5);assert.equal(await play([3],'2:2'),6);assert.equal(await play([3],'3:3',true),8);
  assert.equal(await games(),6);
  assert.equal(await p.evaluate(()=>club.season.results[4].clean),12);
  assert.equal(await p.evaluate(()=>topics[topic].group),'2. Кого видно на картинке?');
  assert(dragged&&typedAgain);
  if(width===1024)assert.ok(quotaChecked);
  await p.tap('#courseIntro button');
  await p.selectOption('#topic',await p.evaluate(()=>String(topics.findIndex(s=>s.phase==='practice'))));
  await p.tap('#routeBack');
  assert.equal(await p.evaluate(()=>topic),8);
  // Both old period records and the new rink share one result per fixture.
  const route=await p.evaluate(()=>{
    const pack=JSON.parse($('course-pack').textContent),engine=learningSeason(pack);
    const clean=engine.initial(),log={},totals=[];
    while(clean.cursor<pack.end){
      const i=clean.cursor,section=pack.sections[i];
      log['0:'+i]=1;
      engine.complete(clean,i,engine.deal(clean,i,1,a=>a),new Set(),1);
      club.season.results=clean.results;
      if(section.cup&&section.period===3)totals.push(course.clubGames(log));
    }
    return totals;
  });
  assert.deepEqual(route,[19,40,59,78,97,118,139,160,179,203]);
  assert.deepEqual(errors,[]);
  console.log(browser.browserType().name(),width,height,withVoice?'mock voice':'reading','3:1 (11/15), 3:3 (12/15), practice, reload OK');
  await p.close();
}
async function resumeEnglish(browser){
  const p=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true,reducedMotion:'reduce'});
  await p.goto(url);
  await p.evaluate(()=>{
    const pack=JSON.parse($('course-pack').textContent);
    const index=pack.sections.findIndex(s=>s.base?.includes('season-4-order'));
    const order=pack.cards['season-4-order'],word=pack.cards['u04-recall1-2'],listen=pack.cards['u04-sound-3'];
    order[1]='My favourite animal is a panda';order[3].options=['a','is','My','panda','favourite','animal'];
    word[0]='квартира (брит.)';word[1]='flat';
    listen[1]='shop';listen[3].spoken='The shop is next to the park.';listen[3].asReading=true;
    listen[3].options=['flat','school','shop'];
    const saved={current:0,step:0,typed:'My favourite ',misses:[0],score:{stats:{},round:{helped:true,letters:25}},
      queue:[order,word,listen,pack.cards['season-4-gap'],pack.cards['season-4-listen']]};
    const mode=modes.findIndex(m=>m[3]===pack.sections[index].size);
    localStorage.setItem(saveKey,JSON.stringify({...club,mode,topic:index,season:{...club.season,cursor:index},matches:{[mode+':'+index]:saved}}));
  });
  await p.reload();await p.waitForFunction(()=>!busy&&typed==='My favorite ');
  const [order,word,listen]=await p.evaluate(()=>queue);
  assert.deepEqual(order[3].options,['a','is','My','panda','favorite','animal']);
  assert.deepEqual(word.slice(0,2),['квартира','apartment']);
  assert.deepEqual(listen[3].options,['apartment','school','store']);assert.equal(listen[3].asReading,true);
  assert.equal(listen[3].spoken,'The store is next to the park.');
  assert.deepEqual(await p.evaluate(()=>[[...misses],scoring.snapshot().round.helped]),[[0],true]);
  await p.close();
}
(async()=>{for(const engine of [chromium,webkit]){
  const browser=await engine.launch();
  try{await resumeEnglish(browser);await Promise.all([check(browser,1024,768,false),check(browser,768,1024,true),check(browser,390,844,false)])}
  finally{await browser.close()}
}})();
