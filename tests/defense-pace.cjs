const test=require('node:test');
const assert=require('node:assert/strict');
const {runInNewContext}=require('node:vm');
const {readFileSync}=require('node:fs');

test('free defence: pause at the decision and slow the breakout after recovery',()=>{
  let now=0,frame;
  const clock={document:{getElementById:()=>({dataset:{}})},visuals:{signalAt(){}},
    matchMedia:()=>({matches:false}),performance:{now:()=>now},
    requestAnimationFrame(fn){assert.ok(!frame);frame=fn;return 1},cancelAnimationFrame(){frame=null}};
  clock.window=clock;
  runInNewContext(readFileSync(require.resolve('../hockey/modes/defense.js'),'utf8'),clock);
  const tick=ms=>{now+=ms;const fn=frame;frame=null;fn(now)};
  const cues=[2.65,3,2.25,4.4,2.3,3,2.2,3.55,2.15,7.3,3,5.2,1.4];
  const exits=[3.1,5.1,4.2,6.3,4.7,5.1,4.2,4,5.1,9.5,5.1,6.6,5.1];
  for(const [seed,cue] of cues.entries()){
    let time,prompts=0,done=0;
    clock.showDefenseDemo=()=>({end:13,render(t){time=t}});
    const play=clock.Defense.open(seed,0,null,{free:true});
    play.approach(false,()=>prompts++);
    const start=time;
    tick(500);
    assert.ok(time>start&&time-start<=.06501,'no jump after stalled paint');
    for(let i=0;frame&&i<300;i++)tick(20);
    assert.equal(prompts,1);assert.equal(time,cue);assert.ok(!frame);
    now+=10000;
    play.finish(false,()=>done++);
    for(let i=0;frame&&i<1000;i++){
      const before=time;
      tick(20);
      assert.ok(time>before&&time-before<=.02601);
      if(before<exits[seed])assert.ok(Math.abs(time-before-.026)<1e-8);
      if(before>=exits[seed]+.5)assert.ok(Math.abs(time-Math.min(13,before+.0156))<1e-8);
    }
    assert.equal(time,13);assert.equal(done,1);
    play.approach(true,()=>prompts++);
    assert.equal(time,cue);assert.equal(prompts,2);assert.ok(!frame);
    play.approach(false,()=>prompts++);tick(16);play.cancel();
    assert.ok(!frame);assert.equal(prompts,2);
  }
});
