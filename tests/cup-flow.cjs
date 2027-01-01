'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {open,complete} = require('../championship/cup/cup-flow.js').coachFlow();
const answer = (s, dirty=false) => ({period:s.period,index:s.done,wrong:dirty,hint:false});
const kinds = turn => turn.frames.map(f=>f.kind);

function periodTurns(pattern) {
  let {state}=open(1);
  return [...pattern].map(ch=>{
    const turn=complete(state,answer(state,ch==='-'));
    state=turn.next;
    return turn;
  });
}

test('two goals through neutral-zone recovery or a blocked counterattack',()=>{
  const clean=periodTurns('+++++');
  assert.deepEqual(clean.map(t=>t.goal),[null,'home',null,null,'home']);
  assert.deepEqual(kinds(clean[1]),['goal','faceoff','draw']);
  assert.deepEqual(kinds(clean[2]),['intercept']);
  assert.deepEqual(kinds(clean[4]),['goal','whistle']);
  const [,,danger,turn,fifth]=periodTurns('++-++');
  assert.equal(danger.next.ice.zone,'own');
  assert.equal(danger.next.prompt,'defend');
  assert.deepEqual(kinds(turn),['block','rebound','pickup','outlet','carry']);
  const [block,rebound,pickup,outlet,carry]=turn.frames;
  assert.equal(block.possession,null);
  assert.equal(rebound.possession,null);
  assert.equal(pickup.puck.owner,4);
  assert.deepEqual(pickup.players[4],[rebound.puck.x-36,rebound.puck.y-3]);
  assert.deepEqual(outlet.players[4],pickup.players[4]);
  assert.equal(outlet.puck.owner,9);
  assert.deepEqual(carry.puck,outlet.puck);
  assert.equal(turn.next.prompt,'attack');
  assert.deepEqual(fifth.next.score,{home:2,away:0});
});

test('rival-zone mistake loses the puck, not a goal; recovery gives another chance',()=>{
  const [pass,loss,recovery,goal]=periodTurns('+-++');
  assert.equal(pass.next.ice.zone,'rival');
  assert.deepEqual(kinds(loss),['intercept']);
  assert.equal(loss.next.ice.possession,'away');
  assert.equal(loss.next.ice.zone,'rival');
  assert.equal(loss.goal,null);
  assert.equal(recovery.next.ice.possession,'home');
  assert.equal(goal.goal,'home');
  const fifth=periodTurns('++++-')[4];
  assert.equal(fifth.goal,null);
  assert.deepEqual(fifth.next.score,{home:1,away:0});
});

test('danger, shot in flight, then either save or goal; no automatic cascade',()=>{
  const [loss,shot,save]=periodTurns('--+');
  assert.deepEqual(kinds(loss),['intercept','carry']);
  assert.equal(loss.next.ice.zone,'own');
  assert.deepEqual(kinds(shot),['shot']);
  assert.equal(shot.next.ice.possession,null);
  assert.equal(shot.next.prompt,'defend');
  assert.deepEqual(shot.next.score,{home:0,away:0});
  assert.deepEqual(kinds(save),['save','outlet','carry']);
  assert.equal(save.next.prompt,'attack');
  const conceded=periodTurns('---')[2];
  assert.deepEqual(kinds(conceded),['goal','faceoff','draw']);
  assert.equal(conceded.goal,'away');
  assert.equal(conceded.next.ice.puck.owner,9);
});

test('all 32 periods: score parity, stable roster, restart only on goals, replay and duplicate guard',()=>{
  for(let mask=0;mask<32;mask++){
    const prior={home:1,away:2};
    let {state} = open(2,prior);
    // Bits from low to high = non-independent answers 1..5.
    const totals = ('20 10 10 10 20 10 00 11 10 10 00 00 10 00 00 01 '+
      '10 10 10 00 10 00 00 01 10 10 00 00 11 00 00 01').split(' ');
    for(let i=0;i<5;i++){
      const dirty = !!(mask & (1<<i));

      const event = {...answer(state,dirty && i%2===0),hint:dirty};
      const original = JSON.stringify(state);
      const turn = complete(state,event);
      assert.equal(JSON.stringify(state),original);
      const {next,frames,goal} = turn;
      assert.deepEqual(next.faults,dirty?[...state.faults,i]:state.faults);
      assert.deepEqual(turn,complete(state,answer(state,dirty)));
      assert.equal(next.score.home,state.score.home+Number(goal==='home'));
      assert.equal(next.score.away,state.score.away+Number(goal==='away'));
      const goals = kinds(turn).filter(k=>k==='goal').length;
      assert.equal(goals,Number(!!goal));
      assert.equal(goals,next.score.home+next.score.away-state.score.home-state.score.away);
      assert.equal(kinds(turn).includes('whistle'),i===4);
      assert.equal(kinds(turn).includes('faceoff'),!!goal && i<4);
      for(const [j,f] of frames.entries()){
        assert.deepEqual(Object.keys(f.players),['1','4','5','8','9','31']);
        assert.notDeepEqual(f,j ? frames[j-1] : state.ice);
        assert.equal(f.players[1][0],94);
        assert.equal(f.players[31][0],706);
        if(f.kind==='goal') assert.equal(f.puck.x,f.direction>0?754:46);
        const feet=Object.values(f.players);
        for(const [k,[x,y]] of feet.entries()){
          for(const [a,b] of feet.slice(k+1)) assert.ok(Math.hypot(x-a,y-b)>=72,JSON.stringify(f));
        }
        if(f.kind==='faceoff') assert.equal(frames[j-1].kind,'goal');
        if(f.puck.owner===null) assert.ok(Number.isFinite(f.puck.x+f.puck.y));
        else assert.ok(f.players[f.puck.owner]);
        if(f.kind==='goal') assert.equal(f.direction,goal==='home'?1:-1);
      }
      const saved=JSON.parse(JSON.stringify({done:next.done,faults:next.faults,score:next.score}));
      const resume=open(2,prior,saved);
      assert.deepEqual(resume,{state:next,frames:[]});
      assert.equal(complete(resume.state,event),null);
      state=resume.state;
    }
    assert.equal(String(state.score.home-1)+String(state.score.away-2),totals[mask]);
    assert.equal(complete(state,answer(state)),null);
    assert.equal(state.prompt,null);
  }
});

test('3×5: one clean period, one shutout loss, one draw; no scoring from partial input',()=>{
  let prior;
  for(const period of [1,2,3]){
    let {state}=open(period,prior);
    assert.equal(complete(state,{period:period-1,index:0,wrong:false,hint:false}),null);
    for(let i=0;i<5;i++){
      const dirty=period===2 || (period===3 && i<3);
      if(dirty) {
        const draft=open(period,prior,{done:i,faults:[...state.faults,i,i],typed:'a'});
        assert.deepEqual(draft.state,state);
      }
      const turn=complete(state,answer(state,dirty));
      state=turn.next;
    }
    prior=state.score;
    assert.deepEqual(prior,[null,{home:2,away:0},{home:2,away:1},{home:3,away:2}][period]);
  }
});

test('reject invalid boundaries and incomplete events',()=>{
  for(const p of [0,4,1.5]) assert.throws(()=>open(p),RangeError);
  for(const done of [-1,6,0.5]) assert.throws(()=>open(1,undefined,{done,faults:[]}),RangeError);
  for(const faults of [null,[-1],[3],[0.5]]) assert.throws(()=>open(1,undefined,{done:2,faults}),RangeError);
  const {state}=open(1);
  assert.equal(complete(state,{period:1,index:0}),null);
  assert.equal(complete(state,{...answer(state),index:1}),null);
});

test('3×7: play through the seventh answer, restore every outcome, no scripted shootout',()=>{
  const long=require('../championship/cup/cup-flow.js').coachFlow(7);
  for(let mask=0;mask<128;mask++){
    let {state}=long.open(3);
    for(let index=0;index<7;index++){
      const turn=long.complete(state,answer(state,Boolean(mask&(1<<index))));
      assert.equal(kinds(turn).includes('whistle'),index===6);
      if(index<4)assert.deepEqual(turn,complete(state,answer(state,Boolean(mask&(1<<index)))));
      state=turn.next;
      assert.deepEqual(long.open(3,undefined,state).state,state);
    }
    assert.equal(state.prompt,null);
  }
});
