const test=require('node:test');
const assert=require('node:assert/strict');
const {next,table,finish,shot,valid}=require('../championship/league/league.js');
const rules=require('../championship/cup/cup.js');
const start=()=>({rounds:[],deck:{ids:Array.from({length:15},(_,i)=>i)},m:{past:[],done:0,faults:[]}});
const good=s=>valid(JSON.parse(JSON.stringify(s)),124,rules);

test('League: all six pairings exactly once; a final cannot change group standings or replay',()=>{
  let s=start();
  for(let i=1;i<=3;i++) {
    assert.deepEqual(next(s),[0,i]);
    s=finish(s,[3,0]);
    assert.ok(good(s));
    assert.equal(table(s).reduce((sum,t)=>sum+t.p,0),6*i);
    assert.ok(table(s).every(t=>t.n===i));
  }
  assert.equal(new Set(s.rounds.flat().map(g=>[g.a,g.b].sort().join())).size,6);
  assert.deepEqual(next(s),[0,1]);
  for(const score of [[1,0],[0,1]]) {
    const end=finish(s,score);
    assert.deepEqual(table(end),table(s));
    assert.ok(good(end));
    assert.equal(finish(end,[2,1]),end);
  }
});

test('League: second place hosts final, eliminated team watches, tie-breaks use differential then goals then seed',()=>{
  let second=start(),out=start();
  for(let i=0;i<3;i++) {
    second=finish(second,i?[1,0]:[0,1]);
    out=finish(out,[0,2]);
  }
  assert.equal(table(second)[1].id,0);
  assert.deepEqual(next(second),[0,1]);
  assert.deepEqual(next(out),[1,2]);
  assert.ok(good(finish(out,[2,1])));
  assert.deepEqual(table(finish(start(),[1,0])).map(t=>t.id),[2,0,3,1]);
  assert.deepEqual(table(finish(start(),[2,1])).map(t=>t.id),[0,2,1,3]);
});

function tied(){
  const s=start();
  s.m.past=[[3],[3],[3]];
  s.m.duel={n:0,x:0,y:0,level:3};
  assert.ok(good(s));
  return s;
}
test('League: shootout ends after a complete pair, one deciding goal, 2/1 points',()=>{
  for(const ok of [true,false]) {
    let s=tied();
    for(let i=0;i<3;i++) {
      s=shot(s,ok);
      assert.equal(s.rounds.length,0);
      assert.ok(good(s));
    }
    s=shot(s,ok);
    assert.equal(shot(s,!ok),s);
    assert.ok(good(s));
    assert.deepEqual(s.rounds[0][0],{a:0,b:1,x:ok?4:3,y:ok?3:4,shots:true});
    assert.equal(table(s).find(t=>t.id===0).p,ok?2:1);
    assert.equal(table(s).find(t=>t.id===1).p,ok?1:2);
  }
});

test('League: sudden death still includes the return shot',()=>{
  let s=tied();
  for(let i=0;i<10;i++) s=shot(s,i%2===0);
  assert.equal(s.m.duel.n,10);
  assert.ok(good(s));
  s=shot(s,true);
  assert.equal(s.rounds.length,0);
  assert.equal(shot(s,true).rounds.length,1);
});

test('League: reject out-of-order or duplicate results, broken draws and impossible intermissions',()=>{
  const s=finish(start(),[2,1]);
  assert.equal(good({...s,rounds:[...s.rounds,...s.rounds]}),false);
  assert.equal(good({...s,final:s.rounds[0][0]}),false);
  assert.equal(good({...s,deck:{ids:[-1]}}),false);
  assert.equal(good({...start(),m:{past:[],done:5,faults:[]}}),false);
  const d=tied();
  d.m.past[1]=[];
  assert.equal(good(d),false);
});

const {checkpoint}=require('../championship/league/league.js');
const {hokFlow}=require('../hockey/match/hok-flow.js');
test('League 5×5: parameter controls the whistle and the pilot still defaults to 20',()=>{
  for(const length of [5,20]){
    const flow=hokFlow(length),pilot=hokFlow();
    let s=flow.open(1),p=pilot.open(1);
    for(let index=0;index<length;index++){
      const answer={period:1,index,wrong:false,hint:false,corrected:true};
      s=flow.complete(s,answer).next;
      p=pilot.complete(p,answer).next;
      assert.ok(flow.validRoute(s));
      assert.equal(s.ice.kind==='whistle',index===length-1);
      assert.equal(p.ice.kind==='whistle',index===19);
    }
    assert.equal(flow.steal(s),null);
    assert.equal(flow.complete(s,{period:1,index:length,wrong:false,hint:false}),null);
  }
});

test('League 5×5: atomic fixture including parallel game, stale whistle ignored, shootout final',()=>{
  const end=(fixture,home,away)=>({fixture,length:20,state:{period:3,done:20,score:{home,away}}});
  let s={rounds:[]};
  for(let r=0;r<3;r++){
    const m=end(r,11,2);
    s=checkpoint(s,m);
    assert.equal(s.rounds.length,r+1);
    assert.equal(s.rounds[r].length,2);
    assert.equal(checkpoint(s,m),s);
    assert.ok(good(s));
  }
  const standings=table(s),m=end(3,7,7);
  s=checkpoint(s,m);
  assert.equal(s.m.duel.level,7);
  s=shot(s,true);
  assert.equal(checkpoint(s,m),s);
  for(let i=0;i<3;i++)s=shot(s,true);
  assert.equal(s.final.x,8);
  assert.equal(s.final.y,7);
  assert.equal(s.final.shots,true);
  assert.deepEqual(table(s),standings);
  assert.equal(checkpoint(s,m),s);
  assert.ok(good(s));
});

test('League: short migrated fixture commits only once at the fifth answer, even on a tie',()=>{
  const s=finish(start(),[2,1]);
  const end=away=>({fixture:1,length:5,state:{period:3,done:5,score:{home:2,away}}});
  for(const away of [1,2]){
    const m=end(away);
    const result=checkpoint(s,m);
    assert.equal(checkpoint(result,m),result);
    assert.deepEqual(result.rounds[0],s.rounds[0]);
    assert.equal(result.deck,s.deck);
    if(away===2){
      assert.equal(result.m.duel.level,2);
      assert.equal(result.rounds.length,1);
    }else{
      assert.equal(result.rounds[1].length,2);
      assert.equal(result.m,null);
    }
  }
});
