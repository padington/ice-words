'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {watchGame}=require('../hockey/match/hok-watch'),{expand}=require('../hockey/match/hok-lines');
const {clear}=require('../hockey/match/hok-defence-turn'),flow=require('../hockey/match/hok-flow').hokFlow();
const reload=s=>JSON.parse(JSON.stringify(s));

for(const [seed,move,route,order] of [
  [7,16,'cycle',[9,2,9]], [6,11,'cycle',[8,14,8]],
  [18,2,'switch',[8,6,5]], [10,29,'wall',[9,2,9]], [17,17,'outlet',[4,7,9]]
])test(`204: ${seed}/${move} ${route} ${order.join(' → ')} through a clear lane and back`,()=>{
  const game=watchGame(seed),[{before,turn},second]=game.slice(move-1,move+1);
  const mid=turn.next,end=second.turn.next;
  assert.equal(mid.route,route);assert.equal(mid.back,order[2]);
  assert.deepEqual([before,mid,end].map(s=>s.ice.puck.owner),order);
  assert.equal(end.done,before.done+2);
  for(const [s,t] of [[before,turn],[mid,second.turn]]){
    assert.equal(t.frames.length,1);assert.equal(t.frames[0].kind,'pass');
    assert.ok(clear(expand(s.ice),expand(t.frames[0])));
    assert.ok(flow.validRoute(reload(s)));
    const answer={period:s.period,index:s.done,wrong:s.ice.possession==='away',hint:false,corrected:true};
    assert.deepEqual(flow.complete(reload(s),answer),t);
    assert.deepEqual(t.next.score,s.score);
  }
  if(route==='cycle'){
    assert.ok(before.skate);assert.ok(mid.ice.skating&&end.ice.skating);
    assert.equal(flow.validRoute({...mid,back:null}),false);
    assert.equal(flow.validRoute({...mid,done:19,skate:undefined}),false);
    if(order[0]===9)assert.match(flow.task(before),/№2/);
    assert.equal(game[move+1].turn.frames[0].kind,'shot');
  }
  if(route==='switch'){
    const from=expand(before.ice);
    assert.ok(mid.ice.players[12][0]<from.players[12][0]);
    assert.equal(clear(from,{...mid.ice,players:from.players}),false);
  }
});

test('204: pressure breaks the relay, no automatic pass after the recovery',()=>{
  const [lost,recovered]=watchGame(6).slice(36,38);
  assert.equal(lost.before.ice.puck.owner,2);
  assert.deepEqual(flow.steal(reload(lost.before)),lost.loss);
  assert.equal(lost.loss.next.done,lost.before.done);assert.equal(lost.loss.next.back,null);
  assert.equal(lost.turn.next.ice.puck.owner,2);assert.equal(lost.turn.next.route,null);
  assert.equal(recovered.turn.next.ice.puck.owner,9);
  const cut=watchGame(13)[8];
  assert.equal(cut.before.ice.puck.owner,14);assert.equal(cut.turn.next.ice.kind,'intercept');
  assert.equal(cut.turn.next.back,null);
});

test('204: separate receptions and completed passes in mixed50 matches 1–20',t=>{
  const stats={};
  for(let seed=1;seed<=20;seed++){
    for(const [i,{before,loss,turn}] of watchGame(seed).entries()){
      assert.equal(turn.next.done,i%20+1);assert.equal(turn.next.ice.kind==='whistle',i%20===19);
      assert.equal(turn.frames.filter(f=>f.kind==='goal').length,Number(!!turn.goal));
      for(const side of ['home','away'])assert.equal(turn.next.score[side]-before.score[side],Number(turn.goal===side));
      let prev=before.ice.puck.owner;
      for(const f of [...loss?.frames||[],...turn.frames]){
        const id=f.puck.owner;
        if(id!==null&&id!==1&&id!==31){
          const row=stats[id]??={states:0,touches:0,received:0,sent:0};
          row.states++;
          if(prev!==id){
            row.touches++;
            if(f.kind==='pass'||f.kind==='outlet'){
              row.received++;
              if(prev!==1&&prev!==31)stats[prev].sent++;
            }
          }
        }
        prev=id;
      }
    }
  }
  t.diagnostic(JSON.stringify(stats));
  for(const id of [2,3,4,7,9,5,6,8,12,14]){
    assert.ok(stats[id].received&&stats[id].sent,`#${id}`);
  }
});
