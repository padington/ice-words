'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const f=require('../hockey/match/hok-flow').hokFlow();
const go=(s,wrong=false)=>f.complete(s,{period:s.period,index:s.done,wrong,hint:false,corrected:true});
const copy=s=>JSON.parse(JSON.stringify(s));
function loose(seed){
  let s=f.open(1,undefined,seed);
  for(const key of 'xx+++++')s=go(s,key==='x').next;
  assert.equal(s.route,'duel');assert.equal(s.ice.kind,'loose');assert.equal(s.ice.puck.owner,null);
  return s;
}
for(const [seed,route,episode,moves] of [
  [2,'press',undefined,['chase:8','close:8','loose:null','pickup:9']],
  [5200,'defend',14,['carry:8','intercept:4','pass:9']],
  [18,'defend',20,['carry:5','shot/save:1','outlet:4']]
])test(`lost board pickup ${seed}: commit ${episode||route} before the next prompt`,()=>{
  const neutral=loose(seed),won=go(neutral).next;
  assert.equal(won.ice.possession,'home');assert.equal(won.route,null);assert.ok(!won.ice.turnover);
  let s=go(neutral,true).next;
  assert.equal(s.done,8);assert.equal(s.ice.kind,'pickup');assert.equal(s.ice.turnover,true);
  assert.equal(s.route,route);assert.equal(s.build,0);assert.equal(s.plan.episode,episode);
  assert.equal(f.validRoute({...s,ice:{...s.ice,turnover:false}}),false);
  assert.equal(f.validRoute({...s,done:18}),false);
  const original=copy(s.plan);
  for(const expected of moves){
    const saved=copy(s);assert.ok(f.validRoute(s));assert.deepEqual(s.plan,original);
    assert.equal(f.task(s),f.task(copy(s)));
    const t=go(s);assert.deepEqual(t,go(copy(s)));assert.deepEqual(s,saved);
    assert.equal(t.frames.map(x=>x.kind).join('/')+':'+t.next.ice.puck.owner,expected);
    s=t.next;
  }
  assert.equal(s.ice.possession,'home');assert.equal(s.route,null);assert.equal(s.plan,null);
  while(s.done<20){
    const saved=copy(s),t=go(s);assert.deepEqual(s,saved,'preview mutated plan');
    assert.deepEqual(go(saved),t);s=t.next;
  }
  assert.equal(s.ice.kind,'whistle');assert.equal(go(s),null);
});
test('a short clock excludes long chases but still allows the last pass on the horn',()=>{
  const s=loose(2);
  let after=go({...s,done:16},true).next;
  assert.equal(after.plan.episode,14);
  for(const kind of ['carry','intercept','pass']){
    const t=go(after);assert.equal(t.frames[0].kind,kind);after=t.next;
  }
  assert.equal(after.ice.kind,'whistle');assert.equal(after.done,20);
  for(const done of [17,18,19]){
    let end=go({...s,done},true).next;assert.equal(end.plan,null);
    while(end.done<20)end=go(end).next;
    assert.equal(end.ice.kind,'whistle');assert.equal(go(end),null);
  }
});
