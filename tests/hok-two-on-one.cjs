'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {open,step} = require('../hockey/match/hok-two-on-one.js');
const lines = require('../hockey/match/hok-lines.js');
const flow = require('../hockey/match/hok-flow.js').hokFlow();
const draw = flow.complete(flow.open(1),{period:1,index:0,wrong:true,hint:false}).next;
const ice = lines.expand(draw.ice);

test('only an approaching away pair with a full lineup can start',()=>{
  for (const input of [null,draw.ice,{...ice,possession:'home'},
    ...[null,31,12,9].map(owner=>({...ice,puck:{owner}})),
    ...[234,451,NaN].map(x=>({...ice,players:{...ice.players,8:[x,120]}}))]) {
    assert.equal(open(input),null);
  }
  assert.equal(step(open(ice),1,true),null);
});

for (const carrier of [8,5]) test(`two on one from #${carrier}: close lane or allow pass`,()=>{
  const start = {...ice,puck:{owner:carrier,anchor:'blade'}};
  const before = structuredClone(start);
  const plan = open(start);
  const saved = structuredClone(plan);
  const receiver = carrier === 8 ? 5 : 8;
  assert.equal(plan.receiver,receiver);
  for (const clean of [true,false]) {
    const frame = step(plan,0,clean);
    assert.equal(frame.kind,clean ? 'carry' : 'pass');
    assert.deepEqual(frame.puck,{owner:clean ? carrier : receiver,anchor:'blade'});
    assert.equal(frame.direction,-1);
    assert.equal(frame.zone,'own');
    assert.equal(frame.possession,'away');
    assert.equal(frame.players[frame.puck.owner][0] <= 234,true);
    assert.equal(Object.keys(frame.players).length,12);
    for (const id of lines.ids) {
      const [x,y] = frame.players[id];
      for (const other of lines.ids) if (id !== other) {
        const [u,v] = frame.players[other];
        assert.ok(Math.hypot(x-u,y-v)>49);
      }
    }
    assert.equal(flow.task({...draw,ice:frame,build:2}),'Заблокируй бросок');
  }
  assert.deepEqual(start,before);
  assert.deepEqual(plan,saved);
});
