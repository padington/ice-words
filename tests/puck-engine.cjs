const test=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {runInNewContext}=require('node:vm');
const scope={};scope.window=scope;
for(const file of ['hockey/modes/attack','hockey/engine/puck-engine'])runInNewContext(readFileSync(require.resolve(`../${file}.js`),'utf8'),scope);
const {sample}=scope.PuckEngine;
test('free puck: identical rink distances regardless of frame rate, no reversal at either boundary',()=>{
  for(const [kind,phase] of Object.entries({pass:'receive',shot:'goal',block:'save',rebound:'receive'})){
    const from=[200,170],to=[755,110];
    for(const fps of [24,60,120]){
      const at=t=>sample(from,to,t,kind);
      assert.deepEqual(at(-1),at(0));assert.deepEqual(at(1.1),at(1));
      assert.equal(at(1).phase,phase);
      for(let i=0;i<fps;i++){
        const a=at(i/fps),b=at((i+1)/fps);
        assert.ok(Math.abs(Math.hypot(b.x-a.x,b.y-a.y)-Math.hypot(555,60)/fps)<1e-9);
        assert.equal(a.layer==='net',kind==='shot'&&a.x>=730);
      }
      assert.equal(at(0).z,0);assert.equal(at(1).z,0);
      assert.equal(at(.5).z,kind==='shot'?5:0);
    }
  }
});
test('actual route tickets: no goal on a wrap or first deflection; save is never masked',()=>{
  for(let force=0;force<9;force++)for(let seed=1;seed<=12;seed++){
    const g=scope.Attack.generate(-1,{version:2,force,seed,last:-1,finisher:0,previous:0});
    for(const event of g.turns){
      const final=event===g.turns.at(-1);
      const end=sample(event.p,event.q,1,final?'shot':event.shot?'block':'pass');
      assert.equal(end.layer==='net',final);
      if(final)assert.ok(end.x>730);
      if(event.shot&&!final){
        assert.equal(end.layer,'front');
        const start=sample(g.rebound.p,g.rebound.q,0,'rebound');
        assert.deepEqual([end.x,end.y],[start.x,start.y]);
      }
    }
  }
});

test('the leading rim can meet the post before the centre crosses the goal line',()=>{
  const rim=sample([700,162],[755,162],.5,'shot');
  assert.equal(rim.x,727.5);assert.equal(rim.phase,'shot');
  assert.equal(rim.layer,'field');assert.equal(rim.screen,true);
  for(const kind of ['pass','block','rebound']){
    assert.equal(sample([700,162],[755,162],.5,kind).screen,false);
  }
});

test('a pending coach shot is neither a goal nor a save; a shin block stays loose',()=>{
  const from=[284,136],to=[209,156];
  for(const [kind,end] of [['attempt','shot'],['deflect','block'],['block','save'],['shot','goal']]){
    assert.equal(sample(from,to,.5,kind).phase,'shot');
    assert.equal(sample(from,to,1,kind).phase,end);
  }
  const touch=scope.PuckEngine.touch(from,to,.8,.25);
  assert.deepEqual([touch.x,touch.y,touch.phase],[224,141,'carry']);
});

test('live defence reaches the exact goal phase on the last frame, not one frame earlier',()=>{
  for(const reduced of [false,true]){
    let frame,finished=0;
    const phases=[];
    const clock={document:{getElementById:()=>({dataset:{}})},visuals:{signalAt(){}},
      matchMedia:()=>({matches:reduced}),performance:{now:()=>0},cancelAnimationFrame(){},
      requestAnimationFrame(fn){frame=fn}};
    clock.window=clock;
    runInNewContext(readFileSync(require.resolve('../hockey/modes/defense.js'),'utf8'),clock);
    clock.showDefenseDemo=()=>({render(t,u){phases.push(sample([265,155],[46,109],u,'shot').phase)}});
    const play=clock.Defense.open(0,0);
    play.finish(true,()=>finished++);
    if(!reduced){
      frame(1049);
      assert.deepEqual(phases,['shot','shot']);
      assert.equal(finished,0);
      frame(1050);
    }
    assert.equal(finished,1);
    assert.equal(phases.at(-1),'goal');
    play.result(true);
    assert.equal(phases.at(-1),'goal','restored result agrees with live play');
  }
});
