// node tests/browser/hok-stops-turn-live.cjs [file:///path/to/index.html]
const {webkit}=require('playwright');
const assert=require('node:assert/strict');
const url=(process.argv[2]||require('node:url').pathToFileURL(require.resolve('../../index.html')).href)+'?play&debug&hok';

// Found with flow.complete(..., {corrected:true,...}). A wrong letter is
// followed by the full correct answer. No clock steal or edited checkpoint.
const cases=[
  {seed:92,episode:20,wrong:[],prior:'save',entry:'pass',owner:5},
  {seed:184,episode:20,wrong:[5],prior:'rebound',entry:'pickup',owner:5},
  {seed:7,episode:20,wrong:[5],prior:'faceoff',entry:'draw',owner:8},
  {seed:36,episode:21,wrong:[6,7,8,10,12],prior:'rebound',entry:'pickup',owner:5}
];

async function play(browser,{seed,episode,wrong,prior,entry,owner}) {
  const page=await browser.newPage({viewport:{width:1024,height:768},reducedMotion:'no-preference'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  try {
    const now=new Date('2025-01-01T00:00:00Z');
    await page.clock.install({time:now});
    await page.clock.pauseAt(new Date(+now+60000));
    await page.goto(url);
    await page.waitForSelector('#hokBoard[open]');
    await page.evaluate(seed=>{
      const draw=crypto.getRandomValues;
      crypto.getRandomValues=a=>{a[0]=seed;return a};
      try { $('hokGo').click(); } finally { crypto.getRandomValues=draw; }
    },seed);
    const ready=()=>page.waitForSelector('#figures .iw-mitt');
    await ready();
    const read=()=>page.evaluate(()=>{
      const {state,answers,losses}=JSON.parse(localStorage.getItem('iceWords.hok.pilot.v1'));
      return {state,n:answers.length,losses,task:$('status').textContent};
    });
    async function answer(n) {
      const word=await page.evaluate(()=>queue[current][1]);
      if(wrong.includes(n))await page.keyboard.press(word[0]==='x'?'z':'x');
      for(const c of word){await page.keyboard.press(c);await page.clock.runFor(40)}
      for(let i=0;i<18;i++) {
        await page.clock.runFor(240);
        assert.deepEqual(errors,[],`seed ${seed} answer ${n}`);
        if(await page.evaluate(n=>!busy&&current===n,n)) {
          const snap=await read();
          assert.equal(snap.n,n);assert.equal(snap.losses,0);
          return snap;
        }
      }
      assert.fail(`seed ${seed}: word ${n} did not advance`);
    }
    const stop=episode===20?7:13;
    let snap;
    for(let n=1;n<stop;n++) {
      snap=await answer(n);
      const {ice}=snap.state;
      if(n===stop-3 && episode===20) {
        assert.equal(ice.kind,prior);
        if(prior==='save')assert.equal(ice.puck.owner,31);
        if(prior==='faceoff')assert.equal(snap.state.score.home,1);
      }
      if(n===stop-2 && episode===21)assert.equal(ice.kind,prior);
      if(n===(episode===20?stop-2:stop-1)) {
        assert.equal(ice.kind,entry);assert.equal(ice.puck.owner,owner);
        if(episode===20)assert.equal(snap.task,'Возвращайся к воротам');
      }
    }
    assert.equal(snap.task,'Поймай шайбу');
    assert.equal(snap.state.ice.puck.owner,owner);
    if(episode===20)assert.equal(snap.state.ice.kind,'carry');
    const score=snap.state.score;
    // Observe the real SVG contacts, not a second invocation of the planner.
    await page.evaluate(()=>{
      const team=[...$('figures').children];
      if(team.length!==12)throw Error('Expected twelve shirts');
      const keeper=team.find(g=>g.dataset.player==='keeper');
      const mitt=keeper.querySelector('.iw-mitt');
      const frames=window.stopFrames=[];
      function tick(){
        const m=mitt.getScreenCTM().inverse().multiply($('dribble').getScreenCTM());
        const {phase,x,y}=PuckEngine.snapshot();
        frames.push({play:$('ice').dataset.play,phase,x,y,gap:Math.hypot(m.e-31,m.f+15)});
        requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    });
    const saved=await answer(stop);
    assert.equal(saved.state.plan.episode,episode);
    assert.equal(saved.state.ice.kind,'save');
    assert.deepEqual(saved.state.ice.puck,{owner:1,anchor:'mitt'});
    assert.equal(saved.task,'Отдай защитнику');
    assert.deepEqual(saved.state.score,score);
    const frames=await page.evaluate(()=>stopFrames.slice());
    const shot=frames.findIndex(f=>f.play==='shot');
    const caught=frames.findIndex(f=>f.phase==='save');
    assert.ok(shot>=0&&caught>shot,'shot must precede the catch on the same answer');
    assert.ok(Math.hypot(frames[shot].x-165,frames[shot].y-153)<.1);
    const gap=Math.max(...frames.slice(caught).map(f=>f.gap));
    assert.ok(gap<.05,`mitt gap ${gap}`);
    if(episode===21) { await page.reload();await ready(); }
    await page.clock.runFor(5300);
    assert.deepEqual(await read(),saved,'the keeper must wait for a separate answer');
    const passed=await answer(stop+1);
    assert.equal(passed.state.ice.kind,'outlet');
    assert.deepEqual(passed.state.ice.puck,{owner:4,anchor:'blade'});
    assert.deepEqual(passed.state.ice.players[4],[245,211]);
    assert.deepEqual(passed.state.score,score);
    const tip=await page.evaluate(()=>{
      const blade=$('figures').querySelector('[data-player="4"] .iw-blade');
      const m=blade.getScreenCTM().inverse().multiply($('dribble').getScreenCTM());
      return Math.hypot(m.e-36,m.f-3);
    });
    assert.ok(tip<.05,`blade gap ${tip}`);
    assert.deepEqual(errors,[]);
    console.log(`WebKit seed=${seed} ${prior}→${entry} #${episode}: shot+save on ${stop}, outlet on ${stop+1}; mitt=${gap.toFixed(3)}, blade=${tip.toFixed(3)}`);
  } finally { await page.close(); }
}
(async()=>{
  const browser=await webkit.launch();
  try {for(const scenario of cases)await play(browser,scenario)}
  finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
