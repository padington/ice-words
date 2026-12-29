// Run with Playwright: node tests/browser/score-flaps.cjs
const {webkit}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
(async()=>{
  const browser=await webkit.launch();
  try{
    for(const reducedMotion of ['reduce','no-preference']){
      const page=await browser.newPage({viewport:{width:768,height:1024},reducedMotion});
      await page.goto(pathToFileURL(require.resolve('../../index.html')).href+'?play');
      const data=await page.evaluate(()=>{
        // Exercise the real spelling board and the real results renderer.
        queue=[['Пример','cat']];current=0;typed='';prepareBoard();
        typed='c';renderAnswer(true);
        const letter=document.querySelector('#answer .flap.filled');
        window.letterTurns=letter.querySelectorAll('.flap-leaf').length;
        window.landed=[];
        document.addEventListener('animationend',event=>{
          if(event.animationName!=='flap-open')return;
          const tile=event.target.parentNode;
          if(tile===letter||tile?.closest('.score-strip')===document.querySelector('.score-strip')&&tile===tile.parentNode.lastElementChild)
            window.landed.push(event.target.dataset.face);
        },true);
        const summary=scoring.summary();
        $("summary").showModal();
        Rewards.tally($('breakdown'),{...summary,base:75,hinted:1,hintCost:5,timeBonus:1,seconds:42,total:71});
        const nodes=[...document.querySelectorAll('#breakdown .score-strip')];
        window.trace=nodes.map(()=>[]);
        function sample(){
          nodes.forEach((node,i)=>{
            const value=node.textContent;
            if(value!==trace[i].at(-1))trace[i].push(value);
          });
          requestAnimationFrame(sample);
        }
        sample();
        return {header:$('points').childElementCount,
          initial:[...document.querySelectorAll('#breakdown .score-strip')].map(n=>n.textContent)};
      });
      const final=['+75','0','0','0','-5','+1','0:42','71'];
      assert.deepEqual(data,{header:0,initial:reducedMotion==='reduce'?final:['0','0','0','0','0','0','0:00','0']});
      await page.waitForFunction(()=>document.querySelector('#breakdown .rw-score>div:last-child .score-strip').textContent==='71'&&document.querySelector('#breakdown .rw-score>div:nth-last-child(2) b').textContent==='0:42'&&!document.querySelector('.score-digit.turning'),null,{timeout:6500});
      assert.deepEqual(await page.locator('#breakdown .score-strip').allTextContents(),
        final);
      const leaves=await page.evaluate(()=>[window.letterTurns,window.landed]);
      if(reducedMotion==='reduce')assert.deepEqual(leaves,[0,[]]);
      else {
        assert.equal(leaves[0],2);
        assert.ok(leaves[1].includes('c'));
        assert.deepEqual(leaves[1].filter(x=>x!=='c'),Array.from({length:75},(_,i)=>String((i+1)%10)));
        const trace=await page.evaluate(()=>window.trace);
        const range=n=>Array.from({length:n+1},(_,i)=>i);
        assert.deepEqual(trace[0].map(Number),range(75));
        assert.deepEqual(trace[4].map(Number),[0,-1,-2,-3,-4,-5]);
        assert.deepEqual(trace[6],range(42).map(i=>'0:'+String(i).padStart(2,'0')));
        assert.deepEqual(trace[7].map(Number),[...range(75),74,73,72,71,70,71]);
      }
      if(reducedMotion!=='reduce'){
        // Check the requested pace without imposing a frame rate on CI.
        const beat=await page.evaluate(()=>{
          Rewards.tally($('breakdown'),{...scoring.summary(),base:133,total:133});
          return parseFloat(document.querySelector('.rw-score').style.getPropertyValue('--beat'));
        });
        assert.ok(Math.abs(beat*133-2600)<1);
      }
      await page.close();
    }
  }finally{await browser.close()}
})();
