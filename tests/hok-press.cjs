'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const flow=require('../hockey/match/hok-flow.js').hokFlow();
const lines=require('../hockey/match/hok-lines.js');
const press=require('../hockey/match/hok-press.js');
const answer=(s,wrong)=>flow.complete(s,{period:s.period,index:s.done,wrong,hint:false}).next;
const distance=([x,y],[u,v])=>Math.hypot(x-u,y-v);

test('one challenge per answer; only the fourth card awards possession',()=>{
  const start=flow.open(1);
  assert.equal(press.open(lines.expand(start.ice)),null);
  assert.equal(press.open(lines.expand(answer(start,false).ice)),null);
  const ice=lines.expand(answer(start,true).ice), copy=structuredClone(ice);
  const plan=press.open(ice);
  assert.deepEqual(ice,copy);
  assert.ok(plan);
  const saved=JSON.parse(JSON.stringify(plan));
  for (const [i,kind] of ['chase','close','loose','pickup'].entries()) {
    const frame=press.step(plan,i,true), miss=press.step(plan,i,false);
    assert.equal(frame.kind,kind);
    assert.equal(frame.task,press.task(i));
    assert.equal(frame.puck.owner,[8,8,null,9][i]);
    assert.equal(frame.direction,i<2?-1:1);
    assert.equal(miss.kind,i===3?'pickup':'carry');
    assert.equal(miss.puck.owner,8);
    assert.equal(miss.direction,-1);
    assert.deepEqual(frame,press.step(saved,i,true));
  }
  assert.deepEqual(plan,saved);
  assert.equal(press.step(plan,4,true),null);
});

// Sample independently of the planner's analytical closest approach.
function minimum(from,to) {
  let min=Infinity;
  for (let t=0;t<=16;t++) {
    const points=lines.ids.map(id=>from[id].map((v,i)=>v+(to[id][i]-v)*t/16));
    for (let i=0;i<points.length;i++) for(let j=0;j<i;j++)
      min=Math.min(min,distance(points[i],points[j]));
  }
  return min;
}

test('real away possessions: both wings, glide gaps and blade reach on either outcome',t=>{
  const wings=new Set(), kinds=new Set();
  let before=Infinity,during=Infinity,eligible=0,opened=0;
  for(let seed=1;seed<=32;seed++) {
    let state=flow.open(1,undefined,seed);
    for(let index=0;index<16;index++) {
      state=answer(state,seed%2===1||index%3!==1);
      const ice=lines.expand(state.ice), away=ice.puck.owner;
      const plan=press.open(ice);
      if (![5,8].includes(away)) { assert.equal(plan,null); continue; }
      eligible++;
      if (!plan) continue;
      opened++; wings.add(away); kinds.add(ice.kind);
      const home=away===8?9:4;
      let from=ice.players;
      before=Math.min(before,minimum(from,from));
      for(let i=0;i<4;i++) {
        for(const clean of [true,false]) {
          const {players}=press.step(plan,i,clean);
          assert.deepEqual(Object.keys(players),Object.keys(ice.players));
          for(const id of [1,31]) assert.deepEqual(players[id],ice.players[id]);
          during=Math.min(during,minimum(from,players));
        }
        from=press.step(plan,i,true).players;
      }
      const chase=press.step(plan,0,true).players, close=press.step(plan,1,true).players;
      assert.ok(chase[away][0]<ice.players[away][0]);
      assert.ok(distance(chase[away],chase[home])>=88);
      assert.deepEqual(close[away],[close[home][0]+64,close[home][1]]);
      const {puck}=press.step(plan,2,true);
      const target=[puck.x,puck.y];
      assert.ok(distance(target,[close[home][0]+32,close[home][1]+3])>=34);
      for (const clean of [true,false]) {
        const result=press.step(plan,3,clean), id=clean?home:away;
        assert.equal(result.puck.owner,id);
        const [x,y]=result.players[id];
        assert.deepEqual([x+(clean?32:-32),y+3],target);
      }
    }
  }
  t.diagnostic(`${opened}/${eligible} openings; minimum feet gap before ${before}, during ${during}; ${[...kinds]}`);
  assert.deepEqual(wings,new Set([5,8]));
  assert.ok(kinds.has('draw') && kinds.has('pass') && kinds.has('carry'));
  assert.ok(during>=54);
});
