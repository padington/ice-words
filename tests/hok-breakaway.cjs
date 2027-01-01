'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const lines=require('../hockey/match/hok-lines.js');
const flow=require('../hockey/match/hok-flow.js').hokFlow();
const solo=require('../hockey/match/hok-breakaway.js');

// Walk real matches to find a clear shooting lane: some draws now take
// the long way around the net or stop in a board battle instead.
function entry(seed,wrong,wanted) {
  for(let n=seed;n<seed+120;n++){
    let state=flow.open(1,undefined,n);
    while(state.done<17){
      state=flow.complete(state,{period:1,index:state.done,wrong,hint:false}).next;
      if(!['pass','carry'].includes(state.ice.kind)||state.route==='wrap'||state.build<2)continue;
      const id=state.ice.puck.owner;
      if((!wanted||id===wanted)&&!state.ice.players[7]&&solo.open(lines.expand(state.ice)))return state;
    }
  }
  assert.fail('no shooting lane');
}

for(const [seed,home,away] of [[1,9,8],[4,4,5]]) {
  test(`episode 9: both goals, shirts ${home} and ${away}`,()=>{
    for(const wrong of [false,true]) {
      const state=entry(seed,wrong,wrong?away:home), ice=lines.expand(state.ice);
      const before=structuredClone(ice);
      const owner=wrong?away:home, dir=wrong?-1:1, goalie=wrong?1:31;
      const plan=JSON.parse(JSON.stringify(solo.open(ice)));
      assert.deepEqual(ice,before);
      assert.equal(plan.owner,owner);
      const frames=[0,1,2].map(index=>solo.step(plan,index));
      assert.deepEqual(frames.map(f=>f.kind),['fake','commit','deke']);
      assert.equal(solo.step(plan,3),null);
      const [load,bite,cut]=frames.map(f=>f.players);
      assert.ok(load[owner][1]>140 && bite[owner][1]<140);
      assert.deepEqual(cut[owner],[wrong?202:598,140]);
      assert.deepEqual(load[goalie],ice.players[goalie]);
      assert.deepEqual(bite[goalie],ice.players[goalie]);
      const sampler=require('../hockey/motion/solo-sampler.js');
      let previous=ice.players[owner];
      for(const f of frames){
        assert.deepEqual(solo.sample(f.solo,0).feet,previous);
        for(let j=0;j<=40;j++){
          const u=j/40,r=solo.sample(f.solo,u);
          const ref=sampler.sample('fake',r.p,{t:u,side:f.kind==='commit'?-1:1,shot:f.kind==='deke'});
          assert.deepEqual(r.skate,ref.skate);
          assert.deepEqual(r.keeper,ref.keeper);
          if(r.grip===1)assert.deepEqual(r.tip,ref.tip);
        }
        previous=f.players[owner];
      }
      assert.deepEqual(frames.map(f=>solo.sample(f.solo,1).p),[1.31,1.59,2]);
      for(const f of frames) {
        assert.deepEqual(f.puck,{owner,anchor:'blade'});
        assert.equal(f.direction,dir);
        assert.equal(f.possession,ice.possession);
        assert.equal(f.zone,ice.zone);
        assert.ok(f.hint.length>4);
      }
      const ready={...state,ice:frames[2],route:'solo',build:3,plan,finishRoute:null};
      const turn=flow.complete(ready,{period:1,index:ready.done,wrong,hint:false});
      assert.equal(turn.frames[0].kind,'shot');
      assert.equal(turn.frames[0].puck.x,wrong?146:654);
      assert.equal(turn.frames[0].puck.owner,null);
    }
  });
}

test('all twelve stay clear; sample the space between stops, including the blade and goal lines',()=>{
  for(let seed=1;seed<=100;seed++)for(const wrong of [true,false]) {
    const ice=lines.expand(entry(seed,wrong).ice);
    const plan=solo.open(ice);
    assert.ok(plan,`${seed} / ${wrong}`);
    let prev=ice.players;
    for(const {players,solo:segment} of plan.frames) {
      assert.equal(Object.keys(players).length,12);
      for(const id of lines.ids)if(id!==(wrong?1:31))assert.notDeepEqual(players[id],prev[id]);
      for(let k=0;k<=20;k++) {
        const t=k/20,progress=t*t*(3-2*t);
        const at=id=>id===plan.owner?solo.sample(segment,t).feet:
          prev[id].map((v,i)=>v+(players[id][i]-v)*progress);
        const [x,y]=at(plan.owner);
        const blade=x+32*plan.direction;
        assert.ok(blade>70 && blade<730);
        const seen=[];
        for(const id of lines.ids) {
          const [u,v]=at(id);
          if(id!==plan.owner)assert.ok(Math.hypot(u-blade,v-y)>=36);
          for(const [a,b] of seen)assert.ok(Math.hypot(u-a,v-b)>=49.99);
          if(v>=92 && v<=188)assert.ok(u>70 && u<730);
          seen.push([u,v]);
        }
      }
      prev=players;
    }
  }
});

test('no script for a draw, an unexpanded line, a loose puck or a blocked lane',()=>{
  assert.equal(solo.open(lines.expand(flow.open(1).ice)),null);
  const {ice}=entry(1,false);
  assert.equal(solo.open(ice),null);
  const full=lines.expand(ice);
  assert.equal(solo.open({...full,puck:{owner:null,x:600,y:100}}),null);
  // Defender cuts across the first segment even though both stops are clear.
  full.players[8]=[480,180];
  assert.equal(solo.open(full),null);
});
