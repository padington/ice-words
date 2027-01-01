// node tests/browser/league.cjs [URL]
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const url=process.argv[2]||require('node:url').pathToFileURL(require.resolve('../../index.html')).href;
async function run(engine,width,height) {
  const browser=await engine.launch();
  try {
    const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});
    p.setDefaultTimeout(6500);
    const errors=[];
    p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});
    await p.addInitScript(()=>{
      const old=setTimeout;
      window.setTimeout=(f,t,...args)=>old(f,t/30,...args);
    });
    const state=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('iceWords.league.v1')));
    const club=()=>p.evaluate(()=>localStorage.getItem('iceWords.club.v1'));
    const action=a=>p.tap(`#league [data-action="${a}"]`);
    const ready=i=>p.waitForFunction(i=>cup&&current===i&&!busy,i);
    const enter=async()=>{
      await p.tap('#coachLeague');
      assert.equal(await p.locator('#league .fixture').count(),4);
      assert.ok(await p.locator('#league').evaluate(d=>d.scrollWidth<=d.clientWidth));
    };
    await p.goto(url);
    await p.tap('#plaza [data-id="0"]');
    await enter();
    const initial=await club();
    assert.equal(await state(),null);
    for (let r=0;r<4;r++) {
      for(let period=0;period<3;period++) {
        await action('play');
        await ready(0);
        const rival=['Полярные волки','Красные лисы','Северные тигры','Полярные волки'][r];
        assert.ok((await p.innerText('#cupBar')).includes(rival));
        assert.equal(await p.innerText('#count'),`Период ${period+1} из 3`);
        for(let i=0;i<5;i++) {
          await ready(i);
          const word=await p.evaluate(()=>queue[current][1]);
          assert.doesNotMatch(await p.innerText('#title')+' '+await p.innerText('#explain'),/товарищеский|волков/i);
          if(!r&&i===3) await p.tap('#help');
          if(!r&&!period&&i===1&&word.length>1) {
            await p.keyboard.type(word[0]);
            const saved=await state();
            await p.tap('#cupExit');
            await action('back');
            await p.reload();
            await p.waitForSelector('#coach[open]');
            assert.equal(await p.isVisible('#league'),false);
            await enter();
            await action('play');
            await ready(i);
            assert.deepEqual(await state(),saved);
            assert.equal(await p.evaluate(()=>typed),word[0]);
            await p.keyboard.press('Backspace');
          }
          // Exercise the on-screen keyboard on iPad, including the first tap
          // after closing the intermission dialog. Keep hardware input on desktop.
          if(engine===webkit){
            for(const c of word)await p.tap('#key'+c.toUpperCase());
          }else await p.keyboard.type(word);
        }
        if(r===1&&period===2) {
          const completed=await state();
          assert.equal(completed.rounds.length,2);
          await p.reload();
          await enter();
          assert.deepEqual(await state(),completed);
        }
        await p.waitForSelector('#league[open]');
        if(period<2) assert.equal((await state()).m.past.length,period+1);
      }
      if (!r) {
        assert.equal((await state()).m.duel.level,3);
        for(let i=0;i<4;i++) {
          const w=await p.evaluate(i=>friendlyPool(topics)[JSON.parse(localStorage.getItem('iceWords.league.v1')).deck.ids[i]][1],i);
          await p.tap(`#league [data-word="${w}"]`);
          if(i===0) {await action('back');await p.reload();await enter()}
        }
        assert.equal((await state()).rounds[0][0].shots,true);
      }
      assert.equal((await state()).rounds.length,Math.min(r+1,3));
    }
    assert.equal((await state()).final.x,3);
    assert.equal(await club(),initial);
    const league=require('../../championship/league/league.js');
    let out={rounds:[]};
    for(let i=0;i<3;i++) out=league.finish(out,[0,3]);
    await p.evaluate(s=>localStorage.setItem('iceWords.league.v1',JSON.stringify(s)),out);
    await p.reload();
    await enter();
    assert.equal(await p.locator('#league [data-action="play"]').count(),0);
    await action('watch');
    assert.equal((await state()).final.a,1);
    await action('new');
    const end=await state();
    assert.deepEqual(end,{rounds:[]});
    await action('play');
    await ready(0);
    await p.evaluate(s=>localStorage.setItem('iceWords.league.v1',JSON.stringify(s)),out);
    await p.tap('#help');
    await p.waitForSelector('#league[open] [role="alert"]');
    assert.match(await p.innerText('#league'),/другой вкладке.*Обнови/);
    assert.deepEqual(await state(),out);
    await action('back');
    await p.tap('#coachFree');
    await p.tap('#cupEnter');
    await ready(0);
    assert.ok((await p.innerText('#cupBar')).includes('Полярные волки'));
    assert.deepEqual(await state(),out);
    assert.deepEqual(errors,[]);
    console.log(engine.name(),width,height,'OK');
  } finally { await browser.close() }
}
(async()=>{await run(chromium,1024,768);await run(webkit,768,1024)})().catch(e=>{console.error(e);process.exitCode=1});
