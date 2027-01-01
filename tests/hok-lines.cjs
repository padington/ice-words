'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const lines = require('../hockey/match/hok-lines.js');
const {open,complete} = require('../championship/cup/cup-flow.js').coachFlow();
const extras = lines.ids.filter(lines.isSupport);

test('five skaters and a keeper each, without changing the model or the puck',()=>{
  const {frames} = open(1);
  for (const frame of frames) {
    const original = structuredClone(frame);
    const ice = lines.expand(frame);
    assert.deepEqual(frame,original);
    assert.deepEqual(ice,lines.expand(original));
    assert.equal(ice.puck,frame.puck);
    for (const [id,feet] of Object.entries(frame.players)) assert.deepEqual(ice.players[id],feet);
    assert.deepEqual(Object.keys(ice.players).map(Number),[...lines.ids].sort((a,b)=>a-b));
    for (const home of [true,false]) {
      const team = lines.ids.filter(id=>lines.isHome(id)===home);
      assert.equal(team.length,6);
      assert.ok(team.includes(home ? 1 : 31));
      assert.equal(team.filter(lines.isSupport).length,3);
    }
  }
});

function routes() {
  const pairs = new Map();
  for(let mask=0;mask<32;mask++) {
    let {state}=open(1), previous=state.ice;
    for(let index=0;index<5;index++) {
      const {frames,next}=complete(state,{period:1,index,wrong:!!(mask>>index&1),hint:false});
      for(const frame of frames) {
        pairs.set(JSON.stringify([previous,frame]),[previous,frame]);
        previous=frame;
      }
      state=next;
    }
  }
  return [...pairs.values()].map(pair=>pair.map(lines.expand));
}

test('support stays on the rink and clear at stops across all five-card periods',()=>{
  const moved = new Set();
  for(const [from,to] of routes()) for(const id of extras) {
    const [x,y]=to.players[id], [u,v]=from.players[id];
    assert.ok(x>=-50 && x<=850 && y>=68 && y<=254);
    if(Math.hypot(x-u,y-v)>30) moved.add(id);
    for(const other of lines.ids) if(other!==id) {
      const [p,q]=to.players[other];
      assert.ok(Math.hypot(x-p,y-q)>49,`${to.kind}: ${id} / ${other}`);
    }
  }
  assert.equal(moved.size,6);
});

test('pilot: the faceoff, draw and immediate steal leave the centres visible',()=>{
  const flow = require('../hockey/match/hok-flow.js').hokFlow();
  const start = flow.open(1);
  const draw = flow.complete(start,{period:1,index:0,wrong:false,hint:false}).next;
  for (const state of [start,draw,flow.steal(draw).next]) {
    const {players} = lines.expand(state.ice);
    for (const [wing,centre] of [[4,9],[5,8]]) {
      assert.ok(players[wing][1]-players[centre][1]>=80);
    }
  }
});

test('pilot: both flanks stay separated through passes, shots and resets',()=>{
  const flow = require('../hockey/match/hok-flow.js').hokFlow();
  const kinds = new Set();
  for (let seed=1;seed<=32;seed++) {
    let state = flow.open(1,undefined,seed);
    let from = lines.expand(state.ice);
    for (let index=0;index<20;index++) {
      const turn = flow.complete(state,{period:1,index,wrong:seed%3===0,hint:false});
      for (const frame of turn.frames) {
        kinds.add(frame.kind);
        const to = lines.expand(frame);
        for (const id of extras) {
          const [x,y]=to.players[id], [u,v]=from.players[id];
          assert.ok(x>=-50 && x<=850 && y>=68 && y<=254);
          for (const other of lines.ids) if (id!==other) {
            const [p,q]=to.players[other], [r,s]=from.players[other];
            for (const t of [.25,.5,.75,1]) {
              const gap = Math.hypot((x-p)*t+(u-r)*(1-t),(y-q)*t+(v-s)*(1-t));
              assert.ok(gap>45,`${frame.kind} ${id}/${other} gap ${gap} at ${t}`);
            }
          }
        }
        from=to;
      }
      state=turn.next;
    }
  }
  for (const kind of ['faceoff','draw','carry','pass','shot','post','miss','save','goal']) assert.ok(kinds.has(kind),kind);
});
