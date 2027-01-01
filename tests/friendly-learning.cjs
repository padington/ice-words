'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs');
const league=require('../championship/league/league.js'),rules=require('../championship/cup/cup.js');
function arena(){
  let seed=41;
  const g={module:{},decks:{},shuffle(list){
    for(let i=list.length-1;i>0;i--){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const j=seed%(i+1);
      [list[i],list[j]]=[list[j],list[i]];
    }
    return list;
  }};
  g.window=g;
  for(const file of ['training/vocabulary/topics','training/exercises/tasks','training/listening/free-listening','training/listening/listening','training/exercises/game','championship/cup/cup']){
    vm.runInNewContext(fs.readFileSync(require.resolve('../'+file+'.js'),'utf8'),g);
  }
  return g;
}
const clone=value=>JSON.parse(JSON.stringify(value));
const source=([prompt,,,m])=>m?.lessonId||m?.taskId||prompt.split('\n')[0];
const kind=card=>card[3]?.kind||0;
const task=card=>JSON.stringify([source(card),kind(card)]);
const listening=plan=>plan.flatMap((card,i)=>card[3]?.spoken?[i%5]:[]);

test('friendly: change response on replay even for reviewed pronouns and transformed gaps; rotate listening',()=>{
  const g=arena();
  g.decks.pronouns=Object.fromEntries(g.topics[0].items.map(c=>[c[3].id,true]));
  const initial=clone(g.decks);
  for(let topic=0;topic<g.topics.length-1;topic++){
    let last;
    const practiced=g.topics[topic].items.map(c=>c[1]);
    for(let n=0;n<20;n++){
      const match=clone(g.friendlyPlan(topic,practiced,last));
      assert.ok(g.validFriendlyPlan(match));
      const {plan}=match;
      assert.equal(new Set(plan.map(task)).size,15);
      assert.equal(new Set(listening(plan)).size,3);
      for(let i=0;i<15;i+=5)assert.equal(listening(plan.slice(i,i+5)).length,1);
      const phrases=g.topics[topic].items.filter(c=>c[1].includes(' '));
      if(phrases.length===2){
        for(const [cue] of phrases){
          const pair=plan.filter(c=>source(c)===cue);
          assert.deepEqual(pair.map(kind).sort(),[0,4]);
          assert.ok(plan.indexOf(pair[1])-plan.indexOf(pair[0])>=3);
        }
      }
      if(last){
        assert.notDeepEqual(listening(last.plan),listening(plan));
        const prior=new Set(last.plan.map(task));
        // A short theme has only two phrases. Both appear in both formats
        // by design; every other rematch task must be new or change format.
        const repeats=plan.filter(c=>prior.has(task(c)));
        assert.equal(repeats.length,phrases.length===2?4:0,`topic ${topic}`);
        for(const card of repeats)assert.ok(phrases.some(p=>p[0]===source(card)));
      }
      last=match;
    }
  }
  assert.deepEqual(g.decks,initial);
});

test('friendly mix: all twelve themes before a repeat with fixed practice priorities, across reloads and legacy saves',()=>{
  const g=arena(),mix=g.topics.length-1;
  const practiced=g.topics.slice(6,mix).map(t=>t.items[0][1]);
  let last;
  for(let cycle=0;cycle<4;cycle++){
    const seen=new Set();
    for(let n=0;n<4;n++){
      const match=clone(g.friendlyPlan(mix,practiced,last));
      if(!cycle&&!n)delete match.mixSeen;
      assert.equal(new Set(match.plan.map(task)).size,15);
      for(const theme of match.themes){
        assert.ok(!last?.themes.includes(theme));
        seen.add(theme);
      }
      last=match;
    }
    assert.equal(seen.size,12);
  }
});

test('league: restarting resets results but cannot starve the vocabulary tail or replay the last fixture',()=>{
  const pool=rules.friendlyPool(arena().topics),priority=Array.from(pool.keys());
  let state={rounds:[]};const seen=[];
  for(let n=0;n<12;n++){
    const deck=rules.friendlyDraw(pool.length,state.deck,a=>a.reverse(),priority,15);
    assert.ok(deck.ids.every(i=>!state.deck?.ids.includes(i)));
    seen.push(...deck.ids);
    state=league.finish({...state,deck},[3,0]);
    if(state.final){
      state=clone(league.newSeason(state));
      assert.ok(league.valid(state,pool.length,rules));
      assert.deepEqual(state,{rounds:[],deck});
    }
  }
  assert.equal(new Set(seen.slice(0,pool.length)).size,pool.length);
  assert.deepEqual(league.newSeason({rounds:[]}),{rounds:[]});
});
