'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const flow=require('../hockey/match/hok-flow').hokFlow(),drills=require('../training/exercises/drills').list;
const restore=s=>JSON.parse(JSON.stringify(s));
const go=(s,wrong=false)=>flow.complete(s,{index:s.done,period:s.period,wrong,hint:false,corrected:true});
for(const [episode,seed,errors] of [[12,12,[]],[14,1,[5]],[20,92,[]],[21,36,[6,7,8,10,12]]]){
  test(`defensive play ${episode}: resume each step, recover and attack without a reset`,()=>{
    let s=flow.open(1,undefined,seed),found=false;
    while(s.done<20){
      const t=go(s,errors.includes(s.done+1));
      if(t.next.route!=='defend'||t.next.plan.episode!==episode){s=t.next;continue}
      assert.equal(s.ice.possession,'away');
      const steps=drills[episode-1].steps;
      for(const [j,step] of steps.entries()){
        assert.equal(flow.task(s),step.task);
        assert.equal(flow.task(restore(s)),step.task);
        const play=go(s);assert.deepEqual(go(restore(s)),play);
        assert.equal(play.next.done,s.done+1);assert.ok(flow.validRoute(play.next));
        const frame=play.frames.filter(f=>f.kind!=='whistle').at(-1);
        assert.equal(frame.kind,step.frames[0].kind);
        assert.equal(Object.keys(frame.players).length,12);
        if(frame.kind==='save')assert.deepEqual(play.frames.map(f=>f.kind),['shot','save']);
        if(j+1<steps.length)assert.deepEqual(play.next.plan,t.next.plan);
        s=restore(play.next);
      }
      assert.equal(s.ice.possession,'home');assert.equal(s.plan,null);
      if(s.done<20){const next=go(s);assert.ok(!['draw','faceoff','intercept'].includes(next.frames[0].kind));}
      found=true;break;
    }
    assert.ok(found,`no entry ${episode}`);
  });
}
