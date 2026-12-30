// Run with Playwright: node tests/browser/slap-shot.cjs
const {webkit,chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const url=pathToFileURL(require.resolve('../../index.html')).href;
(async()=>{
  for(const engine of [webkit,chromium]){
    const browser=await engine.launch();
    try{
      const p=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true});
      const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
      p.setDefaultTimeout(12000);
      await p.addInitScript(()=>{
        window.shots=[];
        // Isolate the pose change itself from the actor's continued skating.
        window.swapErrors=[];
        const replace=Element.prototype.replaceWith;
        Element.prototype.replaceWith=function(...next){
          if(!this.classList.contains('iw-slap')||!this.isConnected||!shots.length)return replace.apply(this,next);
          const actor=this.parentNode;
          function points(){
            const local=actor.getScreenCTM().inverse();
            const point=(joint,x,y)=>new DOMPoint(x,y).matrixTransform(local.multiply(actor.querySelector(joint).getScreenCTM()));
            return [point('.iw-blade',shots.at(-1).toe,-1),point('.iw-glove',-20,-27),point('.iw-grip',16,-9)];
          }
          const before=points();replace.apply(this,next);
          const after=points();
          swapErrors.push(Math.max(...after.map((p,i)=>Math.hypot(p.x-before[i].x,p.y-before[i].y))));
        };
        document.addEventListener('DOMContentLoaded',()=>{
          const contact=SlapShot.contact;
          SlapShot.contact=()=>{
            contact();
            const node=document.querySelector('.iw-slap');
            if(!node)return;
            const arms=[...node.querySelectorAll('.iw-body > g[fill="none"]')];
            if(arms.length!==2)throw Error('Missing sleeve');
            for(const [i,sleeve] of arms.entries()){
              const [x,y]=sleeve.firstChild.getAttribute('d').slice(1).split(' ')[0].split(',').map(Number);
              const chest=node.querySelector('.iw-jersey').getScreenCTM().inverse().multiply(sleeve.getScreenCTM());
              const shoulder=new DOMPoint(x,y).matrixTransform(chest);
              if(Math.hypot(shoulder.x-(i?-15.01:15.01),shoulder.y+34)>.05)throw Error('Shoulder swapped');
              const glove=node.querySelector(i?'.iw-grip':'.iw-glove').transform.baseVal.getItem(1);
              if(Math.abs(glove.angle)>45)throw Error('Wrist twisted');
            }
            const blade=node.querySelector('.iw-blade');
            const toe=blade.querySelector('.iw-custom').childElementCount?51:47;
            const disk=document.getElementById('disk').getScreenCTM();
            const tip=new DOMPoint(toe,-1).matrixTransform(disk.inverse().multiply(blade.getScreenCTM()));
            shots.push({x:tip.x,y:tip.y,toe});
          };
        });
      });
      const check=async toe=>{
        await p.waitForFunction(()=>shots.length>0);
        const [hit]=await p.evaluate(()=>shots);
        console.log(engine.name(),hit);
        assert.equal(hit.toe,toe);assert.ok(Math.hypot(hit.x+13,hit.y+2)<.03);
        await p.waitForFunction(()=>!SlapShot.running());
        assert.equal(await p.locator('.iw-slap').count(),0);
        assert.ok(await p.evaluate(()=>swapErrors.at(-1)<.03),'blade or gloves jumped when restoring resting rig');
      };
      await p.goto(new URL('animations.html?scene=shot',url).href);
      await check(47);
      await p.evaluate(()=>{shots.length=0});
      await p.selectOption('#sticks','2');await check(51);
      await p.click('[data-scene=shot]');await p.waitForSelector('.iw-slap');
      await p.click('[data-scene=pass]');assert.equal(await p.locator('.iw-slap').count(),0);
      await p.goto(url+'#attack-demo=3');
      await p.evaluate(()=>visuals.setRate(2));
      await check(47);
      await p.waitForFunction(()=>$('banner').textContent==='ГОЛ!');
      assert.equal(await p.evaluate(()=>shots.length),1);
      // Play a full generated attack through the real answer handlers.
      await p.setViewportSize({width:768,height:1024});
      await p.addInitScript(require('./preparation.cjs').mockVoice,true);
      await p.goto(url+'?play');
      const total=await p.evaluate(()=>{
        const generate=Attack.generate;
        Attack.generate=()=>generate(3,{version:2,force:3,last:-1,seed:6,previous:0,finisher:0});
        topic=2;start(0,false,true);Attack.generate=generate;
        visuals.setRate(2);
        const shooter=actors['blue-'+attack.turns.at(-1).from];
        window.original=shooter.querySelector('.iw-stride');
        return attack.turns.length;
      });
      assert.equal(total,7); // six passes and the shot
      for(let i=0;i<total;i++){
        await p.waitForFunction(index=>current===index&&!busy,i);
        if(await p.locator('#question .listen:enabled').count())await p.locator('#question .listen:enabled').tap();
        await p.evaluate(()=>{if(Activities.interactive())Activities.auto();else for(const c of queue[current][1])type(c)});
      }
      await check(47);
      await p.waitForFunction(()=>$('summary').open);
      assert.ok(await p.evaluate(()=>original.isConnected));
      assert.equal(await p.evaluate(()=>shots.length),1);
      await p.emulateMedia({reducedMotion:'reduce'});
      await p.goto(new URL('animations.html?scene=shot',url).href);
      await p.waitForTimeout(900);
      assert.equal(await p.evaluate(()=>shots.length),0);
      assert.deepEqual(errors,[]);
    }finally{await browser.close()}
  }
})();
