// node tests/browser/league.cjs [URL]
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const length=20;
const url=process.argv[2]||require('node:url').pathToFileURL(require.resolve('../../index.html')).href;
async function run(engine,width,height) {
  const browser=await engine.launch();
  try {
    const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});
    p.setDefaultTimeout(6500);
    const errors=[];
    p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});
    await p.addInitScript(()=>{
      const random=crypto.getRandomValues.bind(crypto);
      crypto.getRandomValues=a=>a instanceof Uint32Array&&a.length===1?a.fill(34):random(a);
      const old=setTimeout;
      window.setTimeout=(f,t,...args)=>old(f,t/30,...args);
    });
    const state=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('iceWords.league.v1')));
    const club=()=>p.evaluate(()=>['iceWords.club.v1','iceWords.hok.pilot.v1','iceWords.cup.friendly.v1','iceDecks1'].map(k=>localStorage.getItem(k)));
    const action=a=>p.tap(`#league [data-action="${a}"]`);
    const ready=i=>p.waitForFunction(i=>cup&&current===i&&!busy,i);
    const enter=async()=>{
      await p.evaluate(()=>{$('coach').close();window.LokoLeague.open(career.show)});
      assert.equal(await p.locator('#league .fixture').count(),4);
      assert.ok(await p.locator('#league').evaluate(d=>d.scrollWidth<=d.clientWidth));
    };
    await p.goto(url);
    await p.tap('#plaza [data-id="0"]');
    assert.ok(await p.evaluate(()=>!window.LokoLeague.unlocked()));
    // Returning player with a previously completed independent practice.
    await p.evaluate(()=>{club.records['0:0']=1;persistClub(club)});
    await p.reload();await p.waitForSelector('#coach[open]');
    // Leave a real unfinished training card and a separate pilot journal.
    await p.tap('#coachGo');
    await p.waitForFunction(()=>!busy&&queue.length);
    await p.tap('#help');
    const training=()=>p.evaluate(()=>[queue,current,typed,[...misses]]);
    const before=await training();
    await p.tap('#coachBack');
    await p.evaluate(()=>localStorage.setItem('iceWords.hok.pilot.v1','untouched'));
    await enter();
    const initial=await club();
    assert.equal(await state(),null);
    for (let r=0;r<4;r++) {
      for(let period=0;period<3;period++) {
        await action('play');
        await ready(0);
        const rival=['Полярные волки','Красные лисы','Северные тигры','Полярные волки'][r];
        assert.ok((await p.innerText('#cupBar')).includes(rival));
        assert.equal(await p.innerText('#count'),`Период ${period+1}/3`);
        assert.deepEqual(await p.evaluate(()=>[cup.continuous,$('figures').children.length,queue.length]),[true,12,length]);
        assert.equal((await state()).m.state.period,period+1);
        assert.equal(await p.evaluate(()=>Collection.items.kits.indexOf(rivalKit)),[1,4,2,1][r]);
        for(let i=0;i<length;i++) {
          await ready(i);
          const word=await p.evaluate(()=>queue[current][1]);
          assert.doesNotMatch(await p.innerText('#title')+' '+await p.innerText('#explain'),r===1||r===2?/товарищеский|волк/i:/товарищеский/i);
          if(r===3&&i<11) await p.tap('#help');
          if(!r&&!period&&i===1&&word.length>1) {
            await p.keyboard.type(word[0]);
            await p.tap('#cupExit');
            const saved=await state();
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
          if(engine===webkit&&!i){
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
        if(period<2) assert.equal((await state()).m.state.done,length);
      }
      if (r===3) {
        assert.equal((await state()).m.duel.level,3);
        for(let i=0;i<4;i++) {
          const w=await p.evaluate(i=>friendlyPool(topics)[JSON.parse(localStorage.getItem('iceWords.league.v1')).deck.ids[i]][1],i);
          await p.tap(`#league [data-word="${w}"]`);
          if(i===0) {await action('back');await p.reload();await enter()}
        }
        assert.equal((await state()).final.shots,true);
      }
      assert.equal((await state()).rounds.length,Math.min(r+1,3));
    }
    assert.equal((await state()).final.x,4);
    assert.deepEqual(await club(),initial);
    await action('back');
    await p.tap('#coachGo');
    await p.waitForFunction(()=>!busy&&queue.length);
    assert.deepEqual(await training(),before);
    await p.tap('#coachBack');
    // The short fixture keeps the original draw, history and active word across migration.
    const league=require('../../championship/league/league.js');
    const legacy=await p.evaluate(rounds=>{
      const pool=friendlyPool(topics),ids=pool.map((_,i)=>i).filter(i=>pool[i][1].length>1).slice(0,15).reverse();
      const m={past:[[0]],done:1,faults:[0,1],typed:pool[ids[6]][1][0],draft:{wrong:true,hint:false}};
      const saved={rounds,deck:{ids},m};
      localStorage.setItem('iceWords.league.v1',JSON.stringify(saved));
      return saved;
    },league.finish({rounds:[]},[2,0]).rounds);
    await p.reload();await enter();
    assert.match(await p.innerText('#league .coach'),/Период 2 · задание 2 из 5/);
    await p.evaluate(()=>{
      const set=Storage.prototype.setItem;
      Storage.prototype.setItem=function(k,v){
        if(k==='iceWords.league.v1'){
          Storage.prototype.setItem=set;
          throw new Error('quota');
        }
        return set.call(this,k,v);
      };
    });
    await action('play');
    assert.match(await p.innerText('#league'),/Не удалось сохранить/);
    assert.deepEqual(await state(),legacy);
    // Another tab advances the old snapshot before the retry. Never overwrite it.
    const newer={...legacy,m:{...legacy.m,typed:''}};
    await p.evaluate(s=>localStorage.setItem('iceWords.league.v1',JSON.stringify(s)),newer);
    await action('play');
    await p.waitForSelector('#league[open] [role="alert"]');
    assert.deepEqual(await state(),newer);
    await p.evaluate(s=>localStorage.setItem('iceWords.league.v1',JSON.stringify(s)),legacy);
    for(let attempt=0;attempt<2;attempt++){
      await p.reload();await enter();
      await action('play');await ready(1);
      assert.equal(await p.innerText('#cupScore'),'1:0');
      assert.equal(await p.innerText('#count'),'Период 2/3');
      assert.equal(await p.innerText('#number'),'2 / 5');
      assert.deepEqual(await p.evaluate(()=>[cup.continuous,$('figures').children.length,typed,[...misses],queue.map(c=>c[3].taskId)]),
        [true,12,legacy.m.typed,[0,1],legacy.deck.ids.slice(5,10)]);
      const {rounds,deck,m}=await state();
      assert.deepEqual(rounds,legacy.rounds);
      assert.deepEqual(deck,legacy.deck);
      assert.equal(m.fixture,1);
      assert.deepEqual(m.answers.map(a=>a.wrong),[1,0,0,0,0,1]);
      assert.equal(m.draft.wrong,1);
      if(!attempt)await p.tap('#cupExit');
    }
    for(let period=2;period<=3;period++){
      if(period===3){await action('play');await ready(0)}
      assert.deepEqual(await p.evaluate(()=>queue.map(c=>c[3].taskId)),legacy.deck.ids.slice((period-1)*5,period*5));
      for(let i=period===2?1:0;i<5;i++){
        await ready(i);
        await p.keyboard.type(await p.evaluate(()=>queue[current][1].slice(typed.length)));
      }
      await p.waitForSelector('#league[open]');
    }
    assert.equal((await state()).rounds.length,2);
    await action('play');await ready(0);
    assert.deepEqual(await p.evaluate(()=>[cup.continuous,queue.length]),[true,20]);
    await p.tap('#cupExit');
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
    await p.keyboard.press('Escape');
    await require('../helpers/friendly-entry.cjs')(p);
    await ready(0);
    assert.ok((await p.innerText('#cupBar')).includes('Полярные волки'));
    assert.deepEqual(await state(),out);
    assert.deepEqual(errors,[]);
    console.log(engine.name(),width,height,'OK');
  } finally { await browser.close() }
}
(async()=>{await Promise.all([run(chromium,1024,768),run(webkit,768,1024)])})().catch(e=>{console.error(e);process.exitCode=1});
