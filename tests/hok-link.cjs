'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const flow=require('../hockey/match/hok-flow').hokFlow();
const answer=(s,wrong=false)=>flow.complete(s,{period:s.period,index:s.done,wrong,hint:false,corrected:true});
const restore=s=>JSON.parse(JSON.stringify(s));
function check(s,name){
  const pairs=name==='wall'?[[9,7],[7,9],[9,9]]:[[9,3],[3,4],[4,9]];
  assert.ok(s.done<=16);
  for(const [i,[sender,receiver]] of pairs.entries()){
    assert.equal(s.ice.puck.owner,sender);
    assert.equal(flow.task(restore(s)),flow.task(s));
    const t=answer(restore(s));assert.deepEqual(t,answer(s));
    assert.equal(t.frames.length,1);assert.equal(t.frames[0].kind,sender===receiver?'carry':'pass');
    s=t.next;
    assert.equal(s.route,name);assert.equal(s.build,i+1);assert.equal(s.ice.puck.owner,receiver);
    assert.equal(s.ice.puck.anchor,'blade');assert.equal(s.ice.possession,'home');
    assert.ok(flow.validRoute(s));assert.equal(Object.keys(s.ice.players).length,12);
  }
  assert.equal(answer(restore(s)).frames[0].kind,'shot');
}
for(const [seed,name] of [[6,'switch'],[9,'wall']])test(`14 → ${name}: real support, return and finish after reload`,()=>{
  let s=flow.open(1,undefined,seed);
  while(s.done<10)s=answer(s,s.done===7).next;
  assert.equal(s.plan.episode,14);assert.equal(s.ice.puck.owner,4);
  check(answer(s).next,name);
});
test('14: every selected wall and switch contains its actual passes, including near the whistle',()=>{
  let total=0,wall=0,cross=0;
  for(let seed=1;seed<=512;seed++){
    let s=flow.open(1,undefined,seed);
    while(s.done<20){
      const t=answer(s,s.ice.kind==='faceoff'&&s.done>0||s.ice.kind==='rebound');
      if(s.ice.fromFourteen){
        total++;const name=t.next.route;
        if(['wall','switch'].includes(name)){
          check(s,name);if(name==='wall')wall++;else cross++;
        }
      }
      s=t.next;
    }
    assert.equal(s.ice.kind,'whistle');
  }
  console.log({total,wall,cross});assert.ok(total>100&&wall>0&&cross>0);
});
