// node tools/season.cjs && node tests/browser/learning-season.cjs
const {chromium,webkit}=require('playwright');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
(async()=>{for(const engine of [chromium,webkit]){
  const browser=await engine.launch();
  try{
    const p=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true,reducedMotion:'reduce'});
    p.setDefaultTimeout(5000);
    const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
    await p.addInitScript(()=>{if(window.speechSynthesis)window.speechSynthesis.getVoices=()=>[];const old=setTimeout;window.setTimeout=(f,t,...args)=>old(f,t/100,...args)});
    await p.goto(pathToFileURL(require.resolve('../../season.local.html')).href);
    let dragged=false;
    const play=async(faults=0)=>{
      await p.tap('#courseIntro button');
      await p.waitForFunction(()=>document.querySelector('#question').textContent===queue[0][0]||document.querySelector('#question').textContent.includes(queue[0][0].split(' ').at(-1)));
      const cards=await p.evaluate(()=>queue);
      for(const [i,[,key,,meta]] of cards.entries()){
        await p.waitForFunction(i=>!busy&&current===i&&!course.intro.open,i).catch(async e=>{console.log(i,await p.evaluate(()=>[topic,current,busy,typed,course.intro.open,queue[current],$("feedback").textContent]));throw e});
        if(i<faults)await p.tap('#help');
        if(!meta.kind)await p.keyboard.type(key);
        else{
          if(meta.spoken)await p.tap('#question button');
          for(const word of meta.kind===4?key.split(' '):[key]){
            const tile=p.locator('#activities button:enabled').getByText(word,{exact:true}).first();
            if(!dragged&&meta.kind===4&&await p.evaluate(()=>topics[topic].period===1)){
              await tile.dragTo(p.locator('#answer'));dragged=true;
            }else await tile.tap();
          }
        }
      }
      await p.waitForSelector('#summary[open]');
      const cursor=await p.evaluate(()=>club.season.cursor);
      await p.tap('#next');await p.waitForFunction(i=>topic===i&&course.intro.open,cursor);return cursor;
    };
    for(let i=1;i<=4;i++)assert.equal(await play(),i);
    assert.equal(await play(4),5);
    const snapshot=await p.evaluate(()=>club.season.match);await p.reload();
    assert.deepEqual(await p.evaluate(()=>club.season.match),snapshot);
    assert.equal(await play(),6);assert.equal(await play(),7);
    assert.equal(await p.evaluate(()=>topics[topic].phase),'retry');
    assert.equal(await play(),4);
    assert.equal(await play(),5);assert.equal(await play(3),6);assert.equal(await play(),8);
    assert.equal(await p.evaluate(()=>club.season.results[4].clean),12);
    assert.equal(await p.evaluate(()=>topics[topic].group),'2. Кого видно на картинке?');
    assert(dragged);
    await p.tap('#courseIntro button');
    await p.selectOption('#topic',await p.evaluate(()=>String(topics.findIndex(s=>s.phase==='practice'))));
    await p.tap('#courseIntro button');
    await p.tap('#routeBack');
    assert.equal(await p.evaluate(()=>topic),8);
    assert.deepEqual(errors,[]);console.log(engine.name(),'training, 11/15, reload, retry, 12/15 OK');
  }finally{await browser.close()}
}})();
