'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const lines=require('../hockey/match/hok-lines.js');
const cycle=require('../hockey/match/hok-cycle.js');
const flow=require('../hockey/match/hok-flow.js').hokFlow();

// Natural attacking entries, before choosing the shooting variation.
function* entries() {
  for(let seed=1;seed<=80;seed++)for(const wrong of [false,true]) {
    let state=flow.open(1,undefined,seed);
    for(let index=0;index<15;index++) {
      state=flow.complete(state,{period:1,index,wrong,hint:false}).next;
      const {ice}=state;
      if(!['pass','carry'].includes(ice.kind)||ice.players[7]||state.build<2)continue;
      if(ice.players[ice.puck.owner][0]!== (wrong?234:566))continue;
      yield lines.expand(ice);
      break;
    }
  }
}

const dist=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);

test('drill 5: pass back, show for the return, receive, advance; no automatic shot',()=>{
  const shirts=new Set();
  for(const ice of entries()) {
    const original=structuredClone(ice);
    const plan=cycle.open(ice);
    assert.ok(plan,JSON.stringify(ice));
    assert.deepEqual(ice,original);
    const {owner,point,direction:dir}=plan;
    shirts.add(owner);
    assert.equal(owner,ice.puck.owner);
    assert.equal(point,({4:9,9:4,8:5,5:8})[owner]);
    const restored=JSON.parse(JSON.stringify(plan));
    const frames=[0,1,2,3].map(i=>cycle.step(restored,i));
    assert.deepEqual(frames,plan.frames);
    assert.deepEqual(frames.map(f=>f.kind),['pass','carry','pass','carry']);
    assert.deepEqual(frames.map(f=>f.puck.owner),[point,point,owner,owner]);
    for(const f of frames) {
      assert.equal(f.possession,ice.possession);
      assert.equal(f.direction,dir);
      assert.equal(f.puck.anchor,'blade');
      assert.ok(f.hint.length>5);
    }
    const [back,show,receive,ready]=frames.map(f=>f.players);
    assert.ok((ice.players[owner][0]-back[point][0])*dir>=50);
    assert.equal(show[point][0]+32*dir,dir>0?571:229);
    assert.ok((show[owner][0]-back[owner][0])*dir>=15);
    assert.ok((receive[owner][0]-show[owner][0])*dir>0);
    assert.ok((ready[owner][0]-receive[owner][0])*dir>=20);
    assert.ok((ready[owner][0]+32*dir-(dir>0?654:146))*dir<0);
    for(const i of [-1,4,1.5])assert.equal(cycle.step(restored,i),null);
  }
  assert.deepEqual([...shirts].sort(),[4,5,8,9]);
});

test('twelve live roles keep spacing throughout; passing lanes and approach stay clear',()=>{
  for(const ice of entries()) {
    const {frames,direction:dir}=cycle.open(ice);
    const blade=f=>{const [x,y]=f.players[f.puck.owner];return [x+dir*32,y+3]};
    let prev=ice;
    for(const frame of frames) {
      assert.equal(Object.keys(frame.players).length,12);
      for(const id of lines.ids)assert.notDeepEqual(frame.players[id],prev.players[id]);
      for(let k=0;k<=20;k++) {
        const t=k/20, puck=mix(blade(prev),blade(frame),t);
        assert.ok(puck[0]>70 && puck[0]<730);
        const seen=[];
        for(const id of lines.ids) {
          const xy=mix(prev.players[id],frame.players[id],t);
          for(const other of seen)assert.ok(dist(xy,other)>=53.99);
          if(id!==prev.puck.owner && id!==frame.puck.owner)assert.ok(dist(xy,puck)>32);
          seen.push(xy);
        }
      }
      prev=frame;
    }
  }
});

test('honour the actual line, reject an obstructed glide or a missing participant',()=>{
  const ice=entries().next().value;
  const support=ice.players[2];
  support[0]+=3;
  const plan=cycle.open(ice);
  assert.equal(Math.abs(plan.frames[0].players[2][0]-support[0]),5);
  const blocked=structuredClone(ice);
  blocked.players[7]=[532,151];
  assert.equal(cycle.open(blocked),null);
  delete ice.players[7];
  assert.equal(cycle.open(ice),null);
  assert.equal(cycle.open(lines.expand(flow.open(1).ice)),null);
  assert.equal(cycle.step(null,0),null);
});
