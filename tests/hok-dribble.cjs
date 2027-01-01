const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {runInNewContext} = require('node:vm');
const HokLines = require('../hockey/match/hok-lines.js');
const scope = {HokLines};
scope.window = scope;
for (const file of ['hockey/motion/puck-moves','hockey/engine/puck-engine','hockey/match/hok-dribble']) {
  runInNewContext(readFileSync(require.resolve(`../${file}.js`),'utf8'),scope);
}
const {HokDribble:d,PuckMoves} = scope;

function carry(dir=1,gap=130,y=140) {
  const owner = dir===1 ? 9 : 8, rival = dir===1 ? 8 : 9;
  const players = Object.fromEntries(HokLines.ids.map(id=>[id,[100,120]]));
  players[owner] = [400,y];
  players[rival] = [400+dir*gap,y+1];
  const from = {players,puck:{owner,anchor:'blade'}};
  const to = {...from,kind:'carry',players:{...players,[owner]:[400+dir*100,y]}};
  return [from,to];
}

test('speed and closest opponent select the existing team touch, pressure wins',()=>{
  for (const dir of [1,-1]) {
    assert.equal(d.plan(...carry(dir),510).kind,'long');
    assert.equal(d.plan(...carry(dir),900).kind,'short');
    assert.equal(d.plan(...carry(dir,85),510).kind,'short');
    assert.equal(d.plan(...carry(dir,55),510).kind,'cross');
    assert.equal(d.plan(...carry(dir),510,true).kind,'cross');
    const [a,b] = carry(dir);
    a.players[dir===1?12:7] = [400,125];
    assert.equal(d.plan(a,b,510).side,1);
    assert.equal(d.plan(a,b,510).kind,'cross');
    assert.equal(d.plan(...carry(dir,45,48),510).side,1);
    assert.equal(d.plan(...carry(dir,45,250),510).side,-1);
  }
});

test('a late last letter does not shorten the route or change touch selection',()=>{
  const [from,to] = carry();
  const preview = {...from,launch:from.players,players:{...from.players,9:[446,140]}};
  const plan = d.plan(preview,to,510);
  assert.equal(plan.kind,'long');
  assert.deepEqual(plan,d.plan(from,to,510));
  const puck = d.contact(d.sample(plan,0),[478,143],[532,143]);
  assert.equal(puck.x,478);
});

test('only same-owner blade carries; no wrap, pass, loose puck or save',()=>{
  const [a,b] = carry();
  for (const change of [{kind:'pass'},{rim:{k:2}},{puck:{owner:4,anchor:'blade'}},
    {puck:{owner:null}},{puck:{owner:9,anchor:'mitt'}}]) {
    assert.equal(d.plan(a,{...b,...change},510),null);
  }
});

test('seekable mirrored contacts use the visible start, glide forward and settle at the live blade',()=>{
  for (const dir of [1,-1]) for (const duration of [510,900]) for (const pressure of [true,false]) {
    const plan = d.plan(...carry(dir),duration,pressure);
    const start = [400+dir*32.5,143.8], end = [400+dir*132.5,153.8];
    const at = t=>d.contact(d.sample(plan,t),start,end);
    assert.deepEqual([at(0).x,at(0).y],start);
    assert.deepEqual([at(1).x,at(1).y],end);
    assert.equal(at(.5).phase,'carry');
    const middle = at(.5);
    if (pressure) {
      assert.equal(middle.y,148.8-10);
      assert.ok(Math.abs(at(.49999).x-at(.50001).x)<.01);
      assert.ok(Math.abs(at(.49999).y-at(.50001).y)<.01);
    } else {
      const move = PuckMoves[plan.kind](.5);
      assert.equal(middle.x,start[0]+dir*100*move.slide);
      assert.equal(middle.y,148.8);
    }
    for (let i=1;i<=120;i++) assert.ok(dir*(at(i/120).x-at((i-1)/120).x)>=0);
    assert.deepEqual(at(.5),middle);
    const rest = {stick:'rotate(2deg)',core:'rotate(4deg)',head:'rotate(-3deg)',foot:'translateX(2px)'};
    for (const t of [0,1,.18]) {
      const parts = {...rest};
      d.pose(parts,d.sample(plan,t));
      if (t===.18) {
        assert.ok(parts.stick.startsWith(rest.stick+' translate('));
        assert.notEqual(parts.core,rest.core);
        assert.equal(parts.foot,rest.foot);
      } else assert.deepEqual(parts,rest);
    }
  }
});

test('partial words reuse the visible grip, shelter away from pressure and stay bounded',()=>{
  for(const dir of [-1,1]){
    const [from,to]=carry(dir,130);
    const beat=(i,pressure=false)=>d.handling(from,to.players,i/20,i,pressure,50*i);
    from.hand=beat(1)(.58);
    assert.equal(from.hand.x,4);
    const quick=beat(2);
    for(const key of ['x','y','roll','weight'])assert.equal(quick(0)[key],from.hand[key]);
    assert.equal(quick(.58).x,-10);
    const shield=beat(2,true);
    assert.equal(shield(.58).x,-6);assert.equal(shield(.58).y,-10);
    for(let i=2;i<20;i++){
      from.hand=beat(i,true)(.32);
      assert.ok(from.hand.x>=-6&&Math.abs(from.hand.y)<=10);
    }
    const erase=beat(0)(1);
    for(const key of ['x','y','roll','weight'])assert.equal(Math.abs(erase[key]),0);
  }
});
