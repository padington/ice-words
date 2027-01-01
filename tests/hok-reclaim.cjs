'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const lines=require('../hockey/match/hok-lines.js');
const reclaim=require('../hockey/match/hok-reclaim.js');
const drills=require('../training/exercises/drills.js').list;
const flow=require('../hockey/match/hok-flow.js').hokFlow();
const answer=(s,wrong=false)=>flow.complete(s,{period:1,index:s.done,wrong,hint:false,corrected:true}).next;
const stolen=s=>lines.expand(flow.steal(s).next.ice);
const distance=([x,y],[u,v])=>Math.hypot(x-u,y-v);
const lerp=([x,y],[u,v],t)=>[x+(u-x)*t,y+(v-y)*t];
function entry(seed,prefix){
  let s=flow.open(1,undefined,seed);
  for(const key of prefix)s=answer(s,key==='x');
  return stolen(s);
}

test('512 centre draws offer distinct moving recoveries, not two prompts for a static steal',()=>{
  for(let seed=1;seed<=512;seed++){
    const ice=entry(seed,'+'),before=structuredClone(ice);
    const options=reclaim.options(ice);
    assert.deepEqual(options.map(f=>f.puck.owner).sort(),[4,9]);
    assert.deepEqual(ice,before);
    assert.deepEqual(reclaim.options(ice),JSON.parse(JSON.stringify(options)));
    const [a,b]=options.map(f=>f.players[f.puck.owner]);
    assert.ok(distance(a,b)>80);
  }
});

test('leave the challenged winger, rim, unexpanded and blocked entries to the caller',()=>{
  const support=entry(1,'xx++++');
  assert.equal(support.challenged,3);
  assert.deepEqual(reclaim.options(support),[]);
  const ice=entry(1,'+');
  assert.deepEqual(reclaim.options({...ice,challenged:9}),[]);
  assert.deepEqual(reclaim.options({...ice,rim:{dir:1,k:2}}),[]);
  assert.deepEqual(reclaim.options({...ice,puck:{owner:12,anchor:'blade'}}),[]);
  assert.deepEqual(reclaim.options({...ice,players:{...ice.players,7:ice.players[8]}}),[]);
  assert.deepEqual(reclaim.options({...ice,players:{...ice.players,7:undefined}}),[]);
  assert.deepEqual(reclaim.options(lines.expand(flow.open(1).ice)),[]);
  assert.ok(reclaim.options(entry(1,'+++')).length);
});

// Independently sample the live typing preview and the completion glide.
// During the intercept coachIce uses the same eased progress for all feet
// and the straight puck flight between the two actual blade contacts.
function check(ice,frame,stats){
  const {players:to,puck,episode}=frame,from=ice.players,sender=ice.puck.owner;
  const source=drills[episode-1].steps[1];
  assert.equal(frame.kind,'intercept');assert.equal(frame.hint,source.task);
  assert.deepEqual(puck,source.frames[0].puck);
  assert.equal(frame.possession,'home');assert.equal(frame.direction,1);
  const [x,y]=to[puck.owner],end=[x+32,y+3];
  assert.equal(frame.zone,x<300?'own':x>500?'rival':'middle');
  assert.ok(distance(from[puck.owner],to[puck.owner])>=36);
  assert.deepEqual(Object.keys(to),Object.keys(from));
  for(const id of lines.ids){
    if(lines.isSupport(id)||id===1||id===31)assert.deepEqual(to[id],from[id]);
  }
  for(const fraction of [0,.25,.5,.75,1]){
    const launch={};
    for(const id of lines.ids)launch[id]=lerp(from[id],to[id],.48*fraction);
    launch[sender][0]+=12*fraction;launch[sender][1]+=4*fraction;
    const start=[launch[sender][0]-32,launch[sender][1]+3];
    stats.travel=Math.min(stats.travel,distance(start,end));
    for(let i=0;i<=12;i++){
      const t=i/12,p=lerp(start,end,t),feet=[];
      for(const id of lines.ids){
        const a=lerp(launch[id],to[id],t);
        for(const b of feet)stats.gap=Math.min(stats.gap,distance(a,b));
        feet.push(a);
        if(id!==sender&&id!==puck.owner)stats.lane=Math.min(stats.lane,distance(a,p));
      }
    }
  }
}

test('real steal checkpoints: blade travel, clear lane and 12 stable shirts',t=>{
  const seen=new Set(),counts=[0,0,0],stats={gap:Infinity,lane:Infinity,travel:Infinity};
  for(let seed=1;seed<=120;seed++){
    let s=flow.open(1,undefined,seed);
    for(let index=0;index<20;index++,s=answer(s)){
      if(s.immune||s.ice.possession!=='home')continue;
      const ice=stolen(s),options=reclaim.options(ice);
      if(ice.challenged||ice.rim){assert.deepEqual(options,[]);continue}
      counts[options.length]++;
      const key=JSON.stringify(ice);
      if(seen.has(key))continue;
      seen.add(key);
      for(const frame of options)check(ice,frame,stats);
    }
  }
  t.diagnostic(JSON.stringify({counts,...stats}));
  assert.ok(counts[2]>0 && counts[1]+counts[2]>counts[0]);
  assert.ok(stats.gap>=53.99 && stats.lane>=31.99 && stats.travel>=47.99);
});
