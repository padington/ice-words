'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {runInNewContext}=require('node:vm');
const lines=require('../hockey/match/hok-lines.js');
const drills=require('../training/exercises/drills.js');
const defence=require('../hockey/match/hok-defence-turn.js');
const flow=require('../hockey/match/hok-flow.js').hokFlow();
const scope={HokLines:lines};scope.window=scope;
for(const file of ['hockey/motion/puck-moves','hockey/engine/puck-engine','hockey/match/hok-dribble']){
  runInNewContext(readFileSync(require.resolve(`../${file}.js`),'utf8'),scope);
}
const answer=s=>flow.complete(s,{period:1,index:s.done,wrong:false,hint:false,corrected:true}).next;
const steal=s=>lines.expand(flow.steal(s).next.ice);
const distance=([x,y],[u,v])=>Math.hypot(x-u,y-v);
const blend=([x,y],[u,v],t)=>[x+t*(u-x),y+t*(v-y)];
const tip=([x,y],id)=>[x+(lines.isHome(id)?32:-32),y+3];

test('reject a live possession without a safe lane; never rearrange the starting checkpoint',()=>{
  const draw=answer(flow.open(1)),ice=steal(draw),before=structuredClone(ice);
  assert.deepEqual(defence.options(lines.expand(draw.ice)),[]);
  assert.deepEqual(defence.options({...ice,puck:{owner:null,x:320,y:140}}),[]);
  assert.deepEqual(defence.options({...ice,rim:{dir:1,k:3}}),[]);
  assert.deepEqual(defence.options({...ice,players:{...ice.players,7:ice.players[8]}}),[]);
  assert.deepEqual(defence.options({...ice,players:{...ice.players,7:[NaN,80]}}),[]);
  const [plan]=defence.options(ice);
  assert.equal(plan.episode,14);
  assert.deepEqual(plan.frames.map(f=>[f.kind,f.puck.owner]),[['carry',8],['intercept',4],['pass',9]]);
  assert.deepEqual(defence.options(ice),[JSON.parse(JSON.stringify(plan))]);
  assert.deepEqual(ice,before);
});

// Sample the live dribble with its own lateral sweep, the eased interception
// and a linear pass. A partial answer can have moved the feet before release.
function sample(from,to,stats){
  const a=from.players,b=to.players,sender=from.puck.owner,receiver=to.puck.owner;
  const dribble=scope.HokDribble.plan(from,to,510);
  for(const offset of [0,.24,.48]){
    const initial={};
    for(const id of lines.ids)initial[id]=blend(a[id],b[id],offset);
    if(!dribble){
      initial[sender][0]+=(lines.isHome(sender)?-12:12)*offset/.48;
      initial[sender][1]+=4*offset/.48;
    }
    const start=tip(initial[sender],sender),end=tip(b[receiver],receiver);
    for(let i=0;i<=16;i++){
      const t=i/16,touch=dribble&&scope.HokDribble.sample(dribble,t);
      const stride=touch?touch.stride:t*t*(3-2*t);
      const puck=blend(start,end,to.kind==='pass'?t:stride);
      if(touch){puck[0]=blend(start,end,touch.slide)[0];puck[1]+=touch.lane}
      const feet=[];
      for(const id of lines.ids){
        const p=blend(initial[id],b[id],stride);
        for(const q of feet)stats.feet=Math.min(stats.feet,distance(p,q));
        feet.push(p);
        if(id!==sender&&id!==receiver)stats.lane=Math.min(stats.lane,distance(puck,p));
      }
    }
  }
}

test('120 seeded periods: complete original drills at actual timer turnovers on either wing',t=>{
  const stats={feet:Infinity,lane:Infinity};
  const counts={12:[0,0],14:[0,0]},seen=new Set();
  for(let seed=1;seed<=120;seed++){
    let s=flow.open(1,undefined,seed);
    for(let i=0;i<20;i++,s=answer(s)){
      if(s.immune||s.ice.possession!=='home')continue;
      const ice=steal(s),episode=ice.puck.owner===5?12:14;
      const plans=defence.options(ice);
      counts[episode][0]++;
      if(!plans.length)continue;
      counts[episode][1]++;
      assert.equal(plans.length,1);
      const key=JSON.stringify(ice);
      if(seen.has(key))continue;
      seen.add(key);
      const [plan]=plans,source=drills.list[episode-1];
      assert.equal(plan.episode,episode);
      assert.equal(plan.frames.length,source.steps.length);
      assert.equal(source.initial.puck.owner,ice.puck.owner);
      let previous=ice;
      for(const [index,frame] of plan.frames.entries()){
        const step=source.steps[index],owner=frame.puck.owner,x=frame.players[owner][0];
        assert.equal(frame.hint,step.task);
        assert.equal(frame.kind,step.frames[0].kind);
        assert.deepEqual(frame.puck,step.frames[0].puck);
        assert.equal(frame.direction,lines.isHome(owner)?1:-1);
        assert.equal(frame.possession,lines.isHome(owner)?'home':'away');
        assert.equal(frame.zone,x<300?'own':x>500?'rival':'middle');
        assert.deepEqual(Object.keys(frame.players),Object.keys(ice.players));
        for(const id of [1,31])assert.deepEqual(frame.players[id],ice.players[id]);
        for(const [u,v] of Object.values(frame.players))assert.ok(u>=-50&&u<=850&&v>=68&&v<=254);
        sample(previous,frame,stats);previous=frame;
      }
      assert.equal(previous.puck.owner,9);
    }
  }
  t.diagnostic(JSON.stringify({counts,unique:seen.size,...stats}));
  for(const [total,accepted] of Object.values(counts))assert.ok(accepted>0&&accepted<total);
  assert.ok(stats.feet>=53.99);
  assert.ok(stats.lane>=31.99);
});
