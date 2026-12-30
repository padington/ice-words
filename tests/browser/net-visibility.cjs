// NODE_PATH=... node tests/browser/net-visibility.cjs [--shots]
const {chromium,webkit}=require('playwright');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const game=pathToFileURL(require.resolve('../../index.html')).href+'?play';

async function check(browser,width){
  const engine=browser.browserType().name();
  const page=await browser.newPage({viewport:{width,height:width===768?1024:768},hasTouch:true,deviceScaleFactor:2});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(8000);
  await page.goto(game);
  const region=()=>page.evaluate(()=>{
    const m=$('ice').getScreenCTM();
    return {x:m.e+600*m.a,y:m.f+35*m.a,width:190*m.a,height:180*m.a};
  });
  const capture=async label=>page.screenshot({clip:await region(),path:label&&process.argv.includes('--shots')?
    `/tmp/net-${engine}-${width}-${label}.png`:undefined});

  // Ignore small antialiasing differences from compositing the SVG mask.
  const changes=(a,b)=>page.evaluate(async images=>{
    const [left,right]=await Promise.all(images.map(async src=>{
      const img=new Image();img.src='data:image/png;base64,'+src;
      await img.decode();
      const canvas=document.createElement('canvas');
      canvas.width=img.width;canvas.height=img.height;
      const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0);
      return ctx.getImageData(0,0,img.width,img.height).data;
    }));
    let count=0;
    for(let i=0;i<left.length;i+=4){
      if(Math.abs(left[i]-right[i])+Math.abs(left[i+1]-right[i+1])+Math.abs(left[i+2]-right[i+2])>100)count++;
    }
    return count;
  },[a,b].map(image=>image.toString('base64')));

  // Restore the last prompt of a repeatable attack, with enough words for
  // team celebration. The normal release, impact and rewards clocks run.
  await page.evaluate(()=>{
    topic=2;
    const generate=Attack.generate;
    Attack.generate=()=>generate(0,{version:2,seed:43,force:0,last:-1,previous:0,finisher:0});
    start(0,false,true);
    Attack.generate=generate;
    visuals.setRate(1);
    Equipment.apply({...Equipment.empty(),pucks:4},$('ice'));
    queue[0]=['','one two three four five six'];
    current=step=total-1;
    draw(true);
    window.keeperOpacity=[];
    window.peakGoalLights=0;
    window.bothLightsVisible=false;
    const keeper=actors.goalie;
    function visible(lamp){
      const r=lamp.getBoundingClientRect();
      return lamp.checkVisibility({opacityProperty:true,visibilityProperty:true})&&
        +getComputedStyle(lamp).opacity===1&&r.width>0&&r.height>0&&
        r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight;
    }
    function sample(){
      if(!keeper.isConnected)return;
      window.keeperOpacity.push(+getComputedStyle(keeper).opacity);
      // The signal and the opponent fade use different clocks. Record both
      // fully lit beacons in one goal frame, before the driver can miss it.
      if($('banner').textContent==='ГОЛ!'){
        const lit=$('ice').querySelectorAll('.iw-light[opacity="1"]');
        window.peakGoalLights=Math.max(window.peakGoalLights,lit.length);
        if(lit.length===2)window.bothLightsVisible||=[...lit].every(visible);
      }
      requestAnimationFrame(sample);
    }
    sample();
    busy=true;step++;playAction(.5);
  });
  await page.waitForFunction(()=>$('banner').textContent==='ГОЛ!');
  await page.waitForFunction(()=>+getComputedStyle(actors['red-0']).opacity<.2);
  await page.waitForFunction(()=>window.peakGoalLights===2);
  await capture('huddle');
  assert.equal(await page.evaluate(()=>window.peakGoalLights),2,'two simultaneous beacons during the goal');
  assert(await page.evaluate(()=>window.bothLightsVisible),'both beacons visible together on the rink');
  assert.equal(await page.evaluate(()=>Math.min(...window.keeperOpacity)),1,'keeper through release, impact and huddle');
  assert.equal(await page.evaluate(()=>$('disk').parentNode.getAttribute('mask')),'url(#iw-screen)');

  // Interrupt the celebration with a real save, not a new document.
  await page.evaluate(()=>start(5,false,true));
  assert.equal(await page.evaluate(()=>$('disk').parentNode.hasAttribute('mask')),false,'reset before release');
  await page.evaluate(()=>{step=1;busy=true;playAction(.5)});
  await page.waitForFunction(()=>$('banner').textContent==='СЕЙВ!');
  assert.equal(await page.locator('.iw-light[opacity="1"]').count(),0);
  assert.equal(await page.evaluate(()=>$('disk').parentNode.hasAttribute('mask')),false);
  assert.equal(await page.evaluate(()=>getComputedStyle(actors.keeper).opacity),'1');
  await capture('save');

  // Compare actual pixels at the same interpolated positions with/without
  // screening. The steel must cross the puck; the mesh must not erase it.
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.evaluate(()=>resetArena(0,true));
  for(const [skin,y] of [[4,108],[-1,162]]){
    await page.evaluate(({skin,y})=>{
      const disk=$('disk');
      Equipment.apply({...Equipment.empty(),pucks:skin},$('ice'));
      disk.style.transition='none';
      visuals.place(disk,680,y);
      disk.getBoundingClientRect();
      visuals.wake(755,y,300,.5);
      // Reduced motion suppresses the wake, not the spatial occlusion.
      const from=disk.style.transform;
      PuckEngine.place(755,y,{kind:'shot',ms:300});
      const flight=disk.animate({transform:[from,disk.style.transform]},{duration:750,fill:'both'});
      flight.pause();
    },{skin,y});
    for(const x of [690,730,755]){
      await page.evaluate(x=>{$('disk').getAnimations()[0].currentTime=(x-680)*10},x);
      const actual=await capture(`${skin}-${x}`);
      if(x===755){
        await page.evaluate(()=>$('iw-thread-pattern').querySelector('path').setAttribute('stroke','none'));
        assert.ok(await changes(actual,await capture())>30,'threads cross the puck');
        await page.evaluate(()=>$('iw-thread-pattern').querySelector('path').setAttribute('stroke','black'));
      }
      await page.evaluate(()=>$('disk').parentNode.removeAttribute('mask'));
      const clear=await capture();
      const diff=await changes(actual,clear);
      assert.equal(diff<30,x===690,`${engine} ${width}: ${skin} at ${x}`);
      await page.evaluate(()=>{$('disk').style.visibility='hidden'});
      assert.ok(await changes(actual,await capture())>50,'puck still visible');
      await page.evaluate(()=>{
        $('disk').style.visibility='';
        $('disk').parentNode.setAttribute('mask','url(#iw-screen)');
      });
    }
    await page.evaluate(()=>$('disk').getAnimations()[0].cancel());
  }
  assert.deepEqual(errors,[]);
  await page.close();
  console.log(engine,width,'net visibility OK');
}
(async()=>{
  for(const engine of [chromium,webkit]){
    const browser=await engine.launch();
    try{for(const width of [768,1024])await check(browser,width)}
    finally{await browser.close()}
  }
})();
