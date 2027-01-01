'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const flow=require('../hockey/match/hok-flow').hokFlow();
const go=s=>flow.complete(s,{period:1,index:s.done,corrected:true,wrong:false,hint:false});
const copy=s=>JSON.parse(JSON.stringify(s));
test('same centre loss can start a full attack or an immediate check, without consuming the card',()=>{
  const cases=[[3,null,['intercept']],[1,14,['carry','intercept','pass']],[7,20,['carry','shot/save','outlet']]];
  let spot;
  for(const [seed,episode,steps] of cases){
    const draw=go(flow.open(1,undefined,seed)).next;
    const loss=flow.steal(draw);
    assert.deepEqual(flow.steal(copy(draw)),loss);
    let s=loss.next;
    spot??=s.ice;assert.deepEqual(s.ice,spot);
    assert.equal(s.done,1);assert.equal(s.seed,draw.seed);
    assert.equal(s.plan?.episode??null,episode);assert.equal(s.build,0);
    for(const [i,kinds] of steps.entries()){
      assert.ok(flow.validRoute(s));assert.equal(flow.steal(s),null);
      const restored=copy(s);
      assert.equal(flow.task(restored),flow.task(s));
      const turn=go(restored);assert.deepEqual(turn,go(s));
      assert.equal(turn.frames.map(f=>f.kind).join('/'),kinds);
      assert.equal(turn.goal,null);s=turn.next;assert.equal(s.done,i+2);
      if(!i&&episode)assert.equal(s.ice.possession,'away');
    }
    assert.equal(s.ice.possession,'home');assert.equal(s.plan,null);
    assert.equal(s.immune,true);assert.equal(flow.steal(s),null);
  }
});
