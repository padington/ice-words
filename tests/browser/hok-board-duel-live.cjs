// node tests/browser/hok-board-duel-live.cjs [file:///path/to/index.html]
'use strict';
const {webkit,chromium}=require('playwright');
const {answer,prefix,miss}=require('../helpers/hok-input.cjs');
const assert=require('node:assert/strict');
const url=process.argv[2]||require('node:url').pathToFileURL(require.resolve('../../index.html')).href;
const distance=([x,y],[u,v])=>Math.hypot(x-u,y-v);

async function run(browser,seed,timed) {
  const page=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true,reducedMotion:'no-preference'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const [home,away,inward,lead]=seed===21?[9,8,1,2]:[4,5,-1,4];
  try {
    const now=new Date('2025-01-01T00:00:00Z');
    await page.clock.install({time:now});
    await page.clock.pauseAt(new Date(+now+60000));
    await page.goto(url+'?play&debug&hok');
    await page.waitForSelector('#hokBoard[open]');
    // Exercise both tile and single-choice deadlines on real draws.
    if(seed===18)await page.selectOption('#hokTheme',{label:'Животные'});
    // Only the initial seed is controlled; play through real keys and taps.
    await page.evaluate(seed=>{
      const random=crypto.getRandomValues;
      crypto.getRandomValues=a=>{a[0]=seed;return a};
      try { $('hokGo').click(); } finally { crypto.getRandomValues=random; }
    },seed);
    await page.waitForSelector('#figures .iw-blade');
    async function turn(index) {
      // Two early misses give the lower wing a natural recovery and carry.
      await answer(page,{wrong:seed===18 && index<2,ms:180});
      for(let i=0;i<16;i++){
        await page.clock.runFor(200);
        assert.deepEqual(errors,[]);
        if(await page.evaluate(n=>current===n&&!busy,index+1))return;
      }
      assert.fail(`seed ${seed}, answer ${index+1} stalled`);
    }
    for(let i=0;i<lead;i++)await turn(i);
    await page.evaluate(([home,away])=>{
      const actors=[...$('figures').children];
      const id=g=>+g.querySelector('.iw-number').textContent;
      const carrier=actors.find(g=>id(g)===home), rival=actors.find(g=>id(g)===away);
      window.duelFrames=[];
      window.measureDuel=()=>{
        const inv=$('ice').getScreenCTM().inverse();
        function xy(node,x=0,y=0){
          const pt=new DOMPoint(x,y).matrixTransform(inv.multiply(node.getScreenCTM()));
          return visuals.unproject(pt.x,pt.y);
        }
        const puck=xy($('dribble'));
        function gap(g){
          const [x,y]=xy(g.querySelector('.iw-blade'),36,3);
          return Math.hypot(x-puck[0],y-puck[1]);
        }
        const feet=actors.map(g=>xy(g));
        let min=Infinity;
        for(let i=0;i<feet.length;i++)for(let j=0;j<i;j++)
          min=Math.min(min,Math.hypot(feet[i][0]-feet[j][0],feet[i][1]-feet[j][1]));
        return {ms:performance.now(),min,puck,a:xy(carrier),b:xy(rival),home:gap(carrier),away:gap(rival),
          play:$('ice').dataset.play,phase:PuckEngine.snapshot().phase,
          rings:actors.filter(g=>g.firstElementChild.getAttribute('opacity')==='1').map(id),
          intact:actors.length===12 && $('figures').children.length===12 && actors.every(g=>g.isConnected)};
      };
      requestAnimationFrame(function sample(){duelFrames.push(measureDuel());requestAnimationFrame(sample)});
    },[home,away]);
    async function check(kind,owner,count) {
      const s=await page.evaluate(()=>{
        const {state,answers,losses,draft,cards}=JSON.parse(localStorage.getItem('iceWords.hok.pilot.v1'));
        return {...measureDuel(),state,answers:answers.length,losses,draft,card:cards[answers.length],
          lastWrong:answers.at(-1)?.wrong,status:$('status').textContent};
      });
      assert.equal(s.state.ice.kind,kind);
      assert.equal(s.play,kind);
      assert.equal(s.state.ice.puck.owner,owner);
      assert.equal(s.state.ice.possession,owner===home?'home':owner===away?'away':null);
      assert.deepEqual(s.rings,owner?[owner]:[]);
      if(owner)assert.ok((owner===home?s.home:s.away)<.1,'missed receiving blade');
      assert.equal(s.state.done,lead+count);
      assert.equal(s.answers,lead+count);
      assert.deepEqual(s.state.score,{home:0,away:0});
      return s;
    }
    await turn(lead);
    const shield=await check('shield',home,1);
    assert.ok((shield.b[1]-shield.a[1])*inward>40);
    assert.match(shield.status,/Прижми/);
    let wall;
    if(timed){
      // A tile renews the deadline. A wrong choice cannot add time or a prefix.
      const choice=seed===18;
      assert.ok(shield.card[1].length>1);
      const {kind,expected}=await prefix(page);
      assert.equal(kind,choice?1:4);
      if(choice){
        assert.equal(expected,'');
        await page.clock.runFor(2000);
        await miss(page);
      }else assert.ok(expected.endsWith(' '));
      const partial=await check('shield',home,1);
      assert.equal(partial.draft.typed,expected);
      assert.equal(partial.draft.high,expected.length);
      assert.equal(partial.draft.wrong,Number(choice));
      const left=partial.draft.left;
      // The settle loop samples the new card at most 200 ms after it opens.
      if(choice)assert.ok(left>=2800 && left<=3000,`wrong choice renewed pressure: ${left}`);
      else assert.equal(left,5000);
      await page.clock.runFor(choice?left-150:4850);
      const before=await check('shield',home,1);
      assert.equal(before.losses,0);
      assert.deepEqual(before.draft,partial.draft);
      await page.clock.runFor(300);
      const expired=await page.evaluate(()=>JSON.parse(localStorage.getItem('iceWords.hok.pilot.v1')).losses);
      assert.equal(expired,1,'steal should start five seconds after the last progress');
      await page.clock.runFor(1050);
      wall=await check('intercept',away,1);
      assert.equal(wall.losses,1);
      assert.deepEqual(wall.card,shield.card);
      assert.equal(wall.draft.typed,expected);
      assert.equal(wall.draft.wrong,Number(choice));
      assert.equal(wall.state.ice.challenged,home);
      assert.equal(wall.state.route,null);
      assert.equal(wall.state.plan,null);
      assert.match(wall.status,/Верни/);
      await turn(lead+1);
      const recovered=await check('intercept',home,2);
      assert.equal(recovered.losses,1);
      assert.equal(recovered.lastWrong,Number(choice));
    }else{
      await turn(lead+1);
      wall=await check('pin',home,2);
      assert.match(wall.status,/Выцарапай/);
      await turn(lead+2);
      const loose=await check('loose',null,3);
      assert.match(loose.status,/Подбери/);
      assert.ok((loose.puck[1]-wall.puck[1])*inward>35 && Math.min(loose.home,loose.away)>35);
      await page.clock.runFor(6000);
      const idle=await check('loose',null,3);
      assert.deepEqual(idle.puck,loose.puck);
      await turn(lead+3);
      const pickup=await check('pickup',home,4);
      assert.equal(pickup.losses,0);
      assert.equal(pickup.state.route,null);
      assert.ok(distance(pickup.puck,loose.puck)<2);
    }
    const frames=await page.evaluate(()=>duelFrames);
    const contact=timed?frames.find(f=>f.play==='intercept'):frames[frames.findIndex(f=>f.phase==='loose')-1];
    const min=Math.min(...frames.map(f=>f.min));
    console.log(browser.browserType().name(),{seed,timed,frames:frames.length,min,wall:wall.a,gaps:[contact.home,contact.away]});
    if(min<53.9)console.log('closest',frames.find(f=>f.min===min));
    assert.ok(frames.every(f=>f.intact),'roster changed');
    assert.ok(min>53.9,'minimum separation fell below 54: '+min);
    if(timed){
      const recovery=frames.filter(f=>f.play==='intercept' && f.rings[0]===away);
      assert.ok(recovery.length>0 && recovery.every(f=>f.home<2 && f.away<.1),'carrier pulled away before recovery');
    }
    assert.ok(Math.abs(distance(wall.a,wall.b)-64)<.1);
    assert.ok(inward>0?wall.a[1]<72:wall.a[1]>246);
    assert.ok(Math.max(contact.home,contact.away)<2,'both blades must meet at the boards');
    assert.deepEqual(errors,[]);
  } finally {await page.close()}
}
(async()=>{
  for(const engine of [webkit,chromium]){
    const browser=await engine.launch();
    try {
      for(const seed of [21,18]) for(const timed of [false,true]){
        try { await run(browser,seed,timed); }
        catch(e){console.error(engine.name(),seed,timed,e);process.exitCode=1}
      }
    } finally {await browser.close()}
  }
})();
