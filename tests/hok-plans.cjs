'use strict';
// #153, comment 8233992096: + = clean, x = typo followed by a corrected word.
const test=require('node:test');
const assert=require('node:assert/strict');
const {hokFlow}=require('../hockey/match/hok-flow.js');
const restore=s=>JSON.parse(JSON.stringify(s));

// Resume every answer in a fresh model. Compare the actual movement and the
// entire next checkpoint, not just the displayed prompt or the route name.
function play(seed) {
  let flow=hokFlow(), state=flow.open(1,undefined,seed);
  function step(key='+') {
    const answer={period:state.period,index:state.done,wrong:key==='x',hint:false,corrected:true};
    const label=`seed ${seed}, answer ${state.done+1}`;
    const resumed=hokFlow(), saved=restore(state);
    assert.ok(resumed.validRoute(saved),label);
    const hint=flow.task(state);
    assert.equal(resumed.task(saved),hint,label);
    const expected=flow.complete(state,answer);
    const turn=resumed.complete(saved,answer);
    assert.deepEqual(turn,expected,label);
    assert.equal(turn.next.done,answer.index+1,label);
    assert.deepEqual(turn.next.ice,turn.frames.at(-1),label);
    state=turn.next;
    flow=resumed;
    return {...turn,hint};
  }
  return step;
}

for(const seed of [62,514])test(`flank ${seed}: carry, pass to #4 and finish without a board duel`,()=>{
  const step=play(seed);
  step();
  const {next:s}=step();
  assert.deepEqual([s.route,s.build,s.ice.kind,s.ice.puck.owner],['flank',1,'carry',9]);
  assert.deepEqual(s.ice.players[9],[466,100]);
  const pass=step();
  assert.equal(pass.frames[0].kind,'pass');
  assert.deepEqual(pass.next.ice.puck,{owner:4,anchor:'blade'});
  assert.ok(pass.next.ice.players[4][0]>s.ice.players[9][0]);
  assert.equal(pass.next.route,'flank');
  const finish=step();
  assert.equal(finish.frames[0].kind,'shot');
  assert.equal(finish.frames[0].direction,1);
  assert.equal(finish.next.route,null);
});

for(const seed of [7,8])test(`two on one ${seed}: xx+ closes the pass, then block before pickup`,()=>{
  const step=play(seed);
  step('x');step('x');
  const pair=step();
  assert.match(pair.hint,/два в одного/i);
  assert.deepEqual(pair.next.ice.puck,{owner:8,anchor:'blade'});
  assert.deepEqual(pair.next.ice.players[8],[234,86]);
  const block=step();
  assert.deepEqual(block.frames.map(f=>f.kind),['block','rebound']);
  for(const f of block.frames) {
    assert.equal(f.puck.owner,null);
    assert.equal(f.possession,null);
    assert.ok(Number.isFinite(f.puck.x)&&Number.isFinite(f.puck.y));
  }
  assert.notDeepEqual(block.frames[0].puck,block.frames[1].puck);
  const pickup=step();
  assert.equal(pickup.next.ice.kind,'pickup');
  assert.equal(pickup.next.ice.possession,'home');
});

test('seed 1: finish the last attack before the whistle without a 21st answer',()=>{
  const step=play(1), frames=[];
  let s;
  for(let i=1;i<=20;i++) {
    const turn=step();
    s=turn.next;
    frames.push(...turn.frames.map(f=>f.kind));
    assert.equal(frames.includes('whistle'),i===20);
    if(i===20) {
      assert.equal(turn.frames[0].kind,'shot');
      assert.equal(turn.frames[0].direction,1);
    }
  }
  assert.equal(s.done,20);
  assert.equal(s.ice.kind,'whistle');
  assert.equal(frames.filter(k=>k==='whistle').length,1);
  const lastDraw=frames.lastIndexOf('draw');
  assert.ok(lastDraw>=0 && frames.lastIndexOf('shot')>lastDraw,frames.join(' → '));
  assert.equal(s.route,null);
  assert.equal(s.plan,null);
  assert.equal(hokFlow().complete(restore(s),{period:1,index:20,wrong:false,hint:false,corrected:true}),null);
});
