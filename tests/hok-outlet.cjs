'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const flow=require('../hockey/match/hok-flow').hokFlow(),defence=require('../hockey/match/hok-defence-turn');
const go=s=>flow.complete(s,{period:1,index:s.done,wrong:false,hint:false,corrected:true});
const reload=s=>JSON.parse(JSON.stringify(s));
for(const [seed,n,name,owners] of [[540,15,'outlet',[4,7,9]],[663,18,'exitZone',[4,9]]]){
  test(`keeper → #4: ${seed} starts ${name} at the real defender, not the advanced centre`,()=>{
    let s=flow.open(1,undefined,seed);
    while(s.done<n-1)s=go(s).next;
    assert.equal(s.ice.puck.owner,1);
    s=go(s).next;
    assert.equal(s.ice.kind,'outlet');assert.equal(s.ice.puck.owner,4);
    assert.equal(s.ice.players[4][0],245);assert.equal(s.ice.players[9][0],488);
    for(const [i,id] of owners.entries()){
      const t=go(reload(s));assert.deepEqual(t,go(s));
      const move=t.frames[0];assert.equal(move.kind,i?'pass':'carry');
      assert.equal(move.puck.owner,id);assert.ok(defence.clear(s.ice,move));
      if(!i){
        assert.equal(move.players[4][0],365);
        const bad=reload(t.next);bad.plan.breakout[1].puck.owner=31;
        assert.equal(flow.validRoute(bad),false);
      }
      s=t.next;assert.ok(flow.validRoute(s));
      if(s.done<20){assert.equal(s.route,name);assert.equal(s.build,i+1)}
    }
    if(name==='outlet'){
      const t=go(reload(s));assert.equal(t.frames[0].kind,'shot');s=t.next;
      assert.equal(s.done,19);s=go(s).next;
    }
    assert.equal(s.done,20);assert.equal(s.ice.kind,'whistle');assert.equal(go(s),null);
  });
}
