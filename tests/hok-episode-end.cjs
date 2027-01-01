'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const flow=require('../hockey/match/hok-flow.js').hokFlow(),drills=require('../training/exercises/drills.js').list;
const go=s=>flow.complete(s,{period:s.period,index:s.done,wrong:false,hint:false,corrected:true});
test('play the authored attack ending, including after a checkpoint, without a second outcome draw',()=>{
  const routes=new Set();
  for(const seed of [269,345,978,...Array.from({length:120},(_,i)=>i+1)]){
    let s=flow.open(1,undefined,seed);
    while(s.done<20){
      const t=go(s);
      if(t.frames[0].kind==='shot'&&t.frames[0].direction===1){
        routes.add(s.route);
        const restored=JSON.parse(JSON.stringify(s));
        assert.deepEqual(go(restored),t);
        if(s.route==='reboundPlay'){
          assert.equal(t.goal,null);
          assert.deepEqual(t.next.ice.puck,drills[9].steps[0].frames[1].puck);
          const pickup=go(t.next);assert.equal(pickup.next.ice.kind,'pickup');
          assert.equal(pickup.next.ice.puck.owner,drills[9].steps[1].frames[0].puck.owner);
          assert.equal(go(pickup.next).goal,'home');
        }else if(s.route==='keeperPlay'){
          assert.equal(t.goal,null);
          assert.deepEqual(t.next.ice.puck,drills[10].steps[0].frames[0].puck);
          assert.equal(flow.task(t.next),drills[10].steps[1].task);
          assert.deepEqual(go(t.next).frames[0].puck,drills[10].steps[1].frames[0].puck);
        }else{
          assert.equal(t.goal,'home');assert.equal(t.frames[1].kind,'goal');
          assert.ok(t.frames[1].puck.x>730);
        }
      }else assert.equal(t.goal,null);
      s=t.next;
    }
    assert.ok(s.score.home>0,`seed ${seed}`);
  }
  for(const route of ['wrap','point','triangle','corner','solo','reboundPlay','keeperPlay'])assert.ok(routes.has(route),route);
});
