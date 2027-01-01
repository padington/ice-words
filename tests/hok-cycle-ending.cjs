'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const flow=require('../hockey/match/hok-flow').hokFlow();
const turn=s=>flow.complete(s,{period:1,index:s.done,corrected:true,hint:false,wrong:false});
function trace(seed,delay=false){
  const steps=[];let s=flow.open(1,undefined,seed);
  while(s.done<20){
    if(delay&&s.done===1)s=flow.steal(s).next;
    const saved=JSON.parse(JSON.stringify(s));
    assert.ok(flow.validRoute(saved));
    const t=turn(saved);assert.deepEqual(t,turn(s));
    const {frames,next}=t;
    assert.equal(next.done,s.done+1);
    steps.push([next.route,frames.map(f=>f.kind).join('/'),frames[0].puck.owner]);
    s=next;
  }
  assert.equal(turn(s),null);assert.equal(s.ice.kind,'whistle');
  return steps;
}
test('188: rebound is locked at the first pass; pickup and finish use the last two answers',()=>{
  assert.deepEqual(trace(188).slice(14),[
    ['reboundPlay','pass',4],['reboundPlay','pass',9],['reboundPlay','carry',9],
    [null,'shot/save/rebound',null],[null,'pickup',4],[null,'shot/goal/whistle',null]
  ]);
});
test('104: regain before the first pass cannot replace a later catch with a corner play',()=>{
  assert.deepEqual(trace(104,true).slice(2,7),[
    ['keeperPlay','pass',4],['keeperPlay','pass',9],['keeperPlay','carry',9],
    [null,'shot/save',null],[null,'pass',5]
  ]);
});
for(const seed of [586,1970,3934])test(`${seed}: decline an unreachable cycle before the first pass`,()=>{
  const [entry,next,shot]=trace(seed).slice(17);
  assert.ok(['rush','flank'].includes(entry[0]));assert.equal(entry[1],'carry');
  assert.equal(next[0],entry[0]);assert.equal(next[1],entry[0]==='rush'?'carry':'pass');
  assert.match(shot[1],/^shot\/.*\/whistle$/);
});
