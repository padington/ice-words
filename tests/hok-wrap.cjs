'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const flow=require('../hockey/match/hok-flow').hokFlow(),wrap=require('../hockey/match/hok-wrap');
const reload=s=>JSON.parse(JSON.stringify(s));
const go=(s,wrong=false)=>flow.complete(s,{index:s.done,period:s.period,wrong,hint:false});
for(const wrong of [false,true])test(`wrap ${wrong?'left':'right'}: live roles, spline clearance, saves, interruption and horn`,()=>{
  const lead=wrong?8:9,slot=wrong?5:4;
  let s=go(flow.open(1,undefined,2),wrong).next;
  const before=s;
  for(let k=0;k<=4;k++){
    const t=go(s,wrong);
    assert.deepEqual(t,go(reload(s),wrong));assert.ok(flow.validRoute(t.next));
    assert.equal(t.frames.length,1);assert.equal(t.next.ice.puck.owner,k===4?slot:lead);
    assert.equal(t.next.route,'wrap');assert.equal(t.next.build,k);
    assert.equal(t.goal,null);assert.equal(Object.keys(t.next.ice.players).length,12);
    if(k===2||k===3){
      for(let i=0;i<=100;i++)for(const id of [8,9]){
        const [px,y]=wrap.path(s.ice.players[id],t.next.ice.players[id],wrong?-1:1,k,i/100);
        if(y>=92&&y<=188)assert.ok((wrong?800-px:px)>778);
      }
    }
    const intercepted=go(t.next,!wrong).next;
    assert.notEqual(intercepted.route,'wrap');assert.equal(intercepted.done,t.next.done+1);
    if(!wrong){
      const loss=flow.steal(t.next).next;
      assert.equal(loss.done,t.next.done);assert.equal(loss.route,null);
      const recovered=go(reload(loss)).next;assert.equal(recovered.ice.possession,'home');
      assert.equal(flow.steal(recovered),null);
    }
    s=t.next;
  }
  const shot=go(s,wrong);assert.equal(shot.frames[0].kind,'shot');
  if(wrong){assert.equal(shot.goal,null);assert.equal(flow.task(shot.next),'Отрази бросок')}
  let end={...before,done:wrong?13:14};
  assert.equal(go(end,wrong).next.route,'wrap');
  assert.notEqual(go({...end,done:end.done+1},wrong).next.route,'wrap');
  while(end.done<20)end=go(end,wrong).next;
  assert.equal(end.ice.kind,'whistle');assert.equal(go(end),null);
});
test('two on one: closing the lane changes the shooter, never the score; block or save is separate',()=>{
  const s=go(go(flow.open(1,undefined,1),true).next,true).next;
  assert.match(flow.task(s),/Два в одного/);
  for(const wrong of [false,true]){
    const t=go(s,wrong);assert.equal(t.frames[0].kind,wrong?'pass':'carry');
    assert.equal(t.next.ice.puck.owner,wrong?5:8);assert.equal(t.goal,null);
    assert.equal(flow.task(t.next),'Заблокируй бросок');
    assert.equal(go(t.next).next.ice.kind,'rebound');
    assert.equal(flow.task(go(t.next,true).next),'Отрази бросок');
  }
});

test('wrap: separate the backswing from the flick without moving release or follow-through',()=>{
  const window={};
  require('node:vm').runInNewContext(require('node:fs').readFileSync(require.resolve('../hockey/match/hok-pass-motion.js'),'utf8'),{window});
  const {pose,release}=window.HokPassMotion;
  function sample(t,back){
    const parts={foot:'',stick:'',core:'',head:''};
    pose(parts,t,'sender',back);
    return parts;
  }
  const angle=t=>Number(sample(t,true).stick.match(/rotate\(([-.\d]+)deg\)/)?.[1]||0);
  const sweep=Array.from({length:481},(_,i)=>angle(i/1000));
  const high=Math.max(...sweep),low=Math.min(...sweep);
  const ms=(sweep.indexOf(low)-sweep.indexOf(high))*.655;
  assert.ok(high>=12&&low<=-17&&ms>=55&&ms<=110);
  assert.ok(angle(.18)<high,'the grip must already be unloading before the drive');
  for(const t of [release,.28,.305,.4,.48,.86,1])assert.deepEqual(sample(t,true),sample(t,false));
});
