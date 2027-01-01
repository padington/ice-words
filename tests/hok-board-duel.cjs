'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const duel=require('../hockey/match/hok-board-duel.js');
const lines=require('../hockey/match/hok-lines.js');
const flow=require('../hockey/match/hok-flow.js').hokFlow();
const answer=(s,wrong)=>flow.complete(s,{period:s.period,index:s.done,wrong,hint:false}).next;
const distance=([x,y],[u,v])=>Math.hypot(x-u,y-v);

test('board duel: each card has one destination, never a shot or an automatic pickup',()=>{
  const start=flow.open(1);
  assert.equal(duel.open(lines.expand(start.ice)),null);
  assert.equal(duel.open(lines.expand(answer(start,true).ice)),null);
  const ice=lines.expand(answer(start,false).ice), original=structuredClone(ice);
  const plan=duel.open(ice);
  assert.ok(plan);
  assert.deepEqual(ice,original);
  const saved=JSON.parse(JSON.stringify(plan));
  for(const [index,kind] of ['shield','pin','loose','pickup'].entries()) {
    const move=duel.step(plan,index,true), miss=duel.step(plan,index,false);
    assert.equal(move.kind,kind);
    assert.equal(move.task,duel.task(index));
    assert.equal(move.puck.owner,index===2?null:9);
    assert.equal(move.direction,1);
    assert.equal(miss.kind,index===3?'pickup':'intercept');
    assert.equal(miss.puck.owner,8);
    assert.equal(miss.direction,-1);
    if(index<3) {
      assert.equal(miss.challenged,9);
      assert.deepEqual(miss.players,plan.pin);
    }
    assert.deepEqual(move,duel.step(saved,index,true));
  }
  assert.deepEqual(plan,saved);
  assert.equal(duel.step(plan,4,true),null);
  assert.equal(duel.step(null,0,true),null);
});

// Check both full motion and a timer interruption that starts halfway
// through a typed preview of the next move.
function blend(a,b,t) {
  return Object.fromEntries(lines.ids.map(id=>[id,a[id].map((v,i)=>v+t*(b[id][i]-v))]));
}
function gap(a,b,home,away) {
  let min=Infinity;
  for(let i=0;i<=16;i++) {
    const p=blend(a,b,i/16);
    for(const id of [home,away]) for(const other of lines.ids)
      if(other!==id) min=Math.min(min,distance(p[id],p[other]));
  }
  return min;
}

test('both boards: 12 shirts, reach on a timed steal and a contested loose puck',t=>{
  const sides=new Set();
  let min=Infinity,opened=0,eligible=0;
  for(let seed=1;seed<=32;seed++) {
    let state=flow.open(1,undefined,seed);
    for(let i=0;i<16;i++) {
      state=answer(state,seed%2===0 && i%3===1);
      const ice=lines.expand(state.ice), owner=ice.puck.owner;
      if(![4,9].includes(owner) || !['draw','carry','pass','pickup','intercept'].includes(ice.kind))continue;
      eligible++;
      const plan=duel.open(ice);
      if(!plan)continue;
      opened++;sides.add(owner);
      const {home,away,shield,pin,pickup,loose}=plan;
      assert.equal(home,owner);
      assert.equal(away,home===9?8:5);
      const inward=home===9?1:-1;
      assert.ok((shield[away][1]-shield[home][1])*inward>=40);
      assert.ok(home===9?pin[home][1]<=72:pin[home][1]>=246);
      assert.deepEqual(pin[away],[pin[home][0]+64,pin[home][1]]);
      assert.deepEqual(duel.step(plan,2,true).players,pin);
      assert.ok((loose.y-pin[home][1])*inward>34);
      for(const id of [home,away]) {
        const [x,y]=pickup[id];
        assert.deepEqual([x+(id===home?32:-32),y+3],[loose.x,loose.y]);
      }
      for(const to of [shield,pin,pickup]) {
        assert.deepEqual(Object.keys(to),Object.keys(ice.players));
        for(const id of lines.ids) if(id!==home && id!==away)assert.deepEqual(to[id],ice.players[id]);
      }
      for(const [a,b] of [[ice.players,shield],[shield,pin],[ice.players,pin],[pin,pickup],
        [blend(ice.players,shield,.48),pin]])min=Math.min(min,gap(a,b,home,away));
    }
  }
  t.diagnostic(`${opened}/${eligible} openings; minimum moving gap ${min}`);
  assert.deepEqual(sides,new Set([4,9]));
  assert.ok(min>=54-1e-8);
});
