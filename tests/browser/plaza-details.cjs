// Run with Playwright: node tests/browser/plaza-details.cjs
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const base=pathToFileURL(require.resolve('../../index.html')).href;

async function check(browser,width,height){
  const p=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(6000);
  const plaza=p.locator('#plaza');
  const time=plaza.locator('select');
  const door=i=>plaza.locator('[data-id="'+i+'"]');
  const motion=()=>plaza.evaluate(host=>['parent','child','drift2'].map(id=>
    host.shadowRoot.getElementById(id).getAttribute('transform')));
  async function checkMotion(running){
    const a=await motion();
    if(running){
      await p.waitForFunction(prev=>['parent','child','drift2'].every((id,i)=>
        document.querySelector('#plaza').shadowRoot.getElementById(id).getAttribute('transform')!==prev[i]),a);
    }else await p.waitForTimeout(240);
    const b=await motion();
    assert.ok(a.every((t,i)=>t&&(t!==b[i])===running),JSON.stringify({width,running,a,b}));
  }
  try{
    for(const suffix of ['','#shop']){
      await p.goto('about:blank');
      await p.goto(base+suffix);
      await door(0).waitFor();
      assert.equal(await plaza.evaluate(h=>h.hasAttribute('arrival')),!suffix);
      assert.ok(await plaza.evaluate(host=>{
        const root=host.shadowRoot,r=host.getBoundingClientRect();
        const signs=[...root.querySelectorAll('.place span')].filter(el=>el.getClientRects().length);
        return signs.length===(host.hasAttribute('arrival')?8:6)&&getComputedStyle(root.querySelector('svg')).pointerEvents==='none'&&
          signs.every(el=>{
            const b=el.getBoundingClientRect();
            return b.left>=r.left&&b.right<=r.right&&
              root.elementFromPoint(b.x+b.width/2,b.y+b.height/2)?.closest('button')===el.parentNode;
          });
      }),'all signs visible and tappable');
      await checkMotion(false);
      const colors=[];
      for(const [i,id] of [1,3,2,4].entries()){
        await time.selectOption(String(i));
        colors.push(await plaza.evaluate(h=>h.shadowRoot.querySelector('#window stop:last-child').getAttribute('stop-color')));
        await door(id).tap();
        await p.tap(id===1?'#plazaBack':'#shopBack');
        assert.equal(await time.inputValue(),String(i));
      }
      assert.notEqual(colors[1],colors[3]);
      await checkMotion(false);
      await p.emulateMedia({reducedMotion:'no-preference'});
      await p.waitForSelector('#plazaPause[aria-pressed=false]',{state:'attached'});
      await checkMotion(true);
      await p.locator('#plazaPause').evaluate(button=>button.click());
      await checkMotion(false);
      await p.locator('#plazaPause').evaluate(button=>button.click());
      await door(5).tap();
      await checkMotion(false);
      await p.tap('#shopBack');
      await checkMotion(true);
      await p.emulateMedia({reducedMotion:'reduce'});
      await p.waitForSelector('#plazaPause[aria-pressed=true]',{state:'attached'});
      await checkMotion(false);
    }
    assert.deepEqual(errors,[]);
    console.log(browser.browserType().name(),width,'OK');
  }finally{await p.close()}
}
(async()=>{
  for(const engine of [chromium,webkit]){
    const b=await engine.launch();
    // Keep the page foregrounded: the square deliberately stops in a hidden tab.
    try{for(const size of [[390,844],[768,1024],[1024,768]])await check(b,...size)}
    finally{await b.close()}
  }
})();
