// Run with Playwright installed: node tests/browser/fixed-rink.cjs
const {chromium,webkit}=require('playwright');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const url=pathToFileURL(require.resolve('../../index.html')).href;
(async()=>{
 for(const engine of [webkit,chromium]){
  const b=await engine.launch();
  try{
   const p=await b.newPage({hasTouch:true,reducedMotion:'reduce'});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   p.setDefaultTimeout(8000);
   // The entire signal (including the halo) belongs in the side gutter.
   const checkSignals=async count=>{
    const signals=await p.evaluate(()=>{
      const ice=document.querySelector('#ice'),surface=ice.querySelector('.iw-surface path:last-child');
      return [...ice.querySelectorAll('.iw-light')].map(light=>{
        const m=ice.getScreenCTM().inverse().multiply(light.getScreenCTM());
        const {x,y,width,height}=light.getBBox();
        const corners=[x,x+width].flatMap(a=>[y,y+height].map(b=>new DOMPoint(a,b).matrixTransform(m)));
        return corners.every(pt=>pt.x>0&&pt.x<ice.viewBox.baseVal.width&&pt.y>0&&pt.y<280&&
          !surface.isPointInFill(pt)&&!surface.isPointInStroke(pt));
      });
    });
    assert.deepEqual(signals,Array(count).fill(true));
   };
   for(const [width,height] of [[768,1024],[1024,768],[375,667]]){
    await p.setViewportSize({width,height});
    await p.goto(new URL('animations.html#attacks',url).href);
    await p.tap('[href="index.html#defense-demo"]');
    await p.waitForSelector('#homeGoal');
    const slider=p.locator('#sceneControls + input');
    assert.equal(await slider.inputValue(),'0');
    const geometry=()=>p.evaluate(()=>{
      const ice=$('ice').getBoundingClientRect();
      const box=el=>{const {left,top,right,bottom}=el.getBoundingClientRect();
        if(left<ice.left||top<ice.top||right>ice.right||bottom>ice.bottom)throw Error('Outside rink: '+el.id);
        return [left,top,right,bottom]};
      if(ice.bottom>innerHeight||document.documentElement.scrollWidth>innerWidth)throw Error('Clipping');
      for(const keeper of document.querySelectorAll('#figures>g:not(.iw-skater)'))box(keeper);
      box($('disk'));
      return [box($('homeGoal')),box($('awayGoal')),ice.width,ice.height,$('ice').getAttribute('viewBox')];
    });
    const fixed=await geometry();
    assert.equal(await p.locator('#figures .iw-mitt').count(),2);
    assert.equal(await p.locator('.iw-net').count(),2);
    await checkSignals(4);
    for(const t of [2.5,3,4,6,7.6,8.3,9.5,11,13]){
      await slider.evaluate((el,t)=>{el.value=t;el.dispatchEvent(new Event('input'))},t);
      assert.deepEqual(await geometry(),fixed);
    }
    await p.tap('#sceneReplay');await p.waitForFunction(()=>document.querySelector('#sceneControls + input').valueAsNumber>0.1&&document.querySelector('#sceneControls + input').valueAsNumber<1);
    assert.deepEqual(await geometry(),fixed);
    assert.equal(await p.evaluate(()=>localStorage.getItem(saveKey)),null);
    console.log(engine.name(),width,height,'fixed');
    await p.goto(new URL('animations.html#attacks',url).href);
    await p.tap('[href="index.html#cross-pass"]');
    await p.waitForSelector('#comparePass');
    const positions=async(t,actor,label)=>{
      await slider.fill(String(t));
      assert.deepEqual(await geometry(),fixed);
      const state=await p.evaluate(i=>{
        const player=$('figures').children[i];
        const blade=player.querySelector('.iw-blade');
        const tip=new DOMPoint(36,3).matrixTransform(blade.getCTM());
        const disc=$('disk').getCTM();
        return {x:disc.e,y:disc.f,gap:Math.hypot(tip.x-disc.e,tip.y-disc.f),label:$('status').textContent};
      },actor);
      assert.equal(state.label,label);
      return state;
    };
    const start=await positions(2.5,2,'Пас на пятак');
    assert.ok(start.gap<1);
    const cut=await positions(3.1,1,'Перехват № 4!');
    assert.ok(cut.gap<1);
    const outlet=await positions(6,0,'Контратака →');
    assert.ok(outlet.gap<1&&outlet.x>cut.x);
    await p.tap('#comparePass');
    assert.deepEqual(await positions(2.5,2,'Пас на пятак'),start);
    const miss=await positions(3.1,1,'Пас на пятак');
    assert.ok(miss.gap>15&&Math.hypot(cut.x-miss.x,cut.y-miss.y)<10);
    const received=await positions(3.7,3,'Пас прошёл');
    assert.ok(received.gap<1&&received.y>cut.y);
    const shot=await positions(4.5,3,'Бросок!');
    const save=await positions(5.1,4,'Сейв!');
    assert.ok(save.x<shot.x);
    await p.tap('#comparePass');
    assert.deepEqual(await positions(3.1,1,'Перехват № 4!'),cut);
    await p.goto(new URL('animations.html#attacks',url).href);
    await p.tap('[href="index.html#block-shot"]');
    await p.waitForSelector('[data-outcome=goal]');
    const release=await positions(2.5,2,'Бросок от синей');
    const contact=await positions(2.9,1,'Блок № 4!');
    const loose=await positions(4,1,'Шайба свободна');
    assert.ok(release.x>contact.x&&loose.x>contact.x&&loose.y>contact.y);
    assert.ok((await positions(4.7,1,'Подбор № 4')).gap<1);
    assert.ok((await positions(7,0,'Контратака →')).gap<1);
    const lit=()=>p.locator('.iw-light[opacity="1"]').count();
    await p.tap('[data-outcome=goal]');
    const goal=await positions(3.25,4,'Гол соперника · 0:1');
    assert.equal(await lit(),2);
    assert.equal(await p.locator('#homeGoal .iw-light[opacity="1"]').count(),2);
    await checkSignals(4);
    await positions(2.6,4,'Бросок прошёл');
    assert.equal(await lit(),0);
    await p.tap('[data-outcome=save]');
    const caught=await positions(3.25,4,'Сейв!');
    assert.ok(goal.x<caught.x&&caught.x<contact.x);
    assert.equal(await lit(),0);
    await p.tap('[data-outcome=block]');
    assert.deepEqual(await positions(2.9,1,'Блок № 4!'),contact);
    assert.equal(await p.evaluate(()=>localStorage.getItem(saveKey)),null);
    for(const scene of ['poke-check','board-battle']){
      const boards=scene==='board-battle';
      await p.goto(new URL('animations.html#attacks',url).href);
      await p.tap(`[href="index.html#${scene}"]`);
      await p.waitForSelector('#homeGoal');
      const touch=boards?'Борьба у борта':'Выбил шайбу!';
      assert.ok((await positions(2.8,2,touch)).gap<1);
      const stick=await positions(2.8,1,touch);
      assert.ok(stick.gap<6);
      const loose=await positions(3.8,1,boards?'Вдоль борта':'Шайба свободна');
      assert.ok(boards?loose.x<stick.x:loose.x>stick.x);
      if(boards)assert.ok(Math.abs(loose.y-stick.y)<6);
      const won=await positions(4.2,1,'Подбор № 4');
      const pass=await positions(6.5,0,'Контратака →');
      assert.ok(won.gap<1&&pass.gap<1&&pass.x>won.x);
      await p.tap('#sceneReplay');
      await p.waitForFunction(()=>document.querySelector('#sceneControls + input').valueAsNumber>0);
      assert.deepEqual(await positions(2.8,1,touch),stick);
      assert.equal(await p.evaluate(()=>localStorage.getItem(saveKey)),null);
    }
   }
   await p.emulateMedia({reducedMotion:'no-preference'});
   for(let n=0;n<9;n++){
    await p.goto(url+'?test='+n+'#attack-demo='+n);
    assert.equal(await p.locator('.iw-net').count(),1);
    assert.equal(await p.evaluate(()=>attack.k),n);
    await checkSignals(2);
   }
   assert.deepEqual(errors,[]);
  }finally{await b.close()}
 }
})();
