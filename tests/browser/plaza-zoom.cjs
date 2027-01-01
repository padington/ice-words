// Inspect real frames, including the hand-off between the two modal dialogs.
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const url=process.argv[2]||require('node:url').pathToFileURL(require.resolve('../../index.html')).href;
async function check(browser,portrait){
  const viewport=portrait?{width:768,height:1024}:{width:1024,height:768};
  const p=await browser.newPage({hasTouch:true,viewport,reducedMotion:'no-preference'});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(8000);
  await p.goto(url,{timeout:30000});
  const gate=p.locator('#plaza [data-id="0"]');await gate.waitFor();
  if(portrait)await p.tap('#plazaPause');
  await gate.evaluate(button=>button.addEventListener('click',()=>{
    const city=document.getElementById('plaza'),root=city.shadowRoot;
    let changes=0;
    const observer=new MutationObserver(records=>{changes+=records.length});
    observer.observe(root.querySelector('svg'),{attributes:true,subtree:true});
    const frames=[];
    window.zoomCheck=new Promise(resolve=>{
      function sample(){
        const profile=document.getElementById('profile'),coach=document.getElementById('coach');
        if(!profile.open){observer.disconnect();resolve({changes,frames,coach:coach.open&&Number(getComputedStyle(coach).opacity)>.7});return}
        const style=getComputedStyle(city);
        frames.push({scale:new DOMMatrix(style.transform).a,opacity:Number(style.opacity),
          door:new DOMMatrix(getComputedStyle(root.querySelector('.gateRight')).transform).e,
          duration:city.getAnimations()[0]?.effect.getTiming().duration});
        requestAnimationFrame(sample);
      }
      requestAnimationFrame(sample);
    });
  },{once:true}));
  if(portrait)await gate.press('Enter');else await gate.tap();
  await p.waitForSelector('#coach[open]');
  const {changes,frames,coach}=await p.evaluate(()=>window.zoomCheck);
  assert.equal(changes,0,'animated city was redrawn during zoom');
  assert.ok(coach,'empty frame between square and coach');
  assert.ok(frames.some(f=>f.duration>=900&&f.scale>1.1&&f.scale<1.9));
  assert.ok(frames.some(f=>f.scale>1.9&&f.door>27));
  for(const [i,f] of frames.entries())if(i){
    assert.ok(f.scale>=frames[i-1].scale-.001&&f.opacity<=frames[i-1].opacity+.001,'zoom flashed back');
  }
  await p.keyboard.press('Escape');await p.click('header [data-shop]');await gate.waitFor();
  assert.equal(await p.locator('#plazaPause').getAttribute('aria-pressed'),String(portrait));
  assert.ok(await gate.evaluate(btn=>!btn.closest('[inert]')&&getComputedStyle(btn).opacity==='1'));
  assert.equal(await p.locator('#coach').evaluate(el=>el.classList.contains('fromPlaza')),false);
  await gate.tap();await p.waitForSelector('#shopShelf');
  assert.deepEqual(errors,[]);
  console.log(browser.browserType().name(),viewport.width,frames.length,'frames, SVG updates:',changes);
  await p.close();
}
(async()=>{
  for(const engine of [chromium,webkit]){
    const b=await engine.launch();
    try{for(const portrait of [false,true])await check(b,portrait)}finally{await b.close()}
  }
})();
