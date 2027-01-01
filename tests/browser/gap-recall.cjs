// node tests/browser/gap-recall.cjs [--shots <directory>] · #44, #45
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {chromium,webkit}=require('playwright');
const url=pathToFileURL(require.resolve('../../index.html')).href;
const shots=process.argv.includes('--shots')&&process.argv[process.argv.indexOf('--shots')+1];
const match=p=>p.evaluate(()=>JSON.parse(localStorage['iceWords.club.v1']).matches['5:0']);
const options=p=>p.locator('#activities button').allTextContents();
const tapWord=(p,word)=>p.locator('#activities').getByText(word,{exact:true}).tap();

// Seed only the draw in a fresh context. Real five-save series, not a five-card shootout.
async function open(p){
  await p.goto(url);
  await p.evaluate(()=>{
    function deck(index,first){
      const {items}=topics[index];
      const front=first.map(id=>items.findIndex(c=>(c[3]?.id??c[1])===id));
      if(front.includes(-1))throw Error('Missing fixture: '+first);
      const order=front.concat(items.map((_,i)=>i).filter(i=>!front.includes(i)));
      return {length:items.length,remaining:order,previous:order};
    }
    localStorage['iceWords.club.v1']=JSON.stringify({mode:5,topic:0,stars:0,best:{},matches:{},records:{}});
    localStorage.iceDecks1=JSON.stringify({
      listening:{0:6}, // Pin the original all-gap hand for the five-card timing test.
      0:deck(0,['keys','dog','apples','class','self']),
      4:deck(4,['where is the puck']),5:deck(5,['where is my stick'])
    });
  });
  await p.goto(url+'?play');
}

async function prompt(p,context,focus,sentence,choice=false){
  const actual=await p.evaluate(()=>{
    const cue=document.querySelector('.gapContext'),line=document.querySelector('.gapSentence');
    const size=node=>parseFloat(getComputedStyle(node).fontSize);
    const active=$('answer').querySelector('.flap.current'),gap=line.querySelector('.gapMark');
    return {
      action:$('action').textContent,context:cue.textContent,lang:cue.lang,focus:cue.querySelector('strong')?.textContent??null,
      sentence:line.textContent.replace(/\u00a0/g,' '),separate:cue.getBoundingClientRect().bottom<=line.getBoundingClientRect().top,
      larger:size(cue)<size(line),oneLine:line.offsetHeight<=Math.ceil(parseFloat(getComputedStyle(line).lineHeight)),
      extra:$('question').querySelectorAll('input,textarea,[contenteditable],.activityPicture').length,
      gold:getComputedStyle(gap).color==='rgb(255, 218, 113)'&&(!active||getComputedStyle(active).borderTopColor===getComputedStyle(gap).color),
      keys:!!$('keys').offsetWidth,buttons:$('activities').children.length,active:$('answer').querySelectorAll('.flap.current').length
    };
  });
  assert.deepEqual(actual,{action:choice?'Выбери пропущенное слово':'Впиши пропущенное слово',
    context,focus,lang:focus?'ru':'en',sentence,separate:true,larger:true,oneLine:true,extra:0,gold:true,
    keys:!choice,buttons:choice?3:0,active:choice?0:1});
  if(choice)assert.equal(new Set(await options(p)).size,3);
  else assert.equal(await p.textContent('.flaps'),'');
  await boxes(p,'.gapContext,.gapSentence,.gapMark,#action,#help,'+(choice?'#activities button':'#keys,#answer'));
}

async function boxes(p,selector){
  const rects=await p.locator(selector).evaluateAll(nodes=>nodes.map(node=>{
    const {x,y,width,height,right,bottom}=node.getBoundingClientRect();
    if(!width||!height||x<0||y<0||right>innerWidth||bottom>innerHeight||getComputedStyle(node).visibility!=='visible')
      throw Error('Outside viewport: '+(node.id||node.className||node.textContent));
    return [x,y,width,height];
  }));
  assert.ok(rects.length,selector);
  return rects;
}

// Observe the DOM in the page, not the time it takes Playwright to take a picture.
async function solve(p,answer,enter,shot){
  await p.evaluate(()=>{
    const result=window.gapTime={frames:0,visible:true,ms:null};
    let start;
    const observer=new MutationObserver(()=>{
      const now=performance.now(),mark=$('question').querySelector('.gapMark.solved');
      if(mark&&start===undefined){
        start=now;result.word=mark.textContent;
        function sample(){
          if(result.ms!==null)return;
          const box=mark.getBoundingClientRect(),style=getComputedStyle(mark);
          result.visible&&=style.color==='rgb(153, 244, 189)'&&style.visibility==='visible'&&
            box.width>0&&box.height>0&&box.left>=0&&box.top>=0&&box.bottom<=innerHeight&&box.right<=innerWidth;
          result.frames++;requestAnimationFrame(sample);
        }
        requestAnimationFrame(sample);
      }else if(!mark&&start!==undefined){result.ms=now-start;observer.disconnect()}
    });
    observer.observe($('question'),{subtree:true,childList:true,attributes:true});
  });
  await enter();
  if(shot)await shot();
  await p.waitForFunction(()=>window.gapTime.ms!==null);
  const timing=await p.evaluate(()=>window.gapTime);
  assert.equal(timing.word,answer);
  assert.ok(timing.frames>0&&timing.visible&&timing.ms>=950,JSON.stringify(timing));
  return timing.ms.toFixed(1);
}

async function apples(p,resize,shot){
  const clue='Сколько яблок: одно или два?';
  await prompt(p,'Вот два яблока.','два яблока','___ are red.');
  assert.equal(await p.textContent('#feedback'),'');
  const keys=await boxes(p,'#keys button');
  async function checkT(feedback,helped,mistakes=1){
    assert.deepEqual(await boxes(p,'#keys button'),keys);
    await boxes(p,'.gapContext,.gapSentence,#answer,#feedback');
    assert.equal(await p.textContent('#feedback'),feedback);
    assert.equal(await p.textContent('.flaps'),'t');
    assert.equal(await p.textContent('.gapMark'),'___');
    assert.equal(await p.locator('.flap.filled + .flap.current').count(),1);
    const {typed,score}=await match(p);
    assert.deepEqual([typed,score.round.mistakes,score.round.helped],['t',mistakes,helped]);
  }
  await p.tap('#keyT');await checkT('Верно!',false,0);await shot('typed');
  await p.keyboard.press('z');await checkT(clue,false);await shot('error');
  await p.tap('#help');await checkT('th__ · Ещё раз — звук',true);await shot('hint');
  await p.reload();await resize();
  await checkT('Продолжаем с места остановки!',true);await shot('restore');
  await p.getByRole('button',{name:'⌫',exact:true}).tap();
  assert.equal(await p.textContent('.flaps'),'');
  await p.keyboard.press('t');
  const before=(await match(p)).score.stats;
  const ms=await solve(p,'They',()=>p.keyboard.type('hey'),()=>shot('they'));
  const after=(await match(p)).score.stats;
  assert.equal(after.hinted,before.hinted+1);
  assert.equal(after.total-before.total,Math.ceil((21+after.speed-before.speed)/2)); // 4 letters, no accuracy bonus
  return ms;
}

async function legacy(p,resize,shot){
  // A pre-context match had an answer in the clue and could contain whole phrases.
  await p.tap('#keyT');
  await p.evaluate(()=>{
    const club=JSON.parse(localStorage['iceWords.club.v1']),m=club.matches['5:0'];
    m.queue[m.current]=['Две шайбы','they','Шайб несколько. Для нескольких предметов используй they.'];
    m.queue[m.current+1]=['Мой шлем','my helmet'];
    localStorage['iceWords.club.v1']=JSON.stringify(club);
  });
  await p.reload();await resize();
  assert.equal(await p.textContent('.gapContext'),'Вот два яблока.');
  assert.equal(await p.textContent('.flaps'),'t');
  await p.keyboard.press('z');
  assert.equal(await p.textContent('#feedback'),'Сколько яблок: одно или два?');
  await shot('legacy');await p.keyboard.type('hey');
  await p.waitForFunction(()=>$('question').textContent==='Мой шлем');
  assert.equal(await p.locator('.flap').count(),'my helmet'.length);
  await p.keyboard.type('my ');await p.reload();await resize();
  assert.equal(await p.textContent('#question'),'Мой шлем');
  assert.equal((await match(p)).typed,'my ');
  assert.equal(await p.locator('.spaceSlot.filled').count(),1);
}

async function phrases(p,shot){
  for(const [label,phrase] of [['Глагол to be','where is the puck'],['Короткие фразы','where is my stick']]){
    await p.selectOption('#topic',{label});
    assert.equal(await p.locator('.gapMark').count(),0);
    assert.equal(await p.locator('.flap').count(),phrase.length);
    await p.keyboard.type('where');
    await p.tap('#space.expected');await p.keyboard.press('Backspace');
    assert.equal(await p.locator('.spaceSlot.filled').count(),0);
    await p.tap('#space.expected');await boxes(p,'#keys,#answer');await shot('phrase-'+phrase.split(' ').at(-1));
    await p.keyboard.type(phrase.slice(6));
    assert.deepEqual(await p.evaluate(()=>[busy,step,typed]),[true,1,phrase]);
  }
}

async function run(browser,width,large,reduce){
  const name=[browser.browserType().name(),width,large?'large':'normal',reduce?'reduced':'motion'].join('-');
  const p=await browser.newPage({viewport:{width,height:1792-width},hasTouch:true,reducedMotion:reduce?'reduce':'no-preference'});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(9000);
  const shot=async id=>{
    if(!shots)return;
    await p.locator('#answer .flap.turning').first().waitFor({state:'detached'});
    await p.screenshot({path:`${shots}/${name}-${id}.png`});
  };
  const resize=async()=>{
    // Keyboard size is a view preference, not part of the saved round.
    if(large&&await p.getAttribute('#size','aria-pressed')==='false')await p.tap('#size');
    assert.equal((await p.locator('#keyT').boundingBox()).height,large?44:28);
  };
  try{
    await open(p);await resize();
    assert.deepEqual((await match(p)).queue.map(c=>c[3].kind),[0,1,0,1,0]);
    await prompt(p,'Это твои ключи.','твои','These are ___ keys.');
    assert.equal(await p.textContent('#feedback'),'Начни с золотой рамки.');await shot('keys');
    const keys=await solve(p,'your',()=>p.keyboard.type('your'),()=>shot('solved'));
    await prompt(p,'У Тома и Лизы есть собака.','У Тома и Лизы','This is ___ dog.',true);
    await shot('dog');
    const saved=await match(p),order=await options(p);
    assert.equal(saved.current,1);assert.equal(saved.score.stats.answers,1);
    await p.reload();
    assert.deepEqual(await match(p),saved);assert.deepEqual(await options(p),order);
    assert.equal(await p.textContent('.gapContext'),'У Тома и Лизы есть собака.');
    // Force the next encounter, never the review flag or the answer format.
    await p.evaluate(()=>{decks[0].remaining=decks[0].previous.slice();decks.listening[0]=6});
    await p.tap('#restart');await resize();
    await prompt(p,'You have two books.',null,'These are ___ books.');
    assert.equal(await p.textContent('#feedback'),'');await shot('books');
    const books=await solve(p,'your',async()=>{for(const c of 'YOUR')await p.tap('#key'+c)});
    await prompt(p,'У Тома и Лизы есть собака.','У Тома и Лизы','This is ___ dog.',true);
    const buttons=await boxes(p,'#activities button');
    await p.tap('#help');assert.equal(await p.textContent('#feedback'),'th___ · Ещё раз — звук');
    assert.deepEqual(await boxes(p,'#activities button'),buttons);
    const dog=await solve(p,'their',()=>tapWord(p,'their'));
    const they=await apples(p,resize,shot);
    const words=await options(p);
    await p.keyboard.press(String(words.findIndex(w=>w!=='our')+1));
    assert.equal(await p.textContent('#feedback'),'Кто учится в этом кабинете вместе с тобой?');
    assert.equal((await match(p)).score.round.helped,false);
    await p.keyboard.press(String(words.indexOf('our')+1));
    await p.waitForSelector('.flap.current');
    assert.equal(await p.textContent('#feedback'),'');assert.equal(await p.locator('.flap').count(),1);
    await p.tap('#keyI');await p.waitForSelector('#summary[open]');
    assert.equal(await p.textContent('#report'),'Без ошибок и подсказок: 2 из 5');
    assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.iceDecks1).pronouns),
      {keys:true,dog:false,apples:false,class:false,self:true});
    await p.evaluate(()=>{const [keys,dog,apples,room,self]=decks[0].previous;decks[0].remaining=[dog,room,apples,keys,self]});
    await p.tap('#repeat');
    await prompt(p,'У Тома и Лизы есть собака.','У Тома и Лизы','This is ___ dog.');
    assert.equal(await p.locator('.flap').count(),5);await shot('their');
    await p.keyboard.type('their');await p.waitForSelector('#activities button');
    assert.equal(await p.textContent('.gapContext'),'Это наш кабинет.');
    await tapWord(p,'our');await p.waitForSelector('.flap.current');
    await legacy(p,resize,shot);
    await phrases(p,shot);
    assert.deepEqual(errors,[]);
    console.log(name,'keys / books / dog / apples:',keys,books,dog,they,'ms OK');
  }catch(e){console.error(name,errors);throw e}
  finally{await p.close()}
}

(async()=>{
  for(const engine of [chromium,webkit]){
    const browser=await engine.launch();
    try{
      for(const reduce of [false,true])await Promise.all([768,1024].flatMap(width=>[false,true].map(large=>run(browser,width,large,reduce))));
    }finally{await browser.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
