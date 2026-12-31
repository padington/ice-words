// node tests/browser/hok-block-lane-live.cjs [index.html or site URL]
'use strict';
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {chromium,webkit}=require('playwright');
const {prefix}=require('../helpers/hok-input.cjs');
const site=new URL(process.argv[2]||require.resolve('../../index.html'),pathToFileURL(process.cwd()+'/'));
site.search='?play&debug&hok';
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
function trace({sender,marker}){
  const ice=document.getElementById('ice'),disk=document.getElementById('dribble');
  const actors=[...document.getElementById('figures').children];
  const view=ice.getAttribute('viewBox'),rows=[];
  const byId=Object.fromEntries(actors.map(g=>[g.querySelector('.iw-number').textContent,g]));
  const blade=id=>byId[id].querySelector('.iw-blade');
  const path=blade(sender).querySelector('.iw-standard path');
  const faces=[...document.querySelectorAll('#plainPuck ellipse,#plainPuck path')];
  let raf;
  function frame(){
    const inv=ice.getScreenCTM().inverse();
    const xy=(node,x=0,y=0)=>{
      const p=new DOMPoint(x,y).matrixTransform(inv.multiply(node.getScreenCTM()));
      return visuals.unproject(p.x,p.y);
    };
    const puck=xy(disk),feet={};
    for(const id in byId)feet[id]=xy(byId[id]);
    const m=disk.getScreenCTM().inverse().multiply(path.getScreenCTM());
    let overlap=false;
    for(let k=0;k<=64&&!overlap;k++){
      const q=path.getPointAtLength(path.getTotalLength()*k/64).matrixTransform(m);
      overlap=faces.some(f=>f.isPointInFill(q));
    }
    let clearance=Infinity,head=Infinity;
    for(const id in feet){
      for(const other in feet)if(+other<+id)clearance=Math.min(clearance,
        Math.hypot(feet[id][0]-feet[other][0],feet[id][1]-feet[other][1]));
      const local=byId[id].querySelector('.iw-head').getScreenCTM().inverse().multiply(disk.getScreenCTM());
      head=Math.min(head,Math.hypot(local.e,local.f));
    }
    rows.push({puck,feet,overlap,clearance,head,phase:PuckEngine.snapshot().phase,tip:xy(blade(marker),36,3),
      release:xy(blade(sender),36,3),intact:actors.length===12&&actors.every(g=>g.isConnected)&&
        document.getElementById('figures').childElementCount===12&&view===ice.getAttribute('viewBox')});
    raf=requestAnimationFrame(frame);
  }
  frame();window.stopLane=()=>{cancelAnimationFrame(raf);return rows};
}
async function play(browser,seed,short,lost,retry=0,miss=false){
  const page=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true,reducedMotion:short?'reduce':'no-preference'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('iceWords.hok.pilot.v1')));
  async function ready(i){
    for(let j=0;j<40;j++){
      if(await page.evaluate(i=>i===20?document.getElementById('hokBoard').open:!busy&&current===i&&!document.getElementById('hokBoard').open,i))return;
      await page.clock.runFor(128);
    }
    throw Error('stalled '+i);
  }
  try{
    const now=Date.UTC(2026,9,10);await page.clock.install({time:now});await page.clock.pauseAt(now+60000);
    await page.goto(site.href);await page.waitForSelector('#hokBoard[open]');
    await page.selectOption('#hokTheme',{label:'Экипировка'});
    await page.evaluate(seed=>{
      const old=crypto.getRandomValues;
      try{crypto.getRandomValues=a=>{a[0]=seed;return a};document.getElementById('hokGo').click()}
      finally{crypto.getRandomValues=old}
    },seed);
    const solo=!retry&&(seed===299||seed===205||seed===114),n=retry||(solo?6:8);
    const sender=retry?(seed===114?5:8):seed===299||seed===252?8:5,marker=sender===8?9:4;
    await ready(0);
    let landing;
    for(let i=0;i<(miss?n+1:n+3);i++){
      if(i===n){
        const before=await read();assert.equal(before.state.ice.kind,solo?'deke':'pickup');
        assert.equal(before.state.ice.puck.owner,sender);
        if(lost){
          await page.tap('#cupExit');const saved=await read();await page.reload();await ready(i);
          assert.deepEqual(await read(),saved);assert.deepEqual(saved.state,before.state);
        }
      }
      if(i>=n-1&&i<=n+1)await page.evaluate(trace,{sender,marker});
      const wrong=i<n||i===n&&miss||i===n+1&&lost;
      const {expected,finish}=await prefix(page,{wrong,ms:62});await page.clock.runFor(176);
      assert.equal((await read()).draft.typed,expected);await finish();await ready(i+1);
      const state=await read();assert.equal(state.seed,seed);assert.equal(state.answers.length,i+1);assert.equal(state.losses,0);
      assert.equal(state.answers[i].wrong,+wrong);
      if(i<n-1||i>n+1)continue;
      const rows=await page.evaluate(()=>stopLane());assert.ok(rows.every(r=>r.intact));
      const clearance=Math.min(...rows.map(r=>r.clearance)),head=Math.min(...rows.map(r=>r.head));
      assert.ok(clearance>=54,seed+' spacing '+clearance);
      assert.ok(head>=20,seed+' puck over head '+head);
      if(i===n-1)landing=rows.at(-1);
      if(i===n){
        if(retry){
          assert.ok(distance(landing.feet[marker],marker===4?[135,180]:[135,80])<.05);
          assert.ok(distance(landing.feet[marker],rows[0].feet[marker])<.05);
          assert.ok(distance(landing.puck,rows[0].puck)<.05);
        }
        if(miss){
          assert.equal(state.state.ice.kind,'shot');
          assert.equal(state.state.ice.puck.x,146);
          assert.ok(!rows.some(r=>r.phase==='block'));
          console.log(browser.browserType().name(),seed,short,'miss',clearance,head);
          continue;
        }
        const k=rows.findIndex(r=>r.phase==='shot'),j=rows.findIndex(r=>r.phase==='block');
        assert.ok(k>0&&j>k,'missing flight');
        const first=rows[k],hit=rows[j];
        assert.equal(state.state.ice.kind,'rebound');assert.equal(state.state.ice.puck.owner,null);
        assert.ok(first.overlap,'release outside blade');
        if(solo){
          assert.ok(rows.slice(0,k+1).every(r=>r.overlap&&distance(r.puck,[153.645,143.56])<.05),'lost final grip');
        }else assert.ok(distance(first.puck,first.release)<.05,'missed wrist');
        for(let l=k+1;l<=j;l++)assert.ok(rows[l].puck[0]<rows[l-1].puck[0],'flight reversed');
        const gap=distance(hit.puck,hit.tip);assert.ok(gap<.05,'block gap '+gap);
        const [x,y]=first.puck,[u,v]=hit.puck;
        assert.ok(Math.abs(y+(v-y)*(70-x)/(u-x)-140)<48,'outside goal');
        const min=Math.min(...rows.map(r=>distance(r.feet[marker],r.feet[sender])));
        assert.ok(min>=54,'crossing '+min);
        console.log(browser.browserType().name(),seed,short,lost,x,y,u,v,gap,min);
      }
      if(i===n+1){assert.equal(state.state.ice.kind,'pickup');assert.equal(state.state.ice.possession,lost?'away':'home')}
    }
    assert.deepEqual(errors,[]);
  }finally{await page.close()}
}
(async()=>{for(const engine of [chromium,webkit]){
  const browser=await engine.launch();
  try{
    for(const [seed,n] of [[114,9],[2773,10],[687,17]])for(const short of [false,true]){
      for(const lost of [false,true])await play(browser,seed,short,lost,n);
      await play(browser,seed,short,true,n,true);
    }
    for(const short of [false,true])for(const seed of [299,205,631,252,114])for(const lost of [false,true])await play(browser,seed,short,lost)}
  finally{await browser.close()}
}})();
