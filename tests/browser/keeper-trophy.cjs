// Check the rendered trophy, not just the untransformed SVG bounds.
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const url=require('node:url').pathToFileURL(require.resolve('../../index.html')).href+'?play';
async function check(browser,width,height){
  const page=await browser.newPage({viewport:{width,height}});
  await page.goto(url);
  await page.evaluate(()=>{
    topic=6;start(5,false,true);current=step=4;draw(true);step=5;busy=true;playAction(.6);
  });
  await page.waitForSelector('.rw-wings',{timeout:6000});
  const gaps=await page.evaluate(async()=>{
    const cup=$('ice').querySelector('.rw-wings').parentNode;
    const stars=$('ice').querySelector('g[transform="translate(400 215)"]');
    let above=Infinity,below=Infinity,frames=0;
    while(cup.isConnected&&stars.isConnected){
      const banner=$('banner').getBoundingClientRect();
      above=Math.min(above,banner.top-cup.getBoundingClientRect().bottom);
      below=Math.min(below,stars.getBoundingClientRect().top-banner.bottom);
      frames++;
      await new Promise(requestAnimationFrame);
    }
    return {above,below,frames};
  });
  console.log(browser.browserType().name(),width,gaps);
  assert.ok(gaps.frames>10&&gaps.above>0&&gaps.below>0);
  await page.evaluate(()=>start(4,false,true));
  assert.equal(await page.locator('#banner.keeper-finish').count(),0);
  await page.close();
}
(async()=>{for(const engine of [webkit,chromium]){
  const browser=await engine.launch();
  try{await Promise.all([[320,640],[390,844],[768,1024],[1024,768],[1280,900]].map(size=>check(browser,...size)))}
  finally{await browser.close()}
}})();
