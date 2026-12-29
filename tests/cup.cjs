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

test('friendly keeps original ids, deals the full vocabulary and avoids back-to-back repeats',()=>{
  const {friendlyPool,friendlyDraw}=require('../cup.js');
  const context={};context.window=context;
  require('node:vm').runInNewContext(require('node:fs').readFileSync(require.resolve('../topics.js'),'utf8'),context);
  const pool=friendlyPool(context.topics),answers=pool.map(c=>c[1]);
  assert.deepEqual(answers.slice(0,16),[...context.topics[2].items,...context.topics[3].items].filter(c=>!c[1].includes(' ')).map(c=>c[1]));
  assert.equal(new Set(answers).size,124);
  let prev=null;const seen=[];
  for(let i=0;i<80;i++){
    const hand=friendlyDraw(pool.length,prev,a=>a.reverse());
    assert.equal(new Set(hand.ids).size,5);
    assert.ok(hand.ids.every(n=>!prev?.ids.includes(n)));
    seen.push(...hand.ids);prev=hand;
  }
  assert.equal(new Set(seen.slice(0,124)).size,124);
});

test('friendly favors practice without repeating the last five or losing a deck tail',()=>{
  const {friendlyDraw}=require('../cup.js');
  const first=friendlyDraw(124,null,a=>a,[25,26,27,28,29]);
  assert.deepEqual(first.ids,[25,26,27,28,29]);
  let hand=first;const all=[...hand.ids];
  for(let i=0;i<70;i++){
    const next=friendlyDraw(124,hand,a=>a,[...hand.ids,100,30,40,50,60,70]);
    assert.equal(new Set([...hand.ids,...next.ids]).size,10);
    if(!i)assert.deepEqual(next.ids,[100,30,40,50,60]);
    all.push(...next.ids);hand=next;
  }
  assert.equal(new Set(all.slice(0,124)).size,124);
});
