// Drive the real on-screen entry, timer, reload and three complete periods on disposable profiles.
const {webkit,chromium}=require('playwright');
const assert=require('node:assert/strict');
const {answer}=require('../helpers/hok-input.cjs');
const url=process.argv[2]||require('node:url').pathToFileURL(require.resolve('../../index.html')).href;
async function check(engine,width,height){
  const b=await engine.launch();
  try{
    const p=await b.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});
    p.setDefaultTimeout(15000);
    const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});
    const read=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('iceWords.hok.pilot.v1')));
    const club=()=>p.evaluate(()=>['iceWords.club.v1','iceWords.league.v1','iceWords.cup.friendly.v1','iceDecks1'].map(k=>localStorage.getItem(k)));
    const ready=i=>p.waitForFunction(i=>cup?.beforeKey&&!busy&&current===i,i);
    const roster=()=>p.evaluate(()=>[$('figures').children.length,document.querySelectorAll('#figures .club-skater').length,
      document.querySelectorAll('#figures .iw-mitt').length,document.querySelectorAll('#ice .iw-net').length]);
    await p.goto(url+'?play&debug');await p.tap('#drillEntry');await p.tap('#hokTicket');
    await p.waitForSelector('#hokBoard[open]');const previous=await club();
    const picker=p.locator('#hokTheme');
    assert.equal(await picker.locator('option').count(),15);
    assert.ok((await picker.boundingBox()).height>=44);
    await picker.selectOption({label:'Животные'});
    await p.tap('#hokGo');await ready(0);
    assert.deepEqual(await roster(),[12,6,2,2]);
    assert.ok(await p.evaluate(()=>{
      const saved=JSON.parse(localStorage.getItem('iceWords.hok.pilot.v1'));
      const ice=HokLines.expand(saved.state.ice);
      const expected=HokLines.ids.map(id=>{
        const [x,y]=ice.players[id];const [px,py]=visuals.project(x,y);
        return [px,py,py-visuals.project(x,y,1)[1]];
      });
      return [...$('figures').children].every(g=>{
        const matrix=new DOMMatrix(g.style.transform);
        return expected.some(([x,y,scale])=>Math.hypot(x-matrix.e,y-matrix.f)<.01&&Math.abs(matrix.a-scale*.88)<.00001);
      });
    }),'fixed projection, pilot skaters and keepers at 88%');
    const initial=await read();assert.equal(initial.cards.length,60);
    assert.equal(initial.theme,'Животные');
    const items=await p.evaluate(()=>topics.find(t=>t.name==='Животные').items.map(c=>c[1]));
    for(const [,target,,meta] of initial.cards){
      assert.ok(items.includes(target),'only the selected topic');
      if(meta?.kind===1)assert.ok(meta.options.every(v=>items.includes(v)),'same-topic options');
    }
    for(let j=0;j<60;j++){
      const i=j%20;await ready(i);
      if(!i)await p.evaluate(()=>window.squad=[...$('figures').children]);
      assert.ok(await p.evaluate(()=>squad.length===12&&squad.every(g=>g.isConnected)));
      const word=initial.cards[j][1];
      if(j===1){
        const partial=word.slice(0,Math.min(2,word.length-1));
        await p.keyboard.type(partial);await p.tap('#cupExit');
        await p.waitForSelector('#hokBoard[open]');assert.equal(await picker.isVisible(),false);
        assert.match(await p.innerText('#hokInfo'),/Животные/);
        await p.tap('#hokGo');await ready(i);
        await p.waitForFunction(()=>JSON.parse(localStorage.getItem('iceWords.hok.pilot.v1')).losses===1);
        await ready(i);const lost=await read();
        assert.equal(lost.state.done,1);assert.equal(lost.draft.typed,partial);assert.equal(lost.state.ice.possession,'away');
        await p.reload();await ready(i);assert.deepEqual(await read(),lost);
        await p.evaluate(()=>window.squad=[...$('figures').children]);
        await p.keyboard.type(word.slice(partial.length));await ready(i+1);
        const after=(await read()).state;
        if(lost.state.route==='defend'){
          assert.equal(after.ice.possession,'away');assert.equal(after.route,'defend');
          assert.deepEqual(after.plan,lost.state.plan);assert.equal(after.build,1);
        }else{
          assert.equal(after.ice.possession,'home');assert.equal(after.immune,true);
        }
        assert.equal(await p.isVisible('#pressure'),false);
        continue;
      }
      if(j>=40&&j%2===0)await p.tap('#help');
      if(j===0){for(const c of word)await p.tap('#key'+c.toUpperCase())}
      else await answer(p,{wrong:j>=20&&j<40});
      if(i===19){
        const end=await read();assert.equal(end.state.done,20);assert.equal(end.answers.length,j+1);
        await p.reload();await p.waitForSelector('#hokBoard[open]');assert.deepEqual(await read(),end);
        assert.deepEqual(await club(),previous);
        assert.equal(await picker.isVisible(),j===59,'only a rematch can change topics');
        assert.equal(end.theme,initial.theme);assert.deepEqual(end.cards,initial.cards);
        if(j!==59)await p.tap('#hokGo');
      }
    }
    const final=await read();assert.equal(final.answers.filter(a=>a.hint).length,10);
    assert.equal(final.answers.filter(a=>a.wrong).length,20);
    assert.match(await p.innerText('#hokInfo'),/30 из 60/);
    assert.equal(await picker.inputValue(),'6');
    await picker.selectOption({label:'Местоимения'});await p.tap('#hokGo');await ready(0);
    const next=await read();assert.equal(next.theme,'Местоимения');assert.equal(next.answers.length,0);
    assert.ok(next.cards.every(c=>c[0].includes('___')));
    await answer(p);await ready(1);await answer(p);await ready(2);
    await p.tap('#cupExit');await p.waitForSelector('#hokBoard[open]');assert.deepEqual(await club(),previous);
    await p.tap('#hokBoard a');await p.waitForSelector('#drillBoard[open]');
    assert.deepEqual(errors,[]);console.log(engine.name(),width,final.state.score,'3×20 OK');
  }finally{await b.close()}
}
(async()=>{await Promise.all([check(webkit,1024,768),check(chromium,768,1024)])})();
