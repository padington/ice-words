// node tests/browser/hok-exercises.cjs [index.html or site URL]
'use strict';
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {chromium,webkit}=require('playwright');
const site=new URL(process.argv[2]||require.resolve('../../index.html'),pathToFileURL(process.cwd()+'/'));
site.search='?play&debug&hok';site.hash='';
const key='iceWords.hok.pilot.v1';
const kind=card=>card[3]?.kind??0;

// Build a disposable legacy game using the v1 shape, independently of either deal function.
// Its second prompt and prior faults must not be replaced by a new draw on reload.
function legacyGame(){
  const cards=Array.from({length:60},(_,i)=>i===1?['Дверь','door']:i%2?['Кот','cat']:['Рука','arm']);
  const ice={kind:'draw',players:{1:[94,140],4:[366,225],5:[434,225],8:[434,140],9:[366,140],31:[706,140]},
    puck:{owner:9,anchor:'blade'},zone:'middle',possession:'home',direction:1};
  return {version:1,seed:2,cards,answers:[{wrong:0,hint:false}],losses:0,
    draft:{typed:'d',high:1,wrong:1,hint:true,left:4180},
    state:{period:1,done:1,score:{home:0,away:0},ice,seed:1017233273,build:0,route:null,plan:null,back:null,recent:[],immune:false}};
}

function checkDeal(game){
  assert.equal(game.cards.length,60);
  const kinds=game.cards.map(kind);
  for(let offset=0;offset<60;offset+=20){
    const period=kinds.slice(offset,offset+20);
    assert.deepEqual([...new Set(period)].sort(),[0,1,4],`period ${offset/20+1}: expected typing, choice and phrase; got ${period.join(' ')}`);
  }
  for(let i=2;i<kinds.length;i++)assert.ok(kinds[i]!==kinds[i-1]||kinds[i]!==kinds[i-2],`three consecutive kind ${kinds[i]} at card ${i+1}`);
  assert.equal(game.version,2);
}

async function checkCard(p,card,i){
  const [prompt,answer,,meta]=card;
  const ui=await p.evaluate(()=>{
    const by=id=>document.getElementById(id);
    const controls=document.querySelectorAll('#action,#question,#number,#cupExit,#help,#keys:not([hidden]) button,#activities button');
    const missed=[...controls].filter(el=>{
      const r=el.getBoundingClientRect();
      return !r.width||!r.height||r.left<0||r.top<0||r.right>innerWidth||r.bottom>innerHeight||
        !el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
    }).map(el=>el.id||el.textContent);
    return {missed,overflow:document.body.scrollWidth>innerWidth,action:by('action').textContent,
      number:by('number').textContent,question:by('question').textContent,keyboard:!by('keys').hidden,
      options:[...by('activities').children].map(b=>b.textContent)};
  });
  assert.deepEqual(ui.missed,[],`card ${i+1}: controls out of view or covered`);
  assert.equal(ui.overflow,false);assert.equal(ui.number,`${i+1} / 20`);
  assert.equal(ui.question,prompt);
  assert.match(ui.action,({0:/^Напечатай слово/,1:/^Выбери слово/,4:/^Собери/})[kind(card)]);
  assert.equal(ui.keyboard,!meta);assert.deepEqual(ui.options,meta?.options||[]);
  if(!meta)return;
  assert.ok(meta.options.length>=2&&meta.options.every(s=>typeof s==='string'&&s));
  if(meta.kind===4)assert.deepEqual([...meta.options].sort(),answer.split(' ').sort());
  else assert.equal(meta.options.filter(s=>s===answer).length,1);
}

async function check(engine,width,height){
  const browser=await engine.launch();
  try{
    const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});
    p.setDefaultTimeout(7000);
    const errors=[];p.on('pageerror',e=>errors.push(e.message));
    const read=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
    const club=()=>p.evaluate(()=>['iceWords.club.v1','iceWords.league.v1','iceWords.cup.friendly.v1','iceDecks1'].map(k=>localStorage.getItem(k)));
    const now=new Date('2025-01-01T00:00:00Z');
    await p.clock.install({time:now});await p.clock.pauseAt(new Date(+now+60000));
    async function settle(done){
      for(let n=0;n<8;n++){
        await p.clock.runFor(200);
        assert.deepEqual(errors,[]);
        if(await p.evaluate(i=>i===20?document.getElementById('hokBoard').open:!busy&&current===i,done))return;
      }
      assert.fail(`play did not settle after ${done} answers`);
    }

    // Start with a non-empty free practice save. Only the pilot fixture is replaced.
    await p.goto(new URL('?play',site).href);
    const previous=await club();assert.ok(previous[0]&&previous[3],'real practice and deck saves');
    const legacy=legacyGame();
    await p.evaluate(([k,v])=>localStorage.setItem(k,JSON.stringify(v)),[key,legacy]);
    await p.goto(site.href);await p.waitForSelector('#answer .flap.filled');
    assert.deepEqual(await read(),legacy);
    assert.equal(await p.innerText('#question'),'Дверь');
    assert.equal(await p.locator('#answer .filled').count(),1);
    await p.keyboard.type('oor');await settle(2);
    const resumed=await read();assert.equal(resumed.version,1);
    assert.deepEqual(resumed.cards,legacy.cards);
    assert.deepEqual(resumed.answers,[...legacy.answers,{wrong:1,hint:true}]);
    assert.equal(resumed.state.done,2);assert.deepEqual(await club(),previous);
    await p.tap('#cupExit');await p.waitForSelector('#hokBoard[open]');
    await p.evaluate(k=>localStorage.removeItem(k),key);
    await p.reload();await p.waitForSelector('#hokBoard[open]');
    // The free practice mix is not a match theme. Verify the one-theme default.
    assert.equal(await p.locator('#hokTheme option:checked').textContent(),'Экипировка');
    // Pin just the draw. No direct calls to the deck, validator, arena or hockey flow.
    await p.evaluate(()=>{
      const random=crypto.getRandomValues;
      crypto.getRandomValues=a=>{a[0]=2;return a};
      try{document.getElementById('hokGo').click()}finally{crypto.getRandomValues=random}
    });
    await p.waitForSelector('#figures .iw-mitt');
    const initial=await read();assert.equal(initial.seed,2);
    checkDeal(initial);assert.equal(initial.theme,'Экипировка');

    // Seed 2 gives Loko an opening run with the puck. Keep the early answers clean.
    const period=initial.cards.slice(0,20),formats=period.map(kind);
    const wrongAt=formats.lastIndexOf(1),lossAt=formats.indexOf(4);
    const hintAt=formats.lastIndexOf(4)>lossAt?formats.lastIndexOf(4):formats.lastIndexOf(0);
    const buttons=p.locator('#activities button');
    async function losePuck(before,prefix){
      const i=before.state.done;
      assert.equal(before.state.ice.possession,'home');assert.equal(before.losses,0);
      const partial=await read();
      assert.equal(partial.draft.typed,prefix);assert.equal(partial.draft.high,prefix.length);
      assert.ok(await p.isVisible('#pressure'));
      await p.clock.runFor(2000);
      await p.tap('#cupExit');await p.waitForSelector('#hokBoard[open]');
      const paused=await read();
      assert.ok(Math.abs(paused.draft.left-3000)<30,'new tile must reset the five-second clock');
      await p.clock.fastForward(6000);assert.deepEqual(await read(),paused);
      await p.tap('#hokGo');assert.deepEqual(await read(),paused);
      await p.clock.runFor(2900);assert.deepEqual(await read(),paused);
      await p.clock.runFor(200);await settle(i);
      const lost=await read();
      assert.equal(lost.losses,1);assert.equal(lost.state.ice.possession,'away');
      assert.equal(lost.state.done,i);assert.deepEqual(lost.state.score,before.state.score);
      assert.deepEqual(lost.answers,before.answers);assert.deepEqual(lost.draft,partial.draft);
      assert.equal(await p.isVisible('#pressure'),false);
      await p.tap('#cupExit');await p.waitForSelector('#hokBoard[open]');
      await p.reload();await p.waitForSelector('#activities .tile:disabled');
      assert.deepEqual(await read(),lost);
      await checkCard(p,period[i],i);
      assert.equal(await p.locator('#activities button:disabled').count(),1);
      assert.equal((await p.innerText('#answer')).toLowerCase(),prefix.toLowerCase()+'…');
      return lost;
    }

    for(const [i,card] of period.entries()){
      const [,answer,,meta]=card;
      const before=await read();
      assert.equal(before.state.done,i);assert.equal(before.answers.length,i);
      await checkCard(p,card,i);
      if(i===wrongAt||i===hintAt){
        if(i===wrongAt)await buttons.nth(meta.options.findIndex(v=>v!==answer)).tap();
        else {await p.tap('#help');await p.tap('#help')}
        const {state,answers,draft}=await read();
        assert.deepEqual(state,before.state);assert.deepEqual(answers,before.answers);
        assert.equal(draft.typed,'');assert.equal(draft.wrong,Number(i===wrongAt));
        assert.equal(draft.hint,i===hintAt);assert.ok(await p.innerText('#feedback'));
      }
      if(!meta)await p.keyboard.type(answer);
      else if(meta.kind===1){
        const n=meta.options.indexOf(answer),button=buttons.nth(n);
        const box=await button.boundingBox();
        await button.tap();
        const committed=await read();
        assert.ok(await p.evaluate(()=>busy),'repeat input must land during the play');
        await p.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);
        await p.keyboard.press(String(n+1));
        assert.deepEqual(await read(),committed,'double choice while busy');
      }else{
        const words=answer.split(' ');
        let checkpoint=before;
        if(i===lossAt)await p.clock.runFor(1400);
        for(const [j,word] of words.entries()){
          await p.locator('#activities').getByRole('button',{name:word,exact:true,disabled:false}).first().tap();
          if(j===words.length-1)break;
          const partial=await read(),prefix=words.slice(0,j+1).join(' ')+' ';
          assert.deepEqual(partial.answers,before.answers);assert.equal(partial.draft.typed,prefix);
          assert.equal(partial.losses,checkpoint.losses);assert.deepEqual(partial.state,checkpoint.state);
          if(i===lossAt&&j===0)checkpoint=await losePuck(before,prefix);
        }
      }
      const after=await read();
      assert.equal(after.state.done,i+1);assert.equal(after.answers.length,i+1);
      assert.equal(after.answers[i].wrong,Number(i===wrongAt));assert.equal(after.answers[i].hint,i===hintAt);
      assert.equal(after.draft.typed,'');
      if(i===lossAt){
        assert.equal(after.state.ice.possession,'home');assert.equal(after.state.immune,true);
        assert.deepEqual(after.state.score,before.state.score);
      }
      await settle(i+1);assert.deepEqual(await read(),after,'one answer, one step');
    }
    const end=await read();
    assert.equal(end.losses,1,'a timed loss during phrase assembly must be exercised');
    assert.equal(end.state.period,1);assert.deepEqual(end.cards,initial.cards);
    assert.match(await p.innerText('#hokTitle'),/Перерыв/);
    assert.match(await p.innerText('#hokInfo'),/18 из 20/);
    await p.reload();await p.waitForSelector('#hokBoard[open]');
    assert.deepEqual(await read(),end);assert.deepEqual(await club(),previous);
    assert.deepEqual(errors,[]);console.log(engine.name(),width,'5×5 typing, choice, phrase, recovery and v1 OK');
  }finally{await browser.close()}
}
(async()=>{
  for(const [engine,w,h] of [[chromium,390,844],[webkit,1024,768]]){
    try{await check(engine,w,h)}catch(e){console.error(engine.name(),w,e);process.exitCode=1}
  }
})();
