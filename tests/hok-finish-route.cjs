'use strict';
// #160 (2–3): commit the continuation on entry, not just before the shot.
const test=require('node:test');
const assert=require('node:assert/strict');
const {hokFlow}=require('../hockey/match/hok-flow.js');
const flow=hokFlow();
const phases={
  shoot:['shot'], solo:['fake','commit','deke','shot'],
  point:['pass','carry','pass','carry','shot'], corner:['commit','pass','shot']
};
const copy=s=>JSON.parse(JSON.stringify(s));
const answer=(s,wrong=false)=>({period:s.period,index:s.done,wrong,hint:false,corrected:true});
const go=(s,wrong=false)=>flow.complete(s,answer(s,wrong));
function resume(s,label) {
  const saved=copy(s), fresh=hokFlow();
  assert.ok(fresh.validRoute(saved),label);
  assert.equal(fresh.task(saved),flow.task(s),label);
  const turn=fresh.complete(saved,answer(saved));
  assert.deepEqual(turn,go(s),label);
  return turn;
}

function check(entry,seed) {
  const {route,finishRoute}=entry;
  const label=`seed ${seed}, ${route}.1 on word ${entry.done} → ${finishRoute}`;
  assert.ok(Object.hasOwn(phases,finishRoute),label);
  assert.equal(entry.ice.kind,route==='rush'?'carry':'pass',label);
  const approach=resume(entry,label);
  assert.equal(approach.frames[0].kind,'carry',label);
  assert.equal(approach.frames[0].puck.owner,entry.ice.puck.owner,label);
  let s=approach.next;
  assert.equal(s.route,route,label);
  assert.equal(s.build,2,label);
  assert.equal(s.finishRoute,finishRoute,label);
  assert.ok(s.done+phases[finishRoute].length<=20,label);
  // Inspect the first actual action at the switch, then all remaining beats.
  // A matching name with an extra pass or a missing release is not enough.
  for(const kind of phases[finishRoute]) {
    const turn=resume(s,label);
    const frame=turn.frames[0];
    assert.equal(frame.kind,kind,label);
    assert.equal(frame.direction,1,label);
    if(kind==='shot') {
      assert.equal(frame.puck.owner,null,label);
      assert.ok(turn.frames.some(f=>f.kind==='goal'||f.kind==='save'),label);
    } else {
      assert.equal(turn.next.route,finishRoute,label);
      assert.equal(frame.possession,'home',label);
      assert.equal(frame.puck.anchor,'blade',label);
      if(kind==='pass')assert.notEqual(frame.puck.owner,s.ice.puck.owner,label);
      else assert.equal(frame.puck.owner,s.ice.puck.owner,label);
    }
    s=turn.next;
  }
}

for(const seed of [33,183,321])test(`seed ${seed}: cross at the same spot follows its own saved finish`,()=>{
  const draw=go(flow.open(1,undefined,seed)).next;
  const entry=go(draw).next;
  assert.equal(entry.route,'cross');
  const second=resume(entry,`seed ${seed}`).next;
  assert.equal(second.ice.puck.owner,4);
  assert.deepEqual(second.ice.players[4],[566,179]);
  check(entry,seed);
});

test('512 seeds: all clean rush/cross entries, repeat faceoffs and drill 14 exits survive reload',t=>{
  const seen=new Set();
  let first=0,later=0,linked=0;
  for(let seed=1;seed<=512;seed++)for(const defence of [false,true]) {
    let s=flow.open(1,undefined,seed);
    while(s.done<20) {
      const wrong=defence&&((s.ice.kind==='faceoff'&&s.done>0)||s.ice.kind==='rebound');
      const {next}=go(s,wrong);
      if((!defence||s.ice.fromFourteen)&&next.ice.possession==='home'&&
          next.build===1&&['rush','cross'].includes(next.route)) {
        check(next,seed);
        if(s.ice.fromFourteen)linked++;
        else if(s.ice.kind==='draw') {
          if(s.done===1)first++;else later++;
        }
        seen.add(next.finishRoute);
      }
      s=next;
    }
  }
  t.diagnostic(JSON.stringify({first,later,linked,finishes:[...seen]}));
  assert.ok(first>0&&later>0&&linked>0);
  assert.deepEqual(seen,new Set(Object.keys(phases)));
});

test('legacy snapshot without finishRoute and an opposing rush still resume',()=>{
  const entry=go(go(flow.open(1,undefined,183)).next).next;
  const old=copy(entry);
  delete old.finishRoute;
  const second=resume(old,'legacy cross').next;
  assert.equal(second.ice.kind,'carry');
  assert.equal(resume(second,'legacy cross.2').frames[0].kind,'shot');
  const away=go(go(flow.open(1,undefined,1),true).next,true).next;
  assert.equal(away.ice.possession,'away');
  assert.equal(away.route,'rush');
  const reply=resume(away,'defending against the rush');
  assert.notEqual(reply.frames[0].kind,'shot');
});

function period(seed) {
  let s=flow.open(1,undefined,seed);
  for(let n=1;n<=20;n++) {
    const turn=go(s);
    const {frames,next}=turn;
    assert.equal(next.done,n);
    assert.equal(frames.filter(f=>f.kind==='whistle').length,Number(n===20));
    if(n===20) {
      assert.equal(frames.at(-1).kind,'whistle');
      assert.equal(next.ice.kind,'whistle');
      // A draw, recovery or defensive exit isn't an unfinished attack. Check
      // the play BEFORE whistle clears the route on the terminal snapshot.
      if(s.ice.possession==='home'&&(s.route||s.ice.zone!=='own')&&s.route!=='exitZone') {
        assert.ok(!['carry','pass'].includes(frames.at(-2).kind),
          `seed ${seed}: ${s.route}.${s.build} → ${frames.at(-2).kind} → whistle`);
      }
      assert.equal(go(next),null);
    }
    s=next;
  }
}

test('seed 21: three words left must include the release, not two passes and a carry',()=>{
  let s=flow.open(1,undefined,21);
  for(let i=0;i<17;i++)s=go(s).next;
  const moves=[];
  while(s.done<20) {
    const {next,frames}=resume(s,'seed 21');
    moves.push(...frames.map(f=>f.kind));
    s=next;
  }
  assert.ok(moves.includes('shot'),moves.join(' → '));
  assert.ok(!['carry','pass'].includes(moves.at(-2)));
  assert.equal(moves.at(-1),'whistle');
  assert.equal(go(s),null);
});

test('512 clean first periods: no unfinished attacking pass or carry at the whistle',t=>{
  const failures=[];
  for(let seed=1;seed<=512;seed++) {
    try {period(seed)} catch(e) {failures.push(`${seed}: ${e.message}`)}
  }
  t.diagnostic(`unfinished or invalid periods: ${failures.length}/512`);
  assert.deepEqual(failures,[]);
});

test('legacy seed 21: three words left must include the release, not two passes and a carry',()=>{
  // Original d44b15c save. A fresh seed 21 now finishes the earlier
  // switch with its last pass too, so its third draw is one turn later.
  let s={period:1,done:17,score:{home:2,away:0},seed:3968426688,build:0,
    ice:{kind:'draw',players:{1:[94,140],4:[366,225],5:[434,225],8:[434,140],9:[366,140],31:[706,140]},
      puck:{owner:9,anchor:'blade'},zone:'middle',possession:'home',direction:1},
    route:null,plan:null,back:null,recent:['wrap','switch'],immune:false};
  assert.equal(s.ice.kind,'draw');
  const moves=[];
  while(s.done<20) {
    const {next,frames}=resume(s,'seed 21');
    moves.push(...frames.map(f=>f.kind));
    s=next;
  }
  assert.ok(moves.includes('shot'),moves.join(' → '));
  assert.equal(moves.at(-1),'whistle');
  assert.equal(go(s),null);
});
