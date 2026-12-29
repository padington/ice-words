// Run with Playwright installed: node tests/browser/rear-board.cjs
const {chromium,webkit}=require('playwright');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const base=pathToFileURL(require.resolve('../../index.html')).href;
async function check(p){
  const geometry=await p.evaluate(()=>{
    const ice=document.getElementById('ice');
    const wall=ice.querySelector('[fill="url(#iw-boards)"]');
    const top=wall.nextElementSibling;
    const foot=top.nextElementSibling;
    const y=(line)=>line.getPointAtLength(line.getTotalLength()/2).y;
    return {height:y(foot)-y(top),old:visuals.project(400,12)[1]-visuals.project(400,12,11)[1],
      joins:wall.getAttribute('d').startsWith(top.getAttribute('d')),
      front:ice.querySelector('.iw-surface path:last-child').getBBox().y+ice.querySelector('.iw-surface path:last-child').getBBox().height,
      frontY:visuals.project(400,268)[1],clearance:top.getBoundingClientRect().top-ice.getBoundingClientRect().top};
  });
  assert.ok(geometry.joins&&geometry.clearance>1);
  assert.ok(Math.abs(geometry.height-2*geometry.old)<.02);
  assert.ok(Math.abs(geometry.front-geometry.frontY)<.02);
}
(async()=>{
  for(const engine of [chromium,webkit]){
    const b=await engine.launch();
    try{
      const p=await b.newPage({hasTouch:true,reducedMotion:'reduce'});
      const errors=[];p.on('pageerror',e=>errors.push(e.message));
      for(const [width,height] of [[768,1024],[1024,768]]){
        await p.setViewportSize({width,height});
        await p.goto(base+'?play');await check(p);
        await p.tap('#cupEnter');await check(p);
        for(const scene of ['attack-demo=0','attack-demo=7','attack-demo=8','defense-demo']){
          await p.goto('about:blank');await p.goto(base+'#'+scene);await check(p);
        }
        console.log(engine.name(),width,'OK');
      }
      assert.deepEqual(errors,[]);
    }finally{await b.close()}
  }
})();
