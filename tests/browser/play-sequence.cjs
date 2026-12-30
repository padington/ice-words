// node tests/browser/play-sequence.cjs [index.html URL]
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const url=process.argv[2]||require('node:url').pathToFileURL(require.resolve('../../index.html')).href+'?play';

async function check(browser,reduced){
  const viewport=reduced?{width:768,height:1024}:{width:1024,height:768};
  const p=await browser.newPage({viewport,reducedMotion:reduced?'reduce':'no-preference'});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  const time=new Date('2025-01-01T00:00:00Z');
  await p.clock.install({time});await p.clock.pauseAt(new Date(+time+60000));
  await p.goto(url);
  const words=['ice','fox','cat','dog','sun','sea','goal'];
  const restore=mode=>p.evaluate(({mode,words})=>{
    // A legacy six-pass combination, not a new Attack ticket. Keep the real
    // input, scoring, checkpoint, mode callbacks and pressure clock.
    topic=1;
    const cards=words.slice(0,modes[mode][3]).map(word=>['Лёд',word,'']);
    const r=mode===3?makeRush(4,7):undefined;
    club.matches[mode+':1']={queue:cards,current:0,step:0,typed:'',misses:[],score:{},rush:r,markers:r?.markers};
    start(mode);
  },{mode,words});
  const state=()=>p.evaluate(()=>[mode,current,step,typed,busy,timers.length,$('banner').textContent,$('summary').open]);
  const scale=reduced?1:2;
  await restore(3);
  for(const [i,word] of words.entries()){
    assert.deepEqual(await state(),[3,i,i,'',false,0,'',false]);
    await p.keyboard.type(word);
    if(i<6){
      const wait=reduced?510:630;
      await p.clock.runFor(210);
      if(!reduced)assert.equal(await p.evaluate(()=>PuckEngine.snapshot().phase),'pass');
      await p.keyboard.type('x');
      await p.clock.runFor(wait-211);
      assert.deepEqual(await state(),[3,i,i+1,word,true,1,'',false]);
      assert.deepEqual(await p.evaluate(()=>[scoring.snapshot().stats.answers,misses.size]),[i+1,0]);
      await p.clock.runFor(1);
    }
  }
  await p.clock.runFor(375*scale-1);
  assert.deepEqual(await state(),[3,6,7,'goal',true,2,'',false]);
  await p.clock.runFor(1);
  assert.deepEqual(await state(),[3,6,7,'goal',true,1,'ГОЛ!',false]);
  await p.clock.runFor((reduced?1550:2450)*scale);
  assert.deepEqual(await state(),[3,6,7,'goal',true,0,'',true]);
  assert.deepEqual(await p.evaluate(()=>[starBalance(),playedGames()]),[219,1]);

  // A last-letter recovery saves now but has not yet launched. Restart from
  // the checkpoint; neither the delayed pass nor its next question may fire.
  await restore(3);await p.keyboard.type('ic');await p.clock.runFor(5050);
  assert.equal(await p.evaluate(()=>stolen),true);
  await p.keyboard.type('ee');await p.clock.runFor(240*scale-1);
  assert.deepEqual(await state(),[3,0,1,'ice',true,1,'',false]);
  assert.deepEqual(await p.evaluate(()=>[stolen,$('count').textContent,club.matches['3:1'].current]),[false,'Шаг 1 из 7',1]);
  await p.evaluate(()=>start(3));await p.clock.runFor(3000);
  assert.deepEqual(await state(),[3,1,1,'',false,0,'',false]);

  // Interrupt a moving pass, then a real save between contact and the next aim.
  await p.keyboard.type('fox');await p.clock.runFor(210);
  await restore(5);await p.clock.runFor(1800);
  assert.deepEqual(await state(),[5,0,0,'',false,0,'',false]);
  await p.keyboard.type('ice');
  const contact=await p.evaluate(()=>visuals.motionMs(95+flight));
  await p.clock.runFor(contact-1);assert.equal(await p.textContent('#count'),'Сейвы: 0/5');
  await p.clock.runFor(1);assert.equal(await p.textContent('#count'),'Сейвы: 1/5');
  assert.deepEqual(await state(),[5,0,1,'ice',true,2,'СЕЙВ!',false]);
  await p.evaluate(()=>start(4,false,true));
  const status=await p.textContent('#status');await p.clock.runFor(5000);
  assert.deepEqual(await state(),[4,0,0,'',false,0,'',false]);
  assert.equal(await p.textContent('#status'),status);
  assert.deepEqual(errors,[]);
  console.log(browser.browserType().name(),reduced?'reduced':'normal','6 passes, shot, early input, recovery, restart, save OK');
  await p.close();
}
(async()=>{
  for(const engine of [chromium,webkit]){
    const browser=await engine.launch();
    try{for(const reduced of [false,true])await check(browser,reduced)}finally{await browser.close()}
  }
})().catch(error=>{console.error(error);process.exitCode=1});
