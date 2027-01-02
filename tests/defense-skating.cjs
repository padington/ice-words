'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {runInNewContext}=require('node:vm');
const {open,complete}=require('../hockey/match/hok-flow.js').hokFlow();
const lines=require('../hockey/match/hok-lines.js');
const motion=runInNewContext(readFileSync(require.resolve('../hockey/motion/defense-skating.js'),'utf8')+';DefenseSkating');

test('5×5: all thirteen accents occur on real plays without changing the checkpoints',()=>{
  const seen=new Set();
  for(const seed of [1,2,6,8,9,12,16,39,78,87]){
    let state=open(1,undefined,seed);
    for(let i=0;i<20;i++){
      const wrong=(seed*137+i*77)%101<(seed%10)*10;
      const {frames,next}=complete(state,{index:i,period:1,wrong,hint:false});
      let from=lines.expand(state.ice);
      for(const frame of frames){
        const to=lines.expand(frame),before=JSON.stringify([from,to]);
        const role=motion.contest(from,to,true);
        if(role){
          assert.ok(to.players[role.id]);
          assert.notEqual(to.kind,'goal');
          const sample=t=>JSON.stringify(motion.accent(role,t,to.kind==='save'));
          const hit=sample(.62);
          assert.doesNotMatch(hit,/NaN|undefined|Infinity/);
          assert.notEqual(sample(.35)+hit,sample(0)+sample(0),role.key);
          assert.equal(sample(1),sample(0));
          assert.equal(hit,sample(.62));
          seen.add(role.key);
        }
        assert.equal(JSON.stringify([from,to]),before);
        from=to;
      }
      state=next;
    }
  }
  assert.deepEqual(seen,new Set(['cross-pass','glove','poke-check','chase','block','butterfly',
    'board-battle','cut','slide','defense-demo','blocker','save','challenge']));
});
