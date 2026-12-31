// node tests/browser/hok-contest-live.cjs [site URL or index.html]
'use strict';
const assert=require('node:assert/strict');
const {prefix}=require('../helpers/hok-input.cjs');
const {chromium,webkit}=require('playwright');
const {pathToFileURL}=require('node:url');
const url=new URL(process.argv[2]||require.resolve('../../index.html'),pathToFileURL(process.cwd()+'/'));
url.search='?play&debug&hok';

function verifyPickup(active,meet,winner){
  const first=active[0],hit=active.indexOf(meet),other=17-winner;
  assert.ok(hit>1,'missing approach');
  for(const f of active.slice(0,hit+1)){
    assert.ok(Math.hypot(f.x-first.x,f.y-first.y)<.05,'loose puck moved before contact');
    assert.deepEqual(f.rings,[],'early owner');
  }
  for(const id of [9,8]){
    const a=first.actors[id],b=meet.actors[id];
    assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>25,'stationary receiver #'+id);
    assert.ok(b.gap<.05,'missed shared contact #'+id);
  }
  assert.ok(active.slice(hit).every(f=>f.actors[winner].gap<.05),'detached winner');
  assert.ok(active.at(-1).actors[other].gap>10,'second stick kept puck');
  assert.deepEqual(active.at(-1).rings,[winner]);
}
function watch(ids){
  const ice=document.getElementById('ice'),disk=document.getElementById('dribble');
  const team=[...document.getElementById('figures').children];
  const player=n=>team.find(g=>+g.querySelector('.iw-number').textContent===n);
  const angle=node=>{const m=new DOMMatrix(getComputedStyle(node).transform);return Math.atan2(m.b,m.a)*180/Math.PI};
  const frames=[];
  let raf;
  function tick(){
    const p=disk.getScreenCTM(),actors={};
    for(const id of ids){
      const part=k=>player(id).querySelector('.iw-'+k);
      const tip=new DOMPoint(36,3).matrixTransform(part('blade').getScreenCTM());
      const feet=player(id).getScreenCTM();
      actors[id]={x:feet.e,y:feet.f,gap:Math.hypot(tip.x-p.e,tip.y-p.f),foot:angle(part('foot')),core:angle(part('core')),stick:angle(part('stick'))};
    }
    const camera=ice.getScreenCTM();
    const rings=team.filter(g=>g.firstElementChild.getAttribute('opacity')==='1').map(g=>+g.querySelector('.iw-number').textContent);
    frames.push({rings,camera:[camera.a,camera.d,camera.e,camera.f],x:p.e,y:p.f,phase:PuckEngine.snapshot().phase,kind:ice.dataset.play,actors});
    raf=requestAnimationFrame(tick);
  }
  tick();window.endContest=()=>{
    cancelAnimationFrame(raf);
    if(team.length!==12||team.some(g=>!g.isConnected))throw Error('lost a figure');
    return frames;
  };
}
// Compare the very first rendered pose as well as the settled one. No DOM
// handles survive a pause or a page reload.
function snapshot(){
  const by=id=>document.getElementById(id),ice=by('ice'),team=by('figures')?.children;
  if(!ice?.dataset.play||team?.length!==12)return;
  const inv=ice.getScreenCTM().inverse();
  const xy=(g,x=0,y=0)=>{
    const p=new DOMPoint(x,y).matrixTransform(inv.multiply(g.getScreenCTM()));
    return visuals.unproject(p.x,p.y).map(v=>Math.round(v*100)/100);
  };
  const players={},hooks={};
  for(const g of team){
    const id=g.querySelector('.iw-number').textContent;
    players[id]=xy(g);
    const blade=g.querySelector('.iw-blade');
    if(blade)hooks[id]=xy(blade,36,3);
  }
  return {kind:ice.dataset.play,puck:xy(by('dribble')),players,hooks};
}
async function restore(page,ready,index){
  const start=await page.evaluate(snapshot);
  await page.evaluate(()=>document.getElementById('cupExit').click());
  await page.evaluate(()=>document.getElementById('hokGo').click());
  await ready(index);assert.deepEqual(await page.evaluate(snapshot),start,'pause changed pose');
  await page.reload();await ready(index);await page.clock.runFor(48);
  assert.deepEqual(await page.evaluate(()=>window.firstIce),start,'first restored frame');
  assert.deepEqual(await page.evaluate(snapshot),start,'reload changed pose');
  return start;
}
async function follow(page,ready,read,branch,reduced){
  const gap=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  for(const i of branch==='shot'?[9,10]:[9]){
    const start=await restore(page,ready,i),saved=await read();
    const {finish}=await prefix(page,{wrong:branch==='shot',ms:62});
    await page.clock.runFor(176);
    assert.deepEqual((await read()).state,saved.state);
    assert.deepEqual(await page.evaluate(snapshot),start,'pose changed before answer');
    await page.evaluate(()=>{
      const rows=[];let raf;
      const nine=[...document.getElementById('figures').children].find(g=>g.querySelector('.iw-number').textContent==='9');
      const blade=nine.querySelector('.iw-blade'),disk=document.querySelector('#dribble use');
      const top=document.querySelector('#plainPuck ellipse');
      function run(){
        const m=disk.getScreenCTM().inverse().multiply(blade.getScreenCTM());
        const overlap=[[19,-5],[24,-2],[30,2],[34,2.8],[38,2.4],[41,1.8],[44,.3],[47,-1]]
          .some(([x,y])=>top.isPointInFill(new DOMPoint(x,y).matrixTransform(m)));
        rows.push({...window.iceFrame(),phase:PuckEngine.snapshot().phase,overlap});raf=requestAnimationFrame(run);
      }
      run();window.stopPath=()=>{cancelAnimationFrame(raf);return rows};
    });
    await finish();await ready(i+1);
    const rows=await page.evaluate(()=>stopPath()),last=rows.at(-1),next=await read();
    assert.equal(next.answers.length,i+1);assert.equal(next.losses,0);
    assert.deepEqual(next.state.score,saved.state.score);
    assert.equal(last.kind,i===10?'rebound':branch);
    assert.equal(next.state.ice.kind,last.kind);
    for(const f of rows){
      const ids=Object.keys(f.players);assert.equal(ids.length,12);
      for(const id of ids)for(const j of ids)if(+j<+id)
        assert.ok(gap(f.players[id],f.players[j])>53.9,`collision ${id}/${j} at ${i+1}`);
    }
    if(branch!=='shot'){
      assert.ok(gap(start.players[7],last.players[7])>160);
      if(branch==='carry')assert.ok(rows.every(f=>gap(f.puck,f.hooks[9])<.05),'carry chord cut through the turn');
      if(!reduced)assert.ok(rows.slice(1).every((f,j)=>gap(f.players[7],rows[j].players[7])<16),'#7 jumped');
      continue;
    }
    assert.equal(next.state.ice.puck.owner,null);
    assert.ok(rows.every(f=>gap(f.players[7],[316,74])<.05));
    if(i===9){
      assert.deepEqual(last.puck,[146,125]);
      const flight=rows.filter(f=>f.phase==='shot');
      if(!reduced)assert.ok(gap(flight[0].puck,flight[0].hooks[8])<.05,'missing wrist contact');
      assert.ok(flight.every(f=>!f.overlap&&gap(f.puck,f.hooks[9])>15),'shot crossed #9');
    }else{
      assert.ok(rows.some(f=>f.kind==='post'));
      assert.deepEqual(last.puck,[194,206]);await restore(page,ready,11);
    }
  }
}
// Trace the entry pass, each rebound and both shots through the next stable
// phase. A stopped shot has no owner, so checking the owner alone misses
// a return to the unprojected feet immediately after release.
async function neighbors(page,ready,read,seed,mask,sequence){
  const expected=sequence.split(' ');
  assert.equal(expected.length,mask.length-5);
  let minimum=Infinity;
  for(const [i,key] of [...mask].entries()){
    if(i>=5)await page.evaluate(()=>{
      const rows=[];let raf;
      function tick(){rows.push({...iceFrame(),phase:PuckEngine.snapshot().phase});raf=requestAnimationFrame(tick)}
      tick();window.stopTrace=()=>{cancelAnimationFrame(raf);return rows};
    });
    const {finish}=await prefix(page,{wrong:key==='x',ms:62});
    await page.clock.runFor(176);await finish();await ready(i+1);
    if(i<5)continue;
    const rows=await page.evaluate(()=>stopTrace()),last=rows.at(-1),now=await read();
    assert.equal(now.seed,seed);assert.equal(now.answers.length,i+1);assert.equal(now.losses,0);
    const route=expected[i-5].split('+');
    assert.equal(now.state.ice.kind,route.at(-1));assert.equal(last.kind,route.at(-1));
    for(const kind of route)assert.ok(rows.some(f=>f.kind===kind),`missing ${kind} on ${seed}:${i+1}`);
    for(const f of rows){
      const ids=Object.keys(f.players);assert.equal(ids.length,12);
      for(const id of ids)for(const j of ids)if(+j<+id){
        const [x,y]=f.players[id],[u,v]=f.players[j];
        const gap=Math.hypot(x-u,y-v);minimum=Math.min(minimum,gap);
        assert.ok(gap>53.9,`${seed}:${i+1} collision ${id}/${j}: ${gap}`);
      }
    }
    if(route.includes('block')){
      const impact=rows.find(f=>f.phase==='block');
      assert.ok(impact,'missing field block');
      const hook=impact.hooks[i===8?9:4];
      assert.ok(Math.hypot(hook[0]-impact.puck[0],hook[1]-impact.puck[1])<.05,
        'block missed hook '+JSON.stringify([hook,impact.puck]));
      await restore(page,ready,i+1);
    }
    if((i===7||i===9)&&last.kind==='pickup')await restore(page,ready,i+1);
    if(last.kind==='shot'){
      assert.equal(now.state.ice.puck.owner,null);
      assert.deepEqual(last.puck,[now.state.ice.puck.x,now.state.ice.puck.y]);
      if(i>=9)await restore(page,ready,i+1);
    }
    if(last.kind==='pickup'){
      const [a,b]=rows[0].puck[1]>140?[4,5]:[9,8];
      const hit=rows.find(f=>f.phase==='receive'&&f.kind==='rebound'&&
        [a,b].every(id=>Math.hypot(f.hooks[id][0]-f.puck[0],f.hooks[id][1]-f.puck[1])<.05));
      assert.ok(hit,`missed loose contact ${seed}:${i+1}`);
      assert.ok(rows.slice(0,rows.indexOf(hit)+1).every(f=>Math.hypot(f.puck[0]-rows[0].puck[0],f.puck[1]-rows[0].puck[1])<.05));
    }
  }
  console.log('neighbors',seed,mask,sequence,'min',minimum);
}
async function check(browser,reduced,seed,mask,kind,winner,branch){
  const page=await browser.newPage({hasTouch:true,viewport:{width:1024,height:768},reducedMotion:reduced?'reduce':'no-preference'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('iceWords.hok.pilot.v1')));
  async function ready(index){
    for(let i=0;i<45;i++){
      if(await page.evaluate(i=>!busy&&current===i&&!document.getElementById('hokBoard').open,index))return;
      await page.clock.runFor(96);
    }
    throw Error('stalled at '+index);
  }
  try{
    const now=Date.UTC(2026,9,10);await page.clock.install({time:now});await page.clock.pauseAt(now+60000);
    if(branch)await page.addInitScript(`window.iceFrame=${snapshot};requestAnimationFrame(function read(){
      if(!(window.firstIce=iceFrame()))requestAnimationFrame(read);
    })`);
    await page.goto(url.href);await page.waitForSelector('#hokBoard[open]');
    await page.selectOption('#hokTheme',{label:'Экипировка'});
    await page.evaluate(seed=>{
      const random=crypto.getRandomValues;
      try{crypto.getRandomValues=a=>{a[0]=seed;return a};document.getElementById('hokGo').click()}
      finally{crypto.getRandomValues=random}
    },seed);
    await ready(0);
    if(kind==='neighbors'){
      await neighbors(page,ready,read,seed,mask,branch);assert.deepEqual(errors,[]);return;
    }
    for(const [i,key] of [...mask].entries()){
      const before=await read(),sender=before.state.ice.puck.owner;
      const duel=seed===45&&i===8;
      if(duel){
        const loose=await restore(page,ready,8);
        assert.deepEqual(loose.puck,[194,74]);
        await page.evaluate(watch,[9,8]);
      }
      const {expected,finish}=await prefix(page,{wrong:key==='x',ms:62});
      await page.clock.runFor(176);assert.equal((await read()).draft.typed,expected);
      if(i<mask.length-1){await finish();await ready(i+1);continue}
      const opponent=kind==='draw'?17-winner:sender;
      assert.deepEqual((await read()).state,before.state);
      if(!duel)await page.evaluate(watch,[winner,opponent].filter(Boolean));
      await finish();await ready(i+1);
      const frames=await page.evaluate(()=>endContest()),after=await read();
      assert.equal(after.seed,seed);assert.equal(after.answers.length,mask.length);assert.equal(after.losses,0);
      assert.deepEqual(after.state.score,before.state.score);
      assert.equal(after.state.ice.kind,kind);assert.equal(after.state.ice.puck.owner,winner);
      const end=frames.findIndex(f=>f.kind===kind);
      assert.ok(end>0,'missing landing');
      const active=frames.slice(0,end+1);
      for(const f of frames)assert.deepEqual(f.camera,frames[0].camera);
      const delta=(id,key)=>{
        const values=active.map(f=>f.actors[id][key]);
        return Math.max(...values)-Math.min(...values);
      };
      // A preceding pass may itself be frozen on receive. Only measure this catch.
      const moving=active.slice(active.findIndex(f=>f.phase!=='receive'));
      const held=moving.filter(f=>f.phase==='receive');
      const arc=delta(winner,'stick');
      console.log(browser.browserType().name(),reduced,seed,mask,kind,winner,arc,held.length);
      assert.ok(frames.at(-1).actors[winner].gap<.01,'missed final contact');
      assert.ok(Math.abs(frames.at(-1).actors[winner].stick)<.01,'no reset');
      if(reduced){
        assert.ok(arc<.1);
        if(duel)verifyPickup(active,held[0],winner);
        continue;
      }
      assert.ok(arc>9&&delta(winner,'core')>4&&delta(winner,'foot')>4,'no active receiver');
      if(opponent)assert.ok(delta(opponent,'stick')>8,'motionless opponent');
      assert.ok(held.length>=3&&held.every(f=>f.actors[winner].gap<.05),'no live cushioning');
      const meet=held[0];
      if(kind==='draw'){
        assert.ok(meet.actors[opponent].gap<2,'missed clash');
        assert.ok(Math.hypot(meet.x-active[0].x,meet.y-active[0].y)<2,'draw away from centre');
      }
      if(seed===23){
        const release=active.find(f=>f.phase==='pass');
        assert.ok(release&&release.actors[opponent].gap<.05,'lost sender contact');
      }
      if(duel){
        assert.deepEqual(before.state.ice.puck,{owner:null,x:194,y:74});
        verifyPickup(active,meet,winner);
        // Negative controls mutate copies of the recording, never the game.
        const drift=structuredClone(active),still=structuredClone(active),k=active.indexOf(meet);
        drift[k-1].x+=2;
        assert.throws(()=>verifyPickup(drift,drift[k],winner),/loose puck moved/);
        for(const row of still)row.actors[winner]=still[0].actors[winner];
        assert.throws(()=>verifyPickup(still,still[k],winner),/stationary receiver/);
      }
      if(seed===23)assert.ok(active[0].actors[winner].gap-meet.actors[winner].gap>100);
      if(duel||seed===23){
        assert.ok(Math.hypot(meet.x-active.at(-1).x,meet.y-active.at(-1).y)>8,'no reach');
        assert.ok(held.slice(1).every((f,j)=>Math.hypot(f.x-held[j].x,f.y-held[j].y)<9),'jump after contact');
      }
    }
    if(branch)await follow(page,ready,read,branch,reduced);
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
}
(async()=>{
  const cases=[[1,'+','draw',9],[1,'x','draw',8],[1,'x+','intercept',9],[1,'xx+++','pickup',9],
    [45,'xxxxxxxx+','pickup',9,'carry'],[45,'xxxxxxxxx','pickup',8,'loose'],
    [45,'xxxxxxxxx','pickup',8,'shot'],[23,'xx+','intercept',4],
    [11,'x++++','pickup',9],[108,'+++++','pickup',4]];
  for(const [mask,route] of [
    ['xxxxx++++','intercept carry carry pass'],
    ['xxxxxx+++','pass block+rebound pickup carry'],
    ['xxxxxx+xx','pass block+rebound pickup shot'],
    ['xxxxxx+x++++','pass block+rebound pickup block+rebound pickup carry pass'],
    ['xxxxxx+x+x+','pass block+rebound pickup block+rebound pickup loose'],
    ['xxxxxx+x+xxx','pass block+rebound pickup block+rebound pickup shot save+rebound']
  ])cases.unshift([45,mask,'neighbors',null,route]);
  for(const [seed,mask,route] of [
    [45,'xxxxxxxxxxxxxx','save+rebound pickup shot post+rebound pickup shot goal+faceoff'],
    [2,'xxxxxxxxxxx','save+rebound pickup shot goal+faceoff'],
    [2,'xxxxxxxx++','save+rebound pickup carry'],
    [2,'xxxxxxxxx+','save+rebound pickup loose'],
    [12,'xxxxxxxxxxxxxxxxx','post+rebound pickup shot save+rebound pickup shot save+rebound pickup shot save'],
    [61,'xxxxxxxxxxx','save+rebound pickup shot goal+faceoff'],
    [103,'xxxxxxxxxxxxx','miss+rebound pickup shot save outlet carry'],
    [6,'xxxxxxxxxxx','miss+rebound pickup shot goal+faceoff'],
    [115,'xxxxxxxxxxx','post+rebound pickup shot goal+faceoff']
  ])cases.push([seed,mask,'neighbors',null,'pass shot '+route]);
  for(const engine of [chromium,webkit]){
    const browser=await engine.launch();
    try{for(const reduced of [false,true])for(const c of cases)await check(browser,reduced,...c)}
    finally{await browser.close()}
  }
})();
