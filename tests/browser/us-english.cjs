// node tests/browser/us-english.cjs [staged or live URL] [optional screenshot directory]
const {webkit,chromium}=require('playwright');
const assert=require('node:assert/strict');
const url=process.argv[2]||require('node:url').pathToFileURL(require.resolve('../../index.html')).href;
// Resume all five picture prompts in the existing mixed-practice save format.
async function mix(p,width,engine){
  await p.tap('#coachBack');await p.tap('#coachFree');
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
    if(width!==390)await p.evaluate(()=>{
      voices.push({lang:'en-US',localService:true});
      speechSynthesis.speak=msg=>{window.pending=msg};
    });
    await p.tap('#question .listen');
    if(width!==390){
      assert.deepEqual(await p.evaluate(()=>[pending.voice.lang,pending.voice.localService,pending.text]),['en-US',true,line]);
      await p.keyboard.press(String(correct+1));assert.equal(await choices.count(),0);
      await p.evaluate(failed=>failed?pending.onerror():pending.onend(),reading);
    }
    if(reading){
      assert.deepEqual(await p.evaluate(()=>spoken),[]);
      if(i===2){await p.reload();await p.waitForSelector('#activities button:enabled')}
      assert.match(await p.innerText('#action'),/Прочитай/);
      assert.ok((await p.innerText('#question')).includes(line));
    }else{
      assert.ok(!(await p.innerText('#question')).includes(line));
      await p.evaluate(()=>{window.first=pending});await p.tap('#question .listen');
      assert.equal(await p.evaluate(()=>pending!==first),true);
      if(i!==0)await p.evaluate(()=>pending.onend());
    }
    assert.ok(await choices.count());
    assert.deepEqual(await p.evaluate(()=>[current,[...misses],scoring.summary().hinted]),[i,[],0]);
    if(i===2&&process.argv[3])await p.screenshot({path:`${process.argv[3]}/${engine}-${width}-mix.png`});
    await choices.nth(correct).tap();
    if(!reading&&i===0){
      // Answer during replay. Late events must not unlock the next question.
      await p.waitForFunction(()=>!busy&&current===1);
      assert.equal(await p.evaluate(()=>cancels),1);
      await p.evaluate(()=>{pending.onend();pending.onerror()});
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
  p.on('request',r=>{if(/\.mp3(\?|$)/i.test(r.url()))errors.push('Legacy audio requested')});
  const ready=i=>p.waitForFunction(n=>!busy&&current===n&&!$('coach').open&&queue.length,i);
  const type=async word=>{for(const c of word.toUpperCase())await p.tap('#key'+c)};
  const pick=text=>p.locator('#activities button:enabled').getByText(text,{exact:true}).first().tap();
  const club=()=>p.evaluate(()=>JSON.parse(localStorage.getItem(saveKey)));
  await p.addInitScript(()=>{
    window.cancels=0;window.spoken=[];window.voices=[{lang:'en-GB',localService:true},{lang:'en-US',localService:false}];
    Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>voices,cancel(){cancels++},
      speak:m=>{spoken.push([m.lang,m.voice.lang,m.voice.localService,m.text]);m.onend()}}});
    window.SpeechSynthesisUtterance=class{constructor(text){this.text=text}};
  });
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
  await p.tap('#cupEnter');await ready(0);
  assert.deepEqual(await p.evaluate(()=>[queue[0][1],typed,[...misses]]),['mom','m',[0]]);
  await type('om');await ready(1);await p.tap('#cupExit');
  await p.tap('#coachBack');await p.waitForSelector('#coach[open]');
  await p.tap('#coachTips');assert.match(await p.innerText('#coachWords'),/mom — мама/);
  await p.tap('#coachGuide .coach-return');
  await p.tap('#coachGo');await ready(0);await type('mu');
  assert.equal(await p.evaluate(()=>typed),'m');assert.match(await p.innerText('#feedback'),/гласная o/);
  await type('om');await ready(1);await p.tap('#coachBack');
  await p.evaluate(()=>{
    const state=JSON.parse(localStorage.getItem(saveKey));state.junior={unit:9,step:4,program:'animals'};
    localStorage.setItem(saveKey,JSON.stringify(state));
  });
  await p.reload();await p.waitForSelector('#coach[open]');await p.tap('#coachTips');assert.match(await p.innerText('#coachWords'),/Schedule — расписание/);
  await p.tap('#coachGuide .coach-return');
  await p.tap('#coachGo');await ready(0);await type('friday');await ready(1);await pick('шахматы');
  await ready(2);await pick('on');await ready(3);
  // A GB voice or a remote US voice is not a substitute for a local US voice.
  if(width!==390)await p.evaluate(lang=>voices.push({lang,localService:true}),width===768?'en_US':'en-US');
  await p.tap('#question button');await p.waitForSelector('#activities button:enabled');
  const line=await p.evaluate(()=>queue[current][3].spoken);
  if(width===390){
    assert.deepEqual(await p.evaluate(()=>spoken),[]);assert.ok((await p.innerText('#question')).includes(line));
    assert.equal(await p.evaluate(()=>queue[current][3].asReading),true);
  }else{
    await p.tap('#question button');const heard=['en-US',width===768?'en_US':'en-US',true,line];
    assert.deepEqual(await p.evaluate(()=>spoken),[heard,heard]);assert.ok(!(await p.innerText('#question')).includes(line));
  }
  await pick('в шесть');await ready(4);
  await mix(p,width,engine);assert.deepEqual(errors,[]);
  console.log(engine,width,'family, friendly, coach, schedule, all 5 mixed prompts,',width===390?'reading':'mock US voice',await p.locator('meta[name=release]').count()?await p.getAttribute('meta[name=release]','content'):'local');
  await p.close();
}
(async()=>{for(const engine of [webkit,chromium]){
  const b=await engine.launch();try{await Promise.all([[1024,768],[768,1024],[390,844]].map(s=>check(b,...s)))}finally{await b.close()}
}})().catch(e=>{console.error(e);process.exitCode=1});
