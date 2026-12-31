// node hok-wrap.cjs <index.html or site URL> [home seed|auto] [away seed|auto]
// Normal & reduced on both browsers. Disposable profiles, real keys and taps, browser RAF clock.
// Optional: SHA=<40 hex> ENGINE=webkit MOTION=normal OUT=<trace directory> RELOAD=1
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url'),pw=require('playwright');
const {answer,prefix}=require('../helpers/hok-input.cjs');
const [raw,homeSeed='2',awaySeed=homeSeed]=process.argv.slice(2);
const site=new URL(raw?(/^(file:|https?:)/.test(raw)?raw:pathToFileURL(path.resolve(raw)).href):pathToFileURL(path.join(__dirname,'../../index.html')).href);
site.search='?play&debug&hok';site.hash='';const key='iceWords.hok.pilot.v1';
const out=process.env.OUT,expected=process.env.SHA;
if(out)fs.mkdirSync(out,{recursive:true});
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const largest=a=>Math.max(0,...a),rnd=n=>Math.round(n*100)/100;
// Measurement uses the displayed rubber, blade and cage, not planned player/puck positions.
function begin({dir,id}){
 const by=x=>document.getElementById(x),ice=by('ice'),disk=by('disk'),rubber=by('dribble');
 const roster=[...by('figures').children],field=roster.filter(g=>!g.querySelector('.iw-mitt'));
 const entries=field.map(g=>[Number(g.querySelector('.iw-number').textContent),g]);
 const body=new Map(entries),stick=new Map(entries.map(([n,g])=>[n,g.querySelector('.iw-blade')]));
 if(!window.wrapTeam){window.wrapTeam=roster;window.wrapCamera=ice.getScreenCTM();window.wrapDisk=disk;}
 const sender=body.get(id),shoe=[...sender.querySelectorAll('.iw-lead path,.iw-foot path')];
 const glove=sender.querySelector('.iw-glove'),grip=sender.querySelector('.iw-grip');
 const shaft=sender.querySelector('.iw-shaft'),label=sender.querySelector('.iw-number');
 const scale=(node)=>{const m=ice.getScreenCTM().inverse().multiply(node.getScreenCTM()),z=.91+.00072*(m.f-139)/.94;return Math.max(Math.abs(Math.hypot(m.a,m.b)/z-.88),Math.abs(Math.hypot(m.c,m.d)/z-.88))};
 const surface=ice.querySelector('.iw-surface path:last-child');
 const cage=by(dir===1?'awayGoal':'homeGoal').querySelector('path[fill="#25558538"]');
 if(!cage||!surface||body.size!==10||roster.length!==12)throw Error('Missing real rink/roster');
 const iceInv=ice.getScreenCTM().inverse(),surfInv=surface.getScreenCTM().inverse(),netInv=cage.getScreenCTM().inverse();
 const pt=(m,x=0,y=0)=>[m.a*x+m.c*y+m.e,m.b*x+m.d*y+m.f];
 function gameXY(screen){
   const v=iceInv.multiply(screen),z=.91+.00072*(v.f-139)/.94;
   const x=400+(v.e-400)/z;return [dir===1?x:800-x,140+(v.f-139)/(.94*z)];
 }
 const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 const inside=(shape,m,x,y)=>shape.isPointInFill(new DOMPoint(x,y).matrixTransform(m));
 const start=performance.now();let raf;
 window.wrapTrace=[];window.finishTrace=()=>{cancelAnimationFrame(raf);return window.wrapTrace};
 const scan=()=>{
   const mat=rubber.getScreenCTM(),p=pt(mat),stickTips={};
   for(const [n,b] of stick)stickTips[n]=pt(b.getScreenCTM(),36,3);
   const g=body.get(id),root=g?.getScreenCTM(),blade=stick.get(id)?.getScreenCTM();
   const head=stickTips[id];const rim=surfInv.multiply(mat),net=netInv.multiply(mat);
   const gm=root?iceInv.multiply(root):null;
   const xy=gameXY(mat),feet=root&&gameXY(root);
   const phase=PuckEngine.snapshot().phase;
   const badRoster=window.wrapTeam.length!==12||!window.wrapTeam.every(t=>t.isConnected&&t.parentNode===by('figures'))||by('figures').children.length!==12;
   const view=ice.getScreenCTM();const downIce=by('ice').getAttribute('viewBox')==='-100 0 1000 280'&&['a','b','c','d','e','f'].every(k=>Math.abs(view[k]-wrapCamera[k])<.01);
   const local=root.inverse(),blocal=local.multiply(blade),slocal=local.multiply(shaft.getScreenCTM()),point=pt(local.multiply(mat));
   const reach=Math.min(dist(point,pt(blocal,36,2.75)),dist(point,pt(blocal,31,2.35)));
   const gap=Math.max(...[[19,-5],[36,3]].map(([x,y])=>dist(pt(blocal,x,y),pt(slocal,x,y))));
   const onBoot=shoe.some(n=>{const q=new DOMPoint(...p).matrixTransform(n.getScreenCTM().inverse());return n.isPointInFill(q)&&getComputedStyle(n).fill!=='none'||n.isPointInStroke(q)&&getComputedStyle(n).stroke!=='none'});
   const snapshot=PuckEngine.snapshot();const xyExpected=visuals.project(snapshot.x,snapshot.y,snapshot.z||0);
   const manual=dist(xyExpected,pt(iceInv.multiply(mat)));
   const sizeErr=Math.max(...roster.map(scale),snapshot.z?0:scale(rubber));
   const edge=[[-15,0],[15,0],[0,-11],[0,11]];
   const caps=blade?[pt(blade,19,-5),pt(blade,30,2),pt(blade,36,3),pt(blade,46,-1)]:[];
   const high=pt(local.multiply(glove.getScreenCTM()),-20,-27),low=pt(local.multiply(grip.getScreenCTM()),16,-9);
   const hands=Math.max(dist(high,pt(slocal,-20,-28.4)),dist(low,pt(slocal,15,-7.4)));
   window.wrapTrace.push({high,low,hands,top:pt(slocal,-26,-32),width:Math.abs(slocal.a),ms:Math.round(performance.now()-start),p,phase,xy,feet,tip:head,tips:stickTips,
     tipGap:head&&dist(head,p),near:blade&&Math.min(...caps.map(q=>dist(q,p))),point,reach,gap,onBoot,manual,sizeErr,
     label:label.getScreenCTM().a>0,rimNet:edge.some(([x,y])=>inside(cage,net,x,y)),
     depth:snapshot.layer,flipped:dir*point[0]<-20,maskDisk:disk===window.wrapDisk&&!!rubber.querySelector('use'),
     size:gm&&Math.hypot(gm.a,gm.b)/(.91+.00072*(gm.f-139)/.94),
     puckOut:edge.some(([x,y])=>!inside(surface,rim,x,y)),skateOut:root&&[-26,26].some(x=>!inside(surface,surfInv.multiply(root),x,0)),
     throughNet:inside(cage,net,0,0),feetNet:root&&inside(cage,netInv.multiply(root),0,0),
     plane:disk.parentNode.getAttribute('mask'),badRoster,downIce,one:ice.querySelectorAll('#disk').length===1,
     lights:[...ice.querySelectorAll('.iw-light')].some(l=>Number(l.getAttribute('opacity'))>.05)});
   raf=requestAnimationFrame(scan);
 };scan();
}
function checkHands(rows,short=false,pass=false){
  for(const joint of ['high','low','top']){
    const step=largest(rows.slice(1).map((r,i)=>dist(r[joint],rows[i][joint])));
    assert.ok(step<(short?(pass?21:17):7.5),joint+' jumped '+step);
  }
  assert.ok(rows.some(r=>r.width<(short ? (pass ? .41 : .3) : .15)),'missing edge-on shaft');
  assert.ok(rows.every(r=>r.gap<.02&&r.hands<2.1),'disconnected grip or blade');
  assert.ok(Math.abs(rows.at(-1).width-1)<.001,'projection leaked');
}
// Same natural exit, but lose possession on the sixth question and win it back.
async function timedExit(page,read,parts,reduced){
  const before=await read();assert.equal(before.answers.length,5);
  async function follow(label,n,act){
    await page.evaluate(begin,{dir:1,id:9});await act();
    for(let k=0;k<32;k++){
      if(await page.evaluate(n=>!busy&&current===n,n))break;
      await page.clock.runFor(96);
    }
    assert.ok(await page.evaluate(n=>!busy&&current===n,n));
    const rows=await page.evaluate(()=>finishTrace()),saved=await read();
    assert.equal(saved.losses,1);assert.equal(saved.answers.length,n);
    assert.deepEqual(saved.state.score,before.state.score);
    assert.equal(saved.state.ice.puck.owner,n===5?8:9);
    assert.ok(rows.every(r=>!r.badRoster&&r.one&&r.downIce&&!r.puckOut&&!r.throughNet&&r.label));
    assert.ok(!rows.some(r=>r.onBoot&&r.depth==='front'),label+' over skate');
    const jump=largest(rows.slice(1).map((r,i)=>dist(r.point,rows[i].point)));
    const gap=largest(rows.map(r=>r.tipGap));
    if(label==='escape'){
      assert.equal(saved.state.ice.kind,'carry');assert.ok(!saved.state.ice.rim);
      assert.ok(rows[0].point[0]<-35&&rows.at(-1).point[0]>35);
      assert.ok(jump<7.5&&gap<.001,'detached during escape '+jump+' / '+gap);
      checkHands(rows);
      if(reduced)assert.ok(rows.every(r=>!r.onBoot));
    }
    parts.push({label,jump:rnd(jump),maxSenderGap:rnd(gap)});
  }
  await follow('steal',5,()=>page.clock.runFor(6150));
  for(const [label,n] of [['recovery',6],['escape',7]]){
    const {finish}=await prefix(page,{ms:60});await page.clock.runFor(160);
    await follow(label,n,finish);
  }
}
// A steal before #5 puts the turn on #6. In the final card the carry
// hands off immediately to the whistle: it has no 115 ms tail of its own.
async function boundary(browser,reduced,seed){
 const page=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true,reducedMotion:reduced?'reduce':'no-preference'});
 const read=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 async function gate(n){
  for(let i=0;i<40;i++){
   if(await page.evaluate(n=>!busy&&current===n&&!$('hokBoard').open,n))return;
   await page.clock.runFor(128);
  }
  throw Error('not ready '+n);
 }
 try{
  const now=Date.UTC(2026,9,4),n=seed===17?18:4;
  await page.clock.install({time:now});await page.clock.pauseAt(now+60000);
  await page.goto(site.href);await page.waitForSelector('#hokBoard[open]');
  await page.selectOption('#hokTheme',{label:'Экипировка'});
  await page.evaluate(seed=>{
   const old=crypto.getRandomValues;
   try{crypto.getRandomValues=a=>{a[0]=seed;return a};$('hokGo').click()}finally{crypto.getRandomValues=old}
  },seed);await gate(0);
  for(let i=0;i<n;i++){await answer(page,{ms:58});await gate(i+1)}
  const before=await read();await page.clock.runFor(6150);await gate(n);
  assert.equal((await read()).losses,1);await answer(page,{ms:60});await gate(n+1);
  const recovered=await read();assert.equal(recovered.state.ice.puck.owner,9);
  assert.equal(recovered.state.ice.rim.k,n===18?3:2);
  const {finish}=await prefix(page,{ms:60});await page.clock.runFor(160);
  const stamp=await page.evaluateHandle(()=>{const s={};requestAnimationFrame(t=>s.t=t);return s});
  await page.clock.runFor(16);const lag=await stamp.evaluate(s=>performance.now()-s.t);
  await page.clock.runFor((16-lag)%16);await finish();await page.evaluate(begin,{dir:1,id:9});
  await page.evaluate(()=>{
   const start=performance.now();window.events156=[];
   const record=label=>events156.push([performance.now()-start,label]);
   new MutationObserver(()=>record($('ice').dataset.play)).observe($('ice'),{attributes:true,attributeFilter:['data-play']});
   new MutationObserver(()=>record('panel')).observe($('hokBoard'),{attributes:true,attributeFilter:['open']});
  });
  await page.clock.runFor(1100);
  const {rows,events}=await page.evaluate(()=>({rows:finishTrace(),events:events156}));
  const after=await read();assert.equal(after.seed,seed);assert.equal(after.losses,1);
  assert.equal(after.answers.length,n+2);assert.equal(after.state.done,n+2);assert.deepEqual(after.state.score,before.state.score);
  assert.ok(rows.every(r=>r.tipGap<.001&&!r.onBoot&&r.label&&!r.badRoster&&r.one&&!r.throughNet));
  if(n===18){
   assert.deepEqual(after.state.score,{home:2,away:0});assert.equal(after.state.ice.kind,'whistle');
   assert.deepEqual(events,reduced?[[64,'carry'],[128,'whistle'],[240,'panel']]:[[512,'carry'],[624,'whistle'],[928,'panel']]);
   assert.match(await page.innerText('#hokInfo'),/20 из 20/);
  }else assert.equal(after.state.ice.rim.k,3);
  const short=n===18&&reduced;
  const jump=largest(rows.slice(1).map((r,i)=>dist(r.point,rows[i].point)));
  assert.ok(jump<(short?22.1:7.5));checkHands(rows,short);
  assert.deepEqual(errors,[]);
  console.log(browser.browserType().name(),seed,reduced,events,rnd(jump));
 }finally{await page.close()}
}
async function check(browser,dir,reduced,requested,late=false){
 const name=[browser.browserType().name(),dir>0?'right':'left',reduced?'reduced':'normal'].join('-')+(late?'-late':'');
 const page=await browser.newPage({viewport:process.env.PORTRAIT?{width:768,height:1024}:{width:1024,height:768},hasTouch:true,reducedMotion:reduced?'reduce':'no-preference'});
 page.setDefaultTimeout(9500);const errors=[],problems=[],parts=[];page.on('pageerror',e=>errors.push(e.message));
 const read=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
 const expect=(p,why)=>{if(!p)problems.push(why)};
 try{
  const now=new Date('2025-01-01T00:00:00Z');await page.clock.install({time:now});await page.clock.pauseAt(new Date(+now+60000));
  await page.goto(site.href);await page.waitForSelector('#hokBoard[open]');
  if(late)await page.selectOption('#hokTheme',{label:'Экипировка'});
  const sha=await page.evaluate(()=>document.querySelector('meta[name=release]')?.content);
  if(expected)assert.equal(sha,expected,'revision');
  const witness=await page.evaluate(({dir,requested})=>{
    const f=hokFlow(),seeds=requested==='auto'?Array.from({length:500},(_,k)=>k+1):[Number(requested)];
    for(const seed of seeds){let s=f.open(1,undefined,seed);const actions=[];
      for(let index=0;index<20;index++){
        const t=f.complete(s,{period:1,index,wrong:dir<0,hint:false});s=t.next;
        if(s.route==='wrap'&&s.build>=1&&s.build<=4)actions.push([index,s.build,t.frames[0].kind]);
        else if(actions.length)actions.length=0;
        if(actions.length===4&&index<18)return {seed,actions};
      }
    }return null;
  },{dir,requested});
  assert.ok(witness,`${name}: no natural wrap with builds 1..4 and room for a shot (seed ${requested})`);
  const {seed,actions}=witness;assert.deepEqual(actions.map(r=>r[1]),[1,2,3,4]);
  // Only change the fresh draw in this isolated browser. No injected route or rendered state.
  await page.evaluate(seed=>{
    const original=crypto.getRandomValues;
    crypto.getRandomValues=buffer=>{buffer[0]=seed;return buffer};
    try{document.getElementById('hokGo').click()}finally{crypto.getRandomValues=original}
  },seed);
  await page.waitForSelector('#figures .iw-skater');await page.clock.runFor(64);
  assert.equal((await read()).seed,seed);
  const start=actions[0][0];let carrier,receiver;
  const shot=async(tag)=>{if(out&&process.env.PNG==='1')await page.screenshot({path:path.join(out,`${name}-${tag}.png`)})};
  for(let index=0;index<=start+4;index++){
    const before=await read();assert.equal(before.answers.length,index);assert.equal(before.losses,0);
    const word=before.cards[index][1],step=index-start+1,id=before.state.ice.puck.owner;
    if(step===1){carrier=id;expect(before.state.route==='wrap'&&before.state.build===0,'no wrap entry');}
    if(step>0)await page.evaluate(begin,{dir,id});
    const {expected:typed,finish}=await prefix(page,{wrong:dir<0,ms:process.env.KEY_MS?Number(process.env.KEY_MS):undefined});
    if(word.length>1)await page.clock.runFor(step>0?Number(process.env.REST_MS??176):32);
    const partial=await read();assert.deepEqual(partial.state,before.state);assert.equal(partial.draft.typed,typed);
    assert.equal(partial.draft.wrong,Number(dir<0));
    if(step>0)await shot(`${step}-preview`);
    const last=step>0?await page.evaluate(()=>wrapTrace.length):0;
    await finish();
    const g=await read();assert.equal(g.answers.length,index+1);assert.equal(g.losses,0);
    let settled=false;
    for(let n=0;n<25;n++){
      const split=n===0&&step===4&&!reduced;
      if(split){await page.clock.runFor(64);await shot('4-after64');}
      if(n===1&&step===4&&!reduced){await page.clock.runFor(112);await shot('4-after256');await page.clock.runFor(32);await shot('4-after288');}
      else await page.clock.runFor(split?80:144);
      if(step>0&&n===0)await shot(`${step}-motion`);
      if(await page.evaluate(i=>!busy&&current===i+1,index)){settled=true;break}
    }
    assert.ok(settled,`not ready after ${index+1}`);
    if(step<1)continue;
    const trace=await page.evaluate(()=>finishTrace());await shot(`${step}-rest`);
    if(out)fs.writeFileSync(path.join(out,`${name}-${step}.json`),JSON.stringify({seed,index,id,step,last,trace}));
    const after=g.state.ice.puck.owner,play=trace.slice(last-1),end=trace.at(-1);
    const maxGap=largest(trace.map(r=>r.tipGap)),maxNear=largest(trace.map(r=>r.near));
    const stepPx=largest(play.slice(1).map((r,i)=>dist(r.p,play[i].p)));
    const stats={step,index:index+1,id,after,frames:trace.length,release:rnd(play[0].tipGap),stepPx:rnd(stepPx)};
    expect(trace.every(r=>!r.badRoster&&r.one&&r.downIce&&r.plane==='url(#iw-screen)'),`step ${step}: camera/roster/disk/mask`);
    expect(trace.every(r=>r.size!=null&&Math.abs(r.size-.88)<.001&&r.sizeErr<.001),`step ${step}: actor/puck size`);
    stats.maxReach=rnd(largest(trace.map(r=>r.reach)));stats.maxStepLocal=rnd(largest(trace.slice(1).map((r,i)=>dist(r.point,trace[i].point))));
    stats.poseEnd=rnd(dir*end.point[0]);stats.rimNet=trace.filter(r=>r.rimNet).length;stats.onBoot=trace.filter(r=>r.onBoot).length;
    expect(trace.every(r=>r.manual<.1&&r.maskDisk&&r.label),`step ${step}: puck/reversed number`);
    expect(trace.every(r=>r.gap<.02),`step ${step}: shaft and hook are disconnected`);
    expect(play[0].tipGap<9,`step ${step}: no contact at release`);
    if(step<=4){
      expect(g.state.route==='wrap'&&g.state.build===step,`step ${step}: wrong branch`);
      assert.deepEqual(g.state.score,before.state.score);expect(!trace.some(r=>r.lights||r.phase==='goal'),`step ${step}: premature goal`);
      for(const flag of ['puckOut','skateOut','throughNet','feetNet'])if(trace.some(r=>r[flag]))problems.push(`step ${step} ${flag}: ${trace.filter(r=>r[flag]).length} samples`);
      expect(dist(end.tips[after],end.p)<9,`step ${step}: stopped outside receiver's reach`);
    }
    if(step<=3){
      expect(id===carrier&&after===carrier,`step ${step}: owner changed`);
      const behind=trace.filter(r=>r.xy[0]>778&&r.xy[1]>92&&r.xy[1]<188);
      const behindGap=largest(behind.map(r=>r.near));
      Object.assign(stats,{maxTip:rnd(maxGap),maxNear:rnd(maxNear),behind:behind.length,behindGap:rnd(behindGap),peakX:rnd(largest(trace.map(r=>r.xy[0]))),end:rnd(end.tipGap)});
      const turnReach=largest(behind.map(r=>r.reach));stats.turnReach=rnd(turnReach);
      expect(turnReach<=7.1,`step ${step}: >7.1 local units behind cage (${rnd(turnReach)})`);
      if(step===2)expect(end.xy[0]>778&&end.feet[0]>778&&end.xy[1]>92&&end.xy[1]<188,'not behind net at build 2');
      if(step===3){
        checkHands(play);
        expect(end.flipped,'did not change side before backwards pass');
        expect(stats.maxStepLocal<7.5&&stepPx<40,'abrupt transfer '+stats.maxStepLocal+' / '+stats.stepPx);
        expect(!play.some(r=>r.onBoot&&r.depth==='front'),'turn over skate');
        expect(maxGap<.001,'turn lost blade');
      }
      if(!reduced)expect(stepPx<40,`step ${step}: puck jumped ${rnd(stepPx)} px in 16 ms`);
    }else if(step===4){
      checkHands(play,reduced,true);
      receiver=after;expect(receiver!==id&&receiver!=null&&id===carrier,'bad final pass');
      const reception=dist(end.tips[receiver],end.p);stats.reception=rnd(reception);
      stats.free=play.filter(r=>r.phase==='pass'&&r.tipGap>10&&dist(r.tips[receiver],r.p)>10).length;
      expect(stats.free>0,'no actual pass flight');
      const flying=play.filter(r=>r.phase==='pass');
      stats.onTop=flying.filter(r=>r.onBoot&&r.depth==='front').length;
      expect(!stats.onTop,'free pass drawn over sending skate');
      const release=flying[0].xy,finish=flying.at(-1).xy,delta=dist(release,finish);
      const receptionFrames=play.slice(play.indexOf(flying.at(-1))+1).filter(r=>r.phase==='receive');
      stats.catchMax=rnd(largest(receptionFrames.map(r=>dist(r.p,r.tips[receiver]))));
      expect(receptionFrames.length>0&&stats.catchMax<1,'no contact at pass reception');
      stats.line=rnd(largest(flying.map(r=>Math.abs((r.xy[0]-release[0])*(finish[1]-release[1])-(r.xy[1]-release[1])*(finish[0]-release[0]))/delta)));
      expect(stats.line<.1,'pass not straight in ice space');
    }else{
      expect(id===receiver,'wrong shooter');stats.flight=play.filter(r=>r.phase==='shot'&&r.tipGap>10).length;
      expect(stats.flight>0,'no actual shot flight');
      if(dir<0){assert.equal(g.state.ice.kind,'shot');assert.deepEqual(g.state.score,before.state.score);
        await answer(page);await page.clock.runFor(2100);
        const save=await read();assert.equal(save.answers.length,index+2);assert.deepEqual(save.state.score,g.state.score);assert.notEqual(save.state.ice.kind,'shot');stats.goalie=save.state.ice.kind;
      }
    }
    parts.push(stats);
    if(late&&step===3){await timedExit(page,read,parts,reduced);break}
    if(step===2&&process.env.RELOAD==='1'){
      await page.reload();await page.waitForSelector('#figures .iw-skater');await page.clock.runFor(96);
      const restored=await read();assert.deepEqual(restored.state,g.state);assert.deepEqual(restored.answers,g.answers);
      const point=await page.evaluate(()=>{const m=document.getElementById('dribble').getScreenCTM();return [m.e,m.f]});
      expect(dist(end.p,point)<1,'behind-net reload moved puck');
    }
  }
  expect(parts.slice(0,3).some(r=>r.behind>0),'no possession behind cage');
  assert.deepEqual(errors,[]);return {name,sha,seed,carrier,receiver,parts,problems};
 }finally{await page.close()}
}
(async()=>{
 const reports=[];
 for(const eng of process.env.ENGINE?[process.env.ENGINE]:['chromium','webkit']){
  const b=await pw[eng].launch();try{
   for(const reduced of process.env.MOTION?[process.env.MOTION==='reduce']:[false,true])for(const dir of [1,-1]){
    const report=await check(b,dir,reduced,dir===1?homeSeed:awaySeed);reports.push(report);console.log(JSON.stringify(report));
    if(dir===1&&homeSeed==='2'){
      for(const seed of [2,17])await boundary(b,reduced,seed);
      const late=await check(b,dir,reduced,'2',true);reports.push(late);console.log(JSON.stringify(late));
    }
    if(out)fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(reports,null,2));
   }
  }finally{await b.close()}
 }
 if(reports.some(r=>r.problems.length))process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=2});
