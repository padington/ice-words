// node tests/browser/hok-episode-end.cjs [checkout root, index.html or site URL]
// Exercise only the authored episode steps through the live match keyboard.
'use strict';
const assert=require('node:assert/strict');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium,webkit}=require('playwright');
const raw=process.argv[2]||resolve(__dirname,'../..');
const url=/^(https?|file):/.test(raw)?new URL(raw):pathToFileURL(resolve(raw,raw.endsWith('.html')?'':'index.html'));
url.search='?play&debug&hok';
const cases=[
  {episode:8,seed:345,route:'wrap',start:2,steps:['carry','carry','carry','pass','goal']},
  {episode:10,seed:108,route:'reboundPlay',start:3,steps:['rebound','pickup','goal']},
  {episode:11,seed:20,route:'keeperPlay',start:3,steps:['save','outlet']}
];

// Match storage is updated before playback. Measure the actual SVG instead.
function observe(){
  const by=id=>document.getElementById(id),ice=by('ice'),rubber=by('dribble').querySelector('use');
  const team=[...by('figures').children];
  const mitt=team.find(g=>g.querySelector('.iw-mitt')&&!g.classList.contains('club-skater')).querySelector('.iw-mitt');
  const blades=team.filter(g=>!g.querySelector('.iw-mitt')).map(g=>[g.querySelector('.iw-number').textContent,g.querySelector('.iw-blade')]);
  const frames=[];
  let raf;
  function sample(){
    const p=rubber.getScreenCTM(),m=ice.getScreenCTM().inverse().multiply(p);
    const [x,y]=visuals.unproject(m.e,m.f);
    const gap=(node,u,v)=>{
      const q=new DOMPoint(u,v).matrixTransform(node.getScreenCTM());
      return Math.hypot(q.x-p.e,q.y-p.f);
    };
    const box=rubber.getBoundingClientRect();
    const visible=rubber.isConnected&&box.width>0&&box.height>0&&box.right>0&&box.bottom>0&&
      box.left<innerWidth&&box.top<innerHeight&&getComputedStyle(rubber).visibility!=='hidden';
    frames.push({play:ice.dataset.play,phase:PuckEngine.snapshot().phase,x,y,visible,mitt:gap(mitt,31,-15),
      blades:Object.fromEntries(blades.map(([id,b])=>[id,gap(b,36,3)]))});
    raf=requestAnimationFrame(sample);
  }
  sample();
  return ()=>{cancelAnimationFrame(raf);return frames};
}

function checkGoal(rows){
  const shot=rows.findIndex(r=>r.play==='shot'&&r.visible&&r.x<700);
  const net=rows.findIndex(r=>r.play==='goal'&&r.visible&&r.x>745);
  assert.ok(shot>=0&&net>shot,'no visible shot followed by puck in net');
  const i=rows.findIndex((r,k)=>k>shot&&r.x>=730);
  assert.ok(i>shot&&i<=net,'missing goal line crossing');
  const a=rows[i-1],b=rows[i];
  assert.ok(a.visible&&b.visible&&b.x-a.x<16,'puck jumped across goal line');
  const y=a.y+(b.y-a.y)*(730-a.x)/(b.x-a.x);
  assert.ok(y>92&&y<188,`outside posts: y=${y}`);
  return Math.round(y*10)/10;
}

async function run(browser,{episode,seed,route,start,steps}){
  const page=await browser.newPage({viewport:{width:1024,height:768},reducedMotion:'no-preference'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('iceWords.hok.pilot.v1')));
  const log={engine:browser.browserType().name(),episode,seed,plays:[]};
  try{
    const now=new Date('2025-01-01T00:00:00Z');
    await page.clock.install({time:now});await page.clock.pauseAt(new Date(+now+60000));
    await page.goto(url.href);await page.waitForSelector('#hokBoard[open]');
    // Seed only the opening draw. Never write the checkpoint or inject a route.
    await page.evaluate(seed=>{
      const draw=crypto.getRandomValues;
      crypto.getRandomValues=a=>{a[0]=seed;return a};
      try{document.getElementById('hokGo').click()}finally{crypto.getRandomValues=draw}
    },seed);
    await page.waitForSelector('#figures .iw-blade');
    for(let index=0;index<start+steps.length;index++){
      const before=await read(),word=before.cards[index][1],step=steps[index-start];
      assert.equal(before.seed,seed);assert.equal(before.state.done,index);
      if(index===start)assert.equal(before.state.route,route);
      if(step==='outlet'){
        assert.equal(before.state.ice.puck.owner,31);
        log.nextTask=await page.locator('#status').textContent();
        assert.equal(log.nextTask,"Начни прессинг");
      }
      for(const c of word.slice(0,-1)){
        await page.keyboard.press(c);await page.clock.runFor(64);
      }
      const partial=await read();
      assert.equal(partial.draft.typed,word.slice(0,-1));
      assert.deepEqual(partial.state,before.state,'preview consumed the next answer');
      await page.keyboard.press(word.at(-1));
      const trace=step&&await page.evaluateHandle(observe);
      let settled=false;
      for(let n=0;n<20;n++){
        await page.clock.runFor(224);
        if(await page.evaluate(i=>!busy&&current===i+1,index)){settled=true;break}
      }
      assert.deepEqual(errors,[]);assert.ok(settled,`stalled at card ${index+1}`);
      const after=await read();
      assert.equal(after.state.done,index+1);assert.equal(after.answers.length,index+1);
      assert.deepEqual(after.answers[index],{wrong:0,hint:false});assert.equal(after.losses,0);
      if(!step)continue;
      if(step==='save')await page.clock.runFor(512); // no automatic pass during the next question
      const rows=await trace.evaluate(stop=>stop());await trace.dispose();
      const end=rows.at(-1),ice=after.state.ice;
      const plays=rows.map(r=>r.play).filter((k,i,a)=>i>0&&k!==a[i-1]);
      log.plays.push(`${index+1}:${plays.join('>')||end.play}`);
      assert.equal(after.state.score.home-before.state.score.home,Number(step==='goal'));
      if(step==='goal'){
        log.crossingY=checkGoal(rows);
        assert.equal(await page.locator('#cupScore').textContent(),`${after.state.score.home}:${after.state.score.away}`);
      }else if(step==='outlet'){
        assert.equal(ice.kind,'pass');assert.deepEqual(plays,['pass']);
        assert.ok(end.visible&&end.mitt>20&&end.blades[ice.puck.owner]<1,'puck never left the mitt for a blade');
      }else{
        assert.equal(ice.kind,step);assert.equal(end.play,step);assert.ok(end.visible);
        if(step==='save'){
          assert.deepEqual(ice.puck,{owner:31,anchor:'mitt'});
          assert.deepEqual(plays,['shot','save']);
          const held=rows.slice(-20);
          assert.ok(held.every(r=>r.visible&&r.mitt<1),'keeper released before next answer');
          log.mittGapPx=Math.max(...held.map(r=>r.mitt));
        }else if(step==='rebound'){
          assert.deepEqual(plays,['shot','save','rebound']);
          assert.equal(ice.puck.owner,null);
          const block=rows.find(r=>r.play==='save'&&r.visible);
          assert.ok(block&&block.x-end.x>50,'no visible rebound from keeper');
          assert.ok(Math.hypot(end.x-ice.puck.x,end.y-ice.puck.y)<1);
          log.rebound=[Math.round(end.x),Math.round(end.y)];
        }else{
          assert.ok(end.blades[ice.puck.owner]<1,'missing live blade contact');
          if(step==='pickup')assert.equal(before.state.ice.puck.owner,null);
          if(step==='pass')assert.notEqual(ice.puck.owner,before.state.ice.puck.owner);
          if(episode===8&&index===start+1){
            assert.ok(rows.some(r=>r.visible&&r.x>790&&Math.abs(r.y-140)<30),'no wrap behind the net');
          }
        }
      }
    }
    console.log(JSON.stringify(log));
  }finally{await page.close()}
}
(async()=>{
  const failures=[];
  await Promise.all([chromium,webkit].map(async engine=>{
    const browser=await engine.launch();
    try{
      for(const scenario of cases){
        try{await run(browser,scenario)}catch(e){failures.push(`${engine.name()} #${scenario.episode}: ${e.stack}`)}
      }
    }finally{await browser.close()}
  }));
  assert.equal(failures.length,0,failures.join('\n'));
})();
