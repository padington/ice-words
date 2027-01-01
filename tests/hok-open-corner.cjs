'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const corner=require('../hockey/match/hok-open-corner.js');
const lines=require('../hockey/match/hok-lines.js');
const slide=require('../hockey/match/hok-slide.js');
const flow=require('../hockey/match/hok-flow.js').hokFlow();

// Enter from a real, completed rush, not from a diagram of the desired play.
function* entries() {
  for(const wrong of [false,true])for(let seed=1;seed<=80;seed++) {
    let s=flow.open(1,undefined,seed);
    for(let index=0;index<15;index++) {
      s=flow.complete(s,{period:1,index,wrong,hint:false}).next;
      const {ice}=s;
      if(!['carry','pass'].includes(ice.kind)||ice.players[7]||s.build<2)continue;
      if(ice.players[ice.puck.owner][0]!== (wrong?234:566))continue;
      yield lines.expand(ice);
      break;
    }
  }
}

test('open corner: commit near, cross to the opposite blade, fire only on a third answer',()=>{
  const seen=new Set();
  for(const ice of entries()) {
    const before=structuredClone(ice);
    const plan=corner.open(ice);
    assert.ok(plan,JSON.stringify(ice));
    assert.deepEqual(ice,before);
    const {owner,receiver,direction:dir}=plan;
    seen.add(owner);
    const restored=JSON.parse(JSON.stringify(plan));
    const [draw,pass,shot]=[0,1,2].map(i=>corner.step(restored,i));
    assert.deepEqual([draw.kind,pass.kind,shot.kind],['commit','pass','shot']);
    assert.equal(owner,ice.puck.owner);
    assert.equal(receiver,({4:9,9:4,8:5,5:8})[owner]);
    assert.deepEqual(draw.puck,ice.puck);
    assert.deepEqual(pass.puck,{owner:receiver,anchor:'blade'});
    assert.equal(shot.oneTouch,true);
    assert.equal(shot.puck.owner,null);
    assert.equal(shot.puck.x,dir>0?654:146);
    assert.match(shot.hint,/в касание/);
    const keeper=dir>0?31:1, near=Math.sign(draw.players[owner][1]-140);
    assert.ok((draw.players[keeper][0]-ice.players[keeper][0])*dir<=-12);
    assert.ok((draw.players[keeper][1]-140)*near>=25);
    assert.ok((pass.players[keeper][1]-140)*near>=20);
    assert.ok((pass.players[receiver][0]-draw.players[owner][0])*dir>=45);
    assert.ok((draw.players[owner][1]-pass.players[receiver][1])*near>=80);
    assert.equal(pass.slide,-near);
    assert.equal(shot.slide,pass.slide);
    assert.deepEqual(slide.track(shot),shot);
    assert.equal(shot.players[keeper][1],pass.players[keeper][1]);
    assert.ok((shot.puck.y-140)*near<=-24);
    assert.ok((shot.puck.x-pass.players[receiver][0])*dir>32);
    assert.ok(Math.abs(shot.puck.y-shot.players[keeper][1])>=45);
    assert.equal(slide.path(shot,{kind:'save'},keeper,0)[1],pass.players[keeper][1]);
    for(const i of [-1,.5,3])assert.equal(corner.step(plan,i),null);
  }
  assert.deepEqual([...seen].sort(),[4,5,8,9]);
});

const mix=(a,b,t)=>a.map((v,i)=>v+t*(b[i]-v));
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
test('all twelve shirts travel; no crossing skaters, screens in the lane or hidden substitutions',()=>{
  for(const ice of entries()) {
    const {frames,direction:dir}=corner.open(ice);
    const tip=f=>{
      if(f.puck.owner===null)return [f.puck.x,f.puck.y];
      const [x,y]=f.players[f.puck.owner];
      return [x+32*dir,y+3];
    };
    let prev=ice;
    for(const f of frames) {
      assert.equal(Object.keys(f.players).length,12);
      for(const id of lines.ids)assert.notDeepEqual(f.players[id],prev.players[id]);
      for(let k=0;k<=24;k++) {
        const u=k/24,points=[],puck=mix(tip(prev),tip(f),u);
        for(const id of lines.ids) {
          const p=mix(prev.players[id],f.players[id],u);
          for(const q of points)assert.ok(dist(p,q)>=53.99);
          if(id!==prev.puck.owner&&id!==f.puck.owner)assert.ok(dist(p,puck)>=31.99);
          points.push(p);
        }
      }
      prev=f;
    }
  }
});

test('no open corner behind the net, on a recovery, without the opposite wing or with a blocked pass',()=>{
  const ice=entries().next().value;
  assert.equal(corner.open({...ice,rim:{k:2}}),null);
  assert.equal(corner.open({...ice,kind:'intercept'}),null);
  const {owner,receiver,direction,frames:[draw,pass]}=corner.open(ice);
  const blocked=structuredClone(ice);
  const [x,y]=mix(draw.players[owner],pass.players[receiver],.5);
  blocked.players[7]=[x+direction*32,y+3];
  assert.equal(corner.open(blocked),null);
  delete ice.players[receiver];
  assert.equal(corner.open(ice),null);
  assert.equal(corner.step(null,0),null);
});
