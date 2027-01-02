// Free defence: actual keyboard, partial recovery, transitions and cancellation.
const {webkit,chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const url=process.argv[2]||pathToFileURL(require.resolve('../../index.html')).href+'?play';
// Same routes, but coach input advances the approach and a conceded shot
// must not display a success shield. Seek in both directions to catch residue.
async function coachScenes(p){
  const keys=await p.evaluate(()=>{
    resetArena(6,false);
    const show=window.showDefenseDemo,keys=[];
    let view,contact;
    window.showDefenseDemo=(s,l)=>{contact=l.win.contact;return view=show(s,l)};
    try{
      for(let seed=0;seed<13;seed++){
        $('figures').replaceChildren();
        const play=Defense.open(seed,0,()=>{});
        keys.push($('ice').dataset.defense);
        if(play.approach||!view.tempo||view.players.length!==6)throw Error('coach '+seed);
        play.progress(.5,true);
        const snapshot=()=>$('figures').innerHTML+$('disk').style.transform;
        const partial=snapshot();
        view.render(contact+.1);
        if(!document.querySelector('.defense-win')||!document.querySelector('.defense-spray'))throw Error('hit '+seed);
        play.progress(.5,true);
        if(snapshot()!==partial)throw Error('seek '+seed);
        play.result(true);
        if(document.querySelector('.defense-win')||$('status').textContent!=='Гол соперника')throw Error('goal '+seed);
        play.cancel();
        if(document.querySelector('.defense-win,.defense-spray'))throw Error('cleanup '+seed);
      }
    }finally{window.showDefenseDemo=show}
    return keys;
  });
  assert.equal(new Set(keys).size,13);
}
async function labs(browser){
  await Promise.all(['save','fifth','skating'].map(async scene=>{
    const p=await browser.newPage({viewport:{width:1024,height:768},reducedMotion:'no-preference'});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    try{
      if(scene==='skating'){
        await p.goto(new URL('skating.html',url).href);
        await p.waitForSelector('#new .actor .iw-core');
      }else{
        await p.goto(new URL(`animations.html?scene=${scene}&speed=1&tempo=max`,url).href);
        await p.waitForFunction(label=>document.getElementById('banner').textContent===label,
          scene==='save'?'СЕЙВ!':'5 ИЗ 5!',{timeout:8000});
      }
      assert.deepEqual(errors,[],`${scene}: ${errors.join('; ')}`);
    }finally{await p.close()}
  }));
}
async function check(b,width,height){
  const p=await b.newPage({viewport:{width,height},hasTouch:true});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(5500);
  const select=name=>p.locator('#modes button').getByText(name,{exact:true}).tap();
  const snapshot=()=>p.evaluate(()=>[current,typed,$('ice').dataset.defense,$('disk').style.transform,starBalance()]);
  await p.addInitScript(require('./preparation.cjs').mockVoice,true);
  await p.goto(url);await p.selectOption('#topic','2');await select('Защита');
  assert.equal(await p.locator('#figures .iw-mitt').count(),2);
  assert.deepEqual(await p.evaluate(()=>[busy,$('challenge').hidden,scoring.snapshot().round]),[true,true,null]);
  const opening=await snapshot();
  await p.keyboard.type('abc');await p.waitForTimeout(450);
  assert.equal((await snapshot())[1],'');assert.notEqual((await snapshot())[3],opening[3]);
  await p.waitForFunction(()=>!busy&&!$('challenge').hidden);
  assert.ok(await p.evaluate(()=>$('status').textContent===defense.title&&!!scoring.snapshot().round));
  const initial=await snapshot();
  await p.waitForTimeout(350);assert.deepEqual(await snapshot(),initial);
  const answer=await p.evaluate(()=>queue[0][1]);
  await p.keyboard.type(answer[0]);await p.waitForTimeout(250);
  const partial=await snapshot();assert.equal(partial[3],initial[3]);
  await p.reload();assert.deepEqual(await snapshot(),partial);
  await p.keyboard.type(answer.slice(1));await p.waitForFunction(()=>busy);
  await p.waitForSelector('.defense-win');
  assert.ok(await p.evaluate(()=>document.querySelector('.defense-win text').textContent===defense.label));
  await p.waitForSelector('.defense-win',{state:'detached'});
  await p.waitForTimeout(1100);
  assert.notEqual((await snapshot())[3],partial[3]);
  assert.deepEqual(await p.evaluate(()=>[busy,current,$('banner').textContent]),[true,0,'']);
  await select('Вратарь');
  assert.equal(await p.locator('.iw-threads').count(),2);
  assert.equal(await p.evaluate(()=>$('disk').parentNode.hasAttribute('mask')),false);
  await p.waitForTimeout(2350);
  assert.deepEqual(await p.evaluate(()=>[mode,current,!!defense,document.querySelectorAll('.iw-net').length]),[5,0,false,2]);
  await select('Защита');assert.equal((await snapshot())[0],1);
  const shot=await snapshot();let episode=shot[2];
  assert.equal(shot[2],initial[2]);
  assert.equal(await p.evaluate(()=>queue.length),10);
  await p.reload();assert.deepEqual(await snapshot(),shot);
  for(let i=1;i<10;i++){
    await p.waitForFunction(i=>current===i&&!busy,i);
    assert.equal(await p.evaluate(()=>defense.title==='Брось по воротам'),i%2===1);
    if(i%2)assert.equal((await snapshot())[2],episode);
    else episode=(await snapshot())[2];
    if(await p.locator('#question .listen:enabled').count())await p.locator('#question .listen:enabled').tap();
    if(i===1){await p.tap('#help');await p.tap('#help')}
    await p.evaluate(()=>{
      const answer=queue[current][1];
      if(!Activities.interactive()){for(const c of answer)type(c);return}
      const words=queue[current][3].kind===4?answer.split(' '):[answer];
      for(const word of words)[...$('activities').querySelectorAll('button:enabled')].find(b=>b.textContent.trim().toLowerCase()===word.toLowerCase()).click();
    });
    if(i===1){
      await p.waitForFunction(()=>$('status').textContent==='Гол!');
      assert.notEqual((await snapshot())[3],shot[3]);
      await p.emulateMedia({reducedMotion:'reduce'});
    }
  }
  await p.waitForSelector('#summary[open]');
  const earned=await p.evaluate(()=>[starBalance(),playedGames()]);
  assert.ok(earned[0]>0);assert.equal(earned[1],1);
  await p.reload();assert.deepEqual(await p.evaluate(()=>[starBalance(),playedGames()]),earned);
  await select('Атака');assert.equal(await p.locator('.iw-net').count(),2);
  if(width===1024){await p.emulateMedia({reducedMotion:'no-preference'});await coachScenes(p)}
  assert.deepEqual(errors,[]);console.log(b.browserType().name(),width,height,'defence OK');await p.close();
}
(async()=>{for(const engine of [webkit,chromium]){
  const b=await engine.launch();try{await labs(b);await Promise.all([check(b,768,1024),check(b,1024,768)])}finally{await b.close()}
}})();
