// node tests/browser/listening.cjs [staged or live URL] [optional screenshot directory]
const assert=require('node:assert/strict');
const {webkit,chromium}=require('playwright');
const {mockVoice,playTrack}=require('./preparation.cjs');
const url=process.argv[2]||require('node:url').pathToFileURL(require.resolve('../../index.html')).href;

// Isolated, disposable page. Measure actual training cards and free draws in both
// layouts without advancing the game. The touch path below tests normal completion.
function inspect(){
  const seen=new Set(),bad=[];
  const show=(card,junior)=>{
    const meta=card[3];
    if(!meta?.spoken||seen.has(meta.taskId))return;
    seen.add(meta.taskId);
    document.querySelector('main').classList.toggle('junior',junior);
    for(const reading of [false,true]){
      current=0;queue=[structuredClone(card)];
      if(reading)queue[0][3].asReading=true;
      $('question').textContent=card[0];$('number').textContent='3 / 8';
      Activities.show();LessonCards.present(queue[0],true);
      const play=$('question').querySelector('.listen');
      if(!reading){
        const count=playedTracks.length;
        play.click();
        if(playedTracks.length!==count+1||playedTracks[count]!==meta.spoken)throw Error(`${meta.taskId}: expected track for ${meta.spoken}`);
        pending.onended();
      }
      if($('question').textContent.includes(meta.spoken)!==reading)throw Error('transcript '+meta.taskId);
      const buttons=[...$('activities').children];
      if(buttons.some(b=>b.disabled)||!buttons.some(b=>b.textContent===card[1]))throw Error('options '+meta.taskId);
      for(const el of [play,...buttons]){
        const r=el.getBoundingClientRect();
        if(r.width<44||r.height<44||r.left< -1||r.right>innerWidth+1||
           (innerWidth>=768&&(r.top< -1||r.bottom>innerHeight+1))){
          bad.push([meta.taskId,reading,el.textContent,Math.round(r.bottom),Math.round(r.height)]);
        }
      }
    }
  };
  const history={};
  for(const [unit,t] of [...AnimalPlan.themes,...WeekPlan].entries()){
    for(const step of t.lessons.keys()){
      club.junior={unit,step,program:FirstTopic.id,history};
      for(const card of career.cards()){
        history[card[3].taskId]={due:0,level:0};show(card,true);
      }
    }
  }
  for(let step=0;step<4;step++){
    club.junior={unit:0,step,program:'legacy'};
    for(const c of career.cards())show(c,true);
  }
  mode=5;decks={};
  for(topic=0;topic<topics.length;topic++){
    for(let i=0;i<6;i++)for(const c of Activities.dealSeries(5))show(c,false);
  }
  return {count:seen.size,bad:bad.slice(0,10)};
}

async function check(browser,width,height){
  const name=browser.browserType().name();
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(15000);
  await p.addInitScript(mockVoice,'manual');
  await p.addInitScript(()=>{
    const old=setTimeout;
    window.setTimeout=(f,t,...args)=>old(f,t>=30000?t:t/35,...args);
  });
  const ready=i=>p.waitForFunction(n=>!busy&&current===n&&queue.length&&!$('coach').open,i);
  const shot=async tag=>{if(process.argv[3])await p.screenshot({path:`${process.argv[3]}/${name}-${width}-${tag}.png`})};
  const read=()=>p.evaluate(()=>JSON.parse(localStorage.getItem(saveKey)));
  const options=p.locator('#activities button:enabled');
  const tap=word=>options.getByText(word,{exact:true}).first().tap();
  const play=()=>playTrack(p);
  const answer=async i=>{
    await ready(i);
    const [,key,,m]=await p.evaluate(()=>queue[current]);
    if(!m?.kind){await p.keyboard.type(key);return}
    for(const word of m.kind===4?key.split(' '):[key])await tap(word);
  };
  try{
    await p.goto(url);await p.tap('#plaza [data-id="0"]');await p.waitForSelector('#coach[open]');
    assert.equal(await p.locator('#coachSpeak,#freeSpeak,#saySheet').count(),0);
    await p.tap('#coachPlan');assert.match(await p.innerText('#coachWords'),/8 заданий/);await p.tap('#coachSchedule .coach-return');
    await p.tap('#coachGo');await answer(0);await answer(1);await ready(2);
    assert.equal(await p.innerText('#action'),'Послушай и выбери ответ');
    assert.equal(await p.innerText('#feedback'),'');
    const [question,key,hint,m]=await p.evaluate(()=>queue[current]);
    assert.equal(m.taskId,'ear:welcome:0:0');assert.equal(await options.count(),0);
    assert.ok((await p.innerText('#question')).includes(question));await shot('coach');
    const before=await read();
    await p.keyboard.press('1');await play();
    assert.equal(await options.count(),0);
    assert.deepEqual(await p.evaluate(()=>playedTracks),[m.spoken]);
    await p.evaluate(()=>pending.onended());
    assert.match(await p.innerText('#question .listen'),/Ещё раз/);
    await play();await p.evaluate(()=>pending.onended());
    assert.deepEqual(await p.evaluate(()=>playedTracks),[m.spoken,m.spoken]);
    assert.equal(await p.innerText('#feedback'),'');
    assert.deepEqual(await read(),before);
    assert(!(await p.innerText('#question')).includes(m.spoken));
    await tap(m.options.find(w=>w!==key));await p.tap('#help');await p.tap('#help');
    assert.equal(await p.innerText('#feedback'),hint);
    const mark=(await read()).matches['junior:0:0'];
    assert.deepEqual(mark.misses,[2]);assert.equal(mark.score.stats.answers,2);
    await play();await p.tap('#coachBack');
    assert.equal(await p.evaluate(()=>cancels),1);
    await p.tap('#coachGo');await ready(2);
    await p.evaluate(()=>{pending.onended();pending.onerror()});
    assert.equal(await options.count(),0);
    await p.reload();await ready(2);
    assert.deepEqual((await read()).matches['junior:0:0'],mark);
    assert.equal(await options.count(),0);
    await play();await p.evaluate(()=>pending.onended());await play();await tap(key);await ready(3);
    await p.evaluate(()=>{pending.onerror();pending.onended()});
    assert.deepEqual(await p.evaluate(()=>[cancels,current,step,scoring.summary().answers,scoring.summary().hinted]),[1,3,3,3,1]);
    await p.tap('#coachBack');await p.keyboard.press('Escape');
    await p.getByRole('button',{name:'Вратарь',exact:true}).tap();await p.selectOption('#topic','6');
    await answer(0);await answer(1);await ready(2);
    assert.equal(await p.evaluate(()=>queue[2][3].taskId),'ear:free:6:0');
    const practiced=(await read()).practicedWords;
    await play();await p.evaluate(()=>pending.onerror());await shot('reading');
    const line=await p.evaluate(()=>queue[2][3].spoken);
    assert.match(await p.innerText('#action'),/Прочитай/);
    assert.equal(await p.innerText('#feedback'),'Нет звука. Прочитай фразу.');
    assert((await p.innerText('#question')).includes(line));
    const reading=(await read()).matches['5:6'];
    assert.equal(reading.queue[2][3].asReading,true);assert.deepEqual(reading.misses,[]);
    await p.reload();await ready(2);
    assert.equal(await options.count(),3);assert((await p.innerText('#question')).includes(line));
    await play();await p.evaluate(()=>pending.onended());
    assert.equal(await p.evaluate(()=>queue[2][3].asReading),true);
    assert.deepEqual((await read()).matches['5:6'],reading);
    assert((await p.innerText('#question')).includes(line));
    await answer(2);await ready(3);assert.deepEqual((await read()).practicedWords,practiced);
    await answer(3);await answer(4);await p.waitForSelector('#summary[open]');
    assert.equal((await read()).records['5:6'],1);
    assert.deepEqual(await p.evaluate(()=>[scoring.summary().answers,scoring.summary().hinted]),[5,0]);
    await p.tap('#repeat');await ready(0);
    assert.equal(await p.evaluate(()=>queue[2][3].taskId),'ear:free:6:1');
    await p.evaluate(()=>{topic=topics.length-1;decks.mixSound=5;start(5,false,true)});
    await answer(0);await answer(1);await ready(2);
    assert.equal(await p.evaluate(()=>queue[2][3].taskId),'ear:free:15:0');
    await play();await p.evaluate(()=>pending.onended());await answer(2);await ready(3);
    assert.equal(await p.evaluate(()=>scoring.summary().answers),3);
    // The reported screen: seven steps, 5/7 clean, next topic City and transportation.
    await p.getByRole('button',{name:'Атака',exact:true}).tap();
    await p.evaluate(()=>{
      const generate=Attack.generate;
      Attack.generate=()=>generate(3,{version:2,force:3,last:-1,seed:6,previous:0,finisher:0});
    });
    await p.selectOption('#topic','11');
    assert.equal(await p.evaluate(()=>queue.length),7);
    for(let i=0;i<7;i++){
      await ready(i);
      if(i===0||i===3){
        const wrong=await p.evaluate(()=>queue[current][1].toLowerCase().startsWith('z')?'x':'z');
        await p.keyboard.press(wrong);
      }
      if(i===2){
        await shot('weather');await play();await p.evaluate(()=>pending.onended());
      }
      await answer(i);
    }
    await p.waitForSelector('#summary[open]');
    await p.waitForFunction(()=>document.querySelector('.rw-score>div:last-child b')?.textContent===String(scoring.summary().total));
    assert.match(await p.innerText('#report'),/5 из 7/);
    assert.equal(await p.innerText('#next'),'Дальше: Город и транспорт →');
    assert.deepEqual(await p.locator('#summary .result-actions button').allTextContents(),
      ['Ещё по теме','Дальше: Город и транспорт →','Магазин']);
    assert.equal(await p.getByText('Скажи вслух',{exact:true}).count(),0);
    await shot('summary');await p.tap('#next');await ready(0);
    assert.equal(await p.inputValue('#topic'),'12');
    assert.deepEqual(await p.evaluate(inspect),{count:151,bad:[]}); // 54 + 6 legacy + 91 free
    assert.deepEqual(errors,[]);
    console.log(name,width,'training → replay → restore → free → mix; 151 layouts × audio/reading OK');
  }finally{await p.close()}
}
(async()=>{
  for(const engine of [webkit,chromium]){
    const b=await engine.launch();
    try{for(const [w,h] of [[1024,768],[768,1024],[390,844]])await check(b,w,h)}
    finally{await b.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
