// node tests/browser/us-english.cjs [staged or live URL] [optional screenshot directory]
const {webkit,chromium}=require('playwright');
const {mockVoice,playTrack}=require('./preparation.cjs');
const assert=require('node:assert/strict');
const url=process.argv[2]||require('node:url').pathToFileURL(require.resolve('../../index.html')).href;
// Resume all five picture prompts in the existing mixed-practice save format.
async function mix(p,width,engine){
  await p.tap('#coachBack');await p.keyboard.press('Escape');
  await p.evaluate(()=>{
    const state=JSON.parse(localStorage.getItem(saveKey));
    state.mode=5;state.topic=topics.length-1;
    const queue=IceLessons.rounds.map((round,lesson)=>{
      const [,,,hint,options,line]=round[3];
      return ['',line.slice(0,-1),hint,{kind:3,lesson,order:options.map((_,i)=>i).reverse()}];
    });
    state.matches['5:'+state.topic]={current:0,step:0,typed:'',misses:[],score:{stats:{}},queue};
    localStorage.setItem(saveKey,JSON.stringify(state));
  });
  await p.reload();
  for(let i=0;i<5;i++){
    await p.waitForFunction(i=>!busy&&current===i&&queue[i][3].kind===3,i);
    const [line,correct]=await p.evaluate(()=>{
      const m=queue[current][3],row=IceLessons.rounds[m.lesson][3];
      return [row[5],m.order.indexOf(row[4].indexOf(row[2]))];
    });
    const choices=p.locator('#activities button:enabled');
    assert.equal(await choices.count(),0);
    const reading=width===390||(width===768&&i===2);
    await playTrack(p,line);
    await p.keyboard.press(String(correct+1));assert.equal(await choices.count(),0);
    await p.evaluate(failed=>failed?pending.onerror():pending.onended(),reading);
    if(reading){
      assert.equal(await p.evaluate(()=>queue[current][3].asReading),true);
      if(i===2){
        await p.reload();await p.waitForSelector('#activities button:enabled');
        assert.deepEqual(await p.evaluate(()=>playedTracks),[]);
      }
      assert.match(await p.innerText('#action'),/Прочитай/);
      assert.ok((await p.innerText('#question')).includes(line));
    }else{
      assert.ok(!(await p.innerText('#question')).includes(line));
      await p.evaluate(()=>{window.first=pending.audio});await playTrack(p,line);
      assert.equal(await p.evaluate(()=>pending.audio!==first),true);
      if(i!==0)await p.evaluate(()=>pending.onended());
    }
    assert.ok(await choices.count());
    assert.deepEqual(await p.evaluate(()=>[current,[...misses],scoring.summary().hinted]),[i,[],0]);
    if(i===2&&process.argv[3])await p.screenshot({path:`${process.argv[3]}/${engine}-${width}-mix.png`});
    await choices.nth(correct).tap();
    if(!reading&&i===0){
      // Answer during replay. Late events must not unlock the next question.
      await p.waitForFunction(()=>!busy&&current===1);
      assert.equal(await p.evaluate(()=>cancels),1);
      await p.evaluate(()=>{pending.onended();pending.onerror()});
      assert.equal(await choices.count(),0);
    }
  }
  await p.waitForSelector('#summary[open]');
  assert.deepEqual(await p.evaluate(()=>[scoring.summary().answers,scoring.summary().hinted]),[5,0]);
}
async function check(browser,width,height){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});
  const engine=browser.browserType().name(),errors=[];
  p.setDefaultTimeout(15000);p.on('pageerror',e=>errors.push(e.message));
  const audioRoot=new URL('training/audio/',url).href;
  p.on('request',r=>{if(/\.mp3(\?|$)/i.test(r.url())&&!r.url().startsWith(audioRoot))errors.push('Non-local MP3 requested')});
  const ready=i=>p.waitForFunction(n=>!busy&&current===n&&!$('coach').open&&queue.length,i);
  const type=async word=>{for(const c of word.toUpperCase())await p.tap('#key'+c)};
  const pick=text=>p.locator('#activities button:enabled').getByText(text,{exact:true}).first().tap();
  const club=()=>p.evaluate(()=>JSON.parse(localStorage.getItem(saveKey)));
  await p.addInitScript(mockVoice,'manual');
  await p.goto(url+'?play');
  // Old family practice, coach, review and friendly snapshots use the same word differently.
  await p.evaluate(()=>{
    const state=JSON.parse(localStorage.getItem(saveKey));
    state.mode=5;state.topic=7;state.practicedWords=['mum','son'];state.wordReview=[{word:'mum',due:2}];
    state.matches['5:7']={current:0,step:0,typed:'mu',misses:[],score:{stats:{}},queue:[
      ['Мама (британский вариант)','mum'],['Сын','son',null,{kind:1,options:['dad','mum','son']}],
      ...topics[7].items.slice(3,6)]};
    state.junior={unit:0,step:2};
    localStorage.setItem(saveKey,JSON.stringify(state));
    localStorage.setItem('iceWords.cup.friendly.v1',JSON.stringify({ids:[29,0,1,2,3],done:0,typed:'mu',faults:[0]}));
  });
  await p.reload();await ready(0);
  assert.equal(await p.innerText('#question'),'Мама');assert.equal(await p.textContent('#picture'),'👩');
  assert.deepEqual(await p.evaluate(()=>[typed,[...misses],queue[0][1]]),['m',[],'mom']);
  assert.deepEqual((await club()).wordReview,[{word:'mom',due:2}]);
  if(process.argv[3])await p.screenshot({path:`${process.argv[3]}/${engine}-${width}-mom.png`});
  assert.equal(await p.locator('#answer .flap').count(),3);
  await type('o');await p.tap('#key⌫');assert.equal(await p.evaluate(()=>typed),'m');
  await type('o');await p.reload();await ready(0);assert.equal(await p.evaluate(()=>typed),'mo');
  await type('m');await ready(1);assert.deepEqual(await p.locator('#activities button').allTextContents(),['dad','mom','son']);
  assert.deepEqual((await club()).practicedWords,['mom','son']);assert.equal((await club()).wordReview,undefined);
  await require('../helpers/friendly-entry.cjs')(p);await ready(0);
  assert.deepEqual(await p.evaluate(()=>[queue[0][1],typed,[...misses]]),['mom','m',[0]]);
  await type('om');await ready(1);await p.tap('#cupExit');
  await p.tap('#coachBack');await p.waitForSelector('#coach[open]');
  await p.tap('#coachPlan');assert.match(await p.innerText('#coachWords'),/mom — мама/);
  await p.tap('#coachSchedule .coach-return');
  await p.tap('#coachGo');await ready(0);await type('mu');
  assert.equal(await p.evaluate(()=>typed),'m');assert.match(await p.innerText('#feedback'),/гласная o/);
  await type('om');await ready(1);await p.tap('#coachBack');
  await p.evaluate(()=>{
    const state=JSON.parse(localStorage.getItem(saveKey));state.junior={unit:9,step:4,program:'animals'};
    localStorage.setItem(saveKey,JSON.stringify(state));
  });
  await p.reload();await p.waitForSelector('#coach[open]');await p.tap('#coachPlan');assert.match(await p.innerText('#coachWords'),/Schedule — расписание/);
  await p.tap('#coachSchedule .coach-return');
  await p.tap('#coachGo');await ready(0);await type('friday');await ready(1);await pick('шахматы');
  await ready(2);await pick('on');await ready(3);
  const line=await p.evaluate(()=>queue[current][3].spoken);
  await playTrack(p,line);
  await p.evaluate(failed=>failed?pending.onerror():pending.onended(),width===390);
  await p.waitForSelector('#activities button:enabled');
  if(width===390){
    assert.deepEqual(await p.evaluate(()=>playedTracks),[line]);assert.ok((await p.innerText('#question')).includes(line));
    assert.equal(await p.evaluate(()=>queue[current][3].asReading),true);
  }else{
    await playTrack(p,line);await p.evaluate(()=>pending.onended());
    assert.deepEqual(await p.evaluate(()=>playedTracks),[line,line]);assert.ok(!(await p.innerText('#question')).includes(line));
  }
  await pick('в шесть');await ready(4);
  await mix(p,width,engine);assert.deepEqual(errors,[]);
  console.log(engine,width,'family, friendly, coach, schedule, all 5 mixed prompts,',width===390?'reading':'mock local audio',await p.locator('meta[name=release]').count()?await p.getAttribute('meta[name=release]','content'):'local');
  await p.close();
}
(async()=>{for(const engine of [webkit,chromium]){
  const b=await engine.launch();try{await Promise.all([[1024,768],[768,1024],[390,844]].map(s=>check(b,...s)))}finally{await b.close()}
}})().catch(e=>{console.error(e);process.exitCode=1});
