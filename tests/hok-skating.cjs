'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const Attack=require('../hockey/modes/attack'),lines=require('../hockey/match/hok-lines'),skating=require('../hockey/match/hok-skating');
const {hokFlow}=require('../hockey/match/hok-flow'),{watchGame}=require('../hockey/match/hok-watch');
const f=hokFlow(),copy=s=>JSON.parse(JSON.stringify(s));
const go=(s,wrong=false,flow=f)=>flow.complete(s,{period:s.period,index:s.done,wrong,hint:false});
function measure(g){
  const times=[0,...g.holds,...g.turns.flatMap(e=>[e.a,e.b]),g.end];
  return copy([g.k,g.n,g.carriers,g.turns,g.holds,g.goal,times.map(t=>[g.puck(t),...g.paths.map(p=>p(t)),...g.defense.map(p=>p(t))])]);
}
test('196: pure geometry agrees with practice for all nine tickets; no draw history or RNG side effects',()=>{
  const code=fs.readFileSync(require.resolve('../hockey/modes/attack'),'utf8');
  function make(){const ctx={window:{}};vm.runInNewContext('Math.random=()=>.173;'+code,ctx);return ctx.window.Attack}
  const ref=make(),live=make();
  for(let force=0;force<9;force++){
    const ticket={version:2,seed:234987*(force+1),force,last:-1,previous:0,finisher:1};
    const script=live.geometry(Object.freeze(ticket));
    assert.deepEqual(measure(script),measure(Attack.generate(-1,ticket)));
    assert.deepEqual(copy(live.generate().ticket),copy(ref.generate().ticket));
  }
});
for(const [seed,wrong,order] of [[16,false,[9,7,4,9]],[39,true,[8,5]],[20,false,[9,4,9]],[43,false,[9,7,9]]]){
  test(`196: ${seed} preserves all source passes and every live landmark`,()=>{
    let s=go(f.open(1,undefined,seed),wrong).next;
    const plan=s.skate,g=Attack.geometry(plan.source);
    assert.deepEqual(g.carriers.slice(0,g.n+1).map(i=>plan.shirts[i]),order);
    let passes=0,wide=false;
    for(const part of plan.frames){
      assert.ok(f.validRoute(copy(s)));
      const turn=go(copy(s),wrong);assert.deepEqual(turn,go(s,wrong));
      const live=lines.expand(turn.next.ice),start=lines.expand(s.ice);
      const {times,nodes}=part.skating;
      assert.deepEqual(live.skating,part.skating);
      if(live.kind==='pass'){
        const event=g.turns[passes++];
        assert.equal(live.puck.owner,order[passes]);
        assert.deepEqual(times.slice(1,3),[event.a,event.b]);
        assert.equal(skating.phase(.26,.26,.86),.25);
        assert.equal(skating.phase(.86,.26,.86),.75);
      }
      for(const id of lines.ids){
        const row=nodes[id];
        assert.deepEqual(row[0],start.players[id]);assert.deepEqual(row.at(-1),live.players[id]);
        const [x,y]=row[0],[a,b]=row.at(-1),dx=a-x,dy=b-y;
        for(const [u,v] of row){
          const t=Math.min(1,Math.max(0,((u-x)*dx+(v-y)*dy)/(dx*dx+dy*dy||1)));
          if(Math.hypot(u-x-dx*t,v-y-dy*t)>=10)wide=true;
        }
      }
      s=turn.next;
    }
    assert.ok(wide);assert.equal(passes,g.n);
    assert.equal(plan.frames.at(-1).skating.times.at(-1),g.turns[g.n].a);
    const shot=go(copy(s),wrong);assert.equal(shot.frames[0].kind,'shot');assert.ok(!shot.next.skate);
  });
}
test('196: legacy checkpoints, damaged motion and timer interruption',()=>{
  let s=go(f.open(1,undefined,16)).next;
  const old=copy(s);delete old.skate;assert.ok(f.validRoute(old));assert.ok(go(old));
  s=go(s).next;
  for(const change of [p=>p.entry++,p=>p.source.seed++,p=>p.shirts.reverse(),p=>p.frames.pop(),
    p=>p.frames[0].skating.nodes[9].pop(),p=>p.frames[0].skating.nodes[4][3]=[0,0],
    p=>p.frames[1].puck.owner=31,p=>p.frames[2].skating.times[1]++,p=>p.frames[0]=null]){
    const broken=copy(s);change(broken.skate);assert.equal(f.validRoute(broken),false);
  }
  const loss=f.steal(s);assert.ok(!loss.next.skate);assert.ok(f.validRoute(loss.next));
});
test('196: timeouts retain the actual centre, the full defence and the next card',()=>{
  for(const [seed,move,id,x,episode] of [[25,16,9,486,14],[9,16,4,422,12],[38,36,4,424,20],[3,5,9,466,undefined]]){
    const game=watchGame(seed),{before,loss,turn}=game[move-1];
    assert.equal(before.ice.puck.owner,id);assert.equal(before.ice.players[id][0],x);
    assert.deepEqual(f.steal(copy(before)),loss);assert.equal(loss.next.plan?.episode,episode);
    assert.equal(turn.frames[0].kind,episode?'carry':'intercept');
    assert.equal(game[move].turn.goal,null);
  }
});
function sequence(seed,mask){
  let s=f.open(1,undefined,seed);
  const turns=[];
  for(const key of mask){
    if(key==='T'){s=f.steal(s).next;continue}
    assert.ok(f.validRoute(copy(s)));
    const t=f.complete(copy(s),{period:1,index:s.done,wrong:key==='x',hint:false,corrected:true});
    turns.push(t);s=t.next;
  }
  return turns;
}
test('196: a shared ticket cannot rename the seed 20 save to a cycle goal',()=>{
  const turns=sequence(20,'++++'),broken=copy(turns[0].next);
  assert.equal(broken.skate.route,'keeperPlay');broken.skate.route='cycle';
  assert.equal(f.validRoute(broken),false);
  assert.equal(turns.at(-1).goal,null);assert.equal(turns.at(-1).next.ice.kind,'save');
});
test('196: 6/25–30 keeps #177, the open corner and the timer',()=>{
  const range=watchGame(6).slice(24,30);
  assert.deepEqual(range.map(x=>x.turn.frames[0].kind),['carry','pass','pass','carry','commit','intercept']);
  const support=range[1];assert.equal(support.before.ice.puck.owner,4);
  assert.equal(support.turn.next.ice.puck.owner,3);
  for(const id of [9,8])assert.deepEqual(support.turn.next.ice.players[id],support.before.ice.players[id]);
  assert.equal(range[4].turn.next.route,'corner');assert.equal(range[4].turn.goal,null);
  assert.ok(range[5].loss);assert.equal(range[5].loss.next.done,9);
});
test('196: 33 all mistakes keeps the fifth shot; 8 has no extra wall coast',()=>{
  const miss=sequence(33,'xxxxxx');
  assert.equal(miss[4].frames[0].kind,'shot');assert.equal(miss[5].goal,'away');
  const wall=sequence(8,'+x+x+T+xxxxxx');
  assert.deepEqual(wall.slice(7).map(t=>t.frames[0].kind),['pass','pass','shot','miss','pickup']);
  assert.equal(wall[8].next.ice.puck.owner,8);
});
