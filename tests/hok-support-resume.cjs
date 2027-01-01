'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const flow=require('../hockey/match/hok-flow.js').hokFlow();
const go=(s,wrong=false)=>flow.complete(s,{period:s.period,index:s.done,wrong,hint:false,corrected:true});
const reload=s=>JSON.parse(JSON.stringify(s));
test('35: a recovered winger makes exactly one return, then play to 20/40/60',()=>{
  let s=flow.open(1,undefined,35);
  for(let i=0;i<60;i++){
    if(i===2)s=flow.steal(s).next;
    if(i===3)assert.equal(s.ice.puck.owner,7);
    if(i===4){assert.equal(s.ice.puck.owner,4);assert.equal(s.route,null);assert.equal(s.build,0)}
    assert.ok(flow.validRoute(s));assert.ok(flow.task(s));
    const t=go(s);assert.deepEqual(go(reload(s)),t);s=t.next;
    assert.equal(s.done,i%20+1);
    if(s.done===20){assert.equal(s.ice.kind,'whistle');if(i<59)s=flow.open(s.period+1,s.score,35+s.period)}
  }
});
test('resume a pre-fix centre checkpoint with no return target on either team',()=>{
  const snapshot={period:1,done:4,score:{home:0,away:0},ice:{kind:'pass',players:{1:[94,140],4:[516.2857306732104,194],5:[584.2857306732104,218],8:[584.2857306732104,92],9:[516.2857306732104,116],31:[706,140]},puck:{owner:4,anchor:'blade'},zone:'rival',possession:'home',direction:1,slide:0},seed:4137942023,build:1,route:'wall',plan:null,back:null,recent:['wall','triangle'],immune:false};
  for(const route of ['wall','switch','outlet'])for(const away of [false,true]){
    let s=reload(snapshot);s.route=route;s.build=route==='outlet'?2:1;
    if(away){s.ice.puck.owner=5;s.ice.direction=-1;s.ice.possession='away'}
    assert.ok(flow.validRoute(s));assert.ok(flow.task(s));
    const t=go(s,away);assert.equal(t.frames[0].kind,'carry');assert.equal(t.frames[0].puck.owner,s.ice.puck.owner);
    while(s.done<20)s=go(reload(s),away).next;
    assert.equal(s.ice.kind,'whistle');
  }
});
