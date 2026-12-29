const {webkit,chromium}=require('playwright');
const assert=require('node:assert/strict');
const url=process.argv[2]||require('node:url').pathToFileURL(require.resolve('../../index.html')).href;
async function check(engine,width,height,rematch){
 const b=await engine.launch();
 try{
  const p=await b.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});
  const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});
  p.setDefaultTimeout(8000);
  await p.goto(url);await p.tap('#plaza [data-id="0"]');
  const state=()=>p.evaluate(()=>JSON.parse(localStorage.getItem(saveKey)).junior);
  const ready=i=>p.waitForFunction(n=>!busy&&current===n&&!$('coach').open&&queue.length===5,i);
  const board=()=>p.waitForSelector('#coach[open]');
  await board();assert.match(await p.innerText('#coachGo'),/1 из 4/);
  async function round(faults=0,restore=false){
    await p.tap('#coachGo');
    for(let i=0;i<5;i++){
      await ready(i);
      const [a,kind]=await p.evaluate(()=>[queue[current][1],queue[current][3].kind]);
      if(i<faults)await p.tap('#help');
      if(kind)await p.locator('#activities button').getByText(a,{exact:true}).first().tap();
      else for(const [j,c] of [...a].entries()){
        await p.tap('#key'+c.toUpperCase());
        if(restore&&!i&&!j){
          await p.reload();await ready(i);assert.equal(await p.evaluate(()=>typed),c);
        }
      }
    }
    await board();assert.deepEqual(errors,[]);
  }
  for(let i=0;i<4;i++){
    await round(0,!i);assert.equal((await state()).step,i+1);
    if(i===1){
      const stars=await p.evaluate(()=>starBalance());assert(stars>0);
      await p.tap('#coachFree');await p.tap('#coachBack');await board();
      await p.reload();await board();assert.equal(await p.evaluate(()=>starBalance()),stars);
    }
  }
  await round(rematch?4:0,true);await round();await round();
  if(rematch){
    assert.equal((await state()).review.length,5);assert.match((await state()).note,/11\/15/);
    await round();assert.match(await p.innerText('#coachGo'),/Реванш/);
    await round(1);await round(1);await round(1);
  }
  assert.equal(await p.evaluate(()=>records['junior:matches']),1);
  assert.equal((await state()).unit,1);assert.match((await state()).note,/3:0/);
  await p.reload();await board();assert.equal((await state()).step,0);
  await p.tap('#coachGo');await ready(0);assert.equal(await p.evaluate(()=>queue[0][1]),'cow');
  assert.deepEqual(errors,[]);console.log(engine.name(),width,'OK',rematch?'rematch':'clean');
 }finally{await b.close()}
}
Promise.all([check(webkit,1024,768,false),check(chromium,768,1024,true)]).catch(e=>{console.error(e);process.exitCode=1});
