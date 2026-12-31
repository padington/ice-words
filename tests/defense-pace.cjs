const test=require('node:test');
const assert=require('node:assert/strict');
const {runInNewContext}=require('node:vm');
const {readFileSync}=require('node:fs');

test('free defence: rapid keys keep one clock and the entire counter runs at workshop speed',()=>{
  let now=0,frame;
  const clock={document:{getElementById:()=>({dataset:{}})},visuals:{signalAt(){}},
    matchMedia:()=>({matches:false}),performance:{now:()=>now},
    requestAnimationFrame(fn){assert.ok(!frame);frame=fn;return 1},cancelAnimationFrame(){frame=null}};
  clock.window=clock;
  runInNewContext(readFileSync(require.resolve('../defense.js'),'utf8'),clock);
  const tick=ms=>{now+=ms;const fn=frame;frame=null;fn(now)};
  for(let seed=0;seed<13;seed++){
    let time,limit,done=0;
    clock.showDefenseDemo=()=>({end:10,render(t){time=t}});
    const play=clock.Defense.open(seed,0,null,{free:true});
    play.progress(1,true);limit=time;
    play.progress(0,true);
    play.progress(.3);tick(16);play.progress(.8);tick(16);
    const partial=time;
    play.finish(false,()=>done++);
    tick(500);
    assert.ok(time>partial&&time-partial<=.101,'no jump after stalled paint');
    while(frame&&now<200000){
      const before=time;
      tick(20);
      assert.ok(time>before&&time-before<=.04001);
      if(before>=limit&&time<9.95)assert.ok(Math.abs(time-before-.02)<1e-8,`scenario ${seed}`);
    }
    assert.equal(time,10);assert.equal(done,1);
    play.cancel();
  }
});
