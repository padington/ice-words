'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const f=require('../hockey/match/hok-flow').hokFlow();
const go=(s,wrong)=>f.complete(s,{period:s.period,index:s.done,wrong,hint:false,corrected:true});
const copy=s=>JSON.parse(JSON.stringify(s));
for(const [seed,done,shooter,marker,angle,release,loose] of [
  [299,6,8,9,70,[153.645,143.56],[338,160]],
  [205,6,5,4,-80,[153.645,143.56],[338,120]],
  [631,8,5,4,-80,[166.85,173.09],[238,120]],
  [252,8,8,9,65,[166.5,117.1],[210,160]]
])test(`left shot ${seed}: defender #${marker} closes the goalward lane before the rebound`,()=>{
  let s=f.open(1,undefined,seed);
  while(s.done<done)s=go(s,true).next;
  assert.equal(s.ice.kind,done===6?'deke':'pickup');assert.equal(s.ice.puck.owner,shooter);
  const saved=copy(s),t=go(s,false),miss=go(s,true);
  assert.deepEqual(s,saved);assert.deepEqual(go(copy(s),false),t);
  assert.deepEqual(t.frames.map(x=>x.kind),['block','rebound']);
  const [block,rebound]=t.frames;
  assert.equal(block.blocker,marker);assert.equal(block.blockAngle,angle);
  const {x,y}=block.puck,[u,v]=release;
  assert.ok(70<x&&x<u);assert.ok(Math.abs(v+(y-v)*(70-u)/(x-u)-140)<48);
  const feet=block.players[marker],start=s.ice.players[marker];
  assert.ok(Math.hypot(feet[0]-start[0],feet[1]-start[1])<53);
  for(const [id,p] of Object.entries(block.players))if(+id!==marker)
    assert.ok(Math.hypot(feet[0]-p[0],feet[1]-p[1])>=54,`overlap with #${id}`);
  assert.deepEqual(rebound.puck,{owner:null,x:loose[0],y:loose[1]});
  assert.equal(rebound.blockAngle,undefined);assert.equal(t.next.done,done+1);
  assert.deepEqual(t.next.score,s.score);assert.deepEqual(miss.next.score,s.score);
  assert.equal(miss.next.ice.kind,'shot');assert.equal(miss.next.ice.puck.x,146);
  assert.deepEqual(miss.next.ice.players,rebound.players);
  for(const wrong of [false,true]){
    const pick=go(copy(t.next),wrong);assert.equal(pick.next.ice.kind,'pickup');
    assert.equal(pick.next.done,done+2);assert.equal(pick.next.ice.possession,wrong?'away':'home');
    assert.deepEqual(go(pick.next,false),go(copy(pick.next),false));
  }
});

// The model keeps the support coordinates for the following possession.
// The approach from the projected pickup is measured in the browser.
for(const [seed,done,shooter,marker,hit] of [
  [114,9,5,4,[140,148]], [2773,10,8,9,[142,140]], [687,17,8,9,[142,140]]
])test(`second attempt after a saved or missed breakaway, seed ${seed}, answer ${done+1}`,()=>{
  let s=f.open(1,undefined,seed);
  while(s.done<done)s=go(s,true).next;
  assert.equal(s.ice.kind,'pickup');assert.equal(s.ice.puck.owner,shooter);
  assert.deepEqual(s.ice.players[shooter],[202,140]);assert.equal(s.ice.players[marker][0],270);
  const saved=copy(s),t=go(s,false),miss=go(s,true);
  assert.deepEqual(s,saved);assert.deepEqual(t,go(copy(s),false));
  assert.deepEqual(t.frames.map(x=>x.kind),['block','rebound']);
  const [block,rebound]=t.frames;
  assert.equal(block.blocker,marker);assert.equal(block.blockAngle,marker===9?70:-80);
  assert.deepEqual(block.puck,{owner:null,x:hit[0],y:hit[1]});
  assert.deepEqual(rebound.puck,{owner:null,x:338,y:marker===9?160:120});
  assert.equal(miss.next.ice.kind,'shot');assert.equal(miss.next.ice.puck.x,146);
  for(const next of [t.next,miss.next]){
    assert.equal(next.done,done+1);assert.deepEqual(next.score,s.score);
    assert.deepEqual(next.ice.players,s.ice.players);assert.ok(f.validRoute(next));
  }
  for(const wrong of [false,true]){
    const pick=go(copy(t.next),wrong).next;assert.equal(pick.ice.kind,'pickup');
    assert.equal(pick.ice.possession,wrong?'away':'home');assert.equal(pick.done,done+2);
    assert.deepEqual(go(copy(pick),false),go(pick,false));
  }
});

for(const [seed,marker,y] of [[299,9,68],[205,4,236]])
  test(`legacy breakaway ${seed}: restoring before or after the last cut keeps both outcomes`,()=>{
    let current=f.open(1,undefined,seed);
    for(let done=1;done<=6;done++){
      current=go(current,true).next;
      if(done<4)continue;
      const saved=copy(current);
      saved.plan.frames[2].players[marker]=[270,y];
      if(done===6)saved.ice.players[marker]=[270,y];
      let legacy=copy(saved),fresh=copy(current);
      while(legacy.done<6){
        assert.ok(f.validRoute(legacy));
        legacy=go(legacy,true).next;fresh=go(fresh,true).next;
      }
      assert.ok(f.validRoute(legacy));assert.deepEqual(legacy.ice.players[marker],[270,y]);
      for(const wrong of [false,true])assert.deepEqual(go(legacy,wrong),go(fresh,wrong));
    }
  });
