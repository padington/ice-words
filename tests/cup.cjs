const test = require('node:test');
const assert = require('node:assert/strict');
const {cupScore, validCup} = require('../cup.js');

test('Friendly: two clean answers suffice, goal only after shot', () => {
  assert.equal(cupScore(2,new Set()).home,0);
  for (const i of [0,1,2]) assert.equal(cupScore(3,new Set([i])).home,1);
  assert.deepEqual(cupScore(5,new Set()),{clean:3,home:1,away:0});
  assert.deepEqual(cupScore(5,new Set([0,2])),{clean:1,home:0,away:0});
});

test('Defence: at most one goal per completed save, even across a reload', () => {
  const faults = new Set([3,3,4]);
  for (const done of [3,4,5]) {
    const state = JSON.parse(JSON.stringify({ids:[4,2,6,1,0], done, faults:[...faults].filter(i=>i<=done)}));
    assert.ok(validCup(state,7));
    assert.equal(cupScore(state.done,new Set(state.faults)).away,done-3);
  }
});

test('Malformed checkpoints cannot supply arena cards or future faults', () => {
  const base = {ids:[0,1,2,3,4],done:2,faults:[]};
  for (const patch of [{done:6},{faults:[3]},{ids:[0,1,2,3,8]},{ids:null}])
    assert.equal(validCup({...base,...patch},5),false);
});
