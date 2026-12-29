// node tests/browser/attack-steps.cjs
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const url=require('node:url').pathToFileURL(require.resolve('../../index.html')).href+'?play';
(async()=>{
  for(const engine of [webkit,chromium]){
    const browser=await engine.launch();
    try{
      const page=await browser.newPage({hasTouch:true,viewport:{width:1024,height:768}});
      page.setDefaultTimeout(8000);
      const errors=[];page.on('pageerror',e=>errors.push(e.message));
      await page.goto(url);
      await page.selectOption('#topic','1');
      const steps=page.locator('.attackRoute li');
      const length=await page.evaluate(()=>queue.length);
      assert.equal(await steps.count(),length);
      assert.equal(await page.textContent('#count'),`Шаг 1 из ${length}`);
      await page.evaluate(()=>{for(const c of queue[0][1])type(c)});
      await page.waitForFunction(()=>current===1&&!busy);
      await page.reload();
      assert.equal(await page.textContent('#count'),`Шаг 2 из ${length}`);
      assert.equal(await steps.first().textContent(),'✓');
      assert.equal(await steps.nth(1).getAttribute('aria-current'),'step');
      await page.getByRole('button',{name:'Буллит',exact:true}).tap();
      assert.equal(await steps.count(),0);
      // Render each actual route, including the extra rebound exercise.
      await page.evaluate(()=>{
        resetArena(0,true);
        for(let k=0;k<=8;k++){
          attack=Attack.generate(k);total=attack.turns.length;
          if(k===6&&total!==attack.n+2)throw Error('missing rebound');
          for(step=0;step<=total;step++){
            drawAttackSteps();
            const nodes=$('progress').querySelectorAll('li');
            if(nodes.length!==total||!nodes[total-1].querySelector('svg')||
              $('progress').querySelectorAll('.passed').length!==step||
              (step<total&&!nodes[step].matches('[aria-current=step]')))throw Error(`route ${k}:${step}`);
          }
        }
        attack=null;total=8;step=3;drawAttackSteps();
      });
      for(const [width,height] of [[1024,768],[768,1024],[390,844]]){
        await page.setViewportSize({width,height});
        assert.ok(await page.evaluate(()=>{
          const boxes=[...document.querySelectorAll('.attackRoute span')].map(s=>s.getBoundingClientRect());
          return document.body.scrollWidth<=innerWidth&&boxes.every((b,i)=>b.top>=$('ice').getBoundingClientRect().bottom&&
            b.bottom<=$('rail').getBoundingClientRect().top&&(!i||boxes[i-1].right<b.left));
        }));
      }
      assert.deepEqual(errors,[]);console.log(engine.name(),'attack steps OK');
    }finally{await browser.close()}
  }
})();
