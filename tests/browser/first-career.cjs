// node tests/browser/first-career.cjs [staged or live URL]
const {webkit,chromium}=require('playwright');
const assert=require('node:assert/strict');
const {juniorIds,checkQueue,mockVoice,listen}=require('./preparation.cjs');
const url=process.argv[2]||require('node:url').pathToFileURL(require.resolve('../../index.html')).href;
const lessons=[
  ['welcome-l1-1','welcome-l1-2','welcome-l1-3','welcome-l1-4','welcome-l1-5','season-1-self','season-1-age'],
  ['welcome-l2-1','welcome-l2-2','welcome-l2-3','welcome-l2-4','welcome-l2-5','season-1-order'],
  ['bear-face','camel-face','panda-face','wolf-face','croc-face','roo-face','spell-wolf'],
  ['india-map','aus-map','spell-bear','spell-panda','spell-camel','season-1-gap','season-1-listen']
];
async function check(browser,width,height,rematch){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});
  const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});
  p.setDefaultTimeout(7500);
  // Playback protocol only. A real voice still needs testing on the device.
  await p.addInitScript(mockVoice,!rematch);
  await p.addInitScript(()=>{
    window.clubWrites=0;
    const write=Storage.prototype.setItem;
    Storage.prototype.setItem=function(k,v){
      if(k==='iceWords.club.v1')window.clubWrites++;
      return write.call(this,k,v);
    };
    const old=setTimeout;window.setTimeout=(f,t,...args)=>old(f,t/50,...args);
  });
  const read=()=>p.evaluate(()=>JSON.parse(localStorage.getItem(saveKey)));
  const state=async()=>(await read()).junior;
  const ready=i=>p.waitForFunction(n=>!busy&&current===n&&!$('coach').open&&queue.length,i);
  const board=()=>p.waitForSelector('#coach[open]');
  const pick=value=>p.locator('#activities button:enabled').getByText(value,{exact:true}).first();
  async function restore(i){
    const data=()=>p.evaluate(()=>[queue,typed,step,[...misses],playedGames(),starBalance(),cup?$('cupScore').textContent:null]);
    const before=await data();await p.reload();await ready(i);assert.deepEqual(await data(),before);
  }
  const learned=[],heard=[],match=[];let typedAgain=false,dragged=false;
  async function round(size,faults=0,fixture=false,lesson){
    await p.tap('#coachGo');await ready(0);
    const cards=await p.evaluate(()=>queue);
    const original=lessons[lesson]?.slice();
    if(lesson===1){
      const repeat=cards.at(-1)[3].taskId;
      assert(lessons[0].includes(repeat)&&repeat!=='welcome-l1-4');
      original.push(repeat);
    }
    checkQueue(cards,size,original);
    assert.equal(await p.isVisible('#cupBar'),fixture);
    if(fixture)assert(cards.some(c=>c[3].kind===4));
    for(const [i,[,key,,meta]] of cards.entries()){
      await ready(i);
      const full=fixture||original&&i>=size-2;
      assert.equal(await p.locator('.iw-net').count(),2);
      if(full)assert.equal(await p.locator('#figures .iw-mitt').count(),2);
      if(fixture)assert(await p.evaluate(()=>cup.continuous));
      if(original)learned.push(meta.taskId);
      if(fixture){assert(learned.includes(meta.taskId));match.push(meta.taskId)}
      if(meta.spoken){
        if(original)heard.push(meta.taskId);
        await listen(p,meta,!rematch);
        if(!rematch)await p.tap('#question button');
        else{
          await restore(i);
          if(fixture||meta.taskId==='welcome-l1-4'||meta.taskId.startsWith('ear:')){
            assert.equal(await p.evaluate(()=>window.clubWrites),1,'reading recovery writes one draft');
          }
        }
      }
      if(meta.taskId==='wolf-face'||meta.taskId==='spell-wolf'){
        assert.equal(await p.textContent('#picture'),'🐺');
        const offset=await p.evaluate(()=>{
          const dot=document.querySelector('.iw-inner-ring').previousElementSibling.getBoundingClientRect();
          const anchor=new DOMPoint(0,0).matrixTransform(document.querySelector('#print').getScreenCTM());
          return Math.hypot(anchor.x-dot.x-dot.width/2,anchor.y-dot.y-dot.height/2);
        });
        assert(offset<1,meta.taskId+' off centre by '+offset+' CSS px');
      }
      if(i<faults){await p.tap('#help');await p.tap('#help')}
      if(meta.taskId==='welcome-l2-5'){
        assert.equal(await p.textContent('#picture'),'');assert.equal(await p.textContent('.groupCue'),'🍎🍎🍎');
      }
      const layout=await p.evaluate(()=>{
        const visible=[...document.querySelectorAll('#activities button,#keys button,#help')].filter(b=>b.offsetWidth);
        return {width:document.documentElement.scrollWidth,bottom:Math.max(...visible.map(b=>b.getBoundingClientRect().bottom+scrollY)),
          minHeight:Math.min(...visible.map(b=>b.offsetHeight))};
      });
      assert(layout.width<=width+1&&layout.minHeight>=44,meta.taskId+' '+JSON.stringify(layout));
      if(width>=768)assert(layout.bottom<=height+1,meta.taskId+' '+JSON.stringify(layout));
      if(!meta.kind){
        for(const [j,c] of [...key.toUpperCase()].entries()){
          await p.tap('#key'+c);
          if(!j&&((fixture&&!typedAgain)||(!fixture&&meta.taskId==='spell-wolf'))){
            await p.tap('#key⌫');await p.tap('#key'+c);await restore(i);
            const previous=await read();await p.tap(fixture?'#cupExit':'#coachBack');await board();
            assert((await p.innerText('#coachNote')).includes(`${i+1} из ${size}`));
            await p.tap('#coachGo');await ready(i);assert.equal(await p.evaluate(()=>typed),c.toLowerCase());
            assert.deepEqual((await read()).matches,previous.matches);
            if(fixture)typedAgain=true;
          }
        }
      }else for(const [j,word] of (meta.kind===4?key.split(' '):[key]).entries()){
        const dragExample=original?meta.taskId==='welcome-l1-5':i===4;
        if(meta.kind===4&&!j&&(fixture?!dragged:dragExample)){
          await pick(word).dragTo(p.locator('#answer'));await restore(i);
          if(fixture)dragged=true;
        }else await pick(word).tap();
      }
    }
    await board();assert.deepEqual(errors,[]);
  }
  try{
    await p.goto(url);await p.tap('#plaza [data-id="0"]');await board();
    assert.match(await p.innerText('#coachGo'),/1 из 4/);
    for(let i=0;i<4;i++){
      await round(8,0,false,i);const s=await state();assert.equal(s.step,i+1);
      assert.equal(s.lastRun,`junior:0:${i}:1`);assert.deepEqual(s.results,{});
      assert.deepEqual(new Set(Object.keys(s.history)),new Set(learned));
      assert.equal(s.history['welcome-l1-4'].asReading,rematch);
      for(const id of heard){assert.equal(s.history[id].asReading,rematch);assert.equal(s.history[id].weak,false)}
      assert((await p.getAttribute('#coachTrack','aria-label')).includes(`${i+1}/4`));
      if(i===1){
        const stars=await p.evaluate(()=>starBalance());assert(stars>0);
        await p.keyboard.press('Escape');await p.tap('#preview');await p.waitForSelector('#summary[open]');
        await p.tap('#summary form button');await p.tap('#coachBack');await board();
        await p.reload();await board();assert.equal(await p.evaluate(()=>starBalance()),stars);assert.deepEqual(await state(),s);
      }
    }
    assert.equal(learned.length,32);assert.equal(new Set(learned).size,31);
    assert.equal(new Set(learned.filter(id=>!id.startsWith('ear:'))).size,27);
    assert.equal(heard.length,6);assert.equal(new Set(heard).size,6);
    const preMatch=(await read()).stars;
    await round(5,rematch?4:0,true);
    assert.equal((await state()).match.errors.length,rematch?4:0);
    await p.reload();await board();assert.equal((await state()).step,5);
    await round(5,0,true);await round(5,0,true);
    assert.equal((await read()).stars,preMatch);assert.equal(new Set(match).size,15);
    assert.equal((await state()).results[4].reading,rematch?2:0);
    if(rematch){
      const result=(await state()).results[4];
      assert.equal(result.review.length,4);assert(result.review.every(e=>e.hint&&!e.wrong));
      assert.equal((await state()).review.length,5);assert.match((await state()).note,/11\/15/);
      await round(5);assert.match(await p.innerText('#coachGo'),/Реванш/);
      for(let i=0;i<3;i++)await round(5,1,true);
      assert.equal((await read()).records['junior:0:retry'],1);
      assert.match((await state()).note,/12\/15/);
    }
    const result=(await state()).results[4];
    assert.equal(result.total,15);assert.equal(result.clean,rematch?12:15);
    assert.equal(result.attempt,rematch?2:1);assert.equal(result.passed,true);
    assert.equal((await read()).records['junior:matches'],1);
    assert.equal((await state()).unit,1);assert.match((await state()).note,rematch?/3:0/:/6:0/);
    await p.reload();await board();assert.equal((await state()).step,0);
    await p.tap('#coachGo');await ready(0);assert.equal(await p.evaluate(()=>queue[0][1]),'cow');
    checkQueue(await p.evaluate(()=>queue),6,juniorIds(1,0));
    assert.deepEqual(errors,[]);console.log(browser.browserType().name(),width,'4×8, 3×5, restore, free play,',rematch?'reading, review, rematch':'mock voice, clean','OK');
  }finally{await p.close()}
}
(async()=>{
  for(const engine of [webkit,chromium]){
    const browser=await engine.launch();
    try{await Promise.all([[1024,768,false],[768,1024,true],[390,844,true]].map(viewport=>check(browser,...viewport)))}
    finally{await browser.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
