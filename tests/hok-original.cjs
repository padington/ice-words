'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const f=require('../hockey/match/hok-flow.js').hokFlow();
const answer=(s,wrong)=>f.complete(s,{period:1,index:s.done,wrong,hint:false,corrected:true});
test('original attacks: one action per answer, three different receivers, open corner on the far side',()=>{
  const seen=new Set();
  for(const wrong of [false,true])for(let seed=1;seed<=48;seed++){
    let state=f.open(1,undefined,seed);
    while(state.done<20){
      const t=answer(state,wrong),s=t.next;
      assert.ok(f.validRoute(s));
      if(['triangle','corner'].includes(s.route)&&s.build===1){
        seen.add(s.route+':'+s.ice.direction);
        const triangle=s.route==='triangle';
        const owners=new Set([s.ice.puck.owner]);
        let replay=JSON.parse(JSON.stringify(s));
        for(let i=1;i<(triangle?3:2);i++){
          const pass=answer(replay,wrong);
          assert.equal(pass.frames.length,1);assert.equal(pass.frames[0].kind,'pass');
          replay=pass.next;owners.add(replay.ice.puck.owner);
        }
        assert.equal(owners.size,triangle?3:2);
        const shot=answer(replay,wrong);
        assert.equal(shot.frames[0].kind,'shot');assert.equal(shot.next.plan,null);
        if(!triangle){
          assert.equal(shot.frames[0].oneTouch,true);
          const goal=shot.frames.find(fr=>fr.kind==='goal');
          if(goal)assert.equal(Math.sign(goal.puck.y-140),shot.frames[0].slide);
        }
      }
      state=s;
    }
  }
  assert.equal(seen.size,4);
});
