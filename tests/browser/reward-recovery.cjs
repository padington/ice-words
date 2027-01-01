// node tests/browser/reward-recovery.cjs [--shots <directory>]
const {webkit,chromium}=require('playwright');
const assert=require('node:assert/strict');
const url=require('node:url').pathToFileURL(require.resolve('../../index.html')).href+'?play';
const shots=process.argv.includes('--shots')&&process.argv[process.argv.indexOf('--shots')+1];
const key='iceWords.club.v1';
const read=p=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
const pick=(p,word)=>p.locator('#activities button').getByText(word,{exact:true}).tap();
async function quota(p,answer,final,photo){
  const before=await read(p);
  await p.evaluate(key=>{
    atGain.length=0;
    const write=Storage.prototype.setItem;
    Storage.prototype.setItem=function(k,v){
      if(k===key)throw new DOMException('simulated quota','QuotaExceededError');
      return write.call(this,k,v);
    };
  },key);
  await answer();
  assert.ok(await p.isVisible('#club.warn'));
  assert.match(await p.innerText('#club.warn'),/Не сохранено/);
  assert.match(await p.textContent('#saveStatus'),/Не удалось сохранить/);
  await p.clock.fastForward(5000);
  if(final){
    assert.match(await p.innerText('#summary[open] #report'),/Не удалось сохранить/);
    assert.equal(await p.innerText('#points'),'★ 110');
  }else assert.equal(await p.innerText('#number'),'5 / 5');
  assert.deepEqual(await p.evaluate(()=>[atGain.length,victories]),[0,0]);
  assert.deepEqual(await read(p),before);
  await photo(final?'unsaved-final':'unsaved');
  await p.reload();
  assert.deepEqual(await read(p),before);
}
// Real animation deadlines. Only the selected final SVG element rejects animate().
async function finalEffects(p,last,photo){
  await p.clock.resume();
  for(const target of ['puck','trophy','stars']){
    await p.evaluate(({key,last})=>localStorage.setItem(key,JSON.stringify(last)),{key,last});
    await p.reload();
    await p.evaluate(target=>{
      failAt=0;
      window.failedProps=[];
      const animate=Element.prototype.animate;
      Element.prototype.animate=function(...args){
        const selected=target==='puck'?this.matches('.iw-mitt use[href="#matchPuck"]'):
          this.parentNode===$('ice')&&(target==='trophy'?this.querySelector('.rw-wings'):
            this.matches('g[transform="translate(400 215)"]'));
        if(selected){
          failedProps.push(this);
          throw new Error('simulated '+target+' failure');
        }
        return animate.apply(this,args);
      };
    },target);
    await pick(p,'duck');
    await p.waitForFunction(()=>failedProps.length>0);
    const connected=()=>p.evaluate(()=>failedProps.map(el=>el.isConnected));
    const atImpact=await connected();
    const fallback=target==='puck'&&await p.evaluate(()=>({
      copies:document.querySelectorAll('.iw-mitt use[href="#matchPuck"]').length,
      disk:getComputedStyle($('disk')).opacity,
      stars:!!$('ice').querySelector('g[transform="translate(400 215)"]'),
      trophy:!!$('ice').querySelector('.rw-wings')
    }));
    await photo(target+'-impact');
    await p.waitForSelector('#summary[open]');
    assert.equal(await p.evaluate(()=>victories),1);
    assert.equal(await p.innerText('#points'),'★ 140');
    const atSummary=await connected();
    await p.tap('#repeat');
    await photo(target+'-restart');
    const afterRestart=await connected();
    console.log(target,{atImpact,atSummary,afterRestart,fallback});
    assert.deepEqual({atImpact,atSummary,afterRestart},{atImpact:[false],atSummary:[false],afterRestart:[false]});
    if(target==='puck')assert.deepEqual(fallback,{copies:0,disk:'1',stars:true,trophy:true});
    assert.equal(await p.innerText('#points'),'★ 140');
    await p.keyboard.type(await p.evaluate(()=>queue[0][1]));
    await p.waitForFunction(()=>current===1&&!busy);
    const next=await read(p);
    assert.deepEqual([next.stars,next.records,next.matches['5:6'].score.stats.answers],[140,{'5:6':1},1]);
  }
}
async function check(browser,reduce){
  const viewport=reduce?{width:1024,height:768}:{width:768,height:1024};
  const p=await browser.newPage({viewport,hasTouch:true,reducedMotion:reduce?'reduce':'no-preference'});
  const name=browser.browserType().name()+'-'+(reduce?'reduced':'normal');
  const photo=async id=>{if(shots)await p.screenshot({path:`${shots}/${name}-${id}.png`})};
  p.setDefaultTimeout(8000);
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  // Real cards and keyboard; hold the clock for a reproducible fast cat (29).
  const time=new Date('2025-01-01T00:00:00Z');
  await p.clock.install({time});await p.clock.pauseAt(new Date(+time+60000));
  await p.addInitScript(key=>{
    if(!localStorage.getItem(key)){
      localStorage.setItem(key,JSON.stringify({mode:5,topic:6,records:{},stars:0,best:{},matches:{}}));
      const ids=Array.from({length:14},(_,i)=>i);
      localStorage.setItem('iceDecks1',JSON.stringify({listening:{6:6},6:{length:14,remaining:ids,previous:ids}}));
    }
    window.atGain=[];window.failAt=1;window.victories=0;
    document.addEventListener('club:victory',()=>victories++);
    const animate=Element.prototype.animate;
    Element.prototype.animate=function(...args){
      if(this.matches('.rw-gain')){
        atGain.push(JSON.parse(localStorage.getItem(key)));
        if(atGain.length===failAt)throw new Error('simulated reward failure');
      }
      return animate.apply(this,args);
    };
  },key);
  await p.goto(url);
  await p.keyboard.type('ca');
  assert.equal((await read(p)).matches['5:6'].typed,'ca');
  await p.keyboard.press('t');
  const saved=await read(p),cat=saved.matches['5:6'];
  const observed={memory:await p.evaluate(()=>scoring.snapshot().stats.total),saved:cat.score.stats.total,
    typed:cat.typed,points:await p.innerText('#points'),remaining:await p.locator('.rw-gain').count()};
  console.log(name,observed,errors);await photo('cat');
  assert.deepEqual(observed,{memory:29,saved:29,typed:'',points:'★ 29',remaining:0});
  assert.deepEqual([cat.current,cat.step,cat.score.round,saved.practicedWords],[1,1,null,['cat']]);
  assert.equal(await p.textContent('#clubStars'),'29');
  assert.equal(await p.isVisible('#club.warn'),false);
  assert.deepEqual(await p.evaluate(()=>atGain),reduce?[]:[saved]);
  await p.reload();
  assert.equal(await p.innerText('#question'),'Собака');
  assert.equal(await p.innerText('#points'),'★ 29');
  assert.equal(await p.innerText('#count'),'Сейвы: 1/5');
  await photo('restored');

  // Fail after both trails started, then allow a healthy effect on the next card.
  await p.evaluate(()=>{failAt=3});await pick(p,'dog');
  assert.equal(await p.evaluate(()=>atGain.length),reduce?0:3);
  assert.equal(await p.locator('.rw-gain').count(),0);
  assert.equal(await p.innerText('#feedback'),'Лови!');
  await p.clock.fastForward(2300);
  assert.equal(await p.innerText('#number'),'3 / 5');
  assert.equal(await p.innerText('#points'),'★ 53');
  await p.evaluate(()=>{atGain.length=0;failAt=0});await pick(p,'fish');
  assert.equal(await p.evaluate(()=>atGain.length),reduce?0:3);
  assert.equal(await p.innerText('#points'),'★ 79');
  await p.reload();
  await p.keyboard.type('bir');
  if(!reduce){
    await quota(p,()=>p.keyboard.press('d'),false,photo);
    // The controller must progress even if the whole gain hook is broken.
    await p.evaluate(()=>{
      window.originalGain=Rewards.gain;window.failedGains=0;
      Rewards.gain=()=>{failedGains++;throw new Error('simulated gain failure')};
    });
  }
  await p.keyboard.type('dd'); // a second press during the shot must not pay again
  await p.clock.fastForward(2300);
  if(!reduce)assert.equal(await p.evaluate(()=>{Rewards.gain=originalGain;return failedGains}),1);
  assert.deepEqual(await p.evaluate(()=>[current,step,busy]),[4,4,false]);
  assert.equal(await p.innerText('#points'),'★ 110');
  if(!reduce)await quota(p,()=>pick(p,'duck'),true,photo);
  const last=await read(p);
  await pick(p,'duck');
  const end=await read(p);
  assert.deepEqual([end.matches,end.records,end.best,end.stars,end.topic],[{},{'5:6':1},{'5:6':140},140,7]);
  assert.deepEqual(await p.evaluate(()=>atGain),reduce?[]:[end]);
  assert.equal(await p.locator('.rw-gain').count(),0);
  assert.equal(await p.innerText('#points'),'★ 140');
  if(reduce){
    await p.clock.fastForward(5000);
    assert.equal(await p.innerText('#summary[open] #result'),'Пять сейвов!');
    assert.equal(await p.evaluate(()=>victories),1);
    await photo('final');
  }else{
    await p.clock.fastForward(800);
    assert.equal(await p.innerText('#count'),'Сейвы: 5/5');
    assert.equal(await p.isVisible('#summary'),false);
  }
  await p.reload(); // normal: during the celebration; reduced: after the summary
  assert.deepEqual((await read(p)).records,end.records);
  assert.equal(await p.innerText('#points'),'★ 140');

  const previous=await read(p);
  await p.tap('#preview');await p.clock.runFor(3800);
  assert.ok(await p.evaluate(()=>demo&&step>0));
  assert.deepEqual(await read(p),previous);
  await p.tap('#preview');await require('../helpers/friendly-entry.cjs')(p);
  await p.keyboard.type(await p.evaluate(()=>queue[0][1]));
  assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('iceWords.cup.friendly.v1')).game.state.done),1);
  assert.deepEqual(await read(p),previous);
  assert.deepEqual(await p.evaluate(()=>atGain),[]);

  // Recover a real turnover with the last letter: save now, launch once later.
  await p.evaluate(key=>{
    const attack={version:2,force:-1,seed:1,previous:0,last:-1,finisher:0};
    const match={queue:topics[6].items.slice(0,3),attack,current:0,step:0,typed:'',misses:[],score:{}};
    localStorage.setItem(key,JSON.stringify({mode:0,topic:6,records:{},stars:0,best:{},matches:{'0:6':match}}));
  },key);
  await p.reload();await p.keyboard.type('ca');await p.clock.runFor(5100);
  assert.equal(await p.innerText('#status'),'Перехват!');
  await p.keyboard.type('tt');
  const pass=await read(p);
  assert.equal(pass.matches['0:6'].current,1);
  assert.equal(await p.innerText('#points'),'★ 27');
  assert.deepEqual(await p.evaluate(()=>atGain),reduce?[]:[pass]);
  assert.equal(await p.innerText('#count'),'Шаг 1 из 3');
  await p.clock.runFor(4000);
  assert.equal(await p.innerText('#count'),'Шаг 2 из 3');
  assert.equal(await p.innerText('#question'),'Собака');
  assert.deepEqual(await p.evaluate(()=>[current,step,busy]),[1,1,false]);
  assert.equal((await read(p)).matches['0:6'].score.stats.answers,1);
  assert.equal(await p.innerText('#points'),'★ 27');
  if(!reduce)await finalEffects(p,last,photo);
  assert.deepEqual(errors,[]);
  console.log(name,reduce?'no gain animation':'gain hook failure, partial effect, quota failures',
    '— restore, next question, final, demo, friendly and delayed pass OK');
  await p.close();
}
(async()=>{
  for(const engine of [webkit,chromium]){
    const browser=await engine.launch();
    try{await check(browser,false);await check(browser,true)}finally{await browser.close()}
  }
})().catch(error=>{console.error(error);process.exitCode=1});
