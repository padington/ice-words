// node tests/browser/speaking.cjs [staged or live URL] [optional screenshot directory]
const {webkit,chromium}=require('playwright');
const assert=require('node:assert/strict');
const bank=require('../../training/speaking.js');
const url=process.argv[2]||require('node:url').pathToFileURL(require.resolve('../../index.html')).href;

// Inspect every spoken turn via the real controls. No course step is completed.
function inspect({guided,free,legacy}){
  function expect(ok,what){if(!ok)throw Error(what+' · '+$('sayLine').textContent)}
  const picker=$('sayTopic'),sheet=$('saySheet');
  function size(){
    expect(sheet.scrollWidth<=sheet.clientWidth+1&&sheet.scrollHeight<=sheet.clientHeight+1,'overflow');
    for(const b of sheet.querySelectorAll('button:not([hidden]),select')){
      const r=b.getBoundingClientRect();
      expect(r.width>=44&&r.height>=44&&r.top>=0&&r.bottom<=innerHeight+1,b.id);
    }
  }
  const heard=text=>expect(lastVoice.text===text&&lastVoice.lang==='en-US'&&lastVoice.voice.localService&&lastVoice.voice.lang==='en-US','voice');
  let count=0;
  for(const [title,items] of Object.entries({...guided,...free})){
    picker.selectedIndex=[...picker.options].findIndex(o=>o.text===title);
    picker.dispatchEvent(new Event('change'));
    for(const [i,{line,cue,model}] of items.flat().entries()){
      if(i)$('sayNext').click();
      expect($('sayPosition').textContent===`Задание ${i+1} из 6`,title);
      expect($('sayLine').textContent===line&&$('sayCue').textContent===cue,title);
      expect(!$('sayExample').textContent&&$('sayModel').hidden===!model,'model revealed');
      heard(line);size();count++;
      if(model){$('sayModel').click();heard(model);expect($('sayExample').textContent===model,'model');size()}
    }
  }
  $('sayNext').click();expect(!sheet.open&&$('coach').open,'back');
  const plan=[...AnimalPlan.themes,...WeekPlan];
  let trainings=0;
  for(const [unit,theme] of plan.entries()){
    for(const [step,group] of (guided[theme.name]||[]).entries()){
      club.junior={unit,step,program:FirstTopic.id};career.show();$('coachSpeak').click();
      expect($('sayPosition').textContent===`Задание 1 из ${group.length}`,theme.name);
      heard(group[0].line);
      if(group.length===2){$('sayNext').click();heard(group[1].line)}
      $('sayAll').click();heard(guided[theme.name][0][0].line);
      expect(picker.selectedOptions[0].text===theme.name,'wrong group');
      $('sayBack').click();trainings++;
    }
  }
  club.junior={unit:0,step:2};career.show();$('coachSpeak').click();heard(legacy[2][0].line);
  $('sayAll').click();heard(legacy[0][0].line);$('sayBack').click();
  for(const state of [{unit:1,step:4},{unit:9,step:5,review:[0,1,2,3,4]},{unit:5,step:0}]){
    club.junior=state;career.show();const before=lastVoice;$('coachSpeak').click();
    expect(lastVoice===before&&$('sayAll').hidden,'automatic warm-up outside training');$('sayBack').click();
  }
  return [count,trainings];
}
async function check(browser,width,height){
  const engine=browser.browserType().name();
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:width===768?'no-preference':'reduce'});
  const shot=async tag=>{if(process.argv[3])await p.screenshot({path:`${process.argv[3]}/${engine}-${width}-${tag}.png`})};
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(15000);
  const saved=()=>p.evaluate(()=>localStorage.getItem(saveKey));
  const ready=i=>p.waitForFunction(n=>!busy&&current===n&&queue.length&&!$('coach').open,i);
  await p.addInitScript(()=>{
    window.cancels=0;window.mic=0;window.voices=[{lang:'en-GB',localService:true},{lang:'en-US',localService:false}];
    Object.defineProperty(navigator,'mediaDevices',{value:{getUserMedia(){mic++;throw Error('mic')}}});
    window.SpeechSynthesisUtterance=class{constructor(text){this.text=text}};
    Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>voices,cancel(){cancels++},
      speak:m=>{window.lastVoice=m;if(!window.hold)m.onend()}}});
  });
  await p.goto(url);await p.tap('#plaza [data-id="0"]');await p.waitForSelector('#coach[open]');
  const before=await saved();await shot('board');
  await p.tap('#coachSpeak');assert.match(await p.innerText('#sayStatus'),/Нет звука/);
  assert.equal(await p.evaluate(()=>!!window.lastVoice),false);await shot('read');
  await p.tap('#sayNext');assert.equal(await p.textContent('#sayExample'),'');
  await p.tap('#sayModel');assert.equal(await p.innerText('#sayExample'),'I can swim.');
  await p.evaluate(()=>{voices.push({lang:'en-US',localService:true});window.hold=true});
  await p.tap('#sayPrev');await p.evaluate(()=>{window.stale=lastVoice});await p.tap('#sayPlay');
  await p.evaluate(()=>{stale.onerror();stale.onend()});
  assert.deepEqual(await p.evaluate(()=>[cancels,lastVoice!==stale,$('saySheet').dataset.playing]),[1,true,'line']);
  await p.evaluate(()=>lastVoice.onerror());assert.match(await p.innerText('#sayStatus'),/Нет звука/);
  await p.tap('#sayNext');await p.evaluate(()=>lastVoice.onend());await shot('question');
  await p.tap('#sayModel');assert.equal(await p.evaluate(()=>lastVoice.text),'I can swim.');
  await p.keyboard.press('Escape');await p.waitForSelector('#saySheet',{state:'hidden'});
  await p.evaluate(()=>{lastVoice.onend();window.hold=false});
  assert.deepEqual(await p.evaluate(()=>[cancels,$('coach').open,document.activeElement.id,mic]),[2,true,'coachSpeak',0]);
  await p.keyboard.press('Enter');await p.waitForSelector('#saySheet[open]');await p.tap('#sayAll');
  assert.match(await p.innerText('#sayPosition'),/1 из 6/);
  await p.selectOption('#sayTopic',{label:'Животные и их приметы'});await p.tap('#sayNext');
  assert.equal(await p.evaluate(()=>lastVoice.text),'Elephant.');await shot('elephant');
  await p.tap('#sayNext');assert.equal(await p.textContent('#sayExample'),'');await p.tap('#sayModel');await shot('model');
  assert.deepEqual(await p.evaluate(inspect,bank),[150,34]);
  assert.equal(await saved(),before);assert.equal(await p.evaluate(()=>mic),0);

  // Restore the current training and a free bullit without announcing the answer on the rink.
  await p.evaluate(()=>{
    club.junior={unit:1,step:1,program:'animals'};club.mode=4;club.topic=7;
    club.matches['4:7']={queue:[['Мама','mom'],['Папа','dad']],current:0,step:0,typed:'',misses:[],score:{stats:{}}};
    localStorage.setItem(saveKey,JSON.stringify(club));
  });
  await p.reload();await p.tap('#coachSpeak');assert.equal(await p.innerText('#sayLine'),'Elephant.');
  await p.tap('#sayBack');await p.tap('#coachGo');await ready(0);
  assert.equal(await p.innerText('#question'),'лев');await p.tap('#keyL');await p.tap('#coachBack');
  const draft=await saved();await p.tap('#coachSpeak');assert.equal(await p.isVisible('#sayAll'),false);
  await p.keyboard.press('KeyA');await p.tap('#sayPlay');assert.equal(await saved(),draft);
  await p.reload();await p.waitForSelector('#coach[open]');assert.equal(await p.isVisible('#saySheet'),false);
  await p.tap('#coachGo');await ready(0);assert.equal(await p.evaluate(()=>typed),'l');
  await p.tap('#coachBack');await p.tap('#coachFree');await ready(0);
  for(const [i,word] of ['MOM','DAD'].entries()){
    await ready(i);for(const c of word)await p.tap('#key'+c);
  }
  await p.waitForSelector('#summary[open]');const result=await saved();await shot('result');
  await p.tap('#freeSpeak');assert.equal(await p.innerText('#sayLine'),'Mom.');
  assert.match(await p.innerText('#sayPosition'),/1 из 6/);await p.tap('#sayBack');
  assert.equal(await p.isVisible('#summary'),true);assert.equal(await saved(),result);
  await p.tap('#repeat');await ready(0);assert.equal(await p.inputValue('#topic'),'7');
  assert.equal(await p.evaluate(()=>mic),0);assert.deepEqual(errors,[]);
  console.log(engine,width,'150 prompts, 34 trainings, fallback, replay, exit, restore, free summary OK',
    await p.evaluate(()=>document.querySelector('meta[name=release]')?.content||'local'));
  await p.close();
}
(async()=>{for(const engine of [webkit,chromium]){
  const b=await engine.launch();
  try{await Promise.all([[1024,768],[768,1024],[390,844]].map(([w,h])=>check(b,w,h)))}finally{await b.close()}
}})();
