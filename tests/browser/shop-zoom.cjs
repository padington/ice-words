// Follow the selected building/floor through the actual camera move and back.
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const base=process.argv[2]||require('node:url').pathToFileURL(require.resolve('../../index.html')).href;
async function check(browser,portrait){
  const viewport=portrait?{width:768,height:1024}:{width:1024,height:768};
  const page=await browser.newPage({viewport,hasTouch:true,reducedMotion:'no-preference'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+(portrait?'#shop':''));
  page.setDefaultTimeout(6000);
  for(const id of portrait?[0,1,3,2,4,5]:[5,4,2,3,1]){
    const door=page.locator(`#plaza [data-id="${id}"]`);
    await door.evaluate(button=>button.addEventListener('click',()=>{
      const root=button.getRootNode(),city=root.host,scene=city.getBoundingClientRect();
      let changes=0;
      const observer=new MutationObserver(list=>{changes+=list.length});
      observer.observe(root.querySelector('svg'),{subtree:true,attributes:true});
      const frames=[];
      window.travel=new Promise(resolve=>{
        function tick(){
          if(city.hidden){observer.disconnect();resolve({changes,frames});return}
          const target=button.dataset.id==='0'?root.querySelector('.gateRight'):button;
          const box=target.getBoundingClientRect(),style=getComputedStyle(city);
          frames.push({x:(box.left+box.width/2-scene.left)/scene.width,
            y:(box.top+box.height/2-scene.top)/scene.height,
            scale:new DOMMatrix(style.transform).a,opacity:Number(style.opacity),
            gate:new DOMMatrix(getComputedStyle(root.querySelector('.gateRight')).transform).e,
            duration:city.getAnimations()[0]?.effect.getTiming().duration});
          requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
      });
    },{once:true}));
    if(portrait)await door.press('Enter');else await door.tap();
    const back=page.locator(id===1?'#plazaBack':'#shopBack');await back.waitFor();
    const {changes,frames}=await page.evaluate(()=>window.travel);
    assert.equal(changes,0);
    assert.ok(frames.some(f=>f.duration===960&&f.scale>1.1&&f.scale<1.9));
    for(const [i,f] of frames.entries()){
      if(id!==0)assert.equal(f.gate,0,'central doors moved instead of selected shop');
      if(i)assert.ok(f.scale>=frames[i-1].scale-.001&&f.opacity<=frames[i-1].opacity+.001);
    }
    const end=frames.at(-1);
    if(id===0){
      // Original arena framing: the right leaf clears the entrance above the rink.
      assert.ok(end.gate>27&&Math.abs(end.x-.57)<.01&&Math.abs(end.y-.396)<.01,JSON.stringify(end));
    }else assert.ok(Math.abs(end.x-.5)<.09&&Math.abs(end.y-.5)<.09,JSON.stringify({id,end}));
    await back.tap();await door.waitFor();
    assert.ok(await door.evaluate(btn=>{
      const root=btn.getRootNode(),city=root.host;
      return root.activeElement===btn&&!city.hasAttribute('entering')&&
        !city.style.transformOrigin&&getComputedStyle(city).transform==='none';
    }));
  }
  assert.deepEqual(errors,[]);
  console.log(browser.browserType().name(),viewport.width,'camera, focus and return OK');
  await page.close();
}
(async()=>{
  for(const engine of [chromium,webkit]){
    const browser=await engine.launch();
    try{await Promise.all([false,true].map(p=>check(browser,p)))}finally{await browser.close()}
  }
})();
