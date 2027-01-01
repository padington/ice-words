'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const flow=require('../hockey/match/hok-flow').hokFlow();
const copy=s=>JSON.parse(JSON.stringify(s));
const go=(s,wrong=false)=>flow.complete(s,{period:1,index:s.done,wrong,hint:false,corrected:true});
for(const [seed,kind,id] of [[2,'intercept',4],[44,'outlet',9],[462,'pickup',4],[54,'intercept',9],[475,'intercept',9]]){
  test(`outlet budget from ${kind} #${id}, seed ${seed}: finish the selected attack before the horn`,()=>{
    let s=flow.open(1,undefined,seed);
    for(let i=0;i<16;i++)s=go(s,seed===44||seed===462?i%10<5:i>=12&&i<15).next;
    assert.equal(s.ice.kind,kind);assert.equal(s.ice.puck.owner,id);
    const entry=copy(s),moves=[];
    const route=seed===54?'outlet':seed===475?'rush':'flank';
    while(s.done<20){
      const restored=copy(s);assert.ok(flow.validRoute(restored));
      assert.equal(flow.task(restored),flow.task(s));
      const t=go(restored);assert.deepEqual(go(s),t);
      moves.push(t.frames[0].kind);s=t.next;
      if(s.done===17)assert.equal(s.route,route);
      if(seed===54&&s.done===19)assert.equal(s.ice.players[4][0],566);
    }
    assert.deepEqual(moves,seed===54?['carry','pass','pass','shot']:['carry',route==='rush'?'carry':'pass','shot','draw']);
    assert.equal(s.ice.kind,'whistle');assert.equal(go(s),null);
    // One more available card on the same ice must preserve the long exit.
    if(seed!==54){
      let earlier={...entry,done:15};const kinds=[];
      while(earlier.done<20){
        const t=go(earlier);kinds.push(t.frames[0].kind);earlier=t.next;
        if(earlier.done===16)assert.equal(earlier.route,'outlet');
      }
      assert.deepEqual(kinds,['carry','pass','pass','carry','shot']);
    }
  });
}
