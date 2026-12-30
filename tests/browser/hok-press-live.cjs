// node tests/browser/hok-press-live.cjs [file:///path/to/index.html]
'use strict';
const {webkit,chromium}=require('playwright');
const {prefix}=require('../helpers/hok-input.cjs');
const assert=require('node:assert/strict');
const url=process.argv[2]||require('node:url').pathToFileURL(require.resolve('../../index.html')).href;
const distance=([x,y],[u,v])=>Math.hypot(x-u,y-v);

async function check(engine) {
  const browser=await engine.launch();
  try {
    const page=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true,reducedMotion:'no-preference'});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    const now=new Date('2025-01-01T00:00:00Z');
    await page.clock.install({time:now});
    await page.clock.pauseAt(new Date(+now+60000));
    await page.goto(url+'?play&debug&hok');
    await page.waitForSelector('#hokBoard[open]');
    // Seed 11 enters the press naturally after a lost faceoff. No state writes.
    await page.evaluate(()=>{
      const random=crypto.getRandomValues;
      crypto.getRandomValues=a=>{a[0]=11;return a};
      try { $('hokGo').click(); } finally { crypto.getRandomValues=random; }
    });
    await page.waitForSelector('#figures .iw-blade');
    await page.evaluate(()=>{
      const actors=[...$('figures').children];
      const shirt=id=>actors.find(g=>+g.querySelector('.iw-number').textContent===id);
      const home=shirt(9),away=shirt(8);
      window.pressFrames=[];
      window.measurePress=()=>{
        const inv=$('ice').getScreenCTM().inverse();
        function point(node,x=0,y=0) {
          const p=new DOMPoint(x,y).matrixTransform(inv.multiply(node.getScreenCTM()));
          return visuals.unproject(p.x,p.y);
        }
        const puck=point($('dribble'));
        const gap=g=>{
          const [x,y]=point(g.querySelector('.iw-blade'),36,3);
          return Math.hypot(x-puck[0],y-puck[1]);
        };
        const feet=actors.map(g=>point(g));
        let min=Infinity;
        for(let i=0;i<feet.length;i++)for(let j=0;j<i;j++)
          min=Math.min(min,Math.hypot(feet[i][0]-feet[j][0],feet[i][1]-feet[j][1]));
        const a=point(home),b=point(away);
        return {puck,min,pair:Math.hypot(a[0]-b[0],a[1]-b[1]),home:gap(home),away:gap(away),
          phase:PuckEngine.snapshot()?.phase,count:$('figures').children.length,play:$('ice').dataset.play,
          rings:actors.filter(g=>g.firstElementChild.getAttribute('opacity')==='1').map(g=>+g.querySelector('.iw-number').textContent)};
      };
      requestAnimationFrame(function sample(){pressFrames.push(measurePress());requestAnimationFrame(sample)});
    });
    const read=()=>page.evaluate(()=>{
      const {state,answers,draft}=JSON.parse(localStorage.getItem('iceWords.hok.pilot.v1'));
      return {...measurePress(),kind:state.ice.kind,owner:state.ice.puck.owner,side:state.ice.possession,
        done:state.done,answers:answers.length,typed:draft.typed,wrong:draft.wrong,status:$('status').textContent};
    });
    async function answer(index,kind,owner) {
      const ms=index===3?220:40;
      const {expected,finish}=await prefix(page,{wrong:!index,ms});
      const preview=await read();
      assert.equal(preview.done,index);
      assert.equal(preview.typed,expected);
      assert.equal(preview.wrong,Number(!index));
      if(index===3){
        assert.ok(expected.endsWith(' '),'poke needs a partial phrase');
        assert.equal(preview.play,'close');
        assert.deepEqual(preview.rings,[8]);
      }
      await finish();
      await page.clock.runFor(ms);
      for(let n=0;n<16;n++){
        await page.clock.runFor(200);
        if(await page.evaluate(i=>!busy&&current===i,index+1))break;
      }
      assert.deepEqual(errors,[]);
      const result=await read();
      console.log(engine.name(),JSON.stringify(result,(_,v)=>typeof v==='number'?+v.toFixed(2):v));
      assert.equal(result.done,index+1);
      assert.equal(result.answers,index+1);
      assert.equal(result.kind,kind);
      assert.equal(result.play,kind);
      assert.equal(result.owner,owner);
      assert.equal(result.side,owner===8?'away':owner===9?'home':null);
      assert.deepEqual(result.rings,owner?[owner]:[]);
      if(owner)assert.ok(result[owner===8?'away':'home']<.1,'puck missed blade');
      return result;
    }
    await answer(0,'draw',8);
    const chase=await answer(1,'chase',8);
    const close=await answer(2,'close',8);
    assert.ok(chase.pair>close.pair+20 && Math.abs(close.pair-64)<.1);
    assert.ok(close.home<2,'defender cannot reach the puck');
    const loose=await answer(3,'loose',null);
    assert.ok(Math.min(loose.home,loose.away)>30);
    assert.ok(distance(close.puck,loose.puck)>30);
    assert.match(loose.status,/Подбери/);
    const idleStart=await page.evaluate(()=>pressFrames.length);
    await page.clock.runFor(6000);
    const idle=await page.evaluate(i=>pressFrames.slice(i),idleStart);
    assert.ok(idle.length>300 && idle.every(f=>f.play==='loose' && !f.rings.length && distance(f.puck,loose.puck)<.1));
    assert.deepEqual(await read(),loose,'automatic pickup during idle card');
    const pickup=await answer(4,'pickup',9);
    assert.ok(distance(loose.puck,pickup.puck)<2);
    const frames=await page.evaluate(()=>pressFrames);
    const release=frames.findIndex(f=>f.phase==='loose');
    assert.ok(release>0 && frames[release-1].phase==='close');
    const contact=frames[release-1];
    console.log(engine.name(),'blade gaps at release',contact.home,contact.away);
    assert.ok(frames.every(f=>f.count===12 && f.min>53.9));
    console.log(engine.name(),'frames',frames.length,'min gap',Math.min(...frames.map(f=>f.min)));
    // Let the last partial-phrase preview settle: a generic pass wind-up
    // must not pull the carrier away from the defender before the poke.
    assert.ok(contact.away<.1 && contact.home<3,'no blade contact at the poke');
  } finally {await browser.close()}
}
(async()=>{for(const engine of [webkit,chromium])try{await check(engine)}catch(e){console.error(engine.name(),e);process.exitCode=1}})();
