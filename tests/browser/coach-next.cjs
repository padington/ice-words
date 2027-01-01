// node tests/browser/coach-next.cjs [--shots]
const {webkit,chromium}=require('playwright');
const assert=require('node:assert/strict');
const {juniorIds,checkQueue,mockVoice,listen}=require('./preparation.cjs');
const url=require('node:url').pathToFileURL(require.resolve('../../index.html')).href;
async function check(browser,width,height,legacy,rematch){
 const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(6000);
 await p.addInitScript(mockVoice,rematch);
 await p.addInitScript(()=>{const old=setTimeout;window.setTimeout=(f,t,...args)=>old(f,t/50,...args)});
 await p.goto(url+'?play');
 await p.evaluate(legacy=>{
   const old=JSON.parse(localStorage.getItem(saveKey));
   old.junior=legacy?{unit:1,step:6,finished:true,retry:true}:{unit:1,step:4};
   old.records['junior:matches']=legacy?2:1;old.stars=55;
   localStorage.setItem(saveKey,JSON.stringify(old));
 },legacy);
 await p.reload();await p.tap('#coachBack');
 const board=()=>p.waitForSelector('#coach[open]');
 const state=()=>p.evaluate(()=>club.junior);
 const heard=[];
 let restored=false;
 async function play(faults=0,lesson){
   const training=lesson!==undefined,size=training?7:5;
   const ready=i=>p.waitForFunction(([n,size])=>!busy&&current===n&&!$('coach').open&&queue.length===size,[i,size]);
   await p.tap('#coachGo');await ready(0);
   checkQueue(await p.evaluate(()=>queue),size,training?juniorIds(2,lesson):null);
   for(let i=0;i<size;i++){
     await ready(i);
     const [,answer,,meta]=await p.evaluate(()=>queue[current]);
     if(meta.skill==='listen'){
       await listen(p,meta,rematch);heard.push(meta.taskId);
     }
     if(i<faults)await p.tap('#help');
     if(!meta.kind){await p.keyboard.type(answer);continue}
     const words=meta.kind===4?answer.split(' '):[answer];
     for(const [j,word] of words.entries()){
       const tile=p.locator('#activities button:enabled').getByText(word,{exact:true}).first();
       await tile.tap();
       if(lesson===0&&!restored&&!j&&meta.kind===4){
         await p.reload();await ready(i);assert.equal(await p.evaluate(()=>typed),word+' ');restored=true;
       }
     }
   }
   await board();assert.deepEqual(errors,[]);
 }
 await board();if(!legacy)for(let i=0;i<3;i++)await play();
 assert.equal((await state()).unit,2);assert.match(await p.innerText('#coachGo'),/1 из 3/);
 assert.equal(await p.evaluate(()=>starBalance()),55);
 if(process.argv.includes('--shots'))await p.screenshot({path:`/tmp/coach-next-${width}.png`});
 await play(0,0);assert(restored);await p.keyboard.press('Escape');await p.tap('#coachBack');await board();
 assert.match(await p.innerText('#coachGo'),/2 из 3/);
 await play(0,1);await play(0,2);assert.equal((await state()).step,3);
 assert.equal(heard.length,6);assert.equal(new Set(heard).size,6);
 await play(rematch?4:0);await play();await play();
 if(rematch){
   assert.equal((await state()).review.length,5);await play();assert.match(await p.innerText('#coachGo'),/Реванш/);
   await play(1);await play(1);await play(1);
 }
 assert.equal((await state()).unit,3);
 assert.equal(await p.evaluate(()=>records['junior:matches']),3);
 await p.reload();await board();assert.match(await p.innerText('#coachGo'),/1 из 4/);
 assert.deepEqual(errors,[]);console.log(browser.browserType().name(),width,legacy?'migration':'2→3',rematch?'review':'clean','OK');await p.close();
}
(async()=>{for(const engine of [chromium,webkit]){
 const b=await engine.launch();try{await Promise.all([check(b,1024,768,false,false),check(b,768,1024,true,true),check(b,390,844,true,false)])}finally{await b.close()}
}})();
