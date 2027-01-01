'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const flow=require('../hockey/match/hok-flow').hokFlow();
const go=s=>flow.complete(s,{period:1,index:s.done,corrected:true,wrong:false,hint:false});
test('timer → #14 outlet: distinct passes and unchanged plan after reload',()=>{
  let exits=0;
  for(let seed=1;seed<=512;seed++){
    const draw=go(flow.open(1,undefined,seed)).next;
    const loss=flow.steal(draw).next;
    assert.equal(loss.done,draw.done);
    const recovery=go(loss).next;
    if(recovery.route!=='releasePass')continue;
    assert.equal(recovery.ice.puck.owner,4);
    let s=go(recovery).next;
    assert.equal(s.ice.kind,'pass');assert.equal(s.ice.puck.owner,9);
    const first=go(s);assert.equal(first.frames[0].kind,'pass');
    const route=first.next.route;
    if(seed===7)assert.equal(route,'switch');
    if(seed===16)assert.equal(route,'wall');
    const owners={wall:[7,9,9],switch:[3,4,9],cross:[4,4]}[route];
    for(const id of owners){
      const t=go(JSON.parse(JSON.stringify(s)));assert.deepEqual(t,go(s));
      assert.equal(t.next.route,route);assert.equal(t.next.ice.puck.owner,id);
      assert.equal(t.frames[0].kind,s.ice.puck.owner===id?'carry':'pass');
      assert.ok(flow.validRoute(t.next));s=t.next;
    }
    assert.equal(go(s).frames[0].kind,'shot');exits++;
  }
  assert.ok(exits>0);
});

for(const seed of [40,247])test(`timer ${seed}: do not start a return without the support pass`,()=>{
  let s=flow.open(1,undefined,seed);
  while(s.done<20){
    if(s.done===4){
      const loss=flow.steal(s);assert.equal(loss.next.done,4);s=loss.next;
    }
    const input={period:1,index:s.done,corrected:true,wrong:s.done<2,hint:false};
    const turn=flow.complete(JSON.parse(JSON.stringify(s)),input);
    assert.deepEqual(turn,flow.complete(s,input));
    s=turn.next;
    if(s.done===6){assert.equal(s.ice.kind,'pass');assert.equal(s.ice.puck.owner,seed===40?4:9)}
    if(s.build===1&&['wall','switch'].includes(s.route)){
      assert.equal(s.ice.kind,'pass');assert.ok([2,3,7].includes(s.ice.puck.owner));assert.ok([4,9].includes(s.back));
    }
    assert.ok(flow.validRoute(s));
  }
  assert.equal(s.ice.kind,'whistle');
});
