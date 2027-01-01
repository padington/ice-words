// node tests/browser/coach-week.cjs [--shots]
const {webkit,chromium}=require('playwright');
const assert=require('node:assert/strict');
const {checkQueue,mockVoice,listen}=require('./preparation.cjs');
const url=require('node:url').pathToFileURL(require.resolve('../../index.html')).href;
async function check(browser,width,height,retry){
 const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});
 const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});p.setDefaultTimeout(8000);
 await p.addInitScript(mockVoice,retry);
 await p.addInitScript(()=>{
   const old=setTimeout;window.setTimeout=(f,t,...args)=>old(f,t/60,...args);
 });
 await p.goto(url+'?play');
 const award={clean:19,total:21,score:{home:4,away:2},hard:[]};
 await p.evaluate(award=>{
   const old=JSON.parse(localStorage.getItem(saveKey));
   old.junior={unit:5,step:2,finished:true,cupResult:award};
   old.records['junior:matches']=6;old.stars=55;
   localStorage.setItem(saveKey,JSON.stringify(old));
 },award);
 const board=()=>p.waitForSelector('#coach[open]');
 const ready=i=>p.waitForFunction(n=>!busy&&current===n&&!$('coach').open,i);
 const state=()=>p.evaluate(()=>JSON.parse(localStorage.getItem(saveKey)).junior);
 const games=()=>p.evaluate(()=>records['junior:matches']);
 const shot=async tag=>{if(process.argv.includes('--shots'))await p.screenshot({path:`/tmp/iw-week-${width}-${tag}.png`})};
 await p.reload();await p.tap('#coachBack');await board();
 assert.match(await p.innerText('#coachGo'),/Дни недели/);await p.tap('#coachGo');await board();
 await p.reload();await board();assert.deepEqual((await state()).firstCup,award);
 const checkpoint=await state();
 await p.route('**/training/lessons/week.js*',route=>route.abort());await p.reload();await board();
 assert.match(await p.innerText('#coachTitle'),/Не загрузились/);assert.deepEqual(await state(),checkpoint);
 await p.unroute('**/training/lessons/week.js*');await p.tap('#coachGo');await board();
 await p.waitForFunction(()=>document.querySelector('#coachTitle').textContent.includes('Дни недели'));
 await shot('start');await p.keyboard.press('Escape');await p.tap('#coachBack');await board();
 let restored=false;
 const heard=[];
 async function play(size,faults=0,match=false,original,button='#coachGo'){
   await p.tap(button);await ready(0);
   const cards=await p.evaluate(()=>queue);
   const ids=checkQueue(cards,size,original);
   for(let i=0;i<size;i++){
     await ready(i);
     if(match&&i===2&&!restored){
       const before=await state();await p.reload();await ready(i);assert.deepEqual(await state(),before);restored=true;
     }
     const meta=cards[i][3];
     if(meta.skill==='listen'){
       await listen(p,meta,retry);
       if(original)heard.push(meta.taskId);
     }
     if(i<faults)await p.evaluate(()=>$('help').click());
     await p.evaluate(()=>{
       const target=queue[current][1];
       if(!Activities.interactive()){for(const c of target)type(c);return}
       for(const word of queue[current][3].kind===4?target.split(' '):[target]){
         [...$('activities').children].find(b=>!b.disabled&&b.textContent===word).click();
       }
     });
   }
   await board();assert.deepEqual(errors,[]);return ids;
 }
 async function match(size){
   const misses=size===7?4:3;
   const before=await games();
   const ids=[...await play(size,retry?misses+1:0,true),...await play(size),...await play(size)];
   assert.equal(new Set(ids).size,size*3);assert.equal(await games(),before+1);
   if(retry){
     assert.equal((await state()).review.length,5);
     assert.ok((await state()).note.includes(size===7?'16/21':'11/15'));
     await play(5);await play(size,misses);await play(size);await play(size);
     assert.ok((await state()).note.includes(size===7?'17/21':'12/15'));
     assert.equal(await games(),before+1);
   }
 }
 for(const [i,sizes] of [[6,6,6],[6,6,6],[6,5,5,5,5],[6,5,5,5,5]].entries()){
   heard.length=0;
   for(const [j,size] of sizes.entries()){
     const original=Array.from({length:5},(_,k)=>`week-${i+1}-${j+1}-${k+1}`);
     await play(size,0,false,original);
   }
   assert.equal(heard.length,6);assert.equal(new Set(heard).size,6);
   assert.equal(await games(),6+i);await match(5);assert.equal((await state()).unit,7+i);
 }
 await shot('cup');await match(7);
 await p.reload();await board();assert.equal(await games(),11);
 const end=await state();assert.deepEqual(end.firstCup,award);assert.ok(end.finished&&end.cupResult.clean>=17);
 assert.equal(end.cupResult.reading,retry?0:4);
 const more=await p.evaluate(()=>CoachBook.limit>2);
 assert.equal(await p.isVisible('#coachRepeat'),more);
 await shot('end');await play(5,0,false,undefined,more?'#coachRepeat':'#coachGo');
 assert.deepEqual((await state()).cupResult,end.cupResult);
 assert.equal(await games(),11);console.log(browser.browserType().name(),width,retry?'rematch':'clean','OK');await p.close();
}
(async()=>{for(const engine of [chromium,webkit]){
 const b=await engine.launch();try{await Promise.all([check(b,1024,768,false),check(b,768,1024,true),check(b,390,844,false)])}finally{await b.close()}
}})();
