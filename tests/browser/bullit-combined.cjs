// Local combined rehearsal. No fake timers or score injection.
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const root=pathToFileURL(require.resolve('../../index.html')).href;
const variants=['A','arc','fake','pace','board'];
function observe(){
  const disk=document.getElementById('disk'),ice=document.getElementById('ice');
  const player=()=>document.querySelector('#figures .iw-skater');
  const local=n=>ice.getScreenCTM().inverse().multiply(n.getScreenCTM());
  const pos=n=>{const m=local(n);return visuals.unproject(m.e,m.f).map(x=>+x.toFixed(2))};
  const glove=()=>document.querySelector('#figures .iw-mitt');
  function pocket(){
    const m=local(disk).inverse().multiply(local(glove()));
    const c=new DOMPoint(31,-15).matrixTransform(m);
    return +Math.hypot(c.x,c.y).toFixed(3);
  }
  function gap(){
    const blade=player().querySelector('.iw-blade');
    const skin=blade.querySelector('.iw-standard').style.display==='none'?'custom':'standard';
    const path=blade.querySelector('.iw-'+skin+' path');
    const d=local(disk),m=d.inverse().multiply(local(path));
    const w=parseFloat(getComputedStyle(path).strokeWidth)*Math.hypot(m.a,m.b)/2;
    const length=path.getTotalLength();let min=Infinity;
    for(let i=0;i<=96;i++){
      const {x,y}=path.getPointAtLength(length*i/96).matrixTransform(m);
      min=Math.min(min,(Math.hypot(x/(15.6+w),(y-.7)/(10.6+w))-1)*(10.6+w)*d.a);
    }
    return +min.toFixed(2);
  }
  window.report=[];
  const release=visuals.releaseSolo,place=PuckEngine.place;
  let peak=0,clearance=Infinity,latest;
  window.maxHeadY=-Infinity;
  function frame(){
    if(disk.classList.contains('solo-carry')&&glove()&&player()){
      const head=player().querySelector(".iw-head");
      const mount=head.parentNode.getCTM().inverse().multiply(head.getCTM());
      window.maxHeadY=Math.max(window.maxHeadY,mount.f);
      peak=Math.max(peak,pos(disk)[1]);
      clearance=Math.min(clearance,pocket());
      if(pos(player())[0]>570)latest=gap();
    }
    requestAnimationFrame(frame);
  }
  frame();
  visuals.releaseSolo=(g,ms,blocked)=>{
    const row={variant:solo.variant||'A',blocked,peak,clearance,latest,before:gap(),actor:pos(player()),keeper:pos(g),puck:pos(disk)};
    const catchPuck=release(g,ms,blocked);row.contact=gap();report.push(row);
    peak=0;clearance=Infinity;latest=null;
    return catchPuck;
  };
  PuckEngine.place=(x,y,opt,...rest)=>{
    const out=place(x,y,opt,...rest);
    if(opt?.kind==='rebound'&&report.at(-1)?.blocked)report.at(-1).catch=pocket();
    return out;
  };
}
async function check(browser,engine,v,width){
  const page=await browser.newPage({viewport:{width,height:width===390?844:768}});
  page.setDefaultTimeout(45000);
  const errors=[];page.on('pageerror',err=>errors.push(err.message));
  try{
    for(const scene of ['game','studio','cup']){
      const url=scene==='studio'?new URL(`animations.html?scene=bullit&bullit=${v}&speed=1`,root).href:
        root+(scene==='game'?'#bullit='+v:'?play&bullit='+v);
      await page.goto(url);
      if(scene==='studio')await page.selectOption('#sticks','3');
      if(scene==='game')await page.click('#sceneReplay');
      await page.evaluate(observe);
      if(scene==='cup')await page.evaluate(()=>{
        const answers=[],scores=[];window.result={answers,scores};
        function next(period,prior){
          const cards=['ice','play','puck','mask','goal','gloves','shot'].map((word,i)=>['Лёд',word,'',{taskId:`${period}-${i}`}]);
          playCupPeriod({cards,period,periods:3,prior,saved:{done:0,faults:[],typed:''},exit(){},
            checkpoint(s,score,answer){if(answer)answers.push(answer.taskId)},
            onBreak(){
              const score=$('cupScore').textContent;scores.push(score);
              const [home,away]=score.split(':').map(Number);
              if(period<3)next(period+1,{home,away});else window.finished=true;
            }});
          let seen=-1;
          function drive(){
            if(!busy&&current!==seen&&current<7){
              seen=current;visuals.setRate(current<5?5:1);
              if(period===2&&current===5)type('z');
              const word=queue[current][1];
              for(let j=0;j<word.length;j++)setTimeout(()=>type(word[j]),current<5?0:110*j);
            }
            if(seen!==6)requestAnimationFrame(drive);
          }
          drive();
        }
        next(1,{home:0,away:0});
      });
      if(scene==='cup'){
        await page.waitForFunction(()=>window.finished);
        const r=await page.evaluate(()=>result);
        assert.deepEqual(r.scores,['2:0','3:0','5:0']);assert.equal(new Set(r.answers).size,21);
      }else{
        await page.waitForFunction(()=>PuckEngine.snapshot().phase==='goal');
        if(scene==="game"&&v!=="A"){
          const y=await page.evaluate(()=>window.maxHeadY);
          assert.ok(Number.isFinite(y)&&y < -40,`head mount ${v}: ${y}`);
        }
        const snap=await page.evaluate(()=>PuckEngine.snapshot());
        assert.deepEqual([snap.x,snap.y,snap.layer],[755,116,'net']);
      }
      const rows=await page.evaluate(()=>report);
      console.log(JSON.stringify({engine,width,scene,v,rows}));
      assert.equal(rows.length,scene==='cup'?3:1);
      for(const [i,r] of rows.entries()){
        assert.equal(r.variant,v);assert.equal(r.blocked,i===1);
        assert.ok(r.clearance>34);
        assert.ok(Math.abs(r.actor[0]-574)<.1&&Math.abs(r.keeper[0]-718)<.1);
        assert.ok(Math.abs(r.puck[0]-629)<.1);
        assert.ok(r.contact<=0&&r.before<=0);
        if(v==='board')assert.ok(r.peak>245);
        if(r.blocked)assert.ok(r.catch<.1);
      }
      assert.deepEqual(errors,[]);
    }
  }catch(e){console.error(engine,v,width,errors,e);process.exitCode=1}finally{await page.close()}
}
(async()=>{
  for(const engine of [chromium,webkit]){
    if(process.argv[2]&&engine.name()!==process.argv[2])continue;
    const b=await engine.launch();
    try{await Promise.all(variants.filter(v=>!process.argv[3]||v===process.argv[3]).map((v,i)=>check(b,engine.name(),v,(i+(engine===webkit))%2?1024:390)))}finally{await b.close()}
  }
})();
