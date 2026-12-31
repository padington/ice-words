// node tests/browser/hok-handling-live.cjs [index.html or site URL]
'use strict';
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {chromium,webkit}=require('playwright');
const {answer,miss}=require('../helpers/hok-input.cjs');
const site=new URL(process.argv[2]||pathToFileURL(require.resolve('../../index.html')));
site.search='?play&debug&hok';

// Sample the painted blade, hands and hips relative to the moving skater.
function observe(){
  const g=[...$('figures').children].find(g=>g.querySelector('.iw-number').textContent==='9');
  const rows=[];
  let frame;
  function sample(){
    const inv=g.getScreenCTM().inverse();
    const local=name=>inv.multiply(g.querySelector('.iw-'+name).getScreenCTM());
    const blade=new DOMPoint(36,3).matrixTransform(local('blade'));
    const p=inv.multiply($('dribble').getScreenCTM());
    const hand=new DOMPoint(16,-9).matrixTransform(local('grip'));
    rows.push({x:p.e,y:p.f,gap:Math.hypot(p.e-blade.x,p.f-blade.y),hip:local('body').e,
      wrist:hand.y,foot:local('foot').b,lead:local('lead').b,phase:PuckEngine.snapshot().phase});
    frame=requestAnimationFrame(sample);
  }
  sample();window.stopHandling=()=>{cancelAnimationFrame(frame);return rows};
}
async function run(browser,seed,reduced=false){
  const pass=seed===72;
  const page=await browser.newPage({hasTouch:true,viewport:pass?{width:768,height:1024}:{width:1024,height:768},
    reducedMotion:reduced?'reduce':'no-preference'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const wait=ms=>page.clock.runFor(ms);
  const read=()=>page.evaluate(()=>JSON.parse(localStorage['iceWords.hok.pilot.v1']));
  const press=async(key,ms)=>{await page.keyboard.press(key);await wait(ms)};
  const trace=()=>page.evaluate(()=>stopHandling());
  try{
    const time=Date.UTC(2026,0,1);await page.clock.install({time});await page.clock.pauseAt(time+60000);
    await page.goto(site.href);await page.waitForSelector('#hokBoard[open]');
    await page.selectOption('#hokTheme',{label:'Экипировка'});
    await page.evaluate(seed=>{
      const old=crypto.getRandomValues;
      try{crypto.getRandomValues=a=>{a[0]=seed;return a};$('hokGo').click()}finally{crypto.getRandomValues=old}
    },seed);
    await page.waitForSelector('#figures .iw-skater');await wait(64);
    const move=pass?5:2;
    for(let i=1;i<move;i++){await answer(page);await wait(1600)}
    const before=await read();assert.equal(before.state.ice.puck.owner,9);
    assert.equal(before.cards[move-1][1],pass?'helmet':'puck');
    await page.evaluate(observe);
    if(pass){
      for(const key of 'helme')await press(key,64);
    }else{
      await press('p',224);await miss(page,{ms:128});
      assert.equal((await read()).draft.typed,'p');
      await press('u',176);await press('c',176);
    }
    const rows=await trace(),first=rows[0];
    const range=k=>Math.max(...rows.map(r=>r[k]))-Math.min(...rows.map(r=>r[k]));
    const jump=Math.max(...rows.slice(1).map((r,i)=>Math.hypot(r.x-rows[i].x,r.y-rows[i].y)));
    assert.ok(rows.every(r=>r.gap<.01&&Math.abs(r.foot)+Math.abs(r.lead)<.001));
    assert.ok(jump<6,'local puck jump '+jump);
    assert.deepEqual((await read()).state,before.state);
    console.log(browser.browserType().name(),browser.version(),seed,move,{reduced,jump,hips:range('hip'),hands:range('wrist'),lane:range('y')});
    if(reduced)assert.ok(range('hip')+range('wrist')+range('y')<.01);
    else if(pass)assert.ok(range('hip')>2&&range('wrist')>2&&range('y')<7);
    else{
      assert.ok(range('hip')>7&&range('wrist')>6);
      assert.ok(rows.some(r=>r.x<first.x-5&&r.y<first.y-8),'not shielding from No. 8');
      assert.ok(rows.slice(12,21).every(r=>Math.abs(r.wrist-rows[12].wrist)<.01),'miss replayed touch');
    }
    if(pass){
      await page.evaluate(observe);await press('t',400);
      const play=await trace(),release=play.findIndex(r=>r.phase==='pass');
      assert.ok(release>8&&play.slice(0,release+1).every(r=>r.gap<.01));
      assert.ok(play.at(-1).gap>30,'rubber still attached');
    }else{
      await press('Backspace',64);await page.tap('#cupExit');await wait(256);
      assert.equal((await read()).draft.typed,'pu');await page.tap('#hokGo');await wait(224);
      await page.evaluate(observe);await wait(160);
      // Restored «pu» settles at the same weight as before the third key.
      const settled=rows.at(-12);
      assert.ok((await trace()).every(r=>Math.abs(r.hip-settled.hip)+r.gap<.01));
      await press('c',48);await press('k',960);
      assert.ok((await read()).answers[1].wrong);
    }
    assert.equal((await read()).state.done,move);assert.deepEqual(errors,[]);
  }finally{await page.close()}
}
(async()=>{
  for(const engine of [chromium,webkit]){
    const browser=await engine.launch();
    try{await run(browser,1);await run(browser,72);await run(browser,1,true)}finally{await browser.close()}
  }
})();
