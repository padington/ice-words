// node tests/browser/word-hint.cjs [staged URL]
const assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const {mask}=require('../../training/exercises/word-hint.js');
const url=process.argv[2]||require('node:url').pathToFileURL(require.resolve('../../index.html')).href;
(async()=>{
  for(const engine of [chromium,webkit]){
    const browser=await engine.launch();
    try{
      const p=await browser.newPage({viewport:{width:768,height:1024},hasTouch:true,reducedMotion:'reduce'});
      const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(12000);
      await p.addInitScript(()=>{
        window.clips=[];window.ended=0;
        const play=HTMLMediaElement.prototype.play;
        HTMLMediaElement.prototype.play=function(){
          window.hintAudio=this;this.muted=true;clips.push(this.src);this.addEventListener('ended',()=>ended++);
          return play.call(this);
        };
      });
      await p.goto(url+'?play&debug&hok');
      await p.selectOption('#hokTheme',{label:'Животные'});await p.tap('#hokGo');
      const ready=()=>p.waitForFunction(()=>cup?.beforeKey&&!busy&&current===0);
      const snapshot=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('iceWords.hok.pilot.v1')));
      await ready();const before=await snapshot(),word=before.cards[0][1];
      const file=await p.evaluate(w=>ListeningTracks[w],word);
      assert.ok(file);await p.keyboard.type(word[0]);await p.tap('#help');
      assert.equal(await p.innerText('#feedback'),mask(word)+' · Ещё раз — звук');
      assert.equal(await p.evaluate(()=>clips.length),0);
      const hinted=await snapshot();assert.ok(hinted.draft.hint);assert.equal(hinted.draft.typed,word[0]);
      await p.tap('#help');await p.waitForFunction(()=>ended===1);
      assert.deepEqual(await p.evaluate(()=>clips),[new URL(file,url).href]);
      // Interrupt a real replay before it can naturally end, even on a slow CI machine.
      assert.deepEqual(await p.evaluate(()=>{
        document.getElementById('help').click();
        const playing=!hintAudio.paused;
        document.getElementById('cupExit').click();
        return [playing,hintAudio.paused,hintAudio.onended===null];
      }),[true,true,true]);
      await p.tap('#hokGo');await ready();
      await p.tap('#help');await p.waitForFunction(()=>ended===2);
      const after=await snapshot();assert.deepEqual(after.answers,[]);assert.equal(after.draft.wrong,0);
      assert.deepEqual(after.draft,hinted.draft);
      await p.evaluate(w=>{delete ListeningTracks[w]},word);await p.tap('#help');
      assert.equal(await p.innerText('#feedback'),mask(word)+' · Нет звука. Повтори');
      await p.keyboard.type(word.slice(1));await p.waitForFunction(()=>!busy&&current===1);
      assert.deepEqual((await snapshot()).answers,[{wrong:0,hint:true}]);
      await p.tap('#help');assert.equal(await p.evaluate(()=>clips.length),3);
      assert.deepEqual(errors,[]);console.log(engine.name(),'5×5 mask, MP3, resume, missing audio, next word OK');
    }finally{await browser.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
