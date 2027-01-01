const test=require('node:test');
const assert=require('node:assert/strict');
const {createPlaySequence}=require('../app/session/play-sequence.js');

// No DOM, game globals or real time. The independent queue preserves order for
// two timers with the same deadline, including a mode's own contact callback.
function rink({scale=1,routeMs=0,party=false,onDraw}={}){
  let now=0;
  const pending=new Map(),timers=[],events=[];
  const clock={
    setTimeout(fn,ms){
      let id=0;while(pending.has(id))id++;
      pending.set(id,{at:now+ms,fn});return id;
    },
    clearTimeout(id){pending.delete(id)}
  };
  function until(time){
    for(;;){
      const next=[...pending].sort((a,b)=>a[1].at-b[1].at)[0];
      if(!next||next[1].at>time)break;
      now=next[1].at;pending.delete(next[0]);next[1].fn();
    }
    now=time;
    assert.deepEqual(timers,[...pending.keys()]);
  }
  const mark=name=>(...args)=>events.push([now,name,...args]);
  const seq=createPlaySequence({clock,timers,
    visuals:{motionMs:ms=>ms*scale,action:mark('action'),goal:mark('goal'),save:mark('save')},
    rewards:{teamParty:()=>party,victory:mark('victory')},
    prepare:mark('prepare'),render(power,outcome){
      mark('draw')(power,outcome);onDraw?.(seq,mark);return routeMs;
    },
    started:mark('started'),impact:mark('impact'),ready:mark('ready')
  });
  return {seq,events,until,pending,timers,mark};
}
const turn={mode:0,step:1,total:3,power:.5,actors:{},order:[]}; // flight 340 ms

test('cup and demo launch the same actors and puck synchronously, without a practice result',()=>{
  const {seq,events,timers}=rink({scale:2,routeMs:713});
  const outcome={blocked:true,conceded:false};
  const attack={k:3,turns:[{}]};
  seq.launch({...turn,attack,power:.25},outcome);
  assert.deepEqual(events,[[0,'prepare',400,0,780],
    [0,'action',{...turn,power:.25,flight:400,carryOnly:undefined,routed:true,slap:true}],
    [0,'draw',.25,outcome]]);
  assert.deepEqual(timers,[]);
  events.length=0;
  attack.turns[0].carry=true;
  seq.launch({...turn,attack});
  assert.deepEqual(events.map(e=>e[1]),['prepare','draw']);
  seq.launch({...turn,attack:{...attack,k:7,wrap:{}}});
  assert.equal(events.at(-2)[2].carryOnly,true);
});

test('pass, carry and attack wait for reception; the reading minimum uses real milliseconds',()=>{
  for(const [mode,scale,read,expected] of [[0,1,false,630],[3,2,false,870],[4,2,false,680],
    [4,2,true,950],[0,4,true,1740],[1,.5,false,630],[2,1,true,950]]){
    const {seq,events,until,timers}=rink({scale});
    seq.play({...turn,mode},{read});
    assert.deepEqual(events[0],[0,'prepare',340,340*scale,340*scale]);
    until(expected-1);assert.deepEqual(events.map(e=>e[1]),['prepare','action','draw','started']);
    until(expected);assert.deepEqual(events.at(-1),[expected,'ready',false]);
    assert.deepEqual(timers,[]);
  }
  const {seq,events,until}=rink({scale:2,routeMs:713});
  seq.play({...turn,attack:{turns:[{shot:true}]}},{delay:275}); // recovery, then rebound
  until(274);assert.deepEqual(events,[]);
  until(3000);assert.equal(events[0][0],275);
  assert.deepEqual(events.slice(4),[[1861,'ready',false]]);
});

test('a synchronous reset during draw cannot arm results for the replacement series',()=>{
  const {seq,events,until,timers}=rink({onDraw(seq){seq.cancel()}});
  seq.play({...turn,step:turn.total},{});
  until(4000);
  assert.deepEqual(events.map(e=>e[1]),['prepare','action','draw']);
  assert.deepEqual(timers,[]);
});

test('the puck reaches the glove before a save; only the fifth save celebrates',()=>{
  for(const step of [1,5]){
    const {seq,events,until}=rink({scale:2,onDraw(seq,mark){seq.rinkMove(95,mark('release'))}});
    seq.play({...turn,mode:5,step,total:5},{});
    until(869);assert.deepEqual(events.at(-1),[190,'release']);
    until(4000);
    assert.deepEqual(events.slice(5),step===1?
      [[870,'impact',false],[870,'save'],[2150,'ready',false]]:
      [[870,'impact',true],[870,'save'],[870,'victory',{mode:5,actors:turn.actors,teamParty:false}],[3970,'ready',true]]);
  }
});

test('shot contacts and celebration lengths follow the route, the stick or the bullit',()=>{
  for(const [mode,attack,party,contact,end] of [[0,{turns:[{}]},false,713,2263],
    [3,null,true,495,2945],[3,null,false,495,2045],[4,null,false,760,2310]]){
    const {seq,events,until,timers}=rink({party,routeMs:713,onDraw(seq,mark){
      if(mode===4)seq.rinkMove(760,mark('ring'));
    }});
    seq.play({...turn,total:1,mode,attack},{});
    until(contact-1);assert.deepEqual(events.at(-1),[0,'started',true]);
    until(end);
    assert.deepEqual(events.slice(4),[...(mode===4?[[760,'ring']]:[]),[contact,'impact',true],[contact,'goal'],
      [contact,'victory',{mode,actors:turn.actors,teamParty:party}],[end,'ready',true]]);
    assert.deepEqual(timers,[]);
  }
});

test('cancel invalidates queued callbacks before launch, in flight and after impact, even with reused IDs',()=>{
  for(const stop of [100,400,900]){
    const {seq,events,until,pending,timers,mark}=rink({onDraw(seq,mark){seq.rinkMove(95,mark('release'))}});
    seq.play({...turn,mode:5},{delay:200});
    until(stop);
    const stale=[...pending.values()],before=events.slice();
    seq.cancel();assert.equal(pending.size,0);assert.deepEqual(timers,[]);
    seq.move(50,mark('new'));
    for(const {fn} of stale)fn();
    until(5000);assert.deepEqual(events,[...before,[stop+50,'new']]);
  }
});

test('fired handles disappear before callbacks, including nested timers and a throwing callback',()=>{
  const {seq,timers,until}=rink();
  seq.move(1,()=>{
    assert.equal(timers.length,0);
    seq.move(2,()=>{throw Error('effect')});
  });
  until(1);assert.equal(timers.length,1);
  assert.throws(()=>until(3),/effect/);assert.deepEqual(timers,[]);
});

test('a long bank drives practice and cup until reception, not the shot clock',()=>{
  const bank={...turn,mode:4,carryMs:860};
  const {seq,until,events}=rink({scale:2});
  assert.equal(seq.launch(bank).flight,860);
  seq.play(bank,{});
  until(1719);assert.equal(events.at(-1)[1],'started');
  until(1720);assert.deepEqual(events.at(-1),[1720,'ready',false]);
  seq.play({...turn,mode:4,step:3},{});
  until(1720+2*(420+340)-1);assert.equal(events.at(-1)[1],'started');
  until(1720+2*(420+340));assert.equal(events.at(-1)[1],'victory');
});

test('reception uses only the available glide, never delays a prompt',()=>{
  const {seq,events,until}=rink({scale:2,routeMs:900});
  const attack={turns:[{to:1,p:[430,100],q:[290,160],b:1}],holds:[0,1.5]};
  seq.play({...turn,attack},{});
  assert.deepEqual(events.find(e=>e[1]==='action')[2].reception,{dx:-140,tail:250});
  until(1960);assert.deepEqual(events.at(-1),[1960,'ready',false]);
  events.length=0;
  seq.play(turn,{});
  assert.deepEqual(events.find(e=>e[1]==='action')[2].reception,{tail:72});
  until(2830);assert.deepEqual(events.at(-1),[2830,'ready',false]);
});
