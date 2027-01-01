'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const flow=require('../hockey/match/hok-flow.js').hokFlow();
const lines=require('../hockey/match/hok-lines.js');
const {list}=require('../training/exercises/drills.js');
const {options}=require('../hockey/match/hok-stops-turn.js');

// Use the keyboard's corrected answer contract. A botched faceoff / pickup
// has no prior home possession and really can leave the opponents in control.
function answer(s,wrong=false) {
  return flow.complete(s,{period:s.period,index:s.done,wrong,hint:false,corrected:true}).next;
}
function loss(seed,count,timed=true) {
  let s=flow.open(1,undefined,seed), before;
  for(let i=0;i<count;i++) {
    before=s.ice;
    s=answer(s,!timed&&(before.kind==='rebound'||count===1));
  }
  const ice=timed?flow.steal(s).next.ice:s.ice;
  return {before,ice:lines.expand(ice)};
}
const timed=[[1,1,8,20],[1,11,5,20],[23,9,8,21],[7,9,5,21]];

function verify(ice,plan) {
  const {episode,frames}=plan, spec=list[episode-1];
  assert.deepEqual(frames.map(f=>f.hint),spec.steps.map(s=>s.task));
  assert.deepEqual(frames.map(f=>f.kind),episode===20?['carry','save','outlet']:['save','outlet']);
  const owner=ice.puck.owner;
  if(episode===20) {
    assert.deepEqual(frames[0].puck,ice.puck);
    assert.equal(frames[0].direction,-1);
    assert.equal(frames[0].possession,'away');
    assert.equal(frames[0].players[owner][0],ice.players[owner][0]-63);
  }
  const save=frames.at(-2), outlet=frames.at(-1), shot=save.attempt;
  assert.deepEqual([shot.kind,shot.direction,shot.possession,shot.puck],['shot',-1,null,list[20].initial.puck]);
  assert.equal(shot.hint,save.hint);
  assert.equal(shot.attempt,undefined);
  assert.deepEqual(save.puck,{owner:1,anchor:'mitt'});
  assert.deepEqual(save.players[1],[94,163]);
  assert.deepEqual(outlet.puck,{owner:4,anchor:'blade'});
  assert.deepEqual(outlet.players[4],[245,211]);
  for(const f of [save,outlet])assert.deepEqual([f.direction,f.possession,f.zone],[1,'home','own']);
  assert.equal(frames.filter(f=>f.attempt).length,1);
  // A checkpoint on the save still belongs to the keeper, never to #4.
  assert.deepEqual(JSON.parse(JSON.stringify(plan)),plan);
  assert.deepEqual(options(ice).find(p=>p.episode===episode),plan);
}

test('stops: real steals, both shooting wings, two distinct one-answer saves',()=>{
  for(const [seed,count,owner,episode] of timed) {
    const {ice}=loss(seed,count), original=structuredClone(ice);
    assert.equal(ice.puck.owner,owner);
    const plan=options(ice).find(p=>p.episode===episode);
    assert.ok(plan,`${seed}/${count}: expected drill ${episode}`);
    verify(ice,plan);
    assert.deepEqual(ice,original);
  }
});

test('stops: no timer needed after a lost draw, keeper breakout or contested rebound',()=>{
  for(const [seed,count,kind,source] of [[1,1,'draw','faceoff'],[12,12,'pass','save'],[32,12,'pickup','rebound']]) {
    const {ice,before}=loss(seed,count,false);
    assert.equal(before.kind,source);
    assert.equal(ice.kind,kind);
    if(kind==='pass')assert.deepEqual([before.puck.owner,ice.puck.owner],[31,5]);
    const plans=options(ice);
    assert.ok(plans.length,kind);
    for(const plan of plans)verify(ice,plan);
    if(kind==='draw')assert.deepEqual(plans.map(p=>p.episode),[20],'#9 screens the direct shot');
  }
});

// Sample independently of the continuous closest-approach check in the module.
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
function tip(f) {
  if(f.puck.owner===null)return [f.puck.x,f.puck.y];
  if(f.kind==='save')return [124,131];
  const [x,y]=f.players[f.puck.owner];
  return [x+(f.puck.owner===4?32:-32),y+3];
}
test('stops: no shirt swaps, crossings, net cuts or obstructed passing lanes',()=>{
  for(const [seed,count] of timed) {
    const {ice}=loss(seed,count);
    for(const {frames} of options(ice)) {
      let prev=ice;
      for(const frame of frames.flatMap(f=>f.attempt?[f.attempt,f]:[f])) {
        assert.equal(Object.keys(frame.players).length,12);
        const x=frame.puck.owner===null?frame.puck.x:frame.players[frame.puck.owner][0];
        assert.equal(frame.zone,x<300?'own':x>500?'rival':'middle');
        for(let n=0;n<=32;n++) {
          const t=n/32, points=[];
          const puck=mix(tip(prev),frame.kind==='save'?[127,125]:tip(frame),t);
          for(const id of lines.ids) {
            const p=mix(prev.players[id],frame.players[id],t),[u,v]=p;
            assert.ok(u>=-50&&u<=850&&v>=68&&v<=254);
            assert.ok(v<92||v>188||u<10||u>790||(u>70&&u<730));
            assert.ok(points.every(q=>distance(p,q)>=54-1e-8));
            if(id!==prev.puck.owner&&id!==frame.puck.owner)assert.ok(distance(p,puck)>=32-1e-8);
            points.push(p);
          }
        }
        prev=frame;
      }
    }
  }
});

test('stops: reject unavailable and unsafe entries without rebuilding the five',()=>{
  const {ice}=loss(1,1);
  const clash={...ice,players:{...ice.players,7:ice.players[8]}};
  for(const bad of [null,{...ice,possession:'home'},{...ice,kind:'whistle'},
    {...ice,puck:{owner:5,anchor:'mitt'}},{...ice,puck:{owner:12,anchor:'blade'}},
    {...ice,players:{...ice.players,6:undefined}},{...ice,players:{...ice.players,2:[NaN,211]}},
    {...ice,players:{...ice.players,7:[50,150]}},clash]) {
    const before=structuredClone(bad);
    assert.deepEqual(options(bad),[]);
    assert.deepEqual(bad,before);
  }
});
