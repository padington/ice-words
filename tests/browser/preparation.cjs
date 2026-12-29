// Recovery checks for the coach's first training, including pre-4×7 saves.
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const url=process.argv[2]||require('node:url').pathToFileURL(require.resolve('../../index.html')).href;
const read=p=>p.evaluate(()=>JSON.parse(localStorage.getItem(saveKey)));
const ready=(p,i)=>p.waitForFunction(i=>career.training&&!busy&&current===i&&!$('coach').open,i);
const pick=(p,value)=>p.locator('#activities button:enabled').getByText(value,{exact:true}).first();
async function enter(p){
  await p.goto(url);await p.tap('#plaza [data-id="0"]');await p.tap('#coachGo');
}
async function atomic(browser){
  const c=await browser.newContext({hasTouch:true,reducedMotion:'reduce',viewport:{width:1024,height:768}});
  c.setDefaultTimeout(6500);
  await c.addInitScript(()=>{
    Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>[]}});
    const old=setTimeout;window.setTimeout=(f,t,...args)=>old(f,t/40,...args);
  });
  const p=await c.newPage();
  try{
    await enter(p);await ready(p,0);
    await pick(p,'I’m nine.').tap();await p.tap('#help');await p.tap('#help');
    await p.reload();await ready(p,0);
    assert.deepEqual(await p.evaluate(()=>[...misses]),[0]);
    for(let i=0;i<6;i++){
      await ready(p,i);const [,key,,meta]=await p.evaluate(()=>queue[current]);
      if(meta.spoken)await p.tap('#question button');
      for(const w of meta.kind===4?key.split(' '):[key])await pick(p,w).tap();
    }
    await ready(p,6);
    const before=await read(p);
    await p.evaluate(()=>{Storage.prototype.setItem=()=>{throw new Error('simulated quota')}});
    await pick(p,'is').tap();await p.waitForSelector('#coach[open]');
    assert.match(await p.innerText('#coachNote'),/Не удалось сохранить/);
    assert.deepEqual(await read(p),before);
    assert.deepEqual(await p.evaluate(()=>[club.junior.step,playedGames(),club.stars]),[0,0,0]);
    await p.tap('#coachGo');await p.waitForSelector('#coach[open]');await p.tap('#coachGo');await ready(p,6);
    const other=await c.newPage();await enter(other);await ready(other,6);
    await p.bringToFront();
    // Repeat the last tap, then reload in the same event turn before the shot lands.
    await p.evaluate(()=>{
      const b=[...$('activities').children].find(b=>b.textContent==='is');b.click();b.click();
      $('preview').click();location.reload();
    });
    await p.waitForFunction(()=>$('coach').open&&$('coachTrack').textContent.includes('1/4'));
    const after=await read(p);assert.equal(after.junior.step,1);assert.deepEqual(after.matches,{});
    assert.deepEqual(after.records,{'junior:0:0':1});assert(after.stars>0);
    assert(after.junior.history['welcome-l1-1'].weak);
    await other.bringToFront();await pick(other,'is').tap();await other.waitForSelector('#coach[open]');
    assert.match(await other.innerText('#coachNote'),/другой вкладке/);
    assert.deepEqual(await read(other),after);
    console.log(browser.browserType().name(),'quota, two tabs, reload at last answer OK');
  }finally{await c.close()}
}
async function legacy(browser){
  const p=await browser.newPage({hasTouch:true,reducedMotion:'reduce'});p.setDefaultTimeout(5000);
  try{
    await p.goto(url+'?play');
    await p.evaluate(()=>{
      const s=JSON.parse(localStorage.getItem(saveKey));
      const queue=['hello','friend','name','yes','no'].map((word,i)=>[word,word,'',{kind:0,taskId:`junior:0:0:${i}`}]);
      s.junior={unit:0,step:0};s.stars=70;
      s.matches['junior:0:0']={queue,current:0,typed:'he',step:0,misses:[],score:Scoring.create().snapshot()};
      localStorage.setItem(saveKey,JSON.stringify(s));
    });
    await enter(p);await ready(p,0);
    assert.deepEqual(await p.evaluate(()=>[typed,queue.length,mode,club.stars]),['he',5,2,70]);
    for(let i=0;i<5;i++){
      await ready(p,i);await p.evaluate(()=>{for(const c of queue[current][1].slice(typed.length))type(c)});
    }
    await p.waitForSelector('#coach[open]');await p.tap('#coachGo');await ready(p,0);
    assert.deepEqual(await p.evaluate(()=>[queue[0][1],queue.length,club.junior.step,playedGames()]),['cat',5,1,1]);
    console.log(browser.browserType().name(),'existing five-word training retained');
  }finally{await p.close()}
}
(async()=>{
  for(const engine of [webkit,chromium]){
    const browser=await engine.launch();
    try{await atomic(browser);await legacy(browser)}finally{await browser.close()}
  }
})().catch(error=>{console.error(error);process.exitCode=1});
