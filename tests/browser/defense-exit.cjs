// node tests/browser/defense-exit.cjs [site-root]
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const url=process.argv[2]||require('node:url').pathToFileURL(require.resolve('../../index.html')).href;
async function check(engine){
  const browser=await engine.launch();
  try{
    for(const width of [390,1024]){
      const page=await browser.newPage({viewport:{width,height:800},reducedMotion:'reduce'});
      await page.goto(url+'#two-on-one');
      const samples=await page.evaluate(()=>{
        const slider=document.querySelector('#sceneControls + input');
        const players=[...document.querySelectorAll('#figures .iw-skater')];
        const ids=players.map(p=>p.querySelector('.iw-number').textContent);
        if(ids.slice().sort().join()!=='4,5,8,9')throw Error('unexpected lineup: '+ids);
        const heads=players.map(p=>p.querySelector('.iw-head'));
        const bodies=players.map(p=>p.querySelector('.iw-body'));
        let count=0;
        for(const branch of ['cut','chase','save']){
          document.querySelector(`[data-outcome="${branch}"]`).click();
          // Start once the puck has been recovered, after the intentional stick check.
          for(let tick=132;tick<=200;tick++){
            slider.value=tick/20;slider.dispatchEvent(new Event('input'));
            const boxes=bodies.map(n=>n.getBoundingClientRect());
            heads.forEach((node,i)=>{
              const h=node.getBoundingClientRect();
              boxes.forEach((b,j)=>{
                if(i===j)return;
                if(h.left<b.right&&b.left<h.right&&h.top<b.bottom&&b.top<h.bottom)
                  throw Error(`${branch} ${slider.value}s: head #${ids[i]} overlaps #${ids[j]}`);
              });
            });
            count++;
          }
        }
        return count;
      });
      assert.equal(samples,207);console.log(engine.name(),width,samples,'clear');
      await page.close();
    }
  }finally{await browser.close()}
}
Promise.all([chromium,webkit].map(check));
