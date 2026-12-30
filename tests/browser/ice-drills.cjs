const {webkit,chromium}=require('playwright');
const assert=require('node:assert/strict');
const url=new URL(process.argv[2]||require('node:url').pathToFileURL(require.resolve('../../index.html')));
url.searchParams.set('play','');url.searchParams.set('debug','');
async function play(b,width,height,part){
  const p=await b.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(15000);
  try{
    await p.goto(url.href);await p.selectOption('#topic','2');
    const old=await p.evaluate(()=>[recordKey(),JSON.stringify(club.matches[recordKey()])]);
    await p.tap('#drillEntry');
    const buttons=p.locator('.drillSheet button');assert.equal(await buttons.count(),26);
    const pick=title=>buttons.filter({hasText:title}).first().tap();
    await pick('Отбор клюшкой');await p.emulateMedia({reducedMotion:'no-preference'});
    await p.tap('#restart');
    const before=await p.evaluate(()=>$('disk').style.transform);
    const word=await p.evaluate(()=>queue[0][1]);await p.keyboard.type(word[0]);await p.waitForTimeout(280);
    assert.notEqual(await p.evaluate(()=>$('disk').style.transform),before);
    await p.reload();assert.equal(await p.evaluate(()=>typed),word[0]);
    await p.keyboard.type(word.slice(1));await p.locator('#modes button').getByText('Вратарь',{exact:true}).tap();
    assert.equal(await p.locator('.iw-net').count(),2);
    await p.waitForTimeout(1000);assert.equal(await p.evaluate(()=>current),0);
    await p.tap('#drillEntry');await pick('Отбор клюшкой');assert.equal(await p.evaluate(()=>current),1);
    await p.tap('#restart');await p.emulateMedia({reducedMotion:'reduce'});
    const names=await p.evaluate(()=>IceDrills.list.map(d=>d.title));
    const cases=names.filter((name,i)=>i%3===part||name==='Отбор клюшкой');
    await p.tap('#drillEntry');
    for(const title of cases){
      await p.locator('.drillSheet button span').getByText(title,{exact:true}).tap();
      const size=await p.evaluate(()=>{window.keep=[...$('figures').children];return queue.length});
      assert.equal(size,await p.evaluate(()=>total));
      for(let i=0;i<size;i++){
        await p.waitForFunction(i=>current===i&&!busy,i);
        assert.equal(await p.locator('.iw-net:visible').count(),2);assert.equal(await p.locator('#figures .iw-mitt:visible').count(),2);
        if(title==='Решающий бросок')await p.tap('#help');
        assert.ok(await p.evaluate(()=>keep.every(g=>g.isConnected)));
        await p.evaluate(()=>{
          const a=queue[current][1];if(!Activities.interactive()){for(const c of a)type(c);return}
          for(const word of queue[current][3].kind===4?a.split(' '):[a]){
            [...$('activities').querySelectorAll('button:enabled')].find(b=>b.textContent.trim().toLowerCase()===word.toLowerCase()).click();
          }
        });
        if(i<size-1){
          await p.waitForFunction(i=>current===i+1&&!busy,i);
          if(title==='Отбор клюшкой'&&i===2)assert.equal(await p.getAttribute('#ice','data-play'),'rebound');
        }
      }
      await p.waitForSelector('#summary[open]');
      if(title==='Решающий бросок'){
        assert.equal(await p.getAttribute('#ice','data-play'),'goal');
        assert.equal(await p.innerText('#result'),'Гол волков');
      }
      assert.equal(await p.evaluate(()=>club.records[recordKey()]),1);
      await p.tap('#next');await p.waitForSelector('#drillBoard[open]');
    }
    assert.equal(await p.evaluate(k=>JSON.stringify(club.matches[k]),old[0]),old[1]);
    assert.equal(await p.evaluate(()=>playedGames()),cases.length);
    assert.ok(await p.evaluate(()=>starBalance()>0));assert.deepEqual(errors,[]);
    console.log(b.browserType().name(),width,cases.length,'episodes OK');
  }catch(e){console.log(errors,await p.evaluate(()=>[mode,current,typed,busy,$('status').innerText]));throw e}finally{await p.close()}
}
(async()=>{for(const engine of [webkit,chromium]){const b=await engine.launch();try{await Promise.all([play(b,1024,768,0),play(b,768,1024,1),play(b,390,844,2)])}finally{await b.close()}}})();
