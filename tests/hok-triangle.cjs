'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const attack=require('../hockey/modes/attack.js');
const triangle=require('../hockey/match/hok-triangle.js');
const lines=require('../hockey/match/hok-lines.js');
const flow=require('../hockey/match/hok-flow.js').hokFlow();
const draw=(wrong,seed=1)=>lines.expand(flow.complete(flow.open(1,undefined,seed),
  {period:1,index:0,wrong,hint:false}).next.ice);
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} != ${b}`);

// Compare the pilot to the original generator, not a second hand-built play.
test('Attack triangle: the generated roles, cuts, prompts and shot survive JSON',()=>{
  const seen=new Set();
  for(const wrong of [false,true])for(const seed of [1,7,17,86,1020562323,2987654321]){
    const ice=draw(wrong),original=structuredClone(ice);
    const plan=JSON.parse(JSON.stringify(triangle.open(ice,seed)));
    assert.ok(plan);
    assert.deepEqual(ice,original);
    assert.deepEqual(triangle.open(ice,seed),plan);
    const {shirts,ticket,owner,direction}=plan;
    const g=attack.triangle(ticket);
    assert.equal(g.k,1);assert.equal(g.n,3);
    const frames=[0,1,2,3].map(i=>triangle.step(plan,i));
    assert.deepEqual(frames.map(f=>f.kind),['pass','pass','pass','shot']);
    const receivers=frames.slice(0,3).map(f=>f.puck.owner);
    assert.equal(new Set(receivers).size,3);
    seen.add(receivers.join('-'));
    assert.equal(receivers[2],owner);assert.equal(owner,ice.puck.owner);
    assert.equal(direction,wrong?-1:1);
    for(let i=0;i<3;i++){
      const f=frames[i],turn=g.turns[i];
      assert.equal(shirts[turn.from],i?receivers[i-1]:owner);
      assert.equal(shirts[turn.to],receivers[i]);
      assert.equal(f.puck.anchor,'blade');assert.equal(f.possession,ice.possession);
      assert.ok(f.hint.includes(`№ ${receivers[i]}`));
      const shift=582-g.paths[g.carriers[0]](g.holds[3])[0];
      for(const role of [0,1]){
        const id=shirts[role], [x,y]=g.paths[role](g.holds[i+1]);
        near(f.players[id][0],wrong?800-x-shift:x+shift);near(f.players[id][1],y);
        if(i>0){
          const t=(g.holds[i]+g.holds[i+1])/2;
          const mid=triangle.path(frames[i-1],f,id,.5);
          near(mid[1],g.paths[role](t)[1]);
        }
      }
    }
    const shot=frames[3];
    assert.ok(g.turns[3].shot);
    assert.equal(shot.puck.owner,null);assert.equal(shot.puck.x,wrong?146:654);
    assert.equal(shot.puck.y,g.turns[3].q[1]<140?125:155);
    assert.deepEqual(shot.players,frames[2].players);
    assert.equal(shot.players[owner][0],wrong?218:582);
    assert.equal(triangle.step(plan,4),null);
  }
  assert.equal(seen.size,4);
});

test('actual draw → 12 continuous paths, including the loaded preview; no reset or player crossing',()=>{
  for(const wrong of [true,false])for(let seed=1;seed<=24;seed++){
    let from=draw(wrong,seed);
    const plan=triangle.open(from,(Math.imul(seed,1664525)+1013904223)>>>0);
    assert.ok(plan,`seed ${seed}`);
    for(const to of plan.frames){
      assert.equal(Object.keys(to.players).length,12);
      const preview={preview:.4,players:{}};
      for(const id of lines.ids){
        assert.deepEqual(to.triangle[id][0],from.players[id]);
        assert.notDeepEqual(to.players[id],from.players[id]);
        preview.players[id]=triangle.path(from,to,id,.4);
      }
      preview.players[from.puck.owner][0]-=10*plan.direction;
      preview.players[from.puck.owner][1]+=3;
      for(const source of [from,preview])for(let k=0;k<=24;k++){
        const seen=[];
        for(const id of lines.ids){
          const p=triangle.path(source,to,id,k/24),[x,y]=p;
          if(k===0)assert.deepEqual(p,source.players[id]);
          if(k===24)assert.deepEqual(p,to.players[id]);
          assert.ok(x>=-50&&x<=850&&y>=68&&y<=254);
          if(y>=92&&y<=188)assert.ok(x>70&&x<730);
          for(const [u,v] of seen)assert.ok(Math.hypot(x-u,y-v)>50);
          seen.push(p);
        }
      }
      from=to;
    }
  }
});

test('do not manufacture a puck, a missing role or an opening through a defender',()=>{
  assert.equal(triangle.open(lines.expand(flow.open(1).ice),1),null);
  const ice=draw(false);
  ice.players[8]=[...ice.players[9]];
  assert.equal(triangle.open(ice,17),null);
  delete ice.players[8];assert.equal(triangle.open(ice,17),null);
  assert.equal(triangle.step(null,0),null);
});
