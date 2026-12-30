// node tests/browser/puck-depth.cjs [--shots]
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const url=pathToFileURL(require.resolve('../../index.html')).href+'?play';
async function check(engine,width){
  const browser=await engine.launch();
  try{
    const p=await browser.newPage({hasTouch:true,viewport:{width,height:width===768?1024:768}});
    const errors=[];p.on('pageerror',e=>errors.push(e.message));
    const photo=async name=>{
      if(process.argv.includes('--shots'))await p.locator('#ice').screenshot({path:`/tmp/puck90-${engine.name()}-${width}-${name}.png`});
    };
    await p.goto(url);
    await p.evaluate(()=>{
      const generate=Attack.generate;
      window.puckParent=$('disk').parentNode;
      window.setup=(seed,skin,rate,force=-1)=>{
        Attack.generate=()=>generate(-1,{seed,version:2,last:-1,previous:0,finisher:0,force});
        topic=1;start(0,false,true);visuals.setRate(rate);
        const wallet=skin<0?Equipment.empty():Equipment.wear(Equipment.purchase(Equipment.empty(),5000,'pucks',skin),'pucks',skin,'1');
        Equipment.apply(wallet,$('ice'),true);
      };
      window.contact=id=>{
        const m=actors[id].querySelector('.iw-blade').getCTM().inverse().multiply($('dribble').getCTM());
        return [m.e,m.f];
      };
      window.prepareTurn=previous=>{
        stopPressure();
        if(previous){
          step=previous;
          for(const actor of [...Object.values(actors),$('disk')])actor.style.transitionDuration='0ms';
          draw(true);$('disk').getBoundingClientRect();
        }
        step++;
        // Step only the route clock; sample both sides of the same reception.
        let tick;
        const raf=requestAnimationFrame;
        function capture(run){
          window.requestAnimationFrame=fn=>{tick=fn;return 0};
          try{run()}finally{window.requestAnimationFrame=raf}
        }
        capture(()=>launchPuck(.5));
        const now=performance.now();
        window.frameAt=u=>{
          const ms=visuals.motionMs((step===total?155:95)+flight*u);
          capture(()=>tick(now+ms));
          for(const a of $('ice').getAnimations({subtree:true})){a.pause();a.currentTime=ms}
          const m=$('dribble').getCTM(),red=actors['red-0'].getCTM().inverse().multiply(m);
          const behind=!!($('disk').compareDocumentPosition($('figures'))&Node.DOCUMENT_POSITION_FOLLOWING);
          return {x:m.e,y:m.f,red:[red.e,red.f],intact:$('disk').parentNode===puckParent,behind};
        };
      };
    });
    for(const skin of [-1,4])for(const rate of [1,.5]){
      const href=await p.evaluate(([skin,rate])=>{
        setup(3032456620,skin,rate);prepareTurn(0);
        return $('puckSkin').getAttribute('href');
      },[skin,rate]);
      assert.equal(href,skin<0?'#plainPuck':'#rinkPuck4');
      const frames=[];
      for(const u of [.2,.46,.75,.99,1.01,1.65]){
        frames.push(await p.evaluate(u=>frameAt(u),u));
        if(rate===.5)await photo(`${skin}-${u}`);
      }
      const blade=await p.evaluate(()=>contact('blue-0'));
      console.log(engine.name(),width,skin,rate,frames[1],blade);
      assert.ok(Math.hypot(frames[1].red[0],frames[1].red[1]+28)<16,'pass crosses #5');
      assert.ok(frames.every(f=>f.intact),'puck stays inside the net mask plane');
      assert.ok(frames[1].behind,'field player hides passing puck');
      assert.ok(Math.hypot(frames[3].x-frames[4].x,frames[3].y-frames[4].y)<10,'continuous catch');
      assert.ok(Math.hypot(blade[0]-44,blade[1]-10)<4,'puck on ice at blade');
    }
    // Regression: #2 used to obscure the blade of #4 at reception.
    await p.evaluate(()=>{setup(7635,4,.5,3);prepareTurn(5)});
    for(const u of [.5,.93,1,1.5]){
      const {behind}=await p.evaluate(u=>frameAt(u),u);
      assert.ok(behind,'#2 stays in front of the pass to #4');
      await photo(`near-${u}`);
    }
    const [x,y]=await p.evaluate(()=>contact('blue-2'));
    assert.ok(Math.hypot(x-44,y-11)<4,'#4 receives on the blade');
    // Last prompt, not a pass. Keep contact above the blade, then let the
    // shot and the wake pass behind #6 together. Check both exit paths.
    await p.evaluate(()=>{setup(1580543848,4,1,3);prepareTurn(total-1)});
    assert.equal((await p.evaluate(()=>frameAt(0))).behind,false,'slap contact');
    await photo('shot-155');
    const crossing=await p.evaluate(()=>frameAt(84/flight));
    assert.ok(crossing.behind&&crossing.intact,'shot passes behind field players');
    assert.ok(await p.locator('#disk .iw-wake').count(),'wake in the same layer');
    await photo('shot-239');
    const goal=await p.evaluate(()=>frameAt(1.01));
    assert.ok(goal.behind&&goal.intact,'keep the scored puck behind the keeper');
    await p.evaluate(()=>{
      setup(1580543848,4,.5,3);stopPressure();step=total-1;draw(true);
      step++;busy=true;playAction(.5);
    });
    await p.waitForFunction(()=>$('disk').compareDocumentPosition($('figures'))&Node.DOCUMENT_POSITION_FOLLOWING);
    await p.evaluate(()=>{
      start(5,false,true);visuals.setRate(1);
      Equipment.apply({...Equipment.empty(),pucks:4},$('ice'));
      step=total;busy=true;playAction(.5);
    });
    const glove='.iw-mitt use[href="#matchPuck"]';
    await p.waitForSelector(glove);
    await p.waitForTimeout(450); // let the flash clear before inspecting the lifted glove
    assert.equal(await p.locator(glove).count(),1);
    assert.equal(await p.locator('#puckSkin').getAttribute('href'),'#rinkPuck4');
    await photo('save');
    await p.waitForSelector(glove,{state:'detached'});
    const save=await p.evaluate(()=>{
      const m=actors.keeper.getCTM().inverse().multiply($('dribble').getCTM());
      return [!!($('figures').compareDocumentPosition($('disk'))&Node.DOCUMENT_POSITION_FOLLOWING),
        $('disk').parentNode===puckParent,$('puckSkin').getAttribute('href'),Math.hypot(m.e+30,m.f+12)];
    });
    assert.deepEqual(save.slice(0,3),[true,true,'#rinkPuck4']);
    console.log(engine.name(),width,'save',save);
    assert.ok(save[3]<8,'target puck in the glove after interrupted shot');
    assert.equal(await p.evaluate(()=>getComputedStyle($('disk')).opacity),'1');
    await p.evaluate(()=>{setup(64649,6,1);queue[0]=['Четыре','four'];ask()});
    await photo('start');
    await p.waitForFunction(()=>stolen,null,{timeout:8500});await p.waitForTimeout(800);
    await photo('steal');
    const result=await p.evaluate(()=>{
      const m=actors['blue-1'].getCTM().inverse().multiply($('dribble').getCTM());
      return [Math.hypot(m.e,m.f+30),...contact('red-1')];
    });
    console.log(engine.name(),width,'steal',result);
    assert.ok(result[0]>44&&Math.hypot(result[1]-44,result[2]-10)<4,'#6 clear of #3');
    await p.evaluate(()=>type(queue[0][1][0]));await p.waitForTimeout(600);
    await photo('recover');
    assert.deepEqual(await p.evaluate(()=>[stolen,$('disk').style.transitionTimingFunction]),[false,'']);
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
}
Promise.all([webkit,chromium].flatMap(engine=>[768,1024].map(width=>check(engine,width))));
