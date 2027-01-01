'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {open,complete,steal,task}=require('../hockey/match/hok-flow.js').hokFlow();
const answer=(s,wrong=false,hint=false)=>({index:s.done,period:s.period,wrong,hint});
const go=(s,wrong=false)=>complete(s,answer(s,wrong));
const copy=s=>JSON.parse(JSON.stringify(s));
test('HOK: pressure changes possession once without spending a card; recovery protects one move',()=>{
  let s=open(1,undefined,3);assert.equal(steal(s),null);
  s=go(s).next;const before=copy(s),loss=steal(s);
  assert.deepEqual(s,before);assert.equal(loss.next.done,s.done);assert.equal(loss.next.seed,s.seed);
  assert.deepEqual(loss.next.ice.players,s.ice.players);assert.equal(steal(loss.next),null);
  assert.equal(task(loss.next),'Верни шайбу');
  const recover=go(copy(loss.next));assert.deepEqual(recover.frames.map(f=>f.kind),['intercept']);
  assert.equal(recover.next.immune,true);assert.equal(steal(copy(recover.next)),null);
  assert.equal(go(recover.next).next.immune,false);
  assert.equal(go(go(open(1),true).next).next.immune,true);
});
test('HOK: both alternations yield 0:0; repeated errors threaten, only an active shot can concede',()=>{
  for(let seed=1;seed<=100;seed++)for(const phase of [0,1]){
    let s=open(1,undefined,seed);
    for(let i=0;i<20;i++)s=go(s,i%2===phase).next;
    assert.deepEqual(s.score,{home:0,away:0});
  }
  let conceded=0;
  for(let seed=1;seed<=100;seed++){
    let s=open(1,undefined,seed);
    while(s.done<20){
      const t=go(s,true);
      if(t.goal){assert.equal(t.goal,'away');assert.equal(s.ice.kind,'shot');assert.equal(go(s).goal,null)}
      s=t.next;
    }
    assert.equal(s.score.home,0);if(s.score.away)conceded++;
  }
  assert.ok(conceded>90);
});
test('HOK: deterministic outcomes, separate rebounds and pickup, no answer after 20 or duplicate credit',()=>{
  const seen=new Set();
  for(let seed=1;seed<=40;seed++){
    let score={home:0,away:0};
    for(let period=1;period<=3;period++){
      let s=open(period,score,seed);assert.deepEqual(s.score,score);
      for(let i=0;i<20;i++){
        const snapshot=copy(s),a=answer(s,seed%3===1,seed%3===2&&i%5<3);
        const t=complete(s,a);assert.deepEqual(s,snapshot);assert.deepEqual(t,complete(snapshot,a));
        assert.equal(t.next.done,i+1);assert.equal(complete(t.next,a),null);
        for(const f of t.frames)seen.add(f.kind);
        if(t.frames.some(f=>f.kind==='rebound')){
          assert.equal(t.next.ice.puck.owner,null);
          if(i<19)assert.equal(go(t.next).frames[0].kind,'pickup');
        }
        if(i===19){assert.equal(t.next.ice.kind,'whistle');assert.equal(steal(t.next),null);assert.equal(go(t.next),null)}
        s=t.next;
      }
      score=s.score;
    }
  }
  for(const kind of ['block','goal','save','miss','post','pass','carry','rebound','pickup'])assert.ok(seen.has(kind),kind);
});
test('HOK: no threat requiring a 21st answer; finish a shot already in flight at 19/20',()=>{
  let s=open(3,undefined,1);
  while(s.done<6 && task(s)!=='Заблокируй бросок')s=go(s,true).next;
  assert.equal(task(s),'Заблокируй бросок');
  const shot=go({...s,done:18},true).next;assert.equal(shot.ice.kind,'shot');
  assert.equal(go(shot).next.ice.kind,'whistle');assert.equal(go(shot).goal,null);
  const end=go({...s,done:19},true);assert.equal(end.frames.some(f=>f.kind==='shot'),false);assert.equal(end.goal,null);
});
test('HOK: each of the ten skaters can take a pass and play the next move, including after reload',()=>{
  const touched=new Set(),lines=require('../hockey/match/hok-lines.js');
  for(let seed=1;seed<=100;seed++)for(const wrong of [false,true]){
    let s=open(1,undefined,seed);
    for(let i=0;i<20;i++){
      const outlet=s.ice.puck.owner===31&&s.ice.kind==='save';
      const t=go(s,wrong);s=t.next;
      const id=s.ice.puck.owner;
      if(outlet){assert.equal(id,5);assert.equal(t.frames[0].kind,'pass');continue}
      if(!id||[1,31].includes(id)||s.done===20)continue;
      assert.ok(s.ice.players[id]);
      if(s.route==='defend'){
        assert.equal(id,s.plan.frames[s.build-1].puck.owner);
        assert.ok([12,14,20,21].includes(s.plan.episode));
      }else if(s.route==='press'){assert.ok(['chase','close'].includes(s.ice.kind));assert.equal(lines.isHome(id),false)}
      else assert.equal(lines.isHome(id),!wrong);
      assert.equal(s.ice.puck.anchor,'blade');touched.add(id);
      if(lines.isSupport(id)){
        assert.equal(s.ice.kind,'pass');
        const next=go(copy(s),wrong);assert.equal(next.frames[0].kind,'pass');
        assert.notEqual(next.frames[0].puck.owner,id);
        if(!wrong){
          const loss=steal(s);assert.equal(loss.next.ice.possession,'away');
          assert.equal(go(loss.next).next.ice.possession,'home');
        }
      }
    }
  }
  assert.deepEqual([...touched].sort((a,b)=>a-b),[2,3,4,5,6,7,8,9,12,14]);
});
test('HOK: different plays without jersey numbers, no reuse of last two routes, same plan after resume',()=>{
  const flow=require('../hockey/match/hok-flow.js').hokFlow();
  for(const wrong of [false,true]) {
    const triples=new Set(), routes=new Set();
    for(let seed=1;seed<=64;seed++){
      let s=open(1,undefined,seed),actions=[];
      for(let index=0;index<20;index++){
        const restored=copy(s);
        assert.ok(flow.validRoute(restored));
        assert.equal(task(restored),task(s));
        const turn=go(s,wrong),n=turn.next;
        assert.deepEqual(go(restored,wrong),turn);
        if(n.route&&!s.route){
          assert.ok(!s.recent.includes(n.route));routes.add(n.route);
          assert.deepEqual(n.recent,[n.route,...s.recent].slice(0,2));
        }
        if(index<3)actions.push(turn.frames[0].kind);
        s=n;
      }
      triples.add(actions.join('/'));
    }
    assert.ok(triples.size>=4);assert.ok(routes.size>=6);
  }
});
test('Alternating accuracy moves the fight to both boards; loose puck costs a separate pickup, not a goal',()=>{
  for(let seed=1;seed<=120;seed++)for(const phase of [0,1])for(let period=1;period<=3;period++){
    let s=open(period,undefined,seed),boards=new Set(),centers=new Set(),owners=new Set();
    for(let i=0;i<20;i++){
      const turn=go(s,i%2===phase),f=turn.frames[0];
      if(s.ice.kind==='loose')assert.equal(f.kind,'pickup');
      if(s.ice.kind==='intercept')assert.notEqual(f.kind,'intercept');
      if(f.kind==='loose'){
        assert.equal(f.puck.owner,null);assert.equal(f.possession,null);
        assert.equal(steal(turn.next),null);boards.add(f.puck.y);
      }
      if(f.puck.owner)owners.add(f.puck.owner);
      centers.add(f.players[9][0]);s=turn.next;
    }
    assert.equal(boards.size,2);assert.ok(owners.size>=4);assert.ok(centers.size>=4);
    assert.deepEqual(s.score,{home:0,away:0});
  }
});
test('Timer: wide skaters are caught at blade distance, with space for both teams and a separate recovery',()=>{
  const checked=new Set();
  for(let seed=1;seed<=80;seed++){
    let s=open(1,undefined,seed);
    while(s.done<20){
      const {players:a,puck:{owner}}=s.ice;
      if(seed===42&&s.done===7)assert.equal(owner,2);
      if(!s.immune&&[2,3,7].includes(owner)){
        const t=steal(s).next,{players:b,puck:{owner:rival}}=t.ice;
        checked.add(owner);
        assert.equal(t.done,s.done);assert.equal(t.seed,s.seed);assert.equal(t.score,s.score);
        assert.ok([5,8].includes(rival));assert.notDeepEqual(a[rival],b[rival]);
        assert.deepEqual(b[rival],[b[owner][0]+64,b[owner][1]]);
        for(const i in a)for(const j in a)if(+i<+j)for(const u of [.25,.5,.75,1]){
          const gap=[0,1].map(k=>(a[i][k]-a[j][k])*(1-u)+(b[i][k]-b[j][k])*u);
          assert.ok(Math.hypot(...gap)>45,`${seed}: ${i}/${j}`);
        }
        const recovered=go(copy(t)).next;
        if(t.done<19){assert.equal(recovered.ice.puck.owner,owner);assert.equal(steal(recovered),null)}
      }
      s=go(s).next;
    }
  }
  assert.deepEqual([...checked].sort(),[2,3,7]);
});
test('5×5: real press, deke and slap shot reachable, survive restore, one answer per phase',()=>{
  const seen=new Set();
  for(let seed=1;seed<=80;seed++)for(const wrong of [true,false]){
    let s=open(1,undefined,seed);
    while(s.done<20){
      const label=task(s),t=go(s,wrong);
      if(t.frames[0].slap)seen.add(wrong?'away slap':'home slap');
      if(label==='Догони соперника'&&wrong){
        let q=s;
        for(const kind of ['chase','close','loose','pickup']){
          const recovered=go(copy(q));
          assert.deepEqual(recovered,go(q));assert.equal(recovered.frames.filter(f=>f.kind!=='whistle').length,1);
          assert.equal(recovered.frames[0].kind,kind);assert.equal(recovered.next.done,q.done+1);
          assert.ok(require('../hockey/match/hok-flow').hokFlow().validRoute(recovered.next));
          q=recovered.next;
        }
        assert.equal(q.ice.possession,'home');seen.add('press');
      }
      if(t.frames[0].kind==='fake'){
        let q=s;
        for(const kind of ['fake','commit','deke','shot']){
          const restored=go(copy(q),wrong);
          assert.deepEqual(restored,go(q,wrong));assert.equal(restored.frames[0].kind,kind);
          assert.equal(restored.next.done,q.done+1);q=restored.next;
          if(!wrong&&q.route==='solo')assert.equal(steal(q).next.plan,null);
        }
        seen.add(wrong?'away solo':'home solo');
      }
      s=t.next;
    }
  }
  assert.deepEqual([...seen].sort(),['away slap','away solo','home slap','home solo','press']);
});
