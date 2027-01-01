// Moving over a building must not flash its entire sign, even on the paused square.
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const base=process.argv[2]||require('node:url').pathToFileURL(require.resolve('../../index.html')).href;
async function check(engine){
  const b=await engine.launch();
  try{
    const p=await b.newPage({viewport:{width:1440,height:900}});
    p.setDefaultTimeout(8000);
    const doors=p.locator('#plaza .place');
    const paint=()=>doors.evaluateAll(nodes=>nodes.map(button=>{
      const label=getComputedStyle(button.querySelector('span'));
      return [label.color,label.backgroundColor,label.backgroundImage,getComputedStyle(button).boxShadow];
    }));
    for(const suffix of ['','#shop']){
      await p.goto('about:blank');await p.goto(base+suffix);
      await doors.first().waitFor();assert.equal(await p.locator('#plaza .place:visible').count(),suffix?6:8);
      await p.mouse.move(1,1);
      await p.click('#plazaPause');
      const initial=await paint();
      for(const door of await p.locator('#plaza .place:visible').all()){
        await door.hover();
        assert(await door.evaluate(el=>el.matches(':hover')&&getComputedStyle(el).cursor==='pointer'));
        assert.deepEqual(await paint(),initial,'a sign or a floor lit up on hover');
      }
      await p.mouse.move(1,1);
      await p.keyboard.press('ArrowRight');await doors.nth(1).focus();
      assert(await doors.nth(1).evaluate(el=>el.matches(':focus-visible')&&getComputedStyle(el).outlineStyle!=='none'));
    }
    console.log(engine.name(),'stable signs, shop and arrival, keyboard focus OK');
  }finally{await b.close()}
}
(async()=>{for(const engine of [chromium,webkit])await check(engine)})();
