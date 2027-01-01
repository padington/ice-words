'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {watchGame}=require('../hockey/match/hok-watch.js');
const f=require('../hockey/match/hok-flow.js').hokFlow();
test('spectator repeats mixed50 match with no changes to decisions, score or period budget',()=>{
  for(const seed of [1,2,17,20,187,0xffffffff]){
    const plays=watchGame(seed);assert.equal(plays.length,60);assert.deepEqual(plays,watchGame(seed));
    let s,r=seed*27191+998;
    const draw=()=>((r=(Math.imul(r,1664525)+1013904223)>>>0)/4294967296);
    for(const [n,{before,loss,turn}] of plays.entries()){
      const period=Math.floor(n/20)+1,index=n%20;
      if(!index){const last=s;s=f.open(period,last?.score,seed+period-1);if(last)s.recent=last.recent}
      assert.deepEqual(before,s);
      const wrong=draw()<.5,late=draw()<.25;
      const steal=late&&s.ice.possession==='home'&&!s.immune?f.steal(s):null;
      assert.deepEqual(loss,steal);
      const expected=f.complete(steal?.next||s,{period,index,wrong,hint:false,corrected:true});
      assert.deepEqual(turn,expected);s=expected.next;
      assert.equal(s.ice.kind==='whistle',index===19);
    }
  }
});
