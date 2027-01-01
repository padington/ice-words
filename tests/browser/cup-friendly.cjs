// node tests/browser/cup-friendly.cjs [URL]
// Play from the public square on a fresh profile, then upgrade a CUP-01 save.
const {chromium,webkit}=require('playwright');
const {mockVoice,playTrack}=require('./preparation.cjs');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const url=process.argv[2]||pathToFileURL(require.resolve('../../index.html')).href;
const key='iceWords.cup.friendly.v1';
// Faults per period, plus the expected verdict on the old completed fixture.
const scenarios=[
  [1024,768,'Победа!',[[],[],[]]],
  [768,1024,'Ничья',[[3],[],[0,1,4]]],
  [375,667,'Поражение',[[0,1,3,4],[0,3,4],[0]]]
];
async function check(browser,width,height,verdict,rounds){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(10000);
  const club=()=>page.evaluate(()=>localStorage.getItem('iceWords.club.v1'));
  const match=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
  async function restored(saved){
    const actual=await match();
    // Pagehide checkpoints the elapsed part of the five-second clock.
    assert.ok(actual.game.draft.left<=saved.game.draft.left);
    actual.game.draft.left=saved.game.draft.left;
    assert.deepEqual(actual,saved);
  }
  const score=()=>page.innerText('#cupScore');
  const ready=i=>page.waitForFunction(i=>cup&&current===i&&!busy,i);
  const cards=()=>page.evaluate(()=>JSON.parse(JSON.stringify(queue)));
  await page.addInitScript(mockVoice,'manual');
  await page.goto(url);
  assert.equal(await match(),null);
  await page.tap('#plaza [data-id="0"]');
  await page.waitForSelector('#coach[open]');
  await page.keyboard.press('Escape');
  await page.waitForFunction(()=>queue.length>0);
  const original=await club(),practice=await cards();
  await require('../helpers/friendly-entry.cjs')(page);
  const {themes,plan}=await match();
  assert.equal(plan.length,15);
  assert.equal(new Set(themes).size,3);
  let prior={home:0,away:0};
  for(const [period,faults] of rounds.entries()){
    const hand=plan.slice(period*5,period*5+5);
    assert.deepEqual(await cards(),hand);
    assert.equal(await score(),prior.home+':'+prior.away);
    const name=await page.evaluate(i=>topics[i].name,themes[period]);
    assert.equal(await page.innerText('#count'),`${name} · ${period+1}/3`);
    assert.equal(await page.isVisible('#cupReplay'),false);
    for(const [i,[,word,,meta]] of hand.entries()){
      await ready(i);
      assert.equal(await page.evaluate(()=>cup.continuous),true);
      assert.equal(await page.locator('#figures .iw-number').count(),12);
      assert.equal(await page.innerText('#number'),`${i+1} / 5`);
      const options=page.locator('#activities button');
      const tile=value=>options.nth(meta.options.indexOf(value));
      const parts=meta?.kind===4?word.split(' '):[word];
      if(meta?.spoken){
        assert.ok(await options.first().isDisabled());
        await playTrack(page,meta.spoken);
        assert.ok(await options.first().isDisabled());
        if(width===1024){
          await page.evaluate(()=>pending.onended());
        }else{
          await page.evaluate(()=>pending.onerror());
          assert.equal(await page.innerText('#question [lang="en-US"]'),meta.spoken);
          meta.asReading=true;
          if(period===0){
            await page.reload();await ready(i);
            assert.equal(await page.innerText('#question [lang="en-US"]'),meta.spoken);
          }
        }
      }
      if(faults.includes(i)){
        if(meta?.kind)await tile(meta.options.find(v=>v!==parts[0])).tap();
        else await page.keyboard.press(word[0]==='z'?'x':'z');
        await page.tap('#help');await page.tap('#help');
      }
      if((period===0&&i===0)||(period===1&&meta?.kind===4)){
        if(meta)await tile(parts.shift()).tap();
        else await page.keyboard.type(word[0]);
        const saved=await match();
        assert.equal(saved.game.draft.typed,meta?word.split(' ')[0]+' ':word[0]);
        assert.equal(saved.game.draft.wrong,Number(faults.includes(i)));
        assert.equal(saved.game.draft.hint,faults.includes(i));
        const position=await page.evaluate(()=>[current,step,typed]);
        await page.reload();await ready(i);
        await restored(saved);
        assert.deepEqual(await cards(),hand);
        assert.deepEqual(await page.evaluate(()=>[current,step,typed]),position);
        if(!meta){
          await page.keyboard.press('Backspace');
          assert.equal((await match()).game.draft.typed,'');
        }else assert.ok(await tile(word.split(' ')[0]).isDisabled());
      }
      if(meta?.contextGap){
        const [cue,line]=hand[i][0].split('\n');
        assert.equal(await page.innerText('#action'),'Впиши пропущенное слово');
        assert.equal(await page.innerText('.gapContext'),cue);
        assert.equal(await page.innerText('.gapSentence'),line);
        assert.equal(await page.locator('#answer .flap').count(),word.length);
        if(faults.includes(i)){
          assert.equal(await page.evaluate(()=>playedTracks.at(-1)),word.toLowerCase());
          await page.evaluate(()=>pending.onended());
          assert.equal(await page.innerText('#feedback'),require('../../training/exercises/word-hint.js').mask(word)+' · Ещё раз — звук');
        }
        await page.keyboard.type(word[0]);
        const partial=await match();
        assert.equal(partial.game.state.done,i);assert.equal(partial.game.draft.typed,word[0]);
        if(!period){
          await page.reload();await ready(i);
          await restored(partial);
          assert.equal(await page.locator('#answer .filled').count(),1);
          assert.equal(await page.innerText('.gapMark'),'___');
        }
        await page.keyboard.type(word.slice(1));
        assert.equal(await page.innerText('.gapSentence'),line.replace('___',word));
        assert.equal((await match()).game.state.done,i+1);
      }else if(meta?.kind){for(const part of parts)await tile(part).tap()}
      else await page.keyboard.type(word);
      // A refresh during a shot or the final save must see the completed answer.
      if((period===1&&i===2)||(period===2&&i===4)){
        const saved=await match();
        assert.equal(saved.game.state.done,i+1);assert.equal(saved.game.draft.typed,'');
        await page.reload();
        await restored(saved);
      }
    }
    const final=period===2;
    await page.waitForSelector(final?'#cupReplay:visible':'#cupContinue:visible');
    const saved=await match();
    assert.deepEqual(saved.themes,themes);assert.deepEqual(saved.plan,plan);
    assert.deepEqual(saved.prior,prior);
    assert.equal(saved.game.state.period,period+1);
    assert.equal(saved.game.answers.length,(period+1)*5);
    assert.deepEqual(saved.game.answers.slice(-5).flatMap((a,i)=>a.hint&&a.wrong?[i]:[]),faults);
    const {home,away}=saved.game.state.score;
    const total=home+':'+away,local=(home-prior.home)+':'+(away-prior.away);
    assert.equal(saved.game.state.done,5);assert.equal(await score(),total);
    assert.equal(await club(),original);
    await page.keyboard.type('x');
    await page.reload();
    await restored(saved);assert.equal(await score(),total);
    assert.equal(await page.isVisible('#cupReplay'),final);
    assert.equal(await page.isVisible('#cupContinue'),!final);
    assert.equal(await page.isVisible('#challenge'),false);
    if(final){
      assert.equal(await page.innerText('#action'),home>away?'Победа!':home===away?'Ничья':'Поражение');
      assert.match(await page.innerText('#explain'),/из 15.*без наград/);
      break;
    }
    assert.equal(await page.innerText('#status'),'Перерыв');
    assert.equal(await page.innerText('#action'),`Счёт периода — ${local}`);
    const next=page.locator('#cupContinue');
    assert.match(await next.innerText(),new RegExp(`${period+2}-й период`));
    const box=await next.boundingBox();
    assert.ok(box.height>=44&&box.x>=0&&box.x+box.width<=width&&box.y+box.height<=height);
    if(period===0)await next.press('Enter');
    else{
      await page.tap('#cupExit');assert.deepEqual(await cards(),practice);
      await require('../helpers/friendly-entry.cjs')(page);await restored(saved);
      await page.evaluate(()=>{const button=$('cupContinue');button.click();button.click()});
    }
    prior={home,away};
    assert.deepEqual((await match()).prior,prior);assert.equal((await match()).game.state.done,0);
  }
  await page.tap('#cupReplay');
  assert.equal(await score(),'0:0');assert.ok((await match()).themes.every(i=>!themes.includes(i)));
  await page.tap('#cupExit');await page.reload();
  assert.equal(await page.isVisible('#cupBar'),false);
  assert.deepEqual(await cards(),practice);

  // A 15-word save still resumes by index, including the partial word.
  const old={ids:Array.from({length:15},(_,i)=>i),past:[[3]],done:1,typed:'je',faults:[1],draft:{hint:true,wrong:false}};
  await page.evaluate(({key,old})=>localStorage.setItem(key,JSON.stringify(old)),{key,old});
  await require('../helpers/friendly-entry.cjs')(page);await ready(1);
  assert.deepEqual(await page.evaluate(()=>[queue[current][1],typed]),['jersey','je']);
  assert.equal(await score(),'1:1');
  assert.equal((await match()).game.draft.hint,true);
  await page.reload();await ready(1);
  assert.equal((await match()).game.draft.hint,true);
  // Chromium may deliver a physical key to the just-closed hall before focus settles.
  await page.dispatchEvent('#cupEnter','keydown',{key:'r',code:'KeyR',bubbles:true});
  assert.equal(await page.evaluate(()=>typed),'jer');
  await page.tap('#cupExit');

  // Finishing the old first period must not replay it or deal a new plan.
  const intermission={plan,themes,done:5,faults:[3]};
  await page.evaluate(({key,intermission})=>localStorage.setItem(key,JSON.stringify(intermission)),{key,intermission});
  await require('../helpers/friendly-entry.cjs')(page);
  assert.equal(await score(),'1:1');
  await page.reload();await page.tap('#cupContinue');await ready(0);
  assert.equal(await score(),'1:1');
  assert.deepEqual(await cards(),plan.slice(5,10));
  assert.equal((await match()).game.answers.length,5);
  await page.tap('#cupExit');

  // Completed old periods retain their old goals, including on the scoreboard.
  const completed={...old,done:5,past:rounds.slice(0,2),faults:rounds[2],typed:'',draft:null};
  await page.evaluate(({key,completed})=>localStorage.setItem(key,JSON.stringify(completed)),{key,completed});
  await require('../helpers/friendly-entry.cjs')(page);
  assert.equal(await page.innerText('#action'),verdict);
  await page.tap('#cupExit');
  // Old five-card games finish without an extra intermission.
  const faults=rounds[0];
  const legacy={ids:[0,1,2,3,4],done:3,faults:faults.filter(i=>i<3)};
  await page.evaluate(({key,legacy})=>localStorage.setItem(key,JSON.stringify(legacy)),{key,legacy});
  await require('../helpers/friendly-entry.cjs')(page);
  for(const i of [3,4]){
    await ready(i);
    if(faults.includes(i)){await page.tap('#help');await page.tap('#help')}
    await page.keyboard.type((await cards())[i][1]);
  }
  await page.waitForSelector('#cupReplay:visible');
  const expected=await score();
  await page.reload();await require('../helpers/friendly-entry.cjs')(page);
  assert.equal(await score(),expected);assert.deepEqual((await match()).game.answers.flatMap((a,i)=>a.hint||a.wrong?[i]:[]),faults);
  await page.tap('#cupReplay');assert.equal((await match()).plan.length,15);
  await page.tap('#cupExit');
  assert.deepEqual(await cards(),practice);assert.equal(await club(),original);
  assert.equal(await page.evaluate(()=>Object.keys(localStorage).some(k=>k.startsWith('iceWords.course.'))),false);
  assert.deepEqual(errors,[]);
  console.log(browser.browserType().name(),width,height,verdict,'legacy',expected,'reload, replay, exit OK');
  await page.close();
}
(async()=>{for(const engine of [chromium,webkit]){
  const browser=await engine.launch();
  try{await Promise.all(scenarios.map(args=>check(browser,...args)))}
  finally{await browser.close()}
}})();
