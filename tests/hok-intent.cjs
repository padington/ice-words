'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const f=require('../hockey/match/hok-flow.js').hokFlow();
const turn=(s,wrong=false,hint=false)=>f.complete(s,{period:s.period,index:s.done,wrong,hint,corrected:true});
test('completed word: no retrospective steal, even after a timeout or an earlier typo',()=>{
  for(let seed=1;seed<=120;seed++){
    let s=f.open(1,undefined,seed);
    while(s.done<20){
      const expected=turn(s);
      if(s.ice.possession==='home'){
        for(const attempt of [turn(s,true),turn(s,false,true)])assert.deepEqual(attempt,expected);
        if(expected.next.ice.possession==='away')assert.deepEqual(expected.frames.slice(0,2).map(p=>p.kind),['shot','save']);
        const loss=f.steal(s);
        if(loss){
          const first=turn(loss.next,true,true);
          assert.deepEqual(first,turn(loss.next));
          let active=first.next;
          while(active.route==='defend')active=turn(active).next;
          if(active.done<20){
            assert.equal(active.ice.possession,'home');
            assert.equal(f.steal(active),null);
          }
        }
      }
      s=expected.next;
    }
  }
});
test('no static pass loop on the slot; corrected does not break a defensive turn',()=>{
  let shots=0;
  for(let seed=1;seed<=120;seed++)for(const missed of [true,false]){
    let s=f.open(1,undefined,seed);
    while(s.done<20){
      const holder=s.ice.puck.owner;
      if(!missed&&[4,9].includes(holder)&&s.ice.players[holder][0]>=510&&!s.ice.rim){
        const lost=f.steal(s);
        if(lost)s=turn(lost.next).next;
        if(s.done===20)break;
      }
      const {frames,next}=turn(s,missed),ice=s.ice,id=ice.puck.owner;
      if(!missed&&ice.kind==='intercept'&&[4,9].includes(id)&&ice.players[id][0]>=510&&ice.players[id][0]<655&&!ice.rim){
        assert.equal(frames[0].kind,'shot');shots++;
      }
      s=next;
    }
  }
  assert.ok(shots>0);
});
