// node tests/browser/coach-program.cjs [staged or live URL]
// COACH_SECTION=3..10: one section (default: last available), both engines, three sizes.
// COACH_ALL=1: one uninterrupted run from cup 2. COACH_PREVIEW=1: isolated ?debug&coach.
'use strict';
const {chromium,webkit}=require('playwright');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const {mockVoice}=require('./preparation.cjs');
const all=process.env.COACH_ALL==='1',preview=process.env.COACH_PREVIEW==='1';
const url=new URL(process.argv[2]||pathToFileURL(require.resolve('../../index.html')));
url.search=preview?'?debug&coach':'?play';url.hash='';
const plan=n=>n===10?[3,3,3,4,5]:[6,7,8].includes(n)?[3,3,5,5]:[3,3,4,4];
const formats=new Set(['type','choose','gap','listen','order']);

// Only the initial save is synthetic. A cup occupies one unit, just like a topic.
function previousCup(start){
  const firstCup={clean:19,total:21,score:{home:4,away:2},hard:[]};
  const s={unit:10,step:2,finished:true,program:'animals',firstCup,
    cupResult:{clean:21,total:21,score:{home:5,away:0},hard:[]},
    scores:{5:firstCup.score,10:{home:5,away:0}}};
  for(let n=3;n<start;n++){
    (s.cups??={})[n-1]=s.cupResult;
    s.unit+=plan(n).length+1;
    s.cupResult={clean:21,total:21,score:{home:n,away:1},hard:[]};
    s.scores[s.unit]=s.cupResult.score;
  }
  return s;
}

// Runs in the page. Use the real controls, including the listening gate, without
// waiting for pointer stability on each tile or letter. mockVoice ends synchronously.
function answer({hint,voice,period}){
  const card=queue[current], [,key,,m]=card;
  const check=(ok,why)=>{if(!ok)throw Error(`${m.taskId}: ${why}`)};
  check(m.taskId&&$('challenge').dataset.course===m.skill,'wrong exercise');
  check($('number').textContent===`${current+1} / ${queue.length}`,'wrong cursor');
  if(period)check(cup?.continuous&&$('count').textContent===`Период ${period} из 3`,'wrong period');
  else check(career.training&&!cup,'not a training');
  if(m.skill==='listen'){
    const button=$('question').querySelector('button');
    check(m.spoken&&button&&!$('activities').querySelector('button:enabled'),'listening gate');
    button.click();
    if(voice)check(window.lastSpoken===m.spoken&&button.textContent.includes('Ещё раз'),'voice');
    else check(m.asReading&&$('question').textContent.includes(m.spoken),'reading fallback');
  }
  if(hint)$('help').click();
  if(!Activities.interactive()){
    check(m.skill==='type','unexpected keyboard');
    for(const c of key.toUpperCase())$(c===' '?'space':'key'+c).click();
  }else{
    check(m.skill!=='type','missing keyboard');
    for(const word of m.kind===4?key.split(' '):[key]){
      const tile=[...$('activities').children].find(b=>!b.disabled&&b.textContent===word);
      check(tile,`missing tile: ${word}`);tile.click();
    }
  }
  const sentence=m.kind===4&&m.skill==='order'&&!m.target?.startsWith('lex.')&&Activities.orderGoal(card)!=='phrase';
  return {id:m.taskId,skill:m.skill,sentence};
}

// Groups are the actual lessons played for this topic, or the actual topics for a cup.
function checkDraw(cards,groups,cup){
  assert.equal(new Set(cards.map(c=>c.id)).size,cards.length,'duplicate task in match');
  assert.deepEqual(new Set(cards.map(c=>c.skill)),formats);
  for(const card of cards)assert(groups.some(g=>g.has(card.id)),`unseen task: ${card.id}`);
  for(const [i,group] of groups.entries()){
    const used=cards.filter(c=>group.has(c.id));
    if(cup)assert(used.length>=2&&used.some(c=>c.sentence),`cup: missing topic ${i+1} or its sentence`);
    else assert(used.length,`match: missing training ${i+1}`);
  }
}

async function check(browser,width,height){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});
  const profile=`${browser.browserType().name()} ${width}×${height}`,voice=width===768;
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(10000);
  const click=id=>p.evaluate(id=>{
    const b=$(id);if(b.hidden||b.disabled)throw Error(`Unavailable: #${id}`);b.click();
  },id);
  const ready=i=>p.waitForFunction(n=>!busy&&current===n&&!$('coach').open&&queue.length>n,i);
  const read=()=>p.evaluate(preview=>{
    if(preview&&localStorage.getItem(saveKey)!==null)throw Error('Preview wrote to the regular club');
    const {junior,records,stars}=JSON.parse((preview?sessionStorage:localStorage).getItem(saveKey));
    return {junior,games:records['junior:matches'],stars};
  },preview);
  let saved,section,unit,stage='start';
  async function board(){
    await p.waitForFunction(()=>$('coach').open);
    assert.deepEqual(errors,[]);saved=await read();
  }
  async function restore(i){
    const before=await read();assert.equal(before.junior.period.done,i);
    const view=()=>p.evaluate(()=>[queue,typed,step,[...misses],$('cupScore').textContent]);
    const snapshot=await view();
    await p.reload();await ready(i);assert.deepEqual(await view(),snapshot);assert.deepEqual(await read(),before);
    await click('cupExit');await board();assert.match(await p.innerText('#coachGo'),/Продолжить/);
    await click('coachGo');await ready(i);assert.deepEqual(await view(),snapshot);
  }
  async function play({size,period,hints=0,reload=false,button='coachGo'}={}){
    await click(button);await ready(0);
    const length=await p.evaluate(()=>queue.length);
    if(size)assert.equal(length,size);else assert(length>=5&&length<=8,`training length: ${length}`);
    const cards=[];
    for(let i=0;i<length;i++){
      if(i)await ready(i);
      if(reload&&i===2)await restore(i);
      cards.push(await p.evaluate(answer,{hint:i<hints,voice,period}));
    }
    await board();return cards;
  }
  async function advance(n){
    stage=`enter section ${n}`;
    const {junior:prior,games,stars}=saved;
    assert(prior.finished&&prior.cupResult);assert.equal(games,prior.unit+1);
    assert.match(await p.innerText('#coachGo'),new RegExp(`Раздел ${n}\\b`));
    await click('coachGo');await board();unit=prior.unit+1;
    const s=saved.junior;
    assert.equal(s.unit,unit);assert.equal(s.step,0);assert(!s.finished&&!s.cupResult&&!s.retry);
    assert.equal(saved.games,games);assert.equal(saved.stars,stars);
    assert.deepEqual(s.firstCup,prior.firstCup);assert.deepEqual(s.scores,prior.scores);
    assert.deepEqual(s.cups?.[n-1],prior.cupResult);
    for(let k=2;k<n-1;k++)assert.deepEqual(s.cups[k],prior.cups[k]);
  }
  async function match(groups,isCup,retry,reload=false){
    const size=isCup?7:5,misses=isCup?4:3,total=3*size;
    const {scores,firstCup,cups}=saved.junior;
    assert.equal(saved.games,unit);
    let firstScore;
    for(const faults of retry?[misses+1,misses]:[0]){
      const cards=[],stars=saved.stars;
      for(let period=1;period<=3;period++){
        stage=`${isCup?'cup':'match'} ${faults} hints, period ${period}`;
        const hand=await play({size,period,hints:period===1?faults:0,reload:reload&&period===2&&!firstScore});
        assert(hand.some(c=>c.skill==='type')&&hand.some(c=>c.sentence),'period needs typing and a sentence');
        cards.push(...hand);
        assert.equal(saved.stars,stars);assert.equal(saved.games,unit+Number(!!firstScore||period===3));
      }
      checkDraw(cards,groups,isCup);
      const s=saved.junior,hard=cards.slice(0,faults).map(c=>c.id);
      assert(s.note.includes(`${total-faults}/${total}`),s.note);
      assert.deepEqual(s.firstCup,firstCup);assert.deepEqual(s.cups,cups);
      firstScore??=s.scores[unit];assert(firstScore);
      assert.deepEqual(s.scores,{...scores,[unit]:firstScore});
      if(faults>misses){
        stage='review';assert.equal(s.unit,unit);assert(!s.finished&&!s.cupResult);assert.equal(s.review.length,5);
        const review=await play({size:5});assert(hard.every(id=>review.some(c=>c.id===id)));
        assert.equal(saved.games,unit+1);assert(saved.junior.retry&&!saved.junior.review);
        assert.match(await p.innerText('#coachGo'),/Реванш/);
      }else if(isCup){
        assert(s.finished&&s.cupResult);assert.equal(s.unit,unit);
        const result=s.cupResult;
        assert.equal(result.clean,total-faults);assert.equal(result.total,total);
        assert.deepEqual(new Set(result.hard),new Set(hard));assert(result.score);
      }else{
        assert(!s.finished&&!s.review&&!s.retry);assert.equal(s.unit,unit+1);assert.equal(s.step,0);unit++;
      }
    }
  }
  try{
    await p.addInitScript(mockVoice,voice);
    await p.addInitScript(()=>{const old=setTimeout;window.setTimeout=(f,t,...args)=>old(f,t/60,...args)});
    await p.goto(url.href);assert.deepEqual(errors,[]);
    const limit=await p.evaluate(()=>typeof CoachBook==='undefined'?2:CoachBook.limit);
    if(limit<3)return false;
    if(preview)assert.equal(limit,10);
    const start=all?3:Number(process.env.COACH_SECTION??limit),end=all?limit:start;
    assert(Number.isInteger(start)&&start>=3&&start<=10&&start<=limit,`COACH_SECTION must be 3..${limit}`);
    const seed=previousCup(start);
    await p.evaluate(({preview,seed})=>{
      const storage=preview?sessionStorage:localStorage;
      const old=JSON.parse(storage.getItem(saveKey));
      old.junior=seed;old.records['junior:matches']=seed.unit+1;old.stars=55;
      storage.setItem(saveKey,JSON.stringify(old));
    },{preview,seed});
    await p.reload();await click('coachBack');await board();assert.deepEqual(saved.junior,seed);
    for(section=start;section<=end;section++){
      await advance(section);
      const topics=[];
      for(const [index,count] of plan(section).entries()){
        const lessons=[],heard=[];
        for(let i=0;i<count;i++){
          stage=`topic ${index+1}, training ${i+1}/${count}`;
          assert.match(await p.innerText('#coachGo'),new RegExp(`${i+1} из ${count}`));
          const hand=await play();lessons.push(new Set(hand.map(c=>c.id)));
          heard.push(...hand.filter(c=>c.skill==='listen').map(c=>c.id));
          assert.equal(saved.junior.unit,unit);assert.equal(saved.junior.step,i+1);assert.equal(saved.games,unit);
        }
        assert.equal(heard.length,6);assert.equal(new Set(heard).size,6);
        topics.push(new Set(lessons.flatMap(set=>[...set])));
        const first=section===start&&index===0;
        await match(lessons,false,all?first:width===768,first);
      }
      assert.match(await p.innerText('#coachGo'),/Начать кубок/);
      await match(topics,true,all?section===end:width===768);
      assert.equal(await p.isVisible('#coachCup'),true);
      console.log(profile,`section ${section}: ${topics.length} topics + cup OK`);
    }
    stage='finish';const final=saved;
    await p.reload();await board();assert.deepEqual(saved,final);
    if(end===10){
      assert.equal(await p.innerText('#coachTitle'),'Сезон пройден!');
      assert.doesNotMatch(await p.innerText('#coachFront'),/Раздел 11/);
    }
    const button=await p.isVisible('#coachRepeat')?'coachRepeat':'coachGo';
    assert.match(await p.innerText('#'+button),/Повторить задания кубка/);
    const repeat=await play({button,size:5});
    assert(final.junior.cupResult.hard.every(id=>repeat.some(c=>c.id===id)));
    await p.keyboard.press('Escape');await click('coachBack');await board();
    assert(saved.junior.finished);assert.equal(saved.games,final.games);
    for(const key of ['unit','firstCup','cups','cupResult','scores'])assert.deepEqual(saved.junior[key],final.junior[key]);
    if(end<limit)await advance(end+1);
    console.log(profile,'restore, exit and cup practice OK');return true;
  }catch(error){
    throw new Error(`${profile}, section ${section??'-'}, unit ${unit??'-'}, ${stage}: ${error.message}`,{cause:error});
  }finally{await p.close()}
}

(async()=>{
  const profiles=all?[[1024,768]]:[[1024,768],[768,1024],[390,844]];
  for(const engine of all?[chromium]:[chromium,webkit]){
    const browser=await engine.launch();
    try{
      const results=await Promise.all(profiles.map(([w,h])=>check(browser,w,h)));
      if(!results.some(Boolean)){console.log('SKIP: после раздела 2 пока нет доступных разделов программы.');return}
      assert(results.every(Boolean),'inconsistent section availability');
    }finally{await browser.close()}
  }
})().catch(error=>{console.error(error);process.exitCode=1});
