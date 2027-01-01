// node tests/browser/hok-reaction-live.cjs [URL] (optional BASE=de0acae OUT=existing-directory)
'use strict';
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const site=process.argv[2]||require('node:url').pathToFileURL(require.resolve('../../index.html')).href;
const original=process.env.BASE&&require('node:child_process').execFileSync('git',['show',process.env.BASE+':championship/cup/cup-ice.js'],{encoding:'utf8'});
// Match, turn, outcome, shooter, peak sample (ms).
const cases=[[2,8,'goal',4,1104],[9,26,'goal',8,640],[1,45,'save',9,1120],
  [2,34,'save',5,1120],[1,58,'miss',8,496],[2,17,'pad',9,960]];

function observe(){
  const team=[...$('figures').children].filter(g=>[4,5,8,9].includes(+g.querySelector('.iw-number').textContent));
  const trace=[];
  function sample(){
    const {x,y,z,layer,phase}=PuckEngine.snapshot();
    const pose={};
    for(const g of team){
      const angle=key=>parseFloat(g.querySelector('.iw-'+key).style.rotate)||0;
      pose[g.querySelector('.iw-number').textContent]=[angle('core'),angle('stick')];
    }
    trace.push({puck:[x,y,z,layer,phase,$('ice').dataset.play],pose});
    if($('wtToggle').textContent==='Пауза')requestAnimationFrame(sample);
  }
  window.trace=trace;requestAnimationFrame(sample);
}
async function run(browser){
  const name=browser.browserType().name(),errors=[];
  const p=await browser.newPage({hasTouch:true,viewport:name==='webkit'?{width:768,height:1024}:{width:1024,height:768}});
  p.on('pageerror',e=>errors.push(e.message));
  const start=Date.UTC(2026,0,1);
  await p.clock.install({time:start});await p.clock.pauseAt(start+60000);
  const wait=ms=>p.clock.runFor(ms);
  const replay=async()=>{await p.evaluate(()=>$('wtReplay').click());await p.evaluate(observe)};
  const finish=async()=>{
    await wait(3008);
    assert.equal(await p.locator('#wtToggle').textContent(),'Продолжить');
    return p.evaluate(()=>window.trace);
  };
  for(const [seed,move,kind,author,peak] of cases){
    await p.emulateMedia({reducedMotion:'no-preference'});
    await p.goto(`${site}?play&debug&watch&match=${seed}&move=${move}`);
    await wait(16);
    const shot=async label=>{
      if(process.env.OUT)await p.screenshot({clip:await p.locator('#ice').boundingBox(),
        path:require('node:path').join(process.env.OUT,`${name}-${seed}-${move}-${label}.png`)});
    };
    let base;
    if(original){
      await p.evaluate(()=>{window.candidate=coachIce});
      await p.addScriptTag({content:original});
      await replay();await wait(peak);await shot('before');base=await finish();
      await p.evaluate(()=>{coachIce=window.candidate});
    }
    await replay();await wait(peak);await shot('after');const frames=await finish();
    const active=f=>Object.values(f.pose).flat().some(Boolean);
    const moving=frames.filter(active);
    console.log(name,seed,move,kind,frames.length,moving.length,frames[peak/16-1]?.pose);
    if(base){
      assert.ok(!base.some(active));
      assert.deepEqual(frames.map(f=>f.puck),base.map(f=>f.puck),'trajectory or elapsed frames changed');
    }
    assert.ok(!active(frames.at(-1)));
    if(kind==='pad'){
      assert.ok(frames.some(f=>f.puck[4]==='rebound'));assert.equal(moving.length,0);continue;
    }
    assert.ok(moving.length>=15);
    const home=[4,9].includes(author),mate=13-author;
    const opponent=home?5:4;
    const apex=frames[peak/16-1].pose;
    if(kind==='goal'){
      assert.ok(moving.every(({puck:[x,,,,phase]})=>phase==='goal'&&(home?x>730:x<70)));
      assert.ok(apex[author][1]<-75&&apex[mate][1]<-55&&apex[opponent][0]>10);
    }else if(kind==='save'){
      assert.ok(moving.every(f=>f.puck[4]==='save'));
      assert.ok(apex[author][0]>10&&apex[opponent][1]<-20);
    }else{
      assert.ok(moving.every(f=>['rebound','receive'].includes(f.puck[4])&&Object.values(f.pose).every(([,stick])=>!stick)));
      assert.ok(apex[author][0]<-12&&apex[opponent][0]>8);
      assert.ok(moving.filter(f=>f.puck[0]>120).every(f=>!f.pose[9][0]),'no lean in the puck lane');
    }
    await replay();assert.deepEqual(await finish(),frames);
    await p.selectOption('#wtSpeed','0.25');
    await replay();await wait(4*peak);
    const slow=await p.evaluate(()=>window.trace.at(-1).pose);
    for(const id in slow)assert.ok(slow[id].every((a,i)=>Math.abs(a-apex[id][i])<2));
    await p.evaluate(()=>$('wtToggle').click());
    const ice=()=>p.evaluate(()=>$('ice').outerHTML),still=await ice();await wait(1200);assert.equal(await ice(),still);
    await p.selectOption('#wtSpeed','1');
    await p.evaluate(()=>{window.oldJoints=[...$('figures').querySelectorAll('.iw-core,.iw-stick')];$('wtNext').click()});
    assert.ok(await p.evaluate(()=>oldJoints.every(j=>!j.isConnected&&!j.style.rotate)));
    await p.emulateMedia({reducedMotion:'reduce'});await p.evaluate(()=>$('wtPrev').click());await p.evaluate(observe);
    assert.ok(!(await finish()).some(active));
  }
  assert.deepEqual(errors,[]);
}
(async()=>{for(const engine of [chromium,webkit]){
  const browser=await engine.launch();try{console.log(engine.name(),browser.version());await run(browser)}finally{await browser.close()}
}})();
