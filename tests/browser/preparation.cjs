// Recovery checks for the coach's first training, including five- and seven-card saves.
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const url=process.argv[2]||require('node:url').pathToFileURL(require.resolve('../../index.html')).href;
const read=p=>p.evaluate(()=>JSON.parse(localStorage.getItem(saveKey)));
const ready=(p,i)=>p.waitForFunction(i=>career.training&&!busy&&current===i&&!$('coach').open,i);
const pick=(p,value)=>p.locator('#activities button:enabled').getByText(value,{exact:true}).first();

// Shared by the coach scenarios. Only a fresh training may gain inline listening cards.
const juniorIds=(unit,lesson)=>Array.from({length:5},(_,i)=>`junior:${unit}:${lesson}:${i}`);
function checkQueue(cards,size,original){
  assert.equal(cards.length,size);
  const ids=cards.map(c=>c[3].taskId);
  const added=ids.flatMap((id,i)=>id.startsWith('ear:')?[i]:[]);
  // Zero-based positions after the second and fourth original cards.
  assert.deepEqual(added,original?[2,5].slice(0,size-original.length):[]);
  assert.equal(new Set(added.map(i=>ids[i])).size,added.length);
  if(original)assert.deepEqual(ids.filter(id=>!id.startsWith('ear:')),original);
  for(const i of added){
    const meta=cards[i][3];
    assert.equal(meta.kind,2);assert.equal(meta.skill,'listen');assert.ok(meta.spoken);
  }
  return ids;
}
// Self-contained for addInitScript. Booleans finish synchronously; 'manual' lets
// a test answer, leave or send a late event after play() has already resolved.
function mockVoice(voice){
  function fail(message){
    const error=new Error(message);
    window.reportError?.(error); // Also surface violations caught by the game's reading fallback.
    throw error;
  }
  for(const name of ['speechSynthesis','SpeechSynthesisUtterance']){
    Object.defineProperty(window,name,{get(){fail('Unexpected Web Speech access: '+name)}});
  }
  window.playedTracks=[];window.cancels=0;
  window.Audio=class{
    constructor(src){this.src=src}
    play(){
      const text=Object.keys(window.ListeningTracks||{}).find(line=>window.ListeningTracks[line]===this.src);
      if(!text||!/^(?:training\/audio|tools\/course-audio)\/[a-f0-9]{16}\.mp3$/.test(this.src)){
        fail('Unknown local listening track: '+this.src);
      }
      // Capture the original listeners even if the player detaches them on pause.
      const ended=this.onended.bind(this),error=this.onerror.bind(this);
      window.playedTracks.push(text);
      this.paused=false;
      window.pending={audio:this,onended:()=>{this.paused=true;ended()},onerror:()=>{this.paused=true;error()}};
      if(voice===true){window.lastSpoken=text;window.pending.onended()}
      else if(voice===false)window.pending.onerror();
      return Promise.resolve();
    }
    pause(){if(!this.paused)window.cancels++;this.paused=true}
  };
}
async function playTrack(p,text){
  const [line,count]=await p.evaluate(expected=>{
    const line=expected??queue[current][3].spoken;
    if(!window.ListeningTracks?.[line])throw Error('Missing ListeningTracks entry: '+line);
    return [line,window.playedTracks.length];
  },text);
  await p.tap('#question .listen');
  assert.deepEqual(await p.evaluate(n=>window.playedTracks.slice(n),count),[line]);
}
async function listen(p,meta,voice){
  assert.match(await p.innerText('#action'),/Послушай и выбери/);
  assert.equal(await p.locator('#activities button:enabled').count(),0);
  await playTrack(p,meta.spoken);await p.waitForSelector('#activities button:enabled');
  if(voice){
    assert.equal(await p.evaluate(()=>window.lastSpoken),meta.spoken);
    assert.match(await p.innerText('#question button'),/Ещё раз/);
    assert(!(await p.innerText('#question')).includes(meta.spoken));
  }else{
    assert((await p.innerText('#question')).includes(meta.spoken));
    assert.match(await p.innerText('#action'),/Прочитай/);
  }
}
module.exports={juniorIds,checkQueue,mockVoice,playTrack,listen};

async function enter(p){
  await p.goto(url);await p.tap('#plaza [data-id="0"]');await p.tap('#coachGo');
}
async function atomic(browser){
  const c=await browser.newContext({hasTouch:true,reducedMotion:'reduce',viewport:{width:1024,height:768}});
  c.setDefaultTimeout(6500);
  await c.addInitScript(mockVoice,false);
  await c.addInitScript(()=>{
    const old=setTimeout;window.setTimeout=(f,t,...args)=>old(f,t/40,...args);
  });
  const p=await c.newPage();
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  try{
    await enter(p);await ready(p,0);
    await pick(p,'I’m nine.').tap();await p.tap('#help');await p.tap('#help');
    await p.reload();await ready(p,0);
    assert.deepEqual(await p.evaluate(()=>[...misses]),[0]);
    const cards=await p.evaluate(()=>queue);
    assert.equal(cards.length,8);assert.equal(cards.at(-1)[3].taskId,'season-1-age');
    const last=cards.length-1;
    for(let i=0;i<last;i++){
      await ready(p,i);const [,key,,meta]=cards[i];
      if(meta.spoken)await listen(p,meta,false);
      for(const w of meta.kind===4?key.split(' '):[key])await pick(p,w).tap();
    }
    await ready(p,last);
    const before=await read(p);
    await p.evaluate(()=>{Storage.prototype.setItem=()=>{throw new Error('simulated quota')}});
    await pick(p,'is').tap();await p.waitForSelector('#coach[open]');
    assert.match(await p.innerText('#coachNote'),/Не удалось сохранить/);
    assert.deepEqual(await read(p),before);
    assert.deepEqual(await p.evaluate(()=>[club.junior.step,playedGames(),club.stars]),[0,0,0]);
    await p.tap('#coachGo');await p.waitForSelector('#coach[open]');await p.tap('#coachGo');await ready(p,last);
    const other=await c.newPage();await enter(other);await ready(other,last);
    await p.bringToFront();
    // Repeat the last tap, then reload in the same event turn before the shot lands.
    await Promise.all([p.waitForEvent('load'),p.evaluate(()=>{
      const b=[...$('activities').children].find(b=>b.textContent==='is');b.click();b.click();
      $('preview').click();location.reload();
    })]);
    await p.waitForFunction(()=>$('coach').open&&$('coachTrack').getAttribute('aria-label')?.includes('1/4'));
    const after=await read(p);assert.equal(after.junior.step,1);assert.deepEqual(after.matches,{});
    assert.deepEqual(after.records,{'junior:0:0':1});assert(after.stars>0);
    assert(after.junior.history['welcome-l1-1'].weak);
    await other.bringToFront();await pick(other,'is').tap();await other.waitForSelector('#coach[open]');
    assert.match(await other.innerText('#coachNote'),/другой вкладке/);
    assert.deepEqual(await read(other),after);
    assert.deepEqual(errors,[]);
    console.log(browser.browserType().name(),'quota, two tabs, reload at last answer OK');
  }finally{await c.close()}
}
async function previous(browser){
  const p=await browser.newPage({hasTouch:true,reducedMotion:'reduce'});p.setDefaultTimeout(5000);
  try{
    await enter(p);await ready(p,0);
    // A seven-card draft from before inline listening must never be expanded on reload.
    const saved=await p.evaluate(()=>{
      const s=JSON.parse(localStorage.getItem(saveKey)),hand=s.matches['junior:0:0'];
      hand.queue=hand.queue.filter(c=>!c[3].taskId.startsWith('ear:'));
      localStorage.setItem(saveKey,JSON.stringify(s));return hand.queue;
    });
    assert.equal(saved.length,7);await p.reload();await ready(p,0);
    assert.equal(await p.innerText('#number'),'1 / 7');
    assert.deepEqual(await p.evaluate(()=>queue),saved);
    assert.deepEqual((await read(p)).matches['junior:0:0'].queue,saved);
  }finally{await p.close()}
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
    checkQueue(await p.evaluate(()=>queue),5,juniorIds(0,0));
    for(let i=0;i<5;i++){
      await ready(p,i);await p.evaluate(()=>{for(const c of queue[current][1].slice(typed.length))type(c)});
    }
    await p.waitForSelector('#coach[open]');await p.tap('#coachGo');await ready(p,0);
    assert.deepEqual(await p.evaluate(()=>[queue[0][1],queue.length,club.junior.step,playedGames()]),['cat',7,1,1]);
    checkQueue(await p.evaluate(()=>queue),7,juniorIds(0,1));
    console.log(browser.browserType().name(),'existing five-word training retained');
  }finally{await p.close()}
}
if(require.main===module)(async()=>{
  for(const engine of [webkit,chromium]){
    const browser=await engine.launch();
    try{await atomic(browser);await previous(browser);await legacy(browser)}finally{await browser.close()}
  }
})().catch(error=>{console.error(error);process.exitCode=1});
