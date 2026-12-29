// The scored puck must stay behind the keeper, including the frozen result.
const {chromium,webkit}=require('playwright');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const base=pathToFileURL(require.resolve('../../index.html')).href;
async function check(engine){
  const b=await engine.launch();
  try{
    const p=await b.newPage({viewport:{width:1024,height:768},hasTouch:true});
    const errors=[];p.on('pageerror',e=>errors.push(e.message));
    await p.goto(base+'?play');
    const results=await p.evaluate(()=>{
      topic=2;start(0,false,true);stopPressure();
      const out=[];
      for(let k=0;k<9;k++)for(const blocked of [false,true]){
        const g=Attack.generate(-1,{version:2,seed:43,force:k});
        Attack.animate(g,g.turns.length,300,true,player,puck,.7,blocked);
        const behind=!!($('disk').compareDocumentPosition($('figures'))&Node.DOCUMENT_POSITION_FOLLOWING);
        out.push({k,blocked,behind,mask:$('disk').parentNode.getAttribute('mask'),state:window.PuckEngine?.snapshot()});
      }
      return out;
    });
    for(const {k,blocked,behind,mask,state} of results){
      assert.equal(behind,!blocked,`attack ${k}: goal behind keeper, save in front`);
      assert.equal(mask,blocked?null:'url(#iw-screen)');
      assert.equal(state.phase,blocked?'save':'goal');
    }
    // Real penalty, frozen result: the glass puck used to cover the glove.
    for(const skin of [-1,6,9]){
      await p.evaluate(skin=>{
        start(4,false,true);visuals.setRate(2);
        Equipment.apply({...Equipment.empty(),pucks:skin},$('ice'));
        step=total-1;draw(true);step++;busy=true;playAction(.45);
      },skin);
      await p.waitForFunction(()=>$('summary').open,null,{timeout:5000});
      const end=await p.evaluate(()=>{
        const disk=$('disk'),g=actors.rival;
        return [PuckEngine.snapshot().phase,!!(disk.compareDocumentPosition(g)&Node.DOCUMENT_POSITION_FOLLOWING),
          disk.parentNode.getAttribute('mask'),$('puckSkin').getAttribute('href')];
      });
      assert.deepEqual(end,['goal',true,'url(#iw-screen)',skin<0?'#plainPuck':'#rinkPuck'+skin]);
    }
    await p.goto(new URL('animations.html?scene=shot&speed=0.5',base).href);
    await p.waitForFunction(()=>PuckEngine.snapshot().phase==='shot');
    await p.click('[data-scene=ready]');
    await p.waitForTimeout(850);
    assert.deepEqual(await p.evaluate(()=>[PuckEngine.snapshot().phase,document.getElementById('disk').parentNode.hasAttribute('mask')]),['hold',false]);
    await p.emulateMedia({reducedMotion:'reduce'});
    await p.click('[data-scene=shot]');
    await p.waitForFunction(()=>PuckEngine.snapshot().phase==='goal');
    assert.equal(await p.locator('#disk .iw-wake').count(),0);
    assert.equal(await p.evaluate(()=>PuckEngine.snapshot().layer),'net');
    assert.deepEqual(errors,[]);
  }finally{await b.close()}
}
(async()=>{for(const engine of [chromium,webkit])await check(engine)})();
