// node tests/browser/coach-section.cjs [--shots]
const {webkit,chromium}=require('playwright');
const assert=require('node:assert/strict');
const {juniorIds,checkQueue,mockVoice,listen}=require('./preparation.cjs');
const url=require('node:url').pathToFileURL(require.resolve('../../index.html')).href;
async function check(browser,width,height,rematch){
 const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});
 const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});p.setDefaultTimeout(7000);
 await p.addInitScript(mockVoice,rematch);
 await p.addInitScript(()=>{const old=setTimeout;window.setTimeout=(f,t,...args)=>old(f,t/60,...args)});
 await p.goto(url+'?play');
 const newFirst=width===768;
 await p.evaluate(newFirst=>{
   const old=JSON.parse(localStorage.getItem(saveKey));
   old.junior={unit:2,step:5,finished:true,retry:true};
   if(newFirst)old.junior.program='animals';
   old.records['junior:matches']=3;old.stars=55;
   localStorage.setItem(saveKey,JSON.stringify(old));
 },newFirst);
 await p.reload();await p.tap('#coachBack');
 const board=()=>p.waitForSelector('#coach[open]');
 const ready=i=>p.waitForFunction(n=>!busy&&current===n&&!$('coach').open,i);
 const state=()=>p.evaluate(()=>JSON.parse(localStorage.getItem(saveKey)).junior);
 const games=()=>p.evaluate(()=>records['junior:matches']);
 const shot=async tag=>{if(process.argv.includes('--shots'))await p.screenshot({path:`/tmp/iw-section-${width}-${tag}.png`})};
 async function play(size,faults=0,restore=false,original){
   await p.tap(await p.isVisible('#coachRepeat')?'#coachRepeat':'#coachGo');await ready(0);
   const cards=await p.evaluate(()=>queue);
   const ids=checkQueue(cards,size,original);
   for(let i=0;i<size;i++){
     await ready(i);
     const meta=cards[i][3];
     assert.equal(await p.getAttribute('#challenge','data-course'),meta.skill??null);
     if(meta.skill==='listen')await listen(p,meta,rematch);
     if(!original&&size===7){
       assert.deepEqual(await p.evaluate(()=>[cup?.continuous,!!defense,!!$('ice').dataset.defense,
         document.querySelectorAll('.iw-net').length,document.querySelectorAll('#figures .iw-mitt').length]),
         [true,false,false,2,2]);
     }
     if(restore&&i>=5){
       const before=await state();await p.reload();await ready(i);
       assert.deepEqual(await state(),before);
       assert.equal(await p.innerText('#number'),`${i+1} / 7`);
       assert.deepEqual(await p.evaluate(()=>[cup?.continuous,!!defense,!!$('homeGoal'),step]),[true,false,true,i]);
       await shot('extra'+i);
     }
     if(i<faults)await p.tap('#help');
     await p.evaluate(()=>{
       const answer=queue[current][1];
       if(!Activities.interactive()){for(const c of answer)type(c);return}
       for(const word of queue[current][3].kind===4?answer.split(' '):[answer]){
         [...$('activities').children].find(b=>!b.disabled&&b.textContent===word).click();
       }
     });
   }
   await board();assert.deepEqual(errors,[]);return ids;
 }
 async function train(unit,sizes){
   const heard=[];
   for(const [lesson,size] of sizes.entries()){
     const ids=await play(size,0,false,juniorIds(unit,lesson));
     heard.push(...ids.filter(id=>id.startsWith('ear:')));
   }
   assert.equal(heard.length,6);assert.equal(new Set(heard).size,6);
 }
 async function match(size,retry){
   const misses=size===7?4:3;
   const before=await games();
   const ids=[...await play(size,retry?misses+1:0,size===7),...await play(size),...await play(size)];
   assert.equal(new Set(ids).size,size*3);
   assert.equal(await games(),before+1);
   if(retry){
     assert.equal((await state()).review.length,5);
     assert.ok((await state()).note.includes(size===7?'16/21':'11/15'));
     await play(5);await play(size,misses);await play(size);await play(size);
     assert.ok((await state()).note.includes(size===7?'17/21':'12/15'));
     assert.equal(await games(),before+1);
   }
   return ids;
 }
 await board();assert.match(await p.innerText('#coachGo'),/1 из 4/);
 await shot('numbers');
 await train(3,[7,6,6,7]);
 const numbers=await match(7,rematch);
 assert.ok(numbers.includes('junior:2:2:0'));
 assert.equal((await state()).unit,4);
 await shot('questions');
 await train(4,[7,7,7]);
 await match(5,rematch);
 assert.equal((await state()).unit,5);
 await shot('cup');
 const cup=await match(7,rematch);
 if(newFirst){
   const first=cup.filter(id=>!id.startsWith('junior:'));
   assert.deepEqual(first.sort(),['camel-face','spell-wolf','welcome-l1-2','welcome-l1-5']);
   assert(!cup.some(id=>id.startsWith('junior:0:')));
 }
 assert.deepEqual([...new Set(cup.map(id=>id.startsWith('junior:')?id.split(':')[1]:'0'))].sort(),['0','1','2','3','4']);
 assert.equal((await state()).finished,true);
 await p.reload();await board();assert.equal(await games(),6);
 assert.match(await p.innerText('#coachTitle'),/Раздел пройден/);
 assert.equal(await p.isVisible('#coachCup'),true);
 await shot('finish');
 assert.equal(await p.evaluate(()=>$("points").textContent),"★ "+await p.evaluate(()=>starBalance()));
 const result=(await state()).cupResult;
 const recalled=await play(5);assert.ok(result.hard.every(id=>recalled.includes(id)));
 assert.deepEqual((await state()).cupResult,result);assert.equal(await games(),6);
 console.log(browser.browserType().name(),width,rematch?'retry':'clean','OK');await p.close();
}
(async()=>{for(const engine of [chromium,webkit]){
 const b=await engine.launch();try{await Promise.all([check(b,1024,768,false),check(b,768,1024,true),check(b,390,844,false)])}finally{await b.close()}
}})();
