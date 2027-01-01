// A fresh disposable profile; seed only the four completed training sessions.
const {webkit,chromium}=require('playwright');
const assert=require('node:assert/strict');
const url=process.argv[2]||require('node:url').pathToFileURL(require.resolve('../../index.html')).href;
async function play(engine,width,height){
  const b=await engine.launch();
  try{
    const p=await b.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'no-preference'});
    const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
    p.setDefaultTimeout(10000);
    await p.goto(url+'?play');
    await p.evaluate(()=>{club.junior={unit:0,step:4};persistClub(club)});
    await p.tap('#coachBack');await p.tap('#coachGo');
    const ready=n=>p.waitForFunction(i=>cup?.continuous&&!busy&&current===i,n);
    const ice=()=>p.evaluate(()=>[$('disk').style.transform,...Array.from($('figures').children,g=>g.style.transform)]);
    const answer=async(wrong=false)=>{
      const [a,k]=await p.evaluate(()=>[queue[current][1],queue[current][3].kind]);
      if(wrong){await p.tap('#help');await p.tap('#help')}
      if(k)await p.locator('#activities button').getByText(a,{exact:true}).tap();
      else await p.keyboard.type(a);
    };
    await ready(0);
    assert.equal(await p.locator('#figures .iw-mitt').count(),2);
    assert.equal(await p.locator('.iw-net').count(),2);
    assert.equal(await p.locator('#homeGoal,#awayGoal').count(),2);
    assert.equal(await p.evaluate(()=>{
      const {state}=coachFlow().open(1);
      return Array.from($('figures').children).every(g=>{
        const id=g.querySelector('.iw-number').textContent;
        const [x,y]=state.ice.players[id];
        const [px,py]=visuals.project(x,y);
        const depth=py-visuals.project(x,y,1)[1];
        const actual=new DOMMatrix(g.style.transform);
        return Math.abs(depth-actual.a)<.00001&&Math.hypot(px-actual.e,py-actual.f)<.01;
      });
    }),true);
    const before=await ice();assert.equal(before.length,7);
    await p.waitForTimeout(500);assert.deepEqual(await ice(),before);
    if(process.env.ICE_SHOTS)await p.screenshot({path:`/tmp/iw-face-${width}.jpg`});
    await p.evaluate(()=>{window.team=Array.from($('figures').children);window.events=[];
      new MutationObserver(()=>events.push($('ice').dataset.play)).observe($('ice'),{attributes:true,attributeFilter:['data-play']})});
    await answer();await ready(1);await answer();await ready(2);
    assert.equal(await p.innerText('#cupScore'),'1:0');
    await answer(true);await ready(3);
    assert.equal(await p.innerText('#status'),'Блокируй бросок');
    await answer();await ready(4);
    assert.equal(await p.evaluate(()=>team.every(g=>g.parentNode===$('figures'))),true);
    assert.deepEqual(await p.evaluate(()=>events.slice(-5)),['block','rebound','pickup','outlet','carry']);
    const after=await ice();assert.notDeepEqual(after,before);
    if(process.env.ICE_SHOTS)await p.screenshot({path:`/tmp/iw-shot-${width}.jpg`});
    await p.reload();await ready(4);assert.deepEqual(await ice(),after);
    await answer();await p.waitForSelector('#coach[open]');assert.match(await p.innerText('#coachNote'),/2:0/);
    await p.tap('#coachGo');await ready(0);
    assert.equal(await p.innerText('#cupScore'),'2:0');
    await answer(true);await ready(1);await answer(true);await ready(2);
    assert.equal(await p.innerText('#status'),'Спаси ворота');
    await answer(true);await p.reload();await ready(3);
    assert.equal(await p.innerText('#cupScore'),'2:1');
    await p.tap('#cupExit');await p.keyboard.press('Escape');await p.waitForSelector('#modes');
    assert.equal(await p.locator('.iw-net').count(),2);
    // A match begun before the rule change must not be rescored on reload.
    await p.evaluate(()=>{
      club.junior={unit:0,step:5,score:{home:1,away:1},draw:Array.from({length:20},(_,i)=>i)};
      persistClub(club);
    });
    await p.reload();await p.tap('#coachBack');await p.tap('#coachGo');
    await p.waitForFunction(()=>cup&&!busy);
    assert.equal(await p.evaluate(()=>!!cup.continuous),false);
    assert.equal(await p.innerText('#cupScore'),'1:1');
    assert.deepEqual(errors,[]);console.log(engine.name(),width,'continuity, counterattack, 2:0, reload 2:1, exit OK');
  }finally{await b.close()}
}
Promise.all([play(webkit,1024,768),play(chromium,768,1024)]).catch(e=>{console.error(e);process.exitCode=1});
